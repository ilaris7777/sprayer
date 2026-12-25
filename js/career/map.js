import { mulberry32 } from '../shared/random.js';
import { CITY, DISTRICTS } from './world.js';
import { now as clock } from './cond.js';

// Hand-drawn city map on paper, in canvas 2D. The paper, sea, river, rail and
// roads are baked once per size into an offscreen canvas; districts depend on
// career state and are baked on change; only the mission pins animate.
//
// For other systems (hub.onRender gets the map):
//   map.hit(id, fn)    a drawn prop was clicked (ids in PROPS below, or your own from map.prop). fn({ id, event }) -> true when it took the click.
//                      The map itself gives no hint: no cursor and no text. Returns a function that removes the handler.
//   map.hit(mx, my)    the district under a point in canvas pixels, or null
//   map.prop(id, { x, y, r })                        a place of your own for map.hit, in map space 1000 x 640
//   map.pin(id, { x, y, color, icon, label, n } | null)   an extra pin, or null to take it away
//   map.layer(id, fn | null)                         fn(ctx, now, toPx) is drawn over the districts and under the pins
//   map.pinAt(mx, my)                                the pin under a point (pins of the hub carry ids: [mission ids])
//   map.night()                                      true between 22 and 5 on the player's own clock (the lighthouse is lit)
const INK = '#2b2520', PAPER = '#e9dcc0';

