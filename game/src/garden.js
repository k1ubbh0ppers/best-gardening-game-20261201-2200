// garden.js — the state of Verdant Acres and the rules that move it:
// planting, watering, the night's growth, weather, the market and the year.

import { CROPS, SEASONS, cropById, dailyGrowth, isRipe, sellPrice } from './crops.js';

export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // a 28-day year
export const CAN_CAPACITY = 8;
export const YEAR_GOAL_COINS = 200;
export const BED_COUNT = 4;
export const PLOTS_PER_BED = 6;

export function emptyPlot() {
  return { cropId: null, progress: 0, water: 0, dryStreak: 0, withered: false, justPlanted: 0 };
}

export function newGarden() {
  const plots = [];
  for (let b = 0; b < BED_COUNT; b++) {
    for (let i = 0; i < PLOTS_PER_BED; i++) plots.push(emptyPlot());
  }
  return {
    day: 1, // 1..28 across the year
    coins: 45,
    earned: 0,
    harvested: 0,
    planted: 0,
    wateredCount: 0,
    canWater: CAN_CAPACITY,
    weather: 'sunny', // sunny | rain | cloudy
    seeds: { sunpetal: 3, carrot: 2, tomato: 1, starflower: 0, pumpkin: 0, moonberry: 0 },
    basket: { sunpetal: 0, carrot: 0, tomato: 0, starflower: 0, pumpkin: 0, moonberry: 0 },
    plots,
    selectedSeed: 'sunpetal',
    tool: 'seed', // seed | can | shovel | harvest
    over: false,
    message: 'Welcome to Verdant Acres! Pick a seed, click a bed to plant.',
    messageAge: 0,
    nightReport: null,
  };
}

