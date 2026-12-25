// District chains A (js/career/data/ketju-a.js): the order opens mission by mission, early choices come back in the endings,
// and the tunnel story keeps its secret.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
globalThis.document ??= { createElement: () => ({ style: { setProperty() {} }, classList: { add() {} }, append() {}, getContext: () => null, dataset: {} }), querySelector: () => null, querySelectorAll: () => [], body: { append() {} }, addEventListener() {} };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
await import('../js/career/data/index.js');
const S = await import('../js/career/state.js'), M = await import('../js/career/missions.js'), W = await import('../js/career/world.js');
const { applyEffects } = await import('../js/career/effects.js'), { resolve, linesOf } = await import('../js/career/text.js'), { pickOption, optionsOf } = await import('../js/career/types/valinta.js');
for (const t of ['mentori', 'apurina']) if (!M.MISSION_TYPES[t]) M.registerMissionType(t, { label: t }); // written by the skills builder
const by = M.MISSION_BY_ID, fresh = () => S.newCareer(0, 'TESTI');
const FINAL = { nappi: ['sk-nappi-7', 'nappiPalasi', 'sk-nappi-2'], tagi: ['sk-tagi-7', 'tagiRatkesi', 'sk-tagi-6'], kontti: ['sk-kontti-7', 'ulappaVastasi', 'sk-kontti-1'] };
const pass = (c, m, pick) => {
  if (m.type === 'valinta') assert.ok(pickOption(c, m, pick || optionsOf(m, c)[0].id), `${m.id} ${pick}`);
  const { money, rep, lossRep, each, ...fx } = m.reward; applyEffects(c, fx); c.setMs(m.id, { st: 'done', done: 1, best: 7 }); // eslint-disable-line no-unused-vars
};
// opens a mission the way the trunk would: its chapter, its trunk missions and its tools
const trunk = (c, m) => { c.d.chapter = Math.max(c.d.chapter, m.chapter); for (const q of m.requires.missions) if (!q.startsWith('sk-')) c.setMs(q, { st: 'done', done: 1, best: 7 }); for (const t of m.requires.tools || []) c.addTool(t, 1); };

test('each chain opens in order and ends with its flag, the extra mission is never needed', () => {
  for (const [id, [last, flag]] of Object.entries(FINAL)) {
    const c = fresh(), list = W.CHAIN_BY_ID[id].missions; assert.equal(list.length, 7); assert.equal(list.at(-1), last);
    for (const [i, q] of list.entries()) {
      const m = by[q]; assert.equal(m.chain, id); assert.equal(M.laneOf(m), 'sivu'); trunk(c, m);
      assert.equal(M.missionStatus(m, c).st, 'open', q); if (list[i + 1]) assert.notEqual(M.missionStatus(by[list[i + 1]], c).st, 'open', list[i + 1]);
      assert.ok(!c.d.flags[flag]); pass(c, m);
    }
    assert.ok(c.d.flags[flag], flag); assert.ok(!c.isDone(`sk-${id}-x`)); assert.ok(c.d.notes.some((n) => n.id === `sk-${id}`));
  }
});
test('the choice of every chain comes back in its last lines, one line for each option', () => {
  for (const [last, , choice] of Object.values(FINAL)) {
    const seen = new Set(), base = linesOf(by[last].win, fresh()).length;
    for (const o of optionsOf(by[choice], fresh())) { const c = fresh(); pass(c, by[choice], o.id); const l = linesOf(by[last].win, c); assert.equal(l.length, base + 1, `${last} ${o.id}`); seen.add(JSON.stringify(l)); }
    assert.equal(seen.size, 3, last);
  }
});
test('the word sent to sea is the word to paint', () => {
  for (const w of ['meri', 'koti', 'kahvi']) { const c = fresh(); pass(c, by['sk-kontti-1'], w); assert.ok(resolve(by['sk-kontti-2'], c).params.theme.includes(`Sana ${w.toUpperCase()} `)); }
});
test('Nappi remembers how the first battle went', () => {
  const won = fresh(), lost = fresh(); lost.setMs('c1-09', { st: 'done', done: 1, fails: 1, best: 6 });
  const a = linesOf(by['sk-nappi-1'].intro, won).map((l) => l[1]).join(' '), b = linesOf(by['sk-nappi-1'].intro, lost).map((l) => l[1]).join(' ');
  assert.ok(a.includes('Mä en mökötä') && !a.includes('hävisit mulle')); assert.ok(b.includes('hävisit mulle') && !b.includes('Mä en mökötä'));
});
test('the tunnel story asks, it does not tell', () => { // the secret final answers, see docs/ura2-sopimus.md
  const all = JSON.stringify(M.MISSIONS.filter((m) => ['nappi', 'tagi', 'kontti'].includes(m.chain)));
  for (const w of ['Tähk', 'tahka', 'Haaralan Höyry', 'kuningas']) assert.ok(!all.includes(w), w);
});
