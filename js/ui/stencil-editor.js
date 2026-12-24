import { GRID, newLayer, fillPolygon, ellipsePts, findIslands, addBridges } from '../tools/stencil-grid.js';
import { forgetLayer } from '../tools/masks.js';
import { $, h } from './panels.js';
import { SHAPES, placeShape, patternShapes, stripPolys, snapRulerPoint } from '../tools/stencil-shapes.js';

// Knife options survive between visits to the table.
const opt = { len: 5, ang: 15, width: 0, shape: 'circle', size: 10, rot: 0, gap: 1.6, pattern: 'grid', jitter: false, grad: 'none' };
const LENS = [[0, 'Vapaa'], [1, '1'], [2.5, '2,5'], [5, '5'], [10, '10'], [25, '25']];
const ANGS = [[0, 'Vapaa'], [5, '5°'], [15, '15°'], [45, '45°']];
const WIDTHS = [[0, 'Alue'], [2, '2'], [5, '5'], [10, '10'], [18, '18'], [25, '25']];
const PATTERNS = [['grid', 'Ruudukko'], ['offset', 'Lomittain'], ['random', 'Satunnainen']];
const GRADS = [['none', 'ei'], ['v', 'pysty'], ['h', 'vaaka'], ['r', 'säteittäinen']]; // halftone: dot size grows across the area
const fmt = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');

