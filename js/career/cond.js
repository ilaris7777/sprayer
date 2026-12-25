// Conditions shared by missions, dialogue lines, text variants, choices, endings and secrets. Pure data in,
// true or false out. Several keys in one object must ALL hold. See docs/ura2-sopimus.md, section 3.
//   { route: 'crew' | ['crew','valo'] | true }   { flag: 'k' | ['a','b'] | { k: value } }   { noFlag: 'k' | [...] }
//   { rel: { halla: 3 } } (at least)   { relBelow: { halla: 0 } }   { lean: 'crew' (strongest) | { crew: 2 } }
//   { crew: true | false | 'yovuoro' }   { sponsor: true | false | 'kide' }   { rank: 3 }   { rankBelow: 3 }   { step: [3, 2] }
//   { chapter: 4 } (at least)   { chapterIs: 4 }   { done: 'id' | [...] }   { notDone: 'id' | [...] }   { score: { id: 7 } }
//   { picked: { 'c3-05': 'ei' | [...] } }   { count: { siivous: 5 } }   { secret: 'id' | [...] }   { skill: { fade: 2 } }
//   { tool: 'tikkaat' }   { money: 100 }   { rep: 500 }   { trial: 3 }   { ending: true | 'kaksi' }
//   { hour: [22, 4] } (local clock, wraps)   { weekday: [6, 0] } (0 = Sunday)   { date: ['12-24', '12-26'] } (wraps)
//   { meta: { endings: 1, ending: 'tunneli', kings: 1, runs: 2, secret: 'id' } } (over all careers)
//   { not: c }   { any: [c, ...] }   { all: [c, ...] }
// Other modules add keys: registerCond('week', (v, career) => bool, (v, career) => 'why text')
import { RANKS } from './economy.js';
import { NPCS, CREWS, ROUTE_BY_ID } from './world.js';
import { getMeta } from './meta.js';

const arr = (v) => (Array.isArray(v) ? v : [v]);
export const topLean = (career) => { const l = career.d.lean || {}; let best = null, n = 0; for (const [k, v] of Object.entries(l)) if (v > n) { best = k; n = v; } return best; };
const inRange = (v, [a, b]) => (a <= b ? v >= a && v < b : v >= a || v < b);
let clock = () => new Date(); // tests can set the clock
export const setClock = (fn) => { clock = fn || (() => new Date()); };
export const now = () => clock();
let titleOf = (id) => id;
export const setMissionNamer = (fn) => { titleOf = fn; };

