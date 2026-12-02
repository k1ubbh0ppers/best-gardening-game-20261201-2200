// render.js — everything the eye sees in Verdant Acres, drawn on one canvas:
// the season-tinted garden, beds with crops at every growth stage, the seed
// shop and harvest basket, the season calendar, the tool belt, the watering
// can in hand, and the little life on top (bees, clouds, droplets, sparkles).

import { CROPS, SEASONS, cropById, isRipe, sellPrice, stageFor } from './crops.js';
import {
  BED_COUNT, CAN_CAPACITY, DAYS_PER_SEASON, PLOTS_PER_BED, TOTAL_DAYS,
  YEAR_GOAL_COINS, basketTotal, dayInSeason, plotAt, ripeCount, seasonIndex, seasonOf,
} from './garden.js';

export const W = 1280;
export const H = 800;

const LEFT_W = 248;
const TOP_H = 64;
const BOTTOM_H = 64;
const GARDEN = { x: LEFT_W + 16, y: TOP_H + 16, w: W - LEFT_W - 32, h: H - TOP_H - BOTTOM_H - 32 };

// Transient visuals live here: droplets, sparkles, floating "+coins" texts,
// drifting clouds and two bees that never leave the garden.
const particles = [];
const floaters = [];
const clouds = [
  { x: 320, y: 92, s: 1.0, v: 6 }, { x: 700, y: 76, s: 0.7, v: 9 },
  { x: 1050, y: 100, s: 1.2, v: 5 },
];
const bees = [
  { x: 500, y: 300, a: 0.4, v: 0.9 }, { x: 900, y: 420, a: 2.4, v: 0.7 },
];

export function spawnDroplets(x, y) {
  for (let i = 0; i < 14; i++) {
    particles.push({
      kind: 'drop', x: x + (Math.random() - 0.5) * 46, y: y - 10 - Math.random() * 26,
      vy: 90 + Math.random() * 70, life: 0.55 + Math.random() * 0.25, age: 0,
    });
  }
}

export function spawnSparkles(x, y, color = '#ffd23e') {
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2;
    particles.push({
      kind: 'spark', x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 30,
      life: 0.6, age: 0, color,
    });
  }
}

export function spawnFloater(x, y, text, color = '#fff3b0') {
  floaters.push({ x, y, text, color, age: 0, life: 1.2 });
}

export function stepEffects(dt) {
  for (const p of particles) {
    p.age += dt;
    if (p.kind === 'drop') p.y += p.vy * dt;
    else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; }
  }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].age >= particles[i].life) particles.splice(i, 1);
  for (const f of floaters) { f.age += dt; f.y -= 34 * dt; }
  for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].age >= floaters[i].life) floaters.splice(i, 1);
  for (const c of clouds) { c.x += c.v * dt; if (c.x > W + 90) c.x = LEFT_W - 90; }
  for (const b of bees) {
    b.a += (Math.random() - 0.5) * 0.9;
    b.x += Math.cos(b.a) * 46 * b.v * dt;
    b.y += Math.sin(b.a) * 34 * b.v * dt;
    if (b.x < GARDEN.x + 20) b.a = 0;
    if (b.x > W - 20) b.a = Math.PI;
    if (b.y < GARDEN.y + 20) b.a = Math.PI / 2;
    if (b.y > GARDEN.y + GARDEN.h - 20) b.a = -Math.PI / 2;
  }
}

