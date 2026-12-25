// The logic behind the career screens: lanes, the next story mission, daily jobs in open districts, one score language.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
globalThis.document ??= { createElement: () => ({ style: { setProperty() {} }, classList: { add() {} }, append() {}, getContext: () => null, dataset: {}, addEventListener() {} }), querySelector: () => null, querySelectorAll: () => [], body: { append() {} }, addEventListener() {} };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
await import('../js/career/data/index.js');
const S = await import('../js/career/state.js'), M = await import('../js/career/missions.js'), W = await import('../js/career/world.js'), L = await import('../js/career/lanes.js');
for (const t of ['jam', 'turnaus', 'festari', 'luonnos', 'kutsu', 'sopimus', 'paiva', 'tyyli', 'valinta', 'mentori', 'apurina', 'harjoitus']) await import(`../js/career/types/${t}.js`);
const fresh = () => S.newCareer(0, 'TESTI');
const done = (c, ...ids) => ids.forEach((id) => c.setMs(id, { st: 'done', done: 1, at: Date.now() }));
const { applyEffects } = await import('../js/career/effects.js'), { met } = await import('../js/career/cond.js'), V = await import('../js/career/types/valinta.js');
// as the runner does it: the answer to a choice, the story effects of the reward, the trial, the next chapter
const finish = (c, m) => {
  if (m.type === 'valinta') { const list = V.optionsOf(m, c).filter((o) => met(o.when, c)), o = (m.id === 'c4-00' && list.find((x) => x.id === c.d.route)) || list[0]; if (o) V.pickOption(c, m, o.id); }
  const { money, rep, lossRep, each, ...fx } = m.reward || {}; applyEffects(c, fx, { source: m.title }); // eslint-disable-line no-unused-vars
  done(c, m.id); if (m.trial) c.passTrial(m.trial); if (m.finale) c.setChapter(m.chapter + 1);
};

