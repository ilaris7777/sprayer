// People: everyone the player has met, in a notebook tab "Ihmiset". The words come from the relationship, never the number.
//   career.d.contacts[npcId] = { n: result count of the latest meeting, day, said, about: missionId, ok, jobs: [missionIds], word }
// Helpers for others: relWord(career, id) => { id, text }, mood(career, id) => -2 cold … 2 warm, isMet(career, id), lastSaid(career, id).
import { onCareer } from './state.js';
import { NPCS, CREWS } from './world.js';
import { linesOf, speaker, resolve } from './text.js';
import { MISSION_BY_ID } from './missions.js';
import { registerTab } from './notebook.js';
import { el, portrait } from './ui.js';
import { clockOf } from './clock.js';
import { collect, collOf } from './collections.js';
import { record, metRival, recordText, isPal } from './rivalmem.js';
import { RIVALS } from './kaupunki/kilpailijat.js';
import { say, doneList, jobDay, weekAt, nameOf, pts, titleOf } from './kaupunki/apu.js';

// ---------- words for a relationship ----------
const WORDS = [[7, 'luottaa', 'Luottaa sinuun'], [3, 'kunnioittaa', 'Kunnioittaa'], [-1, 'tuntee', 'Tuntee sinut'], [-Infinity, 'kylma', 'Kylmä']];
const LEVEL = { luottaa: 3, kunnioittaa: 2, tuntee: 1, kylma: 0 };
export function relWord(career, id) { const r = career.rel(id), [, w, text] = WORDS.find(([min]) => r >= min); return { id: w, text }; }
export function mood(career, id) { // how they feel today: a rival by the latest meetings, the others by the relationship
  if (metRival(career, id)) return record(career, id).mood || 0;
  const r = career.rel(id); return r >= 7 ? 2 : r >= 3 ? 1 : r >= -1 ? 0 : r >= -3 ? -1 : -2;
}
const CHANGE = {
  up: { tuntee: (n) => `${n} ei ole sinulle enää kylmä.`, kunnioittaa: (n) => `${n} kunnioittaa sinua nyt.`, luottaa: (n) => `${n} luottaa sinuun nyt.` },
  down: { kunnioittaa: (n) => `${n} kunnioittaa sinua yhä, mutta täysi luottamus pitää ansaita uudelleen.`, tuntee: (n) => `${n} on vähän viileämpi kuin ennen.`, kylma: (n) => `${n} on sinulle nyt kylmä. Se voi vielä sulaa.` },
};

// ---------- meeting people ----------
const real = (id) => !!NPCS[id];
export const isMet = (career, id) => !!career?.d.contacts?.[id];
export const lastSaid = (career, id) => career?.d.contacts?.[id]?.said || '';
const crewName = (career) => CREWS[career.d.crew]?.name || 'Crew';
function meet(career, id, over = {}) { // true when it is a new face
  const all = (career.d.contacts ||= {}), fresh = !all[id], p = (all[id] ||= { n: 0, day: 0, jobs: [], word: relWord(career, id).id }); Object.assign(p, over);
  if (fresh) collect(career, 'ihmiset', id); return fresh;
}
const speakers = (lines) => [...new Set(lines.map(([id]) => id).filter(real))];
function onResult(career, out) {
  const m = out.m, k = clockOf(career), day = jobDay(career, out), giver = real(m.giver) ? m.giver : null, fresh = [], stamp = { n: k.n, day };
  const talk = out.res?.story?.length ? out.res.story.map((l) => [speaker(l[0], career), l[1]]) : linesOf(out.ok ? m.win : m.lose, career);
  if (giver) { if (meet(career, giver, stamp)) fresh.push(giver); const p = career.d.contacts[giver]; if (out.ok && !p.jobs.includes(m.id)) p.jobs = [...p.jobs, m.id].slice(-60); }
  for (const id of [...speakers(linesOf(m.intro, career)), ...speakers(talk)]) if (meet(career, id, stamp)) fresh.push(id);
  for (const [id, text] of talk) if (real(id) && text) Object.assign(career.d.contacts[id], { said: text, about: m.id, ok: !!out.ok }); // the last line of each stays
  let told = 0;
  for (const id of [...Object.keys(career.d.contacts), ...(career.d.crew ? ['crew'] : [])]) { // words that changed since they last met
    const p = id === 'crew' ? (k.crew ||= { word: relWord(career, 'crew').id }) : career.d.contacts[id], w = relWord(career, id).id; if (p.word === w) continue;
    const up = LEVEL[w] > LEVEL[p.word], line = CHANGE[up ? 'up' : 'down'][w]; p.word = w; if (line && told++ < 2) say(out, { p: 7, cls: `rel ${up ? 'up' : 'down'}`, text: line(id === 'crew' ? crewName(career) : nameOf(id)) });
  }
  if (fresh.length && !out.city?.length) say(out, { p: 1, cls: 'rel', text: fresh.length === 1 ? `Uusi tuttu: ${nameOf(fresh[0])}${NPCS[fresh[0]].role ? ` (${NPCS[fresh[0]].role})` : ''}` : `Uusia tuttuja: ${fresh.slice(0, 3).map(nameOf).join(', ')}` });
}
function backfill(career) { // an old save: the finished missions tell who is known already
  const k = clockOf(career), all = (career.d.contacts ||= {}); if (k.people0) return; k.people0 = 1;
  for (const m0 of doneList(career)) {
    const m = resolve(m0, career), win = linesOf(m.win, career); if (real(m.giver)) { meet(career, m.giver); all[m.giver].jobs.push(m.id); }
    for (const id of speakers([...linesOf(m.intro, career), ...win])) meet(career, id);
    for (const [id, text] of win) if (real(id)) Object.assign(all[id], { said: text, about: m.id, ok: true });
  }
  meet(career, 'raami');
}
onCareer((career) => { backfill(career); career.on('result', (out) => onResult(career, out)); });

