// Lesson pack: Surface, composition, colour, budget and timed lessons. Format in index.js.
// What the game judges elsewhere but never taught: where a piece sits on its wall, how each surface takes paint,
// a small palette, one direction of light, a paint budget and the clock.
import { K } from '../catalog.js';
import { bakeWall, SURFACE_BY_ID } from '../../surfaces/index.js';

// ---------- helpers ----------
// The model picture and the thumbnail are painted on the same piece of wall the player gets, because the pipe, the lamp,
// the ribs or the joints are what the lesson is about. ppc = pixels per cm, live = the wall on the stage right now.
const wallFor = (id, seed, region) => (ppc, live) => {
  const same = live && live.id === id && live.seed === seed && live.ppc === ppc;
  const w = same ? live : bakeWall(SURFACE_BY_ID[id], Math.round(400 * ppc), Math.round(200 * ppc), ppc, seed);
  const x0 = Math.round(region.x * ppc), y0 = Math.round(region.y * ppc), W = Math.round(region.w * ppc), H = Math.round(region.h * ppc), N = w.W * w.H, out = { ...w, W, H };
  for (const [k, a] of Object.entries(w)) {
    if (!ArrayBuffer.isView(a) || a.length % N) continue; // per-pixel layers: height, light, grain, hotspots
    const n = a.length / N, b = new a.constructor(W * H * n);
    for (let y = 0; y < H; y++) { const s = ((y0 + y) * w.W + x0) * n; b.set(a.subarray(s, s + W * n), y * W * n); }
    out[k] = b;
  }
  return out;
};
const onWall = (wall, seed, region) => ({ region, wall, seed, wallFor: wallFor(wall, seed, region) });
// prep painting with crisp edges: tape around the shape S, spray its raster R solid, peel
const taped = (S, R, c, o = {}) => [{ mask: K.Sh.minus(K.Sh.rect(0, 0, 400, 200), S) }, ...K.fillS(R, c, { pad: 2, step: 2.6, ...o }), { unmask: true }];
// smooth curve through points (Catmull-Rom); closed: back to the start
const curve = (p, closed = false, n = 7) => {
  const N = p.length, at = (i) => (closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]), out = [];
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  }
  out.push(closed ? out[0].slice() : p[N - 1].slice());
  return out;
};
// vertical fill passes over a raster (K.hatch runs sideways)
const down = (R, step, o = {}) => {
  const m = new Uint8Array(R.w * R.h); for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) m[x * R.h + y] = R.m[y * R.w + x];
  return K.hatch({ w: R.h, h: R.w, ppc: R.ppc, m, x: R.y, y: R.x }, step, o).map((p) => p.map(([a, b]) => [b, a]));
};
const len = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };

// Letters with their own thickness and gap, fitted into a box with outline and shadow counted in. t, ow and shadow are shares of
// the letter height, gap is the space between two outlines in the same measure (negative: outlines overlap).
function letters(word, bx, o = {}) {
  const { Sh, layoutWord } = K, t = o.t ?? 0.34, ow = o.ow ?? 0.055, sd = o.shadow || [0, 0], cap = o.cap ?? 'round', join = o.join ?? 'round';
  const opt = { gap: (t + 2 * ow + (o.gap ?? 0)) * 10, slant: o.slant ?? 0, sx: o.sx ?? 1 }, one = layoutWord(word, { ...opt, h: 1 }).w;
  const h = Math.min(bx.w / (one + t + 2 * ow + sd[0]), bx.h / (1 + t + 2 * ow + sd[1])), T = t * h, W = ow * h;
  const x = bx.x + (bx.w - (one + sd[0]) * h) / 2, y = bx.y + (bx.h - (1 + sd[1]) * h) / 2;
  const L = layoutWord(word, { ...opt, h, x, y }), S = Sh.stroke(L.strokes, T, cap, join), O = Sh.grow(S, W);
  return {
    L, h, t: T, ow: W, letters: L.strokes, x, y, fill: S, outer: O, outline: Sh.minus(O, S), olc: Sh.grow(S, W / 2), sketch: Sh.minus(Sh.grow(S, 1.2), Sh.grow(S, -1.2)),
    hl: Sh.minus(Sh.rim(S, h * 0.075), Sh.rim(S, h * 0.03)), hlc: Sh.rim(S, h * 0.05),
    ...(o.shadow ? { shadow: Sh.minus(Sh.extrude(O, sd[0] * h, sd[1] * h), O) } : {}),
  };
}