test('every mission has one lane, and the board shows each visible mission once', () => {
  const c = fresh(); c.d.chapter = 7; c.setRoute('crew');
  for (const m of M.MISSIONS) assert.ok(L.LANE_BY_ID[L.laneKey(m)], m.id);
  const lanes = L.boardLanes(c), seen = lanes.flatMap((l) => [...l.open, ...l.locked, ...l.done].map((x) => x.m.id));
  assert.equal(new Set(seen).size, seen.length); assert.deepEqual([...seen].sort(), M.boardFor(c).map((x) => x.m.id).sort());
  const r = lanes.find((l) => l.id === 'reitti'); assert.equal(r.name, W.ROUTE_BY_ID.crew.name); assert.equal(r.color, W.ROUTE_BY_ID.crew.color);
  assert.equal(L.laneKey(M.MISSION_BY_ID['arvo-1']), 'arvo'); assert.equal(L.laneKey(M.MISSION_BY_ID['d-pika-1']), 'paiva'); assert.equal(L.laneKey(M.MISSION_BY_ID['c1-06']), 'toisto'); assert.equal(L.laneKey(M.MISSION_BY_ID['c2-x1']), 'oppi'); assert.equal(L.laneKey(M.MISSION_BY_ID['c6-finale']), 'paa');
});
test('side chains show their progress and what is open', () => {
  W.registerChain({ id: 't-ketju', name: 'Testin paluu', npc: 'nappi', district: 'haarala', missions: ['tk-1', 'tk-2', 'tk-3'] });
  const base = { chapter: 1, type: 'tarina', giver: 'nappi', district: 'haarala', lane: 'sivu', chain: 't-ketju', optional: true };
  M.registerMissions([{ ...base, id: 'tk-1', title: 'Yksi' }, { ...base, id: 'tk-2', title: 'Kaksi', requires: { missions: ['tk-1'] } }, { ...base, id: 'tk-3', title: 'Kolme', requires: { missions: ['tk-2'] } }]);
  const c = fresh(), side = () => L.boardLanes(c).find((l) => l.id === 'sivu').chains.find((x) => x.chain.id === 't-ketju');
  assert.deepEqual([side().state.done, side().state.total, side().open.map((x) => x.m.id).join(), side().locked.length], [0, 3, 'tk-1', 2]);
  done(c, 'tk-1'); assert.deepEqual([side().state.done, side().open[0].m.id, side().done.length], [1, 'tk-2', 1]);
  done(c, 'tk-2', 'tk-3'); assert.ok(side().state.complete);
});
test('there is always a next story mission, all the way through every route', () => {
  for (const route of ['crew', 'muraali', 'valo', 'puhdas']) {
    const c = fresh(); c.d.crew = 'yovuoro'; c.d.sponsors = ['routa']; for (const t of ['suojain', 'tikkaat', 'tela', 'sivellin', 'blackbook']) c.addTool(t);
    c.d.rel.halla = 5; let n = 0, chapter = 1; const kinds = new Set();
    for (; n < 600; n++) {
      const x = L.nextStory(c); kinds.add(x.kind);
      if (x.kind === 'end') break;
      if (x.kind === 'locked') { // only a rank may hold the story back
        assert.ok((x.m.requires?.rank || 0) > c.d.rank, `${route}: ${x.m.id} ${x.s.why}`); const w = L.waitText(x, c); assert.ok(w.why); c.addRep(400); const t = L.openTrial(c); if (t) finish(c, t.m); continue;
      }
      assert.equal(x.kind, 'open', x.m.id); assert.ok(L.whyNow(x.m, c).length > 5); assert.ok(!/[—→]/.test(L.whyNow(x.m, c)));
      assert.ok(x.m.chapter >= chapter); chapter = x.m.chapter;
      if (x.m.finale) assert.equal(L.storyLeft(c, x.m.chapter).filter((m) => m.id !== x.m.id && !m.finale && M.missionStatus(m, c).st === 'open').length, 0, `${x.m.id} comes last`);
      if (x.m.id === 'c4-00') c.setRoute(route);
      finish(c, x.m);
    }
    assert.ok(kinds.has('end'), `${route} ends`); assert.ok(n > 80);
  }
});
test('the route key waits for the rest, the finale for the key', () => {
  const c = fresh(); c.d.chapter = 4; for (let r = 1; r < 4; r++) { c.d.trials[r] = 1; } c.addRep(2600); c.setRoute('crew'); done(c, 'c4-00', ...M.MISSIONS.filter((m) => m.chapter < 4 && !m.trial).map((m) => m.id));
  M.registerMissions([{ id: 'rc-4-k', chapter: 4, type: 'tarina', title: 'Avain', giver: 'raami', district: 'tehdas', route: 'crew' }, { id: 'rc-4-t', chapter: 4, type: 'tarina', title: 'Reitin työ', giver: 'raami', district: 'tehdas', route: 'crew' }]);
  const seq = []; for (let k = 0; k < 40; k++) { const x = L.nextStory(c); if (x.m?.chapter !== 4 || !x.m) break; if (x.kind === 'needs') { x.s.tools.forEach((t) => c.addTool(t)); continue; } if (x.kind !== 'open') { c.addRep(300); const t = L.openTrial(c); if (t) finish(c, t.m); continue; } seq.push(x.m.id); if (x.m.finale) break; finish(c, x.m); }
  assert.equal(seq.at(-1), 'c4-finale'); assert.equal(seq.at(-2), 'rc-4-k'); const mine = seq.findIndex((id) => id.startsWith('rc-')); assert.ok(mine >= 0 && mine < Math.max(4, seq.length / 2), 'the route takes turns with the main story'); assert.equal(L.whyNow(M.MISSION_BY_ID['rc-4-k'], c).includes('Reittisi'), true);
});
test('a missing tool and a missing rank say what to do', () => {
  const c = fresh(); done(c, ...M.MISSIONS.filter((m) => m.chapter === 1 && !m.trial).map((m) => m.id)); c.d.chapter = 2; done(c, 'c2-01', 'c2-03', 'c2-04', 'c2-07', 'c2-08', 'c2-09', 'c2-11', 'c2-12');
  const x = L.nextStory(c); assert.equal(x.kind, 'needs'); assert.deepEqual(x.tools, ['Hengityssuojain']);
  delete c.d.missions['c1-09']; assert.equal(L.nextStory(c).m.id, 'c1-09', 'work left open in an earlier chapter comes before a purchase'); done(c, 'c1-09');
  c.addTool('suojain'); done(c, ...M.MISSIONS.filter((m) => m.chapter === 2 && !m.finale).map((m) => m.id));
  const y = L.nextStory(c); assert.equal(y.kind, 'locked'); assert.equal(y.m.id, 'c2-finale'); assert.match(L.waitText(y, c).hint, /Sinulta puuttuu \d+ mainetta/); assert.ok(L.sideWork(c).length);
  c.addRep(400); assert.equal(L.openTrial(c).m.id, 'arvo-1'); assert.match(L.waitText(y, c).hint, /Arvokoe on auki/);
});
test('daily jobs stay in open districts', () => {
  for (const ch of [1, 2, 3, 5]) {
    const c = fresh(); c.d.chapter = ch; const list = M.MISSIONS.filter((m) => m.daily), far = list.filter((m) => !L.districtOpen(W.DISTRICT_BY_ID[m.district], c));
    for (const m of far) assert.equal(M.missionStatus(m, c).st, 'hidden', `${m.id} in chapter ${ch}`); if (ch < 4) assert.ok(far.length, 'the test has something to test');
    assert.ok(M.boardFor(c).filter((x) => x.m.daily).every((x) => L.districtOpen(W.DISTRICT_BY_ID[x.m.district], c)));
  }
});
test('hidden spots stay hidden until they are found', () => {
  const c = fresh(); assert.ok(L.spotOpen({ id: 'a' }, c)); assert.ok(!L.spotOpen({ id: 'b', hidden: true }, c)); assert.ok(!L.spotOpen({ id: 'c', secret: 'kellari' }, c)); assert.ok(!L.spotOpen({ id: 'd', show: { chapter: 3 } }, c));
  c.unlock('spots', 'b'); c.findSecret('kellari'); assert.ok(L.spotOpen({ id: 'b', hidden: true }, c)); assert.ok(L.spotOpen({ id: 'c', secret: 'kellari' }, c));
});
test('one score language', () => {
  assert.equal(L.scoreOf({ score: 7.26 }), 73); assert.equal(L.scoreOf({ score: 10, flat: true }), null); assert.equal(L.scoreOf({ score: 0, unfinished: true }), null);
  assert.equal(L.barOf(M.MISSION_BY_ID['c1-02']), 60); assert.equal(L.barOf(M.MISSION_BY_ID['c1-13']), 55); assert.equal(L.barOf(M.MISSION_BY_ID['c1-01']), null); assert.equal(L.barOf(M.MISSION_BY_ID['c1-09']), null);
  assert.equal(L.starsOf(90), 3); assert.equal(L.starsOf(null), 0);
  const jury = { params: { minScore: 6.5, criteria: { varit: 6 } } };
  assert.equal(L.goalText('Tuomariston keskiarvo vähintään 6,5', jury), 'Tuomaristolta vähintään 65'); assert.equal(L.goalText('Värit vähintään 6', jury), 'Värit vähintään 60');
  assert.equal(L.goalText('Vähintään 6 väriä', jury), 'Vähintään 6 väriä'); assert.equal(L.goalText('Käytä vähintään 6 capia', jury), 'Käytä vähintään 6 capia');
  assert.equal(L.goalText('Omat pisteet vähintään 5,5, voitosta bonus', { params: { minScore: 5.5 } }), 'Omat pisteet vähintään 55, voitosta bonus');
  assert.equal(L.goalText('Sijoitus 2. tai parempi tai pisteet vähintään 5,0', { params: { minScore: 5 } }), 'Sijoitus 2. tai parempi tai pisteet vähintään 50');
  assert.equal(L.goalText('Luonnoksen arvio vähintään 5,0 / 10', { params: { minScore: 5 } }), 'Luonnoksen arvio vähintään 50');
});
