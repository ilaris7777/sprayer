import { makeNoise } from '../shared/noise.js';
import { makeCanvas, rowsOf, coarse, tooth, runs, seeded, range, pick, smooth, clamp, pipe, box, grille, windowFeature, crack, weather, text, HOT, TS, TM } from './kit.js';

// House end wall with render (rappaus): roughcast or smooth plaster in a
// facade colour, concrete plinth, and details writers love to use: a window,
// a downpipe, a vent grille and an electrical cabinet.
const FACADE = [[0.86, 0.82, 0.72], [0.78, 0.7, 0.55], [0.62, 0.66, 0.62], [0.8, 0.62, 0.5], [0.7, 0.72, 0.76], [0.88, 0.86, 0.82], [0.66, 0.52, 0.42]];
export const render = {
  id: 'render', name: 'Rapattu pääty', group: 'Kivi ja rappaus',
  params: { rough: 0.3, absorb: 0.35, dripMul: 0.9, heightCm: 0.35, bleed: 0.1, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x4e7d), own = seeded(seed, 0x2b7f1), { noise, fbm } = makeNoise(seed + 61);
    const c = makeCanvas(W, H, ppc), { Wc, Hc, albedo, height, hot } = c;
    const col = pick(rng, FACADE), rough = rng() < 0.6, plinth = range(rng, 22, 45), top = Hc - plinth;
    const R = rowsOf(W, ppc), big = R.fbm(noise, 0.02, 0, 0.02, 0, 4), mid = R.fbm(noise, 0.3, 50, 0.3, 0, 2), fade = R.fbm(noise, 0.03, 90, 0.012, 0, 3);
    const sand = tooth(seed + 1, ppc, 0.16), grit = tooth(seed + 2, ppc, 0.34), pebble = rough && tooth(seed + 3, ppc, 0.7);
    // smooth plaster keeps the faint arcs of the float
    const arcs = rough ? null : coarse(W, H, ppc, 0.9, (x, y) => { const gx = Math.floor(x / 31), gy = Math.floor(y / 27), px = (gx + 0.3 + noise(gx * 3.7, gy * 5.1) * 0.5) * 31, py = (gy + 0.4 + noise(gx * 7.1, gy * 2.3) * 0.5) * 27; return Math.sin(Math.hypot(x - px, (y - py) * 1.2) * 1.1 + noise(x * 0.12, y * 0.12) * 5) * smooth(0.55, 0.85, noise(x * 0.06 + 7, y * 0.06)); });
    for (let y = 0; y < H; y++) {
      const yc = (y + 0.5) / ppc, B = big(yc), M = mid(yc), F = fade(yc), T = (y & TM) << TS, T2 = ((y + 233) & TM) << TS, row = y * W;
      if (yc > top) { // plinth: cast concrete, chamfered top edge, splashed foot
        const v = yc - top, edge = v < 1;
        for (let x = 0; x < W; x++) {
          const i = row + x, f = sand[T | (x & TM)], g = grit[T2 | (x & TM)], k = (0.5 + (B[x] - 0.5) * 0.08 + (M[x] - 0.5) * 0.05 + f * 0.01 + g * 0.007) * (edge ? 0.8 : v < 1.8 ? 1.1 : 1);
          c.set(i, k, k * 0.99, k * 0.97); height[i] = edge ? 0.9 : 0.5 + (M[x] - 0.5) * 0.06 + g * 0.012 + f * 0.012; if (edge) hot[i] = HOT.edge;
        }
        continue;
      }
      const under = smooth(top - 1.2, top, yc), A = arcs && arcs(yc); // the render ends in a shaded drip edge above the plinth
      for (let x = 0; x < W; x++) {
        const i = row + x, f = sand[T | (x & TM)], g = grit[T2 | (x & TM)], p = rough ? pebble[T | ((x + 140) & TM)] : 0;
        // thrown plaster: rounded crumbs with shaded pockets; smooth plaster: sand and float marks
        const lump = rough ? g * 0.6 + p * 0.5 : 0, pocket = rough && lump < -0.75 ? Math.min(1, (-0.75 - lump) * 1.2) : 0;
        const k = (1 + (B[x] - 0.5) * 0.12 + (F[x] - 0.5) * 0.09 + (rough ? lump * 0.012 + f * 0.012 - pocket * 0.09 : f * 0.007 + g * 0.004 + A[x] * 0.004)) * (1 - under * 0.12);
        const o = i * 3; albedo[o] = col[0] * k; albedo[o + 1] = col[1] * k; albedo[o + 2] = col[2] * k * (1 - (F[x] - 0.5) * 0.03);
        height[i] = 0.5 + (rough ? lump * 0.05 + f * 0.02 - pocket * 0.12 : g * 0.008 + f * 0.008 + A[x] * 0.004);
      }
    }
    // patch repairs in a slightly different shade
    for (let p = 0; p < 1 + Math.floor(rng() * 3); p++) {
      const px = rng() * Wc, py = rng() * (Hc - plinth - 40), pw = range(rng, 20, 70), ph = range(rng, 15, 50), d = range(rng, -0.08, 0.06), tilt = range(own, -0.05, 0.05);
      c.rect(px - 2, py - 2, px + pw + 2, py + ph + 2, (i, xc, yc) => {
        const X = xc + (yc - py) * tilt, w = (noise(xc * 0.13 + p * 5, yc * 0.13) - 0.5) * 7 + (noise(xc * 0.8 + p, yc * 0.8) - 0.5) * 1.2, e = Math.min(X - px, px + pw - X, yc - py, py + ph - yc) + w * 0.5 - 1;
        if (e < -0.5) return;
        if (e < 0.35) { c.mul(i, e < 0 ? 0.95 : 1.03); c.height[i] += 0.03; return; } // feathered trowel edge
        c.add(i, d * smooth(0.2, 1.6, e) + (noise(xc * 0.07, yc * 0.6 + p * 9) - 0.5) * 0.022); c.height[i] = c.height[i] * 0.55 + 0.24;
      });
    }
    // details: choose 2–4 of them, keep them apart
    const used = [], src = new Uint8Array(W * H);
    const free = (x0, x1) => used.every(([a, b]) => x1 < a - 15 || x0 > b + 15);
    const tryPlace = (w, fn) => { for (let t = 0; t < 20; t++) { const x0 = range(rng, 10, Wc - w - 10); if (free(x0, x0 + w)) { used.push([x0, x0 + w]); fn(x0); return; } } };
    const drip = (x0, x1, y, k) => c.rect(x0, y, x1, y + 0.4, (i) => { src[i] = k; });
    if (rng() < 0.75) tryPlace(range(rng, 70, 110), (x0) => {
      const w = used[used.length - 1][1] - x0, y0 = range(rng, -20, 20), h = range(rng, 90, 120);
      windowFeature(c, { x0, y0, x1: x0 + w, y1: y0 + h, frame: pick(rng, [[0.9, 0.9, 0.88], [0.25, 0.22, 0.2], [0.5, 0.15, 0.12]]), bars: rng() < 0.6 ? 1 : 0, noise });
      drip(x0 - 2, x0 + 5, y0 + h + 5.2, 255); drip(x0 + w - 5, x0 + w + 2, y0 + h + 5.2, 230); drip(x0 + 5, x0 + w - 5, y0 + h + 5.2, 90); // rain leaves the sill at its ends
    });
    if (rng() < 0.8) tryPlace(14, (x0) => { pipe(c, { x: x0 + 7, y0: -5, y1: Hc - plinth + 10, r: 5, col: pick(rng, [[0.5, 0.5, 0.52], [0.28, 0.28, 0.3], [0.55, 0.32, 0.2]]), noise }); drip(x0 + 4, x0 + 10, Hc - plinth + 10.4, 255); });
    if (rng() < 0.7) tryPlace(range(rng, 45, 70), (x0) => {
      const w = used[used.length - 1][1] - x0, y1 = Hc - plinth + range(rng, 5, plinth - 5), h = range(rng, 70, 110);
      box(c, { x0, y0: y1 - h, x1: x0 + w, y1, col: pick(rng, [[0.62, 0.64, 0.62], [0.42, 0.45, 0.43], [0.75, 0.74, 0.7]]), lockAt: [x0 + w - 6, y1 - h / 2], noise, door: true });
      text(c, '400 V', { x: x0 + 6, y: y1 - h + 8, size: 4, col: [0.15, 0.15, 0.15], noise });
      drip(x0, x0 + w, y1 + 0.4, 120);
    });
    if (rng() < 0.6) tryPlace(28, (x0) => { const y0 = range(rng, 20, 60), y1 = range(rng, 85, 95); grille(c, { x0, y0, x1: x0 + 28, y1, col: [0.55, 0.55, 0.55] }); drip(x0 + 1, x0 + 27, y1 + 0.3, 130); });
    runs(c, src, noise, { len: 34, dark: 0.55, amount: 0.62, seed: 3, skip: (i) => hot[i] !== 0 });
    for (let k = 0; k < Math.floor(rng() * 3); k++) crack(c, rng, { x: rng() * Wc, y: rng() * 60, len: range(rng, 20, 70), w: 0.18 });
    // hairlines and the damp, salty line above the plinth
    for (let k = 0, n = 1 + Math.floor(own() * 3); k < n; k++) crack(c, own, { x: own() * Wc, y: own() * 90, len: range(own, 12, 45), w: 0.07, dark: 0.78, mark: false });
    const climb = new Float32Array(W), wob = R.noise(noise, 0.45, 0, 0.45), salt = R.noise(noise, 0.09, 0, 0.3, 4);
    for (let x = 0; x < W; x++) { const xc = (x + 0.5) / ppc; climb[x] = 8 + noise(xc * 0.018, 3.3) * 14 + noise(xc * 0.07, 8.8) * 4; }
    for (let y = Math.max(0, Math.floor((top - 34) * ppc)), y1 = Math.min(H - 1, Math.floor((top - 1) * ppc - 0.5)); y <= y1; y++) {
      const yc = (y + 0.5) / ppc, WO = wob(yc), SA = salt(yc);
      for (let x = 0; x < W; x++) {
        const i = y * W + x; if (hot[i]) continue;
        const s = (top - 1 - yc) / (climb[x] + WO[x] * 2.4);
        if (s < 1) c.mul(i, 1 - 0.065 * smooth(1, 0.55, s)); else if (s < 1.14) c.add(i, 0.02 * clamp(1 - Math.abs(s - 1.06) * 14) * smooth(0.45, 0.75, SA[x]));
      }
    }
    weather(c, noise, fbm, { streaks: 0.12, grime: 0.12 });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, params: rough ? {} : { rough: 0.12, absorb: 0.25, heightCm: 0.2 }, label: rough ? 'Rapattu pääty (karkea)' : 'Rapattu pääty (sileä)' };
  },
};
