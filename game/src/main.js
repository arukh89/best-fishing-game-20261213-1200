// Moonwater Ledger v3 — game loop and input. The day clock moves with
// every resolved cast (3 casts per stretch: dawn, noon, dusk, night),
// contracts rotate and expire with their stretch, a shadow circles the
// lure before the bite, and every action works by keyboard, mouse and
// touch. Fight/interest/species rules come from sim.js — the same code
// the headless probe runs.
import { SPOTS, TIMES, SPECIES, GEAR, contractFor, gearStats } from './data.js';
import {
  makeRng, pickSpecies, fishWeight, fishValue, createFight, stepFight,
  interestRate, maxLureDepth, isPerfect, biteWindow,
} from './sim.js';
import { drawScene, UI_BUTTONS } from './render.js';
import { ensureAudio, sfx, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed') || 7));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const CASTS_PER_STRETCH = 3;

const s = {
  t: 0, phase: 'title', spot: 1, time: 0, day: 1, stretchCasts: 0,
  coins: 20, catches: 0, dayCatches: 0, dayWorth: 0, log: [],
  owned: { rod: 0, reel: 0, line: 0, lure: 0, bait: 0 },
  contract: contractFor(1, 0), contractDone: false, contractStart: 0,
  power: 0, interest: 0, lure: null, lureDepth: 0.55,
  hooked: null, fight: null, fightPhaseLabel: '',
  ambient: [], particles: [], floaters: [], message: '', messageT: 0,
  hint: 'SPACE or click to begin', shopIndex: 0, catchCard: null,
  rodGrip: { x: 238, y: 196 }, rodTip: { x: 470, y: 96 }, rodBend: 0.15,
  lineTo: null, tension01: 0,
  collection: {}, best: {}, // species id -> count / best weight
  shadow: null, nibbleT: 0, jigCooldown: 0, paused: false, muted: false,
  steerTouch: 0, reelTouch: false, deniedIndex: -1, deniedT: 0,
};
let castAnim = null;
let biteTimer = 0;
let biteAt = 0.9;
let waitTimer = 0;
let jigBoost = 0;
let keys = {};
let mouseDown = false;
let reelClickT = 0;

function stats() { return gearStats(s.owned); }
function say(msg) { s.message = msg; s.messageT = 2.6; }

function spawnAmbient() {
  s.ambient = [];
  const pool = SPECIES.filter((sp) => sp.spots.includes(s.spot) && sp.times.includes(s.time));
  const use = pool.length ? pool : SPECIES.filter((sp) => sp.spots.includes(s.spot));
  for (let i = 0; i < 6; i++) {
    const sp = use[i % use.length];
    // Lane slots keep ambient fish from stacking on each other.
    s.ambient.push({
      sp, x: 450 + i * 116 + rng() * 30,
      y: 402 + (i % 3) * 96 + sp.depth * 36 + rng() * 18,
      dir: rng() < 0.5 ? -1 : 1, speed: 14 + rng() * 26, seed: rng() * 9,
    });
  }
}

function splash(x, y, n = 16, color = '#dff6ff') {
  if (reduced) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    s.particles.push({
      x, y, vx: (rng() - 0.5) * 190, vy: -60 - rng() * 170,
      r: 2 + rng() * 3.4, life: 0.7 + rng() * 0.5, color,
    });
  }
}

function bubbles(x, y, n = 8) {
  for (let i = 0; i < n; i++) {
    s.particles.push({
      x: x + (rng() - 0.5) * 70, y, vx: (rng() - 0.5) * 16, vy: -26 - rng() * 30,
      r: 1.6 + rng() * 3, life: 1.1 + rng() * 0.8, color: 'rgba(200,240,255,0.8)',
    });
  }
}

function toAim(hint) {
  s.phase = 'aim';
  s.power = 0; s.interest = 0; s.lure = null; s.hooked = null; s.fight = null;
  s.lineTo = null; s.tension01 = 0; s.rodBend = 0.15; s.catchCard = null;
  s.shadow = null;
  s.hint = hint || 'Hold SPACE / press to charge · release to cast · 1/2/3 spot · B shop · L log';
}

