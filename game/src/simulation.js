// The rules of Sunpatch Garden: planting, watering, growth, harvest, selling,
// weather, pests and the turning of the seasons. The input handlers and the
// screenshot stager both call these same functions, so a staged scene is a
// real game state reached by real play.
import {
  CROPS, DAYS_PER_SEASON, SCORE_PER_COIN, SCORE_PER_HARVEST,
  SCORE_PERFECT_BONUS, SEASONS, TOTAL_DAYS, WEATHER,
} from './config.js';
import { mulberry32, pickWeighted, randInt } from './random.js';
import {
  basketCount, basketValue, cropStage, isLastDay, newGame, plotRect, seasonOf,
} from './state.js';

export function say(state, text) {
  state.log.unshift(text);
  if (state.log.length > 4) state.log.length = 4;
}

export function cropById(id) {
  return CROPS.findIndex((c) => c.id === id);
}

function addScore(state, coins, harvests, perfect) {
  state.score += coins * SCORE_PER_COIN + harvests * SCORE_PER_HARVEST + perfect * SCORE_PERFECT_BONUS;
}

// Plant the selected seed in an empty bed. Costs one seed, never coins.
export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop !== null) return false;
  const crop = CROPS[state.selectedCrop];
  if (state.seeds[crop.id] <= 0) {
    say(state, `No ${crop.name} seeds left — buy more at the market (press B).`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = state.selectedCrop;
  plot.progress = 0;
  plot.moisture = 1;
  plot.wilt = 0;
  plot.pests = false;
  plot.pestDays = 0;
  plot.perfect = true;
  plot.justPlanted = 0.6;
  say(state, `Planted ${crop.name}. Water it so it can grow!`);
  return true;
}

// The watering can: soak the bed. A soaked bed grows; a dry bed does not.
export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop === null) return false;
  if (plot.moisture >= 2) {
    say(state, 'That bed is already soaked.');
    return false;
  }
  plot.moisture = 2;
  plot.justWatered = 0.9;
  spawnDrops(state, plotIndex);
  say(state, 'Splish! The bed is soaked and happy.');
  return true;
}

// Harvest a ready crop into the basket. A crop left ready too long stays
// ready — the risk is the season turning, not the clock.
export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop === null) return false;
  if (cropStage(plot) < 3) {
    say(state, 'Not ready yet — wait for the golden glow.');
    return false;
  }
  const crop = CROPS[plot.crop];
  state.basket[crop.id] += 1;
  state.harvests += 1;
  if (plot.perfect) state.perfectHarvests += 1;
  addScore(state, 0, 1, plot.perfect ? 1 : 0);
  plot.justHarvested = 0.7;
  spawnSparkles(state, plotIndex);
  say(state, `Harvested a ${crop.name}! ${plot.perfect ? 'Perfect — never wilted!' : ''} Sell it from the basket.`);
  state.plots[plotIndex] = freshPlotAfterHarvest(plot);
  return true;
}

function freshPlotAfterHarvest(old) {
  return {
    crop: null, progress: 0, moisture: old.moisture, wilt: 0,
    pests: false, pestDays: 0, perfect: true,
    justWatered: 0, justPlanted: 0, justHarvested: 0.7,
  };
}

// Shoo aphids off a bed so it can grow again.
export function shooPests(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.pests) return false;
  plot.pests = false;
  plot.pestDays = 0;
  say(state, 'Shooed the aphids away! The plant can breathe again.');
  return true;
}

// Sell everything in the basket. A basket of 3+ of one crop earns a market bonus.
export function sellBasket(state) {
  const count = basketCount(state);
  if (count === 0) {
    say(state, 'Basket is empty — harvest something first.');
    return 0;
  }
  let value = basketValue(state);
  let bonus = 0;
  for (const crop of CROPS) {
    if (state.basket[crop.id] >= 3) bonus += 2;
  }
  value += bonus;
  for (const crop of CROPS) state.basket[crop.id] = 0;
  state.coins += value;
  state.coinsEarned += value;
  state.sold += value;
  addScore(state, value, 0, 0);
  say(state, `Sold the basket for ${value} coins${bonus > 0 ? ` (incl. ${bonus} market bonus)` : ''}!`);
  return value;
}

