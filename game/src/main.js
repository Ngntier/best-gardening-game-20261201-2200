// Sunpatch Garden — bootstrap: canvas, game loop, input wiring, screenshot mode.
// Open game/index.html in a desktop browser. `?shot=cover|water|harvest|end`
// stages a deterministic scene of real play for screenshots.
import { VIEW } from './config.js';
import { newGame, plotAt } from './state.js';
import { render } from './render.js';
import { handleClick, handleKey } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '20261202') || 20261202;

// A staged screenshot scene is real play from a fresh world; otherwise the
// player starts a fresh year with a seed from the clock.
let state = shot ? stageShot(shot, seed) : newGame((Date.now() % 2147483647) || 7);
let last = performance.now();

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  state.hoverPlot = plotAt(state, p.x, p.y);
});

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  state.mouse.down = true;
  const next = handleClick(state, p.x, p.y);
  if (next) state = next;
});

window.addEventListener('pointerup', () => {
  state.mouse.down = false;
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  const next = handleKey(state, event.key);
  if (next) state = next;
});

// Debug hook for play-testing: the live state is readable from the console.
window.__game = { get state() { return state; } };

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  // Animation timers and particles advance with real time.
  for (const plot of state.plots) {
    plot.justWatered = Math.max(0, plot.justWatered - dt);
    plot.justPlanted = Math.max(0, plot.justPlanted - dt);
    plot.justHarvested = Math.max(0, plot.justHarvested - dt);
  }
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  render(ctx, state, t);
  // A short spoken summary for screen readers.
  const top = state.log[0] || '';
  if (status.textContent !== top) status.textContent = top;
  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
