import { makeNoise } from '../shared/noise.js';
import { mulberry32, hash2 } from '../shared/random.js';
import { makeCanvas, rowsOf, tooth, wash, pits, runs, crack, TS, TM } from './kit.js';

// Buffed legal wall, built in layers like the real thing:
// 1) precast concrete panels with seams, form-tie holes, aggregate and pores
// 2) generations of old graffiti (bubble strokes with outlines)
// 3) buff: roller passes of grey/beige paint in overlapping patches, each pass
//    with roller-nap stipple, ridge lines at its edges and ragged ends; thin
//    coats let the old pieces ghost through
// 4) weathering: water streaks from the top, grime and splash at the bottom
// Everything is worked out row by row: slow fields come from kit's row lattices,
// one-dimensional ones from tables, the grain from soft tooth tiles.
export const buff = {
  id: 'buff', name: 'Buffattu seinä', group: 'Betoni',
  params: { rough: 0.14, absorb: 0.18, dripMul: 1.0, heightCm: 0.22, bleed: 0.0, metal: 0 },
  generate(W, H, ppc, seed) {
    const { noise, fbm } = makeNoise(seed);
    const rng = mulberry32(seed ^ 0x5bd1);
    const Wc = W / ppc, Hc = H / ppc;

    // --- 2) old graffiti layer: strokes filled row by row as capsules
    const old = new Uint8Array(W * H); // 0 none, else 1 + colour index
    const OLD_COLS = [[214, 52, 60], [40, 110, 200], [250, 200, 40], [60, 170, 90], [235, 120, 40], [150, 70, 170], [240, 240, 235], [30, 30, 34], [24, 24, 28], [20, 20, 24]];
    const capsule = (ax, ay, bx, by, rc, id) => {
      const x1 = ax * ppc, y1 = ay * ppc, x2 = bx * ppc, y2 = by * ppc, r = rc * ppc, r2 = r * r;
      const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, ox = -dy / l * r, oy = dx / l * r;
      const Y0 = Math.max(0, Math.ceil(Math.min(y1, y2) - r)), Y1 = Math.min(H - 1, Math.floor(Math.max(y1, y2) + r));
      for (let y = Y0; y <= Y1; y++) {
        let a = Infinity, b = -Infinity;
        const c1 = r2 - (y - y1) * (y - y1), c2 = r2 - (y - y2) * (y - y2);
        if (c1 >= 0) { const q = Math.sqrt(c1); a = x1 - q; b = x1 + q; }
        if (c2 >= 0) { const q = Math.sqrt(c2); a = Math.min(a, x2 - q); b = Math.max(b, x2 + q); }
        if (dy) for (const s of [-1, 1]) { const t = (y - y1 - oy * s) / dy; if (t >= 0 && t <= 1) { const x = x1 + ox * s + dx * t; a = Math.min(a, x); b = Math.max(b, x); } }
        const xa = Math.max(0, Math.ceil(a)), xb = Math.min(W - 1, Math.floor(b));
        if (xb >= xa) old.fill(id, y * W + xa, y * W + xb + 1);
      }
    };
    const pieces = 11 + Math.floor(rng() * 5);
    for (let p = 0; p < pieces; p++) {
      const cx = rng() * Wc, cy = 25 + rng() * (Hc - 50), wid = 4 + rng() * 9;
      const fill = Math.floor(rng() * 8), line = rng() < 0.7 ? 8 : Math.floor(rng() * 8);
      const letters = 2 + Math.floor(rng() * 4);
      const strokes = [];
      for (let l = 0; l < letters; l++) {
        const lx = cx + (l - letters / 2) * (wid * 3.2), n = 3 + Math.floor(rng() * 3);
        const pts = [];
        let x = lx, y = cy + (rng() - 0.5) * 10;
        for (let k = 0; k < n; k++) { pts.push([x, y]); x += (rng() - 0.5) * wid * 3; y += (rng() - 0.5) * wid * 4.5; }
        strokes.push(pts);
      }
      // outline pass first (wider), then fill pass on top
      for (const [extra, col] of [[1.6, line], [0, fill]])
        for (const pts of strokes) for (let k = 1; k < pts.length; k++) capsule(pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1], wid / 2 + extra, col + 1);
      // a quick tag or two between pieces
      if (rng() < 0.8) {
        let x = rng() * Wc, y = 20 + rng() * (Hc - 40);
        const col = rng() < 0.6 ? 9 : Math.floor(rng() * 8);
        for (let k = 0; k < 220; k++) { const px = x, py = y; x += 0.3 + Math.sin(k * 0.13) * 0.35; y += Math.cos(k * 0.11 + p) * 0.6; capsule(px, py, x, y, 0.55, col + 1); }
      }
    }

    // --- 3) buff patches made of roller passes
    const patches = [];
    const BUFF = [[0.6, 0.595, 0.575], [0.565, 0.565, 0.56], [0.63, 0.615, 0.585], [0.54, 0.545, 0.55], [0.59, 0.575, 0.54], [0.65, 0.645, 0.625], [0.52, 0.52, 0.52]];
    const nP = 9 + Math.floor(rng() * 4);
    for (let i = 0; i < nP; i++) {
      const w = 70 + rng() * 200, h = 50 + rng() * 150;
      const horiz = rng() < 0.35;
      patches.push({
        x: rng() * (Wc + 40) - w * 0.35 - 20, y: rng() * (Hc + 30) - h * 0.35 - 15, w, h, horiz,
        col: BUFF[Math.floor(rng() * BUFF.length)], cover: 0.88 + rng() * 0.09,
        pass: 17 + rng() * 6, ph: rng() * 30, s: rng() * 100,
      });
    }
    // a big base coat over most of the wall so raw concrete only shows at the edges
    patches.unshift({ x: -30, y: -30, w: Wc + 60, h: Hc + 60, horiz: false, col: [0.58, 0.575, 0.55], cover: 0.95, pass: 22, ph: 0, s: 3 });
    const swap = (X, Y) => noise(Y, X);
    const live = patches.map((P, p) => preparePatch(P, p, { W, H, ppc, seed, noise, swap, fbm })).filter((P) => P.n > 0);

    const c = makeCanvas(W, H, ppc), { albedo, height } = c, leak = new Uint8Array(W * H);
    const panelW = 120 + Math.floor(rng() * 3) * 10, seamOff = rng() * panelW;
    // per column: panel seam, form-tie column and which panel it is
    const seamC = new Float32Array(W), tieX = new Float32Array(W), tieI = new Int32Array(W);
    for (let x = 0; x < W; x++) {
      const xc = x / ppc, sx = ((xc - seamOff) % panelW + panelW) % panelW, d = Math.min(sx, panelW - sx);
      seamC[x] = d < 0.7 ? 1 - d / 0.7 : 0;
      tieX[x] = ((sx - 30) % 60 + 60) % 60 - 30; tieI[x] = Math.floor((sx - 30) / 60) + Math.floor((xc - seamOff) / panelW) * 7;
    }
    const R = rowsOf(W, ppc, 0), mott = R.fbm(noise, 0.035, 0, 0.035, 0, 4), agg = R.noise(noise, 2.2, 0, 2.2), damp = R.fbm(noise, 0.12, 0, 0.25, 0, 4);
    const sand = tooth(seed + 1, ppc, 0.12), stip = tooth(seed + 2, ppc, 0.36);
    const rain = wash(noise, W, H, ppc, { seed });
    const r = new Float32Array(W), g = new Float32Array(W), b = new Float32Array(W), ht = new Float32Array(W), painted = new Float32Array(W);
    for (let y = 0; y < H; y++) {
      const yc = y / ppc, M = mott(yc), A = agg(yc), row = y * W, S = (y & TM) << TS, S2 = ((y + 211) & TM) << TS;
      // --- 1) concrete, pores and light aggregate; 2) old paint on it
      for (let x = 0; x < W; x++) {
        const a = A[x] - 0.5, f = sand[S | (x & TM)], v = 0.6 + (M[x] - 0.5) * 0.12 + a * 0.04 + f * 0.012;
        let h = 0.62 + a * 0.1 + f * 0.012, cr = v, cg = v - 0.006, cb = v - 0.03;
        const o = old[row + x];
        if (o) { const q = OLD_COLS[o - 1], k = 0.6; cr += (q[0] / 255 - cr) * k; cg += (q[1] / 255 - cg) * k; cb += (q[2] / 255 - cb) * k; h += 0.04; }
        r[x] = cr; g[x] = cg; b[x] = cb; ht[x] = h; painted[x] = 0;
      }
      // --- 3) buff, bottom patch first so later ones cover it
      for (let p = 0; p < live.length; p++) live[p].row(y, yc, r, g, b, ht, painted, stip, sand);
      // --- 4) seams, holes, weathering
      const ty = ((yc - 25) % 50 + 50) % 50 - 25, tj = Math.floor((yc - 25) / 50), nearTie = ty > -1.7 && ty < 1.7;
      const gz = Math.max(0, (yc - Hc * 0.86) / (Hc * 0.14)), D = gz > 0 ? damp(yc) : null, low = yc > Hc - 24 ? 1 - (Hc - yc) / 24 : 0;
      const Q = rain(yc);
      for (let x = 0; x < W; x++) {
        const f = sand[S | ((x + 256) & TM)], q = stip[S | (x & TM)];
        let cr = r[x], cg = g[x], cb = b[x], h = ht[x];
        if (nearTie && tieX[x] > -1.7 && tieX[x] < 1.7) {
          const tie = Math.sqrt(tieX[x] * tieX[x] + ty * ty);
          if (tie < 1.6 && hash2(tieI[x], tj, seed) >= 0.3) {
            const hole = (tie < 1.1 ? 1 : (1.6 - tie) / 0.5 * 0.5) * (1 - painted[x] * 0.7), rim = tie < 1.1 && ty < 0 ? 0.05 : 0; // buff fills the tie holes partly
            cr -= hole * 0.22 + rim; cg -= hole * 0.22 + rim; cb -= hole * 0.2 + rim; h -= hole * 0.4;
            if (tie < 1.1 && ty > 0 && hash2(tieI[x], tj, seed + 31) < 0.4) leak[row + x] = 210; // the steel inside weeps
          }
        }
        const seam = seamC[x];
        if (seam > 0) { cr -= seam * 0.06; cg -= seam * 0.06; cb -= seam * 0.055; h -= seam * 0.25; }
        let d = Q[x] * 0.085;
        if (D) d += gz * gz * (0.1 + 0.14 * Math.max(0, D[x] - 0.35));
        if (low > 0) { const t = q * 0.5 + stip[S2 | ((x + 300) & TM)] - 3.1 + low * low * 2.1; if (t > 0) d += Math.min(1, t * 1.6) * 0.07; } // splash from the ground
        const t = f * 0.0065 + q * 0.0028;
        const o = (row + x) * 3;
        albedo[o] = cr - d + t; albedo[o + 1] = cg - d * 0.98 + t; albedo[o + 2] = cb - d * 0.9 + t;
        height[row + x] = h + f * 0.012 + q * 0.012;
      }
    }
    // air pockets the roller skips, tears from the tie holes, a hairline crack or two
    const own = mulberry32((seed ^ 0x3a11f) >>> 0);
    pits(c, own, { n: Math.round(Wc * Hc * 0.017), r: [0.07, 0.36], depth: 0.16, dark: 0.26 });
    runs(c, leak, noise, { len: 26, col: [0.43, 0.33, 0.24], amount: 0.34, seed: 5 });
    for (let k = 0, n = Math.floor(own() * 2.6); k < n; k++) crack(c, own, { x: own() * Wc, y: own() * Hc * 0.6, len: 18 + own() * 50, w: 0.08, dark: 0.72, mark: false });
    return { albedo: c.toBytes(), height };
  },
};

