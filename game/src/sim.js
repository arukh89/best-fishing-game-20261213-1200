// Moonwater Ledger — pure simulation: which fish notice a lure, how a hooked
// fish fights, and why reading the fish beats mashing the reel. No DOM here,
// so a headless probe can play thousands of casts against the same rules.
import { SPECIES, SPOTS, gearStats } from './data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Weight a species by spot, time of day, lure depth and gear attraction.
export function speciesWeights(spot, time, lureDepth, attract) {
  return SPECIES.map((sp) => {
    let w = 0.12;
    if (sp.spots.includes(spot)) w += 1.1;
    if (sp.times.includes(time)) w += 0.9;
    w *= Math.max(0.15, 1 - Math.abs(sp.depth - lureDepth) * 1.5);
    w *= attract;
    if (sp.value >= 40) w *= 0.45; // rare fish stay rare
    return w;
  });
}

export function pickSpecies(rng, spot, time, lureDepth, attract) {
  const weights = speciesWeights(spot, time, lureDepth, attract);
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function fishWeight(rng, sp) {
  return Math.round((0.3 + sp.size * (0.5 + rng() * 1.1)) * 10) / 10;
}

export function fishValue(sp, weight) {
  return Math.max(2, Math.round(sp.value * (0.6 + weight / (sp.size * 2))));
}

// One hooked fish. The fish cycles surge -> turn -> rest; reeling into a
// surge spikes tension, reeling on the turn/rest gains line safely, and
// steering against its run bleeds tension off. Mashing = always reeling.
export function createFight(sp, weight, stats, rng) {
  return {
    sp, weight,
    distance: 26 + sp.size * 14,
    stamina: 55 + sp.strength * 55,
    tension: 18,
    phase: 'surge',
    phaseT: 0,
    phaseLen: 0.9 + rng() * 0.7,
    dir: rng() < 0.5 ? -1 : 1,
    limit: stats.tensionLimit,
    reelPower: stats.reel,
    done: null,
  };
}

const PHASES = ['surge', 'turn', 'rest', 'surge', 'rest', 'turn'];

export function stepFight(f, dt, input, rng) {
  if (f.done) return f;
  f.phaseT += dt;
  if (f.phaseT >= f.phaseLen) {
    f.phaseT = 0;
    const idx = PHASES.indexOf(f.phase);
    f.phase = PHASES[(idx + 1 + Math.floor(rng() * 2)) % PHASES.length];
    f.phaseLen = (f.phase === 'surge' ? 0.8 : 1.1) + rng() * 0.8;
    if (rng() < 0.6) f.dir = -f.dir;
  }
  const strength = f.sp.strength * (0.45 + f.stamina / 130);
  if (f.phase === 'surge') {
    f.distance += strength * 5.2 * dt;
    f.tension += (input.reel ? 46 : 13) * strength * dt;
    f.stamina -= (input.reel ? 2.5 : 5) * dt;
  } else if (f.phase === 'turn') {
    f.tension += (input.reel ? 7 : -16) * dt;
    if (input.reel) { f.distance -= 7.5 * f.reelPower * dt; f.stamina -= 7 * dt; }
    else f.stamina -= 1.5 * dt;
  } else { // rest: the fish hangs, reel it in
    f.tension -= 22 * dt;
    if (input.reel) { f.distance -= 9.5 * f.reelPower * dt; f.stamina -= 9 * dt; }
  }
  if (input.steer && input.steer === -f.dir) f.tension -= 17 * dt;
  if (input.steer && input.steer === f.dir) f.tension += 6 * dt;
  f.tension = Math.max(0, f.tension);
  f.distance = Math.max(0, f.distance);
  if (f.tension >= f.limit) f.done = 'snapped';
  else if (f.distance <= 0.4 || f.stamina <= 0) f.done = 'landed';
  else if (f.distance > 95) f.done = 'escaped';
  return f;
}

// Play one whole cast headlessly. policy 'reading' waits out surges and
// steers against the run; 'mashing' holds the reel and never steers.
export function simulateCast(rng, spot, time, owned, policy) {
  const stats = gearStats(owned);
  const lureDepth = Math.min(1, SPOTS[spot].depth * (0.55 + stats.cast * 0.55));
  const interest = Math.min(0.97, 0.42 * stats.attract + (policy === 'reading' ? 0.3 : 0.08));
  if (rng() > interest) return { result: 'no-bite' };
  const sp = pickSpecies(rng, spot, time, lureDepth, stats.attract);
  const hookSkill = policy === 'reading' ? 0.88 : 0.55;
  if (rng() > hookSkill) return { result: 'missed', sp };
  const weight = fishWeight(rng, sp);
  const fight = createFight(sp, weight, stats, rng);
  let guard = 0;
  while (!fight.done && guard++ < 4000) {
    const input = policy === 'reading'
      ? { reel: fight.phase !== 'surge' || fight.tension < fight.limit * 0.35, steer: -fight.dir }
      : { reel: true, steer: 0 };
    stepFight(fight, 1 / 30, input, rng);
  }
  return { result: fight.done || 'escaped', sp, weight, value: fishValue(sp, weight) };
}