// ---------- level 1: place on the wall ----------
function seina() {
  const { box, can, st, Sh, rollRect, tool } = K;
  const region = box(260, 130), pn = { x: 84, y: 48, w: 232, h: 104 }, m = 14; // the painted panel, and a hand's width of margin inside it
  const f = { x0: pn.x + m, x1: pn.x + pn.w - m, y0: pn.y + m, y1: pn.y + pn.h - m };
  const frame = [[f.x0, f.y0], [f.x1, f.y0], [f.x1, f.y1], [f.x0, f.y1], [f.x0, f.y0]];
  const T = [curve([[108, 79], [128, 74], [161, 76]]), curve([[138, 76], [135, 98], [129, 119]])], I = [curve([[173, 73], [171, 97], [166, 119]])];
  const Lk = [curve([[195, 73], [191, 97], [189, 114], [200, 119], [227, 114]])], A = [curve([[233, 119], [246, 97], [258, 73]]), curve([[258, 73], [267, 95], [276, 119]]), curve([[239, 105], [262, 102], [291, 94]])];
  const tag = [...T, ...I, ...Lk, ...A], under = curve([[f.x0 + 9, f.y1 - 9], [190, f.y1 - 7], [f.x1 - 9, f.y1 - 10]]);
  const marks = [[138, 76], [129, 119], [173, 73], [166, 119], [195, 73], [189, 117], [258, 73], [276, 119]];
  return {
    region, seed: 12, cans: [can('c102', 'universal'), can('g7', 'superfat'), can('c102', 'superfat'), tool('c135', 'r18')],
    shapes: { panel: Sh.rect(pn.x, pn.y, pn.w, pn.h), inner: Sh.rect(f.x0 + 1, f.y0 + 1, f.x1 - f.x0 - 2, f.y1 - f.y0 - 2), band: Sh.stroke([frame], 5), tag: Sh.stroke(tag, 5), under: Sh.stroke([under], 3) },
    prep: () => rollRect(pn, 3, 18, { every: 1 }),
    phases: [
      { title: 'Marginaalit', goal: 'x', steps: [], tips: [], show: { lines: [{ polys: [frame], can: 0 }] },
        model: () => frame.slice(1).map((q, i) => st(0, [frame[i], q], { cap: 'universal', dist: 9, speed: 26 })),
        checks: [{ type: 'width', id: 'f', guide: [frame], color: 0, cal: true, cvOk: 0.25, w: 3 }, { type: 'clean', allow: 'band', base: 'band', color: 0, tol: 0.4 }, { type: 'drips', max: 1 }] },
      { title: 'Kirjainten paikat', goal: 'x', steps: [], tips: [], show: { dots: 'marks' }, model: (Z, D) => D.marks.map(([x, y]) => st(0, [[x, y - 2], [x, y + 2]], { cap: 'universal', dist: 7, speed: 22 })),
        checks: [{ type: 'dots', points: 'marks', color: 0, r: 2, w: 3 }, { type: 'drips', max: 1 }] },
      { title: 'Tagi marginaalista marginaaliin', goal: 'x', steps: [], tips: [], show: { lines: [{ polys: tag, can: 1 }] }, model: () => tag.map((q) => st(1, q, { cap: 'astrofat', dist: 13, speed: 27 })),
        checks: [{ type: 'width', id: 't', guide: tag, color: 1, cal: true, cvOk: 0.4, w: 3 }, { type: 'clean', allow: 'inner', base: 'tag', color: 1, tol: 0.1, w: 2 }, { type: 'drips', max: 2 }] },
      { title: 'Alleviivaus', goal: 'x', steps: [], tips: [], show: { lines: [{ polys: [under], can: 2 }] }, model: () => [st(2, under, { cap: 'superfat', dist: [9, 24], speed: [22, 52] })],
        checks: [{ type: 'cover', zone: 'under', color: 2, need: 0.6, w: 3 }, { type: 'drips', max: 2 }] },
    ],
    data: { marks },
  };
}

