// Shared helpers for wall generators: pixel loops in cm, features that
// painters use (pipes, windows, boxes, grilles), weathering and a small
// stencil font for fictional markings. Pure and Node-testable.
import { mulberry32 } from '../shared/random.js';

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
export const range = (rng, a, b) => a + rng() * (b - a);

// Hotspot kinds: places a writer can use creatively (judged later).
export const HOT = { pipe: 1, window: 2, grille: 3, door: 4, box: 5, crack: 6, sign: 7, edge: 8, bolt: 9 };
export const HOT_NAME = { 1: 'putki', 2: 'ikkuna', 3: 'ritilä', 4: 'ovi tai lukko', 5: 'kaappi', 6: 'halkeama', 7: 'kyltti tai merkintä', 8: 'kulma tai reuna', 9: 'pultti tai niitti' };

// [baker] The rows a bake fills. Several workers make one wall in strips (bakeRows in index.js sets this), so pixel
// loops over the whole wall run from ROWS.y0 to ROWS.y1 instead of 0 to H. Random draws stay outside the pixel loops.
export const ROWS = { y0: 0, y1: Infinity };

export function makeCanvas(W, H, ppc) {
  const albedo = new Float32Array(W * H * 3);
  const height = new Float32Array(W * H);
  const hot = new Uint8Array(W * H);
  // visit every pixel inside a cm rectangle
  const rect = (x0, y0, x1, y1, fn) => {
    const px0 = Math.max(0, Math.floor(x0 * ppc)), px1 = Math.min(W - 1, Math.ceil(x1 * ppc));
    const py0 = Math.max(ROWS.y0, Math.floor(y0 * ppc)), py1 = Math.min(H - 1, ROWS.y1 - 1, Math.ceil(y1 * ppc));
    for (let y = py0; y <= py1; y++) { const yc = (y + 0.5) / ppc; for (let x = px0; x <= px1; x++) fn(y * W + x, (x + 0.5) / ppc, yc); }
  };
  const all = (fn) => { for (let y = ROWS.y0, yE = Math.min(H, ROWS.y1); y < yE; y++) { const yc = (y + 0.5) / ppc; for (let x = 0; x < W; x++) fn(y * W + x, (x + 0.5) / ppc, yc, x, y); } };
  const set = (i, r, g, b) => { const o = i * 3; albedo[o] = r; albedo[o + 1] = g; albedo[o + 2] = b; };
  const mix = (i, r, g, b, k) => { const o = i * 3; albedo[o] += (r - albedo[o]) * k; albedo[o + 1] += (g - albedo[o + 1]) * k; albedo[o + 2] += (b - albedo[o + 2]) * k; };
  const mul = (i, k) => { const o = i * 3; albedo[o] *= k; albedo[o + 1] *= k; albedo[o + 2] *= k; };
  const add = (i, d) => { const o = i * 3; albedo[o] += d; albedo[o + 1] += d; albedo[o + 2] += d; };
  const toBytes = () => { const out = new Uint8ClampedArray(W * H * 3); for (let k = ROWS.y0 * W * 3, kE = Math.min(H, ROWS.y1) * W * 3; k < kE; k++) out[k] = albedo[k] * 255; return out; };
  return { W, H, ppc, Wc: W / ppc, Hc: H / ppc, albedo, height, hot, rect, all, set, mix, mul, add, toBytes };
}

// Vertical round pipe (downpipe, drain) with brackets. x = centre cm.
export function pipe(c, { x, y0 = -5, y1, r = 5, col = [0.55, 0.56, 0.58], noise, shine = 0.35, bracketEvery = 120 }) {
  c.rect(x - r - 1.5, y0, x + r + 1.5, y1, (i, xc, yc) => {
    const d = (xc - x) / r;
    if (Math.abs(d) > 1) {
      // contact shadow beside the pipe
      const s = Math.abs(xc - x) - r; if (s < 1.5 && xc > x) c.mul(i, 0.75 + 0.17 * s);
      return;
    }
    const nz = Math.sqrt(1 - d * d), lam = clamp(0.35 + 0.75 * (nz * 0.8 - d * 0.45));
    const spec = Math.pow(clamp(1 - Math.abs(d + 0.35) * 4), 3) * shine;
    const n = noise ? (noise(xc * 0.8, yc * 0.15) - 0.5) * 0.08 : 0;
    const band = bracketEvery && ((yc - y0) % bracketEvery) < 3 ? 0.75 : 1;
    c.set(i, (col[0] + n) * lam * band + spec, (col[1] + n) * lam * band + spec, (col[2] + n) * lam * band + spec);
    c.height[i] = 0.9 + nz * 0.6; c.hot[i] = HOT.pipe;
  });
}

