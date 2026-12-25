// Skills: the level rules, the techniques of a wall, the check `prove`, old saves, a reload in the middle and the helpers of the learning missions.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
globalThis.document ??= { createElement: () => ({ style: { setProperty() {} }, classList: { add() {} }, append() {}, getContext: () => null, dataset: {} }), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, documentElement: { style: {} } };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
await import('../js/career/data/index.js');
const S = await import('../js/career/state.js'), M = await import('../js/career/missions.js'), K = await import('../js/career/skills.js');
const T = await import('../js/career/taidot.js'), O = await import('../js/career/types/oppitunti.js'), { BY_ID } = await import('../js/lessons/catalog.js');
for (const t of ['mentori', 'apurina', 'harjoitus']) await import(`../js/career/types/${t}.js`);
const { save } = await import('../js/shared/storage.js');
const fns = [], app = { on: (f) => { fns.push(f); return () => {}; }, emit: (w) => { for (const f of fns) f(w); }, toast() {} }, hub = { runner: { active: null }, onRender() {} };
T.init(app, hub, {});
const src = { how: 'vapaa', title: 'x', where: 'y', who: '' };
const verdict = (tech, criteria = []) => ({ total: 7, tech: Object.fromEntries(Object.entries(tech).map(([k, ok]) => [k, { ok, v: 1 }])), criteria });
const result = (c, m, res, ok = true) => { const out = { m, res, ok, fails: [], fx: [], opened: [], boardFrom: [] }; c.emit('result', out); return out; };

