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
    ctx.fillRect(-m.wCm * ppc / 2, -m.hCm * ppc / 2, m.wCm * ppc, m.hCm * ppc); ctx.restore();
  } else {
    const s = stencils.get(m.sid); if (!s) return;
    const L = s.layers[Math.min(m.layer, s.layers.length - 1)];
    const w = s.wCm * ppc * m.scale, h = s.hCm * ppc * m.scale;
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.rot);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(layerCanvas(L), -w / 2, -h / 2, w, h); ctx.restore();
  }
}

// Rebuild eng.mask / eng.mat from the mask list. Returns bbox per mask id.
export function rasterizeMasks(eng, masks, stencils) {
  const { W, H, ppc } = eng;
  eng.mask.fill(0); eng.mat.fill(0);
  const boxes = new Map();
  const height = eng.wall.height, bleed = eng.wall.params.bleed;
  for (const m of masks) {
    const soft = m.type === 'tape' ? 0 : (m.liftCm || 0) * ppc * 0.9;
    const pad = (m.type === 'tape' ? m.wCm * ppc : 0) + soft * 2 + 2;
    const bb = bboxOf(maskOutline(m, ppc, stencils), pad);
    const x0 = Math.max(0, bb.x0), y0 = Math.max(0, bb.y0), x1 = Math.min(W - 1, bb.x1), y1 = Math.min(H - 1, bb.y1);
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (w <= 0 || h <= 0) continue;
    boxes.set(m.id, { x0, y0, x1, y1 });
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
    const id = MAT_ID[m.type];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let a = A[(y * w + x) * 4 + 3];
      if (!a) continue;
      const i = (y0 + y) * W + x0 + x;
      // paint creeps under tape along deep joints near its edges
      if (inner && inner[(y * w + x) * 4 + 3] < 128 && height[i] < 0.45) a = a * (1 - bleed);
      if (a > eng.mask[i]) { eng.mask[i] = a; eng.mat[i] = id; }
    }
  }
  return boxes;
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
