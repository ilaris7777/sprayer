// Ready-made knife shapes for the cutting table: stamps and pattern tiles.
// Each shape is a polygon in unit space (about -1..1, y down). Pure, Node-testable.
import { mulberry32 } from '../shared/random.js';

const TAU = Math.PI * 2;
const ring = (n, r = 1, a0 = -Math.PI / 2) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
const star = (n, ri) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i / (n * 2) * TAU, r = i % 2 ? ri : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
const curve = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU));
const sgnPow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

function moon() {
  // crescent: outer circle minus a circle shifted to the right
  const d = 0.45, r2 = 0.85, x = (d * d + 1 - r2 * r2) / (2 * d), y = Math.sqrt(1 - x * x);
  const a0 = Math.atan2(y, x), b0 = Math.atan2(y, x - d), p = [];
  for (let i = 0; i <= 28; i++) { const a = a0 + (TAU - 2 * a0) * i / 28; p.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 1; i < 28; i++) { const a = -b0 - (TAU - 2 * b0) * i / 28; p.push([d + Math.cos(a) * r2, Math.sin(a) * r2]); }
  return p;
}
function splat(rng) {
  // a paint splash: lumpy blob with a few thin spikes, different every time
  const n = 56, spikes = new Set();
  const ns = 5 + Math.floor(rng() * 5);
  for (let s = 0; s < ns; s++) spikes.add(Math.floor(rng() * n));
  const ph = rng() * TAU, ph2 = rng() * TAU;
  return Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU;
    let r = 0.55 + 0.08 * Math.sin(a * 3 + ph) + 0.06 * Math.sin(a * 5 + ph2) + (rng() - 0.5) * 0.06;
    if (spikes.has(i)) r = 0.8 + rng() * 0.2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}

export const SHAPES = [
  { id: 'circle', name: 'Ympyrä', pts: () => ring(48) },
  { id: 'square', name: 'Neliö', pts: () => [[-1, -1], [1, -1], [1, 1], [-1, 1]] },
  { id: 'triangle', name: 'Kolmio', pts: () => [[0, -1], [1, 0.75], [-1, 0.75]] },
  { id: 'diamond', name: 'Salmiakki', pts: () => [[0, -1], [0.68, 0], [0, 1], [-0.68, 0]] },
  { id: 'hex', name: 'Kuusikulmio', pts: () => ring(6, 1, 0) },
  { id: 'star', name: 'Tähti', pts: () => star(5, 0.42) },
  { id: 'sparkle', name: 'Kiilto', pts: () => curve(64, (t) => [sgnPow(Math.cos(t), 2.4), sgnPow(Math.sin(t), 2.4)]) },
  { id: 'heart', name: 'Sydän', pts: () => curve(64, (t) => [Math.pow(Math.sin(t), 3) * 0.98, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 - 0.1]) },
  { id: 'drop', name: 'Pisara', pts: () => curve(56, (t) => [Math.sin(t) * Math.sin(t / 2) * 0.78, -Math.cos(t)]) },
  { id: 'leaf', name: 'Lehti', pts: () => { const p = []; for (let i = 0; i <= 24; i++) { const x = -1 + i / 12; p.push([x, -0.48 * (1 - x * x)]); } for (let i = 23; i > 0; i--) { const x = -1 + i / 12; p.push([x, 0.48 * (1 - x * x)]); } return p; } },
  { id: 'moon', name: 'Kuu', pts: moon },
  { id: 'plus', name: 'Risti', pts: () => { const t = 0.32; return [[-t, -1], [t, -1], [t, -t], [1, -t], [1, t], [t, t], [t, 1], [-t, 1], [-t, t], [-1, t], [-1, -t], [-t, -t]]; } },
  { id: 'arrow', name: 'Nuoli', pts: () => [[-1, -0.24], [0.15, -0.24], [0.15, -0.65], [1, 0], [0.15, 0.65], [0.15, 0.24], [-1, 0.24]] },
  { id: 'bolt', name: 'Salama', pts: () => [[0.3, -1], [-0.6, 0.12], [-0.05, 0.12], [-0.35, 1], [0.6, -0.2], [0.05, -0.2], [0.45, -1]] },
  { id: 'stripe', name: 'Raita', pts: () => [[-1, -0.16], [1, -0.16], [1, 0.16], [-1, 0.16]] },
  { id: 'splat', name: 'Roiske', pts: splat, random: true },
];
export const SHAPE_BY_ID = Object.fromEntries(SHAPES.map((s) => [s.id, s]));

