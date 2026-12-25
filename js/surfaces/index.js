import { buff } from './buff.js';
import { brick } from './brick.js';
import { shutter } from './shutter.js';
import { container } from './container.js';
import { wagon } from './wagon.js';
import { underpass } from './underpass.js';
import { wood } from './wood.js';
import { render } from './render.js';
import { blocks } from './blocks.js';
import { tower } from './tower.js';
import { kaappi } from './kaappi.js';
import { ratapiha } from './ratapiha.js';
import { yotiili } from './yotiili.js';
import { kellari } from './kellari.js';
import { majakka } from './majakka.js';
import { makeNoise } from '../shared/noise.js';

// Box blur (two passes ~ gaussian) of a float field, radius in px.
function blur(src, W, H, r) {
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) {
      let sum = 0; const row = y * W;
      for (let x = -r; x <= r; x++) sum += a[row + (x < 0 ? 0 : x >= W ? W - 1 : x)];
      for (let x = 0; x < W; x++) { tmp[row + x] = sum; const xa = x + r + 1, xb = x - r; sum += a[row + (xa >= W ? W - 1 : xa)] - a[row + (xb < 0 ? 0 : xb)]; }
    }
    const n = (2 * r + 1) * (2 * r + 1);
    for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += tmp[(y < 0 ? 0 : y >= H ? H - 1 : y) * W + x];
      for (let y = 0; y < H; y++) { out[y * W + x] = sum / n; const ya = y + r + 1, yb = y - r; sum += tmp[(ya >= H ? H - 1 : ya) * W + x] - tmp[(yb < 0 ? 0 : yb) * W + x]; }
    }
    a = out.slice();
  }
  return a;
}

// One surface = one file + one line here.
export const SURFACES = [buff, underpass, brick, blocks, render, wood, shutter, container, wagon, tower, kaappi, ratapiha, yotiili];
// Hidden places of the career: known by id from the start, listed in free play only once somebody has found them (js/secrets/paikat.js).
export const HIDDEN_SURFACES = [kellari, majakka];
export const SURFACE_BY_ID = Object.fromEntries([...SURFACES, ...HIDDEN_SURFACES].map((s) => [s.id, s]));

