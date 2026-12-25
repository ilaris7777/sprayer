import { makeNoise } from '../shared/noise.js';
import { hash2 } from '../shared/random.js';
import { makeCanvas, rowsOf, tooth, wash, rustOn, seeded, range, pick, fq, TS, TM } from './kit.js';

// Steel roller shutter: 5.5–10 cm ribs, brushed coated steel, rust and grime toward
// the bottom, smooth and non-absorbent so paint runs easily.
export const shutter = {
  id: 'shutter', name: 'Rullaovi', group: 'Metalli',
  params: { rough: 0.04, absorb: 0.0, dripMul: 1.3, heightCm: 1.2, bleed: 0.05, metal: 1 },
  generate(W, H, ppc, seed) {
    const { noise, fbm } = makeNoise(seed), rng = seeded(seed, 0x5a77);
    const S = range(rng, 5.5, 10), Hc = H / ppc, Wc = W / ppc;
    const COL = [[0.5, 0.535, 0.56], [0.62, 0.64, 0.66], [0.2, 0.32, 0.5], [0.22, 0.4, 0.3], [0.55, 0.2, 0.17], [0.75, 0.72, 0.62]];
    const base = pick(rng, COL), rustAmt = range(rng, 0.3, 1.2);
    const c = makeCanvas(W, H, ppc), { albedo, height } = c, R = rowsOf(W, ppc, 0);
    const brush = R.noise(noise, 0.08, 0, fq(6, ppc)), brush2 = R.noise(noise, 0.35, 9, fq(3.1, ppc), 4), cloud = R.fbm(noise, 0.05, 0, 0.02, 0, 3), wear = R.fbm(noise, 0.16, 3, 0.5, 0, 3);
    const peel = tooth(seed + 3, ppc, 0.3), rain = wash(noise, W, H, ppc, { seed, reach: 0.95, density: 0.55 });
    // dents: a hand's width, pushed in by handcarts and elbows
    const own = seeded(seed, 0x1d3e7), dents = Array.from({ length: 2 + Math.floor(own() * 4) }, () => ({ x: own() * Wc, y: Hc * range(own, 0.35, 0.95), rx: range(own, 7, 22), ry: range(own, 5, 11), d: range(own, 0.05, 0.13) }));
    const profile = (yc) => { const v = (yc % S) / S; return { v, prof: Math.sin(Math.PI * Math.min(1, Math.max(0, (v - 0.04) / 0.92))), groove: Math.exp(-(((Math.min(v, 1 - v)) / 0.03) ** 2)) }; };
    for (let y = 0; y < H; y++) {
      const yc = y / ppc, rib = Math.floor(yc / S);
      // rib profile: rounded plateau, sharp groove at the joint
      const { v, prof, groove } = profile(yc);
      const bottom = Math.max(0, (yc - Hc * 0.55) / (Hc * 0.45));
      const B = brush(yc), B2 = brush2(yc), C = cloud(yc), E = wear(yc), Q = rain(yc), row = y * W, T = (y & TM) << TS;
      // each slat has its own age; dust lies on the shoulder under every joint
      const slat = 1 + (hash2(rib, 5, seed) - 0.5) * 0.05, dust = v < 0.3 ? (0.3 - v) * 0.22 : 0, lip = v > 0.86 ? (v - 0.86) * 0.7 : 0;
      const near = dents.filter((D) => Math.abs(yc - D.y) < D.ry);
      for (let x = 0; x < W; x++) {
        const f = peel[T | (x & TM)], br = (B[x] - 0.5) * 0.085 + (B2[x] - 0.5) * 0.035;
        // the raised middle of a slat is rubbed paler, dirt keeps to the joints
        const rub = E[x] > 0.55 ? (E[x] - 0.55) * prof * 0.42 : 0;
        const dirt = (1 - bottom * 0.2) * (1 - groove * 0.24) * (1 - Math.max(0, C[x] - 0.5) * 0.6) * (1 - Q[x] * 0.24 - dust * (0.5 + E[x])) * (1 + lip) * slat;
        const o = (row + x) * 3, g = f * 0.0045;
        for (let k = 0; k < 3; k++) { let p = base[k] + br + g; p += (0.78 - p) * rub; albedo[o + k] = p * dirt * (k === 2 ? 1 - bottom * 0.03 : 1); }
        height[row + x] = 0.3 + 0.6 * prof - groove * 0.25 + f * 0.0022;
      }
      for (const D of near) {
        const e = (yc - D.y) / D.ry, xa = Math.max(0, Math.round((D.x - D.rx) * ppc)), xb = Math.min(W - 1, Math.round((D.x + D.rx) * ppc));
        for (let x = xa; x <= xb; x++) { const q = (x / ppc - D.x) / D.rx, d2 = q * q + e * e; if (d2 < 1) height[row + x] -= D.d * (1 - d2) * (1 - d2); }
      }
    }
    // rust starts in the joints and at the bottom, then streaks down the ribs
    rustOn(c, noise, fbm, { thr: 0.385 - rustAmt * 0.07, amount: 0.6 + rustAmt * 0.3, run: 16 + rustAmt * 18, bias: (xc, yc) => { const p = profile(yc); return Math.max(0, (yc - Hc * 0.5) / (Hc * 0.5)) ** 1.5 * 0.15 + (p.v > 0.72 ? (p.v - 0.72) * 0.5 : p.v < 0.08 ? 0.1 : 0); } });
    // scratches: thin, mostly level, down to bare metal
    for (let k = 0, n = 5 + Math.floor(own() * 9); k < n; k++) {
      let x = own() * Wc, y = Hc * range(own, 0.2, 0.98), a = range(own, -0.25, 0.25) + (own() < 0.5 ? Math.PI : 0); const len = range(own, 4, 32), k0 = range(own, 0.12, 0.42);
      for (let s = 0; s < len; s += 0.5 / ppc) {
        a += (own() - 0.5) * 0.012; x += Math.cos(a) * 0.5 / ppc; y += Math.sin(a) * 0.5 / ppc;
        const px = Math.floor(x * ppc), py = Math.floor(y * ppc); if (px < 0 || py < 0 || px >= W || py >= H - 1) break;
        const t = k0 * 0.5 * Math.sin(Math.PI * s / len); c.mix(py * W + px, 0.74, 0.76, 0.78, t); c.mul((py + 1) * W + px, 1 - t * 0.2);
      }
    }
    return { albedo: c.toBytes(), height, label: `Rullaovi, ${Math.round(S * 10) / 10} cm lamellit` };
  },
};
