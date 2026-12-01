// Sunpatch Garden — everything the player sees, drawn on one canvas.
// Layout: top HUD bar, garden beds on the left, tool / seed / basket /
// calendar panels on the right, gardener + log in the middle, buttons below.
// Every clickable thing is registered in `hotspots`, which input.js reads.
import {
  CROPS, DAYS_PER_SEASON, GARDEN, GOAL_COINS, SEASONS, SIDEBAR, TOOLS, VIEW,
} from './config.js';
import {
  basketCount, basketValue, cropStage, dayInSeason, plotRect, seasonOf,
} from './state.js';

const CREAM = '#fff8e7';
const INK = '#3a2c18';
const GREEN_DARK = '#2c5d2a';
const GOLD = '#f2b705';

export let hotspots = [];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = CREAM) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#d9c08a';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function soilColor(moisture) {
  if (moisture >= 2) return '#5d3a20';
  if (moisture === 1) return '#8a5a33';
  return '#b08954';
}

// ---- the watering can, drawn wherever it is needed ----

export function drawCan(ctx, x, y, s, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  // Spout with drips.
  ctx.strokeStyle = '#7a7f85';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-30, -16);
  ctx.stroke();
  ctx.fillStyle = '#8fa8bf';
  ctx.beginPath();
  ctx.arc(-32, -17, 4, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#5b8c5a';
  rr(ctx, -16, -14, 34, 26, 7);
  ctx.fill();
  ctx.strokeStyle = '#3c6b3a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle.
  ctx.strokeStyle = '#3c6b3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(6, -2, 13, -Math.PI * 0.55, Math.PI * 0.55);
  ctx.stroke();
  // Water inside the top.
  ctx.fillStyle = '#7fb3d5';
  ctx.beginPath();
  ctx.ellipse(1, -12, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the gardener, who always holds the can ----

function drawGardener(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Legs and boots.
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(-14, 26, 10, 22);
  ctx.fillRect(4, 26, 10, 22);
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(-16, 44, 14, 7);
  ctx.fillRect(2, 44, 14, 7);
  // Overalls.
  ctx.fillStyle = '#4a7fb5';
  rr(ctx, -16, -6, 32, 34, 8);
  ctx.fill();
  // Shirt sleeves and arms reaching for the can.
  ctx.fillStyle = '#e07b39';
  ctx.fillRect(-24, -4, 10, 20);
  ctx.fillRect(14, -4, 10, 20);
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -18, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.ellipse(0, -26, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d99a06';
  ctx.beginPath();
  ctx.arc(0, -28, 11, Math.PI, 0);
  ctx.fill();
  // Smile and eyes.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-5, -19, 1.6, 0, Math.PI * 2);
  ctx.arc(5, -19, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -15, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // The can, held out in front.
  drawCan(ctx, 30, 6, 0.9, 0.15);
  ctx.restore();
}

// ---- plants, one recognisable silhouette per crop and stage ----

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, cx, baseY, crop, stage, wilted, t) {
  const sway = Math.sin(t * 1.5 + cx) * 2;
  ctx.save();
  ctx.translate(sway, 0);
  if (stage === 0) {
    // Seeds: three dots on a little mound.
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c18';
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two fresh leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 14);
    ctx.stroke();
    drawLeaf(ctx, cx, baseY - 14, 16, -0.7, crop.leaf);
    drawLeaf(ctx, cx, baseY - 14, 16, -2.4, crop.leaf);
  } else if (stage === 2) {
    // Growing: a bushy plant with small buds.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 26);
    ctx.stroke();
    for (const a of [-1.1, -0.5, 0.4, 1.0]) drawLeaf(ctx, cx, baseY - 22, 24, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-10, -26], [8, -30], [0, -34]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Ready: full plant, big fruit, unmistakable.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 34);
    ctx.stroke();
    for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) drawLeaf(ctx, cx, baseY - 28, 28, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    if (crop.id === 'goldpumpkin') {
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 12, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d99a06';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 24);
      ctx.quadraticCurveTo(cx + 4, baseY - 32, cx + 10, baseY - 30);
      ctx.stroke();
    } else if (crop.id === 'moonmelon') {
      ctx.beginPath();
      ctx.ellipse(cx - 9, baseY - 10, 10, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 9, baseY - 10, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'starcarrot') {
      ctx.beginPath();
      ctx.moveTo(cx - 8, baseY - 8);
      ctx.lineTo(cx + 8, baseY - 8);
      ctx.lineTo(cx, baseY + 6);
      ctx.closePath();
      ctx.fill();
    } else {
      for (const [dx, dy] of [[-12, -12], [0, -18], [12, -12], [-5, -6], [6, -6]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, baseY + dy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (wilted) {
    // Drooping brown leaves say why the crop is unhappy.
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 8, baseY - 10);
    ctx.quadraticCurveTo(cx - 14, baseY - 2, cx - 10, baseY + 2);
    ctx.moveTo(cx + 8, baseY - 10);
    ctx.quadraticCurveTo(cx + 14, baseY - 2, cx + 10, baseY + 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- one bed ----

function drawPlot(ctx, state, index, t) {
  const rect = plotRect(index);
  const plot = state.plots[index];
  const ready = plot.crop !== null && cropStage(plot) === 3;
  // Soil, coloured by moisture; a ready bed glows gold.
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = soilColor(plot.moisture);
  ctx.fill();
  ctx.lineWidth = ready ? 4 : 2;
  ctx.strokeStyle = ready ? GOLD : '#4a3220';
  ctx.stroke();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (const fy of [rect.y + 30, rect.y + 62, rect.y + 94]) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, fy);
    ctx.lineTo(rect.x + rect.w - 10, fy);
    ctx.stroke();
  }
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 26;
  if (plot.crop !== null) {
    const crop = CROPS[plot.crop];
    drawPlant(ctx, cx, baseY, crop, cropStage(plot), plot.wilt > 0, t);
    // Growth bar.
    const frac = Math.min(1, plot.progress / crop.growDays);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, rect.x + 14, rect.y + rect.h - 14, rect.w - 28, 7, 3);
    ctx.fill();
    ctx.fillStyle = ready ? GOLD : '#7ec850';
    rr(ctx, rect.x + 14, rect.y + rect.h - 14, (rect.w - 28) * frac, 7, 3);
    ctx.fill();
    // Name + stage label.
    text(ctx, crop.name, rect.x + 10, rect.y + 14, 12, '#fff8e7');
    const stageNames = ['SEED', 'SPROUT', 'GROWING', 'READY!'];
    text(ctx, stageNames[cropStage(plot)], rect.x + rect.w - 10, rect.y + 14, 11, ready ? GOLD : '#ffe9a8', 'bold', 'right');
    // Thirsty beds shout for water.
    if (plot.moisture === 0 && cropStage(plot) < 3) {
      text(ctx, 'THIRSTY!', rect.x + rect.w / 2, rect.y + 30, 13, '#7fd4ff', 'bold', 'center');
    }
    if (plot.pests) {
      // Aphids: dark dots and a warning bubble.
      ctx.fillStyle = '#2b2b2b';
      for (const [dx, dy] of [[-16, -44], [-4, -50], [8, -44], [16, -52]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, baseY + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(rect.x + rect.w - 16, rect.y + 36, 11, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, '!', rect.x + rect.w - 16, rect.y + 37, 15, '#ffffff', 'bold', 'center');
    }
  } else {
    text(ctx, 'empty bed', cx, rect.y + rect.h / 2 - 6, 13, 'rgba(255,248,231,0.75)', 'bold', 'center');
    text(ctx, 'plant a seed!', cx, rect.y + rect.h / 2 + 12, 12, 'rgba(255,248,231,0.6)', 'normal', 'center');
  }
  // Hover ring.
  if (state.hoverPlot === index) {
    rr(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

// ---- sidebar panels ----

function drawTools(ctx, state) {
  const x = SIDEBAR.x;
  const y = SIDEBAR.y;
  panel(ctx, x, y, SIDEBAR.w, 62);
  text(ctx, 'IN HAND', x + 16, y + 16, 12, '#8a6d3b');
  const tools = [TOOLS.water, TOOLS.plant, TOOLS.harvest, TOOLS.hand];
  const shortNames = { water: 'Water', plant: 'Plant', harvest: 'Harvest', hand: 'Shoo' };
  tools.forEach((tool, i) => {
    const bx = x + 100 + i * 112;
    const by = y + 8;
    const active = state.tool === tool.id;
    rr(ctx, bx, by, 104, 46, 9);
    ctx.fillStyle = active ? '#2c5d2a' : '#f3e6c8';
    ctx.fill();
    ctx.strokeStyle = active ? GOLD : '#d9c08a';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();
    if (tool.id === 'water') drawCan(ctx, bx + 18, by + 24, 0.62, -0.2);
    else if (tool.id === 'plant') drawPlant(ctx, bx + 18, by + 42, CROPS[0], 1, false, 0);
    else if (tool.id === 'harvest') {
      // A little basket: brown tub with a handle arc.
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath();
      ctx.moveTo(bx + 8, by + 18);
      ctx.lineTo(bx + 32, by + 18);
      ctx.lineTo(bx + 29, by + 34);
      ctx.lineTo(bx + 11, by + 34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx + 20, by + 18, 9, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(bx + 20, by + 14, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // A raised hand: palm and fingers, drawn, never an emoji.
      ctx.fillStyle = '#f2c89b';
      ctx.beginPath();
      ctx.arc(bx + 20, by + 28, 8, 0, Math.PI * 2);
      ctx.fill();
      for (const fx of [12, 17, 23, 28]) {
        ctx.beginPath();
        ctx.arc(bx + fx, by + 18, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    text(ctx, shortNames[tool.id], bx + 40, by + 17, 12, active ? '#fff8e7' : INK);
    text(ctx, `[${tool.key}]`, bx + 40, by + 34, 11, active ? '#ffe9a8' : '#8a6d3b', 'normal');
    hotspots.push({ kind: 'tool', tool: tool.id, x: bx, y: by, w: 104, h: 46 });
  });
  // The can is always in hand: say so in words too.
  text(ctx, 'Watering can', x + 16, y + 40, 13, INK);
}

function drawSeeds(ctx, state) {
  const x = SIDEBAR.x;
  const y = SIDEBAR.y + 72;
  panel(ctx, x, y, SIDEBAR.w, 168);
  text(ctx, 'SEED MARKET — click a crop to plant it, B to buy more', x + 16, y + 18, 14, INK);
  CROPS.forEach((crop, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = x + 12 + col * 272;
    const by = y + 34 + row * 64;
    const selected = state.selectedCrop === i;
    rr(ctx, bx, by, 260, 56, 9);
    ctx.fillStyle = selected ? '#e8f5d8' : '#fdf6e3';
    ctx.fill();
    ctx.strokeStyle = selected ? '#2c5d2a' : '#d9c08a';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawPlant(ctx, bx + 22, by + 44, crop, 2, false, 0);
    text(ctx, crop.name, bx + 56, by + 14, 14, INK);
    text(ctx, `${crop.growDays}d · sells ${crop.sell}c · ${crop.seasons.map((s) => SEASONS[s].name.slice(0, 3)).join('/')}`, bx + 56, by + 32, 11, '#8a6d3b', 'normal');
    text(ctx, `seeds: ${state.seeds[crop.id]}`, bx + 56, by + 47, 11, state.seeds[crop.id] === 0 ? '#e63946' : INK, 'normal');
    text(ctx, `buy ${crop.cost}c`, bx + 246, by + 16, 12, '#2c5d2a', 'bold', 'right');
    text(ctx, `[${i + 1}]`, bx + 246, by + 38, 11, '#8a6d3b', 'normal', 'right');
    hotspots.push({ kind: 'seed', crop: i, x: bx, y: by, w: 260, h: 56 });
  });
}

function drawBasket(ctx, state) {
  const x = SIDEBAR.x;
  const y = SIDEBAR.y + 250;
  panel(ctx, x, y, SIDEBAR.w, 108);
  text(ctx, 'HARVEST BASKET', x + 16, y + 18, 14, INK);
  const count = basketCount(state);
  if (count === 0) {
    text(ctx, 'Empty — harvest a ready crop (gold glow) to fill it.', x + 16, y + 46, 13, '#8a6d3b', 'normal');
  } else {
    const parts = CROPS.filter((c) => state.basket[c.id] > 0)
      .map((c) => `${state.basket[c.id]}× ${c.name}`);
    text(ctx, parts.join('  ·  '), x + 16, y + 46, 14, INK);
    text(ctx, `Worth ${basketValue(state)} coins — 3+ of one crop earns a +2 market bonus.`, x + 16, y + 70, 12, '#8a6d3b', 'normal');
  }
  // Sell button.
  const bx = x + SIDEBAR.w - 128;
  const by = y + 76;
  rr(ctx, bx, by, 112, 26, 8);
  ctx.fillStyle = count > 0 ? '#2c5d2a' : '#b9ab8d';
  ctx.fill();
  text(ctx, `SELL (${basketValue(state)}c)`, bx + 56, by + 14, 13, '#fff8e7', 'bold', 'center');
  hotspots.push({ kind: 'sell', x: bx, y: by, w: 112, h: 26 });
}

function drawCalendar(ctx, state) {
  const x = SIDEBAR.x;
  const y = SIDEBAR.y + 368;
  panel(ctx, x, y, SIDEBAR.w, 122);
  const season = seasonOf(state.day);
  const s = SEASONS[season];
  text(ctx, `SEASON CALENDAR — ${s.name.toUpperCase()}`, x + 16, y + 18, 14, INK);
  // The 7 days of this season.
  for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
    const cx = x + 16 + d * 76;
    const cy = y + 34;
    const dayNum = season * DAYS_PER_SEASON + d + 1;
    const passed = dayNum < state.day;
    const today = dayNum === state.day;
    rr(ctx, cx, cy, 66, 44, 8);
    ctx.fillStyle = today ? GOLD : passed ? '#7ec850' : '#fdf6e3';
    ctx.fill();
    ctx.strokeStyle = today ? '#b8860b' : '#d9c08a';
    ctx.lineWidth = today ? 3 : 1.5;
    ctx.stroke();
    text(ctx, `Day ${dayNum}`, cx + 33, cy + 15, 11, passed || today ? INK : '#8a6d3b', 'bold', 'center');
    text(ctx, today ? 'TODAY' : passed ? '✓ done' : '·', cx + 33, cy + 32, 11, INK, 'normal', 'center');
  }
  // The four seasons of the year.
  SEASONS.forEach((sn, i) => {
    const sx = x + 16 + i * 132;
    const sy = y + 92;
    rr(ctx, sx, sy, 122, 20, 10);
    ctx.fillStyle = i === season ? sn.color : '#f3e6c8';
    ctx.fill();
    text(ctx, sn.name, sx + 61, sy + 11, 12, i === season ? '#ffffff' : '#8a6d3b', 'bold', 'center');
  });
}

// A small weather glyph, drawn with shapes so it never needs an emoji font.
function drawWeatherIcon(ctx, weather, x, y) {
  if (weather === 'sunny') {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    for (let a = 0; a < 8; a += 1) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * 12, y + Math.sin(ang) * 12);
      ctx.lineTo(x + Math.cos(ang) * 17, y + Math.sin(ang) * 17);
      ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = '#b9c4cc';
  for (const [dx, dy, r] of [[-8, 2, 7], [0, -3, 9], [8, 2, 7]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (weather === 'rain' || weather === 'storm') {
    ctx.fillStyle = '#5b9bd5';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + 13, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (weather === 'storm') {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 8);
    ctx.lineTo(x - 3, y + 18);
    ctx.lineTo(x + 1, y + 18);
    ctx.lineTo(x - 2, y + 26);
    ctx.lineTo(x + 6, y + 14);
    ctx.lineTo(x + 2, y + 14);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWeather(ctx, state) {
  const x = SIDEBAR.x;
  const y = SIDEBAR.y + 500;
  panel(ctx, x, y, SIDEBAR.w, 52);
  const w = state.weather;
  drawWeatherIcon(ctx, w, x + 24, y + 16);
  const note = w === 'rain' || w === 'storm'
    ? 'Rain waters every bed for free!'
    : w === 'sunny' ? 'Sunny — soil dries fast, keep watering.' : 'Cloudy — a gentle day for growing.';
  text(ctx, `Today: ${w[0].toUpperCase() + w.slice(1)}`, x + 56, y + 16, 14, INK);
  text(ctx, `Tomorrow: ${state.weatherTomorrow}  ·  ${note}`, x + 16, y + 36, 12, '#8a6d3b', 'normal');
}

// ---- top HUD ----

function drawHud(ctx, state) {
  ctx.fillStyle = GREEN_DARK;
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#1e4a1c';
  ctx.fillRect(0, 60, VIEW.width, 4);
  text(ctx, 'SUNPATCH GARDEN', 24, 24, 24, '#fff8e7');
  text(ctx, 'Plant · Water · Harvest · Sell — one season at a time', 24, 48, 12, '#bfe8a8', 'normal');
  const season = seasonOf(state.day);
  text(ctx, `Coins: ${state.coins}`, 560, 24, 20, GOLD);
  text(ctx, `Score: ${state.score}`, 560, 48, 13, '#fff8e7', 'normal');
  text(ctx, `Day ${state.day} / 28`, 760, 24, 20, '#fff8e7');
  text(ctx, SEASONS[season].name, 760, 48, 13, SEASONS[season].color, 'normal');
  // Goal progress bar.
  const gx = 940;
  const gw = 316;
  text(ctx, `Goal: ${state.coinsEarned}/${GOAL_COINS} coins earned`, gx, 18, 12, '#fff8e7', 'normal');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, gx, 28, gw, 14, 7);
  ctx.fill();
  ctx.fillStyle = GOLD;
  rr(ctx, gx, 28, gw * Math.min(1, state.coinsEarned / GOAL_COINS), 14, 7);
  ctx.fill();
  text(ctx, `Harvests ${state.harvests} · Lost ${state.lost}`, gx, 54, 12, '#bfe8a8', 'normal');
}

// ---- middle strip: gardener + log ----

function drawMiddle(ctx, state) {
  panel(ctx, 24, 482, 300, 158);
  text(ctx, 'YOUR GARDENER', 40, 500, 12, '#8a6d3b');
  drawGardener(ctx, 110, 566, 1.35);
  text(ctx, 'Pip the gardener', 200, 540, 14, INK);
  text(ctx, 'holds the watering', 200, 562, 12, '#8a6d3b', 'normal');
  text(ctx, 'can, always ready.', 200, 580, 12, '#8a6d3b', 'normal');
  text(ctx, `Tool: ${TOOLS[state.tool].name}`, 200, 606, 12, INK);

  panel(ctx, 336, 482, 340, 158);
  text(ctx, 'GARDEN LOG', 352, 500, 12, '#8a6d3b');
  state.log.slice(0, 4).forEach((line, i) => {
    text(ctx, line, 352, 524 + i * 26, 12, i === 0 ? INK : '#8a6d3b', i === 0 ? 'bold' : 'normal');
  });
}

// ---- bottom bar: help + day controls ----

function drawBottom(ctx, state) {
  ctx.fillStyle = GREEN_DARK;
  ctx.fillRect(0, 652, VIEW.width, 148);
  text(ctx, 'Click a bed to use your tool  ·  1–4 pick a seed  ·  W water  ·  P plant  ·  H harvest  ·  X shoo pests  ·  B buy a seed', 24, 686, 14, '#fff8e7', 'normal');
  text(ctx, 'Crops grow only on watered days. Dry beds wilt after 2 days. Aphids stop growth — shoo them! Out-of-season crops grow half speed.', 24, 712, 13, '#bfe8a8', 'normal');
  text(ctx, 'Seasons change what grows: plant what the season loves, sell the basket, and beat the 120-coin goal by the end of Autumn.', 24, 738, 13, '#bfe8a8', 'normal');
  // End Day button.
  const bx = VIEW.width - 268;
  const by = 676;
  rr(ctx, bx, by, 120, 52, 10);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'END DAY', bx + 60, by + 20, 16, INK, 'bold', 'center');
  text(ctx, '[Space]', bx + 60, by + 38, 11, '#8a6d3b', 'normal', 'center');
  hotspots.push({ kind: 'endday', x: bx, y: by, w: 120, h: 52 });
  // Restart button.
  const rx = VIEW.width - 132;
  rr(ctx, rx, by, 108, 52, 10);
  ctx.fillStyle = '#f3e6c8';
  ctx.fill();
  text(ctx, 'RESTART', rx + 54, by + 20, 14, INK, 'bold', 'center');
  text(ctx, '[R]', rx + 54, by + 38, 11, '#8a6d3b', 'normal', 'center');
  hotspots.push({ kind: 'restart', x: rx, y: by, w: 108, h: 52 });
}

// ---- overlays ----

function drawOverlay(ctx, title, lines, buttonLabel, buttonKind) {
  ctx.fillStyle = 'rgba(20,40,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 320, 150, 640, 460);
  text(ctx, title, 640, 200, 30, INK, 'bold', 'center');
  lines.forEach((line, i) => {
    text(ctx, line.text, 640, 252 + i * 34, line.size || 16, line.color || INK, line.weight || 'normal', 'center');
  });
  const bx = 640 - 110;
  const by = 540;
  rr(ctx, bx, by, 220, 52, 10);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, buttonLabel, 640, by + 27, 17, INK, 'bold', 'center');
  hotspots.push({ kind: buttonKind, x: bx, y: by, w: 220, h: 52 });
}

function drawSeasonOverlay(ctx, state) {
  const r = state.seasonReport;
  drawOverlay(ctx, `${r.season} is over!`, [
    { text: `Coins earned so far: ${r.coinsEarned}  ·  Harvests: ${r.harvests}  ·  Crops lost: ${r.lost}`, size: 16 },
    { text: `Score: ${r.score}`, size: 18, weight: 'bold' },
    { text: 'A new season begins — new crops love the new weather.', size: 15, color: '#8a6d3b' },
    { text: 'Check the calendar: plant what this season loves.', size: 15, color: '#8a6d3b' },
  ], 'START NEXT SEASON →', 'continue');
}

function drawFinalOverlay(ctx, state) {
  const r = state.finalReport;
  drawOverlay(ctx, 'The year is done!', [
    { text: `Final score: ${r.score}  —  Grade ${r.grade}`, size: 22, weight: 'bold', color: '#2c5d2a' },
    { text: `Coins earned: ${r.coinsEarned} (goal ${GOAL_COINS}) — ${r.goalMet ? 'GOAL MET!' : 'goal missed, so close!'}`, size: 16 },
    { text: `Harvests: ${r.harvests}  ·  Perfect harvests: ${r.perfectHarvests}  ·  Crops lost: ${r.lost}`, size: 16 },
    { text: 'Thanks for tending Sunpatch Garden. Play again for a better grade!', size: 15, color: '#8a6d3b' },
  ], 'PLAY AGAIN', 'again');
}

// ---- the frame ----

export function render(ctx, state, t) {
  hotspots = [];
  // Grass background, tinted by the season.
  const season = SEASONS[seasonOf(state.day)];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(0.45, '#8fd35f');
  grad.addColorStop(1, '#6db844');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // A few grass tufts for texture.
  ctx.strokeStyle = 'rgba(44,93,42,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 173) % VIEW.width;
    const gy = 660 + ((i * 97) % 120);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 9);
    ctx.moveTo(gx + 4, gy);
    ctx.lineTo(gx + 8, gy - 9);
    ctx.stroke();
  }

  drawHud(ctx, state);
  text(ctx, 'YOUR GARDEN — click a bed to plant, water or harvest', GARDEN.x, 80, 14, '#ffffff');
  for (let i = 0; i < state.plots.length; i += 1) drawPlot(ctx, state, i, t);
  drawMiddle(ctx, state);
  drawTools(ctx, state);
  drawSeeds(ctx, state);
  drawBasket(ctx, state);
  drawCalendar(ctx, state);
  drawWeather(ctx, state);
  drawBottom(ctx, state);

  // Particles (water drops, harvest sparkles) float above everything.
  for (const p of state.particles) {
    if (p.kind === 'drop') {
      ctx.fillStyle = '#7fd4ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The watering can follows the mouse when the can is the active tool.
  if (state.tool === 'water' && state.mouse.x >= 0 && state.screen === 'play') {
    drawCan(ctx, state.mouse.x + 8, state.mouse.y - 6, 0.8, -0.2);
  }

  if (state.screen === 'season') drawSeasonOverlay(ctx, state);
  if (state.screen === 'final') drawFinalOverlay(ctx, state);
}

// Find what a click at canvas coordinates (x, y) hits.
export function hitTest(state, x, y) {
  for (const h of hotspots) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