// Light from the upper left. Bakes lit albedo, per-pixel shade and specular so
// paint follows the wall's relief.
export function bakeWall(surface, W, H, ppc, seed) {
  const g = surface.generate(W, H, ppc, seed);
  const { albedo, height } = g;
  const params = { ...surface.params, ...(g.params || {}) };
  const hc = params.heightCm;
  const lx = -0.45, ly = -0.62, lz = 0.64;
  const ll = Math.hypot(lx, ly, lz);
  const Lx = lx / ll, Ly = ly / ll, Lz = lz / ll;
  let Hx = Lx, Hy = Ly, Hz = Lz + 1;
  const hl = Math.hypot(Hx, Hy, Hz); Hx /= hl; Hy /= hl; Hz /= hl;
  const shade = new Float32Array(W * H);
  const spec = new Float32Array(W * H);
  const lit = new Uint8ClampedArray(W * H * 3);
  const k = hc * ppc / 2; // height units -> slope per px
  // depth: crevices and joints are occluded, raised edges catch more sky; taller parts throw a soft shadow down-right
  const bS = blur(height, W, H, Math.max(1, Math.round(ppc * 0.3))), bL = blur(height, W, H, Math.max(3, Math.round(ppc * 2.2)));
  const hK = Math.min(1.6, 0.55 + hc * 0.45);
  const ldx = Lx / Math.hypot(Lx, Ly), ldy = Ly / Math.hypot(Lx, Ly), tanL = Lz / Math.hypot(Lx, Ly);
  const nS = Math.max(4, Math.min(26, Math.round(hc * 1.6 * ppc)));
  const { noise, fbm } = makeNoise((seed ^ 0x51a7e) >>> 0);
  const Wc = W / ppc, Hc = H / ppc, metal = params.metal ? 1 : 0;
  // optional night tint: glow 0..255 blends params.night's cool (3..5) toward warm (0..2) light; the compositor tints paint the same way
  const glow = g.glow && params.night ? g.glow : null, nt = params.night;
  for (let y = 0; y < H; y++) {
    const y0 = y > 0 ? y - 1 : y, y1 = y < H - 1 ? y + 1 : y, yc = y / ppc;
    for (let x = 0; x < W; x++) {
      const x0 = x > 0 ? x - 1 : x, x1 = x < W - 1 ? x + 1 : x;
      const i = y * W + x, h = height[i], xc = x / ppc;
      const dx = (height[y * W + x1] - height[y * W + x0]) * k / ppc * 2;
      const dy = (height[y1 * W + x] - height[y0 * W + x]) * k / ppc * 2;
      let nx = -dx, ny = -dy, nz = 1;
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const ndl = nx * Lx + ny * Ly + nz * Lz;
      let ao = 0.9 + ((h - bS[i]) * 0.5 + (h - bL[i]) * 0.6) * hK;
      ao = ao < 0.5 ? 0.5 : ao > 1.12 ? 1.12 : ao;
      // cast shadow: march toward the light
      let shd = 0;
      for (let d = 1; d <= nS; d++) {
        const sx = (x + ldx * d + 0.5) | 0, sy = (y + ldy * d + 0.5) | 0;
        if (sx < 0 || sy < 0) break;
        const ex = (height[sy * W + sx] - h) * hc - (d / ppc) * tanL;
        if (ex > shd) shd = ex;
      }
      shd = shd > 0.22 ? 1 : shd / 0.22;
      const s = Math.min(1.4, Math.max(0.22, ndl / Lz)) * ao * (1 - 0.36 * shd) * (g.lightMul ? g.lightMul[i] : 1);
      shade[i] = s;
      const ndh = Math.max(0, nx * Hx + ny * Hy + nz * Hz);
      spec[i] = (Math.pow(ndh, 70) * 1.2 + Math.pow(ndh, 9) * 0.12) * (1 - 0.7 * shd);
      const o = i * 3;
      const m = params.metal ? 1 + spec[i] * 0.8 : 1;
      // age of the wall: broad mottling with a slight warm/cool drift, damp darkening toward the ground, dust settled on ledges
      const mot = fbm(xc * 0.018 + 7, yc * 0.022 + 3, 3) - 0.5, mot2 = noise(xc * 0.09 + 40, yc * 0.07) - 0.5;
      const tone = 1 + mot * (metal ? 0.1 : 0.16) + mot2 * 0.04;
      const warm = (fbm(xc * 0.012 + 90, yc * 0.015, 2) - 0.5) * 0.07;
      const gnd = yc > Hc * 0.8 ? (yc - Hc * 0.8) / (Hc * 0.2) : 0;
      const damp = gnd * gnd * (0.1 + 0.16 * noise(xc * 0.06 + 5, 2.5)) * (metal ? 0.5 : 1);
      const kk = s * m * tone * (1 - damp);
      if (glow) { const t = glow[i] / 255; lit[o] = albedo[o] * kk * (nt[3] + (nt[0] - nt[3]) * t); lit[o + 1] = albedo[o + 1] * kk * (nt[4] + (nt[1] - nt[4]) * t); lit[o + 2] = albedo[o + 2] * kk * (nt[5] + (nt[2] - nt[5]) * t); continue; }
      lit[o] = albedo[o] * kk * (1 + warm); lit[o + 1] = albedo[o + 1] * kk; lit[o + 2] = albedo[o + 2] * kk * (1 - warm);
    }
  }
  // high-frequency tooth of the wall (pits, grain) that still shows through paint
  const grain = new Float32Array(W * H);
  const lum = (j) => albedo[j * 3] * 0.3 + albedo[j * 3 + 1] * 0.55 + albedo[j * 3 + 2] * 0.15;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    const avg = (lum(i - 1) + lum(i + 1) + lum(i - W) + lum(i + W)) * 0.25;
    const hf = (lum(i) - avg) / 255 + (height[i] - (height[i - 1] + height[i + 1] + height[i - W] + height[i + W]) * 0.25) * 0.8;
    grain[i] = 1 + Math.max(-0.22, Math.min(0.22, hf * 0.9));
  }
  return { W, H, ppc, height, shade, spec, lit, grain, hot: g.hot || new Uint8Array(W * H), glow, params, id: surface.id, seed, label: g.label || surface.name };
}
