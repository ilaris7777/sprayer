// The walls may look different from one version to the next, but what missions and lessons lean on may not move:
// hotspot masks, labels and paint parameters per seed. SUMS holds the checksums from before the 12/2026 repaint.
// A new wall or a deliberate change of layout: run `node tests/seinat.test.mjs --print` and paste its lines here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SURFACE_BY_ID } from '../js/surfaces/index.js';

const SEEDS = [1, 7, 42, 1103, 9003], P = 2, W = 400 * P, H = 200 * P;
const sum = (id, seed) => {
  const g = SURFACE_BY_ID[id].generate(W, H, P, seed), hot = g.hot || new Uint8Array(W * H);
  let h = 2166136261;
  const eat = (v) => { h = Math.imul(h ^ v, 16777619) >>> 0; };
  for (let i = 0; i < hot.length; i++) eat(hot[i]);
  for (const ch of `${g.label || ''}|${JSON.stringify(g.params || {})}`) eat(ch.charCodeAt(0));
  return h.toString(36);
};
const SUMS = {
  buff: '2s48ef 2s48ef 2s48ef 2s48ef 2s48ef',
  underpass: '13jm9o4 640jkz b8l4tb o3clfu w7jg25',
  brick: 'mxquyu w9fzz1 n7tald 1bussk mxquyu',
  blocks: '1c1gf2n 1wnjy7r bwur7r 7peil9 j5s5vp',
  render: '1w715b 1p169mt atx3sl u26hcd 6l1a2h',
  wood: 'amw7w1 1xlozf1 17jyfdm 1ltohf5 13cdwzb',
  shutter: '1tucq08 tgoq2w 1xqvuxf ipp2z3 tgoq2w',
  container: '1dbmd9c 1vm05ne 1tstkra 8p1fmv 16xpx2k',
  wagon: 'emwt4p 174vttr pfdsxk 1ret9bj 1wuxbd9',
  tower: 'lwcuby bda73q fyote4 6khwsc 1er6yc6',
  kaappi: 'ltxk7m tsdl37 1ldpss6 6fraki 16kfnor',
  ratapiha: '173939q 16t77mo sawhra v64egq 1whdfaj',
  yotiili: 'sk01v7 13kojne 1u80igy 18dc035 1qx6kow',
};

if (process.argv.includes('--print')) {
  for (const id of Object.keys(SURFACE_BY_ID)) console.log(`  ${id}: '${SEEDS.map((s) => sum(id, s)).join(' ')}',`);
} else {
  for (const [id, want] of Object.entries(SUMS)) test(`${id}: hotspots, label and params stay put for fixed seeds`, () => {
    assert.equal(SEEDS.map((s) => sum(id, s)).join(' '), want);
  });
  test('bare walls carry no per-pixel static', () => {
    // neighbouring pixels of the fine texture must agree more than white noise would (which gives -0.25 or less here)
    for (const id of ['buff', 'render', 'container']) {
      const g = SURFACE_BY_ID[id].generate(W, H, P, 7), L = (i) => g.albedo[i * 3] + g.albedo[i * 3 + 1] + g.albedo[i * 3 + 2], hp = (i) => L(i) - (L(i - 2) + L(i + 2) + L(i - 2 * W) + L(i + 2 * W)) / 4;
      let v = 0, c = 0; for (let y = 30; y < H - 60; y += 3) for (let x = 30; x < W - 30; x++) { const a = hp(y * W + x); v += a * a; c += a * hp(y * W + x + 1); }
      assert.ok(c / v > 0.15, `${id}: lag-1 correlation ${(c / v).toFixed(2)}`);
    }
  });
}
