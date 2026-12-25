// Pure compositor: wall + paint (by finish) + masks + paint on masks -> RGBA.
// Runs only over dirty rectangles, so spraying costs little per frame.
//
// Two looks, one picture source (the stored paint never changes):
//   compositeClassic  the original look ("Hieno maali" off in Asetukset)
//   fineRegion        the finer look: mist instead of static, runs with body, fresh paint that is wet
//                     and dries, chrome that bends and dulls with the wall, a sheen on gloss, living neon
// Walls and engines under 4.5 px/cm (quality matala, the menu, model pictures) get the finer
// finishes but skip the neighbourhood work (mist, 1 px relief, wetness).
// The WebGL path (gl-compositor.js) runs the same maths: change both, then tools/glcomptest.mjs.
const MAT = [
  null,
  [226, 208, 158], // 1 tape
  [158, 117, 72],  // 2 cardboard
  [205, 198, 182], // 3 stencil card
];

// Room light: brighter and a touch warmer from the upper left, falling off toward the ground and the far corner.
const LIGHT = new Map();
function lightOf(W, H) {
  const k = W + 'x' + H; let L = LIGHT.get(k);
  if (!L) {
    const col = new Float32Array(W), row = new Float32Array(H);
    for (let x = 0; x < W; x++) { const u = x / W; col[x] = 1.035 - 0.07 * u * u - 0.03 * Math.pow(Math.abs(u - 0.5) * 2, 4); }
    for (let y = 0; y < H; y++) { const v = y / H; row[y] = 1.05 - 0.09 * v - 0.07 * Math.pow(v, 5) - 0.02 * Math.pow(1 - v, 6); }
    LIGHT.set(k, L = { col, row });
  }
  return L;
}
// highlight strength of the paint film per finish: matte, gloss, chrome, neon, candy, emulsion, sticker
const FILM_SPEC = [0.35, 1.5, 2.2, 0.3, 1.7, 0.15, 0];

