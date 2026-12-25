// Vector shapes in cm for lesson zones, rasterised with Canvas 2D, plus
// contour tracing and hatching that turn zones into model spray strokes.
export const Sh = {
  stroke: (polys, w, cap = 'round', join = 'round') => ({ k: 'stroke', polys, w, cap, join }),
  poly: (pts) => ({ k: 'poly', pts }),
  rect: (x, y, w, h) => ({ k: 'poly', pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }),
  circle: (cx, cy, r) => ({ k: 'circle', cx, cy, r }),
  union: (...a) => ({ k: 'union', a: a.filter(Boolean) }),
  minus: (a, b) => ({ k: 'minus', a, b }),
  move: (a, dx, dy) => ({ k: 'move', a, dx, dy }),
  // scale about (cx, cy)
  scale: (a, f, cx, cy) => ({ k: 'scale', a, f, cx, cy }),
  // the solid swept when a shape shrinks toward a vanishing point (perspective 3D)
  toward: (a, vx, vy, depth, n = 24) => ({ k: 'union', a: Array.from({ length: n }, (_, i) => ({ k: 'scale', a, f: 1 - depth * (i + 1) / n, cx: vx, cy: vy })) }),
  grow: (a, g) => ({ k: 'grow', a, g }),
  // the solid swept when a shape slides by (dx, dy): 3D block
  extrude: (a, dx, dy, n = 24) => ({ k: 'union', a: Array.from({ length: n }, (_, i) => ({ k: 'move', a, dx: dx * (i + 1) / n, dy: dy * (i + 1) / n })) }),
  // band along the edge facing the light (upper left): shape minus itself shifted toward the light's opposite side
  // a stencil layer (cut cells = v) placed with its top-left corner at (x, y) cm
  grid: (layer, x, y, v = 1, cellsPerCm = 4) => ({ k: 'grid', layer, x, y, v, cpc: cellsPerCm }),
  rim: (a, d, ang = -Math.PI * 0.75) => ({ k: 'minus', a, b: { k: 'move', a, dx: -Math.cos(ang) * d, dy: -Math.sin(ang) * d } }),
};

function path(g, pts, close) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
}
function temp(g) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(g.canvas.width, g.canvas.height) : Object.assign(document.createElement('canvas'), { width: g.canvas.width, height: g.canvas.height });
  const t = c.getContext('2d'); t.setTransform(g.getTransform()); t.fillStyle = t.strokeStyle = '#fff';
  return t;
}
export function drawShape(g, s, grow = 0) {
  if (!s) return;
  switch (s.k) {
    case 'stroke': {
      const w = s.w + 2 * grow; if (w <= 0) return;
      g.lineWidth = w; g.lineCap = s.cap; g.lineJoin = s.join; g.miterLimit = 3;
      for (const p of s.polys) {
        const closed = p.length > 2 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-3;
        path(g, p, closed); g.stroke();
      }
      return;
    }
    case 'poly':
      path(g, s.pts, true); if (grow >= 0) g.fill();
      if (grow > 0) { g.lineWidth = grow * 2; g.lineJoin = 'round'; g.stroke(); }
      else if (grow < 0) { const t = temp(g); path(t, s.pts, true); t.fill(); t.globalCompositeOperation = 'destination-out'; t.lineWidth = -grow * 2; t.lineJoin = 'round'; t.stroke(); blit(g, t); }
      return;
    case 'circle': g.beginPath(); g.arc(s.cx, s.cy, Math.max(0, s.r + grow), 0, Math.PI * 2); g.fill(); return;
    case 'union': for (const a of s.a) drawShape(g, a, grow); return;
    case 'grid': {
      const img = gridImage(s.layer, s.v), w = s.layer.w / s.cpc, h = s.layer.h / s.cpc;
      g.imageSmoothingEnabled = false;
      if (grow > 0) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.drawImage(img, s.x + Math.cos(a) * grow, s.y + Math.sin(a) * grow, w, h); }
      g.drawImage(img, s.x, s.y, w, h);
      return;
    }
    case 'move': g.save(); g.translate(s.dx, s.dy); drawShape(g, s.a, grow); g.restore(); return;
    case 'scale': g.save(); g.translate(s.cx, s.cy); g.scale(s.f, s.f); g.translate(-s.cx, -s.cy); drawShape(g, s.a, grow / s.f); g.restore(); return;
    case 'grow': drawShape(g, s.a, grow + s.g); return;
    case 'minus': {
      const t = temp(g);
      drawShape(t, s.a, grow);
      t.globalCompositeOperation = 'destination-out';
      drawShape(t, s.b, 0);
      blit(g, t);
      return;
    }
  }
}
const gridCache = new WeakMap();
function gridImage(L, v) {
  let m = gridCache.get(L); if (!m) gridCache.set(L, (m = {}));
  if (m[v]) return m[v];
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(L.w, L.h) : Object.assign(document.createElement('canvas'), { width: L.w, height: L.h });
  const x = c.getContext('2d'), d = x.createImageData(L.w, L.h);
  for (let i = 0; i < L.cut.length; i++) if (L.cut[i] === v) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = d.data[i * 4 + 3] = 255; }
  x.putImageData(d, 0, 0);
  return (m[v] = c);
}
function blit(g, t) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t.canvas, 0, 0); g.restore(); }

