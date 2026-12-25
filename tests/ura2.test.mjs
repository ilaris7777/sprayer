// The career core of the routes update: conditions, effects, text variants, rank trials, steps, old saves, routes and endings.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
globalThis.document ??= { createElement: () => ({ style: { setProperty() {} }, classList: { add() {} }, append() {}, getContext: () => null, dataset: {} }), querySelector: () => null, querySelectorAll: () => [], body: { append() {} }, addEventListener() {} };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
await import('../js/career/data/index.js');
const S = await import('../js/career/state.js'), M = await import('../js/career/missions.js'), W = await import('../js/career/world.js'), E = await import('../js/career/economy.js');
const { met, whyNot, setClock, checkCond } = await import('../js/career/cond.js'), { applyEffects } = await import('../js/career/effects.js');
const { resolve, linesOf, fill } = await import('../js/career/text.js'), { pickOption, optionsOf } = await import('../js/career/types/valinta.js');
const { endingFor, decideEnding } = await import('../js/career/story.js'), { resetMetaForTests, getMeta } = await import('../js/career/meta.js');
const { registerSecret, find } = await import('../js/secrets/registry.js');
const fresh = () => S.newCareer(0, 'TESTI');

test('conditions', () => {
  const c = fresh(); c.d.rank = 3; c.d.chapter = 4; c.d.crew = 'yovuoro'; c.flag('a', true); c.flag('k', 'ei'); c.d.picks['c3-05'] = 'ei';
  assert.ok(met({ rank: 3, chapter: 4, crew: true, flag: 'a' }, c)); assert.ok(!met({ rank: 4 }, c)); assert.ok(met({ flag: { k: 'ei' } }, c));
  assert.ok(met({ picked: { 'c3-05': 'ei' } }, c)); assert.ok(!met({ picked: { 'c3-05': 'kylla' } }, c));
  assert.ok(met({ any: [{ rank: 6 }, { crew: 'yovuoro' }] }, c)); assert.ok(met({ not: { route: true } }, c)); assert.equal(whyNot({ rank: 5 }, c), 'Vaatii arvon Mestari');
  assert.ok(met({ rel: { raami: 3 }, relBelow: { halla: 0 } }, c));
  setClock(() => new Date(2026, 11, 24, 23, 30)); assert.ok(met({ hour: [22, 4], date: ['12-24', '12-26'] }, c)); setClock(() => new Date(2026, 5, 1, 12)); assert.ok(!met({ hour: [22, 4] }, c)); setClock(null);
  assert.deepEqual(checkCond({ any: [{ rnak: 2 }] }), ['.any[0].rnak']);
});
test('effects, relationships and limits', () => {
  const c = fresh(), out = applyEffects(c, { rel: { halla: 3 }, lean: { crew: 2 }, flags: { x: 1 }, count: { siivous: 1 }, items: [{ cap: 'skinny', n: 2 }], skill: { fade: 2 }, note: 'Muista tämä' });
  assert.equal(c.rel('halla'), 1); assert.equal(c.d.lean.crew, 2); assert.equal(c.count('siivous'), 1); assert.equal(c.skill('fade'), 2); assert.equal(c.d.notes.length, 1);
  assert.ok(out.items.length === 1 && out.fx.some((f) => f.kind === 'rel')); c.addRel('halla', 99); assert.equal(c.rel('halla'), 10); c.addRel('halla', -99); assert.equal(c.rel('halla'), -5);
});
test('variants, conditional lines and tokens', () => {
  const c = fresh(); c.d.crew = 'yovuoro';
  const m = { id: 'x', title: 'A', brief: 'Hei {tag}', params: { scene: [['', 'a']] }, variants: [{ when: { route: 'crew' }, title: 'B', scene: [['', 'b']] }] };
  assert.equal(resolve(m, c).title, 'A'); assert.equal(resolve(m, c).brief, 'Hei TESTI'); c.setRoute('crew'); const r = resolve(m, c); assert.equal(r.title, 'B'); assert.equal(r.params.scene[0][1], 'b'); assert.equal(r.id, 'x');
  assert.deepEqual(linesOf([['raami', 'yksi'], ['halla', 'kaksi', { rank: 5 }], ['@crew', 'kolme {crew}']], c), [['raami', 'yksi'], ['kajo', 'kolme Yövuoro']]); assert.equal(fill('{route}', c), 'Crewin tie');
});
test('a rank needs the rep and the trial', () => {
  const c = fresh(); c.addRep(400); assert.equal(c.rank, 0); assert.ok(c.progress().trialDue);
  assert.equal(M.missionStatus(M.MISSION_BY_ID['arvo-1'], c).st, 'open'); assert.equal(M.missionStatus(M.MISSION_BY_ID['arvo-2'], c).st, 'hidden');
  let rank = null; c.on('rank', (x) => { rank = x; }); c.passTrial(1); assert.equal(c.rank, 1); assert.deepEqual(rank, { from: 0, to: 1 });
  c.addRep(-300); assert.equal(c.rank, 1); assert.equal(c.progress().name, 'Aloittelija I');
  c.addRep(9000); assert.equal(c.rank, 1); for (let n = 2; n <= 6; n++) c.passTrial(n); assert.equal(c.rank, 6); assert.equal(c.progress().step, 1 + Math.floor((c.rep - 6600) / 1500));
});
test('steps come once and in order', () => { const c = fresh(), got = []; c.on('step', (s) => got.push(`${s.rank}.${s.step}`)); c.addRep(240); assert.deepEqual(got, ['0.1', '0.2', '0.3']); c.addRep(-200); c.addRep(200); assert.equal(got.length, 3); });
test('an old save keeps its rank and moves to the new curve once', () => {
  const d = { v: 1, tag: 'VANHA', rep: 1200, rank: 3, chapter: 4, money: 50, inv: { cans: [], caps: {}, tools: {}, pots: [], nextId: 1 }, unlocked: { districts: [], spots: [], chapters: [1] }, missions: {}, flags: {}, crew: 'yovuoro', sponsors: [], ledger: [], stats: { done: 0 }, seen: {} };
  const c = new S.Career(d, 1); assert.equal(c.rank, 3); assert.equal(c.rep, 2950); assert.ok(c.d.trials[3]); assert.equal(c.d.route, null); const rep = c.rep; const c2 = new S.Career(JSON.parse(JSON.stringify(c.d)), 1); assert.equal(c2.rep, rep); assert.equal(E.remapRep(0), 0); assert.equal(E.remapRep(4500), 6600);
});
test('the crossroads locks one route and hides the others', () => {
  const c = fresh(); c.d.chapter = 4; c.d.rank = 3; c.d.crew = 'yovuoro'; const m = M.MISSION_BY_ID['c4-00'];
  const os = optionsOf(m, c); assert.deepEqual(os.map((o) => o.id), ['crew', 'muraali', 'valo', 'puhdas']); assert.equal(pickOption(c, m, 'puhdas'), null); assert.equal(c.d.route, null);
  assert.ok(pickOption(c, m, 'crew')); assert.equal(c.d.route, 'crew'); assert.equal(c.setRoute('valo'), false); assert.equal(c.d.picks['c4-00'], 'crew');
  assert.equal(M.missionStatus({ id: 't1', type: 'tarina', chapter: 4, route: 'valo' }, c).st, 'hidden'); assert.equal(M.missionStatus({ id: 't2', type: 'tarina', chapter: 4, route: 'crew' }, c).st, 'open');
});
test('endings: order, conditions and memory over careers', () => {
  resetMetaForTests(); const c = fresh(); c.setRoute('crew'); assert.equal(endingFor(c).id, 'crew'); c.addRel('halla', 20); c.flag('hallaKutsuttu', true); assert.equal(decideEnding(c), 'kaksi'); assert.equal(decideEnding(c, 'crew'), 'kaksi');
  assert.equal(getMeta().endings.kaksi.n, 1); assert.equal(getMeta().kings[0].tag, 'TESTI'); const d = fresh(); assert.ok(met({ meta: { endings: 1, ending: 'kaksi' } }, d));
});
test('secrets are found once and react to career events', () => {
  const c = fresh(); let told = 0; registerSecret({ id: 't-siivous', name: 'Koe', on: 'count', check: (p) => p.id === 'siivous' && p.value >= 2, reward: { money: 5 } });
  c.on('secret', () => told++); c.count('siivous', 1); assert.equal(told, 0); c.count('siivous', 1); assert.equal(told, 1); c.count('siivous', 1); assert.equal(told, 1); assert.equal(find('t-siivous', c), false);
});
test('every ending and route is registered', () => { assert.equal(W.ROUTES.length, 4); assert.ok(W.ENDINGS.length >= 7); for (const r of W.ROUTES) assert.ok(W.ENDINGS.some((e) => e.route === r.id && !e.when), r.id); });
