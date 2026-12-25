import { makeNoise } from '../shared/noise.js';
import { hash2 } from '../shared/random.js';
import { makeCanvas, rowsOf, coarse, tooth, wash, pits, seeded, range, pick, smooth, TS, TM } from './kit.js';

// Old brick wall: 21.5 x 6.5 cm bricks, ~1 cm mortar joints that soak paint
// and stay darker; bricks vary in colour and have chipped edges.
export const brick = {
  id: 'brick', name: 'Tiiliseinä', group: 'Kivi ja rappaus',
  params: { rough: 0.6, absorb: 0.45, dripMul: 0.75, heightCm: 1.0, bleed: 0.35, metal: 0 },
  generate(W, H, ppc, seed) {
    const { noise, fbm } = makeNoise(seed);
    const rng = seeded(seed, 0xb71c);
    const BW = range(rng, 21, 25), BH = range(rng, 6.5, 8.5), M = range(rng, 0.8, 1.4);
    // brick palette: red, dark brown, yellow clinker or painted brick
    const PAL = [[0.62, 0.31, 0.22, 0.12, 0.08], [0.48, 0.27, 0.2, 0.08, 0.05], [0.72, 0.58, 0.4, 0.08, 0.06], [0.55, 0.22, 0.17, 0.1, 0.06]];
    const pal = pick(rng, PAL), mortar = pick(rng, [[190, 180, 165], [150, 145, 138], [205, 200, 190], [110, 105, 100]]).map((v) => v / 255);
    const paintCol = rng() < 0.2 ? pick(rng, [[0.88, 0.87, 0.83], [0.3, 0.35, 0.4], [0.7, 0.2, 0.18]]) : null;
    const header = rng() < 0.25; // english bond: every other row headers
    const burnt = range(rng, 0.8, 0.95);
    const c = makeCanvas(W, H, ppc), { albedo, height } = c, Hc = H / ppc, Wc = W / ppc;
    const R = rowsOf(W, ppc, 0), jitA = R.noise(noise, 1.3, 0, 1.3), sootF = R.fbm(noise, 0.02, 0, 0.04, 0, 3), limeF = R.fbm(noise, 0.07, 70, 0.09, 0, 3);
    const sand = tooth(seed + 1, ppc, 0.13), clay = tooth(seed + 2, ppc, 0.42), rain = wash(noise, W, H, ppc, { seed, reach: 0.6 });
    // per column for the current course: distance to the joint and the brick's own numbers
    const lx = new Float32Array(W), ex = new Float32Array(W), h1 = new Float32Array(W), h2 = new Float32Array(W), h3 = new Float32Array(W), kiss = new Float32Array(W);
    let course = -1, spotF = null, bloomF = null;
    const lay = (row) => {
      course = row;
      const off = header ? ((row & 1) ? BW / 4 : 0) : (row & 1) ? BW / 2 : 0, BWr = header && (row & 1) ? BW / 2 : BW;
      let last = NaN, a = 0, b = 0, d = 0, k0 = 0, kw = 0, kd = 0;
      for (let x = 0; x < W; x++) {
        const xc = x / ppc, bx = Math.floor((xc + off) / BWr), l = xc + off - bx * BWr;
        if (bx !== last) {
          last = bx; a = hash2(bx, row, seed); b = hash2(bx + 99, row, seed); d = hash2(bx, row + 77, seed);
          const q = hash2(bx + 31, row, seed); k0 = BWr * (0.2 + 0.6 * q); kw = 1.6 + 3 * hash2(bx, row + 31, seed); kd = q > 0.5 ? 0.13 * (q - 0.3) : 0; // a paler or darker band where bricks touched in the kiln
        }
        lx[x] = l; ex[x] = Math.min(l, BWr - M - l); h1[x] = a; h2[x] = b; h3[x] = d; kiss[x] = kd ? kd * smooth(kw + 1.2, kw, Math.abs(l - k0)) : 0;
      }
      spotF = R.map(noise, (xc) => xc * 0.35 + h1[Math.min(W - 1, Math.round(xc * ppc))] * 50, (yc) => yc * 0.35, 3);
      bloomF = R.map(noise, (xc) => xc * 0.12 + h2[Math.min(W - 1, Math.round(xc * ppc))] * 30, (yc) => yc * 0.3, 3);
    };
    for (let y = 0; y < H; y++) {
      const yc = y / ppc, row = Math.floor(yc / BH), ly = yc - row * BH, ey = Math.min(ly, BH - M - ly);
      if (row !== course) lay(row);
      const JA = jitA(yc), SP = spotF(yc), BL = bloomF(yc), SO = sootF(yc), LI = limeF(yc), Q = rain(yc), T = (y & TM) << TS, T2 = ((y + 301) & TM) << TS;
      for (let x = 0; x < W; x++) {
        const i = y * W + x, o = i * 3, f = sand[T | (x & TM)], g = clay[T2 | (x & TM)], hb = h1[x], hb2 = h2[x], hb3 = h3[x];
        const edge = Math.min(ex[x], ey) + (JA[x] - 0.5) * 0.3 + g * 0.01 - (g > 1.8 ? (g - 1.8) * 0.3 : 0); // distance to joint, with small chips
        // mortar and brick blend over a couple of millimetres: a rounded arris instead of a stair-stepped edge
        const t = edge <= -0.04 ? 0 : edge >= 0.24 ? 1 : (edge + 0.04) / 0.28, tb = t * t * (3 - 2 * t);
        const wet = 1 - Q[x] * 0.16;
        // joints are struck slightly hollow and collect dirt in the middle
        const jd = Math.min(1, Math.max(0, -edge / (M * 0.5))), mg = (0.6 + f * 0.03 + g * 0.022) * (1 - 0.12 * jd) * wet;
        const mr = mg * mortar[0], mgc = mg * mortar[1], mb = mg * mortar[2] * 1.02, mh = 0.24 - 0.1 * jd + f * 0.022 + g * 0.026;
        if (tb <= 0) { albedo[o] = mr; albedo[o + 1] = mgc; albedo[o + 2] = mb; height[i] = mh; continue; }
        const shade = (0.82 + hb * 0.3) * wet, spot = SP[x] - 0.5;
        // fired clay: sandy speckle, a darker kiln-kissed rim, the odd pale lime bloom
        const speck = g < -1.5 ? (g + 1.5) * 0.05 : g > 1.9 ? (g - 1.9) * 0.06 : 0;
        const rim = edge < 1.1 ? (1.1 - edge) * 0.07 : 0, bloom = hb3 > 0.6 && BL[x] > 0.62 ? (BL[x] - 0.62) * 0.9 : 0;
        const vary = hb2 * 0.7 + hb3 * 0.3; // red and green drift together, so a pale brick stays brick-coloured
        const tex = g * 0.013 + f * 0.012 + speck - rim;
        let r = (pal[0] + hb2 * pal[3]) * shade + spot * 0.18 + tex + bloom * 0.5;
        let gr = (pal[1] + vary * pal[4]) * shade + spot * 0.1 + tex * 0.9 + bloom * 0.55;
        let b = (pal[2] + hb * 0.05) * shade + spot * 0.06 + tex * 0.8 + bloom * 0.55;
        if (hb3 > burnt) { r *= 0.6; gr *= 0.62; b *= 0.66; } // burnt bricks
        const k = (1 - kiss[x]) * (1 - Math.max(0, SO[x] - 0.6) * 1.3);
        r *= k; gr *= k; b *= k;
        // a haze of old mortar left on the faces by the pointing trowel
        const haze = LI[x] > 0.55 ? Math.min(0.34, (LI[x] - 0.55) * 1.8) * smooth(3.2, 0.2, edge + g * 0.35) : 0;
        if (haze > 0) { r += (mortar[0] * 0.62 - r) * haze; gr += (mortar[1] * 0.62 - gr) * haze; b += (mortar[2] * 0.62 - b) * haze; }
        const chip = edge < 0.6 ? (0.6 - edge) * 0.5 : 0, bh = 0.82 + g * 0.026 + f * 0.03 + (hb - 0.5) * 0.08 - chip;
        albedo[o] = mr + (r - mr) * tb; albedo[o + 1] = mgc + (gr - mgc) * tb; albedo[o + 2] = mb + (b - mb) * tb;
        height[i] = mh + (bh - mh) * tb;
      }
    }
    const own = seeded(seed, 0xc1a7);
    pits(c, own, { n: Math.round(Wc * Hc * 0.05), r: [0.06, 0.34], depth: 0.26, dark: 0.32 });
    if (paintCol) {
      // an old coat of paint: thin on the arrises, flaking off in small scales
      const flake = coarse(W, H, ppc, 0.5, (x, y) => fbm(x * 0.16 + 9, y * 0.2, 4)), roll = tooth(seed + 7, ppc, 0.5);
      for (let y = 0; y < H; y++) {
        const F = flake((y + 0.5) / ppc), T = (y & TM) << TS;
        for (let x = 0; x < W; x++) {
          const i = y * W + x, o = i * 3, q = roll[T | (x & TM)], k = 0.75 + 0.35 * (albedo[o] + albedo[o + 1] + albedo[o + 2]) / 3 / 0.549;
          const off = smooth(0.71, 0.735, F[x] + q * 0.012 + (height[i] > 0.6 && height[i] < 0.76 ? 0.02 : 0)), a = 0.92 - off * 0.8;
          for (let j = 0; j < 3; j++) albedo[o + j] += (paintCol[j] * k * (1 + q * 0.006) - albedo[o + j]) * a;
          if (off > 0 && off < 1) height[i] += 0.03;
        }
      }
    }
    const names = ['punatiili', 'tumma tiili', 'keltatiili', 'vanha punatiili'];
    return { albedo: c.toBytes(), height, label: paintCol ? 'Maalattu tiiliseinä' : `Tiiliseinä, ${names[PAL.indexOf(pal)]}${header ? ', englantilainen limitys' : ''}`, params: paintCol ? { absorb: 0.25 } : {} };
  },
};