// The clock: every resolved cast spends the stretch. Three casts move
// dawn -> noon -> dusk -> night -> next day; the contract rotates with
// the stretch and the day ledger closes at nightfall's end.
function advanceClock() {
  s.stretchCasts += 1;
  if (s.stretchCasts < CASTS_PER_STRETCH) return;
  s.stretchCasts = 0;
  s.time += 1;
  if (s.time >= TIMES.length) {
    s.time = 0;
    s.day += 1;
    say(`Day ${s.day - 1} ledger closed: ${s.dayWorth} coins · Day ${s.day} dawns`);
    s.dayWorth = 0;
    s.dayCatches = 0;
  } else {
    say(`${TIMES[s.time].name} over Gullmere — new contract`);
  }
  s.contract = contractFor(s.day, s.time);
  s.contractDone = false;
  s.contractStart = s.catches;
  spawnAmbient();
}

function cast() {
  const reach = 0.35 + s.power * 0.65 * stats().cast;
  const tx = 470 + reach * 640;
  castAnim = { t: 0, fromX: s.rodTip.x, fromY: s.rodTip.y, toX: tx, toY: 300, reach };
  s.phase = 'casting';
  s.hint = 'Cast away…';
  sfx.cast();
}

function landLure() {
  s.phase = 'waiting';
  s.interest = 0.06;
  biteAt = 0.78 + rng() * 0.3;
  waitTimer = 0;
  s.jigCooldown = 0;
  s.lureDepth = Math.min(s.lureDepth, maxLureDepth(stats()));
  s.lure = { x: castAnim.toX, y: 300 + s.lureDepth * 330 };
  // A shadow starts circling far out and closes in as interest grows.
  const sp = pickSpecies(rng, s.spot, s.time, s.lureDepth, stats());
  s.shadow = { sp, angle: rng() * Math.PI * 2, dist: 190 };
  splash(s.lure.x, 300, 20);
  bubbles(s.lure.x, s.lure.y, 6);
  sfx.plip();
  s.hint = 'W/S lure depth · J / tap jig · wait for the shadow to commit';
}

function startBite() {
  s.phase = 'bite';
  const sp = s.shadow ? s.shadow.sp : pickSpecies(rng, s.spot, s.time, s.lureDepth, stats());
  biteTimer = biteWindow(sp); // 1.1s dart/jump, 1.4s others
  s.hooked = { sp, x: s.lure.x + 54, y: s.lure.y, dir: -1 };
  splash(s.lure.x, 300, 22);
  sfx.bite();
  s.hint = 'BITE! Strike now!';
}

function hookFish() {
  const sp = s.hooked.sp;
  const weight = fishWeight(rng, sp);
  s.fight = createFight(sp, weight, stats(), rng, castAnim ? castAnim.reach : 0.7);
  s.phase = 'fight';
  sfx.hook();
  say(`${sp.name} on! Read the surge.`);
  s.hint = 'Hold SPACE / REEL on turn & rest · ease off on surge · A/D steer';
}

function landFish() {
  const f = s.fight;
  const { sp, weight } = f;
  const perfect = isPerfect(f);
  const base = fishValue(sp, weight);
  const value = perfect ? Math.round(base * 1.25) : base;
  const isNew = !s.collection[sp.id];
  const isRecord = !s.best[sp.id] || weight > s.best[sp.id];
  s.collection[sp.id] = (s.collection[sp.id] || 0) + 1;
  if (isRecord) s.best[sp.id] = weight;
  s.catches += 1;
  s.dayCatches += 1;
  s.coins += value;
  s.dayWorth += value;
  s.log.push({ n: s.catches, name: sp.name, weight, value });
  s.catchCard = { sp, weight, value, perfect, isNew, isRecord };
  s.phase = 'caught';
  s.hooked = { sp, x: 430, y: 268, dir: 1 }; // landed in the world, by the pier
  s.lineTo = { x: 386, y: 260 };
  s.tension01 = 0.2;
  splash(430, 300, 34);
  s.floaters.push({ x: 430, y: 220, text: `+${value}`, life: 1.6 });
  sfx.splash(); sfx.coin();
  checkContract(sp, value);
  advanceClock();
  s.hint = 'SPACE / tap to cast again · B shop · L collection';
}