/** Geometry of every clickable thing, shared with input.js. */
export function layout() {
  const bedGap = 10;
  const bedH = (GARDEN.h - bedGap * (BED_COUNT - 1)) / BED_COUNT;
  const beds = [];
  for (let b = 0; b < BED_COUNT; b++) {
    const bx = GARDEN.x;
    const by = GARDEN.y + b * (bedH + bedGap);
    const plotGap = 8;
    const plotW = (GARDEN.w - plotGap * (PLOTS_PER_BED - 1)) / PLOTS_PER_BED;
    const plots = [];
    for (let i = 0; i < PLOTS_PER_BED; i++) {
      plots.push({ x: bx + 8 + i * (plotW + plotGap), y: by + 8, w: plotW - 16, h: bedH - 16 });
    }
    beds.push({ x: bx, y: by, w: GARDEN.w, h: bedH, plots });
  }
  const tools = [
    { id: 'seed', label: 'Seeds', key: '1-6' },
    { id: 'can', label: 'Watering Can', key: 'W' },
    { id: 'shovel', label: 'Shovel', key: 'X' },
    { id: 'harvest', label: 'Harvest', key: 'H' },
  ].map((t, i) => ({ ...t, x: LEFT_W + 16 + i * 108, y: H - BOTTOM_H + 10, w: 100, h: 44 }));
  return {
    beds,
    endDay: { x: W - 168, y: 10, w: 152, h: 44 },
    pond: { x: 16, y: 636, w: LEFT_W - 32, h: 74 },
    seedRows: CROPS.map((c, i) => ({ crop: c, x: 12, y: 118 + i * 58, w: LEFT_W - 24, h: 52 })),
    buyButtons: CROPS.map((c, i) => ({ crop: c, x: LEFT_W - 66, y: 118 + i * 58 + 12, w: 46, h: 28 })),
    tools,
    mute: { x: W - 218, y: 10, w: 44, h: 44 },
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawCloud(ctx, x, y, s, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 20 * s, 0, Math.PI * 2);
  ctx.arc(x + 22 * s, y - 8 * s, 16 * s, 0, Math.PI * 2);
  ctx.arc(x + 44 * s, y, 18 * s, 0, Math.PI * 2);
  ctx.arc(x + 22 * s, y + 6 * s, 18 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, baseY, scale, t, withered) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  if (withered) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-8, -22);
    ctx.moveTo(0, 0); ctx.lineTo(7, -18);
    ctx.moveTo(0, 0); ctx.lineTo(0, -26);
    ctx.stroke();
    ctx.fillStyle = '#a0824a';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕', 0, -30);
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#5d4037';
    for (const [dx, dy] of [[-6, -2], [5, -4], [0, -1]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }
  // Stem with a gentle sway.
  const sway = Math.sin(t * 1.6 + cx * 0.05) * (stage >= 3 ? 2.2 : 1.2);
  const hgt = [0, 16, 28, 40, 44][stage];
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = stage >= 3 ? 4 : 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway, -hgt * 0.5, sway * 1.4, -hgt);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  const leafY = -hgt * (stage >= 3 ? 0.55 : 0.4);
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 7, leafY);
    ctx.rotate(dir * 0.7);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (stage >= 2) {
    ctx.fillStyle = crop.leaf;
    ctx.save();
    ctx.translate(-sway * 0.4, -hgt * 0.8);
    ctx.rotate(-0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (stage >= 3) {
    // Buds, then the crop's own flower or fruit.
    const topX = sway * 1.4;
    const topY = -hgt;
    if (stage === 3) {
      ctx.fillStyle = crop.petal;
      ctx.beginPath(); ctx.arc(topX, topY, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.core;
      ctx.beginPath(); ctx.arc(topX, topY, 2.2, 0, Math.PI * 2); ctx.fill();
    } else {
      const glow = 0.5 + 0.5 * Math.sin(t * 2.4);
      ctx.save();
      ctx.globalAlpha = 0.25 + glow * 0.2;
      ctx.fillStyle = crop.petal;
      ctx.beginPath(); ctx.arc(topX, topY - 4, 15, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (crop.id === 'pumpkin') {
        ctx.fillStyle = crop.petal;
        ctx.beginPath(); ctx.ellipse(topX, topY - 4, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c85a00';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(topX, topY - 14); ctx.quadraticCurveTo(topX - 3, topY - 4, topX, topY + 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(topX, topY - 14); ctx.quadraticCurveTo(topX + 3, topY - 4, topX, topY + 6); ctx.stroke();
      } else if (crop.id === 'carrot') {
        ctx.fillStyle = crop.petal;
        ctx.beginPath(); ctx.moveTo(topX - 7, topY - 8); ctx.lineTo(topX + 7, topY - 8); ctx.lineTo(topX, topY + 8); ctx.closePath(); ctx.fill();
      } else if (crop.id === 'moonberry') {
        ctx.fillStyle = crop.core;
        for (const [dx, dy] of [[-8, -6], [8, -8], [0, -2]]) {
          ctx.beginPath(); ctx.arc(topX + dx, topY + dy, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = crop.petal;
        ctx.beginPath(); ctx.arc(topX, topY - 6, 3, 0, Math.PI * 2); ctx.fill();
      } else {
        // Flowering crops: five petals around a bright core.
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          ctx.fillStyle = crop.petal;
          ctx.beginPath(); ctx.arc(topX + Math.cos(a) * 7, topY - 4 + Math.sin(a) * 7, 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = crop.core;
        ctx.beginPath(); ctx.arc(topX, topY - 4, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      // Ripe crops invite the click: a soft bobbing arrow.
      const bob = Math.sin(t * 3) * 3;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.moveTo(topX, topY - 30 + bob); ctx.lineTo(topX - 6, topY - 38 + bob); ctx.lineTo(topX + 6, topY - 38 + bob);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.fillStyle = '#5b8c5a';
  rr(ctx, -26, -14, 44, 26, 8); ctx.fill();
  ctx.fillStyle = '#4a7a49';
  ctx.fillRect(-26, -14, 44, 7);
  ctx.strokeStyle = '#4a7a49';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(38, -22); ctx.stroke();
  ctx.fillStyle = '#7fb069';
  ctx.beginPath(); ctx.arc(40, -23, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3e6b3d';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-30, -2, 10, Math.PI * 0.6, Math.PI * 1.6); ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(-4, -18, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawGame(ctx, state, view, t) {
  const L = layout();
  const season = seasonOf(state);
  const si = seasonIndex(state);

  // ---- sky and ground ----
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.55, '#e8f3d8');
  sky.addColorStop(1, season.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (const c of clouds) drawCloud(ctx, c.x, c.y, c.s, 0.85);
  // Sun.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1170, 116, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
  ctx.beginPath(); ctx.arc(1170, 116, 44, 0, Math.PI * 2); ctx.fill();

  // ---- garden beds ----
  for (let b = 0; b < BED_COUNT; b++) {
    const bed = L.beds[b];
    ctx.fillStyle = '#8a5a33';
    rr(ctx, bed.x, bed.y, bed.w, bed.h, 12); ctx.fill();
    ctx.fillStyle = '#a9743f';
    rr(ctx, bed.x + 4, bed.y + 4, bed.w - 8, bed.h - 8, 9); ctx.fill();
    text(ctx, `Bed ${b + 1}`, bed.x + 14, bed.y + 16, 11, 'rgba(255,255,255,0.75)', 'left', '700');
    for (let i = 0; i < PLOTS_PER_BED; i++) {
      const p = bed.plots[i];
      const plot = plotAt(state, b, i);
      const wet = plot.water > 0;
      ctx.fillStyle = wet ? '#4a3220' : '#6b4a2f';
      rr(ctx, p.x, p.y, p.w, p.h, 8); ctx.fill();
      // Furrows.
      ctx.strokeStyle = wet ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 2;
      for (let fy = 1; fy <= 3; fy++) {
        ctx.beginPath();
        ctx.moveTo(p.x + 10, p.y + (p.h / 4) * fy);
        ctx.lineTo(p.x + p.w - 10, p.y + (p.h / 4) * fy);
        ctx.stroke();
      }
      if (wet) {
        ctx.fillStyle = 'rgba(120, 180, 255, 0.5)';
        for (const [dx, dy] of [[14, 12], [p.w - 18, 20], [p.w / 2, p.h - 14]]) {
          ctx.beginPath(); ctx.ellipse(p.x + dx, p.y + dy, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (plot.cropId) {
        const crop = cropById(plot.cropId);
        const stage = stageFor(crop, plot.progress);
        drawPlant(ctx, crop, stage, p.x + p.w / 2, p.y + p.h - 12, 1.35, t, plot.withered);
        if (isRipe(crop, plot.progress) && !plot.withered) {
          ctx.fillStyle = 'rgba(255, 243, 176, 0.9)';
          rr(ctx, p.x + p.w / 2 - 34, p.y + 4, 68, 18, 9); ctx.fill();
          text(ctx, 'RIPE!', p.x + p.w / 2, p.y + 13, 11, '#7a4d00', 'center', '800');
        } else if (!plot.withered && stage > 0) {
          const pct = Math.min(1, plot.progress / crop.growDays);
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          rr(ctx, p.x + 10, p.y + p.h - 10, p.w - 20, 5, 2.5); ctx.fill();
          ctx.fillStyle = '#8fce62';
          rr(ctx, p.x + 10, p.y + p.h - 10, (p.w - 20) * pct, 5, 2.5); ctx.fill();
        }
        if (plot.withered) {
          ctx.fillStyle = 'rgba(122, 77, 0, 0.9)';
          rr(ctx, p.x + p.w / 2 - 40, p.y + 4, 80, 18, 9); ctx.fill();
          text(ctx, 'WITHERED', p.x + p.w / 2, p.y + 13, 10, '#fff3b0', 'center', '800');
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '700 22px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', p.x + p.w / 2, p.y + p.h / 2);
      }
      // Hover highlight.
      if (view.hoverBed === b && view.hoverSlot === i) {
        ctx.strokeStyle = state.tool === 'can' ? '#7fb8ff' : '#ffd23e';
        ctx.lineWidth = 3;
        rr(ctx, p.x - 2, p.y - 2, p.w + 4, p.h + 4, 9); ctx.stroke();
      }
    }
  }

  // Bees over the beds.
  for (const bee of bees) {
    ctx.fillStyle = '#3a2f1d';
    ctx.beginPath(); ctx.ellipse(bee.x, bee.y, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(bee.x - 2, bee.y - 3, 4, 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(bee.x - 2, bee.y - 5, 4, 2.5, -0.5, 0, Math.PI * 2); ctx.stroke();
  }

  // ---- left panel: seed shop + harvest basket + pond ----
  ctx.fillStyle = 'rgba(46, 74, 47, 0.92)';
  rr(ctx, 0, TOP_H, LEFT_W, H - TOP_H, 0); ctx.fill();
  ctx.fillStyle = '#fff8e7';
  rr(ctx, 0, TOP_H, LEFT_W, 34, 0); ctx.fill();
  text(ctx, '🌱  SEED SHOP', 14, TOP_H + 17, 15, '#2e4a2f', 'left', '800');
  text(ctx, 'click a packet, then a bed', 14, TOP_H + 46, 11, 'rgba(255,248,231,0.75)');
  for (const row of L.seedRows) {
    const c = row.crop;
    const owned = state.seeds[c.id] || 0;
    const selected = state.selectedSeed === c.id && state.tool === 'seed';
    const afford = state.coins >= c.seedCost;
    ctx.fillStyle = selected ? '#ffd23e' : 'rgba(255,248,231,0.10)';
    rr(ctx, row.x, row.y, row.w, row.h, 9); ctx.fill();
    if (selected) { ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2; rr(ctx, row.x, row.y, row.w, row.h, 9); ctx.stroke(); }
    // Packet icon: a little sprout in the crop's colours.
    ctx.fillStyle = '#f7ead0';
    rr(ctx, row.x + 7, row.y + 8, 34, 36, 6); ctx.fill();
    drawPlant(ctx, c, 2, row.x + 24, row.y + 38, 0.62, t, false);
    text(ctx, `${c.key}  ${c.name}`, row.x + 48, row.y + 13, 14, '#fff8e7');
    text(ctx, `${c.growDays}d · ${c.sellPrice}c${c.favSeason === si ? ' ★' : ''}`, row.x + 48, row.y + 30, 11, 'rgba(255,248,231,0.75)');
    text(ctx, `×${owned}`, row.x + 48, row.y + 44, 12, owned > 0 ? '#8fce62' : '#e07b39', 'left', '800');
    const buy = L.buyButtons.find((bb) => bb.crop.id === c.id);
    ctx.fillStyle = afford ? '#7fb069' : 'rgba(255,255,255,0.18)';
    rr(ctx, buy.x, buy.y, buy.w, buy.h, 7); ctx.fill();
    text(ctx, `+${c.seedCost}c`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 11, '#ffffff', 'center', '800');
  }
  text(ctx, '🧺  HARVEST BASKET', 14, 500, 15, '#fff8e7', 'left', '800');
  const basketNames = CROPS.map((c) => `${c.name.slice(0, 4)}×${state.basket[c.id] || 0}`);
  text(ctx, basketNames.slice(0, 3).join('   '), 14, 524, 12, 'rgba(255,248,231,0.85)');
  text(ctx, basketNames.slice(3).join('   '), 14, 544, 12, 'rgba(255,248,231,0.85)');
  text(ctx, `Total picked: ${basketTotal(state)}`, 14, 566, 12, '#ffd23e');
  // Goal progress.
  text(ctx, `🎯  Year goal: ${YEAR_GOAL_COINS} coins`, 14, 596, 13, '#fff8e7', 'left', '800');
  const goalPct = Math.min(1, state.earned / YEAR_GOAL_COINS);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, 14, 606, LEFT_W - 28, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  rr(ctx, 14, 606, (LEFT_W - 28) * goalPct, 10, 5); ctx.fill();
  text(ctx, `${state.earned} / ${YEAR_GOAL_COINS} earned`, 14, 628, 11, 'rgba(255,248,231,0.75)');
  // Pond (click to refill the can).
  const pond = L.pond;
  ctx.fillStyle = '#7fb8d8';
  rr(ctx, pond.x, pond.y, pond.w, pond.h, 12); ctx.fill();
  ctx.fillStyle = '#4a90b8';
  ctx.beginPath(); ctx.ellipse(pond.x + 52, pond.y + 40, 36, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.ellipse(pond.x + 44, pond.y + 34, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  text(ctx, '💧 POND — refill', pond.x + 100, pond.y + 26, 13, '#12303f', 'left', '800');
  text(ctx, `Can: ${state.canWater}/${CAN_CAPACITY} · (R)`, pond.x + 100, pond.y + 50, 12, '#12303f');
  // Water level in the can icon.
  drawWateringCan(ctx, pond.x + 52, pond.y + 40, 0.55, -0.25);

  // ---- top bar ----
  ctx.fillStyle = 'rgba(46, 74, 47, 0.95)';
  ctx.fillRect(0, 0, W, TOP_H);
  text(ctx, '🌻 Verdant Acres', 16, 22, 24, '#ffd23e', 'left', '800');
  text(ctx, 'a tiny gardening game', 16, 46, 11, 'rgba(255,248,231,0.7)');
  text(ctx, `🪙 ${state.coins} coins`, 268, 32, 20, '#fff3b0', 'left', '800');
  // Season calendar: 7 day-dots + season name + weather.
  const calX = 470;
  text(ctx, `${season.name} · Day ${dayInSeason(state)}/7`, calX, 18, 14, '#ffffff', 'left', '800');
  for (let d = 0; d < DAYS_PER_SEASON; d++) {
    const dx = calX + 12 + d * 26;
    ctx.fillStyle = d < dayInSeason(state) ? season.color : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(dx, 42, d === dayInSeason(state) - 1 ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    if (d === dayInSeason(state) - 1) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(dx, 42, 10, 0, Math.PI * 2); ctx.stroke(); }
  }
  text(ctx, `Year day ${state.day}/${TOTAL_DAYS}`, calX + 200, 32, 12, 'rgba(255,255,255,0.8)');
  const weatherIcon = state.weather === 'rain' ? '🌧️ Rain' : state.weather === 'cloudy' ? '☁️ Cloudy' : '☀️ Sunny';
  text(ctx, weatherIcon, calX + 330, 32, 14, '#ffffff', 'left', '800');
  // Mute + End Day.
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  rr(ctx, L.mute.x, L.mute.y, L.mute.w, L.mute.h, 9); ctx.fill();
  text(ctx, view.muted ? '🔇' : '🔊', L.mute.x + 22, L.mute.y + 23, 18, '#fff', 'center');
  const ed = L.endDay;
  ctx.fillStyle = state.over ? 'rgba(255,255,255,0.2)' : '#e07b39';
  rr(ctx, ed.x, ed.y, ed.w, ed.h, 10); ctx.fill();
  text(ctx, state.over ? 'Year done ✓' : '🌙  End Day ⏎', ed.x + ed.w / 2, ed.y + 23, 15, '#ffffff', 'center', '800');

  // ---- bottom bar: tool belt + message ----
  ctx.fillStyle = 'rgba(46, 74, 47, 0.95)';
  ctx.fillRect(0, H - BOTTOM_H, W, BOTTOM_H);
  for (const tool of L.tools) {
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#ffd23e' : 'rgba(255,255,255,0.12)';
    rr(ctx, tool.x, tool.y, tool.w, tool.h, 9); ctx.fill();
    if (tool.id === 'can') {
      drawWateringCan(ctx, tool.x + 22, tool.y + 24, 0.5, -0.2);
      const frac = state.canWater / CAN_CAPACITY;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, tool.x + 40, tool.y + 32, 52, 7, 3.5); ctx.fill();
      ctx.fillStyle = '#7fb8ff';
      rr(ctx, tool.x + 40, tool.y + 32, 52 * frac, 7, 3.5); ctx.fill();
    }
    const labelX = tool.id === 'can' ? tool.x + 40 : tool.x + tool.w / 2;
    text(ctx, tool.label, labelX, tool.y + 15, 13, active ? '#2e4a2f' : '#fff8e7', tool.id === 'can' ? 'left' : 'center', '800');
    text(ctx, tool.key, tool.x + tool.w - 8, tool.y + 32, 10, active ? '#2e4a2f' : 'rgba(255,248,231,0.6)', 'right');
  }
  const msgX = LEFT_W + 16 + 4 * 108 + 16;
  text(ctx, state.message, msgX, H - BOTTOM_H + 32, 13, '#fff8e7');
  if (ripeCount(state) > 0) {
    text(ctx, `✨ ${ripeCount(state)} ripe — click to harvest!`, msgX, H - BOTTOM_H + 52, 11, '#ffd23e');
  }

  // ---- particles, floaters, can-in-hand ----
  for (const p of particles) {
    const a = 1 - p.age / p.life;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(127, 184, 255, ${a})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    text(ctx, f.text, f.x, f.y, 16, f.color, 'center', '800');
    ctx.globalAlpha = 1;
  }
  if (state.tool === 'can' && view.mouseInGarden) {
    drawWateringCan(ctx, view.mouseX, view.mouseY - 8, 0.8, -0.35);
  }
  if (state.tool === 'seed' && view.mouseInGarden) {
    const crop = cropById(state.selectedSeed);
    if (crop) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      drawPlant(ctx, crop, 1, view.mouseX, view.mouseY, 0.9, t, false);
      ctx.restore();
    }
  }

  // Winter snow.
  if (si === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 24; i++) {
      const sx = (i * 173 + t * 12) % (W - LEFT_W) + LEFT_W;
      const sy = (i * 97 + t * 30) % (H - TOP_H) + TOP_H;
      ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ---- overlays ----
  if (view.showStart) {
    ctx.fillStyle = 'rgba(20, 40, 22, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff8e7';
    rr(ctx, W / 2 - 330, H / 2 - 150, 660, 300, 16); ctx.fill();
    text(ctx, '🌻  Welcome to Verdant Acres', W / 2, H / 2 - 108, 30, '#2e4a2f', 'center', '800');
    text(ctx, 'Plant seeds, water them, and harvest before the year ends.', W / 2, H / 2 - 62, 16, '#4a5d3a', 'center');
    text(ctx, 'Crops love one season each — plant the favourite and it grows', W / 2, H / 2 - 34, 15, '#4a5d3a', 'center');
    text(ctx, 'half again as fast and sells for half again as much.', W / 2, H / 2 - 12, 15, '#4a5d3a', 'center');
    text(ctx, 'Click a seed packet, click a bed to plant. Water daily!', W / 2, H / 2 + 22, 15, '#4a5d3a', 'center');
    text(ctx, 'Keys: 1–6 seeds · W can · X shovel · H harvest · R refill · ⏎ end day', W / 2, H / 2 + 52, 14, '#7a6a4a', 'center');
    ctx.fillStyle = '#e07b39';
    rr(ctx, W / 2 - 110, H / 2 + 76, 220, 46, 10); ctx.fill();
    text(ctx, 'Start gardening →', W / 2, H / 2 + 100, 17, '#ffffff', 'center', '800');
  }
  if (state.over) {
    ctx.fillStyle = 'rgba(20, 40, 22, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff8e7';
    rr(ctx, W / 2 - 330, H / 2 - 150, 660, 300, 16); ctx.fill();
    text(ctx, '🎉  The year is done!', W / 2, H / 2 - 108, 30, '#2e4a2f', 'center', '800');
    text(ctx, `${state.harvested} crops harvested · ${state.earned} coins earned`, W / 2, H / 2 - 62, 17, '#4a5d3a', 'center');
    const verdict = state.earned >= YEAR_GOAL_COINS
      ? `Goal smashed! You beat ${YEAR_GOAL_COINS} coins — master gardener!`
      : `Goal was ${YEAR_GOAL_COINS} coins — plant the season favourites next year!`;
    text(ctx, verdict, W / 2, H / 2 - 30, 15, '#4a5d3a', 'center');
    text(ctx, 'Press N for a new year.', W / 2, H / 2 + 8, 15, '#7a6a4a', 'center');
    ctx.fillStyle = '#7fb069';
    rr(ctx, W / 2 - 110, H / 2 + 40, 220, 46, 10); ctx.fill();
    text(ctx, '↻  New year (N)', W / 2, H / 2 + 64, 17, '#ffffff', 'center', '800');
  }
}
