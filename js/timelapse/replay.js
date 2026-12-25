// Timelapse replay: paints a recorded stroke log into its own PaintEngine on
// a copy of the same wall. Never touches the player's engine or history.
// A timeline is { strokes, mstates, final, realism } (see record.js).
import { PaintEngine, TUNING } from '../paint/engine.js';
import { CAP_BY_ID, dialCap } from '../data/caps.js';
import { PAINTS } from '../data/paints.js';
import { COLOR_BY_ID, PALETTE, paintTypeFor } from '../data/palette.js';
import { WET_BY_ID } from '../data/wettools.js';
import { wetBegin, wetSeg } from '../paint/wet.js';
import { hexToRgb } from '../shared/color.js';
import { rasterizeMasks } from '../tools/masks.js';
import { slap, renderSticker, STOCKS } from '../tools/stickers.js';
import { pasteOnWall } from '../tools/paste.js';
import { compositeRegion } from '../render/compositor.js';

const LEAD = 0.5, SETTLE = 2.5, GAP_MIN = 0.12, GAP_MAX = 1.0, DT_MAX = 0.12, SUB = 1 / 60;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Start time and length of every stroke on the replay clock. Idle time between
// strokes is squeezed so a long session still plays at a steady pace.
export function planTimeline(tl) {
  const out = []; let T = LEAD, prevEnd = null;
  for (const s of tl.strokes) {
    const p = s.pts || [];
    if (out.length) {
      const g = p.length && prevEnd != null ? p[0][2] - prevEnd : GAP_MIN * 2;
      T += clamp(Number.isFinite(g) ? g : GAP_MIN, GAP_MIN, GAP_MAX);
    }
    let dur = 0;
    for (let i = 1; i < p.length; i++) dur += clamp(p[i][2] - p[i - 1][2], 0, DT_MAX);
    if (!p.length) dur = 0.25;
    out.push({ at: T, dur });
    T += dur;
    if (p.length) prevEnd = p[p.length - 1][2];
  }
  return { plan: out, total: T + SETTLE };
}

export class Replay {
  // wall: a baked wall (same object the studio uses, read only)
  constructor(tl, wall, { stencils = new Map(), tuning = TUNING, budgetMs = 10 } = {}) {
    this.tl = tl; this.wall = wall; this.stencils = stencils; this.tuning = tuning; this.budgetMs = budgetMs;
    const { plan, total } = planTimeline(tl);
    this.plan = plan; this.total = total;
    this.cv = document.createElement('canvas'); this.cv.width = wall.W; this.cv.height = wall.H;
    this.g = this.cv.getContext('2d');
    this.img = this.g.createImageData(wall.W, wall.H);
    this.restart();
  }
  restart() {
    this.eng = new PaintEngine(this.wall, { seed: 99, tuning: this.tuning });
    this.T = 0; this.si = 0; this.pi = 0; this.cur = null; this.mk = -1; this.raster = null; this.boxes = new Map(); this.finalDone = false;
    compositeRegion(this.eng, this.img.data, 0, 0, this.eng.W, this.eng.H);
    this.g.putImageData(this.img, 0, 0);
    this.eng.resetDirty();
  }
  get done() { return this.T >= this.total - 1e-6; }
  get progress() { return this.total ? Math.min(1, this.T / this.total) : 1; }
  get strokeNo() { return Math.min(this.si, this.tl.strokes.length); }

