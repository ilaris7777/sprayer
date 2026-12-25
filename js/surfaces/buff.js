import { makeNoise } from '../shared/noise.js';
import { mulberry32, hash2 } from '../shared/random.js';
import { ROWS } from './kit.js';

// Buffed legal wall, built in layers like the real thing:
// 1) precast concrete panels with seams, form-tie holes, aggregate and pores
// 2) generations of old graffiti (bubble strokes with outlines)
// 3) buff: roller passes of grey/beige paint in overlapping patches, each pass
//    with roller-nap stipple, ridge lines at its edges and ragged ends; thin
//    coats let the old pieces ghost through
// 4) weathering: water streaks from the top, grime and splash at the bottom
export const buff = {
  id: 'buff', name: 'Buffattu seinä', group: 'Betoni',
  params: { rough: 0.14, absorb: 0.18, dripMul: 1.0, heightCm: 0.22, bleed: 0.0, metal: 0 },
  generate(W, H, ppc, seed) {
    const { noise, fbm } = makeNoise(seed);
    const rng = mulberry32(seed ^ 0x5bd1);
    const Wc = W / ppc, Hc = H / ppc;

    // --- 2) old graffiti layer, rasterised by stamping discs along strokes
    const old = new Uint8ClampedArray(W * H * 3);
    const oldA = new Uint8Array(W * H); // 0 none, 1 fill, 2 outline
    const OLD_COLS = [[214, 52, 60], [40, 110, 200], [250, 200, 40], [60, 170, 90], [235, 120, 40], [150, 70, 170], [240, 240, 235], [30, 30, 34]];
    const disc = (cx, cy, rc, col, kind) => {
      const r = rc * ppc, x0 = Math.max(0, Math.floor(cx * ppc - r)), x1 = Math.min(W - 1, Math.ceil(cx * ppc + r));
      const y0 = Math.max(ROWS.y0, Math.floor(cy * ppc - r)), y1 = Math.min(H - 1, ROWS.y1 - 1, Math.ceil(cy * ppc + r)); // [baker] ROWS
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = x - cx * ppc, dy = y - cy * ppc;
        if (dx * dx + dy * dy > r * r) continue;
        const i = y * W + x;
        const o = i * 3; old[o] = col[0]; old[o + 1] = col[1]; old[o + 2] = col[2]; oldA[i] = kind;
      }
    };
    const pieces = 11 + Math.floor(rng() * 5);
    for (let p = 0; p < pieces; p++) {
      const cx = rng() * Wc, cy = 25 + rng() * (Hc - 50), wid = 4 + rng() * 9;
      const fill = OLD_COLS[Math.floor(rng() * OLD_COLS.length)];
      const line = rng() < 0.7 ? [24, 24, 28] : OLD_COLS[Math.floor(rng() * OLD_COLS.length)];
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
      for (const [kind, extra, col] of [[2, 1.6, line], [1, 0, fill]]) {
        for (const pts of strokes) for (let k = 1; k < pts.length; k++) {
          const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
          const len = Math.hypot(bx - ax, by - ay), steps = Math.ceil(len / 0.8);
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            disc(ax + (bx - ax) * t, ay + (by - ay) * t, wid / 2 + extra, col, kind);
          }
        }
      }
      // a quick tag or two between pieces
      if (rng() < 0.8) {
        let x = rng() * Wc, y = 20 + rng() * (Hc - 40);
        const col = rng() < 0.6 ? [20, 20, 24] : OLD_COLS[Math.floor(rng() * OLD_COLS.length)];
        for (let k = 0; k < 220; k++) { disc(x, y, 0.55, col, 2); x += 0.3 + Math.sin(k * 0.13) * 0.35; y += Math.cos(k * 0.11 + p) * 0.6; }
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

    const albedo = new Uint8ClampedArray(W * H * 3);
    const height = new Float32Array(W * H);
    const panelW = 120 + Math.floor(rng() * 3) * 10, seamOff = rng() * panelW;
    for (let y = ROWS.y0, yE = Math.min(H, ROWS.y1); y < yE; y++) { // [baker] ROWS
      const yc = y / ppc;
      for (let x = 0; x < W; x++) {
        const xc = x / ppc, i = y * W + x, o = i * 3;
        // --- 1) concrete
        const mott = fbm(xc * 0.035, yc * 0.035, 4) - 0.5;
        const agg = noise(xc * 2.2, yc * 2.2) - 0.5, fine = noise(xc * 11, yc * 11) - 0.5;
        let r = 0.6 + mott * 0.12 + agg * 0.04 + fine * 0.03, g = r - 0.006, b = r - 0.03;
        let ht = 0.62 + agg * 0.16 + fine * 0.1;
        const hp = hash2(x, y, seed);
        if (hp > 0.9975) { r -= 0.2; g -= 0.2; b -= 0.2; ht -= 0.35; } // pores
        else if (hp < 0.004) { r += 0.08; g += 0.08; b += 0.07; }      // light aggregate
        const sx = ((xc - seamOff) % panelW + panelW) % panelW;
        const seamD = Math.min(sx, panelW - sx);
        const seam = seamD < 0.7 ? 1 - seamD / 0.7 : 0;
        // form-tie holes on a 60 x 50 cm grid inside each panel
        const tx = ((sx - 30) % 60 + 60) % 60 - 30, ty = ((yc - 25) % 50 + 50) % 50 - 25;
        const tie = Math.hypot(tx, ty);
        let hole = hash2(Math.floor((sx - 30) / 60) + Math.floor((xc - seamOff) / panelW) * 7, Math.floor((yc - 25) / 50), seed) < 0.3 ? 0 : tie < 1.1 ? 1 : tie < 1.6 ? (1.6 - tie) / 0.5 * 0.5 : 0;

        // --- 2) old paint
        const oa = oldA[i];
        if (oa) { const k = 0.6; r += (old[o] / 255 - r) * k; g += (old[o + 1] / 255 - g) * k; b += (old[o + 2] / 255 - b) * k; ht += 0.04; }

        // --- 3) buff, bottom patch first so later ones cover it
        let painted = 0;
        for (let p = 0; p < patches.length; p++) {
          const P = patches[p];
          const u = P.horiz ? yc - P.y : xc - P.x, v = P.horiz ? xc - P.x : yc - P.y;
          const U = P.horiz ? P.h : P.w, V = P.horiz ? P.w : P.h;
          if (u < -12 || u > U + 12 || v < -20 || v > V + 20) continue;
          const lane = Math.floor((u + P.ph) / P.pass), lu = (u + P.ph) - lane * P.pass;
          // each pass ends raggedly, a little further or shorter than the next
          const edgeN = (fbm(u * 0.03 + P.s, P.s * 0.7, 2) - 0.5) * 12; // the patch end wanders
          const endJ = edgeN + (hash2(lane, p, seed) - 0.5) * 5 + (noise(u * 0.5 + P.s, v * 0.3) - 0.5) * 3;
          const startJ = (fbm(u * 0.03 + P.s + 40, 3.3, 2) - 0.5) * 10 + (hash2(lane, p + 50, seed) - 0.5) * 4;
          const side = (fbm(v * 0.05 + P.s, 9.1, 3) - 0.5) * 16 + (noise(u * 0.3 + P.s, v * 0.25) - 0.5) * 2.5;
          if (u < side || u > U + side || v < startJ || v > V + endJ) continue;
          // paint thins out at the end of a pass (dry roller)
          const tail = Math.min(1, (V + endJ - v) / 5, (v - startJ) / 3 + 0.3);
          const nap = (noise(u * 0.9 + P.s, v * 0.6) - 0.5) * 0.6 + (noise(u * 3 + P.s, v * 9) - 0.5) * 0.4;          // roller nap streaks along the roll
          const stip = noise(xc * 14 + P.s, yc * 14) - 0.5;          // stipple
          const laneTone = (hash2(lane, p + 9, seed) - 0.5) * 0.02;
          const thin = 1 - Math.max(0, fbm(u * 0.18 + P.s, v * 0.035, 3) - 0.58) * 0.8; // dry-roller streaks run along the pass // thin spots let old paint ghost through
          const ridge = lu < 0.5 || lu > P.pass - 0.5 ? 1 : 0;     // ridge line where passes overlap
          let cov = P.cover * thin * Math.max(0.2, tail) * (1 + nap * 0.1);
          if (tail < 1) cov *= Math.min(1, Math.max(0, (stip + 0.5) * 2.2 - (1 - tail) * 1.6 + 0.4));
          cov = Math.min(0.99, Math.max(0, cov));
          const tone = 1 + laneTone + nap * 0.018 + stip * 0.02 - ridge * 0.02;
          r += (P.col[0] * tone - r) * cov; g += (P.col[1] * tone - g) * cov; b += (P.col[2] * tone - b) * cov;
          ht = ht * (1 - cov * 0.6) + (0.66 + stip * 0.12 + nap * 0.06 + ridge * 0.06) * cov * 0.6;
          painted = Math.max(painted, cov);
        }
        hole *= 1 - painted * 0.7; // buff fills the tie holes partly
        r -= hole * 0.22; g -= hole * 0.22; b -= hole * 0.2; ht -= hole * 0.4;
        r -= seam * 0.06; g -= seam * 0.06; b -= seam * 0.055; ht -= seam * 0.25;

        // --- 4) weathering
        const streak = Math.max(0, noise(xc * 0.3, yc * 0.012) - 0.74) * 0.9 * Math.max(0, 1 - yc / (Hc * 0.7));
        const gz = Math.max(0, (yc - Hc * 0.86) / (Hc * 0.14));
        const grime = gz * gz * (0.1 + 0.14 * Math.max(0, fbm(xc * 0.12, yc * 0.25, 4) - 0.35));
        const splash = yc > Hc - 22 ? Math.max(0, noise(xc * 0.9 + 4, yc * 0.9) - 0.72) * 0.35 * (1 - (Hc - yc) / 22) : 0;
        const d = streak * 0.14 + grime + splash;
        r -= d; g -= d * 0.98; b -= d * 0.9;

        const tooth = (noise(xc * 24, yc * 24) - 0.5) * 0.045 + (hash2(x, y, seed + 9) - 0.5) * 0.02;
        r += tooth; g += tooth; b += tooth;
        albedo[o] = r * 255; albedo[o + 1] = g * 255; albedo[o + 2] = b * 255;
        height[i] = ht + tooth * 2;
      }
    }
    return { albedo, height };
  },
};