function compositeClassic(eng, out, x0, y0, w, h, masks) {
  const { W, rgba, fin, ov, mask, mat } = eng;
  const wall = eng.wall;
  const lit = wall.lit, shade = wall.shade, spec = wall.spec, ppc = wall.ppc, grain = wall.grain;
  const glow = wall.glow, nt = wall.params && wall.params.night; // night walls: paint takes the lamp's warm/cool tint too
  const H = eng.H, sh = Math.max(2, Math.round(ppc * 0.5)), sh2 = sh * (W + 1);
  const th = eng.th, N = W * H, rd = Math.max(1, Math.round(ppc / 4)), rdW = rd * W, rc = Math.max(2, Math.round(ppc * 0.6)), rcW = rc * W;
  const { col: Lc, row: Lr } = lightOf(W, H);
  for (let y = y0; y < y0 + h; y++) {
    const yc = y / ppc, ly = Lr[y];
    for (let x = x0; x < x0 + w; x++) {
      const i = y * W + x, o = i * 4, l = i * 3;
      let r = lit[l], g = lit[l + 1], b = lit[l + 2];
      const A = rgba[o + 3];
      if (A > 0) {
        const a = A / 255, f = fin[i], s = f === 6 ? 1 + (shade[i] - 1) * 0.22 : (f === 5 ? 1 + (shade[i] - 1) * 0.75 : shade[i]) * (grain ? 1 + (grain[i] - 1) * (f === 5 ? 0.42 - a * 0.22 : (0.55 - a * 0.25) * (1 - 0.6 * Math.min(1, th[i] * 0.35))) : 1);
        let pr = rgba[o], pg = rgba[o + 1], pb = rgba[o + 2];
        // the paint film: thick paint is richer and smoother, and its ridges catch the light from the upper left
        let hi = 0;
        if (th && f !== 6) {
          const t = th[i], tn = t > 5 ? 1 : t * 0.2;
          const body = 1.03 - 0.1 * tn;
          let rel = 0;
          if (i - rcW - rc >= 0 && i + rcW + rc < N) {
            // fine orange peel plus the broader ridges of strokes and runs
            let gx = (th[i + rc] - th[i - rc]) + 0.5 * (th[i + rc - rcW] - th[i - rc - rcW] + th[i + rc + rcW] - th[i - rc + rcW]);
            let gy = (th[i + rcW] - th[i - rcW]) + 0.5 * (th[i + rcW - rc] - th[i - rcW - rc] + th[i + rcW + rc] - th[i - rcW + rc]);
            // the even stipple of a fill stays flat; only real ridges (stroke edges, runs, pools) are modelled
            gx = gx > 0.5 ? gx - 0.5 : gx < -0.5 ? gx + 0.5 : 0; gy = gy > 0.5 ? gy - 0.5 : gy < -0.5 ? gy + 0.5 : 0;
            rel = (gx * 0.5 + gy * 0.72) * 0.06; // film rising toward the lower right faces the light
            rel = rel / (1 + Math.abs(rel) * 4.5); // soft shoulder: pools and beads round off instead of splitting into a light and a dark half
          }
          const k = body * (1 + rel * (f === 5 ? 0.5 : 1));
          pr *= k; pg *= k; pb *= k;
          if (rel > 0.02) hi = (rel - 0.02) * 150 * FILM_SPEC[f] * a;
        }
        switch (f) {
          case 0: case 5: case 6: pr *= s; pg *= s; pb *= s; break;
          case 1: case 4: { const sp = spec[i] * 150; pr = pr * s + sp; pg = pg * s + sp; pb = pb * s + sp; break; }
          case 2: {
            const t = (yc / 26 + 0.18 * Math.sin(x / ppc * 0.06)) % 1;
            const env = t < 0.52 ? 1.22 - t * 0.55 : 0.5 + (t - 0.52) * 0.75;
            const sp = spec[i] * 260, ss = Math.sqrt(s);
            pr = pr * env * ss + sp; pg = pg * env * ss + sp; pb = pb * env * ss + sp; break;
          }
          case 3: { const k = 0.88 + 0.22 * s; pr = pr * k + 8; pg = pg * k + 8; pb = pb * k + 8; break; }
        }
        if (glow && nt) { const t = glow[i] / 255; pr *= nt[3] + (nt[0] - nt[3]) * t; pg *= nt[4] + (nt[1] - nt[4]) * t; pb *= nt[5] + (nt[2] - nt[5]) * t; }
        r += (pr - r) * a + hi; g += (pg - g) * a + hi; b += (pb - b) * a + hi;
      }
      if (masks) {
        const m = mask[i];
        // soft contact shadow: masks are lit from the upper left
        if (m < 200 && x >= sh && y >= sh && mask[i - sh2] > 128) {
          const q = 1 - 0.28 * (1 - m / 255);
          r *= q; g *= q; b *= q;
        }
        if (m > 0) {
          const id = mat[i], c = MAT[id] || MAT[1];
          let tex = 0.93 + ((x * 7 + y * 13) % 11) * 0.012;
          if (id === 3) tex *= 0.97 + 0.03 * Math.sin(x * 0.7 + Math.sin(y * 0.11 + x * 0.02) * 4) + ((x * 31 + y * 17) % 7) * 0.006; // waxed card fibres
          if (id === 2) tex *= 0.92 + 0.08 * Math.sin(y * 1.7); // corrugated cardboard
          // cut edge: a thin darker rim where the sheet ends
          if (m > 128 && x > 0 && y > 0 && x < W - 1 && y < H - 1 && (mask[i - 1] < 64 || mask[i + 1] < 64 || mask[i - W] < 64 || mask[i + W] < 64)) tex *= 0.62;
          const k = m / 255;
          r += (c[0] * tex - r) * k; g += (c[1] * tex - g) * k; b += (c[2] * tex - b) * k;
          const oa = ov[o + 3];
          if (oa > 0) {
            const q = oa / 255;
            r += (ov[o] - r) * q; g += (ov[o + 1] - g) * q; b += (ov[o + 2] - b) * q;
          }
        }
      }
      const lx = Lc[x] * ly;
      out[o] = r * lx * (lx > 1 ? 1 + (lx - 1) * 0.25 : 1); out[o + 1] = g * lx; out[o + 2] = b * lx * (lx < 1 ? 1 + (1 - lx) * 0.2 : 1); out[o + 3] = 255;
    }
  }
}
// ---- "Hieno maali" ----
let FINE = true;
export function setFine(on) { FINE = on !== false; }
export const isFine = () => FINE;
// 0 = the original look, 1 = finer finishes only (coarse pixels), 2 = everything
export const fineLevel = (ppc) => (!FINE ? 0 : ppc < 4.5 ? 1 : 2);

