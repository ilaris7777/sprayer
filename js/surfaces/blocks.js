import { makeNoise } from '../shared/noise.js';
import { hash2 } from '../shared/random.js';
import { makeCanvas, seeded, range, pick, weather, crack, HOT } from './kit.js';

// Concrete block wall (harkko): 49 x 19 cm blocks, raw or painted, running or
// stack bond, porous faces with visible aggregate.
export const blocks = {
  id: 'blocks', name: 'Harkkomuuri', group: 'Kivi ja rappaus',
  params: { rough: 0.45, absorb: 0.5, dripMul: 0.8, heightCm: 0.9, bleed: 0.3, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0xb10c), { noise, fbm } = makeNoise(seed + 71);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const BW = range(rng, 39, 50), BH = range(rng, 19, 20), M = range(rng, 0.8, 1.3);
    const stack = rng() < 0.25, ox = rng() * BW, oy = rng() * BH;
    const paint = rng() < 0.45 ? pick(rng, [[0.82, 0.8, 0.74], [0.55, 0.58, 0.6], [0.7, 0.66, 0.56], [0.3, 0.33, 0.36]]) : null;
    c.all((i, xc, yc, x, y) => {
      const row = Math.floor((yc + oy) / BH), ly = (yc + oy) - row * BH;
      const off = stack ? 0 : (row & 1) * BW / 2;
      const bx = Math.floor((xc + ox + off) / BW), lx = (xc + ox + off) - bx * BW;
      const e = Math.min(lx, BW - M - lx, ly, BH - M - ly) + (noise(xc * 1.5, yc * 1.5) - 0.5) * 0.3;
      const fine = noise(xc * 9, yc * 9) - 0.5, agg = hash2(x, y, seed);
      if (lx > BW - M || ly > BH - M || e < 0) {
        const k = 0.52 + fine * 0.08;
        c.set(i, k, k * 0.99, k * 0.96); c.height[i] = 0.2 + fine * 0.1;
      } else {
        const t = (hash2(bx, row, seed) - 0.5) * 0.08, n = fbm(xc * 0.06 + bx, yc * 0.06, 3) - 0.5;
        let k = 0.6 + t + n * 0.1 + fine * 0.07 + (agg > 0.985 ? -0.18 : agg < 0.01 ? 0.08 : 0);
        c.set(i, k, k * 0.99, k * 0.95);
        c.height[i] = 0.75 + fine * 0.2 + (agg > 0.985 ? -0.3 : 0) - (e < 0.5 ? (0.5 - e) * 0.4 : 0);
      }
      if (paint) { const pk = 0.94 + fine * 0.08; c.mix(i, paint[0] * pk, paint[1] * pk, paint[2] * pk, 0.9); }
    });
    // broken corners and a crack following the joints
    for (let k = 0; k < 4; k++) {
      const cx = rng() * Wc, cy = rng() * Hc, r = range(rng, 1.5, 4);
      c.rect(cx - r, cy - r, cx + r, cy + r, (i, xc, yc) => { if (Math.hypot(xc - cx, yc - cy) < r) { c.mul(i, 0.75); c.height[i] = 0.25; c.hot[i] = HOT.crack; } });
    }
    if (rng() < 0.5) crack(c, rng, { x: rng() * Wc, y: rng() * 50, len: range(rng, 40, 120), w: 0.22 });
    weather(c, noise, fbm, { streaks: 0.12, grime: 0.16 });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label: paint ? 'Harkkomuuri, maalattu' : 'Harkkomuuri', params: paint ? { absorb: 0.25, rough: 0.35 } : {} };
  },
};
