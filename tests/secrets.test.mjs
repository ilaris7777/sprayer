// Secrets: the detectors (synthetic walls and strokes), and further down every story secret with made-up events.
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

test('wordMatch reads bent, slanted, thin and fat words', () => {
  let ok = 0, all = 0;
  for (const w of ['HALLA', 'RAAMI', 'SUMU', 'NEON', 'KAIKU', 'KAARI', 'NAPI', 'OMA', '47', '13']) {
    for (const [thick, o] of [[2.5, {}], [4, { slant: 0.25 }], [8, {}], [4, { wobble: 1 }]]) { all++; if (D.wordMatch(written(w, all * 7, thick, o), w) >= 0.5) ok++; }
  }
  assert.ok(ok >= all * 0.9, `${ok}/${all}`);
  assert.ok(D.wordMatch(written('TAHKA', 5), 'Tähkä') > 0.5, 'nordic letters read as A and O');
});
test('wordMatch does not read another word, a scribble or an empty wall', () => {
  const words = ['HALLA', 'RAAMI', 'SUMU', 'NEON', 'KAIKU', 'VORNA', 'OMA', '47', '13'];
  let wrong = 0; for (const w of words) { const G = written(w, 11); for (const v of words) if (v !== w && D.wordMatch(G, v)) wrong++; }
  assert.equal(wrong, 0);
  assert.equal(D.wordMatch(wall(), 'HALLA'), 0); assert.equal(D.wordMatch(null, 'HALLA'), 0); assert.equal(D.wordMatch(written('HALLA', 1), 'H'), 0);
  const G = wall(), R = rng(9); paint(G, curve(50, () => [60 + R() * 280, 30 + R() * 140]), 5); const B = wall(); for (let i = 0; i < 5; i++) paint(B, [[60 + i * 60, 90], [70 + i * 60, 100]], 44);
  for (const w of words) { assert.equal(D.wordMatch(G, w), 0, w); assert.equal(D.wordMatch(B, w), 0, w); }
});
test('wordMatch finds a word on a painted background, beside other things and only in its own part of the wall', () => {
  const G = wall(500, 220); for (let y = 5; y < 220; y += 8) paint(G, [[0, y], [500, y]], 10, 'c126');
  const L = hand('KAIKU', 4, { x: 60, y: 70, h: 70, gap: 3 }); for (const l of L) paint(G, l, 13, 'g0'); for (const l of L) paint(G, l, 8, 'c102');
  assert.ok(D.wordMatch(G, 'KAIKU') >= 0.5); assert.equal(D.wordMatch(G, 'SUMU'), 0);
  const H = wall(400, 200); for (const l of hand('SUMU', 2, { x: 20, y: 60, h: 40 })) paint(H, l, 4); for (const l of hand('NEON', 3, { x: 225, y: 60, h: 40 })) paint(H, l, 4);
  const mine = { grid: H, rect: { x: 0, y: 0, w: 200, h: 200 } };
  assert.ok(D.wordMatch(mine, 'SUMU') >= 0.5); assert.equal(D.wordMatch(mine, 'NEON'), 0, 'the rival painted that');
  assert.ok(D.wordMatch(H, 'NEON', { rect: { x: 200, y: 0, w: 200, h: 200 } }) >= 0.5);
});
test('shapeMatch: circle, spiral and star', () => {
  const circle = [stroke(ring(30))], egg = [stroke(ring(30, 0.25))], open = [stroke(ring(30, 0, 1.6))], line = [stroke([[20, 20], [300, 24]])];
  const spiral = [stroke(curve(220, (u) => { const a = u * 6 * Math.PI, r = 4 + 40 * u; return [200 + Math.cos(a) * r, 100 + Math.sin(a) * r]; }))];
  const tip = (i, r = 40) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [200 + Math.cos(a) * r, 100 + Math.sin(a) * r]; };
  const dense = (v) => v.slice(1).flatMap((q, i) => curve(14, (u) => [v[i][0] + (q[0] - v[i][0]) * u, v[i][1] + (q[1] - v[i][1]) * u]));
  const pent = [0, 2, 4, 1, 3, 0].map((i) => tip(i)), one = [stroke(dense(pent))], five = pent.slice(1).map((q, i) => stroke(dense([pent[i], q]), { t0: i }));
  const outline = [stroke(dense(curve(10, (u) => { const i = Math.round(u * 10), a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 42; return [200 + Math.cos(a) * r, 100 + Math.sin(a) * r]; })))];
  const box = [stroke(dense([[100, 50], [180, 50], [180, 130], [100, 130], [100, 50]]))];
  assert.ok(D.shapeMatch(circle, 'circle') > 0.9); assert.ok(D.shapeMatch([stroke(ring(30, 0.05))], 'circle') >= 0.5);
  for (const s of [egg, open, line, spiral, box, one, []]) assert.equal(D.shapeMatch(s, 'circle'), 0);
  assert.equal(D.shapeMatch([stroke(ring(6))], 'circle'), 0, 'too small'); assert.equal(D.shapeMatch([stroke(ring(30, 0.05))], 'circle', { tol: 0.02 }), 0, 'a stricter eye');
  assert.ok(D.shapeMatch(spiral, 'spiral') >= 0.5); assert.ok(D.shapeMatch([{ ...spiral[0], pts: spiral[0].pts.map((p, i, a) => [a[a.length - 1 - i][0], a[a.length - 1 - i][1], p[2], 12]) }], 'spiral') >= 0.5, 'from the rim inwards');
  for (const s of [circle, egg, line, one, box]) assert.equal(D.shapeMatch(s, 'spiral'), 0);
  assert.ok(D.shapeMatch(one, 'star') >= 0.5, 'one line'); assert.ok(D.shapeMatch(five, 'star') >= 0.5, 'five lines'); assert.ok(D.shapeMatch(outline, 'star') >= 0.5, 'outline');
  for (const s of [circle, line, spiral, box]) assert.equal(D.shapeMatch(s, 'star'), 0);
  assert.equal(D.shapeMatch(circle, 'horse'), 0);
  const f = D.circleFit(circle[0]); assert.ok(Math.abs(f.r - 30) < 1 && f.dev < 0.01 && f.gap < 1.5 && Math.abs(f.turns - 1) < 0.05);
});
test('colourShare, paintIn and hotCovered', () => {
  const G = wall(200, 100); for (let y = 2; y < 50; y += 3) paint(G, [[0, y], [200, y]], 5, 'c110'); for (let y = 53; y < 100; y += 3) paint(G, [[0, y], [100, y]], 5, 'g0');
  const M = { grid: G, strokes: [stroke([[0, 0], [9, 0]], { color: 'c110' }), stroke([[0, 0], [9, 0]], { color: 'g0' })] };
  assert.ok(Math.abs(D.colourShare(M, ['c110']) - 0.66) < 0.05); assert.ok(Math.abs(D.colourShare(M, 'g0') - 0.34) < 0.05); assert.ok(D.colourShare(M, ['c110', 'g0']) > 0.99);
  assert.equal(D.colourShare(M, ['c126']), 0); assert.equal(D.colourShare(M, []), 0); assert.equal(D.colourShare(wall(), ['g0']), 0);
  const [r, g, b] = rgbOf('c110'); assert.equal(D.colourShare({ img: { colors: [{ r, g, b, share: 0.7 }, { r: 10, g: 200, b: 40, share: 0.3 }] } }, ['c110']), 0.7, 'clusters of measure() work too');
  assert.ok(D.paintIn(G, { x: 0, y: 0, w: 200, h: 50 }) > 0.95); assert.ok(D.paintIn(G, { x: 120, y: 60, w: 60, h: 40 }) < 0.01); assert.ok(Math.abs(D.paintIn(G) - 0.75) < 0.05);
  for (let y = 0; y < G.gh; y++) for (let x = 0; x < G.gw; x++) if (x >= 160 && x < 240 && y >= 60) G.hot[y * G.gw + x] = 6;
  const crack = D.hotCovered(G, 6); assert.ok(crack > 0.5 && crack < 0.75, String(crack)); assert.equal(D.hotCovered(G, 1), 0); assert.equal(D.hotCovered({}, 6), 0);
});
test('strokes: longest, single line, corners, colour order', () => {
  const long = stroke(curve(200, (u) => [u * 380 + 10, 100])), short = stroke([[10, 10], [40, 10]], { color: 'c126', t0: 9 }), dot = stroke([[50, 50], [51, 50]], { t0: 12 });
  const L = D.longestStroke([short, long]); assert.ok(Math.abs(L.cm - 380) < 1 && L.x0 === 10 && Math.abs(L.x1 - 390) < 1e-6 && L.stroke === long); assert.ok(L > 300 && !(L > 400), 'compares like a number');
  const broken = stroke(curve(100, (u) => [u * 380, 100])); broken.pts = broken.pts.map((p, i) => (i > broken.pts.length / 2 ? [p[0], p[1], p[2] + 2, p[3]] : p)); assert.ok(D.longestStroke([broken]) < 200, 'a pause breaks the line'); assert.equal(D.longestStroke([]).cm, 0);
  assert.equal(D.oneStroke([long, dot]), long, 'a dot does not count'); assert.equal(D.oneStroke([long, short]), null); assert.equal(D.oneStroke([broken]), null); assert.equal(D.oneStroke([]), null);
  assert.deepEqual(D.colourOrder([short, long, { ...short }, { kind: 'paste', pts: [] }]), ['c126', 'g0']);
  const at = (x, y) => stroke(curve(20, (u) => [x + u * 60, y + Math.sin(u * 9) * 10]));
  const opts = { wall: { w: 400, h: 200 } }; assert.equal(D.cornerOf([at(10, 30)], opts), 'tl'); assert.equal(D.cornerOf([at(320, 170), at(330, 150)], opts), 'br'); assert.equal(D.cornerOf([at(10, 30), at(320, 170)], opts), ''); assert.equal(D.cornerOf([at(170, 100)], opts), '');
  assert.ok(D.strokesInCorner([at(10, 30)], 'tl', opts) > 0.95); assert.equal(D.strokesInCorner([at(10, 30)], 'br', opts), 0); assert.ok(D.strokesInCorner([at(10, 170)], null, opts) > 0.95); assert.equal(D.strokesInCorner([], 'tl', opts), 0);
});
test('clock helpers follow cond.now()', () => {
  try {
    cond.setClock(() => new Date(2026, 0, 4, 23, 30)); assert.ok(D.night() && D.night(20, 6) && !D.night(6, 20)); assert.equal(D.weekdayNow(), 0); assert.equal(D.dayKey(), '2026-01-04'); assert.equal(D.hourNow(), 23.5);
    assert.equal(D.daysSince(new Date(2025, 11, 28, 1).getTime()), 7); assert.ok(D.isDate('12-24', '01-06') && D.isDate('01-04') && !D.isDate('02-01', '03-01'));
    cond.setClock(() => new Date(2026, 5, 20, 4, 0)); assert.ok(!D.night()); cond.setClock(() => new Date(2026, 5, 20, 3, 59)); assert.ok(D.night());
  } finally { cond.setClock(null); }
});