// ---------- level 2: porous concrete ----------
function betoni() {
  const { box, can, st, Sh, letterZones, fillS, traceS, BLACK } = K;
  const region = box(260, 130, 0, 0), set = letters('IMU', { x: region.x + 14, y: region.y + 11, w: region.w - 28, h: region.h - 22 }, { t: 0.4, ow: 0.06, gap: -0.04, sx: 0.96 });
  const { L, h, t } = set, y = set.y;
  // light sits on the upper left shoulder of every stem
  const lit = [L.letters[0].x0, L.letters[1].x0, L.letters[2].x0, L.letters[2].x1].map((x, i) => curve([[x - t * 0.24, y + h * (i % 2 ? 0.55 : 0.42)], [x - t * 0.26, y + h * 0.12], [x - t * 0.14, y - t * 0.2], [x + t * 0.06, y - t * 0.28]]));
  const shapes = { ...letterZones(set), lit: Sh.stroke(lit, 3) };
  return {
    ...onWall('blocks', 2, region), cans: [can('c102', 'superfat'), can(BLACK, 'superfat'), can('g7', 'nyfat')], shapes,
    phases: [
      { title: 'Ensimmäinen kerros', goal: 'x', steps: [], tips: [], show: { zones: [['fill', 0]] }, model: (Z) => fillS(Z.fill, 0, { step: 3, dist: 18, speed: 46 }),
        checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.6, w: 3 }, { type: 'clean', allow: 'gOuter', base: 'fill', tol: 0.2 }, { type: 'drips', max: 1 }] },
      { title: 'Toinen kerros ristiin', goal: 'x', steps: [], tips: [], show: { zones: [['fill', 0]] }, model: (Z) => down(Z.fill, 2.8).map((p) => st(0, p, { cap: 'superfat', dist: 16, speed: 42 })),
        checks: [{ type: 'even', zone: 'fill', color: 0, w: 3 }, { type: 'cover', zone: 'fill', color: 0, need: 0.95, w: 1 }, { type: 'clean', allow: 'gOuter', base: 'fill', tol: 0.2 }, { type: 'drips', max: 1 }] },
      { title: 'Leveä outline', goal: 'x', steps: [], tips: [], show: { zones: [['outline', 1]] }, model: (Z) => traceS(Z.olc, 1, { cap: 'superfat', dist: 14, speed: 17 }),
        checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.85, w: 3 }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85 }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Paksut valot', goal: 'x', steps: [], tips: [], show: { zones: [['lit', 2]] }, model: () => lit.map((p) => st(2, p, { cap: 'nyfat', dist: 12, speed: 14 })),
        checks: [{ type: 'cover', zone: 'lit', color: 2, need: 0.6, w: 3 }, { type: 'clean', allow: 'fill', base: 'lit', color: 2, tol: 0.5 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- level 3: ribs of a container ----------
// Ridge geometry of the container wall at RIB.seed (js/surfaces/container.js): x of the first ridge used, spacing, face width.
const RIB = { seed: 1, x: 72.58, pitch: 25.09, face: 9.46 };
function pelti() {
  const { can, st, Sh, fillS, traceS, BLACK } = K;
  const region = { x: 50, y: 46, w: 272, h: 136 }, r = (k) => RIB.x + RIB.pitch * k, w = RIB.face + 4.4, y0 = 68, y1 = 160, b = 15.5, ym = 108;
  const stem = (k, a = y0, z = y1) => Sh.rect(r(k) - w / 2, a, w, z - a), bar = (k, n, y) => Sh.rect(r(k) + w / 2 - 0.5, y, n * RIB.pitch - w / 2 + 0.5, b); // bar: from the stem to the middle of ridge k + n
  const tip = (k, n, y) => Sh.rect(r(k), y, n * RIB.pitch + w / 2, b);
  // stems stand on the ridges, bars bridge the grooves
  const stems = Sh.union(stem(0), stem(1, y0, ym + b), stem(2), stem(4), stem(7), stem(9));
  const all = Sh.union(stems, tip(0, 1, y0), tip(0, 1, ym), tip(2, 1, y0), tip(2, 0.86, ym - 2), tip(2, 1, y1 - b), tip(4, 1, y1 - b), Sh.rect(r(6) - w / 2, y0, 2 * RIB.pitch + w, b));
  const bars = Sh.minus(all, stems), ow = 4, O = Sh.grow(all, ow);
  const lit = [[0, y0 + 5, 140], [2, y0 + 5, 132], [4, y0 + 5, 138], [7, y0 + 22, 146], [9, y0 + 5, 136]].map(([k, a, z]) => [[r(k) - 2.9, a], [r(k) - 2.9, z]]);
  return {
    ...onWall('container', RIB.seed, region), cans: [can('c106', 'superfat'), can(BLACK, 'nyfat'), can('g7', 'nyfat')],
    shapes: { stems, bars, all, outline: Sh.minus(O, all), olc: Sh.grow(all, ow / 2), g1: Sh.grow(all, 5), g2: Sh.grow(O, 2.5), core: Sh.grow(all, -1.5), lit: Sh.stroke(lit, 2.4) },
    phases: [
      { title: 'Rungot harjanteille', goal: 'x', steps: [], tips: [], show: { zones: [['stems', 0]] }, model: (Z) => [0, 1].flatMap((k) => down(Z.stems, 3.1).map((p) => st(0, k ? p.slice().reverse() : p, { cap: 'superfat', dist: 15, speed: 54, pause: 0.5 }))),
        checks: [{ type: 'cover', zone: 'stems', color: 0, need: 0.92, w: 3 }, { type: 'drips', max: 2, w: 2 }, { type: 'clean', allow: 'g1', base: 'stems', tol: 0.15 }] },
      { title: 'Palkit uurteen yli', goal: 'x', steps: [], tips: [], show: { zones: [['bars', 0]] }, model: (Z) => [0, 1].flatMap((k) => fillS(Z.bars, 0, { step: 2.9, dist: 15, speed: 50, pause: 0.35, fromTop: !!k })),
        checks: [{ type: 'cover', zone: 'bars', color: 0, need: 0.9, w: 3 }, { type: 'drips', max: 2, w: 2 }, { type: 'clean', allow: 'g1', base: 'bars', tol: 0.25 }] },
      { title: 'Outline uurteen reunaa pitkin', goal: 'x', steps: [], tips: [], show: { zones: [['outline', 1]] }, model: (Z) => traceS(Z.olc, 1, { cap: 'nyfat', dist: 19, speed: 19 }),
        checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.82, w: 3 }, { type: 'cover', zone: 'core', color: 0, need: 0.85 }, { type: 'drips', max: 2, w: 2 }, { type: 'clean', allow: 'g2', base: 'outline', color: 1, tol: 0.25 }] },
      { title: 'Valo harjanteelle', goal: 'x', steps: [], tips: [], show: { zones: [['lit', 2]] }, model: () => lit.map((p) => st(2, p, { cap: 'nyfat', dist: 8, speed: 24 })),
        checks: [{ type: 'cover', zone: 'lit', color: 2, need: 0.6, w: 3 }, { type: 'clean', allow: 'all', base: 'lit', color: 2, tol: 0.5 }, { type: 'drips', max: 1, w: 2 }] },
    ],
  };
}

