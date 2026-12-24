// Procedural achievement stickers: a die-cut vinyl sticker per achievement.
// Shape and colour come from the category, the glyph from the achievement, the tilt from its id.
// Everything is drawn with Canvas 2D paths; results are cached per size and state.
import { CAT_BY_ID } from './defs.js';

const INK = '#151517';
const cache = new Map();
export const hashId = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---- outlines in a 100 x 100 box centred on 50,50 ----
function shapePath(g, shape) {
  g.beginPath();
  const poly = (pts) => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const star = (k, r1, r2, rot = -Math.PI / 2) => { const p = []; for (let i = 0; i < k * 2; i++) { const a = rot + i * Math.PI / k, r = i % 2 ? r2 : r1; p.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]); } poly(p); };
  switch (shape) {
    case 'star': star(8, 46, 38); break;
    case 'burst': star(14, 46, 40, 0); break;
    case 'hex': { const p = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; p.push([50 + Math.cos(a) * 46, 50 + Math.sin(a) * 46]); } poly(p); break; }
    case 'shield': g.moveTo(50, 4); g.lineTo(88, 16); g.quadraticCurveTo(90, 66, 50, 96); g.quadraticCurveTo(10, 66, 12, 16); g.closePath(); break;
    case 'tag': g.moveTo(14, 12); g.lineTo(70, 12); g.lineTo(92, 50); g.lineTo(70, 88); g.lineTo(14, 88); g.quadraticCurveTo(6, 88, 6, 80); g.lineTo(6, 20); g.quadraticCurveTo(6, 12, 14, 12); g.closePath(); break;
    case 'drop': g.moveTo(50, 3); g.bezierCurveTo(62, 26, 90, 46, 90, 64); g.arc(50, 64, 40, 0, Math.PI, false); g.bezierCurveTo(10, 46, 38, 26, 50, 3); g.closePath(); break;
    default: g.arc(50, 50, 45, 0, Math.PI * 2);
  }
}

