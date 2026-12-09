import { makeNoise } from '../shared/noise.js';
import { makeCanvas, seeded, pick, range, clamp, smooth, weather, HOT } from './kit.js';

// Retired water tower tank, painted at a permitted festival from a lift.
// A 4 m wide part of a big riveted steel cylinder: the light rolls off across
// the curve (paint follows it), welded and riveted plate seams, old faded
// coating peeling to primer and rust, rust tears from the rivets.
const COATS = [[0.66, 0.74, 0.78], [0.72, 0.73, 0.7], [0.55, 0.64, 0.6], [0.8, 0.8, 0.76], [0.58, 0.66, 0.74]];
export const tower = {
  id: 'tower', name: 'Vesitornin säiliö', group: 'Metalli',
  params: { rough: 0.08, absorb: 0.04, dripMul: 1.2, heightCm: 1.4, bleed: 0.05, metal: 1 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x70e2), { noise, fbm } = makeNoise(seed + 41);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const coat = pick(rng, COATS), age = range(rng, 0.35, 0.9);
    // cylinder: tank radius 4–6 m; the visible 4 m spans part of the curve
    const R = range(rng, 260, 360), cx = Wc / 2 + range(rng, -140, 140);
    const lightAng = -0.7; // light from the left, grazing
    const seamY = [range(rng, 25, 60)]; while (seamY[seamY.length - 1] + 150 < Hc + 150) seamY.push(seamY[seamY.length - 1] + range(rng, 140, 160));
    const plateW = range(rng, 220, 260), stagger = range(rng, 0, plateW);
    const lightMul = new Float32Array(W * H);
    const peel = range(rng, 0.4, 1) * age;
    // each plate was touched up at a different time: slightly different tone
    const plateTone = (xc, yc) => { let k = 0; for (const sy of seamY) if (yc > sy) k++; const px = Math.floor((xc - ((stagger + k * plateW / 2) % plateW) + plateW) / plateW); return 1 + (noise(px * 3.1 + k * 7.7, k * 1.3) - 0.5) * 0.12; };
    c.all((i, xc, yc, x, y) => {
      const u = clamp((xc - cx) / R, -0.95, 0.95), th = Math.asin(u);
      const lam = 0.35 + 0.72 * Math.cos(th - lightAng); // falls off across the curve
      lightMul[i] = clamp(lam, 0.45, 1.12);
      const n = fbm(xc * 0.03, yc * 0.03, 3) - 0.5, fine = noise(xc * 7, yc * 7) - 0.5;
      let r = coat[0], g = coat[1], b = coat[2];
      // chalky faded coating with vertical weather wash
      const wash = (noise(xc * 0.12, yc * 0.008) - 0.5) * 0.04;
      r += n * 0.08 + wash; g += n * 0.08 + wash; b += n * 0.07 + wash;
      // coating flakes off to red primer, then rust
      const pf = fbm(xc * 0.05 + 7, yc * 0.07, 4) + (noise(xc * 0.6, yc * 0.6) - 0.5) * 0.15;
      let h = 0.6 + fine * 0.02;
      if (pf > 0.76 - peel * 0.1) { r = 0.55; g = 0.24; b = 0.17; h = 0.5; if (pf > 0.8 - peel * 0.08) { r = 0.36 + fine * 0.1; g = 0.19; b = 0.1; h = 0.45; } }
      else if (pf > 0.74 - peel * 0.1) { h = 0.66; r *= 0.9; g *= 0.9; b *= 0.9; } // flake edge
      const pt = plateTone(xc, yc);
      c.set(i, r * pt, g * pt, b * pt); c.height[i] = h;
    });
    // horizontal plate seams: overlapping plates with a rivet row
    for (const sy of seamY) {
      c.rect(0, sy - 3, Wc, sy + 3, (i, xc, yc) => {
        const v = (yc - sy) / 3;
        if (v < 0) { c.height[i] = 0.75; } else { c.mul(i, v < 0.25 ? 0.7 : 1); c.height[i] = 0.62; }
        c.hot[i] = HOT.edge;
      });
      for (let x = 4; x < Wc; x += 7.5) {
        c.rect(x - 1.1, sy - 2.3, x + 1.1, sy - 0.1, (i, xc, yc) => {
          const d = Math.hypot(xc - x, yc - (sy - 1.2)) / 1.1; if (d > 1) return;
          const nz = Math.sqrt(1 - d * d), k = 0.6 + 0.6 * nz - (xc - x) * 0.25;
          c.set(i, coat[0] * k, coat[1] * k, coat[2] * k); c.height[i] = 0.75 + nz * 0.5; c.hot[i] = HOT.bolt;
        });
      }
    }
    // vertical plate seams, staggered per course
    for (let k = 0; k < seamY.length + 1; k++) {
      const yA = k ? seamY[k - 1] : -10, yB = seamY[k] ?? Hc + 10;
      for (let x = ((stagger + k * plateW / 2) % plateW) - plateW; x < Wc + plateW; x += plateW) {
        c.rect(x - 0.6, yA + 3, x + 0.6, yB - 3, (i) => { c.mul(i, 0.8); c.height[i] = 0.55; c.hot[i] = HOT.edge; });
      }
    }
    // rust tears running down from the rivet rows
    const tears = Array.from({ length: 10 + Math.floor(rng() * 16) }, () => ({ x: rng() * Wc, y: pick(rng, seamY), len: range(rng, 20, 110), w: range(rng, 0.6, 2.2) }));
    c.all((i, xc, yc) => {
      for (const t of tears) {
        if (yc < t.y || yc > t.y + t.len) continue;
        const dx = Math.abs(xc - t.x - Math.sin(yc * 0.05) * 0.8) / (t.w * (1 - (yc - t.y) / t.len * 0.6));
        if (dx < 1) c.mix(i, 0.42, 0.2, 0.09, (1 - dx) * 0.6 * (1 - (yc - t.y) / t.len));
      }
    });
    weather(c, noise, fbm, { streaks: 0.06, grime: 0.05, rust: { thr: 0.2, amount: 0.4 * age, bias: () => 0 } });
    void smooth;
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, lightMul, label: 'Vesitornin säiliö, luvallinen festivaali (henkilönostin)' };
  },
};