function checkContract(sp, value) {
  if (s.contractDone) return;
  const c = s.contract;
  const stretchLog = s.log.slice(s.contractStart);
  const speciesCount = new Set(stretchLog.map((e) => e.name)).size;
  const done = (c.kind === 'count' && stretchLog.length >= c.goal)
    || (c.kind === 'value' && value >= c.goal)
    || (c.kind === 'species' && speciesCount >= c.goal);
  if (done) {
    s.contractDone = true;
    s.coins += c.bonus;
    s.dayWorth += c.bonus;
    say(`Contract done! +${c.bonus} coins`);
  }
}

function loseFish(reason) {
  if (reason === 'snapped') sfx.snap(); else sfx.plip();
  say(reason === 'snapped' ? 'Line snapped — ease off on the surge!'
    : reason === 'escaped' ? 'It ran the line out…' : 'It shook free…');
  advanceClock();
  toAim();
}

const FIGHT_LABELS = { surge: 'SURGE — ease off!', turn: 'It turns — reel!', rest: 'It rests — reel it in!' };

function jig() {
  if (s.jigCooldown > 0) return; // spam is not a strategy
  s.jigCooldown = 0.9;
  jigBoost = 0.5;
  sfx.jig();
  bubbles(s.lure.x, s.lure.y, 5);
  // Fake nibble: sometimes the shadow taps and veers off. Striking at a
  // nibble (pressing during the flash) spooks it and interest drops.
  if (rng() < 0.4 && s.interest > 0.25 && s.interest < biteAt - 0.12) {
    s.nibbleT = 0.45;
    sfx.nibble();
  }
}

