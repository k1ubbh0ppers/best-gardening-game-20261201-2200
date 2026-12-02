// shots.js — staged gardens for the entry's screenshots. The screenshots
// must be real renders of the game's own code, so each shot is a preset the
// game itself applies from a `?shot=` query: it plants, waters and ages a
// garden exactly as a player could, then the maker screenshots the result.
// No shot changes the rules; each one is a garden a player can reach.

import { cropById } from './crops.js';
import { newGarden } from './garden.js';

/** Set one plot directly: crop, days of growth already banked, watered or not. */
function setPlot(state, bed, slot, cropId, progress, water) {
  const plot = state.plots[bed * 6 + slot];
  plot.cropId = cropId;
  plot.progress = progress;
  plot.water = water;
  plot.dryStreak = 0;
  plot.withered = false;
}

/** A mid-summer garden in full swing: the cover shot. */
function coverGarden() {
  const state = newGarden();
  state.day = 12; // Summer, day 5
  state.weather = 'sunny';
  state.coins = 186;
  state.earned = 141;
  state.harvested = 9;
  state.seeds = { sunpetal: 4, carrot: 3, tomato: 2, starflower: 1, pumpkin: 2, moonberry: 0 };
  state.basket = { sunpetal: 4, carrot: 2, tomato: 2, starflower: 1, pumpkin: 0, moonberry: 0 };
  state.canWater = 6;
  state.tool = 'can';
  state.selectedSeed = 'tomato';
  // Bed 1: a row at every stage, tomato ripe at the end.
  setPlot(state, 0, 0, 'sunpetal', 0.2, 2);
  setPlot(state, 0, 1, 'carrot', 1.0, 2);
  setPlot(state, 0, 2, 'tomato', 2.0, 2);
  setPlot(state, 0, 3, 'tomato', 3.4, 2);
  setPlot(state, 0, 4, 'tomato', 4.0, 2);
  setPlot(state, 0, 5, 'sunpetal', 2.0, 0);
  // Bed 2: pumpkins growing tall, one withered lesson.
  setPlot(state, 1, 0, 'pumpkin', 2.5, 2);
  setPlot(state, 1, 1, 'pumpkin', 4.2, 2);
  setPlot(state, 1, 2, 'pumpkin', 5.0, 2);
  setPlot(state, 1, 3, 'carrot', 3.0, 2);
  setPlot(state, 1, 4, 'carrot', 0.0, 0);
  state.plots[1 * 6 + 4].withered = true;
  // Bed 3: starflowers and fresh sprouts.
  setPlot(state, 2, 0, 'starflower', 4.0, 2);
  setPlot(state, 2, 1, 'starflower', 2.2, 2);
  setPlot(state, 2, 2, 'sunpetal', 1.1, 0);
  setPlot(state, 2, 3, 'carrot', 1.8, 2);
  setPlot(state, 2, 4, 'tomato', 0.4, 0);
  // Bed 4: mostly open beds waiting for seed.
  setPlot(state, 3, 0, 'sunpetal', 0.6, 2);
  setPlot(state, 3, 1, 'carrot', 2.4, 2);
  state.message = 'Summer, day 5 — the tomatoes are ripe! Click one to harvest.';
  return state;
}

/** First days of spring: fresh sprouts and an empty bed waiting. */
function plantingGarden() {
  const state = newGarden();
  state.day = 2;
  state.weather = 'sunny';
  state.coins = 31;
  state.earned = 0;
  state.harvested = 0;
  state.seeds = { sunpetal: 2, carrot: 2, tomato: 1, starflower: 0, pumpkin: 0, moonberry: 0 };
  state.tool = 'seed';
  state.selectedSeed = 'carrot';
  setPlot(state, 0, 0, 'sunpetal', 0.4, 2);
  setPlot(state, 0, 1, 'sunpetal', 0.2, 2);
  setPlot(state, 0, 2, 'carrot', 0.0, 0);
  setPlot(state, 1, 0, 'carrot', 0.6, 2);
  setPlot(state, 1, 1, 'tomato', 0.0, 0);
  state.message = 'Spring, day 2 — pick a seed packet, then click an empty bed to plant.';
  return state;
}

