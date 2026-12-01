// Input: mouse clicks and keyboard, translated into simulation calls.
// Clicks first ask the renderer what hotspot they hit (a button, a seed card,
// a tool), then fall back to the garden bed under the pointer.
import { CROPS } from './config.js';
import { plotAt } from './state.js';
import {
  buySeed, endDay, harvestPlot, plantSeed, restart, say, sellBasket,
  shooPests, waterPlot,
} from './simulation.js';
import { hitTest } from './render.js';

function useToolOnBed(state, plotIndex) {
  if (plotIndex < 0) return;
  if (state.tool === 'water') waterPlot(state, plotIndex);
  else if (state.tool === 'plant') plantSeed(state, plotIndex);
  else if (state.tool === 'harvest') harvestPlot(state, plotIndex);
  else if (state.tool === 'hand') {
    if (!shooPests(state, plotIndex)) say(state, 'Nothing to shoo here — try the watering can!');
  }
}

export function handleClick(state, x, y) {
  if (state.screen === 'season') {
    const hit = hitTest(state, x, y);
    if (hit && hit.kind === 'continue') {
      state.screen = 'play';
      state.seasonReport = null;
      say(state, 'A new season begins — check the calendar and plant anew!');
    }
    return;
  }
  if (state.screen === 'final') {
    const hit = hitTest(state, x, y);
    if (hit && hit.kind === 'again') return restart(state);
    return state;
  }
  const hit = hitTest(state, x, y);
  if (hit) {
    if (hit.kind === 'tool') {
      state.tool = hit.tool;
      say(state, `Tool: ${hit.tool === 'water' ? 'Watering Can' : hit.tool}. Click a bed to use it.`);
      return state;
    }
    if (hit.kind === 'seed') {
      state.selectedCrop = hit.crop;
      state.tool = 'plant';
      say(state, `Selected ${CROPS[hit.crop].name} seeds — click an empty bed to plant.`);
      return state;
    }
    if (hit.kind === 'sell') {
      sellBasket(state);
      return state;
    }
    if (hit.kind === 'endday') {
      endDay(state);
      return state;
    }
    if (hit.kind === 'restart') return restart(state);
  }
  useToolOnBed(state, plotAt(state, x, y));
  return state;
}

// Buy a seed with B: buys the currently selected crop.
export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (state.screen === 'season' && (k === ' ' || k === 'enter')) {
    state.screen = 'play';
    state.seasonReport = null;
    return state;
  }
  if (state.screen === 'final' && (k === 'r' || k === 'enter')) return restart(state);
  if (state.screen !== 'play') return state;
  if (k >= '1' && k <= '4') {
    state.selectedCrop = Number(k) - 1;
    state.tool = 'plant';
    say(state, `Selected ${CROPS[state.selectedCrop].name} seeds.`);
  } else if (k === 'w') {
    state.tool = 'water';
    say(state, 'Watering can in hand — click a bed to water it.');
  } else if (k === 'p') {
    state.tool = 'plant';
  } else if (k === 'h') {
    state.tool = 'harvest';
    say(state, 'Harvest basket ready — click a golden READY crop.');
  } else if (k === 'x') {
    state.tool = 'hand';
    say(state, 'Free hand ready — click aphids to shoo them.');
  } else if (k === 'b') {
    buySeed(state, state.selectedCrop);
  } else if (k === ' ') {
    endDay(state);
  } else if (k === 'r') {
    return restart(state);
  }
  return state;
}
