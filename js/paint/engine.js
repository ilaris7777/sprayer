import { mulberry32, makeGauss } from '../shared/random.js';
import { sprayPattern, scatter, makeCloud } from './pattern.js';

// Default tuning; the tester panel edits these live.
export const TUNING = {
  cover: 74,         // cm² of one opaque layer per second at flow 1
  dotR: 1.0,         // speckle size multiplier
  dotAlpha: 0.2,     // opacity of one speckle
  overspray: 0.06,   // share of speckles flying far out
  grit: 0.4,         // share of speckles that stay whole grains instead of melting into the coat
  dripThr: 5.0,      // fresh wet layers before paint runs
  runTau: 0.3,       // share of drying time paint stays runny
  dripSpeed: 1.0,
  maxDrips: 80,
};

const CELL = 4; // wet grid cell size in paint px
const LN = new Float32Array(256).map((_, i) => Math.log(Math.max(i, 6) / 255)); // log reflectance for pigment mixing
const CLOUD = makeCloud(); // the speckles of the tick being painted
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Pure paint simulation on typed arrays (no DOM): speckle deposition, wet
// paint, drips, masks catching paint. Node-testable.
export class PaintEngine {
  constructor(wall, { seed = 1, tuning = TUNING } = {}) {
    this.wall = wall;
    const { W, H } = wall;
    this.W = W; this.H = H; this.ppc = wall.ppc;
    this.rgba = new Uint8ClampedArray(W * H * 4); // paint on the wall
    this.fin = new Uint8Array(W * H);              // finish per pixel
    this.th = new Float32Array(W * H);             // paint film thickness (layers): relief, richness, grain
    this.ov = new Uint8ClampedArray(W * H * 4);    // paint that landed on masks
    this.mask = new Uint8Array(W * H);             // mask coverage 0..255
    this.mat = new Uint8Array(W * H);              // mask material id
    this.cw = Math.ceil(W / CELL); this.ch = Math.ceil(H / CELL);
    this.relM = Math.max(4, Math.round(this.ppc * 0.6) + 1); // the light looks this far around a pixel (compositor)
    this.wet = new Float32Array(this.cw * this.ch);
    this.wetT = new Float32Array(this.cw * this.ch);
    this.drips = [];
    this.dripCount = 0; // runs started (lesson grading)
    this.dripXs = [];   // x (cm) of every run started: battle sides count their own
    this.now = 0;
    this.T = tuning;
    this.rng = mulberry32(seed);
    this.gauss = makeGauss(this.rng);
    this.st = { s: (Math.imul(seed | 0, 0x9e3779b1) ^ 0x5bd1e995) | 0 || 1 }; // random state of the speckles
    this.lee = null;     // tilted can: which way the spray leans, for relief shadows
    this.history = null; // TileHistory hook
    this.resetDirty();
  }
  // Dirty tracking: a bounding box (simple users) plus 32 px tiles, so far-apart
  // changes (a run on the left, the brush on the right) don't recomposite everything between.
  resetDirty() {
    this.dx0 = Infinity; this.dy0 = Infinity; this.dx1 = -1; this.dy1 = -1;
    if (!this.tiles) { this.tw = Math.ceil(this.W / 32); this.th_ = Math.ceil(this.H / 32); this.tiles = new Uint8Array(this.tw * this.th_); }
    else this.tiles.fill(0);
  }
  markDirty(x0, y0, x1, y1) {
    if (x0 < this.dx0) this.dx0 = x0; if (y0 < this.dy0) this.dy0 = y0;
    if (x1 > this.dx1) this.dx1 = x1; if (y1 > this.dy1) this.dy1 = y1;
    const tx0 = Math.max(0, x0 >> 5), ty0 = Math.max(0, y0 >> 5), tx1 = Math.min(this.tw - 1, x1 >> 5), ty1 = Math.min(this.th_ - 1, y1 >> 5);
    for (let ty = ty0; ty <= ty1; ty++) this.tiles.fill(1, ty * this.tw + tx0, ty * this.tw + tx1 + 1);
  }
  takeDirty() {
    if (this.dx1 < 0) return null;
    const r = { x: Math.max(0, this.dx0), y: Math.max(0, this.dy0) };
    r.w = Math.min(this.W - 1, this.dx1) - r.x + 1; r.h = Math.min(this.H - 1, this.dy1) - r.y + 1;
    this.resetDirty();
    return r.w > 0 && r.h > 0 ? r : null;
  }
  // Dirty areas as rectangles: runs of dirty tiles per tile row, merged with the row below when they match.
  takeDirtyRects() {
    if (this.dx1 < 0) return (this.lastRects = []);
    const tw = this.tw, T = this.tiles, out = [], open = new Map();
    for (let ty = 0; ty < this.th_; ty++) {
      const next = new Map();
      for (let tx = 0; tx < tw; tx++) {
        if (!T[ty * tw + tx]) continue;
        let e = tx; while (e + 1 < tw && T[ty * tw + e + 1]) e++;
        const key = tx * 65536 + e, prev = open.get(key);
        if (prev) { prev.h += 32; next.set(key, prev); open.delete(key); } else { const r = { x: tx * 32, y: ty * 32, w: (e - tx + 1) * 32, h: 32 }; out.push(r); next.set(key, r); }
        tx = e;
      }
      open.clear(); for (const [k, v] of next) open.set(k, v);
    }
    for (const r of out) { r.w = Math.min(r.w, this.W - r.x); r.h = Math.min(r.h, this.H - r.y); }
    this.resetDirty();
    return (this.lastRects = out); // [nakyma] the view draws only these parts of the screen again
  }

