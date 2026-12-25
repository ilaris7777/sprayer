// Chapters 1-3 react to the player: conditions of the last result, lines for every way to fail, choices that come back, shifts, Halla.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
globalThis.document ??= { createElement: () => ({ style: { setProperty() {} }, classList: { add() {} }, append() {}, getContext: () => null, dataset: {} }), querySelector: () => null, querySelectorAll: () => [], body: { append() {} }, addEventListener() {} };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
await import('../js/career/data/index.js');
const S = await import('../js/career/state.js'), { MISSIONS, MISSION_BY_ID } = await import('../js/career/missions.js'), { met, setClock } = await import('../js/career/cond.js');
const { applyEffects } = await import('../js/career/effects.js'), { resolve, linesOf } = await import('../js/career/text.js'), { pickOption } = await import('../js/career/types/valinta.js');
const { howOf, HOWS, LAST_KEYS } = await import('../js/career/lastresult.js');
const fresh = () => S.newCareer(0, 'TESTI');
const M = (id) => MISSION_BY_ID[id], text = (lines) => lines.map((l) => l[1]).join(' ');
const out = (id, res, more = {}) => ({ m: M(id), ok: false, fails: [], use: { ml: 0 }, time: 0, replay: false, res: { score: 0, lines: [], ...res }, ...more });
// a result of the wanted kind for a mission, or null when that kind cannot happen there
function make(m, how) {
  const p = m.params || {}, bar = p.minScore == null ? null : p.minScore > 10 ? p.minScore / 10 : p.minScore, r = (res) => out(m.id, res);
  if (how === 'quit') return r({ unfinished: true, aborted: true });
  if (how === 'time') return ['jury', 'tilaus'].includes(m.type) ? r({ unfinished: true, lines: ['Seinä on tyhjä.'] }) : null;
  if (['jury', 'tilaus', 'exam', 'luonnos'].includes(m.type)) return { close: r({ score: bar - 0.1 }), miss: r({ score: bar * 0.75 }), far: r({ score: bar * 0.3 }), rule: ['jury', 'tilaus'].includes(m.type) ? r({ score: bar + 0.2, ok: true }) : null }[how] || null;
  if (m.type === 'battle') return { close: r({ score: 6, extra: { me: 6, them: 6.3, res: 'lose' } }), miss: r({ score: 5, extra: { me: 5, them: 6.4, res: 'lose' } }), far: r({ score: 3, extra: { me: 3, them: 7, res: 'lose' } }), out: r({ score: 6, extra: { me: 6, them: 5, dq: true } }), draw: r({ score: 6, extra: { me: 6, them: 6, res: 'draw' } }) }[how] || null;
  if (m.type === 'jam') { const of = p.writers.length + 1; return { close: p.place < of - 1 ? r({ score: 5, extra: { place: p.place, of } }) : null, far: r({ score: 3, extra: { place: of - 1, of } }), out: r({ score: 6, extra: { place: 0, of, dq: true } }) }[how] || null; }
  if (m.type === 'turnaus') return { close: r({ score: 5, extra: { reached: p.round - 1 } }), far: r({ score: 3, extra: { reached: 0 } }) }[how] || null;
  return null;
}

