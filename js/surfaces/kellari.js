import { makeNoise } from '../shared/noise.js';
import { mulberry32 } from '../shared/random.js';
import { makeCanvas, seeded, range, clamp, smooth, grille, text, HOT } from './kit.js';

// The basement under Pajakoulu: board-marked concrete, limewash above and old
// green oil paint below, heating pipes along the ceiling, a fuse box, pencil
// tallies and one bare bulb that lights the middle and lets the corners sink.
// The crack that runs down from the ceiling is the same crack that reaches the
// floor at the school wall upstairs, so its place never depends on the seed.
export const CRACK_X = 262;
const WARM = [1.16, 0.98, 0.72], COOL = [0.76, 0.86, 1.08];

// Broad, slow noise is sampled on a coarse grid and read back smoothly: a tone
// that changes over 20 cm does not need its own noise in every pixel.
export function coarse(W, H, ppc, stepX, stepY, fn) {
  const sx = Math.max(1, Math.round(stepX * ppc)), sy = Math.max(1, Math.round(stepY * ppc)), gw = Math.ceil(W / sx) + 2, gh = Math.ceil(H / sy) + 2, g = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) g[y * gw + x] = fn(x * sx / ppc, y * sy / ppc);
  return (x, y) => {
    const fx = x / sx, fy = y / sy, x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, i = y0 * gw + x0;
    const a = g[i] + (g[i + 1] - g[i]) * u, b = g[i + gw] + (g[i + gw + 1] - g[i + gw]) * u;
    return a + (b - a) * v;
  };
}
// Grain finer than a pixel is plain chance: a table of it is as good as noise and far quicker.
export function grit(rng) {
  const t = new Float32Array(65536); for (let k = 0; k < t.length; k++) t[k] = rng() - 0.5;
  return (x, y) => t[(x * 7919 + y * 104729 + ((x * y) >> 5)) & 65535];
}

// One wandering crack from a to b as a polyline with a width at every point.
// Its own random stream keeps the shape the same on every wall.
export function crackLine(ax, ay, bx, by, { seed = 1988, w0 = 0.5, w1 = 0.12, wander = 1, step = 0.8 } = {}) {
  const rng = mulberry32(seed), n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / step)), out = [];
  let off = 0, v = 0;
  const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    v = v * 0.72 + (rng() - 0.5) * 1.5 * wander; off = off * 0.96 + v;
    const hold = Math.min(1, t * 6, (1 - t) * 6); // both ends stay where they were asked to be
    out.push([ax + (bx - ax) * t + nx * off * hold, ay + (by - ay) * t + ny * off * hold, w0 + (w1 - w0) * t]);
  }
  return out;
}

// Cuts such a line into a wall: dark, deep, with a faint shadow along its lip.
export function drawCrack(c, line) {
  for (let k = 1; k < line.length; k++) {
    const [ax, ay, wa] = line[k - 1], [bx, by, wb] = line[k], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, w = Math.max(wa, wb), m = w + 0.7;
    c.rect(Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.max(ax, bx) + m, Math.max(ay, by) + m, (i, xc, yc) => {
      const t = clamp(((xc - ax) * dx + (yc - ay) * dy) / l2), d = Math.hypot(xc - ax - dx * t, yc - ay - dy * t), ww = wa + (wb - wa) * t;
      if (d < ww) { c.set(i, 0.1, 0.09, 0.085); c.height[i] = 0.02; c.hot[i] = HOT.crack; } else if (d < ww + 0.5 && c.hot[i] !== HOT.crack) c.mul(i, 0.985);
    });
  }
}

