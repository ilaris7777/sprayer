// The fast wall bake gives the same wall as the plain one it replaced (kept below as the reference), and a wall baked in
// strips by several workers is the same wall as one baked whole. Bigger walls: BAKE_PPC=6 node --test tests/leivonta.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SURFACES, bakeWall, bakeRows, padRows } from '../js/surfaces/index.js';
import { stripCuts, joinStrip } from '../js/surfaces/baker.js';
import { makeNoise } from '../js/shared/noise.js';

function plainBlur(src, W, H, r) {
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H), n = (2 * r + 1) ** 2;
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) {
      let sum = 0; const row = y * W;
      for (let x = -r; x <= r; x++) sum += a[row + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) { tmp[row + x] = sum; sum += a[row + Math.min(W - 1, x + r + 1)] - a[row + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) { out[y * W + x] = sum / n; sum += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; }
    }
    a = out.slice();
  }
  return a;
}
function plainLight(surface, W, H, ppc, seed) {
  const g = surface.generate(W, H, ppc, seed), { albedo, height } = g, params = { ...surface.params, ...(g.params || {}) }, hc = params.heightCm;
  const ll = Math.hypot(-0.45, -0.62, 0.64), Lx = -0.45 / ll, Ly = -0.62 / ll, Lz = 0.64 / ll, hl = Math.hypot(Lx, Ly, Lz + 1), Hx = Lx / hl, Hy = Ly / hl, Hz = (Lz + 1) / hl;
  const shade = new Float32Array(W * H), spec = new Float32Array(W * H), lit = new Uint8ClampedArray(W * H * 3);
  const bS = plainBlur(height, W, H, Math.max(1, Math.round(ppc * 0.3))), bL = plainBlur(height, W, H, Math.max(3, Math.round(ppc * 2.2)));
  const hK = Math.min(1.6, 0.55 + hc * 0.45), lxy = Math.hypot(Lx, Ly), ldx = Lx / lxy, ldy = Ly / lxy, tanL = Lz / lxy, nS = Math.max(4, Math.min(26, Math.round(hc * 1.6 * ppc)));
  const { noise, fbm } = makeNoise((seed ^ 0x51a7e) >>> 0), Hc = H / ppc, metal = params.metal ? 1 : 0, glow = g.glow && params.night ? g.glow : null, nt = params.night;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, h = height[i], xc = x / ppc, yc = y / ppc;
    const dx = (height[y * W + Math.min(W - 1, x + 1)] - height[y * W + Math.max(0, x - 1)]) * hc, dy = (height[Math.min(H - 1, y + 1) * W + x] - height[Math.max(0, y - 1) * W + x]) * hc;
    const nl = Math.hypot(dx, dy, 1), nx = -dx / nl, ny = -dy / nl, nz = 1 / nl;
    const ao = Math.min(1.12, Math.max(0.5, 0.9 + ((h - bS[i]) * 0.5 + (h - bL[i]) * 0.6) * hK));
    let shd = 0;
    for (let d = 1; d <= nS; d++) { const sx = (x + ldx * d + 0.5) | 0, sy = (y + ldy * d + 0.5) | 0; if (sx < 0 || sy < 0) break; shd = Math.max(shd, (height[sy * W + sx] - h) * hc - (d / ppc) * tanL); }
    shd = shd > 0.22 ? 1 : shd / 0.22;
    const s = shade[i] = Math.min(1.4, Math.max(0.22, (nx * Lx + ny * Ly + nz * Lz) / Lz)) * ao * (1 - 0.36 * shd) * (g.lightMul ? g.lightMul[i] : 1);
    const ndh = Math.max(0, nx * Hx + ny * Hy + nz * Hz);
    spec[i] = (ndh ** 70 * 1.2 + ndh ** 9 * 0.12) * (1 - 0.7 * shd);
    const tone = 1 + (fbm(xc * 0.018 + 7, yc * 0.022 + 3, 3) - 0.5) * (metal ? 0.1 : 0.16) + (noise(xc * 0.09 + 40, yc * 0.07) - 0.5) * 0.04, warm = (fbm(xc * 0.012 + 90, yc * 0.015, 2) - 0.5) * 0.07;
    const gnd = yc > Hc * 0.8 ? (yc - Hc * 0.8) / (Hc * 0.2) : 0, damp = gnd * gnd * (0.1 + 0.16 * noise(xc * 0.06 + 5, 2.5)) * (metal ? 0.5 : 1);
    const kk = s * (metal ? 1 + spec[i] * 0.8 : 1) * tone * (1 - damp), t = glow ? glow[i] / 255 : 0;
    const m = glow ? [0, 1, 2].map((c) => nt[3 + c] + (nt[c] - nt[3 + c]) * t) : [1 + warm, 1, 1 - warm];
    for (let c = 0; c < 3; c++) lit[i * 3 + c] = albedo[i * 3 + c] * kk * m[c];
  }
  const grain = new Float32Array(W * H), lum = (j) => albedo[j * 3] * 0.3 + albedo[j * 3 + 1] * 0.55 + albedo[j * 3 + 2] * 0.15;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, hf = (lum(i) - (lum(i - 1) + lum(i + 1) + lum(i - W) + lum(i + W)) * 0.25) / 255 + (height[i] - (height[i - 1] + height[i + 1] + height[i - W] + height[i + W]) * 0.25) * 0.8;
    grain[i] = 1 + Math.max(-0.22, Math.min(0.22, hf * 0.9));
  }
  return { height, shade, spec, lit, grain, hot: g.hot || new Uint8Array(W * H), glow };
}
const worst = (a, b) => { assert.equal(a.length, b.length); let m = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (!(d <= m)) m = d; } return m; };
const FIELDS = ['height', 'shade', 'spec', 'lit', 'grain', 'hot', 'glow'];
const ppc = +process.env.BAKE_PPC || 2, W = Math.round(180 * ppc), H = Math.round(110 * ppc);

for (const S of SURFACES) test(`seinä ${S.id}: sama kuva kuin ennen, kokonaan ja kaistoina`, () => {
  const seed = 1234, ref = plainLight(S, W, H, ppc, seed), wall = bakeWall(S, W, H, ppc, seed);
  for (const f of FIELDS) if (ref[f] || wall[f]) assert.ok(worst(ref[f], wall[f]) <= (f === 'lit' ? 1 : 1e-5), `${S.id} ${f}: ${worst(ref[f], wall[f])}`);
  const pad = padRows(ppc); let joined = null;
  for (const [a, b] of stripCuts(H, 3, pad)) joined = joinStrip(joined, bakeRows(S, W, H, ppc, seed, a, b), W, H, a);
  assert.equal(joined.H, H);
  for (const f of FIELDS) if (wall[f]) assert.equal(worst(wall[f], joined[f]), 0, `${S.id} ${f} kaistoina`);
});
