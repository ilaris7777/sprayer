import { makeNoise } from '../shared/noise.js';
import { makeCanvas, seeded, range, clamp, smooth, text, HOT } from './kit.js';
import { coarse, grit } from './kellari.js';

// The side of a small lighthouse: rough stone under a hundred coats of lime,
// each softer at the edges than the one before. The tower is round, so the
// stones narrow and the light rolls off toward both sides. A deep window with
// an iron frame, climbing irons with their rust, the lightning conductor, the
// red band at the top and the tarred foot.
export const majakka = {
  id: 'majakka', name: 'Majakan kylki', group: 'Kivi ja rappaus',
  params: { rough: 0.34, absorb: 0.4, dripMul: 0.9, heightCm: 1.1, bleed: 0.2, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x3a1ac), { noise, fbm } = makeNoise(seed + 83);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const R = range(rng, 250, 268), cx = Wc / 2 + range(rng, -8, 8);            // the tower's radius and its middle
    const CH = range(rng, 21, 24), oy = range(rng, 4, CH), foot = range(rng, 180, 185), band = range(rng, 15, 19);
    const age = range(rng, 0.35, 0.75);
    const win = { x: 312, w: 17, y0: 44, y1: 98 };                              // glass; the reveal around it is wider
    const irons = 56, wire = 372;

    // arc length around the tower for every column: evenly laid stones look narrower at the sides
    const arc = Float32Array.from({ length: W }, (_, x) => R * Math.asin(clamp(((x + 0.5) / ppc - cx) / R, -0.98, 0.98)) + 400);
    // stones of one course: lengths differ, joints never line up with the course below
    const courses = Array.from({ length: Math.ceil(Hc / CH) + 2 }, () => { const xs = [range(rng, -40, 0)]; while (xs[xs.length - 1] < 860) xs.push(xs[xs.length - 1] + range(rng, 27, 52)); return { xs, lift: xs.map(() => range(rng, -0.09, 0.1)), tone: xs.map(() => range(rng, -0.02, 0.02)) }; });
    const tone = coarse(W, H, ppc, 1.8, 1.8, (x, y) => fbm(x * 0.022, y * 0.03, 3) - 0.5);
    const lump = coarse(W, H, ppc, 0.5, 0.5, (x, y) => fbm(x * 0.14 + 20, y * 0.16, 3) - 0.5);
    const wavy = coarse(W, H, ppc, 0.9, 0.9, (x, y) => (noise(x * 0.06, y * 0.09 + 30) - 0.5) * 5 + (noise(x * 0.3, y * 0.3 + 9) - 0.5) * 1.4);
    const flakeF = coarse(W, H, ppc, 0.5, 0.5, (x, y) => fbm(x * 0.045 + 13, y * 0.06 + 4, 4) + (noise(x * 0.8, y * 0.8) - 0.5) * 0.04);
    const brush = coarse(W, H, ppc, 0.35, 1.4, (x, y) => noise(x * 1.6, y * 0.22) - 0.5);  // the lime brush ran up and down
    const algae = coarse(W, H, ppc, 1, 1, (x, y) => Math.max(0, fbm(x * 0.05 + 70, y * 0.035, 3) - 0.46));
    const wash = coarse(W, H, ppc, 0.6, 8, (x, y) => Math.max(0, noise(x * 0.35 + 90, y * 0.01) - 0.6));
    const gr = grit(rng), thr = 0.79 - age * 0.09;

    c.all((i, xc, yc, x, y) => {
      const fine = gr(x, y), n = tone(x, y), l = lump(x, y), br = brush(x, y);
      if (yc > foot + wavy(x, y) * 0.35) { // granite foot under tar
        const e = yc - foot - wavy(x, y) * 0.35, q = 0.15 + n * 0.07 + l * 0.07 + fine * 0.05 + (e < 1 ? 0.06 : 0);
        c.set(i, q, q * 1.01, q * 1.05); c.height[i] = 0.95 + l * 0.35 + fine * 0.1; if (e < 1.2) c.hot[i] = HOT.edge; return;
      }
      // stones under the lime
      const yy = yc - oy + CH + wavy(x, y) * 0.6, k = Math.max(0, Math.min(courses.length - 1, Math.floor(yy / CH))), C = courses[k], ly = yy - k * CH;
      const s = arc[x] + wavy(x, y); let a = 0, b2 = C.xs.length - 1; while (b2 - a > 1) { const m = (a + b2) >> 1; if (C.xs[m] <= s) a = m; else b2 = m; }
      const e = Math.min(ly, CH - ly, s - C.xs[a], C.xs[b2] - s), round = smooth(-0.6, 5.2, e);
      let h = 0.5 + round * 0.24 + C.lift[a] * round * 0.7 + l * 0.42 + fine * 0.05 + br * 0.035;
      const old = flakeF(x, y) + fine * 0.012, red = yc < band + wavy(x, y) * 0.3;
      let r, g, b;
      if (old < thr) { // the newest lime
        const q = 0.945 + n * 0.05 + l * 0.05 * round + br * 0.035 + C.tone[a] - (1 - round) * 0.05 + fine * 0.03;
        r = q; g = q * 0.985; b = q * 0.945; h += 0.1;
        if (red) { const w = 1 + n * 0.42 + br * 0.2 + fine * 0.08, chalk = 0.05 + Math.max(0, n) * 0.22; r = 0.52 * w + chalk; g = 0.14 * w + chalk; b = 0.105 * w + chalk * 0.9; }
        else { // rain has carried a little of the red down
          const st = wash(x, y) * Math.max(0, 1 - (yc - band) / 62) * 0.6; r += (0.74 - r) * st * 0.6; g += (0.45 - g) * st; b += (0.4 - b) * st;
        }
        if (old > thr - 0.016) { h += 0.08; r *= 1.04; g *= 1.04; b *= 1.04; }
      } else if (old < thr + 0.05) { // an older coat: yellowish, from another keeper
        const q = 0.77 + n * 0.08 + fine * 0.05; r = q; g = q * 0.93; b = q * 0.76; if (old < thr + 0.012) { r *= 0.76; g *= 0.76; b *= 0.78; } h += 0.03;
      } else { const q = 0.5 + n * 0.12 + l * 0.2 + fine * 0.09; r = q * 1.02; g = q * 0.985; b = q * 0.96; h -= 0.04; } // stone
      // green breath of the sea near the foot, on the shaded side most
      const al = algae(x, y) * smooth(70, foot, yc) * (0.6 + 0.9 * smooth(cx - 60, Wc, xc)) * 1.5;
      if (al > 0) { const m = Math.min(0.5, al); r += (0.34 - r) * m; g += (0.41 - g) * m; b += (0.27 - b) * m; }
      const o = i * 3; c.albedo[o] = r; c.albedo[o + 1] = g; c.albedo[o + 2] = b; c.height[i] = h;
    });

    // hairlines in the thick lime
    for (let k = 0; k < 9; k++) {
      let px = rng() * Wc, py = range(rng, 26, 140), dir = Math.PI / 2 + range(rng, -0.7, 0.7);
      for (let s = 0, len = range(rng, 18, 58); s < len; s += 0.16) { // steps of about one pixel
        dir = clamp(dir + (rng() - 0.5) * 0.5, 0.5, 2.6); px += Math.cos(dir) * 0.16; py += Math.sin(dir) * 0.16;
        const dim = 0.9 - 0.2 * Math.sin(Math.PI * s / len) * (0.55 + 0.45 * noise(px * 0.5, py * 0.5 + k * 7)); // thin at both ends, stronger in the middle
        c.rect(px, py, px, py, (i) => { if (c.hot[i] === HOT.crack) return; c.mul(i, dim); c.height[i] -= 0.08; c.hot[i] = HOT.crack; });
      }
    }

    // window: a splayed reveal in the thick wall, an iron frame with six panes, a granite sill
    const wx0 = win.x - win.w, wx1 = win.x + win.w, wt = win.y0 + win.w;            // the arch rises above wt
    const inside = (xc, yc, g) => xc > wx0 - g && xc < wx1 + g && yc < win.y1 + g * 0.5 && (yc >= wt || Math.hypot(xc - win.x, yc - wt) < win.w + g);
    c.rect(wx0 - 9, win.y0 - 9, wx1 + 9, win.y1 + 7, (i, xc, yc) => {
      if (yc > win.y1 && yc < win.y1 + 5.4 && xc > wx0 - 7 && xc < wx1 + 7) { const q = (yc < win.y1 + 1 ? 0.64 : 0.43) + (noise(xc * 3, yc * 3) - 0.5) * 0.12; c.set(i, q, q * 0.98, q * 0.97); c.height[i] = 1.25; c.hot[i] = HOT.window; return; }
      if (yc >= win.y1 + 5.4) { if (xc > wx0 - 6 && xc < wx1 + 8) c.mul(i, 0.78); return; }
      if (!inside(xc, yc, 6)) return;
      if (!inside(xc, yc, 0)) { // the reveal: the side away from the light is bright, the near side falls into shade
        const dx = xc - win.x, q = yc < wt - 4 ? 0.62 : dx < 0 ? 0.5 : 0.93; const n = (noise(xc * 1.3, yc * 0.4) - 0.5) * 0.05;
        c.set(i, q + n, (q + n) * 0.985, (q + n) * 0.95); c.height[i] = 0.6; c.hot[i] = HOT.window; return;
      }
      const edge = !inside(xc, yc, -2), bar = Math.abs(xc - win.x) < 0.75 || Math.abs(yc - 72) < 0.75 || Math.abs(yc - 85) < 0.75;
      if (edge || bar) { const q = 0.15 + (noise(xc * 2, yc * 2) - 0.5) * 0.05, ru = Math.max(0, noise(xc * 0.5, yc * 0.3) - 0.55) * 0.5; c.set(i, q + ru * 0.7, q + ru * 0.25, q * 1.04); c.height[i] = 0.62; c.hot[i] = HOT.window; return; }
      // sea and sky in the glass; the horizon sits a little askew because the panes are old
      const pane = (xc < win.x ? 0 : 1) + (yc < 72 ? 0 : yc < 85 ? 2 : 4), hz = 77 + [0.6, -0.8, 0.5, -0.4, 0.9, -0.5][pane], sky = yc < hz;
      const t = sky ? clamp((yc - 50) / 30) : clamp((yc - hz) / 20), sp = Math.abs((xc - win.x) * 0.8 + (yc - 70) * 0.5 - 6) < 1.6 ? 0.09 : 0, wave = sky ? 0 : (noise(xc * 0.7, yc * 3.4) - 0.5) * 0.08;
      if (sky) c.set(i, 0.27 + t * 0.26 + sp, 0.36 + t * 0.24 + sp, 0.45 + t * 0.19 + sp); else c.set(i, 0.11 + wave - t * 0.03 + sp, 0.2 + wave - t * 0.04 + sp, 0.27 + wave - t * 0.05 + sp);
      const sh = Math.min(xc - wx0 - 2, 6) / 6; if (sh < 1 && sh > 0) c.mul(i, 0.62 + 0.38 * sh);
      c.height[i] = 0.2; c.hot[i] = HOT.window;
    });

    // climbing irons, one every 28 cm, each with its own rust tear
    for (let k = 0; k < 7; k++) {
      const yi = 14 + k * 28, x0 = irons - 10, x1 = irons + 10; if (yi > foot - 4) break;
      const tear = range(rng, 12, 25);
      c.rect(x0 - 3, yi, x1 + 4, yi + tear + 3, (i, xc, yc) => {
        for (const px of [x0, x1]) { const t = (yc - yi) / tear, w = 1.5 * (1 - t * 0.6), d = Math.abs(xc - px - Math.sin(yc * 0.3 + k) * 0.4) / w; if (t > 0 && t < 1 && d < 1) c.mix(i, 0.5, 0.25, 0.12, (1 - d) * (1 - t) * 0.72); }
        const sx = xc - 1.6, sy = yc - 2.4; if (sx > x0 && sx < x1 && Math.abs(sy - yi) < 1) c.mul(i, 0.66);          // shadow of the bar on the lime
      });
      c.rect(x0 - 1.4, yi - 1.4, x1 + 1.4, yi + 1.4, (i, xc, yc) => {
        const d = xc < x0 ? Math.hypot(xc - x0, yc - yi) : xc > x1 ? Math.hypot(xc - x1, yc - yi) : Math.abs(yc - yi); if (d > 1.05) return;
        const nz = Math.sqrt(1 - (d / 1.05) ** 2), ru = noise(xc * 0.9, yc * 2 + k * 9), q = 0.16 + nz * 0.13 - (yc - yi) * 0.05;
        c.set(i, q + ru * 0.16, q * 0.9 + ru * 0.05, q * 0.82); c.height[i] = 1.5 + nz * 0.5; c.hot[i] = HOT.bolt;
      });
    }

    // the lightning conductor, green with age, held by small clamps
    c.rect(wire - 2.4, -1, wire + 3.4, foot + 6, (i, xc, yc) => {
      const mx = wire + Math.sin(yc * 0.03) * 0.8, d = Math.abs(xc - mx), hold = ((yc + 12) % 46) < 2.6;
      if (hold && d < 2) { const q = 0.3 - (xc - mx) * 0.05; c.set(i, q, q * 0.98, q * 0.95); c.height[i] = 1.3; c.hot[i] = HOT.bolt; }
      else if (d < 0.62) { const q = 0.36 + (0.62 - d) * 0.3; c.set(i, q * 0.72, q * 1.04, q * 0.92); c.height[i] = 1.2; c.hot[i] = HOT.pipe; }
      else if (xc > mx && d < 1.7) c.mul(i, 0.78);
      else if (d < 2.2) c.mix(i, 0.5, 0.66, 0.58, 0.12);
    });

    // an enamel plate: the year the light was lit
    c.rect(win.x - 12.4, 116, win.x + 13.6, 126.4, (i, xc, yc) => {
      if (xc > win.x + 12.4 || yc > 125.2) { if (xc > win.x - 11.4 && yc > 117) c.mul(i, 0.74); return; }
      const e = Math.min(xc - win.x + 12.4, win.x + 12.4 - xc, yc - 116, 125.2 - yc), chip = noise(xc * 0.9 + 3, yc * 0.9) > 0.86 && e < 1.6;
      if (chip) c.set(i, 0.2, 0.12, 0.09); else if (e > 0.7 && e < 1.1) c.set(i, 0.86, 0.86, 0.82); else c.set(i, 0.1, 0.17, 0.33);
      c.height[i] = 1.12; c.hot[i] = HOT.sign;
    });
    text(c, '1888', { x: win.x - 9, y: 118.1, size: 5, col: [0.92, 0.92, 0.88], alpha: 1 });

    // ---- the light: a high sun over the sea from the left, rolling off around the tower ----
    const lightMul = new Float32Array(W * H), roll = new Float32Array(W), A = -0.52;
    for (let x = 0; x < W; x++) { const th = Math.asin(clamp(((x + 0.5) / ppc - cx) / R, -0.95, 0.95)); roll[x] = clamp(0.33 + 0.83 * Math.pow(Math.max(0, Math.cos(th - A)), 1.1), 0.45, 1.16); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, q = roll[x]; lightMul[i] = q;
      const cool = clamp((0.98 - q) * 0.34), o = i * 3; c.albedo[o] *= 1.012 - cool * 0.36; c.albedo[o + 1] *= 1 - cool * 0.13; c.albedo[o + 2] *= 0.985 + cool * 0.24; // sun is warm, the shaded side has only the sky
    }
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, lightMul, label: 'Majakan kylki, kalkittu kivi', params: { snap: { hy: CH, hOff: oy } } };
  },
};
