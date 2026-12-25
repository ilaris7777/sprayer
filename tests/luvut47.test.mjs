// Chapters 4-7 and the daily events: the draw of the day keeps to open districts, the shared missions read the road, nobody has to read a wall of text.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
globalThis.document ??= { createElement: () => ({ style: { setProperty() {} }, classList: { add() {} }, append() {}, getContext: () => null, dataset: {} }), querySelector: () => null, querySelectorAll: () => [], body: { append() {} }, addEventListener() {} };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
await import('../js/career/data/index.js');
const S = await import('../js/career/state.js'), { MISSIONS, MISSION_BY_ID, dailyPicks } = await import('../js/career/missions.js'), { met } = await import('../js/career/cond.js');
const { resolve, linesOf } = await import('../js/career/text.js');
const fresh = (tag = 'TESTI') => S.newCareer(0, tag), DAYS = Array.from({ length: 200 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
const SHARED = MISSIONS.filter((m) => /^c[4-7]-/.test(m.id) && m.id !== 'c4-00');

test('two daily events every day, never in a closed district', () => {
  const opens = { haarala: 1, ratavarsi: 2, satama: 3, tehdas: 4, keskusta: 5, vesitorni: 6 }, all = MISSIONS.filter((m) => m.daily && (m.pool || 'paiva') === 'paiva');
  assert.ok(all.length >= 20); for (const m of all) assert.ok(opens[m.district] === 1 ? !m.show : m.show?.chapter === opens[m.district], `${m.id} opens with ${m.district}`);
  for (let ch = 1; ch <= 7; ch++) {
    const c = fresh(); c.d.chapter = ch; const seen = new Set();
    for (const day of DAYS) { const ids = dailyPicks('paiva', day, c); assert.equal(ids.length, 2, `chapter ${ch} ${day}`); for (const id of ids) { seen.add(id); assert.ok(opens[MISSION_BY_ID[id].district] <= ch, `${id} in chapter ${ch}`); } }
    if (ch === 7) assert.equal(seen.size, all.length);
  }
});

test('conditions: earlier losses and the road before the crossroads', () => {
  const c = fresh(), road = (x) => ['crew', 'muraali', 'valo', 'puhdas'].filter((r) => met({ suunta: r }, x));
  assert.ok(!met({ fails: { 'c4-06': 1 } }, c)); c.setMs('c4-06', { fails: 1 }); assert.ok(met({ fails: { 'c4-06': 1 } }, c)); assert.ok(!met({ fails: { 'c4-06': 2 } }, c));
  assert.deepEqual(road(c), []); c.d.lean = { crew: 9, puhdas: 2 }; assert.deepEqual(road(c), ['puhdas']); c.d.crew = 'yovuoro'; assert.deepEqual(road(c), ['crew']);
  const level = new Set(['AA', 'AB', 'AC', 'AD'].map((tag) => { const x = fresh(tag); x.d.lean = { muraali: 5, valo: 5 }; assert.equal(road(x).length, 1); return road(x)[0]; })); assert.deepEqual([...level].sort(), ['muraali', 'valo']);
  c.d.route = 'valo'; assert.deepEqual(road(c), ['valo']);
});

test('every shared mission says something of its own on every road (before the crossroads: on every leaning), and stays short', () => {
  const heard = (m, c) => { const r = resolve(m, c); return { intro: linesOf(r.params?.scene || r.intro, c), win: linesOf(r.win, c), brief: r.brief, after: JSON.stringify(r.params?.options?.map((o) => linesOf(o.after, c)) || '') }; };
  const flat = (h) => [h.brief, h.after, ...h.intro, ...h.win].map(String);
  for (const m of SHARED) {
    const by = Object.fromEntries(['crew', 'muraali', 'valo', 'puhdas'].map((r) => { const c = fresh(); c.d.chapter = m.chapter; c.d.rank = m.chapter; c.d.crew = 'yovuoro'; if (/^c4-0[1-7]$/.test(m.id) && !m.repeat) c.d.lean = { [r]: 5 }; else c.d.route = r;
      if (r === 'valo' && (m.chapter === 7 || m.id === 'c6-finale')) c.flag('eiPaalle', true); // the firewall is always settled by then
      return [r, heard(m, c)]; }));
    for (const r of Object.keys(by)) {
      const others = new Set(Object.keys(by).filter((x) => x !== r).flatMap((x) => flat(by[x])));
      assert.ok(flat(by[r]).some((t) => !others.has(t)), `${m.id} has nothing of its own on the road ${r}`);
      assert.ok(by[r].intro.length <= 11 && by[r].win.length <= 7, `${m.id} ${r}: ${by[r].intro.length} lines before, ${by[r].win.length} after`);
    }
  }
});