// one-hot finish weights, 10 bits each: metal (chrome), gloss (gloss, candy), neon; summed over 3 x 3 px by paint cover
const ZW = new Int32Array([0, 1, 1 << 10, 1 << 20, 1, 0, 0, 0]); // filled below by finish: matte, gloss, chrome, neon, candy, emulsion, sticker
ZW[1] = 1 << 10; ZW[2] = 1; ZW[3] = 1 << 20; ZW[4] = 1 << 10;
// how much a pixel becomes the mean of its 3 x 3 px, by their mean cover (0..1020): dense paint is mist, sparse dust keeps its specks
const MIST = new Float32Array(1024).map((_, k) => { let t = (k / 1020 - 0.1) / 0.4; t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t) * 0.88; });

// Reflections: tables that only depend on the size and the smoothness of the wall.
export const CHROME_CM = 26, CHROME_N = 1024;
const sm01 = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// the horizon in the chrome at phase t (0..1): sky above, ground below, soft edges of half width e, contrast c
export function chromeEnv(t, e, c) {
  const sky = (q) => 1.22 - q * 0.55, ground = (q) => 0.5 + (q - 0.52) * 0.75;
  let v = t < 0.76 ? sky(t) + (ground(t) - sky(t)) * sm01((t - 0.52 + e) / (2 * e)) : ground(t) + (sky(t - 1) - ground(t)) * sm01((t - 1 + e) / (2 * e));
  if (t < e) v = ground(t + 1) + (sky(t) - ground(t + 1)) * sm01((t + e) / (2 * e));
  return 0.9 + (v - 0.9) * c;
}
export const roughOf = (wall) => (wall.params && wall.params.rough != null ? wall.params.rough : 0.14);
// half width of the horizon's edge and its contrast: a smooth sheet mirrors, a rough wall only shines
export function reflParams(wall) {
  const rough = roughOf(wall);
  return { e: Math.max(1.5 / (CHROME_CM * wall.ppc), 0.008 + 0.16 * rough * rough), c: Math.max(0.15, 1 - 1.1 * Math.max(0, rough - 0.08)) };
}
const REFL = new WeakMap();
function reflOf(wall, W, H, ppc) {
  let R = REFL.get(wall);
  if (!R || R.W !== W) {
    const { e, c } = reflParams(wall);
    const env = new Float32Array(CHROME_N + 1).map((_, k) => chromeEnv(k / CHROME_N, e, c));
    const wave = new Float32Array(W), gx = new Float32Array(W), gy = new Float32Array(H);
    for (let x = 0; x < W; x++) { const xc = x / ppc, u = x / W; wave[x] = 0.18 * Math.sin(xc * 0.06) + 0.03 * Math.sin(xc * 0.17 + 1.3); gx[x] = 1 - 0.55 * u * u; }
    for (let y = 0; y < H; y++) { const v = y / H; gy[y] = 1.12 - 0.72 * v; }
    const L = Math.ceil(W * 0.8 + H * 0.6) + 512, st = new Float32Array(L);
    for (let q = 0; q < L; q++) { const c = (q - 256) / ppc; st[q] = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(c * 0.105 + 1.1 * Math.sin(c * 0.043)), 3); }
    REFL.set(wall, R = { W, env, wave, gx, gy, st, e, c });
  }
  return R;
}

