// Paint and judge walls in plain Node, no browser: used by juryguard.mjs, jurytable.mjs and the unit tests.
// The paint engine, the walls and the jury are pure; only the lesson zones need Canvas 2D (js/lessons/shapes.js).
// The small OffscreenCanvas below draws just what shapes.js asks for, as a 0/255 mask with one sample per pixel.

class Matrix { constructor(a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) { Object.assign(this, { a, b, c, d, e, f }); } }

class Ctx {
  constructor(canvas) {
    this.canvas = canvas; this.m = new Matrix(); this.stack = [];
    this.lineWidth = 1; this.lineCap = 'butt'; this.lineJoin = 'miter'; this.miterLimit = 10;
    this.fillStyle = this.strokeStyle = '#000'; this.globalCompositeOperation = 'source-over'; this.imageSmoothingEnabled = true;
    this.subs = [];
  }
  setTransform(a, b, c, d, e, f) { this.m = typeof a === 'object' ? new Matrix(a.a, a.b, a.c, a.d, a.e, a.f) : new Matrix(a, b, c, d, e, f); }
  getTransform() { const { a, b, c, d, e, f } = this.m; return new Matrix(a, b, c, d, e, f); }
  translate(x, y) { const m = this.m; m.e += m.a * x + m.c * y; m.f += m.b * x + m.d * y; }
  scale(x, y) { const m = this.m; m.a *= x; m.b *= x; m.c *= y; m.d *= y; }
  save() { this.stack.push([this.getTransform(), this.lineWidth, this.lineCap, this.lineJoin, this.miterLimit, this.globalCompositeOperation]); }
  restore() { const s = this.stack.pop(); if (s) [this.m, this.lineWidth, this.lineCap, this.lineJoin, this.miterLimit, this.globalCompositeOperation] = s; }
  pt(x, y) { const m = this.m; return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; }
  beginPath() { this.subs = []; }
  moveTo(x, y) { this.subs.push({ p: [this.pt(x, y)], closed: false }); }
  lineTo(x, y) { if (!this.subs.length) return this.moveTo(x, y); this.subs[this.subs.length - 1].p.push(this.pt(x, y)); }
  closePath() { const s = this.subs[this.subs.length - 1]; if (s) s.closed = true; }
  arc(cx, cy, r, a0, a1) {
    const n = Math.max(24, Math.ceil(Math.abs(a1 - a0) * Math.sqrt(r * Math.abs(this.m.a)) * 1.5));
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (i || this.subs.length) this.lineTo(x, y); else this.moveTo(x, y); }
  }
  get v() { return this.globalCompositeOperation === 'destination-out' ? 0 : 255; }
  // non-zero winding, sampled at pixel centres
  poly(list) {
    const { width: w, height: h, a } = this.canvas, v = this.v;
    let y0 = Infinity, y1 = -Infinity;
    for (const p of list) for (const [, y] of p) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
    y0 = Math.max(0, Math.floor(y0 - 0.5)); y1 = Math.min(h - 1, Math.ceil(y1 + 0.5));
    for (let y = y0; y <= y1; y++) {
      const sy = y + 0.5, xs = [];
      for (const p of list) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, yi] = p[i], [xj, yj] = p[j];
        if ((yi > sy) !== (yj > sy)) xs.push([xi + (sy - yi) / (yj - yi) * (xj - xi), yi > yj ? 1 : -1]);
      }
      xs.sort((p, q) => p[0] - q[0]);
      let wind = 0;
      for (let k = 0; k + 1 < xs.length; k++) {
        wind += xs[k][1]; if (!wind) continue;
        const s = Math.max(0, Math.ceil(xs[k][0] - 0.5)), e = Math.min(w - 1, Math.ceil(xs[k + 1][0] - 0.5) - 1);
        if (e >= s) a.fill(v, y * w + s, y * w + e + 1);
      }
    }
  }
  disc(cx, cy, r) {
    const { width: w, height: h, a } = this.canvas, v = this.v;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) {
      const dy = y + 0.5 - cy, q = r * r - dy * dy; if (q <= 0) continue;
      const d = Math.sqrt(q), s = Math.max(0, Math.ceil(cx - d - 0.5)), e = Math.min(w - 1, Math.floor(cx + d - 0.5));
      if (e >= s) a.fill(v, y * w + s, y * w + e + 1);
    }
  }
  fill() { this.poly(this.subs.map((s) => s.p)); }
  stroke() {
    const r = this.lineWidth * Math.abs(this.m.a) / 2; if (r <= 0) return;
    for (const { p: raw, closed } of this.subs) {
      const p = raw.filter((q, i) => !i || Math.hypot(q[0] - raw[i - 1][0], q[1] - raw[i - 1][1]) > 1e-6);
      if (closed && p.length > 1 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-6) p.pop();
      if (p.length < 2) { if (p.length && this.lineCap === 'round') this.disc(p[0][0], p[0][1], r); continue; }
      const n = p.length, segs = closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        let [ax, ay] = p[i], [bx, by] = p[(i + 1) % n]; const l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l;
        if (!closed && this.lineCap === 'square') { if (i === 0) { ax -= ux * r; ay -= uy * r; } if (i === segs - 1) { bx += ux * r; by += uy * r; } }
        this.poly([[[ax - uy * r, ay + ux * r], [bx - uy * r, by + ux * r], [bx + uy * r, by - ux * r], [ax + uy * r, ay - ux * r]]]);
      }
      for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) this.join(p[(i - 1 + n) % n], p[i], p[(i + 1) % n], r);
      if (!closed && this.lineCap === 'round') { this.disc(p[0][0], p[0][1], r); this.disc(p[n - 1][0], p[n - 1][1], r); }
    }
  }
  join(a, b, c, r) {
    if (this.lineJoin === 'round') return this.disc(b[0], b[1], r);
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const u = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], v = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2], cr = u[0] * v[1] - u[1] * v[0], dot = u[0] * v[0] + u[1] * v[1];
    if (Math.abs(cr) < 1e-6) return;
    const s = cr > 0 ? -1 : 1, p1 = [b[0] - u[1] * r * s, b[1] + u[0] * r * s], p2 = [b[0] - v[1] * r * s, b[1] + v[0] * r * s]; // outer corners
    const sinHalf = Math.sqrt(Math.max(0, (1 + dot) / 2)), pts = [b, p1]; // sinHalf: sine of half the inner angle
    if (sinHalf > 0 && 1 / sinHalf <= this.miterLimit) { const mx = p1[0] + p2[0] - 2 * b[0], my = p1[1] + p2[1] - 2 * b[1], ml = Math.hypot(mx, my) || 1, d = r / sinHalf; pts.push([b[0] + mx / ml * d, b[1] + my / ml * d]); }
    pts.push(p2); this.poly([pts]);
  }
  drawImage(img, x, y, dw = img.width, dh = img.height) {
    const { width: w, height: h, a } = this.canvas, v = this.v, [x0, y0] = this.pt(x, y), [x1, y1] = this.pt(x + dw, y + dh);
    for (let py = Math.max(0, Math.round(y0)); py < Math.min(h, Math.round(y1)); py++) {
      const sy = Math.min(img.height - 1, Math.floor((py + 0.5 - y0) / (y1 - y0) * img.height)); if (sy < 0) continue;
      for (let px = Math.max(0, Math.round(x0)); px < Math.min(w, Math.round(x1)); px++) { const sx = Math.min(img.width - 1, Math.floor((px + 0.5 - x0) / (x1 - x0) * img.width)); if (sx >= 0 && img.a[sy * img.width + sx] > 127) a[py * w + px] = v; }
    }
  }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  getImageData(x, y, w, h) { const o = this.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = this.canvas.a[(y + j) * this.canvas.width + x + i]; if (v) o.data.fill(v, (j * w + i) * 4, (j * w + i) * 4 + 4); } return o; }
  putImageData(d, x, y) { for (let j = 0; j < d.height; j++) for (let i = 0; i < d.width; i++) this.canvas.a[(y + j) * this.canvas.width + x + i] = d.data[(j * d.width + i) * 4 + 3]; }
}
class NodeCanvas {
  constructor(w, h) { this.width = Math.round(w); this.height = Math.round(h); this.a = new Uint8Array(this.width * this.height); }
  getContext() { return (this.ctx ||= new Ctx(this)); }
}
if (typeof globalThis.OffscreenCanvas === 'undefined') globalThis.OffscreenCanvas = NodeCanvas;

