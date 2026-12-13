// Moonwater Ledger v3 — cross-section renderer: sky, surface and
// underwater in one frame. Eight species, eight silhouettes. Panels dock
// to the edges so the water stays visible; every button drawn here is
// clickable (UI_BUTTONS is shared with main.js pointer handling).
import { SPOTS, TIMES, GEAR, SPECIES } from './data.js';

export const W = 1280;
export const H = 720;
const SURFACE = 300;

function grad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(10,28,42,${alpha})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,245,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#eaf6fc', weight = 700, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

// ---- species silhouettes: shape, not just colour ---------------------
const SHAPES = {
  perch: { len: 0.92, hgt: 0.62, snout: 0.1, tail: 'fork', pattern: 'bars', dorsal: 'spiky' },
  dace: { len: 1.05, hgt: 0.4, snout: 0.22, tail: 'fork', pattern: 'line', dorsal: 'small' },
  trout: { len: 1.15, hgt: 0.48, snout: 0.3, tail: 'square', pattern: 'spots', dorsal: 'small' },
  pike: { len: 1.55, hgt: 0.34, snout: 0.55, tail: 'fork', pattern: 'pale-spots', dorsal: 'rear' },
  carp: { len: 1.0, hgt: 0.66, snout: 0.08, tail: 'fork', pattern: 'scales', dorsal: 'long', whiskers: true },
  eel: { len: 1.9, hgt: 0.2, snout: 0.3, tail: 'ribbon', pattern: 'glowline', dorsal: 'none' },
  sturgeon: { len: 1.5, hgt: 0.42, snout: 0.5, tail: 'shark', pattern: 'plates', dorsal: 'rear', whiskers: true },
  koi: { len: 1.05, hgt: 0.55, snout: 0.12, tail: 'flow', pattern: 'patches', dorsal: 'long', whiskers: true },
};

