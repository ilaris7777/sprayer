// Hidden places and people (js/secrets/paikat*.js): every trigger with made-up events, and the walls they read.
// Run: node --test tests/paikat.test.mjs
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
const { cracks } = await import('../js/secrets/paikat-apu.js');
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
const { MISSION_BY_ID, missionStatus } = await import('../js/career/missions.js'), { NPCS } = await import('../js/career/world.js');
const hub = { runner: { active: null } }, app = { list: [], on(f) { this.list.push(f); }, emit(w) { for (const f of this.list) f(w); }, toast() {}, eng: { W: 800, H: 400, ppc: 2 }, slog: { active: [] }, settings: { wall: 'buff' } };
REG.initSecrets(app); D.init(app, hub);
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
const P = await import('../js/secrets/paikat.js'), S = await import('../js/secrets/paikat-seudut.js'), A = await import('../js/secrets/paikat-apu.js');
const { SPOT_BY_ID } = await import('../js/career/world.js'), { spotOpen } = await import('../js/career/lanes.js'), { SURFACE_BY_ID } = await import('../js/surfaces/index.js');
const TEXT = await import('../js/career/text.js'), pickType = await import('../js/career/types/valinta.js');
// a map that only knows how to be touched
const taps = {}, map = { hit: (id, fn) => { taps[id] = fn; }, night: () => D.night(22, 5) }; P.init(app, { ...hub, map });
const tap = (id, n) => { let r = false; for (let k = 0; k < n; k++) r = taps[id]?.({ id }); return r; };
const st = (c, id) => missionStatus(MISSION_BY_ID[id], c).st;
const lines = (list, over) => ({ strokes: list.map((p, k) => stroke(p, { t0: k * 4, ...over })) });

