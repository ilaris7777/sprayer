import { measure } from '../judging/metrics.js';
import { verdict, fmtScore } from '../judging/jury.js';
import { juryContext } from '../judging/context.js';
import { JUDGES, PLACES, adviceFor } from '../judging/bank.js';
import { gallery } from '../data/gallery.js';
import { load, save } from '../shared/storage.js';
import { getCareer } from '../career/state.js';
import { BY_ID } from '../lessons/catalog.js';
import { reduced } from '../fx/celebrate.js';

// Jam jury: five judges reveal their scores one by one, then the total with the mission bar, a personal best and the
// techniques they saw, and "Raati sanoo": the two things to practise next. Everything is computed locally.
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const COLORS = { kaari: '#f5c518', sumu: '#7fd1ff', neon: '#ff2d95', ruutu: '#9be564', kipina: '#ff8a1e' };
const NOTES = Object.fromEntries(JUDGES.map((j) => [j.id, j.note || '']));
// techniques seen (verdict.tech), the most impressive first
const STICKERS = [['d3', '3D'], ['fade', 'Häivytys'], ['neon', 'Neon'], ['candy', 'Candy'], ['chrome', 'Kromi'], ['stencil', 'Sapluuna'], ['mask', 'Maskattu reuna'], ['feature', 'Seinä mukana'], ['highlight', 'Valot'], ['drips', 'Hallitut valumat'],
  ['tilt', 'Kallistettu varjo'], ['brush', 'Sivellin'], ['roller', 'Tela'], ['outline', 'Outline'], ['layers', 'Kerrokset'], ['caps3', 'Kolme capia'], ['letters', 'Selvät kirjaimet'], ['clean', 'Siisti jälki']];

// ---------- what the judges remember ----------
// { n, top, best: { judge: score }, fault: { judge: part }, said: [line hashes], sig }: in the career save during a job (d.raati), otherwise its own key
const runOf = (app) => app.ura?.runner?.active || null;
const readMem = (career) => ({ n: 0, top: 0, best: {}, fault: {}, said: [], sig: null, ...(career ? career.d.raati : load('raati', 1, {})) });
const writeMem = (career, mem) => { if (career) { career.d.raati = mem; career.save?.(); } else save('raati', 1, mem); };
let wall = null; // the wall being judged: { first stroke, career, before: the memory from before this wall }
function memoryFor(app, career) {
  const first = app.slog.list?.[0] || null, mem = readMem(career);
  if (!wall || wall.first !== first || wall.career !== career) wall = { first, career, before: { best: { ...mem.best }, top: mem.top, n: mem.n, sig: mem.sig } };
  return { ...mem, best: wall.before.best, top: wall.before.top, now: null }; // asked again on the same wall: records and the last work stay those of earlier walls
}
function remember(career, mem, v) {
  const now = mem.now || { said: [], fault: {}, score: {} }, best = { ...wall.before.best };
  for (const [id, s] of Object.entries(now.score)) best[id] = Math.max(best[id] || 0, s);
  writeMem(career, { n: wall.before.n + 1, top: Math.max(wall.before.top || 0, v.total), best, fault: now.fault, said: [...(mem.said || []), ...now.said].slice(-90), sig: v.sig });
}
// the career as the judges know it, when context.js does not say it already
function careerFacts(run, career) { const d = career.d; return { rank: d.rank || 0, flags: d.flags || {}, crew: d.crew || null, route: d.route || null, district: run.m?.district || null }; }

export async function judgeWall(app, { salt = 0 } = {}) {
  let previous = [];
  try { previous = (await gallery.list()).map((w) => w.verdict?.sig).filter(Boolean); } catch { /* no gallery */ }
  const M = measure(app.eng, app.slog.active), run = runOf(app), career = run ? getCareer() : null, mem = memoryFor(app, career);
  const more = juryContext(app) || {}, p = run?.m?.params || {};
  const ctx = { previous, salt, mem, last: wall.before.sig, ...(career ? { career: careerFacts(run, career), bar: p.minScore } : {}), ...(p.abstract ? { abstract: true } : {}), ...more };
  const v = verdict(M, ctx);
  if (!v.refused) {
    const has = (id) => !!BY_ID[id];
    v.advice = adviceFor(v, M, ctx, has); v.bar = ctx.bar || null; v.record = mem.n > 0 && v.total > (mem.top || 0) + 0.05;
    remember(career, mem, v);
  }
  app.lastVerdict = { key: verdictKey(app), v };
  app.emit({ juryVerdict: v, verdict: v }); // career + achievements listen
  return v;
}
import('../career/missions.js').then((m) => { PLACES.titleOf = (id) => m.MISSION_BY_ID[id]?.title || ''; }).catch(() => { /* the words manage without job names */ });
export const verdictKey = (app) => `${app.history?.undoStack.length ?? 0}:${app.slog.n}:${app.eng?.dripCount ?? 0}`;

