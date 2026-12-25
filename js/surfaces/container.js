import { makeNoise } from '../shared/noise.js';
import { makeCanvas, rowsOf, tooth, seeded, pick, range, clamp, smooth, text, weather, HOT, TS, TM } from './kit.js';

// Shipping container side: trapezoid corrugation, top or bottom rail, corner
// post with casting, optional door end with locking bars, fictional markings.
const COLS = [[0.62, 0.16, 0.12], [0.12, 0.3, 0.52], [0.16, 0.38, 0.26], [0.78, 0.42, 0.1], [0.48, 0.5, 0.5], [0.72, 0.7, 0.64], [0.36, 0.22, 0.16], [0.1, 0.36, 0.42]];
export const container = {
  id: 'container', name: 'Kontin kylki', group: 'Metalli',
  params: { rough: 0.05, absorb: 0.0, dripMul: 1.25, heightCm: 3.6, bleed: 0.05, metal: 1 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0xc0a7), { noise, fbm } = makeNoise(seed + 17);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const col = pick(rng, COLS), fade = range(rng, 0, 0.25);
    const pitch = range(rng, 25, 29), flat = range(rng, 0.3, 0.42), ph = rng() * pitch;
    const railTop = rng() < 0.55; // see the top rail, otherwise the bottom rail
    const railH = railTop ? range(rng, 9, 13) : range(rng, 14, 18);
    const end = rng() < 0.7 ? (rng() < 0.5 ? 'left' : 'right') : null;
    const door = end && rng() < 0.55;
    const endW = 16;
    const dents = Array.from({ length: 2 + Math.floor(rng() * 5) }, () => ({ x: rng() * Wc, y: rng() * Hc, r: range(rng, 8, 30), d: range(rng, 0.1, 0.35) }));
    const base = col.map((v) => v + (0.62 - v) * fade);
    // corrugation profile 0..1 per column: flat outer face, slopes, inner face
    const prof = new Float32Array(W), tint = new Float32Array(W), dust = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      const u = ((((x + 0.5) / ppc + ph) % pitch) + pitch) % pitch / pitch;
      prof[x] = u < flat ? 1 : u < 0.5 ? 1 - (u - flat) / (0.5 - flat) : u < 0.5 + flat ? 0 : (u - 0.5 - flat) / (0.5 - flat);
      const slope = u >= flat && u < 0.5 ? -1 : u >= 0.5 + flat ? 1 : 0;
      // the outer faces chalk in the sun and are rubbed by straps, dirt stays in the hollows
      tint[x] = slope * 0.04 + (prof[x] - 0.5) * 0.045; dust[x] = prof[x] < 0.05 ? 1 : 0;
    }
    const R = rowsOf(W, ppc), cloud = R.fbm(noise, 0.04, 0, 0.04, 0, 3), chalk = R.fbm(noise, 0.22, 60, 0.035, 0, 3), peel = tooth(seed + 1, ppc, 0.32), sand = tooth(seed + 2, ppc, 0.14);
    for (let y = 0; y < H; y++) {
      const yc = (y + 0.5) / ppc, N = cloud(yc), K = chalk(yc), T = (y & TM) << TS, near = dents.filter((D) => Math.abs(yc - D.y) * 1.4 < D.r), row = y * W;
      for (let x = 0; x < W; x++) {
        let h = 0.25 + prof[x] * 0.7;
        if (near.length) { const xc = (x + 0.5) / ppc; for (const D of near) { const q = Math.hypot(xc - D.x, (yc - D.y) * 1.4) / D.r; if (q < 1) h -= D.d * (1 - q * q); } }
        const f = peel[T | (x & TM)], g = sand[T | ((x + 99) & TM)], pale = K[x] > 0.56 ? (K[x] - 0.56) * 0.7 * (0.35 + prof[x] * 0.65) : 0;
        const k = 1 + (N[x] - 0.5) * 0.12 + f * 0.0055 + g * 0.004 + tint[x] - dust[x] * (K[x] < 0.45 ? (0.45 - K[x]) * 0.45 : 0);
        const i = row + x; c.set(i, base[0] * k + (0.68 - base[0]) * pale, base[1] * k + (0.68 - base[1]) * pale, base[2] * k + (0.67 - base[2]) * pale);
        c.height[i] = h + f * 0.0012 + g * 0.0008;
      }
    }
    // rail (square tube) along top or bottom
    const ry0 = railTop ? 0 : Hc - railH, ry1 = railTop ? railH : Hc;
    c.rect(0, ry0, Wc, ry1, (i, xc, yc) => {
      const v = (yc - ry0) / railH, edge = v < 0.12 ? 1.15 : v > 0.88 ? 0.7 : 1.03 - v * 0.06;
      const n = noise(xc * 0.3, yc * 0.3) - 0.5 + (noise(xc * 0.05, yc * 1.1 + 8) - 0.5) * 0.5 + peel[(((i / W) | 0) & TM) << TS | ((i % W) & TM)] * 0.07;
      c.set(i, base[0] * edge * (1 + n * 0.1), base[1] * edge * (1 + n * 0.1), base[2] * edge * (1 + n * 0.1));
      c.height[i] = 1.0; c.hot[i] = HOT.edge;
    });
    if (end) {
      const ex0 = end === 'left' ? 0 : Wc - endW, ex1 = ex0 + endW;
      c.rect(ex0, 0, ex1, Hc, (i, xc, yc) => {
        const v = (xc - ex0) / endW, k = (v < 0.1 || v > 0.9 ? 0.78 : 1.06) * (1 + (noise(xc * 0.35, yc * 0.04 + 3) - 0.5) * 0.12 + peel[(((i / W) | 0) & TM) << TS | ((i % W) & TM)] * 0.007);
        c.set(i, base[0] * k * 0.92, base[1] * k * 0.92, base[2] * k * 0.92); c.height[i] = 1.05; c.hot[i] = HOT.edge;
      });
      // corner casting with oval hole at the rail
      const cy = railTop ? railH / 2 + 2 : Hc - railH / 2 - 2, cx = (ex0 + ex1) / 2;
      c.rect(ex0, cy - 9, ex1, cy + 9, (i, xc, yc) => {
        const d = Math.hypot((xc - cx) / 4, (yc - cy) / 6);
        const e = Math.min(xc - ex0, ex1 - xc, yc - cy + 9, cy + 9 - yc), q = peel[(((i / W) | 0) & TM) << TS | ((i % W) & TM)];
        const k = (e < 0.5 ? (xc - ex0 < 0.5 || yc < cy - 8.5 ? 1.35 : 0.7) : 1) * (1 + q * 0.05 + (noise(xc * 0.5, yc * 0.5) - 0.5) * 0.3) * (d < 1.12 ? (xc + yc > cx + cy ? 1.3 : 0.75) : 1);
        c.set(i, 0.22 * k, 0.2 * k, 0.19 * k); c.height[i] = 1.1; c.hot[i] = HOT.bolt;
        if (d < 1) { const z = 0.03 + (d > 0.8 ? (d - 0.8) * 0.2 : 0); c.set(i, z, z, z); c.height[i] = 0.1; }
      });
      if (door) {
        // vertical locking bars with handles next to the end post
        const dir = end === 'left' ? 1 : -1;
        for (let b = 0; b < 2; b++) {
          const bx = ex1 * (dir > 0 ? 1 : 0) + (dir > 0 ? 0 : ex0) + dir * (14 + b * 34);
          c.rect(bx - 1.6, 0, bx + 1.6 + 1.2, Hc, (i, xc) => {
            if (xc > bx + 1.6) { c.mul(i, 0.72); return; }
            const d = (xc - bx) / 1.6, nz = Math.sqrt(Math.max(0, 1 - d * d));
            const k = 0.45 + 0.6 * nz - d * 0.2;
            c.set(i, 0.5 * k, 0.5 * k, 0.48 * k); c.height[i] = 1.2 + nz * 0.3; c.hot[i] = HOT.door;
          });
          const hy = Hc * range(rng, 0.45, 0.6);
          c.rect(bx - 2, hy - 1.2, bx + 22 * dir + 2, hy + 1.2, (i, xc, yc) => {
            if ((xc - bx) * dir < -2) return;
            const v = (yc - hy) / 1.2, k = 1.12 - v * 0.3 - (v > 0.7 ? 0.25 : 0) + (noise(xc * 0.8, yc * 2) - 0.5) * 0.14; // flat forged handle, lit from above
            c.set(i, 0.42 * k, 0.42 * k, 0.4 * k); c.height[i] = 1.3; c.hot[i] = HOT.door;
          });
          for (const ky of [Hc * 0.2, Hc * 0.8]) c.rect(bx - 3.5, ky - 3, bx + 3.5, ky + 3, (i, xc, yc) => { const e = Math.min(xc - bx + 3.5, bx + 3.5 - xc, yc - ky + 3, ky + 3 - yc), k = (e < 0.4 ? (xc < bx - 3 || yc < ky - 2.5 ? 1.35 : 0.6) : 1.04 - (yc - ky) * 0.03) * (Math.hypot(Math.abs(xc - bx) - 2.5, Math.abs(yc - ky) - 2) < 0.5 ? 1.35 : 1); c.set(i, 0.3 * k, 0.3 * k, 0.29 * k); c.height[i] = 1.25; c.hot[i] = HOT.bolt; });
        }
      }
    }
    // fictional owner code + number, stencilled
    const letters = 'ABCDEGHKLMNPRSTVXZ';
    const code = Array.from({ length: 3 }, () => pick(rng, letters)).join('') + 'U';
    const num = String(Math.floor(rng() * 900000 + 100000));
    const tx = end === 'right' ? range(rng, 20, 80) : Wc - range(rng, 150, 220), ty = railTop ? railH + range(rng, 6, 20) : range(rng, 8, 30);
    const tcol = (base[0] + base[1] + base[2]) / 3 > 0.55 ? [0.12, 0.12, 0.12] : [0.93, 0.93, 0.9];
    text(c, `${code} ${num} ${Math.floor(rng() * 10)}`, { x: tx, y: ty, size: 7, col: tcol, noise });
    text(c, `${Math.floor(range(rng, 22, 45))}G1`, { x: tx, y: ty + 11, size: 5, col: tcol, noise });
    weather(c, noise, fbm, { streaks: 0.08, grime: 0.12, rust: { thr: 0.175, amount: range(rng, 0.5, 0.95), bias: (xc, yc) => (railTop ? 0 : smooth(Hc * 0.7, Hc, yc) * 0.25) + clamp(noise(xc * 0.5, yc * 0.02) - 0.6) * 0.6 } });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label: door ? 'Kontin ovipääty' : 'Kontin kylki' };
  },
};