// Raster of a shape over region {x,y,w,h} (cm) at ppc: { w, h, ppc, m: Uint8Array 0/1, n }.
export function rasterize(shape, region, ppc) {
  const w = Math.max(1, Math.round(region.w * ppc)), h = Math.max(1, Math.round(region.h * ppc));
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(ppc, 0, 0, ppc, -region.x * ppc, -region.y * ppc);
  g.fillStyle = g.strokeStyle = '#fff';
  drawShape(g, shape);
  const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  let n = 0;
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 127) { m[i] = 1; n++; }
  return { w, h, ppc, m, n, x: region.x, y: region.y };
}

// Marching squares: closed contour polylines of a raster, in cm.
const SEG = [[], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[3, 0], [2, 1]], [[0, 2]], [[3, 0]], [[3, 0]], [[0, 2]], [[0, 1], [3, 2]], [[0, 1]], [[3, 1]], [[2, 1]], [[3, 2]], []];
export function contours(R, { minLen = 6 } = {}) {
  const { w, h, m } = R;
  const v = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
  const W2 = 2 * w + 4;
  const key = (X, Y) => (Y + 2) * W2 + X + 2;
  const adj = new Map();
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const idx = v(x, y) * 8 + v(x + 1, y) * 4 + v(x + 1, y + 1) * 2 + v(x, y + 1);
    if (!idx || idx === 15) continue;
    const E = [key(2 * x + 1, 2 * y), key(2 * x + 2, 2 * y + 1), key(2 * x + 1, 2 * y + 2), key(2 * x, 2 * y + 1)];
    for (const [a, b] of SEG[idx]) link(E[a], E[b]);
  }
  const seen = new Set(), out = [];
  const pt = (k) => { const X = (k % W2) - 2, Y = Math.floor(k / W2) - 2; return [R.x + (X / 2 + 0.5) / R.ppc, R.y + (Y / 2 + 0.5) / R.ppc]; };
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = [start]; seen.add(start);
    let prev = start, cur = adj.get(start)[0];
    while (cur !== undefined && cur !== start && !seen.has(cur)) {
      loop.push(cur); seen.add(cur);
      const nb = adj.get(cur); const nx = nb[0] === prev ? nb[1] : nb[0]; prev = cur; cur = nx;
    }
    if (loop.length < minLen) continue;
    out.push(smooth(loop.map(pt), 0.6 / R.ppc * 4));
  }
  return out;
}
// decimate to ~step cm and smooth (closed)
function smooth(pts, step) {
  const d = [pts[0]];
  for (const p of pts) { const q = d[d.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= step) d.push(p); }
  const n = d.length; if (n < 4) return [...d, d[0]];
  const s = d.map((p, i) => { const a = d[(i - 1 + n) % n], b = d[(i + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  s.push(s[0]);
  return s;
}
export function polyLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }

// Horizontal fill passes over a raster, bottom to top, alternating direction.
// Returns polylines in cm. pad extends each pass past the edge (cm).
export function hatch(R, step, { pad = 0, fromTop = false } = {}) {
  const { w, h, m, ppc } = R, out = [];
  const rows = [];
  for (let yc = step / 2; yc < h / ppc; yc += step) rows.push(yc);
  if (!fromTop) rows.reverse();
  let dir = 1;
  for (const yc of rows) {
    const y = Math.min(h - 1, Math.round(yc * ppc));
    const spans = [];
    let x0 = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && m[y * w + x];
      if (on && x0 < 0) x0 = x;
      if (!on && x0 >= 0) { if (x - x0 > 1) spans.push([x0, x - 1]); x0 = -1; }
    }
    const ys = R.y + yc;
    const seq = dir > 0 ? spans : spans.slice().reverse();
    for (const [a, b] of seq) {
      const xa = R.x + a / ppc - pad, xb = R.x + b / ppc + pad;
      out.push(dir > 0 ? [[xa, ys], [xb, ys]] : [[xb, ys], [xa, ys]]);
    }
    dir = -dir;
  }
  return out;
}
// Ring of points (stars, glints) on a raster rim: picks n spread points.
export function pickPoints(R, n) {
  const pts = [];
  for (let i = 0; i < R.m.length; i++) if (R.m[i]) pts.push(i);
  if (!pts.length) return [];
  const out = [];
  for (let k = 0; k < n; k++) { const i = pts[Math.floor((k + 0.5) / n * pts.length)]; out.push([R.x + (i % R.w + 0.5) / R.ppc, R.y + (Math.floor(i / R.w) + 0.5) / R.ppc]); }
  return out;
}