// scratch rows (rings of 4 and 16 rows), grown when a wider rectangle comes
let SN = 0, HX = null, HY = null, HZ = null, HF = null, VF = null, WR = null;
function scratch(n) {
  if (n <= SN) return;
  SN = n + 256;
  HX = new Int32Array(SN * 4); HY = new Int32Array(SN * 4); HZ = new Int32Array(SN * 4);
  HF = new Float32Array(SN * 16); VF = new Float32Array(SN); WR = new Float32Array(SN);
}
const clampRow = (y, H) => (y < 0 ? 0 : y >= H ? H - 1 : y);
// 1-2-1 sums along one row: premultiplied colour in packed 16 bit fields (X = B|R, Y = G|A) and the finish weights.
// Entry k is the pixel x0 - 1 + k. Returns true when the row has other finishes than matte.
function sumRow(y, x0, n, W, H, P, fin) {
  const b = (y & 3) * SN, r0 = clampRow(y, H) * W, X = HX, Y = HY, Z = HZ;
  let pX = 0, pY = 0, pZ = 0, cX = 0, cY = 0, cZ = 0, any = 0;
  for (let k = -2; k < n; k++) {
    let x = x0 + k; if (x < 0) x = 0; else if (x >= W) x = W - 1;
    const u = P[r0 + x], a = u >>> 24, z = (a >>> 2) * ZW[fin[r0 + x]];
    const nX = (Math.imul(u & 0xff00ff, a) >>> 6) & 0x3ff03ff, nY = ((Math.imul((u >>> 8) & 255, a) >>> 6) << 16) | (a << 2);
    if (k >= 0) { X[b + k] = (pX + (cX << 1) + nX) | 0; Y[b + k] = (pY + (cY << 1) + nY) | 0; Z[b + k] = (pZ + (cZ << 1) + z) | 0; }
    pX = cX; pY = cY; pZ = cZ; cX = nX; cY = nY; cZ = z; any |= z;
  }
  return any !== 0;
}
// The film along one row, summed over 7 px (x-3 .. x+3). Entry k is the pixel x0 - 1 + k.
function filmRow(y, x0, n, W, H, th) {
  const b = (y & 15) * SN, r0 = clampRow(y, H) * W, F = HF;
  let s = 0; for (let j = -4; j <= 2; j++) s += th[r0 + clampRow(x0 + j, W)];
  if (x0 >= 4 && x0 + n + 3 <= W) for (let k = 0, i = r0 + x0; k < n; k++, i++) { F[b + k] = s; s += th[i + 3] - th[i - 4]; }
  else for (let k = 0; k < n; k++) { F[b + k] = s; s += th[r0 + clampRow(x0 + 3 + k, W)] - th[r0 + clampRow(x0 - 4 + k, W)]; }
}
const I255 = 1 / 255, DZ = 0.13;
const hash01 = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 8) / 16777216; };

