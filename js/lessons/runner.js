import { ALL, BY_ID, LESSONS, STYLES, LEVELS, STYLE_GROUPS, styleWord } from './catalog.js';
import { rasterize, contours } from './shapes.js';
import { StrokePlayer, paintNow } from './painter.js';
import { grade, classify, measureLines, starsFor } from './grade.js';
import { PaintEngine } from '../paint/engine.js';
import { SURFACE_BY_ID, bakeWall } from '../surfaces/index.js';
import { compositeRegion } from '../render/compositor.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { CAP_BY_ID } from '../data/caps.js';
import { WET_BY_ID } from '../data/wettools.js';
const capName = (id) => (CAP_BY_ID[id] || WET_BY_ID[id] || { name: id }).name;
import { load, save } from '../shared/storage.js';
import { $ } from '../ui/panels.js';

// Lessons mode: lesson list overlay, step-by-step lesson card on the stage,
// model playback, guides and grading.
const PLAN_PPC = 3;
const THUMB_V = 3;
const yieldUI = () => new Promise((r) => setTimeout(r, 0));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const starEl = (n, max = 3) => { const s = el('span', 'stars'); for (let k = 0; k < max; k++) s.append(el('i', k < n ? 'on' : '', '★')); return s; };

export function createLearn(app, view, actions) {
  const ov = $('#learn');
  let tab = 'path';
  let pathLv = localStorage.getItem('lessonLevel') == null ? null : Number(localStorage.getItem('lessonLevel'));
  let styleGrp = localStorage.getItem('styleGroup') || 'all';
  let progress = load('lessons', 1, {});
  const plans = new Map();   // key -> { B, Z, D }
  const thumbs = new Map();  // key -> dataURL
  let cur = null;            // active lesson state

  const wordFor = (les) => (les.track === 'style' ? styleWord(app.settings.writer) : '');
  const keyOf = (les) => `${les.id}:${wordFor(les)}`;

  // ---------- planning ----------
  function plan(les) {
    const key = keyOf(les);
    if (plans.has(key)) return plans.get(key);
    const B = les.build({ word: wordFor(les) });
    const Z = {};
    for (const [k, sh] of Object.entries(B.shapes)) Z[k] = rasterize(sh, B.region, PLAN_PPC);
    const D = {};
    for (const [k, v] of Object.entries(B.data || {})) D[k] = typeof v === 'function' ? v(Z) : v;
    const p = { B, Z, D, key };
    plans.set(key, p);
    return p;
  }
  const phaseStrokes = (p, k) => p.B.phases[k].model(p.Z, p.D);

  // headless model render: images after each phase (and calibration engines)
  function regionEngine(B, ppc) {
    const W = Math.round(B.region.w * ppc), H = Math.round(B.region.h * ppc);
    const wall = B.wallFor ? B.wallFor(ppc, app.eng?.wall) : bakeWall(SURFACE_BY_ID[B.wall || 'buff'], W, H, ppc, (B.seed ?? 7) + 101); // wallFor: a lesson about the wall shows its own pipe, lamp or ribs (packs/taitavat.js)
    return new PaintEngine(wall, { seed: 5 });
  }
  function snap(eng) {
    const c = document.createElement('canvas'); c.width = eng.W; c.height = eng.H;
    const g = c.getContext('2d'), img = g.createImageData(eng.W, eng.H);
    compositeRegion(eng, img.data, 0, 0, eng.W, eng.H, { masks: false });
    g.putImageData(img, 0, 0);
    return c;
  }
  async function renderModel(p, ppc = 2) {
    if (p.images) return p.images;
    const { B } = p, eng = regionEngine(B, ppc), off = { offX: -B.region.x, offY: -B.region.y, dt: 1 / 120 };
    if (B.prep) paintNow(eng, B.prep(p.Z, p.D), B.cans, { ...off, settle: 200 });
    const images = [];
    for (let k = 0; k < B.phases.length; k++) {
      await yieldUI();
      paintNow(eng, phaseStrokes(p, k), B.cans, { ...off, settle: 300 });
      eng.now += 30;
      images.push(snap(eng));
    }
    p.images = images;
    return images;
  }
  async function thumbFor(les) {
    const key = keyOf(les);
    if (thumbs.has(key)) return thumbs.get(key);
    const lk = `lthumb:${THUMB_V}:${key}`;
    let url = load(lk, 1, null);
    if (!url) {
      const p = plan(les);
      const imgs = await renderModel(p, 1.5);
      const c = imgs[imgs.length - 1], t = document.createElement('canvas');
      t.width = 360; t.height = Math.round(360 * c.height / c.width);
      t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      url = t.toDataURL('image/jpeg', 0.72);
      save(lk, 1, url);
      p.images = null; // thumbnails are low-res; lessons render their own
    }
    thumbs.set(key, url);
    return url;
  }
  // width targets: the model's own line widths at the player's resolution
  async function calibrate(p, k) {
    const ph = p.B.phases[k];
    const cks = ph.checks.filter((c) => c.type === 'width' && c.cal);
    if (!cks.length) return {};
    p.cal = p.cal || {};
    const ck0 = `${k}:${app.eng.ppc}`;
    if (p.cal[ck0]) return p.cal[ck0];
    await yieldUI();
    const eng = regionEngine(p.B, app.eng.ppc);
    paintNow(eng, phaseStrokes(p, k), p.B.cans, { offX: -p.B.region.x, offY: -p.B.region.y });
    const Lr = { region: { x: 0, y: 0, w: p.B.region.w, h: p.B.region.h }, cans: p.B.cans };
    const C = classify(eng, Lr);
    const out = {};
    for (const ck of cks) {
      const guide = ck.guide.map((poly) => poly.map(([x, y]) => [x - p.B.region.x, y - p.B.region.y]));
      const r = measureLines(C, Lr, guide, ck.color, 1.5);
      out[ck.id] = r.n ? r.mean : 1;
    }
    p.cal[ck0] = out;
    return out;
  }

  // ---------- list overlay ----------
  function show() { ov.hidden = false; app.overlay = 'learn'; render(); }
  function hide() { ov.hidden = true; if (app.overlay === 'learn') app.overlay = null; }
  function totals() {
    let s = 0; for (const l of ALL) s += progress[l.id]?.stars || 0;
    return `${s} / ${ALL.length * 3} tähteä`;
  }
  let renderGen = 0;
  async function render() {
    $('#lProg').textContent = totals();
    for (const b of ov.querySelectorAll('[data-t]')) b.setAttribute('aria-pressed', String(b.dataset.t === tab));
    const body = $('#lBody'); body.replaceChildren();
    const gen = ++renderGen;
    const jobs = [];
    const card = (les, num) => {
      const p = progress[les.id];
      const b = el('button', 'lcard');
      const img = el('img'); img.alt = ''; jobs.push([les, img]);
      const t = el('b', '', les.title);
      const sm = el('small', '', les.short);
      const foot = el('div', 'lfoot');
      let nPh = '';
      try { nPh = les.build({ word: wordFor(les) }).phases.length; } catch { /* ignore */ }
      foot.append(starEl(p?.stars || 0), el('span', 'muted small', nPh > 1 ? `${nPh} vaihetta` : '1 vaihe'));
      if (num) b.append(el('span', 'lnum', String(num)));
      b.append(img, t, sm, foot);
      b.onclick = () => start(les.id);
      return b;
    };
    // chips: one level / style group at a time, so the list stays short
    const chips = el('div', 'lchips');
    const chip = (label, sub, on, fn) => { const b = el('button', 'lchip'); b.setAttribute('aria-pressed', String(on)); b.append(el('span', '', label)); if (sub) b.append(el('small', '', sub)); b.onclick = fn; chips.append(b); };
    const starsOf = (list) => `${list.reduce((a, l) => a + (progress[l.id]?.stars || 0), 0)}/${list.length * 3} ★`;
    const grouped = (list, numOf) => {
      const out = el('div');
      let cur = null, grid = null;
      for (const les of list) {
        if (les.group !== cur) { cur = les.group; out.append(el('h4', 'lsub', cur)); grid = el('div', 'lgrid'); out.append(grid); }
        grid.append(card(les, numOf ? numOf(les) : 0));
      }
      return out;
    };
    if (tab === 'path') {
      if (pathLv == null || !LEVELS.some((l) => l.n === pathLv)) {
        const first = LESSONS.find((l) => !(progress[l.id]?.stars));
        pathLv = first ? first.level : LEVELS[0].n;
      }
      for (const lv of LEVELS) { const list = LESSONS.filter((l) => l.level === lv.n); chip(lv.n === 0 ? 'Toistot' : `Taso ${lv.n}: ${lv.name}`, starsOf(list), lv.n === pathLv, () => { pathLv = lv.n; localStorage.setItem('lessonLevel', String(lv.n)); render(); }); }
      const lv = LEVELS.find((l) => l.n === pathLv);
      const sec = el('section', 'lsec');
      const h = el('h3', 'lhead'); h.append(el('span', 'ltag', lv.n === 0 ? 'Toistot' : `Taso ${lv.n}`), el('span', '', lv.name));
      sec.append(chips, h, el('p', 'muted small', lv.sub), grouped(LESSONS.filter((l) => l.level === lv.n), (les) => LESSONS.indexOf(les) + 1));
      body.append(sec);
    } else {
      const sec = el('section', 'lsec');
      const word = styleWord(app.settings.writer);
      if (styleGrp !== 'all' && !STYLE_GROUPS.includes(styleGrp)) styleGrp = 'all';
      chip('Kaikki', starsOf(STYLES), styleGrp === 'all', () => { styleGrp = 'all'; localStorage.setItem('styleGroup', 'all'); render(); });
      for (const g of STYLE_GROUPS) { const list = STYLES.filter((l) => l.group === g); chip(g, starsOf(list), styleGrp === g, () => { styleGrp = g; localStorage.setItem('styleGroup', g); render(); }); }
      const h = el('h3', 'lhead'); h.append(el('span', 'ltag', 'Tyylikoulu'), el('span', '', `Nimellä ${word}`));
      const note = el('p', 'muted small', app.settings.writer ? 'Tyylit tehdään omalla tagillasi (vaihda tagi gallerian tallennusikkunassa).' : 'Tyylit tehdään sanalla SPRAY. Kun tallennat teoksen galleriaan omalla tagillasi, tyylikoulu käyttää sitä.');
      sec.append(chips, h, note, grouped(STYLES.filter((l) => styleGrp === 'all' || l.group === styleGrp)));
      body.append(sec);
    }
    for (const [les, img] of jobs) {
      if (gen !== renderGen || ov.hidden) return;
      try { img.src = await thumbFor(les); } catch (e) { console.warn('thumb', les.id, e); }
    }
  }
  ov.addEventListener('click', (e) => { const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; render(); } });
  $('#lBack').onclick = () => { hide(); actions.showMenu(); };

  // ---------- running a lesson ----------
  const card = $('#lessonCard');
  async function start(id, keepWall = false, opts = {}) { // opts.helper: see "a helper paints some phases"
    const les = BY_ID[id]; if (!les) return;
    const p = plan(les);
    const { B } = p;
    hide();
    if (!keepWall || !cur) {
      const ok = await actions.changeWall(B.wall || 'buff', false, false, B.seed ?? 7, true);
      if (!ok) return show();
    } else {
      app.jumpHistory(0);
    }
    stopDemo();
    app.tiltDeg = 0; app.penTilt = null;
    app.setLessonCans(B.cans);
    for (const st of B.stencils || []) app.stencils.set(st.id, st);
    if (B.stencils) app.emit('stencils');
    // grading rasters at the engine's resolution
    const ppc = app.eng.ppc, G = {};
    for (const [k, sh] of Object.entries(B.shapes)) G[k] = rasterize(sh, B.region, ppc);
    if (B.prep && !keepWall) {
      app.toast('Valmistellaan seinää…', 1500);
      await yieldUI();
      const h = app.eng.history; app.eng.history = null;
      paintNow(app.eng, B.prep(p.Z, p.D), B.cans, { settle: 400 });
      app.eng.history = h; app.eng.now += 60;
    }
    app.resetHistory(); app.fullRedraw = true;
    cur = { les, p, G, phase: 0, scores: [], guides: true, ghost: false, helper: opts.helper || null };
    app.lesson = cur;
    actions.setTool('spray');
    view.fitRect(B.region);
    await enterPhase(0);
    renderImages();
  }
  async function renderImages() {
    const c = cur; if (!c) return;
    await renderModel(c.p);
    if (cur === c) { buildGuides(); renderCard(); }
  }
  async function enterPhase(k) {
    const c = cur;
    c.phase = k;
    const B = c.p.B, ph = B.phases[k];
    // a stencil lesson puts the sheet on the wall at its registration marks
    if (ph.place && !app.masks.some((m) => m.sid === ph.place.sid)) {
      const ppc = app.eng.ppc;
      app.addMask({ type: 'stencil', sid: ph.place.sid, layer: ph.place.layer || 0, x: ph.place.x * ppc, y: ph.place.y * ppc, rot: 0, scale: 1, liftCm: 0 });
      app.curStencil = ph.place.sid; app.selMask = null; app.emit('masks');
    }
    c.base = { drips: app.eng.dripCount, strokes: app.stats.strokes, sprayS: app.stats.sprayS, hist: app.history.undoStack.length, logN: app.slog.n };
    c.shakeAtFirst = undefined;
    c.cans = B.cans; app.selectCan(firstCan(B.phases[k]));
    if (B.angle != null) app.angle = B.angle;
    if (ph.dial != null) app.setSetting('capDial', ph.dial);
    buildGuides(); renderCard();
    if (c.helper?.phases.has(k)) return playHelper(); // someone else paints this phase
    c.targets = await calibrate(c.p, k);
    // show the model first, at real speed, then hand over to the player
    if (cur === c && c.phase === k && !c.auto && autoDemoOn() && !c.demoed?.[k]) { (c.demoed ||= {})[k] = true; playDemo(true); }
  }
  function autoDemoOn() { return app.settings.autoDemo !== false && !(new URLSearchParams(location.search).has('studio') && !new URLSearchParams(location.search).has('demo')); }
  function firstCan(ph) {
    const z = ph.show?.zones?.[0]?.[1] ?? ph.show?.lines?.find((l) => l.can != null)?.can;
    if (z != null) return z;
    const ck = ph.checks.find((x) => x.color != null && typeof x.color === 'number');
    return ck ? ck.color : 0;
  }
  app.on((w) => {
    if (!cur) return;
    if (w === 'demoEnd' && cur.helping) return helperDone();
    if (w && w.stroke && cur.shakeAtFirst === undefined) cur.shakeAtFirst = w.stroke.shake;
    if (w === 'demoEnd') {
      cur.demoDone = true; app.rebuildMasks(false, true); renderCard();
      if (cur.demoAuto) { const c = cur, k = c.phase; cur.demoAuto = false; setTimeout(() => { if (cur === c && c.phase === k && c.demoDone && !app.demo) { clearDemo(); app.toast('Sinun vuorosi – tee sama itse', 2200); } }, 1600); }
    }
    if (w === 'belt') markCans();
  });

  // ---------- guides drawn by the view ----------
  function buildGuides() {
    const c = cur; if (!c) return;
    const { B, Z, D } = c.p, ph = B.phases[c.phase];
    const col = (k) => (k == null ? '#ffffff' : COLOR_BY_ID[B.cans[k]?.colorId]?.hex || '#ffffff');
    const g = { region: B.region, zones: [], lines: [], labels: ph.show?.labels || [], dots: [] };
    // tinted zone image
    const R0 = Z[Object.keys(Z)[0]];
    const tint = document.createElement('canvas'); tint.width = R0.w; tint.height = R0.h;
    const tg = tint.getContext('2d'), img = tg.createImageData(R0.w, R0.h);
    for (const [key, k] of ph.show?.zones || []) {
      const R = Z[key]; if (!R) continue;
      const hex = col(k), r = parseInt(hex.slice(1, 3), 16), gg = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
      for (let i = 0; i < R.m.length; i++) if (R.m[i]) { const x = i % R.w, y = (i / R.w) | 0; const o = i * 4; const hatchOn = ((x + y) % 9) < 2; img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = b; img.data[o + 3] = hatchOn ? 120 : 34; }
      g.zones.push({ polys: contours(R), color: hex });
    }
    tg.putImageData(img, 0, 0);
    g.tint = tint;
    for (const l of ph.show?.lines || []) g.lines.push({ polys: l.polys, color: col(l.can), label: l.label, faint: l.faint });
    const dk = ph.show?.dots; if (dk && D[dk]) g.dots = D[dk];
    c.view = g;
  }

  // ---------- lesson card ----------
  function renderCard() {
    const c = cur;
    if (!c) { card.hidden = true; return; }
    const { les, p } = c, B = p.B, ph = B.phases[c.phase], n = B.phases.length;
    card.hidden = false;
    const head = el('div', 'lchead');
    head.append(el('span', 'ltag', les.track === 'style' ? 'Tyylikoulu' : les.level === 0 ? 'Toistot' : `Taso ${les.level}`), el('b', '', les.title));
    const min = el('button', 'btn small ghost lcmin', c.min ? 'Näytä' : 'Pienennä'); min.onclick = () => { c.min = !c.min; renderCard(); };
    head.append(min);
    const parts = [head];
    if (n > 1) {
      const pr = el('ol', 'lphases');
      B.phases.forEach((q, i) => { const li = el('li', i === c.phase ? 'cur' : i < c.phase ? 'done' : '', q.title); if (c.scores[i] != null) li.append(el('span', 'sc', ` ${c.scores[i]}`)); pr.append(li); });
      if (c.helper) [...pr.children].forEach((li, i) => { if (c.helper.phases.has(i)) li.append(el('span', 'lwho', ` · ${c.helper.name}`)); });
      parts.push(pr);
    }
    if (c.helping) return helperCard(c, parts); // a helper paints this phase
    if (!c.min) {
      parts.push(el('h4', '', `${n > 1 ? `Vaihe ${c.phase + 1}/${n}: ` : ''}${ph.title}`), el('p', 'goal', ph.goal));
      if (p.images?.[c.phase]) {
        const fig = el('figure', 'lmodel');
        const im = p.images[c.phase]; const cv = document.createElement('canvas'); cv.width = 300; cv.height = Math.round(300 * im.height / im.width);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        fig.append(cv, el('figcaption', 'muted small', 'Mallikuva: tähän pyritään (M näyttää seinällä)'));
        parts.push(fig);
      }
      const ol = el('ol', 'lsteps'); for (const s of ph.steps || []) ol.append(el('li', '', s)); parts.push(ol);
      if (ph.tips?.length) { const t = el('div', 'ltips'); for (const s of ph.tips) t.append(el('p', '', s)); parts.push(t); }
      const cans = el('div', 'lcans');
      B.cans.forEach((cn, i) => {
        const col = COLOR_BY_ID[cn.colorId];
        const b = el('button', 'lcan'); b.dataset.i = i; b.title = `${col.name} · ${capName(cn.capId)}`;
        const sw = el('i'); sw.style.background = col.hex; b.append(el('kbd', '', String((i + 1) % 10)), sw, el('span', '', `${col.name} · ${capName(cn.capId)}`));
        b.onclick = () => app.selectCan(i);
        cans.append(b);
      });
      parts.push(el('div', 'lbl', 'Tehtävän purkit (1–0)'), cans);
    }
    const row = el('div', 'lbtns');
    if (app.demo) {
      const b = el('button', 'btn', 'Pysäytä malli'); b.onclick = () => { c.demoAuto = false; stopDemo(); renderCard(); }; row.append(b);
      const sl = el('button', 'btn ghost', c.rate === 0.5 ? 'Normaali nopeus' : 'Hidasta ½×'); sl.onclick = () => { c.rate = c.rate === 0.5 ? 1 : 0.5; renderCard(); }; row.append(sl);
      const ff = el('button', 'btn ghost', 'Pikakelaa'); ff.onclick = () => { c.ffNow = true; }; row.append(ff);
    }
    else if (c.demoDone) { const b = el('button', 'btn accent', 'Pyyhi malli ja kokeile'); b.onclick = clearDemo; row.append(b); }
    else { const b = el('button', 'btn', 'Katso malli uudelleen'); b.title = 'Malli maalaa vaiheen seinälle oikealla nopeudella. Pyyhit sen pois ennen omaa yritystä.'; b.onclick = () => playDemo(false); row.append(b); }
    const ad = el('button', 'btn ghost small', `Automaattimalli: ${app.settings.autoDemo !== false ? 'päällä' : 'pois'}`); ad.title = 'Näytetäänkö malli automaattisesti jokaisen vaiheen alussa'; ad.onclick = () => { app.setSetting('autoDemo', app.settings.autoDemo === false); renderCard(); }; row.append(ad);
    const g = el('button', 'btn ghost', c.guides ? 'Ohjeviivat pois (O)' : 'Ohjeviivat (O)'); g.onclick = () => toggleGuides(); row.append(g);
    const r = el('button', 'btn ghost', 'Aloita vaihe alusta'); r.onclick = restartPhase; row.append(r);
    const ev = el('button', 'btn accent', 'Arvioi (Enter)'); ev.onclick = evaluate; ev.disabled = !!app.demo || c.demoDone; row.append(ev);
    const q = el('button', 'btn ghost', 'Lopeta'); q.onclick = () => quit(true); row.append(q);
    parts.push(row);
    card.replaceChildren(...parts);
    if (c.shownPhase !== c.phase) { card.scrollTop = 0; c.shownPhase = c.phase; }
    markCans();
  }
  function markCans() { for (const b of card.querySelectorAll('.lcan')) b.setAttribute('aria-pressed', String(+b.dataset.i === app.sel)); }
  function toggleGuides() { if (!cur) return; cur.guides = !cur.guides; renderCard(); }
  function toggleGhost() { if (!cur) return; cur.ghost = !cur.ghost; app.toast(cur.ghost ? 'Mallikuva näkyvissä seinällä' : 'Mallikuva piilossa', 1000); }

  // real speed for the first strokes so the rhythm can be seen, then fast-forward
  function playDemo(auto = false) {
    const c = cur; if (!c || app.demo) return;
    if (c.demoDone) clearDemo();
    app.history.begin('Malli', app.getState());
    app.demo = new StrokePlayer(app.eng, phaseStrokes(c.p, c.phase), c.p.B.cans, { seed: 9 });
    c.demoDone = false; c.demoAuto = auto; c.ffNow = false;
    const REAL = 14;
    app.demoSpeed = (P) => { const ff = c.ffNow || P.T > REAL; app.demoFF = ff; return ff ? 6 : (c.rate || 1); };
    renderCard();
  }
  function stopDemo() { if (app.demo) { app.demo = null; app.demoFF = false; if (cur) cur.demoDone = true; } }
  function clearDemo() {
    const c = cur; if (!c) return;
    const top = app.history.undoStack[app.history.undoStack.length - 1];
    if (top && top.label === 'Malli') app.undo();
    app.history.redoStack.length = 0;
    c.demoDone = false; c.base.drips = app.eng.dripCount; app.eng.drips.length = 0; if (app.eng.channels) app.eng.channels.length = 0;
    app.emit('history'); renderCard();
  }
  function restartPhase() {
    const c = cur; if (!c) return;
    stopDemo(); c.demoDone = false;
    app.jumpHistory(c.base.hist); app.history.redoStack.length = 0; app.eng.drips.length = 0; if (app.eng.channels) app.eng.channels.length = 0;
    for (const cn of app.cans) cn.refill();
    c.base.drips = app.eng.dripCount; c.base.strokes = app.stats.strokes; c.base.sprayS = app.stats.sprayS; c.base.logN = app.slog.n; c.shakeAtFirst = undefined;
    app.emit('history'); app.emit('belt'); renderCard();
  }

  // ---------- a helper paints some phases (career missions 'apurina', js/career/types/oppitunti.js) ----------
  // helper: { name, phases: Set of phase indexes, real: seconds at real speed before the fast-forward, one per turn }.
  // The helper's phase is painted by the virtual hand, stays on the wall and is not graded. Events: { helperPhase: { k, on } }.
  function playHelper() {
    const c = cur, k = c.phase, real = [].concat(c.helper.real ?? 12), t = c.turn = (c.turn ?? -1) + 1, slow = real[Math.min(t, real.length - 1)];
    c.helping = true; c.demoDone = false; c.demoAuto = false; c.ffNow = false; c.rate = 1;
    app.emit({ helperPhase: { k, on: true } });
    if (c.auto) { paintNow(app.eng, phaseStrokes(c.p, k), c.p.B.cans, { settle: 300, seed: 9 }); return helperDone(); } // tests: at once
    app.history.begin('Apuri', app.getState());
    app.demo = new StrokePlayer(app.eng, phaseStrokes(c.p, k), c.p.B.cans, { seed: 9 });
    app.demoSpeed = (P) => { const ff = c.ffNow || P.T > slow; app.demoFF = ff; return ff ? 8 : c.rate || 1; };
    renderCard();
  }
  function helperDone() {
    const c = cur, k = c.phase;
    if (app.masks.length) app.peelAll();
    app.rebuildMasks(false, true); app.resetHistory(); app.fullRedraw = true; // the helper's work cannot be undone
    c.helping = false; c.scores[k] = null;
    app.emit({ helperPhase: { k, on: false } });
    return k < c.p.B.phases.length - 1 ? enterPhase(k + 1) : finishShared(c);
  }
  function helperCard(c, parts) { // the card while the helper paints: who, what and how to hurry
    const ph = c.p.B.phases[c.phase], row = el('div', 'lbtns');
    parts.push(el('h4', '', `${c.helper.name} maalaa: ${ph.title}`), el('p', 'goal', 'Katso, missä järjestyksessä vedot tulevat ja milloin käsi hidastaa. Sinun vuorosi tulee kohta.'));
    const btn = (t, f) => { const b = el('button', 'btn ghost', t); b.onclick = f; row.append(b); };
    btn('Pikakelaa', () => { c.ffNow = true; }); btn(c.rate === 0.5 ? 'Normaali nopeus' : 'Hidasta ½×', () => { c.rate = c.rate === 0.5 ? 1 : 0.5; renderCard(); }); btn('Lopeta', () => quit(true));
    parts.push(row); card.replaceChildren(...parts); c.shownPhase = c.phase;
  }
  // the mean of the player's own phases; a shared wall is not saved as the player's lesson result
  function finishShared(c) {
    if (c.over) return; c.over = true;
    const mine = c.scores.filter((s) => s != null), total = Math.round(mine.reduce((a, b) => a + b, 0) / Math.max(1, mine.length));
    app.emit({ lessonDone: { id: c.les.id, total, stars: starsFor(total), scores: c.scores.slice(), helper: c.helper } });
  }

  // ---------- grading ----------
  const dlg = $('#dlgResult');
  function evaluate() {
    const c = cur; if (!c || app.demo || c.helping) return;
    if (c.demoDone) return app.toast('Pyyhi malli ensin – arvioidaan vain omaa työtäsi');
    if (app.spraying) return;
    const res = compute();
    c.last = res;
    showResult(res);
  }
  function compute() {
    const c = cur;
    const { B, D } = c.p, ph = B.phases[c.phase];
    const checks = ph.checks.map((ck) => (typeof ck.points === 'string' ? { ...ck, points: D[ck.points] || [] } : ck));
    const res = grade(app.eng, {
      L: { region: B.region, cans: B.cans, checks }, zones: c.G,
      log: app.slog.active.slice(c.base.logN ?? 0), // [budget] this phase's strokes, for the paint budget check
      drips: app.eng.dripCount - c.base.drips, strokes: app.stats.strokes - c.base.strokes, sprayS: app.stats.sprayS - c.base.sprayS, logStrokes: app.slog.n - (c.base.logN ?? app.slog.n),
      shakeAtFirst: c.shakeAtFirst, masks: app.masks.length > 0, targets: c.targets,
    });
    if (app.stats.strokes - c.base.strokes === 0 && !checks.some((k) => k.type === 'shook') && !c.auto) { res.score = 0; res.stars = 0; }
    return res;
  }
  // test hook: paint the model instantly as the player's work and grade it
  function autoPhase() {
    const c = cur; if (!c) return null;
    c.auto = true;
    if (c.helping) { for (let g = 0; app.demo?.step(1 / 240) && g < 2e6; g++) { app.eng.now += 1 / 240; app.eng.stepDrips(1 / 240); } app.demo = null; app.demoFF = false; helperDone(); }
    if (c.over) return c.last || { score: 0, stars: 0, rows: [] };
    if (app.demo || c.demoDone) { stopDemo(); clearDemo(); } c.shakeAtFirst = 1; app.eng.now += 30;
    paintNow(app.eng, phaseStrokes(c.p, c.phase), c.p.B.cans, { settle: 600, log: app.slog });
    app.rebuildMasks(false, true);
    if (c.p.B.phases[c.phase].checks.some((k) => k.type === 'peeled')) app.peelAll();
    app.fullRedraw = true;
    const r = compute(); c.scores[c.phase] = r.score; return r;
  }
  function showResult(res) {
    const c = cur, B = c.p.B, n = B.phases.length, last = c.phase === n - 1;
    const box = el('form', ''); box.method = 'dialog';
    const big = el('div', 'rbig'); big.append(starEl(res.stars), el('b', 'rscore', String(res.score)));
    box.append(el('h2', '', n > 1 ? `Vaihe ${c.phase + 1}/${n}: ${B.phases[c.phase].title}` : c.les.title), big);
    box.append(el('p', 'muted', verdict(res.score)));
    const list = el('div', 'rrows');
    for (const r of res.rows) {
      const row = el('div', 'rrow'); const bar = el('div', 'rbar'); const fill = el('i'); fill.style.width = `${Math.round(r.s * 100)}%`; fill.className = r.s > 0.8 ? 'ok' : r.s > 0.5 ? 'mid' : 'low'; bar.append(fill);
      row.append(el('b', '', r.name), bar, el('span', 'small', r.msg)); list.append(row);
    }
    box.append(list);
    const btns = el('div', 'row end');
    const again = el('button', 'btn ghost', 'Yritä uudelleen'); again.value = 'again';
    const next = el('button', 'btn accent', last ? 'Valmis' : 'Seuraava vaihe'); next.value = 'next';
    const keep = el('button', 'btn ghost', 'Jatka maalaamista'); keep.value = 'keep';
    btns.append(keep, again, next); box.append(btns);
    dlg.replaceChildren(box);
    dlg.returnValue = '';
    dlg.showModal(); next.focus();
    app.emit({ celebrate: { kind: 'phase', dlg, stars: res.stars, score: res.score } }); // presentation only (js/fx/celebrate.js)
  }
  dlg.addEventListener('close', async () => {
    const c = cur; if (!c || c.over) return;
    const v = dlg.returnValue;
    if (v === 'again') return restartPhase();
    if (v !== 'next') return;
    c.scores[c.phase] = Math.max(c.scores[c.phase] ?? 0, c.last.score);
    if (c.phase < c.p.B.phases.length - 1) { await enterPhase(c.phase + 1); return; }
    finish();
  });
  function finish() {
    const c = cur, n = c.p.B.phases.length;
    if (c.helper) return finishShared(c);
    const total = Math.round(c.scores.reduce((a, b) => a + (b || 0), 0) / n);
    const stars = starsFor(total);
    const old = progress[c.les.id] || {};
    const hist = [...(old.hist || []), total].slice(-10);
    progress[c.les.id] = { stars: Math.max(old.stars || 0, stars), best: Math.max(old.best || 0, total), at: Date.now(), hist };
    save('lessons', 1, progress);
    const ev = { lessonDone: { id: c.les.id, total, stars, scores: c.scores.slice() } }; app.emit(ev); if (ev.handled) return; // career exams take the result
    const box = el('form', ''); box.method = 'dialog';
    const big = el('div', 'rbig'); big.append(starEl(stars), el('b', 'rscore', String(total)));
    box.append(el('h2', '', `${c.les.title} valmis`), big, el('p', 'muted', n > 1 ? `Vaiheiden keskiarvo. ${verdict(total)}` : verdict(total)));
    if (hist.length > 1) box.append(el('p', 'small', `Kehitys: ${hist.join(' → ')} · paras ${progress[c.les.id].best}`));
    const btns = el('div', 'row end');
    const save1 = el('button', 'btn ghost', 'Tallenna galleriaan'); save1.type = 'button'; save1.onclick = () => { dlgF.close(); actions.saveWork(); };
    const again = el('button', 'btn ghost', 'Tee uudelleen'); again.value = 'again';
    const nextL = nextLesson(c.les);
    const nx = el('button', 'btn accent', nextL ? `Seuraava: ${nextL.title}` : 'Tehtävälistaan'); nx.value = 'next';
    const list = el('button', 'btn ghost', 'Tehtävälistaan'); list.value = 'list';
    btns.append(save1, list, again, nx); box.append(btns);
    dlgF.replaceChildren(box); dlgF.returnValue = ''; dlgF.showModal(); nx.focus();
    app.emit({ celebrate: { kind: 'lesson', dlg: dlgF, stars, score: total } }); // presentation only (js/fx/celebrate.js)
  }
  const dlgF = $('#dlgFinal');
  dlgF.addEventListener('close', () => {
    const c = cur; if (!c) return;
    const v = dlgF.returnValue;
    if (v === 'again') return start(c.les.id);
    if (v === 'next') { const n = nextLesson(c.les); if (n) return start(n.id); }
    if (v === 'list' || v === 'next') { quit(false); show(); }
  });
  function nextLesson(les) {
    const list = les.track === 'style' ? STYLES : LESSONS;
    const i = list.findIndex((l) => l.id === les.id);
    return list[i + 1] || null;
  }
  function verdict(s) {
    if (s >= 88) return 'Erinomainen. Tämä tekniikka on hallussa.';
    if (s >= 70) return 'Hyvä. Pienet viilaukset vielä, katso palkit.';
    if (s >= 50) return 'Hyväksytty. Harjoittele heikointa kohtaa ja yritä uudelleen.';
    return 'Ei vielä. Katso malli (Katso malli) ja yritä uudelleen rauhassa.';
  }

  function quit(toList) {
    stopDemo();
    cur = null; app.lesson = null; card.hidden = true;
    app.restoreBelt();
    if (toList) show();
  }

  // keys while a lesson runs (called from input.js)
  function key(k) {
    if (!cur) return false;
    if (k === 'KeyO') { toggleGuides(); return true; }
    if (k === 'KeyM') { toggleGhost(); return true; }
    if (k === 'Enter' || k === 'NumpadEnter') { evaluate(); return true; }
    return false;
  }

  return { show, hide, start, quit, key, _auto: autoPhase, _next: async () => { if (cur && !cur.over && cur.phase < cur.p.B.phases.length - 1) { await enterPhase(cur.phase + 1); return true; } return false; }, _cur: () => cur, isOpen: () => !ov.hidden, get active() { return !!cur; }, _plan: plan, _renderModel: renderModel, _phaseStrokes: phaseStrokes };
}