test('places: hidden until found, open right after', () => {
  const c = begin(); c.d.chapter = 7;
  for (const id of ['haarala-kellari', 'satama-majakka', 'rata-kaiku', 'rata-sivukaari', 'rata-vaunu', 'keskusta-katto']) { assert.ok(SPOT_BY_ID[id], id); assert.ok(!spotOpen(SPOT_BY_ID[id], c), id); }
  assert.equal(st(c, 'ss-kellari-1'), 'hidden'); REG.find('ss-kellari', c); assert.ok(spotOpen(SPOT_BY_ID['haarala-kellari'], c)); assert.equal(st(c, 'ss-kellari-1'), 'open'); assert.equal(st(c, 'ss-kellari-2'), 'locked');
});
test('kellari: the crack of the school wall, followed to the floor', () => {
  const G = wall(400, 200); for (let y = 100; y < 160; y++) G.hot[y * 2 * G.gw + 300] = 6; // a crack at 150 cm from 100 to 160 cm
  const down = lines([[[150, 130], [152, 196]]]), near = lines([[[220, 130], [221, 196]]]), high = lines([[[150, 110], [151, 160]]]), fill = lines([curve(60, (u) => [60 + u * 260, u % 0.2 < 0.1 ? 120 : 197])]);
  const paja = mission('arvo-1'); let c = begin();
  for (const x of [near, high, fill]) play(c, { m: paja, wallId: 'blocks', G, ...x }); play(c, { m: mission('c1-05'), wallId: 'buff', G, ...down }); assert.ok(!has(c, 'ss-kellari'));
  play(c, { m: paja, wallId: 'blocks', G, ok: false, ...down }); assert.ok(has(c, 'ss-kellari'), 'a lost job counts too');
  // a drill hole has the same id on the grid and is not a crack
  const H = wall(400, 200); for (let v = 0; v < H.gh; v++) for (let u = 0; u < H.gw; u++) if (Math.hypot(u - 300, v - 260) < 8) H.hot[v * H.gw + u] = 6;
  c = begin(); play(c, { m: paja, wallId: 'blocks', G: H, ...down }); assert.ok(!has(c, 'ss-kellari'), 'a drill hole');
  for (const id of ['arvo-1', 'op-1-11', 'oq-4-13', 'lo-5']) { // the school walls that do have one, on the grid the game reads
    const g = SURFACE_BY_ID.blocks.generate(1600, 800, 4, mission(id).params.seed), grid = { gw: 800, gh: 400, cm: 0.5, hot: new Uint8Array(320000) }; for (let k = 0; k < 320000; k++) grid.hot[k] = g.hot[(Math.floor(k / 800) * 2 + 1) * 1600 + (k % 800) * 2 + 1];
    assert.ok(cracks(grid).some(Boolean), `${id} has a crack to follow`);
  }
});
test('majakka: three touches at night, never by day', () => {
  let c = begin(); c.d.chapter = 3; tap('majakka', 6); assert.ok(!has(c, 'ss-majakka')); cond.setClock(() => new Date(2026, 2, 10, 23, 0)); assert.equal(tap('majakka', 2), true); assert.ok(!has(c, 'ss-majakka')); tap('majakka', 1); assert.ok(has(c, 'ss-majakka'));
  assert.equal(tap('majakka', 1), false, 'afterwards the click belongs to the map again');
  c = begin('TESTI', () => new Date(2026, 2, 10, 23, 0)); tap('majakka', 5); assert.ok(!has(c, 'ss-majakka'), 'chapter 1: nobody has a boat yet');
});
test('kaiku: one line from edge to edge of the tunnel', () => {
  const c = begin(), m = mission('c2-02'), go = (x0, x1) => play(c, { m, wallId: 'underpass', ...lines([curve(80, (u) => [x0 + (x1 - x0) * u, 100 + Math.sin(u * 9) * 12])]) });
  go(10, 300); go(60, 395); play(c, { m, wallId: 'underpass', ...lines([[[10, 90], [200, 95]], [[195, 95], [392, 92]]]) }); assert.ok(!has(c, 'ss-kaiku')); go(388, 12); assert.ok(has(c, 'ss-kaiku'), 'either way');
});
test('sivukaari: the Monday job on a Monday', () => {
  const c = begin(); play(c, { m: mission('c2-05') }); assert.ok(!has(c, 'ss-sivukaari')); cond.setClock(() => new Date(2026, 2, 9, 12, 0)); play(c, { m: mission('c1-06') }); assert.ok(!has(c, 'ss-sivukaari')); play(c, { m: mission('c2-05') }); assert.ok(has(c, 'ss-sivukaari'));
});
test('numero: the number after the last post', () => {
  for (const seed of [1208, 4113, 7708, 9105, 8405]) { // the numbers are where the wall really has them
    const g = SURFACE_BY_ID.ratapiha.generate(400, 200, 1, seed), n = S.postNumbers(seed); assert.ok(n.length >= 1 && n.length <= 3, `${seed}: ${n}`);
    const xs = new Set(); for (let y = 25; y < 60; y++) for (let x = 0; x < 400; x++) if (g.hot[y * 400 + x] === 7) xs.add(Math.floor(x / 40)); assert.ok(xs.size >= 1, `${seed} has painted numbers`);
  }
  const c = begin(), m = mission('c2-08'), next = Math.max(...S.postNumbers(1208)) + 1; app.eng.wall = { seed: 1208 };
  play(c, { m, wallId: 'ratapiha', ...word(String(next + 1)) }); play(c, { m, wallId: 'buff', ...word(String(next)) }); assert.ok(!has(c, 'ss-numero')); play(c, { m, wallId: 'ratapiha', ...word(String(next)) }); assert.ok(has(c, 'ss-numero')); assert.match(REG.textOf(REG.SECRET_BY_ID['ss-numero'], c), new RegExp(`numeron ${next}\\.`)); delete app.eng.wall;
});
test('katto and pouta: a small line at the top, and a day in the right order', () => {
  let c = begin(); c.d.chapter = 5; const m = mission('c5-12'), body = curve(20, (u) => [80 + u * 200, 100 + Math.sin(u * 20) * 40]), tag = curve(12, (u) => [300 + u * 40, 12 + Math.sin(u * 8) * 5]), sweep = curve(40, (u) => [u * 390, 10 + (u * 7 % 1) * 180]);
  play(c, { m, wallId: 'render', ...lines([body]) }); play(c, { m, wallId: 'render', ...lines([sweep, sweep, sweep, tag]) }); assert.ok(!has(c, 'ss-katto')); play(c, { m, wallId: 'render', ...lines([body, tag]) }); assert.ok(has(c, 'ss-katto'));
  assert.deepEqual(['c126', 'g4', 'c102', 'g7', 'g0', 'c110'].map(A.family), ['sininen', 'harmaa', 'keltainen', 'valkoinen', 'musta', 'punainen']);
  const k = mission('ss-katto-1'), sky = (...ids) => ({ strokes: ids.map((color, n) => stroke(body, { color, t0: n * 5 })) }); play(c, { m: k, wallId: 'render', ...sky('g4', 'c126', 'c102') }); assert.ok(!has(c, 'ss-pouta')); play(c, { m: k, wallId: 'render', ...sky('g7', 'c126', 'g0', 'g4', 'c102') }); assert.ok(has(c, 'ss-pouta')); assert.equal(st(c, 'ss-pouta-1'), 'open');
});
test('toinen kysymys: another question on another career', async () => {
  META.resetMetaForTests(); const ask = async (c, id) => { pickType.pickOption(c, mission('ss-majakka-1'), id); await new Promise((r) => setTimeout(r, 5)); };
  let c = begin('EKA'); await ask(c, 'valo'); assert.ok(!has(c, 'ss-toinen-kysymys')); await new Promise((r) => setTimeout(r, 5)); c = begin('TOKA'); await ask(c, 'valo'); assert.ok(!has(c, 'ss-toinen-kysymys'), 'the same question'); await new Promise((r) => setTimeout(r, 5)); c = begin('KOLMAS'); await ask(c, 'seina'); assert.ok(has(c, 'ss-toinen-kysymys'));
});

