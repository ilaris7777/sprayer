import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Can } from '../js/paint/can.js';
import { PAINTS, CAN_ML } from '../js/data/paints.js';
import { CAPS } from '../js/data/caps.js';
import { mulberry32 } from '../js/shared/random.js';
import { newLayer, fillPolygon, ellipsePts, findIslands, addBridges, encodeLayer, decodeLayer, GRID } from '../js/tools/stencil-grid.js';
import { TileHistory } from '../js/paint/history.js';
import { SURFACES, bakeWall } from '../js/surfaces/index.js';
import { PaintEngine } from '../js/paint/engine.js';

const cap = (id) => CAPS.find((c) => c.id === id);
const hash = (arr) => { let h = 2166136261; for (let i = 0; i < arr.length; i++) h = Math.imul(h ^ arr[i], 16777619); return h >>> 0; };

test('can runs out on Aito and never on Rento', () => {
  const rng = mulberry32(1);
  for (const realism of ['aito', 'rento']) {
    const c = new Can({ colorId: 'x', line: 'gloss', capId: 'superfat' });
    let gas = false;
    for (let t = 0; t < 400 && !gas; t += 1 / 60) gas = c.tick(1 / 60, rng, { paint: PAINTS.gloss, cap: cap('superfat'), realism, spraying: true }).gas;
    if (realism === 'aito') { assert.equal(c.fill, 0); assert.ok(gas); }
    else { assert.equal(c.fill, CAN_ML); assert.ok(!gas); }
  }
});

test('fat cap empties a can in a plausible time (30–150 s)', () => {
  const rng = mulberry32(2), c = new Can({ line: 'gloss', capId: 'nyfat', shake: 1 });
  let t = 0;
  while (c.fill > 0 && t < 600) { c.tick(1 / 60, rng, { paint: PAINTS.gloss, cap: cap('nyfat'), spraying: true }); c.unclog(); t += 1 / 60; }
  assert.ok(t > 30 && t < 150, `t=${t}`);
});

test('stencil ring gets bridges so no island falls out', () => {
  const L = newLayer(40, 40), G = GRID;
  fillPolygon(L, ellipsePts(20 * G, 20 * G, 16 * G, 16 * G), 1);
  fillPolygon(L, ellipsePts(20 * G, 20 * G, 9 * G, 9 * G), 0);
  assert.equal(findIslands(L).length, 1);
  addBridges(L);
  assert.equal(findIslands(L).length, 0);
  const back = decodeLayer(encodeLayer(L));
  assert.deepEqual(back.cut, L.cut);
});

test('tile history restores pixels on undo and redo', () => {
  const W = 300, H = 200, arr = new Uint8ClampedArray(W * H * 4);
  const h = new TileHistory(W, H, [{ arr, bpp: 4 }]);
  h.begin('a', {}); h.touchRect(10, 10, 140, 20);
  for (let x = 10; x <= 140; x++) arr[(15 * W + x) * 4] = 200;
  const before = hash(arr);
  h.undo(() => ({}));
  assert.equal(hash(arr), hash(new Uint8ClampedArray(W * H * 4)));
  h.redo(() => ({}));
  assert.equal(hash(arr), before);
});

test('surfaces are deterministic per seed', () => {
  for (const s of SURFACES) {
    const a = bakeWall(s, 120, 60, 4, 7), b = bakeWall(s, 120, 60, 4, 7);
    assert.equal(hash(a.lit), hash(b.lit), s.id);
  }
});

function paintOnce(seed) {
  const wall = bakeWall(SURFACES[0], 200, 120, 4, 3);
  const eng = new PaintEngine(wall, { seed });
  eng.setContext(PAINTS.gloss, 'aito');
  for (let i = 0; i < 240; i++) {
    const x = 20 + i * 0.5, dt = 1 / 240;
    eng.now += dt;
    eng.sprayTick({ x0: x, y0: 60, x1: x + 0.5, y1: 60, dt, dist: 18, cap: cap('nyfat'), flow: 2, rgb: [230, 40, 60], paint: PAINTS.gloss });
  }
  return eng;
}

test('engine is deterministic and covers the stroke', () => {
  const a = paintOnce(5), b = paintOnce(5);
  assert.equal(hash(a.rgba), hash(b.rgba));
  const W = a.W, alphaAt = (x, y) => a.rgba[(y * W + x) * 4 + 3];
  assert.ok(alphaAt(80, 60) > 200, `centre alpha ${alphaAt(80, 60)}`);
  assert.ok(alphaAt(80, 110) < 40, 'far below stays clean');
});