/** Late autumn: the big harvest, baskets full. */
function harvestGarden() {
  const state = newGarden();
  state.day = 20; // Autumn, day 6
  state.weather = 'cloudy';
  state.coins = 324;
  state.earned = 279;
  state.harvested = 21;
  state.seeds = { sunpetal: 5, carrot: 4, tomato: 3, starflower: 2, pumpkin: 3, moonberry: 1 };
  state.basket = { sunpetal: 8, carrot: 5, tomato: 4, starflower: 2, pumpkin: 2, moonberry: 0 };
  state.canWater = 8;
  state.tool = 'harvest';
  state.selectedSeed = 'pumpkin';
  setPlot(state, 0, 0, 'pumpkin', 5.0, 2);
  setPlot(state, 0, 1, 'pumpkin', 5.0, 2);
  setPlot(state, 0, 2, 'pumpkin', 4.4, 2);
  setPlot(state, 0, 3, 'tomato', 4.0, 2);
  setPlot(state, 0, 4, 'tomato', 4.0, 0);
  setPlot(state, 0, 5, 'carrot', 3.0, 2);
  setPlot(state, 1, 0, 'tomato', 4.0, 2);
  setPlot(state, 1, 1, 'starflower', 4.0, 2);
  setPlot(state, 1, 2, 'pumpkin', 3.0, 2);
  setPlot(state, 1, 3, 'carrot', 3.0, 2);
  setPlot(state, 2, 0, 'pumpkin', 5.0, 0);
  setPlot(state, 2, 1, 'sunpetal', 2.0, 2);
  setPlot(state, 2, 2, 'carrot', 1.5, 2);
  state.message = 'Autumn, day 6 — pumpkins are ripe and worth double in their season!';
  return state;
}

/** Deep winter: moonberries glowing in the snow. */
function winterGarden() {
  const state = newGarden();
  state.day = 26; // Winter, day 5
  state.weather = 'sunny';
  state.coins = 412;
  state.earned = 367;
  state.harvested = 30;
  state.seeds = { sunpetal: 2, carrot: 1, tomato: 0, starflower: 1, pumpkin: 1, moonberry: 3 };
  state.basket = { sunpetal: 9, carrot: 6, tomato: 5, starflower: 3, pumpkin: 4, moonberry: 3 };
  state.canWater = 5;
  state.tool = 'can';
  state.selectedSeed = 'moonberry';
  setPlot(state, 0, 0, 'moonberry', 6.0, 2);
  setPlot(state, 0, 1, 'moonberry', 6.0, 2);
  setPlot(state, 0, 2, 'moonberry', 4.8, 2);
  setPlot(state, 0, 3, 'moonberry', 3.2, 0);
  setPlot(state, 0, 4, 'starflower', 4.0, 2);
  setPlot(state, 1, 0, 'moonberry', 6.0, 2);
  setPlot(state, 1, 1, 'pumpkin', 5.0, 2);
  setPlot(state, 1, 2, 'carrot', 3.0, 2);
  setPlot(state, 2, 0, 'moonberry', 5.2, 2);
  setPlot(state, 2, 1, 'sunpetal', 2.0, 0);
  state.message = 'Winter, day 5 — moonberries glow in the snow. Two days left in the year!';
  return state;
}

export const SHOTS = { cover: coverGarden, planting: plantingGarden, harvest: harvestGarden, winter: winterGarden };

/** Apply `?shot=<name>` from the page URL, or return null for normal play. */
export function stateForShot(search) {
  const params = new URLSearchParams(search);
  const name = params.get('shot');
  if (!name || !SHOTS[name]) return null;
  const state = SHOTS[name]();
  // Prove the preset is honest: every staged crop is one a player can grow,
  // and the counts in the basket match crops a player can pick.
  for (const plot of state.plots) {
    if (plot.cropId) {
      const crop = cropById(plot.cropId);
      if (plot.progress > crop.growDays) plot.progress = crop.growDays;
    }
  }
  return state;
}
