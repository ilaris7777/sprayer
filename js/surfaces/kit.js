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

// ---------- fast, band-limited fields ----------
// Band limit: no noise finer than the pixels can show. fq() is the highest useful lattice frequency (cells per
// cm) at this ppc, fa() what is left of a finer texture's strength once a pixel has averaged it.
export const fq = (f, ppc) => Math.min(f, 0.45 * ppc);
export const fa = (f, ppc) => Math.min(1, 0.45 * ppc / f);

// Value noise along pixel rows. Inside a row the lattice needs one vertical blend per cell and one lookup per
// pixel, so the numbers are those of noise(x * fx + ox, y * fy + oy), about ten times cheaper than calling it
// per pixel. `at` is where in the pixel the sample sits (0.5 = centre). Each returned function takes y in cm and
// gives a reused Float64Array of W values.
export function rowsOf(W, ppc, at = 0.5) {
  const lattice = (noise, xOf, amp) => {
    const xi = new Int32Array(W), u = new Float64Array(W);
    let lo = Infinity, hi = -Infinity;
    for (let x = 0; x < W; x++) { const v = xOf((x + at) / ppc), f = Math.floor(v), t = v - f; xi[x] = f; u[x] = t * t * (3 - 2 * t); if (f < lo) lo = f; if (f > hi) hi = f; }
    for (let x = 0; x < W; x++) xi[x] -= lo;
    const n = hi - lo + 2;
    let A = new Float64Array(n), B = new Float64Array(n), Y = NaN; const L = new Float64Array(n);
    const load = (R, yy) => { for (let k = 0; k < n; k++) R[k] = noise(lo + k, yy); };
    return (yv, out, add) => {
      const yf = Math.floor(yv), t = yv - yf, v = t * t * (3 - 2 * t);
      if (yf !== Y) { if (yf === Y + 1) { const T = A; A = B; B = T; } else load(A, yf); load(B, yf + 1); Y = yf; }
      for (let k = 0; k < n; k++) L[k] = (A[k] + (B[k] - A[k]) * v) * amp;
      if (add) for (let x = 0; x < W; x++) { const k = xi[x], a = L[k]; out[x] += a + (L[k + 1] - a) * u[x]; }
      else for (let x = 0; x < W; x++) { const k = xi[x], a = L[k]; out[x] = a + (L[k + 1] - a) * u[x]; }
    };
  };
  const make = (noise, xOf, yOf, oct) => {
    const out = new Float64Array(W), L = []; let norm = 0, last = NaN;
    for (let o = 0; o < oct; o++) norm += 0.5 ** (o + 1);
    for (let o = 0; o < oct; o++) { const m = 2 ** o; L.push(lattice(noise, (xc) => xOf(xc) * m, 0.5 ** (o + 1) / norm)); }
    const f = (yc) => {
      const yv = yOf(yc);
      if (yv !== last) { last = yv; for (let o = 0; o < oct; o++) L[o](yv * 2 ** o, out, o > 0); }
      return out;
    };
    f.row = out; // the reused row itself, for a c.all() callback whose rows are filled by its second argument
    return f;
  };
  return {
    noise: (noise, fx, ox, fy, oy = 0) => make(noise, (xc) => xc * fx + ox, (yc) => yc * fy + oy, 1),
    fbm: (noise, fx, ox, fy, oy = 0, oct = 4) => make(noise, (xc) => xc * fx + ox, (yc) => yc * fy + oy, oct),
    // any x mapping (cm -> lattice), for noise that follows bricks, boards or rotated roller passes
    map: (noise, xOf, yOf, oct = 1) => make(noise, xOf, yOf, oct),
  };
}

// A slow field (features of a few cm and up) computed once on a coarse grid and read back per row. fn may be as
// expensive as it likes: warped, ridged, distance based.
export function coarse(W, H, ppc, step, fn) {
  const gw = Math.ceil(W / ppc / step) + 2, gh = Math.ceil(H / ppc / step) + 2, G = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) G[j * gw + i] = fn(i * step, j * step);
  const xi = new Int32Array(W), u = new Float32Array(W), L = new Float32Array(gw), out = new Float32Array(W);
  for (let x = 0; x < W; x++) { const v = (x + 0.5) / ppc / step, f = Math.floor(v); xi[x] = f; u[x] = v - f; }
  return (yc) => {
    const v = Math.max(0, yc / step), f = Math.min(gh - 2, Math.floor(v)), t = v - f, a = f * gw;
    for (let k = 0; k < gw; k++) L[k] = G[a + k] + (G[a + gw + k] - G[a + k]) * t;
    for (let x = 0; x < W; x++) { const k = xi[x], p = L[k]; out[x] = p + (L[k + 1] - p) * u[x]; }
    return out;
  };
}

