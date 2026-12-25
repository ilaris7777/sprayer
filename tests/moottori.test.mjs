// The paint engine's promises: same seed same paint, undo restores every pixel,
// the screen hears about every change, and no speckle's paint is lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PaintEngine } from '../js/paint/engine.js';
import { TileHistory } from '../js/paint/history.js';
import { SURFACE_BY_ID, bakeWall } from '../js/surfaces/index.js';
import { CAPS, CAP_BY_ID } from '../js/data/caps.js';
import { PAINTS } from '../js/data/paints.js';

const ppc = 6, dt = 1 / 240, W = 60 * ppc, H = 50 * ppc;
const walls = {}; const wall = (id) => (walls[id] ||= bakeWall(SURFACE_BY_ID[id], W, H, ppc, 7));
const mk = (id = 'buff', seed = 5) => new PaintEngine(wall(id), { seed });
function spray(eng, x0, y0, x1, y1, { cap = 'nyfat', dist = 12, sp = 30, rgb = [30, 90, 200], kind = 'matte', ...o } = {}) {
  const c = CAP_BY_ID[cap], paint = PAINTS[kind], n = Math.ceil(Math.max(0.01, Math.hypot(x1 - x0, y1 - y0)) / sp / dt);
  eng.setContext(paint, 'aito');
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n; eng.now += dt;
    eng.sprayTick({ x0: (x0 + (x1 - x0) * a) * ppc, y0: (y0 + (y1 - y0) * a) * ppc, x1: (x0 + (x1 - x0) * b) * ppc, y1: (y0 + (y1 - y0) * b) * ppc, dt, dist, cap: c, flow: c.flow, rgb, paint, ...o });
    eng.stepDrips(dt);
  }
}
// a bit of everything: wet runs, spits, a lean, an unshaken can, the wall's edges, candy on chrome, a mask
function busy(eng) {
  for (let y = 20; y < 26; y++) eng.mask.fill(255, y * ppc * W + 30 * ppc, y * ppc * W + 40 * ppc);
  spray(eng, 5, 10, 50, 12, { cap: 'superfat', dist: 5, sp: 9 });
  spray(eng, -2, 1, 61, 49, { cap: 'astrofat', dist: 30, rgb: [220, 60, 40], tilt: 0.6, tiltDir: 2 });
  spray(eng, 20, 22, 45, 22, { kind: 'chrome', rgb: [196, 200, 206], shake: 0.1, spit: 1 });
  eng.now += 30; spray(eng, 20, 22, 45, 22, { kind: 'candy', rgb: [214, 32, 60] });
  for (let i = 0; i < 1200; i++) { eng.now += dt; eng.stepDrips(dt); }
}
const bufs = (e) => ({ rgba: e.rgba, fin: e.fin, ov: e.ov, th: e.th });

test('sama siemen antaa saman jäljen', () => {
  const a = mk('brick'), b = mk('brick'); busy(a); busy(mk('buff', 9)); busy(b);
  assert.ok(a.dripCount > 0);
  for (const k of ['rgba', 'fin', 'ov', 'th']) assert.deepEqual(Buffer.compare(Buffer.from(a[k].buffer), Buffer.from(b[k].buffer)), 0, k);
  assert.deepEqual(a.dripXs, b.dripXs);
});

