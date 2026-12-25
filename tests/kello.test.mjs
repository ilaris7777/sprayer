// The living city: calendar, Monday wash, the paper, rivals that remember, finds, streaks, people.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
const fakeEl = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, append() {}, getContext: () => null, dataset: {}, addEventListener() {} });
globalThis.document ??= { createElement: fakeEl, querySelector: () => null, querySelectorAll: () => [], body: { append() {}, classList: { add() {}, toggle() {} } }, documentElement: { style: {} }, head: { append() {} }, addEventListener() {} };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.addEventListener ??= () => {}; globalThis.requestAnimationFrame ??= () => 0;
await import('../js/career/data/index.js'); await import('../js/career/plugins.js');
const S = await import('../js/career/state.js'), M = await import('../js/career/missions.js'), { met, checkCond } = await import('../js/career/cond.js');
const A = await import('../js/career/kaupunki/apu.js'), K = await import('../js/career/clock.js'), { NEWS } = await import('../js/career/kaupunki/uutiset.js'), { EVENTS, WEEKLY, ROTATING } = await import('../js/career/kaupunki/kalenteri.js');
export const fresh = (over = {}) => { const c = S.newCareer(0, 'TESTI'); Object.assign(c.d, over); return c; };
// a result the way missions.js finish() reports it, without the studio
export function result(c, id, { ok = true, score = 6, unfinished = false, extra, verdict, worn = [] } = {}) {
  const m = M.MISSION_BY_ID[id], ms = c.ms(id), s = c.d.stats;
  if (ok) { c.setMs(id, { st: 'done', done: (ms.done || 0) + 1, best: Math.max(ms.best || 0, score), atN: s.done + 1 }); s.done++; } else if (unfinished) { c.setMs(id, { st: 'failed' }); s.aborted++; } else { c.setMs(id, { st: 'failed', fails: (ms.fails || 0) + 1 }); s.failed++; }
  c.d.clock.day += A.daysOf(m);
  const out = { m, ok, res: { score, unfinished, extra, verdict, lines: [] }, fails: [], use: { ml: 90, worn }, money: 10, rep: 5, items: [], unlocked: [], bonus: [], fx: [], opened: [], boardFrom: [], replay: false };
  c.emit('result', out); return out;
}

test('weekdays, weeks and Mondays', () => {
  const c = fresh(); assert.equal(K.weekdayName(c), 'maanantai'); assert.ok(met({ cityDay: [1], cityWeek: 1 }, c)); assert.ok(!met({ cityWeek: 2 }, c));
  c.d.clock.day = 6; assert.equal(K.weekdayName(c), 'sunnuntai'); assert.equal(A.nextMonday(6), 7); c.d.clock.day = 7; assert.equal(K.weekday(c), 1); assert.equal(K.cityWeek(c), 2); assert.equal(A.nextMonday(7), 14);
  assert.equal(A.inDays(1, 6), 'huomenna'); assert.equal(A.inDays(3, 0), 'torstaina'); assert.deepEqual(checkCond({ cityDay: [1], cityWeek: 3, buffed: 2 }), []);
});
test('Monday washes the rotating walls and keeps the works in the history', () => {
  const c = fresh(); let got = null; c.on('monday', (x) => { got = x; });
  c.d.clock.day = 3; result(c, 'c1-05'); assert.equal(K.clockOf(c).works['haarala-nuta'].length, 1); result(c, 'c1-10'); // the workshop door does not rotate
  assert.equal(got, null); result(c, 'c1-08'); assert.equal(c.d.clock.day, 6); result(c, 'c1-13'); // painted on Sunday, washed the next morning
  assert.equal(got.day, 7); assert.equal(got.works.length, 3); const k = K.clockOf(c); assert.deepEqual(k.works, {}); assert.equal(k.old.length, 3); assert.equal(k.buffed, 3); assert.ok(met({ buffed: 3 }, c));
  result(c, 'c1-05', { ok: false, score: 2 }); assert.deepEqual(k.works, {}); // a rejected work does not stay
});
test('an old save without any of the data works', () => {
  const d = { v: 1, tag: 'VANHA', rep: 1200, rank: 3, chapter: 4, money: 50, inv: { cans: [], caps: {}, tools: {}, pots: [], nextId: 1 }, unlocked: { districts: [], spots: [], chapters: [1] }, missions: { 'c1-05': { st: 'done', done: 1, best: 6 } }, flags: {}, crew: 'yovuoro', sponsors: [], ledger: [], stats: { done: 40, failed: 3, aborted: 1, ml: 9000, cansEmptied: 20, capsWorn: 4, earned: 0, spent: 0, battlesWon: 3 }, seen: {} };
  const c = new S.Career(d, 1); S.setCurrent(c); assert.equal(K.weekdayName(c), 'maanantai'); for (let i = 0; i < 9; i++) result(c, 'c2-02'); K.paperNow(c); assert.ok(K.programOf(c, 9).length > 0); assert.equal(K.clockOf(c).buffed, 7);
});
test('every week has one special day of its own and the bonus is paid on it', () => {
  const c = fresh({ chapter: 7 }), ids = []; for (let w = 1; w <= 9; w++) { const p = K.planOf(c, w); assert.ok([2, 4, 5, 0].includes(p.day)); assert.ok(EVENTS.some((e) => e.id === p.id)); if (w < 8) assert.ok(!ids.includes(p.id), `week ${w} repeats ${p.id}`); ids.push(p.id); }
  assert.ok(K.programOf(c, 0).some((p) => p.id === 'buffaus')); assert.ok(K.programOf(c, 2).some((p) => p.id === 'pajailta')); for (const e of [...EVENTS, ...WEEKLY]) assert.deepEqual(checkCond(e.when), []);
  for (const s of Object.keys(ROTATING)) assert.ok(A.KNOWN_SPOTS.includes(s));
});
test('the paper: enough items, known conditions, short texts, nothing twice', () => {
  assert.ok(NEWS.length >= 90); assert.equal(new Set(NEWS.map((n) => n.id)).size, NEWS.length);
  for (const n of NEWS) { assert.deepEqual(checkCond(n.when), [], n.id); assert.ok(n.text.length <= 170 && n.head.length <= 34, `${n.id} is long`); assert.ok(!/[—]|(^|\s)–\s|→/.test(n.text + n.head), n.id); if (n.near) assert.ok(M.MISSION_BY_ID[n.near], `${n.id}: ${n.near}`); }
  const c = fresh({ chapter: 3, crew: 'yovuoro' }), list = M.MISSIONS.filter((m) => /^c[123]-\d/.test(m.id)).map((m) => m.id); const seen = []; let papers = 0;
  for (let i = 0; i < 120; i++) { result(c, list[i % list.length], { ok: i % 6 !== 4, score: 5 + (i % 5) }); const p = K.paperNow(c); if (p?.open && p.n === c.d.clock.n) { papers++; assert.ok(p.items.length >= 1 && p.items.length <= 3); for (const it of p.items) { assert.ok(!/[{}]|undefined|null/.test(it.text + it.head), it.text); seen.push(it.id); } } }
  assert.equal(new Set(seen).size, seen.length); assert.ok(papers >= 20 && papers <= 60, `papers ${papers}`);
});
