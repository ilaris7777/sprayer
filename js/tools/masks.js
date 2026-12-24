import { GRID } from './stencil-grid.js';

// Masks: tape, cardboard and stencils. Rasterised into the engine's mask
// buffer (browser canvas), rebuilt only when masks change.
export const MAT_ID = { tape: 1, card: 2, stencil: 3 };
let uid = 1;
export const newMaskId = () => 'm' + (uid++) + '-' + Date.now().toString(36);

const layerCanvasCache = new WeakMap();
export function layerCanvas(layer) {
  let c = layerCanvasCache.get(layer);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = layer.w; c.height = layer.h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(layer.w, layer.h);
  for (let i = 0; i < layer.cut.length; i++) { const o = i * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = layer.cut[i] ? 0 : 255; }
  ctx.putImageData(img, 0, 0);
  layerCanvasCache.set(layer, c);
  return c;
}
export function forgetLayer(layer) { layerCanvasCache.delete(layer); }

// Corners of a mask in paint px (for hit tests, handles and bboxes).
export function maskOutline(m, ppc, stencils) {
  if (m.type === 'tape') return m.pts;
  let w, h;
  if (m.type === 'card') { w = m.wCm * ppc; h = m.hCm * ppc; }
  else { const s = stencils.get(m.sid); if (!s) return []; w = s.wCm * ppc * m.scale; h = s.hCm * ppc * m.scale; }
  const c = Math.cos(m.rot), sn = Math.sin(m.rot);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [m.x + x * c - y * sn, m.y + x * sn + y * c]);
}

function bboxOf(pts, pad) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x0: Math.floor(x0 - pad), y0: Math.floor(y0 - pad), x1: Math.ceil(x1 + pad), y1: Math.ceil(y1 + pad) };
}

function drawShape(ctx, m, ppc, stencils, widthScale = 1) {
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
  if (m.type === 'tape') {
    ctx.lineWidth = m.wCm * ppc * widthScale; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    ctx.beginPath(); m.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  } else if (m.type === 'card') {
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.rot);
    if (m.torn) { ctx.beginPath(); tornCardPts(m.wCm, m.hCm, m.torn).forEach(([x, y], k) => (k ? ctx.lineTo(x * ppc, y * ppc) : ctx.moveTo(x * ppc, y * ppc))); ctx.fill(); }
    else ctx.fillRect(-m.wCm * ppc / 2, -m.hCm * ppc / 2, m.wCm * ppc, m.hCm * ppc);
    ctx.restore();
  } else {
    const s = stencils.get(m.sid); if (!s) return;
    const L = s.layers[Math.min(m.layer, s.layers.length - 1)];
    const w = s.wCm * ppc * m.scale, h = s.hCm * ppc * m.scale;
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.rot);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(layerCanvas(L), -w / 2, -h / 2, w, h); ctx.restore();
  }
}

// Torn card edge: scalloped bumps plus fine fibre jitter, always inside the card's rectangle
// (so hit tests and outlines stay rectangular). Points in cm around the card centre; torn = seed.
export const tornAmp = (wCm, hCm) => Math.min(6, Math.min(wCm, hCm) * 0.16);
export function tornCardPts(wCm, hCm, seed = 1) {
  let r = (Math.round(seed) * 2654435761 + Math.round(wCm * 7) * 97 + Math.round(hCm * 13)) >>> 0;
  const rnd = () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const amp = tornAmp(wCm, hCm), base = Math.max(3, Math.min(16, Math.min(wCm, hCm) * 0.32));
  const out = [], cs = [[-wCm / 2, -hCm / 2], [wCm / 2, -hCm / 2], [wCm / 2, hCm / 2], [-wCm / 2, hCm / 2]];
  for (let e = 0; e < 4; e++) {
    const [ax, ay] = cs[e], [bx, by] = cs[(e + 1) % 4], L = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux; // inward normal (clockwise in y-down)
    let t = 0;
    while (t < L) {
      const len = Math.min(L - t, base * (0.6 + rnd() * 0.9)), depth = amp * (0.45 + rnd() * 0.55), n = Math.max(3, Math.ceil(len / 0.5));
      for (let i = 0; i < n; i++) {
        const u = i / n, s = t + u * len, edge = Math.min(s, L - s);
        const d = Math.min(amp, (amp - depth * Math.sqrt(Math.sin(Math.PI * u))) + rnd() * 0.3 * amp * 0.25 + 0.15) * Math.min(1, edge / amp + 0.3);
        out.push([ax + ux * s + nx * d, ay + uy * s + ny * d]);
      }
      t += len;
    }
  }
  return out;
}