// One roller patch. u runs across the passes, v along them; what depends on only one of them is tabulated here,
// the rest comes from row lattices that cover just the patch's own columns.
function preparePatch(P, p, { W, H, ppc, seed, noise, swap, fbm }) {
  const hz = P.horiz, U = hz ? P.h : P.w, V = hz ? P.w : P.h, s = P.s;
  const x0 = Math.max(0, Math.ceil((P.x - (hz ? 20 : 12)) * ppc)), x1 = Math.min(W - 1, Math.floor((P.x + P.w + (hz ? 20 : 12)) * ppc)), n = x1 - x0 + 1;
  if (n <= 0) return { n: 0 };
  const R = rowsOf(n, ppc, 0), X0 = x0 / ppc - P.x, src = hz ? swap : noise;
  // noise(u * fu + s, v * fv), whichever of u and v runs along the row
  const uv = (fu, fv, oct = 1) => (hz ? R.map(src, (x) => (x + X0) * fv, (y) => (y - P.y) * fu + s, oct) : R.map(src, (x) => (x + X0) * fu + s, (y) => (y - P.y) * fv, oct));
  const nEnd = uv(0.5, 0.3), nSide = uv(0.3, 0.25), nNap = uv(0.9, 0.12), nFine = uv(Math.min(2.6, 0.45 * ppc), 0.35), nThin = uv(0.18, 0.035, 3);
  const across = (u) => { // everything that only depends on where across the passes we are
    const lane = Math.floor((u + P.ph) / P.pass), lu = u + P.ph - lane * P.pass, e = Math.min(lu, P.pass - lu);
    return [(fbm(u * 0.03 + s, s * 0.7, 2) - 0.5) * 12 + (hash2(lane, p, seed) - 0.5) * 5, (fbm(u * 0.03 + s + 40, 3.3, 2) - 0.5) * 10 + (hash2(lane, p + 50, seed) - 0.5) * 4,
      (hash2(lane, p + 9, seed) - 0.5) * 0.022, e < 0.7 ? 1 - e / 0.7 : 0];
  };
  // the side of a patch is made of straight roller strokes set one after another, each a little off the last
  const wander = (v) => {
    const t = v / 46 + s, i = Math.floor(t), m = t - i < 0.3 + 0.4 * hash2(i, p, seed + 5) ? i : i + 1;
    return (fbm((m - s) * 2.3 + s, 9.1, 3) - 0.5) * 16 + (hash2(m, p, seed + 6) - 0.5) * 3 + (noise(v * 0.16 + s, 4.4) - 0.5) * 1.5;
  };
  const end = new Float32Array(n), start = new Float32Array(n), lane = new Float32Array(n), ridge = new Float32Array(n), side = new Float32Array(n);
  if (hz) for (let k = 0; k < n; k++) side[k] = wander(k / ppc + X0);
  else for (let k = 0; k < n; k++) { const a = across(k / ppc + X0); end[k] = a[0]; start[k] = a[1]; lane[k] = a[2]; ridge[k] = a[3]; }
  const [c0, c1, c2] = P.col;
  const row = (y, yc, r, g, b, ht, painted, stip, sand) => {
    const w = yc - P.y;
    if (hz ? w < -12 || w > U + 12 : w < -20 || w > V + 20) return;
    if (hz) { const a = across(w); end.fill(a[0]); start.fill(a[1]); lane.fill(a[2]); ridge.fill(a[3]); } else side.fill(wander(w));
    const E = nEnd(yc), Sd = nSide(yc), N = nNap(yc), F = nFine(yc), T = nThin(yc), S = ((y + p * 131) & TM) << TS;
    for (let k = 0; k < n; k++) {
      const along = k / ppc + X0, u = hz ? w : along, v = hz ? along : w;
      const sd = side[k] + (Sd[k] - 0.5) * 0.9, eu = u - sd < U + sd - u ? u - sd : U + sd - u;
      if (eu < 0) continue;
      const te = V + end[k] + (E[k] - 0.5) * 3 - v, ts = v - start[k];
      if (te < 0 || ts < 0) continue;
      const x = x0 + k, q = stip[S | ((x + p * 57) & TM)] * 0.2;
      // paint thins out at the end of a pass (dry roller) and breaks up on the grain
      let tail = te / 5; if (ts / 3 + 0.3 < tail) tail = ts / 3 + 0.3; if (tail > 1) tail = 1;
      const nap = (N[k] - 0.5) * 0.6 + (F[k] - 0.5) * 0.4, th = T[k] - 0.58;
      let cov = P.cover * (th > 0 ? 1 - th * 0.8 : 1) * (tail > 0.2 ? tail : 0.2) * (1 + nap * 0.1);
      if (tail < 1) { const br = (q + 0.5) * 2.2 - (1 - tail) * 1.6 + 0.4; cov *= br < 0 ? 0 : br > 1 ? 1 : br; }
      if (cov > 0.99) cov = 0.99;
      // a bead of paint along the patch edge and where two passes overlap
      const lip = (eu < 0.5 ? 1 - eu * 2 : 0) * 0.7 + ridge[k] * (N[k] * 1.5 - 0.1), tone = 1 + lane[k] + nap * 0.022 + q * 0.012 - lip * 0.028;
      r[x] += (c0 * tone - r[x]) * cov; g[x] += (c1 * tone - g[x]) * cov; b[x] += (c2 * tone - b[x]) * cov;
      ht[x] = ht[x] * (1 - cov * 0.6) + (0.66 + q * 0.08 + nap * 0.04 + lip * 0.05) * cov * 0.6;
      if (cov > painted[x]) painted[x] = cov;
    }
  };
  return { n, row };
}