function update(dt) {
  if (s.paused) return;
  s.t += dt;
  if (s.messageT > 0) s.messageT -= dt;
  if (s.deniedT > 0) s.deniedT -= dt;
  if (s.messageT <= 0) s.message = '';
  for (const f of s.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(s.t * 1.4 + f.seed) * 7 * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 380) f.dir = 1;
  }
  s.particles = s.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of s.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.color.includes('200,240') ? -12 : 420) * dt;
  }
  s.floaters = s.floaters.filter((f) => (f.life -= dt) > 0);
  for (const f of s.floaters) f.y -= 34 * dt;

  if (s.phase === 'charging') {
    s.power = Math.min(1, s.power + dt * 0.85);
    s.rodBend = 0.15 + s.power * 0.4;
  }
  if (s.phase === 'casting' && castAnim) {
    castAnim.t += dt * 1.5;
    const k = Math.min(1, castAnim.t);
    const x = castAnim.fromX + (castAnim.toX - castAnim.fromX) * k;
    const y = castAnim.fromY + (castAnim.toY - castAnim.fromY) * k - Math.sin(k * Math.PI) * 130;
    s.lineTo = { x, y };
    s.lure = { x, y };
    s.rodBend = 0.5 - k * 0.3;
    if (k >= 1) landLure();
  }
  if (s.phase === 'waiting') {
    waitTimer += dt;
    s.jigCooldown = Math.max(0, s.jigCooldown - dt);
    s.nibbleT = Math.max(0, s.nibbleT - dt);
    if (keys.w || keys.arrowup) s.lureDepth = Math.max(0.08, s.lureDepth - dt * 0.55);
    if (keys.s || keys.arrowdown) s.lureDepth = Math.min(maxLureDepth(stats()), s.lureDepth + dt * 0.55);
    s.lure.y += ((300 + s.lureDepth * 330) - s.lure.y) * Math.min(1, dt * 5);
    s.lure.x += Math.sin(s.t * 1.8) * 9 * dt;
    jigBoost = Math.max(0, jigBoost - dt);
    s.interest = Math.min(1.15, s.interest
      + interestRate(stats(), s.spot, s.lureDepth, jigBoost > 0) * dt);
    if (s.shadow) {
      s.shadow.angle += dt * (0.9 + s.interest * 1.6);
      s.shadow.dist = 200 - Math.min(1, s.interest / biteAt) * 150;
    }
    if (rng() < dt * s.interest * 1.2) bubbles(s.lure.x, s.lure.y, 3);
    s.lineTo = { x: s.lure.x, y: s.lure.y };
    s.tension01 = 0.12 + Math.min(1, s.interest) * 0.2;
    s.rodBend = 0.18 + Math.min(1, s.interest) * 0.22;
    if (s.interest >= biteAt || waitTimer > 34) startBite();
  }
  if (s.phase === 'bite') {
    biteTimer -= dt;
    s.hooked.x += (s.lure.x + 40 - s.hooked.x) * dt * 6;
    s.hooked.y = s.lure.y + Math.sin(s.t * 18) * 5;
    s.lineTo = { x: s.hooked.x + s.hooked.dir * 95 * s.hooked.sp.size, y: s.hooked.y };
    s.tension01 = 0.45;
    s.rodBend = 0.55;
    if (biteTimer <= 0) {
      // Missed strike: interest halves, the shadow veers off but stays
      // temptable. No clock advance, no full reset (v3 pacing fix).
      s.interest = biteAt / 2;
      s.phase = 'waiting';
      s.hooked = null;
      if (s.shadow) s.shadow.dist = 200;
      say('Too slow — it veers off. Jig to tempt it back!');
      s.hint = 'W/S lure depth · J / tap jig · wait for the shadow to commit';
    }
  }
  if (s.phase === 'fight' && s.fight) {
    const f = s.fight;
    const steer = (keys.a || keys.arrowleft) ? -1
      : (keys.d || keys.arrowright) ? 1 : s.steerTouch;
    const reeling = !!(keys[' '] || mouseDown || s.reelTouch);
    stepFight(f, dt, { reel: reeling, steer }, rng);
    s.fightPhaseLabel = FIGHT_LABELS[f.phase];
    const fx = 430 + f.distance * 11 + f.dir * Math.sin(s.t * 2.2) * 26;
    const fy = f.sp.behaviour === 'jump' && f.phase === 'surge'
      ? 300 - Math.abs(Math.sin(s.t * 3.4)) * 86
      : 380 + f.sp.depth * 220 + Math.sin(s.t * 3) * 14;
    s.hooked = { sp: f.sp, x: Math.min(1180, fx), y: fy, dir: f.dir > 0 ? 1 : -1 };
    s.lineTo = { x: s.hooked.x + s.hooked.dir * 95 * f.sp.size, y: s.hooked.y - 6 };
    s.tension01 = Math.min(1, f.tension / f.limit);
    s.rodBend = 0.3 + s.tension01 * 0.65;
    if (reeling && (reelClickT -= dt) <= 0) { sfx.reel(); reelClickT = 0.09; }
    if (f.phase === 'surge' && rng() < dt * 6) splash(s.hooked.x, 300, 5);
    if (f.done === 'landed') landFish();
    else if (f.done) loseFish(f.done);
  }
  if (s.phase === 'aim' || s.phase === 'title') {
    s.rodBend += (0.15 - s.rodBend) * dt * 4;
    s.lineTo = s.phase === 'aim' ? { x: 560, y: 296 } : null;
    s.tension01 = 0.08;
  }
}

