import { makeNoise } from '../shared/noise.js';
import { makeCanvas, seeded, range, clamp, pick, weather, HOT } from './kit.js';
import { hash2 } from '../shared/random.js';

// Construction hoarding / fences: plywood sheets, OSB boards or a board
// fence. Raw wood is a paint-eater: it soaks paint and shows grain through.
export const wood = {
  id: 'wood', name: 'Työmaa-aita', group: 'Puu',
  params: { rough: 0.35, absorb: 0.6, dripMul: 0.7, heightCm: 0.5, bleed: 0.15, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x700d), { noise, fbm } = makeNoise(seed + 53);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const kind = pick(rng, ['ply', 'ply', 'osb', 'fence']);
    const age = range(rng, 0, 1); // fresh yellow → weathered grey
    const tint = (r, g, b) => { const grey = (r + g + b) / 3 * 0.85; return [r + (grey - r) * age * 0.8, g + (grey - g) * age * 0.8, b + (grey - b) * age * 0.6]; };
    const painted = kind !== 'fence' && rng() < 0.35 ? pick(rng, [[0.2, 0.34, 0.24], [0.24, 0.25, 0.27], [0.6, 0.6, 0.57], [0.22, 0.3, 0.42]]) : null;
    let label = 'Vaneriaita';
    if (kind === 'ply') {
      const sw = 122, sh = 244, ox = rng() * sw, oy = -rng() * 60;
      const sheets = new Map();
      c.all((i, xc, yc, x, y) => {
        const sx = Math.floor((xc - ox) / sw), sy = Math.floor((yc - oy) / sh), key = sx * 31 + sy;
        let S = sheets.get(key); if (!S) { S = { s: hash2(sx, sy, seed) * 100, t: (hash2(sx, sy, seed + 1) - 0.5) * 0.08 }; sheets.set(key, S); }
        const lx = ((xc - ox) % sw + sw) % sw, ly = ((yc - oy) % sh + sh) % sh;
        const warp = fbm(lx * 0.02 + S.s, ly * 0.004, 3) * 6;
        const ring = Math.sin((ly * 0.9 + warp * 4 + noise(lx * 0.05 + S.s, ly * 0.02) * 6)) * 0.5 + 0.5;
        const fig = noise(lx * 0.4 + S.s, ly * 0.03) - 0.5;
        let [r, g, b] = tint(0.78 + S.t, 0.62 + S.t, 0.42 + S.t);
        const k = 1 - ring * 0.12 + fig * 0.08 + (noise(xc * 12, yc * 12) - 0.5) * 0.04;
        const seam = Math.min(lx, sw - lx, ly, sh - ly) < 0.35;
        c.set(i, r * k * (seam ? 0.5 : 1), g * k * (seam ? 0.5 : 1), b * k * (seam ? 0.5 : 1));
        c.height[i] = seam ? 0 : 0.6 + fig * 0.1 + ring * 0.05;
        // screws every 30 cm along the sheet edges and the middle stud
        const ed = Math.min(lx, sw - lx);
        if (((ed > 1 && ed < 1.7) || Math.abs(lx - sw / 2) < 0.4) && (ly % 30) < 0.7) { c.mul(i, 0.55); c.height[i] = 0.9; c.hot[i] = HOT.bolt; }
      });
      // football patches
      for (let p = 0; p < 6; p++) {
        const px = rng() * Wc, py = rng() * Hc, a = range(rng, 2, 3.5), bb = a * 0.45;
        c.rect(px - a, py - bb, px + a, py + bb, (i, xc, yc) => { const d = ((xc - px) / a) ** 2 + ((yc - py) / bb) ** 2; if (d < 1) c.mul(i, d > 0.8 ? 0.8 : 1.05); });
      }
    } else if (kind === 'osb') {
      label = 'OSB-levyaita';
      const sw = 125, ox = rng() * sw;
      c.all((i, xc, yc, x, y) => {
        // overlapping wood strands at random angles
        let best = 0, tone = 0;
        for (let k = 0; k < 3; k++) {
          const cx = Math.floor(xc / 4 + k * 0.33), cy = Math.floor(yc / 3 + k * 0.5);
          const h = hash2(cx, cy, seed + k);
          if (h > best) { best = h; tone = hash2(cx + 7, cy, seed + k); }
        }
        const lx = ((xc - ox) % sw + sw) % sw;
        const streak = noise(xc * 0.6 + tone * 10, yc * 2.5) - 0.5;
        let [r, g, b] = tint(0.74, 0.58, 0.36);
        const k = 0.78 + tone * 0.35 + streak * 0.12;
        const seam = Math.min(lx, sw - lx) < 0.35;
        c.set(i, r * k * (seam ? 0.45 : 1), g * k * (seam ? 0.45 : 1), b * k * (seam ? 0.45 : 1));
        c.height[i] = seam ? 0 : 0.4 + tone * 0.4 + streak * 0.1;
      });
    } else {
      label = 'Lauta-aita';
      const bw = range(rng, 9, 14), gap = range(rng, 0.4, 1.6), rails = [range(rng, 25, 40), range(rng, 150, 170)];
      c.all((i, xc, yc) => {
        const bi = Math.floor(xc / (bw + gap)), lx = xc - bi * (bw + gap);
        if (lx > bw) { c.set(i, 0.05, 0.05, 0.04); c.height[i] = 0; return; }
        const s = hash2(bi, 3, seed) * 100, t = (hash2(bi, 5, seed) - 0.5) * 0.12;
        const ring = Math.sin(yc * 0.25 + noise(lx * 0.3 + s, yc * 0.02) * 8) * 0.5 + 0.5;
        let [r, g, b] = tint(0.7 + t, 0.55 + t, 0.38 + t);
        const edge = lx < 0.6 ? 1.1 : lx > bw - 0.6 ? 0.75 : 1;
        const k = (1 - ring * 0.1 + (noise(lx * 3 + s, yc * 0.5) - 0.5) * 0.12) * edge;
        c.set(i, r * k, g * k, b * k); c.height[i] = 0.6 + (lx / bw - 0.5) * 0.1;
        for (const ry of rails) if (Math.abs(yc - ry) < 0.6 && Math.abs(lx - bw / 2) < 0.7) { c.set(i, 0.2, 0.2, 0.2); c.hot[i] = HOT.bolt; }
        if (yc > Hc - 18) c.mul(i, 0.75 + 0.25 * ((Hc - yc) / 18)); // wet, darker foot
      });
      // knots
      for (let k = 0; k < 14; k++) {
        const kx = rng() * Wc, ky = rng() * Hc, r = range(rng, 0.8, 2.2);
        c.rect(kx - r * 2, ky - r * 2, kx + r * 2, ky + r * 2, (i, xc, yc) => { const d = Math.hypot(xc - kx, (yc - ky) * 0.7) / r; if (d < 2) c.mul(i, d < 1 ? 0.55 : 0.85 + d * 0.07); });
      }
    }
    if (painted) {
      // an old coat of paint, peeling in places
      c.all((i, xc, yc) => {
        const peel = fbm(xc * 0.09 + 5, yc * 0.07, 4) + (noise(xc * 0.8, yc * 0.8) - 0.5) * 0.08;
        if (peel < 0.3) return; // small peeled spots show the wood
        const k = 0.95 + (noise(xc * 4, yc * 4) - 0.5) * 0.08;
        c.mix(i, painted[0] * k, painted[1] * k, painted[2] * k, Math.min(0.94, (peel - 0.3) * 10));
      });
      label += ', maalattu';
    }
    // poster remnants (paper scraps) near eye level
    for (let p = 0; p < Math.floor(rng() * 4); p++) {
      const px = rng() * (Wc - 60), py = range(rng, 40, 120), pw = range(rng, 30, 60), ph = pw * 1.4;
      const pc = pick(rng, [[0.92, 0.9, 0.84], [0.95, 0.85, 0.3], [0.85, 0.3, 0.25], [0.6, 0.75, 0.9]]);
      c.rect(px, py, px + pw, py + ph, (i, xc, yc) => {
        const torn = fbm(xc * 0.08 + p * 9, yc * 0.08, 4);
        if (torn < 0.52) return;
        const k = 0.9 + (noise(xc * 2, yc * 2) - 0.5) * 0.1;
        c.set(i, pc[0] * k, pc[1] * k, pc[2] * k); c.height[i] = 0.7; c.hot[i] = HOT.sign;
      });
    }
    weather(c, noise, fbm, { streaks: 0.1, grime: 0.14 });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label, params: kind === 'fence' ? { absorb: 0.55, heightCm: 0.9 } : kind === 'osb' ? { absorb: 0.7, rough: 0.5 } : (painted ? { absorb: 0.25 } : {}) };
  },
};