  wetAt(c) {
    const age = this.now - this.wetT[c];
    if (age > 0) { this.wet[c] *= Math.exp(-age / this.wetTau); this.wetT[c] = this.now; }
    return this.wet[c];
  }

  // How wet the paint is here, 0 dry .. 1 about to run. Only looks: nothing changes.
  wetness(x, y) {
    const cx = (x / CELL) | 0, cy = (y / CELL) | 0;
    if (!(x >= 0 && y >= 0 && cx < this.cw && cy < this.ch) || !this.wetTau) return 0;
    const c = cy * this.cw + cx, age = this.now - this.wetT[c];
    return clamp01(this.wet[c] * (age > 0 ? Math.exp(-age / this.wetTau) : 1) / this.dripThr);
  }

  // Lay the speckles k0..k1 of the cloud. Each is smaller than a pixel, so its paint is
  // shared between the four nearest pixels: fine grain, and none of it falls in between.
  // amt = paint in a full speckle (layers x px), grit = share that lands as single hard
  // grains, dust = the halo: thin mist with a few real specks. Returns the paint on the wall.
  lay(k0, k1, amt, cr, cg, cb, finish, candy, wetGain, grit = 0, dust = false) {
    const { W, H, cw, ch, rgba, th, fin, mask, ov, wet, wetT, now, wetTau } = this, { X, Y, A: SH } = CLOUD;
    const height = this.wall.height, { rough, absorb } = this.wall.params, ab = absorb * 0.45, lee = this.lee;
    cr = cr > 255 ? 255 : cr < 0 ? 0 : cr; cg = cg > 255 ? 255 : cg < 0 ? 0 : cg; cb = cb > 255 ? 255 : cb < 0 ? 0 : cb;
    const lr = LN[cr | 0], lg = LN[cg | 0], lb = LN[cb | 0];
    // thin spray films glaze like pigment; strongly coloured paint mixes, black/white/grey simply cover
    const satIn = (Math.max(cr, cg, cb) - Math.min(cr, cg, cb)) / 255;
    const thr = this.dripThr, wetK = 1 / (thr * 0.45), wg = wetGain / (CELL * CELL);
    const gritN = Math.round(grit * 256), flip = dust ? 0 : 1280; // finish turns over with about a fifth of a layer
    let s = this.st.s | 0 || 1, total = 0, age0 = -1, fade = 1;
    for (let k = k0; k < k1; k++) {
      const x = X[k], y = Y[k], fx = x - 0.5, fy = y - 0.5, ix = Math.floor(fx), iy = Math.floor(fy);
      if (!(ix >= -1 && iy >= -1 && ix < W && iy < H)) continue;
      const edge = ix < 0 || iy < 0 || ix >= W - 1 || iy >= H - 1;
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      let a = amt * SH[k], tx = fx - ix, ty = fy - iy;
      if (dust) {
        if ((s & 255) < 26) { a *= 5; tx = tx < 0.5 ? 0 : 1; ty = ty < 0.5 ? 0 : 1; } else a *= 0.55;
      } else if (gritN && (s & 255) < gritN) { tx = tx < 0.5 ? 0 : 1; ty = ty < 0.5 ? 0 : 1; }
      // wet-on-wet mixes pigments more strongly (yellow + blue = green)
      const wx = (x < 0 ? 0 : x / CELL) | 0, wy = (y < 0 ? 0 : y / CELL) | 0, c = (wy < ch ? wy : ch - 1) * cw + (wx < cw ? wx : cw - 1);
      let w0 = wet[c]; const age = now - wetT[c];
      if (age > 0) { if (w0 > 0) { if (age !== age0) { age0 = age; fade = Math.exp(-age / wetTau); } w0 *= fade; } wetT[c] = now; }
      let wf = w0 * wetK; wf = wf > 1 ? 1 : wf < 0.08 ? 0 : wf;
      const kmix = satIn * (0.55 + 0.45 * wf);
      let got = 0;
      for (let q = 0; q < 4; q++) {
        const ap = a * ((q & 1) ? tx : 1 - tx) * ((q & 2) ? ty : 1 - ty);
        if (ap < 0.0003) continue;
        if (edge) { const px = ix + (q & 1), py = iy + (q >> 1); if (px < 0 || py < 0 || px >= W || py >= H) continue; }
        const i = (iy + (q >> 1)) * W + ix + (q & 1), o = i << 2;
        // colours are whole numbers: rounding up or down by chance keeps thin mist from getting lost
        const rnd = ((s >>> (q * 6)) & 255) / 256, di = rnd - 0.5;
        let aw = ap;
        const m = mask[i];
        if (m > 0) {
          const ao = ap * m / 255, A = ov[o + 3] / 255, nA = A + ao * (1 - A), ka = A > 0 ? ao / nA : 1;
          ov[o] += (cr - ov[o]) * ka + di; ov[o + 1] += (cg - ov[o + 1]) * ka + di; ov[o + 2] += (cb - ov[o + 2]) * ka + di;
          ov[o + 3] = (nA + ao * 0.02) * 255 + di;
          if (m > 254) continue;
          aw *= 1 - m / 255;
        }
        const A = rgba[o + 3] / 255;
        let gr = (0.85 - height[i]) * 1.6; gr = gr < 0 ? 0 : gr > 1 ? 1 : gr;
        aw *= (1 - rough * gr * (1 - 0.8 * A)) * (1 - ab * (1 - A));
        if (lee) aw *= lee.at(height, i);
        const t0 = th[i]; th[i] = t0 + aw / (1 + t0); // grows like sqrt: runs are thicker than fills, not 10x
        got += aw;
        if (candy) {
          if (A < 0.02) { rgba[o] = cr; rgba[o + 1] = cg; rgba[o + 2] = cb; rgba[o + 3] = (A + aw * 0.6) * 255 + di; }
          else {
            const n = aw * 0.9 / 255;
            rgba[o] += rgba[o] * (cr - 255) * n + di; rgba[o + 1] += rgba[o + 1] * (cg - 255) * n + di; rgba[o + 2] += rgba[o + 2] * (cb - 255) * n + di;
            rgba[o + 3] = (A + aw * 0.4 * (1 - A)) * 255 + di;
          }
        } else {
          const nA = A + aw * (1 - A), ka = A > 0 ? aw / nA : 1;
          if (kmix > 0.05 && A > 0.25) {
            // blend between layering and pigment mixing by how wet the paint below still is
            const km = kmix * (A < 0.6 ? (A - 0.25) / 0.35 : 1);
            const r0 = rgba[o], g0 = rgba[o + 1], b0 = rgba[o + 2];
            // r0^(1-ka) * cr^ka, as a short series: ka is small for one speckle
            const xr = (lr - LN[r0]) * ka, xg = (lg - LN[g0]) * ka, xb = (lb - LN[b0]) * ka;
            const sr = (r0 < 6 ? 6 : r0) * (1 + xr * (1 + xr * (0.5 + xr * 0.1667))), sg = (g0 < 6 ? 6 : g0) * (1 + xg * (1 + xg * (0.5 + xg * 0.1667))), sb = (b0 < 6 ? 6 : b0) * (1 + xb * (1 + xb * (0.5 + xb * 0.1667)));
            const pr = r0 + (cr - r0) * ka, pg = g0 + (cg - g0) * ka, pb = b0 + (cb - b0) * ka;
            // pigment hue, but the lightness of the layered mix (a light mist still lightens a dark base)
            const f = (pr * 0.3 + pg * 0.59 + pb * 0.11) / (sr * 0.3 + sg * 0.59 + sb * 0.11 + ka * 9);
            rgba[o] = pr + (sr * f - pr) * km + di; rgba[o + 1] = pg + (sg * f - pg) * km + di; rgba[o + 2] = pb + (sb * f - pb) * km + di;
          } else {
            rgba[o] += (cr - rgba[o]) * ka + di;
            rgba[o + 1] += (cg - rgba[o + 1]) * ka + di;
            rgba[o + 2] += (cb - rgba[o + 2]) * ka + di;
          }
          rgba[o + 3] = (nA + aw * 0.02) * 255 + di;
        }
        // candy is a clear glaze: over chrome the metal stays metal, only tinted
        if ((A < 0.35 || aw * flip > (s >>> 24)) && !(candy && A > 0.3 && fin[i] === 2)) fin[i] = finish;
      }
      total += got;
      const w1 = w0 + got * wg; wet[c] = w1;
      if (w1 > thr && got > 0) { this.st.s = s; this.spawnDrip(c, w1, cr, cg, cb, finish, candy); }
    }
    this.st.s = s;
    return total;
  }