  // advance the replay clock by `adv` seconds, stopping early when the CPU budget runs out
  // (then the replay simply runs slower than asked). Returns the time actually reached.
  step(adv, budgetMs = this.budgetMs) {
    const target = Math.min(this.total, this.T + adv), t0 = performance.now(), S = this.tl.strokes;
    let n = 0;
    while (this.si < S.length) {
      const s = S[this.si], P = this.plan[this.si];
      if (!this.cur) {
        if (P.at > target) break;
        this.clock(P.at); this.begin(s);
        if (!s.pts || !s.pts.length) { this.si++; this.cur = null; continue; }
      }
      const p = s.pts;
      if (this.pi >= p.length) { this.cur = null; this.si++; this.pi = 0; continue; }
      const dt = this.pi ? clamp(p[this.pi][2] - p[this.pi - 1][2], 0, DT_MAX) : 0;
      const tp = this.cur.t + dt;
      if (tp > target) break;
      this.point(s, this.pi, dt, tp);
      this.cur.t = tp; this.pi++;
      if ((++n & 7) === 0 && performance.now() - t0 > budgetMs) { this.T = Math.max(this.T, tp); return this.T; }
    }
    if (this.si >= S.length && !this.finalDone) { this.finalDone = true; this.applyMasks(this.tl.final || []); }
    this.clock(target);
    this.T = target;
    return this.T;
  }
  // run the engine clock (and drips) up to t
  clock(t) {
    const eng = this.eng;
    while (eng.now < t - 1e-9) { const d = Math.min(1 / 30, t - eng.now); eng.now += d; eng.stepDrips(d); }
  }
  begin(s) {
    const eng = this.eng, re = s.re || this.tl.realism || 'aito';
    this.cur = { t: this.plan[this.si].at };
    this.pi = 0;
    if (s.mk !== undefined && s.mk !== this.mk) { this.mk = s.mk; this.applyMasks(s.mk >= 0 ? this.tl.mstates[s.mk] || [] : []); }
    const color = COLOR_BY_ID[s.color] || PALETTE[0];
    const rgb = hexToRgb(color.hex);
    if (s.kind === 'spray') {
      const line = s.line || (color.type !== 'std' ? color.type : 'matte');
      const paint = PAINTS[paintTypeFor(color, line)] || PAINTS.matte;
      const cap = s.cap === 'saato' || CAP_BY_ID[s.cap]?.dial ? dialCap(s.dial ?? 3) : CAP_BY_ID[s.cap] || CAP_BY_ID.universal;
      eng.setContext(paint, re);
      Object.assign(this.cur, { paint, cap, rgb, rgbAt: color.rgbAt, flow: cap.flow * paint.pressure, tilt: (s.tilt || 0) * Math.PI / 180, tiltDir: s.tdir ?? -Math.PI / 2, angle: s.ang || 0, shake: s.shake ?? 1 });
    } else if (s.kind === 'roller' || s.kind === 'brush') {
      const tool = WET_BY_ID[s.cap];
      if (tool) { this.cur.ws = { tool, rgb, load: s.load ?? 1, along: s.along ?? 0 }; wetBegin(eng, this.cur.ws); }
      this.cur.re = re;
    } else if (s.kind === 'sticker' && s.def) {
      const def = s.def.canvas ? s.def : (s.def.canvas = renderSticker(STOCKS.find((x) => x.id === s.def.stock) || STOCKS[0], s.def.strokes || []), s.def);
      try { slap(eng, def, s.x * eng.ppc, s.y * eng.ppc, s.rot || 0); } catch { /* skip */ }
    } else if (s.kind === 'paste' && s.po && s.po.src) {
      try { pasteOnWall(eng, s.po.src, { ...s.po, px: s.x * eng.ppc, py: s.y * eng.ppc, rot: s.po.rot || 0, rng: eng.rng }); } catch { /* skip */ }
    }
  }
  point(s, i, dt, tp) {
    const eng = this.eng, ppc = eng.ppc, c = this.cur, p = s.pts[i], q = s.pts[i ? i - 1 : 0];
    const x0 = q[0] * ppc, y0 = q[1] * ppc, x1 = p[0] * ppc, y1 = p[1] * ppc;
    if (c.ws) {
      this.clock(tp);
      if (dt > 0) wetSeg(eng, c.ws, x0, y0, x1, y1, dt, c.re);
      return;
    }
    if (!c.cap) { this.clock(tp); return; }
    if (c.rgbAt) { c.cm = (c.cm || 0) + Math.hypot(p[0] - q[0], p[1] - q[1]); c.rgb = c.rgbAt(c.cm); } // [maalit] a paint whose shade moves along the line
    const flow = p[4] ?? c.flow, spit = p[5] || 0;
    if (flow <= 0 && !spit) { this.clock(tp); return; }
    // long ticks (a still hand) are split so the speckle count stays within the engine's limit
    const n = Math.max(1, Math.ceil(dt / SUB)), d = dt / n, t0 = tp - dt;
    for (let k = 0; k < n; k++) {
      const u0 = k / n, u1 = (k + 1) / n;
      this.clock(t0 + d * (k + 1));
      eng.sprayTick({ x0: x0 + (x1 - x0) * u0, y0: y0 + (y1 - y0) * u0, x1: x0 + (x1 - x0) * u1, y1: y0 + (y1 - y0) * u1, dt: dt ? d : 1 / 240, dist: p[3] || 18, cap: c.cap, angle: c.angle, flow, spit: k === n - 1 ? spit : 0, tilt: c.tilt, tiltDir: c.tiltDir, rgb: c.rgb, paint: c.paint, shake: c.shake });
    }
  }
  // put the masks of this moment on the wall; masks that went away are peeled like in the studio
  applyMasks(list) {
    const eng = this.eng, ids = new Set(list.map((m) => m.id));
    const gone = [...this.boxes].filter(([id]) => !ids.has(id)).map(([, b]) => ({ b, before: eng.maskSnapshot(b) }));
    let res;
    try { res = rasterizeMasks(eng, list, this.stencils, this.raster); } catch { return; }
    this.boxes = res.boxes; this.raster = { eng, boxes: res.boxes };
    if (!res.region) eng.markDirty(0, 0, eng.W - 1, eng.H - 1);
    else if (res.region.x1 >= res.region.x0) eng.markDirty(res.region.x0 - 6, res.region.y0 - 6, res.region.x1 + 6, res.region.y1 + 6);
    for (const { b, before } of gone) { eng.edgeLip(b, before); eng.clearOverlay(b.x0, b.y0, b.x1, b.y1); }
  }
  // composite what changed into this.cv
  render() {
    const eng = this.eng, rects = eng.takeDirtyRects();
    for (const r of rects) {
      const x = Math.max(0, r.x), y = Math.max(0, r.y), w = Math.min(eng.W - x, r.w), h = Math.min(eng.H - y, r.h);
      if (w <= 0 || h <= 0) continue;
      compositeRegion(eng, this.img.data, x, y, w, h);
      this.g.putImageData(this.img, 0, 0, x, y, w, h);
    }
    return rects.length > 0;
  }
}
