import { makeNoise } from '../shared/noise.js';

// Wheat paste: a print of the player's own work (blackbook / gallery) or a
// sticker design, pasted on the wall with the sandwich method:
// paste on the wall, paper, paste over the paper. The paper follows the wall,
// wrinkles and blisters a little, large posters are tiled from sheets, and age
// fades the print and tears the edges. Without the top coat the edges lift.

export const SIZES = [
  { id: 'A2', name: 'A2 (42 × 59 cm)', w: 42, h: 59.4, sheet: null },
  { id: 'A1', name: 'A1 (59 × 84 cm)', w: 59.4, h: 84.1, sheet: null },
  { id: 'A0', name: 'A0 (84 × 119 cm, 2 arkkia)', w: 84.1, h: 118.9, sheet: [1, 2] },
  { id: '2A0', name: '2 × A0 (119 × 168 cm, 4 arkkia)', w: 118.9, h: 168.2, sheet: [2, 2] },
];
export const AGES = [
  { id: 0, name: 'Tuore' }, { id: 0.25, name: 'Viikko' }, { id: 0.55, name: 'Kuukausi' }, { id: 0.9, name: 'Vuosi' },
];

const mk = (w, h) => (typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h));

// The poster in its own frame (k px per cm), alpha 0 where it is torn away.
export function renderPoster(src, o, k, rnd) {
  const w = Math.max(2, Math.round(o.wCm * k)), h = Math.max(2, Math.round(o.hCm * k));
  const c = mk(w, h), g = c.getContext('2d');
  // paper and print (cover fit, centred)
  g.fillStyle = '#efe9da'; g.fillRect(0, 0, w, h);
  const sw = src.width, sh = src.height, s = Math.max(w / sw, h / sh) * 0.98;
  g.globalAlpha = 0.97; g.drawImage(src, (w - sw * s) / 2, (h - sh * s) / 2, sw * s, sh * s); g.globalAlpha = 1;
  // printed on a plotter: a thin white margin
  g.strokeStyle = '#f3efe4'; g.lineWidth = Math.max(1, 0.8 * k); g.strokeRect(0, 0, w, h);
  // age: the print fades and yellows
  if (o.age > 0) { g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(70,60,40,${0.3 * o.age})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(235,226,200,${0.22 * o.age})`; g.fillRect(0, 0, w, h); }
  // sheet seams of tiled posters
  if (o.sheet) {
    const [nx, ny] = o.sheet;
    g.lineWidth = Math.max(1, 0.12 * k);
    for (let i = 1; i < nx; i++) { const x = w * i / nx; g.strokeStyle = '#0000003a'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd() * 2 - 1, h); g.stroke(); g.strokeStyle = '#ffffff40'; g.beginPath(); g.moveTo(x + 1.5, 0); g.lineTo(x + 1.5, h); g.stroke(); }
    for (let j = 1; j < ny; j++) { const y = h * j / ny; g.strokeStyle = '#0000003a'; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd() * 2 - 1); g.stroke(); g.strokeStyle = '#ffffff40'; g.beginPath(); g.moveTo(0, y + 1.5); g.lineTo(w, y + 1.5); g.stroke(); }
  }
  // wrinkles: long soft creases, a light and a dark side
  const nW = 3 + Math.round(rnd() * 4 + o.wCm / 40);
  g.save(); g.filter = `blur(${Math.max(1, 0.25 * k)}px)`;
  for (let n = 0; n < nW; n++) {
    let x = rnd() * w, y = rnd() < 0.5 ? 0 : rnd() * h, a = Math.PI / 2 + (rnd() - 0.5) * 1.4;
    const len = (0.25 + rnd() * 0.6) * h, pts = [[x, y]];
    for (let t = 0; t < len; t += 3 * k) { a += (rnd() - 0.5) * 0.25; x += Math.cos(a) * 3 * k; y += Math.sin(a) * 3 * k; pts.push([x, y]); }
    for (const [dx, col] of [[-0.25, '#ffffff38'], [0.25, '#00000033']]) {
      g.strokeStyle = col; g.lineWidth = Math.max(1, 0.22 * k);
      g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px + dx * k, py) : g.moveTo(px + dx * k, py))); g.stroke();
    }
  }
  // blisters where the paste did not reach
  for (let n = 0; n < 4 + o.wCm / 20; n++) {
    const x = rnd() * w, y = rnd() * h, r = (1.5 + rnd() * 3) * k;
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    gr.addColorStop(0, '#ffffff1c'); gr.addColorStop(0.7, '#ffffff00'); gr.addColorStop(1, '#00000016');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // edges: lifted without the top coat
  if (!o.sandwich) {
    const b = 1.4 * k;
    for (const [fx, fy, tx, ty, x, y, ww, hh] of [[0, 0, 0, b, 0, 0, w, b], [0, h, 0, h - b, 0, h - b, w, b], [0, 0, b, 0, 0, 0, b, h], [w, 0, w - b, 0, w - b, 0, b, h]]) {
      const gr = g.createLinearGradient(fx, fy, tx, ty);
      gr.addColorStop(0, '#ffffff50'); gr.addColorStop(0.35, '#00000030'); gr.addColorStop(1, '#00000000');
      g.fillStyle = gr; g.fillRect(x, y, ww, hh);
    }
  }
  // tears: ragged bites from the edges, more with age and without top coat
  const N = makeNoise(Math.floor(rnd() * 1e9));
  const tear = o.age * (o.sandwich ? 1 : 1.8) + (o.sandwich ? 0 : 0.2);
  if (tear > 0.02) {
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = Math.min(x, y, w - 1 - x, h - 1 - y) / k; // cm from edge
      const n = N.fbm(x / k * 0.18, y / k * 0.18, 3) * 0.8 + N.noise(x / k * 1.3, y / k * 1.3) * 0.2;
      const depth = tear * 8 * Math.max(0, n - 0.45) * 2.4;
      if (e < depth) d[(y * w + x) * 4 + 3] = 0;
      else if (e < depth + 0.35 && depth > 0.2) { const o4 = (y * w + x) * 4; d[o4] = d[o4 + 1] = d[o4 + 2] = 236; } // torn white fibre edge
      else if (o.age > 0.3 && n > 0.78 - o.age * 0.1) { const o4 = (y * w + x) * 4; d[o4 + 3] = Math.min(d[o4 + 3], 255 * (1 - (n - 0.7) * 2 * o.age)); } // scuffs
    }
    g.putImageData(img, 0, 0);
  }
  return c;
}

// Paste a poster into the engine. Returns false outside the wall.
export function pasteOnWall(eng, src, o) {
  const ppc = eng.ppc, rnd = o.rng || Math.random;
  const poster = renderPoster(src, o, ppc, rnd);
  const w = poster.width, h = poster.height, hw = w / 2, hh = h / 2;
  const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
  const halo = (o.sandwich ? 2.5 : 1.2) * ppc;
  const ex = Math.abs(c) * hw + Math.abs(s) * hh + halo, ey = Math.abs(s) * hw + Math.abs(c) * hh + halo;
  const x0 = Math.max(0, Math.floor(o.px - ex)), y0 = Math.max(0, Math.floor(o.py - ey));
  const x1 = Math.min(eng.W - 1, Math.ceil(o.px + ex)), y1 = Math.min(eng.H - 1, Math.ceil(o.py + ey));
  if (x1 < x0 || y1 < y0) return false;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const oc = mk(bw, bh), g = oc.getContext('2d', { willReadFrequently: true });
  g.translate(o.px - x0, o.py - y0); g.rotate(o.rot || 0);
  // paste stain around the paper: brushed a bit wider than the sheet
  g.fillStyle = '#000'; g.globalAlpha = 1;
  g.beginPath(); g.roundRect(-hw - halo * 0.8, -hh - halo * 0.8, w + halo * 1.6, h + halo * 1.6, halo); g.fill();
  const stain = g.getImageData(0, 0, bw, bh).data;
  g.clearRect(-hw - halo * 2, -hh - halo * 2, w + halo * 4, h + halo * 4);
  g.drawImage(poster, -hw, -hh);
  const d = g.getImageData(0, 0, bw, bh).data;
  if (eng.history) eng.history.touchRect(x0, y0, x1, y1);
  const W = eng.W, rgba = eng.rgba, fin = eng.fin, N = makeNoise(7);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const j = (y * bw + x) * 4, i = (y + y0) * W + x + x0, q = i * 4;
    const a = d[j + 3] / 255;
    if (stain[j + 3] && a < 1) {
      // dried paste: a faint darker, uneven film on the wall
      const k = 0.07 * (stain[j + 3] / 255) * (0.6 + 0.8 * N.noise((x + x0) * 0.08, (y + y0) * 0.08)) * (1 - a);
      const A = rgba[q + 3] / 255, nA = A + k * (1 - A), ka = k / nA;
      rgba[q] += (40 - rgba[q]) * ka; rgba[q + 1] += (36 - rgba[q + 1]) * ka; rgba[q + 2] += (28 - rgba[q + 2]) * ka; rgba[q + 3] = nA * 255 + 0.5;
    }
    if (a <= 0) continue;
    const A = rgba[q + 3] / 255, nA = A + a * (1 - A), ka = a / nA;
    rgba[q] += (d[j] - rgba[q]) * ka; rgba[q + 1] += (d[j + 1] - rgba[q + 1]) * ka; rgba[q + 2] += (d[j + 2] - rgba[q + 2]) * ka;
    rgba[q + 3] = nA * 255 + 0.5;
    if (a > 0.5) fin[i] = 6;
  }
  eng.markDirty(x0, y0, x1, y1);
  return true;
}