test('levels from lessons: one lesson, a second one, practice, the same one better', () => {
  const L = K.levelFromLessons;
  assert.equal(L('viiva', {}), 0); assert.equal(L('viiva', { 'p1-vaaka': { best: 60, n: 1, d: 0 } }), 1);
  assert.equal(L('viiva', { 'p1-vaaka': { best: 60, n: 1, d: 0 }, 't-pysty': { best: 55, n: 1, d: 0 } }), 2);
  assert.equal(L('viiva', { 'p1-vaaka': { best: 65, n: 2, d: 0 } }), 1); assert.equal(L('viiva', { 'p1-vaaka': { best: 72, n: 2, d: 0 } }), 2); assert.equal(L('viiva', { 'p1-vaaka': { best: 55, n: 2, d: 1 } }), 2);
  assert.equal(L('fade', { 'p1-vaaka': { best: 99, n: 9, d: 9 } }), 0); assert.equal(L('outline', { 'p2-throwup': { best: 90, n: 1, d: 0, s: ['taytto'] } }), 0);
});
test('every skill has a way up: lessons that exist, techniques that point back to it', () => {
  for (const s of K.SKILLS) {
    assert.ok(s.learn.some((id) => BY_ID[id]), `${s.id} learn`); assert.ok(s.drill.some((id) => BY_ID[id]), `${s.id} drill`); assert.ok(s.tech.length || s.crit, `${s.id} wall`);
    for (const id of [...s.learn, ...s.drill]) assert.ok(K.skillsOfLesson(id).includes(s.id), `${id} teaches ${s.id}`);
    for (const t of s.tech) assert.equal(K.TECH[t]?.skill, s.id, t);
  }
  for (const id of 'outline fade d3 highlight tilt mask stencil roller brush special chrome neon candy caps3 drips clean feature layers letters'.split(' ')) assert.ok(K.TECH[id]?.miss && K.TECH[id].name, id);
});
test('the wall: what a verdict proves and what is missing', () => {
  assert.deepEqual(K.wallProof(null), { tech: [], skills: [] }); assert.deepEqual(K.wallProof({ total: 8 }).skills, []);
  const v = verdict({ fade: true, outline: false, chrome: true }, [{ id: 'sommittelu', score: 7.6 }, { id: 'pinta', score: 7.4 }]);
  assert.deepEqual(K.wallProof(v).tech.sort(), ['chrome', 'fade']); assert.deepEqual(K.wallProof(v).skills.sort(), ['erikois', 'fade', 'sommittelu']);
  assert.deepEqual(K.missingTech(['fade', 'outline', 'neon'], v), ['outline']); // neon was not measured: it never fails anyone
  assert.deepEqual(K.missingTech(['outline'], { total: 3 }), []); assert.deepEqual(K.missingTech('outline', null), []); assert.deepEqual(K.missingTech(['jotain'], v), []);
});
test('prove as a rule of a mission: in the brief and after the verdict', () => {
  const m = { id: 'zz-p', type: 'jury', title: 'P', chapter: 1, params: { prove: ['fade', 'outline'] } };
  assert.deepEqual(M.describeChecks(m), ['Raati haluaa nähdä: häivytys, outline']); assert.deepEqual(M.describeChecks({ ...m, params: { prove: ['tuntematon'] } }), []); assert.deepEqual(M.describeChecks({ ...m, params: {} }), []);
});
test('evidence: lessons raise to 2, only a wall gives 3, and the stamps know where they came from', () => {
  const c = S.newCareer(0, 'TESTI'); assert.deepEqual(T.bookOf(c).les, {});
  assert.deepEqual(T.addLesson(c, 'p1-hayvytys', 45, src), []); assert.equal(c.skill('fade'), 0);
  T.addLesson(c, 'p1-hayvytys', 60, { ...src, title: 'Häivytys' }); assert.equal(c.skill('fade'), 1); assert.equal(T.bookOf(c).st.fade[1].title, 'Häivytys');
  let w = T.addWall(c, verdict({ fade: true }), { ...src, title: 'Seinä' }); assert.equal(c.skill('fade'), 1); assert.deepEqual(w.pencil, ['fade']); assert.equal(T.bookOf(c).seen.fade.title, 'Seinä');
  T.addLesson(c, 'p3-fade', 70, src); assert.equal(c.skill('fade'), 2); w = T.addWall(c, verdict({ fade: true }), { ...src, title: 'Toinen seinä' }); assert.equal(c.skill('fade'), 3); assert.deepEqual(w.up, ['fade']);
  assert.equal(T.bookOf(c).st.fade[3].title, 'Toinen seinä'); assert.deepEqual(T.bookOf(c).ch[1].filter((x) => x.s === 'fade').map((x) => x.n), [1, 2, 3]);
  c.setSkill('viiva', 2); assert.ok(T.bookOf(c).st.viiva[1] && T.bookOf(c).st.viiva[2]);
});
test('results of missions: exam, mentor, helper, drill and a wall', () => {
  const c = S.newCareer(0, 'TESTI');
  result(c, { id: 'e', type: 'exam', title: 'Tentti', chapter: 1, params: { lesson: 'p1-vaaka' } }, { score: 7.1 }); assert.equal(c.skill('viiva'), 1); assert.equal(T.bookOf(c).st.viiva[1].how, 'tentti');
  result(c, { id: 'e', type: 'exam', title: 'Tentti', chapter: 1, params: { lesson: 'p1-vaaka' } }, { score: 4 }, false); assert.equal(T.bookOf(c).les['p1-vaaka'].n, 1);
  result(c, { id: 'a', type: 'apurina', title: 'Yhteinen', chapter: 2, params: { lesson: 'p2-throwup' } }, { score: 8, extra: { lesson: { id: 'p2-throwup', total: 80, mine: ['Fill', 'Pudotusvarjo'] } } }); assert.equal(c.skill('taytto'), 1); assert.equal(c.skill('outline'), 0);
  app.emit({ drillDone: { id: 't-vaaka', total: 66 } }); assert.equal(c.skill('viiva'), 2);
  const out = result(c, { id: 'j', type: 'jury', title: 'Seinä', chapter: 2, params: { prove: ['clean'] } }, { score: 6, verdict: verdict({ clean: true }) }); assert.equal(c.skill('viiva'), 3); assert.ok(out.fx.some((f) => f.kind === 'skill' && f.id === 'viiva' && f.delta === 3)); assert.deepEqual(out.taidot.up, ['viiva']);
  result(c, { id: 'j2', type: 'jury', title: 'Seinä 2', chapter: 2, params: {} }, { score: 3, verdict: { total: 3, criteria: [], parts: { vari: [{ k: 'mud', s: 2, w: 1.5 }] } } }, false); assert.equal(T.practiceList(c)[0]?.why, 'Värit meni mudaksi'); assert.ok(T.practiceList(c).length <= 3);
  const id = T.practiceList(c)[0].id; T.addLesson(c, id, 70, src); assert.ok(!T.practiceList(c).some((x) => x.id === id));
  app.emit({ practice: 'p1-valumat' }); assert.equal(T.practiceList(c)[0].id, 'p1-valumat');
});
test('an old save gets its levels, a new career starts empty, a reload in the middle costs nothing', () => {
  save('lessons', 1, { 'p1-hayvytys': { stars: 2, best: 74, at: Date.now() - 1000, hist: [40, 74] }, 'p3-fade': { stars: 1, best: 55, at: Date.now() - 1000, hist: [55] }, 'p1-teippi': { stars: 0, best: 30, at: 1, hist: [30] } });
  const c = S.newCareer(1, 'UUSI'); assert.equal(c.skill('fade'), 0); // the profile's old stars are not the new writer's
  c.setMs('c1-04', { st: 'done', done: 1, best: 8, at: 5 }); delete c.d.taidot; c.save(); let o = S.loadCareer(1); assert.equal(o.skill('fade'), 2); assert.equal(o.skill('valine'), 0); assert.equal(T.bookOf(o).st.fade[1].how, 'ennen'); assert.deepEqual(T.bookOf(o).ch, {});
  const exam = M.MISSIONS.find((m) => m.type === 'exam' && o.isDone(m.id)); if (exam) assert.ok(K.skillsOfLesson(exam.params.lesson).every((s) => o.skill(s) >= 1));
  save('lessons', 1, { 'p1-teippi': { stars: 2, best: 80, at: Date.now() + 5000, hist: [80] } }); o.save(); o = S.loadCareer(1); assert.equal(o.skill('valine'), 1); // painted while the career was closed
  M.registerMissions([{ id: 'zz-r', type: 'mentori', chapter: 1, title: 'R', params: { lesson: 'p1-vaaka' }, reward: { rep: 5 } }]);
  const money = o.money, rep = o.rep; o.setMs('zz-r', { st: 'running', tries: 1 }); o.save(); o = S.loadCareer(1); assert.equal(o.ms('zz-r').st, 'open'); assert.equal(M.recoverInterrupted(o, null), 0); assert.equal(o.money, money); assert.equal(o.rep, rep); delete mem['sprayer6500:lessons'];
});
test('helpers of the learning missions', () => {
  assert.equal(O.bar100(6), 60); assert.equal(O.bar100(6.5), 65); assert.equal(O.bar100(65), 65); assert.equal(O.bar100(undefined), 60);
  assert.equal(O.lessonOf({ lesson: 'p1-vaaka', lesson2: 'ei-ole' }), 'p1-vaaka'); assert.equal(O.lessonOf({ lesson: 'p1-vaaka', lesson2: 't-vaaka' }), 't-vaaka'); assert.deepEqual(O.lessonsOf({ lessons: ['t-vaaka', 'ei-ole', 't-pysty'] }), ['t-vaaka', 't-pysty']); assert.deepEqual(O.lessonsOf({ lesson: 't-fill' }), ['t-fill']);
  assert.deepEqual(O.splitPhases(['Luonnos', 'Fill', 'Outline', 'Varjo']), { mine: [1, 3], theirs: [0, 2] }); assert.equal(O.splitPhases(['Fill', 'Outline']), null); assert.deepEqual(O.splitPhases(['Fill', 'Outline'], [1]), { mine: [1], theirs: [0] }); assert.deepEqual(O.splitPhases(['a', 'b', 'c'], [0, 1, 2]), { mine: [1, 2], theirs: [0] });
  const w = O.weakest({ 0: { score: 40, rows: [{ name: 'Peitto', s: 0.9, w: 1, msg: 'hyvä' }, { name: 'Valumat', s: 0.2, w: 1, msg: '4 valumaa – liikaa' }] } }, [{ title: 'Fill', checks: [{ type: 'cover' }, { type: 'drips' }] }]); assert.equal(w.length, 1); assert.equal(w[0].kind, 'drips'); assert.equal(w[0].what, '4 valumaa');
  assert.deepEqual(O.skillOf({ skill: { fade: 3, viiva: 1 } }), { fade: 2, viiva: 1 }); assert.deepEqual(O.skillOf({}), {});
  const m = { type: 'mentori', fee: 10, reward: { money: 40, rep: 10 } }; O.soften(m); assert.equal(m.fee, 0); assert.deepEqual(m.penalty, { money: 0, rep: 0 }); const h = { type: 'harjoitus' }; O.soften(h); assert.equal(h.repeat, true);
  for (const id of Object.keys(BY_ID)) for (const s of K.skillsOfLesson(id)) assert.ok(K.SKILL_BY_ID[s]);
});
