// The opponents: growth, targets, plans that stay on their half, the theme and the template check. Plain Node, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PaintEngine, StrokeLog, paintNow, wallOf } from '../tools/nodepaint.mjs';

const { WRITERS, WRITER_BY_ID, RANKS7, CHAPTER_BARS, writerAt, targetFor } = await import('../js/rivals/writers.js');
const { planFor, expectAt, handFor, KNOTS } = await import('../js/rivals/plan.js');
const { CURVE, EXP } = await import('../js/rivals/expect.js');
const { careerMatch, rivalFor, jamEdges, grudgeLine, COUNTER } = await import('../js/rivals/career.js');
const { RECIPES } = await import('../js/rivals/recipes.js');
const { SHOUTS } = await import('../js/rivals/shouts.js');
const { judgeHalf, HALF_R } = await import('../js/compete/battle.js');

const H = { x: 0, y: 0, w: 200, h: 200 };
function paint(plan, seed = 3) {
  const eng = new PaintEngine(wallOf('buff', { ppc: 4 }), { seed: 9 }), log = new StrokeLog();
  paintNow(eng, plan.strokes, plan.cans, { settle: 300, log, wobble: plan.wobble, seed });
  return { eng, S: log.active };
}

test('every writer has a rank of seven, a voice and measured styles', () => {
  for (const w of WRITERS) {
    assert.ok(RANKS7[w.rank7], w.id); assert.ok(SHOUTS[w.id]?.start && SHOUTS[w.id].half && SHOUTS[w.id].ahead, `${w.id} shouts`);
    for (const id of new Set([...w.styles, ...(w.learns || []).map((l) => l[1])])) { assert.ok(EXP[w.id]?.[id] > 0, `${w.id} ${id} has no expected score`); assert.equal(CURVE[id]?.length, KNOTS.length + 1, id); }
  }
});
test('the career rival grows, free play stays as it was', () => {
  const h = WRITER_BY_ID.halla; let last = 0;
  for (let c = 1; c <= 7; c++) { const w = writerAt(h, c); assert.ok(w.skill >= last); last = w.skill; }
  assert.ok(writerAt(h, 6).skill >= 0.9 && writerAt(h, 6).styles.includes('s-full') && !writerAt(h, 2).styles.includes('s-full'));
  assert.equal(writerAt(h, 0), h); assert.equal(careerMatch({}), null); assert.deepEqual(rivalFor(null, h), { w: h });
});
test('the target follows the bar and is never out of reach', () => {
  for (const w of WRITERS) for (let c = 1; c <= 7; c++) { const t = targetFor(w, c), [lo, hi] = CHAPTER_BARS[c]; assert.ok(t >= lo + 0.3 - 1e-9 && t <= hi + 0.9 && t <= 8.2, `${w.id} ${c} ${t}`); }
  assert.equal(targetFor(WRITER_BY_ID.halla, 3, { rivalTarget: 5 }), 5);
  const e = jamEdges({ ch: 3 }, ['halla', 'kiisu', 'utu'].map((id) => WRITER_BY_ID[id])); assert.ok(e.halla > e.kiisu && e.halla > e.utu);
});
test('the hand comes near the target within its reach', () => {
  const w = writerAt(WRITER_BY_ID.vorna, 4), t = 6.8, k = handFor(w, 's-block', t);
  assert.ok(k <= w.skill + 0.21 && k >= w.skill - 0.46); assert.ok(Math.abs(expectAt(w, 's-block', k) - t) <= Math.abs(expectAt(w, 's-block', w.skill) - t) + 1e-9);
});
test('Halla looks at the weakest side', () => {
  const match = { ch: 5, params: {}, career: { d: { rivals: { halla: { weak: 'muoto' } } } } }, r = rivalFor(match, WRITER_BY_ID.halla);
  assert.ok(r.want.includes('s-dub')); assert.equal(rivalFor(match, WRITER_BY_ID.vorna).grudge, null);
  assert.ok(grudgeLine(r.grudge, 's-dub').includes(COUNTER.muoto.does)); assert.equal(grudgeLine(r.grudge, 's-fade'), COUNTER.muoto.saw); // she never promises what the plan does not do
});
test('plans stay on their half, Halla leaves ten centimetres at the line', () => {
  for (const w of WRITERS) for (const seed of [1, 2]) {
    const xs = planFor(w, { half: HALF_R, limitS: 600, seed }).strokes.flatMap((s) => s.pts || []).map((p) => p[0]);
    assert.ok(Math.min(...xs) > HALF_R.x - 6 && Math.max(...xs) < 406, `${w.id} ${Math.min(...xs)} ${Math.max(...xs)}`);
    if (w.id === 'halla') assert.ok(Math.min(...xs) >= HALF_R.x + 10, `halla ${Math.min(...xs)}`);
  }
});
test('a missed theme costs up to a point, a painted one nothing', () => {
  const p = planFor({ ...WRITER_BY_ID.vorna, styles: ['s-block'], skill: 0.9 }, { half: H, seed: 1, word: 'MERI' }), { eng, S } = paint(p);
  const plain = judgeHalf(eng, H, S), hit = judgeHalf(eng, H, S, 0, 0, { brief: { word: 'MERI' } }); assert.ok(hit.theme.ok); assert.equal(hit.total, plain.total);
  const cans = [{ colorId: 'c102', capId: 'superfat', line: 'matte' }, { colorId: 'g0', capId: 'skinny', line: 'matte' }], box = [], X = 30, Y = 60;
  for (let y = Y; y <= Y + 80; y += 3) box.push({ can: 0, pts: [[X, y], [X + 140, y]], dist: 20, speed: 35 });
  box.push({ can: 1, pts: [[X, Y], [X + 140, Y], [X + 140, Y + 80], [X, Y + 80], [X, Y]], dist: 8, speed: 30 });
  const b = paint({ strokes: box, cans, wobble: 0.05 }), free = judgeHalf(b.eng, H, b.S), miss = judgeHalf(b.eng, H, b.S, 0, 0, { brief: { word: 'MERI' } });
  assert.ok(!miss.theme.ok && miss.theme.cost > 0 && miss.theme.cost <= 1 && miss.total < free.total && miss.theme.line.includes('MERI'));
});
test('a style battle asks for the ready letters', () => {
  const p = planFor({ ...WRITER_BY_ID.vorna, styles: ['s-block'], skill: 0.9, sign: null }, { half: H, seed: 1, word: 'MERI' }), { eng, S } = paint(p);
  const full = judgeHalf(eng, H, S, 0, 0, { mode: 'style', template: p.template }), off = judgeHalf(eng, H, S, 0, 0, { mode: 'style', template: { ...p.template, y: p.template.y + 70 } });
  assert.ok(full.parts.muoto.find((x) => x.k === 'template').v >= 85); assert.ok(off.total <= 5 && full.total - off.total >= 2, `${full.total} ${off.total}`);
  assert.equal(planFor({ ...WRITER_BY_ID.nappi, styles: ['s-hollow'] }, { half: H, seed: 1 }).template, null);
});
test('tested plans: the writer knows the style, the score is in the band and the plan comes out as tested', () => {
  let n = 0;
  for (const [m, o] of Object.entries(RECIPES)) for (const [id, list] of Object.entries(o)) for (const [style, hand, seed, score] of list) {
    n++; assert.ok(EXP[id]?.[style] > 0 || CURVE[style], `${m} ${id} ${style}`); assert.ok(hand >= 0.15 && hand <= 1 && seed > 0 && score >= 3 && score <= 8.9, `${m} ${id} ${score}`);
  }
  assert.ok(n > 50, `${n} plans`);
  const p = planFor(WRITER_BY_ID.vorna, { half: H, seed: 9, target: 8, recipe: ['s-dub', 0.4, 3131, 6] }); assert.equal(p.styleId, 's-dub'); assert.equal(p.skill, 0.4);
  assert.deepEqual(p.strokes[5].pts, planFor(WRITER_BY_ID.vorna, { half: H, seed: 1, recipe: ['s-dub', 0.4, 3131, 6] }).strokes[5].pts);
});
test('one line is never a single stroke: the jury refuses those as unfinished', () => {
  for (let seed = 1; seed <= 12; seed++) assert.ok(planFor({ ...WRITER_BY_ID.sirkka, styles: ['s-hollow'] }, { half: H, seed }).strokes.filter((s) => s.pts).length >= 2, `seed ${seed}`);
});
test('rematches and tournament rounds always get a tested plan', async () => {
  const { MISSIONS } = await import('../js/career/missions.js'); await import('../js/career/data/index.js');
  const { RIVALS } = await import('../js/career/kaupunki/kilpailijat.js'), { SPOT_BY_ID } = await import('../js/career/world.js'), { STYLE_POOL } = await import('../js/compete/daily.js');
  const C = await import('../js/rivals/career.js');
  for (const [id, r] of Object.entries(RIVALS)) for (const spot of r.spots) for (let ch = r.ch; ch <= 7; ch++) {
    const got = C.rivalFor({ ch, params: {}, m: { id: `uu-${id}`, rivalOf: id, chapter: r.ch } }, WRITER_BY_ID[id], { wall: SPOT_BY_ID[spot].wall }); assert.ok(got.recipe, `${id} ch ${ch} ${spot}`);
  }
  let cups = 0;
  for (const m of MISSIONS.filter((x) => x.type === 'turnaus')) for (let q = 0; q < 6; q++) {
    const match = { ch: m.chapter, params: m.params, m }, field = C.cupField(match), pool = STYLE_POOL.slice(q * 3).concat(STYLE_POOL.slice(0, q * 3)), styles = C.cupStyles(match, field, m.params.walls, pool); cups++;
    assert.equal(new Set(styles).size, 3);
    field.forEach((id, i) => { const k = i > 2 ? 2 : i ? 1 : 0; assert.ok(C.rivalFor(match, WRITER_BY_ID[id], { styles: [styles[k]], edge: C.ROUND_EDGE[k], wall: m.params.walls[k] }).recipe, `${m.id} ${id} ${styles[k]}`); });
  }
  assert.ok(cups >= 24, `${cups}`);
});