const { SURFACE_BY_ID, bakeWall } = await import('../js/surfaces/index.js');
const { PaintEngine } = await import('../js/paint/engine.js');
const { StrokePlayer, paintNow } = await import('../js/lessons/painter.js');
const { StrokeLog } = await import('../js/judging/strokelog.js');
const { rasterize } = await import('../js/lessons/shapes.js');
const { BY_ID } = await import('../js/lessons/catalog.js');
export { PaintEngine, StrokePlayer, StrokeLog, paintNow, rasterize, BY_ID };

export const WALL = { w: 400, h: 200 };
const walls = new Map();
// a baked wall (cached): real = true gives the game's wall, otherwise an even grey one of the same material (ten times faster)
export function wallOf(id = 'buff', { ppc = 4, seed = 7, real = false, grey = 0.55 } = {}) {
  const key = `${id}:${ppc}:${seed}:${real}`; if (walls.has(key)) return walls.get(key);
  const W = WALL.w * ppc, H = WALL.h * ppc;
  let w;
  if (real) w = bakeWall(SURFACE_BY_ID[id], W, H, ppc, seed);
  else {
    const n = W * H, lit = new Uint8ClampedArray(n * 3).fill(grey * 255), height = new Float32Array(n);
    let r = 1; for (let i = 0; i < n; i++) { r = (r * 48271) % 2147483647; height[i] = 0.6 + (r / 2147483647) * 0.14; }
    w = { W, H, ppc, height, lit, hot: new Uint8Array(n), params: { ...SURFACE_BY_ID[id].params }, id, seed };
  }
  walls.set(key, w); return w;
}
export const clearWalls = () => walls.clear();

