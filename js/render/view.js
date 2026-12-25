import { capWidth } from '../data/caps.js';
import { sprayPattern } from '../paint/pattern.js';
import { mulberry32, makeGauss } from '../shared/random.js';
import { snapMove } from '../tools/snap.js';
import { WET_BY_ID } from '../data/wettools.js';
import { COLOR_BY_ID } from '../data/palette.js';

const TAPE = 'rgba(226,208,158,0.95)', CARD = 'rgba(158,117,72,0.95)', STEN = 'rgba(205,198,182,0.95)';

// The mark one short burst would leave, drawn from the very same pattern the
// engine sprays (cap, distance, tilt, calligraphy angle), in the can's colour.
// Built on a small grid (at most 128 x 128) and scaled up when it is drawn: under 2 ms at any cap and zoom.
// two slots: the player's reticle and the model's virtual hand
const FP_SIZES = [24, 32, 48, 64, 96, 128], FP_MAX = 128 * 128;
const fpGrid = new Float32Array(FP_MAX), fpTmp = new Float32Array(FP_MAX), fpSm = [0, 0, 1, 0], fpOpt = { tilt: 0, tiltDir: 0, angle: 0, scale: 1 };
const fpSlots = [0, 1].map(() => ({ cap: null, d: -1, tilt: 0, dir: 0, ang: 0, hex: '', cv: null, img: null, N: 0, cm: 1, shape: null }));
// sliding box blur, one direction at a time (the same result as a square window)
function boxBlur(src, dst, N, rad, step, line) {
  for (let l = 0; l < N; l++) {
    const o = l * line; let a = 0;
    for (let i = 0; i < rad; i++) a += src[o + i * step];
    for (let i = 0; i < N; i++) {
      if (i + rad < N) a += src[o + (i + rad) * step];
      if (i - rad > 0) a -= src[o + (i - rad - 1) * step];
      dst[o + i * step] = a;
    }
  }
}
function footprint(cap, dist, tilt, tiltDir, angle, pxPerCm, hex, slot = 0) {
  const f = fpSlots[slot], W = capWidth(cap, dist);
  const d = Math.round(dist * 2) / 2, ti = Math.round(tilt * 50), di = tilt > 0.01 ? Math.round(tiltDir * 40) : 0, an = Math.round(angle * 100);
  // px the mark needs on screen; the next size up is enough, more only costs time
  const need = W * pxPerCm * 3.2 + 8; let N = 128;
  for (let i = 0; i < FP_SIZES.length; i++) if (FP_SIZES[i] >= need) { N = FP_SIZES[i]; break; }
  f.k = W / capWidth(cap, d); // between two half centimetres the picture is only stretched
  if (f.cap === cap && f.d === d && f.tilt === ti && f.dir === di && f.ang === an && f.hex === hex && f.N === N) return f;
  fpOpt.tilt = ti / 50; fpOpt.tiltDir = di / 40; fpOpt.angle = an / 100;
  const half = N / 2, gs = fpOpt.scale = (half - 4) / (capWidth(cap, d) / 2 * 3.2);
  const pat = sprayPattern(cap, d, fpOpt), n2 = N * N, rng = mulberry32(7), gauss = makeGauss(rng), sm = fpSm;
  fpGrid.fill(0, 0, n2);
  for (let k = 0; k < 5000; k++) {
    pat.sample(rng, gauss, sm);
    const x = Math.round(sm[0] + half), y = Math.round(sm[1] + half);
    if (x >= 0 && y >= 0 && x < N && y < N) fpGrid[y * N + x] += sm[2];
  }
  // light blur so the density reads as a shape, then map to opacity
  const rad = Math.max(1, Math.round(N / 70));
  boxBlur(fpGrid, fpTmp, N, rad, 1, N); boxBlur(fpTmp, fpGrid, N, rad, N, 1);
  let mx = 0; for (let i = 0; i < n2; i++) if (fpGrid[i] > mx) mx = fpGrid[i];
  if (!f.cv) f.cv = document.createElement('canvas');
  const g = f.cv.getContext('2d');
  if (f.cv.width !== N || !f.img || f.img.width !== N) { f.cv.width = f.cv.height = N; f.img = g.createImageData(N, N); }
  const r = parseInt(hex.slice(1, 3), 16), gg = parseInt(hex.slice(3, 5), 16), bb = parseInt(hex.slice(5, 7), 16), px = f.img.data, q = -3.2 / (mx || 1);
  for (let i = 0, o = 0; i < n2; i++, o += 4) { const v = fpGrid[i]; px[o] = r; px[o + 1] = gg; px[o + 2] = bb; px[o + 3] = v > 0 ? (1 - Math.exp(v * q)) * 200 : 0; }
  g.putImageData(f.img, 0, 0);
  f.cap = cap; f.d = d; f.tilt = ti; f.dir = di; f.ang = an; f.hex = hex; f.N = N; f.cm = half / gs; f.shape = pat.shape;
  return f;
}
const stampFootprint = (ctx, f, x, y, pxPerCm) => { const h = f.cm * f.k * pxPerCm; ctx.imageSmoothingEnabled = true; ctx.drawImage(f.cv, x - h, y - h, h * 2, h * 2); };

// screens that hide the whole wall: nothing is drawn under them (app.overlay ids, see also covered())
const COVERS = new Set(['menu', 'gallery', 'spots', 'learn', 'achv', 'bbook']);
const NW = 28, NR = 26, NG = 6; // compared fields: numbers and references of the top layer, references of the guides
const EDGE = 78, BLEED = 46;    // the wall's drop shadow: how far it reaches outside and under the wall's edge (device px)

