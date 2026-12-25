// What belongs where on the city board, and what comes next. Plain logic without DOM (tests/uraui.test.mjs runs it in Node):
// the hub, the map, the brief, the result and the notebook all read the same answers from here.
import { MISSIONS, MISSION_BY_ID, MISSION_TYPES, boardFor, laneOf, isTrunk, missionStatus, registerStatus } from './missions.js';
import { DISTRICT_BY_ID, CHAINS, chapterByN } from './world.js';
import { routeOf, routeKey, chainState } from './story.js';
import { RANKS, TOOL_BY_ID } from './economy.js';
import { starsFor } from '../lessons/grade.js';
import { met } from './cond.js';

// lane colours are the pin colours of the map too; the route lane takes the colour and the name of the player's own route
export const LANES = [
  { id: 'paa', name: 'Pääjuoni', short: 'Juoni', color: '#f7f6f2' }, { id: 'reitti', name: 'Reitti', color: '#c7b8ff' }, { id: 'sivu', name: 'Sivujutut', color: '#ff9d5c' }, { id: 'oppi', name: 'Oppi', color: '#a892ff' },
  { id: 'arvo', name: 'Arvokeikat', short: 'Arvo', color: '#f5c518' }, { id: 'paiva', name: 'Päivän keikat', short: 'Päivän', color: '#5fe0c6' }, { id: 'toisto', name: 'Toistettavat', short: 'Toistot', color: '#b4b5b8' },
];
export const LANE_BY_ID = Object.fromEntries(LANES.map((l) => [l.id, l]));
const LEARN = new Set(['exam', 'mentori', 'apurina', 'harjoitus']);
export const CHOICE = new Set(['valinta', 'kutsu', 'sopimus']);
export const TALK = new Set(['tarina', 'keikka', ...CHOICE]); // nothing is painted, so nothing can be left half done

export function laneKey(m) {
  if (m.trial && !m.finale) return 'arvo';
  if (m.daily) return 'paiva';
  const l = laneOf(m);
  if (l === 'sivu' && !m.lane && !m.chain && LEARN.has(m.type)) return 'oppi'; // the style school
  return LANE_BY_ID[l] ? l : 'sivu';
}
export function laneInfo(id, career) {
  const l = LANE_BY_ID[id] || LANE_BY_ID.sivu, r = l.id === 'reitti' ? routeOf(career) : null;
  return r ? { ...l, name: r.name, color: r.color } : l;
}
export const districtOpen = (d, career) => !!d && (d.chapter <= career.d.chapter || career.isUnlocked('districts', d.id));
registerStatus((m, career) => (m.daily && m.district && !districtOpen(DISTRICT_BY_ID[m.district], career) ? { st: 'hidden', why: 'kaupunginosa on vielä kiinni' } : null)); // a daily job never points to a closed district
// a hidden spot is on no map and in no list before it is found: { hidden: true } until unlocked, { secret: id } until found, { show: cond }
export function spotOpen(s, career) {
  if (career.isUnlocked('spots', s.id)) return true;
  if (s.secret && s.secret !== true) return !!career.d.secrets[s.secret];
  return !s.hidden && !s.secret && (s.show == null || met(s.show, career));
}

// open | needs (a tool is missing) | wait (tomorrow, or after some jobs) | locked | done. A repeating job is open again after a pass.
export const stateOf = (m, s) => (s.st === 'done' ? (m.repeat || m.daily ? 'open' : 'done') : s.st === 'cooldown' ? 'wait' : s.st);
const RANKED = { open: 0, needs: 1, wait: 2 };
const last = (m, career) => (m.finale ? 2 : routeKey(career, m.chapter) === m.id ? 1 : 0); // the route key and then the finale close a chapter; what an earlier chapter left open comes after the current one
const byStory = (career) => (a, b) => b.m.chapter - a.m.chapter || last(a.m, career) - last(b.m, career) || (a.m.order ?? a.i) - (b.m.order ?? b.i) || a.i - b.i;
const indexOf = new Map(); // place in the data files; the list only grows
const place = (m) => { if (indexOf.size !== MISSIONS.length) MISSIONS.forEach((x, i) => indexOf.set(x.id, i)); return indexOf.get(m.id) ?? 1e6; };

