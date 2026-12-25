import { PaintEngine, TUNING } from './paint/engine.js';
import { TileHistory } from './paint/history.js';
import { Can } from './paint/can.js';
import { CAPS, CAP_BY_ID, capWidth, dialCap, DIST_MIN, DIST_MAX } from './data/caps.js';
import { PAINTS } from './data/paints.js';
import { WET, WET_BY_ID, isWet } from './data/wettools.js';
import { wetBegin, wetSeg } from './paint/wet.js';
import { loadLibrary, slap, hitSticker, peelSticker } from './tools/stickers.js';
import { pasteOnWall } from './tools/paste.js';
import { PALETTE, COLOR_BY_ID, paintTypeFor } from './data/palette.js';
import { SURFACE_BY_ID } from './surfaces/index.js';
import { wallFor, isKept } from './surfaces/baker.js';
import { compositeRegion, setFine } from './render/compositor.js';
import { syncDrying } from './render/drying.js';
import { rasterizeMasks, newMaskId, maskOutline, hitMask, forgetStencilRasters } from './tools/masks.js';
import { presetStencils, encodeLayer, decodeLayer } from './tools/stencil-grid.js';
import { mulberry32 } from './shared/random.js';
import { StrokeLog } from './judging/strokelog.js';
import { hexToRgb } from './shared/color.js';
import { loadSettings, saveSettings, QUALITY, WALL_CM } from './shared/settings.js';
import { load, save } from './shared/storage.js';

const DEFAULT_BELT = [
  ['g0', 'matte', 'skinny'], ['g7', 'matte', 'soft'], ['m0', 'chrome', 'nyfat'], ['c110', 'gloss', 'nyfat'],
  ['c102', 'matte', 'universal'], ['c126', 'matte', 'nyfat'], ['c137', 'matte', 'soft'], ['c114', 'matte', 'universal'],
  ['n2', 'neon', 'universal'], ['c106', 'gloss', 'astrofat'],
];

// is there any mask on the wall (about a millisecond, four pixels at a time)
function maskUsed(a) {
  const n = a.length >> 2, w = new Uint32Array(a.buffer, a.byteOffset, n);
  for (let i = 0; i < n; i++) if (w[i]) return true;
  for (let i = n * 4; i < a.length; i++) if (a[i]) return true;
  return false;
}