// ---- glyphs, drawn in INK at 100 x 100 ----
const G = {
  can(g) { rr(g, 36, 30, 28, 50, 5); g.fill(); g.fillRect(43, 20, 14, 9); g.fillRect(47, 14, 6, 6); },
  cans(g) { g.save(); g.translate(-11, 4); G.can(g); g.restore(); g.save(); g.translate(11, -4); G.can(g); g.restore(); },
  cap(g) { rr(g, 36, 40, 28, 26, 6); g.fill(); g.fillRect(44, 30, 12, 10); g.beginPath(); g.arc(50, 74, 5, 0, 7); g.fill(); dotsAround(g, 50, 26, 14); },
  dot(g) { g.beginPath(); g.arc(50, 50, 16, 0, 7); g.fill(); dotsAround(g, 50, 50, 28); },
  line(g) { g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(18, 68); g.bezierCurveTo(34, 20, 60, 84, 84, 30); g.stroke(); },
  shake(g) { g.save(); g.translate(50, 52); g.rotate(-0.35); g.translate(-50, -52); G.can(g); g.restore(); g.lineWidth = 5; g.lineCap = 'round'; for (const [x, s] of [[22, 1], [78, -1]]) { g.beginPath(); g.moveTo(x, 34); g.quadraticCurveTo(x - 6 * s, 50, x, 66); g.stroke(); } },
  dial(g) { g.lineWidth = 9; g.beginPath(); g.arc(50, 54, 28, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(50, 54); g.lineTo(70, 36); g.stroke(); g.beginPath(); g.arc(50, 54, 7, 0, 7); g.fill(); },
  star(g) { starP(g, 50, 52, 34, 15, 5); g.fill(); },
  star3(g) { starP(g, 50, 40, 20, 9, 5); g.fill(); starP(g, 26, 68, 15, 7, 5); g.fill(); starP(g, 74, 68, 15, 7, 5); g.fill(); },
  book(g) { rr(g, 24, 22, 52, 58, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(30, 28, 4, 46); g.fillRect(40, 36, 28, 5); g.fillRect(40, 46, 22, 5); },
  crown(g) { g.beginPath(); g.moveTo(18, 70); g.lineTo(14, 32); g.lineTo(34, 50); g.lineTo(50, 24); g.lineTo(66, 50); g.lineTo(86, 32); g.lineTo(82, 70); g.closePath(); g.fill(); g.fillRect(18, 74, 64, 8); },
  tag(g) { scrawl(g, [[16, 62], [26, 34], [30, 60], [42, 36], [46, 62], [58, 34], [60, 58], [74, 40], [86, 50]], 8); g.lineWidth = 5; g.beginPath(); g.moveTo(20, 74); g.lineTo(80, 70); g.stroke(); },
  letters(g) { g.font = '44px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AB', 50, 54); },
  arrow(g) { g.beginPath(); g.moveTo(16, 70); g.lineTo(56, 34); g.lineTo(46, 26); g.lineTo(82, 18); g.lineTo(74, 54); g.lineTo(66, 44); g.lineTo(28, 80); g.closePath(); g.fill(); },
  vs(g) { g.font = '40px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VS', 50, 54); },
  fist(g) { rr(g, 26, 34, 48, 34, 10); g.fill(); rr(g, 30, 66, 30, 16, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 3; i++) g.fillRect(38 + i * 12, 36, 2.5, 18); },
  trophy(g) { g.beginPath(); g.moveTo(30, 20); g.lineTo(70, 20); g.quadraticCurveTo(70, 60, 50, 62); g.quadraticCurveTo(30, 60, 30, 20); g.fill(); g.fillRect(46, 60, 8, 14); rr(g, 34, 74, 32, 8, 2); g.fill(); g.lineWidth = 5; g.beginPath(); g.arc(30, 34, 10, Math.PI * 0.5, Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(70, 34, 10, -Math.PI * 0.5, Math.PI * 0.5); g.stroke(); },
  flame(g) { g.beginPath(); g.moveTo(50, 12); g.bezierCurveTo(60, 34, 80, 44, 74, 66); g.bezierCurveTo(70, 82, 56, 88, 50, 88); g.bezierCurveTo(36, 88, 24, 78, 26, 62); g.bezierCurveTo(28, 50, 38, 46, 40, 34); g.bezierCurveTo(46, 44, 46, 50, 52, 56); g.bezierCurveTo(56, 42, 50, 26, 50, 12); g.fill(); },
  eye(g) { g.beginPath(); g.moveTo(12, 50); g.quadraticCurveTo(50, 12, 88, 50); g.quadraticCurveTo(50, 88, 12, 50); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(50, 50, 13, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(50, 50, 7, 0, 7); g.fill(); },
  thumb(g) { rr(g, 22, 44, 14, 34, 3); g.fill(); g.beginPath(); g.moveTo(40, 46); g.lineTo(52, 18); g.quadraticCurveTo(62, 18, 60, 30); g.lineTo(58, 42); g.lineTo(76, 42); g.quadraticCurveTo(84, 44, 80, 54); g.lineTo(74, 76); g.quadraticCurveTo(72, 80, 66, 80); g.lineTo(40, 80); g.closePath(); g.fill(); },
  recycle(g) { g.lineWidth = 8; for (let i = 0; i < 3; i++) { g.save(); g.translate(50, 52); g.rotate(i * Math.PI * 2 / 3); g.beginPath(); g.arc(0, 0, 26, -0.4, 1.3); g.stroke(); g.beginPath(); g.moveTo(26 * Math.cos(1.5) + 8, 26 * Math.sin(1.5) - 6); g.lineTo(26 * Math.cos(1.5) - 10, 26 * Math.sin(1.5) + 2); g.lineTo(26 * Math.cos(1.5) + 4, 26 * Math.sin(1.5) + 12); g.fill(); g.restore(); } },
  rainbow(g) { g.lineWidth = 7; ['#ff2d95', '#ffe14d', '#29e3ff', INK].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(50, 70, 34 - i * 9, Math.PI, 0); g.stroke(); }); },
  wall(g) { for (let r = 0; r < 4; r++) for (let c = -1; c < 4; c++) { const x = 18 + c * 22 + (r % 2) * 11, y = 24 + r * 14; const x0 = Math.max(16, x), x1 = Math.min(84, x + 19); if (x1 > x0) g.fillRect(x0, y, x1 - x0, 11); } },
  brick(g) { G.wall(g); g.fillStyle = '#ff2d95'; g.beginPath(); g.arc(50, 50, 9, 0, 7); g.fill(); },
  drip(g) { g.fillRect(20, 20, 60, 14); g.beginPath(); g.moveTo(44, 30); g.lineTo(44, 66); g.arc(50, 68, 7, Math.PI, 0, true); g.lineTo(56, 30); g.fill(); },
  drips(g) { g.fillRect(16, 18, 68, 12); for (const [x, L] of [[26, 40], [46, 58], [66, 30], [78, 46]]) { g.beginPath(); g.moveTo(x - 4, 26); g.lineTo(x - 4, 20 + L); g.arc(x, 22 + L, 4.5, Math.PI, 0, true); g.lineTo(x + 4, 26); g.fill(); } },
  knife(g) { g.save(); g.translate(50, 50); g.rotate(-0.7); rr(g, -34, -7, 38, 14, 3); g.fill(); g.beginPath(); g.moveTo(6, -7); g.lineTo(36, -7); g.lineTo(26, 7); g.lineTo(6, 7); g.closePath(); g.fill(); g.restore(); },
  stencil(g) { rr(g, 18, 18, 64, 64, 4); g.fill(); g.globalCompositeOperation = 'destination-out'; starP(g, 50, 52, 22, 10, 5); g.fill(); g.globalCompositeOperation = 'source-over'; },
  roller(g) { rr(g, 20, 20, 52, 20, 6); g.fill(); g.lineWidth = 6; g.beginPath(); g.moveTo(72, 30); g.lineTo(80, 30); g.lineTo(80, 50); g.lineTo(52, 54); g.lineTo(52, 64); g.stroke(); rr(g, 46, 64, 12, 22, 3); g.fill(); },
  brush(g) { g.save(); g.translate(50, 50); g.rotate(0.7); rr(g, -5, -40, 10, 40, 4); g.fill(); g.fillRect(-8, 0, 16, 8); g.beginPath(); g.moveTo(-8, 8); g.quadraticCurveTo(-10, 30, 0, 40); g.quadraticCurveTo(10, 30, 8, 8); g.fill(); g.restore(); },
  sticker(g) { g.beginPath(); g.moveTo(20, 20); g.lineTo(80, 20); g.lineTo(80, 60); g.lineTo(60, 80); g.lineTo(20, 80); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(80, 60); g.lineTo(60, 60); g.lineTo(60, 80); g.closePath(); g.fill(); },
  paste(g) { rr(g, 22, 16, 44, 60, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(28, 24, 32, 22); g.fillStyle = INK; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(58, 86); g.lineTo(84, 54); g.stroke(); rr(g, 74, 40, 16, 12, 3); g.fill(); },
  kit(g) { rr(g, 16, 36, 68, 44, 6); g.fill(); g.lineWidth = 6; rr(g, 36, 24, 28, 16, 5); g.stroke(); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(16, 52, 68, 5); },
  clock(g) { g.lineWidth = 8; g.beginPath(); g.arc(50, 52, 32, 0, 7); g.stroke(); g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(50, 52); g.lineTo(50, 32); g.moveTo(50, 52); g.lineTo(64, 60); g.stroke(); },
  calendar(g) { rr(g, 20, 24, 60, 56, 5); g.fill(); g.fillRect(30, 16, 7, 14); g.fillRect(63, 16, 7, 14); g.fillStyle = 'rgba(255,255,255,.85)'; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.fillRect(27 + c * 12, 42 + r * 11, 8, 7); },
  moon(g) { g.beginPath(); g.arc(50, 50, 32, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(64, 40, 28, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; starP(g, 74, 70, 8, 3.5, 4); g.fill(); },
  crew(g) { for (const [x, y, r] of [[30, 44, 11], [70, 44, 11], [50, 38, 13]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.beginPath(); g.arc(x, y + r + 22, r + 8, Math.PI, 0); g.fill(); } },
  q(g) { g.font = '58px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 50, 56); },
};
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function starP(g, cx, cy, r1, r2, k) { g.beginPath(); for (let i = 0; i < k * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / k, r = i % 2 ? r2 : r1; i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }
function scrawl(g, pts, w) { g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
function dotsAround(g, cx, cy, r) { for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, d = r + (i % 3) * 3; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7 - 4, 1.6 + (i % 2), 0, 7); g.fill(); } }

const mix = (hex, t, to = 255) => { const v = parseInt(hex.slice(1), 16); const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => Math.round(x + (to - x) * t)); return `rgb(${c.join(',')})`; };

// state: 'on' (unlocked), 'off' (locked), 'secret' (locked and hidden)
export function badgeCanvas(def, px = 96, state = 'on') {
  const dpr = Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1);
  const key = `${def.id}|${px}|${state}|${dpr}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = Math.round(px * dpr);
  const g = c.getContext('2d'), s = c.width / 124;
  const cat = CAT_BY_ID[def.cat] || { hue: '#ff2d95', shape: 'round' };
  const h = hashId(def.id), tilt = (((h % 1000) / 1000) - 0.5) * 0.26;
  const on = state === 'on', hue = on ? cat.hue : '#55555c';
  g.scale(s, s); g.translate(62, 62); g.rotate(tilt); g.translate(-50, -50);
  // drop shadow + white die-cut edge
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
  shapePath(g, cat.shape); g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = on ? '#f7f4ec' : '#8b8a90'; g.stroke(); g.fillStyle = on ? '#f7f4ec' : '#8b8a90'; g.fill();
  g.restore();
  // body
  g.save(); shapePath(g, cat.shape); g.clip();
  const gr = g.createLinearGradient(10, 6, 90, 96); gr.addColorStop(0, mix(hue, 0.35)); gr.addColorStop(0.55, hue); gr.addColorStop(1, mix(hue, 0.35, 0)); g.fillStyle = gr; g.fillRect(0, 0, 100, 100);
  // halftone dots, a printed-sticker feel
  g.fillStyle = 'rgba(0,0,0,.12)';
  for (let y = 2; y < 100; y += 6) for (let x = (y / 6) % 2 ? 5 : 2; x < 100; x += 6) { const r = 0.4 + (x + y) / 200 * 1.4; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  // glyph with a hard offset shadow
  const glyph = G[state === 'secret' ? 'q' : def.icon] || G.star;
  // drawn on its own layer so cut-outs (stencil, moon) do not punch through the sticker
  const L = c.width, gc = document.createElement('canvas'); gc.width = gc.height = L;
  const draw = (col) => { const x = gc.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, L, L); x.scale(L / 100, L / 100); x.translate(50, 52); x.scale(0.72, 0.72); x.translate(-50, -50); x.fillStyle = x.strokeStyle = col; glyph(x); return gc; };
  g.drawImage(draw('rgba(0,0,0,.35)'), 3, 3, 100, 100);
  g.drawImage(draw(on ? INK : '#2b2b30'), 0, 0, 100, 100);
  // gloss sweep and inner rim
  if (on) { const gl = g.createLinearGradient(0, 0, 100, 100); gl.addColorStop(0.2, 'rgba(255,255,255,0)'); gl.addColorStop(0.32, 'rgba(255,255,255,.38)'); gl.addColorStop(0.42, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, 100, 100); }
  g.restore();
  shapePath(g, cat.shape); g.lineWidth = 1.6; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
  if (cache.size > 600) cache.clear();
  cache.set(key, c);
  return c;
}
export const GLYPHS = Object.keys(G);
