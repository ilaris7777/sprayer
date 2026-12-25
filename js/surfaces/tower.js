import { makeNoise } from '../shared/noise.js';
import { makeCanvas, rowsOf, tooth, runs, seeded, pick, range, clamp, weather, HOT, TS, TM } from './kit.js';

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
    const c = makeCanvas(W, H, ppc), { Wc, Hc, albedo, height } = c;
    const coat = pick(rng, COATS), age = range(rng, 0.35, 0.9);
    // cylinder: tank radius 4–6 m; the visible 4 m spans part of the curve
    const R = range(rng, 260, 360), cx = Wc / 2 + range(rng, -140, 140);
    const lightAng = -0.7; // light from the left, grazing
    const seamY = [range(rng, 25, 60)]; while (seamY[seamY.length - 1] + 150 < Hc + 150) seamY.push(seamY[seamY.length - 1] + range(rng, 140, 160));
    const plateW = range(rng, 220, 260), stagger = range(rng, 0, plateW);
    const lightMul = new Float32Array(W * H);
    const peel = range(rng, 0.4, 1) * age;
    // light across the curve, one value per column
    const lam = new Float32Array(W); for (let x = 0; x < W; x++) lam[x] = clamp(0.35 + 0.72 * Math.cos(Math.asin(clamp(((x + 0.5) / ppc - cx) / R, -0.95, 0.95)) - lightAng), 0.45, 1.12);
    for (let y = 0; y < H; y++) lightMul.set(lam, y * W);
    // each plate was touched up at a different time: slightly different tone
    const plate = new Float32Array(W); let course = -1;
    const plates = (k) => { course = k; for (let x = 0; x < W; x++) { const px = Math.floor(((x + 0.5) / ppc - ((stagger + k * plateW / 2) % plateW) + plateW) / plateW); plate[x] = 1 + (noise(px * 3.1 + k * 7.7, k * 1.3) - 0.5) * 0.12; } };
    const RW = rowsOf(W, ppc), nF = RW.fbm(noise, 0.03, 0, 0.03, 0, 3), wF = RW.noise(noise, 0.12, 0, 0.008), pF = RW.fbm(noise, 0.05, 7, 0.07, 0, 4), qF = RW.noise(noise, 0.6, 0, 0.6), lF = RW.fbm(noise, 0.35, 40, 0.03, 0, 3);
    const sand = tooth(seed + 1, ppc, 0.16), peelT = tooth(seed + 2, ppc, 0.38), src = new Uint8Array(W * H);
    const t0 = 0.76 - peel * 0.1, t1 = 0.8 - peel * 0.08, rel = 0.012 + 0.012 / ppc;
    for (let y = 0; y < H; y++) {
      const yc = (y + 0.5) / ppc, N = nF(yc), WA = wF(yc), PF = pF(yc), Q = qF(yc), L = lF(yc), T = (y & TM) << TS, T2 = ((y + 187) & TM) << TS;
      let k = 0; for (const sy of seamY) if (yc > sy) k++; if (k !== course) plates(k);
      for (let x = 0; x < W; x++) {
        const i = y * W + x, f = sand[T | (x & TM)], g = peelT[T2 | (x & TM)];
        // chalky faded coating with vertical weather wash and thin grey tears
        const n = N[x] - 0.5, wash = (WA[x] - 0.5) * 0.04 + f * 0.0035 + g * 0.0045 - (L[x] > 0.6 ? (L[x] - 0.6) * 0.3 : 0);
        let r = coat[0] + n * 0.08 + wash, gr = coat[1] + n * 0.08 + wash, b = coat[2] + n * 0.07 + wash, h = 0.6 + g * 0.004 + f * 0.003;
        // the coating comes off in scales: a lifted, shaded lip, red primer under it, bare rusting steel in the middle
        const pf = PF[x] + (Q[x] - 0.5) * 0.15 + g * 0.0035;
        if (pf > t0 - 0.02) {
          const a = clamp((pf - t0) / rel), m = 1 + n * 0.5 + g * 0.045 + f * 0.03, s = clamp((pf - t1) / (rel * 2));
          if (a <= 0) { h += 0.05; const q = 1 - 0.07 * (pf - t0 + 0.02) / 0.02; r *= q; gr *= q; b *= q; }
          else {
            let pr = 0.47 * m, pg = 0.245 * m, pb = 0.19 * m;
            if (s > 0) { const d = 1 + g * 0.12 + f * 0.05; pr += (0.33 * d - pr) * s; pg += (0.185 * d - pg) * s; pb += (0.105 * d - pb) * s; src[i] = 200 * s; }
            const lip = pf < t0 + rel * 2.5 ? 0.82 : 1; // the edge of the paint shades the primer
            r += (pr * lip - r) * a; gr += (pg * lip - gr) * a; b += (pb * lip - b) * a; h -= 0.1 * a + 0.05 * s;
          }
        }
        const o = i * 3, pt = plate[x]; albedo[o] = r * pt; albedo[o + 1] = gr * pt; albedo[o + 2] = b * pt; height[i] = h;
      }
    }
    runs(c, src, noise, { len: 22, col: [0.44, 0.25, 0.13], amount: 0.42 * age + 0.1, seed: 7 });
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
        // welded butt joint: a rippled bead painted over with the plate, dirt along both sides
        c.rect(x - 0.6, yA + 3, x + 0.6, yB - 3, (i, xc, yc) => { const v = (xc - x) / 0.65, nz = Math.sqrt(Math.max(0, 1 - v * v)); c.mul(i, 0.74 + nz * 0.2 - v * 0.07 + (noise(yc * 2.2, x) - 0.5) * 0.1 * nz); c.height[i] = 0.52 + nz * 0.1; c.hot[i] = HOT.edge; });
      }
    }
    // rust tears running down from the rivet rows
    const tears = Array.from({ length: 10 + Math.floor(rng() * 16) }, () => ({ x: rng() * Wc, y: pick(rng, seamY), len: range(rng, 20, 110), w: range(rng, 0.6, 2.2) }));
    for (const t of tears) c.rect(t.x - t.w - 1, t.y, t.x + t.w + 1, t.y + t.len, (i, xc, yc) => {
      const v = (yc - t.y) / t.len; if (v < 0 || v > 1) return;
      const dx = Math.abs(xc - t.x - Math.sin(yc * 0.05) * 0.8) / (t.w * (1 - v * 0.6));
      if (dx < 1) c.mix(i, 0.42, 0.22, 0.11, (1 - dx) * 0.6 * (1 - v) * (0.55 + 0.9 * noise(xc * 2.2, yc * 0.09 + t.x)));
    });
    weather(c, noise, fbm, { streaks: 0.06, grime: 0.05, rust: { thr: 0.2, amount: 0.4 * age, bias: () => 0 } });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, lightMul, label: 'Vesitornin säiliö, luvallinen festivaali (henkilönostin)' };
  },
};
