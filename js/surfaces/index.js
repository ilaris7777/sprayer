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

// Box blur (two passes ~ gaussian) of a float field, radius in px. Sums run row by row instead of column by column:
// the same numbers without a cache miss per pixel.
function blur(src, W, H, r) {
  const n = (2 * r + 1) * (2 * r + 1), last = W - 1;
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H), sums = new Float64Array(W);
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) {
      const row = y * W, t = row;
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += a[row + (x < 0 ? 0 : x > last ? last : x)];
      for (let x = 0; x < W; x++) { tmp[t + x] = sum; const xa = x + r + 1, xb = x - r; sum += a[row + (xa > last ? last : xa)] - a[row + (xb < 0 ? 0 : xb)]; }
    }
    sums.fill(0);
    for (let y = -r; y <= r; y++) { const t = (y < 0 ? 0 : y >= H ? H - 1 : y) * W; for (let x = 0; x < W; x++) sums[x] += tmp[t + x]; }
    for (let y = 0; y < H; y++) {
      const t = y * W, ta = Math.min(H - 1, y + r + 1) * W, tb = Math.max(0, y - r) * W;
      for (let x = 0; x < W; x++) { const s = sums[x]; out[t + x] = s / n; sums[x] = s + (tmp[ta + x] - tmp[tb + x]); }
    }
    a = out;
  }
  return out;
}

// One surface = one file + one line here.
export const SURFACES = [buff, underpass, brick, blocks, render, wood, shutter, container, wagon, tower, kaappi, ratapiha, yotiili];
// Hidden places of the career: known by id from the start, listed in free play only once somebody has found them (js/secrets/paikat.js).
export const HIDDEN_SURFACES = [kellari, majakka];
export const SURFACE_BY_ID = Object.fromEntries([...SURFACES, ...HIDDEN_SURFACES].map((s) => [s.id, s]));

