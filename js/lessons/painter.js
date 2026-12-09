import { CAP_BY_ID, dialCap } from '../data/caps.js';
import { PAINTS } from '../data/paints.js';
import { COLOR_BY_ID, paintTypeFor } from '../data/palette.js';
import { hexToRgb } from '../shared/color.js';
import { rasterize } from './shapes.js';
import { WET_BY_ID } from '../data/wettools.js';
import { wetBegin, wetSeg } from '../paint/wet.js';

// Plays spray strokes onto a PaintEngine with a steady virtual hand: used for
// the live model demo, lesson preparation and headless model images.
// stroke: { can, cap?, dist (cm or [from, to]), speed (cm/s), flow?, pts: [[x,y] cm] }
// cans: [{ colorId, line, capId }]
export class StrokePlayer {
  constructor(eng, strokes, cans, { offX = 0, offY = 0, gap = 0.22, wobble = 0.05, seed = 1, log = null } = {}) {
    this.log = log; this.T = 0;
    this.eng = eng; this.cans = cans; this.gap = gap; this.wobble = wobble; this.offX = offX; this.offY = offY;
    const ppc = eng.ppc;
    this.list = strokes.filter((s) => s.mask || s.unmask || (s.pts && s.pts.length > 1)).map((s) => {
      if (!s.pts) return s;
      const pts = s.pts.map(([x, y]) => [(x + offX) * ppc, (y + offY) * ppc]);
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return { ...s, pts, cum, len: cum[cum.length - 1] };
    });
    this.i = 0; this.d = 0; this.wait = 0.15; this.pos = null; this.prev = null; this.seg = 0;
    let r = seed >>> 0; this.rng = () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    this.ph = this.rng() * 10;
  }
  get done() { return this.i >= this.list.length; }
  get progress() { return this.list.length ? this.i / this.list.length : 1; }
  at(s, d) {
    let k = this.seg; while (k < s.cum.length - 2 && s.cum[k + 1] < d) k++;
    this.seg = k;
    const a = s.pts[k], b = s.pts[k + 1], L = s.cum[k + 1] - s.cum[k] || 1, u = Math.min(1, Math.max(0, (d - s.cum[k]) / L));
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }
  // advance dt seconds; returns false when every stroke is painted
  step(dt) {
    const eng = this.eng;
    if (this.done) return false;
    this.T += dt;
    if (this.wait > 0) { this.wait -= dt; return true; }
    const s = this.list[this.i];
    if (s.mask || s.unmask) { if (s.mask) this.putMask(s.mask); else this.takeMask(); this.i++; this.wait = 0.2; return true; }
    const can = this.cans[s.can] || this.cans[0];
    const color = COLOR_BY_ID[can.colorId];
    const wt = WET_BY_ID[s.cap || can.capId];
    if (wt) return this.wetStep(s, can, color, wt, dt);
    const paint = PAINTS[paintTypeFor(color, can.line)];
    let cap = CAP_BY_ID[s.cap || can.capId];
    if (cap?.dial) cap = dialCap(s.dial ?? 3);
    if (this.d === 0) { eng.setContext(paint, 'aito'); this.prev = null; this.seg = 0; this.cur = { color, cap, paint }; this.log?.begin({ kind: 'spray', cap: cap.id, color: can.colorId, fin: paint.finish ?? 0, masks: this.maskBox ? ['tape'] : null, tilt: Math.round((s.tilt || 0) * 180 / Math.PI) }, eng.dripCount); }
    const ppc = eng.ppc;
    const sp = Array.isArray(s.speed) ? s.speed[0] + (s.speed[1] - s.speed[0]) * (s.len ? this.d / s.len : 1) : s.speed;
    const d1 = Math.min(s.len, this.d + sp * ppc * dt);
    const p = this.at(s, d1);
    this.ph += dt * 3.1;
    const n = this.wobble * ppc;
    p[0] += Math.sin(this.ph * 1.3) * n; p[1] += Math.sin(this.ph * 0.9 + 1) * n;
    const prev = this.prev || p;
    const u = s.len ? d1 / s.len : 1;
    const dist = Array.isArray(s.dist) ? s.dist[0] + (s.dist[1] - s.dist[0]) * u : s.dist;
    const flow = cap.flow * paint.pressure * (s.flow ?? 1);
    eng.sprayTick({ x0: prev[0], y0: prev[1], x1: p[0], y1: p[1], dt, dist, cap, angle: s.angle || 0, tilt: s.tilt || 0, tiltDir: s.tiltDir ?? -Math.PI / 2, flow, rgb: hexToRgb(color.hex), paint, shake: 1 });
    this.prev = p; this.pos = { x: p[0], y: p[1], dist, cap, color, sp, tilt: s.tilt || 0, tiltDir: s.tiltDir ?? -Math.PI / 2 };
    this.log?.point(p[0] / ppc, p[1] / ppc, this.T, dist);
    this.d = d1;
    if (d1 >= s.len) { this.log?.end(); this.i++; this.d = 0; this.wait = s.pause ?? this.gap; this.pos = null; }
    return true;
  }
}

