// Moonwater Ledger — cross-section renderer: sky, surface and underwater in
// one frame, a bent rod and a taut line to the fish, and a slim ledger panel
// that never covers the water. Everything is drawn, nothing is loaded.
import { SPOTS, TIMES, GEAR } from './data.js';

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

export function drawFish(ctx, x, y, size, sp, dir, t, alpha = 1) {
  const L = 92 * size;
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.72, -L * 0.3 + wag * L * 0.4);
  ctx.lineTo(-L * 0.66, wag * L * 0.4);
  ctx.lineTo(-L * 0.72, L * 0.3 + wag * L * 0.4);
  ctx.closePath();
  ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -L * 0.3, 0, L * 0.3);
  g.addColorStop(0, sp.body);
  g.addColorStop(1, '#ffffff55');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.5, L * 0.27, 0, 0, Math.PI * 2);
  ctx.fill();
  // stripes / patches
  ctx.fillStyle = sp.stripe;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(-L * 0.18 + i * L * 0.18, 0, L * 0.045, L * 0.22, 0.25, 0, Math.PI * 2);
    ctx.globalAlpha = alpha * 0.75;
    ctx.fill();
    ctx.globalAlpha = alpha;
  }
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.1, -L * 0.24);
  ctx.lineTo(L * 0.08, -L * 0.44);
  ctx.lineTo(L * 0.24, -L * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(L * 0.16, L * 0.14, L * 0.14, L * 0.06, 0.7, 0, Math.PI * 2);
  ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(L * 0.26, 0, L * 0.16, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10202c';
  ctx.beginPath();
  ctx.arc(L * 0.36, -L * 0.07, Math.max(2.5, L * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(L * 0.375, -L * 0.09, Math.max(1, L * 0.016), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(L * 0.47, L * 0.05, L * 0.05, 0.4, 2.2);
  ctx.stroke();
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
    for (let i = 0; i < 70; i++) {
      const px = (i * 173) % W, py = (i * 67) % 210;
      ctx.fillRect(px, py, 2, 2);
    }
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
  // far hills + gulls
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
  // light rays
  ctx.save();
  ctx.globalAlpha = 0.1 * time.light;
  ctx.fillStyle = '#fff8d8';
  for (let i = 0; i < 6; i++) {
    const rx = 240 + i * 180 + Math.sin(s.t * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE);
    ctx.lineTo(rx + 52, SURFACE);
    ctx.lineTo(rx + 150, H);
    ctx.lineTo(rx + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // caustic shimmer bands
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
  // lake bed + spot dressing
  ctx.fillStyle = s.spot === 2 ? '#10283e' : '#1d4a3a';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 26 - Math.sin(x * 0.008 + s.spot) * 16);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  if (s.spot === 0) { // reeds
    ctx.strokeStyle = '#2e8f5e';
    ctx.lineWidth = 5;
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
  } else if (s.spot === 1) { // extra pilings + rocks
    ctx.fillStyle = '#4a3826';
    [430, 760, 1080].forEach((px) => ctx.fillRect(px, SURFACE - 6, 26, H - SURFACE - 30));
    ctx.fillStyle = '#33505e';
    [[520, 668, 90], [900, 682, 120], [1180, 664, 80]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    });
  } else { // deep shelf, glowing plankton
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
  // surface line + wavelets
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
  // pier deck + posts
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(0, SURFACE - 26, 330, 16);
  ctx.fillStyle = '#54381f';
  for (let x = 6; x < 330; x += 44) ctx.fillRect(x, SURFACE - 26, 4, 16);
  [36, 150, 292].forEach((px) => ctx.fillRect(px, SURFACE - 12, 20, 190));
  // lantern on a post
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
  // tackle crate + bucket
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(96, SURFACE - 58, 52, 32);
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 3;
  ctx.strokeRect(96, SURFACE - 58, 52, 32);
  ctx.fillStyle = '#8aa4b4';
  ctx.beginPath();
  ctx.moveTo(262, SURFACE - 26); ctx.lineTo(268, SURFACE - 62); ctx.lineTo(300, SURFACE - 62); ctx.lineTo(306, SURFACE - 26);
  ctx.closePath(); ctx.fill();
  // angler (seated, hat, coat) — simple shapes, readable silhouette
  const ax = 196, ay = SURFACE - 26;
  ctx.fillStyle = '#274b63'; // coat
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay);
  ctx.quadraticCurveTo(ax - 30, ay - 78, ax - 4, ay - 96);
  ctx.quadraticCurveTo(ax + 26, ay - 92, ax + 28, ay - 40);
  ctx.lineTo(ax + 34, ay);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d3849'; // legs
  ctx.fillRect(ax + 8, ay - 34, 58, 15);
  ctx.fillRect(ax + 52, ay - 34, 14, 34);
  ctx.fillStyle = '#e8b98d'; // head
  ctx.beginPath(); ctx.arc(ax + 2, ay - 112, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9973f'; // straw hat
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 124, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 130, 17, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a4a3a';
  ctx.fillRect(ax - 14, ay - 128, 34, 6);
  // arm to rod grip
  ctx.strokeStyle = '#274b63';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 16, ay - 78);
  ctx.lineTo(s.rodGrip.x, s.rodGrip.y);
  ctx.stroke();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(s.rodGrip.x, s.rodGrip.y, 8, 0, Math.PI * 2); ctx.fill();
  // rod, bent by tension
  const bend = s.rodBend;
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(s.rodGrip.x - 26, s.rodGrip.y + 16);
  ctx.quadraticCurveTo(
    s.rodGrip.x + 150, s.rodGrip.y - 96 + bend * 60,
    s.rodTip.x, s.rodTip.y,
  );
  ctx.stroke();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(s.rodGrip.x - 26, s.rodGrip.y + 16);
  ctx.quadraticCurveTo(s.rodGrip.x + 150, s.rodGrip.y - 96 + bend * 60, s.rodTip.x, s.rodTip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#b8c4cc';
  ctx.beginPath(); ctx.arc(s.rodGrip.x + 8, s.rodGrip.y + 14, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a6a72'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(s.rodGrip.x + 8, s.rodGrip.y + 14, 13, 0, Math.PI * 2); ctx.stroke();
}

function drawLine(ctx, s) {
  if (!s.lineTo) return;
  const sag = s.tension01 > 0.55 ? 6 : 46 * (1 - s.tension01);
  ctx.strokeStyle = s.tension01 > 0.82 ? '#ff5a4a' : s.tension01 > 0.55 ? '#ffd98a' : 'rgba(240,250,255,0.92)';
  ctx.lineWidth = s.tension01 > 0.55 ? 3.4 : 2.2;
  ctx.beginPath();
  ctx.moveTo(s.rodTip.x, s.rodTip.y);
  ctx.quadraticCurveTo(
    (s.rodTip.x + s.lineTo.x) / 2,
    (s.rodTip.y + s.lineTo.y) / 2 + sag,
    s.lineTo.x, s.lineTo.y,
  );
  ctx.stroke();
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

function drawHud(ctx, s) {
  panel(ctx, 18, 14, 812, 64, 0.78);
  text(ctx, 'MOONWATER LEDGER', 36, 56, 27, '#ffe9b0', 900);
  text(ctx, `${SPOTS[s.spot].name} · ${TIMES[s.time].name}`, 372, 56, 21, '#bfe8ff', 800);
  text(ctx, `Catches ${s.catches}`, 812, 56, 25, '#ffffff', 900, 'right');
  // ledger panel, right side, clear of the main water
  panel(ctx, 976, 14, 286, 252, 0.84);
  text(ctx, 'DAY LEDGER', 996, 48, 21, '#ffe9b0', 900);
  text(ctx, `Coins ${s.coins}`, 996, 80, 24, '#ffffff', 900);
  text(ctx, `Day worth ${s.dayWorth}`, 996, 112, 24, '#9fe8b0', 900);
  text(ctx, `Contract: ${s.contract.text}`, 996, 140, 16.5, '#bfe8ff', 700);
  text(ctx, `bonus +${s.contract.bonus} ${s.contractDone ? 'DONE' : ''}`, 996, 162, 16.5, s.contractDone ? '#9fe8b0' : '#8fb8cc', 700);
  ctx.strokeStyle = 'rgba(160,220,245,0.35)';
  ctx.beginPath(); ctx.moveTo(996, 176); ctx.lineTo(1242, 176); ctx.stroke();
  if (s.log.length === 0) text(ctx, 'No fish yet — cast!', 996, 204, 17, '#8fb8cc', 600);
  s.log.slice(-3).forEach((entry, i) => {
    text(ctx, `${entry.name} ${entry.weight}kg`, 996, 204 + i * 24, 17.5, '#eaf6fc', 700);
    text(ctx, `+${entry.value}`, 1242, 204 + i * 24, 17.5, '#ffd98a', 900, 'right');
  });
  // bottom hint bar
  panel(ctx, 18, H - 52, 856, 40, 0.72);
  text(ctx, s.hint, 36, H - 25, 18.5, '#d8f0fa', 700);
  panel(ctx, 884, H - 52, 378, 40, 0.72);
  text(ctx, '1/2/3 spot · T time · B shop · L log · H help', 1073, H - 25, 16.5, '#8fb8cc', 700, 'center');
}

function drawMeters(ctx, s) {
  if (s.phase === 'aim' || s.phase === 'charging') {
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
    panel(ctx, 430, 108, 420, 58, 0.8);
    text(ctx, s.interest > 0.72 ? 'Something is circling…' : 'Interest', 452, 136, 18, '#ffe9b0', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 452, 144, 376, 14, 7); ctx.fill();
    ctx.fillStyle = '#6fd3e8';
    roundRect(ctx, 452, 144, 376 * s.interest, 14, 7); ctx.fill();
  }
  if (s.phase === 'bite') {
    const pulse = 1 + Math.sin(s.t * 16) * 0.06;
    ctx.save();
    ctx.translate(640, 150);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffcf3f';
    roundRect(ctx, -230, -44, 460, 84, 18); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, 'BITE!  PRESS SPACE!', 0, 14, 42, '#4a2c00', 900, 'center');
    ctx.restore();
  }
  if (s.phase === 'fight' && s.fight) {
    panel(ctx, 330, 96, 620, 86, 0.85);
    text(ctx, `${s.fight.sp.name} — ${s.fightPhaseLabel}`, 356, 128, 23, '#ffe9b0', 900);
    text(ctx, `${Math.max(0, s.fight.distance).toFixed(0)} m`, 924, 128, 23, '#ffffff', 900, 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 356, 140, 568, 20, 10); ctx.fill();
    const ratio = Math.min(1, s.fight.tension / s.fight.limit);
    ctx.fillStyle = ratio > 0.82 ? '#ff5a4a' : ratio > 0.55 ? '#ffb84a' : '#7ac74f';
    roundRect(ctx, 356, 140, 568 * ratio, 20, 10); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(356 + 568 * 0.82, 136, 3, 28);
    text(ctx, 'LINE TENSION', 356, 178, 15, '#8fb8cc', 800);
  }
}

function drawCatchCard(ctx, s) {
  if (!s.catchCard) return;
  const c = s.catchCard;
  panel(ctx, 340, 150, 600, 330, 0.92);
  text(ctx, 'CAUGHT!', 640, 206, 44, '#ffe9b0', 900, 'center');
  drawFish(ctx, 640, 300, c.sp.size * 1.35, c.sp, 1, s.t);
  text(ctx, `${c.sp.name}`, 640, 402, 36, '#ffffff', 900, 'center');
  text(ctx, `${c.weight} kg   ·   +${c.value} coins   ·   catch #${s.catches}`, 640, 444, 25, '#9fe8b0', 800, 'center');
}

function drawShop(ctx, s) {
  panel(ctx, 200, 84, 750, 540, 0.94);
  text(ctx, 'TACKLE SHOP — spend the day\'s worth', 575, 136, 31, '#ffe9b0', 900, 'center');
  text(ctx, `Coins ${s.coins} · Day worth ${s.dayWorth} · Catches ${s.catches}`, 575, 172, 22, '#bfe8ff', 800, 'center');
  GEAR.forEach((g, i) => {
    const y = 226 + i * 72;
    const ownedTier = s.owned[g.id] || 0;
    const current = g.tiers[ownedTier];
    const next = g.tiers[ownedTier + 1];
    if (i === s.shopIndex) {
      ctx.fillStyle = 'rgba(255,217,138,0.16)';
      roundRect(ctx, 232, y - 38, 686, 62, 12); ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2; ctx.stroke();
    }
    text(ctx, g.name.toUpperCase(), 256, y, 21, '#8fb8cc', 900);
    text(ctx, current.name, 380, y, 23, '#ffffff', 800);
    if (next) {
      text(ctx, `→ ${next.name} (${next.note})`, 380, y + 26, 18, '#bfe8ff', 600);
      text(ctx, `${next.price}c`, 892, y + 4, 26, s.coins >= next.price ? '#9fe8b0' : '#ff9a8a', 900, 'right');
    } else {
      text(ctx, 'best in the shop', 380, y + 26, 18, '#9fe8b0', 600);
      text(ctx, 'MAX', 892, y + 4, 24, '#ffe9b0', 900, 'right');
    }
  });
  text(ctx, '↑/↓ choose · ENTER buy · B or ESC back to the water', 575, 600, 19, '#8fb8cc', 700, 'center');
}

function drawLog(ctx, s) {
  panel(ctx, 330, 84, 620, 540, 0.94);
  text(ctx, 'SPECIES LOG', 640, 140, 34, '#ffe9b0', 900, 'center');
  text(ctx, `Catches ${s.catches} · Day worth ${s.dayWorth} coins`, 640, 176, 21, '#bfe8ff', 800, 'center');
  if (s.log.length === 0) text(ctx, 'Nothing logged yet.', 640, 260, 22, '#8fb8cc', 600, 'center');
  s.log.slice(-11).forEach((entry, i) => {
    const y = 226 + i * 34;
    text(ctx, `${i + 1}. ${entry.name}`, 390, y, 21, '#eaf6fc', 700);
    text(ctx, `${entry.weight} kg`, 720, y, 21, '#bfe8ff', 700, 'right');
    text(ctx, `+${entry.value}c`, 900, y, 21, '#ffd98a', 900, 'right');
  });
  text(ctx, 'L or ESC back to the water', 640, 600, 19, '#8fb8cc', 700, 'center');
}

function drawHelp(ctx, s) {
  panel(ctx, 290, 84, 700, 540, 0.94);
  text(ctx, 'HOW TO FISH GULLMERE', 640, 140, 34, '#ffe9b0', 900, 'center');
  const lines = [
    'Hold SPACE to charge, release to cast.',
    'W/S or ↑/↓ set lure depth · J or click to jig.',
    'Watch interest rise — when BITE! flashes, hit SPACE.',
    'Fight: hold SPACE to reel on the turn and rest,',
    'ease off during a surge, steer A/D against the run.',
    'Mashing snaps the line. Reading the fish lands it.',
    'Spots 1/2/3 and time T change which species feed.',
    'Sell nothing by hand: catches pay coins at once,',
    'the ledger tracks the day, the shop upgrades gear.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 204 + i * 40, 23, '#eaf6fc', 600, 'center'));
  text(ctx, 'H or ESC back', 640, 600, 19, '#8fb8cc', 700, 'center');
}

export function drawScene(ctx, s) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, s);
  drawWater(ctx, s);
  // ambient fish
  s.ambient.forEach((f) => drawFish(ctx, f.x, f.y, f.sp.size * 0.8, f.sp, f.dir, s.t + f.seed, 0.85));
  // lure
  if (s.lure && s.phase !== 'fight') {
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(s.lure.x, s.lure.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8543c';
    ctx.beginPath(); ctx.arc(s.lure.x, s.lure.y - 5, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(s.lure.x, SURFACE + 3, 26 + Math.sin(s.t * 3) * 6, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // hooked fish, on the end of the line
  if (s.hooked) {
    drawFish(ctx, s.hooked.x, s.hooked.y, s.hooked.sp.size * 1.45, s.hooked.sp, s.hooked.dir, s.t * 1.7);
    if (s.hooked.y < SURFACE + 46) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const px = s.hooked.x - 60 + i * 20;
        ctx.beginPath();
        ctx.moveTo(px, SURFACE + 4);
        ctx.lineTo(px + Math.sin(s.t * 9 + i) * 8, SURFACE - 26 - (i % 3) * 12);
        ctx.stroke();
      }
    }
  }
  // particles (splashes, bubbles)
  s.particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  });
  drawPierAndAngler(ctx, s);
  drawLine(ctx, s);
  if (s.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.messageT);
    panel(ctx, 390, 196, 500, 56, 0.85);
    text(ctx, s.message, 640, 233, 25, '#ffffff', 800, 'center');
    ctx.restore();
  }
  drawHud(ctx, s);
  drawMeters(ctx, s);
  if (s.phase === 'caught') drawCatchCard(ctx, s);
  if (s.phase === 'shop') drawShop(ctx, s);
  if (s.phase === 'log') drawLog(ctx, s);
  if (s.phase === 'help') drawHelp(ctx, s);
  if (s.phase === 'title') {
    panel(ctx, 300, 120, 680, 300, 0.9);
    text(ctx, 'MOONWATER LEDGER', 640, 206, 52, '#ffe9b0', 900, 'center');
    text(ctx, 'Fish Gullmere by spot, hour and gear.', 640, 252, 25, '#eaf6fc', 700, 'center');
    text(ctx, 'Read the fish. Do not mash the reel.', 640, 292, 25, '#bfe8ff', 700, 'center');
    text(ctx, 'SPACE or click to cast your first line', 640, 362, 26, '#9fe8b0', 900, 'center');
  }
}