// ---------- the story secrets: a made-up game around the real career, registry and detectors ----------
await import('../js/career/data/index.js');
const T = await import('../js/secrets/tarinat.js'), REG = await import('../js/secrets/registry.js'), ST = await import('../js/career/state.js'), META = await import('../js/career/meta.js');
const { MISSION_BY_ID } = await import('../js/career/missions.js'), { NPCS } = await import('../js/career/world.js');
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

test('an ordinary game finds nothing by itself', () => {
  META.resetMetaForTests(); const c = begin();
  for (const id of ['c1-05', 'c1-08', 'c1-09', 'c1-12']) play(c, { m: mission(id), strokes: [...many(5), ...many(3, { color: 'c126' })].map((s, k) => ({ ...s, cap: k % 2 ? 'fat' : 'universal' })), res: id === 'c1-09' ? { extra: { rival: 'nappi', res: 'win' } } : {} });
  c.emit('shop', { spent: 5 }); c.emit('load', {});
  assert.deepEqual(Object.keys(c.d.secrets), []);
});
test('the five old tags', () => {
  META.resetMetaForTests(); let c = begin();
  for (let k = 1; k <= 4; k++) play(c, { m: mission('c1-06') }); assert.ok(!has(c, 'raamiTag_1')); play(c, { m: mission('c1-06') }); assert.ok(has(c, 'raamiTag_1')); assert.equal(c.rel('raami'), 4);
  c = begin(); c.count('siivous', 4); assert.ok(!has(c, 'raamiTag_1')); c.count('siivous', 1); assert.ok(has(c, 'raamiTag_1'), 'the counter of the repeatable job counts too');
  c = begin(); play(c, { m: mission('c2-05') }); assert.ok(!has(c, 'raamiTag_2')); cond.setClock(() => new Date(2026, 2, 10, 23, 5)); play(c, { m: mission('c1-06') }); assert.ok(!has(c, 'raamiTag_2')); play(c, { m: mission('c2-05') }); assert.ok(has(c, 'raamiTag_2'));
  c = begin(); play(c, { m: mission('c3-15') }); assert.ok(!has(c, 'raamiTag_3')); play(c, { m: mission('c3-15'), ok: false }); assert.ok(!has(c, 'raamiTag_3')); play(c, { m: mission('c3-15') }); assert.ok(has(c, 'raamiTag_3'));
  c = begin(); c.flag('sponsorNo_c4-08', true); assert.ok(!has(c, 'raamiTag_4')); c.d.sponsors.push('kide'); c.flag('sponsorNo_c5-09', true); assert.ok(!has(c, 'raamiTag_4'), 'one contract signed'); c.d.sponsors.length = 0; play(c, {}); assert.ok(has(c, 'raamiTag_4'));
  c = begin(); c.flag('kertunKuva', true); assert.ok(has(c, 'raamiTag_5'));
  const line = [1, 2, 3, 4, 5].map((n) => REG.SECRET_BY_ID[`raamiTag_${n}`].line).join(' ');
  assert.equal(line, 'Kaksi poikaa ja yksi lainattu purkki maalasivat yhtenä valoisana yönä, luvan kanssa, seinän, jonka he olivat ensin hävinneet. Kukaan ei maksanut siitä mitään. Se on siellä vieläkin, kaiken alla.');
});
test('habits: shop, corner, stock cap, one can, Sunday, left edge', () => {
  META.resetMetaForTests(); let c = begin();
  for (let k = 0; k < 4; k++) c.emit('shop', { spent: 0 }); c.emit('shop', { spent: 4 }); assert.ok(!has(c, 'st-ikkuna'), 'buying starts the count again'); for (let k = 0; k < 5; k++) c.emit('shop', { spent: 0 }); assert.ok(has(c, 'st-ikkuna')); assert.equal(c.d.sx.found['st-ikkuna'].got[0], 'Tiskin vanhin skinny');
  c = begin(); for (let k = 0; k < 4; k++) play(c, { strokes: [...many(4), at(350, 180)] }); play(c, { strokes: [...many(4), at(10, 180)] }); assert.ok(!has(c, 'st-kulma')); for (let k = 0; k < 4; k++) { play(c, { strokes: [...many(4), at(20, 180)] }); play(c, { m: mission('c1-02') }); } assert.ok(has(c, 'st-kulma'), 'jobs without a wall do not break the row');
  c = begin(); for (let k = 0; k < 7; k++) play(c, { strokes: many(4) }); assert.ok(!has(c, 'st-vakiocap')); play(c, { strokes: many(4).map((s) => ({ ...s, cap: 'fat' })) }); play(c, { strokes: many(4) }); assert.ok(!has(c, 'st-vakiocap')); for (let k = 0; k < 7; k++) play(c, { strokes: many(4) }); assert.ok(has(c, 'st-vakiocap'));
  c = begin(); const can = c.d.inv.cans[0], other = c.d.inv.cans[1]; can.ml = 200; play(c, { strokes: many(4), cans: [can.id] }); c.d.chapter = 2; play(c, { strokes: many(4), cans: [can.id] }); c.d.chapter = 3; play(c, { strokes: many(4), cans: [other.id] }); assert.ok(!has(c, 'st-purkki')); play(c, { strokes: many(4), cans: [can.id] }); assert.ok(has(c, 'st-purkki')); assert.equal(can.ml, 290);
  const SUN = () => new Date(2026, 2, 8, 12, 0); c = begin(); for (let k = 0; k < 4; k++) play(c, { strokes: many(4) }); assert.ok(!has(c, 'st-sunnuntai'), 'a Tuesday'); cond.setClock(SUN); for (let k = 0; k < 2; k++) play(c, { strokes: many(4) }); play(c, { strokes: many(4), ok: false }); assert.ok(!has(c, 'st-sunnuntai')); play(c, { strokes: many(4) }); assert.ok(has(c, 'st-sunnuntai'));
  const rect = { x: 0, y: 0, w: 200, h: 200 }, jam = (x0) => { const G = wall(400, 200); for (let y = 30; y < 170; y += 8) paint(G, [[x0, y], [190, y]], 6); return { m: mission('c2-10'), strokes: many(4), G, rect }; };
  c = begin(); play(c, jam(60)); play(c, jam(60)); play(c, jam(10)); play(c, jam(60)); assert.ok(!has(c, 'st-tilaa')); play(c, jam(60)); play(c, { m: mission('c1-05'), strokes: many(3) }); play(c, jam(60)); assert.ok(has(c, 'st-tilaa')); assert.equal(c.rel('tuisku'), 2);
});
test('a whole chapter: one colour, no failure', () => {
  META.resetMetaForTests(); let c = begin(); const one = { strokes: many(4, { color: 'c102' }) };
  for (const id of ['c1-05', 'c1-08', 'c1-09']) play(c, { m: mission(id), ...one }); play(c, { m: mission('c1-10'), strokes: [...many(2), ...many(2, { color: 'c126' })] }); play(c, { m: mission('c1-06') }); assert.ok(!has(c, 'st-yksi-vari') && !has(c, 'st-puhdas-luku'));
  play(c, { m: mission('c1-13'), strokes: [...many(2), ...many(2, { color: 'g7' })], chapterTo: 2 }); assert.ok(has(c, 'st-yksi-vari'), 'jobs that ask for two colours do not count against it'); assert.ok(has(c, 'st-puhdas-luku')); assert.equal(c.cansOf('c102').length, 3);
  c = begin(); for (const id of ['c1-05', 'c1-08', 'c1-09', 'c1-12']) play(c, { m: mission(id), ...one }); play(c, { strokes: many(3, { color: 'g0' }) }); play(c, { m: mission('c1-02'), ok: false }); play(c, { m: mission('c1-13'), ...one, chapterTo: 2 }); assert.ok(!has(c, 'st-yksi-vari') && !has(c, 'st-puhdas-luku'));
  for (let k = 0; k < 6; k++) play(c, { m: mission('c2-01'), ...one }); play(c, { m: mission('c2-finale'), ...one, chapterTo: 3 }); assert.ok(has(c, 'st-yksi-vari') && has(c, 'st-puhdas-luku'), 'the next chapter starts clean');
  c = begin(); c.d.stats.done = 9; for (let k = 0; k < 7; k++) play(c, { ...one, chapterTo: k === 6 ? 2 : undefined }); assert.ok(!has(c, 'st-puhdas-luku'), 'an old save in the middle of a chapter proves nothing');
});
test('time and patience', () => {
  META.resetMetaForTests(); let c = begin(); play(c, { strokes: many(4), first: 59 }); assert.ok(!has(c, 'st-minuutti')); play(c, { strokes: many(4), first: 61, ok: false }); assert.ok(!has(c, 'st-minuutti')); const money = c.money; play(c, { strokes: many(4), first: 61 }); assert.ok(has(c, 'st-minuutti')); assert.equal(c.money, money + 1);
  c = begin(); play(c, { time: 470 }); play(c, { time: 480 }); play(c, { m: mission('c1-02'), time: 1 }); assert.ok(!has(c, 'st-sekunti')); play(c, { time: 478.75 }); assert.ok(has(c, 'st-sekunti'));
  for (const [days, yes] of [[6, false], [7, true], [8, false]]) { c = begin(); c.d.saved = new Date(2026, 2, 10 - days, 22, 0).getTime(); const d = JSON.parse(JSON.stringify(c.d)), back = new ST.Career(d, 0); back.emit('load', {}); assert.equal(has(back, 'st-viikko'), yes, `${days} days`); }
  c = begin('TESTI', () => new Date(2026, 2, 10, 5, 30)); play(c, { strokes: many(4) }); assert.ok(has(c, 'st-aamu')); c = begin('TESTI', () => new Date(2026, 2, 10, 7, 0)); play(c, { strokes: many(4) }); assert.ok(!has(c, 'st-aamu'));
  c = begin(); c.emit('linger', { npc: 'halla' }); assert.ok(has(c, 'st-kuuntelija')); assert.match(REG.textOf(REG.SECRET_BY_ID['st-kuuntelija'], c), /Halla sanoi vielä/); assert.equal(c.rel('halla'), -1);
});
test('people: a gift, names and words', () => {
  META.resetMetaForTests(); let c = begin(); const nappi = (res, n) => ({ m: mission('c1-09'), ok: res === 'win', strokes: many(n), res: { extra: { rival: 'nappi', res } } });
  play(c, nappi('loss', 2)); assert.ok(!has(c, 'st-napille'), 'the first lost battle is only lost'); play(c, nappi('win', 6)); play(c, nappi('loss', 6)); assert.ok(!has(c, 'st-napille')); play(c, nappi('loss', 3)); assert.ok(has(c, 'st-napille')); assert.equal(c.mlOf('c106'), 90); assert.equal(c.rel('nappi'), 2);
  const vs = (w, rival = 'kiisu') => ({ m: mission('c2-04'), ...word(w), rect: { x: 0, y: 0, w: 600, h: 200 }, res: { extra: { rival, res: 'loss' } } });
  c = begin(); play(c, vs('TESTI')); assert.ok(!has(c, 'st-vastustaja')); play(c, vs('KIISU')); assert.ok(has(c, 'st-vastustaja')); assert.match(REG.textOf(REG.SECRET_BY_ID['st-vastustaja'], c), /^Maalasit vastustajan nimen omalle puolellesi\. Kiisu katsoi/);
  const m = mission('c1-05', { intro: [['raami', 'Se vanha kettu tietää.'], ['', 'Ulkona sataa.']], title: 'Seinä', brief: 'Maalaa oma tagi.' });
  c = begin(); assert.deepEqual(T.spokenWords({ m }, c).map((x) => x[0]), ['VANHA', 'KETTU', 'TIETÄÄ']); play(c, { m, ...word('TESTI') }); assert.ok(!has(c, 'st-sana')); play(c, { m, ...word('KETTU') }); assert.ok(has(c, 'st-sana')); assert.match(REG.textOf(REG.SECRET_BY_ID['st-sana'], c), /^Seinässä luki KETTU\. Raami oli juuri/); assert.equal(c.rel('raami'), 4);
  assert.deepEqual(T.spokenWords({ m: mission('c1-05', { intro: m.intro, params: { theme: 'Maalaa vanha kettu' } }) }, c).map((x) => x[0]), ['TIETÄÄ'], 'what the job asks for is not a find');
  c = begin(); play(c, word('KIITTI')); assert.ok(!has(c, 'st-kiitos')); play(c, word('KIITOS')); assert.ok(has(c, 'st-kiitos')); assert.equal(c.rel('sanni'), 1);
  c = begin(); play(c, word('SORI')); assert.ok(!has(c, 'st-anteeksi'), 'nobody is angry'); c.d.rel.kiisu = -4; play(c, word('SORI')); assert.ok(has(c, 'st-anteeksi')); assert.equal(c.rel('kiisu'), -2); assert.match(REG.textOf(REG.SECRET_BY_ID['st-anteeksi'], c), /Kiisu ei vastannut/);
});
test('stubborn hands', () => {
  META.resetMetaForTests(); let c = begin(); for (let k = 0; k < 2; k++) play(c, { ok: false }); play(c, {}); assert.ok(!has(c, 'st-neljas')); play(c, { ok: false }); play(c, {}); assert.ok(has(c, 'st-neljas'));
  c = begin(); play(c, { strokes: many(4) }); assert.ok(!has(c, 'st-pisara')); for (const k of c.d.inv.cans) k.ml = 2; play(c, { strokes: many(4) }); assert.ok(has(c, 'st-pisara')); assert.equal(c.mlOf('g4'), 240);
  const line = stroke(curve(200, (u) => [20 + u * 340, 100 + Math.sin(u * 20) * 30])); c = begin(); play(c, { strokes: [line, at(100, 40)] }); play(c, { strokes: [at(100, 40)] }); assert.ok(!has(c, 'st-veto')); play(c, { strokes: [line] }); assert.ok(has(c, 'st-veto')); assert.equal(c.rel('utu'), 1);
  const star = stroke(Array.from({ length: 6 }, (_, k) => { const a = -Math.PI / 2 + k * 4 * Math.PI / 5; return [200 + Math.cos(a) * 45, 100 + Math.sin(a) * 45]; })); c = begin(); play(c, { strokes: [{ ...star, masks: ['stencil'] }, ...many(2)] }); play(c, { strokes: many(5) }); assert.ok(!has(c, 'st-tahti')); play(c, { strokes: [star, ...many(2)] }); assert.ok(has(c, 'st-tahti'));
  const spiral = stroke(curve(200, (u) => [200 + Math.cos(u * 19) * (4 + u * 50), 100 + Math.sin(u * 19) * (4 + u * 50)])); c = begin(); play(c, { strokes: [spiral] }); play(c, { strokes: many(4), wallId: 'yotiili' }); assert.ok(!has(c, 'st-kierre')); play(c, { strokes: [spiral, ...many(1)], wallId: 'yotiili' }); assert.ok(has(c, 'st-kierre')); assert.equal(c.mlOf('n0'), 100);
  c = begin(); play(c, {}); assert.ok(!has(c, 'st-ensimmainen')); c.flag('vesitorniKing', true); play(c, { m: mission('c1-08') }); assert.ok(!has(c, 'st-ensimmainen')); play(c, {}); assert.ok(has(c, 'st-ensimmainen'));
});
test('only on a later career', () => {
  META.resetMetaForTests(); let t = 0; const next = (tag) => { t++; const c = begin(tag, () => new Date(2026, 2, 10, 14, t)); c.d.created = 1000 + t; return c; };
  const live = (c, { crew, route, ans }) => { c.d.crew = crew; c.emit('crew', { id: crew }); c.setRoute(route); c.d.picks['c3-05'] = ans; c.emit('pick', { id: 'c3-05', option: ans }); };
  const NG = ['st-toinen-vastaus', 'st-toinen-crew', 'st-toinen-tie'];
  let c = next('EKA'); live(c, { crew: 'yovuoro', route: 'crew', ans: 'ei' }); play(c, word('EKA')); assert.deepEqual(NG.filter((id) => has(c, id)), []); assert.ok(!has(c, 'st-vanha-nimi'));
  c = next('TOKA'); live(c, { crew: 'yovuoro', route: 'crew', ans: 'ei' }); assert.deepEqual(NG.filter((id) => has(c, id)), [], 'the same choices again'); play(c, word('KOLMAS')); assert.ok(!has(c, 'st-vanha-nimi')); play(c, word('EKA')); assert.ok(has(c, 'st-vanha-nimi'));
  c = next('KOLMAS'); live(c, { crew: 'savykartta', route: 'valo', ans: 'kylla' }); assert.deepEqual(NG.filter((id) => has(c, id)), NG); assert.match(REG.textOf(REG.SECRET_BY_ID['st-toinen-crew'], c), /Kajo jätti sulle/);
});
test('the registry: gifts of a mission, one time only, plain data', () => {
  META.resetMetaForTests(); const c = begin(); const rel = c.rel('raami'); c.findSecret('raamiTag_1'); assert.equal(c.rel('raami'), rel + 1); assert.deepEqual(told.map((x) => x.id), ['raamiTag_1']); assert.ok(META.getMeta().secrets.raamiTag_1);
  assert.equal(REG.find('raamiTag_1', c), false); assert.equal(told.length, 1); assert.equal(REG.find('raamiTag_2', c), true); assert.equal(told.length, 2);
  const mine = REG.SECRETS.filter((s) => /^(st-|raamiTag_)/.test(s.id)); assert.equal(mine.length, 33);
  for (const s of mine) {
    for (const k of ['name', 'line', 'text', 'riddle', 'pic', 'kind']) assert.ok(s[k], `${s.id}.${k}`);
    assert.ok(s.line.length <= 48 && s.text.length <= 180 && s.riddle.length <= 60 && s.rumour[1].length <= 180, s.id); assert.ok(NPCS[s.rumour[0]], s.id);
    for (const t of [s.name, s.line, s.text, s.riddle, s.rumour[1]]) assert.ok(!/[—–→←]| - /.test(t), t);
  }
  assert.equal(new Set(mine.map((s) => s.name)).size, mine.length);
});

