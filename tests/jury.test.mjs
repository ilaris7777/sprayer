import test from 'node:test';
import assert from 'node:assert/strict';
import { StrokeLog } from '../js/judging/strokelog.js';
import { strokeMetrics } from '../js/judging/metrics.js';
import { verdict } from '../js/judging/jury.js';

test('stroke log follows undo and redo', () => {
  const L = new StrokeLog();
  L.begin({ kind: 'spray', cap: 'skinny', color: 'g0' }, 0); L.point(0, 0, 0, 10); L.point(5, 0, 0.2, 10); L.end();
  L.begin({ kind: 'spray', cap: 'skinny', color: 'g0' }, 2); L.end();
  assert.equal(L.active.length, 2);
  L.n = 1; // undo
  assert.equal(L.active.length, 1);
  assert.equal(L.list[0].drips, 2);
  L.begin({ kind: 'roller', cap: 'r18', color: 'c101' }, 2); // new stroke drops the redo branch
  assert.equal(L.list.length, 2); assert.equal(L.active[1].kind, 'roller');
});

test('steady straight strokes read as smooth and consistent', () => {
  const mk = (x) => ({ kind: 'spray', cap: 'skinny', color: 'g0', d0: 0, drips: 0, spit: 0, pts: Array.from({ length: 30 }, (_, i) => [x + i * 0.1, 10 + i, i * 0.04, 10]) });
  const s = strokeMetrics([mk(0), mk(20), mk(40)]);
  assert.ok(s.jitter < 0.03, 'jitter ' + s.jitter);
  assert.ok(s.slantSD != null && s.slantSD < 3, 'slant ' + s.slantSD);
  assert.ok(s.speedCV < 0.1);
});

test('empty wall is refused', () => {
  const v = verdict({ img: { empty: true, areaCm2: 0 }, st: { n: 0 }, surface: {} });
  assert.equal(v.refused, true);
});