export function drawFish(ctx, x, y, size, sp, dir, t, alpha = 1, silhouette = false) {
  const sh = SHAPES[sp.shape] || SHAPES.perch;
  const L = 92 * size * sh.len;
  const Hh = 92 * size * sh.hgt;
  const wag = Math.sin(t * 7 + x * 0.02) * 0.14;
  const body = silhouette ? 'rgba(30,64,84,0.95)' : sp.body;
  const fin = silhouette ? 'rgba(30,64,84,0.95)' : sp.fin;
  const stripe = silhouette ? 'rgba(30,64,84,0.95)' : sp.stripe;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  if (sp.shape === 'eel') {
    // ribbon body: a sine spine with a fin fringe
    ctx.strokeStyle = body;
    ctx.lineWidth = Hh * 0.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = -L * 0.55 + (i / 10) * L * 1.05;
      const py = Math.sin(t * 6 + i * 0.9) * Hh * 0.55 * (1 - i / 14);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = -L * 0.55 + (i / 10) * L * 1.05;
      const py = Math.sin(t * 6 + i * 0.9) * Hh * 0.55 * (1 - i / 14) - Hh * 0.3;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    // tail
    ctx.fillStyle = fin;
    ctx.beginPath();
    const tx = -L * 0.46;
    if (sh.tail === 'shark') {
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx - L * 0.3, -Hh * 0.95 + wag * Hh);
      ctx.lineTo(tx - L * 0.16, wag * Hh * 0.4);
      ctx.lineTo(tx - L * 0.22, Hh * 0.55 + wag * Hh);
    } else if (sh.tail === 'flow') {
      ctx.moveTo(tx, -Hh * 0.2);
      ctx.quadraticCurveTo(tx - L * 0.42, -Hh * 0.8 + wag * Hh, tx - L * 0.36, wag * Hh);
      ctx.quadraticCurveTo(tx - L * 0.42, Hh * 0.8 + wag * Hh, tx, Hh * 0.2);
    } else if (sh.tail === 'square') {
      ctx.moveTo(tx, -Hh * 0.34);
      ctx.lineTo(tx - L * 0.24, -Hh * 0.52 + wag * Hh);
      ctx.lineTo(tx - L * 0.24, Hh * 0.52 + wag * Hh);
      ctx.lineTo(tx, Hh * 0.34);
    } else { // fork
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx - L * 0.28, -Hh * 0.72 + wag * Hh);
      ctx.lineTo(tx - L * 0.18, wag * Hh * 0.4);
      ctx.lineTo(tx - L * 0.28, Hh * 0.72 + wag * Hh);
    }
    ctx.closePath(); ctx.fill();
    // body with snout
    const g = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
    g.addColorStop(0, body);
    g.addColorStop(1, silhouette ? body : '#ffffff55');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, 0);
    ctx.quadraticCurveTo(-L * 0.18, -Hh * 0.62, L * 0.22, -Hh * 0.42);
    ctx.quadraticCurveTo(L * (0.42 + sh.snout * 0.35), -Hh * 0.18, L * (0.5 + sh.snout * 0.3), 0);
    ctx.quadraticCurveTo(L * (0.42 + sh.snout * 0.35), Hh * 0.2, L * 0.2, Hh * 0.44);
    ctx.quadraticCurveTo(-L * 0.18, Hh * 0.62, -L * 0.5, 0);
    ctx.closePath(); ctx.fill();
    // pattern
    ctx.fillStyle = stripe;
    if (sh.pattern === 'bars') {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(-L * 0.3 + i * L * 0.17, 0, L * 0.035, Hh * 0.42, 0.2, 0, Math.PI * 2);
        ctx.globalAlpha = alpha * 0.8; ctx.fill(); ctx.globalAlpha = alpha;
      }
    } else if (sh.pattern === 'spots' || sh.pattern === 'pale-spots') {
      for (let i = 0; i < 14; i++) {
        const px = -L * 0.38 + (i % 7) * L * 0.12;
        const py = (Math.floor(i / 7) - 0.5) * Hh * 0.44 + Math.sin(i * 3.7) * Hh * 0.1;
        ctx.beginPath(); ctx.arc(px, py, Math.max(1.6, Hh * 0.07), 0, Math.PI * 2);
        ctx.globalAlpha = alpha * 0.85; ctx.fill(); ctx.globalAlpha = alpha;
      }
    } else if (sh.pattern === 'scales') {
      ctx.strokeStyle = stripe; ctx.lineWidth = 1.8;
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-L * 0.32 + i * L * 0.13, -Hh * 0.24 + r * Hh * 0.24, Hh * 0.16, 0.2, Math.PI - 0.2);
        ctx.globalAlpha = alpha * 0.6; ctx.stroke(); ctx.globalAlpha = alpha;
      }
    } else if (sh.pattern === 'plates') {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        const px = -L * 0.36 + i * L * 0.15;
        ctx.moveTo(px, -Hh * 0.34); ctx.lineTo(px + L * 0.05, -Hh * 0.52); ctx.lineTo(px + L * 0.1, -Hh * 0.34);
        ctx.closePath(); ctx.fill();
      }
    } else if (sh.pattern === 'patches') {
      [[-0.22, -0.12, 0.2], [0.08, 0.14, 0.16], [0.3, -0.16, 0.12]].forEach(([fx, fy, fr]) => {
        ctx.beginPath();
        ctx.ellipse(L * fx, Hh * fy, L * fr * 0.6, Hh * fr, 0.4, 0, Math.PI * 2);
        ctx.globalAlpha = alpha * 0.9; ctx.fill(); ctx.globalAlpha = alpha;
      });
    } else if (sh.pattern === 'line') {
      ctx.fillRect(-L * 0.44, -Hh * 0.06, L * 0.86, Hh * 0.12);
    }
    // dorsal fin
    ctx.fillStyle = fin;
    ctx.beginPath();
    if (sh.dorsal === 'spiky') {
      for (let i = 0; i < 5; i++) {
        const px = -L * 0.22 + i * L * 0.1;
        ctx.moveTo(px, -Hh * 0.44);
        ctx.lineTo(px + L * 0.035, -Hh * 0.78);
        ctx.lineTo(px + L * 0.07, -Hh * 0.42);
      }
    } else if (sh.dorsal === 'rear') {
      ctx.moveTo(-L * 0.42, -Hh * 0.3);
      ctx.lineTo(-L * 0.3, -Hh * 0.72);
      ctx.lineTo(-L * 0.16, -Hh * 0.36);
    } else if (sh.dorsal === 'long') {
      ctx.moveTo(-L * 0.34, -Hh * 0.42);
      ctx.quadraticCurveTo(0, -Hh * 0.78, L * 0.26, -Hh * 0.4);
      ctx.lineTo(L * 0.1, -Hh * 0.34);
      ctx.lineTo(-L * 0.2, -Hh * 0.34);
    } else if (sh.dorsal === 'small') {
      ctx.moveTo(-L * 0.08, -Hh * 0.44);
      ctx.lineTo(L * 0.06, -Hh * 0.72);
      ctx.lineTo(L * 0.2, -Hh * 0.4);
    }
    ctx.closePath(); ctx.fill();
    // pectoral fin
    ctx.beginPath();
    ctx.ellipse(L * 0.16, Hh * 0.3, L * 0.11, Hh * 0.16, 0.7, 0, Math.PI * 2);
    ctx.fill();
    if (sh.whiskers && !silhouette) {
      ctx.strokeStyle = stripe; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(L * (0.46 + sh.snout * 0.3), Hh * 0.12);
      ctx.quadraticCurveTo(L * 0.62, Hh * 0.3, L * 0.56, Hh * 0.48);
      ctx.stroke();
    }
  }
  // eye
  const ex = sp.shape === 'eel' ? L * 0.42 : L * (0.36 + sh.snout * 0.22);
  ctx.fillStyle = silhouette ? 'rgba(160,220,245,0.5)' : '#10202c';
  ctx.beginPath(); ctx.arc(ex, -Hh * 0.14, Math.max(2.2, Hh * 0.09), 0, Math.PI * 2); ctx.fill();
  if (!silhouette) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex + 1.5, -Hh * 0.18, Math.max(1, Hh * 0.035), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, s) {
  const time = TIMES[s.time];
  grad(ctx, 0, 0, W, SURFACE, time.sky);
  const sx = 180 + time.sun * 920;
  const sy = s.time === 1 ? 78 : 168;
  if (s.time === 3) {
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath(); ctx.arc(sx, 92, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = time.sky[0];
    ctx.beginPath(); ctx.arc(sx + 16, 82, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) ctx.fillRect((i * 173) % W, (i * 67) % 210, 2, 2);
  } else {
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
    glow.addColorStop(0, 'rgba(255,240,190,0.95)');
    glow.addColorStop(0.25, 'rgba(255,200,120,0.55)');
    glow.addColorStop(1, 'rgba(255,180,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 160, sy - 160, 320, 320);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sx, sy, 36, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(38,70,96,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, SURFACE - 46 - Math.sin(x * 0.006 + 2) * 34 - Math.sin(x * 0.017) * 12);
  ctx.lineTo(W, SURFACE);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.7)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const gx = 560 + i * 130 + Math.sin(s.t * 0.7 + i) * 16;
    const gy = 92 + (i % 3) * 34 + Math.cos(s.t + i * 2) * 5;
    const flap = Math.sin(s.t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 15, gy + flap);
    ctx.quadraticCurveTo(gx, gy - 7, gx + 2, gy);
    ctx.quadraticCurveTo(gx + 8, gy - 7, gx + 18, gy + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, s) {
  const time = TIMES[s.time];
  grad(ctx, 0, SURFACE, W, H - SURFACE, time.water);
  ctx.save();
  ctx.globalAlpha = 0.1 * time.light;
  ctx.fillStyle = '#fff8d8';
  for (let i = 0; i < 6; i++) {
    const rx = 240 + i * 180 + Math.sin(s.t * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE); ctx.lineTo(rx + 52, SURFACE);
    ctx.lineTo(rx + 150, H); ctx.lineTo(rx + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#dff6ff';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const y = SURFACE + 42 + row * 74 + Math.sin(x * 0.02 + s.t * 1.6 + row * 2) * 5;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = s.spot === 2 ? '#10283e' : '#1d4a3a';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 26 - Math.sin(x * 0.008 + s.spot) * 16);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  if (s.spot === 0) {
    ctx.strokeStyle = '#2e8f5e'; ctx.lineWidth = 5;
    for (let i = 0; i < 26; i++) {
      const rx = 330 + i * 36 + Math.sin(i * 7) * 10;
      const sway = Math.sin(s.t * 1.3 + i) * 9;
      ctx.beginPath();
      ctx.moveTo(rx, H - 18);
      ctx.quadraticCurveTo(rx + sway * 0.4, 520, rx + sway, 392 + (i % 5) * 22);
      ctx.stroke();
      ctx.fillStyle = '#7a5a2b';
      ctx.fillRect(rx + sway - 4, 380 + (i % 5) * 22, 8, 30);
    }
  } else if (s.spot === 1) {
    ctx.fillStyle = '#4a3826';
    [430, 760, 1080].forEach((px) => ctx.fillRect(px, SURFACE - 6, 26, H - SURFACE - 30));
    ctx.fillStyle = '#33505e';
    [[520, 668, 90], [900, 682, 120], [1180, 664, 80]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    });
  } else {
    ctx.fillStyle = '#0c2236';
    ctx.beginPath();
    ctx.moveTo(620, H); ctx.lineTo(820, 520); ctx.lineTo(1280, 560); ctx.lineTo(1280, H);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(140,230,255,0.8)';
    for (let i = 0; i < 60; i++) {
      const px = (i * 211 + Math.sin(s.t + i) * 14) % W;
      const py = SURFACE + 60 + ((i * 97) % 340);
      ctx.beginPath(); ctx.arc(px, py, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(235,250,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 18) {
    const y = SURFACE + Math.sin(x * 0.03 + s.t * 2.4) * 3.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, SURFACE + 4, W, 12);
}

function drawPierAndAngler(ctx, s) {
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(0, SURFACE - 26, 330, 16);
  ctx.fillStyle = '#54381f';
  for (let x = 6; x < 330; x += 44) ctx.fillRect(x, SURFACE - 26, 4, 16);
  [36, 150, 292].forEach((px) => ctx.fillRect(px, SURFACE - 12, 20, 190));
  ctx.fillStyle = '#3c2a18';
  ctx.fillRect(52, SURFACE - 128, 8, 104);
  const flick = 0.75 + Math.sin(s.t * 9) * 0.12;
  const lg = ctx.createRadialGradient(56, SURFACE - 140, 4, 56, SURFACE - 140, 90);
  lg.addColorStop(0, `rgba(255,214,140,${0.85 * flick})`);
  lg.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(-40, SURFACE - 240, 200, 200);
  ctx.fillStyle = '#2c2014';
  ctx.fillRect(44, SURFACE - 156, 24, 30);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(49, SURFACE - 150, 14, 18);
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(96, SURFACE - 58, 52, 32);
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 3;
  ctx.strokeRect(96, SURFACE - 58, 52, 32);
  ctx.fillStyle = '#8aa4b4';
  ctx.beginPath();
  ctx.moveTo(262, SURFACE - 26); ctx.lineTo(268, SURFACE - 62);
  ctx.lineTo(300, SURFACE - 62); ctx.lineTo(306, SURFACE - 26);
  ctx.closePath(); ctx.fill();
  const ax = 196, ay = SURFACE - 26;
  ctx.fillStyle = '#274b63';
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay);
  ctx.quadraticCurveTo(ax - 30, ay - 78, ax - 4, ay - 96);
  ctx.quadraticCurveTo(ax + 26, ay - 92, ax + 28, ay - 40);
  ctx.lineTo(ax + 34, ay);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d3849';
  ctx.fillRect(ax + 8, ay - 34, 58, 15);
  ctx.fillRect(ax + 52, ay - 34, 14, 34);
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(ax + 2, ay - 112, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 124, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 130, 17, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a4a3a';
  ctx.fillRect(ax - 14, ay - 128, 34, 6);
  ctx.strokeStyle = '#274b63';
  ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 16, ay - 78);
  ctx.lineTo(s.rodGrip.x, s.rodGrip.y);
  ctx.stroke();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(s.rodGrip.x, s.rodGrip.y, 8, 0, Math.PI * 2); ctx.fill();
  // rod colour/length by tier: willow pale, ash mid, carbon dark + longer tip
  const rodTier = s.owned.rod || 0;
  const tip = { x: s.rodTip.x + rodTier * 26, y: s.rodTip.y - rodTier * 10 };
  s.rodTipDraw = tip;
  const bend = s.rodBend;
  ctx.strokeStyle = ['#a8895a', '#6b4a2e', '#22262b'][rodTier];
  ctx.lineWidth = 6 - rodTier;
  ctx.beginPath();
  ctx.moveTo(s.rodGrip.x - 26, s.rodGrip.y + 16);
  ctx.quadraticCurveTo(s.rodGrip.x + 150, s.rodGrip.y - 96 + bend * 60, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = ['#b8c4cc', '#d8b25a', '#9ad6e8'][s.owned.reel || 0];
  ctx.beginPath(); ctx.arc(s.rodGrip.x + 8, s.rodGrip.y + 14, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a6a72'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(s.rodGrip.x + 8, s.rodGrip.y + 14, 13, 0, Math.PI * 2); ctx.stroke();
}

function drawLine(ctx, s) {
  if (!s.lineTo) return;
  const tip = s.rodTipDraw || s.rodTip;
  const sag = s.tension01 > 0.55 ? 6 : 46 * (1 - s.tension01);
  ctx.strokeStyle = s.tension01 > 0.82 ? '#ff5a4a' : s.tension01 > 0.55 ? '#ffd98a' : 'rgba(240,250,255,0.92)';
  ctx.lineWidth = s.tension01 > 0.55 ? 3.4 : 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + s.lineTo.x) / 2, (tip.y + s.lineTo.y) / 2 + sag, s.lineTo.x, s.lineTo.y);
  ctx.stroke();
}

// ---- clickable buttons (single definition for draw + pointer) -------
export function UI_BUTTONS(s) {
  const btns = [];
  if (['shop', 'log', 'help'].includes(s.phase)) {
    btns.push({ action: 'close', x: 1186, y: 96, w: 56, h: 48, label: '✕' });
    if (s.phase === 'shop') {
      GEAR.forEach((g, i) => btns.push({
        action: `buy${i}`, x: 700, y: 188 + i * 76, w: 542, h: 68, label: '',
      }));
    }
    return btns;
  }
  // bottom-right cluster: shop / collection / help / pause
  btns.push({ action: 'shop', x: 884, y: H - 104, w: 118, h: 44, label: '🛒 Shop' });
  btns.push({ action: 'log', x: 1010, y: H - 104, w: 118, h: 44, label: '🐟 Log' });
  btns.push({ action: 'help', x: 1136, y: H - 104, w: 62, h: 44, label: '?' });
  btns.push({ action: 'pause', x: 1204, y: H - 104, w: 58, h: 44, label: s.paused ? '▶' : '⏸' });
  if (['aim', 'title', 'caught'].includes(s.phase)) {
    SPOTS.forEach((sp, i) => btns.push({
      action: `spot${i}`, x: 884 + i * 128, y: H - 156, w: 120, h: 44,
      label: ['Reeds', 'Pier', 'Deep'][i], active: s.spot === i,
    }));
  }
  if (s.phase === 'waiting') {
    btns.push({ action: 'depthUp', x: 1150, y: 330, w: 92, h: 56, label: '▲ lure' });
    btns.push({ action: 'depthDown', x: 1150, y: 396, w: 92, h: 56, label: '▼ lure' });
  }
  if (s.phase === 'fight') {
    btns.push({ action: 'steerL', x: 880, y: H - 196, w: 104, h: 76, label: '◀ steer' });
    btns.push({ action: 'steerR', x: 994, y: H - 196, w: 104, h: 76, label: 'steer ▶' });
    btns.push({ action: 'reel', x: 1108, y: H - 196, w: 154, h: 76, label: 'REEL' });
  }
  return btns;
}

function drawButtons(ctx, s) {
  for (const b of UI_BUTTONS(s)) {
    if (!b.label) continue;
    panel(ctx, b.x, b.y, b.w, b.h, b.active ? 0.88 : 0.55); // translucent: water+line stay readable
    if (b.active) { ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.4; roundRect(ctx, b.x, b.y, b.w, b.h, 14); ctx.stroke(); }
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 7, b.h > 60 ? 24 : 19,
      b.action === 'reel' ? '#ffe9b0' : '#eaf6fc', 800, 'center');
  }
}

function collectionCount(s) {
  return SPECIES.filter((sp) => s.collection[sp.id]).length;
}

function drawHud(ctx, s) {
  panel(ctx, 18, 14, 812, 64, 0.78);
  text(ctx, 'MOONWATER LEDGER', 36, 56, 27, '#ffe9b0', 900);
  text(ctx, `${SPOTS[s.spot].name} · D${s.day} ${TIMES[s.time].name}`, 368, 56, 20, '#bfe8ff', 800);
  text(ctx, `Catches ${s.catches}`, 812, 56, 25, '#ffffff', 900, 'right');
  // slim ledger, top-right (hidden while a docked panel is open)
  if (['shop', 'log', 'help'].includes(s.phase)) { drawHintBar(ctx, s); return; }
  panel(ctx, 976, 14, 286, 252, 0.84);
  text(ctx, `DAY ${s.day} LEDGER · ${TIMES[s.time].name}`, 996, 48, 19, '#ffe9b0', 900);
  text(ctx, `Coins ${s.coins}`, 996, 80, 24, '#ffffff', 900);
  text(ctx, `Day worth ${s.dayWorth}`, 996, 112, 24, '#9fe8b0', 900);
  text(ctx, `Contract: ${s.contract.text}`, 996, 140, 16.5, '#bfe8ff', 700);
  text(ctx, `bonus +${s.contract.bonus} ${s.contractDone ? 'DONE' : `· ${3 - s.stretchCasts} casts left`}`,
    996, 162, 16.5, s.contractDone ? '#9fe8b0' : '#8fb8cc', 700);
  ctx.strokeStyle = 'rgba(160,220,245,0.35)';
  ctx.beginPath(); ctx.moveTo(996, 176); ctx.lineTo(1242, 176); ctx.stroke();
  if (s.log.length === 0) text(ctx, 'No fish yet — cast!', 996, 204, 17, '#8fb8cc', 600);
  s.log.slice(-3).forEach((entry, i) => {
    text(ctx, `${entry.name} ${entry.weight}kg`, 996, 204 + i * 24, 17.5, '#eaf6fc', 700);
    text(ctx, `+${entry.value}`, 1242, 204 + i * 24, 17.5, '#ffd98a', 900, 'right');
  });
  drawHintBar(ctx, s);
}

function drawHintBar(ctx, s) {
  panel(ctx, 18, H - 52, 856, 40, 0.72);
  text(ctx, s.hint, 36, H - 25, 18.5, '#d8f0fa', 700);
  text(ctx, `Collection ${collectionCount(s)}/8`, 856, H - 25, 17, '#ffe9b0', 800, 'right');
}

function drawMeters(ctx, s) {
  if (s.phase === 'charging') {
    panel(ctx, 430, 108, 420, 58, 0.8);
    text(ctx, 'CAST POWER', 452, 136, 18, '#ffe9b0', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 452, 144, 376, 14, 7); ctx.fill();
    const g = ctx.createLinearGradient(452, 0, 828, 0);
    g.addColorStop(0, '#7ac74f'); g.addColorStop(0.7, '#ffd98a'); g.addColorStop(1, '#ff7a5a');
    ctx.fillStyle = g;
    roundRect(ctx, 452, 144, 376 * s.power, 14, 7); ctx.fill();
  }
  if (s.phase === 'waiting') {
    // No loading bar: the circling shadow IS the meter. Text cue only.
    const cue = s.nibbleT > 0 ? '…a nibble. Not yet.'
      : s.interest > 0.62 ? 'The shadow is closing in…'
        : s.interest > 0.35 ? 'Something is circling…'
          : 'The water is quiet…';
    panel(ctx, 470, 108, 340, 46, 0.75);
    text(ctx, cue, 640, 138, 20, s.nibbleT > 0 ? '#ffd98a' : '#bfe8ff', 800, 'center');
    if (s.jigCooldown > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(ctx, 520, 144, 240 * (1 - s.jigCooldown / 0.9), 5, 3); ctx.fill();
    }
  }
  if (s.phase === 'bite') {
    // Banner high in the sky, clear of the line's path to the fish.
    const pulse = 1 + Math.sin(s.t * 16) * 0.05;
    ctx.save();
    ctx.translate(288, 128);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffcf3f';
    roundRect(ctx, -168, -38, 336, 72, 18); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, 'BITE!  STRIKE!', 0, 12, 36, '#4a2c00', 900, 'center');
    ctx.restore();
  }
  if (s.phase === 'fight' && s.fight) {
    // Docked bottom-left so the rod-to-fish line reads unbroken.
    const ratio = Math.min(1, s.fight.tension / s.fight.limit);
    const surging = s.fight.phase === 'surge';
    panel(ctx, 18, 556, 604, 84, 0.88);
    text(ctx, `${s.fight.sp.name} — ${s.fightPhaseLabel}`, 42, 588, 23,
      surging ? '#ff9a8a' : '#ffe9b0', 900);
    text(ctx, `${Math.max(0, s.fight.distance).toFixed(0)} m`, 598, 588, 23, '#ffffff', 900, 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 42, 598, 556, 18, 9); ctx.fill();
    ctx.fillStyle = ratio > 0.82 ? '#ff5a4a' : ratio > 0.55 ? '#ffb84a' : '#7ac74f';
    roundRect(ctx, 42, 598, 556 * ratio, 18, 9); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(42 + 556 * 0.82, 594, 3, 26);
    text(ctx, `LINE TENSION ${Math.round(s.fight.tension)}/${s.fight.limit}${ratio > 0.82 ? ' — DANGER' : ''}`,
      42, 634, 15, ratio > 0.82 ? '#ff9a8a' : '#8fb8cc', 800);
  }
}

function drawCollectionStrip(ctx, s, x, y, scale = 1) {
  SPECIES.forEach((sp, i) => {
    const cx = x + i * 58 * scale;
    const caught = !!s.collection[sp.id];
    drawFish(ctx, cx, y, (0.52 / (SHAPES[sp.shape]?.len || 1)) * scale, sp, 1, s.t, caught ? 1 : 0.95, !caught);
    if (!caught) text(ctx, '?', cx, y + 6, 18 * scale, '#8fb8cc', 900, 'center');
  });
  text(ctx, `${collectionCount(s)}/8`, x + 8 * 58 * scale + 2, y + 7, 20 * scale, '#ffe9b0', 900);
}

function drawCatchCard(ctx, s) {
  if (!s.catchCard) return;
  const c = s.catchCard;
  // Slim card docked bottom-left; the fish itself landed in the world.
  panel(ctx, 18, 404, 560, 252, 0.92);
  const stamps = [
    c.isNew ? 'NEW SPECIES!' : null,
    c.perfect ? 'PERFECT READ ★★★ +25%' : null,
    c.isRecord && !c.isNew ? 'NEW RECORD' : null,
  ].filter(Boolean).join('  ·  ');
  text(ctx, 'CAUGHT!', 42, 450, 34, '#ffe9b0', 900);
  if (stamps) text(ctx, stamps, 42, 478, 18, '#9fe8b0', 900);
  drawFish(ctx, 138, 528, c.sp.size * 1.0, c.sp, 1, s.t);
  text(ctx, c.sp.name, 262, 522, 32, '#ffffff', 900);
  text(ctx, `${c.weight} kg · +${c.value} coins`, 262, 554, 22, '#9fe8b0', 800);
  text(ctx, `catch #${s.catches}`, 548, 450, 22, '#bfe8ff', 900, 'right');
  drawCollectionStrip(ctx, s, 54, 618, 1.0);
}

function drawShop(ctx, s) {
  // Docked right, water + angler stay visible on the left.
  panel(ctx, 686, 84, 576, 576, 0.95);
  text(ctx, 'TACKLE SHOP', 974, 130, 32, '#ffe9b0', 900, 'center');
  text(ctx, `Coins ${s.coins} · Day worth ${s.dayWorth} · tap a row to buy`, 974, 160, 19, '#bfe8ff', 800, 'center');
  GEAR.forEach((g, i) => {
    const y = 188 + i * 76;
    const ownedTier = s.owned[g.id] || 0;
    const current = g.tiers[ownedTier];
    const next = g.tiers[ownedTier + 1];
    if (i === s.shopIndex || (s.deniedT > 0 && i === s.deniedIndex)) {
      const denied = s.deniedT > 0 && i === s.deniedIndex;
      ctx.fillStyle = denied ? 'rgba(255,90,74,0.28)' : 'rgba(255,217,138,0.16)';
      roundRect(ctx, 706, y, 536, 68, 12); ctx.fill();
      ctx.strokeStyle = denied ? '#ff5a4a' : '#ffd98a'; ctx.lineWidth = 2; ctx.stroke();
    }
    text(ctx, g.name.toUpperCase(), 726, y + 28, 19, '#8fb8cc', 900);
    text(ctx, current.name, 726, y + 54, 21, '#ffffff', 800);
    if (next) {
      text(ctx, `→ ${next.name}`, 950, y + 28, 19, '#bfe8ff', 700);
      text(ctx, next.note, 950, y + 52, 16.5, '#8fb8cc', 600);
      text(ctx, `${next.price}c`, 1226, y + 56, 24, s.coins >= next.price ? '#9fe8b0' : '#ff9a8a', 900, 'right');
    } else {
      text(ctx, 'best in the shop', 950, y + 40, 18, '#9fe8b0', 600);
      text(ctx, 'MAX', 1226, y + 44, 23, '#ffe9b0', 900, 'right');
    }
  });
  // Ledger strip stays visible inside the shop: latest catches + worth.
  ctx.strokeStyle = 'rgba(160,220,245,0.35)';
  ctx.beginPath(); ctx.moveTo(714, 576); ctx.lineTo(1234, 576); ctx.stroke();
  text(ctx, `DAY ${s.day} LEDGER · ${TIMES[s.time].name} · worth ${s.dayWorth}`, 726, 602, 17, '#ffe9b0', 900);
  const last3 = s.log.slice(-3).map((e) => `${e.name} +${e.value}`).join('  ·  ');
  text(ctx, last3 || 'No fish yet', 726, 628, 17, '#eaf6fc', 700);
  text(ctx, '↑/↓ + ENTER · tap row · B / ✕ back', 974, 650, 15, '#8fb8cc', 700, 'center');
}

function drawLog(ctx, s) {
  panel(ctx, 686, 84, 576, 552, 0.95);
  text(ctx, 'COLLECTION LOG', 974, 132, 32, '#ffe9b0', 900, 'center');
  text(ctx, `Catches ${s.catches} · Day worth ${s.dayWorth} · ${collectionCount(s)}/8 species`,
    974, 164, 19, '#bfe8ff', 800, 'center');
  SPECIES.forEach((sp, i) => {
    const y = 206 + i * 52;
    const caught = !!s.collection[sp.id];
    drawFish(ctx, 760, y, 0.5, sp, 1, s.t, caught ? 1 : 0.9, !caught);
    text(ctx, caught ? sp.name : '??? — not caught yet', 830, y + 7, 21,
      caught ? '#ffffff' : '#8fb8cc', 800);
    if (caught) {
      text(ctx, `×${s.collection[sp.id]} · best ${s.best[sp.id]}kg`, 1226, y + 7, 19, '#ffd98a', 800, 'right');
    } else {
      const hint = `${['Reeds', 'Pier', 'Deep'][sp.spots[0]]} · ${TIMES[sp.times[0]].name}`;
      text(ctx, hint, 1226, y + 7, 17, '#8fb8cc', 600, 'right');
    }
  });
  text(ctx, 'L / ✕ back to the water', 974, 624, 18, '#8fb8cc', 700, 'center');
}

function drawHelp(ctx, s) {
  panel(ctx, 686, 84, 576, 552, 0.95);
  text(ctx, 'HOW TO FISH', 974, 132, 32, '#ffe9b0', 900, 'center');
  const lines = [
    'Hold SPACE / press to charge, release to cast.',
    'W/S or ▲▼ set lure depth · J or tap to jig.',
    'A shadow circles the lure — nibbles are fake,',
    'strike only when BITE! flashes.',
    'Fight: reel on turn & rest, ease off on surge,',
    'steer A/D or ◀▶ against the run. Mashing snaps.',
    'The day clock moves: 3 casts per stretch,',
    'contracts rotate and expire. Spot + hour +',
    'gear decide which species feed. Perfect reads',
    'and new species pay extra. P pause · M mute.',
  ];
  lines.forEach((line, i) => text(ctx, line, 974, 196 + i * 40, 21, '#eaf6fc', 600, 'center'));
  text(ctx, 'H / ✕ back', 974, 624, 18, '#8fb8cc', 700, 'center');
}

export function drawScene(ctx, s) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, s);
  drawWater(ctx, s);
  s.ambient.forEach((f) => drawFish(ctx, f.x, f.y, f.sp.size * 0.8, f.sp, f.dir, s.t + f.seed, 0.8));
  // circling shadow while waiting — anticipation you can see
  if (s.phase === 'waiting' && s.shadow && s.lure) {
    const sx = s.lure.x + Math.cos(s.shadow.angle) * s.shadow.dist;
    const sy = s.lure.y + Math.sin(s.shadow.angle) * s.shadow.dist * 0.32;
    const dir = Math.cos(s.shadow.angle + Math.PI / 2) >= 0 ? 1 : -1;
    drawFish(ctx, sx, sy, s.shadow.sp.size * 1.25, s.shadow.sp, dir, s.t * 1.4, 0.55, true);
    if (s.nibbleT > 0) {
      ctx.strokeStyle = 'rgba(255,217,138,0.9)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(s.lure.x, SURFACE + 3, 34, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (s.lure && s.phase !== 'fight') {
    const lureTier = s.owned.lure || 0;
    if (lureTier === 2) { // lantern jig glows
      const lg = ctx.createRadialGradient(s.lure.x, s.lure.y, 2, s.lure.x, s.lure.y, 54);
      lg.addColorStop(0, 'rgba(255,220,140,0.85)');
      lg.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(s.lure.x - 56, s.lure.y - 56, 112, 112);
    }
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(s.lure.x, s.lure.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8543c';
    ctx.beginPath(); ctx.arc(s.lure.x, s.lure.y - 5, 4.5, 0, Math.PI * 2); ctx.fill();
    // Ripple sits where the line actually pierces the surface.
    const tip = s.rodTipDraw || s.rodTip;
    const k = (SURFACE - tip.y) / Math.max(1, s.lure.y - tip.y);
    const crossX = tip.x + (s.lure.x - tip.x) * Math.min(1, Math.max(0, k));
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(crossX, SURFACE + 3, 26 + Math.sin(s.t * 3) * 6, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (s.hooked) {
    drawFish(ctx, s.hooked.x, s.hooked.y, s.hooked.sp.size * 1.45, s.hooked.sp, s.hooked.dir, s.t * 1.7);
    if (s.hooked.y < SURFACE + 46) {
      // Organic droplets on little arcs, not stiff vertical bars.
      ctx.fillStyle = 'rgba(240,252,255,0.9)';
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI;
        const spread = 26 + (i % 5) * 16;
        const px = s.hooked.x + Math.cos(a) * spread * 1.7;
        const py = SURFACE + 2 - Math.sin(a) * (18 + (i % 4) * 11) + Math.sin(s.t * 11 + i * 2.3) * 4;
        ctx.beginPath();
        ctx.ellipse(px, py, 2.6 + (i % 3), 4.2 + (i % 3) * 1.4, Math.cos(a) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(s.hooked.x, SURFACE + 4, 74 + Math.sin(s.t * 5) * 8, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  s.particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  });
  drawPierAndAngler(ctx, s);
  drawLine(ctx, s);
  s.floaters.forEach((f) => {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y, 30, '#ffd98a', 900, 'center');
    ctx.globalAlpha = 1;
  });
  drawHud(ctx, s);
  drawMeters(ctx, s);
  if (s.phase === 'caught') drawCatchCard(ctx, s);
  if (s.phase === 'shop') drawShop(ctx, s);
  if (s.phase === 'log') drawLog(ctx, s);
  if (s.phase === 'help') drawHelp(ctx, s);
  drawButtons(ctx, s);
  if (s.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.messageT);
    panel(ctx, 390, 196, 500, 56, 0.85);
    text(ctx, s.message, 640, 233, 24, '#ffffff', 800, 'center');
    ctx.restore();
  }
  if (s.paused) {
    ctx.fillStyle = 'rgba(4,16,26,0.55)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 490, 300, 300, 110, 0.96);
    text(ctx, 'PAUSED', 640, 352, 40, '#ffe9b0', 900, 'center');
    text(ctx, 'P or ▶ to resume', 640, 388, 20, '#bfe8ff', 700, 'center');
  }
  if (s.phase === 'title') {
    panel(ctx, 300, 110, 680, 290, 0.9);
    text(ctx, 'MOONWATER LEDGER', 640, 196, 52, '#ffe9b0', 900, 'center');
    text(ctx, 'Fish Gullmere by spot, hour and gear.', 640, 242, 25, '#eaf6fc', 700, 'center');
    text(ctx, 'Read the fish. Do not mash the reel.', 640, 282, 25, '#bfe8ff', 700, 'center');
    text(ctx, 'SPACE or tap to cast your first line', 640, 352, 26, '#9fe8b0', 900, 'center');
  }
}
