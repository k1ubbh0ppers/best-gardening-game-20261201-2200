// input.js — mouse and keyboard for Verdant Acres: every click and key,
// hit-tested against the geometry render.js lays out, with the little
// sounds and splashes that answer each action at once.

import { cropById } from './crops.js';
import {
  buySeed, clickPlot, endDay, plotAt, refillCan, say,
} from './garden.js';
import { layout, spawnDroplets, spawnFloater, spawnSparkles } from './render.js';
import { playHarvest, playPlant, playWater } from './audio.js';

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createView() {
  return {
    mouseX: 0, mouseY: 0, mouseInGarden: false,
    hoverBed: -1, hoverSlot: -1,
    muted: false, showStart: true,
  };
}

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

export function attachInput(canvas, state, view, hooks) {
  const L = layout();

  function pickPlot(x, y) {
    for (let b = 0; b < L.beds.length; b++) {
      for (let i = 0; i < L.beds[b].plots.length; i++) {
        if (inside(L.beds[b].plots[i], x, y)) return { bed: b, slot: i, rect: L.beds[b].plots[i] };
      }
    }
    return null;
  }

  function doEndDay() {
    if (state.over) return;
    endDay(state);
    hooks.onEndDay();
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = canvasPos(canvas, event);
    view.mouseX = x;
    view.mouseY = y;
    const hit = pickPlot(x, y);
    view.hoverBed = hit ? hit.bed : -1;
    view.hoverSlot = hit ? hit.slot : -1;
    view.mouseInGarden = !!hit;
  });

  canvas.addEventListener('mouseleave', () => {
    view.mouseInGarden = false;
    view.hoverBed = -1;
    view.hoverSlot = -1;
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = canvasPos(canvas, event);
    hooks.onFirstGesture();
    if (view.showStart) { view.showStart = false; return; }
    if (state.over) {
      if (y > 300 && y < 500) hooks.onRestart();
      return;
    }
    if (inside(L.endDay, x, y)) { doEndDay(); return; }
    if (inside(L.mute, x, y)) { view.muted = !view.muted; hooks.onMute(view.muted); return; }
    if (inside(L.pond, x, y)) {
      if (refillCan(state)) hooks.onRefill();
      return;
    }
    for (const row of L.seedRows) {
      if (inside(row, x, y)) {
        state.selectedSeed = row.crop.id;
        state.tool = 'seed';
        say(state, `${row.crop.name} selected — click an empty bed to plant. ${row.crop.blurb}`);
        return;
      }
    }
    for (const buy of L.buyButtons) {
      if (inside(buy, x, y)) {
        if (buySeed(state, buy.crop.id)) hooks.onBuy();
        return;
      }
    }
    for (const tool of L.tools) {
      if (inside(tool, x, y)) {
        state.tool = tool.id;
        say(state, tool.id === 'can' ? 'Watering can in hand — click a crop to water it.'
          : tool.id === 'shovel' ? 'Shovel in hand — click a crop to dig it up.'
          : tool.id === 'harvest' ? 'Harvest in hand — click a ripe crop to pick it.'
          : 'Seeds in hand — pick a packet, then click an empty bed.');
        return;
      }
    }
    const hit = pickPlot(x, y);
    if (hit) {
      const before = plotAt(state, hit.bed, hit.slot);
      const wasRipe = before.cropId && !before.withered
        && (() => { const c = cropById(before.cropId); return c && before.progress >= c.growDays; })();
      const result = clickPlot(state, hit.bed, hit.slot);
      const cx = hit.rect.x + hit.rect.w / 2;
      const cy = hit.rect.y + hit.rect.h / 2;
      if (result === 'planted') { playPlant(view.muted); spawnSparkles(cx, cy, '#8fce62'); }
      else if (result === 'watered') { playWater(view.muted); spawnDroplets(cx, cy); }
      else if (result === 'harvested') {
        playHarvest(view.muted);
        spawnSparkles(cx, cy, '#ffd23e');
        spawnFloater(cx, cy - 20, '+coins', '#ffd23e');
      }
      if (wasRipe && result === 'harvested') hooks.onHarvest();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (view.showStart) {
      if (event.key === 'Enter' || event.key === ' ') { view.showStart = false; }
      return;
    }
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '6') {
      const byKey = { 1: 'sunpetal', 2: 'carrot', 3: 'starflower', 4: 'tomato', 5: 'pumpkin', 6: 'moonberry' }[key];
      state.selectedSeed = byKey;
      state.tool = 'seed';
      const c = cropById(byKey);
      say(state, `${c.name} selected — click an empty bed to plant. ${c.blurb}`);
    } else if (key === 'w') { state.tool = 'can'; say(state, 'Watering can in hand — click a crop to water it.'); }
    else if (key === 'x') { state.tool = 'shovel'; say(state, 'Shovel in hand — click a crop to dig it up.'); }
    else if (key === 'h') { state.tool = 'harvest'; say(state, 'Harvest in hand — click a ripe crop to pick it.'); }
    else if (key === 'r') { if (refillCan(state)) hooks.onRefill(); }
    else if (key === 'm') { view.muted = !view.muted; hooks.onMute(view.muted); }
    else if (key === 'enter') { doEndDay(); }
    else if (key === 'n' && state.over) { hooks.onRestart(); }
  });
}