  // One soft dab of paint, any size (roller mist and other single drops).
  // Returns paint that reached the wall (layers x px).
  deposit(cx, cy, r, a, cr, cg, cb, finish, candy, wetGain = 1) {
    if (!(cx + r >= 0 && cy + r >= 0 && cx - r < this.W && cy - r < this.H)) return 0;
    const { X, Y, A } = CLOUD, paint = -Math.log(1 - Math.min(0.98, a)) * Math.PI * r * r / 2;
    const n = r < 1 ? 1 : Math.min(600, Math.ceil(paint / 0.15)), a0 = this.rng() * 6.283;
    for (let k = 0; k < n; k++) {
      const d = n > 1 ? r * Math.sqrt(1 - Math.sqrt(1 - (k + 0.5) / n)) : 0, t = a0 + k * 2.39996323;
      X[k] = cx + Math.cos(t) * d; Y[k] = cy + Math.sin(t) * d; A[k] = 1;
    }
    this.touch(cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1);
    const lee = this.lee; this.lee = null;
    const got = this.lay(0, n, Math.min(n > 1 ? 9 : 0.95, paint / n), cr, cg, cb, finish, candy, wetGain);
    this.lee = lee;
    return got;
  }
  // Before writing a box of pixels: undo copies its tiles and the screen redraws it.
  touch(x0, y0, x1, y1) {
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(this.W - 1, Math.ceil(x1)); y1 = Math.min(this.H - 1, Math.ceil(y1));
    if (!(x1 >= x0 && y1 >= y0)) return;
    if (this.history) this.history.touchRect(x0, y0, x1, y1);
    const m = this.relM; this.markDirty(x0 - m, y0 - m, x1 + m, y1 + m);
  }

