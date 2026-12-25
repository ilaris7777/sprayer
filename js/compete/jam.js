import { WRITERS, WRITER_BY_ID, RANKS7 } from '../rivals/writers.js';
import { careerMatch, rivalFor, jamEdges } from '../rivals/career.js';
import { juryContext } from '../judging/context.js';
import { planFor } from '../rivals/plan.js';
import { StrokePlayer } from '../lessons/painter.js';
import { StrokeLog } from '../judging/strokelog.js';
import { fmtScore } from '../judging/jury.js';
import { compositeRegion } from '../render/compositor.js';
import { load, save } from '../shared/storage.js';
import { SURFACES, SURFACE_BY_ID } from '../surfaces/index.js';
import { WALL_CM, QUALITY, saveSettings } from '../shared/settings.js';
import { judgeHalf } from './battle.js';
import { unlock as achUnlock } from '../progress/achievements.js';

// Jam: one long legal wall, the player and 2–4 AI writers paint at the same
// time, each in their own slot. Generalises battle.js (one AI on half the
// wall) to N slots. The wall is made longer for the jam (160 cm per slot),
// the jury judges every slot and the ranking goes to history ('jams').
const SLOT_W = 160, WALL_H = 200, MAX_PX = 8.2e6;
export const JAM_LIMITS = [5, 10, 15];
const LEVELS = [
  { id: 'rento', name: 'Rento', sub: 'Toyt ja aloittelijat', ranks: [0, 1] },
  { id: 'kova', name: 'Kova', sub: 'Aloittelijat ja writerit', ranks: [1, 2, 3] },
  { id: 'kingit', name: 'Kingit', sub: 'Kokeneet ja kingit', ranks: [2, 3, 4] },
];
const THEMES = ['KESÄ', 'YÖ', 'VALO', 'MERI', 'METRO', 'RAUTA', 'PAKKANEN', 'TULI', 'SATAMA', 'KAUPUNKI', 'UNI', 'JAM'];
const SLOT_COLORS = ['#ff2d95', '#29e3ff', '#ffe14d', '#b8f05a', '#ff7a3d'];
const JC = { kaari: '#f5c518', sumu: '#7fd1ff', neon: '#ff2d95', ruutu: '#9be564', kipina: '#ff8a1e' };
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const frame = () => new Promise((r) => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(go); setTimeout(go, 50); });
const cleanTheme = (s) => String(s || '').toUpperCase().replace(/[^A-ZÅÄÖ0-9]/g, '').slice(0, 8);

// slot geometry: the player sits in the middle, neighbours on both sides
// (career, right 'paikka': place 'vasen' or 'oikea' puts the player on an edge)
export function jamSlots(n, place = null) {
  const k = n + 1, me = place === 'vasen' ? 0 : place === 'oikea' ? k - 1 : Math.floor(k / 2);
  return { me, W: k * SLOT_W, slots: Array.from({ length: k }, (_, i) => ({ x: i * SLOT_W, y: 0, w: SLOT_W, h: WALL_H })) };
}
// share of the player's points that went outside their own slot (3 cm grace)
export function trespass(strokes, slot) {
  let pts = 0, over = 0;
  for (const r of strokes) for (const p of r.pts || []) { pts++; if (p[0] < slot.x - 3 || p[0] > slot.x + slot.w + 3) over++; }
  return { pts, over, share: pts ? over / pts : 0, dq: pts > 20 && over / pts > 0.06 };
}
function pickLineup(n, level, R = Math.random) {
  const L = LEVELS.find((l) => l.id === level) || LEVELS[1];
  let pool = WRITERS.filter((w) => L.ranks.includes(w.rank));
  if (pool.length < n) pool = WRITERS.slice();
  return pool.slice().sort(() => R() - 0.5).slice(0, n).map((w) => w.id);
}
const placeName = (i) => `${i + 1}.`;

