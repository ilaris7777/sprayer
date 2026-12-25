// Fresh paint that dries ("Hieno maali"): how wet the paint looks, on the engine's 4 px grid.
// Reads eng.wet / wetT / now without changing them, so runs, blending and grading stay as they are.
// The compositors read v (0 dry .. 1 wet). Tiles that are still drying are marked dirty again a few
// times a second, a tile at a time, through the normal dirty path; when all is dry nothing is marked.
import { fineLevel } from './compositor.js';

const CUT = 0.05;       // below this the eye sees no difference: the tile is dry
const STEP = 0.045;     // redraw a tile when its shine has dropped this much
const THR = 0.42;       // share of the running threshold where paint looks fully wet
const EVERY = 0.06;     // seconds between two looks at the drying tiles

// App hook: keeps eng.drying in step with the setting and the resolution, before every composite.
export function syncDrying(eng, full) {
  if (fineLevel(eng.wall.ppc) < 2) { eng.drying = null; return; }
  (eng.drying ||= new Drying(eng)).sync(full);
}

export class Drying {
  constructor(eng) {
    this.eng = eng;
    const n = eng.cw * eng.ch;
    this.v = new Float32Array(n);
    this.seen = new Float32Array(n).fill(NaN); // wetT when v was read: only fresh paint makes a cell wetter
    this.tw = Math.ceil(eng.W / 32); this.th = Math.ceil(eng.H / 32);
    this.top = new Float32Array(this.tw * this.th); // wettest cell of the tile as last drawn (above 1 = soaked), 0 = dry
    this.at = new Float64Array(this.tw * this.th);  // eng.now when it was drawn
    this.live = []; this.on = new Uint8Array(this.tw * this.th); this.cur = 0; this.last = -1;
    this.row0 = new Float32Array(eng.cw + 2);
  }
  get any() { return this.live.length > 0; }
  // read the wetness of one 32 px tile
  tile(t) {
    const { eng, v, seen } = this, { wet, wetT, now, cw, ch, wetTau } = eng;
    const cx = (t % this.tw) * 8, cy = ((t / this.tw) | 0) * 8, x1 = Math.min(cw, cx + 8), y1 = Math.min(ch, cy + 8), k = 1 / (((eng.T && eng.T.dripThr) || 5) * THR);
    let top = 0, age0 = -1, fade = 1;
    for (let y = cy; y < y1; y++) for (let c = y * cw + cx, e = y * cw + x1; c < e; c++) {
      const w = wet[c]; if (w <= 0) { v[c] = 0; continue; }
      const age = now - wetT[c];
      if (age !== age0) { age0 = age; fade = age > 0 ? Math.exp(-age / wetTau) : 1; }
      let q = w * fade * k; const s = q > 1 ? 1 : q;
      if (seen[c] === wetT[c] && s > v[c]) q = v[c]; // another can changed the drying time: never wetter by itself
      seen[c] = wetT[c]; v[c] = q < CUT ? 0 : q > 1 ? 1 : q;
      if (q > top) top = q;
    }
    if (top < CUT) top = 0;
    if (top > 0 && !this.on[t]) { this.on[t] = 1; this.live.push(t); }
    this.top[t] = top; this.at[t] = now;
  }
  // before a composite: the tiles about to be drawn (all drying ones too on a full redraw)
  sync(full) {
    const { eng } = this, T = eng.tiles;
    if (!(eng.wetTau > 0)) return;
    if (full) for (const t of this.live.slice()) if (!T[t]) this.tile(t);
    if (eng.dx1 >= 0) for (let t = 0; t < T.length; t++) if (T[t]) this.tile(t);
  }
  // called on every tick: marks at most `max` tiles whose shine has visibly dropped. Returns how many.
  step(max) {
    const L = this.live, now = this.eng.now;
    if (!L.length || (now - this.last < EVERY && now >= this.last)) return 0;
    this.last = now;
    let n = 0;
    for (let k = L.length; k > 0 && n < max && L.length; k--) {
      if (this.cur >= L.length) this.cur = 0;
      const t = L[this.cur], top = this.top[t];
      if (top === 0) { this.on[t] = 0; L[this.cur] = L[L.length - 1]; L.pop(); continue; } // it was drawn dry
      const q = top * Math.exp((this.at[t] - now) / this.eng.wetTau);
      if (q < CUT || Math.min(1, top) - Math.min(1, q) > STEP) { this.mark(t); n++; }
      this.cur++;
    }
    return n;
  }
  mark(t) {
    const x = (t % this.tw) * 32, y = ((t / this.tw) | 0) * 32;
    this.eng.markDirty(x, y, Math.min(this.eng.W, x + 32) - 1, Math.min(this.eng.H, y + 32) - 1);
  }
  // drying areas in paint px, for whoever wants to know
  rects() { return this.live.filter((t) => this.top[t] > 0).map((t) => ({ x: (t % this.tw) * 32, y: ((t / this.tw) | 0) * 32, w: 32, h: 32 })); }
  // wetness along one row of pixels, smooth between the cells; false = all dry
  row(y, x0, w, out) {
    if (!this.live.length) return false;
    const { v, row0 } = this, { cw, ch } = this.eng;
    let u = (y + 0.5) * 0.25 - 0.5; if (u < 0) u = 0;
    const cy = Math.min(u | 0, ch - 1), a = cy * cw, b = Math.min(cy + 1, ch - 1) * cw, f = u - (u | 0);
    const c0 = Math.max(0, ((x0 + 0.5) * 0.25 - 0.5) | 0), c1 = Math.min(cw - 1, (((x0 + w) * 0.25) | 0) + 1);
    let any = false;
    for (let c = c0; c <= c1; c++) { const q = v[a + c] + (v[b + c] - v[a + c]) * f; row0[c] = q; if (q > 0) any = true; }
    if (!any) return false;
    row0[c1 + 1] = row0[c1];
    for (let k = 0; k < w; k++) { let q = (x0 + k + 0.5) * 0.25 - 0.5; if (q < 0) q = 0; const c = q | 0; out[k] = row0[c] + (row0[c + 1] - row0[c]) * (q - c); }
    return true;
  }
}
