// The rank page's wall: the seven ranks as seven pieces on one wall, each painted layer by layer as the steps go by.
// Step I is the sketch, step II the fill, step III the shadow, the outline and the highlights. King has five layers, the last ones gold.
// Drawn once with Canvas 2D (no loop); the newest layer is swept in when the page opens. drawRankWall(canvas, rank, step, { animate }).
import { mulberry32 } from '../shared/random.js';

// boxes are fractions of the wall: Toy at the bottom, King on top, stickers on the right
export const WALL_WORDS = [
  { t: 'TOY', x: 0.03, y: 0.74, w: 0.15, h: 0.22, r: -1.5, a: '#f1eee6', b: '#b7b2a6', d: '#1b1b1f', s: '#55524c' },
  { t: 'ALOITTELIJA', x: 0.2, y: 0.74, w: 0.47, h: 0.22, r: 0.6, a: '#ffe14d', b: '#ff8a1e', d: '#2a1608', s: '#8f3a0c' },
  { t: 'NOUSEVA', x: 0.06, y: 0.5, w: 0.31, h: 0.22, r: 1, a: '#9fe8ff', b: '#1f8fd6', d: '#0b1c2e', s: '#123f66' },
  { t: 'WRITER', x: 0.39, y: 0.5, w: 0.27, h: 0.22, r: -1.2, a: '#ffb3dc', b: '#ff2d95', d: '#2a0618', s: '#8a0f4d' },
  { t: 'KOKENUT', x: 0.08, y: 0.26, w: 0.29, h: 0.22, r: -0.8, a: '#dcff8a', b: '#38b26a', d: '#0c2416', s: '#125c38' },
  { t: 'MESTARI', x: 0.385, y: 0.26, w: 0.27, h: 0.22, r: 1.3, a: '#d9c8ff', b: '#7a4dff', d: '#160a33', s: '#3a1f8a' },
  { t: 'KING', x: 0.225, y: 0.015, w: 0.285, h: 0.235, r: -0.5, a: '#fff2a8', b: '#f0a90c', d: '#241300', s: '#8a4d00', king: true },
];
const FONT = 'Bungee, Impact, "Arial Black", sans-serif';

function plaster(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6f6b66'); g.addColorStop(0.55, '#5c5955'); g.addColorStop(1, '#3f3d3b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const R = mulberry32(6500), rows = 6, rh = H / rows;
  ctx.lineWidth = Math.max(1, H / 220);
  for (let i = 0; i < rows; i++) { // block joints: a dark line and a lit edge
    const y = i * rh; ctx.strokeStyle = '#00000030'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.strokeStyle = '#ffffff0c'; ctx.beginPath(); ctx.moveTo(0, y + ctx.lineWidth); ctx.lineTo(W, y + ctx.lineWidth); ctx.stroke();
    for (let x = (i % 2 ? rh : 0); x < W; x += rh * 2) { ctx.strokeStyle = '#00000026'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + rh); ctx.stroke(); }
  }
  for (let k = 0; k < (W * H) / 160; k++) { ctx.fillStyle = R() < 0.5 ? '#00000014' : '#ffffff0f'; const s = 0.5 + R() * 1.8; ctx.fillRect(R() * W, R() * H, s, s); }
  // old buffs: greys that never quite match, so that the wall has a past
  for (const [x, y, w, h, c] of [[0.02, 0.08, 0.17, 0.3, '#7f7b7422'], [0.52, 0.03, 0.16, 0.2, '#8d888024'], [0.3, 0.46, 0.3, 0.08, '#77736c20']]) { ctx.fillStyle = c; ctx.fillRect(x * W, y * H, w * W, h * H); }
  const v = ctx.createLinearGradient(0, H * 0.86, 0, H); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0008'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
