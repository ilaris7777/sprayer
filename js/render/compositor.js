// Pure compositor: wall + paint (by finish) + masks + paint on masks -> RGBA.
// Runs only over dirty rectangles, so spraying costs little per frame.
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

export function compositeRegion(eng, out, x0, y0, w, h, { masks = true } = {}) {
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
