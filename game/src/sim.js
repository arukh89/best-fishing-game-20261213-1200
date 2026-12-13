// Moonwater Ledger v4 — ONE source of truth. The browser game (main.js)
// and the headless probe both import these exact functions: species
// weights, bite interest, fight steps. If the probe says reading beats
// mashing, it is the played game saying it, not a parallel model.
import { SPECIES, SPOTS, gearStats } from './data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Hard habitat: a species outside its spot or feeding time is a rumour,
// not a resident (weight 0.0015 — well under 1% of any cell). Lure and
// bait reshape the mix the way the shop notes promise: the lantern jig
// pulls night/deep species, moonmoth paste pulls rare ones.
export function speciesWeights(spot, time, lureDepth, stats) {
  return SPECIES.map((sp) => {
    if (!sp.spots.includes(spot) || !sp.times.includes(time)) return 0.0015;
    let w = 1;
    w *= Math.max(0.12, 1 - Math.abs(sp.depth - lureDepth) * 1.6);
    if (time === 3) w *= stats.nightBoost ** (sp.times[0] === 3 ? 1 : 0.4);
    if (sp.depth >= 0.8) w *= stats.deepBoost;
    if (sp.id === 'carp' && time === 3) w *= 0.07;
    if (sp.id === 'koi' && spot === 0) w *= 0.18; // koi haunt deep water, not reeds // carp sleep at night
    if (sp.value >= 24) w *= 0.08 * stats.rareBoost;
    if (sp.id === 'sturgeon') w *= 4; // poster fish: rare, not mythical // rare stays rare (eel too)
    else if (sp.value <= 6) w *= 2 - stats.rareBoost * 0.45; // panfish bait
    return w;
  });
}