// Central game state and simulation for the spray studio.
export class App {
  constructor() {
    this.settings = loadSettings(); setFine(this.settings.fine);
    this.tool = 'spray';
    this.dist = 18; this.distTarget = 18; this.distLocked = false; this.distVel = 0;
    this.angle = 0;
    this.tiltDeg = 0; this.tiltDir = -Math.PI / 2; this.tiltAdj = null; this.penTilt = null;
    this.masks = []; this.selMask = null; this.hidden = new Set(); this.locked = new Set();
    this.maskBoxes = new Map();
    this.stencils = new Map();
    for (const s of presetStencils()) this.stencils.set(s.id, s);
    this.loadUserStencils();
    this.curStencil = 'preset-Tähti';
    const belt = load('belt', 1, null);
    this.cans = (belt || DEFAULT_BELT.map(([colorId, line, capId]) => ({ colorId, line, capId }))).map((c) => new Can({ ...c, fill: c.fill ?? 400, shake: c.shake ?? 0.35 }));
    this.cans.forEach((c, k) => { c.spares = this.settings.realism === 'hardcore' ? 1 : Infinity; c.slot = k; });
    this.sel = 0;
    this.samples = []; this.press = null; this.release = null; this.pen = null;
    this.lastEnd = null; this.auto = false;
    this.cursor = { sx: 0, sy: 0, px: 0, py: 0, inside: false };
    this.view = { s: 0.5, ox: 0, oy: 0 };
    this.keys = new Set();
    this.listeners = new Set();
    this.rng = mulberry32(1234);
    this.peels = []; this.ghostT = 0; this.shaking = false; this.unclogT = 0;
    this.resetStats();
    this.gapAvg = 8; // ms between pointer samples; sets the input delay
    this.eng = null;
    this.tuning = { ...TUNING };
    this.emptyWarned = false;
    // roller and brush: own paint pot colour, tool size and how much paint is on it
    this.stickers = []; this.curSticker = null;
    try { this.stickerLib = typeof document !== 'undefined' ? loadLibrary() : []; } catch { this.stickerLib = []; }
    this.wet = load('wet', 1, null) || { roller: { id: 'r18', colorId: 'g7', load: 1 }, brush: { id: 'b25', colorId: 'g0', load: 1 } };
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(what) { for (const fn of this.listeners) fn(what); }
  toast(msg, ms = 2200) { this.emit({ toast: msg, ms }); }

  get can() { return this.cans[this.sel]; }
  get cap() { const c = CAP_BY_ID[this.can.capId] || CAP_BY_ID.universal; return c.dial ? dialCap(this.settings.capDial ?? 3) : c; }
  turnDial(dir) { const n = Math.max(1, Math.min(5, (this.settings.capDial ?? 3) + dir)); this.setSetting('capDial', n); this.ghostT = performance.now(); this.toast(`Säätö-cap: ${n}/5 ${n === 1 ? '(kapein)' : n === 5 ? '(levein)' : ''}`, 1000); this.emit('belt'); }
  get wetTool() { return this.tool === 'roller' || this.tool === 'brush'; }
  // paint state of the active roller / brush: a lesson slot or the free-mode pot
  wetRef(tool = this.tool) {
    const c = this.can;
    if (isWet(c.capId) && WET_BY_ID[c.capId].tool === tool) {
      return { id: c.capId, colorId: c.colorId, get load() { return c.wload ?? 1; }, set load(v) { c.wload = v; }, slot: c };
    }
    const w = this.wet[tool];
    return { get id() { return w.id; }, set id(v) { w.id = v; }, get colorId() { return w.colorId; }, set colorId(v) { w.colorId = v; },
      get load() { return w.load; }, set load(v) { w.load = v; }, pot: w };
  }
  wetName() { const t = WET_BY_ID[this.wetRef().id]; return t ? t.name : ''; }
  saveWet() { save('wet', 1, this.wet); }
  setTool(t) {
    if (this.tool === t) return;
    if (this.press != null) this.endStroke(performance.now());
    this.tool = t;
    // a lesson slot that holds a roller or brush is not a spray can
    if (t === 'spray' && isWet(this.can.capId)) { const k = this.cans.findIndex((c) => !isWet(c.capId)); if (k >= 0) this.sel = k; }
    this.emit('tool'); this.emit('belt');
  }
  dip() {
    if (!this.wetTool) return;
    if (this.career?.dip) return this.career.dip(); // career: paint comes from own emulsion pots
    const r = this.wetRef(); r.load = 1; this.saveWet();
    this.toast(this.tool === 'roller' ? 'Tela kastettu ja rullattu ritilällä' : 'Sivellin kastettu', 1100); this.emit('belt');
  }
  setWetSize(id) {
    const r = this.wetRef(); if (r.slot) { this.toast('Tehtävässä käytetään annettua kokoa'); return; }
    r.id = id; this.saveWet(); this.emit('belt'); this.ghostT = performance.now();
  }
  cycleWet(dir) {
    const list = WET.filter((t) => t.tool === this.tool), i = list.findIndex((t) => t.id === this.wetRef().id);
    this.setWetSize(list[(i + dir + list.length) % list.length].id);
  }
  colorOf(can) { return COLOR_BY_ID[can.colorId] || PALETTE[0]; }
  paintOf(can) { return PAINTS[paintTypeFor(this.colorOf(can), can.line)]; }
  saveBelt() { if (!this.beltLock) save('belt', 1, this.cans.map((c) => c.toJSON())); }
  // lessons bring their own cans; the player's backpack comes back afterwards
  setLessonCans(list) {
    if (!this.beltLock) this.savedBelt = this.cans;
    this.beltLock = true;
    this.cans = list.map((c, k) => Object.assign(new Can({ colorId: c.colorId, line: c.line, capId: c.capId, fill: 400, shake: c.shake ?? 1 }), { spares: Infinity, slot: k }));
    this.sel = 0; this.emit('belt');
  }
  restoreBelt() {
    if (!this.beltLock) return;
    this.beltLock = false; this.cans = this.savedBelt || this.cans; this.savedBelt = null; this.sel = 0; this.emit('belt');
  }
  resetHistory() {
    const { W, H } = this.eng;
    this.history = new TileHistory(W, H, [{ arr: this.eng.rgba, bpp: 4 }, { arr: this.eng.fin, bpp: 1 }, { arr: this.eng.ov, bpp: 4 }, { arr: this.eng.th, bpp: 1 }]);
    this.eng.history = this.history; this.emit('history');
  }
  setSetting(k, v) { this.settings[k] = v; saveSettings(this.settings); this.emit('settings'); }

  // ---- wall ----
  // true: this wall is up. false: another wall was asked for meanwhile and that one is up now.
  async loadWall(id = this.settings.wall, seed = this.settings.wallSeed ?? 7) {
    if (!SURFACE_BY_ID[id]) id = 'buff';
    this.emptyThumb = null;
    this.resetStats();
    const ppc = QUALITY[this.settings.quality].ppc;
    const W = WALL_CM.w * ppc, H = WALL_CM.h * ppc;
    const job = this.wallJob = {}; // the newest request wins: an older wall that is still being built is dropped
    job.done = new Promise((r) => { job.end = r; });
    const spec = { id, W, H, ppc, seed };
    this.emit({ loading: true, spec: isKept(spec) ? null : spec }); // spec: this wall has to be built first (js/ui/wall-look.js)
    let wall = null;
    try { wall = await wallFor(spec); } catch (e) { job.end(); this.emit({ loading: false }); throw e; }
    if (!wall || this.wallJob !== job) {
      this.emit({ loading: false, more: true }); // the newer wall is still on its way
      job.end();
      for (let j = null; j !== this.wallJob;) { j = this.wallJob; await j.done; }
      return false;
    }
    this.wall = wall;
    this.eng = new PaintEngine(wall, { seed: 99, tuning: this.tuning });
    this.history = new TileHistory(W, H, [{ arr: this.eng.rgba, bpp: 4 }, { arr: this.eng.fin, bpp: 1 }, { arr: this.eng.ov, bpp: 4 }, { arr: this.eng.th, bpp: 1 }]);
    this.eng.history = this.history;
    this.masks = []; this.selMask = null; this.maskBoxes = new Map(); this.stickers = [];
    this.settings.wall = id; this.settings.wallSeed = seed; saveSettings(this.settings);
    this.emit({ loading: false, wall: true });
    this.fullRedraw = true;
    job.end(); return true;
  }

  // ---- state for undo ----
  getState() {
    return { masks: JSON.parse(JSON.stringify(this.masks)), cans: this.cans.map((c) => ({ fill: c.fill, shake: c.shake, clogged: c.clogged, colorId: c.colorId, line: c.line, capId: c.capId, wload: c.wload })), wet: JSON.parse(JSON.stringify(this.wet)), stickers: this.stickers.slice(), logN: this.slog.n };
  }
  setState(st) {
    this.masks = st.masks;
    st.cans.forEach((c, k) => this.cans[k] && Object.assign(this.cans[k], c));
    if (st.wet) this.wet = st.wet;
    if (st.stickers) this.stickers = st.stickers;
    if (st.logN != null) { this.slog.n = Math.min(st.logN, this.slog.list.length); this.slog.cur = null; }
    if (this.selMask && !this.masks.find((m) => m.id === this.selMask)) this.selMask = null;
    this.rebuildMasks();
  }
  resetStats() { (this.slog ||= new StrokeLog()).reset(); this.stats = { started: Date.now(), sprayS: 0, ml: 0, cans: 0, colors: new Set(), caps: new Set(), strokes: 0 }; }
  thumb(w = 224, h = 112, q = 0.7) {
    const c = this.viewer && this.viewer.comp; if (!c) return null;
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h);
    try { return t.toDataURL('image/jpeg', q); } catch { return null; }
  }
  // Same picture without blocking a stroke: the wall is copied now (small, fast) and encoded
  // off the main thread; done(url) runs when the JPEG is ready.
  thumbLater(done, w = 224, h = 112, q = 0.7) {
    const c = this.viewer && this.viewer.comp; if (!c) return;
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const x = t.getContext('2d'); x.imageSmoothingQuality = 'medium'; x.drawImage(c, 0, 0, w, h);
    t.toBlob((b) => { if (b) done(URL.createObjectURL(b)); }, 'image/jpeg', q);
  }
  // k = number of steps that should be applied (0 = empty wall)
  jumpHistory(k) {
    if (this.battle) return this.toast('Battlessa ei voi kumota – kuten oikealla seinällä');
    const hs = this.history; if (!hs) return;
    let guard = 400;
    while (hs.undoStack.length > k && guard--) this.undo();
    while (hs.undoStack.length < k && hs.redoStack.length && guard--) this.redo();
  }
  // only the tiles a step swapped are drawn again, with the few pixels the light looks past their edge
  redrawRects(rects) { const eng = this.eng, m = eng.relM || 8; for (const r of rects) eng.markDirty(r.x - m, r.y - m, r.x + r.w - 1 + m, r.y + r.h - 1 + m); }
  undo() {
    if (!this.history) return;
    if (this.battle) return this.toast('Battlessa ei voi kumota – kuten oikealla seinällä');
    const r = this.history.undo(() => this.getState());
    if (!r) return this.toast('Ei kumottavaa');
    this.eng.drips.length = 0; if (this?.eng?.channels) this.eng.channels.length = 0;
    this.setState(r.state); this.redrawRects(r.rects); this.emit('history');
  }
  redo() {
    if (!this.history) return;
    if (this.battle) return;
    const r = this.history.redo(() => this.getState());
    if (!r) return this.toast('Ei tehtävää uudelleen');
    this.eng.drips.length = 0; if (this?.eng?.channels) this.eng.channels.length = 0;
    this.setState(r.state); this.redrawRects(r.rects); this.emit('history');
  }

