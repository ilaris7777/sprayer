import { makeNoise } from '../shared/noise.js';
import { makeCanvas, rowsOf, tooth, pits, runs, seeded, range, smooth, clamp, crack, weather, fq, HOT, TS, TM } from './kit.js';

// Underpass / bridge abutment: board-formed concrete with long wood-grain
// plank prints, formwork joints, tie holes, soot run-off from the deck,
// recessed lamp niches, cracks with efflorescence, damp, old buff squares.
export const underpass = {
  id: 'underpass', name: 'Alikulku', group: 'Betoni',
  params: { rough: 0.3, absorb: 0.3, dripMul: 0.95, heightCm: 0.6, bleed: 0.0, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x0b4d), own = seeded(seed, 0x51d0b), { noise, fbm } = makeNoise(seed + 41);
    const c = makeCanvas(W, H, ppc), { Wc, Hc, albedo, height } = c;
    const plank = range(rng, 9, 14), tone = range(rng, 0.44, 0.55), warm = range(rng, 0.015, 0.045);
    const planks = Array.from({ length: Math.ceil(Hc / plank) + 1 }, () => ({ t: (rng() - 0.5) * 0.08, s: rng() * 100, off: (rng() - 0.5) * 0.3, w: (rng() - 0.5) * 0.03 }));
    const pours = range(rng, 60, 110); // horizontal pour joint height
    const bay = range(rng, 180, 260), bay0 = rng() * bay; // vertical formwork joints
    const R = rowsOf(W, ppc), cloud = R.fbm(noise, 0.025, 0, 0.03, 0, 4), sand = tooth(seed + 1, ppc, 0.14), grit = tooth(seed + 2, ppc, 0.4);
    const seamBay = new Uint8Array(W); for (let x = 0; x < W; x++) seamBay[x] = (((x + 0.5) / ppc - bay0) % bay + bay) % bay < 0.7 ? 1 : 0;
    const f2 = fq(2.4, ppc), f5 = fq(5.5, ppc);
    let pi = -1, G1, G2, G3, AM; const sv = new Float32Array(W);
    for (let y = 0; y < H; y++) {
      const yc = (y + 0.5) / ppc;
      if (Math.floor(yc / plank) !== pi) {
        pi = Math.floor(yc / plank); const { s } = planks[pi];
        // wood grain printed by the planks: long horizontal streaks at two scales
        G1 = R.noise(noise, 0.018, s, f2); G2 = R.noise(noise, 0.07, s * 2, f5); G3 = R.noise(noise, 0.006, s, 0.9); AM = R.fbm(noise, 0.012, s, 0.08, 0, 3);
        for (let x = 0; x < W; x++) sv[x] = smooth(0.3, 0.7, noise((x + 0.5) / ppc * 0.01 + pi * 3.7, pi));
      }
      const P = planks[pi], v = (yc % plank) / plank, g1 = G1(yc), g2 = G2(yc), g3 = G3(yc), am = AM(yc), n = cloud(yc), T = (y & TM) << TS, T2 = ((y + 177) & TM) << TS;
      const pour = Math.abs(yc - pours) < 0.6 ? 0.08 : 0, wm = warm + P.w, gap = v < 0.05 ? 0.35 : 0, fin = v > 0.955 && v < 0.985 ? 1 : 0; // a fin of cement paste squeezed between two boards
      for (let x = 0; x < W; x++) {
        const f = sand[T | (x & TM)], q = grit[T2 | (x & TM)], a = g1[x] - 0.5, b = g2[x] - 0.5, amp = 0.5 + am[x], bx = seamBay[x];
        const seam = (v < 0.05 ? -0.07 : fin ? 0.035 : 0) * sv[x], dry = a < -0.24 ? (a + 0.24) * 0.3 : 0; // dark, open grain
        const k = tone + P.t * 0.7 + (a * 0.1 + b * 0.045 + dry) * amp + (g3[x] - 0.5) * 0.06 + (n[x] - 0.5) * 0.11 + f * 0.009 + q * 0.006 + seam - pour - bx * 0.07;
        const i = y * W + x, o = i * 3;
        albedo[o] = k + wm; albedo[o + 1] = k + wm * 0.45; albedo[o + 2] = k - wm * 0.6;
        height[i] = 0.55 + P.off * (v - 0.5) + a * 0.25 + b * 0.12 + f * 0.012 + q * 0.012 - gap + fin * 0.1 * sv[x] - bx * 0.3;
      }
    }
    pits(c, own, { n: Math.round(Wc * Hc * 0.06), r: [0.08, 0.5], depth: 0.3, dark: 0.34 });
    // soot and run-off from the deck above: dark vertical streaks fading down
    {
      const Cx = new Float32Array(W); for (let x = 0; x < W; x++) { const xc = (x + 0.5) / ppc; Cx[x] = Math.max(0, noise(xc * 0.09, 3.3) * 0.7 + noise(xc * 0.5, 7.1) * 0.22 + noise(xc * fq(2, ppc), 12.4) * 0.08 - 0.48) * 1.25; }
      const wob = R.noise(noise, 0.3, 0, 0.05), stain = R.fbm(noise, 0.05, 9, 0.03, 0, 3);
      for (let y = 0; y < H; y++) {
        const yc = (y + 0.5) / ppc, fall = Math.exp(-yc / 60), Wb = wob(yc), St = stain(yc);
        for (let x = 0; x < W; x++) {
          const i = y * W + x, d = Cx[x] * fall * (0.7 + 0.3 * Wb[x]);
          if (d > 0) c.mul(i, 1 - Math.min(0.55, d));
          if (St[x] > 0.62) c.mix(i, 0.62, 0.52, 0.32, (St[x] - 0.62) * 0.62); // yellowed water stains
        }
      }
    }
    // recessed lamp niches near the top
    const nL = rng() < 0.85 ? 1 + Math.floor(rng() * 2.4) : 0, leak = new Uint8Array(W * H);
    for (let k = 0; k < nL; k++) {
      const w = range(rng, 34, 46), h = w * range(rng, 0.62, 0.75), x0 = range(rng, 20, Wc - w - 20) , y0 = range(rng, 8, 30), fr = 3, dead = own() < 0.3;
      c.rect(x0 - 1, y0 - 1, x0 + w + 4, y0 + h + 4, (i, xc, yc) => {
        const dx = Math.min(xc - x0, x0 + w - xc), dy = Math.min(yc - y0, y0 + h - yc), d = Math.min(dx, dy);
        if (d < 0) { if (xc > x0 + 1 && yc > y0 + 1) c.mul(i, 0.66 + 0.34 * smooth(0, 4, -d)); else if (d > -1) c.mul(i, 0.8); return; }
        c.hot[i] = HOT.box;
        const X = i % W, Y = (i / W) | 0, q = grit[((Y & TM) << TS) | (X & TM)], up = yc - y0 < xc - x0 ? yc - y0 === d : xc - x0 === d;
        if (d < fr) { // cast frame, bolted at the corners
          const lit = d < 0.5 ? (up ? 1.12 : 0.72) : d > fr - 0.4 ? (up ? 0.8 : 1.1) : 1, t = (0.6 + q * 0.012 - noise(xc * 0.12, yc * 0.12) * 0.08 - smooth(0.55, 1, (yc - y0) / h) * 0.06) * lit;
          c.set(i, t + 0.012, t + 0.004, t - 0.018); c.height[i] = 0.95;
          const bd = Math.hypot(dx - fr / 2, dy - fr / 2); if (bd < 0.75) { const z = 0.42 + (0.75 - bd) * 0.3; c.set(i, z, z * 0.94, z * 0.86); c.height[i] = 1.02; }
          return;
        }
        if (d < fr + 1.2) { c.set(i, 0.1, 0.1, 0.105); c.height[i] = 0.1; return; }
        // wired glass over a tired tube: brighter behind the tube, dust and dead flies along the lower edge
        const u = (xc - x0) / w, v = (yc - y0) / h, tube = Math.exp(-(((v - 0.42) / 0.13) ** 2)) * smooth(0.06, 0.16, Math.min(u, 1 - u));
        const ends = Math.exp(-(((Math.min(u, 1 - u) - 0.13) / 0.03) ** 2)) * 0.12, film = noise(xc * 0.07 + k * 9, yc * 0.1) * 0.1 + smooth(0.66, 1, v) * 0.16 + (q > 2.1 && v > 0.7 ? 0.25 : 0);
        const wire = Math.min(Math.abs(((xc - x0) % 2.4) - 1.2), Math.abs(((yc - y0) % 2.4) - 1.2)) < 0.08 + 0.35 / ppc ? 0.9 : 1, shade = 1 - 0.35 * smooth(2.4, 0, Math.min(xc - x0, yc - y0) - fr - 1.2);
        const g = ((dead ? 0.36 : 0.5) + tube * (dead ? 0.1 : 0.42) - ends - film) * wire * shade;
        c.set(i, g, g * 0.985, g * (0.9 - tube * 0.04)); c.height[i] = 0.3;
      });
      for (const e of [x0 + 1, x0 + w - 3]) c.rect(e, y0 + h + 0.4, e + 2, y0 + h + 0.9, (i) => { leak[i] = 235; }); // rust-brown tears from the lower corners
    }
    // tie holes in a grid, some plugged
    const tg = range(rng, 55, 75);
    for (let x = tg / 2 + rng() * 20; x < Wc; x += tg) for (let y = range(rng, 20, 40); y < Hc - 20; y += tg * 0.8) {
      const plugged = rng() < 0.4, weep = !plugged && own() < 0.4;
      c.rect(x - 1.8, y - 1.8, x + 1.8, y + 1.8, (i, xc, yc) => {
        const dx = xc - x, dy = yc - y, d = Math.hypot(dx, dy); if (d >= 1.75) return;
        const k = clamp((1.4 - d) * ppc + 0.5), low = (dx + dy) / 2.8; // the lower right wall of the hole catches light
        if (plugged) c.mul(i, 1 - k * (0.08 + smooth(0.9, 1.4, d) * 0.16)); else { c.mul(i, 1 - k * (0.52 - low * 0.3)); if (weep && dy > 0.5 && d < 1.4) leak[i] = 230; }
        if (d < 1.4) c.height[i] = plugged ? 0.4 : 0.05;
      });
    }
    // old buff squares
    for (let b = 0; b < (rng() < 0.5 ? 0 : 1 + Math.floor(rng() * 1.5)); b++) {
      const bx = rng() * Wc, by = rng() * Hc * 0.7, bw = range(rng, 40, 140), bh = range(rng, 30, 90), bt = range(rng, 0.42, 0.62), lane = range(own, 17, 22);
      c.rect(bx, by, bx + bw, by + bh, (i, xc, yc) => {
        const li = Math.floor((xc - bx) / lane), end = (noise(li * 5.3 + b, 2.1) - 0.5) * 7, e = (noise(xc * 0.4 + b, yc * 0.4) - 0.5) * 1.4, q = grit[(((i / W) | 0) & TM) << TS | ((i % W) & TM)];
        const d = Math.min(xc - bx - e, bx + bw - e - xc, yc - by - 3.5 - end * 0.5, by + bh - 3.5 + end - yc); if (d < 0) return;
        const dry = d < 3 ? clamp(d / 3 + 0.35 + q * 0.22) : 1, lap = Math.abs((xc - bx) % lane) < 0.5 ? 0.03 : 0; // roller passes, dry at their ends
        c.mix(i, bt - lap, bt * 0.99 - lap, bt * 0.96 - lap, dry * (0.7 + (noise(xc * 0.15, yc * 0.15) - 0.5) * 0.3 + (noise(xc * 1.2, yc * 0.3) - 0.5) * 0.12));
      });
    }
    runs(c, leak, noise, { len: 38, col: [0.36, 0.25, 0.16], amount: 0.5, seed: 11, skip: (i) => c.hot[i] !== 0 });
    // cracks with efflorescence below
    for (let k = 0; k < 1 + Math.floor(rng() * 2.5); k++) {
      const x = rng() * Wc, y = rng() * Hc * 0.5, len = range(rng, 30, 120);
      crack(c, rng, { x, y, len, w: range(rng, 0.1, 0.22) });
      c.rect(x - 12, y, x + 12, y + len + 40, (i, xc, yc) => {
        const s = Math.max(0, noise(xc * 0.6, yc * 0.06) * 0.75 + noise(xc * 1.9, yc * 0.12) * 0.25 - 0.45) * smooth(y + len + 40, y + 10, yc) * (1 - Math.abs(xc - x) / 12);
        if (s > 0) c.mix(i, 0.82, 0.82, 0.8, s * 0.7);
      });
    }
    // damp band at the bottom with a ragged upper edge
    const dampH = range(rng, 25, 45), wet = R.fbm(noise, 0.05, 0, 0.2, 0, 3);
    for (let y = Math.max(0, Math.floor((Hc - dampH) * ppc)); y < H; y++) {
      const yc = (y + 0.5) / ppc, D = wet(yc), d0 = smooth(Hc - dampH, Hc, yc);
      for (let x = 0; x < W; x++) { const d = d0 * (0.12 + 0.12 * D[x]); if (d > 0) c.mul(y * W + x, 1 - d); }
    }
    weather(c, noise, fbm, { streaks: 0.14, grime: 0.15 });
    // overall dim light, brighter towards the opening on one side
    const side = rng() < 0.5 ? 0 : Wc, dim = new Float32Array(W);
    for (let x = 0; x < W; x++) dim[x] = 0.82 + 0.22 * (1 - Math.abs((x + 0.5) / ppc - side) / Wc);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) c.mul(i, dim[x]);
    return { albedo: c.toBytes(), height: c.height, hot: c.hot };
  },
};