const PLAN_PPC = 3;
const plans = new Map();
export function planOf(id, word = '') {
  const key = `${id}:${word}`; if (plans.has(key)) return plans.get(key);
  const les = BY_ID[id]; if (!les) throw new Error(`no lesson ${id}`);
  const B = les.build({ word: les.track === 'style' ? word || 'SPRAY' : '' }), Z = {}, D = {};
  for (const [k, sh] of Object.entries(B.shapes)) Z[k] = rasterize(sh, B.region, PLAN_PPC);
  for (const [k, v] of Object.entries(B.data || {})) D[k] = typeof v === 'function' ? v(Z) : v;
  const p = { les, B, Z, D }; plans.set(key, p); return p;
}
// Paint a lesson's own model as one work. phases: how many (default all), wobble: the hand (0.05 = steady model), skip: phase titles or indexes.
export function paintLesson(id, { word = '', ppc = 4, real = false, wobble = 0.05, phases = 99, skip = [], seed = 1, wall, settle = 600, edit } = {}) {
  const p = planOf(id, word), { B } = p;
  const eng = new PaintEngine(wall || wallOf(B.wall || 'buff', { ppc, seed: B.seed ?? 7, real }), { seed: 99 }), log = new StrokeLog();
  if (B.prep) paintNow(eng, B.prep(p.Z, p.D), B.cans, { settle: 400 });
  B.phases.forEach((ph, k) => {
    if (k >= phases || skip.includes(k) || skip.includes(ph.title)) return;
    let S = ph.model(p.Z, p.D); if (edit) S = edit(S, k, ph) || S;
    eng.now += 30; paintNow(eng, S, B.cans, { settle, log, wobble, seed: seed + k });
  });
  return { eng, log, B, word: word || 'SPRAY' };
}
export function paintStrokes(S, cans, { ppc = 4, real = false, wall = 'buff', wobble = 0.05, seed = 1, settle = 600 } = {}) {
  const eng = new PaintEngine(wallOf(wall, { ppc, real }), { seed: 99 }), log = new StrokeLog();
  paintNow(eng, S, cans, { settle, log, wobble, seed });
  return { eng, log };
}
// a picture for the eye: PPM without any library (view with an image viewer or convert)
export function toRgb(eng) {
  const { W, H } = eng, out = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) { const a = eng.rgba[i * 4 + 3] / 255; for (let c = 0; c < 3; c++) out[i * 3 + c] = eng.wall.lit[i * 3 + c] * (1 - a) + eng.rgba[i * 4 + c] * a; }
  return out;
}
