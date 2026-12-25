// Secrets of maalit.js: paints and caps, judges, the world and second careers, with made-up events around the real career.
// Run: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } };
globalThis.document ??= { getElementById: () => null, querySelector: () => null, addEventListener() {}, createElement: () => ({ style: {}, classList: { add() {}, toggle() {}, remove() {} }, append() {}, setAttribute() {}, addEventListener() {}, getContext: () => null }), body: { append() {}, classList: { add() {}, remove() {}, toggle() {} } } };
globalThis.window ??= globalThis;
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });

const D = await import('../js/secrets/detect.js');
const { layoutWord } = await import('../js/lessons/font.js');
const { COLOR_BY_ID } = await import('../js/data/palette.js');
const { hexToRgb } = await import('../js/shared/color.js');
const cond = await import('../js/career/cond.js');

// ---------- made-up walls: a 0.5 cm grid like sampleGrid() gives, painted with round lines ----------
const rng = (seed) => { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const wall = (w = 400, h = 200, cm = 0.5) => { const gw = Math.round(w / cm), gh = Math.round(h / cm); return { gw, gh, cm, a: new Float32Array(gw * gh), rgb: new Uint8Array(gw * gh * 3), hot: new Uint8Array(gw * gh) }; };
const rgbOf = (id) => hexToRgb(COLOR_BY_ID[id].hex);
function paint(G, pts, thick, color = 'g0') {
  const r = thick / 2 / G.cm, c = rgbOf(color);
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1].map((v) => v / G.cm), [bx, by] = pts[k].map((v) => v / G.cm), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / Math.max(0.5, r * 0.4)));
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
      for (let v = Math.max(0, Math.floor(y - r)); v <= Math.min(G.gh - 1, Math.ceil(y + r)); v++) for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(G.gw - 1, Math.ceil(x + r)); u++) {
        if (Math.hypot(u + 0.5 - x, v + 0.5 - y) > r + 0.3) continue;
        const q = v * G.gw + u; G.a[q] = 1; G.rgb.set(c, q * 3);
      }
    }
  }
}
// a word by an unsteady hand: every letter has its own size, height, tilt and bend
function hand(word, seed, { x = 40, y = 60, h = 60, wobble = 0.6, slant = 0, gap = 2.2 } = {}) {
  const R = rng(seed), out = []; let cx = x;
  for (const ch of word) {
    const kx = 1 + (R() - 0.5) * 0.5 * wobble, ky = 1 + (R() - 0.5) * 0.3 * wobble, dy = (R() - 0.5) * 0.16 * h * wobble, rot = (R() - 0.5) * 0.2 * wobble, f = [R() * 6, R() * 6, 0.04 * wobble * h * R(), 0.04 * wobble * h * R()];
    const L = layoutWord(ch, { h, gap: 0 }), w = Math.max(0, ...L.strokes.flat().map((p) => p[0]));
    for (const s of L.strokes) {
      const pts = [s[0]]; for (let k = 1; k < s.length; k++) { const n = Math.max(1, Math.round(Math.hypot(s[k][0] - s[k - 1][0], s[k][1] - s[k - 1][1]) / 1.5)); for (let i = 1; i <= n; i++) pts.push([s[k - 1][0] + (s[k][0] - s[k - 1][0]) * i / n, s[k - 1][1] + (s[k][1] - s[k - 1][1]) * i / n]); }
      out.push(pts.map(([u, v]) => { const X = u * kx + Math.sin(v / h * 5 + f[0]) * f[2] - w / 2, Y = v * ky + Math.sin(u / h * 5 + f[1]) * f[3] - h / 2, c = Math.cos(rot), q = Math.sin(rot), yy = h / 2 + X * q + Y * c; return [cx + w / 2 + X * c - Y * q + (h - yy) * slant, y + yy + dy]; }));
    }
    cx += w * kx + gap * h / 10 * (1 + (R() - 0.5) * 0.6 * wobble);
  }
  return out;
}
const written = (word, seed, thick = 4, opts = {}) => { const G = wall(Math.max(300, word.length * 60 + 80), 180); for (const l of hand(word, seed, opts)) paint(G, l, thick, opts.color); return G; };
// strokes as the log keeps them: a point at least every centimetre, at hand speed
const stroke = (pts, { color = 'g0', t0 = 0, speed = 60, kind = 'spray' } = {}) => {
  const out = [[...pts[0], t0, 12]];
  for (let k = 1; k < pts.length; k++) { const [a, b] = [pts[k - 1], pts[k]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d)), t = out[out.length - 1][2]; for (let i = 1; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, t + d * i / n / speed, 12]); }
  return { kind, color, cap: 'universal', pts: out };
};
const curve = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const ring = (r, wob = 0, open = 0, R = rng(3)) => { const ph = R() * 6; return curve(90, (u) => { const a = u * (Math.PI * 2 - open), q = r * (1 + wob * Math.sin(a * 3 + ph)); return [200 + Math.cos(a) * q, 100 + Math.sin(a) * q]; }); };


