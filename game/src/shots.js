// Screenshot scenes: each one reaches its frame by playing the real game —
// planting, watering, harvesting and ending days through the same simulation
// functions the player uses — from a fresh world with a fixed seed, so the
// same shot always shows the same garden.
import { CROPS } from './config.js';
import { cropStage, newGame, plotRect } from './state.js';
import {
  buySeed, endDay, harvestPlot, plantSeed, say, sellBasket, waterPlot,
} from './simulation.js';

const SHOT_SEED = 20261202;

function waterAll(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null) waterPlot(state, i);
  }
}

function harvestReady(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null && cropStage(state.plots[i]) === 3) harvestPlot(state, i);
  }
}

// Plant the cheapest in-season crop in every empty bed that can take one.
function plantEmpty(state, season) {
  const inSeason = CROPS.map((c, i) => (c.seasons.includes(season) ? i : -1)).filter((i) => i >= 0);
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null) continue;
    for (const ci of inSeason) {
      if (state.seeds[CROPS[ci].id] > 0) {
        state.selectedCrop = ci;
        plantSeed(state, i);
        break;
      }
    }
  }
}

function buySomeSeeds(state) {
  for (let i = 0; i < CROPS.length; i += 1) {
    while (state.seeds[CROPS[i].id] < 2 && state.coins >= CROPS[i].cost) buySeed(state, i);
  }
}

// One full day of sensible play: harvest, plant, water, then sleep.
function playDay(state, season) {
  harvestReady(state);
  buySomeSeeds(state);
  plantEmpty(state, season);
  waterAll(state);
  if (state.day % 2 === 0) sellBasket(state);
  endDay(state);
}

// Cover: mid-play on Day 5 of Spring — eleven of twelve beds planted, at
// every stage: a ready crop, sprouts, a thirsty bed, aphids, a pumpkin out of
// season, and a basket with produce.
function stageCover(state) {
  // Stock up at the market first: more seeds, more garden to show.
  buySeed(state, 0); buySeed(state, 0); buySeed(state, 0);
  buySeed(state, 1); buySeed(state, 1);
  buySeed(state, 2);
  // Day 1: the first sowing.
  state.selectedCrop = 0;
  plantSeed(state, 0);
  plantSeed(state, 1);
  state.selectedCrop = 1;
  plantSeed(state, 4);
  plantSeed(state, 5);
  state.selectedCrop = 2;
  plantSeed(state, 8);
  waterAll(state);
  endDay(state); // Day 2
  state.selectedCrop = 2;
  plantSeed(state, 2);
  state.selectedCrop = 3;
  plantSeed(state, 9);
  state.selectedCrop = 0;
  plantSeed(state, 3);
  waterAll(state);
  endDay(state); // Day 3
  harvestPlot(state, 0);
  state.selectedCrop = 1;
  plantSeed(state, 6);
  state.selectedCrop = 0;
  plantSeed(state, 10);
  plantSeed(state, 0);
  // Bed 5 goes unwatered from here, so it shows THIRSTY on the frame.
  for (let i = 0; i < state.plots.length; i += 1) {
    if (i !== 5 && state.plots[i].crop !== null) waterPlot(state, i);
  }
  endDay(state); // Day 4
  state.selectedCrop = 2;
  plantSeed(state, 7);
  state.selectedCrop = 1;
  plantSeed(state, 11);
  for (let i = 0; i < state.plots.length; i += 1) {
    if (i !== 5 && state.plots[i].crop !== null) waterPlot(state, i);
  }
  endDay(state); // Day 5 — the frame
  state.tool = 'water';
  const thirsty = plotRect(5);
  state.mouse = { x: thirsty.x + thirsty.w / 2, y: thirsty.y + thirsty.h / 2, down: false };
  say(state, 'Day 5: the garden is buzzing — water the thirsty bed!');
  return state;
}

// Action: Day 2, the can mid-water — drops in the air over a fresh bed.
function stageWater(state) {
  state.selectedCrop = 0;
  plantSeed(state, 0);
  state.selectedCrop = 1;
  plantSeed(state, 4);
  state.selectedCrop = 2;
  plantSeed(state, 5);
  waterAll(state);
  endDay(state); // Day 2
  state.tool = 'water';
  waterPlot(state, 0);
  waterPlot(state, 4);
  for (const p of state.particles) p.life = 30; // hold the drops for the photo
  state.plots[0].justWatered = 5;
  const rect = plotRect(5);
  state.mouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, down: false };
  say(state, 'Splish splash — watering the morning beds!');
  return state;
}

// Harvest: Day 6, several golden READY crops and a full basket to sell.
function stageHarvest(state) {
  playDay(state, 0); // Day 2
  playDay(state, 0); // Day 3
  playDay(state, 0); // Day 4
  playDay(state, 0); // Day 5
  harvestReady(state);
  // Replant the freed beds so the garden still looks full.
  buySomeSeeds(state);
  plantEmpty(state, 0);
  waterAll(state);
  endDay(state); // Day 6 — the frame
  state.tool = 'harvest';
  let ready = -1;
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null && cropStage(state.plots[i]) === 3) { ready = i; break; }
  }
  if (ready >= 0) {
    const rect = plotRect(ready);
    state.mouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, down: false };
  }
  say(state, 'Golden and ready! Click a READY crop to harvest it.');
  return state;
}

// Season end: play the whole of Spring, then the season report appears.
function stageEnd(state) {
  for (let day = 1; day <= 7; day += 1) playDay(state, 0);
  return state;
}

/**
 * Set `state` to the named scene (cover, water, harvest or end) and return it.
 * Any other name stages the cover.
 */
export function stageShot(name, seed = SHOT_SEED) {
  const state = newGame(seed);
  if (name === 'water') return stageWater(state);
  if (name === 'harvest') return stageHarvest(state);
  if (name === 'end') return stageEnd(state);
  return stageCover(state);
}