function press() {
  ensureAudio();
  if (s.paused) return;
  if (s.phase === 'title') { toAim(); return; }
  if (s.phase === 'aim') { s.phase = 'charging'; s.power = 0; s.hint = 'Release to cast — farther reaches deeper fish'; }
  else if (s.phase === 'waiting') {
    if (s.nibbleT > 0) { // struck at a fake nibble: spooked
      s.interest = Math.max(0.05, s.interest - 0.18);
      s.nibbleT = 0;
      say('Just a nibble — spooked it!');
      if (s.shadow) s.shadow.dist = 200;
    } else jig();
  } else if (s.phase === 'bite') hookFish();
  else if (s.phase === 'caught') toAim();
}

function release() {
  if (s.phase === 'charging') cast();
}

function buySelected(index = s.shopIndex) {
  const g = GEAR[index];
  const tier = s.owned[g.id] || 0;
  const next = g.tiers[tier + 1];
  if (!next) { say('Already the best.'); return; }
  if (s.coins < next.price) {
    sfx.denied();
    s.deniedIndex = index; s.deniedT = 0.9;
    say(`Need ${next.price} coins for ${next.name} — you have ${s.coins}.`);
    return;
  }
  s.coins -= next.price;
  s.owned[g.id] = tier + 1;
  sfx.buy();
  say(`${next.name} equipped!`);
}

function openPanel(phase) {
  s.phase = phase;
  s.catchCard = null;
}
function closePanel() { toAim(); }

function setSpot(i) {
  s.spot = i;
  spawnAmbient();
  say(`${SPOTS[s.spot].name} — ${SPOTS[s.spot].blurb}`);
}

function onKey(e, down) {
  const k = e.key.toLowerCase();
  keys[k] = down;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (!down) {
    if (k === ' ') release();
    return;
  }
  ensureAudio();
  if (k === 'p' || k === 'escape' && !['shop', 'log', 'help'].includes(s.phase)) {
    if (k === 'p') { s.paused = !s.paused; say(s.paused ? 'Paused' : 'Back to the water'); }
    return;
  }
  if (k === 'm') { s.muted = !s.muted; setMuted(s.muted); say(s.muted ? 'Sound off' : 'Sound on'); return; }
  if (s.paused) return;
  if (k === ' ') { press(); return; }
  if (s.phase === 'shop') {
    if (k === 'arrowup' || k === 'w') s.shopIndex = (s.shopIndex + GEAR.length - 1) % GEAR.length;
    if (k === 'arrowdown' || k === 's') s.shopIndex = (s.shopIndex + 1) % GEAR.length;
    if (k === 'enter') buySelected();
    if (k === 'b' || k === 'escape') closePanel();
    return;
  }
  if (s.phase === 'log' && (k === 'l' || k === 'escape')) { closePanel(); return; }
  if (s.phase === 'help' && (k === 'h' || k === 'escape')) { closePanel(); return; }
  if (['aim', 'title', 'caught'].includes(s.phase)) {
    if (['1', '2', '3'].includes(k)) {
      setSpot(Number(k) - 1);
      if (s.phase !== 'aim') toAim();
    }
    if (k === 'b') openPanel('shop');
    if (k === 'l') openPanel('log');
    if (k === 'h') openPanel('help');
  }
  if (s.phase === 'waiting' && k === 'j') press();
}

addEventListener('keydown', (e) => { if (!e.repeat) onKey(e, true); });
addEventListener('keyup', (e) => onKey(e, false));
addEventListener('blur', () => { keys = {}; mouseDown = false; s.steerTouch = 0; s.reelTouch = false; });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { keys = {}; mouseDown = false; }
});

// ---- pointer: mouse + touch share one path, buttons from render.js ----
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  const cx = e.touches ? e.touches[0].clientX : e.clientX;
  const cy = e.touches ? e.touches[0].clientY : e.clientY;
  return { x: (cx - r.left) * (1280 / r.width), y: (cy - r.top) * (720 / r.height) };
}

function buttonAt(x, y) {
  return UI_BUTTONS(s).find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}