// Wall tooth: gaussian-filtered noise on a wrapping 512 px tile, so grain is round and soft like in a photograph
// and never per-pixel static. `cm` is the grain size, the values have unit deviation; grain finer than the
// pixels fades out instead of turning into noise. Read it with T[((y & TM) << TS) | (x & TM)].
export const TS = 9, TM = 511;
export function tooth(seed, ppc, cm) {
  const n = 1 << TS, N = n * n, rng = mulberry32((seed ^ 0x7007) >>> 0), want = cm * ppc * 0.42, sig = Math.max(0.72, want);
  let a = new Float32Array(N), b = new Float32Array(N);
  for (let i = 0; i < N; i++) a[i] = rng() - 0.5;
  const r = Math.min(24, Math.ceil(sig * 2.6)), k = new Float32Array(r + 1); let sum = 0;
  for (let i = 0; i <= r; i++) { k[i] = Math.exp(-i * i / (2 * sig * sig)); sum += i ? 2 * k[i] : k[i]; }
  for (let i = 0; i <= r; i++) k[i] /= sum;
  for (let y = 0; y < n; y++) { const o = y << TS; for (let x = 0; x < n; x++) { let s = a[o + x] * k[0]; for (let i = 1; i <= r; i++) s += (a[o + ((x + i) & TM)] + a[o + ((x - i) & TM)]) * k[i]; b[o + x] = s; } }
  a.fill(0);
  for (let i = 0; i <= r; i++) for (let y = 0; y < n; y++) { const o = y << TS, p = ((y + i) & TM) << TS, q = ((y - i) & TM) << TS, w = k[i]; if (i) for (let x = 0; x < n; x++) a[o + x] += (b[p + x] + b[q + x]) * w; else for (let x = 0; x < n; x++) a[o + x] += b[o + x] * w; }
  let v = 0; for (let i = 0; i < N; i++) v += a[i] * a[i];
  const m = Math.min(1, want / 0.72) / Math.sqrt(v / N);
  for (let i = 0; i < N; i++) a[i] *= m;
  return a;
}

// Rain wash: thin vertical tears that start at the top edge, narrow downwards and run out at different heights.
// Returns (yc) => Float32Array of 0..1 per column. Every column has its own strength and reach.
export function wash(noise, W, H, ppc, { seed = 0, reach = 0.75, density = 0.5 } = {}) {
  const Hc = H / ppc, str = new Float32Array(W), len = new Float32Array(W), out = new Float32Array(W), hi = fq(3.4, ppc), o = (seed % 97) * 1.7;
  for (let x = 0; x < W; x++) {
    const xc = (x + 0.5) / ppc, wide = smooth(1 - density, 1.02 - density * 0.3, noise(xc * 0.13 + o, 41.3)), thin = smooth(0.42, 0.9, noise(xc * 0.7 + o, 17.7)), fine = noise(xc * hi, 5.1 + o);
    str[x] = Math.max(wide * (0.3 + 0.7 * thin), 0.75 * smooth(0.72, 0.98, noise(xc * 0.42 + o, 77.7))) * (0.62 + 0.38 * fine);
    len[x] = Hc * reach * (0.18 + 0.55 * noise(xc * 0.21 + o, 23.9) + 0.55 * noise(xc * 1.1 + o, 61.1));
  }
  return (yc) => {
    for (let x = 0; x < W; x++) { const t = 1 - yc / len[x]; out[x] = t > 0 ? str[x] * t * (0.55 + 0.45 * t) : 0; }
    return out;
  };
}

export function makeCanvas(W, H, ppc) {
  const albedo = new Float32Array(W * H * 3);
  const height = new Float32Array(W * H);
  const hot = new Uint8Array(W * H);
  // visit every pixel inside a cm rectangle
  const rect = (x0, y0, x1, y1, fn) => {
    const px0 = Math.max(0, Math.floor(x0 * ppc)), px1 = Math.min(W - 1, Math.ceil(x1 * ppc));
    const py0 = Math.max(0, Math.floor(y0 * ppc)), py1 = Math.min(H - 1, Math.ceil(y1 * ppc));
    for (let y = py0; y <= py1; y++) { const yc = (y + 0.5) / ppc; for (let x = px0; x <= px1; x++) fn(y * W + x, (x + 0.5) / ppc, yc); }
  };
  // pre(yc, y) runs once before each row: the place to fill row fields
  const all = (fn, pre) => { for (let y = 0; y < H; y++) { const yc = (y + 0.5) / ppc; if (pre) pre(yc, y); for (let x = 0; x < W; x++) fn(y * W + x, (x + 0.5) / ppc, yc, x, y); } };
  const set = (i, r, g, b) => { const o = i * 3; albedo[o] = r; albedo[o + 1] = g; albedo[o + 2] = b; };
  const mix = (i, r, g, b, k) => { const o = i * 3; albedo[o] += (r - albedo[o]) * k; albedo[o + 1] += (g - albedo[o + 1]) * k; albedo[o + 2] += (b - albedo[o + 2]) * k; };
  const mul = (i, k) => { const o = i * 3; albedo[o] *= k; albedo[o + 1] *= k; albedo[o + 2] *= k; };
  const add = (i, d) => { const o = i * 3; albedo[o] += d; albedo[o + 1] += d; albedo[o + 2] += d; };
  const toBytes = () => { const out = new Uint8ClampedArray(W * H * 3); for (let k = 0; k < out.length; k++) out[k] = albedo[k] * 255; return out; };
  return { W, H, ppc, Wc: W / ppc, Hc: H / ppc, albedo, height, hot, rect, all, set, mix, mul, add, toBytes };
}

