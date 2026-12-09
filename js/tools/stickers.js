import { load, save } from '../shared/storage.js';

// Stickers: the player tags a blank sticker with a paint marker on a small
// table, then slaps copies of it on the wall. A sticker is written into the
// wall's paint with a backup of what was under it, so peeling brings the
// wall back and takes any paint sprayed on the sticker with it.

export const PX_PER_CM = 40; // editor resolution
export const STOCKS = [
  { id: 'white', name: 'Valkoinen', w: 12, h: 8, bg: '#f2efe6' },
  { id: 'name', name: 'Nimilappu', w: 12, h: 8, bg: '#f2efe6', band: '#d8322e', text: 'HEI, OLEN' },
  { id: 'yellow', name: 'Keltainen', w: 12, h: 8, bg: '#f1cf3b' },
  { id: 'round', name: 'Pyöreä', w: 9, h: 9, bg: '#f2efe6', round: true },
  { id: 'long', name: 'Pitkä', w: 18, h: 6, bg: '#f2efe6' },
  { id: 'silver', name: 'Hopea', w: 12, h: 8, bg: '#c9ccd1', foil: true },
];
export const MARKERS = [
  { id: 'black', name: 'Musta', hex: '#141414' }, { id: 'red', name: 'Punainen', hex: '#d72a2a' },
  { id: 'blue', name: 'Sininen', hex: '#1f55c9' }, { id: 'green', name: 'Vihreä', hex: '#1d9a4b' },
  { id: 'white', name: 'Valkoinen', hex: '#fafafa' }, { id: 'pink', name: 'Pinkki', hex: '#ff2d95' },
];
export const WIDTHS = [{ cm: 0.25, name: 'Ohut' }, { cm: 0.5, name: 'Keski' }, { cm: 0.9, name: 'Leveä' }];

const mkCanvas = (w, h) => (typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));