// Per-mask raster cache: final alpha (blur and tape bleed applied) keyed by the mask's geometry,
// so dragging one card does not re-rasterise every other mask.
const rcache = new Map();
const RC_MAX = 96;
let stencilGen = 1;
export function forgetStencilRasters() { stencilGen++; rcache.clear(); }
// Cards and stencils are cached without their position (moved in whole pixels); tape depends
// on the wall under it (joint bleed), so its key holds the points.
function maskSig(m) {
  const r = (v) => Math.round(v * 100) / 100;
  if (m.type === 'tape') return `t|${r(m.wCm)}|${m.pts.map(([x, y]) => r(x) + ',' + r(y)).join(';')}`;
  if (m.type === 'card') return `c|${r(m.rot)}|${r(m.wCm)}|${r(m.hCm)}|${r(m.liftCm || 0)}|${m.torn || 0}`;
  return `s${stencilGen}|${m.sid}|${m.layer}|${r(m.rot)}|${r(m.scale)}|${r(m.liftCm || 0)}`;
}
function rasterOne(eng, m, stencils) {
  const { W, H, ppc } = eng;
  const free = m.type !== 'tape'; // position-free: raster around (0,0), not clipped to the wall
  if (free) m = { ...m, x: 0, y: 0 };
  const height = eng.wall.height, bleed = eng.wall.params.bleed;
  const soft = m.type === 'tape' ? 0 : (m.liftCm || 0) * ppc * 0.9;
  const pad = (m.type === 'tape' ? m.wCm * ppc : 0) + soft * 2 + 2;
  const bb = bboxOf(maskOutline(m, ppc, stencils), pad);
  const x0 = free ? bb.x0 : Math.max(0, bb.x0), y0 = free ? bb.y0 : Math.max(0, bb.y0);
  const x1 = free ? bb.x1 : Math.min(W - 1, bb.x1), y1 = free ? bb.y1 : Math.min(H - 1, bb.y1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (w <= 0 || h <= 0 || w * h > 4e7) return null;
  const cv = new OffscreenCanvas(w, h);
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.translate(-x0, -y0);
  if (soft > 0.3) ctx.filter = `blur(${soft.toFixed(1)}px)`;
  drawShape(ctx, m, ppc, stencils);
  const A = ctx.getImageData(0, 0, w, h).data;
  let inner = null;
  if (m.type === 'tape' && bleed > 0) {
    const cv2 = new OffscreenCanvas(w, h); const c2 = cv2.getContext('2d', { willReadFrequently: true });
    c2.translate(-x0, -y0);
    drawShape(c2, { ...m, wCm: Math.max(0.2, m.wCm - 1.2) }, ppc, stencils);
    inner = c2.getImageData(0, 0, w, h).data;
  }
  const a8 = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    let a = A[k * 4 + 3];
    if (!a) continue;
    // paint creeps under tape along deep joints near its edges
    if (inner && inner[k * 4 + 3] < 128 && height[(y0 + y) * W + x0 + x] < 0.45) a = a * (1 - bleed);
    a8[k] = a;
  }
  return { x0, y0, x1, y1, w, h, a8 };
}
// Placed raster: cached alpha + where it sits on the wall (clipped box x0..y1, source origin sx/sy).
function rasterOf(eng, m, stencils) {
  const key = maskSig(m);
  let r = rcache.get(key);
  if (r && r.eng === eng) { rcache.delete(key); rcache.set(key, r); }
  else {
    r = rasterOne(eng, m, stencils); if (!r) return null;
    r.eng = eng; rcache.set(key, r);
    while (rcache.size > RC_MAX) rcache.delete(rcache.keys().next().value);
  }
  const ox = m.type === 'tape' ? 0 : Math.round(m.x), oy = m.type === 'tape' ? 0 : Math.round(m.y);
  const sx = r.x0 + ox, sy = r.y0 + oy;
  const x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(eng.W - 1, sx + r.w - 1), y1 = Math.min(eng.H - 1, sy + r.h - 1);
  if (x0 > x1 || y0 > y1) return null;
  return { x0, y0, x1, y1, sx, sy, w: r.w, a8: r.a8, key: key + '@' + ox + ',' + oy };
}

