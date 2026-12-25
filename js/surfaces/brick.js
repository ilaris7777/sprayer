import { makeNoise } from '../shared/noise.js';
import { hash2 } from '../shared/random.js';
import { seeded, range, pick, pipe, ROWS } from './kit.js';

// Old brick wall: 21.5 x 6.5 cm bricks, ~1 cm mortar joints that soak paint
// and stay darker; bricks vary in colour and have chipped edges.
export const brick = {
  id: 'brick', name: 'Tiiliseinä', group: 'Kivi ja rappaus',
  params: { rough: 0.6, absorb: 0.45, dripMul: 0.75, heightCm: 1.0, bleed: 0.35, metal: 0 },
  generate(W, H, ppc, seed) {
    const { noise, fbm } = makeNoise(seed);
    const albedo = new Uint8ClampedArray(W * H * 3);
    const height = new Float32Array(W * H);
    const rng = seeded(seed, 0xb71c);
    const BW = range(rng, 21, 25), BH = range(rng, 6.5, 8.5), M = range(rng, 0.8, 1.4);
    // brick palette: red, dark brown, yellow clinker or painted brick
    const PAL = [[0.62, 0.31, 0.22, 0.12, 0.08], [0.48, 0.27, 0.2, 0.08, 0.05], [0.72, 0.58, 0.4, 0.08, 0.06], [0.55, 0.22, 0.17, 0.1, 0.06]];
    const pal = pick(rng, PAL), mortar = pick(rng, [[190, 180, 165], [150, 145, 138], [205, 200, 190], [110, 105, 100]]);
    const paintCol = rng() < 0.2 ? pick(rng, [[0.88, 0.87, 0.83], [0.3, 0.35, 0.4], [0.7, 0.2, 0.18]]) : null;
    const header = rng() < 0.25; // english bond: every other row headers
    const burnt = range(rng, 0.8, 0.95);
    for (let y = ROWS.y0, yE = Math.min(H, ROWS.y1); y < yE; y++) { // [baker] ROWS
      const yc = y / ppc;
      const row = Math.floor(yc / BH);
      const off = header ? ((row & 1) ? BW / 4 : 0) : (row & 1) ? BW / 2 : 0;
      const BWr = header && (row & 1) ? BW / 2 : BW;
      const ly = yc - row * BH;
      for (let x = 0; x < W; x++) {
        const xc = x / ppc, i = y * W + x, o = i * 3;
        const bx = Math.floor((xc + off) / BWr);
        const lx = xc + off - bx * BWr;
        const jit = (noise(xc * 1.3, yc * 1.3) - 0.5) * 0.5;
        const edge = Math.min(lx, BWr - M - lx, ly, BH - M - ly) + jit; // distance to joint
        const grain = noise(xc * 5, yc * 5) - 0.5;
        const fine = noise(xc * 16, yc * 16) - 0.5;
        // mortar and brick blend over a couple of millimetres: a rounded arris instead of a stair-stepped edge
        const t = edge <= -0.04 ? 0 : edge >= 0.24 ? 1 : (edge + 0.04) / 0.28, tb = t * t * (3 - 2 * t);
        const mg = 0.5 + grain * 0.12 + fine * 0.1;
        // joints are struck slightly hollow and collect dirt in the middle
        const jd = Math.min(1, Math.max(0, -edge / (M * 0.5)));
        const mr = mg * mortar[0] * (1 - 0.12 * jd), mgc = mg * mortar[1] * (1 - 0.12 * jd), mb = mg * mortar[2] * (1 - 0.1 * jd);
        const mh = 0.24 - 0.1 * jd + grain * 0.12 + fine * 0.08;
        if (tb <= 0) { albedo[o] = mr; albedo[o + 1] = mgc; albedo[o + 2] = mb; height[i] = mh; }
        else {
          const hb = hash2(bx, row, seed), hb2 = hash2(bx + 99, row, seed), hb3 = hash2(bx, row + 77, seed);
          const shade = 0.82 + hb * 0.3;
          const spot = fbm(xc * 0.35 + hb * 50, yc * 0.35, 3) - 0.5;
          // fired clay: sandy speckle, a darker kiln-kissed rim, the odd pale lime bloom
          const speck = hash2(x, y, seed + 5) > 0.9 ? -0.05 : hash2(x, y, seed + 6) > 0.95 ? 0.05 : 0;
          const rim = edge < 1.1 ? (1.1 - edge) * 0.07 : 0;
          const bloom = Math.max(0, fbm(xc * 0.12 + hb2 * 30, yc * 0.3, 3) - 0.62) * 0.9 * (hb3 > 0.6 ? 1 : 0);
          let r = (pal[0] + hb2 * pal[3]) * shade + spot * 0.18 + grain * 0.08 + speck - rim + bloom * 0.5;
          let g = (pal[1] + hb3 * pal[4]) * shade + spot * 0.1 + grain * 0.05 + speck - rim + bloom * 0.55;
          let b = (pal[2] + hb * 0.05) * shade + spot * 0.06 + grain * 0.04 + speck - rim * 0.8 + bloom * 0.55;
          if (hb3 > burnt) { r *= 0.6; g *= 0.62; b *= 0.66; } // burnt bricks
          const soot = Math.max(0, fbm(xc * 0.02, yc * 0.04, 3) - 0.6) * 0.6;
          r -= soot; g -= soot; b -= soot;
          const chip = edge < 0.6 ? (0.6 - edge) * 0.5 : 0;
          const pit = hash2(x >> 1, y >> 1, seed + 3) > 0.993 ? 0.3 : 0;
          const bh = 0.82 + grain * 0.14 + fine * 0.1 + (hb - 0.5) * 0.08 - chip - pit;
          albedo[o] = mr + (r * 255 - mr) * tb; albedo[o + 1] = mgc + (g * 255 - mgc) * tb; albedo[o + 2] = mb + (b * 255 - mb) * tb;
          height[i] = mh + (bh - mh) * tb;
        }
      }
    }
    if (paintCol) for (let i = ROWS.y0 * W, n = Math.min(H, ROWS.y1) * W; i < n; i++) { // [baker] ROWS
      const o = i * 3, k = 0.75 + 0.35 * (albedo[o] + albedo[o + 1] + albedo[o + 2]) / 3 / 140;
      const peel = hash2((i % W) >> 3, ((i / W) | 0) >> 3, seed + 11) > 0.97 ? 0.3 : 0.92;
      albedo[o] += (paintCol[0] * 255 * k - albedo[o]) * peel; albedo[o + 1] += (paintCol[1] * 255 * k - albedo[o + 1]) * peel; albedo[o + 2] += (paintCol[2] * 255 * k - albedo[o + 2]) * peel;
    }
    const names = ['punatiili', 'tumma tiili', 'keltatiili', 'vanha punatiili'];
    return { albedo, height, label: paintCol ? 'Maalattu tiiliseinä' : `Tiiliseinä, ${names[PAL.indexOf(pal)]}${header ? ', englantilainen limitys' : ''}`, params: paintCol ? { absorb: 0.25 } : {} };
  },
};