// letters of one word: size and place of each, with a little bounce so that it reads as painted, not typed
function layout(ctx, w, W, H) {
  const bx = w.x * W, by = w.y * H, bw = w.w * W, bh = w.h * H, R = mulberry32(w.t.length * 977 + w.t.charCodeAt(0));
  ctx.font = `100px ${FONT}`; const ws = [...w.t].map((c) => ctx.measureText(c).width * 0.93), total = ws.reduce((a, b) => a + b, 0);
  const size = Math.min((bw / total) * 100, bh * 0.98), k = size / 100; let x = bx + (bw - total * k) / 2;
  const base = by + bh * 0.5 + size * 0.36;
  return { size, bx, by, bw, bh, ls: [...w.t].map((c, i) => { const o = { c, x: x + (ws[i] * k) / 2, y: base + (R() - 0.5) * size * 0.09, r: ((R() - 0.5) * 5 * Math.PI) / 180 }; x += ws[i] * k; return o; }) };
}
function word(ctx, w, W, H, lv, passed) {
  const L = layout(ctx, w, W, H), { size } = L, R = mulberry32(w.t.length * 31 + 5), u = size / 46;
  ctx.save(); ctx.translate(L.bx + L.bw / 2, L.by + L.bh / 2); ctx.rotate((w.r * Math.PI) / 180); ctx.translate(-(L.bx + L.bw / 2), -(L.by + L.bh / 2));
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const each = (fn, dx = 0, dy = 0) => { for (const l of L.ls) { ctx.save(); ctx.translate(l.x + dx, l.y + dy); ctx.rotate(l.r); fn(l.c); ctx.restore(); } };
  if (!lv) { ctx.strokeStyle = '#ffffff30'; ctx.lineWidth = 1.1 * u; ctx.setLineDash([3.5 * u, 3.5 * u]); each((c) => ctx.strokeText(c, 0, 0)); ctx.restore(); return; }
  const mist = (n, spread, col, a) => { ctx.fillStyle = col; for (let k = 0; k < n; k++) { const l = L.ls[Math.floor(R() * L.ls.length)], t = R() * 6.283, d = (0.3 + R() * spread) * size; ctx.globalAlpha = a * (0.3 + R() * 0.7); ctx.beginPath(); ctx.arc(l.x + Math.cos(t) * d, l.y - size * 0.36 + Math.sin(t) * d * 0.8, (0.35 + R() * 0.8) * u, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; };
  const done = lv >= 3;
  if (done) { // a soft cloud behind a finished piece and its cast shadow
    ctx.save(); ctx.shadowColor = w.b; ctx.shadowBlur = (passed || w.king ? 20 : 13) * u; ctx.globalAlpha = 0.5; ctx.fillStyle = w.b; each((c) => ctx.fillText(c, 0, 0)); ctx.restore();
    const dep = Math.round(5 * u); for (let k = dep; k > 0; k--) { ctx.strokeStyle = w.d; ctx.lineWidth = 6.5 * u; each((c) => ctx.strokeText(c, 0, 0), k, k); }
    for (let k = dep; k > 0; k--) { ctx.fillStyle = w.s; each((c) => ctx.fillText(c, 0, 0), k, k); }
    ctx.strokeStyle = w.d; ctx.lineWidth = 7 * u; each((c) => ctx.strokeText(c, 0, 0));
  }
  if (lv >= 2) {
    mist(70, 0.5, w.b, 0.5);
    const g = ctx.createLinearGradient(0, L.by + L.bh * 0.12, 0, L.by + L.bh * 0.9); g.addColorStop(0, w.a); g.addColorStop(1, w.b);
    if (!done) { ctx.strokeStyle = g; ctx.lineWidth = 2.6 * u; ctx.globalAlpha = 0.55; each((c) => ctx.strokeText(c, 0, 0)); ctx.globalAlpha = 1; }
    for (const l of L.ls) { ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.r); ctx.translate(0, -l.y); ctx.fillStyle = g; ctx.fillText(l.c, 0, l.y); ctx.restore(); }
  }
  if (!done) { // the sketch: two quick lines that do not quite agree
    ctx.strokeStyle = lv >= 2 ? '#ffffffa0' : w.a; ctx.lineWidth = 1.3 * u; each((c) => ctx.strokeText(c, 0, 0)); ctx.globalAlpha = 0.4; each((c) => ctx.strokeText(c, 0, 0), 1.6 * u, -1.1 * u); ctx.globalAlpha = 1; mist(26, 0.4, w.a, 0.4);
  } else { // highlights: a lit upper left edge inside each letter, a few bubbles
    ctx.save(); ctx.strokeStyle = '#fffffff0'; ctx.lineWidth = 1.7 * u; ctx.globalAlpha = 0.85;
    const cut = document.createElement('canvas'); cut.width = Math.ceil(L.bw + size); cut.height = Math.ceil(L.bh + size); const q = cut.getContext('2d'), ox = L.bx - size / 2, oy = L.by - size / 2;
    q.font = ctx.font; q.textAlign = 'center'; q.lineJoin = 'round';
    for (const l of L.ls) { q.save(); q.translate(l.x - ox, l.y - oy); q.rotate(l.r); q.fillStyle = '#fff'; q.fillText(l.c, 0, 0); q.restore(); }
    q.globalCompositeOperation = 'destination-out'; for (const l of L.ls) { q.save(); q.translate(l.x - ox + 2 * u, l.y - oy + 2.2 * u); q.rotate(l.r); q.fillText(l.c, 0, 0); q.restore(); }
    ctx.drawImage(cut, ox, oy); ctx.restore();
    ctx.fillStyle = '#ffffffd0'; for (const l of L.ls) if (R() < 0.6) { const x = l.x + (R() - 0.5) * size * 0.3, y = l.y - size * (0.45 + R() * 0.15); ctx.beginPath(); ctx.arc(x, y, (1 + R() * 1.1) * u, 0, 7); ctx.fill(); }
  }
  if (passed) { ctx.strokeStyle = w.b; ctx.lineWidth = 1.6 * u; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { const l = L.ls[Math.floor(R() * L.ls.length)], x = l.x + (R() - 0.5) * size * 0.4, len = (4 + R() * 10) * u; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.moveTo(x, l.y + 4 * u); ctx.lineTo(x, l.y + 4 * u + len); ctx.stroke(); } ctx.globalAlpha = 1; }
  if (w.king && lv >= 4) crown(ctx, L.ls[L.ls.length - 1].x + size * 0.72, L.by + size * 0.42, size * 0.42, w);
  if (w.king && lv >= 5) { ctx.fillStyle = w.a; mist(120, 1.1, '#ffe14d', 0.8); crown(ctx, L.ls[0].x - size * 0.72, L.by + size * 0.42, size * 0.3, w); }
  ctx.restore();
}
function crown(ctx, x, y, s, w) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.12); ctx.beginPath(); ctx.moveTo(-s, s * 0.6); ctx.lineTo(-s * 1.05, -s * 0.45); ctx.lineTo(-s * 0.45, s * 0.05); ctx.lineTo(0, -s * 0.8); ctx.lineTo(s * 0.45, s * 0.05); ctx.lineTo(s * 1.05, -s * 0.45); ctx.lineTo(s, s * 0.6); ctx.closePath();
  ctx.strokeStyle = w.d; ctx.lineWidth = s * 0.34; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = w.b; ctx.fill(); ctx.strokeStyle = w.a; ctx.lineWidth = s * 0.1; ctx.stroke(); ctx.restore();
}
function paint(W, H, rank, level) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  plaster(ctx, W, H);
  WALL_WORDS.forEach((w, r) => { if (r > rank) word(ctx, w, W, H, 0, false); });
  WALL_WORDS.forEach((w, r) => { if (r <= rank) word(ctx, w, W, H, r < rank ? 3 : level, r < rank); });
  return c;
}
export async function drawRankWall(cv, rank, step, { animate = true } = {}) {
  const b = cv.getBoundingClientRect(); if (!b.width) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(b.width * dpr), H = Math.round(b.height * dpr);
  cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
  try { await document.fonts?.load?.(`48px ${FONT.split(',')[0]}`); } catch { /* the fallback font will do */ }
  if (!cv.isConnected) return;
  const full = paint(W, H, rank, step); if (!animate) { ctx.drawImage(full, 0, 0); return; }
  const before = paint(W, H, rank, step - 1), w = WALL_WORDS[rank], pad = 0.03, t0 = performance.now(), dur = 900;
  const frame = (now) => {
    if (!cv.isConnected) return;
    const t = Math.min(1, Math.max(0, (now - t0 - 180) / dur)), e = 1 - (1 - t) ** 2;
    ctx.drawImage(before, 0, 0);
    if (t > 0) { ctx.save(); ctx.beginPath(); ctx.rect((w.x - pad) * W, 0, (w.w + pad * 4) * W * e, H); ctx.clip(); ctx.drawImage(full, 0, 0); ctx.restore(); }
    if (t < 1) requestAnimationFrame(frame); else ctx.drawImage(full, 0, 0);
  };
  requestAnimationFrame(frame);
}