// Close up the wall's own pixels are bigger than the screen's: the picture is scaled smoothly and gets the fine
// tooth a real wall and dry paint have under a macro lens. A repeating tile fixed to the wall, GPT texels to a wall
// pixel: tiny bumps lit from the upper left, as faint light and dark dots, so it works on any colour.
const GN = 384, GPT = 4, GRAIN0 = 1.6, GRAIN1 = 5; // the tooth fades in between these two zooms
function grainTile() {
  const c = document.createElement('canvas'); c.width = c.height = GN;
  const g = c.getContext('2d'), img = g.createImageData(GN, GN), px = img.data, rng = mulberry32(41), h = new Float32Array(GN * GN);
  // smooth random bumps in two sizes, wrapped at the edges
  for (const [cell, amp] of [[6, 1], [3, 0.8]]) {
    const n = GN / cell, L = new Float32Array(n * n); for (let i = 0; i < L.length; i++) L[i] = rng() - 0.5;
    for (let y = 0; y < GN; y++) {
      const v = y / cell, y0 = v | 0, y1 = (y0 + 1) % n; let fy = v - y0; fy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < GN; x++) {
        const u = x / cell, x0 = u | 0, x1 = (x0 + 1) % n; let fx = u - x0; fx = fx * fx * (3 - 2 * fx);
        const a = L[y0 * n + x0], b = L[y0 * n + x1], q = L[y1 * n + x0], w = L[y1 * n + x1];
        h[y * GN + x] += amp * (a + (b - a) * fx + (q - a + (a - b - q + w) * fx) * fy);
      }
    }
  }
  for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) {
    const up = ((y + GN - 1) % GN) * GN, q = (h[y * GN + x] * 2 - h[up + x] * 1.3 - h[y * GN + (x + GN - 1) % GN] * 0.7) * 0.72 + (rng() - 0.5) * 0.34, o = (y * GN + x) * 4;
    px[o] = px[o + 1] = px[o + 2] = q > 0 ? 255 : 0; px[o + 3] = Math.min(1, Math.abs(q)) * (q > 0 ? 92 : 100);
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Draws the composited wall, mask handles, previews and the spray HUD on three canvases:
//  - #view, the wall layer: wall, shadow, feature pictures on the wall (extDraw) and lesson guides
//  - #viewTop, the top layer: mask handles, snap marks, peels, battle and jam marks, virtual hands (hidden while empty)
//  - #viewAim, a small one that follows the cursor: the spray reticle and its gauge, so aiming never costs a full screen
// A layer is drawn only when something on it changed. Paint, the zoom, the lesson, the cursor and the tools are noticed
// by themselves; anything else that changes the picture calls view.invalidate(). As a safety net the wall is
// drawn at least once a second and the top layer twice.
export class View {
  constructor(app, canvas, mini) {
    this.app = app; this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.top = document.createElement('canvas'); this.top.id = 'viewTop'; this.top.setAttribute('aria-hidden', 'true');
    this.top.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    canvas.after(this.top); this.octx = this.top.getContext('2d');
    this.aim = document.createElement('canvas'); this.aim.id = 'viewAim'; this.aim.setAttribute('aria-hidden', 'true');
    this.aim.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;visibility:hidden';
    this.top.after(this.aim); this.actx = this.aim.getContext('2d'); this.aimOn = false; this.topInk = true; this.aimX = this.aimY = -1;
    this.mini = mini; this.mctx = mini.getContext('2d');
    this._comp = null; this.cctx = null; this.img = null;
    this.cssW = 1; this.cssH = 1; this.k = 1;
    this.wallAll = this.topAll = this.miniDirty = true; // what has to be drawn again
    this.rects = new Int32Array(8 * 4); this.nRects = 0;  // changed parts of the wall layer (device px: x0 y0 x1 y1)
    this.goal = { on: false, s: 1, ox: 0, oy: 0, s0: 0, ox0: 0, oy0: 0, t: 0 }; // where a zoom is gliding to
    this.moving = this.lateGuides = false; this.moveT = this.moveT0 = this.scaleT = 0; this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.at = { s: 0, ox: 0, oy: 0, comp: null };        // the zoom the wall layer was drawn with
    this.N = new Float64Array(NW); this.N0 = new Float64Array(NW); this.R = new Array(NR).fill(null); this.R0 = new Array(NR).fill(null);
    this.G = new Array(NG).fill(null); this.G0 = new Array(NG).fill(null);
    this.wallT = this.topT = this.miniT = this.flushT = this.lastT = this.hotT = this.stirT = 0;
    this.battle0 = null; this.wasCovered = false; this.beat = true; // beat: the safety redraws (the stale test turns them off)
    this.stats = { wall: 0, part: 0, over: 0 };          // drawn frames, for the measuring tools
    this.dialogs = document.getElementsByTagName('dialog'); this.ends = document.getElementsByClassName('ura-end');
    this.watch();
  }
  // everything may have changed: draw both layers on the next frame
  invalidate() { this.wallAll = this.topAll = true; }
  watch() {
    const app = this.app;
    app.on((w) => {
      if (typeof w === 'string') { this.topAll = true; if (w !== 'history' && w !== 'belt' && w !== 'dist' && w !== 'zoom') this.wallAll = true; }
      else if (w && ('wall' in w || 'loading' in w)) this.invalidate();
    });
    // a click or a slider anywhere may switch something on the wall on or off, also a little later
    const ui = (e) => { this.topAll = true; this.hotT = performance.now() + 250; if (e.target !== this.cv && !/^(key|pointer)/.test(e.type)) this.wallAll = true; };
    for (const t of ['click', 'input', 'change', 'close', 'keydown', 'keyup', 'pointerdown', 'pointerup']) window.addEventListener(t, ui, true);
    for (const t of ['wheel', 'pointercancel', 'blur', 'focus']) window.addEventListener(t, () => { this.topAll = true; }, { capture: true, passive: true });
    this.cv.addEventListener('pointerdown', () => this.land(), true);
    this.cv.addEventListener('pointermove', () => { this.topAll = true; }, { passive: true });
    document.addEventListener('visibilitychange', () => this.invalidate());
    document.fonts?.addEventListener?.('loadingdone', () => { this.lcache = null; this.invalidate(); });
  }
  // The composited wall. Reading it always gives the picture of right now, also while the view
  // itself draws nothing (menu on top), so thumbnails and previews are never old.
  get comp() { this.flush(); return this._comp; }
  set comp(c) { this._comp = c; }
  setupWall() {
    const { W, H } = this.app.eng;
    this._comp = document.createElement('canvas'); this._comp.width = W; this._comp.height = H;
    this.cctx = this._comp.getContext('2d');
    this.img = this.cctx.createImageData(W, H);
    this.invalidate(); this.miniDirty = true;
    if (!this.grain) (window.requestIdleCallback || setTimeout)(() => { this.grain ||= this.makeGrain(); });
    this.fit();
  }
  resize() {
    const r = this.cv.parentElement.getBoundingClientRect();
    this.cssW = Math.max(1, r.width); this.cssH = Math.max(1, r.height);
    this.dpr = window.devicePixelRatio || 1;
    const k = this.dpr * this.app.settings.renderScale;
    this.k = k;
    const w = Math.round(this.cssW * k), h = Math.round(this.cssH * k);
    for (const c of [this.cv, this.top]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } // setting the size also wipes the canvas
    this.aimX = this.aimY = -1;
    this.invalidate();
  }
  fitScale() { const { W, H } = this.app.eng; return Math.min((this.cssW - 40) / W, (this.cssH - 40) / H); }
  // the whole wall; ease = glide there (buttons and keys), otherwise at once
  fit(ease = false) {
    if (!this.app.eng) return;
    const { W, H } = this.app.eng, s = this.fitScale();
    this.moveTo(s, (this.cssW - W * s) / 2, (this.cssH - H * s) / 2, ease);
  }
  // frame a wall rectangle (cm); leaves room for the lesson card on the left
  fitRect(r) {
    const app = this.app, ppc = app.eng.ppc, v = app.view;
    const left = app.lesson ? 340 : 0;
    const aw = this.cssW - left - 60, ah = this.cssH - 60;
    v.s = Math.max(0.1, Math.min(aw / (r.w * ppc), ah / (r.h * ppc)));
    v.ox = left + (aw + 60) / 2 - (r.x + r.w / 2) * ppc * v.s;
    v.oy = this.cssH / 2 - (r.y + r.h / 2) * ppc * v.s;
    this.app.emit('zoom');
  }
  // Zoom to a scale so that the wall under (cx, cy) stays there. Glides for about 120 ms unless `now` is true.
  zoomTo(s, cx = this.cssW / 2, cy = this.cssH / 2, now = false) {
    const v = this.app.view;
    const min = Math.min(0.25, this.fitScale() * 0.8), max = 8;
    s = Math.min(max, Math.max(min, s));
    this.moveTo(s, cx - (cx - v.ox) / v.s * s, cy - (cy - v.oy) / v.s * s, !now, true);
  }
  // wheel and +/-: quick turns add up on the zoom we are heading for, so no notch is lost
  zoomBy(f, cx, cy) { this.zoomTo((this.gliding() ? this.goal.s : this.app.view.s) * f, cx, cy); }
  // put this wall point (paint px) in the middle of the screen
  panTo(px, py) { const s = this.gliding() ? this.goal.s : this.app.view.s; this.moveTo(s, this.cssW / 2 - px * s, this.cssH / 2 - py * s, true, true); }
  clampPan(v = this.app.view) {
    const { W, H } = this.app.eng;
    const m = 120;
    v.ox = Math.min(this.cssW - m, Math.max(m - W * v.s, v.ox));
    v.oy = Math.min(this.cssH - m, Math.max(m - H * v.s, v.oy));
  }
  moveTo(s, ox, oy, ease, clamp = false) {
    const g = this.goal, v = this.app.view, was = this.gliding();
    g.s = s; g.ox = ox; g.oy = oy; if (clamp) this.clampPan(g);
    if (ease && this.smooth()) {
      if (!was) { g.on = true; g.t = performance.now() - 8; g.s0 = v.s; g.ox0 = v.ox; g.oy0 = v.oy; }
      return;
    }
    g.on = false; v.s = g.s; v.ox = g.ox; v.oy = g.oy; this.app.emit('zoom');
  }
  // gliding takes frames: not when the player wants less motion or has set a low frame rate
  smooth() { const cap = this.app.settings.fpsCap; return !this.still.matches && !(cap && cap <= 30) && !this.covered(); }
  // still on the way, and nobody else (a new wall, a lesson, a drag) has moved the wall since
  gliding() { const g = this.goal, v = this.app.view; if (g.on && (v.s !== g.s0 || v.ox !== g.ox0 || v.oy !== g.oy0)) g.on = false; return g.on; }
  // one step of the glide: the scale eases, the place follows it in a straight line, so the point under the cursor stands still
  glide(now) {
    if (!this.gliding()) return;
    const g = this.goal, v = this.app.view, a = 1 - Math.exp(-Math.max(1, Math.min(60, now - g.t)) / 32); g.t = now;
    const s = v.s * Math.pow(g.s / v.s, a), u = g.s === v.s ? a : (s - v.s) / (g.s - v.s);
    const ox = v.ox + (g.ox - v.ox) * u, oy = v.oy + (g.oy - v.oy) * u;
    if (Math.abs(g.s / s - 1) < 0.0015 && Math.abs(g.ox - ox) < 0.4 && Math.abs(g.oy - oy) < 0.4) return this.land();
    const pct = Math.round(v.s * 100); g.s0 = v.s = s; g.ox0 = v.ox = ox; g.oy0 = v.oy = oy;
    if (Math.round(s * 100) !== pct) this.app.emit('zoom');
  }
  // be there now: a stroke never starts on a moving wall
  land() { if (!this.gliding()) return; const g = this.goal, v = this.app.view; g.on = false; v.s = g.s; v.ox = g.ox; v.oy = g.oy; this.app.emit('zoom'); }

  // Is the whole wall hidden behind a screen? Then there is nothing to draw.
  covered() {
    const app = this.app;
    if (document.hidden || COVERS.has(app.overlay) || app.ura?.hub?.visible) return true;
    for (let i = 0; i < this.ends.length; i++) if (this.ends[i].open) return true;
    return false;
  }
  modal() { const D = this.dialogs; for (let i = 0; i < D.length; i++) if (D[i].open) return true; return false; }

  // paint that changed since the last call goes to the wall picture; remembers which part of the screen that is
  flush() {
    const app = this.app, eng = app.eng;
    if (this.flushing || !eng || !this._comp || this.img.width !== eng.W || this.img.height !== eng.H) return;
    if (!app.fullRedraw && eng.dx1 < 0 && !(app.gpu && app.gpu.on)) return;
    this.flushing = true; eng.lastRects = null;
    try {
      if (!app.compositeDirty(this.cctx, this.img)) return;
    } finally { this.flushing = false; }
    this.miniDirty = true; if (app.selMask) this.topAll = true;
    const L = eng.lastRects; if (!L) { this.wallAll = true; return; }
    for (let i = 0; i < L.length && !this.wallAll; i++) this.addRect(L[i]);
  }
  // a changed wall rectangle, as whole device px on screen; near ones are drawn as one
  addRect(r) {
    const v = this.app.view, k = this.k, m = 2 + 2 * v.s, R = this.rects;
    if (v.s !== this.at.s || v.ox !== this.at.ox || v.oy !== this.at.oy) { this.wallAll = true; return; }
    let x0 = Math.max(0, Math.floor((v.ox + r.x * v.s - m) * k)), y0 = Math.max(0, Math.floor((v.oy + r.y * v.s - m) * k));
    let x1 = Math.min(this.cv.width, Math.ceil((v.ox + (r.x + r.w) * v.s + m) * k)), y1 = Math.min(this.cv.height, Math.ceil((v.oy + (r.y + r.h) * v.s + m) * k));
    if (x1 <= x0 || y1 <= y0) return;
    for (let i = 0; i < this.nRects; i++) {
      const o = i * 4, a0 = Math.min(x0, R[o]), b0 = Math.min(y0, R[o + 1]), a1 = Math.max(x1, R[o + 2]), b1 = Math.max(y1, R[o + 3]);
      const both = (x1 - x0) * (y1 - y0) + (R[o + 2] - R[o]) * (R[o + 3] - R[o + 1]);
      if (this.nRects < 8 && (a1 - a0) * (b1 - b0) > both * 1.25) continue;
      // join, take the old one out and look again: the joined one may touch others
      x0 = a0; y0 = b0; x1 = a1; y1 = b1; this.nRects--;
      const l = this.nRects * 4; R[o] = R[l]; R[o + 1] = R[l + 1]; R[o + 2] = R[l + 2]; R[o + 3] = R[l + 3]; i = -1;
    }
    const o = this.nRects++ * 4; R[o] = x0; R[o + 1] = y0; R[o + 2] = x1; R[o + 3] = y1;
  }

  // has anything the layers show changed? Compared field by field, so nothing has to tell and nothing is allocated
  look(now) {
    const app = this.app, c = app.cursor, L = app.lesson, can = app.can, N = this.N, R = this.R, G = this.G, wt = app.wetTool, d = app.demo;
    N[0] = c.sx; N[1] = c.sy; N[2] = c.inside ? 1 : 0; N[3] = app.dist; N[4] = app.angle; N[5] = app.tiltDeg; N[6] = app.tiltDir;
    N[7] = app.penTilt ? app.penTilt.a : -1; N[8] = app.penTilt ? app.penTilt.dir : 0; N[9] = app.sel; N[10] = app.distLocked ? 1 : 0; N[11] = app.press != null ? 1 : 0;
    N[12] = app.ghostRot || 0; N[13] = app.ghostScale || 1; N[14] = app.tapeW || 5; N[15] = app.masks.length; N[16] = app.settings.capDial ?? 3;
    N[17] = wt ? (app.wet[app.tool]?.load ?? 1) : 0; N[18] = wt ? (can.wload ?? 1) : 0; N[19] = app.peels.length; N[20] = this.extDraw ? this.extDraw.length : 0;
    N[21] = app.demoFF ? 1 : 0; N[22] = this.cssW; N[23] = this.cssH;
    R[0] = app.tool; R[1] = can.colorId; R[2] = can.capId; R[3] = app.selMask; R[4] = app.hoverMask; R[5] = app.drag; R[6] = app.snapHit; R[7] = app.curStencil;
    R[8] = app.curSticker; R[9] = app.pasteSrc; R[10] = app.battle; R[11] = app.jam; R[12] = d; R[13] = this.warn(can); R[14] = wt ? app.wet[app.tool]?.id : null;
    R[15] = wt ? app.wet[app.tool]?.colorId : null; R[16] = app.eng; R[17] = L; R[18] = app.lastWet; R[19] = app.wst; R[20] = this.drawBattle;
    let ch = false;
    for (let i = 0; i < NW; i++) if (N[i] !== this.N0[i]) { this.N0[i] = N[i]; ch = true; }
    for (let i = 0; i < NR; i++) if (R[i] !== this.R0[i]) { this.R0[i] = R[i]; ch = true; }
    if (ch) this.topAll = true;
    // things that move by themselves
    else if (d || app.battle || app.jam || app.drag || app.wst || app.peels.length || now - app.ghostT < 750 || now < this.hotT || this.drawBattle !== this.battle0) this.topAll = true;
    G[0] = L; G[1] = L && L.view; G[2] = L ? L.phase : null; G[3] = L && L.ghost ? L.p?.images?.[L.phase] : null; G[4] = !!(L && L.guides && !d); G[5] = app.eng;
    for (let i = 0; i < NG; i++) if (G[i] !== this.G0[i]) { this.G0[i] = G[i]; this.wallAll = true; }
  }

  draw(now) {
    const app = this.app;
    if (!app.eng || !this._comp) return;
    if (!this.battle0) this.battle0 = this.drawBattle; // as the features left it: a later replacement is a mode with its own hands
    if (this.covered()) {
      // only the wall picture is kept fresh, now and then, so coming back is instant
      this.wasCovered = true; this.nRects = 0;
      if (now - this.flushT > 400) { this.flushT = now; this.flush(); }
      return;
    }
    if (this.wasCovered) { this.wasCovered = false; this.invalidate(); }
    else if (now - this.lastT < 95 && now >= this.lastT && this.modal()) return; // dimmed behind a dialog: ten pictures a second are plenty
    this.lastT = now;
    if ((window.devicePixelRatio || 1) !== this.dpr) this.resize(); // moved to another screen
    const v = app.view, at = this.at;
    this.glide(now);
    this.flush();
    if (v.s !== at.s || v.ox !== at.ox || v.oy !== at.oy || this._comp !== at.comp) {
      if (v.s !== at.s) this.scaleT = now;
      at.s = v.s; at.ox = v.ox; at.oy = v.oy; at.comp = this._comp;
      this.invalidate(); this.miniDirty = true; if (!this.moving) { this.moving = true; this.moveT0 = now; } this.moveT = now;
      const c = app.cursor; if (c.inside) { c.px = (c.sx - v.ox) / v.s; c.py = (c.sy - v.oy) / v.s; } // the wall moved under a still cursor
    } else if (this.moving && now - this.moveT > 80) { this.moving = false; if (this.lateGuides || v.s > GRAIN0) this.wallAll = true; this.lateGuides = false; } // standing still again
    this.look(now);
    if (this.wallAll || this.nRects || this.topAll) this.stirT = now;
    const beat = !this.beat ? Infinity : now - this.stirT > 4000 ? 2000 : 500; // the safety redraws are rarer when nothing has happened for a while
    if (this.wallAll || Math.abs(now - this.wallT) > beat * 2) {
      this.wallAll = false; this.nRects = 0; this.wallT = now; this.stats.wall++;
      this.drawWall(now, 0, 0, this.cv.width, this.cv.height);
    } else if (this.nRects) {
      const R = this.rects; this.stats.part++;
      for (let i = 0; i < this.nRects; i++) this.drawWall(now, R[i * 4], R[i * 4 + 1], R[i * 4 + 2], R[i * 4 + 3]);
      this.nRects = 0;
    }
    if (this.topAll || Math.abs(now - this.topT) > beat) { this.topAll = false; this.topT = now; this.stats.over++; this.drawTop(now); }
    if (this.miniDirty && Math.abs(now - this.miniT) > 90) { this.miniDirty = false; this.miniT = now; this.drawMini(); }
  }

  // the wall layer, or one rectangle of it (device px)
  drawWall(now, x0, y0, x1, y1) {
    const app = this.app, ctx = this.ctx, v = app.view, k = this.k, { W, H } = app.eng;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (x0 > 0 || y0 > 0 || x1 < this.cv.width || y1 < this.cv.height) { ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); }
    ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
    this.drawShadow(ctx, v.ox * k, v.oy * k, (v.ox + W * v.s) * k, (v.oy + H * v.s) * k, x0, y0, x1, y1);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    // only the part of the wall that is on screen, in whole wall pixels: at high zoom the whole wall is tens of thousands of px wide
    const vw = this.cssW, vh = this.cssH;
    const sx0 = Math.max(0, Math.floor((Math.max(v.ox, 0) - v.ox) / v.s)), sy0 = Math.max(0, Math.floor((Math.max(v.oy, 0) - v.oy) / v.s));
    const sx1 = Math.min(W, Math.ceil((Math.min(v.ox + W * v.s, vw) - v.ox) / v.s) + 1), sy1 = Math.min(H, Math.ceil((Math.min(v.oy + H * v.s, vh) - v.oy) / v.s) + 1);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = v.s < 1 || (app.gpu && app.gpu.on) ? 'high' : 'low'; // close up the finest scaling only on a real graphics card, the processor would choke on it
    if (sx1 > sx0 && sy1 > sy0) {
      const dx = v.ox + sx0 * v.s, dy = v.oy + sy0 * v.s, dw = (sx1 - sx0) * v.s, dh = (sy1 - sy0) * v.s;
      ctx.drawImage(this._comp, sx0, sy0, sx1 - sx0, sy1 - sy0, dx, dy, dw, dh);
      if (v.s > GRAIN0) this.drawGrain(ctx, dx, dy, dw, dh);
    }
    if (this.extDraw) for (const f of this.extDraw) f(ctx, now); // feature pictures on the wall (e.g. blackbook sketch reference)
    this.drawLesson(ctx, now);
    ctx.restore();
  }
  drawGrain(ctx, x, y, w, h) {
    const v = this.app.view, k = this.k, G = this.grain ||= this.makeGrain();
    ctx.save(); ctx.globalAlpha = Math.min(1, (v.s - GRAIN0) / (GRAIN1 - GRAIN0));
    if (G.s !== v.s || G.k !== k) {
      if ((this.moving && performance.now() - this.scaleT < 120) || GN / GPT * v.s * k > 1700) { // the zoom is changing (or the screen is huge): stretch the tile
        const g = v.s / GPT; ctx.translate(v.ox, v.oy); ctx.scale(g, g); ctx.imageSmoothingQuality = 'low'; ctx.fillStyle = G.pat;
        ctx.fillRect((x - v.ox) / g, (y - v.oy) / g, w / g, h / g); ctx.restore(); return;
      }
      // a tile in whole screen pixels for this zoom: laying it is a plain copy. It is fixed to the wall at the middle of the screen,
      // so rounding its size never shows, and from there on it moves with the wall.
      const n = G.cv.width = G.cv.height = Math.max(8, Math.round(GN / GPT * v.s * k)), g = G.cv.getContext('2d');
      g.imageSmoothingQuality = 'medium'; g.drawImage(G.tile, 0, 0, n, n);
      const P = GN / GPT, cx = (this.cssW / 2 - v.ox) / v.s, cy = (this.cssH / 2 - v.oy) / v.s;
      G.s = v.s; G.k = k; G.cx = cx; G.cy = cy; G.px = (((cx % P) + P) % P) / P * n; G.py = (((cy % P) + P) % P) / P * n;
    }
    const n = G.cv.width, X = Math.round((v.ox + G.cx * v.s) * k - G.px), Y = Math.round((v.oy + G.cy * v.s) * k - G.py);
    const x0 = Math.round(x * k), y0 = Math.round(y * k), x1 = Math.round((x + w) * k), y1 = Math.round((y + h) * k);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); // not over the wall's edge
    for (let j = Y + Math.floor((y0 - Y) / n) * n; j < y1; j += n) for (let i = X + Math.floor((x0 - X) / n) * n; i < x1; i += n) ctx.drawImage(G.cv, i, j);
    ctx.restore();
  }
  makeGrain() { const tile = grainTile(); return { tile, pat: this.ctx.createPattern(tile, 'repeat'), cv: document.createElement('canvas'), s: 0, k: 0, cx: 0, cy: 0, px: 0, py: 0 }; }
  // Drop shadow around the wall: blurred once into a small picture, then stretched along the edges.
  // X0..Y1 = the wall on screen, cx0..cy1 = the part being drawn (device px).
  drawShadow(ctx, X0, Y0, X1, Y1, cx0, cy0, cx1, cy1) {
    if (X0 <= cx0 && Y0 <= cy0 && X1 >= cx1 && Y1 >= cy1) return; // only wall here
    const C = EDGE + BLEED, S = C * 2 + 2;
    if (!this.shadow) {
      const c = this.shadow = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fillStyle = '#000'; g.fillRect(EDGE, EDGE, S - EDGE * 2, S - EDGE * 2);
    }
    const x0 = Math.round(X0), y0 = Math.round(Y0), x1 = Math.round(X1), y1 = Math.round(Y1), w = x1 - x0, h = y1 - y0, sh = this.shadow;
    const bx = Math.min(BLEED, w >> 1), by = Math.min(BLEED, h >> 1), cw = EDGE + bx, ch = EDGE + by;
    ctx.fillStyle = '#000'; ctx.fillRect(Math.max(x0, cx0), Math.max(y0, cy0), Math.min(x1, cx1) - Math.max(x0, cx0), Math.min(y1, cy1) - Math.max(y0, cy0));
    // corners, then the four sides (only the part that can be seen)
    ctx.drawImage(sh, 0, 0, cw, ch, x0 - EDGE, y0 - EDGE, cw, ch); ctx.drawImage(sh, S - cw, 0, cw, ch, x1 - bx, y0 - EDGE, cw, ch);
    ctx.drawImage(sh, 0, S - ch, cw, ch, x0 - EDGE, y1 - by, cw, ch); ctx.drawImage(sh, S - cw, S - ch, cw, ch, x1 - bx, y1 - by, cw, ch);
    const l = Math.max(x0 + bx, cx0), r = Math.min(x1 - bx, cx1), t = Math.max(y0 + by, cy0), b = Math.min(y1 - by, cy1);
    if (r > l) { ctx.drawImage(sh, C, 0, 1, EDGE, l, y0 - EDGE, r - l, EDGE); ctx.drawImage(sh, C, S - EDGE, 1, EDGE, l, y1, r - l, EDGE); }
    if (b > t) { ctx.drawImage(sh, 0, C, EDGE, 1, x0 - EDGE, t, EDGE, b - t); ctx.drawImage(sh, S - EDGE, C, EDGE, 1, x1, t, EDGE, b - t); }
  }
  // the top layer: everything that moves by itself or belongs to a tool; the spray reticle has its own small canvas
  drawTop(now) {
    const app = this.app, ctx = this.octx, v = app.view, k = this.k, t = app.tool;
    const used = !(t === 'spray' || t === 'hand' || t === 'pick') || !!(app.demo || app.battle || app.jam || app.drag || app.peels.length) || this.drawBattle !== this.battle0;
    if (used || this.topInk) { // once more after the last mark, to wipe it
      if (used !== this.topInk) this.top.style.visibility = used ? '' : 'hidden';
      this.topInk = used;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.top.width, this.top.height); ctx.setTransform(k, 0, 0, k, 0, 0);
      if (app.lesson?.view) this.drawLessonHand(ctx, v, app.eng.ppc * v.s);
      this.drawBattle(ctx);
      this.drawMaskUI(ctx, now);
      this.drawPeels(ctx, now);
      if (t !== 'spray') this.drawHud(ctx, now);
    }
    this.drawAim(now);
  }
  drawAim(now) {
    const app = this.app, c = app.cursor, k = this.k, on = c.inside && app.tool === 'spray', el = this.aim, ctx = this.actx;
    if (on !== this.aimOn) { this.aimOn = on; el.style.visibility = on ? '' : 'hidden'; }
    if (!on) return;
    // room for everything drawHud draws around the cursor: the mist (3.2 R), the band after a change (3.5 R), gauge, its text and the warning
    const R = capWidth(app.cap, app.dist) / 2 * app.eng.ppc * app.view.s, B = Math.max(80, R * 3.5 + 24), right = Math.max(B, Math.max(R, 8) + 190);
    const W = this.cv.width, H = this.cv.height, w = Math.min(W, Math.ceil((B + right) * k / 64) * 64), h = Math.min(H, Math.ceil(B * 2 * k / 64) * 64);
    if (el.width < w || el.height < h || el.width > w + 256 || el.height > h + 256 || this.aimK !== k) {
      el.width = w; el.height = h; this.aimK = k; el.style.width = w / k + 'px'; el.style.height = h / k + 'px'; // also wipes it
    } else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, el.width, el.height); }
    const X = Math.max(0, Math.min(W - el.width, Math.floor((c.sx - B) * k))), Y = Math.max(0, Math.min(H - el.height, Math.floor((c.sy - B) * k)));
    if (X !== this.aimX || Y !== this.aimY) { this.aimX = X; this.aimY = Y; el.style.transform = `translate(${X / k}px,${Y / k}px)`; }
    ctx.setTransform(k, 0, 0, k, -X, -Y);
    this.drawHud(ctx, now);
  }

  P(x, y) { const v = this.app.view; return [v.ox + x * v.s, v.oy + y * v.s]; }

  drawMaskUI(ctx, now) {
    const app = this.app;
    // selected mask: outline + handles
    const m = app.selMask && app.maskById(app.selMask);
    if (m && ['tape', 'card', 'stencil'].includes(app.tool)) {
      ctx.save();
      ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
      const pts = app.outline(m).map(([x, y]) => this.P(x, y));
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (m.type !== 'tape') ctx.closePath();
      ctx.stroke(); ctx.setLineDash([]);
      for (const h of this.handles(m)) {
        ctx.beginPath();
        if (h.kind === 'corner') ctx.rect(h.x - 6, h.y - 6, 12, 12); else ctx.arc(h.x, h.y, h.kind === 'edge' ? 5 : 7, 0, Math.PI * 2);
        ctx.fillStyle = h.kind === 'rot' ? '#ff2d95' : '#fff'; ctx.fill();
        ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
    }
    // tape being laid
    const d = app.drag;
    if (d && d.kind === 'newTape') {
      const pts = d.pts.map(([x, y]) => this.P(x, y));
      ctx.save(); ctx.strokeStyle = TAPE; ctx.lineWidth = d.wCm * app.eng.ppc * app.view.s; ctx.lineCap = 'butt';
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
    }
    // card being drawn corner to corner
    if (d && d.kind === 'newCard' && d.m) {
      const pts = app.outline(d.m).map(([x, y]) => this.P(x, y));
      ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = CARD;
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
      const [lx, ly] = pts[2];
      this.tag(ctx, `${Math.round(d.m.wCm * 10) / 10} × ${Math.round(d.m.hCm * 10) / 10} cm`.replace(/\./g, ','), lx + 10, ly + 18, true);
      ctx.restore();
    }
    if (d && (d.kind === 'corner' || d.kind === 'edge')) {
      const [lx, ly] = this.P(app.cursor.px, app.cursor.py);
      this.tag(ctx, `${Math.round(d.m.wCm * 10) / 10} × ${Math.round(d.m.hCm * 10) / 10} cm`.replace(/\./g, ','), lx + 14, ly + 26, true);
    }
    if (d && app.snapHit) this.drawSnap(ctx, app.snapHit);
    // placement ghost for card / stencil
    if (!d && app.cursor.inside && (app.tool === 'card' || app.tool === 'stencil') && !app.hoverMask) {
      const ghost = app.tool === 'card' ? { type: 'card', x: app.cursor.px, y: app.cursor.py, rot: app.ghostRot || 0, wCm: 70, hCm: 50 }
        : { type: 'stencil', sid: app.curStencil, layer: 0, x: app.cursor.px, y: app.cursor.py, rot: app.ghostRot || 0, scale: app.ghostScale || 1 };
      const b = app.stencils.get(ghost.sid) || ghost.type === 'card' ? snapMove(app, ghost) : null;
      if (b) { ghost.x += b.dx; ghost.y += b.dy; this.drawSnap(ctx, b.s); }
      const pts = app.outline(ghost).map(([x, y]) => this.P(x, y));
      if (pts.length) {
        ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = app.tool === 'card' ? CARD : STEN;
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.9; ctx.strokeStyle = '#fff'; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.restore();
      }
    }
  }
  // battle: the centre line, names on both halves and the rival's virtual hand
  drawBattle(ctx) {
    const app = this.app, b = app.battle; if (!b || !app.eng) return;
    const v = app.view, k = app.eng.ppc * v.s;
    const P = (x, y) => [v.ox + x * k, v.oy + y * k];
    ctx.save();
    const [mx, my0] = P(200, 0), [, my1] = P(200, 200);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(mx, my0); ctx.lineTo(mx, my1); ctx.stroke(); ctx.setLineDash([]);
    const [lx, ly] = P(6, 8), [rx] = P(206, 8);
    this.tag(ctx, 'SINÄ', lx, ly + 12, false); this.tag(ctx, `${b.w.name.toUpperCase()} · ${b.w.tag}`, rx, ly + 12, false);
    const d = b.player.pos;
    if (d) {
      const X = v.ox + d.x * v.s, Y = v.oy + d.y * v.s, R = Math.max(4, d.cap.maxW * 0.3 * k);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = d.color.hex; ctx.beginPath(); ctx.arc(X + R + 12, Y - R - 12, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      this.tag(ctx, `${b.w.name} · ${d.cap.name} · ${Math.round(d.dist)} cm`, X + R + 22, Y - R - 18, true);
    }
    ctx.restore();
  }
  drawLesson(ctx, now) {
    const app = this.app, L = app.lesson;
    if (!L || !L.view) return;
    const g = L.view, ppc = app.eng.ppc, v = app.view, k = ppc * v.s;
    const P = (x, y) => [v.ox + x * k, v.oy + y * k];
    // the guides (tint, dashed lines, dots, labels) only change with the phase or the view:
    // draw them once into a screen-sized layer and reuse it every frame
    const img = L.ghost ? L.p.images?.[L.phase] : null, showG = L.guides && !app.demo;
    if (!img && !showG) return;
    const C = this.lcache ||= { cv: document.createElement('canvas'), g: null, t: 0 };
    const same = C.g === g && C.img === img && C.show === showG && C.phase === L.phase && C.k === this.k && C.w === this.cv.width && C.h === this.cv.height;
    const still = same && C.s === v.s && C.ox === v.ox && C.oy === v.oy;
    ctx.save();
    if (same && !still && this.moving && now - Math.max(C.t, this.moveT0) < 160) {
      // zooming or panning: the layer from a moment ago, moved to the right place. Drawn sharp again a few times a second and when the wall stands still.
      const q = v.s / C.s; this.lateGuides = true;
      ctx.setTransform(q, 0, 0, q, (v.ox - C.ox * q) * this.k, (v.oy - C.oy * q) * this.k); ctx.imageSmoothingQuality = 'low'; ctx.drawImage(C.cv, 0, 0);
      return ctx.restore();
    }
    if (!still) {
      if (C.cv.width !== this.cv.width || C.cv.height !== this.cv.height) { C.cv.width = this.cv.width; C.cv.height = this.cv.height; }
      const c2 = C.cv.getContext('2d');
      c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, C.cv.width, C.cv.height); c2.setTransform(this.k, 0, 0, this.k, 0, 0);
      this.drawLessonGuides(c2, L, g, P, k, img, showG);
      Object.assign(C, { g, img, show: showG, phase: L.phase, k: this.k, w: this.cv.width, h: this.cv.height, s: v.s, ox: v.ox, oy: v.oy, t: now });
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(C.cv, 0, 0); ctx.restore();
  }
  drawLessonGuides(ctx, L, g, P, k, img, showG) {
    const v = this.app.view;
    ctx.save();
    if (img) {
      const [x, y] = P(g.region.x, g.region.y);
      ctx.globalAlpha = 0.5; ctx.drawImage(img, x, y, g.region.w * k, g.region.h * k); ctx.globalAlpha = 1;
    }
    if (showG) {
      const [x, y] = P(g.region.x, g.region.y);
      // region frame
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.setLineDash([3, 6]); ctx.lineWidth = 1; ctx.strokeRect(x, y, g.region.w * k, g.region.h * k);
      if (g.tint) { ctx.imageSmoothingEnabled = true; ctx.drawImage(g.tint, x, y, g.region.w * k, g.region.h * k); }
      // only the parts on screen: dashes are slow, and close up most of a line is outside. The dashes stay where they are on the wall.
      const w1 = this.cssW + 20, h1 = this.cssH + 20;
      const line = (pts) => {
        let on = false, len = 0, X0 = v.ox + pts[0][0] * k, Y0 = v.oy + pts[0][1] * k;
        for (let i = 1; i < pts.length; i++) {
          const X = v.ox + pts[i][0] * k, Y = v.oy + pts[i][1] * k;
          if (!((X0 < -20 && X < -20) || (Y0 < -20 && Y < -20) || (X0 > w1 && X > w1) || (Y0 > h1 && Y > h1))) {
            if (!on) { on = true; ctx.lineDashOffset = len; ctx.beginPath(); ctx.moveTo(X0, Y0); }
            ctx.lineTo(X, Y);
          } else if (on) { on = false; ctx.stroke(); }
          len += Math.hypot(X - X0, Y - Y0); X0 = X; Y0 = Y;
        }
        if (on) ctx.stroke();
        ctx.lineDashOffset = 0;
      };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const z of g.zones) {
        ctx.setLineDash([7, 5]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; for (const p of z.polys) line(p);
        ctx.lineWidth = 1.5; ctx.strokeStyle = z.color; for (const p of z.polys) line(p);
      }
      for (const l of g.lines) {
        ctx.setLineDash(l.faint ? [2, 6] : [9, 6]);
        ctx.lineWidth = l.faint ? 2 : 4; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; for (const p of l.polys) line(p);
        ctx.lineWidth = l.faint ? 1 : 2; ctx.strokeStyle = l.faint ? 'rgba(255,255,255,0.6)' : '#29e3ff'; for (const p of l.polys) line(p);
        if (l.label) {
          for (const p of l.polys.slice(0, 1)) { const [X, Y] = P(p[0][0], p[0][1]); this.tag(ctx, l.label, X - 4, Y - 14, true); }
        }
      }
      ctx.setLineDash([]);
      for (const [a, b] of g.dots) {
        const [X, Y] = P(a, b), r = Math.max(6, 1.5 * k);
        ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#29e3ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.moveTo(X - r - 4, Y); ctx.lineTo(X + r + 4, Y); ctx.moveTo(X, Y - r - 4); ctx.lineTo(X, Y + r + 4); ctx.stroke();
      }
      for (const t of g.labels) { const [X, Y] = P(t.x, t.y); this.tag(ctx, t.text, X, Y, false); }
    }
    ctx.restore();
  }
  drawLessonHand(ctx, v, k) {
    const app = this.app;
    // the model's virtual hand
    const d = app.demo && app.demo.pos;
    if (!d) return;
    ctx.save();
    if (d) {
      const X = v.ox + d.x * v.s, Y = v.oy + d.y * v.s, R = Math.max(4, ((d.wet ? d.wet.w : d.cap.maxW) * 0.5) * k * (d.wet ? 1 : 0.6));
      if (!d.wet && d.tilt > 0.02) {
        // tilted model stroke: show the real tilted footprint and the mist direction
        const fp = footprint(d.cap, Math.max(2, d.dist), d.tilt, d.tiltDir, 0, k, d.color.hex, 1);
        ctx.globalAlpha = 0.5; stampFootprint(ctx, fp, X, Y, k); ctx.globalAlpha = 1;
        const L2 = Math.max(18, fp.shape.far * k + 12), ex = X + Math.cos(d.tiltDir) * L2, ey = Y + Math.sin(d.tiltDir) * L2;
        ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(ex, ey);
        const a = d.tiltDir; ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(a - 0.5) * 8, ey - Math.sin(a - 0.5) * 8); ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(a + 0.5) * 8, ey - Math.sin(a + 0.5) * 8); ctx.stroke();
      }
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = d.color.hex; ctx.beginPath(); ctx.arc(X + R + 14, Y - R - 14, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      this.tag(ctx, `${app.lesson?.helping ? app.lesson.helper.name : 'Malli'} · ${d.wet ? d.wet.name : `${d.cap.name} · ${Math.round(d.dist)} cm${d.tilt > 0.02 ? ` · kallistus ${Math.round(d.tilt * 180 / Math.PI)}°` : ''}`} · ${Math.round(d.sp || 0)} cm/s${app.demoFF ? ' · pikakelaus' : ''}`, X + R + 26, Y - R - 22, false);
    }
    ctx.restore();
  }
  tag(ctx, text, x, y, small) {
    ctx.save(); ctx.font = `600 ${small ? 12 : 13}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    const w = ctx.measureText(text).width + 10;
    ctx.fillStyle = 'rgba(10,10,12,0.82)'; ctx.fillRect(x, y - 13, w, 18);
    ctx.fillStyle = '#e2d09e'; ctx.fillText(text, x + 5, y); ctx.restore();
  }
  drawSnap(ctx, h) {
    if (!h) return;
    const [x, y] = this.P(h.x, h.y);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#29e3ff'; ctx.strokeStyle = '#06222a'; ctx.lineWidth = 2;
    ctx.fillRect(-5, -5, 10, 10); ctx.strokeRect(-5, -5, 10, 10);
    ctx.restore();
    ctx.save(); ctx.font = '600 12px Barlow, sans-serif';
    const w = ctx.measureText(h.kind).width + 10;
    ctx.fillStyle = 'rgba(6,34,42,0.85)'; ctx.fillRect(x + 10, y - 22, w, 18);
    ctx.fillStyle = '#29e3ff'; ctx.fillText(h.kind, x + 15, y - 9); ctx.restore();
  }
  handles(m) {
    const app = this.app;
    if (m.type === 'tape') return m.pts.map(([x, y], i) => { const [sx, sy] = this.P(x, y); return { kind: 'pt', i, x: sx, y: sy }; });
    const pts = app.outline(m).map(([x, y]) => this.P(x, y));
    const [ax, ay] = pts[0], [bx, by] = pts[1];
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const [cx, cy] = this.P(m.x, m.y);
    const dx = mx - cx, dy = my - cy, l = Math.hypot(dx, dy) || 1;
    const out = [{ kind: 'rot', x: mx + dx / l * 26, y: my + dy / l * 26 }];
    if (m.type === 'card') {
      // corners and edge middles: drag to stretch the card, the opposite side stays put
      pts.forEach(([x, y], i) => out.push({ kind: 'corner', i, x, y }));
      pts.forEach(([x, y], i) => { const [x2, y2] = pts[(i + 1) % 4]; out.push({ kind: 'edge', i, x: (x + x2) / 2, y: (y + y2) / 2 }); });
    }
    return out;
  }
  drawPeels(ctx, now) {
    const app = this.app;
    app.peels = app.peels.filter((p) => now - p.t0 < 420);
    for (const p of app.peels) {
      const u = (now - p.t0) / 420;
      const pts = app.outline(p.m).map(([x, y]) => this.P(x, y));
      if (!pts.length) continue;
      ctx.save(); ctx.globalAlpha = 1 - u;
      ctx.translate(u * 40, -u * 60);
      const col = p.m.type === 'tape' ? TAPE : p.m.type === 'card' ? CARD : STEN;
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (p.m.type === 'tape') { ctx.strokeStyle = col; ctx.lineWidth = p.m.wCm * app.eng.ppc * app.view.s; ctx.stroke(); }
      else { ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
      ctx.restore();
    }
  }
  drawHud(ctx, now) {
    const app = this.app, c = app.cursor;
    if (c.inside && app.wetTool) return this.drawWetHud(ctx);
    if (c.inside && app.tool === 'paste' && app.pasteSrc) {
      const p = app.pasteSrc, k = app.eng.ppc * app.view.s, w = p.wCm * k, h = p.hCm * k;
      ctx.save(); ctx.translate(c.sx, c.sy); ctx.rotate(app.ghostRot || 0); ctx.globalAlpha = 0.55;
      const sw = p.src.width, sh = p.src.height, s2 = Math.max(w / sw, h / sh);
      ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
      ctx.drawImage(p.src, -sw * s2 / 2, -sh * s2 / 2, sw * s2, sh * s2); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.restore();
      return;
    }
    if (c.inside && app.tool === 'sticker' && app.curSticker) {
      const st = app.curSticker, k = app.eng.ppc * app.view.s, w = st.wCm * k, h = st.hCm * k;
      ctx.save(); ctx.translate(c.sx, c.sy); ctx.rotate(app.ghostRot || 0); ctx.globalAlpha = 0.7;
      ctx.drawImage(st.canvas, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.restore();
      return;
    }
    if (!c.inside || app.tool !== 'spray') return;
    const s = app.view.s, ppc = app.eng.ppc;
    const R = capWidth(app.cap, app.dist) / 2 * ppc * s;
    const x = c.sx, y = c.sy;
    ctx.save();
    // ghost band after distance/cap change
    const g = now - app.ghostT;
    if (g < 700) {
      ctx.globalAlpha = 0.35 * (1 - g / 700);
      ctx.fillStyle = app.colorOf(app.can).hex;
      if (app.cap.shape === 'flat') { ctx.translate(x, y); ctx.rotate(app.angle); ctx.fillRect(-R * 3, -R * app.cap.aspect, R * 6, R * 2 * app.cap.aspect); ctx.rotate(-app.angle); ctx.translate(-x, -y); }
      else ctx.fillRect(x - R * 3.5, y - R, R * 7, R * 2);
      ctx.globalAlpha = 1;
    }
    // reticle: the real footprint of this cap at this distance and tilt, plus its outline
    const tA = app.penTilt ? app.penTilt.a : app.tiltDeg * Math.PI / 180, tD = app.penTilt ? app.penTilt.dir : app.tiltDir;
    const fp = footprint(app.cap, app.dist, tA, tD, app.cap.shape === 'flat' ? app.angle : 0, ppc * s, app.colorOf(app.can).hex);
    if (R > 2.5) { ctx.globalAlpha = app.press != null ? 0.25 : 0.55; stampFootprint(ctx, fp, x, y, ppc * s); ctx.globalAlpha = 1; }
    const sh = fp.shape, k = ppc * s;
    this.ring(ctx, sh, x, y, R, k * fp.k, 3, 'rgba(0,0,0,0.55)'); this.ring(ctx, sh, x, y, R, k * fp.k, 1.4, 'rgba(255,255,255,0.9)');
    if (app.cap.shape === 'flat') {
      ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(x - Math.cos(app.angle) * R, y - Math.sin(app.angle) * R); ctx.lineTo(x + Math.cos(app.angle) * R, y + Math.sin(app.angle) * R); ctx.stroke();
    }
    if (tA > 0.02) {
      // arrow: the way the spray spreads (the opposite edge stays sharp)
      ctx.save(); ctx.translate(x, y); ctx.rotate(tD);
      const ax = Math.max(8, sh.far * k) + 8; ctx.fillStyle = '#ffd400'; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ax + 9, 0); ctx.lineTo(ax, -5); ctx.lineTo(ax, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2);
    // distance gauge: green 15–25 cm, red < 5 cm, grey > 40 cm
    const gx = x + Math.max(R, 8) + 16, gy = y - 40, gh = 80;
    const yOf = (cm) => gy + (cm - 2) / 58 * gh;
    ctx.fillStyle = 'rgba(10,10,12,0.75)'; ctx.fillRect(gx - 4, gy - 6, 50, gh + 12);
    ctx.fillStyle = '#e5484d'; ctx.fillRect(gx, yOf(2), 6, yOf(5) - yOf(2));
    ctx.fillStyle = '#5c5c63'; ctx.fillRect(gx, yOf(5), 6, yOf(15) - yOf(5));
    ctx.fillStyle = '#3ddc84'; ctx.fillRect(gx, yOf(15), 6, yOf(25) - yOf(15));
    ctx.fillStyle = '#5c5c63'; ctx.fillRect(gx, yOf(25), 6, yOf(40) - yOf(25));
    ctx.fillStyle = '#9a9aa3'; ctx.fillRect(gx, yOf(40), 6, yOf(60) - yOf(40));
    const my = yOf(app.dist);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(gx + 8, my); ctx.lineTo(gx + 14, my - 4); ctx.lineTo(gx + 14, my + 4); ctx.fill();
    ctx.font = '600 12px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.fillText(`${app.dist.toFixed(app.dist < 10 ? 1 : 0)} cm${app.distLocked ? ' · lukittu' : ''}${tA > 0.02 ? ` · ${Math.round(tA * 180 / Math.PI)}°` : ''}`, gx + 16, my + 4);
    // can state
    const can = app.can;
    const warn = this.warn(can);
    if (warn) {
      ctx.font = '700 13px "Barlow Condensed", "Arial Narrow", sans-serif';
      const tw = ctx.measureText(warn).width;
      ctx.fillStyle = 'rgba(10,10,12,0.8)'; ctx.fillRect(x - tw / 2 - 6, y + Math.max(R, 8) + 10, tw + 12, 20);
      ctx.fillStyle = can.clogged || can.empty ? '#ff6b6b' : '#ffe14d'; ctx.fillText(warn, x - tw / 2, y + Math.max(R, 8) + 25);
    }
    ctx.restore();
  }
  // outline of the solid mark: a circle, a flat cap's ellipse or the egg shape of a tilted can
  ring(ctx, sh, x, y, R, k, w, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath();
    if (sh.tilted) {
      ctx.rotate(sh.dir); const a = Math.max(3, sh.far * k), c = Math.max(3, sh.near * k), bq = Math.max(3, sh.side * k);
      ctx.ellipse(0, 0, a, bq, 0, -Math.PI / 2, Math.PI / 2); ctx.ellipse(0, 0, c, bq, 0, Math.PI / 2, Math.PI * 1.5);
    } else if (sh.flat) { ctx.rotate(sh.angle); ctx.ellipse(0, 0, Math.max(3, R), Math.max(2, R * sh.ay), 0, 0, Math.PI * 2); }
    else ctx.arc(0, 0, Math.max(3, R), 0, Math.PI * 2);
    ctx.stroke(); ctx.restore();
  }
  // what is wrong with the can right now ('' = nothing)
  warn(can) {
    const app = this.app, real = app.settings.realism !== 'rento';
    if (can.clogged) return app.unclogT > 0 ? 'Puhdistetaan…' : 'Tukossa – U';
    if (can.empty && real) return 'Tyhjä – N';
    if (can.frac < 0.1 && real) return 'Loppumassa';
    if (app.shaking) return 'Ravistetaan…';
    return can.shake < 0.3 ? 'Ravista – R' : '';
  }
  drawWetHud(ctx) {
    const app = this.app, c = app.cursor, s = app.view.s, ppc = app.eng.ppc;
    const r = app.wetRef(), t = WET_BY_ID[r.id]; if (!t) return;
    const x = c.sx, y = c.sy, half = t.w / 2 * ppc * s;
    const col = (COLOR_BY_ID[r.colorId] || {}).hex || '#fff';
    ctx.save();
    if (t.tool === 'roller') {
      const st = app.wst || app.lastWet;
      const ang = st && st.ax2 ? Math.atan2(st.ax2[1], st.ax2[0]) / 2 : Math.PI / 2;
      const ax = -Math.sin(ang), ay = Math.cos(ang), th = Math.max(3, 1.2 * ppc * s);
      ctx.translate(x, y); ctx.rotate(Math.atan2(ay, ax));
      ctx.fillStyle = col; ctx.globalAlpha = 0.35; ctx.fillRect(-half, -th / 2, half * 2, th); ctx.globalAlpha = 1;
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.strokeRect(-half - 1, -th / 2 - 1, half * 2 + 2, th + 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.strokeRect(-half, -th / 2, half * 2, th);
      ctx.setTransform(this.k, 0, 0, this.k, 0, 0);
    } else {
      const R = Math.max(3, half);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(x, y, R + 1, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2);
    // paint on the tool
    const gx = x + Math.max(half, 8) + 14, gy = y - 30, gh = 60;
    ctx.fillStyle = 'rgba(10,10,12,0.75)'; ctx.fillRect(gx - 4, gy - 6, 16, gh + 12);
    ctx.fillStyle = '#3a3a40'; ctx.fillRect(gx, gy, 8, gh);
    ctx.fillStyle = r.load < 0.3 ? '#ffe14d' : col; ctx.fillRect(gx, gy + gh * (1 - r.load), 8, gh * r.load);
    const warn = r.load < 0.02 ? 'Kuiva – D' : r.load < 0.3 ? 'Maali vähissä – D' : '';
    if (warn) {
      ctx.font = '700 13px "Barlow Condensed", "Arial Narrow", sans-serif';
      const tw = ctx.measureText(warn).width, wy = y + Math.max(half, 8) + 10;
      ctx.fillStyle = 'rgba(10,10,12,0.8)'; ctx.fillRect(x - tw / 2 - 6, wy, tw + 12, 20);
      ctx.fillStyle = r.load < 0.02 ? '#ff6b6b' : '#ffe14d'; ctx.fillText(warn, x - tw / 2, wy + 15);
    }
    ctx.restore();
  }
  drawMini() {
    const app = this.app, v = app.view, { W, H } = app.eng;
    const show = W * v.s > this.cssW + 2 || H * v.s > this.cssH + 2;
    if (this.mini.parentElement.hidden === show) this.mini.parentElement.hidden = !show;
    if (!show) return;
    const mw = this.mini.width, mh = this.mini.height, ctx = this.mctx;
    ctx.drawImage(this._comp, 0, 0, mw, mh);
    const x0 = -v.ox / v.s / W * mw, y0 = -v.oy / v.s / H * mh;
    ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 2;
    ctx.strokeRect(x0, y0, this.cssW / v.s / W * mw, this.cssH / v.s / H * mh);
  }
}