// rect() visits whole pixels, so a shape ends at the last pixel it touches: that edge in cm
const pxEnd = (c, v) => (Math.ceil(v * c.ppc) + 0.75) / c.ppc;

// Vertical round pipe (downpipe, drain) with brackets. x = centre cm.
export function pipe(c, { x, y0 = -5, y1, r = 5, col = [0.55, 0.56, 0.58], noise, shine = 0.35, bracketEvery = 120 }) {
  const px = 1 / c.ppc;
  c.rect(x - r - 1.5, y0, x + r + 3.5, y1, (i, xc, yc) => {
    const d = (xc - x) / r, e = (1 - Math.abs(d)) * r;
    if (Math.abs(d) > 1) {
      // soft contact shadow beside the pipe
      const s = Math.abs(xc - x) - r; if (xc > x) c.mul(i, 0.66 + 0.34 * smooth(-0.6, 3.5, s)); else if (s < 1.5) c.mul(i, 0.88 + 0.08 * s);
      return;
    }
    const nz = Math.sqrt(1 - d * d), lam = clamp(0.35 + 0.75 * (nz * 0.8 - d * 0.45)) * (0.72 + 0.28 * clamp(e / (2 * px)));
    const spec = Math.pow(clamp(1 - Math.abs(d + 0.35) * 4), 3) * shine;
    const n = noise ? (noise(xc * 0.8, yc * 0.15) - 0.5) * 0.08 + (noise(xc * 1.7 + 9, yc * 0.03) - 0.5) * 0.05 : 0;
    // brackets: a strap with a lit upper and a shaded lower edge
    const q = bracketEvery ? (yc - y0) % bracketEvery : 9, band = q < 3 ? (q < 0.5 ? 1.12 : q > 2.6 ? 0.52 : 0.75) : q < 4 ? 0.86 + (q - 3) * 0.14 : 1;
    c.set(i, (col[0] + n) * lam * band + spec, (col[1] + n) * lam * band + spec, (col[2] + n) * lam * band + spec);
    c.height[i] = 0.9 + nz * 0.6; c.hot[i] = HOT.pipe;
  });
}