// Roller / brush strokes: the virtual hand dips when the stroke says so
// (dip: true) or when the tool has run dry.
StrokePlayer.prototype.wetStep = function (s, can, color, wt, dt) {
  const eng = this.eng, ppc = eng.ppc;
  this.wl = this.wl || new Map();
  if (this.d === 0) {
    let load = this.wl.get(s.can) ?? 1;
    if (s.dip || load < 0.05) load = 1;
    this.ws = { tool: wt, rgb: hexToRgb(color.hex), load, along: this.rng() * 500 };
    wetBegin(eng, this.ws); this.prev = null; this.seg = 0;
    this.log?.begin({ kind: wt.tool, cap: wt.id, color: can.colorId, fin: 5, masks: null }, eng.dripCount);
  }
  const sp = Array.isArray(s.speed) ? s.speed[0] + (s.speed[1] - s.speed[0]) * (s.len ? this.d / s.len : 1) : s.speed;
  const d1 = Math.min(s.len, this.d + sp * ppc * dt);
  const p = this.at(s, d1);
  this.ph += dt * 3.1;
  const n = this.wobble * ppc;
  p[0] += Math.sin(this.ph * 1.3) * n; p[1] += Math.sin(this.ph * 0.9 + 1) * n;
  const prev = this.prev || p;
  wetSeg(eng, this.ws, prev[0], prev[1], p[0], p[1], dt, 'aito');
  this.prev = p; this.pos = { x: p[0], y: p[1], dist: 0, wet: wt, color, sp };
  this.log?.point(p[0] / ppc, p[1] / ppc, this.T, 0);
  this.d = d1;
  if (d1 >= s.len) { this.log?.end(); this.wl.set(s.can, this.ws.load); this.i++; this.d = 0; this.wait = s.pause ?? this.gap; this.pos = null; }
  return true;
};

// Temporary tape for model demos: written straight into the mask buffer.
StrokePlayer.prototype.putMask = function (shape) {
  const eng = this.eng, ppc = eng.ppc;
  const R = rasterize(shape, { x: -this.offX, y: -this.offY, w: eng.W / ppc, h: eng.H / ppc }, ppc);
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < Math.min(R.h, eng.H); y++) for (let x = 0; x < Math.min(R.w, eng.W); x++) {
    if (!R.m[y * R.w + x]) continue;
    const i = y * eng.W + x; eng.mask[i] = 255; eng.mat[i] = 1;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 >= 0) { this.maskBox = { x0: Math.max(0, x0 - 2), y0: Math.max(0, y0 - 2), x1: Math.min(eng.W - 1, x1 + 2), y1: Math.min(eng.H - 1, y1 + 2) }; eng.markDirty(x0, y0, x1, y1); }
};
StrokePlayer.prototype.takeMask = function () {
  const eng = this.eng, b = this.maskBox; if (!b) return;
  const before = eng.maskSnapshot(b);
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) eng.mask[y * eng.W + x] = 0;
  eng.edgeLip(b, before); eng.clearOverlay(b.x0, b.y0, b.x1, b.y1);
  this.maskBox = null;
};

// Paint strokes immediately (no rendering). Advances the engine clock.
export function paintNow(eng, strokes, cans, opts = {}) {
  const P = new StrokePlayer(eng, strokes, cans, opts);
  const dt = opts.dt || 1 / 240;
  let guard = 0;
  while (P.step(dt) && guard++ < 2e6) { eng.now += dt; eng.stepDrips(dt); }
  for (let k = 0; k < (opts.settle ?? 600); k++) { eng.now += dt; eng.stepDrips(dt); }
}
