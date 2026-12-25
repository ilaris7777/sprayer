// Skills in play: what proves each skill level, the check `prove`, practice suggestions, and the parts of the brief and the result that
// speak about skills. See docs/ura2-sopimus.md, sections 6 and 7. The pure rules are in skills.js, the notebook pages in taidot-sivut.js.
//
// Evidence lives in career.d.taidot (defaults are filled where it is read):
//   les  { lessonId: { best, n, d, t, s? } }       passed lessons: times, of those as practice, s = only these skills (a shared wall)
//   st   { skill: { 1|2|3: { t, day, how, title, where, who } } }   the stamps of the Taidot pages
//   seen { skill: { t, day, title } }              the jury saw it on a wall before the skill was practised: a pencil mark
//   todo [{ id, t, why, from }], weak [{ id, t, why, from }]        the practice list: asked for, and the weakest parts of the last walls
//   ch   { chapter: [{ s: skill, n: level }] }     what was learned in each chapter
//   sync ms                                         free lessons passed after this moment are read in when the career is loaded
import { load } from '../shared/storage.js';
import { onCareer, getCareer } from './state.js';
import { MISSIONS, MISSION_BY_ID, registerCheck, boardFor } from './missions.js';
import { DISTRICT_BY_ID, SPOT_BY_ID, NPCS } from './world.js';
import { SKILL_BY_ID, LESSON_PASS, skillsOfLesson, skillsOfPhases, levelFromLessons, techList, techNames, missingTech, verdictOf, wallProof, weakLessons, TECH } from './skills.js';
import { LESSON_TYPES, hasLesson, lessonOf, titleOf } from './types/oppitunti.js';
import { initViews } from './taidot-sivut.js';

let app = null, hub = null;
let cause = null; // where the level that is being raised right now comes from
let fresh = [];   // levels raised during the running mission: shown on its result
export const side = { practising: false }; // a drill from the notebook or a brief is open (taidot-sivut.js, practise)

// ---------- state ----------
const BLANK = { les: {}, st: {}, seen: {}, todo: [], weak: [], ch: {}, sync: 0 };
export function bookOf(career) { const t = (career.d.taidot ||= {}); for (const [k, v] of Object.entries(BLANK)) if (t[k] == null) t[k] = Array.isArray(v) ? [] : typeof v === 'object' ? {} : v; return t; }
const LEARN = new Set([...LESSON_TYPES, 'exam']);
const HOW = { exam: 'tentti', mentori: 'oppi', apurina: 'apuri', harjoitus: 'harjoitus', luonnos: 'luonnos' };
const placeOf = (m) => SPOT_BY_ID[m.spot]?.name || DISTRICT_BY_ID[m.district]?.name || '';
const sourceOf = (m) => ({ how: HOW[m.type] || 'seina', title: m.title, where: placeOf(m), who: NPCS[m.giver]?.name || '', chapter: m.chapter });
const lessonSource = (id, how = 'vapaa') => ({ how, title: titleOf(id), where: 'Pajakoulu', who: '' });

// ---------- raising a level ----------
function raise(career, skills, src) { // from the lessons passed so far
  const les = bookOf(career).les, up = [];
  for (const s of skills) { const n = levelFromLessons(s, les); if (n > career.skill(s)) { cause = src; try { career.setSkill(s, n); } finally { cause = null; } up.push(s); } }
  return up;
}
// a passed lesson: practice = a drill, a repeat or the practice list. only = the skills it counts for (a shared wall)
export function addLesson(career, id, total, src, { practice = false, only = null } = {}) {
  if (!(total >= LESSON_PASS) || !id) return [];
  const t = bookOf(career), old = t.les[id], r = (t.les[id] ||= { best: 0, n: 0, d: 0 });
  r.best = Math.max(r.best, Math.round(total)); r.n++; if (practice) r.d++; r.t = Date.now();
  if (!only) delete r.s; else if (!old) r.s = only; else if (r.s) r.s = [...new Set([...r.s, ...only])];
  t.todo = t.todo.filter((x) => x.id !== id); t.weak = t.weak.filter((x) => x.id !== id); // done, off the practice list
  return raise(career, only || skillsOfLesson(id), src);
}
// a passed work on a real wall: level 3 for what was practised, a pencil mark for the rest
export function addWall(career, verdict, src) {
  const t = bookOf(career), p = wallProof(verdict), up = [], pencil = [];
  for (const s of p.skills) {
    if (career.skill(s) === 2) { cause = src; try { career.setSkill(s, 3); } finally { cause = null; } up.push(s); }
    else if (career.skill(s) < 2) { t.seen[s] ||= { t: Date.now(), day: career.d.clock.day, title: src.title }; pencil.push(s); }
  }
  return { ...p, up, pencil };
}
// lessons to practise: 'todo' was asked for (the jury panel, a mentor), 'weak' comes from the last walls
export function suggest(career, list, id, why = '', from = '') {
  if (!hasLesson(id)) return false;
  const t = bookOf(career); t[list] = [{ id, t: Date.now(), why, from }, ...t[list].filter((x) => x.id !== id)].slice(0, 6); return true;
}
export function practiceList(career, max = 3) { // what the notebook shows: asked for first, then the weak parts, no lesson twice
  const t = bookOf(career), out = [];
  for (const x of [...t.todo, ...t.weak]) if (hasLesson(x.id) && !out.some((y) => y.id === x.id)) out.push(x);
  return out.slice(0, max);
}
export function dropSuggestion(career, id) { const t = bookOf(career); t.todo = t.todo.filter((x) => x.id !== id); t.weak = t.weak.filter((x) => x.id !== id); career.save(); }

