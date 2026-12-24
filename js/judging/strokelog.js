// Every stroke the player makes, in wall cm and sim seconds, for the jury.
// Undo-aware: the history state keeps `n` (active strokes); strokes past n
// are the redo branch and are dropped when a new stroke starts.
export class StrokeLog {
  constructor() { this.reset(); }
  reset() { this.list = []; this.n = 0; this.cur = null; this.mstates = []; this.mlast = null; }
  get active() { return this.list.slice(0, this.n); }
  begin(meta, dripCount = 0) {
    const prev = this.list[this.n - 1];
    if (prev && prev.drips == null) prev.drips = Math.max(0, dripCount - prev.d0);
    this.list.length = this.n;
    this.cur = { ...meta, d0: dripCount, drips: null, spit: 0, pts: [] };
    this.list.push(this.cur); this.n = this.list.length;
    return this.cur;
  }
  // x, y in cm; t in s; d = distance to the wall (cm, spray only)
  // f = flow and sp = spit blobs this tick (optional, for the timelapse replay)
  point(x, y, t, d = 0, f, sp) {
    const c = this.cur; if (!c) return;
    const p = c.pts, l = p[p.length - 1];
    if (!sp && l && Math.hypot(x - l[0], y - l[1]) < 0.35 && t - l[2] < 0.06) return;
    if (p.length >= 4000) return;
    const q = [x, y, t, d];
    if (f != null) { q.push(Math.round(f * 1000) / 1000); if (sp) q.push(sp); }
    p.push(q);
  }
  // Timelapse: extra fields for the stroke being recorded (load, seed…).
  extra(o) { if (this.cur) Object.assign(this.cur, o); }
  // Timelapse: the visible masks as a shared, deduplicated snapshot; returns its index (-1 = none).
  maskRef(masks) {
    if (!masks || !masks.length) return -1;
    const s = JSON.stringify(masks);
    if (this.mlast && this.mlast.s === s) return this.mlast.i;
    if (this.mstates.length >= 400) return this.mlast ? this.mlast.i : -1;
    this.mstates.push(JSON.parse(s)); this.mlast = { s, i: this.mstates.length - 1 };
    return this.mlast.i;
  }
  spit(dt) { if (this.cur) this.cur.spit += dt; }
  end() { this.cur = null; }
  totalDrips(dripCount) {
    let s = 0;
    for (let k = 0; k < this.n; k++) { const r = this.list[k]; s += r.drips ?? Math.max(0, dripCount - r.d0); }
    return s;
  }
}