// Cutting table: draw the holes of a stencil with knife tools, 1–4 layers,
// with island warnings and automatic bridges like a real cut stencil.
export function createEditor(app, actions) {
  const dlg = $('#dlgEditor'), cv = $('#edCanvas'), ctx = cv.getContext('2d');
  let base = null, baseVer = 1; // cached sheet image (layers + islands), redrawn only when cuts change
  let st = null, k = 3, drawing = null, poly = null, hover = null, islands = [], ruler = null, alt = false, stampLast = null, patSeed = 1;
  buildOpts();

  function open(id) {
    const src = id ? app.stencils.get(id) : null;
    ruler = null; drawing = null; poly = null;
    const copy = src && src.preset;
    st = {
      id: src && !copy ? src.id : 'u' + Date.now().toString(36),
      name: src ? (copy ? src.name + ' (oma)' : src.name) : 'Oma sapluuna',
      wCm: src ? src.wCm : 60, hCm: src ? src.hCm : 40,
      layers: src ? src.layers.map((L) => ({ w: L.w, h: L.h, cut: L.cut.slice() })) : [newLayer(60, 40)],
      cur: 0, tool: (st && st.tool) || 'free', mode: 1, undo: [],
    };
    $('#edName').value = st.name;
    $('#edSheet').value = `${st.wCm}x${st.hCm}`;
    if (![...$('#edSheet').options].some((o) => o.value === $('#edSheet').value)) $('#edSheet').append(h('option', { value: `${st.wCm}x${st.hCm}`, text: `${st.wCm} × ${st.hCm} cm` })), $('#edSheet').value = `${st.wCm}x${st.hCm}`;
    dlg.showModal();
    layout(); syncTools(); render();
  }
  function layout() {
    const L = st.layers[0];
    const box = cv.parentElement.getBoundingClientRect();
    k = Math.max(0.2, Math.min((box.width - 20) / L.w, (Math.min(window.innerHeight * 0.64, 640)) / L.h));
    const dpr = window.devicePixelRatio || 1;
    cv.style.width = L.w * k + 'px'; cv.style.height = L.h * k + 'px';
    cv.width = Math.round(L.w * k * dpr); cv.height = Math.round(L.h * k * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const layer = () => st.layers[st.cur];
  function syncTools() {
    baseVer++;
    document.querySelectorAll('[data-et]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.et === st.tool));
    document.querySelectorAll('#edMode [data-mode]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.mode === st.mode));
    $('#edLayers').replaceChildren(...st.layers.map((_, i) => h('button', { 'aria-pressed': i === st.cur, text: `${i + 1}`, title: `Kerros ${i + 1}`, onclick: () => { st.cur = i; poly = null; syncTools(); render(); } })));
    $('#edAddLayer').disabled = st.layers.length >= 4;
    $('#edDelLayer').disabled = st.layers.length <= 1;
    islands = findIslands(layer());
    const n = islands.length;
    $('#edIslands').textContent = n ? `${n} irtoavaa saareketta – ne putoavat pois, ellei niille tehdä siltoja.` : 'Ei irtoavia saarekkeita.';
    $('#edIslands').classList.toggle('bad', n > 0);
    $('#edBridges').disabled = !n;
    syncOpts();
  }
  // --- knife options panel ---
  function segBtns(id, list, key, after) {
    const el = $(id);
    el.replaceChildren(...list.map(([v, t]) => h('button', { text: t, 'data-v': v, onclick: () => { opt[key] = v; syncOpts(); if (after) after(); render(); } })));
  }
  function slider(id, key, min, max, stepv, label) {
    const inp = $(id), out = $(id + 'V');
    inp.min = min; inp.max = max; inp.step = stepv;
    inp.oninput = () => { opt[key] = +inp.value; out.textContent = label(opt[key]); render(); };
  }
  function buildOpts() {
    segBtns('#edLen', LENS, 'len'); segBtns('#edAng', ANGS, 'ang'); segBtns('#edWidth', WIDTHS, 'width'); segBtns('#edPat', PATTERNS, 'pattern', () => { patSeed++; });
    if ($('#edGrad')) segBtns('#edGrad', GRADS, 'grad');
    const grid = $('#edShapes');
    grid.replaceChildren(...SHAPES.map((sh) => {
      const c = h('canvas', { width: 56, height: 56 }), x = c.getContext('2d');
      const pts = placeShape(sh.id, 28, 28, 44, 0, () => 0.5);
      x.fillStyle = '#e8e8ea'; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill();
      const b = h('button', { title: sh.name, 'data-shape': sh.id, onclick: () => { opt.shape = sh.id; patSeed++; syncOpts(); render(); } });
      b.append(c); return b;
    }));
    slider('#edSize', 'size', 1, 120, 0.5, (v) => `${fmt(v)} cm`);
    slider('#edRot', 'rot', 0, 345, 15, (v) => `${v}°`);
    slider('#edGap', 'gap', 1, 4, 0.1, (v) => `${fmt(v)} × koko`);
    $('#edJitter').onchange = () => { opt.jitter = $('#edJitter').checked; patSeed++; render(); };
  }
  function syncOpts() {
    const t = st ? st.tool : 'free';
    const show = { ruler: t === 'ruler', snap: ['ruler', 'rect', 'ellipse', 'pattern'].includes(t), shape: t === 'stamp' || t === 'pattern', pat: t === 'pattern' };
    document.querySelectorAll('#dlgEditor [data-opt]').forEach((el) => { el.hidden = !el.dataset.opt.split(' ').some((o) => show[o]); });
    for (const [id, key] of [['#edLen', 'len'], ['#edAng', 'ang'], ['#edWidth', 'width'], ['#edPat', 'pattern'], ['#edGrad', 'grad']]) if ($(id)) $(id).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v) === String(opt[key])));
    document.querySelectorAll('#edShapes [data-shape]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.shape === opt.shape));
    for (const [id, key, f] of [['#edSize', 'size', (v) => `${fmt(v)} cm`], ['#edRot', 'rot', (v) => `${v}°`], ['#edGap', 'gap', (v) => `${fmt(v)} × koko`]]) { $(id).value = opt[key]; $(id + 'V').textContent = f(opt[key]); }
    $('#edJitter').checked = opt.jitter;
  }
  const stepCells = () => (alt ? 0 : opt.len * GRID);
  const snapGrid = (p) => { const s = stepCells(); return s ? [Math.round(p[0] / s) * s, Math.round(p[1] / s) * s] : p; };
  function rulerPoint(p) {
    const pts = ruler ? ruler.pts : [];
    if (pts.length > 2 && Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) * k < 12) return pts[0];
    return snapRulerPoint(p, pts, stepCells(), alt ? 0 : opt.ang);
  }
  function rulerPolys(pts, closed) {
    if (opt.width > 0) return stripPolys(closed ? [...pts, pts[0]] : pts, opt.width * GRID);
    return pts.length > 2 ? [pts] : [];
  }
  function finishRuler(closed = false) {
    if (!ruler) return;
    const pts = ruler.pts.filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1e-6);
    ruler = null;
    commitMany(rulerPolys(pts, closed));
    render();
  }
  function stampAt(p) { baseVer++; fillPolygon(layer(), placeShape(opt.shape, p[0], p[1], opt.size * GRID, opt.rot), st.mode); stampLast = p; }
  function patternFill(a, b) {
    const L = layer(), tmp = { w: L.w, h: L.h, cut: new Uint8Array(L.w * L.h) };
    for (const poly of patternShapes(a[0], a[1], b[0], b[1], { ...opt, size: opt.size * GRID }, patSeed)) fillPolygon(tmp, poly, 1);
    const x0 = Math.max(0, Math.round(Math.min(a[0], b[0]))), x1 = Math.min(L.w, Math.round(Math.max(a[0], b[0])));
    const y0 = Math.max(0, Math.round(Math.min(a[1], b[1]))), y1 = Math.min(L.h, Math.round(Math.max(a[1], b[1])));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * L.w + x; if (tmp.cut[i]) L.cut[i] = st.mode; }
    patSeed++;
  }
  function render() {
    const L = layer(), W = L.w * k, H = L.h * k;
    const key = `${baseVer}|${st.cur}|${st.layers.length}|${L.w}x${L.h}`;
    if (!base || base.key !== key) {
      // other layers ghosted for registration, current layer, islands highlighted: at 1 px per cell
      if (!base || base.cv.width !== L.w || base.cv.height !== L.h) base = { cv: Object.assign(document.createElement('canvas'), { width: L.w, height: L.h }) };
      const bx = base.cv.getContext('2d');
      const img = bx.createImageData(L.w, L.h), d = img.data;
      st.layers.forEach((O, i) => { if (i !== st.cur && O.w === L.w && O.h === L.h) paintLayer(d, O, 120, 200, 255, 0.18); });
      paintLayer(d, L, 0xb5, 0x8a, 0x5a, 1);
      for (const comp of islands) for (const i of comp) { const o = i * 4; d[o] = 255; d[o + 1] = 225; d[o + 2] = 77; d[o + 3] = 230; }
      bx.putImageData(img, 0, 0);
      base.key = key;
    }
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(base.cv, 0, 0, W, H);
    // registration marks
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
    for (const [x, y] of [[12, 12], [W - 12, 12], [12, H - 12], [W - 12, H - 12]]) { ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y); ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.stroke(); }
    // snap grid: faint points every length step
    const sc = stepCells();
    if (sc && ['ruler', 'rect', 'ellipse', 'pattern'].includes(st.tool) && sc * k >= 7) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      const big = Math.max(1, Math.round(25 / opt.len));
      for (let gy = 0, iy = 0; gy <= L.h + 0.01; gy += sc, iy++) for (let gx = 0, ix = 0; gx <= L.w + 0.01; gx += sc, ix++) {
        const r = ix % big === 0 && iy % big === 0 ? 2 : 1;
        ctx.fillRect(gx * k - r / 2, gy * k - r / 2, r, r);
      }
    }
    // preview
    ctx.strokeStyle = st.mode ? '#ff2d95' : '#3ddc84'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    const outline = (pts, close = true) => { if (!pts || pts.length < 2) return; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * k, y * k) : ctx.moveTo(x * k, y * k))); if (close) ctx.closePath(); ctx.stroke(); };
    const pts = previewPts();
    if (pts && pts.length > 1) outline(pts, st.tool !== 'poly');
    let label = null;
    if (st.tool === 'ruler' && hover) {
      const cur = rulerPoint(hover), rp = ruler ? [...ruler.pts, cur] : [cur];
      ctx.fillStyle = st.mode ? '#ff2d95' : '#3ddc84';
      if (rp.length > 1) {
        if (opt.width > 0) { ctx.globalAlpha = 0.25; for (const q of rulerPolys(rp, false)) { ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x * k, y * k) : ctx.moveTo(x * k, y * k))); ctx.fill(); } ctx.globalAlpha = 1; }
        ctx.setLineDash([]); outline(rp, false); ctx.setLineDash([5, 4]);
        const a = rp[rp.length - 2], dx = cur[0] - a[0], dy = cur[1] - a[1];
        let deg = Math.round(-Math.atan2(dy, dx) * 180 / Math.PI); if (deg < 0) deg += 360;
        label = `${fmt(Math.hypot(dx, dy) / GRID)} cm · ${deg}°`;
      }
      for (const [x, y] of rp) { ctx.beginPath(); ctx.arc(x * k, y * k, 3.5, 0, 7); ctx.fill(); }
      if (ruler && ruler.pts.length > 2 && cur === ruler.pts[0]) { ctx.beginPath(); ctx.arc(cur[0] * k, cur[1] * k, 8, 0, 7); ctx.stroke(); }
    }
    if (st.tool === 'stamp' && hover) outline(placeShape(opt.shape, hover[0], hover[1], opt.size * GRID, opt.rot, () => 0.5));
    if (st.tool === 'pattern' && drawing) {
      const [a, b] = [drawing.a, drawing.b];
      const list = patternShapes(a[0], a[1], b[0], b[1], { ...opt, size: opt.size * GRID }, patSeed, 600);
      ctx.save(); ctx.beginPath(); ctx.rect(Math.min(a[0], b[0]) * k, Math.min(a[1], b[1]) * k, Math.abs(b[0] - a[0]) * k, Math.abs(b[1] - a[1]) * k); ctx.clip();
      ctx.lineWidth = 1; ctx.setLineDash([]); for (const q of list) outline(q); ctx.restore();
      ctx.lineWidth = 2; ctx.setLineDash([5, 4]); outline([a, [b[0], a[1]], b, [a[0], b[1]]]);
    }
    if (drawing && ['rect', 'ellipse', 'pattern'].includes(st.tool)) label = `${fmt(Math.abs(drawing.b[0] - drawing.a[0]) / GRID)} × ${fmt(Math.abs(drawing.b[1] - drawing.a[1]) / GRID)} cm`;
    ctx.setLineDash([]);
    if (label && hover) {
      ctx.font = '600 13px "Barlow Condensed", sans-serif';
      const tw = ctx.measureText(label).width, lx = Math.min(W - tw - 14, hover[0] * k + 14), ly = Math.max(18, hover[1] * k - 12);
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(lx - 5, ly - 13, tw + 10, 18);
      ctx.fillStyle = '#fff'; ctx.fillText(label, lx, ly);
    }
    ctx.fillStyle = '#ddd'; ctx.font = '600 12px "Barlow Condensed", sans-serif';
    ctx.fillText(`${st.wCm} × ${st.hCm} cm · kerros ${st.cur + 1}/${st.layers.length}${alt ? ' · vapaa (Alt)' : ''}`, 26, H - 8);
  }
  // Source-over of one layer's card (uncut cells) into RGBA d, with a little cardboard speckle.
  function paintLayer(d, L, r, g, b, a) {
    const cut = L.cut;
    for (let i = 0; i < cut.length; i++) {
      if (cut[i]) continue;
      const o = i * 4, t = ((i * 7) % 5) * 3;
      const da = d[o + 3] / 255, oa = a + da * (1 - a);
      if (oa <= 0) continue;
      d[o] = ((r - t) * a + d[o] * da * (1 - a)) / oa; d[o + 1] = ((g - t) * a + d[o + 1] * da * (1 - a)) / oa; d[o + 2] = ((b - t) * a + d[o + 2] * da * (1 - a)) / oa; d[o + 3] = oa * 255;
    }
  }
  function previewPts() {
    if (st.tool === 'poly' && poly) return hover ? [...poly, hover] : poly;
    if (!drawing || drawing.stamp) return null;
    if (st.tool === 'free') return drawing.pts;
    const [x0, y0] = drawing.a, [x1, y1] = drawing.b;
    if (st.tool === 'rect') return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    if (st.tool === 'pattern') return null;
    if (st.tool === 'ellipse') return ellipsePts((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2);
    return null;
  }
  const cell = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  const pushUndo = () => { st.undo.push({ cur: st.cur, cut: layer().cut.slice() }); if (st.undo.length > 40) st.undo.shift(); };
  function commit(pts) { if (pts && pts.length >= 3) commitMany([pts]); }
  function commitMany(polys) {
    polys = polys.filter((q) => q && q.length >= 3);
    if (!polys.length) return;
    pushUndo();
    for (const q of polys) fillPolygon(layer(), q, st.mode);
    syncTools(); render();
  }
  cv.addEventListener('pointerdown', (e) => {
    if (!st || e.button !== 0) return;
    cv.setPointerCapture(e.pointerId);
    alt = e.altKey;
    const p = cell(e);
    if (st.tool === 'ruler') {
      const q = rulerPoint(p);
      if (ruler && ruler.pts.length > 2 && q === ruler.pts[0]) { finishRuler(true); return; }
      const last = ruler && ruler.pts[ruler.pts.length - 1];
      if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 1e-6) { finishRuler(false); return; } // click the last point again = done
      ruler = ruler ? { pts: [...ruler.pts, q] } : { pts: [q] }; render(); return;
    }
    if (st.tool === 'stamp') { pushUndo(); stampAt(p); drawing = { stamp: true }; render(); return; }
    if (st.tool === 'pattern' || st.tool === 'rect' || st.tool === 'ellipse') { const q = snapGrid(p); drawing = { a: q, b: q, pts: [q] }; render(); return; }
    if (st.tool === 'poly') {
      if (poly && poly.length > 2 && Math.hypot(p[0] - poly[0][0], p[1] - poly[0][1]) * k < 10) { commit(poly); poly = null; render(); return; }
      poly = poly ? [...poly, p] : [p]; render(); return;
    }
    drawing = { a: p, b: p, pts: [p] };
  });
  cv.addEventListener('pointermove', (e) => {
    if (!st) return;
    const p = cell(e); hover = p; alt = e.altKey;
    if (drawing && drawing.stamp) {
      const d = Math.hypot(p[0] - stampLast[0], p[1] - stampLast[1]), gap = opt.size * GRID * opt.gap;
      if (d >= gap) { const n = Math.floor(d / gap); for (let i = 1; i <= n; i++) stampAt([stampLast[0] + (p[0] - stampLast[0]) * gap / d, stampLast[1] + (p[1] - stampLast[1]) * gap / d]); }
      render(); return;
    }
    if (drawing && ['rect', 'ellipse', 'pattern'].includes(st.tool)) { drawing.b = snapGrid(p); render(); return; }
    if (st.tool === 'ruler' || st.tool === 'stamp') { render(); return; }
    if (drawing) { drawing.b = p; if (st.tool === 'free') { const l = drawing.pts[drawing.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.6) drawing.pts.push(p); } }
    if (drawing || poly) render();
  });
  cv.addEventListener('pointerup', () => {
    if (!drawing) return;
    if (drawing.stamp) { drawing = null; syncTools(); render(); return; }
    if (st.tool === 'pattern') { const { a, b } = drawing; drawing = null; if (Math.abs(b[0] - a[0]) > 1 && Math.abs(b[1] - a[1]) > 1) { pushUndo(); patternFill(a, b); syncTools(); } render(); return; }
    const pts = previewPts(); drawing = null; commit(pts);
  });
  cv.addEventListener('pointerleave', () => { hover = null; if (st && (st.tool === 'ruler' || st.tool === 'stamp')) render(); });
  cv.addEventListener('dblclick', () => { if (poly && poly.length > 2) { commit(poly); poly = null; render(); } });
  dlg.addEventListener('keydown', (e) => {
    if (e.target.closest('input, select')) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
    if (e.key === 'Alt') { e.preventDefault(); if (!alt) { alt = true; render(); } return; }
    if (ruler) {
      if (e.code === 'Enter') { e.preventDefault(); finishRuler(false); return; }
      if (e.code === 'Escape') { e.preventDefault(); ruler = null; render(); return; }
      if (e.code === 'Backspace') { e.preventDefault(); ruler.pts.pop(); if (!ruler.pts.length) ruler = null; render(); return; }
    }
    if (st.tool === 'stamp' || st.tool === 'pattern') {
      if (e.code === 'KeyQ' || e.code === 'KeyW') { opt.rot = (opt.rot + (e.code === 'KeyQ' ? 345 : 15)) % 360; syncOpts(); render(); return; }
      if (e.code === 'BracketLeft' || e.code === 'BracketRight' || e.code === 'Minus' || e.code === 'Equal') { const up = e.code === 'BracketRight' || e.code === 'Equal'; opt.size = Math.min(120, Math.max(1, Math.round(opt.size * (up ? 1.25 : 0.8) * 2) / 2)); syncOpts(); render(); return; }
    }
    if (e.code === 'Enter' && poly) { e.preventDefault(); if (poly.length > 2) commit(poly); poly = null; render(); return; }
    if (e.code === 'Escape' && poly) { e.preventDefault(); poly = null; render(); return; }
    const t = { KeyF: 'free', KeyG: 'poly', KeyR: 'rect', KeyE: 'ellipse', KeyL: 'ruler', KeyM: 'stamp', KeyP: 'pattern' }[e.code];
    if (t) { st.tool = t; poly = null; ruler = null; drawing = null; syncTools(); render(); }
    if (e.code === 'KeyX') { st.mode ^= 1; syncTools(); }
  });
  dlg.addEventListener('keyup', (e) => { if (e.key === 'Alt') { e.preventDefault(); alt = false; render(); } });
  function undo() { const u = st.undo.pop(); if (!u) return; st.layers[u.cur].cut = u.cut; st.cur = u.cur; syncTools(); render(); }
  document.querySelectorAll('[data-et]').forEach((b) => (b.onclick = () => { st.tool = b.dataset.et; poly = null; ruler = null; drawing = null; syncTools(); render(); }));
  document.querySelectorAll('#edMode [data-mode]').forEach((b) => (b.onclick = () => { st.mode = +b.dataset.mode; syncTools(); }));
  $('#edAddLayer').onclick = () => { if (st.layers.length < 4) { st.layers.push(newLayer(st.wCm, st.hCm)); st.cur = st.layers.length - 1; syncTools(); render(); } };
  $('#edDelLayer').onclick = () => {
    if (st.layers.length <= 1) return;
    const i = st.cur;
    const go = () => {
      st.layers.splice(i, 1);
      st.undo = st.undo.filter((u) => u.cur !== i).map((u) => (u.cur > i ? { ...u, cur: u.cur - 1 } : u));
      st.cur = Math.min(i, st.layers.length - 1); ruler = null; drawing = null; poly = null;
      syncTools(); render();
    };
    if (!st.layers[i].cut.some((v) => v)) go();
    else { dlg.close(); actions.confirm(`Poista kerros ${i + 1}?`, 'Kerroksen leikkaukset poistuvat.', 'Poista').then((ok) => { dlg.showModal(); if (ok) go(); }); }
  };
  $('#edBridges').onclick = () => { st.undo.push({ cur: st.cur, cut: layer().cut.slice() }); addBridges(layer()); syncTools(); render(); };
  $('#edUndo').onclick = undo;
  $('#edClear').onclick = () => { st.undo.push({ cur: st.cur, cut: layer().cut.slice() }); layer().cut.fill(0); syncTools(); render(); };
  $('#edSheet').onchange = () => {
    const [w, hh] = $('#edSheet').value.split('x').map(Number);
    const empty = st.layers.every((L) => !L.cut.some((v) => v));
    const go = () => { st.wCm = w; st.hCm = hh; st.layers = st.layers.map(() => newLayer(w, hh)); st.cur = 0; st.undo = []; layout(); syncTools(); render(); };
    if (empty) go(); else { dlg.close(); actions.confirm('Vaihda koko?', 'Kokoa vaihdettaessa leikkaukset tyhjennetään.', 'Vaihda').then((ok) => { dlg.showModal(); if (ok) go(); else $('#edSheet').value = `${st.wCm}x${st.hCm}`; }); }
  };
  $('#edCancel').onclick = () => dlg.close();
  $('#edSave').onclick = () => {
    let fell = 0;
    for (const L of st.layers) for (const comp of findIslands(L)) { for (const i of comp) L.cut[i] = 1; fell++; }
    if (!st.layers.some((L) => L.cut.some((v) => v))) { app.toast('Leikkaa sapluunaan ensin jotain'); return; }
    const old = app.stencils.get(st.id);
    if (old) old.layers.forEach(forgetLayer);
    const s = { id: st.id, name: ($('#edName').value || 'Oma sapluuna').slice(0, 24), wCm: st.wCm, hCm: st.hCm, layers: st.layers };
    app.putStencil(s); app.curStencil = s.id;
    dlg.close(); actions.setTool('stencil');
    app.toast(fell ? `Tallennettu. ${fell} saareketta putosi irti, koska niillä ei ollut siltoja.` : 'Sapluuna tallennettu. Klikkaa seinää asettaaksesi sen.', 3200);
  };
  window.addEventListener('resize', () => { if (dlg.open) { layout(); render(); } });
  return { open };
}
export { GRID };