// ---------- old saves, free lessons, a reload in the middle ----------
function readIn(career) {
  const d = career.d, first = !d.taidot, t = bookOf(career), prog = load('lessons', 1, {}) || {};
  if (first) {
    t.sync = Date.now();
    if (!Object.values(d.missions).some((m) => m.done)) return; // a new career starts with empty pages
    for (const m of MISSIONS) if (m.type === 'exam' && career.isDone(m.id)) { const id = m.params.lesson, ms = career.ms(m.id); t.les[id] = { best: Math.round(Math.max((ms.best || 0) * 10, prog[id]?.best || 0)), n: ms.done || 1, d: 0, t: ms.at || t.sync }; }
    for (const [id, r] of Object.entries(prog)) if (r?.stars >= 1 && hasLesson(id)) t.les[id] = { best: Math.max(r.best || 0, t.les[id]?.best || 0), n: Math.max(t.les[id]?.n || 0, (r.hist || []).filter((x) => x >= LESSON_PASS).length, 1), d: 0, t: r.at || t.sync };
    // quietly: nobody needs eleven toasts for what they already knew
    for (const s of Object.keys(SKILL_BY_ID)) { const n = levelFromLessons(s, t.les); if (n > career.skill(s)) { const day = d.clock?.day || 0; t.st[s] = { ...t.st[s] }; for (let k = career.skill(s) + 1; k <= n; k++) t.st[s][k] = { t: t.sync, day, how: 'ennen', title: '', where: '', who: '' }; d.skills[s] = n; } }
    t.hello = Object.keys(t.st).length ? 1 : 0; // the hub tells once that the pages exist
    return;
  }
  for (const [id, r] of Object.entries(prog)) { // lessons passed in the studio while this career was not open
    const last = (r?.hist || []).at(-1); if (!(r?.at > t.sync) || !(last >= LESSON_PASS) || !hasLesson(id)) continue;
    addLesson(career, id, last, lessonSource(id), { practice: !!t.les[id] });
  }
  t.sync = Date.now();
}
// leaving a learning mission costs nothing, and neither does a reload in the middle of one (before recoverInterrupted of missions.js)
function keepOpen(career) { for (const [id, ms] of Object.entries(career.d.missions)) if (ms.st === 'running' && LESSON_TYPES.has(MISSION_BY_ID[id]?.type)) career.d.missions[id] = { ...ms, st: ms.done ? 'done' : 'open', tries: Math.max(0, (ms.tries || 0) - 1) }; }