  spawnDrip(c, w, cr, cg, cb, finish, candy) {
    const thr = this.dripThr, cw = this.cw;
    // the run gathers paint from its neighbourhood, so runs don't comb every cell
    const cx = c % cw, cy = (c / cw) | 0;
    for (let yy = Math.max(0, cy - 2); yy <= Math.min(this.ch - 1, cy + 2); yy++)
      for (let xx = Math.max(0, cx - 5); xx <= Math.min(cw - 1, cx + 5); xx++) {
        const j = yy * cw + xx; this.wetAt(j); this.wet[j] = Math.min(this.wet[j], thr * 0.5);
      }
    const excess = Math.min(4, w - thr * 0.55);
    const x = (c % this.cw) * CELL + this.rng() * CELL, y = ((c / this.cw) | 0) * CELL + CELL;
    const absorb = this.wall.params.absorb;
    // feed a nearby run instead of starting a new one: few heavy runs, not a comb
    const reach = (2.6 + this.rng() * 3.2) * this.ppc;
    const feed = excess * 0.5 * (1 - absorb * 0.6) * this.dripMul;
    for (const d of this.drips) {
      if (Math.abs(d.x0 - x) < reach && y - d.y0 < 3 * this.ppc && y >= d.y0 - 2 * this.ppc) {
        // new paint also tints the run it flows into
        const left = Math.max(0.5, d.runCm - d.done), k = Math.min(0.5, feed / (left + feed));
        d.cr += (cr - d.cr) * k; d.cg += (cg - d.cg) * k; d.cb += (cb - d.cb) * k;
        d.runCm = Math.min(d.maxCm, d.runCm + feed);
        d.wCm = Math.min(0.8, d.wCm + 0.012);
        return;
      }
    }
    // a run that has just stopped is a ready channel: new paint follows it and carries on from its bead
    const chs = this.channels || (this.channels = []);
    for (let q = chs.length - 1; q >= 0; q--) {
      const ch = chs[q];
      if (this.now - ch.t > 25) { chs.splice(q, 1); continue; }
      if (Math.abs(ch.x0 - x) < reach && y - ch.y0 < 3 * this.ppc && y >= ch.y0 - 2 * this.ppc && ch.total < ch.maxCm) {
        chs.splice(q, 1);
        const add = Math.min(ch.maxCm - ch.total, feed * 1.6 + 0.6);
        this.drips.push({ ...ch.d, cr, cg, cb, finish, candy, v: 0, hold: 0, done: 0, runCm: add, total: ch.total, wCm: Math.min(0.8, ch.d.wCm + 0.02) });
        return;
      }
    }
    if (this.drips.length >= this.T.maxDrips) return;
    this.dripCount++;
    if (this.dripXs.length < 20000) this.dripXs.push(x / this.ppc);
    const maxCm = (6 + 26 * Math.pow(this.rng(), 1.6)) * (1 - absorb * 0.5);
    // no two runs are alike: a thin one crawls and dries early, a fat one is slow to stop
    const fat = 0.7 + 0.7 * Math.pow(this.rng(), 1.2), xi = Math.max(0, Math.min(this.W - 1, x | 0)), yi = Math.min(this.H - 1, y | 0);
    const src = this.th[yi * this.W + xi] || 0;
    // it lets go at the lower edge of the thick paint, or a little further down in a wide wet field
    let y1 = y + this.rng() * 1.2 * this.ppc;
    for (let q = 0; q < 2.2 * this.ppc && yi + q < this.H; q++) if (this.th[(yi + q) * this.W + xi] < src * 0.4) { y1 = yi + Math.max(0, q - 2); break; }
    this.drips.push({
      x, y: y1, row: Math.floor(y1), x0: x, y0: y, v: 0, cr, cg, cb, finish, candy,
      runCm: Math.min(maxCm, (0.8 + excess * 3.2) * Math.exp(this.gauss() * 0.7) * (1 - absorb * 0.6) * this.dripMul * Math.pow(fat, 1.2)),
      maxCm, total: 0,
      wCm: (0.3 + 0.13 * Math.min(excess, 2.5) * (0.6 + this.rng() * 0.8)) * fat,
      film: Math.min(7, Math.max(2.8, src * 1.08)) * (0.85 + 0.2 * fat), // never thinner than the paint it comes from
      done: 0, wob: 0, ph: this.rng() * 6.283, vx: 0, tb: Math.min(3, src),
      way: 0.4 + 1.2 * this.rng(), pace: this.dripMul * (0.75 + 0.5 * this.rng()), hold: 0.25 * this.rng(),
      wide: 1, knot: 0, kn: 0, drag: 1, face: null, ev: -1e9,
    });
  }

