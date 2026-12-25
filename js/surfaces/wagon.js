import { makeNoise } from '../shared/noise.js';
import { makeCanvas, rowsOf, tooth, seeded, pick, range, clamp, smooth, text, weather, fq, HOT, TS, TM } from './kit.js';

// Retired freight wagon side at a legal jam (museum yard): sheet-steel body
// with raised posts and rivet lines, sliding door on rails, sole bar and a
// dark underframe with bogie wheels, gravel at the bottom.
const COLS = [[0.45, 0.17, 0.12], [0.2, 0.3, 0.22], [0.35, 0.38, 0.4], [0.22, 0.27, 0.38], [0.52, 0.36, 0.2]];
export const wagon = {
  id: 'wagon', name: 'Museovaunun kylki', group: 'Metalli',
  params: { rough: 0.06, absorb: 0.02, dripMul: 1.3, heightCm: 2.2, bleed: 0.05, metal: 1 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x7a60), { noise, fbm } = makeNoise(seed + 29);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const col = pick(rng, COLS), fade = range(rng, 0.05, 0.35);
    const base = col.map((v) => v + (0.55 - v) * fade);
    const bodyTop = range(rng, -8, 6), sole = range(rng, 150, 162), soleH = 11;
    const postGap = range(rng, 62, 78), postPh = rng() * postGap, postW = 7;
    const door = rng() < 0.75, dX0 = range(rng, 90, 220), dW = range(rng, 150, 190);
    const wheelsX = [range(rng, 40, 90), 0]; wheelsX[1] = wheelsX[0] + range(rng, 180, 200);
    const R = rowsOf(W, ppc), nF = R.fbm(noise, 0.03, 0, 0.05, 0, 3), wF = R.fbm(noise, 0.3, 20, 0.02, 0, 3), sF = R.noise(noise, 0.09, 4, 0.7), N = nF.row, WA = wF.row, SM = sF.row;
    const sand = tooth(seed + 1, ppc, 0.15), peel = tooth(seed + 2, ppc, 0.34), peb = fq(2.6, ppc);
    // where in its panel each column is, and how far the sheet bulges there
    const PU = new Float32Array(W), OIL = new Float32Array(W);
    for (let x = 0; x < W; x++) { const pu = ((((x + 0.5) / ppc - postPh) % postGap) + postGap) % postGap; PU[x] = pu; OIL[x] = Math.sin(pu / postGap * Math.PI) * 0.15; }
    // domed rivet inside its square of the grid: u, v = -1..1
    const rivet = (i, u, v, h) => { const d = Math.sqrt(u * u + v * v); if (d < 1) { const nz = Math.sqrt(1 - d * d), k = 0.78 + nz * 0.42 - (u + v) * 0.2; c.mul(i, k); c.height[i] = h + 0.05 + nz * 0.2; } else c.mul(i, u + v > 0 ? 0.8 : 0.97); c.hot[i] = HOT.bolt; };
    c.all((i, xc, yc, x, y) => {
      const f = sand[((y & TM) << TS) | (x & TM)], g = peel[((y & TM) << TS) | ((x + 60) & TM)], n = N[x] - 0.5;
      if (yc < bodyTop) { c.set(i, 0.55 + n * 0.1, 0.62 + n * 0.1, 0.72 + n * 0.05); c.height[i] = 0; return; } // sky
      if (yc < sole) {
        // sheet panels: slight oil-canning between posts
        const pu = PU[x], post = pu < postW, v = (yc - bodyTop) / (sole - bodyTop);
        // thick brush paint: soot washed down from the roof, chalky patches, shadow line beside each post
        let k = 1 + n * 0.14 + f * 0.004 + g * 0.006 + (post ? (pu < 1.2 ? 0.14 : pu > postW - 1.2 ? -0.2 : 0.04) : pu < postW + 2.4 ? -0.12 * (1 - (pu - postW) / 2.4) : 0);
        k *= 1 - Math.max(0, WA[x] - 0.52) * 0.55 * (1 - v * 0.75);
        if (Math.abs(yc - (bodyTop + 6)) < 0.5) k *= 0.8; // top chord seam
        const pale = Math.max(0, 0.42 - WA[x]) * 0.8 * v;
        c.set(i, base[0] * k + (0.62 - base[0]) * pale, base[1] * k + (0.62 - base[1]) * pale, base[2] * k + (0.61 - base[2]) * pale);
        c.height[i] = post ? 1 + g * 0.002 : 0.45 + OIL[x] + f * 0.002 + g * 0.0025;
        // rivet rows along the posts and the top chord
        if (post && Math.abs(pu - postW / 2) < 0.6 && ((yc % 9) < 1.1)) rivet(i, (pu - postW / 2) / 0.6, ((yc % 9) - 0.55) / 0.55, 1);
        else if (Math.abs(yc - (bodyTop + 3)) < 0.6 && (xc % 9) < 1.1) rivet(i, ((xc % 9) - 0.55) / 0.55, (yc - bodyTop - 3) / 0.6, 0.6);
        return;
      }
      if (yc < sole + soleH) { // sole bar (channel): lit flange, shaded web, oily dust
        const v = (yc - sole) / soleH, k = (v < 0.15 ? 1.1 : v > 0.85 ? 0.6 : 0.92 - v * 0.14) * (1 + (SM[x] - 0.5) * 0.3 + g * 0.02);
        c.set(i, 0.16 * k + n * 0.03, 0.15 * k + n * 0.03, 0.14 * k + n * 0.03); c.height[i] = 1.1; c.hot[i] = HOT.edge; return;
      }
      // underframe shadow + gravel
      if (yc > Hc - 14) {
        const p = noise(xc * peb, yc * peb) * 0.7 + noise(xc * 0.9 + 7, yc * 1.2) * 0.3, k = 0.3 + p * 0.3 + f * 0.02 + g * 0.012;
        c.set(i, k, k * 0.97, k * 0.92); c.height[i] = 0.2 + p * 0.5;
      } else { const k = 0.07 + n * 0.03; c.set(i, k, k, k * 1.05); c.height[i] = 0.05; }
    }, (yc) => { nF(yc); if (yc < sole) wF(yc); else sF(yc); });
    // bogies with wheels
    for (const wx of wheelsX) for (const off of [0, 75]) {
      const cx = wx + off, cy = sole + soleH + 22, r = 22;
      c.rect(cx - r, cy - r, cx + r, cy + r, (i, xc, yc) => {
        const d = Math.hypot(xc - cx, yc - cy) / r;
        if (d > 1) return;
        // turned wheel: worn bright tread, dished web, hub with an axle cap, all lit from the upper left
        const lx = (xc - cx + yc - cy) / r * 0.5, rust = noise(xc * 0.35, yc * 0.35) - 0.5;
        const ring = (d > 0.93 ? 0.4 : d > 0.86 ? 0.3 : d > 0.8 ? 0.11 : d > 0.29 ? 0.17 + rust * 0.07 + (0.8 - d) * 0.05 : d > 0.25 ? 0.12 : d > 0.1 ? 0.27 + rust * 0.05 : 0.34) * (1 - lx * (d > 0.86 || d < 0.29 ? 0.5 : -0.35));
        c.set(i, ring, ring * 0.96, ring * 0.92); c.height[i] = 0.6 + (1 - d) * 0.3;
      });
    }
    if (door) {
      const dy0 = bodyTop + 10, dy1 = sole - 3, dx1 = dX0 + dW;
      c.rect(dX0, dy0, dx1 + 2, dy1 + 2, (i, xc, yc) => {
        if (xc > dx1 || yc > dy1) { c.mul(i, 0.7); return; }
        const e = Math.min(xc - dX0, dx1 - xc, yc - dy0, dy1 - yc);
        const rib = ((yc - dy0) % 30) < 3.5;
        const rv = (yc - dy0) % 30, X = i % W, Y = (i / W) | 0, wash = Math.max(0, noise(xc * 0.35 + 50, yc * 0.03) - 0.55) * 0.5 * (1 - (yc - dy0) / (dy1 - dy0) * 0.6); // pressed ribs: lit shoulder, shaded foot, soot trapped below
        const k = (e < 1.4 ? (xc - dX0 < 1.4 || yc - dy0 < 1.4 ? 1.17 : 0.86) : 1) * (rib ? (rv < 0.8 ? 1.16 : rv > 2.8 ? 0.94 : 1.06) : rv < 6 ? 0.9 + (rv - 3.5) * 0.024 : 0.96) * (1 + (noise(xc * 0.05, yc * 0.05) - 0.5) * 0.12 + peel[((Y & TM) << TS) | (X & TM)] * 0.006) * (1 - wash);
        c.set(i, base[0] * k, base[1] * k, base[2] * k); c.height[i] = rib ? 1.1 : 0.85; c.hot[i] = HOT.door;
      });
      for (const ry of [dy0 - 3, dy1 + 1]) c.rect(dX0 - 30, ry - 1.5, dx1 + 30, ry + 1.5, (i, xc, yc) => { const v = (yc - ry) / 1.5, k = (v < -0.5 ? 1.45 : v > 0.55 ? 0.6 : 1) * (0.9 + noise(xc * 0.2, yc) * 0.2); c.set(i, 0.2 * k, 0.2 * k, 0.19 * k); c.height[i] = 1.25; c.hot[i] = HOT.door; });
      const hx = dX0 + 10, hy = (dy0 + dy1) / 2;
      c.rect(hx - 1.5, hy - 14, hx + 1.5, hy + 14, (i, xc, yc) => { const d = (xc - hx) / 1.55, k = 0.6 + 0.75 * Math.sqrt(Math.max(0, 1 - d * d)) - d * 0.3 - (Math.abs(yc - hy) > 13.4 ? 0.25 : 0); c.set(i, 0.25 * k, 0.25 * k, 0.24 * k); c.height[i] = 1.3; c.hot[i] = HOT.door; });
    }
    // fictional data panel and numbers in the lower left of the body
    const tx = door && dX0 < 160 ? dX0 + dW + 20 : 20, ty = sole - 32;
    c.rect(tx - 3, ty - 3, tx + 76, ty + 22, (i) => { c.mul(i, 0.75); c.hot[i] = HOT.sign; });
    const num = `${Math.floor(range(rng, 10, 99))} ${Math.floor(range(rng, 10, 99))} ${Math.floor(range(rng, 1000, 9999))} ${Math.floor(range(rng, 100, 999))}-${Math.floor(rng() * 10)}`;
    text(c, num, { x: tx, y: ty, size: 5, col: [0.92, 0.92, 0.88], noise });
    text(c, `${Math.floor(range(rng, 20, 30))}.5 T`, { x: tx, y: ty + 9, size: 4, col: [0.92, 0.92, 0.88], noise });
    weather(c, noise, fbm, { streaks: 0.1, grime: 0.05, rust: { thr: 0.17, amount: range(rng, 0.4, 0.8), bias: (xc, yc) => smooth(sole - 34, sole, yc) * (yc < sole ? 0.13 : yc < sole + soleH ? 0.16 : 0.1) } });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label: door ? 'Museovaunu, liukuovi' : 'Museovaunun kylki' };
  },
};