function attach(career) {
  career.on('skill', ({ id, level, from }) => { // every way to a new level goes through here: the stamp with its source
    if (!SKILL_BY_ID[id]) return;
    const t = bookOf(career), run = Object.entries(career.d.missions).find(([, x]) => x.st === 'running'), m = run && MISSION_BY_ID[run[0]];
    const { chapter, ...src } = cause || (m ? sourceOf(m) : { how: 'muu', title: '', where: '', who: '' }), st = (t.st[id] ||= {});
    for (let n = from + 1; n <= level; n++) st[n] = { t: Date.now(), day: career.d.clock.day, ...src };
    (t.ch[chapter || career.d.chapter] ||= []).push({ s: id, n: level }); t.news = (t.news || 0) + (level - from);
    fresh.push({ id, from, level });
  });
  career.on('result', (out) => { try { onResult(career, out); } catch (e) { console.error('taidot', e); } fresh = []; });
  keepOpen(career); readIn(career);
}
function onResult(career, out) {
  const { m, res, ok } = out, t = bookOf(career), src = sourceOf(m), v = LEARN.has(m.type) ? null : verdictOf(res); t.sync = Date.now();
  if (ok) {
    if (m.type === 'exam') addLesson(career, m.params.lesson, (res.score || 0) * 10, src, { practice: !!t.les[m.params.lesson] });
    else if (m.type === 'mentori' || m.type === 'apurina') { const l = res.extra?.lesson, id = l?.id || lessonOf(m.params); addLesson(career, id, l?.total ?? (res.score || 0) * 10, src, { practice: !!t.les[id], only: l?.mine ? skillsOfPhases(id, l.mine) : null }); }
    else if (m.type === 'luonnos') addLesson(career, 'luonnos', Math.max(LESSON_PASS, (res.score || 0) * 10), src, { practice: !!t.les.luonnos });
    if (v) out.taidot = addWall(career, v, src);
  }
  if (v) for (const w of weakLessons(v, hasLesson).reverse()) if (!t.les[w.id]?.t || Date.now() - t.les[w.id].t > 864e5) suggest(career, 'weak', w.id, w.why, m.title); // what the jury saw last
  if (v && m.params?.prove) for (const id of missingTech(m.params.prove, v)) { const l = drillOfTech(id); if (l) suggest(career, 'weak', l, `Raati ei nähnyt: ${TECH[id].name}`, m.title); }
  out.stamps = {}; for (const f of fresh) { const x = (out.stamps[f.id] ||= { from: f.from, to: f.level }); x.from = Math.min(x.from, f.from); x.to = Math.max(x.to, f.level); } // for the result view
  for (const f of fresh) if (!out.fx.some((x) => x.kind === 'skill' && x.id === f.id && x.delta >= f.level)) { out.fx = out.fx.filter((x) => x.kind !== 'skill' || x.id !== f.id); out.fx.push({ kind: 'skill', id: f.id, delta: f.level }); }
  if (fresh.length) { const now = boardFor(career).filter((x) => x.s.st === 'open').map((x) => x.m.id), was = new Set([...(out.boardFrom || []), ...(out.opened || [])]); out.opened = [...(out.opened || []), ...now.filter((id) => !was.has(id))]; } // a new level can open a job
  career.save();
}
export const drillOfTech = (id) => [...(TECH[id]?.lesson || []), ...(SKILL_BY_ID[TECH[id]?.skill]?.drill || []), ...(SKILL_BY_ID[TECH[id]?.skill]?.learn || [])].find(hasLesson) || null;

// ---------- the check `prove`: params.prove: ['fade', 'outline'] ----------
registerCheck('prove', {
  describe: (v) => { const l = techList(v); return l.length ? `Raati haluaa nähdä: ${techNames(l)}` : null; },
  check: (v, { res }) => { const miss = missingTech(v, verdictOf(res)); return !miss.length ? null : miss.length === 1 ? TECH[miss[0]].miss : `Raati jäi kaipaamaan: ${techNames(miss)}. ${TECH[miss[0]].miss}`; },
});

export function init(a, h, actions) {
  app = a; hub = h; initViews(app, hub, actions);
  onCareer(attach);
  app.on((w) => {
    if (!w || typeof w !== 'object') return;
    const c = getCareer(); if (w.career === 'start') fresh = [];
    if (!c) return;
    if (w.lessonDone) { // a lesson outside the missions (a free lesson in the studio); the learning missions are recorded from their result
      const t = bookOf(c), free = !hub.runner.active && !w.lessonDone.helper; t.sync = Date.now();
      if (free) { const id = w.lessonDone.id, up = addLesson(c, id, w.lessonDone.total, lessonSource(id, side.practising ? 'harjoitus' : 'vapaa'), { practice: side.practising || !!t.les[id] }); c.save(); if (up.length && !side.practising) tell(c, up); }
    }
    if (w.drillDone) { // a drill job, or a drill on the way of a mentor's lesson
      const m = hub.runner.active?.m, src = m?.type === 'harjoitus' ? sourceOf(m) : lessonSource(w.drillDone.id, 'harjoitus');
      addLesson(c, w.drillDone.id, w.drillDone.total, src, { practice: true }); c.save();
    }
    if (typeof w.practice === 'string') { if (suggest(c, 'todo', w.practice, w.why || '', w.from || MISSION_BY_ID[hub.runner.active?.m.id]?.title || '')) { c.save(); if (!w.quiet) app.toast(`${titleOf(w.practice)} on nyt harjoituslistalla. Löydät sen muistikirjan Taidot-sivulta.`, 3000); } }
  });
}
function tell(career, skills) { app.toast(`Uusi leima muistikirjaan: ${skills.map((s) => `${SKILL_BY_ID[s].name} ${career.skill(s)}`).join(', ')}`, 2800); }
