// Luonnoskirja: the sketchbook mode. A paper spread, pencil and markers,
// short blackbook exercises with guides, a simple live rating and saving
// sketches to the gallery as kind 'luonnos'.
import { Pen, TOOLS, TOOL_BY_ID, MARKERS, SIZE_W, SIZE_H, PX_PER_MM, paintPaper, widthAt } from './pen.js';
import { TASKS, TASK_BY_ID, drawGuides } from './tasks.js';
import { gradeSketch, occFromAlpha, CELL_MM } from './grade.js';
import { gallery, newWorkId } from '../data/gallery.js';
import { load, save } from '../shared/storage.js';

const ICON = {
  pencil: '<svg viewBox="0 0 24 24"><path d="M4 20l1.2-4.6L16.5 4.1a2 2 0 0 1 2.9 0l.5.5a2 2 0 0 1 0 2.9L8.6 18.8z"/><path d="M14.5 6l3.5 3.5M4 20l4.6-1.2"/></svg>',
  fine: '<svg viewBox="0 0 24 24"><path d="M5 19l2-6 9-9 4 4-9 9z"/><path d="M5 19l-1.5 1.5M13 6l4 4"/></svg>',
  thick: '<svg viewBox="0 0 24 24"><rect x="8" y="2.5" width="8" height="13" rx="1.6" transform="rotate(35 12 9)"/><path d="M6.2 15.2l-2.7 5.3 5.3-2.7"/></svg>',
  marker: '<svg viewBox="0 0 24 24"><rect x="7.5" y="2" width="9" height="13" rx="2" transform="rotate(35 12 8.5)"/><path d="M5.6 15.6L3 21l6.2-1.4z"/></svg>',
  eraser: '<svg viewBox="0 0 24 24"><path d="M15.5 3.5l5 5L10 19H5l-2-2z"/><path d="M9 10l5 5M10 19h10"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 7H4V2M4.5 7A9 9 0 1 1 3 13"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M15 7h5V2M19.5 7A9 9 0 1 0 21 13"/></svg>',
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

export function createBook(app, actions, hooks = {}) {
  const state = load('blackbook', 1, { best: {}, tool: 'pencil', color: 'pinkki', size: 1, task: 'tagi10' });
  state.best ||= {};
  let task = TASK_BY_ID[state.task] || TASKS[2], G = null, grade = null;
  let tool = TOOL_BY_ID[state.tool] || TOOLS[0], color = MARKERS.find((m) => m.id === state.color) || MARKERS[3], size = state.size || 1;
  let strokes = [], redo = [], base = null, dirty = false, guidesOn = true, drawing = null, announced = 0, snaps = [];
  let root = null, pen = null, cv = {}, gc = null, occCv = null, ui = {};
  const persist = () => save('blackbook', 1, { best: state.best, tool: tool.id, color: color.id, size, task: task.id });

  function build() {
    root = el('section', 'overlay bbook'); root.id = 'bbook'; root.hidden = true; root.setAttribute('aria-label', 'Luonnoskirja');
    // header
    const head = el('header', 'ghead');
    const h2 = el('h2', 'gtitle', 'Luonnoskirja');
    ui.taskName = el('span', 'muted bb-sub');
    const row = el('div', 'row');
    ui.clear = btn('Tyhjennä aukeama', 'btn ghost', () => clearPage(true));
    ui.save = btn('Tallenna galleriaan', 'btn accent', () => openSave());
    ui.back = btn('Takaisin', 'btn ghost', () => close());
    ui.back.id = 'bbBack'; ui.save.id = 'bbSave';
    row.append(ui.clear, ui.save, ui.back);
    head.append(h2, ui.taskName, row);
    // tools
    const rail = el('aside', 'bb-rail');
    const tg = el('div', 'bb-tgroup'); tg.dataset.label = 'Välineet';
    ui.toolBtns = TOOLS.map((t) => {
      const b = el('button', 'bb-tool'); b.dataset.tool = t.id; b.title = `${t.name} (${t.key})`; b.setAttribute('aria-label', t.name);
      b.innerHTML = ICON[t.id]; const k = el('kbd', null, t.key); b.append(k);
      b.onclick = () => setTool(t.id);
      tg.append(b); return b;
    });
    const sg = el('div', 'bb-tgroup'); sg.dataset.label = 'Koko';
    ui.size = el('div', 'bb-size');
    const minus = btn('−', 'bb-mini', () => setSize(size / 1.25)), plus = btn('+', 'bb-mini', () => setSize(size * 1.25));
    minus.title = 'Pienempi ( [ )'; plus.title = 'Isompi ( ] )';
    ui.sizeDot = el('i'); ui.sizeVal = el('small');
    ui.size.append(minus, ui.sizeDot, plus); sg.append(ui.size, ui.sizeVal);
    const pg = el('div', 'bb-tgroup'); pg.dataset.label = 'Tussit';
    ui.sw = el('div', 'bb-swatches');
    ui.swBtns = MARKERS.map((m) => {
      const b = el('button', 'bb-sw'); b.style.setProperty('--c', m.hex); b.title = m.name; b.setAttribute('aria-label', m.name);
      b.onclick = () => { color = m; if (tool.id !== 'marker') setTool('marker'); else syncTools(); persist(); };
      ui.sw.append(b); return b;
    });
    pg.append(ui.sw);
    const hg = el('div', 'bb-tgroup'); hg.dataset.label = 'Historia';
    ui.undo = btn('', 'bb-tool small', () => undo()); ui.undo.innerHTML = ICON.undo; ui.undo.title = 'Kumoa (Ctrl+Z)'; ui.undo.setAttribute('aria-label', 'Kumoa');
    ui.redo = btn('', 'bb-tool small', () => redoOne()); ui.redo.innerHTML = ICON.redo; ui.redo.title = 'Tee uudelleen (Ctrl+Shift+Z)'; ui.redo.setAttribute('aria-label', 'Tee uudelleen');
    const hrow = el('div', 'bb-hrow'); hrow.append(ui.undo, ui.redo); hg.append(hrow);
    rail.append(tg, sg, pg, hg);
    // desk + spread
    const desk = el('div', 'bb-desk');
    ui.spread = el('div', 'bb-spread');
    for (const k of ['paper', 'guide', 'ink', 'live']) { const c = el('canvas', 'bb-' + k); c.width = SIZE_W; c.height = SIZE_H; cv[k] = c; ui.spread.append(c); }
    cv.live.id = 'bbLive';
    ui.cursor = el('div', 'bb-cursor'); ui.stamp = el('div', 'bb-stamp'); ui.note = el('div', 'bb-note');
    ui.spread.append(ui.cursor, ui.stamp);
    const elastic = el('div', 'bb-elastic');
    ui.spread.append(elastic);
    desk.append(ui.spread, ui.note);
    // side: current task + list
    const side = el('aside', 'bb-side');
    const card = el('div', 'bb-card');
    ui.tTitle = el('h3'); ui.tShort = el('p', 'muted small'); ui.steps = el('ol', 'bb-steps');
    ui.score = el('div', 'bb-score');
    ui.scoreNum = el('b'); ui.scoreStars = el('span', 'bb-stars'); ui.scoreLbl = el('small');
    ui.score.append(ui.scoreNum, ui.scoreStars, ui.scoreLbl);
    ui.meters = el('div', 'bb-meters');
    ui.toolHint = el('p', 'bb-hint');
    card.append(ui.tTitle, ui.tShort, ui.steps, ui.score, ui.meters);
    const list = el('div', 'bb-tasks'); list.append(el('h4', null, 'Blackbook-tehtävät'));
    ui.taskBtns = TASKS.map((t) => {
      const b = el('button', 'bb-task'); b.dataset.task = t.id;
      const n = el('b', null, t.name), s = el('small', null, t.short), st = el('span', 'bb-tstars');
      b.title = t.short; b.append(n, s, st); b.onclick = () => chooseTask(t.id); list.append(b); return b;
    });
    side.append(card, ui.toolHint, list);
    const main = el('div', 'bb-main'); main.append(rail, desk, side);
    root.append(head, main);
    document.body.append(root);

    paintPaper(cv.paper);
    pen = new Pen(cv.live, cv.ink);
    gc = cv.guide.getContext('2d');
    occCv = document.createElement('canvas'); occCv.width = Math.round(SIZE_W / PX_PER_MM / CELL_MM); occCv.height = Math.round(SIZE_H / PX_PER_MM / CELL_MM);
    bindPointer();
  }
  function btn(text, cls, fn) { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }

  // ---- tools ----
  function setTool(id) { tool = TOOL_BY_ID[id] || tool; syncTools(); persist(); }
  function setSize(s) { size = Math.max(0.4, Math.min(3, s)); syncTools(); persist(); }
  function syncTools() {
    ui.toolBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === tool.id)));
    ui.swBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(MARKERS[i] === color && tool.id === 'marker')));
    const w = widthAt(tool, size, 0.6) / PX_PER_MM;
    ui.sizeVal.textContent = `${w < 1 ? w.toFixed(1).replace('.', ',') : Math.round(w)} mm`;
    const d = Math.max(3, Math.min(26, widthAt(tool, size, 0.6) * 0.6));
    ui.sizeDot.style.width = ui.sizeDot.style.height = `${d}px`;
    ui.sizeDot.style.background = tool.id === 'marker' ? color.hex : tool.id === 'eraser' ? '#f3efe4' : '#1b1b1f';
    ui.toolHint.textContent = `${tool.name}: ${tool.hint}`;
    ui.undo.disabled = !strokes.length; ui.redo.disabled = !redo.length;
  }

  // ---- pointer drawing ----
  function toPage(e) {
    const r = cv.live.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * SIZE_W, (e.clientY - r.top) / r.height * SIZE_H, r.width / SIZE_W];
  }
  function bindPointer() {
    const L = cv.live;
    L.addEventListener('contextmenu', (e) => e.preventDefault());
    L.addEventListener('pointerdown', (e) => {
      if (drawing || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      L.setPointerCapture(e.pointerId);
      const t = e.pointerType === 'pen' && (e.buttons & 32) ? TOOL_BY_ID.eraser : tool;
      const [x, y] = toPage(e);
      drawing = { id: e.pointerId, pen: e.pointerType === 'pen', t, lx: x, ly: y, lt: e.timeStamp, p: 0.7 };
      L.style.opacity = t.op; L.style.mixBlendMode = t.blend === 'multiply' ? 'multiply' : 'normal';
      pen.begin({ t: t.id, c: color.hex, s: size, pts: [] });
      pen.add(x, y, pressure(e, x, y));
      hideStamp();
    });
    const move = (e) => {
      const [x, y, k] = toPage(e);
      moveCursor(x, y, k, e);
      if (!drawing || e.pointerId !== drawing.id) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) { const [cx, cy] = toPage(ev); if (Math.hypot(cx - drawing.lx, cy - drawing.ly) < 0.8) continue; pen.add(cx, cy, pressure(ev, cx, cy)); }
    };
    L.addEventListener('pointermove', move);
    const up = (e) => {
      if (!drawing || e.pointerId !== drawing.id) return;
      const s = pen.end(); drawing = null;
      L.style.opacity = 1;
      if (s && s.pts.length) { strokes.push(s); redo = []; dirty = true; checkpoint(); }
      regrade();
    };
    L.addEventListener('pointerup', up); L.addEventListener('pointercancel', up);
    L.addEventListener('pointerleave', () => { ui.cursor.style.opacity = 0; });
    L.addEventListener('pointerenter', () => { ui.cursor.style.opacity = 1; });
  }
  function pressure(e, x, y) {
    const d = drawing;
    let p;
    if (d.pen) p = Math.max(0.05, Math.min(1, e.pressure || 0.05));
    else if (d.t.id === 'pencil') {
      // mouse: a fast flick is lighter, a slow line darker
      const dt = Math.max(1, e.timeStamp - d.lt), v = Math.hypot(x - d.lx, y - d.ly) / dt;
      p = d.p = d.p * 0.75 + Math.max(0.3, Math.min(0.9, 0.95 - v * 0.09)) * 0.25;
    } else p = 0.6;
    d.lx = x; d.ly = y; d.lt = e.timeStamp;
    return p;
  }
  function moveCursor(x, y, k, e) {
    const t = drawing ? drawing.t : (e.pointerType === 'pen' && (e.buttons & 32) ? TOOL_BY_ID.eraser : tool);
    const w = Math.max(4, widthAt(t, size, 0.6) * k);
    const c = ui.cursor.style;
    c.width = c.height = `${w}px`; c.transform = `translate(${x * k - w / 2}px, ${y * k - w / 2}px)${t.chisel ? ' rotate(-46deg) scaleY(0.22)' : ''}`;
    ui.cursor.classList.toggle('erase', t.id === 'eraser');
  }

  // ---- history ----
  // every 10 strokes the ink is copied (three newest kept), so undo replays at most 9 strokes
  function checkpoint(n = strokes.length) {
    if (n % 10 !== 0 || !n || snaps.some((x) => x.n === n)) return;
    const old = snaps.length >= 3 ? snaps.shift() : null;
    const c = old ? old.cv : document.createElement('canvas'); c.width = SIZE_W; c.height = SIZE_H;
    const g = c.getContext('2d'); g.clearRect(0, 0, SIZE_W, SIZE_H); g.drawImage(cv.ink, 0, 0);
    snaps.push({ n, cv: c });
  }
  function rebuild() {
    const g = cv.ink.getContext('2d');
    g.clearRect(0, 0, SIZE_W, SIZE_H);
    snaps = snaps.filter((x) => x.n <= strokes.length);
    const sp = snaps[snaps.length - 1];
    let i = 0;
    if (sp) { g.drawImage(sp.cv, 0, 0); i = sp.n; } else if (base) g.drawImage(base.img, base.x, base.y);
    for (; i < strokes.length; i++) { pen.replay(strokes[i]); checkpoint(i + 1); }
  }
  function undo() { if (drawing || !strokes.length) return; redo.push(strokes.pop()); rebuild(); dirty = true; regrade(); }
  function redoOne() { if (drawing || !redo.length) return; const s = redo.pop(); strokes.push(s); pen.replay(s); checkpoint(); dirty = true; regrade(); }
  function clearPage(ask) {
    const go = () => { strokes = []; redo = []; base = null; snaps = []; dirty = false; announced = 0; cv.ink.getContext('2d').clearRect(0, 0, SIZE_W, SIZE_H); regrade(); };
    if (ask && (strokes.length || base)) return actions.confirm('Tyhjennä aukeama?', 'Kaikki tällä aukeamalla häviää. Tallenna se ensin galleriaan, jos haluat säilyttää sen.', 'Tyhjennä').then((ok) => ok && go());
    go();
  }

  // ---- task and rating ----
  function chooseTask(id, force = false) {
    const t = TASK_BY_ID[id]; if (!t) return;
    const apply = () => { task = t; persist(); if (!force) clearPage(false); setupTask(); };
    if (!force && t !== task && dirty && strokes.length) {
      return actions.confirm('Uusi aukeama?', `"${t.name}" aloitetaan tyhjälle aukeamalle. Tallentamaton luonnos häviää.`, 'Aloita').then((ok) => ok && apply());
    }
    if (!force && t === task) return;
    apply();
  }
  function setupTask() {
    G = task.build({ word: app.settings.writer || '' });
    ui.taskName.textContent = task.name;
    ui.tTitle.textContent = task.name; ui.tShort.textContent = task.short;
    ui.steps.replaceChildren(...task.steps.map((s) => el('li', null, s)));
    ui.taskBtns.forEach((b) => { const id = b.dataset.task, best = state.best[id]; b.setAttribute('aria-pressed', String(id === task.id)); b.querySelector('.bb-tstars').textContent = TASK_BY_ID[id].free ? '' : best != null ? `${starStr(starsOfScore(best))} ${best}` : ''; });
    announced = 0;
    drawGuideLayer(new Set());
    regrade();
  }
  function starsOfScore(s) { return s >= 95 ? 3 : s >= 80 ? 2 : s >= 60 ? 1 : 0; }
  let lastDone = '';
  function drawGuideLayer(done) {
    gc.setTransform(1, 0, 0, 1, 0, 0); gc.clearRect(0, 0, SIZE_W, SIZE_H);
    gc.setTransform(PX_PER_MM, 0, 0, PX_PER_MM, 0, 0);
    drawGuides(gc, G, done);
    gc.setTransform(1, 0, 0, 1, 0, 0);
  }
  function occupancy() {
    const g = occCv.getContext('2d', { willReadFrequently: true });
    g.clearRect(0, 0, occCv.width, occCv.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(cv.ink, 0, 0, occCv.width, occCv.height);
    return occFromAlpha(g.getImageData(0, 0, occCv.width, occCv.height).data, occCv.width, occCv.height);
  }
  function stats() {
    const used = new Set(strokes.filter((s) => s.t !== 'eraser').map((s) => s.t));
    return { strokes: strokes.filter((s) => s.t !== 'eraser').length, tools: used.size, used: [...used] };
  }
  function regrade() {
    syncTools();
    const occ = occupancy(), st = stats();
    grade = gradeSketch(occ, G, task, st);
    grade.occ = occ;
    const done = new Set(grade.zones.map((z, i) => (z.ok ? i : -1)).filter((i) => i >= 0));
    const key = [...done].join(',');
    if (key !== lastDone) { lastDone = key; drawGuideLayer(done); }
    renderScore(st);
    if (!task.free && strokes.length) {
      const prev = state.best[task.id] ?? -1;
      if (grade.score > prev) { state.best[task.id] = grade.score; persist(); const b = ui.taskBtns.find((x) => x.dataset.task === task.id); if (b) b.querySelector('.bb-tstars').textContent = `${starStr(grade.stars)} ${grade.score}`; }
      if (grade.stars >= 2 && grade.stars > announced) { announced = grade.stars; showStamp(grade.stars === 3 ? 'Täysi sivu!' : 'Hyvä sivu!'); hooks.onGrade?.(task, grade); }
    }
  }
  function renderScore(st) {
    if (task.free) {
      ui.scoreNum.textContent = String(st.strokes); ui.scoreStars.textContent = ''; ui.scoreLbl.textContent = 'vetoa';
      ui.meters.replaceChildren(meter('Peitto', Math.min(1, grade.cover * 3), `${Math.round(grade.cover * 100)} %`));
      return;
    }
    ui.scoreNum.textContent = String(grade.score); ui.scoreStars.textContent = starStr(grade.stars); ui.scoreLbl.textContent = '/ 100';
    ui.score.dataset.stars = grade.stars;
    const m = [
      meter(`Osiot valmiina ${grade.done}/${grade.zones.length}`, grade.comp, `${Math.round(grade.comp * 100)} %`),
      meter(`Vetoja ${st.strokes}/${task.minStrokes}`, Math.min(1, st.strokes / task.minStrokes), ''),
    ];
    if (task.minTools) m.push(meter(`Välineitä ${st.tools}/${task.minTools}`, Math.min(1, st.tools / task.minTools), ''));
    ui.meters.replaceChildren(...m);
  }
  function meter(label, f, right) {
    const r = el('div', 'bb-meter'); const top = el('div', 'bb-mtop'); top.append(el('span', null, label), el('span', null, right));
    const bar = el('div', 'bb-bar'); const i = el('i'); i.style.width = `${Math.round(f * 100)}%`; if (f >= 1) i.className = 'full'; bar.append(i);
    r.append(top, bar); return r;
  }
  let stampT = 0;
  function showStamp(text) {
    ui.stamp.textContent = text; ui.stamp.classList.remove('on'); void ui.stamp.offsetWidth; ui.stamp.classList.add('on');
    clearTimeout(stampT); stampT = setTimeout(hideStamp, 2600);
  }
  function hideStamp() { ui.stamp.classList.remove('on'); }
  let noteT = 0;
  function note(text) { ui.note.textContent = text; ui.note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => ui.note.classList.remove('on'), 2400); }

  // ---- export ----
  function inkBox() {
    const o = grade.occ, k = CELL_MM * PX_PER_MM;
    let x0 = o.w, y0 = o.h, x1 = -1, y1 = -1;
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.data[y * o.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const pad = 12, x = Math.max(0, x0 * k - pad), y = Math.max(0, y0 * k - pad);
    return { x, y, w: Math.min(SIZE_W, (x1 + 1) * k + pad) - x, h: Math.min(SIZE_H, (y1 + 1) * k + pad) - y };
  }
  function composite(withGuides = false) {
    const c = document.createElement('canvas'); c.width = SIZE_W; c.height = SIZE_H;
    const g = c.getContext('2d'); g.drawImage(cv.paper, 0, 0); if (withGuides) g.drawImage(cv.guide, 0, 0); g.drawImage(cv.ink, 0, 0);
    return c;
  }
  function thumbOf(full) {
    const t = document.createElement('canvas'); t.width = 640; t.height = 320;
    const g = t.getContext('2d'); g.fillStyle = '#2a2724'; g.fillRect(0, 0, 640, 320);
    const s = Math.min(620 / SIZE_W, 304 / SIZE_H), w = SIZE_W * s, h = SIZE_H * s;
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
    g.imageSmoothingQuality = 'high'; g.drawImage(full, (640 - w) / 2, (320 - h) / 2, w, h);
    return t.toDataURL('image/jpeg', 0.85);
  }
  const blobOf = (c) => new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
  async function saveSketch(title) {
    const box = inkBox(); if (!box) throw new Error('empty');
    const full = composite(true), st = stats();
    const ink = document.createElement('canvas'); ink.width = Math.round(box.w); ink.height = Math.round(box.h);
    ink.getContext('2d').drawImage(cv.ink, box.x, box.y, box.w, box.h, 0, 0, ink.width, ink.height);
    const work = {
      id: newWorkId(), kind: 'luonnos', title, tag: app.settings.writer || '', created: Date.now(),
      task: task.id, taskName: task.name, score: task.free ? null : grade.score, stars: task.free ? null : grade.stars,
      stats: { strokes: st.strokes, tools: st.used }, thumb: thumbOf(full), png: await blobOf(full), ink: await blobOf(ink),
      inkBox: { x: box.x, y: box.y, w: ink.width, h: ink.height }, w: SIZE_W, h: SIZE_H,
    };
    await gallery.add(work);
    dirty = false;
    hooks.onSave?.(work);
    return work;
  }

  // ---- save dialog ----
  let dlg = null;
  async function openSave() {
    if (!gallery.available) return note('Galleria ei ole käytettävissä tässä selaimessa');
    if (!inkBox()) return note('Aukeama on tyhjä. Piirrä ensin jotain.');
    if (!dlg) {
      dlg = el('dialog', 'dlg bb-dlg'); dlg.id = 'dlgBbSave';
      document.body.append(dlg);
    }
    let n = 1; try { n = (await gallery.list()).filter((w) => w.kind === 'luonnos').length + 1; } catch { /* empty */ }
    const h = el('h2', null, 'Tallenna luonnos');
    const img = el('img', 'bb-prev'); img.alt = ''; img.src = thumbOf(composite(true));
    const f = el('label', 'field'); f.append(el('span', null, 'Nimi'));
    const inp = el('input'); inp.id = 'bbTitle'; inp.maxLength = 60; inp.value = `${task.free ? 'Luonnos' : task.name} #${n}`; f.append(inp);
    const info = el('p', 'muted small', task.free ? `${stats().strokes} vetoa` : `Arvio ${grade.score}/100 ${starStr(grade.stars)} · ${stats().strokes} vetoa`);
    const row = el('div', 'row end');
    const cancel = btn('Peruuta', 'btn ghost', () => dlg.close());
    const ok = btn('Tallenna', 'btn accent', async () => {
      ok.disabled = true;
      try {
        const w = await saveSketch(inp.value.trim() || 'Nimetön luonnos');
        showSaved(w);
      } catch { dlg.close(); note('Tallennus epäonnistui. Selaimen tila voi olla täynnä.'); }
    });
    ok.id = 'bbSaveOk';
    inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } };
    row.append(cancel, ok);
    dlg.replaceChildren(h, img, f, info, row);
    dlg.showModal(); inp.select();
  }
  function showSaved(w) {
    const h = el('h2', null, 'Tallennettu');
    const p = el('p', null, `"${w.title}" on nyt blackbookissa luonnoksena. Voit viedä sen seinälle haaleaksi referenssiksi maalatessa.`);
    const row = el('div', 'row end');
    const stay = btn('Jatka piirtämistä', 'btn ghost', () => dlg.close());
    const wall = btn('Vie seinälle', 'btn accent', () => { dlg.close(); close(true); hooks.useOnWall?.(w); });
    wall.id = 'bbToWall';
    row.append(stay, wall);
    dlg.replaceChildren(h, p, row);
    wall.focus();
  }

  // ---- keyboard while open ----
  function onKey(e) {
    if (!root || root.hidden) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    e.stopImmediatePropagation();
    const ctrl = e.ctrlKey || e.metaKey, k = e.code;
    const t = TOOLS.find((x) => x.key === e.key.toUpperCase());
    if (k === 'Escape') { e.preventDefault(); close(); }
    else if (ctrl && k === 'KeyZ') { e.preventDefault(); if (e.shiftKey) redoOne(); else undo(); }
    else if (ctrl && k === 'KeyY') { e.preventDefault(); redoOne(); }
    else if (ctrl && k === 'KeyS') { e.preventDefault(); openSave(); }
    else if (!ctrl && t) { e.preventDefault(); setTool(t.id); }
    else if (k === 'BracketLeft') { e.preventDefault(); setSize(size / 1.25); }
    else if (k === 'BracketRight') { e.preventDefault(); setSize(size * 1.25); }
    else if (k === 'KeyG') { e.preventDefault(); guidesOn = !guidesOn; cv.guide.style.opacity = guidesOn ? 1 : 0; note(guidesOn ? 'Apuviivat näkyvissä' : 'Apuviivat piilossa (G)'); }
  }
  window.addEventListener('keydown', onKey, true);

  // ---- open / close ----
  function open(taskId) {
    if (!root) { build(); setupTask(); }
    if (taskId && TASK_BY_ID[taskId] && taskId !== task.id) chooseTask(taskId);
    else if (!strokes.length && !base) setupTask(); // tag may have changed
    root.hidden = false; app.overlay = 'bbook';
    root.classList.remove('in'); void root.offsetWidth; root.classList.add('in');
    syncTools();
  }
  function close(toStudio = false) {
    if (!root) return;
    root.hidden = true; if (app.overlay === 'bbook') app.overlay = null;
    if (!toStudio) actions.showMenu();
  }
  // continue a saved sketch: its ink becomes the page's base layer
  async function loadSketch(work) {
    if (!root) { build(); }
    const img = await blobToImage(work.ink);
    task = TASK_BY_ID[work.task] || TASKS[0]; persist();
    strokes = []; redo = []; snaps = []; dirty = false;
    base = { img, x: work.inkBox?.x || 0, y: work.inkBox?.y || 0 };
    setupTask(); rebuild(); regrade(); open();
  }
  return {
    open, close, loadSketch, isOpen: () => !!root && !root.hidden,
    // career 'luonnos' missions: open a task on an empty spread
    startFresh(taskId) { if (!root) build(); if (TASK_BY_ID[taskId]) task = TASK_BY_ID[taskId]; persist(); setupTask(); clearPage(false); open(); },
    // for tests and other features
    get state() { return { task: task.id, tool: tool.id, color: color.id, size, strokes: strokes.length, redo: redo.length, grade: grade && { score: grade.score, stars: grade.stars, done: grade.done, zones: grade.zones.length } }; },
    tasks: TASKS,
    zones: () => (G ? G.zones.map((z) => ({ ...z })) : []),
  };
}

export function blobToImage(blob) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = (e) => { URL.revokeObjectURL(url); rej(e); };
    img.src = url;
  });
}
