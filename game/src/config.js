// Sunpatch Garden — configuration: crops, seasons, weather, tuning.
// Every number here is a design choice of this game, not copied from anywhere.
export const VIEW = { width: 1280, height: 800 };

// The garden: 4 columns x 3 rows of beds.
export const GARDEN = {
  cols: 4,
  rows: 3,
  x: 24,
  y: 92,
  plotW: 152,
  plotH: 118,
  gapX: 10,
  gapY: 12,
};

// Sidebar panels live on the right of the beds.
export const SIDEBAR = { x: 700, y: 84, w: 556 };

// A season lasts 7 days; the game runs one full year: Spring, Summer, Autumn, Winter.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8a8', soil: '#8a5a33' },
  { name: 'Summer', color: '#f2b705', sky: '#ffe9a8', soil: '#9c6b35' },
  { name: 'Autumn', color: '#e07b39', sky: '#f7c98f', soil: '#7d4f2c' },
  { name: 'Winter', color: '#7fb3d5', sky: '#d6e8f5', soil: '#6b4a2f' },
];
export const SEASON_COUNT = SEASONS.length;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

// Crops: cost in coins, days to grow (when watered), sale price, seasons it loves.
// A crop planted out of season grows half as fast and may wither in Winter.
export const CROPS = [
  {
    id: 'sunberry', name: 'Sunberry', cost: 2, growDays: 2, sell: 5,
    seasons: [0, 1], leaf: '#3f9e4d', fruit: '#e63946', fruitName: 'berries',
    blurb: 'Fast and cheerful. Ripe in 2 watered days.',
  },
  {
    id: 'starcarrot', name: 'Starcarrot', cost: 3, growDays: 3, sell: 9,
    seasons: [0, 2], leaf: '#2e8b57', fruit: '#ff8c42', fruitName: 'carrots',
    blurb: 'Sweet roots. Loves Spring and Autumn.',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', cost: 4, growDays: 3, sell: 10,
    seasons: [1, 2], leaf: '#4caf50', fruit: '#9acd32', fruitName: 'melons',
    blurb: 'Big and round. A Summer favourite.',
  },
  {
    id: 'goldpumpkin', name: 'Goldpumpkin', cost: 8, growDays: 4, sell: 25,
    seasons: [2], leaf: '#558b2f', fruit: '#ffb300', fruitName: 'pumpkins',
    blurb: 'Rare Autumn gold. Slow, but worth a fortune.',
  },
];

// Weather: what a day can bring, and what it does to the soil.
export const WEATHER = {
  sunny: { label: 'Sunny', moistureLoss: 1, growthBonus: 0, chance: 0.5 },
  cloudy: { label: 'Cloudy', moistureLoss: 1, growthBonus: 0, chance: 0.25 },
  rain: { label: 'Rainy', moistureLoss: 0, growthBonus: 0, chance: 0.2 },
  storm: { label: 'Storm', moistureLoss: 0, growthBonus: 0, chance: 0.05 },
};

// The goal the HUD shows from the first screen to the last.
export const GOAL_COINS = 120;
export const START_COINS = 20;
export const START_SEEDS = 2;

// Scoring: coins earned count double, every harvest adds a point, a perfect
// (first-try, never wilted) harvest adds a bonus point.
export const SCORE_PER_COIN = 2;
export const SCORE_PER_HARVEST = 1;
export const SCORE_PERFECT_BONUS = 1;

// Tools the player carries. The watering can is always in hand; the other
// tools are what the free hand does.
export const TOOLS = {
  water: { id: 'water', name: 'Watering Can', key: 'W' },
  plant: { id: 'plant', name: 'Plant Seeds', key: 'P' },
  harvest: { id: 'harvest', name: 'Harvest', key: 'H' },
  hand: { id: 'hand', name: 'Shoo Pests', key: 'X' },
};
