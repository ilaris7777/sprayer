// A lesson with a person beside you: the shared engine of the mission types mentori, apurina and harjoitus
// (docs/ura2-sopimus.md, section 6). The school gives the cans, trying costs nothing and leaving costs nothing.
//   mentori    params: { lesson, lesson2?, minScore: 60–70, note?: 'one line', skill?: { fade: 1 }, scene?: [lines], drill?: lessonId }
//   apurina    the same and with: writer or npc id (paints the other phases), player?: [phase indexes the player paints]
//   harjoitus  params: { lessons: [ids] | lesson, min: 6 }
// lesson2 is used instead of lesson when it exists in the catalogue; unknown ids in lessons are skipped.
// Under the bar the person says what to fix (js/career/mentorit.js) and the mission stays open: the runner never sees a failure.
// The reward of the first pass also carries params.skill and params.note, so missions they open are announced on the result.
import { BY_ID, styleWord } from '../../lessons/catalog.js';
import { registerStatus } from '../missions.js';
import { payout } from '../economy.js';
import { el, dialog } from '../ui.js';
import { linesOf } from '../text.js';
import { personOf, say, fixLine, problemOf, drillFor } from '../mentorit.js';

export const LESSON_TYPES = new Set(['mentori', 'apurina', 'harjoitus']);
const NO_PENALTY = { money: 0, rep: 0 };
export function soften(m) { // the rules of these types, whatever the data says: no fee, no fine, a drill can be repeated
  if (!LESSON_TYPES.has(m.type)) return;
  if (m.penalty?.money !== 0 || m.penalty?.rep !== 0) m.penalty = NO_PENALTY;
  if (m.fee) m.fee = 0;
  if (m.type === 'harjoitus' && m.repeat == null) m.repeat = true;
}
registerStatus((m) => { soften(m); return null; });
// what the runner asks and says when the player leaves in the middle (missions.js, abort)
export const LEAVE = { title: 'Lopetetaanko tältä erää?', text: 'Harjoittelu ei maksa mitään, ja tehtävä jää auki. Voit jatkaa sitä milloin vain.', ok: 'Lopeta', toast: 'Tehtävä jäi auki. Voit palata siihen milloin vain.' };

