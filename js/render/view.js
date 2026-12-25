import { capWidth } from '../data/caps.js';
import { sprayPattern } from '../paint/pattern.js';
import { mulberry32, makeGauss } from '../shared/random.js';
import { snapMove } from '../tools/snap.js';
import { WET_BY_ID } from '../data/wettools.js';
import { COLOR_BY_ID } from '../data/palette.js';

const TAPE = 'rgba(226,208,158,0.95)', CARD = 'rgba(158,117,72,0.95)', STEN = 'rgba(205,198,182,0.95)';

// The mark one short burst would leave, drawn from the very same pattern the
// engine sprays (cap, distance, tilt, calligraphy angle), in the can's colour.
// two slots: the player's reticle and the model's virtual hand
const fpSlots = [{ key: '', cv: null, off: 0 }, { key: '', cv: null, off: 0 }];
function footprint(cap, dist, tilt, tiltDir, angle, pxPerCm, hex, slot = 0) {
  const key = `${cap.id}|${dist.toFixed(1)}|${tilt.toFixed(2)}|${tiltDir.toFixed(2)}|${angle.toFixed(2)}|${pxPerCm.toFixed(2)}|${hex}`;
  const fpCache = fpSlots[slot];
  if (fpCache.key === key) return fpCache;
  const pat = sprayPattern(cap, dist, { tilt, tiltDir, angle, scale: pxPerCm });
  const half = Math.min(260, Math.ceil(pat.R * pxPerCm * 3.2) + 4), N = half * 2;
  const grid = new Float32Array(N * N), rng = mulberry32(7), gauss = makeGauss(rng), sm = [0, 0, 1, 0];
  const n = 5000;
  for (let k = 0; k < n; k++) {
    pat.sample(rng, gauss, sm);
    const x = Math.round(sm[0] + half), y = Math.round(sm[1] + half);
    if (x >= 0 && y >= 0 && x < N && y < N) grid[y * N + x] += sm[2];
  }
  // light blur so the density reads as a shape, then map to opacity
  const b = new Float32Array(N * N), rad = Math.max(1, Math.round(N / 70));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0; for (let dy = -rad; dy <= rad; dy++) { const yy = y + dy; if (yy < 0 || yy >= N) continue; for (let dx = -rad; dx <= rad; dx++) { const xx = x + dx; if (xx >= 0 && xx < N) a += grid[yy * N + xx]; } } b[y * N + x] = a; }
  let mx = 0; for (let i = 0; i < b.length; i++) if (b[i] > mx) mx = b[i];
  const cv = fpCache.cv && fpCache.cv.width === N ? fpCache.cv : document.createElement('canvas'); cv.width = N; cv.height = N;
  const g = cv.getContext('2d'), img = g.createImageData(N, N);
  const r = parseInt(hex.slice(1, 3), 16), gg = parseInt(hex.slice(3, 5), 16), bb = parseInt(hex.slice(5, 7), 16);
  for (let i = 0; i < b.length; i++) { const v = b[i] / (mx || 1); const al = 1 - Math.exp(-v * 3.2); img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = bb; img.data[i * 4 + 3] = al * 200; }
  g.putImageData(img, 0, 0);
  Object.assign(fpCache, { key, cv, off: half, shape: pat.shape });
  return fpCache;
}