function fineRegion(eng, O, x0, y0, w, h, masks, lv, D) {
  const { W, H, rgba, fin, ov, mask, mat, th } = eng, wall = eng.wall;
  const { lit, shade, spec, grain, ppc } = wall, glow = wall.glow, nt = glow && wall.params ? wall.params.night : null;
  const full = lv > 1, N = W * H, P = new Int32Array(rgba.buffer, rgba.byteOffset, N);
  const { col: Lc, row: Lr } = lightOf(W, H), { env, wave, gx: HG, gy: VG, st: STR } = reflOf(wall, W, H, ppc);
  const sh = Math.max(2, Math.round(ppc * 0.5)), sh2 = sh * (W + 1), rc = Math.max(2, Math.round(ppc * 0.6)), rcW = rc * W;
  // film sums hold the pixels x0 - m .. x0 + w - 1 + m; F1: slope per 1/6 cm, F2: broad ridge, F3: the broad slope in units of F1
  const m = rc + 1, n = w + 2, nf = w + 2 * m, F1 = ppc / 84, F2 = 2 / 7, F3 = ppc / (24 * rc), F4 = 2.5 * F3 * F3;
  scratch(nf + 8);
  let z0 = false, z1 = false, z2 = false;
  if (full) {
    z1 = sumRow(y0 - 1, x0, n, W, H, P, fin); z2 = sumRow(y0, x0, n, W, H, P, fin);
    for (let y = y0 - rc; y < y0 + rc; y++) filmRow(y, x0 - m + 1, nf, W, H, th);
    for (let k = 0; k < nf; k++) { const x = clampRow(x0 - m + k, W); let s = 0; for (let j = -4; j <= 2; j++) s += th[clampRow(y0 + j, H) * W + x]; VF[k] = s; } // film over y-4 .. y+2, moved on row by row
  }
  const X = HX, Y = HY, Z = HZ, V = VF, F = HF;
  for (let y = y0; y < y0 + h; y++) {
    const ly = Lr[y], row = y * W, vg = VG[y] * 24, py = y / ppc / CHROME_CM;
    let sp = false;
    if (full) {
      z0 = z1; z1 = z2; z2 = sumRow(y + 1, x0, n, W, H, P, fin); sp = z0 || z1 || z2;
      filmRow(y + rc, x0 - m + 1, nf, W, H, th);
      const a = clampRow(y - 4, H) * W, b = clampRow(y + 3, H) * W;
      if (x0 >= m && x0 + w + m <= W) for (let k = 0, i = a + x0 - m, j = b + x0 - m; k < nf; k++) V[k] += th[j + k] - th[i + k];
      else for (let k = 0; k < nf; k++) { const x = clampRow(x0 - m + k, W); V[k] += th[b + x] - th[a + x]; }
    }
    const b0 = ((y - 1) & 3) * SN, b1 = (y & 3) * SN, b2 = ((y + 1) & 3) * SN;
    const f0 = ((y - 1) & 15) * SN + m, f2 = ((y + 1) & 15) * SN + m, fa = ((y - rc) & 15) * SN + m, fb = ((y + rc) & 15) * SN + m;
    const wetRow = D !== null && D.row(y, x0, w, WR);
    for (let k = 0; k < w; k++) {
      const x = x0 + k, i = row + x, l = i * 3;
      let r = lit[l], g = lit[l + 1], b = lit[l + 2], neonLit = 0;
      let a = 0, pr = 0, pg = 0, pb = 0, T = 0, rf = 0, cm = 0, gl = 0, nm = 0, gx = 0, gy = 0, g2 = 0;
      const f = fin[i];
      if (full) {
        const fx = (V[k + m + 1] - V[k + m - 1]) * F1, fy = (F[f2 + k] - F[f0 + k]) * F1;
        gx = (V[k + m + rc] - V[k + m - rc]) * F2; gy = (F[fb + k] - F[fa + k]) * F2;
        // slope of the film at this very pixel, faded where the film slopes broadly: runs, beads and cut edges
        g2 = fx * fx + fy * fy; rf = (fx * 0.55 + fy * 0.8) * g2 / (g2 + (gx * gx + gy * gy) * F4 + 1e-6); rf = rf > DZ ? rf - DZ : rf < -DZ ? rf + DZ : 0;
        if (rf < 0) { const q = rf < -0.6 ? 0.6 : 1 + rf * 0.65; r *= q; g *= q; b *= q; } // its small contact shadow down-right
        const yy = (Y[b0 + k + 1] + (Y[b1 + k + 1] << 1) + Y[b2 + k + 1]) | 0, SA = yy & 0xffff;
        if (SA !== 0) {
          const xx = (X[b0 + k + 1] + (X[b1 + k + 1] << 1) + X[b2 + k + 1]) | 0, u = P[i], a8 = u >>> 24;
          T = th[i];
          let t = MIST[SA >> 4];
          if (g2 > 0.03) t *= 1 - 0.7 * (g2 > 0.13 ? 1 : (g2 - 0.03) * 10); // hard edges and runs stay crisp
          if (f > 4) t *= f === 5 ? 0.3 : 0; // print and emulsion keep their own sharp pixels
          const qa = (1 - t) * a8 * I255, t4 = t * 4 * I255;
          a = qa + SA * t4 * 0.00390625;
          pr = (u & 255) * qa + (xx & 0xffff) * t4; pg = ((u >>> 8) & 255) * qa + (yy >>> 16) * t4; pb = ((u >>> 16) & 255) * qa + (xx >>> 16) * t4;
          if (sp && f < 5) { const zz = (Z[b0 + k + 1] + (Z[b1 + k + 1] << 1) + Z[b2 + k + 1]) | 0; if (zz !== 0) { const q = 16 / SA; cm = (zz & 1023) * q; gl = ((zz >>> 10) & 1023) * q; nm = (zz >>> 20) * q; } }
          if (rf !== 0) rf = f > 4 ? 0 : rf * 1.1 / (1 + (rf < 0 ? -rf : rf) * 2.6);
        }
      } else {
        const u = P[i], a8 = u >>> 24;
        if (a8 !== 0) {
          a = a8 * I255; pr = (u & 255) * a; pg = ((u >>> 8) & 255) * a; pb = ((u >>> 16) & 255) * a; T = th[i]; cm = f === 2 ? 1 : 0; gl = f === 1 || f === 4 ? 1 : 0; nm = f === 3 ? 1 : 0;
          if (f !== 6 && i - rcW - rc >= 0 && i + rcW + rc < N) {
            gx = (th[i + rc] - th[i - rc]) + 0.5 * (th[i + rc - rcW] - th[i - rc - rcW] + th[i + rc + rcW] - th[i - rc + rcW]);
            gy = (th[i + rcW] - th[i - rcW]) + 0.5 * (th[i + rcW - rc] - th[i - rcW - rc] + th[i + rcW + rc] - th[i - rcW + rc]);
          }
        }
      }
      if (a > 0.002) {
        const wv = wetRow ? WR[k] : 0;
        const fg = f > 4 ? 0 : 0.05 + 0.95 * gl + (1 - gl) * 0.8 * wv; // glossiness now: fresh paint shines like gloss
        // the film: thick paint is richer, its ridges catch the light from the upper left
        let hi = 0, q = 1;
        if (f !== 6) {
          gx = gx > 0.5 ? gx - 0.5 : gx < -0.5 ? gx + 0.5 : 0; gy = gy > 0.5 ? gy - 0.5 : gy < -0.5 ? gy + 0.5 : 0;
          let rel = (gx * 0.5 + gy * 0.72) * 0.06; if (rel !== 0) rel = rel / (1 + (rel < 0 ? -rel : rel) * 4.5);
          q = (1.03 - (T > 5 ? 0.1 : T * 0.02)) * (1 + rel * (f === 5 ? 0.5 : 1)) * (1 + rf);
          if (rel > 0.02 || rf > 0.03) {
            const fs = (f === 5 ? 0.15 : 0.3 + 1.25 * fg + 1.9 * cm + wv) * a;
            if (rel > 0.02) hi = (rel - 0.02) * 150 * fs;
            if (rf > 0.03) hi += (rf - 0.03) * 140 * fs;
          }
        }
        // relief of the wall: reads through a thin coat, a third coat fills most of it
        const fill = T > 0.8 ? (T > 2.05 ? 0.5 : (T - 0.8) * 0.4) : 0;
        q *= 1 + (shade[i] - 1) * (f === 6 ? 0.22 : f === 5 ? 0.75 : 1 - fill) * (1 - 0.5 * cm);
        if (grain && f !== 6) q *= 1 + (grain[i] - 1) * (f === 5 ? 0.42 - a * 0.22 : (0.55 - a * 0.25) * (1 - (T > 2.5 ? 0.75 : T * 0.3)) * (1 - 0.6 * wv)); // wet film levels out
        if (wv !== 0) q *= 1 - 0.14 * wv;
        if (cm > 0) {
          // chrome: the horizon bends with the film and with the wall; metal flakes glitter
          const e = 2 * W, j = i > e && i + e < N ? (shade[i] + shade[i - 2] + shade[i + 2] + shade[i - e] + shade[i + e]) * 0.2 : 1, c = j > 1.06 ? 1.06 - j : j < 0.94 ? 0.94 - j : 0;
          let t = py + wave[x] + (gx * 0.3 + gy) * 0.012 + c * 0.35; t -= Math.floor(t);
          const hs = hash01(x, y), ev = env[(t * CHROME_N) | 0] * (0.97 + hs * 0.06);
          q *= 1 + cm * (ev - 1);
          hi += cm * a * (spec[i] * 110 + (hs > 0.9965 ? 60 * ev : 0));
          const mx = pr > pg ? (pr > pb ? pr : pb) : pg > pb ? pg : pb, mn = pr < pg ? (pr < pb ? pr : pb) : pg < pb ? pg : pb;
          if (mn > 0.25 * mx) { // tinted metal (candy over chrome): the reflection takes the colour
            const v = (mx - mn) / mx * 4, z = 1 + cm * (mn / mx - 0.25) * 0.9 * (v > 1 ? 1 : v); pr = mx - (mx - pr) * z; pg = mx - (mx - pg) * z; pb = mx - (mx - pb) * z;
          }
        }
        pr *= q; pg *= q; pb *= q;
        if (nm > 0) {
          // neon: glows over a light base, stays muted over a dark one
          const mx = pr > pg ? (pr > pb ? pr : pb) : pg > pb ? pg : pb, mn = pr < pg ? (pr < pb ? pr : pb) : pg < pb ? pg : pb;
          let v = (mx * I255 / a - 0.5) * 2.5; v = (v < 0 ? 0 : v > 1 ? 1 : v) * nm;
          const c = mn > 0.2 * mx ? 1 + 1.6 * v * (mn / mx - 0.2) : 1, z = 1 + 0.1 * v;
          pr = (mx - (mx - pr) * c) * z; pg = (mx - (mx - pg) * c) * z; pb = (mx - (mx - pb) * c) * z;
          neonLit = v * a;
        }
        if (fg > 0.06) {
          // gloss: deeper colour and the soft light of the sky, bent by the film
          const c = 1 + 0.08 * fg + 0.12 * wv, v = pr * 0.3 + pg * 0.59 + pb * 0.11, z = 1 - 0.03 * fg;
          pr = (v + (pr - v) * c) * z; pg = (v + (pg - v) * c) * z; pb = (v + (pb - v) * c) * z;
          hi += fg * (1 + 1.1 * wv) * a * (vg * HG[x] * STR[(x * 0.8 + y * 0.6 + (gx * 0.8 + gy * 0.6) * 1.5 + 256) | 0] + spec[i] * 130);
        }
        if (nt) {
          const t = glow[i] * I255, z = 0.55 * neonLit; let ar = nt[3] + (nt[0] - nt[3]) * t, ag = nt[4] + (nt[1] - nt[4]) * t, ab = nt[5] + (nt[2] - nt[5]) * t;
          ar += (1 - ar) * z; ag += (1 - ag) * z; ab += (1 - ab) * z; pr = (pr + hi) * ar; pg = (pg + hi) * ag; pb = (pb + hi) * ab; hi = 0;
        }
        const na = 1 - a;
        r = r * na + pr + hi; g = g * na + pg + hi; b = b * na + pb + hi;
      }
      if (masks) {
        const mk = mask[i];
        if (mk < 200 && x >= sh && y >= sh && mask[i - sh2] > 128) { const q = 1 - 0.28 * (1 - mk / 255); r *= q; g *= q; b *= q; }
        if (mk > 0) {
          const id = mat[i], c = MAT[id] || MAT[1], o = i * 4;
          let tex = 0.93 + ((x * 7 + y * 13) % 11) * 0.012;
          if (id === 3) tex *= 0.97 + 0.03 * Math.sin(x * 0.7 + Math.sin(y * 0.11 + x * 0.02) * 4) + ((x * 31 + y * 17) % 7) * 0.006;
          if (id === 2) tex *= 0.92 + 0.08 * Math.sin(y * 1.7);
          if (mk > 128 && x > 0 && y > 0 && x < W - 1 && y < H - 1 && (mask[i - 1] < 64 || mask[i + 1] < 64 || mask[i - W] < 64 || mask[i + W] < 64)) tex *= 0.62;
          const q = mk / 255; r += (c[0] * tex - r) * q; g += (c[1] * tex - g) * q; b += (c[2] * tex - b) * q;
          const oa = ov[o + 3];
          if (oa > 0) { const z = oa / 255; r += (ov[o] - r) * z; g += (ov[o + 1] - g) * z; b += (ov[o + 2] - b) * z; }
          neonLit *= 1 - q;
        }
      }
      let lx = Lc[x] * ly;
      if (lx > 1) r *= lx * (1 + (lx - 1) * 0.25); else { if (neonLit > 0) lx += (1 - lx) * 0.65 * neonLit; r *= lx; b *= 1 + (1 - lx) * 0.2; }
      g *= lx; b *= lx;
      O[i] = -16777216 | ((b > 255 ? 255 : (b + 0.5) | 0) << 16) | ((g > 255 ? 255 : (g + 0.5) | 0) << 8) | (r > 255 ? 255 : (r + 0.5) | 0);
    }
  }
}

