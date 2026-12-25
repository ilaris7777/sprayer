import { makeNoise } from '../shared/noise.js';
import { seeded, range, pick, ROWS } from './kit.js';

// Steel roller shutter: 7.6 cm ribs, brushed grey steel, rust and grime toward
// the bottom, smooth and non-absorbent so paint runs easily.
export const shutter = {
  id: 'shutter', name: 'Rullaovi', group: 'Metalli',
  params: { rough: 0.04, absorb: 0.0, dripMul: 1.3, heightCm: 1.2, bleed: 0.05, metal: 1 },
  generate(W, H, ppc, seed) {
    const { noise, fbm } = makeNoise(seed);
    const albedo = new Uint8ClampedArray(W * H * 3);
    const height = new Float32Array(W * H);
    const rng = seeded(seed, 0x5a77);
    const S = range(rng, 5.5, 10), Hc = H / ppc;
    const COL = [[0.5, 0.535, 0.56], [0.62, 0.64, 0.66], [0.2, 0.32, 0.5], [0.22, 0.4, 0.3], [0.55, 0.2, 0.17], [0.75, 0.72, 0.62]];
    const base = pick(rng, COL), rustAmt = range(rng, 0.3, 1.2);
    for (let y = ROWS.y0, yE = Math.min(H, ROWS.y1); y < yE; y++) { // [baker] ROWS
      const yc = y / ppc;
      const v = (yc % S) / S;
      // rib profile: rounded plateau, sharp groove at the joint
      const prof = Math.sin(Math.PI * Math.min(1, Math.max(0, (v - 0.04) / 0.92)));
      const groove = Math.exp(-(((Math.min(v, 1 - v)) / 0.03) ** 2));
      const bottom = Math.max(0, (yc - Hc * 0.55) / (Hc * 0.45));
      for (let x = 0; x < W; x++) {
        const xc = x / ppc, i = y * W + x, o = i * 3;
        const brushed = noise(xc * 0.08, yc * 6) - 0.5;
        const fine = noise(xc * 9, yc * 9) - 0.5;
        let r = base[0] + brushed * 0.07 + fine * 0.02, g = base[1] + brushed * 0.07 + fine * 0.02, b = base[2] + brushed * 0.07 + fine * 0.02;
        const grime = bottom * 0.18 + groove * 0.12 + Math.max(0, fbm(xc * 0.05, yc * 0.02, 3) - 0.5) * 0.4;
        r -= grime; g -= grime; b -= grime * 1.05;
        // rust starts in the grooves and bottom, then streaks down the ribs
        const rustN = fbm(xc * 0.07 + 13, yc * 0.12, 4);
        const streak = noise(xc * 0.9 + 7, yc * 0.035) - 0.5;
        const seedR = (rustN - 0.6) * 2.6 + bottom * 0.35 + groove * 0.35 + streak * 0.5 - (1 - v) * 0.12;
        const rust = Math.min(0.85, Math.max(0, seedR * rustAmt)) * (0.55 + 0.45 * noise(xc * 3, yc * 3));
        const dark = noise(xc * 1.5 + 3, yc * 1.5);
        r = r * (1 - rust) + (0.36 + dark * 0.12 + fine * 0.08) * rust;
        g = g * (1 - rust) + (0.22 + dark * 0.06 + fine * 0.04) * rust;
        b = b * (1 - rust) + (0.14 + dark * 0.02) * rust;
        albedo[o] = r * 255; albedo[o + 1] = g * 255; albedo[o + 2] = b * 255;
        height[i] = 0.3 + 0.6 * prof - groove * 0.25 + fine * 0.015 + rust * (fine * 0.15);
      }
    }
    return { albedo, height, label: `Rullaovi, ${Math.round(S * 10) / 10} cm lamellit` };
  },
};