// Draws the composited wall, mask handles, previews and the spray HUD.
export class View {
  constructor(app, canvas, mini) {
    this.app = app; this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.mini = mini; this.mctx = mini.getContext('2d');
    this.comp = null; this.cctx = null; this.img = null; this.frame = 0;
    this.cssW = 1; this.cssH = 1;
  }
  setupWall() {
    const { W, H } = this.app.eng;
    this.comp = document.createElement('canvas'); this.comp.width = W; this.comp.height = H;
    this.cctx = this.comp.getContext('2d');
    this.img = this.cctx.createImageData(W, H);
    this.fit();
  }
  resize() {
    const r = this.cv.parentElement.getBoundingClientRect();
    this.cssW = Math.max(1, r.width); this.cssH = Math.max(1, r.height);
    const k = (window.devicePixelRatio || 1) * this.app.settings.renderScale;
    this.k = k;
    this.cv.width = Math.round(this.cssW * k); this.cv.height = Math.round(this.cssH * k);
  }
  fitScale() { const { W, H } = this.app.eng; return Math.min((this.cssW - 40) / W, (this.cssH - 40) / H); }
  fit() {
    if (!this.app.eng) return;
    const { W, H } = this.app.eng; const v = this.app.view;
    v.s = this.fitScale(); v.ox = (this.cssW - W * v.s) / 2; v.oy = (this.cssH - H * v.s) / 2;
    this.app.emit('zoom');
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
  zoomTo(s, cx = this.cssW / 2, cy = this.cssH / 2) {
    const v = this.app.view;
    const min = Math.min(0.25, this.fitScale() * 0.8), max = 8;
    s = Math.min(max, Math.max(min, s));
    const px = (cx - v.ox) / v.s, py = (cy - v.oy) / v.s;
    v.s = s; v.ox = cx - px * s; v.oy = cy - py * s;
    this.clampPan(); this.app.emit('zoom');
  }
  clampPan() {
    const v = this.app.view, { W, H } = this.app.eng;
    const m = 120;
    v.ox = Math.min(this.cssW - m, Math.max(m - W * v.s, v.ox));
    v.oy = Math.min(this.cssH - m, Math.max(m - H * v.s, v.oy));
  }

  draw(now) {
    const app = this.app, ctx = this.ctx;
    if (!app.eng || !this.comp) return;
    app.compositeDirty(this.cctx, this.img);
    const v = app.view, k = this.k;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const { W, H } = app.eng;
    // only the part of the wall that is on screen: at high zoom the whole wall is tens of thousands of px wide
    const vw = this.cssW, vh = this.cssH, pad = 60;
    const rx0 = Math.max(v.ox, -pad), ry0 = Math.max(v.oy, -pad), rx1 = Math.min(v.ox + W * v.s, vw + pad), ry1 = Math.min(v.oy + H * v.s, vh + pad);
    if (rx1 > rx0 && ry1 > ry0) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#000'; ctx.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
      ctx.restore();
      // source rectangle in whole wall pixels, so the destination stays screen-sized
      const sx0 = Math.max(0, Math.floor((Math.max(v.ox, 0) - v.ox) / v.s)), sy0 = Math.max(0, Math.floor((Math.max(v.oy, 0) - v.oy) / v.s));
      const sx1 = Math.min(W, Math.ceil((Math.min(v.ox + W * v.s, vw) - v.ox) / v.s) + 1), sy1 = Math.min(H, Math.ceil((Math.min(v.oy + H * v.s, vh) - v.oy) / v.s) + 1);
      ctx.imageSmoothingEnabled = v.s < 3; ctx.imageSmoothingQuality = v.s < 1 ? 'high' : 'low';
      if (sx1 > sx0 && sy1 > sy0) ctx.drawImage(this.comp, sx0, sy0, sx1 - sx0, sy1 - sy0, v.ox + sx0 * v.s, v.oy + sy0 * v.s, (sx1 - sx0) * v.s, (sy1 - sy0) * v.s);
    }
    if (this.extDraw) for (const f of this.extDraw) f(ctx, now); // feature overlays (e.g. blackbook sketch reference)
    this.drawLesson(ctx, now);
    this.drawBattle(ctx);
    this.drawMaskUI(ctx, now);
    this.drawPeels(ctx, now);
    this.drawHud(ctx, now);
    if (++this.frame % 6 === 0) this.drawMini();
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
    const key = [L.phase, !!img, showG, v.s, v.ox, v.oy, this.cv.width, this.cv.height, this.k].join('|');
    if (img || showG) {
      let C = this.lcache;
      if (!C || C.g !== g || C.img !== img || C.key !== key) {
        if (!C) C = this.lcache = { cv: document.createElement('canvas') };
        if (C.cv.width !== this.cv.width || C.cv.height !== this.cv.height) { C.cv.width = this.cv.width; C.cv.height = this.cv.height; }
        const c2 = C.cv.getContext('2d');
        c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, C.cv.width, C.cv.height); c2.setTransform(this.k, 0, 0, this.k, 0, 0);
        this.drawLessonGuides(c2, L, g, P, k, img, showG);
        C.g = g; C.img = img; C.key = key;
      }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(C.cv, 0, 0); ctx.restore();
    }
    this.drawLessonHand(ctx, v, k);
  }
  drawLessonGuides(ctx, L, g, P, k, img, showG) {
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
      const line = (pts) => { ctx.beginPath(); pts.forEach(([a, b], i) => { const [X, Y] = P(a, b); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke(); };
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
        ctx.globalAlpha = 0.5; ctx.drawImage(fp.cv, X - fp.off, Y - fp.off); ctx.globalAlpha = 1;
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
      if (app.cap.shape === 'flat') { ctx.translate(x, y); ctx.rotate(app.angle); ctx.fillRect(-R * 3, -R * app.cap.aspect, R * 6, R * 2 * app.cap.aspect); ctx.setTransform(this.k, 0, 0, this.k, 0, 0); }
      else ctx.fillRect(x - R * 3.5, y - R, R * 7, R * 2);
      ctx.globalAlpha = 1;
    }
    // reticle: the real footprint of this cap at this distance and tilt, plus its outline
    const tA = app.penTilt ? app.penTilt.a : app.tiltDeg * Math.PI / 180, tD = app.penTilt ? app.penTilt.dir : app.tiltDir;
    const fp = footprint(app.cap, app.dist, tA, tD, app.cap.shape === 'flat' ? app.angle : 0, ppc * s, app.colorOf(app.can).hex);
    if (R > 2.5) { ctx.globalAlpha = app.press != null ? 0.25 : 0.55; ctx.drawImage(fp.cv, x - fp.off, y - fp.off); ctx.globalAlpha = 1; }
    const sh = fp.shape, k = ppc * s;
    const outline = (w, col) => {
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath();
      if (sh.tilted) { ctx.rotate(sh.dir); const a = Math.max(3, sh.far * k), c = Math.max(3, sh.near * k), bq = Math.max(3, sh.side * k);
        ctx.ellipse(0, 0, a, bq, 0, -Math.PI / 2, Math.PI / 2); ctx.ellipse(0, 0, c, bq, 0, Math.PI / 2, Math.PI * 1.5); }
      else if (sh.flat) { ctx.rotate(sh.angle); ctx.ellipse(0, 0, Math.max(3, R), Math.max(2, R * sh.ay), 0, 0, Math.PI * 2); }
      else ctx.arc(0, 0, Math.max(3, R), 0, Math.PI * 2);
      ctx.stroke(); ctx.restore();
    };
    outline(3, 'rgba(0,0,0,0.55)'); outline(1.4, 'rgba(255,255,255,0.9)');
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
    let warn = '';
    if (can.clogged) warn = app.unclogT > 0 ? 'Puhdistetaan…' : 'Tukossa – U';
    else if (can.empty && app.settings.realism !== 'rento') warn = 'Tyhjä – N';
    else if (can.frac < 0.1 && app.settings.realism !== 'rento') warn = 'Loppumassa';
    else if (app.shaking) warn = 'Ravistetaan…';
    else if (can.shake < 0.3) warn = 'Ravista – R';
    if (warn) {
      ctx.font = '700 13px "Barlow Condensed", "Arial Narrow", sans-serif';
      const tw = ctx.measureText(warn).width;
      ctx.fillStyle = 'rgba(10,10,12,0.8)'; ctx.fillRect(x - tw / 2 - 6, y + Math.max(R, 8) + 10, tw + 12, 20);
      ctx.fillStyle = can.clogged || can.empty ? '#ff6b6b' : '#ffe14d'; ctx.fillText(warn, x - tw / 2, y + Math.max(R, 8) + 25);
    }
    ctx.restore();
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
    this.mini.parentElement.hidden = !show;
    if (!show) return;
    const mw = this.mini.width, mh = this.mini.height, ctx = this.mctx;
    ctx.drawImage(this.comp, 0, 0, mw, mh);
    const x0 = -v.ox / v.s / W * mw, y0 = -v.oy / v.s / H * mh;
    ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 2;
    ctx.strokeRect(x0, y0, this.cssW / v.s / W * mw, this.cssH / v.s / H * mh);
  }
}
