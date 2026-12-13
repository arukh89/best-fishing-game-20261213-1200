// Moonwater Ledger — the named world: three spots on Gullmere, four times of
// day, eight species that behave differently, and gear that changes the cast.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', depth: 0.45, blurb: 'Warm reeds, nibbling panfish', hue: '#2e8f6e' },
  { id: 'pier', name: 'Gullmere Pier', depth: 0.68, blurb: 'Pilings, gulls, honest fighters', hue: '#2b7fb8' },
  { id: 'deep', name: 'Moonwater Deep', depth: 0.95, blurb: 'Cold dark water, heavy shadows', hue: '#274b8f' },
];

export const TIMES = [
  { id: 'dawn', name: 'Dawn', sky: ['#ffd9a0', '#ff9e7d', '#7fb2d9'], water: ['#3f9db8', '#14506e'], sun: 0.16, light: 0.85 },
  { id: 'noon', name: 'Noon', sky: ['#bfe8ff', '#6fc3e8', '#3d8fc4'], water: ['#37b6c9', '#0d5a7d'], sun: 0.5, light: 1 },
  { id: 'dusk', name: 'Dusk', sky: ['#ffb36b', '#e96a7a', '#4a4a8a'], water: ['#2f7fa8', '#123a63'], sun: 0.84, light: 0.8 },
  { id: 'night', name: 'Night', sky: ['#101a3a', '#1d2f5e', '#2c4a7a'], water: ['#1d5a7d', '#081f3d'], sun: 0.78, light: 0.55 },
];

// behaviour: nibble = tentative taps, dart = fast strikes, circle = runs in
// arcs, dive = heads for the bottom, jump = leaps and shakes the hook.
export const SPECIES = [
  { id: 'perch', name: 'Reed Perch', spots: [0, 1], times: [0, 1], depth: 0.35, behaviour: 'nibble', size: 0.55, strength: 0.35, value: 6, body: '#7ac74f', fin: '#e8b13c', stripe: '#2e6e2e' },
  { id: 'dace', name: 'Silver Dace', spots: [0, 1], times: [1, 2], depth: 0.3, behaviour: 'dart', size: 0.5, strength: 0.4, value: 8, body: '#cfd8dc', fin: '#7fb2d9', stripe: '#5a7a8a' },
  { id: 'trout', name: 'Gullmere Trout', spots: [1, 2], times: [0, 2], depth: 0.55, behaviour: 'jump', size: 0.85, strength: 0.75, value: 18, body: '#8a9a5b', fin: '#d97b4f', stripe: '#5e4a7a' },
  { id: 'pike', name: 'Piling Pike', spots: [1], times: [1, 2, 3], depth: 0.6, behaviour: 'dart', size: 1.05, strength: 0.95, value: 26, body: '#4a7a4f', fin: '#c9d66b', stripe: '#d8e6a0' },
  { id: 'carp', name: 'Ledger Carp', spots: [0, 1], times: [1, 2], depth: 0.8, behaviour: 'circle', size: 1.0, strength: 0.85, value: 22, body: '#c9973f', fin: '#8a5a2b', stripe: '#e8c97a' },
  { id: 'eel', name: 'Moon Eel', spots: [2], times: [3, 2], depth: 0.9, behaviour: 'dive', size: 1.1, strength: 1.0, value: 34, body: '#3a4a8a', fin: '#9ad6e8', stripe: '#cfe8ff' },
  { id: 'sturgeon', name: 'Old Sturgeon', spots: [2], times: [0, 3], depth: 0.92, behaviour: 'dive', size: 1.45, strength: 1.45, value: 60, body: '#5a6a72', fin: '#3a464c', stripe: '#a8bcc4' },
  { id: 'koi', name: 'Lantern Koi', spots: [0, 2], times: [2, 3], depth: 0.5, behaviour: 'circle', size: 0.9, strength: 0.7, value: 48, body: '#f2f0e6', fin: '#e8543c', stripe: '#e8543c' },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', tiers: [
    { name: 'Willow Switch', price: 0, cast: 0.62, note: 'short, gentle casts' },
    { name: 'Ash Rod', price: 45, cast: 0.8, note: '+cast distance' },
    { name: 'Carbon Ledger Rod', price: 120, cast: 1, note: 'reach the deep shelf' } ] },
  { id: 'reel', name: 'Reel', tiers: [
    { name: 'Wooden Spool', price: 0, reel: 0.7, note: 'slow retrieve' },
    { name: 'Brass Reel', price: 40, reel: 1, note: '+reel speed' },
    { name: 'Moonwinch', price: 110, reel: 1.35, note: 'winch heavy fish' } ] },
  { id: 'line', name: 'Line', tiers: [
    { name: 'Hemp Line', price: 0, tension: 78, note: 'snaps when bullied' },
    { name: 'Silk Line', price: 35, tension: 100, note: '+tension limit' },
    { name: 'Moonbraid', price: 95, tension: 128, note: 'hold a sturgeon' } ] },
  { id: 'lure', name: 'Lure', tiers: [
    { name: 'Tin Spoon', price: 0, attract: 0.8, note: 'flashes at noon' },
    { name: 'Reed Minnow', price: 30, attract: 1.05, note: '+interest, all day' },
    { name: 'Lantern Jig', price: 85, attract: 1.35, note: 'glows for night fish' } ] },
  { id: 'bait', name: 'Bait', tiers: [
    { name: 'Bread Crumb', price: 0, attract: 0.85, note: 'panfish approve' },
    { name: 'Worm Tin', price: 25, attract: 1.1, note: '+interest' },
    { name: 'Moonmoth Paste', price: 70, attract: 1.3, note: 'rare fish notice' } ] },
];

export const CONTRACTS = [
  { text: '3 fish before dark', goal: 3, kind: 'count', bonus: 30 },
  { text: 'a fish worth 25+ coins', goal: 25, kind: 'value', bonus: 40 },
  { text: '2 different species', goal: 2, kind: 'species', bonus: 35 },
];

export function gearStats(owned) {
  const pick = (id) => GEAR.find((g) => g.id === id).tiers[owned[id] || 0];
  return {
    cast: pick('rod').cast,
    reel: pick('reel').reel,
    tensionLimit: pick('line').tension,
    attract: pick('lure').attract * pick('bait').attract,
  };
}