export function pickSpecies(rng, spot, time, lureDepth, stats) {
  const weights = speciesWeights(spot, time, lureDepth, stats);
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

// Bite interest growth per second while waiting. Shared by game + probe.
// Jigging helps but has a cooldown in the game, so spam cannot collapse
// the wait; depth match and bait speed are the real levers.
export function interestRate(stats, spot, lureDepth, jigging, weatherMul = 1) {
  const depthMatch = 1 - Math.abs(SPOTS[spot].depth - lureDepth);
  // v3 pacing: a correct jig rhythm roughly doubles interest growth, so
  // the median wait lands near 3-4s instead of 8-10s. Spam still spooks.
  return (0.11 + (jigging ? 0.2 : 0)) * stats.biteRate * (0.5 + depthMatch) * weatherMul;
}

// Strike window by behaviour: generous enough for human latency (v2's
// 0.65/0.9s made casual players miss 10/10), dart/jump still tighter.
export function biteWindow(sp) {
  return sp.behaviour === 'dart' || sp.behaviour === 'jump' ? 1.1 : 1.4;
}

// Rod reach caps how deep the lure can be worked: a willow switch cannot
// fish the deep shelf no matter how the player holds W/S.
export function maxLureDepth(stats) {
  return 0.35 + stats.cast * 0.63;
}

// Fight behaviour per species family. surgeMul = tension pressure,
// phaseLen = surge length bias, steerMul = how much steering matters.
const BEHAVIOUR = {
  nibble: { surgeMul: 0.7, surgeLen: 0.8, steerMul: 0.8, runMul: 0.8 },
  dart: { surgeMul: 1.25, surgeLen: 0.65, steerMul: 1.1, runMul: 1.3 },
  circle: { surgeMul: 1.0, surgeLen: 1.0, steerMul: 1.7, runMul: 1.0 },
  dive: { surgeMul: 0.9, surgeLen: 1.35, steerMul: 0.9, runMul: 1.15 },
  jump: { surgeMul: 1.15, surgeLen: 0.9, steerMul: 1.0, runMul: 1.05 },
};

export function createFight(sp, weight, stats, rng, castReach = 0.7) {
  return {
    sp, weight,
    // The fish starts where the lure landed — cast reach is real distance.
    distance: 16 + castReach * 14 + sp.size * 6, // floor: tap casts still fight
    stamina: 36 + sp.strength * 40,
    tension: 16,
    phase: 'surge',
    phaseIdx: 0,
    phaseT: 0,
    phaseLen: 0.9 + rng() * 0.7,
    dir: rng() < 0.5 ? -1 : 1,
    limit: stats.tensionLimit,
    reelPower: stats.reel,
    surgeReelT: 0, // seconds spent reeling into a surge (perfect check)
    peakTension: 0,
    done: null,
  };
}

// A real cycle: surge -> turn -> rest -> surge ... with an occasional
// double-surge from strong fish. Index state, no indexOf ambiguity.
const PHASE_CYCLE = ['surge', 'turn', 'rest'];

export function stepFight(f, dt, input, rng) {
  if (f.done) return f;
  const beh = BEHAVIOUR[f.sp.behaviour] || BEHAVIOUR.circle;
  f.phaseT += dt;
  if (f.phaseT >= f.phaseLen) {
    f.phaseT = 0;
    const doubleSurge = f.phase === 'rest' && f.sp.strength > 0.9 && rng() < 0.3;
    f.phaseIdx = doubleSurge ? 0 : (f.phaseIdx + 1) % PHASE_CYCLE.length;
    f.phase = PHASE_CYCLE[f.phaseIdx];
    f.phaseLen = f.phase === 'surge'
      ? (0.85 + rng() * 0.75) * beh.surgeLen
      : 1.0 + rng() * 0.8;
    if (rng() < 0.6) f.dir = -f.dir;
  }
  const strength = f.sp.strength * (0.5 + f.stamina / 120);
  if (f.phase === 'surge') {
    f.distance += strength * 5.4 * beh.runMul * (input.reel ? 1.4 : 1) * dt;
    // Even easing off, a surge loads the line. Reading is safer, never
    // safe: tension debt carries between surges and strong fish on a
    // hemp line can still snap a careful player who steers late.
    f.tension += (input.reel ? 60 * (f.limit / 78) : 40 * (0.65 + 0.35 * (f.limit / 78))) * strength * beh.surgeMul * dt; // surge penalty scales with line
    if (input.reel) f.surgeReelT += dt;
    // Stamina only burns when the player works the fish — idling lets
    // it run to escape instead of tiring itself out.
    if (input.reel) f.stamina -= 3 * dt;
  } else if (f.phase === 'turn') {
    f.tension += (input.reel ? 14 : -12) * dt;
    if (input.reel) { f.distance -= 11.5 * f.reelPower * dt; f.stamina -= 10 * dt; }
  } else { // rest
    f.tension -= 14 * dt;
    if (input.reel) { f.distance -= 14 * f.reelPower * dt; f.stamina -= 12 * dt; }
  }
  if (input.steer && input.steer === -f.dir) f.tension -= 12 * beh.steerMul * dt;
  if (input.steer && input.steer === f.dir) f.tension += 7 * dt;
  f.tension = Math.max(0, f.tension);
  f.distance = Math.max(0, f.distance);
  f.peakTension = Math.max(f.peakTension, f.tension);
  if (f.tension >= f.limit) f.done = 'snapped';
  else if (f.distance <= 0.4 || f.stamina <= 0) f.done = 'landed';
  else if (f.distance > 70) f.done = 'escaped';
  return f;
}

// Perfect read: barely reeled into surges and never red-lined the line.
export function isPerfect(f) {
  // Relative to the fish: a perfect read is rare, not a salary.
  return f.surgeReelT < 0.12 && f.peakTension < f.limit * (0.28 + 0.08 * f.sp.strength);
}

// Play one whole cast headlessly with the SAME rules the game runs:
// interest grows by interestRate, jig has a cooldown, fake nibbles can
// spook a spammer, the hook window is finite, the fight is stepFight.
// Policies: 'reading' jigs on cooldown, strikes in-window, eases off
// surges with human reaction lag; 'mashing' spam-jigs, strikes late,
// holds the reel; 'idle' casts and does nothing.
export function simulateCast(rng, spot, time, owned, policy) {
  const stats = gearStats(owned);
  // Cast power gates the deep shelf: reading charges ~0.9, mashing taps.
  const power = policy === 'reading' ? 0.9 : policy === 'mashing' ? 0.3 : 0.5;
  const lureDepth = Math.min(maxLureDepth(stats) * (0.5 + 0.5 * power), SPOTS[spot].depth + 0.05);
  const castReach = power * (0.55 + 0.45 * stats.cast);
  // waiting phase, 0.1s ticks, max 40s
  let interest = 0.06;
  const biteAt = 0.78 + rng() * 0.3;
  let jigCooldown = 0;
  let waited = 0;
  let spooked = 0;
  while (interest < biteAt && waited < 40) {
    const dt = 0.1;
    waited += dt;
    jigCooldown = Math.max(0, jigCooldown - dt);
    let jigging = false;
    if (policy === 'reading') { jigging = jigCooldown <= 0.45; if (jigCooldown <= 0) jigCooldown = 0.9; }
    if (policy === 'mashing') {
      jigging = true;
      if (rng() < dt * 0.55) { spooked += 1; interest = Math.max(0.05, interest - 0.16); }
    }
    if (policy !== 'idle') interest += interestRate(stats, spot, lureDepth, jigging) * dt;
    else interest += interestRate(stats, spot, lureDepth, false) * dt * 0.55;
  }
  if (interest < biteAt) return { result: 'no-bite', waited, fightTime: 0, cycle: waited };
  const sp = pickSpecies(rng, spot, time, lureDepth, stats);
  // Hook window 1.1/1.4s. A missed strike does not reset the cast: the
  // fish veers off, interest halves, and it can be tempted back — the
  // same rule main.js runs. Idle never strikes and eventually loses it.
  const window = biteWindow(sp);
  let hooked = false;
  for (let attempt = 0; attempt < 4 && !hooked; attempt++) {
    const reaction = policy === 'reading' ? 0.25 + rng() * 0.7
      : policy === 'mashing' ? 0.35 + rng() * 1.0 : 99;
    if (reaction <= window) { hooked = true; break; }
    if (policy === 'idle') break;
    interest = biteAt / 2;
    const rate = Math.max(0.05, interestRate(stats, spot, lureDepth, policy === 'reading'));
    const regrow = (biteAt - interest) / rate;
    waited += regrow;
    if (waited > 40) break;
  }
  if (!hooked) return { result: 'missed', sp, waited, fightTime: 0, cycle: waited };
  const weight = fishWeight(rng, sp);
  const fight = createFight(sp, weight, stats, rng, castReach);
  let guard = 0;
  let lagT = 0;
  let heldInput = { reel: false, steer: 0 };
  while (!fight.done && guard++ < 6000) {
    const dt = 1 / 30;
    lagT -= dt;
    if (policy === 'reading' && lagT <= 0) {
      // human lag: decisions refresh every ~0.28s, not every frame
      heldInput = {
        reel: fight.phase !== 'surge',
        steer: -fight.dir,
      };
      lagT = 0.28;
    }
    const input = policy === 'reading' ? heldInput
      : policy === 'mashing' ? { reel: true, steer: 0 }
        : { reel: false, steer: 0 };
    stepFight(fight, dt, input, rng);
  }
  const fightTime = guard / 30;
  const perfect = fight.done === 'landed' && isPerfect(fight);
  const base = fishValue(sp, weight);
  return {
    result: fight.done || 'escaped', sp, weight, waited, spooked, fightTime,
    cycle: waited + fightTime, peakRatio: fight.peakTension / fight.limit,
    perfect, value: perfect ? Math.round(base * 1.25) : base,
  };
}
