import { makeNoise } from '../shared/noise.js';
import { makeCanvas, seeded, range, smooth, crack, weather, HOT } from './kit.js';

// Underpass / bridge abutment: board-formed concrete with long wood-grain
// plank prints, formwork joints, tie holes, soot run-off from the deck,
// recessed lamp niches, cracks with efflorescence, damp, old buff squares.
export const underpass = {
  id: 'underpass', name: 'Alikulku', group: 'Betoni',
  params: { rough: 0.3, absorb: 0.3, dripMul: 0.95, heightCm: 0.6, bleed: 0.0, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x0b4d), { noise, fbm } = makeNoise(seed + 41);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const plank = range(rng, 9, 14), tone = range(rng, 0.44, 0.55), warm = range(rng, 0.015, 0.045);
    const planks = Array.from({ length: Math.ceil(Hc / plank) + 1 }, () => ({ t: (rng() - 0.5) * 0.08, s: rng() * 100, off: (rng() - 0.5) * 0.3, w: (rng() - 0.5) * 0.03 }));
    const pours = range(rng, 60, 110); // horizontal pour joint height
    const bay = range(rng, 180, 260), bay0 = rng() * bay; // vertical formwork joints
    c.all((i, xc, yc) => {
      const pi = Math.floor(yc / plank), P = planks[pi], v = (yc % plank) / plank;
      // wood grain printed by the planks: long horizontal streaks at two scales
      const g1 = noise(xc * 0.018 + P.s, yc * 2.4) - 0.5, g2 = noise(xc * 0.07 + P.s * 2, yc * 5.5) - 0.5, g3 = noise(xc * 0.006 + P.s, yc * 0.9) - 0.5;
      const n = fbm(xc * 0.025, yc * 0.03, 4) - 0.5, fine = noise(xc * 10, yc * 10) - 0.5;
      const sv = noise(xc * 0.01 + pi * 3.7, pi) ; const seam = (v < 0.05 ? -0.07 : v > 0.96 ? 0.02 : 0) * smooth(0.3, 0.7, sv);
      const amp = 0.5 + fbm(xc * 0.012 + P.s, yc * 0.08, 3);
      let k = tone + P.t * 0.7 + (g1 * 0.1 + g2 * 0.045) * amp + g3 * 0.06 + n * 0.11 + fine * 0.035 + seam;
      if (Math.abs(yc - pours) < 0.6) k -= 0.08;
      const bx = ((xc - bay0) % bay + bay) % bay;
      if (bx < 0.7) k -= 0.07;
      const bug = noise(xc * 3.1, yc * 3.1) > 0.8 ? -0.08 : 0; // bug holes
      k += bug;
      const wm = warm + P.w;
      c.set(i, k + wm, k + wm * 0.45, k - wm * 0.6);
      c.height[i] = 0.55 + P.off * (v - 0.5) + g1 * 0.25 + g2 * 0.12 + fine * 0.1 + bug * 2 + (v < 0.05 ? -0.35 : 0) + (bx < 0.7 ? -0.3 : 0);
    });
    // soot and run-off from the deck above: dark vertical streaks fading down
    c.all((i, xc, yc) => {
      const col = noise(xc * 0.09, 3.3) * 0.7 + noise(xc * 0.5, 7.1) * 0.3;
      const d = Math.max(0, col - 0.48) * 1.25 * Math.exp(-yc / 60) * (0.7 + 0.3 * noise(xc * 0.3, yc * 0.05));
      if (d > 0) c.mul(i, 1 - Math.min(0.55, d));
      const y2 = Math.max(0, noise(xc * 0.05 + 9, yc * 0.03) - 0.62) * 0.5; // yellowed water stains
      if (y2 > 0) c.mix(i, 0.62, 0.52, 0.32, y2);
    });
    // recessed lamp niches near the top
    const nL = rng() < 0.85 ? 1 + Math.floor(rng() * 2.4) : 0;
    for (let k = 0; k < nL; k++) {
      const w = range(rng, 34, 46), h = w * range(rng, 0.62, 0.75), x0 = range(rng, 20, Wc - w - 20) , y0 = range(rng, 8, 30), fr = 3;
      c.rect(x0 - 1, y0 - 1, x0 + w + 1, y0 + h + 1, (i, xc, yc) => {
        const dx = Math.min(xc - x0, x0 + w - xc), dy = Math.min(yc - y0, y0 + h - yc), d = Math.min(dx, dy);
        if (d < 0) { if (d > -1) c.mul(i, 0.75); return; }
        c.hot[i] = HOT.box;
        const dirt = noise(xc * 0.4, yc * 0.4) * 0.1;
        if (d < fr) { const t = 0.68 - dirt; c.set(i, t + 0.02, t + 0.01, t - 0.02); c.height[i] = 0.95; return; }
        if (d < fr + 1.2) { c.set(i, 0.22, 0.22, 0.23); c.height[i] = 0.1; return; }
        // dirty glass with a pale panel inside
        const u = (xc - x0) / w, gl = 0.55 + 0.12 * (1 - u) - dirt * 1.5 + (noise(xc * 0.2, yc * 0.9) - 0.5) * 0.06;
        c.set(i, gl * 0.96, gl * 0.95, gl * 0.9); c.height[i] = 0.3;
        if (Math.abs(xc - (x0 + w * 0.5)) < 0.4 || Math.abs(yc - (y0 + h * 0.5)) < 0.4) c.mul(i, 0.8);
      });
    }
    // tie holes in a grid, some plugged
    const tg = range(rng, 55, 75);
    for (let x = tg / 2 + rng() * 20; x < Wc; x += tg) for (let y = range(rng, 20, 40); y < Hc - 20; y += tg * 0.8) {
      const plugged = rng() < 0.4;
      c.rect(x - 1.8, y - 1.8, x + 1.8, y + 1.8, (i, xc, yc) => { const d = Math.hypot(xc - x, yc - y); if (d < 1.4) { plugged ? c.mul(i, 0.9) : c.mul(i, 0.62); c.height[i] = plugged ? 0.4 : 0.05; } });
    }
    // old buff squares
    for (let b = 0; b < (rng() < 0.5 ? 0 : 1 + Math.floor(rng() * 1.5)); b++) {
      const bx = rng() * Wc, by = rng() * Hc * 0.7, bw = range(rng, 40, 140), bh = range(rng, 30, 90), bt = range(rng, 0.42, 0.62);
      c.rect(bx, by, bx + bw, by + bh, (i, xc, yc) => {
        const e = (noise(xc * 0.4 + b, yc * 0.4) - 0.5) * 3;
        if (xc < bx + e || xc > bx + bw - e || yc < by + e || yc > by + bh - e) return;
        c.mix(i, bt, bt * 0.99, bt * 0.96, 0.55 + (noise(xc * 0.15, yc * 0.15) - 0.5) * 0.4 + (noise(xc * 1.2, yc * 6) - 0.5) * 0.15);
      });
    }
    // cracks with efflorescence below
    for (let k = 0; k < 1 + Math.floor(rng() * 2.5); k++) {
      const x = rng() * Wc, y = rng() * Hc * 0.5, len = range(rng, 30, 120);
      crack(c, rng, { x, y, len, w: range(rng, 0.1, 0.22) });
      c.rect(x - 12, y, x + 12, y + len + 40, (i, xc, yc) => {
        const s = Math.max(0, noise(xc * 0.6, yc * 0.06) - 0.45) * smooth(y + len + 40, y + 10, yc) * (1 - Math.abs(xc - x) / 12);
        if (s > 0) c.mix(i, 0.82, 0.82, 0.8, s * 0.7);
      });
    }
    // damp band at the bottom
    const dampH = range(rng, 25, 45);
    c.all((i, xc, yc) => { const d = smooth(Hc - dampH, Hc, yc) * (0.12 + 0.12 * fbm(xc * 0.05, yc * 0.2, 3)); if (d > 0) c.mul(i, 1 - d); });
    weather(c, noise, fbm, { streaks: 0.14, grime: 0.15 });
    // overall dim light, brighter towards the opening on one side
    const side = rng() < 0.5 ? 0 : Wc;
    c.all((i, xc) => c.mul(i, 0.82 + 0.22 * (1 - Math.abs(xc - side) / Wc)));
    return { albedo: c.toBytes(), height: c.height, hot: c.hot };
  },
};