// Rectangular box (electrical cabinet, sign plate, door) with bevelled edge. door: true adds a door seam, hinges
// and two rows of vents.
export function box(c, { x0, y0, x1, y1, col, bevel = 1.2, raise = 0.35, kind = HOT.box, lockAt = null, noise, door = false }) {
  const w = x1 - x0, h = y1 - y0, sheet = noise && tooth(Math.round(w * 97 + h * 31), c.ppc, 0.4);
  c.rect(x0, y0, x1 + 4, y1 + 4, (i, xc, yc) => {
    if (xc > x1 || yc > y1) { // soft shadow thrown down and to the right
      if (xc > x0 + 1 && yc > y0 + 1) { const d = Math.hypot(Math.max(0, xc - x1), Math.max(0, yc - y1)); c.mul(i, 0.62 + 0.38 * smooth(0, 4, d)); }
      return;
    }
    const e = Math.min(xc - x0, x1 - xc, yc - y0, y1 - yc);
    const lit = e < bevel ? (xc - x0 < bevel || yc - y0 < bevel ? 1.18 : 0.72) : 1;
    let k = lit, ht = 0.6 + raise;
    if (noise) {
      const X = i % c.W, Y = (i / c.W) | 0, u = (xc - x0) / w, v = (yc - y0) / h;
      // broad waves of the sheet, a soft sky sheen, dirt climbing from the ground
      k *= 1 + (noise(xc * 0.035 + 3, yc * 0.045) - 0.5) * 0.1 + (0.5 - v) * 0.09 + Math.exp(-(((u - 0.3 - v * 0.22) / 0.13) ** 2)) * 0.05 + sheet[((Y & TM) << TS) | (X & TM)] * 0.006;
      k *= 1 - smooth(0.7, 1, v) * (0.1 + 0.2 * noise(xc * 0.25, yc * 0.12 + 7));
      k *= 1 - Math.max(0, noise(xc * 0.6 + 5, yc * 0.015) - 0.62) * 0.35 * (1 - v);
    }
    if (door && e > 1.6) {
      const g = e - 2.2;
      if (g > -0.2 && g < 0.2) { k *= 0.4; ht -= 0.12; } else if (g >= 0.2 && g < 0.75) k *= xc - x0 < 3.1 || yc - y0 < 3.1 ? 1.1 : 0.88;
      // pressed louvres, high and low on the door
      const m = Math.min(xc - x0, x1 - xc) - w * 0.22, ly = yc - y0, low = h - ly;
      if (m > 0 && ((ly > h * 0.2 && ly < h * 0.2 + 7) || (low > 7 && low < 14))) { const s = ((ly > h * 0.5 ? low : ly - h * 0.2) % 1.75) / 1.75; k *= s < 0.32 ? 1.12 : s < 0.62 ? 0.42 : 0.96; if (m < 0.5) k = Math.max(k, 0.8); }
    }
    c.set(i, col[0] * k, col[1] * k, col[2] * k);
    c.height[i] = ht; c.hot[i] = kind;
  });
  if (door) for (const hy of [y0 + h * 0.13, y1 - h * 0.17]) c.rect(x0 + 1.4, hy, x0 + 3, hy + 6, (i, xc, yc) => { const d = (xc - x0 - 2.2) / 0.8, nz = Math.sqrt(Math.max(0, 1 - d * d)), k = (0.45 + 0.6 * nz - d * 0.2) * (Math.abs(yc - hy - 3) < 0.15 ? 0.55 : 1); c.set(i, col[0] * 0.85 * k, col[1] * 0.85 * k, col[2] * 0.85 * k); c.height[i] = 1.05 + nz * 0.15; });
  if (lockAt) {
    if (door) c.rect(lockAt[0] - 1.7, lockAt[1] - 3.4, lockAt[0] + 2.1, lockAt[1] + 3.8, (i, xc, yc) => {
      const dx = Math.abs(xc - lockAt[0]) - 1.7, dy = Math.abs(yc - lockAt[1]) - 3.4;
      if (dx > 0 || dy > 0) { if (xc > lockAt[0] - 1 && yc > lockAt[1] - 2.6) c.mul(i, 0.72); return; }
      const k = Math.min(-dx, -dy) < 0.3 ? (xc < lockAt[0] - 1.3 || yc < lockAt[1] - 3 ? 1.3 : 0.7) : 1; c.set(i, 0.42 * k, 0.43 * k, 0.44 * k); c.height[i] = 1.02;
    });
    c.rect(lockAt[0] - 1.2, lockAt[1] - 1.2, lockAt[0] + 1.2, lockAt[1] + 1.2, (i, xc, yc) => {
      const dx = xc - lockAt[0], dy = yc - lockAt[1], d = Math.hypot(dx, dy); if (d >= 1.1) return;
      const k = clamp((1.1 - d) * c.ppc + 0.3), slot = Math.abs(dx) < 0.2 && Math.abs(dy) < 0.6, v = slot ? 0.05 : 0.24 - (dx + dy) * 0.07; c.mix(i, v, v, v * 1.05, k); c.height[i] = 1.1;
    });
  }
}

// Louvred vent grille.
export function grille(c, { x0, y0, x1, y1, col = [0.5, 0.5, 0.5] }) {
  const X1 = pxEnd(c, x1), Y1 = pxEnd(c, y1);
  c.rect(x0, y0, x1 + 2.5, y1 + 2.5, (i, xc, yc) => {
    if (xc > X1 || yc > Y1) { if (xc > x0 + 1 && yc > y0 + 1) c.mul(i, 0.7 + 0.3 * smooth(0, 2.5, Math.hypot(Math.max(0, xc - x1), Math.max(0, yc - y1)))); return; }
    const e = Math.min(xc - x0, x1 - xc, yc - y0, y1 - yc);
    const s = ((yc - y0) % 2.2) / 2.2;
    const k = e < 1.2 ? (e < 0.3 ? (xc - x0 < 0.3 || yc - y0 < 0.3 ? 1.2 : 0.75) : e > 0.95 ? 0.7 : 1.05) : s < 0.55 ? 0.36 + s * 0.75 : s < 0.68 ? 1.12 : 0.95;
    c.set(i, col[0] * k, col[1] * k, col[2] * k); c.height[i] = e < 1.2 ? 0.9 : 0.4 + s * 0.6; c.hot[i] = HOT.grille;
  });
}

