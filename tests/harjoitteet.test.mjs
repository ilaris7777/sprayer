import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grade, sprayedMl } from '../js/lessons/grade.js';
import { StrokeLog } from '../js/judging/strokelog.js';
import { Can } from '../js/paint/can.js';
import { PAINTS, CAN_ML } from '../js/data/paints.js';
import { CAPS } from '../js/data/caps.js';
import { mulberry32 } from '../js/shared/random.js';

// ---------- the paint budget check ----------
// sprays with a real can and writes the same log entries as app.js does; returns the millilitres the can lost
function spray(log, seconds, { color = 'g0', capId = 'nyfat', line = 'matte', speed = 30 } = {}) {
  const cap = CAPS.find((c) => c.id === capId), paint = PAINTS[line], can = new Can({ colorId: color, line, capId, shake: 1 }), rng = mulberry32(3);
  const dt = 1 / 240;
  log.begin({ kind: 'spray', cap: capId, color, fin: paint.finish });
  for (let t = 0; t < seconds; t += dt) { const f = can.tick(dt, rng, { paint, cap, spraying: true }); log.point(t * speed, 0, t, 15, f.flow, f.spit); }
  log.end();
  return CAN_ML - can.fill;
}
const wall = { ppc: 1, W: 20, H: 20, rgba: new Uint8ClampedArray(1600) };
const row = (log, ck, cans = [{ colorId: 'g0' }, { colorId: 'c110' }]) => grade(wall, { L: { region: { x: 0, y: 0, w: 20, h: 20 }, cans, checks: [ck] }, zones: {}, log }).rows[0];

test('budget: the stroke log agrees with what the can lost', () => {
  const log = new StrokeLog(), lost = spray(log, 4) + spray(log, 2.5, { color: 'c110', capId: 'skinny', line: 'gloss' });
  const ml = sprayedMl(log.active);
  assert.ok(Math.abs(ml - lost) < lost * 0.03, `log ${ml.toFixed(1)} ml, can ${lost.toFixed(1)} ml`);
});

test('budget: passes inside the budget and slides to zero at ml * (1 + tol)', () => {
  const log = new StrokeLog(); spray(log, 5);
  const ml = sprayedMl(log.active);
  const ok = row(log.active, { type: 'budget', ml: Math.ceil(ml) });
  assert.equal(ok.s, 1); assert.equal(ok.name, 'Maalibudjetti');
  assert.match(ok.msg, /^Käytit \d+ ml, tavoite \d+ ml$/);
  const half = row(log.active, { type: 'budget', ml: ml / 1.125, tol: 0.25 });
  assert.ok(Math.abs(half.s - 0.5) < 0.01, `half way over: ${half.s}`);
  assert.match(half.msg, /^Käytit \d+ ml, tavoite \d+ ml: /);
  assert.equal(row(log.active, { type: 'budget', ml: ml / 1.3, tol: 0.25 }).s, 0);
});

test('budget: undone strokes, other colours and rollers do not count', () => {
  const log = new StrokeLog(); spray(log, 3); const one = sprayedMl(log.active);
  spray(log, 3, { color: 'c110' });
  assert.ok(Math.abs(sprayedMl(log.active) - 2 * one) < 0.5);
  assert.ok(Math.abs(sprayedMl(log.active, ['c110']) - one) < 0.5);
  assert.equal(row(log.active, { type: 'budget', ml: one * 1.05, color: 1 }).s, 1);
  log.n = 1; // undo takes the last stroke off the wall and off the bill
  assert.ok(Math.abs(sprayedMl(log.active) - one) < 0.01);
  log.begin({ kind: 'roller', cap: 'r18', color: 'g0', fin: 5 }); log.point(0, 0, 0); log.point(90, 0, 4); log.end();
  assert.ok(Math.abs(sprayedMl(log.active) - one) < 0.01);
});

test('budget: the model hand logs no flow, so the cap and the paint give it', () => {
  const log = new StrokeLog();
  log.begin({ kind: 'spray', cap: 'nyfat', color: 'g0', fin: 0 }); log.point(0, 0, 0, 15); log.point(50, 0, 2, 15); log.end();
  assert.ok(Math.abs(sprayedMl(log.active) - 2 * 0.8 * 3.2 * 2) < 1e-6);
  assert.equal(sprayedMl(undefined), 0);
  assert.equal(row([], { type: 'budget', ml: 40 }).s, 0); // an untouched wall does not pass
});

test('layers with even: equal steps pass, one big jump and a flat row do not', () => {
  // five 4 px columns, each with its own grey; zones run from the lightest to the darkest
  const run = (tones) => {
    const eng = { ppc: 1, W: 20, H: 10, rgba: new Uint8ClampedArray(800) }, zones = {};
    for (let i = 0; i < 200; i++) { const v = tones[((i % 20) / 4) | 0]; eng.rgba.set([v, v, v, 255], i * 4); }
    tones.forEach((_, k) => { const m = new Uint8Array(200); let n = 0; for (let i = 0; i < 200; i++) if ((((i % 20) / 4) | 0) === k) { m[i] = 1; n++; } zones[`c${k}`] = { m, n }; });
    return grade(eng, { L: { region: { x: 0, y: 0, w: 20, h: 10 }, cans: [{ colorId: 'g0' }, { colorId: 'g3' }, { colorId: 'g5' }, { colorId: 'g7' }], checks: [{ type: 'layers', zones: ['c0', 'c1', 'c2', 'c3', 'c4'], even: 0.35 }] }, zones }).rows[0];
  };
  assert.equal(run([240, 200, 160, 120, 80]).s, 1);
  assert.ok(run([240, 236, 232, 228, 80]).s < 0.1);
  assert.equal(run([200, 200, 200, 200, 199]).s, 0);
});
