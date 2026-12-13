// Moonwater Ledger v4 — the named world: three spots on Gullmere, a day
// clock that actually moves, eight species with distinct silhouettes and
// fight behaviour, and gear where every slot does a different job.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', depth: 0.45, blurb: 'Warm reeds, nibbling panfish' },
  { id: 'pier', name: 'Gullmere Pier', depth: 0.68, blurb: 'Pilings, gulls, honest fighters' },
  { id: 'deep', name: 'Moonwater Deep', depth: 0.95, blurb: 'Cold dark water, heavy shadows' },
];

export const TIMES = [
  { id: 'dawn', name: 'Dawn', sky: ['#ffd9a0', '#ff9e7d', '#7fb2d9'], water: ['#3f9db8', '#14506e'], sun: 0.16, light: 0.85 },
  { id: 'noon', name: 'Noon', sky: ['#bfe8ff', '#6fc3e8', '#3d8fc4'], water: ['#37b6c9', '#0d5a7d'], sun: 0.5, light: 1 },
  { id: 'dusk', name: 'Dusk', sky: ['#ffb36b', '#e96a7a', '#4a4a8a'], water: ['#2f7fa8', '#123a63'], sun: 0.84, light: 0.8 },
  { id: 'night', name: 'Night', sky: ['#101a3a', '#1d2f5e', '#2c4a7a'], water: ['#1d5a7d', '#081f3d'], sun: 0.78, light: 0.55 },
];

// shape drives the silhouette in render.js: pike long + snouted, carp deep
// + whiskered, eel a ribbon, sturgeon plated, koi patched, trout spotted,
// perch humpbacked, dace slim. behaviour drives the fight in sim.js.
export const SPECIES = [
  { id: 'perch', name: 'Reed Perch', spots: [0, 1], times: [0, 1, 2, 3], depth: 0.35, behaviour: 'nibble', shape: 'perch', size: 0.55, strength: 0.35, value: 5, body: '#7ac74f', fin: '#e8b13c', stripe: '#2e6e2e' },
  { id: 'dace', name: 'Silver Dace', spots: [0, 1], times: [0, 1, 2, 3], depth: 0.3, behaviour: 'dart', shape: 'dace', size: 0.5, strength: 0.4, value: 6, body: '#cfd8dc', fin: '#7fb2d9', stripe: '#5a7a8a' },
  { id: 'trout', name: 'Gullmere Trout', spots: [1, 2], times: [0, 1, 2, 3], depth: 0.55, behaviour: 'jump', shape: 'trout', size: 0.85, strength: 0.75, value: 12, body: '#8a9a5b', fin: '#d97b4f', stripe: '#5e4a7a' },
  { id: 'pike', name: 'Piling Pike', spots: [1, 2], times: [0, 1, 2, 3], depth: 0.6, behaviour: 'dart', shape: 'pike', size: 1.05, strength: 0.95, value: 18, body: '#4a7a4f', fin: '#c9d66b', stripe: '#d8e6a0' },
  { id: 'carp', name: 'Ledger Carp', spots: [0, 1], times: [0, 1, 2, 3], depth: 0.8, behaviour: 'circle', shape: 'carp', size: 1.0, strength: 0.85, value: 14, body: '#c9973f', fin: '#8a5a2b', stripe: '#e8c97a' },
  { id: 'eel', name: 'Moon Eel', spots: [2], times: [2, 3], depth: 0.9, behaviour: 'dive', shape: 'eel', size: 1.1, strength: 1.0, value: 26, body: '#3a4a8a', fin: '#9ad6e8', stripe: '#cfe8ff' },
  { id: 'sturgeon', name: 'Old Sturgeon', spots: [2], times: [2, 3], depth: 0.92, behaviour: 'dive', shape: 'sturgeon', size: 1.45, strength: 1.05, value: 42, body: '#5a6a72', fin: '#3a464c', stripe: '#a8bcc4' },
  { id: 'koi', name: 'Lantern Koi', spots: [0, 2], times: [3, 2, 1], depth: 0.5, behaviour: 'circle', shape: 'koi', size: 0.9, strength: 0.7, value: 34, body: '#f2f0e6', fin: '#e8543c', stripe: '#e8543c' },
];