// the whole board in lanes: [{ id, name, color, open: [x], locked: [x], done: [x], chains: [{ chain, state, open, locked, done }] }], x = { m, s, st, i }
export function boardLanes(career, { district = null } = {}) {
  const lanes = LANES.map((l) => ({ ...laneInfo(l.id, career), open: [], locked: [], done: [], chains: [] })), by = Object.fromEntries(lanes.map((l) => [l.id, l]));
  const chains = new Map();
  for (const { m, s } of boardFor(career, { district })) {
    const x = { m, s, st: stateOf(m, s), i: place(m) }, lane = by[laneKey(m)], bin = x.st === 'locked' ? 'locked' : x.st === 'done' ? 'done' : 'open';
    lane[bin].push(x);
    if (lane.id !== 'sivu' || !m.chain) continue;
    if (!chains.has(m.chain)) { const c = CHAINS.find((y) => y.id === m.chain); if (c) chains.set(m.chain, { chain: c, state: chainState(career, c), open: [], locked: [], done: [] }); }
    chains.get(m.chain)?.[bin].push(x);
  }
  const order = byStory(career);
  for (const l of [...lanes, ...chains.values()]) {
    l.open.sort((a, b) => RANKED[a.st] - RANKED[b.st] || order(a, b)); l.locked.sort(order);
    l.done.sort((a, b) => (career.ms(b.m.id).at || 0) - (career.ms(a.m.id).at || 0) || order(b, a)); // the latest work first
  }
  // a chain with something to do first, then the ones that wait, the finished ones last
  by.sivu.chains = [...chains.values()].sort((a, b) => a.state.complete - b.state.complete || !!b.open.length - !!a.open.length || CHAINS.indexOf(a.chain) - CHAINS.indexOf(b.chain));
  return lanes;
}