// ---------- the tab ----------
const wordChip = (career, id) => { const w = relWord(career, id); return el('span', `urk-word ${w.id}`, w.text); };
function crewCard(career) {
  const c = CREWS[career.d.crew]; if (!c) return null; const box = el('div', 'urk-crew'), t = el('div'), w = relWord(career, 'crew'); box.style.setProperty('--c', c.color || '#e2d09e');
  t.append(el('small', '', 'Oma crew'), el('b', '', c.name)); box.append(t, el('span', `urk-word ${w.id}`, w.text)); return box;
}
function detail(career, id) {
  const n = NPCS[id], p = career.d.contacts[id], c = el('article', 'urk-who'), h = el('header'), t = el('div'); c.style.setProperty('--c', n.color);
  t.append(el('b', '', n.name), el('small', '', n.role || '')); h.append(portrait(id, 74), t); c.append(h, wordChip(career, id));
  if (isPal(career, id)) c.append(el('span', 'urk-word pal', 'Kaveri'));
  if (n.bio) c.append(el('p', 'urk-bio', n.bio));
  if (p.said) { const q = el('blockquote', p.ok ? '' : 'no'); q.append(el('p', '', p.said), el('small', '', `${titleOf(p.about)}${p.n ? `, viikko ${weekAt(p.day)}` : ''}`)); c.append(el('h4', '', 'Viimeksi sanoi sinusta'), q); }
  if (metRival(career, id)) { const r = record(career, id), dots = el('span', 'urk-dots'); for (let i = 0; i < Math.min(12, r.w); i++) dots.append(el('i', 'w')); for (let i = 0; i < Math.min(12, r.l); i++) dots.append(el('i', 'l')); c.append(el('h4', '', 'Keskinäiset'), el('p', 'urk-rec', recordText(career, id)), dots); }
  if (isPal(career, id) && RIVALS[id]?.vinkki) c.append(el('p', 'urk-tip', RIVALS[id].vinkki));
  const jobs = p.jobs.filter((x) => MISSION_BY_ID[x]);
  if (jobs.length) {
    c.append(el('h4', '', `Mitä olet tehnyt (${jobs.length})`)); const ul = el('ul', 'urk-jobs');
    for (const x of jobs.slice(-6).reverse()) { const li = el('li'), best = career.ms(x).best || 0; li.append(el('span', '', titleOf(x))); if (best > 0) li.append(el('b', '', pts(best))); ul.append(li); }
    c.append(ul); if (jobs.length > 6) c.append(el('p', 'muted small', `Ja ${jobs.length - 6} aikaisempaa.`));
  } else if (!metRival(career, id)) c.append(el('p', 'muted small', 'Yhteinen työ on vielä edessä.'));
  return c;
}
let picked = null;
registerTab({ id: 'ihmiset', name: 'Ihmiset', order: 20, badge: (career) => { const n = Object.keys(career.d.contacts || {}).length - (career.d.coll?.meta?.people || 0); return n > 0 ? `+${n}` : null; }, render(body, career) {
  const all = career.d.contacts || {}, ids = Object.keys(all).filter(real).sort((a, b) => all[b].n - all[a].n || career.rel(b) - career.rel(a)), left = Object.keys(NPCS).length - ids.length; collOf(career).meta.people = Object.keys(all).length;
  if (!ids.length) { body.append(el('p', 'muted', 'Tänne tulevat kaikki, joiden kanssa teet töitä.')); return; }
  if (!ids.includes(picked)) picked = ids[0];
  const wrap = el('div', 'urk-people'), list = el('div', 'urk-list'), card = el('div', 'urk-card'), crew = crewCard(career); if (crew) list.append(crew);
  const show = (id, b) => { picked = id; list.querySelectorAll('.on').forEach((e) => { e.classList.remove('on'); e.setAttribute('aria-pressed', 'false'); }); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); card.replaceChildren(detail(career, id)); };
  for (const [, w, text] of WORDS) {
    const group = ids.filter((id) => relWord(career, id).id === w); if (!group.length) continue;
    const g = el('section', `urk-group ${w}`), grid = el('div'); g.append(el('h4', '', `${text} · ${group.length}`), grid); list.append(g);
    for (const id of group) { const b = el('button', 'urk-person'), t = el('span'); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); t.append(el('b', '', NPCS[id].name), el('small', '', NPCS[id].role || '')); b.append(portrait(id, 38), t); b.onclick = () => show(id, b); grid.append(b); if (id === picked) show(id, b); }
  }
  list.append(el('p', 'muted small', left > 0 ? `Kivisatamassa on vielä ${left} ihmistä, joita et ole tavannut.` : 'Tunnet jokaisen, jonka nimi tässä kaupungissa muistetaan.'));
  wrap.append(list, card); body.append(wrap);
} });
export function init() {}