// Window: frame, dark glass that mirrors the sky and the roofs across the street, sill below.
export function windowFeature(c, { x0, y0, x1, y1, frame = [0.86, 0.86, 0.84], bars = 1, noise }) {
  const fw = 5, midX = (x0 + x1) / 2, w = x1 - x0, h = y1 - y0, px = 1 / c.ppc, ph = x0 * 0.37, sill = pxEnd(c, y1 + 5) - y1;
  // skyline across the street: roofs of different heights, a chimney or two, a tree
  const roof = (u) => { const k = Math.floor(u / 23 + ph), t = u / 23 + ph - k, n = (q) => (noise ? noise(q * 7.3, ph) : 0.5); const base = 0.42 + n(k) * 0.26, gable = n(k + 50) > 0.45 ? Math.abs(t - 0.5) * 0.16 : 0, chim = t > 0.62 && t < 0.72 && n(k + 90) > 0.5 ? -0.06 : 0; return base + gable + chim + (n(k + 20) > 0.66 && noise ? (noise(u * 0.12, ph + 3) - 0.62) * 0.3 + (noise(u * 0.7, ph + 5) - 0.5) * 0.035 : 0); };
  c.rect(x0 - 2, y0, x1 + 2, y1 + 9, (i, xc, yc) => {
    if (yc > y1) {
      const s = yc - y1;
      if (xc < x0 - 2 || xc > x1 + 2) return;
      if (s <= sill) { // sill: folded sheet with a lit nose and a drip edge
        const end = Math.min(xc - x0 + 2, x1 + 2 - xc), k = (s < 0.9 ? 1.14 : s < 3.6 ? 0.98 - s * 0.03 : 0.66) * (end < 0.6 ? 0.86 : 1) * (1 + (noise ? noise(xc * 0.12, s * 0.4) - 0.5 : 0) * 0.08);
        c.set(i, 0.62 * k, 0.62 * k, 0.6 * k); c.height[i] = 1.1; c.hot[i] = HOT.window;
      } else c.mul(i, 0.7 + 0.3 * smooth(5, 9, s)); // its shadow
      return;
    }
    if (xc < x0 || xc > x1) return;
    const e = Math.min(xc - x0, x1 - xc, yc - y0, y1 - yc), isBar = bars && Math.abs(xc - midX) < fw / 2;
    if (e < fw || isBar) {
      const q = isBar && e >= fw ? fw / 2 - Math.abs(xc - midX) : Math.min(e, fw - e), inner = isBar && e >= fw ? xc > midX : fw - e < e;
      const side = xc - x0 < fw || xc > midX && isBar ? 1 : 0, k = (e < 1 ? 1.1 : 1) * (q < 0.7 ? (inner ? 0.8 + side * 0.1 : 1.08) : 1) * (1 + (noise ? noise(xc * 0.9, yc * 0.12) - 0.5 : 0) * 0.05);
      c.set(i, frame[0] * k, frame[1] * k, frame[2] * k); c.height[i] = 1.0;
    } else {
      const pane = bars && xc > midX ? 1 : 0, L = pane ? midX + fw / 2 : x0 + fw, dT = yc - y0 - fw, dL = xc - L, gl = Math.min(e - fw, bars ? Math.abs(xc - midX) - fw / 2 : 99);
      // the two sashes never hang quite alike, so the mirrored street jumps a little between them
      const rip = noise ? (noise(xc * 0.09 + pane * 9, yc * 0.13) - 0.5) * 0.035 : 0, v = (yc - y0) / h + pane * 0.03 + rip, u = xc + pane * 6 + rip * 60;
      const sky = clamp((roof(u) - v) / (px * 1.6 / h + 0.004) + 0.5), haze = noise ? (noise(xc * 0.02 + 4, yc * 0.035) - 0.5) * 0.06 : 0;
      const up = 0.2 + 0.15 * v + haze + pane * 0.015, dn = 0.085 + v * 0.03 + haze * 0.5 + (noise && (u / 4.4) % 1 > 0.45 && (yc / 6.4) % 1 > 0.42 ? (noise(Math.floor(u / 4.4) * 3.1, Math.floor(yc / 6.4) * 2.7) - 0.35) * 0.045 : 0);
      const band = Math.exp(-((((xc - x0) / w - v * 0.55 - 0.18 - pane * 0.1) / 0.09) ** 2)) * 0.035;
      // the frame shades the glass on the lit side, dust gathers in the lower corners
      const sh = 1 - 0.45 * Math.max(smooth(4.5, 0, dT), smooth(3.5, 0, dL)), dust = (smooth(9, 0, y1 - fw - yc) * 0.05 + smooth(1.2, 0, gl) * 0.03) * (noise ? 0.6 + noise(xc * 0.4, yc * 0.4) * 0.8 : 1);
      const g = dn + (up - dn) * sky + band;
      c.set(i, (g * 0.9 + 0.006) * sh + dust, (g * 1.0 + 0.01) * sh + dust, (g * 1.12 + 0.016) * sh + dust * 0.9); c.height[i] = 0.25;
    }
    c.hot[i] = HOT.window;
  });
}