// Rectangular box (electrical cabinet, sign plate, door) with bevelled edge.
export function box(c, { x0, y0, x1, y1, col, bevel = 1.2, raise = 0.35, kind = HOT.box, lockAt = null, noise }) {
  c.rect(x0, y0, x1 + 1.5, y1 + 1.5, (i, xc, yc) => {
    if (xc > x1 || yc > y1) { if (xc < x1 + 1.5 && yc < y1 + 1.5 && xc > x0 + 1 && yc > y0 + 1) c.mul(i, 0.7); return; }
    const e = Math.min(xc - x0, x1 - xc, yc - y0, y1 - yc);
    const lit = e < bevel ? (xc - x0 < bevel || yc - y0 < bevel ? 1.18 : 0.72) : 1;
    const n = noise ? (noise(xc * 0.5, yc * 0.5) - 0.5) * 0.05 : 0;
    c.set(i, (col[0] + n) * lit, (col[1] + n) * lit, (col[2] + n) * lit);
    c.height[i] = 0.6 + raise; c.hot[i] = kind;
  });
  if (lockAt) c.rect(lockAt[0] - 1.2, lockAt[1] - 1.2, lockAt[0] + 1.2, lockAt[1] + 1.2, (i, xc, yc) => {
    const d = Math.hypot(xc - lockAt[0], yc - lockAt[1]); if (d < 1.1) { c.set(i, 0.2, 0.2, 0.21); c.height[i] = 1.1; }
  });
}

// Louvred vent grille.
export function grille(c, { x0, y0, x1, y1, col = [0.5, 0.5, 0.5] }) {
  c.rect(x0, y0, x1, y1, (i, xc, yc) => {
    const e = Math.min(xc - x0, x1 - xc, yc - y0, y1 - yc);
    const s = ((yc - y0) % 2.2) / 2.2;
    const k = e < 1.2 ? 1.05 : s < 0.55 ? 0.45 + s * 0.6 : 0.95;
    c.set(i, col[0] * k, col[1] * k, col[2] * k); c.height[i] = e < 1.2 ? 0.9 : 0.4 + s * 0.6; c.hot[i] = HOT.grille;
  });
}

// Window: frame, dark glass with sky reflection, sill below.
export function windowFeature(c, { x0, y0, x1, y1, frame = [0.86, 0.86, 0.84], bars = 1, noise }) {
  const fw = 5;
  c.rect(x0 - 2, y0, x1 + 2, y1 + 5, (i, xc, yc) => {
    if (yc > y1) { if (xc >= x0 - 2 && xc <= x1 + 2) { const k = yc < y1 + 1 ? 1.1 : 0.85; c.set(i, 0.62 * k, 0.62 * k, 0.6 * k); c.height[i] = 1.1; c.hot[i] = HOT.window; } return; }
    if (xc < x0 || xc > x1) return;
    const e = Math.min(xc - x0, x1 - xc, yc - y0, y1 - yc);
    const midX = (x0 + x1) / 2;
    const isBar = bars && Math.abs(xc - midX) < fw / 2;
    if (e < fw || isBar) {
      const k = e < 1 ? 1.12 : 1;
      c.set(i, frame[0] * k, frame[1] * k, frame[2] * k); c.height[i] = 1.0;
    } else {
      const v = (yc - y0) / (y1 - y0), h = (xc - x0) / (x1 - x0);
      const refl = clamp(0.5 - Math.abs((h - v * 0.6) - 0.25) * 2.4) * 0.22;
      const n = noise ? (noise(xc * 0.2, yc * 0.2) - 0.5) * 0.05 : 0;
      const shade = e < fw + 3 ? 0.7 : 1;
      c.set(i, (0.1 + refl + n) * shade, (0.13 + refl + n) * shade, (0.16 + refl * 1.1 + n) * shade); c.height[i] = 0.25;
    }
    c.hot[i] = HOT.window;
  });
}