// Buy one seed of a crop at the market. Seeds cost coins, so planting is a bet.
export function buySeed(state, cropIndex) {
  const crop = CROPS[cropIndex];
  if (state.coins < crop.cost) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.cost}).`);
    return false;
  }
  state.coins -= crop.cost;
  state.seeds[crop.id] += 1;
  say(state, `Bought a ${crop.name} seed for ${crop.cost} coins.`);
  return true;
}

// ---- particles (purely visual, driven by the render loop) ----

export function spawnDrops(state, plotIndex) {
  const rect = plotRect(plotIndex);
  for (let i = 0; i < 14; i += 1) {
    state.particles.push({
      kind: 'drop',
      x: rect.x + 12 + Math.random() * (rect.w - 24),
      y: rect.y + 2 + Math.random() * 14,
      vy: 55 + Math.random() * 45,
      life: 0.7,
    });
  }
}

export function spawnSparkles(state, plotIndex) {
  const rect = plotRect(plotIndex);
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      kind: 'spark',
      x: rect.x + rect.w / 2 + (Math.random() - 0.5) * 70,
      y: rect.y + rect.h / 2 + (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 40,
      life: 0.8,
    });
  }
}

// ---- the day turns ----

// Roll tomorrow's weather from the season: Winter is wetter, Summer drier.
function rollWeather(state, rng) {
  const season = seasonOf(state.day);
  const chances = { ...WEATHER };
  const table = {};
  for (const key of Object.keys(chances)) table[key] = chances[key].chance;
  if (season === 1) { table.rain -= 0.08; table.sunny += 0.08; }
  if (season === 3) { table.rain += 0.12; table.sunny -= 0.12; }
  return pickWeighted(rng, table);
}

// One night passes: weather acts, crops grow or wilt, pests arrive or bite,
// the season may turn. Returns the list of overnight events for the log.
export function endDay(state) {
  if (state.screen !== 'play') return false;
  const rng = mulberry32(state.seed + state.day * 7919);
  const seasonBefore = seasonOf(state.day);
  const weather = state.weatherTomorrow;
  const events = [];

  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop === null) continue;
    const crop = CROPS[plot.crop];
    const inSeason = crop.seasons.includes(seasonBefore);
    // Rain waters every bed for free; a storm also knocks a growth day off.
    if (weather === 'rain' || weather === 'storm') plot.moisture = 2;
    // Growth: a watered bed grows; a dry bed wilts instead.
    if (plot.pests) {
      plot.pestDays += 1;
      plot.perfect = false;
      if (plot.pestDays >= 2) {
        plot.progress = Math.max(0, plot.progress - 1);
        events.push(`Aphids nibbled the ${crop.name} in bed ${i + 1}.`);
      }
    } else if (plot.moisture > 0) {
      const gain = inSeason ? 1 : 0.5;
      plot.progress += gain;
      plot.wilt = 0;
      if (weather === 'storm') plot.progress = Math.max(0, plot.progress - 0.5);
    } else {
      plot.wilt += 1;
      plot.perfect = false;
      if (plot.wilt >= 2) {
        events.push(`The ${crop.name} in bed ${i + 1} withered — it went two days without water.`);
        state.lost += 1;
        state.plots[i] = { ...plot, crop: null, progress: 0, wilt: 0, pests: false, pestDays: 0 };
        continue;
      }
      events.push(`The ${crop.name} in bed ${i + 1} is thirsty! Water it tomorrow.`);
    }
    // Soil dries out by the weather; Winter soil stays damp longer.
    const loss = WEATHER[weather].moistureLoss;
    plot.moisture = Math.max(0, plot.moisture - loss);
    if (seasonBefore === 3 && plot.moisture === 0 && rng() < 0.4) plot.moisture = 1;
  }

  // New pests move in overnight, more often when beds are crowded.
  const planted = state.plots.filter((p) => p.crop !== null).length;
  if (planted >= 3 && rng() < 0.22) {
    const candidates = state.plots.map((p, i) => (p.crop !== null && !p.pests ? i : -1)).filter((i) => i >= 0);
    if (candidates.length > 0) {
      const target = candidates[randInt(rng, 0, candidates.length - 1)];
      state.plots[target].pests = true;
      state.plots[target].pestDays = 0;
      events.push(`Aphids moved onto bed ${target + 1}! Shoo them before they bite.`);
    }
  }

  // Advance the calendar.
  state.day += 1;
  state.weather = weather;
  state.weatherTomorrow = rollWeather(state, rng);
  if (events.length === 0) events.push(`Day ${state.day}: a quiet night in the garden.`);
  for (const e of events.slice(0, 3)) say(state, e);

  // Season (or year) end: pause play and show the report.
  const seasonAfter = seasonOf(Math.min(state.day, TOTAL_DAYS));
  if (state.day > TOTAL_DAYS) {
    state.finalReport = buildFinalReport(state);
    state.screen = 'final';
  } else if (seasonAfter !== seasonBefore) {
    state.seasonReport = {
      season: SEASONS[seasonBefore].name,
      coinsEarned: state.coinsEarned,
      harvests: state.harvests,
      lost: state.lost,
      score: state.score,
    };
    state.screen = 'season';
  }
  return true;
}

function buildFinalReport(state) {
  const goalMet = state.coinsEarned >= 120;
  let grade = 'C';
  if (state.score >= 320) grade = 'S';
  else if (state.score >= 240) grade = 'A';
  else if (state.score >= 160) grade = 'B';
  return {
    coinsEarned: state.coinsEarned,
    harvests: state.harvests,
    perfectHarvests: state.perfectHarvests,
    lost: state.lost,
    score: state.score,
    goalMet,
    grade,
  };
}

// Start a fresh year: a brand-new state with a new seed.
export function restart(state) {
  return newGame(state.seed + 1);
}