test('kumoaminen palauttaa joka pikselin ja muutokset merkitään piirrettäviksi', () => {
  const e = mk('shutter'); spray(e, 10, 30, 50, 30); e.takeDirtyRects();
  const before = Object.fromEntries(Object.entries(bufs(e)).map(([k, v]) => [k, v.slice()]));
  e.history = new TileHistory(W, H, [{ arr: e.rgba, bpp: 4 }, { arr: e.fin, bpp: 1 }, { arr: e.ov, bpp: 4 }, { arr: e.th, bpp: 1 }]);
  e.history.begin('x', {}); busy(e);
  const seen = new Uint8Array(W * H);
  for (const r of e.takeDirtyRects()) for (let y = r.y; y < r.y + r.h; y++) seen.fill(1, y * W + r.x, y * W + r.x + r.w);
  let missed = 0, changed = 0;
  for (let i = 0; i < W * H; i++) if (e.th[i] !== before.th[i] || e.rgba[i * 4 + 3] !== before.rgba[i * 4 + 3] || e.rgba[i * 4] !== before.rgba[i * 4]) { changed++; if (!seen[i]) missed++; }
  assert.ok(changed > 10000); assert.equal(missed, 0);
  e.history.undo(() => ({}));
  for (const [k, v] of Object.entries(before)) assert.equal(Buffer.compare(Buffer.from(v.buffer), Buffer.from(bufs(e)[k].buffer)), 0, k);
});

test('ohut sumu ei katoa pyöristykseen', () => {
  // the same paint in one pass or in many light passes covers about as much
  const one = mk(), many = mk(), sum = (e) => { let s = 0; for (let i = 3; i < e.rgba.length; i += 4) s += e.rgba[i]; return s; };
  spray(one, 10, 25, 50, 25, { dist: 30, sp: 60, cap: 'superfat' });
  for (let k = 0; k < 6; k++) spray(many, 10, 25, 50, 25, { dist: 30, sp: 360, cap: 'superfat' });
  const r = sum(many) / sum(one); assert.ok(r > 0.93 && r < 1.07, `suhde ${r.toFixed(3)}`);
});

test('candy kromin päällä pysyy metallina', () => {
  const e = mk(); for (let y = 15; y < 36; y += 2) spray(e, 10, y, 50, y, { kind: 'chrome', rgb: [196, 200, 206], cap: 'superfat', dist: 16, sp: 30 });
  e.now += 60; for (let y = 18; y < 33; y += 2) spray(e, 15, y, 45, y, { kind: 'candy', rgb: [214, 32, 60], dist: 14 });
  let metal = 0, n = 0, r = 0, g = 0; for (let y = 22 * ppc; y < 28 * ppc; y++) for (let x = 20 * ppc; x < 40 * ppc; x++) { const i = y * W + x; n++; if (e.fin[i] === 2) metal++; r += e.rgba[i * 4]; g += e.rgba[i * 4 + 1]; }
  assert.ok(metal / n > 0.95, `metallia ${metal / n}`); assert.ok(r / n > g / n + 40, 'sävy näkyy');
});

test('kallistettu purkki jättää kohouman takapuolen vaaleammaksi', () => {
  const e = mk('shutter'); for (let y = 8; y < 44; y += 3) spray(e, 8, y, 52, y, { cap: 'superfat', dist: 14, sp: 60, tilt: 0.7, tiltDir: Math.PI / 2 });
  const h = e.wall.height, hc = e.wall.params.heightCm; const s = [0, 0], n = [0, 0];
  for (let y = 12 * ppc; y < 40 * ppc; y++) for (let x = 15 * ppc; x < 45 * ppc; x++) { const i = y * W + x, sl = (h[i + 2 * W] - h[i - 2 * W]) * hc * ppc / 4; if (Math.abs(sl) < 0.25) continue; const k = sl > 0 ? 0 : 1; s[k] += e.rgba[i * 4 + 3]; n[k]++; }
  assert.ok(n[0] > 100 && n[1] > 100); assert.ok(s[1] / n[1] < s[0] / n[0] * 0.85);
});

test('jokainen cap maalaa ilman virheellisiä lukuja', () => {
  for (const c of CAPS) for (const dist of [2, 20, 70]) {
    const e = mk('container'); spray(e, 10, 20, 50, 30, { cap: c.id, dist, sp: 40, angle: 0.7, tilt: dist === 20 ? 0.8 : 0, tiltDir: 4 });
    assert.ok(e.th.every((v) => Number.isFinite(v) && v >= 0), c.id); assert.ok(e.rgba.some((v) => v > 0), c.id);
  }
});
