import { WRITERS, WRITER_BY_ID, RANKS7, isUnlocked } from '../rivals/writers.js';
import { planFor } from '../rivals/plan.js';
import { StrokePlayer } from '../lessons/painter.js';
import { StrokeLog } from '../judging/strokelog.js';
import { measure } from '../judging/metrics.js';
import { verdict, fmtScore, isLineWork } from '../judging/jury.js';
import { letterEvidence } from '../judging/letters.js';
import { juryContext } from '../judging/context.js';
import { careerMatch, rivalFor, grudgeLine } from '../rivals/career.js';
import { createShouts } from '../rivals/shouts.js';
import { compositeRegion } from '../render/compositor.js';
import { load, save } from '../shared/storage.js';

// Battle 1v1: the wall is split in two. The player paints the left half, an
// AI writer paints the right half live with the same spray engine. When the
// time runs out (or the player is done) the jam jury judges both halves.
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const COLORS = { kaari: '#f5c518', sumu: '#7fd1ff', neon: '#ff2d95', ruutu: '#9be564', kipina: '#ff8a1e' };
export const HALF_P = { x: 0, y: 0, w: 200, h: 200 };
export const HALF_R = { x: 200, y: 0, w: 200, h: 200 };
const LIMITS = [5, 10, 15, 20, 30];
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// a view of one half of the wall that the jury's measurements can read
export function halfView(eng, h) {
  const ppc = eng.ppc, x0 = Math.round(h.x * ppc), W = Math.min(eng.W - x0, Math.round(h.w * ppc)), H = eng.H;
  const wl = eng.wall;
  const rgba = new Uint8ClampedArray(W * H * 4), fin = new Uint8Array(W * H), lit = new wl.lit.constructor(W * H * 3), hot = wl.hot ? new wl.hot.constructor(W * H) : null;
  for (let y = 0; y < H; y++) {
    const a = y * eng.W + x0, b = y * W;
    rgba.set(eng.rgba.subarray(a * 4, (a + W) * 4), b * 4);
    fin.set(eng.fin.subarray(a, a + W), b);
    lit.set(wl.lit.subarray(a * 3, (a + W) * 3), b * 3);
    if (hot) hot.set(wl.hot.subarray(a, a + W), b);
  }
  return { W, H, ppc, rgba, fin, dripCount: 0, wall: { lit, hot, params: wl.params } };
}
// The theme of a jam (a word) and the style of a tournament round are looked at too, softly: a miss costs up to one point
// and the result says it aloud (verdict.theme = { word | style, ok, cost, line }). brief: { word, style }
// (block and dub: their black shadow melts into the black outline, so the outline is what can be asked)
const STYLE_MARK = { 's-fade': ['fade', 'häivytys'], 's-3d-persp': ['d3', '3D'], 's-3d-valo': ['d3', '3D'], 's-block': ['outline', 'outline'], 's-blockc': ['d3', 'varjo'], 's-dub': ['outline', 'outline'], 's-throw': ['outline', 'outline'], 's-throw2l': ['outline', 'outline'], 's-kuplat': ['outline', 'outline'], 's-freestyle': ['outline', 'outline'], 's-wild': ['outline', 'outline'], 's-wildfull': ['outline', 'outline'], 's-piece': ['outline', 'outline'], 's-silver': ['chrome', 'kromi'], 's-neonputki': ['neon', 'neon'] };
export function themeCheck(M, v, brief) {
  if (!brief || v.refused) return v;
  let t = null;
  if (brief.word && M.img.letters) {
    const e = letterEvidence(M.img.letters, brief.word, isLineWork(M.img)), cost = e >= 0.5 ? 0 : Math.round(Math.min(1, (0.5 - e) * 2 + 0.2) * 10) / 10;
    t = { word: brief.word, ok: !cost, cost, line: cost ? `Teemana oli ${brief.word}. Tuomarit eivät löytäneet sanaa seinältä.` : `Teema ${brief.word} löytyi seinältä.` };
  } else if (brief.style && STYLE_MARK[brief.style]) {
    const [k, name] = STYLE_MARK[brief.style], sig = v.tech?.[k]; if (!sig) return v;
    t = { style: brief.style, ok: sig.ok, cost: sig.ok ? 0 : 0.5, line: sig.ok ? `Kierroksen tyyli näkyy: ${name} on paikallaan.` : `Kierroksen tyylistä puuttui ${name}.` };
  }
  if (!t) return v;
  if (t.cost) { v.total = Math.max(1, Math.round((v.total - t.cost) * 10) / 10); for (const j of v.judges) j.score = Math.max(1, Math.round((j.score - t.cost) * 10) / 10); }
  v.theme = t; return v;
}
// jury verdict for one half: drips counted by where they started
export function judgeHalf(eng, h, strokes, d0 = 0, salt = 0, jctx = {}) {
  const hv = halfView(eng, h);
  const M = measure(hv, strokes, { surfaceParams: eng.wall.params });
  const n = eng.dripXs.slice(d0).filter((x) => x >= h.x && x < h.x + h.w).length;
  if (!M.img.empty) { M.st.drips = n; M.st.dripsIntended = Math.min(M.st.dripsIntended || 0, n); }
  return themeCheck(M, verdict(M, { ...jctx, salt }), jctx.brief);
}
function snapshot(eng) {
  const c = document.createElement('canvas'); c.width = eng.W; c.height = eng.H;
  const g = c.getContext('2d'), img = g.createImageData(eng.W, eng.H);
  compositeRegion(eng, img.data, 0, 0, eng.W, eng.H, { masks: false });
  g.putImageData(img, 0, 0);
  return c;
}
function crop(src, h, ppc, w = 420) {
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * h.h / h.w);
  c.getContext('2d').drawImage(src, h.x * ppc, h.y * ppc, h.w * ppc, h.h * ppc, 0, 0, c.width, c.height);
  return c;
}