// Every slot a different job, and the shop note tells the truth:
// rod = reach + max lure depth, reel = retrieve speed, line = tension
// limit, lure = which species notice (night/deep), bait = bite speed +
// rare-vs-panfish mix. Prices tuned so full gear is a day-plus project.
export const GEAR = [
  { id: 'rod', name: 'Rod', tiers: [
    { name: 'Willow Switch', price: 0, cast: 0.62, note: 'short casts, shallow lure' },
    { name: 'Ash Rod', price: 55, cast: 0.82, note: 'farther cast, deeper lure' },
    { name: 'Carbon Ledger Rod', price: 540, cast: 1, note: 'reach the deep shelf' } ] },
  { id: 'reel', name: 'Reel', tiers: [
    { name: 'Wooden Spool', price: 0, reel: 0.7, note: 'slow retrieve' },
    { name: 'Brass Reel', price: 50, reel: 1, note: '+reel speed' },
    { name: 'Moonwinch', price: 470, reel: 1.35, note: 'winch heavy fish' } ] },
  { id: 'line', name: 'Line', tiers: [
    { name: 'Hemp Line', price: 0, tension: 78, note: 'snaps when bullied' },
    { name: 'Silk Line', price: 45, tension: 100, note: '+tension limit' },
    { name: 'Moonbraid', price: 430, tension: 128, note: 'hold a sturgeon' } ] },
  { id: 'lure', name: 'Lure', tiers: [
    { name: 'Tin Spoon', price: 0, nightBoost: 1, deepBoost: 1, note: 'flashes at noon' },
    { name: 'Reed Minnow', price: 40, nightBoost: 1.3, deepBoost: 1.4, note: 'deep fish notice it' },
    { name: 'Lantern Jig', price: 380, nightBoost: 2.4, deepBoost: 2.3, note: 'glows for night fish' } ] },
  { id: 'bait', name: 'Bait', tiers: [
    { name: 'Bread Crumb', price: 0, biteRate: 0.85, rareBoost: 0.7, note: 'panfish approve, fast bites' },
    { name: 'Worm Tin', price: 30, biteRate: 1.05, rareBoost: 1.1, note: 'steadier bites' },
    { name: 'Moonmoth Paste', price: 350, biteRate: 0.92, rareBoost: 2.2, note: 'rare fish notice, slower' } ] },
];

export const TOTAL_GEAR_COST = GEAR.reduce(
  (sum, g) => sum + g.tiers.reduce((a, t) => a + t.price, 0), 0);

// One contract per stretch of the day; it rotates as the clock moves and
// expires when its stretch ends. Text never contradicts the hour.
export const CONTRACTS = [
  { text: '3 fish this stretch', goal: 3, kind: 'count', bonus: 18 },
  { text: 'a fish worth 25+ coins', goal: 25, kind: 'value', bonus: 24 },
  { text: '2 different species', goal: 2, kind: 'species', bonus: 21 },
  { text: '3 fish, no misses', goal: 3, kind: 'clean', bonus: 33 },
];

// Weather rolls per stretch: rain wakes the water, gusts slow the jig.
// Visible in the sky and in the bite rate — never a hidden tax.
export const WEATHERS = [
  { id: 'clear', name: 'Clear', biteMul: 1 },
  { id: 'rain', name: 'Rain', biteMul: 1.35 },
  { id: 'gust', name: 'Gusts', biteMul: 0.8 },
];
export function weatherFor(day, time) {
  return WEATHERS[(day * 3 + time * 2 + 1) % WEATHERS.length];
}

export function contractFor(day, time) {
  return CONTRACTS[(day * 2 + time) % CONTRACTS.length];
}

export function gearStats(owned) {
  const pick = (id) => GEAR.find((g) => g.id === id).tiers[owned[id] || 0];
  const lure = pick('lure');
  // Bait is consumable: an empty tin fishes like bread crumb until the
  // player buys a refill — the coin sink that outlives full gear.
  const bait = owned.baitCharges === 0 ? GEAR[4].tiers[0] : pick('bait');
  return {
    cast: pick('rod').cast,
    reel: pick('reel').reel,
    tensionLimit: pick('line').tension,
    nightBoost: lure.nightBoost,
    deepBoost: lure.deepBoost,
    biteRate: bait.biteRate,
    rareBoost: bait.rareBoost,
  };
}