await import('../js/career/data/index.js');
const T = await import('../js/secrets/tarinat.js'), REG = await import('../js/secrets/registry.js'), ST = await import('../js/career/state.js'), META = await import('../js/career/meta.js');
const MM = await import('../js/secrets/maalit.js'), V = await import('../js/secrets/maalit-varit.js'), TL = await import('../js/secrets/maalit-tyokalut.js'), MT = await import('../js/secrets/maalit-tunnista.js');
const { PALETTE } = await import('../js/data/palette.js'), { CAPS, CAP_BY_ID } = await import('../js/data/caps.js'), { PAINTS } = await import('../js/data/paints.js'), { SHOP_TABS } = await import('../js/career/shop.js');
const { MISSION_BY_ID } = await import('../js/career/missions.js'), { NPCS } = await import('../js/career/world.js');
const hub = { runner: { active: null } }, app = { list: [], on(f) { this.list.push(f); }, emit(w) { for (const f of this.list) f(w); }, toast() {}, eng: { W: 800, H: 400, ppc: 2 }, slog: { active: [] }, settings: { wall: 'buff' } };
REG.initSecrets(app); D.init(app, hub); MM.init(app, hub, {});
const told = []; REG.setSecretToast((s, c, out) => told.push({ id: s.id, out }));
const mission = (id, over = {}) => Object.assign(Object.create(MISSION_BY_ID[id] || null), { id }, over);
const TUE = () => new Date(2026, 2, 10, 14, 0); // an ordinary Tuesday afternoon
const begin = (tag = 'TESTI', at = TUE) => { cond.setClock(at); const c = ST.newCareer(0, tag); told.length = 0; return c; };
// one job from the start to the result, through the same events as in the game
function play(c, { m = mission('c1-05'), ok = true, strokes = null, G = null, rect = null, wallId = 'buff', time = 100, first = 5, cans = [], res = {}, chapterTo } = {}) {
  hub.runner.active = { m, elapsed: 0 }; app.emit({ career: 'start', id: m.id }); hub.runner.active.elapsed = first;
  if (strokes) { for (const invId of cans.length ? cans : [null]) app.emit({ stroke: { invId } }); app.emit({ juryVerdict: {} }); app.lastMeasure = { kind: m.type, mission: m.id, strokes, rect, wall: { w: 400, h: 200, id: wallId }, grid: G || wall(20, 10) }; }
  hub.runner.active = null; const ms = c.ms(m.id);
  c.setMs(m.id, ok ? { st: 'done', done: (ms.done || 0) + 1 } : { st: 'failed', fails: (ms.fails || 0) + 1 }); c.d.stats[ok ? 'done' : 'failed']++;
  if (chapterTo) c.d.chapter = chapterTo;
  c.emit('result', { m, res: { score: ok ? 6 : 2, ok, ...res }, ok, fails: [], use: { ml: 10, emptied: 0, worn: [] }, money: 0, rep: 0, items: [], unlocked: [], fx: [], time, chapterTo });
}
const has = (c, id) => !!c.d.secrets[id];
const many = (n, over = {}) => Array.from({ length: n }, (_, k) => stroke(curve(24, (u) => [60 + k * 40 + u * 60, 80 + Math.sin(u * 7 + k) * 30]), over)); // ordinary strokes in the middle
const at = (x, y, over) => stroke(curve(12, (u) => [x + u * 40, y + Math.sin(u * 8) * 6]), over);
const word = (w, seed = 3) => { const pts = hand(w, seed, { x: 20, y: 60, h: 60, wobble: 0.3 }), G = wall(600, 200); for (const p of pts) paint(G, p, 5); return { G, strokes: pts.map((p, k) => stroke(p, { t0: k * 2 })) }; };