export function seasonIndex(state) {
  return Math.min(SEASON_COUNT - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(state) {
  return ((state.day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonOf(state) {
  return SEASONS[seasonIndex(state)];
}

export function plotAt(state, bed, slot) {
  return state.plots[bed * PLOTS_PER_BED + slot];
}

export function say(state, text) {
  state.message = text;
  state.messageAge = 0;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost}c). Harvest something first!`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.selectedSeed = cropId;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

export function plantSeed(state, bed, slot) {
  const plot = plotAt(state, bed, slot);
  if (!plot || plot.cropId) return 'occupied';
  const crop = cropById(state.selectedSeed);
  if (!crop) return 'noseed';
  if ((state.seeds[crop.id] || 0) <= 0) {
    say(state, `Out of ${crop.name} seeds — buy more in the seed shop.`);
    return 'noseed';
  }
  state.seeds[crop.id] -= 1;
  plot.cropId = crop.id;
  plot.progress = 0;
  plot.water = 0;
  plot.dryStreak = 0;
  plot.withered = false;
  plot.justPlanted = 1;
  state.planted += 1;
  say(state, `Planted ${crop.name}. Water it so it grows overnight!`);
  return 'planted';
}

export function waterPlot(state, bed, slot) {
  const plot = plotAt(state, bed, slot);
  if (!plot || !plot.cropId || plot.withered) return 'empty';
  if (state.canWater <= 0) {
    say(state, 'The watering can is empty! Click the pond to refill it.');
    return 'dry-can';
  }
  if (plot.water >= 2) {
    say(state, 'That soil is soaked already. Let it drink overnight.');
    return 'soaked';
  }
  state.canWater -= 1;
  plot.water = 2;
  plot.dryStreak = 0;
  state.wateredCount += 1;
  return 'watered';
}

export function refillCan(state) {
  if (state.canWater >= CAN_CAPACITY) {
    say(state, 'The can is already full.');
    return false;
  }
  state.canWater = CAN_CAPACITY;
  say(state, 'Can refilled at the pond. Splash away!');
  return true;
}

export function harvestPlot(state, bed, slot) {
  const plot = plotAt(state, bed, slot);
  if (!plot || !plot.cropId) return 'empty';
  const crop = cropById(plot.cropId);
  if (plot.withered) {
    say(state, `Cleared a withered ${crop.name}. Water crops daily to keep them alive.`);
    Object.assign(plot, emptyPlot());
    return 'cleared';
  }
  if (!isRipe(crop, plot.progress)) {
    say(state, `${crop.name} is not ripe yet — ${Math.ceil(crop.growDays - plot.progress)} day(s) to go.`);
    return 'unripe';
  }
  const price = sellPrice(crop, seasonIndex(state));
  state.coins += price;
  state.earned += price;
  state.harvested += 1;
  state.basket[crop.id] = (state.basket[crop.id] || 0) + 1;
  Object.assign(plot, emptyPlot());
  say(state, `Harvested ${crop.name} for ${price} coins${crop.favSeason === seasonIndex(state) ? ' — season favourite bonus!' : ''}!`);
  return 'harvested';
}

export function clearPlot(state, bed, slot) {
  const plot = plotAt(state, bed, slot);
  if (!plot || !plot.cropId) return 'empty';
  const crop = cropById(plot.cropId);
  Object.assign(plot, emptyPlot());
  say(state, `Dug up the ${crop.name}. The bed is ready for something new.`);
  return 'cleared';
}

/** What a click on a plot does, by the tool in hand. Ripe crops always harvest. */
export function clickPlot(state, bed, slot) {
  const plot = plotAt(state, bed, slot);
  if (!plot) return 'empty';
  if (plot.cropId && !plot.withered) {
    const crop = cropById(plot.cropId);
    if (isRipe(crop, plot.progress)) return harvestPlot(state, bed, slot);
  }
  if (state.tool === 'can') return waterPlot(state, bed, slot);
  if (state.tool === 'shovel') return clearPlot(state, bed, slot);
  if (state.tool === 'harvest') return harvestPlot(state, bed, slot);
  return plantSeed(state, bed, slot);
}

function rollWeather(rng) {
  const r = rng();
  if (r < 0.25) return 'rain';
  if (r < 0.42) return 'cloudy';
  return 'sunny';
}

/** End the day: rain waters everything, crops grow, dry crops suffer. */
export function endDay(state, rng = Math.random) {
  if (state.over) return;
  const season = seasonIndex(state);
  const rained = state.weather === 'rain';
  let grown = 0;
  let withered = 0;
  let ripened = 0;
  for (const plot of state.plots) {
    if (!plot.cropId || plot.withered) continue;
    const crop = cropById(plot.cropId);
    const wasRipe = isRipe(crop, plot.progress);
    const watered = rained || plot.water > 0;
    plot.progress += dailyGrowth(crop, season, watered);
    if (plot.progress > crop.growDays) plot.progress = crop.growDays;
    if (watered) {
      plot.water = Math.max(0, plot.water - 1);
      plot.dryStreak = 0;
    } else {
      plot.dryStreak += 1;
      if (plot.dryStreak >= 2) {
        plot.withered = true;
        withered += 1;
        continue;
      }
    }
    if (plot.progress > 0) grown += 1;
    if (!wasRipe && isRipe(crop, plot.progress)) ripened += 1;
  }
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.day = TOTAL_DAYS;
    state.over = true;
    state.nightReport = {
      grown, withered, ripened,
      text: `The year is done! ${state.harvested} crops harvested, ${state.earned} coins earned.`,
    };
    say(state, state.nightReport.text);
    return;
  }
  state.weather = rollWeather(rng);
  const bits = [];
  if (rained) bits.push('Rain watered every bed for free');
  if (ripened > 0) bits.push(`${ripened} crop${ripened > 1 ? 's' : ''} ripened overnight`);
  if (withered > 0) bits.push(`${withered} crop${withered > 1 ? 's' : ''} withered from thirst`);
  if (bits.length === 0) bits.push(grown > 0 ? 'Your crops stretched a little taller' : 'A quiet night in the garden');
  state.nightReport = { grown, withered, ripened, text: bits.join('. ') + '.' };
  say(state, `Day ${state.day} — ${seasonOf(state).name}. ${state.nightReport.text}`);
}

export function basketTotal(state) {
  return CROPS.reduce((n, c) => n + (state.basket[c.id] || 0), 0);
}

export function ripeCount(state) {
  let n = 0;
  for (const plot of state.plots) {
    if (!plot.cropId || plot.withered) continue;
    const crop = cropById(plot.cropId);
    if (isRipe(crop, plot.progress)) n += 1;
  }
  return n;
}
