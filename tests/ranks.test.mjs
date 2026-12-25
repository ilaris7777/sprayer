// The seven ranks: the reward table, handing out each step once (old saves too), the rights, credit, the drawer, the back shelf and the trials' second way in.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
globalThis.document ??= { createElement: () => ({ style: { setProperty() {} }, classList: { add() {} }, append() {}, getContext: () => null, dataset: {} }), querySelector: () => null, querySelectorAll: () => [], body: { append() {} }, addEventListener() {} };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
await import('../js/career/data/index.js');
const S = await import('../js/career/state.js'), M = await import('../js/career/missions.js'), W = await import('../js/career/world.js'), E = await import('../js/career/economy.js');
const R = await import('../js/career/ranksteps.js'), { resolve } = await import('../js/career/text.js'), { met } = await import('../js/career/cond.js'), { checkEffects } = await import('../js/career/effects.js').then((m) => ({ checkEffects: m.checkEffects || null }));
const { PALETTE } = await import('../js/data/palette.js'), { CAPS } = await import('../js/data/caps.js'), { jamSlots } = await import('../js/compete/jam.js');
const fresh = (rank = 0, rep = 0) => { const c = S.newCareer(0, 'TESTI'); c.d.rank = rank; c.d.rep = rep; return c; };
const BAD = /[\u2013\u2014\u2190-\u21ff]/; // long dashes and arrows never reach the player

