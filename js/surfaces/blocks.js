import { makeNoise } from '../shared/noise.js';
import { hash2 } from '../shared/random.js';
import { makeCanvas, rowsOf, tooth, pits, seeded, range, pick, clamp, smooth, weather, crack, HOT, TS, TM } from './kit.js';

// Concrete block wall (harkko): 49 x 19 cm blocks, raw or painted, running or
// stack bond, porous faces with visible aggregate.
export const blocks = {
  id: 'blocks', name: 'Harkkomuuri', group: 'Kivi ja rappaus',
  params: { rough: 0.45, absorb: 0.5, dripMul: 0.8, heightCm: 0.9, bleed: 0.3, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0xb10c), { noise, fbm } = makeNoise(seed + 71);
    const c = makeCanvas(W, H, ppc), { Wc, Hc, albedo, height } = c;
    const BW = range(rng, 39, 50), BH = range(rng, 19, 20), M = range(rng, 0.8, 1.3);
    const stack = rng() < 0.25, ox = rng() * BW, oy = rng() * BH;
    const paint = rng() < 0.45 ? pick(rng, [[0.82, 0.8, 0.74], [0.55, 0.58, 0.6], [0.7, 0.66, 0.56], [0.3, 0.33, 0.36]]) : null;
    const R = rowsOf(W, ppc), jit = R.noise(noise, 1.5, 0, 1.5), smear = R.fbm(noise, 0.06, 30, 0.09, 0, 3), thin = R.fbm(noise, 0.12, 7, 0.1, 0, 3);
    const grit = tooth(seed + 1, ppc, 0.2), stone = tooth(seed + 2, ppc, 0.55), pore = tooth(seed + 3, ppc, 0.3);
    const lx = new Float32Array(W), ex = new Float32Array(W), tone = new Float32Array(W), warm = new Float32Array(W), bi = new Float32Array(W);
    let course = NaN, face = null;
    for (let y = 0; y < H; y++) {
      const yc = (y + 0.5) / ppc, row = Math.floor((yc + oy) / BH), ly = (yc + oy) - row * BH;
      if (row !== course) {
        course = row; const off = stack ? 0 : (row & 1) * BW / 2;
        for (let x = 0; x < W; x++) {
          const u = (x + 0.5) / ppc + ox + off, bx = Math.floor(u / BW), l = u - bx * BW;
          lx[x] = l; ex[x] = Math.min(l, BW - M - l); bi[x] = bx; tone[x] = (hash2(bx, row, seed) - 0.5) * 0.08; warm[x] = (hash2(bx, row + 40, seed) - 0.4) * 0.022;
        }
        face = R.map(noise, (xc) => xc * 0.06 + bi[Math.min(W - 1, Math.floor(xc * ppc))], (v) => v * 0.06, 3);
      }
      const J = jit(yc), F = face(yc), Sm = smear(yc), Th = paint ? thin(yc) : null, T = (y & TM) << TS, T2 = ((y + 190) & TM) << TS, ey = Math.min(ly, BH - M - ly), row0 = y * W;
      for (let x = 0; x < W; x++) {
        const i = row0 + x, o = i * 3, e = Math.min(ex[x], ey) + (J[x] - 0.5) * 0.3, g = grit[T | (x & TM)], s = stone[T2 | (x & TM)];
        let k, h, w = 0;
        if (lx[x] > BW - M || ly > BH - M || e < 0) {
          // struck joint: hollow, sandy, a little paler than the blocks
          const deep = Math.min(1, Math.max(0, -e / (M * 0.5)));
          k = 0.53 + g * 0.012 - deep * 0.035; h = 0.2 + g * 0.025 - deep * 0.03; w = 0.004;
        } else {
          // open, porous face: coarse grains, small voids between them, now and then a pale or dark stone
          const p = pore[T2 | ((x + 77) & TM)], hole = p > 1.35 ? Math.min(1, (p - 1.35) * 1.5) : 0, st = s > 1.7 ? (s - 1.7) * 0.07 : s < -1.8 ? (s + 1.8) * 0.06 : 0;
          k = 0.605 + tone[x] + (F[x] - 0.5) * 0.1 + g * 0.012 + s * 0.008 + st - hole * 0.1;
          h = 0.75 + g * 0.02 + s * 0.022 - hole * 0.2; w = warm[x];
          if (e < 0.6) { h -= (0.6 - e) * 0.4; k -= (0.6 - e) * 0.05; } // worn arris
          // mortar squeezed over the arris and wiped along it
          if (e < 2.4 && Sm[x] > 0.52) { const m = Math.min(0.5, (Sm[x] - 0.52) * 3) * smooth(2.4, 0.3, e + s * 0.3); k += (0.6 - k) * m; h += m * 0.05; }
        }
        let r = k + w, gr = k * 0.99 + w * 0.4, b = k * 0.955 - w * 0.5;
        if (paint) { // roller paint: closes the small pores, wears through on the arrises
          const a = 0.92 * (1 - Math.max(0, Th[x] - 0.6) * 1.4) * (e > 0 && e < 0.35 ? 0.72 : 1), pk = 0.94 + g * 0.007 + s * 0.006 + (k - 0.6) * 0.35;
          r += (paint[0] * pk - r) * a; gr += (paint[1] * pk - gr) * a; b += (paint[2] * pk - b) * a;
        }
        albedo[o] = r; albedo[o + 1] = gr; albedo[o + 2] = b; height[i] = h;
      }
    }
    const own = seeded(seed, 0x9a11);
    pits(c, own, { n: Math.round(Wc * Hc * 0.05), r: [0.08, 0.4], depth: 0.3, dark: 0.34 });
    // broken corners: a shell-shaped scar with fresh concrete, coarse stones and a shaded lip
    for (let k = 0; k < 4; k++) {
      const cx = rng() * Wc, cy = rng() * Hc, r = range(rng, 1.5, 4), ph = own() * 20, tilt = own() * 6.28, sq = 0.62 + own() * 0.3, ca = Math.cos(tilt), sa = Math.sin(tilt);
      c.rect(cx - r, cy - r, cx + r, cy + r, (i, xc, yc) => {
        const dx = xc - cx, dy = yc - cy, d = Math.hypot(dx, dy);
        if (d < r) c.hot[i] = HOT.crack;
        const u = dx * ca + dy * sa, v = (-dx * sa + dy * ca) / sq, a = Math.atan2(v, u), e = Math.hypot(u, v);
        const lim = r * (0.78 + 0.3 * (noise(Math.cos(a) * 1.7 + ph, Math.sin(a) * 1.7) - 0.5) + 0.34 * (noise(Math.cos(a) * 5 + ph, Math.sin(a) * 5 + 9) - 0.5)), q = lim - e;
        if (q < -0.35) return;
        if (q < 0) { c.mul(i, 0.97); return; }
        const x = i % W, y = (i / W) | 0, s = stone[((y + 60) & TM) << TS | (x & TM)], g = grit[(y & TM) << TS | (x & TM)], f = clamp(q / 0.5), st = s > 0.7 ? Math.min(1, (s - 0.7) * 1.6) : 0;
        const bowl = (dx + dy) / r * 0.05, m = 0.56 + g * 0.02 + bowl + st * (noise(xc * 1.1 + ph, yc * 1.1) - 0.42) * 0.5;
        c.mix(i, m * 1.01, m * 0.985, m * 0.94, f * 0.92); c.height[i] = c.height[i] * (1 - f) + (0.25 + (1 - clamp(q / r)) * 0.2 + st * 0.12 + g * 0.02) * f;
      });
    }
    if (rng() < 0.5) crack(c, rng, { x: rng() * Wc, y: rng() * 50, len: range(rng, 40, 120), w: 0.22 });
    weather(c, noise, fbm, { streaks: 0.12, grime: 0.16 });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label: paint ? 'Harkkomuuri, maalattu' : 'Harkkomuuri', params: paint ? { absorb: 0.25, rough: 0.35 } : {} };
  },
};
