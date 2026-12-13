// Moonwater Ledger — game loop and input: charge a cast, set the lure depth,
// jig until interest peaks, strike on the bite, then read the fish through
// the fight. Keyboard and mouse, offline, no assets to load.
import { SPOTS, TIMES, SPECIES, GEAR, CONTRACTS, gearStats } from './data.js';
import { makeRng, pickSpecies, fishWeight, fishValue, createFight, stepFight } from './sim.js';
import { drawScene } from './render.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed') || 7));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const s = {
  t: 0, phase: 'title', spot: 1, time: 2,
  coins: 20, catches: 0, dayWorth: 0, log: [],
  owned: { rod: 0, reel: 0, line: 0, lure: 0, bait: 0 },
  contract: CONTRACTS[0], contractDone: false,
  power: 0, interest: 0, lure: null, lureDepth: 0.55,
  hooked: null, fight: null, fightPhaseLabel: '',
  ambient: [], particles: [], message: '', messageT: 0,
  hint: 'SPACE or click to begin', shopIndex: 0, catchCard: null,
  rodGrip: { x: 238, y: 196 }, rodTip: { x: 470, y: 96 }, rodBend: 0.15,
  lineTo: null, tension01: 0,
};
let castAnim = null;
let biteTimer = 0;
let waitTimer = 0;
let jigBoost = 0;
let keys = {};
let mouseDown = false;
let reelClickT = 0;

function stats() { return gearStats(s.owned); }

function say(msg) { s.message = msg; s.messageT = 2.6; }

function spawnAmbient() {
  s.ambient = [];
  const pool = SPECIES.filter((sp) => sp.spots.includes(s.spot));
  for (let i = 0; i < 6; i++) {
    const sp = pool[i % pool.length];
    s.ambient.push({
      sp, x: 420 + rng() * 800, y: 380 + sp.depth * 250 + rng() * 40,
      dir: rng() < 0.5 ? -1 : 1, speed: 14 + rng() * 26, seed: rng() * 9,
    });
  }
}

function splash(x, y, n = 16, color = '#dff6ff') {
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
  s.hint = hint || 'Hold SPACE to charge · release to cast · 1/2/3 spot · T time · B shop';
}

function cast() {
  const reach = 0.35 + s.power * 0.65 * stats().cast;
  const tx = 470 + reach * 640;
  castAnim = { t: 0, fromX: s.rodTip.x, fromY: s.rodTip.y, toX: tx, toY: 300 };
  s.phase = 'casting';
  s.hint = 'Cast away…';
  sfx.cast();
}

function landLure() {
  s.phase = 'waiting';
  s.interest = 0.06;
  waitTimer = 0;
  s.lure = { x: castAnim.toX, y: 300 + s.lureDepth * 330 };
  splash(s.lure.x, 300, 20);
  bubbles(s.lure.x, s.lure.y, 6);
  sfx.plip();
  s.hint = 'W/S lure depth · J or click jig · strike when BITE! flashes';
}

function startBite() {
  s.phase = 'bite';
  biteTimer = 0.85;
  const sp = pickSpecies(rng, s.spot, s.time, s.lureDepth, stats().attract);
  s.hooked = { sp, x: s.lure.x + 54, y: s.lure.y, dir: -1 };
  splash(s.lure.x, 300, 22);
  sfx.bite();
  s.hint = 'BITE! Press SPACE or click to strike!';
}

function hookFish() {
  const sp = s.hooked.sp;
  const weight = fishWeight(rng, sp);
  s.fight = createFight(sp, weight, stats(), rng);
  s.phase = 'fight';
  sfx.hook();
  say(`${sp.name} on! Read the surge.`);
  s.hint = 'Hold SPACE reel on turn/rest · ease off on surge · A/D steer against the run';
}

function landFish() {
  const { sp, weight } = s.fight;
  const value = fishValue(sp, weight);
  s.catches += 1;
  s.coins += value;
  s.dayWorth += value;
  s.log.push({ name: sp.name, weight, value });
  s.catchCard = { sp, weight, value };
  s.phase = 'caught';
  s.hooked = null; s.lineTo = null; s.tension01 = 0;
  splash(560, 300, 30);
  sfx.splash(); sfx.coin();
  checkContract(sp, value);
  s.hint = 'SPACE or click to cast again · B shop · L log';
}

function checkContract(sp, value) {
  if (s.contractDone) return;
  const c = s.contract;
  const speciesCount = new Set(s.log.map((e) => e.name)).size;
  const done = (c.kind === 'count' && s.catches >= c.goal)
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
  sfx.snap();
  say(reason === 'snapped' ? 'Line snapped — ease off on the surge!' : 'It shook free…');
  toAim();
}