// Thin wandering crack downwards from (x, y).
export function crack(c, rng, { x, y, len, w = 0.25, dark = 0.55 }) {
  let cx = x, cy = y, dir = Math.PI / 2 + (rng() - 0.5) * 0.8;
  for (let s = 0; s < len; s += 0.4) {
    dir += (rng() - 0.5) * 0.5; dir = clamp(dir, 0.3, Math.PI - 0.3);
    cx += Math.cos(dir) * 0.4; cy += Math.sin(dir) * 0.4;
    const ww = w * (1 - s / len * 0.7);
    c.rect(cx - ww - 0.6, cy - ww - 0.6, cx + ww + 0.6, cy + ww + 0.6, (i, xc, yc) => {
      const d = Math.hypot(xc - cx, yc - cy);
      if (d < ww) { c.mul(i, dark); c.height[i] = Math.min(c.height[i], 0.05); c.hot[i] = HOT.crack; }
      else if (d < ww + 0.6) c.mul(i, 0.93);
    });
    if (rng() < 0.01 && len - s > 10) crack(c, rng, { x: cx, y: cy, len: (len - s) * 0.5, w: ww * 0.7, dark });
  }
}

// Weathering: vertical rain streaks from the top, grime and splash at the bottom.
export function weather(c, noise, fbm, { streaks = 0.12, grime = 0.18, rust = null } = {}) {
  const { Hc } = c;
  c.all((i, xc, yc) => {
    const st = Math.max(0, noise(xc * 0.3 + 11, yc * 0.012) - 0.72) * 2.5 * Math.max(0, 1 - yc / (Hc * 0.85));
    const gz = Math.max(0, (yc - Hc * 0.85) / (Hc * 0.15));
    const gr = gz * gz * (0.5 + 0.8 * Math.max(0, fbm(xc * 0.1, yc * 0.3, 3) - 0.35));
    const d = st * streaks + gr * grime;
    if (d > 0) { const o = i * 3; c.albedo[o] -= d; c.albedo[o + 1] -= d * 0.97; c.albedo[o + 2] -= d * 0.9; }
    if (rust) {
      const rn = fbm(xc * 0.08 + 31, yc * 0.06, 4) - 0.5 + rust.bias(xc, yc);
      const rk = clamp((rn - rust.thr) * 4) * (0.55 + 0.45 * noise(xc * 3, yc * 3));
      if (rk > 0) c.mix(i, 0.38 + noise(xc * 2, yc * 2) * 0.12, 0.2 + noise(xc * 2.2, yc * 2) * 0.05, 0.1, rk * rust.amount);
    }
  });
}

// --- tiny stencil font (5x7), only for fictional markings ---
const GLYPHS = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110',
  D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110',
  K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110001100011000110001',
  N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000',
  R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100', W: '10001100011000110101101011101110001', Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
  3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010001001100', '-': '00000000000000011111000000000000000', '.': '00000000000000000000000000110001100',
};
export function text(c, str, { x, y, size = 6, col = [0.95, 0.95, 0.92], alpha = 0.9, noise }) {
  const cw = size / 7 * 5, gap = size * 0.25, px = size / 7;
  let cx = x;
  for (const ch of String(str).toUpperCase()) {
    const g = GLYPHS[ch];
    if (g) c.rect(cx, y, cx + cw, y + size, (i, xc, yc) => {
      const gx = Math.floor((xc - cx) / px), gy = Math.floor((yc - y) / px);
      if (gx < 0 || gx > 4 || gy < 0 || gy > 6 || g[gy * 5 + gx] !== '1') return;
      // stencil bridges and worn paint
      const lx = (xc - cx) / px - gx, ly = (yc - y) / px - gy;
      if ((ly < 0.12 && gy % 3 === 0) || lx > 0.93) return;
      const wear = noise ? noise(xc * 1.5, yc * 1.5) : 0.6;
      if (wear < 0.28) return;
      c.mix(i, col[0], col[1], col[2], alpha * Math.min(1, wear * 1.4)); c.hot[i] = HOT.sign;
    });
    cx += cw + gap;
  }
  return cx - x;
}

export function seeded(seed, salt) { return mulberry32((seed ^ salt) >>> 0); }