// Shape placed on the sheet: centre (cells), size = width in cells, rotation in degrees.
export function placeShape(id, cx, cy, size, rotDeg = 0, rng = Math.random) {
  const s = SHAPE_BY_ID[id] || SHAPES[0];
  const r = size / 2, a = rotDeg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
  return s.pts(rng).map(([x, y]) => [cx + (x * c - y * sn) * r, cy + (x * sn + y * c) * r]);
}

// Shapes tiling a rectangle (cells) for textures. pattern: grid | offset | random.
// opt: { shape, size (cells), gap (× size), rot, jitter (random size and turn),
//        grad: size gradient like halftone dots: 'none' | 'v' (grows down) | 'h' (grows right) | 'r' (grows outward) }
export const GRAD_MIN = 0.15;
export function gradScale(grad, x, y, x0, y0, x1, y1) {
  if (!grad || grad === 'none') return 1;
  const cl = (v) => Math.max(0, Math.min(1, v));
  let t;
  if (grad === 'v') t = (y - y0) / Math.max(1e-6, y1 - y0);
  else if (grad === 'h') t = (x - x0) / Math.max(1e-6, x1 - x0);
  else { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; t = Math.hypot((x - cx) / Math.max(1e-6, (x1 - x0) / 2), (y - cy) / Math.max(1e-6, (y1 - y0) / 2)) / Math.SQRT2; }
  return GRAD_MIN + (1 - GRAD_MIN) * cl(t);
}
export function patternShapes(x0, y0, x1, y1, opt, seed = 1, max = 4000) {
  if (x1 < x0) [x0, x1] = [x1, x0];
  if (y1 < y0) [y0, y1] = [y1, y0];
  const rng = mulberry32(seed), out = [];
  const size = Math.max(1, opt.size), step = Math.max(size * 0.5, size * opt.gap);
  const put = (x, y) => {
    if (out.length >= max) return;
    const sc = (opt.jitter ? 0.55 + rng() * 0.8 : 1) * gradScale(opt.grad, x, y, x0, y0, x1, y1), rot = opt.rot + (opt.jitter ? Math.floor(rng() * 24) * 15 : 0);
    out.push(placeShape(opt.shape, x, y, size * sc, rot, rng));
  };
  if (opt.pattern === 'random') {
    const n = Math.min(max, Math.round((x1 - x0) * (y1 - y0) / (step * step)));
    for (let i = 0; i < n; i++) put(x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0));
  } else {
    const dy = opt.pattern === 'offset' ? step * 0.866 : step;
    let row = 0;
    for (let y = y0 + step / 2; y <= y1 + 0.01; y += dy, row++) {
      const sh = opt.pattern === 'offset' && row % 2 ? step / 2 : 0;
      for (let x = x0 + step / 2 + sh - (sh ? step : 0); x <= x1 + 0.01 + step / 2; x += step) put(x, y);
    }
  }
  return out;
}

// A cut line of fixed width (e.g. roller width): one rectangle per segment, square ends.
export function stripPolys(pts, width) {
  const hw = width / 2, out = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
    if (L < 1e-6) continue;
    const ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy * hw, ny = ux * hw;
    const Ax = ax - ux * hw, Ay = ay - uy * hw, Bx = bx + ux * hw, By = by + uy * hw;
    out.push([[Ax + nx, Ay + ny], [Bx + nx, By + ny], [Bx - nx, By - ny], [Ax - nx, Ay - ny]]);
  }
  return out;
}

// Snap the next ruler point. step = length step (cells, 0 = free), angStep in degrees (0 = free).
export function snapRulerPoint(p, pts, step, angStep) {
  if (!pts.length) return step ? [Math.round(p[0] / step) * step, Math.round(p[1] / step) * step] : p;
  const a = pts[pts.length - 1];
  const dx = p[0] - a[0], dy = p[1] - a[1];
  let L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
  if (angStep) { const s = angStep * Math.PI / 180; ang = Math.round(ang / s) * s; }
  if (step) L = Math.max(step, Math.round(L / step) * step);
  const q = [a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L];
  // land exactly on the grid when the line runs along it
  if (step) for (const i of [0, 1]) { const g = Math.round(q[i] / step) * step; if (Math.abs(g - q[i]) < 1e-6 * step + 1e-9) q[i] = g; }
  return q;
}