export const kellari = {
  id: 'kellari', name: 'Pajakoulun kellari', group: 'Kivi ja rappaus',
  params: { rough: 0.4, absorb: 0.36, dripMul: 0.85, heightCm: 0.8, bleed: 0.24, metal: 0, night: [...WARM, ...COOL] },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x5e11a), { noise, fbm } = makeNoise(seed + 57);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const BH = range(rng, 11.6, 13.2), oy = range(rng, 0, BH); // boards of the old formwork
    const yLine = oy + Math.round((94 - oy) / BH) * BH;           // where limewash ends and oil paint begins
    const bulb = { x: range(rng, 172, 232), y: 24 }, dz = range(rng, 46, 54);
    const box0 = { x0: 30, y0: 38, x1: 72, y1: 82 };
    const lime = [0.83, 0.81, 0.74], green = [0.44, 0.545, 0.47], stripe = [0.33, 0.17, 0.13];
    const wear = range(rng, 0.35, 0.8), ends = Array.from({ length: 24 }, () => rng() * Wc);

    // slow fields; the paint holds on behind the lettering and the tallies
    const keep = (x, y, cx, cy, rx, ry) => 1 - smooth(0.7, 1.9, Math.hypot((x - cx) / rx, (y - cy) / ry));
    const tone = coarse(W, H, ppc, 1.6, 1.6, (x, y) => fbm(x * 0.03, y * 0.035, 3) - 0.5);
    const flakeF = coarse(W, H, ppc, 0.5, 0.5, (x, y) => fbm(x * 0.05 + 9, y * 0.075, 4) + (noise(x * 0.9, y * 0.9) - 0.5) * 0.035 - 0.2 * keep(x, y, 363, 61, 29, 9) - 0.14 * keep(x, y, 111, 77, 35, 11));
    const damp = coarse(W, H, ppc, 1.2, 40, (x) => 168 + (fbm(x * 0.05 + 40, 3.1, 4) - 0.5) * 34);
    const salt = coarse(W, H, ppc, 1.2, 1.2, (x, y) => Math.max(0, noise(x * 0.07 + 5, y * 0.05) - 0.34) * 0.3);
    const run = coarse(W, H, ppc, 0.9, 6, (x, y) => noise(x * 0.22 + 60, y * 0.012));
    const veinF = coarse(W, H, ppc, 0.8, 0.12, (x, y) => noise(x * 0.42 + Math.floor((y - oy) / BH) * 37, y * 5.2) - 0.5);
    const gr = grit(rng);

    const crackA = crackLine(CRACK_X, -1, CRACK_X - 21, 138, { w0: 0.62, w1: 0.1 });
    const crackB = crackLine(crackA[70][0], crackA[70][1], CRACK_X + 26, 92, { seed: 77, w0: 0.34, w1: 0.08, wander: 0.8 });
    const near = new Float32Array(Math.ceil(Hc) + 2).fill(1e3); // crack x per cm of height: plaster lets go along it
    for (const [x, y] of crackA) { const k = Math.round(y); if (k >= 0 && k < near.length) near[k] = x; }

    c.all((i, xc, yc, x, y) => {
      const row = Math.floor((yc - oy) / BH), ly = (yc - oy) - row * BH;
      const fine = gr(x, y), vein = veinF(x, y);
      const joint = Math.min(ly, BH - ly), endD = Math.abs(xc - ends[(row + 24) % 24]);
      const bow = Math.sin(row * 12.9898) * 0.05;                                  // no two boards sat quite flush
      const n = tone(x, y);
      let k = 0.5 + n * 0.16 + vein * 0.05 + fine * 0.05, h = 0.6 + bow + vein * 0.1 + fine * 0.06;
      if (joint < 0.32) { k *= 0.86; h += 0.2 * (1 - joint / 0.32); }                 // fin of concrete between two boards
      if (endD < 0.22) { k *= 0.86; h += 0.1; }
      let r = k, g = k * 0.985, b = k * 0.94;
      // the paint: thick, lifted at its edges, gone where water has been behind it
      const dCr = Math.abs(xc - near[clamp(Math.round(yc), 0, near.length - 1) | 0]);
      const loose = flakeF(x, y) + fine * 0.018 + (dCr < 9 ? (9 - dCr) * 0.016 : 0) + smooth(damp(x, y) - 14, Hc, yc) * 0.13;
      const thr = 0.75 - wear * 0.1;
      if (loose < thr) {
        const up = yc < yLine - 1.9, mid = !up && yc < yLine, P = up ? lime : mid ? stripe : green;
        const sh = up ? 1 + n * 0.1 + fine * 0.045 + vein * 0.03 : 1 + n * 0.16 + fine * 0.05;
        const smoke = up ? Math.max(0, run(x, y) - 0.62) * 0.35 * (1 - yc / yLine) : 0; // soot from the old boiler
        r = P[0] * sh - smoke; g = P[1] * sh - smoke; b = P[2] * sh - smoke * 0.9;
        h += up ? 0.07 : 0.1;
        if (loose > thr - 0.02) { h += 0.07; r *= 1.05; g *= 1.05; b *= 1.05; }
      } else if (loose < thr + 0.012) { r *= 0.8; g *= 0.8; b *= 0.8; }
      // rising damp with a pale line of salt where it stops
      const dy = yc - damp(x, y);
      if (dy > 0) { const d = Math.min(1, dy / 26) * 0.24; r *= 1 - d; g *= 1 - d * 0.94; b *= 1 - d * 0.9; }
      if (Math.abs(dy) < 2.6) { const s = (1 - Math.abs(dy) / 2.6) * salt(x, y) * (0.7 + fine); r += s; g += s; b += s; }
      if (yc > Hc - 5) { const q = 0.33 + fine * 0.06 + n * 0.06; r = q; g = q * 0.98; b = q * 0.95; h = 0.9; if (yc < Hc - 4.4) { r *= 1.3; g *= 1.3; b *= 1.3; c.hot[i] = HOT.edge; } }
      const o = i * 3; c.albedo[o] = r; c.albedo[o + 1] = g; c.albedo[o + 2] = b; c.height[i] = h;
    });

    // air bubbles left by the pour, half filled where there is paint
    for (let k = 0; k < 620; k++) {
      const px = rng() * Wc, py = 18 + rng() * (Hc - 26), q = range(rng, 0.14, 0.42) * (rng() < 0.12 ? 1.7 : 1);
      c.rect(px - q, py - q, px + q, py + q, (i, xc, yc) => { const d = Math.hypot(xc - px, yc - py) / q; if (d < 1) { c.mul(i, 0.8 + 0.18 * d); c.height[i] -= 0.22 * (1 - d * d); } });
    }

    // the crack
    drawCrack(c, crackA); drawCrack(c, crackB);

    // pencil: a line, thin and a little shaky
    const pencil = (x0, y0, x1, y1, a = 0.6, w = 0.16) => { const l = Math.hypot(x1 - x0, y1 - y0); c.rect(Math.min(x0, x1) - 0.6, Math.min(y0, y1) - 0.6, Math.max(x0, x1) + 0.6, Math.max(y0, y1) + 0.6, (i, xc, yc) => {
      const t = clamp(((xc - x0) * (x1 - x0) + (yc - y0) * (y1 - y0)) / (l * l)), d = Math.hypot(xc - x0 - (x1 - x0) * t, yc - y0 - (y1 - y0) * t);
      if (d < w) c.mix(i, 0.27, 0.27, 0.29, a * (0.55 + 0.45 * noise(xc * 4, yc * 4)));
    }); };
    // tallies: every fifth crosses the four before it
    let tx = 84;
    for (let r2 = 0; r2 < 2; r2++) { tx = 84; for (let g5 = 0; g5 < 6; g5++) {
      if (r2 === 1 && g5 === 5) { for (let q = 0; q < 2; q++) pencil(tx + q * 1.3, 78.4 + rng() * 0.5, tx + q * 1.3 + (rng() - 0.5) * 0.5, 82.4 + rng() * 0.4); tx += 5; break; }
      const y = r2 ? 78.4 : 71.6;
      for (let q = 0; q < 4; q++) pencil(tx + q * 1.3, y + rng() * 0.5, tx + q * 1.3 + (rng() - 0.5) * 0.5, y + 4 + rng() * 0.4);
      pencil(tx - 0.9, y + 3.6, tx + 4.9, y + 0.5); tx += 8.2;
    } }
    // two letters at the end of the row, smaller than the marks
    for (const hx of [tx + 3, tx + 6.4]) { pencil(hx, 79.4, hx, 82.6, 0.5); pencil(hx + 1.8, 79.3, hx + 1.8, 82.6, 0.5); pencil(hx, 81, hx + 1.8, 80.9, 0.5); }

    // pipes along the ceiling: a wide one in a plaster jacket and a thin copper one under it
    const hPipe = (py, r, col, shine, every) => c.rect(-1, py - r - 0.2, Wc + 1, py + r + 2.6, (i, xc, yc) => {
      const d = (yc - py) / r;
      if (Math.abs(d) > 1) { if (d > 1) c.mul(i, 0.66 + 0.13 * (yc - py - r)); return; }
      const nz = Math.sqrt(1 - d * d), lam = clamp(0.32 + 0.78 * (nz * 0.7 + d * 0.35)); // the light comes from below here
      const clampOn = every && ((xc + 31) % every) < 2.4, n = (noise(xc * 0.12, yc * 2) - 0.5) * 0.08, sp = Math.pow(clamp(1 - Math.abs(d - 0.35) * 3.4), 3) * shine;
      const q = lam * (clampOn ? 0.6 : 1);
      c.set(i, (col[0] + n) * q + sp, (col[1] + n) * q + sp, (col[2] + n) * q + sp * 0.8); c.height[i] = 1.1 + nz * 0.7; c.hot[i] = HOT.pipe;
    });
    hPipe(4.6, 4.2, [0.74, 0.71, 0.63], 0.04, 92);
    hPipe(12.4, 1.5, [0.56, 0.33, 0.2], 0.3, 58);
    // a red valve wheel on the copper pipe
    const vx = range(rng, 306, 330), vy = 12.4;
    c.rect(vx - 7, vy - 7, vx + 8, vy + 8, (i, xc, yc) => {
      const dx = xc - vx, dy = yc - vy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const rim = Math.abs(d - 5) < 0.75, spoke = d < 5 && Math.abs(Math.sin(a * 1.5)) * d < 0.62, hub = d < 1.5;
      if (rim || spoke || hub) { const q = 0.82 - (dx + dy) * 0.028; c.set(i, 0.62 * q, 0.13 * q, 0.1 * q); c.height[i] = 2; c.hot[i] = HOT.bolt; }
      else { const ex = dx - 1, ey = dy - 1.2, e = Math.hypot(ex, ey); if (Math.abs(e - 5) < 0.8 && yc > 14) c.mul(i, 0.72); }
    });

    // fuse box: grey enamelled door, six porcelain fuses behind a glass, one of them newer than the rest
    const { x0, y0, x1, y1 } = box0;
    c.rect(x0, y0, x1 + 2, y1 + 2.4, (i, xc, yc) => {
      if (xc > x1 || yc > y1) { if (xc > x0 + 1.4 && yc > y0 + 1.4) c.mul(i, 0.62); return; }
      const e = Math.min(xc - x0, x1 - xc, yc - y0, y1 - yc), top = Math.min(xc - x0, yc - y0) < Math.min(x1 - xc, y1 - yc);
      const n = (noise(xc * 0.5, yc * 0.5) - 0.5) * 0.05 + (noise(xc * 6, yc * 6) - 0.5) * 0.03;
      let q = e < 0.8 ? (top ? 0.52 : 0.24) : e < 3.4 ? 0.4 + n : 0.13;
      if (e >= 3.4 && e < 4.2) q = 0.08;
      c.set(i, q, q * 1.02, q * 1.0); c.height[i] = e < 3.4 ? 1.1 : 0.85; c.hot[i] = HOT.box;
    });
    for (let f = 0; f < 6; f++) {
      const fx = x0 + 10 + (f % 3) * 11, fy = y0 + 13 + Math.floor(f / 3) * 18, fresh = f === 4;
      c.rect(fx - 4.4, fy - 4.4, fx + 4.8, fy + 4.8, (i, xc, yc) => {
        const dx = xc - fx, dy = yc - fy, d = Math.hypot(dx, dy); if (d > 4.2) { if (Math.hypot(dx - 0.8, dy - 0.8) < 4.2) c.mul(i, 0.6); return; }
        const nz = Math.sqrt(1 - (d / 4.2) ** 2), q = (fresh ? 0.86 : 0.68) * (0.6 + 0.4 * nz) - (dx + dy) * 0.012;
        const eye = d < 1.5; c.set(i, eye ? (fresh ? 0.2 : 0.42) : q, eye ? (fresh ? 0.36 : 0.13) : q * 0.985, eye ? 0.16 : q * 0.93); c.height[i] = 1 + nz * 0.5;
      });
    }
    // cable from the box to the pipes, clipped every now and then
    c.rect(x0 + 19, 12, x0 + 23, y0 + 1, (i, xc, yc) => { const cx = x0 + 21 + Math.sin(yc * 0.12) * 0.35, d = Math.abs(xc - cx); if (d < 0.62) { c.set(i, 0.16 + (0.62 - d) * 0.12, 0.16 + (0.62 - d) * 0.12, 0.17 + (0.62 - d) * 0.12); c.height[i] = 1; c.hot[i] = HOT.pipe; } else if (d < 1.3 && xc > cx) c.mul(i, 0.76); });

    // the vent, and the room's name for those who still remembered it
    grille(c, { x0: 344, y0: 32, x1: 378, y1: 50, col: [0.46, 0.45, 0.42] });
    text(c, 'KELLARI', { x: 340.5, y: 57, size: 5.4, col: [0.22, 0.2, 0.19], alpha: 0.95 });

    // bulb on its cord: brown bakelite socket and a pear of glass
    c.rect(bulb.x - 0.7, -1, bulb.x + 1.2, bulb.y - 9, (i, xc) => { const d = Math.abs(xc - bulb.x); if (d < 0.36) { c.set(i, 0.1, 0.09, 0.08); c.height[i] = 1.9; } else if (xc > bulb.x) c.mul(i, 0.84); });
    c.rect(bulb.x - 4.5, bulb.y - 9.5, bulb.x + 4.5, bulb.y + 5, (i, xc, yc) => {
      const dx = xc - bulb.x, dy = yc - bulb.y;
      if (dy < -4.2) { const hw = 1.55 + (dy + 9.5) * 0.06; if (Math.abs(dx) < hw) { const q = 0.2 + (1 - Math.abs(dx / hw)) * 0.14; c.set(i, q * 1.15, q * 0.72, q * 0.45); c.height[i] = 1.9; c.hot[i] = HOT.box; } return; }
      const hw = dy < -1 ? 1.5 + (dy + 4.2) * 0.62 : Math.sqrt(Math.max(0, 1 - ((dy + 0.4) / 4.4) ** 2)) * 3.7;
      if (Math.abs(dx) < hw) { c.set(i, 1, 0.97, 0.84); c.height[i] = 1.9; c.hot[i] = HOT.box; }
    });

    // ---- the light of one bulb ----
    const lightMul = new Float32Array(W * H), glow = new Uint8Array(W * H), hc = kellari.params.heightCm, ht = c.height;
    const pool = coarse(W, H, ppc, 1, 1, (x, y) => Math.pow(dz / Math.hypot(bulb.x - x, bulb.y - y, dz), 1.45));
    const halo = coarse(W, H, ppc, 0.5, 0.5, (x, y) => { const d = Math.hypot(bulb.x - x, bulb.y - y); return d < 24 ? (1 - d / 24) ** 3 : 0; });
    const corner = Float32Array.from({ length: W }, (_, x) => 1 - 0.16 * smooth(110, 235, Math.abs(x / ppc - bulb.x)));
    for (let y = 0; y < H; y++) {
      const ya = y > 0 ? y - 1 : y, yb = y < H - 1 ? y + 1 : y, dy = (bulb.y - (y + 0.5) / ppc) / dz;
      for (let x = 0; x < W; x++) {
        const i = y * W + x, xa = x > 0 ? x - 1 : x, xb = x < W - 1 ? x + 1 : x, dx = (bulb.x - (x + 0.5) / ppc) / dz;
        const nx = -(ht[y * W + xb] - ht[y * W + xa]) * hc, ny = -(ht[yb * W + x] - ht[ya * W + x]) * hc;
        const I = pool(x, y) * clamp((nx * dx + ny * dy + 1) / Math.sqrt(nx * nx + ny * ny + 1), 0.3, 1.9), hl = halo(x, y);
        lightMul[i] = (0.38 + I * 0.86) * corner[x] + hl * 0.5;
        glow[i] = Math.min(255, (I * 1.05 + hl * 0.7) * 255);
      }
    }
    c.rect(bulb.x - 4, bulb.y - 5, bulb.x + 4, bulb.y + 4.6, (i) => { if (c.albedo[i * 3] === 1) { lightMul[i] = 2.4; glow[i] = 255; } });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, lightMul, glow, label: 'Pajakoulun kellari, yksi lamppu', params: { snap: { hy: BH, hOff: oy } } };
  },
};