test('how a mission ended is one word', () => {
  for (const [id, hows] of Object.entries({ 'c1-13': ['close', 'miss', 'far', 'rule', 'quit', 'time'], 'c1-02': ['close', 'miss', 'far', 'quit'], 'c1-09': ['close', 'miss', 'far', 'out', 'draw', 'quit'], 'c3-10': ['close', 'far', 'out', 'quit'], 'c3-13': ['close', 'far', 'quit'] })) for (const h of hows) assert.equal(howOf(make(M(id), h)), h, `${id} ${h}`);
  assert.equal(howOf(out('c1-05', { ok: true, score: 7 }, { ok: true })), 'pass');
  assert.equal(howOf(out('c1-05', { unfinished: true, lines: ['Aika loppui kesken.'] })), 'time'); assert.equal(howOf(out('c1-03', { unfinished: true, lines: ['Lähdit tentistä kesken.'] })), 'quit');
});
test('conditions of the last result, losses and first tries', () => {
  const c = fresh(); assert.ok(!met({ last: 'pass' }, c));
  c.setMs('c1-05', { tries: 1, best: 6, done: 1 });
  c.emit('result', out('c1-05', { ok: true, score: 6.1, verdict: { criteria: [{ id: 'muoto', score: 7 }, { id: 'tekniikka', score: 4 }, { id: 'vari', score: 6 }] } }, { ok: true, use: { ml: 500 }, time: 120 }));
  assert.ok(met({ last: { how: 'pass', min: 6, under: 7, weak: 'tekniikka', strong: ['muoto'], first: true, fresh: true, ml: 400, spare: 0.5 } }, c)); assert.ok(!met({ last: { min: 6.5 } }, c)); assert.ok(!met({ last: { try: 2 } }, c)); assert.ok(!met({ last: { typo: 1 } }, c));
  assert.ok(met({ firstTry: 'c1-05' }, c)); c.setMs('c1-05', { fails: 2 }); assert.ok(met({ fails: { 'c1-05': 2 } }, c)); assert.ok(!met({ firstTry: 'c1-05' }, c));
  c.emit('result', out('c3-10', { score: 7, ok: true, extra: { place: 0, of: 5 } }, { ok: true })); assert.ok(met({ last: { place: 1, won: true } }, c));
  c.emit('result', out('c2-14', { score: 6, ok: true, extra: { res: 'lose', me: 6, them: 7 } }, { ok: true })); assert.ok(met({ last: { won: false } }, c)); assert.ok(!c.flag('hallaVoitettu'));
  c.emit('result', out('c2-14', { score: 7, ok: true, extra: { res: 'win', me: 7, them: 6 } }, { ok: true })); assert.ok(c.flag('hallaVoitettu'));
});
test('chapters 1-3 have one or two fitting lines for every way to fail', () => {
  for (const m of MISSIONS.filter((x) => /^c[123]-/.test(x.id) && !['tarina', 'keikka', 'valinta', 'kutsu'].includes(x.type))) for (const how of HOWS) for (const weak of ['muoto', 'flow', 'tekniikka', 'vari', 'sommittelu', 'omap', 'pinta']) for (const n of [1, 3]) for (const time of [0, 1e6]) {
    const o = make(m, how); if (!o) continue;
    if (['jury', 'tilaus'].includes(m.type)) o.res.verdict = { criteria: ['muoto', 'flow', 'tekniikka', 'vari', 'sommittelu', 'omap', 'pinta'].map((id) => ({ id, score: id === weak ? 2 : 6 })) };
    const c = fresh(); c.setMs(m.id, { tries: n, fails: ['quit', 'time'].includes(how) ? 0 : n }); o.time = time; c.emit('result', o);
    const k = linesOf(m.lose, c).length; assert.ok(k >= 1 && k <= 2, `${m.id} ${how} (${weak}, ${n}. try): ${k} lines`);
  }
});
test('a player sees 2-4 intro, 1-3 win, 1-2 lose and 4-9 scene lines at once, whatever the career', () => {
  let seed = 13; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, pick = (a) => a[Math.floor(R() * a.length)];
  const ms = MISSIONS.filter((x) => /^c[123]-/.test(x.id)), bad = new Set(), need = (id, set) => { for (const q of M(id).requires?.missions || []) if (!set.has(q)) { set.add(q); need(q, set); } return set; };
  const count = (m, what, lines, c, lo, hi) => { const k = linesOf(lines, c).length; if (k < lo || k > hi) bad.add(`${m.id} ${what}: ${k} lines`); };
  for (const m of ms) for (let i = 0; i < 40; i++) {
    const c = fresh(), done = need(m.id, new Set(ms.filter((x) => x.chapter < m.chapter && !x.optional && !x.repeat).map((x) => x.id)));
    for (const x of ms) if (x.chapter <= m.chapter && x.id !== m.id && R() < 0.4) { done.add(x.id); need(x.id, done); }
    done.delete(m.id); for (const id of done) c.d.missions[id] = { st: 'done', tries: 2, best: 4 + R() * 5, done: 1, fails: R() < 0.35 ? 1 : 0 };
    if (done.has('c2-v1')) c.d.picks['c2-v1'] = pick(['kuva', 'buffaa', 'kiisu']); if (done.has('c3-05')) c.d.picks['c3-05'] = pick(['ei', 'kylla', 'vierekkain']); if (done.has('c3-06')) c.d.crew = pick(['yovuoro', 'savykartta', 'betonikukat']);
    if (R() < 0.4) c.d.flags.hallaVoitettu = true; if (R() < 0.3) c.d.flags.tagiRatkesi = true; for (const k of ['halla', 'raami', 'kiisu', 'sanni']) c.d.rel[k] = Math.floor(R() * 9) - 3;
    Object.assign(c.d, { chapter: m.chapter, money: Math.floor(R() * 40), counters: { siivous: Math.floor(R() * 8), telaus: Math.floor(R() * 5), kanto: Math.floor(R() * 4) } });
    const at = new Date(2026, 9, 4 + Math.floor(R() * 7), Math.floor(R() * 24), 10), replay = R() < 0.25, fails = R() < 0.4 ? 1 : 0; setClock(() => at); c.setMs(m.id, { tries: fails + (replay ? 1 : 0), fails, done: replay ? 1 : 0 });
    const r = resolve(m, c), p = m.params || {};
    if (['tarina', 'keikka', 'valinta'].includes(m.type)) { count(m, 'scene', r.params.scene, c, 4, 9); continue; }
    count(m, 'intro', r.intro, c, 2, 4); c.setMs(m.id, { tries: c.ms(m.id).tries + 1, done: replay ? 2 : 1 });
    const place = Math.floor(R() * (p.place || 1)), won = R() < 0.5, res = { ok: true, score: 5.5 + R() * 4, extra: { place, res: won ? 'win' : 'lose', champion: won, reached: won ? 3 : 2 }, verdict: { criteria: [{ id: pick(['muoto', 'flow', 'tekniikka', 'vari', 'omap']), score: 4 }, { id: 'pinta', score: 6 }] } };
    c.emit('result', out(m.id, res, { ok: true, replay, use: { ml: 600 + R() * 2200 }, time: R() * (m.constraints?.timeMin || 10) * 60 })); count(m, 'win', r.win, c, 1, 3);
  }
  setClock(null); assert.deepEqual([...bad], []);
});
test('a choice is heard again', () => {
  const said = (pick, id, key = 'intro') => { const c = fresh(); Object.assign(c.d.picks, pick); return text(linesOf(resolve(M(id), c)[key], c)) + resolve(M(id), c).brief; };
  for (const id of ['c2-04', 'c2-06', 'c2-08', 'c3-01']) assert.equal(new Set(['kuva', 'buffaa', 'kiisu'].map((o) => said({ 'c2-v1': o }, id))).size, 3, id);
  for (const id of ['c3-06', 'c3-09', 'c3-10', 'c3-15']) assert.equal(new Set(['ei', 'kylla', 'vierekkain'].map((o) => said({ 'c3-05': o }, id))).size, 3, id);
  for (const id of ['c3-10', 'c3-14', 'c3-finale']) assert.equal(new Set(['yovuoro', 'savykartta', 'betonikukat'].map((crew) => { const c = fresh(); c.d.crew = crew; return text(linesOf(M(id).intro, c)); })).size, 3, id);
});
test('shifts tell something new every time and are counted', () => {
  for (const [id, key, n] of [['c1-06', 'siivous', 6], ['c2-05', 'telaus', 3], ['c3-11', 'kanto', 2]]) {
    const c = fresh(), seen = new Set(), rel = c.rel('halla'); setClock(() => new Date(2026, 9, 5, 12));
    for (let i = 0; i <= n; i++) { seen.add(text(linesOf(resolve(M(id), c).params.scene, c))); applyEffects(c, M(id).reward.each); }
    assert.equal(seen.size, n + 1, id); assert.equal(c.count(key), n + 1); if (key === 'telaus') assert.equal(c.rel('halla'), rel + 1); setClock(null);
  }
});
test('Halla can be reached by everyone, and the third answer has to be earned', () => {
  const run = (first) => { const c = fresh(); pickOption(c, M('c2-v1'), first); applyEffects(c, { rel: M('c2-08').reward.rel }); return c; };
  const no = run('kuva'); assert.equal(pickOption(no, M('c3-05'), 'vierekkain'), null); assert.ok(pickOption(no, M('c3-05'), 'ei')); assert.ok(no.rel('halla') >= 0);
  assert.ok(pickOption(run('buffaa'), M('c3-05'), 'vierekkain'));
});
test('the ids and words inside the conditions exist (all missions)', () => {
  const bad = [], ids = (v) => (Array.isArray(v) ? v : typeof v === 'object' ? Object.keys(v) : [v]);
  const walk = (w, id) => { if (!w || typeof w !== 'object') return; if (Array.isArray(w)) return w.forEach((x) => walk(x, id)); for (const [k, v] of Object.entries(w)) {
    if (['not', 'any', 'all'].includes(k)) walk(v, id);
    if (['done', 'notDone', 'score', 'fails', 'firstTry', 'picked'].includes(k)) for (const x of ids(v)) if (!MISSION_BY_ID[x]) bad.push(`${id}: ${k} ${x}`);
    if (k === 'picked') for (const [q, o] of Object.entries(v)) for (const x of [o].flat()) if (Array.isArray(MISSION_BY_ID[q]?.params?.options) && !MISSION_BY_ID[q].params.options.some((y) => y.id === x)) bad.push(`${id}: no option ${x} in ${q}`);
    if (k === 'last') { const q = typeof v === 'string' || Array.isArray(v) ? { how: v } : v; for (const x of Object.keys(q)) if (!LAST_KEYS.includes(x)) bad.push(`${id}: last.${x}`); for (const h of [q.how || []].flat()) if (!HOWS.includes(h)) bad.push(`${id}: last ${h}`); }
  } };
  for (const m of MISSIONS) for (const o of [m, ...(m.variants || [])]) { walk(o.when, m.id); for (const l of [o.intro, o.win, o.lose, o.scene, o.params?.scene].flat()) if (Array.isArray(l)) walk(l[2], m.id); }
  assert.deepEqual(bad, []);
});