test('the table has one real reward for every step', () => {
  const keys = Array.from({ length: 7 }, (_, r) => Array.from({ length: R.stepsOf(r) }, (_, s) => `${r}.${s + 1}`)).flat();
  assert.deepEqual(Object.keys(R.STEP_REWARDS), keys); assert.equal(keys.length, 23);
  const caps = new Set(CAPS.map((c) => c.id)), cans = new Set(PALETTE.map((c) => c.id)), tools = new Set(E.TOOLS.map((t) => t.id)), stickers = new Set();
  for (const k of keys) {
    const r = R.STEP_REWARDS[k], [npc, text] = r.line;
    assert.ok(!npc || W.NPCS[npc], `${k}: ${npc}`); assert.ok(text.length > 10 && !BAD.test(text + r.opens + r.tarra.t), k);
    assert.ok(r.opens || r.fx.items?.length, `${k} gives nothing`); assert.match(r.tarra.c, /^#[0-9a-f]{6}$/); stickers.add(k === '6.5' ? '' : r.tarra.t);
    for (const it of r.fx.items || []) assert.ok((it.cap && caps.has(it.cap)) || (it.can && cans.has(it.can)) || (it.tool && tools.has(it.tool)), `${k}: ${JSON.stringify(it)}`);
    if (checkEffects) assert.deepEqual(checkEffects(r.fx), []);
  }
  assert.equal(stickers.size, 23, 'every sticker is its own, only the last one repeats the first');
  assert.equal(R.STEP_REWARDS['6.5'].tarra.t, R.STEP_REWARDS['0.1'].tarra.t);
});
test('a step is handed out once', () => {
  const c = fresh(); assert.deepEqual(R.giveSteps(c), []); // a new career has nothing waiting
  c.addRep(120); const a = R.giveSteps(c); assert.deepEqual(a.map((x) => x.key), ['0.1', '0.2']); assert.ok(a.every((x) => x.items.length));
  assert.deepEqual(R.giveSteps(c), []); c.addRep(-60); c.addRep(60); assert.deepEqual(R.giveSteps(c), []); // losing and winning rep back pays nothing
});
test('an old save gets everything it had earned in one go', () => {
  const c = fresh(4, 4400); const got = R.giveSteps(c); assert.equal(got.length, 14); assert.equal(got.at(-1).key, '4.2'); assert.deepEqual(R.giveSteps(c), []);
  c.save(); const again = S.loadCareer ? S.loadCareer(0) : null; if (again) assert.deepEqual(R.giveSteps(again), []);
  const king = fresh(6, 99999); assert.equal(R.giveSteps(king).length, 23); assert.equal(R.nextKey(king), null);
});
test('two or three rights for each rank, and Toy loses one on the way up', () => {
  for (let r = 0; r < 7; r++) { const n = R.privilegesOf(r).length; assert.ok(n >= 2 && n <= 3, `rank ${r}: ${n}`); }
  for (const p of R.PRIVILEGES) { assert.ok(!BAD.test(p.name + p.text)); assert.ok(R.hasPrivilege(fresh(p.rank), p.id)); if (p.rank) assert.ok(!R.hasPrivilege(fresh(p.rank - 1), p.id)); }
  assert.ok(R.hasPrivilege(fresh(0), 'mokavara') && !R.hasPrivilege(fresh(1), 'mokavara')); assert.ok(!R.hasPrivilege(fresh(6), 'eiole'));
  assert.ok(met({ privilege: 'tasku' }, fresh(3)) && !met({ privilege: 'tasku' }, fresh(2)));
});
test('the drawer gives one cap for a day of painting', () => {
  const c = fresh(1, 400); assert.equal(R.claimCap(c), null); // nothing before the first finished gig
  c.d.stats.done = 1; const a = R.claimCap(c); assert.equal(a.length, 1); assert.equal(R.claimCap(c), null); c.d.clock.day++; assert.equal(R.claimCap(c).length, 1);
  const k = fresh(6, 12000); k.d.stats.done = 9; R.giveSteps(k); k.d.clock.day = 40; assert.equal(R.claimCap(k).length, 2);
});
test('credit is borrowed and paid back, never given', () => {
  const toy = fresh(0, 100); assert.equal(R.takeCredit(toy, 20), 0);
  const c = fresh(1, 400), m0 = c.money; assert.equal(R.takeCredit(c, 50), 20); assert.equal(c.money, m0 + 20); assert.equal(R.creditLeft(c), 0); assert.equal(R.creditDue(c, 30), 10); assert.equal(R.creditDue(c, 300), 20);
  assert.equal(R.payCredit(c), 20); assert.equal(c.money, m0); assert.equal(R.debtOf(c), 0);
  R.box(c).adv['ar-0-2'] = 10; assert.equal(R.openAdvance(c), 'ar-0-2'); assert.equal(R.openAdvance(c, 'ar-0-2'), null); c.setMs('ar-0-2', { st: 'done', done: 1 }); assert.equal(R.openAdvance(c), null);
});
test('own colour and the back shelf', () => {
  const c = fresh(3, 2300), id = 'c110', full = E.canPrice(id, 'matte'), price = () => E.modPrice(c, { kind: 'can', id, line: 'matte', n: 1, price: full }); assert.ok(R.setOwnColour(c, id)); assert.ok(!R.setOwnColour(c, 'c126')); // once per chapter
  assert.ok(price() < full); c.d.chapter++; assert.ok(R.setOwnColour(c, 'c126')); assert.equal(price(), full);
  assert.ok(!R.shelfOpen(c)); R.giveSteps(c); assert.ok(R.shelfOpen(c)); c.addMoney(500); const s = R.shelfOf(c); assert.equal(s.length, 6); assert.deepEqual(s, R.shelfOf(c));
  assert.ok(R.buyShelf(c, 0)); assert.ok(!R.buyShelf(c, 0)); assert.ok(R.shelfOf(c)[0].sold); c.d.clock.day += 7; assert.ok(!R.shelfOf(c)[0].sold);
});
test('a trial failed twice opens a second way in', () => {
  for (let r = 1; r <= 5; r++) {
    const m = M.MISSION_BY_ID[`arvo-${r}`], c = fresh(r - 1); assert.equal(m.trial, r); const a = resolve(m, c); c.setMs(m.id, { st: 'failed', fails: 1 }); assert.equal(resolve(m, c).title, a.title); assert.equal(resolve(m, c).params.minScore, a.params.minScore);
    c.setMs(m.id, { st: 'failed', fails: 2 }); const b = resolve(m, c); assert.notDeepEqual(b.params.scene || b.brief, a.params.scene || a.brief, m.id); assert.ok(b.params.minScore <= a.params.minScore && (b.constraints?.timeMin || 99) >= (a.constraints?.timeMin || 0), m.id);
    assert.ok(a.params.prove?.length, `${m.id} proves something`); assert.ok(!b.params.prove?.length);
  }
});
test('rank gigs: enough of them, each opened by its own rank', () => {
  const gigs = M.MISSIONS.filter((m) => /^ar-\d-\d+$/.test(m.id)), once = gigs.filter((m) => !m.repeat); assert.ok(once.length >= 27);
  for (let r = 0; r < 7; r++) assert.ok(once.filter((m) => m.id.startsWith(`ar-${r}-`)).length >= 4, `rank ${r}`);
  for (const m of gigs) { const r = Number(m.id[3]); assert.ok(m.optional || m.repeat, m.id); assert.equal(M.missionStatus(m, fresh(Math.max(0, r - 1), 0)).st === 'open' && r > 0, false, `${m.id} is open too early`); }
});
test('the chosen place in a jam', () => {
  for (const n of [2, 3, 5]) { assert.equal(jamSlots(n, 'vasen').me, 0); assert.equal(jamSlots(n, 'oikea').me, n); assert.equal(jamSlots(n).me, Math.floor((n + 1) / 2)); assert.equal(jamSlots(n, 'vasen').slots.length, n + 1); }
});
