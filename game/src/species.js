// species.js — the fish of Lantern Bay, plus bait, rods and day quests.
// Every species has a home depth, a favourite spot and hours when it feeds,
// so where and when you cast genuinely changes what bites.

export const SPOTS = [
  { id: 'shallows', name: 'Lantern Shallows', depth: 0.25, note: 'small fry, fast bites' },
  { id: 'pilings', name: 'Old Pilings', depth: 0.55, note: 'shade fish lurk here' },
  { id: 'channel', name: 'Deep Channel', depth: 0.9, note: 'slow, heavy, valuable' },
];

// rarity: common | uncommon | rare | legendary
export const SPECIES = [
  { id: 'sprat', name: 'Silver Sprat', rarity: 'common', minKg: 0.1, maxKg: 0.5, pricePerKg: 18, depth: 0.2, spots: ['shallows', 'pilings'], hours: [6, 20], fight: 0.25, body: '#b8c9d4', belly: '#eef4f6', fin: '#7e97a6', pattern: 'plain' },
  { id: 'perch', name: 'Amber Perch', rarity: 'common', minKg: 0.3, maxKg: 1.4, pricePerKg: 26, depth: 0.45, spots: ['shallows', 'pilings'], hours: [6, 18], fight: 0.4, body: '#d99a3d', belly: '#f6ddae', fin: '#a96f24', pattern: 'stripes' },
  { id: 'mullet', name: 'Grey Mullet', rarity: 'common', minKg: 0.5, maxKg: 2.2, pricePerKg: 22, depth: 0.35, spots: ['shallows', 'channel'], hours: [7, 19], fight: 0.45, body: '#8fa3a8', belly: '#dfe7e4', fin: '#5f747a', pattern: 'plain' },
  { id: 'bream', name: 'Gilt Bream', rarity: 'uncommon', minKg: 0.6, maxKg: 2.6, pricePerKg: 44, depth: 0.6, spots: ['pilings', 'channel'], hours: [6, 12], fight: 0.55, body: '#c9b458', belly: '#f2e7bd', fin: '#96833a', pattern: 'spots' },
  { id: 'bass', name: 'Harbour Bass', rarity: 'uncommon', minKg: 0.8, maxKg: 4.2, pricePerKg: 52, depth: 0.55, spots: ['pilings', 'channel'], hours: [8, 20], fight: 0.7, body: '#5d7d6a', belly: '#cfdcc9', fin: '#3c5546', pattern: 'stripes' },
  { id: 'eel', name: 'Velvet Eel', rarity: 'uncommon', minKg: 0.4, maxKg: 1.8, pricePerKg: 60, depth: 0.85, spots: ['pilings'], hours: [16, 20], fight: 0.65, body: '#4a4a63', belly: '#9a97b5', fin: '#2e2e42', pattern: 'eel' },
  { id: 'snapper', name: 'Ember Snapper', rarity: 'rare', minKg: 1.2, maxKg: 5.5, pricePerKg: 95, depth: 0.75, spots: ['channel'], hours: [10, 18], fight: 0.85, body: '#c6503c', belly: '#f3c1a5', fin: '#8c3427', pattern: 'spots' },
  { id: 'sturgeon', name: 'Lantern Sturgeon', rarity: 'rare', minKg: 3.0, maxKg: 11.0, pricePerKg: 120, depth: 0.95, spots: ['channel'], hours: [6, 10], fight: 1.0, body: '#6b7f8c', belly: '#d7dee0', fin: '#46565f', pattern: 'armour' },
  { id: 'koi', name: 'Moon Koi', rarity: 'legendary', minKg: 1.5, maxKg: 4.0, pricePerKg: 320, depth: 0.4, spots: ['shallows', 'pilings', 'channel'], hours: [17, 20], fight: 0.9, body: '#f2ede2', belly: '#ffffff', fin: '#d98a4b', pattern: 'koi' },
  { id: 'catfish', name: 'Dusk Catfish', rarity: 'rare', minKg: 2.0, maxKg: 8.5, pricePerKg: 78, depth: 0.9, spots: ['pilings', 'channel'], hours: [15, 20], fight: 0.95, body: '#5a5148', belly: '#b3a794', fin: '#3a342c', pattern: 'whiskers' },
];

export const RARITY_STYLE = {
  common: { label: 'Common', color: '#cfd8dc' },
  uncommon: { label: 'Uncommon', color: '#8fd18b' },
  rare: { label: 'Rare', color: '#6ec6e8' },
  legendary: { label: 'LEGENDARY', color: '#ffd54f' },
};

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 0, biteBonus: 0, rareBonus: 0, note: 'free, honest, slow' },
  { id: 'shrimp', name: 'Brine Shrimp', cost: 40, biteBonus: 0.35, rareBonus: 0.4, note: 'bites come faster' },
  { id: 'lure', name: 'Glass Lure', cost: 110, biteBonus: 0.55, rareBonus: 1.1, note: 'rare fish notice it' },
];

export const RODS = [
  { id: 'cane', name: 'Cane Pole', cost: 0, power: 1.0, safeTension: 0.78, note: 'the family pole' },
  { id: 'ash', name: 'Ashwood Rod', cost: 90, power: 1.35, safeTension: 0.86, note: 'longer casts, kinder line' },
  { id: 'carbon', name: 'Carbon Lantern Rod', cost: 220, power: 1.8, safeTension: 0.94, note: 'built for sturgeon' },
];

export const QUESTS = [
  { id: 'creel8', text: 'Land 8 fish before dusk', target: 8, reward: 60, measure: (s) => s.creel.length + s.soldCount },
  { id: 'earn300', text: 'Earn 300 coins at the shop', target: 300, reward: 80, measure: (s) => s.earned },
  { id: 'rare1', text: 'Catch one Rare or better fish', target: 1, reward: 100, measure: (s) => s.rareCaught },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function fishValue(species, kg) {
  return Math.max(2, Math.round(species.pricePerKg * kg));
}