export function createJam(app, view, actions) {
  let hist = load('jams', 1, []);
  // achievements: catch up on jams played before they existed (silent)
  if (hist.some((h) => !h.quit)) achUnlock('jamikarpanen', { silent: true });
  if (hist.some((h) => !h.quit && h.place === 0 && !h.dq && h.me > 0)) achUnlock('jamin_kingi', { silent: true });
  const cfg = Object.assign({ wall: 'buff', n: 3, limit: 10, theme: '', level: 'kova', lineup: null }, load('jamCfg', 1, {}));
  if (!SURFACE_BY_ID[cfg.wall]) cfg.wall = 'buff';
  if (!Array.isArray(cfg.lineup) || cfg.lineup.length !== cfg.n || cfg.lineup.some((id) => !WRITER_BY_ID[id])) cfg.lineup = pickLineup(cfg.n, cfg.level);
  const saveCfg = () => save('jamCfg', 1, cfg);
  const cfgSaved = cfg; // start() shadows cfg with the run's own settings
  let timer = null, lastWarn = 0;
  const perf = { ticks: 0, ms: 0, worst: 0 };

  // ---------- setup dialog ----------
  const dlg = el('dialog', 'dlg wide jam'); dlg.id = 'dlgJam';
  const res = el('dialog', 'dlg wide jam jamres'); res.id = 'dlgJamRes';
  const bar = el('div', 'jambar'); bar.id = 'jamBar'; bar.hidden = true;
  const wait = el('div', 'jamwait'); wait.id = 'jamWait'; wait.hidden = true;
  document.body.append(dlg, res);
  ($('#stage') || document.body).append(bar, wait);

  function seg(label, opts, cur, onPick) {
    const row = el('div', 'jrow'); row.append(el('span', 'jlab', label));
    const g = el('div', 'jseg');
    for (const o of opts) {
      const b = el('button', o.v === cur ? 'on' : '', o.t); b.type = 'button'; b.dataset.v = o.v;
      if (o.title) b.title = o.title;
      b.onclick = () => onPick(o.v); g.append(b);
    }
    row.append(g); return row;
  }
  function openSetup() {
    if (app.jam) { app.toast('Jam on jo käynnissä'); return; }
    dlg.replaceChildren();
    const head = el('div', 'jhead');
    head.append(el('h2', '', 'Jam'), el('p', 'muted', 'Pitkä legal wall, jokaisella oma slotti. Kaikki maalaavat samaan aikaan, ja lopuksi tuomaristo kiertää seinän.'));
    const body = el('div', 'jbody');
    // wall
    const wrow = el('div', 'jrow col'); wrow.append(el('span', 'jlab', 'Seinä'));
    const wg = el('div', 'jwalls');
    for (const s of SURFACES) {
      const b = el('button', `jwall${s.id === cfg.wall ? ' on' : ''}`); b.type = 'button'; b.dataset.wall = s.id;
      b.append(el('b', '', s.name), el('small', '', s.group || ''));
      b.onclick = () => { cfg.wall = s.id; saveCfg(); openSetup(); };
      wg.append(b);
    }
    wrow.append(wg);
    // writers
    const nrow = seg('Writereitä', [2, 3, 4].map((v) => ({ v, t: `${v}` })), cfg.n, (v) => { cfg.n = v; cfg.lineup = pickLineup(v, cfg.level); saveCfg(); openSetup(); });
    const lrow = seg('Taso', LEVELS.map((l) => ({ v: l.id, t: l.name, title: l.sub })), cfg.level, (v) => { cfg.level = v; cfg.lineup = pickLineup(cfg.n, v); saveCfg(); openSetup(); });
    const trow = seg('Aika', JAM_LIMITS.map((v) => ({ v, t: `${v} min` })), cfg.limit, (v) => { cfg.limit = v; saveCfg(); openSetup(); });
    // theme
    const th = el('div', 'jrow'); th.append(el('span', 'jlab', 'Teema'));
    const tw = el('div', 'jtheme');
    const inp = el('input'); inp.type = 'text'; inp.id = 'jamTheme'; inp.maxLength = 8; inp.value = cfg.theme; inp.placeholder = 'Vapaa aihe';
    inp.oninput = () => { cfg.theme = cleanTheme(inp.value); saveCfg(); hint.textContent = themeHint(); };
    const rnd = el('button', 'btn ghost', 'Arvo'); rnd.type = 'button';
    rnd.onclick = () => { const o = THEMES.filter((t) => t !== cfg.theme); cfg.theme = o[Math.floor(Math.random() * o.length)]; inp.value = cfg.theme; saveCfg(); hint.textContent = themeHint(); };
    const clr = el('button', 'btn ghost', 'Ei teemaa'); clr.type = 'button';
    clr.onclick = () => { cfg.theme = ''; inp.value = ''; saveCfg(); hint.textContent = themeHint(); };
    const themeHint = () => (cfg.theme ? `Kaikki maalaavat sanan ${cfg.theme}. Sinäkin: jos sanaa ei löydy, lähtee enintään piste.` : 'Jokainen maalaa oman nimensä.');
    const hint = el('small', 'muted', themeHint());
    tw.append(inp, rnd, clr); th.append(tw);
    const thw = el('div', 'jrow sub'); thw.append(el('span', 'jlab', ''), hint);
    // lineup
    const lu = el('div', 'jrow col');
    const luh = el('div', 'jluh'); luh.append(el('span', 'jlab', 'Kokoonpano'));
    const rr = el('button', 'btn ghost', 'Arvo uudet'); rr.type = 'button'; rr.id = 'jamReroll';
    rr.onclick = () => { cfg.lineup = pickLineup(cfg.n, cfg.level); saveCfg(); openSetup(); };
    luh.append(rr); lu.append(luh);
    const geo = jamSlots(cfg.n);
    const strip = el('div', 'jlineup');
    let wi = 0;
    for (let i = 0; i < geo.slots.length; i++) {
      const c = el('div', 'jcard'); c.style.setProperty('--sc', SLOT_COLORS[i]);
      c.style.animationDelay = `${i * 50}ms`;
      if (i === geo.me) { c.classList.add('me'); c.append(el('span', 'jslot', `Slotti ${i + 1}`), el('b', 'jtag', 'SINÄ'), el('small', '', 'Keskellä seinää')); }
      else {
        const w = WRITER_BY_ID[cfg.lineup[wi++]];
        c.append(el('span', 'jslot', `Slotti ${i + 1}`), el('b', 'jtag', w.tag), el('small', '', `${w.name} · ${RANKS7[w.rank7]}`), el('p', '', w.bio));
      }
      strip.append(c);
    }
    lu.append(strip);
    body.append(wrow, nrow, lrow, trow, th, thw, lu);
    // history
    if (hist.length) {
      const hs = el('div', 'jhist'); hs.append(el('span', 'jlab', 'Viimeisimmät jamit'));
      const ul = el('div', 'jhl');
      for (const h of hist.slice(-5).reverse()) {
        const r = el('div', `jh${h.place === 0 && !h.dq ? ' gold' : ''}`);
        r.append(el('b', '', h.dq ? 'Hylätty' : `${placeName(h.place)} / ${h.of}`), el('span', '', `${SURFACE_BY_ID[h.wall]?.name || h.wall} · ${h.limit} min${h.theme ? ` · ${h.theme}` : ''}`), el('span', 'jhs', fmtScore(h.me)));
        ul.append(r);
      }
      const best = hist.filter((h) => !h.dq && !h.quit);
      const wins = best.filter((h) => h.place === 0).length;
      hs.append(ul, el('small', 'muted', `Jameja ${hist.length} · voittoja ${wins}${best.length ? ` · paras pisteet ${fmtScore(Math.max(...best.map((h) => h.me)))}` : ''}`));
      body.append(hs);
    }
    const foot = el('div', 'row end jfoot');
    const cancel = el('button', 'btn ghost', 'Peruuta'); cancel.type = 'button'; cancel.onclick = () => { dlg.close(); };
    const go = el('button', 'btn accent', 'Aloita jam'); go.type = 'button'; go.id = 'jamStart'; go.onclick = () => start();
    foot.append(el('small', 'muted', 'Ei undoa, ja toisen slottiin maalaaminen hylkää työn.'), cancel, go);
    dlg.append(head, body, foot);
    if (!dlg.open) dlg.showModal();
  }

  // ---------- running ----------
  async function loadLongWall(wallId, W, seed) {
    // the jam wall is longer than the studio wall: for the bake only, then back
    const keepW = WALL_CM.w, keepQ = app.settings.quality;
    let q = keepQ;
    const order = Object.keys(QUALITY);
    while (q && QUALITY[q].ppc ** 2 * W * WALL_H > MAX_PX && order.indexOf(q) > 0) q = order[order.indexOf(q) - 1];
    WALL_CM.w = W; app.settings.quality = q;
    try { return await actions.changeWall(wallId, true, false, seed); }
    finally { WALL_CM.w = keepW; app.settings.quality = keepQ; saveSettings(app.settings); }
  }

  // opts.ext (career hook): { onEnd(result) } and the run's own settings (wall, lineup, limit, theme, seed)
  // are used for this jam only; the free-mode setup (cfg) stays as the player left it
  async function start(opts = {}) {
    const ext = opts.ext || null;
    const cfg = ext ? { ...cfgSaved, ...opts } : Object.assign(cfgSaved, opts);
    if (app.battle) { app.toast('Battle on kesken: lopeta tai luovuta se ensin', 2600); return false; }
    if (app.jam) return false;
    const writers = cfg.lineup.map((id) => WRITER_BY_ID[id]).filter(Boolean);
    if (dlg.open) dlg.close();
    if (app.lesson) app.learn.quit(false);
    const geo = jamSlots(writers.length, ext ? opts.slotPlace : null);
    const ok = await loadLongWall(cfg.wall, geo.W, cfg.seed);
    if (!ok) return false;
    actions.closeMenu();
    const limitS = cfg.limit * 60, theme = cleanTheme(cfg.theme), match = ext ? careerMatch(app) : null, edges = match && jamEdges(match, writers);
    const rivals = [];
    let wi = 0;
    geo.slots.forEach((slot, i) => {
      if (i === geo.me) return;
      const rv = rivalFor(match, writers[wi], { edge: edges?.[writers[wi].id], wall: cfg.wall }), w = rv.w, seed = rv.recipe ? rv.recipe[2] : cfg.seed != null ? (cfg.seed * 7919 + i * 104729) >>> 0 : (Math.random() * 2 ** 31) >>> 0;
      wi++;
      const plan = planFor(w, { half: slot, limitS, seed, word: theme || undefined, target: rv.target, want: rv.want, wall: app.eng.wall.params, recipe: rv.recipe });
      const log = new StrokeLog();
      const player = new StrokePlayer(app.eng, plan.strokes, plan.cans, { seed, log, wobble: plan.wobble });
      // writers drop in a little apart, like at a real jam
      rivals.push({ w, slot, i, plan, log, player, acc: 0, late: 1 + i * 1.3 + Math.random() * 2 });
    });
    app.jam = { geo, rivals, theme, wall: cfg.wall, limitS, limitMin: cfg.limit, t: 0, delay: 3, d0: app.eng.dripXs.length, ended: false, tick, me: geo.slots[geo.me], ext };
    app.slog.reset();
    perf.ticks = 0; perf.ms = 0; perf.worst = 0;
    buildBar();
    clearInterval(timer); timer = setInterval(() => { updateBar(); seeHud(); }, 250); updateBar();
    focusMine();
    app.fullRedraw = true;
    app.toast(`Jam alkaa! Sinun slottisi on ${geo.me === 0 ? 'vasemmassa reunassa' : geo.me === geo.slots.length - 1 && geo.me > 1 ? 'oikeassa reunassa' : 'keskellä'}. Aikaa ${cfg.limit} min.`, 3400);
    return true;
  }
  // the career's mission card when it sits bottom left of the stage: the first slot's name stays above it
  function seeHud() {
    const j = app.jam, h = document.querySelector('.ura-hud:not([hidden])'), st = $('#stage'); if (!j) return;
    if (!h || !st) { j.hud = null; return; }
    const a = h.getBoundingClientRect(), b = st.getBoundingClientRect(); j.hud = a.width && a.left - b.left < 40 && a.top - b.top > b.height / 2 ? { right: a.right - b.left + 6, top: a.top - b.top } : null;
  }
  function focusMine() { const j = app.jam; if (!j || !app.eng) return; const s = j.me; view.fitRect({ x: s.x - 40, y: s.y, w: s.w + 80, h: s.h }); j.whole = false; }
  function focusAll() { view.fit(); if (app.jam) app.jam.whole = true; }

  function buildBar() {
    const j = app.jam; bar.replaceChildren();
    const t = el('div', 'jbt'); t.append(el('b', '', 'JAM'), el('span', 'muted small', j.theme ? `Teema ${j.theme}` : 'Vapaa aihe'));
    const time = el('span', 'jtime', '0:00'); time.id = 'jamTime';
    const prog = el('div', 'jprogs');
    for (const r of j.rivals) {
      const p = el('span', 'jp'); p.style.setProperty('--sc', SLOT_COLORS[r.i]); p.title = `${r.w.name}: ${r.plan.style}`;
      p.append(el('em', '', r.w.tag), el('i'));
      r.bar = p; prog.append(p);
    }
    const view1 = el('button', 'btn ghost', 'Koko seinä'); view1.type = 'button'; view1.id = 'jamView';
    view1.onclick = () => { if (app.jam?.whole) { focusMine(); view1.textContent = 'Koko seinä'; } else { focusAll(); view1.textContent = 'Oma slotti'; } };
    const done = el('button', 'btn accent', 'Tuomaristolle'); done.type = 'button'; done.id = 'jamDone';
    done.onclick = async () => { if (app.jam && !app.jam.ended && await actions.confirm('Valmis?', 'Työsi menee tuomaristolle nyt. Muut writerit maalaavat omansa loppuun.', 'Tuomaristolle')) finish(false); };
    const quit = el('button', 'btn ghost', 'Lähde'); quit.type = 'button'; quit.id = 'jamQuit';
    quit.onclick = async () => { if (app.jam && !app.jam.ended && await actions.confirm('Lähdetkö jamista?', 'Jam päättyy ilman arviointia.', 'Lähde')) quitJam(); };
    bar.append(t, time, prog, view1, done, quit);
    bar.hidden = false; bar.classList.remove('in'); void bar.offsetWidth; bar.classList.add('in');
  }
  function updateBar() {
    const j = app.jam; if (!j) return;
    const left = j.limitS - Math.max(0, j.t - j.delay), tm = $('#jamTime');
    if (tm) { tm.textContent = j.t < j.delay ? `alkaa ${Math.ceil(j.delay - j.t)}` : mmss(left); tm.classList.toggle('hurry', left < 60); }
    for (const r of j.rivals) r.bar?.style.setProperty('--v', `${Math.round(r.player.progress * 100)}%`);
  }

  // fixed simulation tick (240 Hz): every AI writer advances at its plan's rate
  function tick(dt) {
    const j = app.jam; if (!j || j.ended) return;
    if (app.menu?.isOpen?.()) return;
    const t0 = performance.now();
    j.t += dt;
    let painted = false;
    for (const r of j.rivals) {
      if (r.player.done || j.t < j.delay + r.late) continue;
      // whole dt steps as in battle: the engine caps droplets per call, so steps are not merged
      r.acc += dt * r.plan.rate;
      let n = 0;
      while (r.acc >= dt && n < 4) { r.player.step(dt); r.acc -= dt; n++; }
      if (n) painted = true;
    }
    if (painted) app.eng.setContext(app.paintOf(app.can), app.settings.realism);
    // street code: warn when the player's stroke crosses into a neighbour's slot
    const cur = app.slog.cur, p = cur?.pts?.[cur.pts.length - 1];
    if (p && (p[0] < j.me.x - 3 || p[0] > j.me.x + j.me.w + 3) && j.t - lastWarn > 3) { lastWarn = j.t; app.toast('Pysy omassa slotissasi! Toisen alueelle maalaaminen hylkää työn.', 2600); }
    if (j.t - j.delay >= j.limitS) { j.ended = true; setTimeout(() => finish(true), 0); }
    const ms = performance.now() - t0; perf.ticks++; perf.ms += ms; if (ms > perf.worst) perf.worst = ms;
  }

  function quitJam() {
    const j = app.jam; if (!j) return;
    hist.push({ at: Date.now(), wall: j.wall, n: j.rivals.length, of: j.rivals.length + 1, limit: j.limitMin, theme: j.theme, place: j.rivals.length, me: 0, quit: true, dq: false, field: [] });
    save('jams', 1, hist.slice(-200));
    end();
    try { j.ext?.onEnd?.({ quit: true, place: j.rivals.length, of: j.rivals.length + 1, score: 0 }); } catch (e) { console.error(e); }
  }
  function end() { clearInterval(timer); bar.hidden = true; wait.hidden = true; app.jam = null; app.fullRedraw = true; }

  async function finish(timeUp = false) {
    const j = app.jam; if (!j || j.finishing) return;
    j.ended = true; j.finishing = true;
    if (app.press != null) app.endStroke?.(performance.now());
    showWait(timeUp ? 'Aika loppui!' : 'Valmis!', 'Muut viimeistelevät', !timeUp && (() => { j.skip = true; }));
    // the others finish their pieces: time up gives them a few seconds, an early finish lets them complete
    const eng = app.eng, dt = 1 / 240, cap = timeUp ? 4 : 900;
    const left = () => j.rivals.filter((r) => !r.player.done);
    const total = Math.max(1, j.rivals.reduce((a, r) => a + r.player.list.length - r.player.i, 0));
    let simT = 0;
    j.skip = false;
    while (left().length && simT < cap && !j.skip) {
      const t0 = performance.now();
      while (performance.now() - t0 < 40 && left().length && simT < cap) {
        for (const r of j.rivals) if (!r.player.done) r.player.step(dt);
        eng.now += dt; eng.stepDrips(dt); simT += dt;
      }
      const rem = j.rivals.reduce((a, r) => a + r.player.list.length - r.player.i, 0);
      setWait(1 - rem / total);
      await frame();
    }
    for (let k = 0; k < 600; k++) { eng.now += dt; eng.stepDrips(dt); }
    eng.setContext(app.paintOf(app.can), app.settings.realism);
    app.fullRedraw = true;
    clearInterval(timer); bar.hidden = true;
    await judge(j);
  }
  function showWait(title, sub, onSkip) {
    wait.replaceChildren();
    const box = el('div', 'jwbox'); box.append(el('b', '', title), el('span', 'jws', sub), el('div', 'jwbar', ''));
    box.lastChild.append(el('i'));
    if (onSkip) {
      const sk = el('button', 'btn ghost', 'Ohita: tuomaristo heti'); sk.type = 'button'; sk.id = 'jamSkip';
      sk.onclick = () => { onSkip(); sk.remove(); };
      box.append(sk);
    }
    wait.append(box); wait.hidden = false; wait.classList.remove('in'); void wait.offsetWidth; wait.classList.add('in');
  }
  const setWait = (v, sub) => { const i = wait.querySelector('.jwbar i'); if (i) i.style.width = `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`; if (sub) wait.querySelector('.jws').textContent = sub; };

  // the theme word is looked for in every slot (battle.js themeCheck). A career job that asks for letters has the stricter check
  // in the player's context already, and the writers are then asked for theirs.
  function slotContext(j, e) {
    const mission = j.ext ? juryContext(app) : {}, brief = j.theme && !mission.letters ? { brief: { word: j.theme } } : {};
    return e.me ? { ...mission, ...brief } : { ...(mission.letters && e.r.plan.letters ? { letters: e.r.plan.letters } : {}), ...brief };
  }
  async function judge(j) {
    const eng = app.eng, mine = app.slog.active;
    const tr = trespass(mine, j.me);
    const entries = [];
    const all = j.geo.slots.map((slot, i) => (i === j.geo.me ? { me: true, slot, i, strokes: mine } : (() => { const r = j.rivals.find((x) => x.i === i); return { me: false, slot, i, strokes: r.log.active, r }; })()));
    for (let k = 0; k < all.length; k++) {
      const e = all[k];
      setWait(k / all.length, `Tuomaristo kiertää seinää: ${e.me ? 'sinun slottisi' : e.r.w.name}`);
      await frame();
      const v = judgeHalf(eng, e.slot, e.strokes, j.d0, 11 + e.i * 17, slotContext(j, e));
      const dq = e.me && tr.dq;
      entries.push({ ...e, v, dq, score: v.refused || dq ? 0 : v.total });
    }
    setWait(1, 'Pisteet lasketaan');
    await frame();
    const rank = entries.slice().sort((a, b) => b.score - a.score || (a.me ? -1 : b.me ? 1 : 0));
    const meE = entries.find((e) => e.me), place = rank.indexOf(meE);
    hist.push({ at: Date.now(), wall: j.wall, n: j.rivals.length, of: entries.length, limit: j.limitMin, theme: j.theme, place, me: meE.score, dq: meE.dq,
      field: rank.map((e) => ({ id: e.me ? 'me' : e.r.w.id, s: e.score })) });
    hist = hist.slice(-200);
    save('jams', 1, hist);
    achUnlock('jamikarpanen'); if (place === 0 && !meE.dq && meE.score > 0) achUnlock('jamin_kingi');
    const snap = snapshot(eng);
    wait.hidden = true;
    app.jam = null; app.fullRedraw = true;
    renderResult({ j, rank, meE, place, tr, snap });
    try { j.ext?.onEnd?.({ place, of: entries.length, score: meE.score, dq: meE.dq, verdict: meE.v, winner: rank[0].me ? 'me' : rank[0].r.w.id, rank: rank.map((e) => ({ who: e.me ? 'me' : e.r.w.id, score: e.score })) }); } catch (e) { console.error(e); }
    return { place, rank: rank.map((e) => ({ who: e.me ? 'me' : e.r.w.id, score: e.score, refused: !!e.v.refused })) };
  }

  function snapshot(eng) {
    const c = document.createElement('canvas'); c.width = eng.W; c.height = eng.H;
    const g = c.getContext('2d'), img = g.createImageData(eng.W, eng.H);
    compositeRegion(eng, img.data, 0, 0, eng.W, eng.H, { masks: false });
    g.putImageData(img, 0, 0);
    return c;
  }
  function crop(src, h, ppc, w) {
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * h.h / h.w);
    c.getContext('2d').drawImage(src, h.x * ppc, h.y * ppc, h.w * ppc, h.h * ppc, 0, 0, c.width, c.height);
    return c;
  }
  function panorama(src, j, rank, ppc) {
    const W = 1000, H = Math.round(W * src.height / src.width);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H);
    const k = W / (src.width / ppc);
    g.font = '600 15px "Barlow Condensed", "Arial Narrow", sans-serif';
    j.geo.slots.forEach((s, i) => {
      if (i) { g.strokeStyle = 'rgba(255,255,255,0.45)'; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(s.x * k, 0); g.lineTo(s.x * k, H); g.stroke(); g.setLineDash([]); }
      const e = rank.findIndex((x) => x.i === i);
      const label = `${placeName(e)} ${i === j.geo.me ? 'SINÄ' : rank[e].r.w.tag}`;
      const tw = g.measureText(label).width + 12;
      g.fillStyle = 'rgba(10,10,12,0.85)'; g.fillRect(s.x * k + 6, 6, tw, 22);
      g.fillStyle = SLOT_COLORS[i]; g.fillRect(s.x * k + 6, 6, 3, 22);
      g.fillStyle = '#f1eee6'; g.fillText(label, s.x * k + 13, 22);
    });
    return c;
  }

  function renderResult({ j, rank, meE, place, tr, snap }) {
    res.replaceChildren();
    const ppc = app.eng.ppc, n = rank.length;
    const head = el('div', `jrhead p${meE.dq ? 'x' : place}`);
    head.append(el('small', '', `${SURFACE_BY_ID[j.wall]?.name || ''} · ${j.limitMin} min${j.theme ? ` · teema ${j.theme}` : ''}`),
      el('b', '', meE.dq ? 'HYLÄTTY' : `${place + 1}. SIJA`),
      el('span', '', meE.dq ? 'Maalasit toisen slottiin. Street code: toisen työn päälle ei mennä.'
        : place === 0 ? `Voitit jamin ${n} writerin joukossa. Seinä on sinun.`
        : place === n - 1 ? `Viimeinen tällä kertaa, pisteesi ${fmtScore(meE.score)}. Seuraavassa jamissa uusi yritys.`
        : `Sinun pisteesi ${fmtScore(meE.score)}. Voittaja ${rank[0].r.w.name} sai ${fmtScore(rank[0].score)}.`));
    if (!meE.dq && tr.over > 0 && tr.share > 0.01) head.append(el('small', 'jwarn', `Varoitus: ${Math.round(tr.share * 100)} % vedoistasi meni naapurin puolelle.`));
    if (meE.v.theme) head.append(el('small', meE.v.theme.ok ? '' : 'jwarn', meE.v.theme.cost ? `${meE.v.theme.line} Vähennys ${fmtScore(meE.v.theme.cost)}.` : meE.v.theme.line));
    const pano = panorama(snap, j, rank, ppc); pano.className = 'jpano';
    const list = el('div', 'jrank');
    rank.forEach((e, ri) => {
      const d = el('details', `jre${e.me ? ' me' : ''}`); d.style.setProperty('--sc', SLOT_COLORS[e.i]); d.style.animationDelay = `${(n - 1 - ri) * 160 + 200}ms`;
      if (e.me) d.open = true;
      const s = el('summary');
      const thumb = crop(snap, e.slot, ppc, 96);
      const who = el('div', 'jwho');
      who.append(el('b', '', e.me ? 'Sinä' : `${e.r.w.name} · ${e.r.w.tag}`),
        el('small', '', e.me ? `Slotti ${e.i + 1}` : `${RANKS7[e.r.w.rank7]} · ${e.r.plan.style} · slotti ${e.i + 1}`));
      const js = el('div', 'bjs');
      if (!e.v.refused && !e.dq) for (const jd of e.v.judges) { const t = el('span', 'bj', `${jd.name} ${fmtScore(jd.score)}`); t.style.setProperty('--jc', JC[jd.id]); js.append(t); }
      who.append(js);
      const tot = el('div', 'jtot'); tot.append(el('b', '', fmtScore(e.score)), el('small', '', e.dq ? 'Hylätty' : e.v.refused ? 'Ei arvioitu' : e.v.title));
      s.append(el('span', 'jpl', placeName(ri)), thumb, who, tot);
      d.append(s);
      const inner = el('div', 'jdet');
      if (e.dq) inner.append(el('p', 'muted', 'Tuomaristo ei arvioi työtä, joka on maalattu toisen slottiin.'));
      else if (e.v.refused) inner.append(el('p', 'muted', e.v.reason));
      else {
        const cr = el('div', 'bcrit');
        for (const c of e.v.criteria) { const r = el('div', 'bc'); const i = el('i'); i.style.setProperty('--v', `${c.score * 10}%`); r.append(el('span', '', c.name), el('span', 'jbar', ''), el('b', '', fmtScore(c.score))); r.children[1].append(i); cr.append(r); }
        const cm = el('div', 'jcomms');
        for (const jd of e.v.judges) { const p = el('p'); p.style.setProperty('--jc', JC[jd.id]); p.append(el('b', '', `${jd.name}`), el('small', '', jd.role), document.createTextNode(jd.comment)); cm.append(p); }
        inner.append(cr, cm);
      }
      d.append(inner); list.append(d);
    });
    const foot = el('div', 'row end jfoot');
    const close = el('button', 'btn ghost', 'Sulje'); close.type = 'button'; close.id = 'jamResClose'; close.onclick = () => res.close();
    const sv = el('button', 'btn', 'Tallenna galleriaan'); sv.type = 'button'; sv.onclick = () => { res.close(); actions.saveWork(); };
    const again = el('button', 'btn accent', 'Uusi jam'); again.type = 'button'; again.onclick = () => { res.close(); openSetup(); };
    foot.append(close, sv);
    if (!j.ext) foot.append(again);
    res.append(head, pano, list, foot);
    if (!res.open) res.showModal();
  }

  // ---------- canvas overlay: slot lines, names and the writers' hands ----------
  function draw(ctx) {
    const j = app.jam; if (!j || !app.eng) return;
    const v = app.view, k = app.eng.ppc * v.s;
    const P = (x, y) => [v.ox + x * k, v.oy + y * k];
    ctx.save();
    j.geo.slots.forEach((s, i) => {
      const [x0, y0] = P(s.x, 0), [, y1] = P(s.x, WALL_H);
      if (i) { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.stroke(); ctx.setLineDash([]); }
      // names along the bottom edge of the wall, kept on screen: the top has the bars
      const lx = x0 + 9, low = Math.min(y1 - 10, view.cssH - 14), ly = j.hud && lx < j.hud.right && low > j.hud.top ? j.hud.top - 10 : low; // the mission's card sits in the corner
      ctx.fillStyle = SLOT_COLORS[i]; ctx.fillRect(lx - 3, ly - 13, 3, 18);
      const r = j.rivals.find((q) => q.i === i);
      view.tag(ctx, i === j.geo.me ? 'SINÄ' : `${r.w.name.toUpperCase()} · ${r.w.tag}`, lx, ly, false);
    });
    for (const r of j.rivals) {
      const d = r.player.pos; if (!d) continue;
      const X = v.ox + d.x * v.s, Y = v.oy + d.y * v.s, R = Math.max(4, (d.cap?.maxW || 4) * 0.3 * k);
      ctx.strokeStyle = SLOT_COLORS[r.i]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = d.color.hex; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(X + R + 10, Y - R - 10, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  return { open: openSetup, start, finish, quit: quitJam, draw, focusMine, focusAll, cfg, perf, _hist: () => hist };
}