function pointerDown(e) {
  ensureAudio();
  const { x, y } = canvasPos(e);
  const b = buttonAt(x, y);
  if (b) {
    if (b.action === 'shop') openPanel('shop');
    else if (b.action === 'log') openPanel('log');
    else if (b.action === 'help') openPanel('help');
    else if (b.action === 'close') closePanel();
    else if (b.action.startsWith('spot')) { setSpot(Number(b.action.slice(4))); if (s.phase !== 'aim') toAim(); }
    else if (b.action.startsWith('buy')) { s.shopIndex = Number(b.action.slice(3)); buySelected(); }
    else if (b.action === 'depthUp') s.lureDepth = Math.max(0.08, s.lureDepth - 0.12);
    else if (b.action === 'depthDown') s.lureDepth = Math.min(maxLureDepth(stats()), s.lureDepth + 0.12);
    else if (b.action === 'steerL') s.steerTouch = -1;
    else if (b.action === 'steerR') s.steerTouch = 1;
    else if (b.action === 'reel') s.reelTouch = true;
    else if (b.action === 'pause') { s.paused = !s.paused; say(s.paused ? 'Paused' : 'Back to the water'); }
    return;
  }
  if (['shop', 'log', 'help'].includes(s.phase)) return; // panel clicks don't cast
  mouseDown = true;
  press();
}

function pointerUp() {
  mouseDown = false;
  s.steerTouch = 0;
  s.reelTouch = false;
  release();
}

canvas.addEventListener('mousedown', pointerDown);
addEventListener('mouseup', pointerUp);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); pointerDown(e); }, { passive: false });
canvas.addEventListener('touchend', (e) => { e.preventDefault(); pointerUp(); }, { passive: false });
canvas.addEventListener('touchcancel', pointerUp);

// ---- staged screenshots: HONEST states a player can reach. Log length
// equals catches, weights/values come from the real formulas, coins obey
// coins = 20 + dayWorth - spent, contract state matches the stretch,
// fight tension uses the owned line's real limit. ----
function honestLog(entries) {
  return entries.map(([id, weight], i) => {
    const sp = SPECIES.find((x) => x.id === id);
    return { n: i + 1, name: sp.name, weight, value: fishValue(sp, weight) };
  });
}

