import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grade } from '../js/lessons/grade.js';
import { BY_ID } from '../js/lessons/catalog.js';
import { HOT } from '../js/surfaces/kit.js';
import pack from '../js/lessons/packs/taitavat.js';

// ---------- the check for wall features ----------
// a 40 x 20 px wall with a pipe in columns 18..21; painted(x, y) says where paint is
function wallWith(painted) {
  const W = 40, H = 20, hot = new Uint8Array(W * H), rgba = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (x >= 18 && x < 22) hot[y * W + x] = HOT.pipe; if (painted(x, y)) rgba.set([12, 12, 13, 255], (y * W + x) * 4); }
  return { ppc: 1, W, H, rgba, wall: { hot } };
}
const row = (eng, ck, zones = {}) => grade(eng, { L: { region: { x: 0, y: 0, w: 40, h: 20 }, cans: [{ colorId: 'g0' }], checks: [{ type: 'feature', id: 'pipe', ...ck }] }, zones }).rows[0];

test('feature keep: a clean pipe passes, a painted one does not', () => {
  const clean = row(wallWith((x) => x < 18 || x > 21), { mode: 'keep' });
  assert.equal(clean.s, 1); assert.equal(clean.name, 'Putki puhtaana'); assert.equal(clean.msg, 'Putki pysyi puhtaana');
  const dirty = row(wallWith(() => true), { mode: 'keep' });
  assert.equal(dirty.s, 0); assert.match(dirty.msg, /^Putkeen meni maalia \(100 %\)/);
});

test('feature use: paint has to reach the pipe without burying it', () => {
  assert.equal(row(wallWith((x) => x < 18 || x > 21), { mode: 'use' }).s, 1);
  assert.equal(row(wallWith((x) => x < 6), { mode: 'use' }).s, 0); // far away
  const buried = row(wallWith(() => true), { mode: 'use' });
  assert.ok(buried.s < 0.1); assert.match(buried.msg, /^Putki katosi maalin alle/);
  assert.equal(row(wallWith(() => true), { mode: 'use', max: 1 }).s, 1); // the lesson may allow painting over it
});

test('feature: a zone limits the check to a part of a long pipe, and a missing feature costs nothing', () => {
  const m = new Uint8Array(800); let n = 0; for (let i = 0; i < 400; i++) { m[i] = 1; n++; } // the upper half
  const eng = wallWith((x, y) => y >= 10);
  assert.equal(row(eng, { mode: 'keep', zone: 'top' }, { top: { m, n } }).s, 1);
  assert.ok(row(eng, { mode: 'keep' }).s < 0.3);
  assert.equal(row(eng, { id: 'window', mode: 'use' }).s, 1);
});

// ---------- the lessons ----------
const IDS = ['p1-seina', 'p2-betoni', 'p3-pelti', 'p3-tiilisauma', 'p3-varit', 'p3-budjetti', 'p4-yovalo', 'p4-kolmivari', 'p4-kaari', 'p4-osat', 'p4-luonnoksesta', 'p4-kello'];
test('the pack holds its twelve lessons, each with whole texts and zones that exist', () => {
  assert.deepEqual(pack.lessons.map((l) => l.id).sort(), [...IDS].sort());
  for (const id of IDS) {
    const B = BY_ID[id].build({ word: '' }), keys = new Set(Object.keys(B.shapes)), data = new Set(Object.keys(B.data || {}));
    assert.ok(B.phases.length >= 3 && B.phases.length <= 5, id);
    for (const p of B.phases) {
      const at = `${id}: ${p.title}`;
      assert.ok(p.goal.length > 40 && p.steps.length >= 2 && p.tips.length >= 1, at);
      assert.ok(!/—| – |→/.test([p.title, p.goal, ...p.steps, ...p.tips].join(' ')), at);
      for (const [k, c] of p.show.zones || []) assert.ok(keys.has(k) && B.cans[c], `${at}: ${k}`);
      if (typeof p.show.dots === 'string') assert.ok(data.has(p.show.dots), at);
      for (const c of p.checks) for (const k of [c.zone, c.allow, c.base, ...(c.zones || [])]) if (k) assert.ok(keys.has(k), `${at}: ${c.type} ${k}`);
    }
  }
});

test('the one-can throw-up really fits in one can', () => {
  const ml = BY_ID['p3-budjetti'].build({ word: '' }).phases.map((p) => p.checks.find((c) => c.type === 'budget').ml);
  assert.equal(ml.reduce((a, b) => a + b), 400);
});
