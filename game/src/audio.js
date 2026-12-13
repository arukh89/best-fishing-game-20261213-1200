// Moonwater Ledger — tiny synth: cast whoosh, plip, bite alarm, reel clicks,
// splash and a coin chime. Created on first input; silent until then.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.08, 1400); },
  plip() { tone(620, 0.16, 'sine', 0.12, 240); noise(0.12, 0.06, 700); },
  jig() { tone(880, 0.08, 'triangle', 0.05, 660); },
  nibble() { tone(520, 0.07, 'triangle', 0.06, 430); },
  bite() { tone(1180, 0.14, 'square', 0.07); tone(1180, 0.14, 'square', 0.07, null, 0.18); noise(0.25, 0.1, 600); },
  hook() { tone(300, 0.2, 'sawtooth', 0.06, 720); noise(0.3, 0.12, 500); },
  reel() { tone(1500 + Math.random() * 300, 0.03, 'square', 0.018); },
  splash() { noise(0.4, 0.14, 480); },
  snap() { tone(900, 0.25, 'sawtooth', 0.1, 120); },
  coin() { tone(1320, 0.12, 'triangle', 0.1); tone(1760, 0.2, 'triangle', 0.1, null, 0.1); },
  buy() { tone(880, 0.1, 'triangle', 0.1); tone(1174, 0.14, 'triangle', 0.1, null, 0.09); tone(1568, 0.22, 'triangle', 0.1, null, 0.18); },
  denied() { tone(220, 0.18, 'square', 0.06, 180); },
};