// ---------- what next ----------
const share = (career, m) => { let n = 0, d = 0; for (const x of MISSIONS) if (x.chapter === m.chapter && isTrunk(x) && laneKey(x) === laneKey(m)) { n++; if (career.isDone(x.id)) d++; } return n ? d / n : 0; };
export function storyLeft(career, chapter = career.d.chapter) {
  return MISSIONS.filter((m) => m.chapter === chapter && isTrunk(m) && MISSION_TYPES[m.type] && !career.isDone(m.id) && missionStatus(m, career).st !== 'hidden');
}
// { kind: 'open' | 'needs' | 'locked' | 'end', m, s, tools }: one story mission, always the same one until it is done.
// The main story and the route take turns, so that neither waits for the end of the chapter.
export function nextStory(career) {
  const all = MISSIONS.filter((m) => m.chapter <= career.d.chapter && isTrunk(m) && !career.isDone(m.id)).map((m) => ({ m, s: missionStatus(m, career), i: place(m) })).filter((x) => x.s.st !== 'hidden');
  const order = byStory(career);
  for (const kind of ['open', 'needs', 'locked']) {
    const list = all.filter((x) => (kind === 'locked' ? ['locked', 'cooldown'].includes(x.s.st) : x.s.st === kind)); if (!list.length) continue;
    list.sort(order);
    if (kind === 'open' && last(list[0].m, career) && all.some((x) => x.s.st === 'needs' && x.m.chapter === list[0].m.chapter && !last(x.m, career))) continue; // a job that only lacks a tool still comes before the closing one
    const first = list[0], turn = kind === 'open' && !last(first.m, career) && routeOf(career)
      ? list.find((x) => x.m.chapter === first.m.chapter && !last(x.m, career) && laneKey(x.m) !== laneKey(first.m) && share(career, x.m) < share(career, first.m) - 1e-6) : null;
    const x = turn || first;
    return { kind, m: x.m, s: x.s, tools: kind === 'needs' ? x.s.tools.map((t) => TOOL_BY_ID[t]?.name || t) : [] };
  }
  return { kind: 'end', m: null, s: null, tools: [] };
}
// one line: why this mission matters now. Never tells what is still to come.
export function whyNow(m, career) {
  if (m.finale) return m.trial ? `Luvun viimeinen työ, ja samalla arvokoe: ${RANKS[m.trial]?.name || ''}.` : 'Luvun viimeinen työ. Kun se on seinällä, kaupunki avautuu eteenpäin.';
  if (m.trial) return `Läpäise tämä, niin arvosi on ${RANKS[m.trial]?.name || 'uusi'}.`;
  if (routeKey(career, m.chapter) === m.id) return 'Reittisi avaintyö. Luvun finaali odottaa tätä.';
  if (CHOICE.has(m.type)) return 'Tässä päätät itse, ja kaupunki muistaa sen.';
  const opens = MISSIONS.filter((x) => x.chapter === m.chapter && isTrunk(x) && !career.isDone(x.id) && (x.requires?.missions || []).includes(m.id) && missionStatus(x, career).st !== 'hidden');
  if (opens.length > 1) return `Avaa ${opens.length} uutta keikkaa tarinassa.`;
  if (opens.length === 1) return opens[0].finale ? 'Luvun finaali odottaa tätä.' : 'Tarina jatkuu tästä.';
  if (laneKey(m) === 'reitti') return `${routeOf(career)?.name || 'Reittisi'} etenee.`;
  const left = storyLeft(career, m.chapter).length;
  return left > 1 ? `Luvussa on vielä ${left} päätehtävää.` : 'Luvun viimeinen päätehtävä.';
}
// the open trial of the next rank, or null: { m, s, rank }
export function openTrial(career) {
  if (!career.progress().trialDue) return null;
  const m = MISSIONS.find((x) => x.trial === career.d.rank + 1 && !x.finale); if (!m || career.isDone(m.id)) return null;
  const s = missionStatus(m, career);
  return s.st === 'hidden' ? null : { m, s, rank: RANKS[m.trial] };
}
// what helps when the story waits for a rank or reputation: open jobs outside the trunk, the best reputation first
export function sideWork(career, n = 2) {
  return boardFor(career).filter((x) => stateOf(x.m, x.s) === 'open' && !isTrunk(x.m) && !(x.m.trial && !x.m.finale)).sort((a, b) => (b.m.reward?.rep || 0) - (a.m.reward?.rep || 0) || place(a.m) - place(b.m)).slice(0, n);
}
// why the story waits, and what to do about it: { why, hint }
export function waitText(next, career) {
  const need = next.m.requires?.rank || 0, why = next.s.why || '';
  if (need > career.d.rank) {
    const t = openTrial(career), miss = Math.max(0, RANKS[need].rep - career.rep);
    if (t) return { why, hint: `Arvokoe on auki. Läpäise se ensin.` };
    return { why, hint: miss ? `Sinulta puuttuu ${miss} mainetta. Sivujutut ja arvokeikat tuovat sitä.` : 'Arvokoe odottaa sinua.' };
  }
  return { why, hint: '' };
}
export const chapterName = (n) => chapterByN(n)?.title || '';
export const placeName = (m) => DISTRICT_BY_ID[m.district]?.name || '';

// ---------- one score language: 0 to 100 and the stars of the lessons ----------
export const toHundred = (v) => Math.round(Math.max(0, Math.min(100, v > 10 ? v : v * 10)));
export const scoreOf = (res) => (!res || res.score == null || res.unfinished || res.flat ? null : Math.round(Math.max(0, Math.min(10, res.score)) * 10));
export function barOf(m) { // the pass mark on the same scale; null when the job is won some other way
  const p = m.params || {};
  if (!p.minScore || TALK.has(m.type) || (['battle', 'paiva', 'tyyli'].includes(m.type) && p.mustWin === true) || (m.type === 'battle' && p.mustWin !== false)) return null;
  return toHundred(p.minScore);
}
export const starsOf = (score) => (score == null ? 0 : starsFor(score));
// the type handlers speak of a jury mean such as "vähintään 6,5"; the career screens say the same thing as 65
export function goalText(t, m) {
  const p = m.params || {}, nums = [p.minScore, ...Object.values(p.criteria || {})].filter((v) => v > 0 && v <= 10);
  let s = t.replace('Tuomariston keskiarvo vähintään', 'Tuomaristolta vähintään');
  for (const v of nums) {
    const a = String(v).replace('.', ','), b = v.toFixed(1).replace('.', ',');
    s = s.replace(new RegExp(`(vähintään )(?:${a}|${b})( / 10)?(?=$|[.,;)]\\s|[.;)]$| tai | ja )`), (all, w) => `${w}${toHundred(v)}`);
  }
  return s;
}
export const missionOf = (id) => MISSION_BY_ID[id] || null;