// The tallest point within reach of a cast shadow, per 16 px block: the march toward the light can stop early.
function reachMap(height, W, H) {
  const bw = Math.ceil(W / 16), bh = Math.ceil(H / 16), top = new Float32Array(bw * bh).fill(-Infinity), out = new Float32Array(bw * bh);
  for (let y = 0; y < H; y++) {
    const b = (y >> 4) * bw, row = y * W;
    for (let x = 0; x < W; x++) { const h = height[row + x]; if (h > top[b + (x >> 4)]) top[b + (x >> 4)] = h; }
  }
  // light comes from the upper left: at most 26 px away, so one block to the left and two up
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    let m = -Infinity;
    for (let v = Math.max(0, y - 2); v <= y; v++) for (let u = Math.max(0, x - 1); u <= x; u++) if (top[v * bw + u] > m) m = top[v * bw + u];
    out[y * bw + x] = m;
  }
  return { out, bw };
}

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
  const n = W * H;
  const shade = new Float32Array(n), spec = new Float32Array(n), lit = new Uint8ClampedArray(n * 3), grain = new Float32Array(n);
  // depth: crevices and joints are occluded, raised edges catch more sky; taller parts throw a soft shadow down-right
  const bS = blur(height, W, H, Math.max(1, Math.round(ppc * 0.3))), bL = blur(height, W, H, Math.max(3, Math.round(ppc * 2.2)));
  const hK = Math.min(1.6, 0.55 + hc * 0.45);
  const ldx = Lx / Math.hypot(Lx, Ly), ldy = Ly / Math.hypot(Lx, Ly), tanL = Lz / Math.hypot(Lx, Ly);
  const nS = Math.max(4, Math.min(26, Math.round(hc * 1.6 * ppc)));
  // the march toward the light, step by step: where it lands and how far the light has climbed by then
  const mx = new Int32Array(nS + 1), my = new Int32Array(nS + 1), mo = new Int32Array(nS + 1), climb = new Float64Array(nS + 1);
  for (let d = 1; d <= nS; d++) { mx[d] = Math.floor(ldx * d + 0.5); my[d] = Math.floor(ldy * d + 0.5); mo[d] = my[d] * W + mx[d]; climb[d] = (d / ppc) * tanL; }
  const inX = -mx[nS], inY = -my[nS], { out: reach, bw } = reachMap(height, W, H);
  const { noise, fbm } = makeNoise((seed ^ 0x51a7e) >>> 0);
  const Hc = H / ppc, metal = params.metal ? 1 : 0, mul = g.lightMul || null;
  // optional night tint: glow 0..255 blends params.night's cool (3..5) toward warm (0..2) light; the compositor tints paint the same way
  const glow = g.glow && params.night ? g.glow : null, nt = params.night;
  // age of the wall: broad mottling with a slight warm/cool drift, damp darkening toward the ground, dust settled on ledges.
  // These drift over tens of centimetres, so they are read from a 1 cm grid (every pixel when pixels are bigger than that).
  const toneAt = (xc, yc) => (fbm(xc * 0.018 + 7, yc * 0.022 + 3, 3) - 0.5) * (metal ? 0.1 : 0.16) + (noise(xc * 0.09 + 40, yc * 0.07) - 0.5) * 0.04;
  const warmAt = (xc, yc) => (fbm(xc * 0.012 + 90, yc * 0.015, 2) - 0.5) * 0.07;
  const grid = ppc >= 1.5, gw = Math.ceil(W / ppc) + 2;
  const tone = new Float64Array(W), warm = new Float64Array(W), dampX = new Float64Array(W);
  for (let x = 0; x < W; x++) dampX[x] = 0.1 + 0.16 * noise(x / ppc * 0.06 + 5, 2.5);
  let gy = -1, tA = new Float64Array(gw), tB = new Float64Array(gw), wA = new Float64Array(gw), wB = new Float64Array(gw);
  const gridRow = (iy, t, w) => { for (let x = 0; x < gw; x++) { t[x] = toneAt(x, iy); w[x] = warmAt(x, iy); } };
  // brightness of three rows of bare wall for the tooth below
  const lumRow = (y, L) => { for (let x = 0, j = y * W * 3; x < W; x++, j += 3) L[x] = albedo[j] * 0.3 + albedo[j + 1] * 0.55 + albedo[j + 2] * 0.15; return L; };
  let l0 = new Float64Array(W), l1 = new Float64Array(W), l2 = new Float64Array(W);
  lumRow(0, l1);
  for (let y = 0; y < H; y++) {
    const row = y * W, up = y > 0 ? -W : 0, dn = y < H - 1 ? W : 0, yc = y / ppc, rr = (y >> 4) * bw;
    if (grid) {
      const iy = Math.floor(yc), v = yc - iy;
      if (iy !== gy) { if (iy === gy + 1 && gy >= 0) { [tA, tB] = [tB, tA]; [wA, wB] = [wB, wA]; } else gridRow(iy, tA, wA); gridRow(iy + 1, tB, wB); gy = iy; }
      for (let x = 0; x < W; x++) {
        const xc = x / ppc, ix = Math.floor(xc), u = xc - ix;
        const a = tA[ix] + (tA[ix + 1] - tA[ix]) * u, b = tB[ix] + (tB[ix + 1] - tB[ix]) * u, c = wA[ix] + (wA[ix + 1] - wA[ix]) * u, d = wB[ix] + (wB[ix + 1] - wB[ix]) * u;
        tone[x] = 1 + a + (b - a) * v; warm[x] = c + (d - c) * v;
      }
    } else for (let x = 0; x < W; x++) { const xc = x / ppc; tone[x] = 1 + toneAt(xc, yc); warm[x] = warmAt(xc, yc); }
    const gnd = yc > Hc * 0.8 ? (yc - Hc * 0.8) / (Hc * 0.2) : 0, damp = gnd * gnd * (metal ? 0.5 : 1);
    for (let x = 0; x < W; x++) {
      const i = row + x, h = height[i];
      const dx = (height[x < W - 1 ? i + 1 : i] - height[x > 0 ? i - 1 : i]) * hc;
      const dy = (height[i + dn] - height[i + up]) * hc;
      const nl = Math.sqrt(dx * dx + dy * dy + 1);
      const ndl = (Lz - dx * Lx - dy * Ly) / nl;
      let ao = 0.9 + ((h - bS[i]) * 0.5 + (h - bL[i]) * 0.6) * hK;
      ao = ao < 0.5 ? 0.5 : ao > 1.12 ? 1.12 : ao;
      // cast shadow: march toward the light until nothing within reach could stand higher
      let shd = 0;
      const lim = (reach[rr + (x >> 4)] - h) * hc;
      if (lim > climb[1]) {
        if (x >= inX && y >= inY) {
          for (let d = 1; d <= nS && lim - climb[d] > shd; d++) { const ex = (height[i + mo[d]] - h) * hc - climb[d]; if (ex > shd) { shd = ex; if (shd > 0.22) break; } }
        } else {
          for (let d = 1; d <= nS && lim - climb[d] > shd; d++) {
            const sx = x + mx[d], sy = y + my[d]; if (sx < -1 || sy < -1) break;
            const ex = (height[(sy < 0 ? 0 : sy) * W + (sx < 0 ? 0 : sx)] - h) * hc - climb[d]; if (ex > shd) { shd = ex; if (shd > 0.22) break; }
          }
        }
        shd = shd > 0.22 ? 1 : shd / 0.22;
      }
      const f = ndl / Lz;
      const s = (f < 0.22 ? 0.22 : f > 1.4 ? 1.4 : f) * ao * (1 - 0.36 * shd) * (mul ? mul[i] : 1);
      shade[i] = s;
      let c = (Hz - dx * Hx - dy * Hy) / nl; if (c < 0) c = 0;
      const c2 = c * c, c4 = c2 * c2, c8 = c4 * c4, c16 = c8 * c8, c64 = c16 * c16 * c16 * c16;
      spec[i] = (c64 * c4 * c2 * 1.2 + c8 * c * 0.12) * (1 - 0.7 * shd); // powers 70 and 9
      const o = i * 3;
      const kk = s * (metal ? 1 + spec[i] * 0.8 : 1) * tone[x] * (1 - damp * dampX[x]);
      if (glow) { const t = glow[i] / 255; lit[o] = albedo[o] * kk * (nt[3] + (nt[0] - nt[3]) * t); lit[o + 1] = albedo[o + 1] * kk * (nt[4] + (nt[1] - nt[4]) * t); lit[o + 2] = albedo[o + 2] * kk * (nt[5] + (nt[2] - nt[5]) * t); continue; }
      lit[o] = albedo[o] * kk * (1 + warm[x]); lit[o + 1] = albedo[o + 1] * kk; lit[o + 2] = albedo[o + 2] * kk * (1 - warm[x]);
    }
    // high-frequency tooth of the wall (pits, grain) that still shows through paint
    if (y < H - 1) lumRow(y + 1, l2);
    if (y > 0 && y < H - 1) for (let x = 1; x < W - 1; x++) {
      const i = row + x;
      const avg = (l1[x - 1] + l1[x + 1] + l0[x] + l2[x]) * 0.25;
      const hf = ((l1[x] - avg) / 255 + (height[i] - (height[i - 1] + height[i + 1] + height[i - W] + height[i + W]) * 0.25) * 0.8) * 0.9;
      grain[i] = 1 + (hf < -0.22 ? -0.22 : hf > 0.22 ? 0.22 : hf);
    }
    const t = l0; l0 = l1; l1 = l2; l2 = t;
  }
  return { W, H, ppc, height, shade, spec, lit, grain, hot: g.hot || new Uint8Array(W * H), glow, params, id: surface.id, seed, label: g.label || surface.name };
}