function shapePath(g, st, w, h) {
  const r = st.round ? Math.min(w, h) / 2 : Math.min(w, h) * 0.09;
  g.beginPath();
  if (st.round) g.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  else g.roundRect(0, 0, w, h, r);
}
// blank sticker stock
export function drawStock(g, st, w, h) {
  g.save(); shapePath(g, st, w, h); g.clip();
  g.fillStyle = st.bg; g.fillRect(0, 0, w, h);
  if (st.foil) { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffffff66'); gr.addColorStop(0.5, '#ffffff00'); gr.addColorStop(1, '#00000022'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  if (st.band) {
    g.fillStyle = st.band; g.fillRect(0, 0, w, h * 0.34); g.fillRect(0, h * 0.9, w, h * 0.1);
    g.fillStyle = '#fff'; g.font = `800 ${Math.round(h * 0.15)}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(st.text, w / 2, h * 0.17);
  }
  g.restore();
  g.save(); shapePath(g, st, w, h); g.lineWidth = Math.max(1, w * 0.004); g.strokeStyle = '#0000002a'; g.stroke(); g.restore();
}
// finished sticker image from stock + marker strokes (in cm)
export function renderSticker(st, strokes, pxPerCm = PX_PER_CM) {
  const w = Math.round(st.w * pxPerCm), h = Math.round(st.h * pxPerCm);
  const c = mkCanvas(w, h), g = c.getContext('2d');
  drawStock(g, st, w, h);
  g.save(); shapePath(g, st, w, h); g.clip();
  for (const s of strokes) drawMarker(g, s, pxPerCm);
  g.restore();
  return c;
}
export function drawMarker(g, s, k) {
  if (!s.pts.length) return;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = s.hex; g.fillStyle = s.hex;
  g.lineWidth = s.w * k;
  g.globalAlpha = 0.96;
  g.beginPath(); s.pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)));
  if (s.pts.length === 1) { g.arc(s.pts[0][0] * k, s.pts[0][1] * k, s.w * k / 2, 0, Math.PI * 2); g.fill(); } else g.stroke();
  // marker ink pools where the tip lands and lifts
  g.globalAlpha = 0.35;
  for (const p of [s.pts[0], s.pts[s.pts.length - 1]]) { g.beginPath(); g.arc(p[0] * k, p[1] * k, s.w * k * 0.62, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
}

// ---- library (localStorage) ----
export function loadLibrary() {
  return load('stickers', 1, []).map((s) => ({ ...s, canvas: renderSticker(STOCKS.find((x) => x.id === s.stock) || STOCKS[0], s.strokes) }));
}
export function saveLibrary(list) {
  return save('stickers', 1, list.slice(0, 16).map(({ id, stock, strokes, wCm, hCm }) => ({ id, stock, strokes, wCm, hCm })));
}

// ---- on the wall ----
let nextId = 1;
export function slap(eng, sticker, px, py, rot) {
  const ppc = eng.ppc, w = sticker.wCm * ppc, h = sticker.hCm * ppc, hw = w / 2, hh = h / 2;
  const c = Math.cos(rot), s = Math.sin(rot);
  const ex = Math.abs(c) * hw + Math.abs(s) * hh, ey = Math.abs(s) * hw + Math.abs(c) * hh;
  const x0 = Math.max(0, Math.floor(px - ex) - 1), y0 = Math.max(0, Math.floor(py - ey) - 1);
  const x1 = Math.min(eng.W - 1, Math.ceil(px + ex) + 1), y1 = Math.min(eng.H - 1, Math.ceil(py + ey) + 1);
  if (x1 < x0 || y1 < y0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const oc = mkCanvas(bw, bh), g = oc.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.translate(px - x0, py - y0); g.rotate(rot); g.drawImage(sticker.canvas, -hw, -hh, w, h);
  const d = g.getImageData(0, 0, bw, bh).data;
  if (eng.history) eng.history.touchRect(x0, y0, x1, y1);
  const back = new Uint8ClampedArray(bw * bh * 4), backFin = new Uint8Array(bw * bh), cover = new Uint8Array(bw * bh);
  const W = eng.W, rgba = eng.rgba, fin = eng.fin;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const j = y * bw + x, a = d[j * 4 + 3]; if (!a) continue;
    const i = (y + y0) * W + x + x0, o = i * 4;
    back[j * 4] = rgba[o]; back[j * 4 + 1] = rgba[o + 1]; back[j * 4 + 2] = rgba[o + 2]; back[j * 4 + 3] = rgba[o + 3]; backFin[j] = fin[i];
    cover[j] = a;
    const k = a / 255, A = rgba[o + 3] / 255, nA = A + k * (1 - A), ka = k / nA;
    rgba[o] += (d[j * 4] - rgba[o]) * ka; rgba[o + 1] += (d[j * 4 + 1] - rgba[o + 1]) * ka; rgba[o + 2] += (d[j * 4 + 2] - rgba[o + 2]) * ka;
    rgba[o + 3] = nA * 255 + 0.5;
    if (k > 0.5) fin[i] = 6;
  }
  eng.markDirty(x0, y0, x1, y1);
  return { id: 'tarra' + nextId++ + '-' + Math.floor(Math.random() * 1e6), x0, y0, bw, bh, back, backFin, cover, px, py, rot, wCm: sticker.wCm, hCm: sticker.hCm };
}
export function hitSticker(rec, px, py) {
  const x = Math.floor(px) - rec.x0, y = Math.floor(py) - rec.y0;
  return x >= 0 && y >= 0 && x < rec.bw && y < rec.bh && rec.cover[y * rec.bw + x] > 64;
}
// Peel: the wall under the sticker comes back; along the edge and here and
// there a few torn paper fibres stay behind.
export function peelSticker(eng, rec, rng = Math.random) {
  const { x0, y0, bw, bh, back, backFin, cover } = rec, W = eng.W, rgba = eng.rgba, fin = eng.fin;
  if (eng.history) eng.history.touchRect(x0, y0, x0 + bw - 1, y0 + bh - 1);
  const keep = (x, y) => { const edge = x < 3 || y < 3 || x > bw - 4 || y > bh - 4; return rng() < (edge ? 0.05 : 0.004); };
  let seed = 0;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const j = y * bw + x, a = cover[j]; if (!a) continue;
    if (keep(x, y)) { seed++; continue; }
    const i = (y + y0) * W + x + x0, o = i * 4, k = a / 255;
    rgba[o] += (back[j * 4] - rgba[o]) * k; rgba[o + 1] += (back[j * 4 + 1] - rgba[o + 1]) * k;
    rgba[o + 2] += (back[j * 4 + 2] - rgba[o + 2]) * k; rgba[o + 3] += (back[j * 4 + 3] - rgba[o + 3]) * k;
    if (k > 0.5) fin[i] = backFin[j];
  }
  eng.markDirty(x0, y0, x0 + bw - 1, y0 + bh - 1);
  return seed;
}