export function createBattle(app, view, actions) {
  const dlg = $('#dlgBattle'), res = $('#dlgBattleRes'), bar = $('#battleBar');
  let hist = load('battles', 1, []);
  let limitMin = load('battleLimit', 1, 10);
  let pickId = load('battleRival', 1, 'nappi');
  let timer = null;
  const shouts = createShouts($('#stage') || document.body);

  const recordOf = (id) => {
    const r = { w: 0, l: 0, d: 0 };
    for (const h of hist) if (h.rival === id) { if (h.res === 'win') r.w++; else if (h.res === 'loss') r.l++; else r.d++; }
    return r;
  };
  const beaten = (id) => hist.some((h) => h.rival === id && h.res === 'win');
  // a writer opens when the one before it has been beaten once
  const unlocked = (i) => isUnlocked(i, beaten) || new URLSearchParams(location.search).has('studio');

  function openPicker() {
    const body = $('#btBody'); body.replaceChildren();
    const grid = el('div', 'btgrid compact');
    WRITERS.forEach((w, i) => {
      const open = unlocked(i), r = recordOf(w.id);
      const c = el('button', `btcard${w.id === pickId ? ' on' : ''}`); c.type = 'button'; c.disabled = !open;
      // compact cards: every writer and the start button fit on a small laptop, the chosen one's story is below the grid
      c.append(el('span', 'bttag', w.tag), el('b', '', w.name), el('small', 'btrank', `${RANKS7[w.rank7]} · taito ${Math.round(w.skill * 10)}/10`),
        el('small', 'btrec', !open ? 'Lukittu' : r.w + r.l + r.d ? `Voitot ${r.w} · tappiot ${r.l}${r.d ? ` · tasan ${r.d}` : ''}` : 'Ei vielä battleja'));
      if (!open) c.title = 'Voita edellinen writer, niin tämä aukeaa.';
      c.onclick = () => { pickId = w.id; save('battleRival', 1, pickId); openPicker(); document.querySelector('.btcard.on')?.focus({ preventScroll: true }); };
      grid.append(c);
    });
    const pw = WRITER_BY_ID[pickId] || WRITERS[0], info = el('div', 'btinfo');
    info.append(el('span', 'bttag', pw.tag), el('p', '', pw.bio), el('p', 'muted', pw.move ? `Seinästä tunnistaa: ${pw.move}.`.replace('..', '.') : `Tunnusmerkki: ${pw.sig}.`));
    const opts = el('div', 'btopts');
    const sel = el('select'); sel.id = 'btLimit';
    for (const m of LIMITS) { const o = el('option', '', `${m} min`); o.value = m; if (m === limitMin) o.selected = true; sel.append(o); }
    sel.onchange = () => { limitMin = +sel.value; save('battleLimit', 1, limitMin); };
    const lab = el('label', '', 'Aikaraja '); lab.append(sel);
    opts.append(lab, el('span', 'muted small', 'Sinä maalaat vasemman puolen, vastustaja oikean. Battlessa ei ole undoa. Älä maalaa toisen puolelle.'));
    body.append(grid, info, opts);
    if (!dlg.open) dlg.showModal();
  }

  // o (optional): tournament { rivalId, wall, limitS, styleId, mode, onEnd(result) };
  // daily.js { writer, word, wall, wallSeed, seed, limitMin, mode, jury, onResult, onQuit, again }
  let lastOpts = {};
  const OWN_HIST = (m) => m === 'daily' || m === 'daily-practice' || m === 'style'; // these keep their own history
  async function start(opts) {
    const o = opts && !(opts instanceof Event) ? opts : {};
    let w = o.writer || WRITER_BY_ID[o.rivalId || pickId] || WRITERS[0];
    // in the career the rival has grown with the chapter and aims at its bar (js/rivals/career.js); free play: the writer as is
    const match = careerMatch(app), set = o.styleId ? [o.styleId] : o.writer && match && w.styles.length === 1 ? w.styles : undefined;
    const rv = rivalFor(match, match && WRITER_BY_ID[w.id] ? { ...w, styles: WRITER_BY_ID[w.id].styles } : w, { styles: set, edge: o.edge, wall: o.wall || 'buff' });
    w = rv.w;
    dlg.close();
    if (app.lesson) app.learn.quit(false);
    const ok = await actions.changeWall(o.wall || 'buff', true, false, o.wallSeed);
    if (!ok) return;
    actions.closeMenu();
    lastOpts = o;
    const limitS = o.limitS || (o.limitMin ?? limitMin) * 60, seed = rv.recipe?.[2] ?? o.seed ?? ((Math.random() * 2 ** 31) >>> 0);
    const plan = planFor(w, { half: HALF_R, limitS, seed, word: o.word, target: rv.target, want: rv.want, wall: app.eng.wall.params, recipe: rv.recipe });
    const log = new StrokeLog();
    const player = new StrokePlayer(app.eng, plan.strokes, plan.cans, { seed, log, wobble: plan.wobble });
    app.battle = { w, plan, log, player, limitS, t: 0, acc: 0, delay: 3, d0: app.eng.dripXs.length, ended: false, tick, opts: o, line: grudgeLine(rv.grudge, plan.styleId), target: rv.aim, mode: o.mode, onEnd: o.onEnd };
    app.slog.reset();
    bar.hidden = false; $('#btName').textContent = `vs ${w.name} (${w.tag})`; $('#btStyle').textContent = plan.style;
    clearInterval(timer); timer = setInterval(() => { updateBar(); if (app.battle && !app.battle.ended && !app.menu?.isOpen?.()) shouts.update(app.battle, app.slog.active); }, 250); updateBar();
    shouts.begin(app.battle);
    app.fullRedraw = true;
    app.toast(`Battle alkaa: ${w.name} maalaa oikealla. Aikaa ${Math.round(limitS / 60)} min.`, 3200);
  }

  function updateBar() {
    const b = app.battle; if (!b) return;
    const left = b.limitS - Math.max(0, b.t - b.delay);
    $('#btTime').textContent = b.t < b.delay ? `alkaa ${Math.ceil(b.delay - b.t)}` : mmss(left);
    $('#btTime').classList.toggle('hurry', left < 60);
    if (b.player.done && !b.told) { b.told = true; $('#btStyle').textContent = b.plan.still ? 'Valmis. Seisoo ja katsoo.' : `${b.plan.style}, valmis`; }
    $('#btProg').style.setProperty('--v', `${Math.round(b.player.progress * 100)}%`);
  }

  // called from the fixed simulation tick
  function tick(dt) {
    const b = app.battle; if (!b || b.ended) return;
    if (app.menu?.isOpen?.()) return; // the menu pauses the battle
    b.t += dt;
    if (b.t > b.delay && !b.player.done) {
      b.acc += dt * b.plan.rate;
      let n = 0;
      while (b.acc >= dt && n < 8) { b.player.step(dt); b.acc -= dt; n++; }
      // the rival's paint sets the engine's drying context: give it back to the player
      if (n) app.eng.setContext(app.paintOf(app.can), app.settings.realism);
    }
    if (b.t - b.delay >= b.limitS) { b.ended = true; setTimeout(() => finish(true), 0); }
  }

  async function finish(timeUp = false) {
    const b = app.battle; if (!b) return;
    b.ended = true;
    if (app.press != null) app.endStroke?.(performance.now());
    if (!b.player.done) {
      app.toast(timeUp ? 'Aika loppui!' : `${b.w.name} viimeistelee…`, 1600);
      await new Promise((r) => setTimeout(r, 60));
      // the rival finishes its last strokes (time up: only what fits in a few seconds)
      const eng = app.eng, dt = 1 / 240; let guard = timeUp ? 240 * 4 : 240 * 600;
      while (!b.player.done && guard-- > 0) { b.player.step(dt); eng.now += dt; eng.stepDrips(dt); }
    }
    for (let k = 0; k < 600; k++) { app.eng.now += 1 / 240; app.eng.stepDrips(1 / 240); }
    clearInterval(timer); bar.hidden = true; shouts.hide();
    app.battle = null; app.fullRedraw = true;
    judge(b);
  }

  // both halves by the same rules. The player's half also knows the career mission (its letters, the works before it);
  // the rival's half is asked for its own word. A style battle looks at the ready letters on both.
  function sideContext(b, side) {
    const o = b.opts, mission = juryContext(app), tplOf = o.tpl ? (side === 'L' ? o.tpl.mask : b.plan.template) : null;
    return { ...(side === 'L' ? mission : mission.letters && b.plan.letters ? { letters: b.plan.letters } : {}), ...(o.jury || {}), ...(tplOf ? { template: tplOf } : {}), ...(o.brief ? { brief: o.brief } : {}) };
  }
  function judgeSide(h, strokes, side, jctx) { return judgeHalf(app.eng, h, strokes, sideD0, side === 'L' ? 11 : 29, jctx); }
  let sideD0 = 0;
  function judge(b) {
    sideD0 = b.d0;
    const mine = app.slog.active;
    // street code: painting over the rival's half disqualifies
    let pts = 0, over = 0;
    for (const r of mine) for (const p of r.pts || []) { pts++; if (p[0] > 203) over++; }
    const vP = judgeSide(HALF_P, mine, 'L', sideContext(b, 'L')), vR = judgeSide(HALF_R, b.log.active, 'R', sideContext(b, 'R'));
    const dq = pts > 20 && over / pts > 0.06;
    const sP = vP.refused || dq ? 0 : vP.total, sR = vR.refused ? 0 : vR.total;
    const resK = Math.abs(sP - sR) < 0.05 ? 'draw' : sP > sR ? 'win' : 'loss';
    if (!OWN_HIST(b.opts.mode)) {
      hist.push({ rival: b.w.id, res: resK, me: sP, them: sR, style: b.plan.style, at: Date.now(), ...(b.mode ? { mode: b.mode } : {}) });
      if (hist.length > 300) hist = hist.slice(-300);
      save('battles', 1, hist);
    }
    app.emit({ battleDone: { rival: b.w.id, res: resK, me: sP, them: sR, dq, style: b.plan.style, mode: b.mode, verdict: dq ? null : vP } }); // career + achievements listen (verdict: the player's half, read by js/career/taidot.js)
    const snap = snapshot(app.eng);
    renderResult({ b, vP, vR, sP, sR, resK, dq, imgP: crop(snap, HALF_P, app.eng.ppc), imgR: crop(snap, HALF_R, app.eng.ppc) });
    b.opts.onResult?.({ b, vP, vR, sP, sR, resK, dq });
    try { b.onEnd?.({ res: resK, me: sP, them: sR, dq, rival: b.w.id, style: b.plan.style }); } catch (e) { console.error(e); }
  }

  function side(title, v, score, img, sub) {
    const col = el('div', 'bside');
    col.append(el('h3', '', title), img);
    if (sub) col.append(el('small', 'muted', sub));
    const tot = el('div', 'btot'); tot.append(el('b', '', fmtScore(score)), el('span', '', v.refused ? 'Ei arvioitu' : v.title));
    col.append(tot);
    if (!v.refused) {
      const js = el('div', 'bjs');
      for (const j of v.judges) { const t = el('span', 'bj', `${j.name} ${fmtScore(j.score)}`); t.style.setProperty('--jc', COLORS[j.id]); js.append(t); }
      const cr = el('div', 'bcrit');
      for (const c of v.criteria) { const r = el('div', 'bc'); const i = el('i'); i.style.setProperty('--v', `${c.score * 10}%`); r.append(el('span', '', c.name), el('span', 'jbar', ''), el('b', '', fmtScore(c.score))); r.children[1].append(i); cr.append(r); }
      col.append(js, cr);
    } else col.append(el('p', 'muted', v.reason));
    return col;
  }
  function renderResult({ b, vP, vR, sP, sR, resK, dq, imgP, imgR }) {
    const body = $('#brBody'); body.replaceChildren();
    const head = el('div', `bhead ${resK}`);
    head.append(el('b', '', resK === 'win' ? 'VOITTO!' : resK === 'loss' ? 'TAPPIO' : 'TASAPELI'),
      el('span', '', dq ? 'Hylätty: maalasit vastustajan työn päälle. Street code: toisen työn päälle ei mennä.' : resK === 'win' ? `Voitit ${b.w.name}n ${fmtScore(sP)}–${fmtScore(sR)}.` : resK === 'loss' ? `${b.w.name} voitti ${fmtScore(sR)}–${fmtScore(sP)}.` : `Tasan ${fmtScore(sP)}–${fmtScore(sR)}.`));
    const cols = el('div', 'bcols');
    cols.append(side('Sinä', vP, sP, imgP, ''), side(`${b.w.name} · ${b.w.tag}`, vR, sR, imgR, `${RANKS7[b.w.rank7]} · ${b.plan.style}`));
    for (const [k, v] of [vP, vR].entries()) if (v.theme) cols.children[k].append(el('p', `btheme${v.theme.ok ? '' : ' miss'}`, v.theme.cost ? `${v.theme.line} Vähennys ${fmtScore(v.theme.cost)}.` : v.theme.line));
    const cm = el('div', 'bcomm');
    if (!vP.refused) { cm.append(el('h4', '', 'Tuomarit sinun työstäsi')); for (const j of vP.judges) { const p = el('p', ''); p.append(el('b', '', `${j.name}: `), document.createTextNode(j.comment)); cm.append(p); } }
    const next = WRITERS.findIndex((w) => w.id === b.w.id) + 1;
    if (resK === 'win' && WRITERS[next] && hist.filter((h) => h.rival === b.w.id && h.res === 'win').length === 1) cm.append(el('p', 'bunlock', `Uusi vastustaja avattu: ${WRITERS[next].name} (${RANKS7[WRITERS[next].rank7]})`));
    body.append(head, cols, cm);
    // a mode with its own screen (daily, style battle) goes back there instead of the battle picker
    $('#brAgain').textContent = lastOpts.againLabel || (lastOpts.again ? 'Takaisin' : 'Uusi battle');
    if (!res.open) res.showModal();
  }

  $('#btStart').onclick = () => start();
  $('#btCancel').onclick = () => dlg.close();
  $('#btDone').onclick = async () => { if (app.battle && await actions.confirm('Lopeta battle?', 'Työsi menee tuomaristolle nyt. Vastustaja maalaa työnsä loppuun.', 'Tuomaristolle')) finish(false); };
  $('#btQuit').onclick = async () => { if (app.battle && await actions.confirm('Luovuta battle?', 'Battle päättyy tappioon ilman arviointia.', 'Luovuta')) { const b = app.battle; if (!OWN_HIST(b.opts.mode)) { hist.push({ rival: b.w.id, res: 'loss', me: 0, them: 0, style: b.plan.style, at: Date.now(), quit: true }); save('battles', 1, hist); } clearInterval(timer); bar.hidden = true; shouts.hide(); app.battle = null; app.fullRedraw = true; app.emit({ battleDone: { rival: b.w.id, res: 'loss', quit: true, mode: b.mode } }); b.opts.onQuit?.(b); try { b.onEnd?.({ res: 'loss', me: 0, them: 0, quit: true, rival: b.w.id }); } catch (e) { console.error(e); } } };
  $('#brAgain').onclick = () => { res.close(); if (lastOpts.again) lastOpts.again(); else openPicker(); };
  $('#brSave').onclick = () => { res.close(); actions.saveWork(); };
  $('#brClose').onclick = () => res.close();
  return { open: openPicker, start, finish, _hist: () => hist, _setRival: (id) => { pickId = id; }, _setLimit: (m) => { limitMin = m; } };
}
