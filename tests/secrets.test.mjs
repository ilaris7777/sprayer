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