  // ---- cans & caps ----
  selectCan(k) {
    if (k < 0 || k >= this.cans.length) return;
    this.sel = k; this.emptyWarned = false;
    const c = this.cans[k];
    if (isWet(c.capId)) this.setTool(WET_BY_ID[c.capId].tool);
    else if (this.wetTool) this.setTool('spray');
    this.emit('belt');
  }
  cycleCap(dir) {
    if (this.wetTool) return this.cycleWet(dir);
    if (isWet(this.can.capId)) return;
    let i = CAPS.findIndex((c) => c.id === this.can.capId), g = CAPS.length;
    do i = (i + dir + CAPS.length) % CAPS.length; while (this.career && !this.career.allowCap(CAPS[i].id, true) && --g > 0); // career: owned caps only
    this.can.capId = CAPS[i].id;
    this.saveBelt(); this.emit('belt'); this.ghostT = performance.now();
  }
  setCap(id) { if (this.career && !this.career.allowCap(id)) return; this.can.capId = id; this.saveBelt(); this.emit('belt'); this.ghostT = performance.now(); }
  setColor(colorId) {
    if (this.career?.setColor) return this.career.setColor(colorId); // career: colours come from the backpack
    if (this.wetTool) {
      const r = this.wetRef();
      if (r.slot) { this.toast('Tehtävässä käytetään annettua väriä'); return; }
      if (COLOR_BY_ID[colorId].type !== 'std') { this.toast('Emulsiomaalia on vain tavallisina sävyinä'); return; }
      if (r.colorId !== colorId) { r.colorId = colorId; r.load = 1; this.saveWet(); this.emit('belt'); }
      return;
    }
    const c = this.can;
    if (isWet(c.capId)) return;
    if (c.colorId === colorId) return;
    c.colorId = colorId; c.refill();
    const col = COLOR_BY_ID[colorId];
    if (col.type !== 'std') c.line = col.type; else if (!['matte', 'gloss'].includes(c.line)) c.line = 'matte';
    this.saveBelt(); this.emit('belt');
  }
  setLine(line) { if (this.career?.setLine) return this.career.setLine(line); this.can.line = line; this.saveBelt(); this.emit('belt'); }
  newCan() {
    if (this.career?.newCan) return this.career.newCan(); // career: next can from the backpack, empty is gone
    const c = this.can;
    if (this.settings.realism === 'hardcore') {
      if (!(c.spares > 0)) return this.toast('Ei varapurkkeja tätä väriä. Hardcore-tilassa reppu on ainoa.');
      c.spares--;
    }
    if (c.fill < 40) this.stats.cans++;
    c.refill(); this.emptyWarned = false; this.saveBelt(); this.emit('belt');
    this.toast(`Uusi purkki: ${this.colorOf(c).name}`);
  }
  startUnclog() {
    if (!this.can.clogged) return this.toast('Suutin on puhdas');
    this.unclogT = 1.0; this.toast('Puhdistetaan suutinta ylösalaisin…', 1000);
  }