// Small drawings on the map. x, y = the foot of the drawing, r = how near a click has to be to its middle (cy above the foot).
export const PROPS = [
  { id: 'majakka', x: 964, y: 372, r: 24, cy: 22 }, { id: 'vesitorni', x: 893, y: 190, r: 26, cy: 30 }, { id: 'nosturi', x: 898, y: 482, r: 24, cy: 20 }, { id: 'piippu', x: 212, y: 446, r: 24, cy: 26 },
  { id: 'kello', x: 646, y: 292, r: 20, cy: 22 }, { id: 'silta', x: 487, y: 338, r: 20, cy: 4 }, { id: 'vaunu', x: 694, y: 77, r: 18, cy: 4 }, { id: 'vene', x: 968, y: 486, r: 16, cy: 8 },
  { id: 'kerrostalo', x: 112, y: 132, r: 22, cy: 14 }, { id: 'kompassi', x: 965, y: 605, r: 26, cy: 0 }, { id: 'kahvi', x: 120, y: 560, r: 50, cy: 0 }, { id: 'otsikko', x: 150, y: 512, r: 40, cy: 0 },
];
const box = (g, x, y, w, h, fill = '#f3ead2') => { g.fillStyle = fill; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); };
const poly = (g, pts, fill = '#f3ead2') => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); };
const seg = (g, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); } g.stroke(); };
const ART = {
  majakka(g) {
    g.beginPath(); g.moveTo(-27, 5); g.quadraticCurveTo(-18, -4, -7, -2); g.quadraticCurveTo(7, -5, 17, -1); g.quadraticCurveTo(27, 2, 29, 6); g.quadraticCurveTo(0, 13, -27, 5); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke();
    poly(g, [[-6.5, 0], [-4, -34], [4, -34], [6.5, 0]], '#fbf6e8'); seg(g, 2.4, -4, 1.6, -30, 4, -4, 2.8, -24); seg(g, -7, -34, 7, -34); box(g, -3.6, -41, 7.2, 7, '#fbf6e8'); poly(g, [[-5.5, -41], [0, -48], [5.5, -41]], INK); box(g, -1.8, -6, 3.6, 6, INK);
  },
  vesitorni(g) {
    poly(g, [[-5, 0], [-4, -31], [4, -31], [5, 0]]); seg(g, 1.5, -3, 1.2, -28);
    g.beginPath(); g.moveTo(-16, -31); g.lineTo(-19, -50); g.quadraticCurveTo(0, -60, 19, -50); g.lineTo(16, -31); g.quadraticCurveTo(0, -26, -16, -31); g.closePath(); g.fillStyle = '#fbf6e8'; g.fill(); g.stroke();
    seg(g, 9, -30, 11, -52, 12, -31, 14.5, -51, -19, -50, 19, -50); g.beginPath(); g.moveTo(-7, 0); g.lineTo(-12, 4); g.moveTo(7, 0); g.lineTo(13, 4); g.stroke();
  },
  nosturi(g) {
    for (const [dx, k] of [[-15, 0.86], [6, 1]]) { g.save(); g.translate(dx, 0); g.scale(k, k); seg(g, -6, 0, -3, -24, 6, 0, 3, -24, -5, -8, 5, -8, -4, -16, 4, -16); poly(g, [[-5, -24], [6, -24], [5, -31], [-4, -31]]); seg(g, 5, -29, 25, -44, 25, -44, 25, -30, -4, -30, -12, -27, 0, -31, 3, -40, 3, -40, 25, -44); g.restore(); }
  },
  piippu(g) {
    poly(g, [[-20, 0], [-20, -13], [-13, -19], [-13, -13], [-6, -19], [-6, -13], [1, -19], [1, 0]]); for (const x of [-17, -11, -5]) box(g, x, -9, 3.4, 4, '#8a7a62');
    poly(g, [[4, 0], [5, -44], [10, -44], [11, 0]], '#d9a98a'); seg(g, 4.4, -36, 10.6, -36, 4.6, -28, 10.4, -28, 4.3, -20, 10.7, -20, 4.2, -12, 10.8, -12);
    g.save(); g.globalAlpha = 0.45; g.beginPath(); g.moveTo(8, -47); g.bezierCurveTo(14, -52, 6, -57, 14, -62); g.bezierCurveTo(20, -66, 14, -70, 22, -74); g.stroke(); g.restore();
  },
  kello(g) {
    box(g, -13, -12, 10, 12); box(g, 3, -14, 11, 14); poly(g, [[-5, 0], [-5, -30], [5, -30], [5, 0]], '#fbf6e8'); poly(g, [[-7, -30], [0, -42], [7, -30]], '#8fae97');
    g.beginPath(); g.arc(0, -23, 3.6, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke(); seg(g, 0, -23, 0, -25.6, 0, -23, 1.8, -22); seg(g, -10, -8, -10, -5, -6, -8, -6, -5, 7, -10, 7, -6, 11, -10, 11, -6);
  },
  silta(g) { g.rotate(0.1); g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(0, -11, 20, 0); g.lineTo(20, 5); g.quadraticCurveTo(0, -5, -20, 5); g.closePath(); g.fillStyle = '#f3ead2'; g.fill(); g.stroke(); seg(g, -12, -4, -12, -9, -4, -6, -4, -11, 4, -6, 4, -11, 12, -4, 12, -9); g.beginPath(); g.moveTo(-14, -8); g.quadraticCurveTo(0, -14, 14, -8); g.stroke(); },
  vaunu(g) { box(g, -17, -13, 34, 11, '#c9744f'); for (const x of [-13, -5, 3, 11]) box(g, x, -10.5, 4, 4, '#fbf6e8'); for (const x of [-10, 10]) { g.beginPath(); g.arc(x, -1, 2.6, 0, 7); g.fillStyle = INK; g.fill(); } seg(g, -20, -3, -17, -3, 17, -3, 20, -3); },
  vene(g) { g.beginPath(); g.moveTo(-11, -3); g.quadraticCurveTo(0, 5, 12, -3); g.closePath(); g.fillStyle = '#fbf6e8'; g.fill(); g.stroke(); seg(g, 0, -3, 0, -20); poly(g, [[1.5, -5], [1.5, -19], [10, -5]], '#fbf6e8'); poly(g, [[-1.5, -5], [-1.5, -16], [-7.5, -5]], '#fbf6e8'); },
  kerrostalo(g) { for (const [x, w, h] of [[-22, 13, 20], [-7, 12, 27], [8, 14, 17]]) { box(g, x, -h, w, h); for (let yy = -h + 4; yy < -4; yy += 6) for (let xx = x + 2.6; xx < x + w - 3; xx += 4) box(g, xx, yy, 1.8, 2.4, '#8a7a62'); } },
};
const TREES = [[772, 104], [784, 98], [918, 112], [930, 120], [742, 128], [96, 214], [84, 206], [292, 118], [660, 392], [672, 398], [396, 470], [408, 464]];

export function createMap(canvas) {
  const ctx = canvas.getContext('2d');
  let base = null, layer = null, W = 0, H = 0, dpr = 1, fit = { s: 1, ox: 0, oy: 0 };
  let state = { visible: () => true, spot: () => true, chapterOf: () => 1, sel: null, hover: null, pins: [], marks: [], here: null, next: null };
  const layers = new Map(), extraPins = new Map(), places = new Map(PROPS.map((p) => [p.id, p])), clicks = new Map();
  const toPx = (x, y) => [fit.ox + x * fit.s, fit.oy + y * fit.s];

  function resize() {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(r.width)), h = Math.max(240, Math.round(r.height));
    if (w === W && h === H && base) return false;
    W = w; H = h; canvas.width = W * dpr; canvas.height = H * dpr;
    const s = Math.min((W - 40) / CITY.w, (H - 40) / CITY.h);
    fit = { s, ox: (W - CITY.w * s) / 2, oy: (H - CITY.h * s) / 2 };
    base = bakeBase(); layer = null; return true;
  }
  const off = () => { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); return [c, g]; };

  // wobbly hand-drawn polyline
  function hand(g, pts, R, j = 1.6, close = false) {
    g.beginPath();
    pts.forEach(([x, y], i) => { const [px, py] = toPx(x, y); const a = px + (R() - 0.5) * j, b = py + (R() - 0.5) * j; if (i === 0) g.moveTo(a, b); else g.lineTo(a, b); });
    if (close) g.closePath();
  }
  function smooth(pts, n = 6) { // catmull-rom resample
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  const COAST = [[1000, 250], [940, 290], [905, 370], [945, 430], [900, 520], [810, 585], [700, 600], [620, 640]];
  const RIVER = [[505, 0], [540, 110], [560, 205], [480, 300], [500, 380], [600, 460], [650, 560], [700, 600]];
  const RAIL = [[0, 75], [190, 70], [330, 95], [470, 95], [620, 70], [760, 85], [1000, 60]];

  function bakeBase() {
    const [c, g] = off(), R = mulberry32(6500);
    // paper
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#5a40205a'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    for (let k = 0; k < (W * H) / 260; k++) { g.fillStyle = R() < 0.5 ? `rgba(90,64,30,${R() * 0.12})` : `rgba(255,255,240,${R() * 0.25})`; g.fillRect(R() * W, R() * H, 1 + R(), 1 + R()); }
    g.lineWidth = 0.6; for (let k = 0; k < 220; k++) { const x = R() * W, y = R() * H, a = R() * Math.PI; g.strokeStyle = `rgba(120,95,60,${0.06 + R() * 0.08})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 6 + R() * 4, y + Math.sin(a) * 6, x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); }
    // folds
    for (const fx of [W / 3, (2 * W) / 3]) { const gr = g.createLinearGradient(fx - 10, 0, fx + 10, 0); gr.addColorStop(0, '#0000'); gr.addColorStop(0.48, '#00000018'); gr.addColorStop(0.52, '#ffffff30'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(fx - 10, 0, 20, H); }
    { const fy = H / 2, gr = g.createLinearGradient(0, fy - 10, 0, fy + 10); gr.addColorStop(0, '#0000'); gr.addColorStop(0.48, '#00000014'); gr.addColorStop(0.52, '#ffffff28'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, fy - 10, W, 20); }
    // coffee ring
    g.save(); g.strokeStyle = 'rgba(110,70,30,.13)'; g.lineWidth = 5; const [cx, cy] = toPx(120, 560); g.beginPath(); g.arc(cx, cy, 44 * fit.s * 1.4, 0.3, Math.PI * 1.7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(cx + 2, cy + 1, 40 * fit.s * 1.4, 0.1, Math.PI * 1.9); g.stroke(); g.restore();
    // sea
    const coast = smooth(COAST, 8);
    g.save(); hand(g, [...coast, [1000, 640], [1000, 250]], R, 0.8, true); g.fillStyle = 'rgba(105,150,175,.32)'; g.fill(); g.clip();
    g.strokeStyle = 'rgba(40,80,110,.35)'; g.lineWidth = 1;
    for (let y = 230; y < 650; y += 11) for (let x = 560 + ((y / 11) % 2) * 18; x < 1000; x += 36) { const [px, py] = toPx(x, y); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 5 * fit.s, py - 3 * fit.s, px + 10 * fit.s, py); g.quadraticCurveTo(px + 15 * fit.s, py + 3 * fit.s, px + 20 * fit.s, py); g.stroke(); }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 2.2; hand(g, coast, R, 1.2); g.stroke(); g.lineWidth = 0.8; g.globalAlpha = 0.5;
    hand(g, coast.map(([x, y]) => [x + 7, y + 7]), R, 1.2); g.stroke(); g.globalAlpha = 1;
    // piers
    g.lineWidth = 3; for (const [x, y, l] of [[860, 560, 40], [800, 590, 30], [930, 470, 30]]) { hand(g, [[x, y], [x + l * 0.6, y + l]], R, 0.6); g.stroke(); }
    // river
    const riv = smooth(RIVER, 8);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(105,150,175,.55)'; g.lineWidth = 12 * fit.s * 1.4; hand(g, riv, R, 0.4); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 1.2; hand(g, riv.map(([x, y]) => [x - 5, y]), R, 0.9); g.stroke(); hand(g, riv.map(([x, y]) => [x + 5, y]), R, 0.9); g.stroke();
    // roads between districts and a few arterials
    g.strokeStyle = 'rgba(70,55,40,.55)'; g.lineWidth = 1.6; g.setLineDash([]);
    const ds = DISTRICTS;
    for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
      const a = ds[i], b = ds[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 380) continue;
      const mx = (a.x + b.x) / 2 + (R() - 0.5) * 60, my = (a.y + b.y) / 2 + (R() - 0.5) * 60;
      hand(g, smooth([[a.x, a.y], [mx, my], [b.x, b.y]], 10), R, 0.8); g.stroke();
    }
    g.strokeStyle = 'rgba(70,55,40,.3)'; g.lineWidth = 1;
    for (let k = 0; k < 26; k++) { const x = R() * 900 + 50, y = R() * 560 + 40, a = R() * Math.PI, l = 40 + R() * 90; hand(g, [[x, y], [x + Math.cos(a) * l * 0.5 + (R() - 0.5) * 10, y + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l, y + Math.sin(a) * l]], R, 0.8); g.stroke(); }
    // rail with ties
    const rail = smooth(RAIL, 8);
    g.strokeStyle = INK; g.lineWidth = 1.4; hand(g, rail, R, 0.5); g.stroke();
    g.lineWidth = 1; for (let i = 0; i < rail.length - 1; i++) { const [x0, y0] = toPx(...rail[i]), [x1, y1] = toPx(...rail[i + 1]); const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 7)); for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; g.beginPath(); g.moveTo(x - Math.cos(a) * 3.5, y - Math.sin(a) * 3.5); g.lineTo(x + Math.cos(a) * 3.5, y + Math.sin(a) * 3.5); g.stroke(); } }
    // trees and the small drawings
    g.strokeStyle = INK; g.fillStyle = INK; g.lineJoin = 'round';
    for (const [x, y] of TREES) { const [px, py] = toPx(x, y), r = (5 + R() * 2.5) * Math.max(0.75, fit.s); g.globalAlpha = 0.7; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - r); g.stroke(); g.beginPath(); g.arc(px, py - r * 1.8, r, 0, 7); g.fillStyle = '#b9c79a'; g.fill(); g.stroke(); g.globalAlpha = 1; }
    for (const p of PROPS) { if (!ART[p.id]) continue; const [px, py] = toPx(p.x, p.y), k = Math.max(0.8, fit.s); g.save(); g.translate(px, py); g.scale(k, k); g.strokeStyle = INK; g.lineWidth = 1.3; ART[p.id](g); g.restore(); }
    // compass
    { const [x, y] = toPx(965, 605), r = 26 * Math.max(0.7, fit.s); g.save(); g.translate(x, y); g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1.2;
      g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.82, 0, 7); g.stroke();
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -r * 1.15); g.lineTo(r * 0.16, 0); g.lineTo(-r * 0.16, 0); g.closePath(); if (k === 3) g.fill(); else g.stroke(); }
      g.font = `700 ${Math.round(r * 0.5)}px "Barlow Condensed", sans-serif`; g.textAlign = 'center'; g.fillText('P', 0, -r * 1.25); g.restore(); }
    // scale bar
    { const [x, y] = toPx(40, 620); g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1; for (let k = 0; k < 4; k++) { if (k % 2 === 0) g.fillRect(x + k * 22 * fit.s, y, 22 * fit.s, 4); else g.strokeRect(x + k * 22 * fit.s, y, 22 * fit.s, 4); }
      g.font = '600 11px "Barlow Condensed", sans-serif'; g.fillText('0', x - 2, y - 3); g.fillText('1 km', x + 80 * fit.s, y - 3); }
    // title cartouche
    { const [x, y] = toPx(30, 520); g.save(); g.translate(x, y); g.rotate(-0.03); g.font = `${Math.round(34 * Math.max(0.6, fit.s))}px Bungee, Impact, sans-serif`; g.fillStyle = '#ff2d9540'; g.fillText(CITY.name.toUpperCase(), 3, 3); g.fillStyle = INK; g.fillText(CITY.name.toUpperCase(), 0, 0);
      g.font = '600 13px "Barlow Condensed", sans-serif'; g.fillStyle = '#4a3d30'; g.fillText('Laillisten seinien kartta · Pajakoulu painattanut', 2, 18); g.restore(); }
    return c;
  }

  function blob(d, R) { const pts = []; const n = 16; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, rr = d.r * (0.78 + R() * 0.3); pts.push([d.x + Math.cos(a) * rr, d.y + Math.sin(a) * rr * 0.78]); } return pts; }
  function bakeLayer() {
    const [c, g] = off();
    for (const d of DISTRICTS) {
      const R = mulberry32(d.id.length * 977 + d.x * 13 + d.y), pts = smooth([...blob(d, R), blob(d, mulberry32(d.id.length * 977 + d.x * 13 + d.y))[0]], 4);
      const open = state.visible(d);
      g.save(); hand(g, pts, R, 1, true);
      if (open) { g.fillStyle = d.color + '3a'; g.fill(); g.clip(); g.strokeStyle = d.color + '90'; g.lineWidth = 1.4; for (let k = -40; k < 40; k++) { const [x, y] = toPx(d.x + k * 6, d.y - d.r); g.beginPath(); g.moveTo(x, y); g.lineTo(x + d.r * 2 * fit.s * 0.6, y + d.r * 2 * fit.s); g.stroke(); } }
      else { g.fillStyle = 'rgba(60,50,40,.10)'; g.fill(); g.clip(); g.strokeStyle = 'rgba(60,50,40,.22)'; g.lineWidth = 0.8; for (let k = -40; k < 40; k++) { const [x, y] = toPx(d.x + k * 5, d.y - d.r); g.beginPath(); g.moveTo(x, y); g.lineTo(x + d.r * 2 * fit.s * 0.6, y + d.r * 2 * fit.s); g.stroke(); g.beginPath(); g.moveTo(x + d.r * fit.s * 1.2, y); g.lineTo(x - d.r * 0.8 * fit.s, y + d.r * 2 * fit.s); g.stroke(); } }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = open ? 2 : 1.2; g.globalAlpha = open ? 1 : 0.55; hand(g, pts, R, 1.4, true); g.stroke(); g.globalAlpha = 1;
      // label with marker underline
      const [lx, ly] = toPx(d.x, d.y - d.r * (open ? 0.74 : 0.42)); const fs = Math.round(Math.max(13, 21 * fit.s));
      g.save(); g.translate(lx, ly); g.rotate(((R() - 0.5) * 0.12));
      g.font = `${fs}px Bungee, Impact, sans-serif`; g.textAlign = 'center';
      const tw = g.measureText(d.name.toUpperCase()).width;
      if (open) { g.strokeStyle = d.color + 'c0'; g.lineWidth = fs * 0.55; g.lineCap = 'round'; g.beginPath(); g.moveTo(-tw / 2, fs * 0.08); g.lineTo(tw / 2, -fs * 0.02); g.stroke(); }
      if (open) { g.strokeStyle = '#efe4cc'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(d.name.toUpperCase(), 0, fs * 0.3); } // the name sits on the edge, clear of the pins
      g.fillStyle = open ? INK : 'rgba(60,50,40,.55)'; g.fillText(d.name.toUpperCase(), 0, fs * 0.3);
      if (!open) { g.font = '600 12px "Barlow Condensed", sans-serif'; g.fillText(`Luku ${state.chapterOf(d)}`, 0, fs * 0.3 + 15); }
      g.restore();
      // spots
      if (open) for (const s of d.spots) { if (!state.spot(s)) continue; const [x, y] = toPx(d.x + s.dx, d.y + s.dy); g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, 4, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - 2.5, y - 2.5); g.lineTo(x + 2.5, y + 2.5); g.moveTo(x + 2.5, y - 2.5); g.lineTo(x - 2.5, y + 2.5); g.stroke(); }
    }
    // finished walls: a dab of paint for every wall, in the colours that were really used
    for (const m of state.marks) {
      const [x, y] = toPx(m.x, m.y), R = mulberry32(Math.round(m.x * 31 + m.y * 17)), n = Math.min(4, m.colors.length), k = Math.max(0.8, Math.min(1.25, fit.s));
      g.save(); g.translate(x + 9 * k, y + 5 * k); g.rotate(-0.12 + (R() - 0.5) * 0.2); g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const yy = i * 4.4 * k, w = (13 + Math.min(9, m.n * 1.5) - i * 1.5 + R() * 3) * k;
        g.strokeStyle = 'rgba(43,37,32,.35)'; g.lineWidth = 5.4 * k; g.beginPath(); g.moveTo(0.8, yy + 0.9); g.lineTo(w + 0.8, yy + 0.4); g.stroke();
        g.strokeStyle = m.colors[i]; g.lineWidth = 4.4 * k; g.beginPath(); g.moveTo(0, yy); g.quadraticCurveTo(w * 0.5, yy - 1.6 + R() * 2, w, yy - 0.6); g.stroke();
      }
      g.restore();
    }
    return c;
  }
  const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let still = false; // calm(), read once a frame
  const night = () => { const h = clock().getHours(); return h >= 22 || h < 5; };
  function beam(now) { // the lighthouse is lit at night, like any other lighthouse
    const p = places.get('majakka'), k = Math.max(0.8, fit.s), [x, y0] = toPx(p.x, p.y), y = y0 - 38 * k, a = still ? 2.6 : (now / 3800) % (Math.PI * 2);
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(70,78,140,.26)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.translate(x, y);
    for (const t of [a, a + Math.PI]) { const L = 190 * fit.s, gr = ctx.createRadialGradient(0, 0, 2, 0, 0, L); gr.addColorStop(0, 'rgba(255,240,170,.62)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, L, t - 0.13, t + 0.13); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(0, 0, 3.4 * k, 0, 7); ctx.fill(); ctx.restore();
  }
  // the way to the next job: from the last finished one to the next, with a small bend
  function way(now) {
    const a = state.here, b = state.next; if (!b || !a) return;
    const [x0, y0] = toPx(a.x, a.y), [x1, y1] = toPx(b.x, b.y), d = Math.hypot(x1 - x0, y1 - y0); if (d < 26) return;
    const bend = Math.min(46, d * 0.16), mx = (x0 + x1) / 2 - ((y1 - y0) / d) * bend, my = (y0 + y1) / 2 + ((x1 - x0) / d) * bend;
    ctx.save(); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.strokeStyle = 'rgba(43,37,32,.55)'; ctx.lineWidth = 5; ctx.setLineDash([10, 9]); ctx.lineDashOffset = still ? 0 : -now / 45; ctx.stroke();
    ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ff2d95'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x0, y0, 4, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  function pin(p, now) {
    const [x, y] = toPx(p.x, p.y), k = p.small ? 0.74 : p.next ? 1.24 : 1, col = p.color || (p.kind === 'finale' ? '#f5c518' : '#ff2d95');
    if (!p.small && !still) { const ph = ((now / 1400) + p.x * 0.01) % 1; ctx.strokeStyle = p.next ? '#ff2d95' : col; ctx.globalAlpha = (1 - ph) * (p.next ? 1 : 0.7); ctx.lineWidth = p.next ? 3 : 2; ctx.beginPath(); ctx.arc(x, y, 6 + ph * (p.next ? 22 : 13), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(2, 2, 5, 2.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.beginPath();
    if (p.flag) { ctx.moveTo(-0.9, 0); ctx.lineTo(-0.9, -29); ctx.lineTo(18, -26); ctx.lineTo(14, -20); ctx.lineTo(18, -13.5); ctx.lineTo(0.9, -13); ctx.lineTo(0.9, 0); ctx.closePath(); } // the route has a flag, so it can be told apart without its colour
    else { ctx.moveTo(0, 0); ctx.bezierCurveTo(-10, -10, -9, -25, 0, -25); ctx.bezierCurveTo(9, -25, 10, -10, 0, 0); }
    ctx.fill(); ctx.stroke();
    if (p.crown) { ctx.fillStyle = '#f5c518'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-8, -25); ctx.lineTo(-9, -34); ctx.lineTo(-4, -30); ctx.lineTo(0, -36); ctx.lineTo(4, -30); ctx.lineTo(9, -34); ctx.lineTo(8, -25); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = INK; ctx.font = '700 12px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.n > 1 ? String(p.n) : p.icon || '!', p.flag ? 7.5 : 0, p.flag ? -16.5 : -12.5);
    (p.dots || []).slice(0, 3).forEach((c, i) => { ctx.fillStyle = c; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(8 + i * 6, -3, 2.9, 0, 7); ctx.fill(); ctx.stroke(); });
    ctx.restore();
    if (p.label) label(p.label, x, y);
  }
  function label(t, x, y) { // a strip of tape under the pin, where it covers neither the name of the district nor the pin itself
    ctx.save(); ctx.font = '700 14px "Barlow Condensed", sans-serif'; const w = ctx.measureText(t).width + 16, lx = Math.max(8, Math.min(W - w - 8, x - w / 2));
    ctx.translate(lx, y + 7); ctx.rotate(-0.02);
    ctx.fillStyle = '#0004'; ctx.fillRect(2, 3, w, 20); ctx.fillStyle = '#fdf8ea'; ctx.fillRect(0, 0, w, 20); ctx.fillStyle = '#ff2d95'; ctx.fillRect(0, 0, w, 2.5); ctx.strokeStyle = 'rgba(43,37,32,.6)'; ctx.lineWidth = 1; ctx.strokeRect(0, 0, w, 20);
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.fillText(t, 8, 15.5); ctx.restore();
  }

  function draw(now = performance.now()) {
    if (!base) resize();
    if (!layer) layer = bakeLayer();
    still = calm();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(base, 0, 0); ctx.drawImage(layer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // selected district ring
    for (const d of DISTRICTS) {
      if (d.id !== state.sel && d.id !== state.hover) continue;
      const [x, y] = toPx(d.x, d.y); ctx.save(); ctx.strokeStyle = d.id === state.sel ? '#ff2d95' : '#2b252080'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]); ctx.lineDashOffset = still ? 0 : -now / 60;
      ctx.beginPath(); ctx.ellipse(x, y, d.r * fit.s * 1.12, d.r * fit.s * 0.9, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (state.extra) { try { state.extra(ctx, now, toPx); } catch (e) { console.error(e); } } // route lines and extra pins (career systems)
    for (const [id, fn] of layers) { try { ctx.save(); fn(ctx, now, toPx); } catch (e) { console.error('map layer', id, e); } finally { ctx.restore(); } }
    if (night()) beam(now);
    way(now);
    // pins: { x, y, color, icon, n, small, next, crown, flag, dots, label }, the next job on top of the others
    for (const p of [...state.pins, ...extraPins.values()].sort((a, b) => !!a.next - !!b.next || a.y - b.y)) pin(p, now);
  }
  function hit(mx, my) {
    if (typeof mx === 'string') { const list = clicks.get(mx) || []; clicks.set(mx, [...list, my]); return () => clicks.set(mx, (clicks.get(mx) || []).filter((f) => f !== my)); }
    for (const d of DISTRICTS) { const [x, y] = toPx(d.x, d.y); if (Math.hypot((mx - x) / (d.r * fit.s), (my - y) / (d.r * fit.s * 0.8)) < 0.95) return d; }
    return null;
  }
  // the pin under a point, the one on top first
  function pinAt(mx, my) {
    const list = [...state.pins, ...extraPins.values()].sort((a, b) => !!b.next - !!a.next || b.y - a.y);
    return list.find((p) => { const [x, y] = toPx(p.x, p.y), k = p.small ? 0.74 : p.next ? 1.24 : 1; return mx > x - 11 * k && mx < x + (p.flag ? 19 : 11) * k && my > y - 30 * k && my < y + 3; }) || null;
  }
  // a click on a drawing: true when some handler took it
  function click(mx, my, event) {
    for (const p of places.values()) {
      const fns = clicks.get(p.id); if (!fns?.length) continue;
      const k = Math.max(0.8, fit.s), [x, y] = toPx(p.x, p.y); if (Math.hypot(mx - x, my - (y - (p.cy || 0) * k)) > (p.r || 20) * k) continue;
      for (const f of fns) { try { if (f({ id: p.id, event }) === true) return true; } catch (e) { console.error('map click', p.id, e); } }
    }
    return false;
  }
  return {
    resize, draw, hit, click, pinAt, night, toPx,
    set(s) { state = { ...state, ...s }; if (s.visible || s.chapterOf || s.relayer || s.marks || s.spot) layer = null; }, relayer() { layer = null; },
    layer(id, fn) { if (fn) layers.set(id, fn); else layers.delete(id); }, pin(id, p) { if (p) extraPins.set(id, p); else extraPins.delete(id); },
    prop(id, p) { places.set(id, { cy: 0, r: 20, ...p, id }); }, get animated() { return !calm() || night(); },
  };
}