// Rebuild eng.mask / eng.mat from the mask list. Returns bbox per mask id and the
// changed region (null = everything). Only the area of masks that changed is cleared and redone.
export function rasterizeMasks(eng, masks, stencils, prev = null) {
  const { W, H } = eng;
  const rs = masks.map((m) => [m, rasterOf(eng, m, stencils)]);
  const boxes = new Map();
  for (const [m, r] of rs) if (r) boxes.set(m.id, { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, key: r.key });
  let reg = null;
  if (prev && prev.eng === eng) {
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    const add = (b) => { if (b.x0 < x0) x0 = b.x0; if (b.y0 < y0) y0 = b.y0; if (b.x1 > x1) x1 = b.x1; if (b.y1 > y1) y1 = b.y1; };
    const ids = Object.create(null);
    prev.boxes.forEach((b, id) => { ids[id] = 1; const nb = boxes.get(id); if (!nb || nb.key !== b.key) { add(b); if (nb) add(nb); } });
    boxes.forEach((b, id) => { if (!ids[id]) add(b); });
    const order = [...boxes.keys()].join(), porder = [...prev.boxes.keys()].join();
    if (order !== porder && porder.length && order.length) { // reordered: redo the union of all
      boxes.forEach(add); prev.boxes.forEach(add);
    }
    if (x1 < 0) return { boxes, region: { x0: 0, y0: 0, x1: -1, y1: -1 } };
    reg = { x0, y0, x1, y1 };
  }
  const R = reg || { x0: 0, y0: 0, x1: W - 1, y1: H - 1 };
  if (!reg) { eng.mask.fill(0); eng.mat.fill(0); }
  else for (let y = R.y0; y <= R.y1; y++) { eng.mask.fill(0, y * W + R.x0, y * W + R.x1 + 1); eng.mat.fill(0, y * W + R.x0, y * W + R.x1 + 1); }
  for (const [m, r] of rs) {
    if (!r) continue;
    const ax0 = Math.max(r.x0, R.x0), ay0 = Math.max(r.y0, R.y0), ax1 = Math.min(r.x1, R.x1), ay1 = Math.min(r.y1, R.y1);
    if (ax0 > ax1 || ay0 > ay1) continue;
    const id = MAT_ID[m.type], a8 = r.a8, mask = eng.mask, mat = eng.mat;
    for (let y = ay0; y <= ay1; y++) {
      let k = (y - r.sy) * r.w + ax0 - r.sx, i = y * W + ax0;
      for (let x = ax0; x <= ax1; x++, k++, i++) { const a = a8[k]; if (a > mask[i]) { mask[i] = a; mat[i] = id; } }
    }
  }
  return { boxes, region: reg };
}

export function pointInPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function distToSeg(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
export function hitMask(m, px, py, ppc, stencils) {
  if (m.type === 'tape') {
    for (let k = 1; k < m.pts.length; k++) if (distToSeg(px, py, m.pts[k - 1], m.pts[k]) <= m.wCm * ppc / 2 + 3) return true;
    return false;
  }
  return pointInPoly(px, py, maskOutline(m, ppc, stencils));
}
export { GRID };