// ---------- rumours ----------
const RUM = await import('../js/secrets/rumours.js');
test('rumours: at most every third result, never twice, only from people who have been met, and never about a found secret', () => {
  META.resetMetaForTests(); const all = [], c = begin(); let last = 0; const done = (id) => c.setMs(id, { st: 'done', done: 1, tries: 1 });
  for (let k = 1; k <= 240; k++) {
    if (k === 20) for (const id of Object.keys(MISSION_BY_ID).filter((x) => x.startsWith('c1-') || x.startsWith('c2-'))) done(id);
    if (k === 60) { c.d.chapter = 7; c.flag('vesitorniKing', true); for (const id of Object.keys(MISSION_BY_ID)) done(id); }
    c.d.stats.done++; const line = RUM.nextRumour(c, MISSION_BY_ID['c1-05']); if (!line) { if (k < 60) assert.ok(k - last < 6, `silence at ${k}`); continue; }
    assert.ok(k - last >= 3, `too soon at ${k}`); last = k; if (k < 20) assert.ok(['raami', 'sanni'].includes(line[0]), line[0]); assert.ok(!all.includes(line[1]), line[1]); all.push(line[1]);
  }
  const mine = REG.SECRETS.filter((s) => s.rumour).map((s) => s.rumour[1]), idle = RUM.JUST_PEOPLE.map((l) => l[1]), real = all.filter((t) => mine.includes(t)).length;
  assert.ok(all.length >= 30 && real / all.length > 0.45 && real / all.length < 0.85, `${real} of ${all.length}`); assert.ok(all.every((t) => mine.includes(t) || idle.includes(t)));
  const heard = all.slice(0, 20); META.metaFlag('sxSaid', META.getMeta().flags.sxSaid.slice(0, 20)); // a career of about eighty jobs
  const again = begin('UUSI', () => new Date(2026, 2, 11)); again.d.created += 77; again.d.chapter = 7; for (const id of Object.keys(MISSION_BY_ID)) again.setMs(id, { st: 'done', done: 1, tries: 1 }); const fresh = []; for (let k = 0; k < 30; k++) { again.d.stats.done++; const l = RUM.nextRumour(again, MISSION_BY_ID['c1-05']); if (l) fresh.push(l[1]); } assert.ok(fresh.length >= 5); assert.deepEqual(fresh.filter((t) => heard.includes(t)), [], 'a new career hears new ones first');
  for (const s of REG.SECRETS) again.d.secrets[s.id] = 1; for (let k = 0; k < 60; k++) { again.d.stats.done++; const l = RUM.nextRumour(again, MISSION_BY_ID['c1-05']); assert.ok(!l || idle.includes(l[1])); }
  for (const [npc, t] of RUM.JUST_PEOPLE) { assert.ok(NPCS[npc], npc); assert.ok(t.length <= 180 && !/[—–→]| - /.test(t), t); } assert.equal(new Set(idle).size, idle.length);
});
test('a rumour belongs to a secret that can still be found', () => {
  META.resetMetaForTests(); const c = begin(), S = REG.SECRET_BY_ID;
  assert.equal(RUM.reachable(S['st-napille'], c), false); c.setMs('c1-09', { st: 'done', done: 1 }); assert.equal(RUM.reachable(S['st-napille'], c), true); assert.equal(RUM.reachable(S['st-toinen-tie'], c), false, 'only one career so far');
  META.getMeta().runs = 2; assert.equal(RUM.reachable(S['st-toinen-tie'], c), true); c.setRoute('valo'); assert.equal(RUM.reachable(S['st-toinen-tie'], c), false, 'the choice has been made'); assert.equal(RUM.reachable(S['st-vanha-nimi'], c), true);
});
