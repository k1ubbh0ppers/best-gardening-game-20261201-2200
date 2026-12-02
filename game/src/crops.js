// crops.js — every crop Verdant Acres can grow: its look, schedule and payoff.
// Six original crops. Each one pays off on a different schedule and loves one
// season: plant the season's favourite and it grows half again as fast and
// sells for half again as much, so the choice of what to plant now matters.

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#aee3f5', ground: '#8fce62' },
  { name: 'Summer', color: '#f2b705', sky: '#8fd4f7', ground: '#79c94f' },
  { name: 'Autumn', color: '#e07b39', sky: '#f5cf9a', ground: '#c9a24b' },
  { name: 'Winter', color: '#7fb3d5', sky: '#cfe4f2', ground: '#dfe9e4' },
];

export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', key: '1',
    seedCost: 3, sellPrice: 8, growDays: 2, favSeason: 0,
    blurb: 'Quick gold. Blooms in 2 days.',
    petal: '#ffd23e', core: '#e07b39', leaf: '#3f9e4d', stem: '#2f7d3a',
  },
  {
    id: 'carrot', name: 'Carrot', key: '2',
    seedCost: 4, sellPrice: 12, growDays: 3, favSeason: 1,
    blurb: 'Steady roots. Ready in 3 days.',
    petal: '#ff8c42', core: '#e86a1c', leaf: '#4caf50', stem: '#2f7d3a',
  },
  {
    id: 'starflower', name: 'Starflower', key: '3',
    seedCost: 7, sellPrice: 25, growDays: 4, favSeason: 0,
    blurb: 'Rare sparkle. Worth the wait.',
    petal: '#c9a7ff', core: '#fff3b0', leaf: '#3f9e4d', stem: '#2f7d3a',
  },
  {
    id: 'tomato', name: 'Tomato', key: '4',
    seedCost: 6, sellPrice: 18, growDays: 4, favSeason: 1,
    blurb: 'Heavy vines. Pick them ripe.',
    petal: '#ff5a4e', core: '#d63030', leaf: '#3f9e4d', stem: '#2f7d3a',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '5',
    seedCost: 8, sellPrice: 30, growDays: 5, favSeason: 2,
    blurb: 'Autumn giant. Big bed, big pay.',
    petal: '#ff9f1c', core: '#e07b39', leaf: '#4caf50', stem: '#2f7d3a',
  },
  {
    id: 'moonberry', name: 'Moonberry', key: '6',
    seedCost: 10, sellPrice: 45, growDays: 6, favSeason: 3,
    blurb: 'Winter glow. The grand prize.',
    petal: '#9fd8ff', core: '#eaf6ff', leaf: '#5aa469', stem: '#3a7d5c',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function cropByKey(key) {
  return CROPS.find((c) => c.key === key) || null;
}

/** Growth stage 0..4 from progress (0..growDays): seed, sprout, young, bush, ripe. */
export function stageFor(crop, progress) {
  if (!crop) return 0;
  const p = progress / crop.growDays;
  if (p <= 0.02) return 0;
  if (p < 0.35) return 1;
  if (p < 0.65) return 2;
  if (p < 1) return 3;
  return 4;
}

export function isRipe(crop, progress) {
  return crop && progress >= crop.growDays;
}

/** Sell price, with the season bonus when the crop loves this season. */
export function sellPrice(crop, seasonIndex) {
  if (!crop) return 0;
  return crop.favSeason === seasonIndex
    ? Math.round(crop.sellPrice * 1.5)
    : crop.sellPrice;
}

/** Days of growth a watered plot gains overnight (season favourite grows faster). */
export function dailyGrowth(crop, seasonIndex, watered) {
  if (!crop) return 0;
  if (!watered) return 0.25;
  return crop.favSeason === seasonIndex ? 1.5 : 1;
}