// ---- entry ----
// Bare tiles (no paint, no mask near) are copied from the finished picture of the bare wall.
const BARE = new WeakMap(), BARE_MAX = 6.2e6; // bigger walls (ultra) are computed instead: the copy would take 32 MB
function bareOf(wall, W, H) {
  let B = BARE.get(wall);
  if (!B || B.W !== W) BARE.set(wall, B = { W, px: new Int32Array(W * H), done: new Uint8Array(Math.ceil(W / 32) * Math.ceil(H / 32)) });
  return B;
}
function bareRect(wall, out, W, H, x0, y0, x1, y1) { // the unpainted wall in the room light, as compositeClassic draws it
  const lit = wall.lit, { col: Lc, row: Lr } = lightOf(W, H);
  for (let y = y0; y < y1; y++) for (let x = x0, i = y * W + x0, ly = Lr[y]; x < x1; x++, i++) {
    const o = i * 4, l = i * 3, lx = Lc[x] * ly;
    out[o] = lit[l] * lx * (lx > 1 ? 1 + (lx - 1) * 0.25 : 1); out[o + 1] = lit[l + 1] * lx; out[o + 2] = lit[l + 2] * lx * (lx < 1 ? 1 + (1 - lx) * 0.2 : 1); out[o + 3] = 255;
  }
}
function isBare(P, mask, W, H, x0, y0, x1, y1, sh) {
  const a0 = Math.max(0, y0 - 3), a1 = Math.min(H, y1 + 3), b0 = Math.max(0, x0 - 3), b1 = Math.min(W, x1 + 3); // the shadow of a run reaches 3 px
  for (let y = a0; y < a1; y++) for (let i = y * W + b0, e = y * W + b1; i < e; i++) if (P[i] >>> 24) return false;
  if (sh) for (let y = Math.max(0, y0 - sh); y < y1; y++) for (let i = y * W + Math.max(0, x0 - sh), e = y * W + x1; i < e; i++) if (mask[i]) return false;
  return true;
}
export function compositeRegion(eng, out, x0, y0, w, h, { masks = true, wet = masks } = {}) {
  const { W, H, wall } = eng, lv = fineLevel(wall.ppc), D = wet && lv > 1 && eng.drying ? eng.drying : null;
  const x1 = Math.min(W, x0 + w), y1 = Math.min(H, y0 + h), sh = masks ? Math.max(2, Math.round(wall.ppc * 0.5)) : 0;
  const P = new Int32Array(eng.rgba.buffer, eng.rgba.byteOffset, W * H), O = new Int32Array(out.buffer, out.byteOffset, W * H);
  const B = W * H <= BARE_MAX ? bareOf(wall, W, H) : null, tw = Math.ceil(W / 32);
  for (let ya = y0; ya < y1;) {
    const yb = Math.min(y1, ((ya >> 5) + 1) << 5);
    let run = -1; // start of the painted run being collected
    for (let xa = x0; xa < x1;) {
      const xb = Math.min(x1, ((xa >> 5) + 1) << 5);
      if (isBare(P, eng.mask, W, H, xa, ya, xb, yb, sh)) {
        if (run >= 0) { paintRun(eng, out, O, run, ya, xa - run, yb - ya, masks, lv, D); run = -1; }
        if (B) {
          const t = (ya >> 5) * tw + (xa >> 5), tx = (xa >> 5) << 5, ty = (ya >> 5) << 5;
          if (!B.done[t]) { B.done[t] = 1; bareRect(wall, B.out || (B.out = new Uint8ClampedArray(B.px.buffer)), W, H, tx, ty, Math.min(W, tx + 32), Math.min(H, ty + 32)); }
          for (let y = ya; y < yb; y++) for (let i = y * W + xa, e = y * W + xb; i < e; i++) O[i] = B.px[i];
        } else bareRect(wall, out, W, H, xa, ya, xb, yb);
      } else if (run < 0) run = xa;
      xa = xb;
    }
    if (run >= 0) paintRun(eng, out, O, run, ya, x1 - run, yb - ya, masks, lv, D);
    ya = yb;
  }
}
function paintRun(eng, out, O, x0, y0, w, h, masks, lv, D) {
  if (lv) fineRegion(eng, O, x0, y0, w, h, masks, lv, D); else compositeClassic(eng, out, x0, y0, w, h, masks);
}