const TESTS = {
  route: (v, c) => (v === true ? !!c.d.route : v === false ? !c.d.route : arr(v).includes(c.d.route)),
  flag: (v, c) => (typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).every(([k, x]) => c.d.flags[k] === x) : arr(v).every((k) => !!c.d.flags[k])),
  noFlag: (v, c) => arr(v).every((k) => !c.d.flags[k]),
  rel: (v, c) => Object.entries(v).every(([k, n]) => c.rel(k) >= n),
  relBelow: (v, c) => Object.entries(v).every(([k, n]) => c.rel(k) < n),
  lean: (v, c) => (typeof v === 'string' ? topLean(c) === v : Object.entries(v).every(([k, n]) => (c.d.lean[k] || 0) >= n)),
  crew: (v, c) => (v === true ? !!c.d.crew : v === false ? !c.d.crew : arr(v).includes(c.d.crew)),
  sponsor: (v, c) => (v === true ? c.d.sponsors.length > 0 : v === false ? !c.d.sponsors.length : arr(v).some((s) => c.d.sponsors.includes(s))),
  rank: (v, c) => c.d.rank >= v,
  rankBelow: (v, c) => c.d.rank < v,
  step: (v, c) => { const [r, s] = arr(v); return c.d.rank > r || (c.d.rank === r && c.progress().step >= (s || 1)); },
  chapter: (v, c) => c.d.chapter >= v,
  chapterIs: (v, c) => arr(v).includes(c.d.chapter),
  done: (v, c) => arr(v).every((id) => c.isDone(id)),
  notDone: (v, c) => arr(v).every((id) => !c.isDone(id)),
  score: (v, c) => Object.entries(v).every(([id, n]) => (c.ms(id).best || 0) >= n),
  picked: (v, c) => Object.entries(v).every(([id, o]) => arr(o).includes(c.d.picks[id])),
  count: (v, c) => Object.entries(v).every(([k, n]) => (c.d.counters[k] || 0) >= n),
  secret: (v, c) => arr(v).every((id) => !!c.d.secrets[id]),
  skill: (v, c) => Object.entries(v).every(([k, n]) => c.skill(k) >= n),
  tool: (v, c) => arr(v).every((id) => c.hasTool(id)),
  money: (v, c) => c.money >= v,
  rep: (v, c) => c.rep >= v,
  trial: (v, c) => !!c.d.trials[v],
  ending: (v, c) => (v === true ? !!c.d.ending : arr(v).includes(c.d.ending)),
  hour: (v) => { const d = now(); return inRange(d.getHours() + d.getMinutes() / 60, v); },
  weekday: (v) => arr(v).includes(now().getDay()),
  date: (v) => { const d = now(), k = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; const [a, b] = Array.isArray(v) ? v : [v, v]; return a <= b ? k >= a && k <= b : k >= a || k <= b; },
  meta: (v) => { const m = getMeta(); return Object.entries(v).every(([k, x]) => (k === 'endings' ? Object.keys(m.endings).length >= x : k === 'ending' ? arr(x).every((id) => !!m.endings[id]) : k === 'kings' ? m.kings.length >= x : k === 'runs' ? m.runs >= x : k === 'secret' ? arr(x).every((id) => !!m.secrets[id]) : k === 'flag' ? arr(x).every((id) => !!m.flags[id]) : false)); },
  not: (v, c) => !met(v, c),
  any: (v, c) => v.some((x) => met(x, c)),
  all: (v, c) => v.every((x) => met(x, c)),
};
const nameOf = (id) => NPCS[id]?.name || (id === 'crew' ? 'Crew' : id);
// short Finnish reasons for a locked card (the first key that does not hold)
const WHY = {
  route: (v) => (v === true ? 'Valitse ensin reittisi Risteyksessä' : `Reitillä: ${arr(v).map((r) => ROUTE_BY_ID[r]?.name || r).join(' tai ')}`),
  flag: () => 'Tarina ei ole vielä täällä', noFlag: () => 'Valintasi sulki tämän', picked: () => 'Valintasi vie toiseen suuntaan',
  rel: (v, c) => { const [k] = Object.entries(v).find(([id, n]) => c.rel(id) < n) || Object.entries(v)[0]; return `${nameOf(k)} ei vielä luota sinuun`; },
  crew: (v) => (v === true ? 'Vaatii crewin' : v === false ? 'Vain ilman crewiä' : `Vaatii crewin ${arr(v).map((id) => CREWS[id]?.name || id).join(' tai ')}`),
  sponsor: (v) => (v === false ? 'Vain ilman sponsoria' : 'Vaatii sponsorin'),
  rank: (v) => `Vaatii arvon ${RANKS[v]?.name || v}`, rankBelow: () => 'Olet jo liian kokenut', step: (v) => `Vaatii arvon ${RANKS[arr(v)[0]]?.name || v} ${['', 'I', 'II', 'III', 'IV', 'V'][arr(v)[1] || 1]}`,
  chapter: (v) => `Aukeaa luvussa ${v}`, done: (v, c) => `Tee ensin: ${titleOf(arr(v).find((id) => !c.isDone(id)) || arr(v)[0])}`,
  score: (v) => `Vaatii paremman tuloksen: ${titleOf(Object.keys(v)[0])}`, money: (v) => `Vaatii ${v} €`, rep: (v) => `Vaatii ${v} mainetta`,
  tool: () => 'Tarvitset välineen', skill: () => 'Tarvitset taidon', trial: (v) => `Vaatii arvokokeen: ${RANKS[v]?.name || v}`,
  hour: () => 'Väärä kellonaika', any: (v, c) => whyNot(v[0], c), all: (v, c) => whyNot(v.find((x) => !met(x, c)) || v[0], c),
};
export function registerCond(key, test, why) { TESTS[key] = test; if (why) WHY[key] = why; }

export function met(when, career) {
  if (when == null || when === true) return true;
  if (when === false || !career) return false;
  if (typeof when === 'function') return !!when(career);
  if (Array.isArray(when)) return when.every((x) => met(x, career));
  for (const [k, v] of Object.entries(when)) {
    const t = TESTS[k];
    if (!t) { console.warn('unknown condition', k); return false; }
    if (!t(v, career)) return false;
  }
  return true;
}
export function whyNot(when, career) {
  if (!when || typeof when !== 'object' || met(when, career)) return '';
  if (Array.isArray(when)) return whyNot(when.find((x) => !met(x, career)), career);
  for (const [k, v] of Object.entries(when)) if (!TESTS[k] || !TESTS[k](v, career)) return WHY[k]?.(v, career) || 'Ei vielä auki';
  return '';
}
// every key used in a condition is known (content tests)
export function checkCond(when, path = '') {
  if (when == null || typeof when !== 'object') return [];
  if (Array.isArray(when)) return when.flatMap((x, i) => checkCond(x, `${path}[${i}]`));
  const bad = [];
  for (const [k, v] of Object.entries(when)) { if (!TESTS[k]) bad.push(`${path}.${k}`); if (k === 'not') bad.push(...checkCond(v, `${path}.not`)); if (k === 'any' || k === 'all') bad.push(...checkCond(v, `${path}.${k}`)); }
  return bad;
}