  // ---- distance ----
  nudgeDist(cm) { if (this.distLocked) return; this.distTarget = Math.min(DIST_MAX, Math.max(DIST_MIN, this.distTarget + cm)); this.ghostT = performance.now(); this.emit('dist'); }
  setDist(cm) { this.distTarget = Math.min(DIST_MAX, Math.max(DIST_MIN, cm)); this.ghostT = performance.now(); this.emit('dist'); }

  // ---- input samples ----
  toPaint(sx, sy) { const v = this.view; return [(sx - v.ox) / v.s, (sy - v.oy) / v.s]; }
  addSample(t, sx, sy, pressure) {
    const [x, y] = this.toPaint(sx, sy);
    if (!this.auto) {
      const last = this.samples[this.samples.length - 1];
      if (last) { const gap = t - last.t; if (gap > 0 && gap < 100) this.gapAvg = this.gapAvg * 0.9 + gap * 0.1; }
      this.samples.push({ t, x, y });
    }
    if (pressure != null) this.pen = pressure;
    if (this.samples.length > 600) this.samples.splice(0, 200);
  }
  posAt(t) {
    const S = this.samples;
    if (!S.length) return null;
    if (t <= S[0].t) return S[0];
    for (let k = S.length - 1; k > 0; k--) {
      if (S[k - 1].t <= t) {
        const a = S[k - 1], b = S[k];
        if (t >= b.t) return b;
        const u = (t - a.t) / (b.t - a.t || 1);
        return { t, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
      }
    }
    return S[S.length - 1];
  }
  beginStroke(t, sx, sy, straight) {
    if (!this.eng || this.demo) return;
    this.emit({ stroke: this.can });
    if (this.wetTool) {
      const r = this.wetRef();
      if (this.settings.realism === 'rento' && r.load < 0.25) r.load = 1;
      if (r.load < 0.02) { this.toast(this.tool === 'roller' ? 'Tela on kuiva – kasta maaliin (D)' : 'Sivellin on kuiva – kasta maaliin (D)'); return; }
      this.history.begin(this.tool === 'roller' ? 'Tela' : 'Sivellin', this.getState());
      this.stats.strokes++; this.emit('history');
      this.slog.begin({ kind: this.tool, cap: r.id, color: r.colorId, fin: 5, masks: this.maskKinds() }, this.eng.dripCount);
      const col = COLOR_BY_ID[r.colorId] || PALETTE[0];
      this.wst = { tool: WET_BY_ID[r.id], rgb: hexToRgb(col.hex), load: r.load, along: this.eng.rng() * 500, ref: r };
      wetBegin(this.eng, this.wst);
      this.slog.extra({ load: r.load, along: this.wst.along, mk: this.slog.maskRef(this.visibleMasks()) }); // timelapse
      this.stats.colors.add(r.colorId);
      const [x, y] = this.toPaint(sx, sy);
      this.auto = false; this.samples = [{ t, x, y }]; this.press = t; this.release = null; this.prevPos = null;
      return;
    }
    this.history.begin('Veto', this.getState());
    this.stats.strokes++;
    this.slog.begin({ kind: 'spray', cap: this.cap.id, color: this.can.colorId, fin: this.paintOf(this.can).finish ?? 0, masks: this.maskKinds(), tilt: this.penTilt ? Math.round(this.penTilt.a * 180 / Math.PI) : this.tiltDeg }, this.eng.dripCount);
    this.slog.extra({ line: this.can.line, dial: this.cap.dialN, ang: this.angle, tdir: this.penTilt ? this.penTilt.dir : this.tiltDir, shake: Math.round(this.can.shake * 100) / 100, re: this.settings.realism, mk: this.slog.maskRef(this.visibleMasks()) }); // timelapse
    this.emit('history');
    this.eng.setContext(this.paintOf(this.can), this.settings.realism);
    const [x, y] = this.toPaint(sx, sy);
    if (straight && this.lastEnd) {
      // helper: straight pass at steady hand speed, hand noise kept
      const a = this.lastEnd, len = Math.hypot(x - a.x, y - a.y), speed = 28 * this.eng.ppc; // px/s
      const dur = Math.max(80, len / speed * 1000);
      this.samples = []; this.auto = true;
      const steps = Math.max(2, Math.ceil(dur / 8));
      for (let k = 0; k <= steps; k++) {
        const u = k / steps, n = (this.rng() - 0.5) * 0.15 * this.eng.ppc;
        this.samples.push({ t: t + u * dur, x: a.x + (x - a.x) * u + n, y: a.y + (y - a.y) * u + n });
      }
      this.press = t; this.release = t + dur;
    } else {
      this.auto = false; this.samples = [{ t, x, y }]; this.press = t; this.release = null;
    }
    this.prevPos = null;
  }
  endStroke(t) {
    if (this.press == null) return;
    if (!this.auto) this.release = t;
    const p = this.samples[this.samples.length - 1];
    // hold the can where it was let go: the sim runs a little behind, and moves after the release must not paint
    if (!this.auto && p && p.t < t) this.samples.push({ t, x: p.x, y: p.y });
    if (p) this.lastEnd = { x: p.x, y: p.y };
  }
  get spraying() { return this.press != null && (this.release == null || performance.now() < this.release); }

  // ---- simulation tick (fixed dt) ----
  tick(dt, t) {
    const eng = this.eng; if (!eng || this.hold) return; // hold: the wall is being prepared in slices (lessons/runner.js)
    eng.now += dt;
    if (eng.drying) eng.drying.step(this.gpu && this.gpu.on ? 400 : 24); // [kiilto] fresh paint dries: marks a few tiles dirty, nothing when all is dry
    if (this.battle) this.battle.tick(dt);
    if (this.demo) {
      const sp = typeof this.demoSpeed === 'function' ? this.demoSpeed(this.demo) : (this.demoSpeed || 1);
      if (!this.demo.step(dt * sp)) { this.demo = null; this.demoFF = false; this.emit('demoEnd'); }
      eng.stepDrips(dt);
      return;
    }
    // distance: keys W/S move the hand, wheel sets a target
    if (!this.distLocked) {
      if (this.keys.has('KeyW')) this.distTarget = Math.max(DIST_MIN, this.distTarget - 30 * dt);
      if (this.keys.has('KeyS')) this.distTarget = Math.min(DIST_MAX, this.distTarget + 30 * dt);
    }
    if (this.pen != null && this.settings.penMode === 'dist' && this.press != null) this.distTarget = 40 - 37 * this.pen;
    this.dist += (this.distTarget - this.dist) * Math.min(1, dt / 0.05);
    const can = this.can;
    if (this.keys.has('KeyR')) { can.shakeTick(dt); this.shaking = true; } else this.shaking = false;
    if (this.unclogT > 0) {
      this.unclogT -= dt;
      if (this.unclogT <= 0) { can.unclog(); if (this.settings.realism !== 'rento') can.fill = Math.max(0, can.fill - 2); this.toast('Suutin puhdistettu'); this.emit('belt'); }
    }
    // simulate slightly behind real time so every tick has input on both sides
    const lag = this.auto ? 0 : Math.min(45, Math.max(6, this.gapAvg * 1.6));
    t -= lag;
    if (this.wst) return this.wetTick(dt, t);
    const active = this.press != null && t >= this.press && (this.release == null || t < this.release);
    const paint = this.paintOf(can), cap = this.cap;
    for (const c of this.cans) if (c !== can) c.tick(dt, this.rng, { paint, cap, realism: this.settings.realism, spraying: false });
    const spraying = active && this.unclogT <= 0;
    const before = can.fill;
    const f = can.tick(dt, this.rng, { paint, cap, realism: this.settings.realism, tempC: this.settings.tempC, spraying });
    if (spraying) {
      const st = this.stats; st.sprayS += dt; st.ml += Math.max(0, before - can.fill) || (this.settings.realism === 'rento' ? f.flow * 3.2 * dt : 0);
      st.colors.add(can.colorId); st.caps.add(cap.id);
      const p = this.posAt(t);
      if (p) {
        const prev = this.prevPos || p;
        let flow = f.flow;
        if (this.pen != null && this.settings.penMode === 'flow') flow *= 0.25 + this.pen * 1.0;
        if (f.gas && !this.emptyWarned) { this.emptyWarned = true; this.emit({ toast: 'Purkki tyhjä – pelkkää kaasua. N ottaa uuden purkin.', ms: 3000 }); }
        const ppc = eng.ppc; this.slog.point(p.x / ppc, p.y / ppc, eng.now, this.dist, flow, f.spit);
        if (f.spit) this.slog.spit(dt);
        if (flow > 0 || f.spit) {
          eng.sprayTick({ x0: prev.x, y0: prev.y, x1: p.x, y1: p.y, dt, dist: this.dist, cap, angle: this.angle, flow, spit: f.spit, tilt: this.penTilt ? this.penTilt.a : this.tiltDeg * Math.PI / 180, tiltDir: this.penTilt ? this.penTilt.dir : this.tiltDir, rgb: hexToRgb(this.colorOf(can).hex), paint, shake: can.shake });
        }
        this.prevPos = p;
      }
    } else if (this.release != null && t >= this.release) {
      this.press = null; this.release = null; this.prevPos = null; this.auto = false; this.saveBelt(); this.slog.end();
    }
    eng.stepDrips(dt);
  }

  wetTick(dt, t) {
    const eng = this.eng, st = this.wst;
    const active = this.press != null && t >= this.press && (this.release == null || t < this.release);
    if (active) {
      const p = this.posAt(t);
      if (p) {
        const prev = this.prevPos || p;
        st.pen = this.pen != null && this.settings.penMode === 'flow' ? this.pen : null;
        const before = st.load;
        wetSeg(eng, st, prev.x, prev.y, p.x, p.y, dt, this.settings.realism);
        this.slog.point(p.x / eng.ppc, p.y / eng.ppc, eng.now, 0);
        st.ref.load = st.load;
        this.stats.sprayS += dt;
        if (before > 0.02 && st.load <= 0.02) this.toast(st.tool.tool === 'roller' ? 'Telasta loppui maali – kasta (D)' : 'Siveltimestä loppui maali – kasta (D)', 1800);
        this.prevPos = p;
      }
    } else if (this.release != null && t >= this.release) {
      this.press = null; this.release = null; this.prevPos = null; this.auto = false; this.lastWet = { ax2: st.ax2 }; this.wst = null; this.slog.end();
      this.saveWet(); this.emit('belt');
    }
    eng.stepDrips(dt);
  }

  // ---- stickers ----
  slapSticker(px, py) {
    const st = this.curSticker; if (!st || !this.eng) return;
    this.history.begin('Tarra', this.getState());
    const rot = (this.ghostRot || 0) + (this.rng() - 0.5) * 0.14;
    const rec = slap(this.eng, st, px, py, rot);
    this.slog.begin({ kind: 'sticker', x: px / this.eng.ppc, y: py / this.eng.ppc }, this.eng.dripCount); this.slog.extra({ def: st, rot }); this.slog.end();
    if (rec) { this.stickers.push(rec); this.stats.strokes++; }
    this.emit('history');
  }
  pastePoster(px, py) {
    const p = this.pasteSrc; if (!p || !this.eng) return;
    this.history.begin('Wheat paste', this.getState());
    const rot = (this.ghostRot || 0) + (this.rng() - 0.5) * 0.03;
    this.slog.begin({ kind: 'paste', x: px / this.eng.ppc, y: py / this.eng.ppc, wCm: p.wCm, hCm: p.hCm, src: p.srcId || null }, this.eng.dripCount); this.slog.extra({ po: { ...p, rot } }); this.slog.end();
    const ok = pasteOnWall(this.eng, p.src, { ...p, px, py, rot, rng: this.rng });
    if (ok) this.stats.strokes++;
    this.emit('history');
  }
  stickerAt(px, py) { for (let k = this.stickers.length - 1; k >= 0; k--) if (hitSticker(this.stickers[k], px, py)) return this.stickers[k]; return null; }
  peelStickerAt(px, py) {
    const rec = this.stickerAt(px, py); if (!rec) return false;
    this.history.begin('Irrota tarra', this.getState());
    peelSticker(this.eng, rec, this.rng);
    this.stickers = this.stickers.filter((r) => r !== rec);
    this.emit('history'); this.toast('Tarra irrotettu', 900);
    return true;
  }

  // ---- masks ----
  visibleMasks() { return this.masks.filter((m) => !this.hidden.has(m.id)); }
  maskKinds() { const v = this.masks.filter((m) => !this.hidden.has(m.id)).map((m) => m.type || m.kind || 'mask'); return v.length ? [...new Set(v)] : null; }
  // quiet = during a drag: no panel refresh (the drag's end emits 'masks').
  // full = also wipe masks written straight into the buffer (lesson demo tape).
  rebuildMasks(quiet = false, full = false) {
    if (!this.eng) return;
    if (full) this.maskRaster = null;
    const visible = this.masks.filter((m) => !this.hidden.has(m.id));
    let prev = this.maskRaster && this.maskRaster.eng === this.eng ? this.maskRaster : null;
    if (!prev && !maskUsed(this.eng.mask)) prev = { eng: this.eng, boxes: new Map() }; // nothing to wipe: the first undo need not redraw the whole wall
    const { boxes, region } = rasterizeMasks(this.eng, visible, this.stencils, prev);
    this.maskBoxes = boxes; this.maskRaster = { eng: this.eng, boxes };
    if (!region) this.fullRedraw = true;
    else if (region.x1 >= region.x0) this.eng.markDirty(region.x0 - 6, region.y0 - 6, region.x1 + 6, region.y1 + 6);
    if (!quiet) this.emit('masks');
  }
  addMask(m) {
    this.history.begin(m.type === 'tape' ? 'Teippi' : m.type === 'card' ? 'Pahvi' : 'Sapluuna', this.getState());
    m.id = newMaskId(); this.masks.push(m); this.selMask = m.id; this.rebuildMasks();
    return m;
  }
  // 'Revitty reuna' (Shift+C): new cards get a torn edge; a selected card is torn / straightened too
  toggleCardTorn() {
    this.cardTorn = !this.cardTorn;
    const m = this.selMask && this.maskById(this.selMask);
    if (m && m.type === 'card') { this.beginMaskEdit('Revitty reuna'); m.torn = this.cardTorn ? 1 + Math.floor(Math.random() * 999) : 0; this.rebuildMasks(); } else this.emit('masks');
    this.toast(this.cardTorn ? 'Revitty reuna: pahvin reuna on rosoinen kuin pilvi' : 'Suora pahvin reuna');
  }
  maskById(id) { return this.masks.find((m) => m.id === id); }
  beginMaskEdit(label) { this.history.begin(label, this.getState()); }
  maskAt(px, py) {
    for (let k = this.masks.length - 1; k >= 0; k--) {
      const m = this.masks[k];
      if (!this.hidden.has(m.id) && hitMask(m, px, py, this.eng.ppc, this.stencils)) return m;
    }
    return null;
  }
  peel(id, record = true) {
    const m = this.maskById(id); if (!m) return;
    if (record) this.history.begin('Irrota', this.getState());
    const box = this.maskBoxes.get(id);
    this.peels.push({ m: JSON.parse(JSON.stringify(m)), t0: performance.now() });
    const before = box ? this.eng.maskSnapshot(box) : null;
    this.masks = this.masks.filter((x) => x.id !== id);
    if (this.selMask === id) this.selMask = null;
    this.rebuildMasks();
    if (box) { this.eng.edgeLip(box, before); this.eng.clearOverlay(box.x0, box.y0, box.x1, box.y1); }
  }
  peelAll() {
    if (!this.masks.length) return;
    this.history.begin('Irrota kaikki', this.getState());
    for (const m of [...this.masks]) this.peel(m.id, false);
  }
  outline(m) { return maskOutline(m, this.eng.ppc, this.stencils); }

  // ---- stencils ----
  loadUserStencils() {
    const list = load('stencils', 1, []);
    for (const s of list) this.stencils.set(s.id, { ...s, layers: s.layers.map(decodeLayer) });
  }
  saveUserStencils() {
    const list = [...this.stencils.values()].filter((s) => !s.preset).map((s) => ({ id: s.id, name: s.name, wCm: s.wCm, hCm: s.hCm, layers: s.layers.map(encodeLayer) }));
    if (!save('stencils', 1, list)) this.toast('Sapluunan tallennus selaimeen epäonnistui');
  }
  putStencil(s) { forgetStencilRasters(); this.maskRaster = null; this.stencils.set(s.id, s); this.saveUserStencils(); this.rebuildMasks(); this.emit('stencils'); }
  deleteStencil(id) {
    this.stencils.delete(id); this.saveUserStencils();
    if (this.masks.some((m) => m.sid === id)) { this.masks = this.masks.filter((m) => m.sid !== id); this.rebuildMasks(); }
    if (this.curStencil === id) this.curStencil = 'preset-Tähti';
    this.emit('stencils');
  }

  // ---- composite ----
  // areas where fresh paint is still drying (paint px); empty when nothing on the wall changes by itself
  dryingRects() { const d = this.eng && this.eng.drying; return d ? d.rects() : []; }
  compositeDirty(ctx, img) {
    const eng = this.eng;
    syncDrying(eng, this.fullRedraw); // [kiilto] wetness of the areas about to be drawn
    if (this.gpu && this.gpu.on) { const r = this.gpu.compositeDirty(this); if (r !== null) return r; } // [glcomp] WebGL2 compositor (features/glcomp.js); null = it failed, CPU path redraws
    if (this.fullRedraw) {
      this.fullRedraw = false; eng.resetDirty();
      compositeRegion(eng, img.data, 0, 0, eng.W, eng.H);
      ctx.putImageData(img, 0, 0);
      return true;
    }
    const rects = eng.takeDirtyRects();
    if (!rects.length) return false;
    for (const r of rects) { compositeRegion(eng, img.data, r.x, r.y, r.w, r.h); ctx.putImageData(img, 0, 0, r.x, r.y, r.w, r.h); }
    return true;
  }
  exportImage() {
    const eng = this.eng;
    const cv = new OffscreenCanvas(eng.W, eng.H), ctx = cv.getContext('2d');
    const img = ctx.createImageData(eng.W, eng.H);
    compositeRegion(eng, img.data, 0, 0, eng.W, eng.H, { masks: false });
    ctx.putImageData(img, 0, 0);
    return cv.convertToBlob({ type: 'image/png' });
  }
  pickColorAt(px, py) {
    const eng = this.eng; const x = px | 0, y = py | 0;
    if (x < 0 || y < 0 || x >= eng.W || y >= eng.H) return null;
    const o = (y * eng.W + x) * 4;
    if (eng.rgba[o + 3] < 40) return null;
    const r = eng.rgba[o], g = eng.rgba[o + 1], b = eng.rgba[o + 2];
    let best = null, bd = Infinity;
    for (const c of PALETTE) { const [R, G, B] = hexToRgb(c.hex); const d = (R - r) ** 2 * 0.3 + (G - g) ** 2 * 0.59 + (B - b) ** 2 * 0.11; if (d < bd) { bd = d; best = c; } }
    return best;
  }
  sprayRadiusPx() { return capWidth(this.cap, this.dist) / 2 * this.eng.ppc; }
}