test('kettu: sweeping when nobody has to any more', () => {
  const c = begin(); for (let k = 0; k < 4; k++) play(c, { m: mission('c1-06') }); assert.ok(!has(c, 'ss-kettu'), 'chapter 1'); c.d.chapter = 3; play(c, { m: mission('c1-06') }); assert.ok(!has(c, 'ss-kettu')); play(c, { m: mission('c1-06') }); assert.ok(has(c, 'ss-kettu')); assert.equal(st(c, 'ss-kettu-1'), 'open'); assert.equal(st(c, 'ss-kettu-2'), 'locked');
});
test('osmo: the third job at night, and his jobs only on his shift', () => {
  const NIGHT = () => new Date(2026, 2, 10, 23, 30), wallJob = { strokes: many(4) }; const c = begin(); c.d.chapter = 3; for (let k = 0; k < 4; k++) play(c, wallJob); assert.ok(!has(c, 'ss-osmo')); cond.setClock(NIGHT); play(c, wallJob); play(c, { m: mission('c1-06') }); play(c, { ...wallJob, ok: false }); assert.ok(!has(c, 'ss-osmo')); play(c, wallJob); assert.ok(has(c, 'ss-osmo'));
  assert.equal(st(c, 'ss-osmo-1'), 'open'); cond.setClock(TUE); assert.equal(st(c, 'ss-osmo-1'), 'locked'); assert.match(missionStatus(MISSION_BY_ID['ss-osmo-1'], c).why, /kymmeneltä/);
});
test('telamies: the fourth time with the roller', () => {
  const c = begin(); for (let k = 0; k < 3; k++) play(c, { m: mission('c2-05') }); assert.ok(!has(c, 'ss-telamies')); play(c, { m: mission('c2-05') }); assert.ok(has(c, 'ss-telamies') && !has(c, 'ss-sivukaari'), 'a Tuesday');
});
test('kissa: anything pasted on the door, or the word itself', () => {
  const m = mission('c1-10'), paste = { kind: 'paste', x: 50, y: 50, pts: [[50, 50]] };
  let c = begin(); play(c, { m, wallId: 'shutter', strokes: many(4) }); play(c, { m: mission('c1-05'), strokes: [...many(4), paste] }); assert.ok(!has(c, 'ss-kissa')); play(c, { m, wallId: 'shutter', strokes: [...many(4), paste] }); assert.ok(has(c, 'ss-kissa'));
  c = begin(); play(c, { m, wallId: 'shutter', ...word('KIITOS') }); assert.ok(!has(c, 'ss-kissa')); play(c, { m, wallId: 'shutter', ...word('KISSA') }); assert.ok(has(c, 'ss-kissa'));
});
test('luonnoskirja: a clean loss to Halla, and what follows from the choice', () => {
  const vs = (res, n, extra = {}) => ({ m: mission('c2-14'), ok: res === 'win', strokes: many(n), rect: { x: 0, y: 0, w: 200, h: 200 }, wallId: 'underpass', res: { extra: { rival: 'halla', res, me: 5, them: 7, ...extra } } });
  let c = begin(); c.d.chapter = 3; play(c, vs('win', 6)); play(c, vs('loss', 6, { dq: true })); play(c, vs('loss', 2)); play(c, { ...vs('loss', 6), m: mission('c2-04'), res: { extra: { rival: 'utu', res: 'loss' } } }); assert.ok(!has(c, 'ss-luonnoskirja')); play(c, vs('loss', 6)); assert.ok(has(c, 'ss-luonnoskirja'));
  const k = MISSION_BY_ID['ss-kirja-1'], done = (id) => c.setMs(id, { st: 'done', done: 1 }), hallaThen = c.rel('halla'); assert.equal(st(c, 'ss-kirja-2'), 'hidden'); pickType.pickOption(c, k, 'palauta'); assert.equal(c.rel('halla'), hallaThen + 2); assert.equal(st(c, 'ss-kirja-2'), 'open'); assert.equal(st(c, 'ss-kirja-3'), 'hidden');
  c = begin(); c.d.chapter = 3; REG.find('ss-luonnoskirja', c); pickType.pickOption(c, k, 'pida'); assert.equal(st(c, 'ss-kirja-2'), 'hidden'); assert.equal(st(c, 'ss-kirja-3'), 'open'); assert.equal(st(c, 'ss-kirja-4'), 'hidden'); done('ss-kirja-3'); assert.equal(st(c, 'ss-kirja-4'), 'open'); const low = c.rel('halla'); pickType.pickOption(c, MISSION_BY_ID['ss-kirja-4'], 'myohassa'); assert.equal(c.rel('halla'), low + 2); assert.equal(c.d.flags.hallanKirja, 'myohassa');
});
test('kahvi: the warm ring on the map, one packet, and only people the player knows', () => {
  let c = begin(); tap('kahvi', 5); assert.ok(!has(c, 'ss-kahvi'), 'chapter 1'); c.d.chapter = 2; tap('kahvi', 3); assert.ok(has(c, 'ss-kahvi')); assert.equal(c.d.flags.kahvipaketti, true);
  const ids = () => pickType.optionsOf(MISSION_BY_ID['ss-kahvi-1'], c).map((o) => o.id); assert.deepEqual(ids(), ['raami', 'itse']); (c.d.contacts ||= {}).halla = { n: 1, jobs: [] }; REG.find('ss-osmo', c); c.d.route = 'puhdas'; assert.deepEqual(ids(), ['raami', 'halla', 'osmo', 'sillankorva', 'itse']);
  pickType.pickOption(c, MISSION_BY_ID['ss-kahvi-1'], 'osmo'); assert.equal(c.d.flags.kahviMeni, 'osmo'); assert.equal(c.d.flags.kahvipaketti, false); assert.equal(st(c, 'ss-kahvi-2'), 'locked');
});
test('one road only: the umbrella, the table of the crew, the map maker', () => {
  META.resetMetaForTests(); let c = begin(); c.d.chapter = 7; play(c, { m: mission('c2-05') }); assert.ok(!has(c, 'ss-sateenvarjo')); c.d.route = 'crew'; c.flag('sillankorvaKaveli', true); play(c, { m: mission('c2-05') }); assert.ok(!has(c, 'ss-sateenvarjo')); c.d.route = 'puhdas'; play(c, { m: mission('c2-05') }); assert.ok(has(c, 'ss-sateenvarjo')); assert.equal(st(c, 'ss-varjo-1'), 'open');
  c = begin(); c.d.chapter = 3; for (let k = 0; k < 3; k++) play(c, { m: mission('c3-11') }); assert.ok(!has(c, 'ss-oma-poyta'), 'without a crew'); c.d.crew = 'savykartta'; play(c, { m: mission('c3-11') }); play(c, { m: mission('c3-11') }); assert.ok(has(c, 'ss-oma-poyta')); assert.match(REG.textOf(REG.SECRET_BY_ID['ss-oma-poyta'], c), /Tilda viittoi/);
  const titles = ['yovuoro', 'savykartta', 'betonikukat'].map((k) => { c.d.crew = k; return TEXT.resolve(MISSION_BY_ID['ss-crew-1'], c).title; }); assert.equal(new Set(titles).size, 3);
  c = begin(); tap('kompassi', 8); assert.ok(!has(c, 'ss-kartta'), 'a first career'); META.metaEnding('tunneli', c); c = begin('TOINEN'); tap('kompassi', 4); assert.ok(has(c, 'ss-kartta')); assert.equal(st(c, 'ss-kartta-1'), 'open');
});
test('no two finds share a name, and the texts keep the rules', () => {
  const list = REG.SECRETS.filter((s) => s.id.startsWith('ss-') && !s.id.startsWith('ss-m-')); assert.ok(list.length >= 16); assert.equal(new Set(REG.SECRETS.map((s) => s.name)).size, REG.SECRETS.length);
  for (const s of list) { assert.ok(s.line.length <= 40, `${s.id}: ${s.line.length}`); for (const t of [s.name, s.line, s.text, s.riddle, s.rumour[1]]) assert.ok(t && !/[—→]| – /.test(t), s.id); assert.ok(NPCS[s.rumour[0]], s.id); }
});
