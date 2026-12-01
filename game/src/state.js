// Game state: one plain object the simulation mutates and the renderer reads.
// A plot is one bed: empty, or holding one crop with its growth, water and health.
import {
  CROPS, DAYS_PER_SEASON, GARDEN, GOAL_COINS, SEASON_COUNT, START_COINS,
  START_SEEDS, TOTAL_DAYS,
} from './config.js';

export function emptyPlot() {
  return {
    crop: null, // index into CROPS, or null when the bed is empty
    progress: 0, // watered days of growth banked so far
    moisture: 1, // 0 dry, 1 moist, 2 soaked
    wilt: 0, // dry days in a row; 2 withers the crop
    pests: false, // aphids are camping on this bed
    pestDays: 0, // days the aphids have been left alone
    perfect: true, // false once the crop ever wilts or hosts pests
    justWatered: 0, // animation timer, seconds left
    justPlanted: 0, // animation timer, seconds left
    justHarvested: 0, // animation timer, seconds left
  };
}

export function newGame(seed) {
  const plots = [];
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) plots.push(emptyPlot());
  const seeds = {};
  const basket = {};
  for (const crop of CROPS) {
    seeds[crop.id] = START_SEEDS;
    basket[crop.id] = 0;
  }
  return {
    seed,
    day: 1, // 1..28
    coins: START_COINS,
    coinsEarned: 0,
    score: 0,
    harvests: 0,
    perfectHarvests: 0,
    lost: 0,
    sold: 0,
    seeds,
    basket,
    plots,
    selectedCrop: 0, // index into CROPS
    tool: 'water',
    weather: 'sunny',
    weatherTomorrow: 'sunny',
    log: ['Welcome to Sunpatch Garden! Plant seeds, water them, harvest, sell.'],
    screen: 'play', // play | season | final
    seasonReport: null, // filled when a season ends
    finalReport: null, // filled when the year ends
    gardener: { x: GARDEN.x + 20, y: GARDEN.y + GARDEN.rows * (GARDEN.plotH + GARDEN.gapY) + 26 },
    hoverPlot: -1,
    mouse: { x: -1, y: -1, down: false },
    particles: [], // water drops, sparkles, leaves
    shake: 0,
  };
}

export function seasonOf(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isLastDay(state) {
  return state.day >= TOTAL_DAYS;
}

export function goalText(state) {
  return `Goal: earn ${GOAL_COINS} coins by the end of Autumn — ${state.coinsEarned}/${GOAL_COINS}`;
}

export function basketCount(state) {
  let n = 0;
  for (const crop of CROPS) n += state.basket[crop.id];
  return n;
}

export function basketValue(state) {
  let v = 0;
  for (const crop of CROPS) v += state.basket[crop.id] * crop.sell;
  return v;
}

export function cropStage(plot) {
  if (plot.crop === null) return -1;
  const crop = CROPS[plot.crop];
  if (plot.progress >= crop.growDays) return 3;
  return Math.min(2, Math.floor((plot.progress / crop.growDays) * 3));
}

export function plotAt(state, x, y) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const px = GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX);
      const py = GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY);
      if (x >= px && x <= px + GARDEN.plotW && y >= py && y <= py + GARDEN.plotH) {
        return row * GARDEN.cols + col;
      }
    }
  }
  return -1;
}

export function plotRect(index) {
  const row = Math.floor(index / GARDEN.cols);
  const col = index % GARDEN.cols;
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}
