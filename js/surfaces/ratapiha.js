import { makeNoise } from '../shared/noise.js';
import { hash2 } from '../shared/random.js';
import { makeCanvas, rowsOf, tooth, pits, seeded, range, clamp, smooth, text, weather, crack, fq, HOT, TS, TM } from './kit.js';

// Rail-yard concrete fence, a legal gallery: vertical precast panels slotted
// between chamfered posts, dark gaps between the panels, lifting anchors with
// rust tears, chipped edges with aggregate, lichen and rain run-off, track
// ballast at the foot with weeds, and old buffed squares that never quite
// hide the pieces under them.
function segD(x, y, P) {
  let m = 1e9;
  for (let k = 1; k < P.length; k++) {
    const A = P[k - 1], B = P[k], ax = A[0], ay = A[1], dx = B[0] - ax, dy = B[1] - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    m = Math.min(m, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return m;
}
const GHOST = [[0.75, 0.2, 0.25], [0.2, 0.45, 0.75], [0.95, 0.75, 0.15], [0.2, 0.6, 0.35], [0.6, 0.3, 0.7], [0.1, 0.1, 0.12]];

export const ratapiha = {
  id: 'ratapiha', name: 'Ratapihan betoniaita', group: 'Betoni',
  params: { rough: 0.32, absorb: 0.3, dripMul: 0.9, heightCm: 1.4, bleed: 0.06, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x7a71), { noise, fbm } = makeNoise(seed + 53);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const Sp = range(rng, 215, 270), pw = range(rng, 16, 21), post0 = range(rng, -Sp * 0.6, 0) + Sp * 0.25;
    const nP = Math.max(3, Math.round((Sp - pw) / range(rng, 52, 68))), gapW = range(rng, 1.4, 2.8);
    const span = Sp - pw, pwid = span / nP, ch = 1.6;
    const tone = range(rng, 0.55, 0.64), warm = range(rng, 0.01, 0.04);
    const gH = range(rng, 13, 22); // ballast height at the foot
    const top = rng() < 0.55 ? range(rng, 6, 14) : -1; // fence top visible against a dusk-grey sky
    const lichen = range(rng, 0.25, 1);
    const panelOf = (xc) => {
      const rel = xc - post0, pi = Math.floor(rel / Sp), m = rel - pi * Sp;
      if (m < pw) return { post: true, pi, m };
      const q = m - pw, j = Math.min(nP - 1, Math.floor(q / pwid));
      return { post: false, pi, j, lq: q - j * pwid, id: pi * 16 + j };
    };
    // per column: post or panel, where on it, the panel's own numbers and what only depends on them
    const POST = new Uint8Array(W), PM = new Float32Array(W), PJ = new Int8Array(W), HB = new Float32Array(W), SHADE = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      const P = panelOf((x + 0.5) / ppc); POST[x] = P.post ? 1 : 0; PM[x] = P.post ? P.m : P.lq; PJ[x] = P.post ? -1 : P.j; HB[x] = P.post ? 0 : hash2(P.id, 3, seed); SHADE[x] = 1;
      // shadow the post throws onto the panel to its right, contact darkening before the next post
      if (P.j === 0) SHADE[x] *= 1 - clamp(1 - P.lq / 9) ** 1.4 * 0.38;
      if (P.j === nP - 1) SHADE[x] *= 1 - clamp(1 - (pwid - gapW - P.lq) / 2.5) * 0.12;
    }
    const R = rowsOf(W, ppc), nF = R.fbm(noise, 0.03, 0, 0.025, 0, 4), fF = R.map(noise, (xc) => xc * 0.6 + HB[Math.min(W - 1, Math.floor(xc * ppc))] * 40, (v) => v * 0.03), cF = R.noise(noise, 1.1, 0, 0.9), lF = R.fbm(noise, 0.12, 50, 0.12, 0, 3), LF = R.noise(noise, 0.012, 3, 0.015), l3 = R.noise(noise, fq(3, ppc), 0, fq(3, ppc)), yF = R.noise(noise, 0.2, 7, 0.2), mF = R.fbm(noise, 0.07, 0, 0.09, 0, 3), leafF = R.noise(noise, 1.5, 0, 0.5), skyF = R.fbm(noise, 0.02, 9, 0.06, 0, 3), runF = R.fbm(noise, 0.5, 21, 0.012, 0, 2);
    const N = nF.row, FM = fF.row, CH = cF.row, LN = lF.row, LB = LF.row, L3 = l3.row, YE = yF.row, MO = mF.row, LE = leafF.row, SK = skyF.row, RU = runF.row;
    const sand = tooth(seed + 1, ppc, 0.13), grit = tooth(seed + 2, ppc, 0.36), stone = tooth(seed + 3, ppc, 0.6);
    c.all((i, xc, yc, x, y) => {
      if (yc > Hc - gH + 6) return; // hidden under the ballast
      if (yc < top) { // sky above the fence
        const v = yc / Math.max(1, top), cl = SK[x] - 0.5;
        let r = 0.56 + v * 0.08 + cl * 0.12, g = 0.6 + v * 0.06 + cl * 0.11, b = 0.66 + v * 0.02 + cl * 0.08;
        // overhead wire of the yard sagging across
        const wy = top * 0.35 + Math.cosh(((xc % 160) - 80) / 120) * 2 - 2, wk = clamp((0.18 - Math.abs(yc - wy)) * ppc + 0.5);
        if (wk > 0) { r += (0.16 - r) * wk; g += (0.16 - g) * wk; b += (0.16 - b) * wk; }
        c.set(i, r, g, b); c.height[i] = 0; return;
      }
      const t1 = ((y & TM) << TS) | (x & TM), f = sand[t1], q = grit[t1], n = N[x] - 0.5, m = PM[x];
      if (POST[x]) {
        // chamfered precast post standing proud of the panels
        const e = Math.min(m, pw - m);
        let k = tone * 0.96 + n * 0.1 + f * 0.01 + q * 0.008 - Math.max(0, RU[x] - 0.55) * 0.16, h = 1.0 + f * 0.009 + q * 0.009;
        if (e < ch) { const t = e / ch; k *= m < pw / 2 ? 1.16 - t * 0.1 : 0.72 + t * 0.2; h = 0.85 + t * 0.15; c.hot[i] = HOT.edge; }
        if (top >= 0 && yc - top < 2.2) { k *= yc - top < 0.9 ? 1.18 : 0.86; c.hot[i] = HOT.edge; }
        c.set(i, k + warm * 0.8, k + warm * 0.3, k - warm * 0.4); c.height[i] = h;
        return;
      }
      if (m > pwid - gapW) {
        // the gap: deep shadow, a little light and green from the yard behind
        const t = (m - (pwid - gapW)) / gapW, leaf = LE[x], k = 0.05 + leaf * 0.05 + (1 - Math.abs(t - 0.5) * 2) * 0.03;
        c.set(i, k * 0.9, k * (1.1 + leaf * 0.5), k * 0.85); c.height[i] = 0; c.hot[i] = HOT.edge;
        return;
      }
      const e = Math.min(m, pwid - gapW - m);
      // smooth-cast face with a faint vertical form texture, rain tears from the top edge and per-panel tone
      const form = FM[x] - 0.5;
      let k = tone * (0.93 + HB[x] * 0.12) + n * 0.12 + form * 0.03 + f * 0.009 + q * 0.007 - Math.max(0, RU[x] - 0.56) * 0.2 * (1 - (yc - Math.max(0, top)) / Hc);
      let h = 0.5 + f * 0.009 + q * 0.009 + form * 0.02;
      if (e < ch) {
        const t = e / ch, left = m < pwid / 2;
        k *= left ? 1.12 - t * 0.08 : 0.7 + t * 0.24; h = 0.4 + t * 0.1;
        // chipped arris shows the aggregate: rounded stones in a rough bed
        const cut = (CH[x] - (0.715 - (1 - t) * 0.08) + q * 0.006) * 14;
        if (cut > 0) { const a = Math.min(1, cut * 2.5), s = stone[((y & TM) << TS) | ((x + 45) & TM)], st = s > 0.5 ? Math.min(1, (s - 0.5) * 1.8) : 0, kk = 0.47 + q * 0.03 + st * (0.06 + HB[x] * 0.1) - (cut < 0.5 ? 0.06 : 0); k += (kk - k) * a; h += (0.3 + st * 0.1 + q * 0.015 - h) * a; }
        c.hot[i] = HOT.edge;
      }
      if (top >= 0 && yc - top < 1.6) { k *= yc - top < 0.7 ? 1.15 : 0.8; c.hot[i] = HOT.edge; }
      k *= SHADE[x];
      // lichen rosettes and moss low down
      const lk = smooth(0.7 - lichen * 0.06, 0.8, LN[x] + (LB[x] - 0.5) * 0.5 + q * 0.008) * (0.4 + 0.6 * L3[x]);
      let r = k + warm, g = k + warm * 0.35, b = k - warm * 0.5;
      if (lk > 0) {
        const yel = smooth(0.52, 0.58, YE[x]), lr = 0.62 + yel * 0.08, lg = 0.64 + yel * 0.02, lb = 0.56 - yel * 0.18, kt = k / tone;
        r += (lr * kt - r) * lk * 0.7; g += (lg * kt - g) * lk * 0.7; b += (lb * kt - b) * lk * 0.7; h += lk * 0.06;
      }
      if (yc > Hc - gH - 30) { const moss = smooth(Hc - gH - 30, Hc - gH, yc) * clamp((MO[x] - 0.45 + q * 0.02) * 3); if (moss > 0) { r += (0.24 - r) * moss * 0.55; g += (0.3 - g) * moss * 0.55; b += (0.16 - b) * moss * 0.55; } }
      c.set(i, r, g, b); c.height[i] = h;
    }, (yc) => { if (yc > Hc - gH + 6) return; if (yc < top) { skyF(yc); return; } nF(yc); fF(yc); cF(yc); lF(yc); LF(yc); l3(yc); yF(yc); leafF(yc); runF(yc); if (yc > Hc - gH - 30) mF(yc); });
    // air pockets of the casting, on the faces only
    pits(c, seeded(seed, 0x6b17), { n: Math.round(Wc * Hc * 0.045), r: [0.08, 0.46], depth: 0.22, dark: 0.32, y0: Math.max(0, top) + 2.5, y1: Hc - gH, ok: (x) => { const P = panelOf(x); return P.post ? P.m > ch + 0.3 && P.m < pw - ch - 0.3 : P.lq > ch + 0.3 && P.lq < pwid - gapW - ch - 0.3; } });
    // lifting anchors near the top of each panel, rust tears below them
    for (let pi = -1; pi * Sp + post0 < Wc; pi++) for (let j = 0; j < nP; j++) {
      const px0 = post0 + pi * Sp + pw + j * pwid, pcx = px0 + (pwid - gapW) / 2;
      if (pcx < -40 || pcx > Wc + 40) continue;
      const ay = Math.max(0, top) + range(rng, 9, 14), rusty = rng() < 0.6, tear = range(rng, 15, 70);
      for (const ax of [pcx - pwid * 0.25, pcx + pwid * 0.25]) {
        c.rect(ax - 3, ay - 2, ax + 3, ay + (rusty ? tear : 2), (i, xc, yc) => {
          const dx = Math.abs(xc - ax), dy = yc - ay;
          if (dy < 2 && dy > -2 && dx < 2.6) { // recessed pocket
            const ed = Math.min(2.6 - dx, 2 - Math.abs(dy));
            c.mul(i, ed < 0.4 ? (yc < ay ? 0.55 : 1.1) : 0.62); c.height[i] = 0.25;
            if (dx < 0.6 && Math.abs(dy) < 1.2) { c.set(i, 0.32, 0.2, 0.12); c.height[i] = 0.32; }
            return;
          }
          if (!rusty || dy < 2) return;
          const w = 1.1 * (1 - dy / tear * 0.6), wob = Math.sin(yc * 0.22 + ax) * 0.5;
          const d = Math.abs(xc - ax - wob) / w;
          if (d < 1) c.mix(i, 0.46, 0.26, 0.12, (1 - d) * 0.5 * (1 - dy / tear) * (0.45 + 0.75 * noise(xc * fq(3, ppc), yc * 0.12 + ax)));
        });
      }
    }
    // a couple of cracks with efflorescence
    for (let k = 0; k < Math.floor(rng() * 3); k++) {
      const x = rng() * Wc, y = range(rng, 20, Hc * 0.5), len = range(rng, 25, 70);
      const P = panelOf(x); if (P.post || P.lq > pwid - gapW - 3) continue;
      crack(c, rng, { x, y, len, w: range(rng, 0.1, 0.2) });
      c.rect(x - 6, y, x + 6, y + len + 25, (i, xc, yc) => {
        const s = Math.max(0, noise(xc * 0.8, yc * 0.08) - 0.5) * smooth(y + len + 25, y + 5, yc) * (1 - Math.abs(xc - x) / 6);
        if (s > 0) c.mix(i, 0.85, 0.85, 0.82, s * 0.6);
      });
    }
    // old buffed squares: roller paint over old pieces that still ghost through
    const nB = 1 + Math.floor(rng() * 3);
    for (let b = 0; b < nB; b++) {
      const bw = range(rng, 70, 170), bh = range(rng, 60, Hc - gH - Math.max(0, top) - 25), bx = range(rng, -20, Wc - bw + 20), by = range(rng, Math.max(0, top) + 8, Hc - gH - bh - 6);
      const bt = rng() < 0.5 ? range(rng, 0.42, 0.5) : range(rng, 0.6, 0.66), btw = range(rng, -0.015, 0.03), cover = range(rng, 0.9, 0.96);
      // the old piece: a few fat letter-like strokes and its outline
      const ghosts = [];
      const gcol = GHOST[Math.floor(rng() * GHOST.length)], gout = GHOST[Math.floor(rng() * GHOST.length)];
      const nL = 2 + Math.floor(rng() * 4), lw = bw / (nL + 0.5);
      for (let l = 0; l < nL; l++) {
        const lx0 = bx + lw * (0.4 + l), ly0 = by + bh * range(rng, 0.25, 0.4), lh = bh * range(rng, 0.35, 0.55);
        const pts = [[lx0 + rng() * lw * 0.3, ly0 + lh], [lx0 + rng() * lw * 0.3, ly0], [lx0 + lw * range(rng, 0.5, 0.8), ly0 + lh * range(rng, 0, 0.5)], [lx0 + lw * range(rng, 0.4, 0.8), ly0 + lh]];
        const gw = lw * range(rng, 0.12, 0.2), m = gw + 3;
        ghosts.push({ pts, w: gw, bb: [Math.min(...pts.map((p) => p[0])) - m, Math.min(...pts.map((p) => p[1])) - m, Math.max(...pts.map((p) => p[0])) + m, Math.max(...pts.map((p) => p[1])) + m] });
      }
      c.rect(bx - 4, by - 4, bx + bw + 4, by + bh + 4, (i, xc, yc) => {
        const ragged = (noise(xc * 0.25 + b * 9, yc * 0.25) - 0.5) * 5 + (noise(xc * 1.6, yc * 1.6) - 0.5) * 1.2;
        const ed = Math.min(xc - bx, bx + bw - xc, yc - by, by + bh - yc) + ragged;
        if (ed < 0) return;
        const P = panelOf(xc); if (!P.post && P.lq > pwid - gapW) return; // roller skips the gap
        const o = i * 3;
        // ghost of the old piece under the buff
        let gr = c.albedo[o], gg = c.albedo[o + 1], gb = c.albedo[o + 2];
        let gd = 1e9; for (const G of ghosts) if (xc > G.bb[0] && xc < G.bb[2] && yc > G.bb[1] && yc < G.bb[3]) gd = Math.min(gd, segD(xc, yc, G.pts) - G.w);
        if (gd < 2.2) { const gc = gd < 0 ? gcol : gout; gr = gc[0]; gg = gc[1]; gb = gc[2]; }
        // roller stipple: horizontal-ish passes with lap marks
        const lap = noise(xc * 0.05 + b, yc * 0.6) - 0.5, stip = grit[(((i / W) | 0) & TM) << TS | ((i % W) & TM)] * 0.22;
        const k = bt * (1 + lap * 0.08 + stip * 0.04), a = clamp(cover + lap * 0.15 + (ed < 2 ? (ed - 2) * 0.12 : 0), 0.3, 0.97);
        c.albedo[o] = gr + (k + btw - gr) * a; c.albedo[o + 1] = gg + (k - gg) * a; c.albedo[o + 2] = gb + (k - btw * 0.8 - gb) * a;
        c.height[i] = c.height[i] * 0.85 + 0.08;
      });
    }
    // stencil post numbers
    for (let pi = -1; pi * Sp + post0 < Wc; pi++) {
      const pcx = post0 + pi * Sp + pw / 2; if (pcx < 5 || pcx > Wc - 5) continue;
      text(c, String(10 + ((seed >> 3) % 40) + pi), { x: pcx - 3.8, y: Math.max(0, top) + 30, size: 4.5, col: [0.92, 0.92, 0.88], alpha: 0.75, noise });
    }
    // track ballast and weeds along the foot
    const gy0 = Hc - gH, cell = 4.4, f6 = fq(6, ppc);
    // per-stone centre, rotation and size, precomputed on the cell grid
    const gcw = Math.ceil(Wc / cell) + 3, gr0 = Math.floor((gy0 - 8) / cell) - 1, grh = Math.ceil(Hc / cell) - gr0 + 3;
    const SX = new Float32Array(gcw * grh), SY = new Float32Array(gcw * grh), CA = new Float32Array(gcw * grh), SA = new Float32Array(gcw * grh), SC = new Float32Array(gcw * grh);
    for (let gy = 0; gy < grh; gy++) for (let gx = 0; gx < gcw; gx++) {
      const X = gx - 1, Y = gy + gr0, k = gy * gcw + gx, a = hash2(X, Y, seed + 23) * 3.14;
      SX[k] = X + 0.15 + hash2(X, Y, seed + 21) * 0.7; SY[k] = Y + 0.15 + hash2(X, Y, seed + 22) * 0.7;
      CA[k] = Math.cos(a); SA[k] = Math.sin(a); SC[k] = 0.45 / (0.75 + hash2(X, Y, seed + 24) * 0.6);
    }
    c.rect(0, gy0 - 6, Wc, Hc, (i, xc, yc, x) => {
      const edge = gy0 + (noise(xc * 0.08, 1.7) - 0.5) * 8 + (noise(xc * 0.5, 4.2) - 0.5) * 3;
      const u = xc / cell, v = yc / cell, gx = Math.floor(u), gy = Math.floor(v);
      let d1 = 9, d2 = 9, best = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const k = (gy + oy - gr0) * gcw + gx + ox + 1;
        const du = u - SX[k], dv = (v - SY[k]) * 1.2, ru = du * CA[k] + dv * SA[k], rv = -du * SA[k] + dv * CA[k];
        const d = (Math.abs(ru) + Math.abs(rv) * 1.3 + Math.sqrt(ru * ru + rv * rv)) * SC[k];
        if (d < d1) { d2 = d1; d1 = d; best = (gx + ox) * 7919 + (gy + oy); } else if (d < d2) d2 = d;
      }
      const seam = d2 - d1; // 0 at the boundary between two stones
      const ty = yc < edge ? (yc - edge) : 0;
      if (ty < -1.2 * (seam > 0.25 ? 1 : seam * 4)) {
        // splash zone just above the ballast: dust and dirt
        if (yc > edge - 6) c.mix(i, 0.38, 0.33, 0.27, (1 - (edge - yc) / 6) * 0.35);
        return;
      }
      const hs = hash2(best, 5, seed), hs2 = hash2(best, 6, seed);
      const dome = clamp(seam * 1.6), facet = noise(xc * 1.1 + hs * 30, yc * 1.1) - 0.5;
      const gap = seam < 0.07 ? 0.25 + seam * 6 : 1; // deep shadow between the stones
      const lit = 1 + (hs2 - 0.5) * 0.3 + facet * 0.35; // flat broken faces catch light differently
      const kk = (0.3 + hs * 0.26) * (0.6 + 0.5 * dome) * lit * gap * (1 - smooth(gy0, Hc, yc) * 0.15);
      const rust = hs2 > 0.78 ? 0.07 : 0, cool = hash2(best, 7, seed) > 0.6 ? -0.015 : 0.012; // oxidised stones near the rails, granite tints
      const spk = smooth(0.66, 0.78, noise(xc * f6, yc * f6)) * 0.05;
      c.set(i, kk + rust + cool + spk, kk + rust * 0.4 + spk, kk - rust * 0.3 - cool + spk);
      c.height[i] = 0.55 + dome * 0.55 + facet * 0.05; c.hot[i] = 0;
    });
    // weeds: grass blades and a few tall stalks against the panels
    const tufts = 8 + Math.floor(rng() * 14);
    for (let t = 0; t < tufts; t++) {
      const tx = rng() * Wc, ty = gy0 + range(rng, -2, 6), nb = 6 + Math.floor(rng() * 12), dry = rng() < 0.5;
      for (let k = 0; k < nb; k++) {
        const len = range(rng, 6, 26) * (rng() < 0.15 ? 2 : 1), lean = range(rng, -0.6, 0.6), w = range(rng, 0.15, 0.35);
        const gr = dry ? [0.55, 0.5, 0.3] : [0.26 + rng() * 0.1, 0.36 + rng() * 0.12, 0.14];
        let bx = tx + range(rng, -3, 3), by = ty;
        for (let s = 0; s < len; s += 0.25) {
          const f = s / len; bx += Math.sin(lean + f * lean * 1.5) * 0.25; by -= Math.cos(lean + f * lean * 1.5) * 0.25;
          const ww = w * (1 - f * 0.8), px = Math.round(bx * ppc), py = Math.round(by * ppc), rr = Math.max(0, Math.round(ww * ppc));
          for (let yy = py - rr; yy <= py + rr; yy++) for (let xx = px - rr; xx <= px + rr; xx++) {
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            const i = yy * W + xx, sh = 0.75 + 0.4 * f;
            c.set(i, gr[0] * sh, gr[1] * sh, gr[2] * sh); c.height[i] = 1.1;
            if (xx + rr + 1 < W && yy + rr + 1 < H) c.mul(i + (rr + 1) + (rr + 1) * W, 0.92);
          }
        }
      }
    }
    weather(c, noise, fbm, { streaks: 0.16, grime: 0.06 });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label: 'Ratapihan betoniaita (laillinen)' };
  },
};