// Brick geometry of the wall at BOND.seed (js/surfaces/brick.js): brick length and height with the joint, joint width.
const BOND = { seed: 10, bw: 22.36, bh: 7.27, m: 0.9 };
const CELLS = { S: ['111', '100', '111', '001', '111'], A: ['111', '101', '111', '101', '101'], U: ['101', '101', '101', '101', '111'], M: ['11111', '10101', '10101', '10101', '10101'] };
function tiilisauma() {
  const { can, st, Sh, fillS, traceS, interS, BLACK } = K;
  const region = { x: 63, y: 33, w: 274, h: 137 }, u = BOND.bw / 2, v = BOND.bh, x0 = 7 * u - BOND.m / 2, y0 = 9 * v - BOND.m / 2, parts = [];
  // letters built on the bond: a stem is half a brick wide, a bar is two courses high
  let cx = 0;
  for (const ch of 'SAUMA') { const c = CELLS[ch]; c.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') { let n = 1; while (row[i + n] === '1') n++; parts.push(Sh.rect(x0 + (cx + i) * u, y0 + j * 2 * v, n * u, 2 * v)); i += n; } }); cx += c[0].length + 1; }
  const all = Sh.union(...parts), W = (cx - 1) * u, rows = Array.from({ length: 11 }, (_, k) => y0 + k * v);
  const ends = []; for (let r = 0; r < 10; r++) for (let i = 0; i < 24; i++) if ((r + 9 + i + 7) % 2 === 0) ends.push([x0 + i * u, rows[r]]); // brick ends: every other course
  const joints = Sh.union(...rows.map((y) => Sh.rect(x0 - 2, y - BOND.m / 2, W + 4, BOND.m)), ...ends.map(([x, y]) => Sh.rect(x - BOND.m / 2, y, BOND.m, v)));
  const ow = 3.6, O = Sh.grow(all, ow), shade = Sh.minus(Sh.extrude(O, u * 0.55, v), O);
  const inside = (R, x, y) => { const i = Math.round((x - R.x) * R.ppc), j = Math.round((y - R.y) * R.ppc); return i >= 0 && j >= 0 && i < R.w && j < R.h && R.m[j * R.w + i]; };
  const along = (R) => rows.slice(1, 10).flatMap((y) => { const out = []; let a = null; for (let x = x0; x <= x0 + W + 1; x += 0.5) { const on = inside(R, x, y) && inside(R, x, y - 1.5) && inside(R, x, y + 1.5); if (on && a == null) a = x; if (!on && a != null) { if (x - a > 3) out.push([[a, y], [x - 0.5, y]]); a = null; } } return out; });
  const upright = (R) => ends.filter(([x, y]) => inside(R, x - 2, y + v / 2) && inside(R, x + 2, y + v / 2)).map(([x, y]) => [[x, y + 0.6], [x, y + v - 0.6]]);
  return {
    ...onWall('brick', BOND.seed, region), cans: [can('c129', 'superfat'), can('c129', 'universal'), can(BLACK, 'nyfat'), can('c102', 'nyfat')],
    shapes: { all, faces: Sh.minus(all, joints), joints: interS(all, joints), outline: Sh.minus(O, all), olc: Sh.grow(all, ow / 2), shade, g1: Sh.grow(all, 4.5), g2: Sh.grow(O, 2.5), g3: Sh.grow(Sh.union(O, shade), 2.5), core: Sh.grow(all, -1.5) },
    phases: [
      { title: 'Tiilen pinta', goal: 'x', steps: [], tips: [], show: { zones: [['all', 0]] }, model: (Z) => fillS(Z.all, 0, { step: 2.9, dist: 18, speed: 40 }),
        checks: [{ type: 'cover', zone: 'faces', color: 0, need: 0.92, w: 3 }, { type: 'clean', allow: 'g1', base: 'all', tol: 0.15 }, { type: 'drips', max: 1 }] },
      { title: 'Saumat kiinni', goal: 'x', steps: [], tips: [], show: { zones: [['joints', 1]] }, model: (Z) => [...along(Z.all), ...upright(Z.all)].map((p) => st(1, p, { cap: 'universal', dist: 10, speed: 20, tilt: 30, tdir: -90 })),
        checks: [{ type: 'cover', zone: 'joints', color: 1, need: 0.85, w: 3 }, { type: 'clean', allow: 'g1', base: 'all', tol: 0.15 }, { type: 'drips', max: 1 }] },
      { title: 'Outline saumaa pitkin', goal: 'x', steps: [], tips: [], show: { zones: [['outline', 2]] }, model: (Z) => traceS(Z.olc, 2, { cap: 'nyfat', dist: 14, speed: 15 }),
        checks: [{ type: 'cover', zone: 'outline', color: 2, need: 0.82, w: 3 }, { type: 'cover', zone: 'core', color: 0, need: 0.85 }, { type: 'clean', allow: 'g2', base: 'outline', color: 2, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Varjo yhden rivin alas', goal: 'x', steps: [], tips: [], show: { zones: [['shade', 3]] }, model: (Z) => fillS(Z.shade, 3, { cap: 'nyfat', dist: 11, speed: 20, step: 2 }),
        checks: [{ type: 'cover', zone: 'shade', color: 3, need: 0.8, w: 3 }, { type: 'clean', allow: 'g3', base: 'shade', color: 3, tol: 0.3 }, { type: 'drips', max: 2 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p1-seina', track: 'path', level: 1, title: 'Paikka seinällä', short: 'x', build: seina },
    { id: 'p2-betoni', track: 'path', level: 2, title: 'Huokoinen betoni', short: 'x', build: betoni },
    { id: 'p3-pelti', track: 'path', level: 3, title: 'Kontin uurteet', short: 'x', build: pelti },
    { id: 'p3-tiilisauma', track: 'path', level: 3, title: 'Tiili ja saumat', short: 'x', build: tiilisauma },
  ], styles: [], after: {}, styleAfter: {}, groups: {}, styleGroups: [],
};
