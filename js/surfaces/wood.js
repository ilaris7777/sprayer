import { makeNoise } from '../shared/noise.js';
import { makeCanvas, rowsOf, tooth, runs, seeded, range, clamp, pick, smooth, weather, fq, HOT, TS, TM } from './kit.js';
import { hash2 } from '../shared/random.js';

// Construction hoarding / fences: plywood sheets, OSB boards or a board
// fence. Raw wood is a paint-eater: it soaks paint and shows grain through.
// Growth rings are contour lines: pale spring wood that slowly darkens and then ends sharply.
const late = (q) => { const p = q - Math.floor(q); return p < 0.9 ? p * p * p : 0.729 * (1 - (p - 0.9) * 10); };
export const wood = {
  id: 'wood', name: 'Työmaa-aita', group: 'Puu',
  params: { rough: 0.35, absorb: 0.6, dripMul: 0.7, heightCm: 0.5, bleed: 0.15, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x700d), { noise, fbm } = makeNoise(seed + 53);
    const c = makeCanvas(W, H, ppc), { Wc, Hc, albedo, height } = c;
    const kind = pick(rng, ['ply', 'ply', 'osb', 'fence']);
    const age = range(rng, 0, 1); // fresh yellow → weathered grey
    const tint = (r, g, b) => { const grey = (r + g + b) / 3 * 0.85; return [r + (grey - r) * age * 0.8, g + (grey - g) * age * 0.8, b + (grey - b) * age * 0.6]; };
    const painted = kind !== 'fence' && rng() < 0.35 ? pick(rng, [[0.2, 0.34, 0.24], [0.24, 0.25, 0.27], [0.6, 0.6, 0.57], [0.22, 0.3, 0.42]]) : null;
    let label = 'Vaneriaita';
    const own = seeded(seed, 0x33a7), R = rowsOf(W, ppc), sand = tooth(seed + 1, ppc, 0.14), src = new Uint8Array(W * H);
    // countersunk screw or nail head inside its square of the grid, u and v = -1..1
    const head = (i, u, v, k) => { const d = Math.sqrt(u * u + v * v); if (d < 0.95) { const q = k * (1 - (u + v) * 0.22) * (d > 0.7 ? 0.7 : 1); c.set(i, q * 1.04, q, q * 0.96); src[i] = 220; } else c.mul(i, 0.72); };
    if (kind === 'ply') {
      const sw = 122, sh = 244, ox = rng() * sw, oy = -rng() * 60;
      const LX = new Float32Array(W), SS = new Float32Array(W), ST = new Float32Array(W), at = (a, k, plus) => (xc) => { const x = Math.min(W - 1, Math.floor(xc * ppc)); return a[x] * k + (plus ? SS[x] * plus : 0); };
      let sheet = NaN, F1, F2, F3; const [tr, tg, tb] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((u) => tint(...u)); // tint() is linear
      for (let y = 0; y < H; y++) {
        const yc = (y + 0.5) / ppc, sy = Math.floor((yc - oy) / sh), ly = yc - oy - sy * sh;
        if (sy !== sheet) {
          sheet = sy;
          for (let x = 0; x < W; x++) { const xc = (x + 0.5) / ppc, sx = Math.floor((xc - ox) / sw); LX[x] = xc - ox - sx * sw; SS[x] = hash2(sx, sy, seed) * 100; ST[x] = (hash2(sx, sy, seed + 1) - 0.5) * 0.08; }
          F1 = R.map(noise, at(LX, 0.017, 1), (v) => v * 0.0042, 3); F2 = R.map(noise, at(LX, fq(5, ppc), 1), (v) => v * 0.16, 1); F3 = R.map(noise, at(LX, 0.4, 1), (v) => v * 0.03, 1);
        }
        const A = F1(ly), B = F2(ly), C = F3(ly), T = (y & TM) << TS, ey = Math.min(ly, sh - ly), row = y * W, sv = ly % 30;
        for (let x = 0; x < W; x++) {
          const lx = LX[x], ed = Math.min(lx, sw - lx), i = row + x, f = sand[T | (x & TM)], b = B[x] - 0.5, fig = C[x] - 0.5;
          // rotary-cut veneer: long cathedral figure, pores along the sheet, fine checks as it dries out
          const ring = late(A[x] * 13 + fig * 0.5 + b * 0.1), check = age > 0.35 && b > 0.33 ? (b - 0.33) * 3.2 * age * (C[x] > 0.45 ? 1 : 0) : 0;
          const seam = Math.min(ed, ey) < 0.35, damp = Math.max(0, 1 - Math.min(ed, ey) / 5);
          const k = (1 - ring * 0.17 + fig * 0.09 + b * 0.06 + f * 0.008 - check * 0.5 - damp * damp * 0.13 * (0.4 + age)) * (seam ? 0.42 : 1), t = ST[x];
          const r0 = 0.78 + t - ring * 0.01, g0 = 0.62 + t - ring * 0.035, b0 = 0.42 + t - ring * 0.045, o = i * 3;
          albedo[o] = (r0 * tr[0] + g0 * tg[0] + b0 * tb[0]) * k; albedo[o + 1] = (r0 * tr[1] + g0 * tg[1] + b0 * tb[1]) * k; albedo[o + 2] = (r0 * tr[2] + g0 * tg[2] + b0 * tb[2]) * k;
          height[i] = seam ? 0 : 0.6 + fig * 0.08 - ring * 0.05 + b * 0.05 - check * 0.3 + f * 0.006;
          // screws every 30 cm along the sheet edges and the middle stud
          if (sv < 0.7) { const e = ed > 1 && ed < 1.7 ? (ed - 1.35) / 0.35 : Math.abs(lx - sw / 2) < 0.4 ? (lx - sw / 2) / 0.4 : 9; if (e < 9) { head(i, e, (sv - 0.35) / 0.35, 0.3); height[i] = 0.9; c.hot[i] = HOT.bolt; } }
        }
      }
      // football patches
      for (let p = 0; p < 6; p++) {
        const px = rng() * Wc, py = rng() * Hc, a = range(rng, 2, 3.5), bb = a * 0.45;
        c.rect(px - a, py - bb, px + a, py + bb, (i, xc, yc) => { const d = ((xc - px) / a) ** 2 + ((yc - py) / bb) ** 2; if (d < 1) { const k = d > 0.84 ? 0.76 : 1.05 - late(xc * 0.5 + noise(xc * 0.3 + p, yc * 0.7) * 3) * 0.12; c.mul(i, k); } });
      }
    } else if (kind === 'osb') {
      label = 'OSB-levyaita';
      const sw = 125, ox = rng() * sw;
      // pressed wood strands, laid one over another as they lie in the board: each has its own direction, tone and
      // grain, a lit upper and a shaded lower edge
      const [br, bg, bb] = tint(0.5, 0.37, 0.21);
      for (let i = 0; i < W * H; i++) { const f = sand[(((i / W) | 0) & TM) << TS | (i % W & TM)], k = 1.12 + f * 0.05; c.set(i, br * k, bg * k, bb * k); height[i] = 0.42 + f * 0.01; }
      const GR = new Float32Array(256 * 32); { const nn = fq(3, ppc) / ppc; for (let u = 0; u < 32; u++) for (let v = 0; v < 256; v++) GR[u * 256 + v] = (noise(v * nn * 1.6, u * 0.5) - 0.5) * 1.3 + (noise(v * nn * 0.5 + 50, u * 0.3) - 0.5); }
      for (let n = Math.round(Wc * Hc / 15 * 4); n > 0; n--) {
        const px = own() * Wc, py = own() * Hc, L = 2.2 + own() * own() * 5.5, w = 0.45 + own() * own() * 1.5, a = Math.PI / 2 + (own() - own()) * 1.25 + (own() < 0.12 ? 1.5 : 0), ca = Math.cos(a), sa = Math.sin(a);
        const q = own(), t = 0.96 + (own() - 0.5) * 0.24 - (q > 0.93 ? 0.15 : 0), red = q > 0.75 ? 0.02 : 0, lev = 0.44 + own() * 0.2, gv = (own() * 256) | 0, gu = (own() * 32) | 0, lit = ca > 0 ? 1 : -1;
        const [sr, sg, sb] = tint(0.76 + red, 0.59 - red * 0.5, 0.37 - red), hp = 0.5 / ppc, eh = Math.abs(sa) * L + Math.abs(ca) * w + hp, y0 = Math.max(0, Math.ceil((py - eh) * ppc)), y1 = Math.min(H - 1, Math.floor((py + eh) * ppc));
        for (let y = y0; y <= y1; y++) {
          const dy = y / ppc - py;
          // span of this row inside the turned rectangle |u| < L, |v| < w; u = dx ca + dy sa, v = -dx sa + dy ca
          let xa = -99, xb = 99; const lim = (m, o, r) => { if (Math.abs(m) < 1e-4) { if (Math.abs(o) > r) xb = -99; return; } const p = (-r - o) / m, s2 = (r - o) / m; xa = Math.max(xa, Math.min(p, s2)); xb = Math.min(xb, Math.max(p, s2)); };
          lim(ca, dy * sa, L + hp); lim(-sa, dy * ca, w + hp);
          const X0 = Math.max(0, Math.ceil((px + xa) * ppc)), X1 = Math.min(W - 1, Math.floor((px + xb) * ppc));
          for (let x = X0; x <= X1; x++) {
            const dx = x / ppc - px, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, g = GR[((((u * 1.4 + 90) | 0) + gu) & 31) << 8 | (((v * ppc + 400) | 0) + gv) & 255], e = Math.min(w - Math.abs(v), L - Math.abs(u)), al = e < hp ? (e + hp) * ppc : 1;
            const k = (t + g * 0.11) * (e < 0.16 ? (v * lit < 0 ? 0.84 : 1.05) : 1), i = y * W + x, o = i * 3;
            albedo[o] += (sr * k - albedo[o]) * al; albedo[o + 1] += (sg * k - albedo[o + 1]) * al; albedo[o + 2] += (sb * k - albedo[o + 2]) * al; height[i] += (lev + g * 0.04 - height[i]) * al;
          }
        }
      }
      for (let x = 0; x < W; x++) { const lx = (((x + 0.5) / ppc - ox) % sw + sw) % sw; if (Math.min(lx, sw - lx) < 0.35) for (let y = 0; y < H; y++) { c.mul(y * W + x, 0.4); height[y * W + x] = 0; } }
    } else {
      label = 'Lauta-aita';
      const bw = range(rng, 9, 14), gap = range(rng, 0.4, 1.6), rails = [range(rng, 25, 40), range(rng, 150, 170)];
      // per column: which board, where on it, its own numbers
      const LX = new Float32Array(W), BS = new Float32Array(W), BT = new Float32Array(W), BD = new Float32Array(W), BY = new Float32Array(W), [tr, tg, tb] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((u) => tint(...u));
      for (let x = 0; x < W; x++) {
        const xc = (x + 0.5) / ppc, bi = Math.floor(xc / (bw + gap)), lx = xc - bi * (bw + gap), d = lx / bw - 0.2 - 0.6 * hash2(bi, 9, seed);
        LX[x] = lx; BS[x] = hash2(bi, 3, seed) * 100; BT[x] = (hash2(bi, 5, seed) - 0.5) * 0.12; BD[x] = d * d * (9 + 12 * hash2(bi, 11, seed)); BY[x] = (hash2(bi, 13, seed) - 0.5) * 0.09;
      }
      const at = (k) => (xc) => { const x = Math.min(W - 1, Math.floor(xc * ppc)); return LX[x] * k + BS[x]; };
      const G1 = R.map(noise, at(0.3), (v) => v * 0.02), G2 = R.map(noise, at(fq(5.5, ppc)), (v) => v * 0.13), G3 = R.map(noise, at(0.9), (v) => v * 0.05);
      for (let y = 0; y < H; y++) {
        const yc = (y + 0.5) / ppc, A = G1(yc), B = G2(yc), C = G3(yc), T = (y & TM) << TS, foot = yc > Hc - 18 ? 0.75 + 0.25 * ((Hc - yc) / 18) : 1; // wet, darker foot
        const rail = rails.some((ry) => Math.abs(yc - ry) < 4.5), near = rails.find((ry) => Math.abs(yc - ry) < 0.6);
        for (let x = 0; x < W; x++) {
          const i = y * W + x, lx = LX[x], o = i * 3, f = sand[T | (x & TM)];
          if (lx > bw) { // the gap: dark yard behind, a dim rail crossing it
            const e = (lx - bw) / gap, k = rail ? 0.15 + e * 0.05 + f * 0.006 : 0.03 + e * 0.025 + (A[x] - 0.5) * 0.02;
            albedo[o] = k * 1.05; albedo[o + 1] = k; albedo[o + 2] = k * 0.86; height[i] = 0; continue;
          }
          // flat-sawn pine: arches of growth rings up the middle of the board, close lines at its edges, silver
          // fibres and drying checks when it has stood outside for years
          const b = B[x] - 0.5, w = C[x] - 0.5, ring = late(BD[x] + yc * BY[x] + A[x] * 3.2 + w * 0.35), check = b > 0.34 && w > 0.02 ? (b - 0.34) * 3 * age : 0, t = BT[x];
          const edge = lx < 0.7 ? 1.1 - lx * 0.14 : lx > bw - 0.8 ? 0.72 + (bw - lx) * 0.35 : 1;
          const k = (1 - ring * (0.2 - age * 0.05) + b * 0.09 + w * 0.08 + f * 0.008 - check * 0.55) * edge * foot, r0 = 0.72 + t, g0 = 0.565 + t - ring * 0.03, b0 = 0.39 + t - ring * 0.04;
          albedo[o] = (r0 * tr[0] + g0 * tg[0] + b0 * tb[0]) * k; albedo[o + 1] = (r0 * tr[1] + g0 * tg[1] + b0 * tb[1]) * k; albedo[o + 2] = (r0 * tr[2] + g0 * tg[2] + b0 * tb[2]) * k;
          height[i] = 0.6 + (lx / bw - 0.5) * 0.1 + b * 0.05 - ring * 0.03 - check * 0.25 + f * 0.005;
          if (near !== undefined && Math.abs(lx - bw / 2) < 0.7) { head(i, (lx - bw / 2) / 0.7, (yc - near) / 0.6, 0.24 * foot); c.hot[i] = HOT.bolt; }
        }
      }
      // knots
      for (let k = 0; k < 14; k++) {
        const kx = rng() * Wc, ky = rng() * Hc, r = range(rng, 0.8, 2.2);
        c.rect(kx - r * 2, ky - r * 2, kx + r * 2, ky + r * 2, (i, xc, yc) => { const d = Math.hypot(xc - kx, (yc - ky) * 0.7) / r + (noise(xc * 0.9 + k, yc * 0.9) - 0.5) * 0.3; if (d >= 2 || c.albedo[i * 3] < 0.12) return;
          if (d < 1) { const q = 0.62 - late(d * r * 2.2) * 0.2 - smooth(0.82, 0.95, d) * 0.2; c.mul(i, q); c.albedo[i * 3] *= 1.06; if (d > 0.9) c.height[i] -= 0.1; } // hard knot: fine rings, a dark bark rim
          else c.mul(i, 0.88 + (d - 1) * 0.12 - late(d * 3.5) * 0.12 * (2 - d)); }); // the grain flows around it
      }
    }
    if (painted) {
      // an old coat of paint, peeling in places
      const pF = R.fbm(noise, 0.09, 5, 0.07, 0, 4), qF = R.noise(noise, 0.8, 0, 0.8), roll = tooth(seed + 3, ppc, 0.4);
      for (let y = 0; y < H; y++) {
        const yc = (y + 0.5) / ppc, P = pF(yc), Q = qF(yc), T = (y & TM) << TS;
        for (let x = 0; x < W; x++) {
          const g = roll[T | (x & TM)], peel = P[x] + (Q[x] - 0.5) * 0.08 + g * 0.003, i = y * W + x;
          if (peel < 0.3) { if (peel > 0.29) c.mul(i, 0.84); continue; } // small peeled spots show the wood, shaded by the lip of the paint
          // the grain and the filled screw heads still read through the coat
          const k = 0.95 + g * 0.01 + (height[i] - 0.6) * 0.35 + (P[x] - 0.5) * 0.08;
          c.mix(i, painted[0] * k, painted[1] * k, painted[2] * k, Math.min(0.94, (peel - 0.3) * 24)); if (peel < 0.315) height[i] += 0.05;
        }
      }
      label += ', maalattu';
    }
    runs(c, src, noise, { len: 14 + age * 14, col: [0.22, 0.17, 0.13], amount: 0.2 + age * 0.35, seed: 9, split: 1.6 }); // iron stains the wood below the screws
    // poster remnants (paper scraps) near eye level
    for (let p = 0; p < Math.floor(rng() * 4); p++) {
      const px = rng() * (Wc - 60), py = range(rng, 40, 120), pw = range(rng, 30, 60), ph = pw * 1.4;
      const pc = pick(rng, [[0.92, 0.9, 0.84], [0.95, 0.85, 0.3], [0.85, 0.3, 0.25], [0.6, 0.75, 0.9]]);
      const X0 = Math.max(0, Math.floor(px * ppc)), tear = rowsOf(Math.max(1, Math.min(W - 1, Math.ceil((px + pw) * ppc)) - X0 + 1), ppc).map(noise, (x) => (x + X0 / ppc) * 0.08 + p * 9, (v) => v * 0.08, 4);
      c.rect(px, py, px + pw, py + ph, (i, xc, yc) => {
        const torn = tear(yc)[(i % W) - X0];
        if (torn < 0.52) { if (torn > 0.512) c.mul(i, 0.82); return; }
        // rain-washed print on wrinkled paper, torn to white fibre at the edges
        const u = (xc - px) / pw, v = (yc - py) / ph, g = sand[(((i / W) | 0) & TM) << TS | (i % W & TM)], wr = noise(xc * 0.35 + p, yc * 0.22) - 0.5, line = Math.floor((v - 0.7) / 0.05);
        let k = 0.93 + wr * 0.14 + g * 0.008, ink = 0;
        if (v > 0.08 && v < 0.25) ink = noise(xc * 0.42 + p * 7, 3.1) > 0.42 && Math.abs(((u * 9.3) % 1) - 0.5) < 0.36 ? 0.62 : 0; // a heading, no longer legible
        else if (v > 0.7 && u > 0.1 && u < 0.86 && (v - 0.7) / 0.05 - line < 0.45) ink = noise(xc * fq(1.6, ppc) + line * 13, line + p * 5) > 0.42 ? 0.5 : 0;
        else if (Math.hypot(u - 0.5, (v - 0.47) * 1.4) < 0.24) ink = 0.3;
        ink *= 0.5 + noise(xc * 0.2, yc * 0.09 + p * 3) * 0.7;
        const fib = torn < 0.532 ? clamp((0.532 - torn) / 0.008) : 0, wash = 0.22 + (noise(xc * 0.05 + 8, yc * 0.03) - 0.5) * 0.3;
        for (let j = 0; j < 3; j++) { let q = pc[j] + (0.86 - pc[j]) * wash; q += (0.13 - q) * ink; q += (0.9 - q) * fib * 0.85; c.albedo[i * 3 + j] = q * k; }
        c.height[i] = 0.7 + wr * 0.05; c.hot[i] = HOT.sign;
      });
    }
    weather(c, noise, fbm, { streaks: 0.1, grime: 0.14 });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label, params: kind === 'fence' ? { absorb: 0.55, heightCm: 0.9 } : kind === 'osb' ? { absorb: 0.7, rough: 0.5 } : (painted ? { absorb: 0.25 } : {}) };
  },
};