const greyJob = (over = {}) => ({ strokes: [...many(3, { color: 'g0' }), ...many(3, { color: 'g4' })], ...over });
const ids = (c) => Object.keys(c.d.secrets);
const empty = (c, colours) => { const cans = colours.map((id) => c.addCan(id, 'matte', 1)[0]); return { cans, go: () => { for (const k of cans) k.ml = 0; } }; };
// a job that empties these colours: the cans are sprayed and gone before the result
function drain(c, colours) {
  const { cans } = empty(c, colours), m = mission('c1-05');
  hub.runner.active = { m, elapsed: 5 }; app.emit({ career: 'start', id: m.id }); for (const k of cans) app.emit({ stroke: { invId: k.id, colorId: k.colorId } });
  for (const k of cans) k.ml = 0; c.dropEmpty(); app.emit({ juryVerdict: {} }); app.lastMeasure = { kind: 'piece', mission: m.id, strokes: many(3), rect: null, wall: { w: 400, h: 200, id: 'buff' }, grid: wall(20, 10) };
  hub.runner.active = null; c.emit('result', { m, res: { score: 6, ok: true }, ok: true, fails: [], use: { ml: 10 }, money: 0, rep: 0, items: [], unlocked: [], fx: [], time: 90 });
}

test('secret paints and caps resolve everywhere and are listed nowhere', () => {
  assert.equal(PALETTE.length, 64); assert.ok(!PALETTE.some((c) => c.id.startsWith('ss-'))); assert.ok(!Object.keys(COLOR_BY_ID).some((k) => k.startsWith('ss-')));
  assert.equal(new Set(V.SECRET_COLORS.map((c) => c.id)).size, V.SECRET_COLORS.length);
  for (const c of V.SECRET_COLORS) { assert.equal(COLOR_BY_ID[c.id], c); assert.ok(PAINTS[c.type], c.type); assert.match(c.hex, /^#[0-9a-f]{6}$/); assert.ok(V.SECRET_CAN_PRICE[c.type] > 0); }
  for (const c of V.SECRET_CAPS) { assert.equal(CAP_BY_ID[c.id], c); assert.ok(!CAPS.includes(c)); }
  assert.ok(!Object.keys(PAINTS).includes('sakka'));
  assert.equal(V.auroraRgb(0).join(), V.auroraRgb(17 * 8).join(), 'the shades come round'); assert.notEqual(V.auroraRgb(0).join(), V.auroraRgb(20).join());
});
test('Pohjasakka depends on what was emptied', () => {
  META.resetMetaForTests(); let c = begin();
  for (let k = 0; k < 9; k++) drain(c, ['c110']); assert.ok(!has(c, 'pohjasakka')); drain(c, ['c126']); assert.ok(has(c, 'pohjasakka'));
  const red = c.d.inv.cans.find((k) => k.colorId.startsWith('ss-ps-')); assert.equal(red.line, 'sakka'); assert.match(REG.textOf(REG.SECRET_BY_ID.pohjasakka, c), /yhteen: sininen ja punainen\. /);
  const n = c.canGroups().filter((g) => g.line === 'sakka').length; for (let k = 0; k < 4; k++) drain(c, ['c138', 'c138']); c.setChapter(2);
  const all = c.d.inv.cans.filter((k) => k.line === 'sakka').map((k) => k.colorId); assert.equal(n, 1); assert.equal(all.length, 2); assert.notEqual(all[0], all[1], 'green cans make another mix');
  c = begin(); for (let k = 0; k < 10; k++) drain(c, ['g0']); assert.equal(V.sakkaOf(['#0c0c0d']), c.d.inv.cans.find((k) => k.line === 'sakka').colorId);
});
test('grey works, dust, dregs, the aurora, worn caps and one hand', () => {
  META.resetMetaForTests(); let c = begin();
  for (let k = 0; k < 3; k++) play(c, greyJob()); play(c, { strokes: many(3, { color: 'c110' }) }); for (let k = 0; k < 3; k++) play(c, greyJob()); play(c, { strokes: many(3) }); assert.ok(!has(c, 'betoniharmaa'), 'one black colour is not a grey work');
  for (let k = 0; k < 4; k++) play(c, greyJob()); assert.ok(has(c, 'betoniharmaa')); assert.equal(c.cansOf('ss-betoni', 'betoni').length, 2);
  const far = (d) => many(6).map((s) => ({ ...s, pts: s.pts.map((p) => [p[0], p[1], p[2], d]) }));
  c = begin(); play(c, { strokes: far(30) }); play(c, { strokes: far(50), ok: false }); assert.ok(!has(c, 'liitu')); play(c, { strokes: far(45) }); assert.ok(has(c, 'liitu')); assert.equal(c.d.inv.cans.filter((k) => k.line === 'liitu').length, 4);
  c = begin(); c.addCan('c102', 'matte', 5, 30); play(c, { strokes: many(3) }); assert.ok(!has(c, 'nimeton')); c.addCan('c106', 'matte', 1, 12); play(c, { strokes: many(3) }); assert.ok(has(c, 'nimeton')); const mine = c.d.inv.cans.at(-1).colorId; assert.equal(mine, V.namelessOf(c.d.created));
  assert.ok(new Set(Array.from({ length: 40 }, (_, k) => V.namelessOf(1700000000000 + k * 86400000))).size > 5, 'another career, another colour');
  c = begin(); play(c, { strokes: [...many(3, { color: 'n3' }), ...many(3, { color: 'n2' })] }); assert.ok(!has(c, 'revontuli')); play(c, { strokes: ['n3', 'n2', 'k1', 'g0'].flatMap((color) => many(2, { color })) }); assert.ok(has(c, 'revontuli'));
  c = begin(); c.d.stats.capsWorn = 9; play(c, {}); assert.ok(!has(c, 'prototyyppi')); c.d.stats.capsWorn = 10; play(c, {}); assert.ok(has(c, 'prototyyppi')); assert.equal(c.capCount('ss-proto'), 2);
  const tag = (cap, wallId) => { const w = word('TESTI'); return { G: w.G, strokes: w.strokes.map((s) => ({ ...s, cap })), wallId }; };
  c = begin(); for (const w of ['buff', 'buff', 'brick', 'wood']) play(c, tag('calli', w)); play(c, tag('skinny', 'blocks')); assert.ok(!has(c, 'sulkacap')); play(c, tag('calli', 'blocks')); assert.ok(has(c, 'sulkacap')); assert.equal(c.capCount('ss-sulka'), 2);
});
test('found tools are offered in their own career and in the free studio, nowhere else', () => {
  META.resetMetaForTests(); hub.visible = true; let c = begin(); TL.sync(); assert.ok(!CAPS.some((x) => x.secret)); assert.ok(!SHOP_TABS.some((t) => t.id === 'tiski'));
  REG.find('prototyyppi', c); REG.find('betoniharmaa', c); TL.sync(); assert.ok(CAPS.some((x) => x.id === 'ss-proto')); assert.ok(SHOP_TABS.some((t) => t.id === 'tiski')); assert.deepEqual(TL.paintsOf(c), ['ss-betoni']);
  const p = c.priceCans('ss-betoni', 'betoni', 1), money = c.money; assert.ok(p > 5 && c.buyCans('ss-betoni', 'betoni', 1)); assert.equal(Math.round((money - c.money) * 100), Math.round(p * 100));
  c.save(); const back = ST.loadCareer(0); assert.equal(back.cansOf('ss-betoni', 'betoni').length, 3); assert.equal(back.capCount('ss-proto'), 2);
  c = ST.newCareer(1, 'TOINEN'); TL.sync(); assert.ok(!CAPS.some((x) => x.secret), 'another career starts without them'); assert.ok(!SHOP_TABS.some((t) => t.id === 'tiski'));
  hub.visible = false; TL.sync(); assert.ok(CAPS.some((x) => x.id === 'ss-proto') && !CAPS.some((x) => x.id === 'ss-sulka')); assert.deepEqual(TL.paintsEver(), ['ss-betoni']); hub.visible = false;
});
test('small measures', () => {
  const hold = (n) => Array.from({ length: n }, (_, k) => ({ kind: 'spray', color: 'g0', cap: 'nyfat', drips: 1, d0: k, pts: [[50 + k * 10, 50, k, 5], [50.4 + k * 10, 50, k + 0.6, 5]] }));
  assert.equal(MT.plannedDrips(hold(7)), 7); assert.equal(MT.plannedDrips(many(4)), 0); assert.equal(MT.totalDrips([...hold(3), { ...many(1)[0], d0: 3 }], 5), 5);
  assert.deepEqual(MT.familyOrder([...many(1, { color: 'c110' }), ...many(1, { color: 'g0' }), at(10, 10, { color: 'c106' }), ...many(1, { color: 'c102' })]), ['Punainen', 'Oranssi', 'Keltainen']);
});