function stage(shot) {
  // ONE chronological Day 1 across all four shots (v3): bite Dawn
  // catches 2 -> cover Dusk catches 5 -> catch Night catches 7 ->
  // shop Night catches 9. Coins/dayWorth/catches only ever rise, every
  // state reachable in a real session (3 casts per stretch).
  const DAY_LOG = [['perch', 0.6], ['dace', 0.7], ['trout', 1.4], ['carp', 1.6],
    ['perch', 0.9], ['trout', 1.2], ['pike', 1.9], ['eel', 1.7], ['koi', 1.3]];
  const setup = (count, owned, spent, contractBonus) => {
    s.log = honestLog(DAY_LOG.slice(0, count));
    if (count >= 7) { // catch #7 was a perfect read: +25% in the log too
      const pike = SPECIES.find((x) => x.id === 'pike');
      s.log[6].value = Math.round(fishValue(pike, 1.9) * 1.25);
    }
    s.catches = s.log.length;
    s.dayCatches = s.catches;
    s.dayWorth = s.log.reduce((a, e) => a + e.value, 0) + contractBonus;
    s.coins = 20 + s.dayWorth - spent;
    s.owned = owned;
    s.collection = {};
    s.best = {};
    for (const e of s.log) {
      const sp = SPECIES.find((x) => x.name === e.name);
      s.collection[sp.id] = (s.collection[sp.id] || 0) + 1;
      s.best[sp.id] = Math.max(s.best[sp.id] || 0, e.weight);
    }
  };
  const NO_GEAR = { rod: 0, reel: 0, line: 0, lure: 0, bait: 0 };
  if (shot === 'bite') {
    // Dawn, Reed Shallows: perch+dace landed, 2-species contract done,
    // third cast of the stretch is biting now.
    s.spot = 0; s.time = 0; s.day = 1; s.stretchCasts = 2;
    setup(2, NO_GEAR, 0, 35);
    s.contract = contractFor(1, 0); s.contractDone = true; s.contractStart = 0;
    spawnAmbient();
    s.phase = 'bite'; s.interest = 0.95;
    s.lure = { x: 760, y: 470 }; s.lureDepth = 0.52;
    const sp = SPECIES.find((x) => x.id === 'perch');
    s.hooked = { sp, x: 812, y: 462, dir: -1 };
    s.lineTo = { x: 760, y: 462 };
    s.tension01 = 0.45; s.rodBend = 0.55;
    s.hint = 'BITE! Strike now!';
    splash(760, 300, 20);
  } else if (shot === 'cover') {
    // Dusk, Gullmere Pier: 5 catches (dawn+noon contracts paid +90),
    // first dusk cast hooked a pike, surging at 24 m, tension 66/78.
    s.spot = 1; s.time = 2; s.day = 1; s.stretchCasts = 0;
    setup(5, NO_GEAR, 0, 90);
    s.contract = contractFor(1, 2); s.contractDone = false; s.contractStart = 5;
    spawnAmbient();
    const sp = SPECIES.find((x) => x.id === 'pike');
    s.fight = createFight(sp, 1.9, stats(), makeRng(3), 0.8);
    s.fight.distance = 24; s.fight.tension = 66; s.fight.phase = 'surge'; s.fight.phaseIdx = 0;
    s.phase = 'fight';
    s.fightPhaseLabel = FIGHT_LABELS.surge;
    s.hooked = { sp, x: 430 + 24 * 11, y: 512, dir: 1 }; // x matches distance
    s.lineTo = { x: s.hooked.x + 100, y: 506 };
    s.tension01 = 66 / 78; s.rodBend = 0.85;
    s.hint = 'Hold SPACE / REEL on turn & rest · ease off on surge · A/D steer';
    splash(s.hooked.x, 300, 18);
  } else if (shot === 'catch') {
    // Night falls as catch #7 (perfect pike) lands: dusk stretch spent,
    // night contract (a fish worth 25+) is now live.
    s.spot = 1; s.time = 3; s.day = 1; s.stretchCasts = 0;
    setup(7, NO_GEAR, 0, 90);
    s.contract = contractFor(1, 3); s.contractDone = false; s.contractStart = 7;
    spawnAmbient();
    s.phase = 'caught';
    const sp = SPECIES.find((x) => x.id === 'pike');
    const value = Math.round(fishValue(sp, 1.9) * 1.25);
    s.catchCard = { sp, weight: 1.9, value, perfect: true, isNew: true, isRecord: true };
    s.hooked = { sp, x: 430, y: 268, dir: 1 };
    s.lineTo = { x: 530, y: 262 };
    s.tension01 = 0.2; s.rodBend = 0.4;
    s.floaters.push({ x: 430, y: 216, text: `+${value}`, life: 1.6 });
    splash(430, 300, 30);
    s.hint = 'SPACE / tap to cast again · B shop · L collection';
  } else if (shot === 'shop') {
    // Night, Moonwater Deep: eel+koi landed (night contract +40 done),
    // rod+reel+lure tier 1 bought for 145, ledger strip shows last fish.
    s.spot = 2; s.time = 3; s.day = 1; s.stretchCasts = 2;
    setup(9, { rod: 1, reel: 1, line: 0, lure: 1, bait: 0 }, 55 + 50 + 40, 130);
    s.contract = contractFor(1, 3); s.contractDone = true; s.contractStart = 7;
    spawnAmbient();
    s.phase = 'shop'; s.shopIndex = 2;
    s.hint = 'Tackle shop — every slot does a different job';
  }
}

spawnAmbient();
const shot = params.get('shot');
if (shot && ['cover', 'bite', 'catch', 'shop'].includes(shot)) stage(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else if (!reduced) s.t += dt * 0.35;
  drawScene(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless playtests (read-only state + the same input paths).
window.__moonwater = { state: s, press, release, toAim, buySelected, setSpot, openPanel, closePanel };