export function createJuryPanel(app, actions) {
  const dlg = $('#dlgJury'), body = $('#juryBody');
  let timers = [], finish = null;
  const clear = () => { timers.forEach(clearTimeout); timers = []; finish = null; };
  body.tabIndex = -1;
  async function open() {
    if (!app.eng) return;
    if (app.lesson) return app.toast('Tunnilla arvion tekee tehtävä itse. Tuomaristo arvioi vapaan maalauksen.');
    clear();
    body.replaceChildren(el('p', 'jwait', 'Tuomaristo kävelee seinän eteen…'));
    dlg.showModal(); body.focus({ preventScroll: true });
    const v = await judgeWall(app);
    if (dlg.open) render(v);
  }
  function render(v) {
    clear();
    if (v.refused) { body.replaceChildren(el('p', 'jrefuse', v.reason)); $('#jClose').focus(); return; }
    const head = el('div', 'jhead');
    const total = el('div', 'jtotal'); const big = el('b', '', '–'); const tt = el('span', 'jtitle', ''); const ln = el('small', '', '');
    total.append(big, tt, ln); head.append(total);
    if (v.record) { const r = el('span', 'jrecord', 'Oma ennätys'); total.append(r); }
    if (v.bar) {
      const ok = v.total >= v.bar, b = el('div', `jgoal ${ok ? 'ok' : 'no'}`), track = el('span', 'jgtrack'), fill = el('i'), mark = el('u'); fill.style.setProperty('--v', `${v.total * 10}%`); mark.style.left = `${v.bar * 10}%`; track.append(fill, mark);
      b.append(track, el('small', '', ok ? `Raja ${fmtScore(v.bar)} ylittyi` : `Raja ${fmtScore(v.bar)}, puuttui ${fmtScore(v.bar - v.total)}`)); total.append(b);
    }
    const crit = el('div', 'jcrit');
    for (const c of v.criteria) {
      const row = el('div', 'jc'); const bar = el('i'); bar.style.setProperty('--v', '0%');
      row.append(el('span', '', c.name), el('span', 'jbar', ''), el('b', '', '–'));
      row.children[1].append(bar); row.dataset.v = c.score; crit.append(row);
    }
    const side = el('div', 'jside'); side.append(crit);
    const seen = STICKERS.filter(([id]) => v.tech?.[id]?.ok).slice(0, 4);
    if (seen.length) { const st = el('div', 'jstick'); st.append(el('small', '', 'Raati näki')); for (const [id, name] of seen) { const s = el('span', 'jst', name); s.dataset.t = id; st.append(s); } side.append(st); }
    head.append(side);
    const cards = el('div', 'jcards');
    for (const j of v.judges) {
      const c = el('div', 'jcard'); c.style.setProperty('--jc', COLORS[j.id] || '#fff');
      const top = el('div', 'jtop'); top.append(el('span', 'jav', j.name[0]), el('div', 'jwho'));
      top.lastChild.append(el('b', '', j.name), el('small', '', j.role));
      const sc = el('div', 'jscore', '?'); top.append(sc);
      const cm = el('p', 'jcomm', j.comment); cm.hidden = true;
      c.append(top, cm); if (NOTES[j.id]) c.append(el('small', 'jnote', NOTES[j.id]));
      cards.append(c);
    }
    const says = saysBox(v);
    const skip = el('p', 'jskip', 'Enter näyttää kaikki heti');
    body.replaceChildren(head, cards, ...(says ? [says] : []), skip);
    body.classList.add('revealing');
    // reveal: one judge at a time, then the total, the criteria and what to practise
    const showCard = (i) => { const c = cards.children[i], j = v.judges[i]; if (c.classList.contains('on')) return; c.classList.add('on'); c.querySelector('.jscore').textContent = fmtScore(j.score); c.querySelector('.jcomm').hidden = false; };
    const end = () => {
      if (!finish) return; timers.forEach(clearTimeout); timers = []; finish = null;
      v.judges.forEach((_, i) => showCard(i)); body.classList.remove('revealing'); skip.remove();
      big.textContent = fmtScore(v.total); tt.textContent = v.title; ln.textContent = v.line; total.classList.add('on'); head.classList.add('on'); says?.classList.add('on');
      for (const r of crit.children) { r.querySelector('i').style.setProperty('--v', `${r.dataset.v * 10}%`); r.querySelector('b').textContent = fmtScore(+r.dataset.v); }
      if (dlg.contains(document.activeElement) || document.activeElement === document.body) $('#jClose').focus({ preventScroll: true });
      app.emit({ celebrate: { kind: 'jury', dlg, el: total, score: v.total } }); // presentation only (js/fx/celebrate.js)
    };
    finish = end;
    if (reduced()) { end(); return; }
    v.judges.forEach((_, i) => timers.push(setTimeout(() => showCard(i), 450 + i * 560)));
    timers.push(setTimeout(end, 450 + v.judges.length * 560 + 250));
  }
  // "Raati sanoo": the two things that would raise the score most, each with a way to practise it
  function saysBox(v) {
    if (!v.advice?.length) return null;
    const box = el('section', 'jsays'); box.append(el('h3', '', 'Raati sanoo'));
    const list = el('div', 'jsrow');
    for (const a of v.advice) {
      const it = el('div', 'jsay'), tx = el('p'); tx.append(el('b', '', a.name), el('span', '', a.text)); it.append(tx);
      const les = a.lesson && BY_ID[a.lesson];
      if (les) {
        const b = el('button', 'btn small ghost', `Harjoittele: ${les.title}`); b.type = 'button';
        b.onclick = () => {
          if (runOf(app)) { app.emit({ practice: les.id, quiet: true, why: a.name }); b.textContent = 'Lisättiin harjoituslistaan'; b.disabled = true; b.classList.add('done'); $('#jClose').focus({ preventScroll: true }); return; }
          dlg.close(); actions.closeMenu?.(); app.learn.start(les.id);
        };
        it.append(b);
      }
      list.append(it);
    }
    box.append(list); return box;
  }
  dlg.addEventListener('keydown', (e) => { if (finish && (e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button')) { e.preventDefault(); e.stopPropagation(); finish(); } });
  body.addEventListener('click', (e) => { if (finish && !e.target.closest('button')) finish(); });
  $('#jClose').onclick = () => dlg.close();
  $('#jSave').onclick = () => { dlg.close(); actions.saveWork(); };
  dlg.addEventListener('close', clear);
  return { open, _render: render };
}
