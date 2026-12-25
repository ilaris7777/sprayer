// Lesson pack: Drills: outline, fade, 3D, cutback, long lines, highlights. Format in index.js.
// Every drill repeats one movement on a wall that already looks like something, and every
// repetition gets its own row in the result.
import { K } from '../catalog.js';

const AGAIN = 'Tee uudelleen pyyhkii seinän. Kolmas kierros on yleensä se, jossa käsi herää.';
const lerp = (a, b, t) => a + (b - a) * t;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const ell = (cx, cy, rx, ry, a0, a1, n = 40) => range(n + 1, (i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const PI = Math.PI;
// one width check per repetition: rows [{ name, p, can }], p = the guide line (or a list of them)
const repRows = (rows, o = {}) => rows.map((r, i) => ({ type: 'width', id: `r${i}`, guide: r.ps || [r.p], color: r.can ?? 0, cal: true, name: r.name, w: 1, ...o }));

// ---------- line geometry ----------
// points every ~step cm along a path
function dense(p, step = 1.5) {
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step)); for (let k = 1; k <= n; k++) out.push([lerp(ax, bx, k / n), lerp(ay, by, k / n)]); }
  return out;
}
// unit normals to the left of the travel direction
function normals(p, closed) {
  const n = p.length;
  return p.map((_, i) => {
    const a = p[i > 0 ? i - 1 : closed ? n - 2 : 0], b = p[i < n - 1 ? i + 1 : closed ? 1 : n - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
}
// the path moved d cm to its left; d can be a function of the travelled length
function offset(p, d, closed) {
  const N = normals(p, closed); let s = 0;
  return p.map(([x, y], i) => { if (i) s += Math.hypot(x - p[i - 1][0], y - p[i - 1][1]); const q = typeof d === 'function' ? d(s) : d; return [x + N[i][0] * q, y + N[i][1] * q]; });
}
// the two sides of a round-ended band: both lines start and finish in the middle of the ends
function sides(p, r) {
  const N = normals(p), n = p.length - 1;
  const cap = (q, nn, s, t0, t1) => range(9, (i) => { const a = lerp(t0, t1, i / 8), tx = -nn[1], ty = nn[0]; return [q[0] + (nn[0] * s * Math.cos(a) + tx * Math.sin(a)) * r, q[1] + (nn[1] * s * Math.cos(a) + ty * Math.sin(a)) * r]; });
  return [1, -1].map((s) => [...cap(p[0], N[0], s, -PI / 2, 0), ...offset(p, r * s).slice(1, -1), ...cap(p[n], N[n], s, 0, PI / 2)]);
}
// a closed line around a round-ended band, clockwise: left of it is outside
const around = (p, r) => { const [a, b] = sides(p, r); return [...a, ...b.slice(0, -1).reverse()]; };
// the parts of a path that lie inside a raster zone (model strokes only)
function inside(p, Z) {
  const on = ([x, y]) => { const i = Math.round((x - Z.x) * Z.ppc), j = Math.round((y - Z.y) * Z.ppc); return i >= 0 && j >= 0 && i < Z.w && j < Z.h && Z.m[j * Z.w + i]; };
  const out = []; let run = [];
  for (const q of dense(p, 0.5)) { if (on(q)) run.push(q); else { if (run.length > 3) out.push([run[0], run[run.length - 1]]); run = []; } }
  if (run.length > 3) out.push([run[0], run[run.length - 1]]);
  return out;
}

// ---------- fat letter skeletons ----------
const partO = (cx, cy, w, h) => { const q = 2 / 2.6, f = (v) => Math.sign(v) * Math.abs(v) ** q; return range(73, (i) => { const a = -PI / 2 + i / 72 * 2 * PI; return [cx + f(Math.cos(a)) * w / 2, cy + f(Math.sin(a)) * h / 2]; }); };
const partS = (cx, cy, w, h) => [...ell(cx, cy - h / 4, w / 2, h / 4, -0.45, -PI * 1.5, 40), ...ell(cx, cy + h / 4, w / 2, h / 4, -PI / 2, PI - 0.45, 40).slice(1)];
const partU = (cx, cy, w, h) => dense([[cx - w / 2, cy - h / 2], ...ell(cx, cy + h / 2 - w / 2, w / 2, w / 2, PI, 0, 36), [cx + w / 2, cy - h / 2]], 3);
const partI = (cx, cy, h) => dense([[cx, cy - h / 2], [cx, cy + h / 2]], 3);

// ---------- t-outline ----------
function outlineDrill() {
  const { box, can, st, fillS, Sh, BLACK } = K;
  const region = box(332, 134), cy = region.y + region.h / 2, t = 21, h = 68, r = t / 2 + 0.4;
  const O = partO(region.x + 58, cy, 38, h), S = partS(region.x + 129, cy, 34, h), U1 = partU(region.x + 200, cy, 36, h), U2 = partU(region.x + 272, cy, 36, h);
  const [sr, sl] = sides(S, r), [i1, o1] = sides(U1, r), [i2, o2] = sides(U2, r);
  const reps = [
    { name: 'O ulkoa', p: offset(O, r, true) }, { name: 'O sisältä', p: offset(O, -r, true) },
    { name: 'S vasen kylki', p: sl }, { name: 'S oikea kylki', p: sr },
    { name: 'U ulkoa', p: o1 }, { name: 'U sisältä', p: i1 }, { name: 'Toinen U ulkoa', p: o2 }, { name: 'Toinen U sisältä', p: i2 },
  ];
  const f = [O, S, U1, U2].map((p) => Sh.stroke([p], t)), all = Sh.union(...f);
  return {
    region, wall: 'buff', seed: 12, cans: [can(BLACK, 'nyfat'), can('c102', 'superfat'), can('c114', 'superfat'), can('c130', 'superfat'), can('c106', 'superfat')],
    shapes: { band: Sh.stroke(reps.map((q) => q.p), 8), core: Sh.grow(all, -2.6), ...Object.fromEntries(f.map((s, i) => [`f${i}`, Sh.grow(s, -0.6)])) },
    prep: (Z) => [0, 1, 2, 3].flatMap((i) => fillS(Z[`f${i}`], i + 1, { dist: 15, speed: 52, step: 2.8 })),
    phases: [{
      title: `Outline kylmänä × ${reps.length}`, goal: 'Fillit ovat valmiina. Vedä outline suoraan niiden reunaan ilman luonnosta: jokainen kaari ulkoa ja sisältä, yhdellä varmalla vedolla.',
      steps: ['Musta NY Fat, noin 9 cm seinästä', 'Käy veto läpi ilmassa ennen kuin painat: näet, missä käsi jää ahtaalle', 'Lähde liikkeelle ennen suutinta ja päästä irti vasta vauhdissa', 'Ulkokaari isolla liikkeellä, sisäkaari samalla vauhdilla ja pienemmällä säteellä'],
      tips: ['Seiso hartian leveydellä ja anna painon siirtyä jalalta toiselle kaaren mukana. Kun lantio vie, käsi vain seuraa.', 'Katso sinne, minne viiva on menossa, älä suuttimeen.', 'Epäröinti näkyy paksuna kohtana. Reipas veto hieman ohi on parempi kuin tärisevä viiva tasan reunalla.', AGAIN],
      show: { lines: [{ polys: reps.map((q) => q.p), can: 0 }] },
      model: () => reps.map((q) => st(0, q.p, { cap: 'nyfat', dist: 9, speed: 26, pause: 0.35 })),
      checks: [...repRows(reps), { type: 'cover', zone: 'core', color: [1, 2, 3, 4], need: 0.92, name: 'Fill ehjänä', label: 'Fill' }, { type: 'clean', allow: 'band', base: 'band', color: 0, tol: 0.3 }, { type: 'drips', max: 2 }],
    }],
  };
}

// ---------- t-hayvytys ----------
// six rockets: the exhaust fades into the wall, then its yellow core fades into the orange
function fadeDrill() {
  const { box, can, st, fillS, traceS, Sh, BLACK } = K;
  const region = box(330, 160), rockets = range(6, (i) => ({ x: region.x + 32 + i * 53.2, y: region.y + [52, 38, 48, 34, 46, 40][i] }));
  const body = (x, y) => Sh.poly([...ell(x, y - 6, 8, 20, PI, 2 * PI, 24), [x + 8, y + 12], [x - 8, y + 12]]);
  const fins = (x, y) => Sh.union(Sh.poly([[x - 7, y - 2], [x - 15, y + 16], [x - 7, y + 12]]), Sh.poly([[x + 7, y - 2], [x + 15, y + 16], [x + 7, y + 12]]));
  const nose = (x, y) => Sh.minus(Sh.poly([...ell(x, y - 6, 8, 20, PI, 2 * PI, 24)]), Sh.rect(x - 20, y - 14, 40, 60));
  const strip = (q, y0, y1, w = 4.5) => Sh.rect(q.x - w / 2, y0, w, y1 - y0);
  const L1 = 76, L2 = 42, L2Z = 46, y0 = 15;
  const long = rockets.map((q) => [[q.x, q.y + y0], [q.x, q.y + y0 + L1]]), short = rockets.map((q) => [[q.x, q.y + y0], [q.x, q.y + y0 + L2]]);
  const B = Sh.union(...rockets.map((q) => body(q.x, q.y))), F = Sh.union(...rockets.map((q) => fins(q.x, q.y))), Nn = Sh.union(...rockets.map((q) => nose(q.x, q.y)));
  const cone = (p, a, b) => Sh.union(...p.map(([s, e]) => Sh.poly([[s[0] - a, s[1] - 3], [s[0] + a, s[1] - 3], [e[0] + b, e[1] + 4], [e[0] - b, e[1] + 4]])));
  return {
    region, wall: 'buff', seed: 23, cans: [can('c106', 'superfat'), can('c102', 'superfat'), can('g7', 'nyfat'), can('c110', 'nyfat'), can(BLACK, 'skinny'), can('c126', 'universal')],
    shapes: { body: B, fins: F, nose: Nn, hull: Sh.union(B, F), cone1: cone(long, 6, 14), cone2: cone(short, 5, 9), ...Object.fromEntries(rockets.flatMap((q, i) => [[`a${i}`, strip(q, q.y + y0 + 1, q.y + y0 + L1)], [`b${i}`, strip(q, q.y + y0 + 1, q.y + y0 + L2Z, 3)]])) },
    prep: (Z) => [...fillS(Z.fins, 3, { cap: 'nyfat', dist: 9, speed: 30, step: 1.8 }), ...fillS(Z.body, 2, { cap: 'nyfat', dist: 9, speed: 28, step: 1.8 }), ...fillS(Z.nose, 3, { cap: 'nyfat', dist: 8, speed: 26, step: 1.7 }),
      ...traceS(Z.hull, 4, { cap: 'skinny', dist: 9, speed: 24 }), ...rockets.map((q) => st(5, ell(q.x, q.y - 5, 1.8, 1.8, 0, 2 * PI, 12), { cap: 'universal', dist: 9, speed: 12 }))],
    phases: [{
      title: 'Väri seinään × 6', goal: 'Jokainen raketti tarvitsee liekin, joka katoaa seinään. Aloita suuttimen alta läheltä ja vie purkki vedon aikana kauas.',
      steps: ['Oranssi Super Fat, aloita noin 12 cm seinästä heti raketin alta', 'Vedä alas ja paina samalla S: purkki loittonee seinästä', 'Kiihdytä koko matkan ja päästä irti vauhdissa, kun olet noin 45 cm päässä'],
      tips: ['Astu vedon aikana puoli askelta taakse: etäisyys kasvaa tasaisesti, kun koko keho peruuttaa eikä vain ranne.', 'Etäisyys levittää maalin, vauhti ohentaa sen. Häivytykseen tarvitaan molemmat.', 'Jos liekin päähän jää raja, pysähdyit ennen kuin päästit irti.', AGAIN],
      show: { lines: [{ polys: long, can: 0 }] },
      model: () => long.map((p) => st(0, p, { cap: 'superfat', dist: [12, 48], speed: [19, 84], pause: 0.5 })),
      checks: [...rockets.map((q, i) => ({ type: 'fade', zone: `a${i}`, top: 0, bottom: -1, name: `Raketti ${i + 1}`, w: 1 })), { type: 'clean', allow: 'cone1', base: 'cone1', color: 0, tol: 0.3 }, { type: 'drips', max: 1 }],
    }, {
      title: 'Väri väriin × 6', goal: 'Sama liuku keltaisella, puolet lyhyempänä. Keltainen on kirkkain suuttimen alla ja sulaa oranssiin ilman rajaa.',
      steps: ['Keltainen Super Fat (purkki 2), aloita noin 10 cm seinästä', 'Sama liike: alas, taakse ja kiihdyttäen', 'Lopeta oranssin puoliväliin, älä liekin päähän'],
      tips: ['Vaalea sulaa tummempaan, kun viimeinen kolmannes on pelkkää sumua.', 'Maalaa kun oranssi on vielä vähän märkä: värit sekoittuvat pehmeämmin.', 'Hengitä ulos vedon aikana, niin hartia pysyy alhaalla ja liuku tasaisena.'],
      show: { lines: [{ polys: short, can: 1 }] },
      model: () => short.map((p) => st(1, p, { cap: 'superfat', dist: [10, 42], speed: [14, 112], pause: 0.5 })),
      checks: [...rockets.map((q, i) => ({ type: 'fade', zone: `b${i}`, top: 1, bottom: 0, name: `Raketti ${i + 1}`, w: 1 })), { type: 'clean', allow: 'cone1', base: 'cone1', color: 1, tol: 0.3 }, { type: 'drips', max: 1 }],
    }],
  };
}

// ---------- t-3d ----------
// four letter blocks around a painted sun: every shadow falls away from the light
function dirDrill() {
  const { box, can, st, fillS, traceS, Sh, BLACK } = K;
  const region = box(300, 172), cx = region.x + region.w / 2, cy = region.y + region.h / 2, D = [10.5, 9];
  const tee = (x, y, g) => { const W = 25 + g, a = y - 23 - g, b = y - 23 + 17 + g, c = y + 23 + g, s = 8.5 + g; return [[x - W, a], [x + W, a], [x + W, b], [x + s, b], [x + s, c], [x - s, c], [x - s, b], [x - W, b]]; };
  const spots = [{ name: 'Ylös vasemmalle', sx: -1, sy: -1 }, { name: 'Ylös oikealle', sx: 1, sy: -1 }, { name: 'Alas vasemmalle', sx: -1, sy: 1 }, { name: 'Alas oikealle', sx: 1, sy: 1 }]
    .map((q) => ({ ...q, x: cx + q.sx * 88, y: cy + q.sy * 42, v: [q.sx * D[0], q.sy * D[1]] }));
  const face = spots.map((q) => Sh.poly(tee(q.x, q.y, 0))), out = spots.map((q) => Sh.poly(tee(q.x, q.y, 2))), d3 = spots.map((q, i) => Sh.minus(Sh.extrude(out[i], ...q.v), out[i]));
  // corner lines: only the ones that leave the face
  const inPoly = (p, [x, y]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const edges = spots.map((q) => tee(q.x, q.y, 2).filter(([x, y]) => !inPoly(tee(q.x, q.y, 2), [x + q.v[0] * 0.12, y + q.v[1] * 0.12])).map(([x, y]) => [[x + q.v[0] * 0.06, y + q.v[1] * 0.06], [x + q.v[0], y + q.v[1]]]));
  const rays = range(10, (i) => { const a = i / 10 * 2 * PI; return [[cx + Math.cos(a) * 19, cy + Math.sin(a) * 19], [cx + Math.cos(a) * 28, cy + Math.sin(a) * 28]]; });
  // strokes along every edge that faces away from the light
  const shade = (q, Z) => { const p = tee(q.x, q.y, 2); return p.flatMap((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], d = n[0] * q.v[0] + n[1] * q.v[1]; const m = Math.max(2, Math.ceil((d - 3.2) / 2.1)); return d > 0 ? range(m + 1, (k) => lerp(1.5 / d, 1 - 1.7 / d, k / m)).flatMap((f, k) => inside(k % 2 ? [[b[0] + q.v[0] * f, b[1] + q.v[1] * f], [a[0] + q.v[0] * f, a[1] + q.v[1] * f]] : [[a[0] + q.v[0] * f, a[1] + q.v[1] * f], [b[0] + q.v[0] * f, b[1] + q.v[1] * f]], Z)) : []; }); };
  return {
    region, wall: 'buff', seed: 31, cans: [can(BLACK, 'nyfat'), can('c106', 'superfat'), can('c102', 'superfat')],
    shapes: { faces: Sh.union(...face), faceCore: Sh.union(...spots.map((q) => Sh.poly(tee(q.x, q.y, -1)))), rim: Sh.grow(Sh.union(...face), 1), all: Sh.grow(Sh.union(...out, ...d3), 2.2), lines: Sh.stroke(edges.flat(), 5), shade: Sh.union(...d3), sun: Sh.circle(cx, cy, 14), ...Object.fromEntries(d3.map((s, i) => [`d${i}`, s])) },
    prep: (Z) => [...fillS(Z.faces, 1, { dist: 15, speed: 52, step: 2.8 }), ...traceS(Z.rim, 0, { cap: 'nyfat', dist: 7, speed: 26 }), ...fillS(Z.sun, 2, { cap: 'nyfat', dist: 10, speed: 30, step: 1.9 }), ...traceS(Z.sun, 2, { cap: 'nyfat', dist: 7, speed: 26 }), ...rays.map((p) => st(2, p, { cap: 'nyfat', dist: [12, 4], speed: [24, 60] }))],
    phases: [{
      title: 'Särmät neljään suuntaan', goal: 'Valo on keskellä, joten jokaisen T:n varjo lähtee poispäin siitä. Vedä kulmista lyhyet särmät samaan suuntaan ja yhtä pitkinä.',
      steps: ['Musta NY Fat, 6 cm seinästä', 'Yksi T kerrallaan: kaikki särmät samaan suuntaan', 'Jokainen särmä lähtee tarkasti kulmasta'],
      tips: ['Käännä koko käsivarsi suuntaan ja pidä ranne lukossa: kulma pysyy samana jokaisessa vedossa.', 'Ylös osoittavat vedot lähtevät polvista. Jousta alas ennen vetoa ja nouse sen mukana.'],
      show: { lines: [{ polys: edges.flat(), can: 0 }], labels: [{ x: cx - 13, y: cy + 4, text: 'valo' }] },
      model: () => edges.flat().map((p) => st(0, p, { cap: 'nyfat', dist: 6, speed: 24 })),
      checks: [...repRows(spots.map((q, i) => ({ name: q.name, ps: edges[i] }))), { type: 'clean', allow: 'all', base: 'lines', color: 0, tol: 0.4 }, { type: 'drips', max: 2 }],
    }, {
      title: 'Varjot umpeen × 4', goal: 'Täytä jokainen varjo mustalla särmien väliin. Oranssi pinta jää puhtaaksi, ja neljä samaa palikkaa nousee seinästä neljään suuntaan.',
      steps: ['Sama purkki, noin 14 cm', 'Vedot kirjaimen reunan suuntaisesti: ensin reunan viereen, sitten ulommas', 'Lopeta jokainen veto särmään'],
      tips: ['Siirry itse seuraavan T:n eteen. Vinosta kurkottaessa suihku kallistuu ja reuna sumenee.', 'Jos eksyt suunnasta, katso aurinkoon: varjo osoittaa aina siitä pois.', AGAIN],
      show: { zones: d3.map((_, i) => [`d${i}`, 0]) },
      model: (Z) => spots.flatMap((q, i) => shade(q, Z[`d${i}`]).map((p) => st(0, p, { cap: 'nyfat', dist: 14, speed: 28, pause: 0.12 }))),
      checks: [...spots.map((q, i) => ({ type: 'cover', zone: `d${i}`, color: 0, need: 0.9, name: q.name, label: 'Varjo', w: 1 })), { type: 'cover', zone: 'faceCore', color: 1, need: 0.92, name: 'Pinnat puhtaina', label: 'Pinnat', w: 1 }, { type: 'clean', allow: 'all', base: 'shade', color: 0, tol: 0.25 }, { type: 'drips', max: 2 }],
    }],
  };
}

// ---------- t-cutback ----------
// a sloppy outline on KULMA: first the fill colour trims it from the inside, then the background from the outside
function cutDrill() {
  const { box, can, st, fillS, Sh, contours, fitWord, BLACK } = K;
  const region = box(346, 142), L = fitWord('KULMA', { x: region.x + 37, y: region.y + 36, w: region.w - 74, h: 70 }, { gap: 4.3 }), t = 13.5, w = 1;
  const G = L.letters.map((l) => Sh.stroke(l.strokes, t, 'square', 'miter')), S = Sh.union(...G), cy = region.y + region.h / 2;
  const cloud = Sh.union(Sh.stroke([[[region.x + 56, cy + 3], [region.x + region.w - 56, cy + 3]]], 104), ...[[60, -14, 46], [118, -20, 44], [180, -16, 46], [240, -21, 44], [292, -9, 44], [90, 20, 44], [160, 24, 42], [240, 22, 44]].map(([dx, dy, r]) => Sh.circle(region.x + dx, cy + dy, r)));
  const ring = (s, a, b) => Sh.minus(Sh.grow(s, b), Sh.grow(s, a));
  // the hasty hand: the line wanders in and out, and closes where it began
  const sloppy = (p, i) => { const len = p.reduce((a, q, k) => (k ? a + Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) : 0), 0), f = 2 * PI / len, n = Math.round(len / 33), m = Math.round(len / 13); return offset(p, (s) => 0.7 * Math.sin(s * f * n + i * 2) + 0.35 * Math.sin(s * f * m + i), true); };
  const line = ring(S, -0.5, 0.5), trim = (Zr, c) => contours(Zr).map((p) => st(c, p, { cap: 'nyfat', dist: 8, speed: 25, pause: 0.3 }));
  const line$ = { type: 'cover', zone: 'line', color: 0, need: 0.88, name: 'Outline ehjänä', label: 'Musta viiva', w: 2 };
  return {
    region, wall: 'buff', seed: 41, cans: [can(BLACK, 'nyfat'), can('c101', 'nyfat'), can('c114', 'nyfat')],
    shapes: { cloud: Sh.minus(cloud, Sh.grow(S, -2)), S, line, inC: Sh.grow(S, -w - 1.15), outC: Sh.grow(S, w + 1.15), inOk: Sh.grow(S, -0.3), outOk: Sh.minus(Sh.rect(region.x, region.y, region.w, region.h), Sh.grow(S, 0.3)), ...Object.fromEntries(G.flatMap((s, i) => [[`i${i}`, ring(s, -2.7, -1.4)], [`o${i}`, Sh.minus(ring(s, 1.4, 2.7), Sh.grow(S, 1.4))]])) },
    prep: (Z) => [...fillS(Z.cloud, 2, { cap: 'astrofat', dist: 18, speed: 60, step: 3.2 }), ...fillS(Z.S, 1, { cap: 'superfat', dist: 13, speed: 40, step: 1.9 }),
      ...contours(Z.S).map((p, i) => st(0, sloppy(p, i), { cap: 'nyfat', dist: 19, speed: 20 }))],
    phases: [{
      title: 'Sisäreuna fillin värillä × 5', goal: 'Outline on vedetty hätäisesti ja se elää. Leikkaa sen sisäreuna suoraksi fillin värillä, kirjain kerrallaan.',
      steps: ['Vaalea keltainen NY Fat (purkki 2), noin 8 cm seinästä', 'Vedä mustan sisäreunaa pitkin, niin että viivasta jää noin kaksi senttiä', 'Pysähdy kulmaan, käännä asento ja jatka uudella vedolla'],
      tips: ['Tue purkkikättä toisella kädellä ranteesta: reuna rauhoittuu heti.', 'Katso jäljelle jäävää mustaa viivaa, älä keltaista suihkua. Sinä muotoilet viivaa, et täytä.', 'Vedä pitkä sivu yhdellä liikkeellä. Monta lyhyttä korjausta näkyy aaltona.'],
      show: { zones: [['i0', 1], ['i1', 1], ['i2', 1], ['i3', 1], ['i4', 1]] },
      model: (Z) => trim(Z.inC, 1),
      checks: [...G.map((_, i) => ({ type: 'cover', zone: `i${i}`, color: 1, need: 0.9, name: `${L.letters[i].ch} sisältä`, label: 'Reuna', w: 1 })), line$, { type: 'clean', allow: 'inOk', base: 'line', color: 1, tol: 0.4 }, { type: 'drips', max: 2 }],
    }, {
      title: 'Ulkoreuna taustan värillä × 5', goal: 'Sama toiselta puolelta: vie taustan pinkki kiinni viivaan. Kun molemmat reunat ovat suorat, outline on tasapaksu ja terävä.',
      steps: ['Pinkki NY Fat (purkki 3), noin 8 cm', 'Kierrä kirjain ulkopuolelta, sama kahden sentin viiva jää jäljelle', 'Muista myös aan sisäaukko'],
      tips: ['Ulkokulmaan tullaan suoraan ja lähdetään suoraan. Pyöristys syntyy, kun ranne kääntyy liian aikaisin.', 'Astu taakse joka kirjaimen jälkeen. Kahden metrin päästä näet heti, mikä kohta vielä elää.', AGAIN],
      show: { zones: [['o0', 2], ['o1', 2], ['o2', 2], ['o3', 2], ['o4', 2]] },
      model: (Z) => trim(Z.outC, 2),
      checks: [...G.map((_, i) => ({ type: 'cover', zone: `o${i}`, color: 2, need: 0.9, name: `${L.letters[i].ch} ulkoa`, label: 'Reuna', w: 1 })), line$, { type: 'clean', allow: 'outOk', base: 'line', color: 2, tol: 0.4 }, { type: 'drips', max: 2 }],
    }],
  };
}

// ---------- t-pitka ----------
// an evening sea: five lines of more than three metres under a painted sun
function longDrill() {
  const { box, can, st, fillS, traceS, Sh, BLACK } = K;
  const region = box(364, 156), x0 = region.x + 22, x1 = region.x + region.w - 22, hy = region.y + 82, sx = region.x + 236;
  const wave = (y, a, n, ph) => range(161, (i) => { const u = i / 160; return [lerp(x0, x1, u), y + a * Math.sin(u * n * 2 * PI + ph)]; });
  const lines = [{ name: 'Horisontti', p: wave(hy, 0, 1, 0) }, { name: 'Toinen linja', p: wave(hy + 14, 0, 1, 0) }, { name: 'Kolmas linja', p: wave(hy + 28, 0, 1, 0) }, { name: 'Loiva aalto', p: wave(hy + 42.5, 1.8, 3, 0) }, { name: 'Rantaviiva', p: wave(hy + 57.5, 2.6, 4, PI) }];
  const sun = Sh.minus(Sh.circle(sx, hy, 44), Sh.rect(region.x, hy - 2.8, region.w, 80)), core = Sh.minus(Sh.circle(sx, hy, 26), Sh.rect(region.x, hy - 2.8, region.w, 80));
  const bx = region.x + 98, sail = Sh.poly([[bx, hy - 52], [bx, hy - 14], [bx - 25, hy - 14]]), jib = Sh.poly([[bx + 4, hy - 46], [bx + 4, hy - 14], [bx + 21, hy - 14]]), hull = Sh.poly([[bx - 27, hy - 10], [bx + 27, hy - 10], [bx + 19, hy - 2.5], [bx - 19, hy - 2.5]]);
  const gull = (x, y, k) => [ell(x - 4 * k, y, 4 * k, 3 * k, -PI, -0.25, 12), ell(x + 4 * k, y, 4 * k, 3 * k, -PI + 0.25, 0, 12)];
  return {
    region, wall: 'buff', seed: 52, cans: [can('c128', 'superfat'), can('c127', 'superfat'), can('c126', 'superfat'), can('c130', 'superfat'), can('c134', 'superfat'), can('c106', 'superfat'), can('c102', 'superfat'), can('g7', 'nyfat'), can('c110', 'nyfat'), can(BLACK, 'skinny')],
    shapes: { band: Sh.stroke(lines.map((l) => l.p), 11), sun, core, sunIn: Sh.grow(sun, -0.6), coreIn: Sh.grow(core, -0.6), sail: Sh.union(sail, jib), hull, rig: Sh.union(sail, jib, hull) },
    prep: (Z) => [...fillS(Z.sun, 5, { dist: 14, speed: 46, step: 2.5 }), ...traceS(Z.sunIn, 5, { cap: 'nyfat', dist: 9, speed: 30 }), ...fillS(Z.core, 6, { dist: 14, speed: 42, step: 2.3 }), ...traceS(Z.coreIn, 6, { cap: 'nyfat', dist: 9, speed: 30 }), ...fillS(Z.sail, 7, { cap: 'nyfat', dist: 9, speed: 28, step: 1.7 }), ...fillS(Z.hull, 8, { cap: 'nyfat', dist: 8, speed: 26, step: 1.6 }), ...traceS(Z.rig, 9, { cap: 'skinny', dist: 9, speed: 24 }),
      ...[...gull(region.x + 158, region.y + 26, 1), ...gull(region.x + 176, region.y + 36, 0.7), ...gull(region.x + 312, region.y + 24, 0.9)].map((p) => st(9, p, { cap: 'skinny', dist: 9, speed: 26 }))],
    phases: [{
      title: 'Pitkä linja × 5', goal: 'Maalaa meri auringon alle: viisi yli kolmen metrin linjaa, jokainen yhdellä vedolla reunasta reunaan. Käsi ei riitä, joten kävele mukana.',
      steps: ['Super Fat, noin 16 cm seinästä, joka linjalle oma sininen (purkit 1–5)', 'Seiso linjan puolivälissä, katso loppupää ja palaa sitten alkuun', 'Lähde kävelemään ensin, paina suutin vasta liikkeessä', 'Vedä kolme suoraa ja kaksi loivaa aaltoa ylhäältä alas'],
      tips: ['Kävele sivuttain polvet pehmeinä, jalka toisen viereen. Ristiaskel keinuttaa viivaa.', 'Lukitse kyynärpää kylkeen ja anna kehon kuljettaa purkkia: korkeus pysyy itsestään.', 'Katse viivan loppupäähän. Käsi menee sinne, minne silmä katsoo.', 'Hengitä ulos koko matkan. Pidätetty hengitys tuntuu viivassa puolivälin jälkeen.', AGAIN],
      show: { lines: lines.map((l, i) => ({ polys: [l.p], can: i })) },
      model: () => lines.map((l, i) => st(i, l.p, { cap: 'superfat', dist: 16, speed: 36, pause: 0.5 })),
      checks: [...repRows(lines.map((l, i) => ({ ...l, can: i }))), { type: 'strokeCount', n: 5, name: 'Yhdellä vedolla', w: 2 }, { type: 'clean', allow: 'band', base: 'band', color: [0, 1, 2, 3, 4], tol: 0.3 }, { type: 'drips', max: 2 }],
    }],
  };
}

// ---------- t-kiilto ----------
// LOISTO in candy red: a dash, a dot and stars where the light hits
function shineDrill() {
  const { box, can, st, fillS, traceS, Sh, dotS, BLACK } = K;
  const region = box(350, 140), t = 20, h = 64, cy = region.y + region.h / 2 + 3, y0 = cy - h / 2, y1 = cy + h / 2, e = 5.2, X = [27, 98, 151, 199, 262, 326].map((v) => region.x + v - 2);
  const O1 = partO(X[1], cy, 38, h), O2 = partO(X[5] - 8, cy, 38, h), S = partS(X[3], cy, 34, h), so = offset(S, -e);
  const oDash = (O) => { const q = offset(O, e, true); return [q.slice(53, 68).reverse(), q[47]]; };
  const [d1, p1] = oDash(O1), [d2, p2] = oDash(O2), Lx = X[0] - 6, Tx = X[4] - 5;
  const parts = [
    { ch: 'L', s: [dense([[Lx, y0], [Lx, y1], [Lx + 27, y1]], 3)], d: [[Lx - e, y0 - 1], [Lx - e, y0 + 34]], p: [Lx - e, y0 + 42] },
    { ch: 'O', s: [O1], d: d1, p: p1 }, { ch: 'I', s: [partI(X[2], cy, h)], d: [[X[2] - e, y0 - 1], [X[2] - e, y0 + 34]], p: [X[2] - e, y0 + 42] },
    { ch: 'S', s: [S], d: so.slice(13, 26), p: so[30] },
    { ch: 'T', s: [[[Tx - 18, y0], [Tx + 18, y0]], [[Tx, y0], [Tx, y1]]], d: [[Tx - 19, y0 - e], [Tx + 6, y0 - e]], p: [Tx + 14, y0 - e] },
    { ch: 'viimeinen O', s: [O2], d: d2, p: p2 },
  ];
  const G = Sh.union(...parts.map((q) => Sh.stroke(q.s, t)));
  const stars = [[Lx - 8.5, y0 - 8], [X[1] + 21, y0 - 5], [X[3] - 19, y1 - 9], [Tx + 27, y0 - 7], [X[5] + 14, y1 + 3]];
  const rays = ([x, y]) => [[0, -8], [0, 8], [-6, 0], [6, 0]].map(([a, b]) => [[x, y], [x + a, y + b]]);
  const starM = (c, q) => [st(c, [[q[0] - 0.2, q[1]], [q[0] + 0.2, q[1]]], { cap: 'superskinny', dist: 16, speed: 1.6, pause: 0.12 }), ...rays(q).map((p) => st(c, p, { cap: 'superskinny', dist: [13, 4], speed: [11, 30], pause: 0.12 }))];
  const dots = parts.map((q) => q.p);
  return {
    region, wall: 'buff', seed: 63, cans: [can('g7', 'skinny'), can('g7', 'superskinny'), can('c110', 'superfat'), can('c111', 'nyfat'), can(BLACK, 'nyfat')],
    shapes: { G, shade: Sh.rim(G, 5, PI / 4), rim: Sh.grow(G, 0.9), dash: Sh.stroke(parts.map((q) => q.d), 4), dotA: Sh.union(Sh.stroke(parts.map((q) => q.d), 4), ...dots.map((p) => Sh.circle(...p, 2.6))), starA: Sh.union(...stars.map((p) => Sh.union(Sh.stroke(rays(p), 3.4), Sh.circle(...p, 3)))), all: Sh.union(Sh.stroke(parts.map((q) => q.d), 4), ...dots.map((p) => Sh.circle(...p, 2.6)), ...stars.map((p) => Sh.union(Sh.stroke(rays(p), 3.4), Sh.circle(...p, 3)))), ...Object.fromEntries(stars.map((p, i) => [`s${i}`, Sh.union(Sh.stroke(rays(p).map(([a, b]) => [a, [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]]), 0.5))])) },
    prep: (Z) => [...fillS(Z.G, 2, { dist: 14, speed: 48, step: 2.6 }), ...fillS(Z.shade, 3, { cap: 'nyfat', dist: 9, speed: 34, step: 1.8 }), ...traceS(Z.rim, 4, { cap: 'nyfat', dist: 9, speed: 26 })],
    phases: [{
      title: 'Viivat × 6', goal: 'Valo tulee ylhäältä vasemmalta. Vedä jokaisen kirjaimen valon puolelle yksi ohut, reunan suuntainen valoviiva.',
      steps: ['Valkoinen Skinny, noin 12 cm seinästä', 'Pidä viiva saman matkan päässä reunasta koko matkan', 'Yksi veto kirjainta kohti, reipas vauhti'],
      tips: ['Tue pikkurilli toiseen käteen ja hengitä ulos vedon ajan. Ohut viiva näyttää jokaisen värinän.', 'Seuraa silmällä kirjaimen reunaa, älä omaa viivaasi. Silloin väli pysyy samana.'],
      show: { lines: [{ polys: parts.map((q) => q.d), can: 0 }] },
      model: () => parts.map((q) => st(0, q.d, { cap: 'skinny', dist: 12, speed: 21, pause: 0.35 })),
      checks: [...repRows(parts.map((q) => ({ name: q.ch === 'viimeinen O' ? 'Viimeinen O' : `${q.ch} valoviiva`, p: q.d })), { search: 2.5 }), { type: 'clean', allow: 'dash', base: 'dash', color: 0, tol: 0.4 }, { type: 'drips', max: 1 }],
    }, {
      title: 'Pisteet × 6', goal: 'Jokaisen viivan jatkeeksi yksi piste. Pieni väli viivan ja pisteen välissä saa pinnan näyttämään märältä.',
      steps: ['Sama Skinny, noin 17 cm: kauempaa piste levenee', 'Tähtää ensin, pysäytä käsi ja napauta: noin kolmasosa sekuntia', 'Kaikki pisteet samankokoisia'],
      tips: ['Paina sormella, älä kädellä. Jos ranne nykäisee, pisteestä tulee pilkku.', 'Ravista purkki ennen pisteitä ja testaa suutin pahviin, niin ensimmäinen piste ei roisku.'],
      show: { lines: [{ polys: dots.map((p) => range(17, (i) => [p[0] + Math.cos(i / 8 * PI) * 1.2, p[1] + Math.sin(i / 8 * PI) * 1.2])), can: 0 }] },
      model: () => dots.map((p) => dotS(0, p, { cap: 'skinny', dist: 17, speed: 0.8 })),
      checks: [...parts.map((q, i) => ({ type: 'dots', points: [dots[i]], color: 0, r: 0.9, name: q.ch === 'viimeinen O' ? 'Viimeinen O' : `${q.ch} piste`, label: 'Piste', w: 1 })), { type: 'clean', allow: 'dotA', base: 'dotA', color: 0, tol: 0.25 }, { type: 'drips', max: 1 }],
    }, {
      title: 'Tähdet × 5', goal: 'Viisi tähteä kulmiin, joihin valo osuu kovimmin: ensin keskipiste, sitten neljä sädettä ulospäin.',
      steps: ['Super Skinny (purkki 2), aloita noin 13 cm seinästä', 'Napauta keskelle piste', 'Vedä säteet keskeltä ulos: kiihdytä ja tuo purkki samalla lähelle (W)', 'Pystysäteet pidempinä, vaakasäteet lyhyempinä'],
      tips: ['Säde ohenee, kun vauhti kasvaa loppua kohti. Heilauta ranteesta ja päästä irti liikkeessä.', 'Viisi tähteä riittää koko sanaan. Kun kaikki kiiltää, mikään ei kiillä.', AGAIN],
      show: { lines: [{ polys: stars.flatMap(rays), can: 1 }] },
      model: () => stars.flatMap((q) => starM(1, q)),
      checks: [...stars.map((_, i) => ({ type: 'cover', zone: `s${i}`, color: 1, need: 0.75, name: `Tähti ${i + 1}`, label: 'Säteet', w: 1 })), { type: 'clean', allow: 'all', base: 'all', color: 1, tol: 0.25 }, { type: 'drips', max: 1 }],
    }],
  };
}

const IDS = ['t-outline', 't-hayvytys', 't-3d', 't-cutback', 't-pitka', 't-kiilto'];
export default {
  lessons: [
    { id: 't-outline', track: 'path', level: 0, title: 'Outline kylmänä', short: 'Neljä valmista filliä ja kahdeksan varmaa vetoa: jokainen kaari ulkoa ja sisältä.', drill: true, build: outlineDrill },
    { id: 't-hayvytys', track: 'path', level: 0, title: 'Häivytysliuku', short: 'Kuusi rakettia: liekki häipyy seinään ja keltainen oranssiin.', drill: true, build: fadeDrill },
    { id: 't-3d', track: 'path', level: 0, title: '3D-suunnat', short: 'Sama T neljästi: varjo lähtee aina valosta poispäin.', drill: true, build: dirDrill },
    { id: 't-cutback', track: 'path', level: 0, title: 'Terävöitys', short: 'Hätäinen outline siistiksi: fillin väri leikkaa sisältä, taustan väri ulkoa.', drill: true, build: cutDrill },
    { id: 't-pitka', track: 'path', level: 0, title: 'Pitkä linja', short: 'Viisi yli kolmen metrin linjaa: kävele seinän viertä ja maalaa meri.', drill: true, build: longDrill },
    { id: 't-kiilto', track: 'path', level: 0, title: 'Valopisteet', short: 'Viiva, piste ja tähti: valkoinen kiilto kuuteen kirjaimeen.', drill: true, build: shineDrill },
  ],
  styles: [],
  after: { 't-kirjain': IDS },
  styleAfter: {}, groups: Object.fromEntries(IDS.map((id) => [id, 'Toistot'])), styleGroups: [],
};