// ---------- data helpers (pure, tested in tests/taidot.test.mjs) ----------
export const hasLesson = (id) => !!BY_ID[id];
export const lessonOf = (p = {}) => (hasLesson(p.lesson2) ? p.lesson2 : p.lesson);
export function lessonsOf(p = {}) { const l = [].concat(p.lessons || []).filter(hasLesson); return l.length ? l : [lessonOf(p)].filter(hasLesson); }
export const bar100 = (v, d = 60) => { const n = Number(v ?? d) || d; return Math.round(n <= 10 ? n * 10 : n); }; // 6 and 60 mean the same
export const skillOf = (p = {}) => Object.fromEntries(Object.entries(p.skill || {}).map(([k, n]) => [k, Math.min(2, n)])); // a lesson never gives level 3, only a wall does
export const titleOf = (id) => BY_ID[id]?.title || id;
const PH = new Map();
export function phaseTitles(id, writer = '') {
  const les = BY_ID[id]; if (!les) return [];
  const word = les.track === 'style' ? styleWord(writer) : '', key = `${id}:${word}`;
  if (!PH.has(key)) { try { PH.set(key, les.build({ word }).phases.map((q) => q.title)); } catch { return []; } }
  return PH.get(key);
}
// who paints what on a shared wall: the helper has the sketch, the outlines and the finish, the player the fills, shadows and backgrounds
const HELPER_PART = /luonnos|luuranko|apuviiva|outline|reunaviiva|ääriviiva|highlight|valoreuna|valot$|valkoinen ydin|kuplat edestä|hahmon muodot|iso kuutio|lohko jokaiselle|katoamispiste|pakopist|horisontti|pilko|terävät reunat|vektoriviivat|kasvot|silmät|kipinät|tähdet|välkkeet|vesiraja/i;
export function splitPhases(titles, player = null) { // -> { mine: [indexes], theirs: [indexes] } or null (too few phases: a normal lesson)
  const all = titles.map((_, i) => i);
  let mine = [...new Set([].concat(player ?? []))].filter((i) => all.includes(i)).sort((a, b) => a - b);
  if (!(mine.length && mine.length < all.length)) {
    if (all.length < 3) return null;
    mine = all.filter((i) => !HELPER_PART.test(titles[i]));
    if (mine.length === all.length) mine = all.slice(1);
    if (!mine.length) mine = all.slice(1, -1);
  }
  return { mine, theirs: all.filter((i) => !mine.includes(i)) };
}
export const joinFi = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} ja ${a[a.length - 1]}` : a[0] || '');
// the weakest measured rows of a lesson: [{ phase, title, name, s, what, kind }], worst first. rows: { phaseIndex: { score, rows } }
export function weakest(rows, phases, n = 3) {
  const out = [];
  for (const [k, r] of Object.entries(rows || {})) (r.rows || []).forEach((x, i) => { if (x.s < 0.85) out.push({ phase: +k, title: phases?.[k]?.title || '', name: x.name, s: x.s, w: x.w ?? 1, what: String(x.msg || '').split(' – ')[0], kind: problemOf(x, phases?.[k]?.checks?.[i]) }); });
  return out.sort((a, b) => (1 - b.s) * b.w - (1 - a.s) * a.w).slice(0, n);
}
export const drillOf = (kind, not = '') => drillFor(kind).find((id) => hasLesson(id) && id !== not) || null;

// ---------- the person on the stage ----------
const seed = () => Math.floor(Math.random() * 997);
export function face(who, size = 46) { // like portrait() of ui.js, also for writers who are not npcs
  const p = el('span', 'ura-face'); p.style.setProperty('--c', who.color); p.style.width = p.style.height = `${size}px`; p.append(el('b', '', who.name[0])); p.title = who.name; return p;
}
export const sayRow = (who, text, size = 40) => { const row = el('div', 'ura-line taidot-sanoo'), t = el('div', 'ura-say'); t.append(el('b', '', who.name), el('p', '', text)); row.append(face(who, size), t); return row; };
// a small figure at the edge of the wall. The words fade away by themselves and at the first spray, so they never cover the work.
export function beside(app, who) {
  const box = el('div', 'taidot-vieressa'), b = el('div', 'taidot-kupla'), p = el('p'); let t = 0;
  b.append(el('b', '', who.name), p); box.append(b, face(who, 48)); (document.querySelector('#stage') || document.body).append(box);
  const hush = () => { clearTimeout(t); box.classList.remove('puhuu'); };
  const off = app.on((w) => { if (w && w.stroke) hush(); });
  return {
    who, el: box, hush,
    say(text, ms = 7500) { if (!text) return; p.textContent = text; box.classList.remove('puhuu'); void box.offsetWidth; box.classList.add('puhuu'); clearTimeout(t); t = setTimeout(hush, ms); },
    line(key) { this.say(say(who.voice, key, seed())); },
    remove() { off(); clearTimeout(t); box.remove(); },
  };
}

// ---------- one lesson inside a mission ----------
// -> { total, stars, scores, rows, phases } when it is finished, null when the player left, { stopped: true } when the mission ended meanwhile
export async function playLesson(ctx, id, { helper = null, onPhase = null, onOpen = null } = {}) {
  const { app, run } = ctx, rows = {}; let got = null, stopped = false;
  const mine = () => app.lesson?.les.id === id;
  const off = app.on((w) => {
    if (!w || typeof w !== 'object') return;
    if (w.celebrate?.kind === 'phase' && mine() && app.lesson.last) {
      const r = app.lesson.last, k = app.lesson.phase; if (!rows[k] || r.score >= rows[k].score) rows[k] = { score: r.score, rows: r.rows };
      onPhase?.({ dlg: w.celebrate.dlg, k, r, phases: app.lesson.p.B.phases });
    }
    if (w.lessonDone?.id === id && !got) { got = w.lessonDone; w.handled = true; } // the career shows the result
  });
  run.stopLesson = () => { stopped = true; };
  try {
    await app.learn.start(id, false, helper ? { helper } : {});
    if (stopped && mine()) app.learn.quit(false); // given up while the wall was still loading
    if (!stopped && mine()) onOpen?.();
    while (!got && !stopped && mine()) await new Promise((r) => setTimeout(r, 120));
    if (stopped) return { stopped: true };
    if (!got) return null;
    const c = app.lesson, phases = c?.p.B.phases || [];
    if (c?.last && !Object.keys(rows).length) rows[c.phase] = { score: c.last.score, rows: c.last.rows }; // tests hand the result in without the dialogs
    if (mine()) app.learn.quit(false); // the wall stays, the finished lesson does not listen to keys any more
    return { total: got.total, stars: got.stars, scores: got.scores, rows, phases };
  } finally { off(); run.stopLesson = null; }
}

// the person's words in the lesson's own result dialog, after every phase
export function coach(dlg, who, text) {
  const form = dlg?.querySelector('form') || dlg; if (!form || !text) return;
  form.querySelector('.taidot-sanoo')?.remove();
  const row = sayRow(who, text), end = form.querySelector('.row.end'); if (end) end.before(row); else form.append(row);
}

// ---------- the talk after a try that did not reach the bar ----------
// buttons: [{ id, text, main }]. Resolves with the id, or null when the dialog is closed with Esc.
export function talk(run, { who, kicker = '', title = '', lines = [], total, bar, weak = [], advice = '', extra = null, buttons }) {
  return new Promise((resolve) => {
    const d = dialog('taidot-puhe'); let pick = null;
    const head = el('div', 'taidot-puhe-h'), tx = el('div'), sc = el('div', 'taidot-puhe-n');
    tx.append(el('small', 'ura-kicker', kicker), el('h2', '', title));
    sc.append(el('b', '', String(total)), el('small', '', `raja ${bar}`));
    head.append(face(who, 64), tx, sc);
    const meter = el('div', 'taidot-mitta'), fill = el('i'), mark = el('span'); fill.style.width = `${Math.min(100, total)}%`; mark.style.left = `${bar}%`; meter.append(fill, mark);
    const says = el('div', 'taidot-puhe-l'); for (const t of lines) says.append(el('p', '', t));
    d.append(head, meter, says); if (total >= bar) d.classList.add('ok'); if (extra) d.append(extra);
    if (weak.length) {
      const box = el('div', 'taidot-heikot'); box.append(el('h4', '', 'Tästä pisteet lähti'));
      for (const w of weak) { const r = el('div', 'taidot-heikko'), b = el('span', 'rbar'), f = el('i', w.s > 0.5 ? 'mid' : 'low'); f.style.width = `${Math.max(4, Math.round(w.s * 100))}%`; b.append(f); const n = el('div'); n.append(el('b', '', w.name), el('small', '', w.what.toLowerCase().startsWith(w.title.toLowerCase()) ? w.what : [w.title, w.what].filter(Boolean).join(' · '))); r.append(n, b); box.append(r); }
      d.append(box);
    }
    if (advice) { const a = el('div', 'taidot-neuvo'); a.append(el('b', '', 'Kokeile näin'), el('p', '', advice)); d.append(a); }
    const row = el('div', 'row end'); let main = null;
    for (const b of buttons) { const x = el('button', `btn ${b.main ? 'accent' : 'ghost'}`, b.text); x.dataset.id = b.id; x.onclick = () => { pick = b.id; d.close(); }; if (b.main) main = x; row.append(x); }
    d.append(row);
    run.closeTalk = () => d.close();
    d.addEventListener('close', () => { run.closeTalk = null; d.remove(); resolve(pick); }, { once: true });
    d.showModal(); main?.focus();
  });
}

// ---------- shared start and end of a lesson mission ----------
export function open(ctx, who) {
  const { app, run, career, m, p } = ctx;
  soften(m); run.prevWriter = app.settings.writer; app.settings.writer = career.tag; // style lessons are painted with the career tag
  // the first pass: the skill and the note go through the same reward as everything else
  const note = p.note && { id: `taito-${m.id}`, title: `${who.name}: ${titleOf(lessonsOf(p)[0])}`, text: p.note, npc: who.npc || undefined, skill: Object.keys(p.skill || {})[0] };
  if (p.skill || note) m.reward = { ...m.reward, ...(p.skill ? { skill: { ...skillOf(p), ...m.reward?.skill } } : {}), ...(note ? { note: [note, ...[].concat(m.reward?.note || [])] } : {}) };
  ctx.actions.closeMenu(); ctx.ui.hideHub?.(); // the lesson is played in the studio, not behind the map
  const hud = ctx.ui.hud?.el; if (hud && !hud.dataset.seat) hud.classList.add('lesson'); // the lesson card owns the lower left corner
  run.beside = beside(app, who);
  return run.beside;
}
export function tidy(ctx) { // every way out goes through here
  const { app, run } = ctx; if (run.tidied) return; run.tidied = true;
  run.stopLesson?.(); run.closeTalk?.(); run.beside?.remove();
  if (run.prevWriter !== undefined && app.settings.writer !== run.prevWriter) app.setSetting('writer', run.prevWriter);
  if (app.lesson) app.learn.quit(false);
  app.learn.hide(); // the card's own "Lopeta" opens the lesson list
}
export function leave(ctx, text = LEAVE.toast) { tidy(ctx); ctx.cancel(text); }
export function remember(ctx, total) { const { career, m } = ctx, ms = career.ms(m.id); if (total / 10 > (ms.best || 0)) career.setMs(m.id, { best: total / 10 }); } // also a try under the bar
// minScore is given in points of the lesson (65), so the runner cannot see how far over the bar the work went: the same +40 % scale here
export function extraPay(ctx, total, bar) { if (ctx.run.replay) return {}; const at = (s) => payout(ctx.m.reward, { score: s / 10, min: bar / 10 }), a = at(total), b = at(bar); return { bonusMoney: a.money - b.money, bonusRep: a.rep - b.rep }; }

// ---------- mentori and apurina ----------
export function helperOf(m, writer = '') { // { who, name, phases, split, titles } or null
  const p = m.params || {}, titles = phaseTitles(lessonOf(p), writer), split = splitPhases(titles, p.player), who = personOf(p.with || m.giver);
  return split && { who, name: who.name, phases: new Set(split.theirs), split, titles };
}
export async function lessonMission(ctx, { shared = false } = {}) {
  const { app, m, p, run, career } = ctx, id = lessonOf(p), bar = bar100(p.minScore), help = shared ? helperOf(m, career.tag) : null;
  const who = help ? help.who : personOf(m.giver || p.with), voice = who.voice;
  if (p.scene?.length) { await ctx.ui.scene(p.scene, m); if (run.ended || run.tidied) return; }
  const side = open(ctx, who); let tries = 0, bad = {}; // bad: how many times each phase went under the bar
  let handed = false;
  const off = app.on((w) => {
    if (w?.helperPhase) { handed = !w.helperPhase.on; if (!handed) side.line('apu'); else if (help?.phases.has(w.helperPhase.k + 1) === false && w.helperPhase.k + 1 < help.titles.length) side.line('jatko'); }
    else if (w === 'demoEnd' && !handed) setTimeout(() => { if (!run.tidied && app.lesson && !app.demo && !app.lesson.demoDone) side.line('vuoro'); }, 1800); // the model has been wiped off
    else if (w === 'demoEnd') handed = false;
  });
  const onPhase = ({ dlg, k, r, phases }) => {
    const w = weakest({ [k]: r }, phases, 1)[0]; if (r.score < bar) bad[k] = (bad[k] || 0) + 1;
    coach(dlg, who, r.score >= 85 || !w ? say(voice, r.score >= bar ? 'hyva' : 'muu', seed()) : r.score < bar && bad[k] > 2 ? say(voice, 'monta', seed()) : say(voice, w.kind, seed()));
  };
  try {
    for (;;) {
      const r = await playLesson(ctx, id, { onPhase, onOpen: () => { if (!help?.phases.has(0)) side.line(tries > 1 ? 'monta' : 'alku'); }, helper: help && { name: help.name, phases: help.phases, real: tries ? 2 : [12, 6, 4] } });
      if (r?.stopped || run.ended) return;
      if (!r) return leave(ctx);
      tries++; if (r.total < bar) remember(ctx, r.total); // a pass is stored by the runner
      if (r.total >= bar) {
        if (help) { side.line('hyva'); await new Promise((ok) => setTimeout(ok, 1500)); if (run.tidied) return; } // a moment to look at the shared wall
        tidy(ctx);
        const lines = [help ? `Oma osuutesi ${r.total}/100. ${help.name} teki loput: ${joinFi(help.split.theirs.map((i) => help.titles[i])).toLowerCase()}.` : `Tulos ${r.total}/100.`];
        return ctx.done({ score: r.total / 10, ok: true, lines, stars: r.stars, ...extraPay(ctx, r.total, bar), extra: { lesson: { id, total: r.total, tries, ...(help ? { mine: help.split.mine.map((i) => help.titles[i]) } : {}) } } });
      }
      // under the bar: what to fix, in this person's words, and the mission stays open
      const weak = weakest(r.rows, r.phases, 3), kind = weak[0]?.kind || 'muu', drill = hasLesson(p.drill) ? p.drill : drillOf(kind, id), lose = tries === 1 ? linesOf(m.lose, career).map((l) => l[1]) : [];
      const lines = [...lose.slice(0, 2), say(voice, bar - r.total <= 4 ? 'melkein' : kind, seed())];
      const pick = await talk(run, { who, kicker: `${titleOf(id)} · yritys ${tries}`, title: 'Ei vielä', lines, total: r.total, bar, weak, advice: fixLine(kind, seed()),
        buttons: [{ id: 'leave', text: 'Riittää tältä erää' }, ...(drill ? [{ id: 'drill', text: `Harjoittele ensin: ${titleOf(drill)}` }] : []), { id: 'again', text: 'Uudestaan', main: true }] });
      if (run.tidied || run.ended) return;
      if (pick === 'again' || pick === 'drill') bad = {};
      if (pick === 'again') continue;
      if (pick === 'drill') {
        side.say('Käsi lämpimäksi ensin. Sitten palataan tähän.');
        const w = await playLesson(ctx, drill, {}); if (w?.stopped || run.ended) return;
        app.emit({ drillDone: { id: drill, total: w?.total || 0 } }); // taidot.js counts it as practice
        if (w) app.toast(`${titleOf(drill)}: ${w.total}/100. Nyt takaisin tehtävään.`, 2600); else app.learn.hide();
        continue;
      }
      if (drill) app.emit({ practice: drill, quiet: true }); // the practice list remembers what was weak
      return leave(ctx, `${who.name} pitää paikan auki. Palaa, kun käsi on levännyt.`);
    }
  } finally { off(); }
}
