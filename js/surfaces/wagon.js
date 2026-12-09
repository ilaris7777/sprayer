import { makeNoise } from '../shared/noise.js';
import { makeCanvas, seeded, pick, range, clamp, smooth, text, weather, HOT } from './kit.js';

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
    c.all((i, xc, yc) => {
      const fine = noise(xc * 8, yc * 8) - 0.5, n = fbm(xc * 0.03, yc * 0.05, 3) - 0.5;
      if (yc < bodyTop) { c.set(i, 0.55 + n * 0.1, 0.62 + n * 0.1, 0.72 + n * 0.05); c.height[i] = 0; return; } // sky
      if (yc < sole) {
        // sheet panels: slight oil-canning between posts
        const pu = (((xc - postPh) % postGap) + postGap) % postGap;
        const post = pu < postW;
        const oil = Math.sin(pu / postGap * Math.PI) * 0.15;
        let k = 1 + n * 0.14 + fine * 0.025 + (post ? (pu < 1.2 ? 0.14 : pu > postW - 1.2 ? -0.2 : 0.04) : 0);
        const seam = Math.abs(yc - (bodyTop + 6)) < 0.5 ? 0.8 : 1; // top chord seam
        k *= seam;
        c.set(i, base[0] * k, base[1] * k, base[2] * k);
        c.height[i] = post ? 1 : 0.45 + oil + fine * 0.02;
        // rivet rows along the posts and the top chord
        const rv = (post && Math.abs(pu - postW / 2) < 0.6 && ((yc % 9) < 1.1)) || (Math.abs(yc - (bodyTop + 3)) < 0.6 && (xc % 9) < 1.1);
        if (rv) { c.mul(i, 1.2); c.height[i] = 1.15; c.hot[i] = HOT.bolt; }
        return;
      }
      if (yc < sole + soleH) { // sole bar (channel)
        const v = (yc - sole) / soleH, k = v < 0.15 ? 1.1 : v > 0.85 ? 0.6 : 0.85;
        c.set(i, 0.16 * k + n * 0.03, 0.15 * k + n * 0.03, 0.14 * k + n * 0.03); c.height[i] = 1.1; c.hot[i] = HOT.edge; return;
      }
      // underframe shadow + gravel
      const g = yc > Hc - 14;
      if (g) {
        const peb = noise(xc * 2.6, yc * 2.6), k = 0.32 + peb * 0.28 + fine * 0.1;
        c.set(i, k, k * 0.97, k * 0.92); c.height[i] = 0.2 + peb * 0.5;
      } else { const k = 0.07 + n * 0.03; c.set(i, k, k, k * 1.05); c.height[i] = 0.05; }
    });
    // bogies with wheels
    for (const wx of wheelsX) for (const off of [0, 75]) {
      const cx = wx + off, cy = sole + soleH + 22, r = 22;
      c.rect(cx - r, cy - r, cx + r, cy + r, (i, xc, yc) => {
        const d = Math.hypot(xc - cx, yc - cy) / r;
        if (d > 1) return;
        const ring = d > 0.86 ? 0.35 : d > 0.25 ? 0.18 + (noise(xc, yc) - 0.5) * 0.04 : 0.28;
        c.set(i, ring, ring * 0.96, ring * 0.92); c.height[i] = 0.6 + (1 - d) * 0.3;
      });
    }
    if (door) {
      const dy0 = bodyTop + 10, dy1 = sole - 3, dx1 = dX0 + dW;
      c.rect(dX0, dy0, dx1 + 2, dy1 + 2, (i, xc, yc) => {
        if (xc > dx1 || yc > dy1) { c.mul(i, 0.7); return; }
        const e = Math.min(xc - dX0, dx1 - xc, yc - dy0, dy1 - yc);
        const rib = ((yc - dy0) % 30) < 3.5;
        const k = (e < 1.4 ? 1.15 : 1) * (rib ? 1.08 : 0.96) * (1 + (noise(xc * 0.05, yc * 0.05) - 0.5) * 0.12);
        c.set(i, base[0] * k, base[1] * k, base[2] * k); c.height[i] = rib ? 1.1 : 0.85; c.hot[i] = HOT.door;
      });
      for (const ry of [dy0 - 3, dy1 + 1]) c.rect(dX0 - 30, ry - 1.5, dx1 + 30, ry + 1.5, (i) => { c.set(i, 0.2, 0.2, 0.19); c.height[i] = 1.25; c.hot[i] = HOT.door; });
      const hx = dX0 + 10, hy = (dy0 + dy1) / 2;
      c.rect(hx - 1.5, hy - 14, hx + 1.5, hy + 14, (i) => { c.set(i, 0.25, 0.25, 0.24); c.height[i] = 1.3; c.hot[i] = HOT.door; });
    }
    // fictional data panel and numbers in the lower left of the body
    const tx = door && dX0 < 160 ? dX0 + dW + 20 : 20, ty = sole - 32;
    c.rect(tx - 3, ty - 3, tx + 76, ty + 22, (i) => { c.mul(i, 0.75); c.hot[i] = HOT.sign; });
    const num = `${Math.floor(range(rng, 10, 99))} ${Math.floor(range(rng, 10, 99))} ${Math.floor(range(rng, 1000, 9999))} ${Math.floor(range(rng, 100, 999))}-${Math.floor(rng() * 10)}`;
    text(c, num, { x: tx, y: ty, size: 5, col: [0.92, 0.92, 0.88], noise });
    text(c, `${Math.floor(range(rng, 20, 30))}.5 T`, { x: tx, y: ty + 9, size: 4, col: [0.92, 0.92, 0.88], noise });
    weather(c, noise, fbm, { streaks: 0.1, grime: 0.05, rust: { thr: 0.1, amount: range(rng, 0.4, 0.8), bias: (xc, yc) => smooth(sole - 40, sole, yc) * 0.25 } });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label: door ? 'Museovaunu, liukuovi' : 'Museovaunun kylki' };
  },
};
