import { mulberry32, makeGauss } from '../shared/random.js';
import { sprayPattern } from './pattern.js';

// Default tuning; the tester panel edits these live.
export const TUNING = {
  cover: 70,         // cm² of one opaque layer per second at flow 1
  dotR: 1.0,         // speckle size multiplier
  dotAlpha: 0.2,     // opacity of one speckle
  overspray: 0.06,   // share of speckles flying far out
  dripThr: 5.0,      // fresh wet layers before paint runs
  runTau: 0.3,       // share of drying time paint stays runny
  dripSpeed: 1.0,
  maxDrips: 80,
};

const CELL = 4;
const LN = new Float32Array(256).map((_, i) => Math.log(Math.max(i, 6) / 255)); // log reflectance for pigment mixing // wet grid cell size in paint px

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
    this.wet = new Float32Array(this.cw * this.ch);
    this.wetT = new Float32Array(this.cw * this.ch);
    this.drips = [];
    this.dripCount = 0; // runs started (lesson grading)
    this.dripXs = [];   // x (cm) of every run started: battle sides count their own
    this.now = 0;
    this.T = tuning;
    this.rng = mulberry32(seed);
    this.gauss = makeGauss(this.rng);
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
    if (this.dx1 < 0) return [];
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
    return out;
  }

  wetAt(c) {
    const age = this.now - this.wetT[c];
    if (age > 0) { this.wet[c] *= Math.exp(-age / this.wetTau); this.wetT[c] = this.now; }
    return this.wet[c];
  }

  // One speckle. Returns paint that reached the wall (0..1 summed weights).
  deposit(cx, cy, r, a, cr, cg, cb, finish, candy, wetGain = 1) {
    const W = this.W, H = this.H;
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r));
    if (x1 < x0 || y1 < y0) return 0;
    if (this.history) this.history.touchRect(x0, y0, x1, y1);
    const { rough, absorb } = this.wall.params;
    const height = this.wall.height;
    const rgba = this.rgba, ov = this.ov, mask = this.mask, fin = this.fin, th = this.th;
    const r2 = r * r;
    let got = 0;
    // wet-on-wet mixes pigments more strongly (yellow + blue = green)
    let wf = 0;
    { const wx = (cx / CELL) | 0, wy = (cy / CELL) | 0; if (wx >= 0 && wy >= 0 && wx < this.cw && wy < this.ch) { wf = this.wetAt(wy * this.cw + wx) / (this.dripThr * 0.45); wf = wf > 1 ? 1 : wf < 0.08 ? 0 : wf; } }
    cr = cr > 255 ? 255 : cr < 0 ? 0 : cr; cg = cg > 255 ? 255 : cg < 0 ? 0 : cg; cb = cb > 255 ? 255 : cb < 0 ? 0 : cb;
    const lr = LN[cr | 0], lg = LN[cg | 0], lb = LN[cb | 0];
    // thin spray films glaze like pigment; strongly coloured paint mixes, black/white/grey simply cover
    const satIn = (Math.max(cr, cg, cb) - Math.min(cr, cg, cb)) / 255;
    const kmix = satIn * (0.55 + 0.45 * wf);
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r2) continue;
        const ap = a * (1 - d2 / r2);
        const i = y * W + x, o = i * 4;
        const m = mask[i];
        if (m < 255) {
          const A = rgba[o + 3] / 255;
          const h = height[i];
          let gr = (0.85 - h) * 1.6; gr = gr < 0 ? 0 : gr > 1 ? 1 : gr;
          const adh = 1 - rough * gr * (1 - 0.8 * A);
          let aw = ap * (1 - m / 255) * adh * (1 - absorb * 0.45 * (1 - A));
          if (aw <= 0.002) continue;
          { const t0 = th[i]; th[i] = t0 + aw / (1 + t0); } // grows like sqrt: runs are thicker than fills, not 10x
          if (candy) {
            if (A < 0.02) { rgba[o] = cr; rgba[o + 1] = cg; rgba[o + 2] = cb; rgba[o + 3] = (A + aw * 0.6) * 255; }
            else {
              const k = aw * 0.9;
              rgba[o] = rgba[o] * (1 - k + k * cr / 255);
              rgba[o + 1] = rgba[o + 1] * (1 - k + k * cg / 255);
              rgba[o + 2] = rgba[o + 2] * (1 - k + k * cb / 255);
              rgba[o + 3] = (A + aw * 0.4 * (1 - A)) * 255;
            }
          } else {
            const nA = A + aw * (1 - A);
            const ka = aw / nA;
            if (kmix > 0.05 && A > 0.25) {
              // blend between layering and pigment mixing by how wet the paint below still is
              const km = kmix * (A < 0.6 ? (A - 0.25) / 0.35 : 1);
              const r0 = rgba[o], g0 = rgba[o + 1], b0 = rgba[o + 2];
              const sr = Math.exp(LN[r0 | 0] + (lr - LN[r0 | 0]) * ka) * 255, sg = Math.exp(LN[g0 | 0] + (lg - LN[g0 | 0]) * ka) * 255, sb = Math.exp(LN[b0 | 0] + (lb - LN[b0 | 0]) * ka) * 255;
              const pr = r0 + (cr - r0) * ka, pg = g0 + (cg - g0) * ka, pb = b0 + (cb - b0) * ka;
              // pigment hue, but the lightness of the layered mix (a light mist still lightens a dark base)
              const ls = sr * 0.3 + sg * 0.59 + sb * 0.11 + 1, lp = pr * 0.3 + pg * 0.59 + pb * 0.11, f = lp / ls;
              rgba[o] = pr + (sr * f - pr) * km; rgba[o + 1] = pg + (sg * f - pg) * km; rgba[o + 2] = pb + (sb * f - pb) * km;
            } else {
              rgba[o] += (cr - rgba[o]) * ka;
              rgba[o + 1] += (cg - rgba[o + 1]) * ka;
              rgba[o + 2] += (cb - rgba[o + 2]) * ka;
            }
            rgba[o + 3] = nA * 255 + 0.5;
          }
          if (aw > 0.1 || A < 0.35) fin[i] = finish;
          got += aw;
        }
        if (m > 0) {
          const ao = ap * m / 255;
          const A = ov[o + 3] / 255, nA = A + ao * (1 - A), ka = ao / nA;
          ov[o] += (cr - ov[o]) * ka; ov[o + 1] += (cg - ov[o + 1]) * ka; ov[o + 2] += (cb - ov[o + 2]) * ka;
          ov[o + 3] = nA * 255 + 0.5;
        }
      }
    }
    this.markDirty(x0 - 4, y0 - 4, x1 + 4, y1 + 4);
    if (got > 0 && wetGain > 0) {
      const cx_ = (cx / CELL) | 0, cy_ = (cy / CELL) | 0;
      if (cx_ >= 0 && cy_ >= 0 && cx_ < this.cw && cy_ < this.ch) {
        const c = cy_ * this.cw + cx_;
        const w = this.wetAt(c) + got * wetGain / (CELL * CELL);
        this.wet[c] = w;
        if (w > this.dripThr) this.spawnDrip(c, w, cr, cg, cb, finish, candy);
      }
    }
    return got;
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
        this.drips.push({ ...ch.d, cr, cg, cb, finish, candy, v: 0, done: 0, runCm: add, total: ch.total, wCm: Math.min(0.8, ch.d.wCm + 0.02) });
        return;
      }
    }
    if (this.drips.length >= this.T.maxDrips) return;
    this.dripCount++;
    if (this.dripXs.length < 20000) this.dripXs.push(x / this.ppc);
    const maxCm = (6 + 26 * Math.pow(this.rng(), 1.6)) * (1 - absorb * 0.5);
    this.drips.push({
      x, y: y + this.rng() * 1.2 * this.ppc, x0: x, y0: y, v: 0, cr, cg, cb, finish, candy,
      runCm: Math.min(maxCm, (0.8 + excess * 3.2) * Math.exp(this.gauss() * 0.7) * (1 - absorb * 0.6) * this.dripMul),
      maxCm, total: 0,
      wCm: 0.26 + 0.13 * Math.min(excess, 2.5) * (0.6 + this.rng() * 0.8),
      done: 0, wob: 0, ph: this.rng() * 6.283, vx: 0, tb: Math.min(3, this.th[Math.min(this.H - 1, y | 0) * this.W + Math.max(0, Math.min(this.W - 1, x | 0))] || 0),
    });
  }

  // A run of paint: a smooth, rounded bead of wet paint (not speckles). Opaque,
  // crisp-edged, and with a dome-shaped film so the light models it as a tube.
  depositRun(cx, cy, r, hgt, d) {
    const W = this.W, H = this.H, e = r + 1.5;
    const x0 = Math.max(0, Math.floor(cx - e)), x1 = Math.min(W - 1, Math.ceil(cx + e));
    const y0 = Math.max(0, Math.floor(cy - e)), y1 = Math.min(H - 1, Math.ceil(cy + e));
    if (x1 < x0 || y1 < y0) return;
    if (this.history) this.history.touchRect(x0, y0, x1, y1);
    const rgba = this.rgba, ov = this.ov, mask = this.mask, fin = this.fin, th = this.th;
    const { cr, cg, cb } = d, r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx, d2 = dx * dx + dy * dy, dist = Math.sqrt(d2);
        let cov = r - dist + 0.6; if (cov <= 0) continue; if (cov > 1) cov = 1;
        const i = y * W + x, o = i * 4, m = mask[i];
        if (m > 128) { const A = ov[o + 3] / 255, nA = A + cov * (1 - A), ka = cov / nA; ov[o] += (cr - ov[o]) * ka; ov[o + 1] += (cg - ov[o + 1]) * ka; ov[o + 2] += (cb - ov[o + 2]) * ka; ov[o + 3] = nA * 255; continue; }
        const A = rgba[o + 3] / 255, k = A < 0.02 ? 1 : cov * 0.95;
        rgba[o] += (cr - rgba[o]) * k; rgba[o + 1] += (cg - rgba[o + 1]) * k; rgba[o + 2] += (cb - rgba[o + 2]) * k;
        const nA = A + cov * 0.98 * (1 - A); rgba[o + 3] = nA * 255 + 0.5;
        const dome = d2 < r2 ? Math.sqrt(1 - d2 / r2) : 0, t = d.tb + hgt * dome;
        if (t > th[i]) th[i] += (t - th[i]) * cov;
        if (cov > 0.5) fin[i] = d.finish;
      }
    }
    this.markDirty(x0 - 4, y0 - 4, x1 + 4, y1 + 4);
  }

  stepDrips(dt) {
    const ppc = this.ppc, T = this.T, W = this.W, H = this.H, hmap = this.wall.height, th = this.th;
    for (let k = this.drips.length - 1; k >= 0; k--) {
      const d = this.drips[k];
      const rem = Math.max(0, 1 - d.done / d.runCm);
      const xi = Math.max(2, Math.min(W - 3, d.x | 0)), yi = Math.max(0, Math.min(H - 1, d.y | 0)), hi = yi * W + xi;
      // paint lingers in pits and joints and speeds up over smooth, raised surface
      const hh = hmap[hi], grip = 0.55 + 0.45 * (hh < 0 ? 0 : hh > 1 ? 1 : hh);
      const vt = (1.2 + 7.5 * Math.pow(rem, 0.8)) * T.dripSpeed * this.dripMul * grip; // cm/s
      d.v += (vt - d.v) * Math.min(1, dt * 3);
      const stepCm = d.v * dt;
      const steps = Math.max(1, Math.ceil(stepCm * ppc / 0.5));
      const r0 = d.wCm * ppc * 0.5;
      for (let s = 0; s < steps; s++) {
        const st = stepCm * ppc / steps;
        d.y += st;
        d.wob += st / ppc;
        // gravity keeps it straight; the wall's relief and a slow drift nudge it sideways
        const xj = Math.max(2, Math.min(W - 3, d.x | 0)), yj = Math.max(0, Math.min(H - 1, d.y | 0)), j = yj * W + xj;
        const slope = hmap[j + 2] - hmap[j - 2];
        d.vx = (d.vx || 0) * 0.94 + (-slope * 0.12 + Math.sin(d.wob * 0.9 + d.ph) * 0.004 + Math.sin(d.wob * 0.31 + d.ph * 2.3) * 0.006);
        if (d.vx > 0.22) d.vx = 0.22; else if (d.vx < -0.22) d.vx = -0.22;
        d.x += d.vx * st;
        // the film under the run rises and falls with what is already on the wall
        const tAhead = th[Math.min(H - 1, yj + 3) * W + xj]; d.tb += ((tAhead < 3 ? tAhead : 3) - d.tb) * 0.08;
        // wide where it leaves the stroke, a slim neck, swelling again toward the bead
        const root = Math.exp(-d.wob * 1.6) * 0.45, lead = rem < 0.12 ? (0.12 - rem) * 2.2 : 0;
        const rr = Math.max(0.6, r0 * (0.4 + 0.2 * Math.sqrt(rem) + root + lead) * (1 + 0.05 * Math.sin(d.wob * 2.3 + d.ph)));
        this.depositRun(d.x, d.y, rr, 0.75 + 0.5 * rem, d);
      }
      d.done += stepCm;
      if (d.done >= d.runCm || d.y >= H - 1) {
        // the bead at the tip: a teardrop that holds the last of the paint
        const rb = Math.max(1, r0 * (0.8 + 0.25 * this.rng()));
        this.depositRun(d.x, d.y - rb * 1.5, rb * 0.62, 1.0, d);
        this.depositRun(d.x, d.y - rb * 0.8, rb * 0.8, 1.4, d);
        this.depositRun(d.x, d.y - rb * 0.1, rb * 0.95, 1.9, d);
        this.depositRun(d.x, d.y + rb * 0.4, rb, 2.4, d);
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
    const ppc = this.ppc, T = this.T, rng = this.rng, gauss = this.gauss;
    const pat = sprayPattern(cap, dist, { tilt, tiltDir, angle, scale: ppc, overspray: T.overspray, polyRot: this.polyRot ?? (this.polyRot = rng() * 6.283) });
    const { dn, R } = pat, sm = [0, 0, 1, 0];
    // dry spray: from far away droplets half-dry in the air and land as separate grains
    const dry = Math.min(1, Math.max(0, (dist - 28) / 28)) * (paint.dryTau < 15 ? 1.1 : 0.9);
    const rd = Math.min(2.4, Math.max(0.55, 0.5 * (ppc / 6) * (0.85 + dn * 0.7))) * T.dotR * (1 - 0.4 * dry);
    const a = Math.min(0.6, T.dotAlpha * paint.dotAlpha * (1 + 0.7 * dry));
    const wetGain = 1 - 0.85 * dry;
    const [cr, cg, cb] = rgb;
    const candy = paint.finish === 4 ? 1 : 0;
    const coverPx = flow * T.cover * paint.cover * dt * ppc * ppc * (1 - 0.35 * dry);
    let n = coverPx / (Math.PI * rd * rd * a * 0.5);
    n = Math.min(4000, n);
    const whole = Math.floor(n) + (rng() < n - Math.floor(n) ? 1 : 0);
    const unshaken = Math.max(0, 0.6 - shake);
    for (let k = 0; k < whole; k++) {
      pat.sample(rng, gauss, sm);
      const gx = sm[0], gy = sm[1], far = sm[3] === 1;
      let al = a * sm[2];
      const t = rng();
      const px = x0 + (x1 - x0) * t + gx, py = y0 + (y1 - y0) * t + gy;
      const r = rd * (0.6 + rng() * 0.8) * (far ? 0.75 : 1);
      let r_ = cr, g_ = cg, b_ = cb;
      if (unshaken > 0) {
        const j = 1 + (rng() - 0.5) * unshaken * 0.9;
        r_ = Math.min(255, cr * j); g_ = Math.min(255, cg * j); b_ = Math.min(255, cb * j); // a bright channel must not overflow the pigment table
        al *= 1 - unshaken * 0.5 * rng();
      }
      this.deposit(px, py, r, al, r_, g_, b_, paint.finish, candy, far ? wetGain * 0.25 : wetGain);
    }
    for (let k = 0; k < spit; k++) {
      const ang = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * R * ppc * 1.1;
      const br = (0.12 + rng() * 0.3) * ppc;
      this.deposit(x1 + Math.cos(ang) * rr, y1 + Math.sin(ang) * rr, br, 0.95, cr, cg, cb, paint.finish, candy, 2);
    }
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