// Thin wandering crack downwards from (x, y): a soft-edged dark line with a lit lower lip. mark: false draws a
// hairline only for the eye, without a hotspot.
export function crack(c, rng, { x, y, len, w = 0.25, dark = 0.55, mark = true }) {
  let cx = x, cy = y, dir = Math.PI / 2 + (rng() - 0.5) * 0.8;
  const px = 1 / c.ppc;
  for (let s = 0; s < len; s += 0.4) {
    dir += (rng() - 0.5) * 0.5; dir = clamp(dir, 0.3, Math.PI - 0.3);
    const ax = cx, ay = cy;
    cx += Math.cos(dir) * 0.4; cy += Math.sin(dir) * 0.4;
    const ww = w * (1 - s / len * 0.7), hw = ww * 0.55, dx = cx - ax, dy = cy - ay, l2 = dx * dx + dy * dy;
    c.rect(Math.min(ax, cx) - ww - 0.6, cy - ww - 0.6, Math.max(ax, cx) + ww + 0.6, cy + ww + 0.6, (i, xc, yc) => {
      const d = Math.hypot(xc - cx, yc - cy);
      if (d < ww && mark) { c.height[i] = Math.min(c.height[i], 0.05); c.hot[i] = HOT.crack; }
      let t = ((xc - ax) * dx + (yc - ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (t >= 1) return; // the next step draws its own joint
      const e = Math.hypot(xc - ax - dx * t, yc - ay - dy * t), k = clamp((hw + px * 0.5 - e) / px) * Math.min(1, hw * 2 / px + 0.25);
      if (k > 0) c.mul(i, 1 - (1 - dark) * 1.25 * k);
      else if (e < hw + 0.45) c.mul(i, xc - ax - dx * t + yc - ay - dy * t > 0 ? 1.025 : 0.97);
    });
    if (rng() < 0.01 && len - s > 10) crack(c, rng, { x: cx, y: cy, len: (len - s) * 0.5, w: ww * 0.7, dark, mark });
  }
}

// Weathering: vertical rain streaks from the top, grime and splash at the bottom.
export function weather(c, noise, fbm, { streaks = 0.12, grime = 0.18, rust = null } = {}) {
  const { W, H, Hc, ppc, albedo } = c, R = rowsOf(W, ppc);
  if (rust) rustOn(c, noise, fbm, rust);
  const rain = wash(noise, W, H, ppc, { reach: 0.85 }), damp = R.fbm(noise, 0.1, 0, 0.3, 0, 3), spl = tooth(911, ppc, 0.34);
  for (let y = 0; y < H; y++) {
    const yc = (y + 0.5) / ppc, Q = rain(yc), gz = Math.max(0, (yc - Hc * 0.85) / (Hc * 0.15)), D = gz > 0 ? damp(yc) : null;
    const low = yc > Hc - 24 ? 1 - (Hc - yc) / 24 : 0, S = (y & TM) << TS;
    for (let x = 0, o = y * W * 3; x < W; x++, o += 3) {
      let d = Q[x] * streaks * 0.75;
      if (D) d += gz * gz * (0.5 + 0.8 * Math.max(0, D[x] - 0.35)) * grime;
      if (low > 0) { const t = spl[S | (x & TM)] - 2.9 + low * low * 2; if (t > 0) d += Math.min(1, t * 1.6) * grime * 0.45; }
      if (d > 0) { const l = 0.35 + (albedo[o] + albedo[o + 1] + albedo[o + 2]) * 0.4; d *= l > 1 ? 1 : l; albedo[o] -= d; albedo[o + 1] -= d * 0.97; albedo[o + 2] -= d * 0.9; } // dirt darkens a pale wall more than a dark one
    }
  }
}

// Rust on painted steel: a crisp, pitted core where the coating has gone, a lifted paint edge, an orange stain
// around it and thin tears that water has pulled down from the core.
// { thr, amount, bias(xc, yc), run = tear length in cm, skip = hotspot-free mask fn(i) }
export function rustOn(c, noise, fbm, { thr, amount, bias, run = 26, skip = null }) {
  const { W, H, ppc, albedo, height } = c;
  const field = coarse(W, H, ppc, 0.5, (x, y) => {
    const wx = (noise(x * 0.11 + 5, y * 0.11) - 0.5) * 7, wy = (noise(x * 0.11 + 60, y * 0.11 + 9) - 0.5) * 7;
    return fbm((x + wx) * 0.08 + 31, (y + wy) * 0.06, 5) - 0.5 + bias(x, y);
  });
  const rough = tooth(771, ppc, 0.22), big = tooth(772, ppc, 0.75), src = new Uint8Array(W * H);
  let any = false;
  for (let y = 0; y < H; y++) {
    const F = field((y + 0.5) / ppc), S = (y & TM) << TS, S2 = ((y + 173) & TM) << TS;
    for (let x = 0; x < W; x++) {
      const v = F[x] - thr + big[S | (x & TM)] * 0.018 + rough[S2 | ((x + 91) & TM)] * 0.012;
      if (v < -0.07) continue;
      const i = y * W + x; if (skip && skip(i)) continue;
      const stain = v > 0 ? 1 : (v + 0.07) / 0.07, core = v > 0.045 ? 1 : v > 0.02 ? (v - 0.02) / 0.025 : 0, o = i * 3, q = rough[S | ((x + 37) & TM)];
      const st = stain * stain * 0.42 * amount * (1 - core);
      albedo[o] += (0.46 - albedo[o]) * st; albedo[o + 1] += (0.26 - albedo[o + 1]) * st; albedo[o + 2] += (0.13 - albedo[o + 2]) * st;
      if (core > 0) {
        const deep = v > 0.11 ? 1 : (v - 0.02) / 0.09, k = core * Math.min(1, amount * 1.15), t = 1 + q * 0.13;
        const rr = (0.5 - deep * 0.2) * t, rg = (0.265 - deep * 0.115) * t, rb = (0.12 - deep * 0.035) * t;
        albedo[o] += (rr - albedo[o]) * k; albedo[o + 1] += (rg - albedo[o + 1]) * k; albedo[o + 2] += (rb - albedo[o + 2]) * k;
        height[i] += (-0.02 + q * 0.012) * core; src[i] = 255 * k; any = true;
      } else if (v > 0.004) height[i] += 0.02; // lifted edge of the coating
    }
  }
  if (any && run > 0) runs(c, src, noise, { len: run, col: [0.42, 0.22, 0.1], amount: 0.5 * amount, skip });
}

// What water carries down: every source pixel (0..255) feeds a tear below itself that fades over about `len` cm.
// Columns differ in strength and reach, so a wide source splits into separate tears. dark > 0 dirties instead of
// tinting towards col.
export function runs(c, src, noise, { len = 30, col = null, amount = 0.6, dark = 0, split = 1.1, skip = null, seed = 0 } = {}) {
  const { W, H, ppc, albedo } = c, S = new Float32Array(W), K = new Float32Array(W), decay = new Float32Array(W), hi = fq(2.4, ppc);
  for (let x = 0; x < W; x++) {
    const xc = (x + 0.5) / ppc, a = noise(xc * split + seed, 3.7), b = noise(xc * hi + seed, 8.1);
    K[x] = smooth(0.3, 0.8, a * 0.75 + b * 0.25); decay[x] = Math.exp(-1 / (len * ppc * (0.12 + 0.95 * noise(xc * split * 1.3 + seed, 15.2) ** 1.5)));
  }
  for (let y = 0; y < H; y++) {
    const yc = (y + 0.5) / ppc, wob = Math.round((noise(yc * 0.12 + seed, 2.2) - 0.5) * 1.6 * ppc), row = y * W;
    for (let x = 0; x < W; x++) {
      const i = row + x; let s = S[x] * decay[x]; const f = src[i] * K[x] * 0.0039; if (f > s) s = f; S[x] = s;
      if (s < 0.02) continue;
      const X = x + wob; if (X < 0 || X >= W) continue;
      const j = row + X; if (src[j] > 200 || (skip && skip(j))) continue;
      const k = s * amount, o = j * 3;
      if (col) { albedo[o] += (col[0] - albedo[o]) * k; albedo[o + 1] += (col[1] - albedo[o + 1]) * k; albedo[o + 2] += (col[2] - albedo[o + 2]) * k; }
      if (dark) { const q = 1 - k * dark; albedo[o] *= q; albedo[o + 1] *= q; albedo[o + 2] *= q; }
    }
  }
}

// Air pockets of cast concrete: small round to oval pits, most of them tiny, drawn with soft edges so that they
// stay round at every quality. Does not touch hotspots.
export function pits(c, rng, { n, r = [0.08, 0.42], depth = 0.35, dark = 0.5, y0 = 0, y1 = c.Hc, ok = null }) {
  const { W, H, ppc, Wc, albedo, height } = c;
  for (let k = 0; k < n; k++) {
    const x = rng() * Wc, y = y0 + rng() * (y1 - y0), u = rng(), rr = r[0] * (r[1] / r[0]) ** (u * u * u), a = rng() * 3.14, e = 1 + rng() * 0.7, vis = 0.3 + 0.7 * rng();
    if (ok && !ok(x, y)) continue;
    const R = Math.max(rr, 0.55 / ppc), str = Math.min(1, (rr / R) ** 2), ca = Math.cos(a), sa = Math.sin(a), pr = R * e * ppc + 1;
    const X = x * ppc, Y = y * ppc, soft = Math.max(1, R * ppc * 0.5);
    const xa = Math.max(0, Math.floor(X - pr)), xb = Math.min(W - 1, Math.ceil(X + pr)), ya = Math.max(0, Math.floor(Y - pr)), yb = Math.min(H - 1, Math.ceil(Y + pr));
    for (let yy = ya; yy <= yb; yy++) for (let xx = xa; xx <= xb; xx++) {
      const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, p = (dx * ca + dy * sa) / e, q = -dx * sa + dy * ca, cov = clamp((R * ppc - Math.sqrt(p * p + q * q)) / soft + 0.5) * str * vis;
      if (cov <= 0) continue;
      const i = yy * W + xx, o = i * 3, m = 1 - dark * cov;
      albedo[o] *= m; albedo[o + 1] *= m; albedo[o + 2] *= m; height[i] -= depth * cov;
    }
  }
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
// the strokes of a glyph as segments between its lit cells (cell units), so letters are drawn as round pen strokes
const STROKES = new Map();
function strokesOf(ch) {
  let S = STROKES.get(ch); if (S) return S;
  const g = GLYPHS[ch], on = (x, y) => x >= 0 && x < 5 && y >= 0 && y < 7 && g[y * 5 + x] === '1';
  S = [];
  for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) {
    if (!on(x, y)) continue;
    let n = 0;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) if (on(x + dx, y + dy) && !(dx && dy && (on(x + dx, y) || on(x, y + dy)))) { S.push([x + 0.5, y + 0.5, x + dx + 0.5, y + dy + 0.5]); n++; }
    if (!n) S.push([x + 0.5, y + 0.5, x + 0.5, y + 0.5]);
  }
  STROKES.set(ch, S);
  return S;
}
export function text(c, str, { x, y, size = 6, col = [0.95, 0.95, 0.92], alpha = 0.9, noise }) {
  const cw = size / 7 * 5, gap = size * 0.25, px = size / 7, aa = 1 / (c.ppc * px);
  let cx = x;
  for (const ch of String(str).toUpperCase()) {
    const g = GLYPHS[ch];
    if (g) {
      const S = strokesOf(ch);
      c.rect(cx - px * 0.4, y - px * 0.4, cx + cw + px * 0.4, y + size + px * 0.4, (i, xc, yc) => {
        const u = (xc - cx) / px, v = (yc - y) / px;
        let d = 9;
        for (const s of S) { const dx = s[2] - s[0], dy = s[3] - s[1], l = dx * dx + dy * dy, t = l ? clamp(((u - s[0]) * dx + (v - s[1]) * dy) / l) : 0, q = Math.hypot(u - s[0] - dx * t, v - s[1] - dy * t); if (q < d) d = q; }
        // soft sprayed edge, worn in patches; a stencil bridge splits the closed letters
        const k = clamp((0.52 - d) / Math.max(aa, 0.16) + 0.5); if (k <= 0) return;
        const wear = noise ? smooth(0.12, 0.42, noise(xc * 0.9, yc * 0.9) * 0.65 + noise(xc * fq(3.1, c.ppc), yc * fq(3.1, c.ppc)) * 0.35) : 1;
        c.mix(i, col[0], col[1], col[2], alpha * k * (0.25 + 0.75 * wear));
      });
      c.rect(cx, y, cx + cw, y + size, (i, xc, yc) => {
        const gx = Math.floor((xc - cx) / px), gy = Math.floor((yc - y) / px);
        if (gx < 0 || gx > 4 || gy < 0 || gy > 6 || g[gy * 5 + gx] !== '1') return;
        const lx = (xc - cx) / px - gx, ly = (yc - y) / px - gy;
        if ((ly < 0.12 && gy % 3 === 0) || lx > 0.93) return;
        if ((noise ? noise(xc * 1.5, yc * 1.5) : 0.6) < 0.28) return;
        c.hot[i] = HOT.sign;
      });
    }
    cx += cw + gap;
  }
  return cx - x;
}

export function seeded(seed, salt) { return mulberry32((seed ^ salt) >>> 0); }
