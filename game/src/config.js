// First Light Fishing — tuning, species, tackle and weather in one place.
// The lake is a fixed 1280x720 logical scene; the renderer scales it to fit
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, surfaceY: 438, dockX: 238 };
export const STEP = 1 / 60;
export const DAY_SECONDS = 210; // one in-game day, 06:00 to 19:00
export const BEST_KEY = 'first-light-fishing-best-v1';
export const ANGLER = { x: 196, feetY: 438, rodTipX: 306, rodTipY: 296 };

// Cast and fight tuning. Power is 0..1; distance in metres maps onto the lake.
export const CAST = { minM: 6, maxM: 42, chargeSeconds: 1.15, sweetSpot: 0.82 };
export const FIGHT = {
  biteWindow: 0.95, // seconds to strike once the bobber dives
  perfectWindow: 0.32, // strike this fast for a perfect hook and combo
  tensionSafe: 78, // above this the line strains
  strainLimit: 0.85, // seconds in the red before the line snaps
  slackLimit: 2.6, // seconds of near-zero tension before the fish shakes free
};
export const WEATHER_SECONDS = 42; // weather rolls again this often
export const DAY_GOAL = 600; // coins: a day worth this earns the "master angler" line at dusk

// Rarity tiers drive colour, value multiplier and how shy a fish is.
export const RARITY = [
  { name: 'Common', color: '#b8c7c9', mult: 1 },
  { name: 'Uncommon', color: '#7fd08a', mult: 1.8 },
  { name: 'Rare', color: '#62b6e8', mult: 3.2 },
  { name: 'Epic', color: '#c792ea', mult: 6 },
  { name: 'Legendary', color: '#ffd166', mult: 14 },
];

// depth: 0 = just under the surface, 1 = lake bed. weight in kg, value in coins per kg.
export const SPECIES = [
  { id: 'perch', name: 'Sun Perch', rarity: 0, depth: 0.25, minKg: 0.2, maxKg: 1.1, coinsPerKg: 9, body: '#e8b34b', belly: '#f7e3ae', fin: '#c96f2e', strength: 0.7 },
  { id: 'roach', name: 'Silver Roach', rarity: 0, depth: 0.35, minKg: 0.15, maxKg: 0.9, coinsPerKg: 8, body: '#aebfc6', belly: '#eef4f5', fin: '#7d929c', strength: 0.6 },
  { id: 'bream', name: 'Copper Bream', rarity: 0, depth: 0.6, minKg: 0.5, maxKg: 2.4, coinsPerKg: 11, body: '#b98a5a', belly: '#ecd9b8', fin: '#8a5f36', strength: 0.9 },
  { id: 'trout', name: 'Rainbow Trout', rarity: 1, depth: 0.4, minKg: 0.6, maxKg: 3.2, coinsPerKg: 18, body: '#7fae9b', belly: '#f2c9c4', fin: '#4e7d6b', strength: 1.2 },
  { id: 'pike', name: 'Reed Pike', rarity: 1, depth: 0.5, minKg: 1.2, maxKg: 6.5, coinsPerKg: 16, body: '#5d7d4a', belly: '#d8e2b8', fin: '#3e5a30', strength: 1.5 },
  { id: 'catfish', name: 'Mud Catfish', rarity: 1, depth: 0.85, minKg: 1.5, maxKg: 9, coinsPerKg: 14, body: '#5a6672', belly: '#c3ccd2', fin: '#3c454e', strength: 1.7 },
  { id: 'koi', name: 'Ember Koi', rarity: 2, depth: 0.3, minKg: 0.8, maxKg: 4, coinsPerKg: 34, body: '#e8703a', belly: '#ffe8d6', fin: '#b84a1e', strength: 1.4 },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 2, depth: 0.9, minKg: 4, maxKg: 18, coinsPerKg: 26, body: '#6b7f8c', belly: '#d5dde1', fin: '#46565f', strength: 2.2 },
  { id: 'moonfish', name: 'Moonfish', rarity: 3, depth: 0.45, minKg: 0.7, maxKg: 3.5, coinsPerKg: 38, body: '#a8c8ec', belly: '#f4f8ff', fin: '#6f97c4', strength: 1.6 },
  { id: 'glass-eel', name: 'Glass Eel', rarity: 3, depth: 0.75, minKg: 0.4, maxKg: 2.2, coinsPerKg: 44, body: '#bfe8dd', belly: '#f2fffa', fin: '#7fc4b2', strength: 1.3 },
  { id: 'golden-carp', name: 'Golden Carp', rarity: 4, depth: 0.55, minKg: 2, maxKg: 8, coinsPerKg: 55, body: '#f2c230', belly: '#fff0b8', fin: '#c98f12', strength: 2.4 },
  { id: 'dawn-leviathan', name: 'Dawn Leviathan', rarity: 4, depth: 0.8, minKg: 8, maxKg: 30, coinsPerKg: 34, body: '#3e5f7a', belly: '#bcd6e8', fin: '#27435c', strength: 3 },
];

// Shop upgrades, bought with coins between casts (keys 1-4 in the shop).
// Each track has three levels; level 0 is the starting tackle.
export const UPGRADES = [
  { id: 'rod', name: 'Rod', key: '1', blurb: 'Reel faster, gentler tension', costs: [60, 160, 380], tiers: ['Bamboo rod', 'Cork & carbon', 'Tournament flex', 'Master split-cane'] },
  { id: 'line', name: 'Line', key: '2', blurb: 'Higher safe tension', costs: [50, 140, 330], tiers: ['Twine line', 'Braided line', 'Fluorocarbon', 'Titanium thread'] },
  { id: 'bait', name: 'Bait', key: '3', blurb: 'Rarer fish, quicker bites', costs: [45, 130, 320], tiers: ['Bread crumbs', 'Garden worms', 'Glow grubs', 'Moon-moth lure'] },
  { id: 'basket', name: 'Basket', key: '4', blurb: 'Combo coins pay more', costs: [40, 120, 300], tiers: ['Cloth creel', 'Wicker basket', 'Iced chest', 'Gilded live-well'] },
];

export const FONT = 'Georgia, "Times New Roman", serif';
export const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const PALETTE = {
  ink: '#17303a', paper: '#fff6e3', panel: 'rgba(18,42,52,0.88)', panelEdge: '#e8c98a',
  text: '#fff6e3', muted: '#c9d8d4', gold: '#ffd166', good: '#7fd08a', bad: '#ff7a6b',
};

export const WEATHERS = [
  { id: 'clear', name: 'Clear dawn', bite: 1, rare: 1, icon: 'sun' },
  { id: 'breeze', name: 'Soft breeze', bite: 1.15, rare: 1.1, icon: 'wind' },
  { id: 'rain', name: 'Warm rain', bite: 1.35, rare: 1.35, icon: 'rain' },
  { id: 'mist', name: 'Lake mist', bite: 0.9, rare: 1.6, icon: 'mist' },
];