  // One pixel row of a run: a rounded ridge of wet paint with crisp sides. film = its
  // height in the middle, base = what already lies under it.
  runRow(cx, y, hw, film, base, d) {
    const W = this.W; if (y < 0 || y >= this.H) return;
    const x0 = Math.max(0, Math.floor(cx - hw - 0.5)), x1 = Math.min(W - 1, Math.floor(cx + hw + 0.5));
    const { rgba, ov, mask, fin, th } = this, { cr, cg, cb } = d, r1 = 1 / (hw + 0.5);
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx, ad = dx < 0 ? -dx : dx;
      let cov = hw - ad + 0.5; if (cov <= 0) continue; if (cov > 1) cov = 1;
      const i = y * W + x, o = i * 4, m = mask[i];
      if (m > 128) { const A = ov[o + 3] / 255, nA = A + cov * (1 - A), ka = cov / nA; ov[o] += (cr - ov[o]) * ka; ov[o + 1] += (cg - ov[o + 1]) * ka; ov[o + 2] += (cb - ov[o + 2]) * ka; ov[o + 3] = nA * 255; continue; }
      const A = rgba[o + 3] / 255, metal = d.candy && A > 0.3 && fin[i] === 2;
      if (metal) { const k = cov * 0.75 / 255; rgba[o] += rgba[o] * (cr - 255) * k; rgba[o + 1] += rgba[o + 1] * (cg - 255) * k; rgba[o + 2] += rgba[o + 2] * (cb - 255) * k; } // a clear run over chrome only deepens the tint
      else { const k = A < 0.02 ? 1 : cov * 0.96; rgba[o] += (cr - rgba[o]) * k; rgba[o + 1] += (cg - rgba[o + 1]) * k; rgba[o + 2] += (cb - rgba[o + 2]) * k; }
      rgba[o + 3] = (A + cov * 0.98 * (1 - A)) * 255 + 0.5;
      const u = ad * r1, t = base + film * Math.sqrt(1 - u * u);
      if (t > th[i]) th[i] += (t - th[i]) * cov;
      if (cov > 0.5 && !metal) fin[i] = d.finish;
    }
  }
  // The bead a run ends in: a teardrop that holds the last of the paint.
  // bottom = its lowest row, flat > 1 when it hangs on a ledge and spreads sideways.
  runBead(cx, bottom, rb, neck, d, flat = 1) {
    const h = rb * (flat > 1 ? 2 : 3), w = rb * flat, y1 = Math.round(bottom), y0 = Math.floor(y1 - h);
    for (let y = y0; y <= y1; y++) {
      const v = (y1 - y + 0.35) / rb; // 0 at the bottom
      const belly = v < 1 ? Math.sqrt(1 - (1 - v) * (1 - v)) : 1 - clamp01((v - 1) / (h / rb - 1)) ** 1.5;
      const hw = v < 1 ? w * belly : neck + (w - neck) * belly;
      this.runRow(cx, y, Math.max(0.5, hw), d.film * (1.05 + 0.4 * belly), d.tb * 0.5, d);
    }
  }

  // Runs follow the wall: they widen and slow down in a joint, gather on a lip,
  // now and then stay hanging there, and slide along the inner corner of a rib.
  stepDrips(dt) {
    if (!this.drips.length) return;
    const ppc = this.ppc, T = this.T, W = this.W, H = this.H, hm = this.wall.height, th = this.th, hc = this.wall.params.heightCm || 0;
    const D = Math.max(2, Math.round(0.33 * ppc)), per = 1 / ppc, ease = Math.exp(-per / 0.3);
    for (let k = this.drips.length - 1; k >= 0; k--) {
      const d = this.drips[k];
      if (d.hold > 0) { d.hold -= dt; d.v *= 0.9; continue; }
      const rem0 = Math.max(0, 1 - d.done / d.runCm);
      const vt = (1.2 + 7.5 * Math.pow(rem0, 0.8)) * T.dripSpeed * d.pace * d.drag; // cm/s
      d.v += (vt - d.v) * Math.min(1, dt * 3);
      d.y += d.v * dt * ppc;
      let end = d.done >= d.runCm, hung = false;
      const r0 = d.wCm * ppc * 0.5;
      while (!end && d.row < d.y) {
        const y = d.row, xi = Math.max(D + 3, Math.min(W - D - 4, d.x | 0)), yi = Math.max(0, Math.min(H - 1, y)), j = yi * W + xi;
        const rem = Math.max(0, 1 - d.done / d.runCm);
        // the wall under the tip and a few millimetres further down, in cm, without its fine grain
        const j1 = Math.min(H - 1, yi + D) * W + xi, j2 = Math.min(H - 1, yi + 2 * D) * W + xi;
        const hh = (hm[j - 1] + 2 * hm[j] + hm[j + 1]) * 0.25, ha = (hm[j1 - 1] + 2 * hm[j1] + hm[j1 + 1]) * 0.25, hb = (hm[j2 - 1] + 2 * hm[j2] + hm[j2 + 1]) * 0.25;
        if (d.face == null) d.face = hh;
        d.face += (hh - d.face) * (hh > d.face ? 0.25 : 0.02);
        const fall = (hh - ha) * hc, pit = clamp01(((d.face - hh) * hc - 0.1) / 0.35), shelf = clamp01(-fall / 0.25), lip = clamp01((fall - 0.08) / 0.3);
        if ((fall > 0.16 || fall < -0.16) && y - d.ev > 0.8 * ppc) {
          // an edge ahead: paint gathers, waits and spills over, or stays there
          const deep = clamp01((fall > 0 ? hh - Math.min(ha, hb) : Math.max(ha, hb) - hh) * hc / 0.9), down = fall > 0;
          d.ev = y;
          d.done += 0.05 + 0.22 * deep;
          d.knot = Math.max(d.knot, (down ? 0.45 : 0.35) + 0.45 * this.rng());
          d.hold = 0.05 + (0.12 + 0.45 * deep) * this.rng();
          if (this.rng() < (0.02 + (down ? 0.22 : 0.12) * deep) * (1.35 - rem) + (down && deep > 0.95 ? 0.5 : 0)) { end = hung = true; d.row = Math.min(H - 1, y + Math.round(down ? D * 0.7 : D * 0.3)); break; }
        }
        d.wide += (1 + 0.7 * pit + 0.35 * shelf - 0.14 * lip - d.wide) * 0.35;
        d.drag += (1 / (1 + 2 * pit + 1.4 * shelf) - d.drag) * 0.3;
        // gravity keeps it straight; relief, a slow drift and thick paint beside it nudge it sideways
        const sl = (hm[j + 2] + hm[j + 3] - hm[j - 2] - hm[j - 3]) * 0.5 * hc * ppc / 5;
        d.wob += per;
        d.vx = d.vx * 0.88 - (sl > 1 ? 1 : sl < -1 ? -1 : sl) * 0.035 + (Math.sin(d.wob * 0.9 + d.ph) * 0.008 + Math.sin(d.wob * 0.31 + d.ph * 2.3) * 0.012) * d.way;
        const reach = 2 + (r0 | 0), jt = Math.min(H - 1, yi + 2) * W;
        if (d.wob > 1 && xi > reach + 1 && xi < W - reach - 2) { const tl = th[jt + xi - reach], tr = th[jt + xi + reach], dtl = tr - tl; if (dtl > 1.2 || dtl < -1.2) d.vx += (dtl > 3 ? 3 : dtl < -3 ? -3 : dtl) * 0.004; }
        if (d.vx > 0.3) d.vx = 0.3; else if (d.vx < -0.3) d.vx = -0.3;
        d.x += d.vx;
        // the film under the run rises and falls with what is already on the wall
        const ahead = th[Math.min(H - 1, yi + 3) * W + xi]; d.tb += ((ahead < 3 ? ahead : 3) - d.tb) * 0.15;
        // wide where it leaves the stroke, a slim neck, swelling again toward the bead
        const root = Math.exp(-d.wob * 1.6) * 0.45, lead = rem < 0.12 ? (0.12 - rem) * 2.2 : 0;
        d.kn += (d.knot - d.kn) * 0.3;
        const hw = Math.max(0.8, r0 * (0.58 + 0.2 * Math.sqrt(rem) + root + lead) * d.wide * (1 + d.kn + 0.06 * Math.sin(d.wob * 2.3 + d.ph)));
        this.touch(d.x - hw - 1, y, d.x + hw + 1, y);
        // over fresh paint it drags some of that colour along
        { const o = (Math.min(H - 1, yi + 3) * W + xi) * 4; if (d.wob > 0.6 && this.rgba[o + 3] > 150 && this.wetness(xi, yi + 3) > 0.12) { d.cr += (this.rgba[o] - d.cr) * 0.02; d.cg += (this.rgba[o + 1] - d.cg) * 0.02; d.cb += (this.rgba[o + 2] - d.cb) * 0.02; } }
        this.runRow(d.x, y, hw, d.film * (0.84 + 0.18 * rem) * (1 + 0.2 * d.kn), d.tb * 0.5, d);
        d.knot *= ease; if (this.rng() < 0.05 * per * d.way * 6) d.knot = Math.max(d.knot, 0.1 + 0.18 * this.rng()); // little thickenings where it hesitated
        d.done += per * (1 + 0.5 * pit + 0.2 * shelf); d.row++;
        if (d.done >= d.runCm || d.row >= H) end = true;
        if (d.hold > 0) { d.y = d.row; break; }
      }
      if (end) {
        d.y = Math.min(d.y, H - 1);
        if (d.row < H) {
          const rb = Math.max(1.1, r0 * (0.8 + 0.25 * this.rng())), flat = hung ? 1.35 + 0.35 * this.rng() : 1, b = Math.min(H - 1, d.row + rb * 0.7);
          this.touch(d.x - rb * flat - 1, b - rb * 3 - 2, d.x + rb * flat + 1, b + 1);
          this.runBead(d.x, b, rb, r0 * 0.6, d, flat);
          d.row = Math.max(d.row, Math.floor(b - rb * 0.5)); d.y = d.row;
        }
        const total = (d.total || 0) + d.done;
        if (d.y < H - 2) { const chs = this.channels || (this.channels = []); if (chs.length > 120) chs.shift(); chs.push({ x0: d.x0, y0: d.y0, t: this.now, total, maxCm: d.maxCm || 30, d }); }
        this.drips.splice(k, 1);
      }
    }
  }

  // Configure per can/paint before spraying.
  setContext(paint, realism) {
    this.wetTau = paint.dryTau * this.T.runTau * (1 - this.wall.params.absorb * 0.4);
    this.dripMul = this.wall.params.dripMul * paint.drip * (realism === 'rento' ? 0.6 : 1);
    this.dripThr = this.T.dripThr / (this.wall.params.dripMul * paint.drip) * (realism === 'rento' ? 1.8 : 1);
  }

  // One fixed tick of spraying from p0 to p1 (paint px).
  sprayTick({ x0, y0, x1, y1, dt, dist, cap, angle = 0, flow, spit = 0, rgb, paint, shake = 1, tilt = 0, tiltDir = 0 }) {
    this.sfxT = performance.now(); this.sfxCap = cap; this.sfxFlow = flow; this.sfxSpit = spit; // sound hook
    if (flow <= 0 && spit <= 0) return;
    const ppc = this.ppc, T = this.T, rng = this.rng;
    // the pattern only changes with the cap, the distance and the hand's lean
    const P = this.pat;
    if (!P || P.cap !== cap || P.dist !== dist || P.tilt !== tilt || P.tiltDir !== tiltDir || P.angle !== angle || P.over !== T.overspray)
      this.pat = { cap, dist, tilt, tiltDir, angle, over: T.overspray, p: sprayPattern(cap, dist, { tilt, tiltDir, angle, scale: ppc, overspray: T.overspray, polyRot: this.polyRot ?? (this.polyRot = rng() * 6.283) }), lee: this.leeOf(tilt, tiltDir) };
    const pat = this.pat.p, { dn, R } = pat;
    // dry spray: from far away droplets half-dry in the air and land as separate grains
    const dry = Math.min(1, Math.max(0, (dist - 28) / 28)) * (paint.dryTau < 15 ? 1.1 : 0.9);
    const rd = Math.min(2.4, Math.max(0.55, 0.5 * (ppc / 6) * (0.85 + dn * 0.7))) * T.dotR * (1 - 0.4 * dry);
    const a = Math.min(0.6, T.dotAlpha * paint.dotAlpha * (1 + 0.7 * dry));
    const wetGain = 1 - 0.85 * dry;
    const [cr, cg, cb] = rgb;
    const candy = paint.finish === 4 ? 1 : 0;
    const coverPx = flow * T.cover * paint.cover * dt * ppc * ppc * (1 - 0.35 * dry);
    const amt = Math.PI * rd * rd * a * 0.5; // paint in one speckle
    const n = Math.min(CLOUD.X.length - 8, coverPx / amt);
    if (n > 0) {
      scatter(pat, n, x0, y0, x1 - x0, y1 - y0, this.st, CLOUD, 0.15);
      const C = CLOUD, near = C.near;
      if (near) this.touch(C.x0 - 1, C.y0 - 1, C.x1 + 1, C.y1 + 1);
      for (let k = near; k < C.n; k++) { const x = C.X[k], y = C.Y[k]; if (!near || x < C.x0 || x > C.x1 || y < C.y0 || y > C.y1) this.touch(x - 1, y - 1, x + 1, y + 1); }
      this.lee = this.pat.lee;
      const grit = Math.min(0.85, T.grit + dry * 0.8), un = Math.max(0, 0.6 - shake);
      if (un > 0) {
        // unshaken paint: pigment and binder come out in turns, so the colour drifts along the stroke and lumps land here and there
        this.blot = (this.blot || 0) * 0.965 + (rng() - 0.5) * 0.3;
        const b = Math.max(-1, Math.min(1, this.blot)), j = 1 + un * 0.8 * b, thin = amt * (1 - un * (0.25 + 0.3 * b)), l = 1 + (rng() - 0.5) * un * 1.4;
        const cut = near - ((near * un * 0.35) | 0);
        this.lay(0, cut, thin, cr * j, cg * j, cb * j, paint.finish, candy, wetGain, grit);
        this.lay(cut, near, thin, cr * l, cg * l, cb * l, paint.finish, candy, wetGain, Math.max(grit, 0.6));
        this.lay(near, C.n, thin * 0.5625, cr * j, cg * j, cb * j, paint.finish, candy, wetGain * 0.25, grit, true);
      } else {
        this.lay(0, near, amt, cr, cg, cb, paint.finish, candy, wetGain, grit);
        this.lay(near, C.n, amt * 0.5625, cr, cg, cb, paint.finish, candy, wetGain * 0.25, grit, true);
      }
      this.lee = null;
    }
    for (let k = 0; k < spit; k++) {
      const ang = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * R * ppc * 1.1;
      this.drop(x1 + Math.cos(ang) * rr, y1 + Math.sin(ang) * rr, (0.12 + rng() * 0.3) * ppc, cr, cg, cb, paint.finish, candy);
    }
  }
  // A leaning can sprays past the bumps of the wall: the side facing it takes more
  // paint, the far side stays paler, and a deep step throws a short shadow.
  leeOf(tilt, dir) {
    const hc = this.wall.params.heightCm || 0; if (!(tilt > 0.05) || !hc) return null;
    const tan = Math.tan(Math.min(0.9, tilt)), { W, H, ppc } = this, c = Math.cos(dir), s = Math.sin(dir), far = 0.45 * ppc;
    const gx = Math.round(c * 1.6), gy = Math.round(s * 1.6), fx = Math.round(c * far), fy = Math.round(s * far);
    const o1 = gy * W + gx, o2 = fy * W + fx, N = W * H, k1 = tan * hc * ppc / (2 * (Math.hypot(gx, gy) || 1)), ray = Math.hypot(fx, fy) / ppc / tan;
    const m = Math.max(Math.abs(o1), Math.abs(o2));
    return { at(h, i) {
      if (i < m || i >= N - m) return 1;
      let f = 1 + (h[i + o1] - h[i - o1]) * k1; f = f < 0.15 ? 0.15 : f > 1.3 ? 1.3 : f;
      const over = (h[i - o2] - h[i]) * hc - ray; // the step upstream stands above the ray that would land here
      return over > 0 ? f * (over > 0.25 ? 0.2 : 1 - over * 3.2) : f;
    } };
  }
  // A big wet drop from a spitting nozzle: round, crisp and thick.
  drop(x, y, r, cr, cg, cb, finish, candy) {
    const d = { cr: Math.max(0, Math.min(255, cr)), cg: Math.max(0, Math.min(255, cg)), cb: Math.max(0, Math.min(255, cb)), finish, candy };
    this.touch(x - r - 1, y - r - 1, x + r + 1, y + r + 1);
    for (let yy = Math.floor(y - r); yy <= y + r; yy++) { const v = yy + 0.5 - y, h2 = r * r - v * v; if (h2 > 0) this.runRow(x, yy, Math.sqrt(h2), 1.2 + r * 0.6, 0, d); }
    const cx = (x / CELL) | 0, cy = (y / CELL) | 0;
    if (x < 0 || y < 0 || cx >= this.cw || cy >= this.ch) return;
    const c = cy * this.cw + cx, w = this.wetAt(c) + Math.PI * r * r * 0.95 / (CELL * CELL);
    this.wet[c] = w; if (w > this.dripThr) this.spawnDrip(c, w, d.cr, d.cg, d.cb, finish, candy);
  }

  maskSnapshot({ x0, y0, x1, y1 }) {
    const w = x1 - x0 + 1, out = new Uint8Array(w * (y1 - y0 + 1));
    for (let y = y0; y <= y1; y++) out.set(this.mask.subarray(y * this.W + x0, y * this.W + x1 + 1), (y - y0) * w);
    return out;
  }
  // After a mask is peeled: paint that built up against its edge leaves a thin,
  // slightly denser ridge on the wall side of the line.
  edgeLip({ x0, y0, x1, y1 }, before) {
    const W = this.W, w = x1 - x0 + 1, rgba = this.rgba, mask = this.mask;
    if (this.history) this.history.touchRect(x0, y0, x1, y1);
    const was = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && before[(y - y0) * w + x - x0] > 128 && mask[y * W + x] < 128;
    for (let y = Math.max(1, y0); y <= Math.min(this.H - 2, y1); y++) for (let x = Math.max(1, x0); x <= Math.min(W - 2, x1); x++) {
      if (was(x, y)) continue;
      const i = y * W + x, o = i * 4;
      if (rgba[o + 3] < 70 || mask[i] > 128) continue;
      if (was(x - 1, y) || was(x + 1, y) || was(x, y - 1) || was(x, y + 1)) {
        rgba[o] *= 0.86; rgba[o + 1] *= 0.86; rgba[o + 2] *= 0.86;
        rgba[o + 3] = Math.min(255, rgba[o + 3] * 1.15);
      }
    }
    this.markDirty(x0, y0, x1, y1);
  }

  // Clear overlay paint where a removed mask used to be and no mask remains.
  clearOverlay(x0, y0, x1, y1) {
    const W = this.W;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W - 1, x1); y1 = Math.min(this.H - 1, y1);
    if (this.history) this.history.touchRect(x0, y0, x1, y1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x;
      if (this.mask[i] === 0) { const o = i * 4; this.ov[o + 3] = 0; }
    }
    this.markDirty(x0, y0, x1, y1);
  }
}