const FIGHT_LABELS = { surge: 'SURGE — ease off!', turn: 'It turns — reel!', rest: 'It rests — reel it in!' };

function update(dt) {
  s.t += dt;
  if (s.messageT > 0) s.messageT -= dt;
  if (s.messageT <= 0) s.message = '';
  // ambient fish drift
  for (const f of s.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(s.t * 1.4 + f.seed) * 7 * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 380) f.dir = 1;
  }
  // particles
  s.particles = s.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of s.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.color.includes('200,240') ? -12 : 420) * dt;
  }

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
    if (keys.w || keys.arrowup) s.lureDepth = Math.max(0.08, s.lureDepth - dt * 0.55);
    if (keys.s || keys.arrowdown) s.lureDepth = Math.min(0.98, s.lureDepth + dt * 0.55);
    s.lure.y += ((300 + s.lureDepth * 330) - s.lure.y) * Math.min(1, dt * 5);
    s.lure.x += Math.sin(s.t * 1.8) * 9 * dt;
    jigBoost = Math.max(0, jigBoost - dt * 0.22);
    const depthMatch = 1 - Math.abs(SPOTS[s.spot].depth - s.lureDepth);
    s.interest = Math.min(1, s.interest + dt * (0.055 + jigBoost) * stats().attract * (0.5 + depthMatch));
    if (rng() < dt * s.interest * 1.4) { sfx.nibble(); bubbles(s.lure.x, s.lure.y, 3); }
    s.lineTo = { x: s.lure.x, y: s.lure.y };
    s.tension01 = 0.12 + s.interest * 0.2;
    s.rodBend = 0.18 + s.interest * 0.22;
    if (s.interest >= 1 || waitTimer > 26) startBite();
  }
  if (s.phase === 'bite') {
    biteTimer -= dt;
    s.hooked.x += (s.lure.x + 40 - s.hooked.x) * dt * 6;
    s.hooked.y = s.lure.y + Math.sin(s.t * 18) * 5;
    s.lineTo = { x: s.hooked.x - 44 * s.hooked.sp.size, y: s.hooked.y };
    s.tension01 = 0.45;
    s.rodBend = 0.55;
    if (biteTimer <= 0) { say('Too slow — it spat the lure.'); toAim(); }
  }
  if (s.phase === 'fight' && s.fight) {
    const f = s.fight;
    const steer = (keys.a || keys.arrowleft) ? -1 : (keys.d || keys.arrowright) ? 1 : 0;
    stepFight(f, dt, { reel: !!(keys[' '] || mouseDown), steer }, rng);
    s.fightPhaseLabel = FIGHT_LABELS[f.phase];
    const fx = 430 + f.distance * 11 + f.dir * Math.sin(s.t * 2.2) * 26;
    const fy = f.sp.behaviour === 'jump' && f.phase === 'surge'
      ? 300 - Math.abs(Math.sin(s.t * 3.4)) * 86
      : 380 + f.sp.depth * 220 + Math.sin(s.t * 3) * 14;
    s.hooked = { sp: f.sp, x: Math.min(1180, fx), y: fy, dir: f.dir > 0 ? 1 : -1 };
    s.lineTo = { x: s.hooked.x - s.hooked.dir * 46 * f.sp.size, y: s.hooked.y - 6 };
    s.tension01 = Math.min(1, f.tension / f.limit);
    s.rodBend = 0.3 + s.tension01 * 0.65;
    if ((keys[' '] || mouseDown) && (reelClickT -= dt) <= 0) { sfx.reel(); reelClickT = 0.09; }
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
  if (s.phase === 'title') { toAim(); return; }
  if (s.phase === 'aim') { s.phase = 'charging'; s.power = 0; s.hint = 'Release to cast — farther reaches deeper fish'; }
  else if (s.phase === 'waiting') { jigBoost = Math.min(0.3, jigBoost + 0.16); sfx.jig(); bubbles(s.lure.x, s.lure.y, 5); }
  else if (s.phase === 'bite') hookFish();
  else if (s.phase === 'caught') toAim();
}

function release() {
  if (s.phase === 'charging') cast();
}

