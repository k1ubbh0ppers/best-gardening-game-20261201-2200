// main.js — boots Verdant Acres: builds the garden (or a staged `?shot=`
// garden for screenshots), wires input and sound, and runs the draw loop.

import { newGarden } from './garden.js';
import { drawGame, stepEffects, W, H } from './render.js';
import { attachInput, createView } from './input.js';
import { ensureAudio, playCoin, playDay } from './audio.js';
import { stateForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const staged = stateForShot(window.location.search);
const state = staged || newGarden();
const view = createView();
if (staged) view.showStart = false;
// A staged shot parks the watering can over a ripe bed so the cover shows
// the can in hand, mid-splash, the way a player holds it.
if (new URLSearchParams(window.location.search).get('shot') === 'cover') {
  view.mouseX = 1016;
  view.mouseY = 160;
  view.mouseInGarden = true;
  view.hoverBed = 0;
  view.hoverSlot = 4;
}
if (new URLSearchParams(window.location.search).get('shot') === 'winter') {
  view.mouseX = 680;
  view.mouseY = 318;
  view.mouseInGarden = true;
  view.hoverBed = 1;
  view.hoverSlot = 2;
}

attachInput(canvas, state, view, {
  onFirstGesture: () => ensureAudio(),
  onEndDay: () => playDay(view.muted),
  onHarvest: () => playCoin(view.muted),
  onBuy: () => playCoin(view.muted),
  onRefill: () => playDay(view.muted),
  onMute: () => {},
  onRestart: () => {
    // Keep the same object so the input handlers already holding it see the
    // fresh year; replacing the binding would leave them on the old garden.
    Object.assign(state, newGarden());
    view.showStart = false;
  },
});

let last = performance.now();
let t = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  state.messageAge += dt;
  stepEffects(dt);
  ctx.clearRect(0, 0, W, H);
  drawGame(ctx, state, view, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