function buySelected() {
  const g = GEAR[s.shopIndex];
  const tier = s.owned[g.id] || 0;
  const next = g.tiers[tier + 1];
  if (!next) { say('Already the best.'); return; }
  if (s.coins < next.price) { sfx.denied(); say(`Need ${next.price} coins for ${next.name}.`); return; }
  s.coins -= next.price;
  s.owned[g.id] = tier + 1;
  sfx.buy();
  say(`${next.name} equipped!`);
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
  if (k === ' ') { press(); return; }
  if (s.phase === 'shop') {
    if (k === 'arrowup' || k === 'w') s.shopIndex = (s.shopIndex + GEAR.length - 1) % GEAR.length;
    if (k === 'arrowdown' || k === 's') s.shopIndex = (s.shopIndex + 1) % GEAR.length;
    if (k === 'enter') buySelected();
    if (k === 'b' || k === 'escape') toAim();
    return;
  }
  if (s.phase === 'log' && (k === 'l' || k === 'escape')) { toAim(); return; }
  if (s.phase === 'help' && (k === 'h' || k === 'escape')) { toAim(); return; }
  if (['aim', 'title', 'caught'].includes(s.phase)) {
    if (['1', '2', '3'].includes(k)) {
      s.spot = Number(k) - 1;
      spawnAmbient();
      say(`${SPOTS[s.spot].name} — ${SPOTS[s.spot].blurb}`);
      if (s.phase !== 'aim') toAim();
    }
    if (k === 't') {
      s.time = (s.time + 1) % TIMES.length;
      say(`${TIMES[s.time].name} over Gullmere`);
    }
    if (k === 'b') { s.phase = 'shop'; s.catchCard = null; }
    if (k === 'l') { s.phase = 'log'; s.catchCard = null; }
    if (k === 'h') { s.phase = 'help'; s.catchCard = null; }
  }
  if (s.phase === 'waiting' && k === 'j') press();
}

addEventListener('keydown', (e) => { if (!e.repeat) onKey(e, true); });
addEventListener('keyup', (e) => onKey(e, false));
canvas.addEventListener('mousedown', () => { mouseDown = true; press(); });
addEventListener('mouseup', () => { mouseDown = false; release(); });
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); mouseDown = true; press(); }, { passive: false });
canvas.addEventListener('touchend', (e) => { e.preventDefault(); mouseDown = false; release(); }, { passive: false });

// ---- staged screenshots: real renders of this same scene, seeded state ----
function stage(shot) {
  s.log = [
    { name: 'Reed Perch', weight: 0.6, value: 6 },
    { name: 'Gullmere Trout', weight: 1.8, value: 24 },
    { name: 'Ledger Carp', weight: 2.6, value: 31 },
  ];
  s.catches = 7;
  s.coins = 86;
  s.dayWorth = 148;
  if (shot === 'cover') {
    s.spot = 1; s.time = 2; spawnAmbient();
    const sp = SPECIES.find((x) => x.id === 'trout');
    s.fight = createFight(sp, 2.1, { tensionLimit: 100, reel: 1 }, makeRng(3));
    s.fight.distance = 34; s.fight.tension = 68; s.fight.phase = 'surge';
    s.phase = 'fight';
    s.fightPhaseLabel = FIGHT_LABELS.surge;
    s.hooked = { sp, x: 806, y: 252, dir: 1 };
    s.lineTo = { x: 762, y: 244 };
    s.tension01 = 0.68; s.rodBend = 0.78;
    s.hint = 'Hold SPACE reel on turn/rest · ease off on surge · A/D steer';
    splash(806, 300, 26);
  } else if (shot === 'bite') {
    s.spot = 0; s.time = 0; spawnAmbient();
    s.phase = 'bite'; s.interest = 1;
    s.lure = { x: 760, y: 470 };
    const sp = SPECIES.find((x) => x.id === 'perch');
    s.hooked = { sp, x: 812, y: 462, dir: -1 };
    s.lineTo = { x: 786, y: 462 };
    s.tension01 = 0.45; s.rodBend = 0.55;
    s.hint = 'BITE! Press SPACE or click to strike!';
    splash(760, 300, 20);
  } else if (shot === 'catch') {
    s.spot = 1; s.time = 1; spawnAmbient();
    s.phase = 'caught';
    const sp = SPECIES.find((x) => x.id === 'pike');
    s.catchCard = { sp, weight: 3.4, value: 42 };
    s.catches = 8; s.coins = 128; s.dayWorth = 190;
    s.log.push({ name: 'Piling Pike', weight: 3.4, value: 42 });
    s.hint = 'SPACE or click to cast again · B shop · L log';
  } else if (shot === 'shop') {
    s.spot = 2; s.time = 3; spawnAmbient();
    s.phase = 'shop'; s.shopIndex = 2;
    s.owned = { rod: 1, reel: 1, line: 0, lure: 1, bait: 0 };
    s.coins = 132; s.dayWorth = 214; s.catches = 9;
    s.hint = 'Tackle shop — gear changes the cast';
  }
}

spawnAmbient();
const shot = params.get('shot');
if (shot) stage(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else { s.t += reduced ? 0 : dt * 0.35; }
  drawScene(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless playtests (read-only state + the same input paths).
window.__moonwater = { state: s, press, release, toAim };
