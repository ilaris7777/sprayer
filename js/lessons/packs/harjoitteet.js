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
  const { box, can, st, fillS, traceS, Sh, BLACK, WHITE } = K;
  const region = box(330, 150), rockets = range(6, (i) => ({ x: region.x + 32 + i * 53.2, y: region.y + [44, 30, 40, 26, 38, 32][i] }));
  const body = (x, y) => Sh.poly([...ell(x, y - 6, 8, 20, PI, 2 * PI, 24), [x + 8, y + 12], [x - 8, y + 12]]);
  const fins = (x, y) => Sh.union(Sh.poly([[x - 7, y - 2], [x - 15, y + 16], [x - 7, y + 12]]), Sh.poly([[x + 7, y - 2], [x + 15, y + 16], [x + 7, y + 12]]));
  const nose = (x, y) => Sh.minus(Sh.poly([...ell(x, y - 6, 8, 20, PI, 2 * PI, 24)]), Sh.rect(x - 20, y - 14, 40, 60));
  const strip = (q, y0, y1, w = 4.5) => Sh.rect(q.x - w / 2, y0, w, y1 - y0);
  const L1 = 76, L2 = 40, y0 = 15;
  const long = rockets.map((q) => [[q.x, q.y + y0], [q.x, q.y + y0 + L1]]), short = rockets.map((q) => [[q.x, q.y + y0], [q.x, q.y + y0 + L2]]);
  const B = Sh.union(...rockets.map((q) => body(q.x, q.y))), F = Sh.union(...rockets.map((q) => fins(q.x, q.y))), Nn = Sh.union(...rockets.map((q) => nose(q.x, q.y)));
  const cone = (p, a, b) => Sh.union(...p.map(([s, e]) => Sh.poly([[s[0] - a, s[1] - 3], [s[0] + a, s[1] - 3], [e[0] + b, e[1] + 4], [e[0] - b, e[1] + 4]])));
  return {
    region, wall: 'buff', seed: 23, cans: [can('c106', 'superfat'), can('c102', 'superfat'), can(WHITE, 'nyfat'), can('c110', 'nyfat'), can(BLACK, 'skinny'), can('c126', 'universal')],
    shapes: { body: B, fins: F, nose: Nn, hull: Sh.union(B, F), cone1: cone(long, 6, 14), cone2: cone(short, 5, 9), ...Object.fromEntries(rockets.flatMap((q, i) => [[`a${i}`, strip(q, q.y + y0 + 1, q.y + y0 + L1)], [`b${i}`, strip(q, q.y + y0 + 1, q.y + y0 + L2)]])) },
    prep: (Z) => [...fillS(Z.fins, 3, { cap: 'nyfat', dist: 9, speed: 30, step: 1.8 }), ...fillS(Z.body, 2, { cap: 'nyfat', dist: 9, speed: 28, step: 1.8 }), ...fillS(Z.nose, 3, { cap: 'nyfat', dist: 8, speed: 26, step: 1.7 }),
      ...traceS(Z.hull, 4, { cap: 'skinny', dist: 9, speed: 24 }), ...rockets.map((q) => st(5, ell(q.x, q.y - 5, 1.8, 1.8, 0, 2 * PI, 12), { cap: 'universal', dist: 9, speed: 12 }))],
    phases: [{
      title: 'Väri seinään × 6', goal: 'Jokainen raketti tarvitsee liekin, joka katoaa seinään. Aloita suuttimen alta läheltä ja vie purkki vedon aikana kauas.',
      steps: ['Oranssi Super Fat, aloita noin 12 cm seinästä heti raketin alta', 'Vedä alas ja paina samalla S: purkki loittonee seinästä', 'Kiihdytä koko matkan ja päästä irti vauhdissa, kun olet noin 45 cm päässä'],
      tips: ['Astu vedon aikana puoli askelta taakse: etäisyys kasvaa tasaisesti, kun koko keho peruuttaa eikä vain ranne.', 'Etäisyys levittää maalin, vauhti ohentaa sen. Häivytykseen tarvitaan molemmat.', 'Jos liekin päähän jää raja, pysähdyit ennen kuin päästit irti.', AGAIN],
      show: { lines: [{ polys: long, can: 0 }] },
      model: () => long.map((p) => st(0, p, { cap: 'superfat', dist: [12, 48], speed: [20, 95], pause: 0.5 })),
      checks: [...rockets.map((q, i) => ({ type: 'fade', zone: `a${i}`, top: 0, bottom: -1, name: `Raketti ${i + 1}`, w: 1 })), { type: 'clean', allow: 'cone1', base: 'cone1', color: 0, tol: 0.3 }, { type: 'drips', max: 1 }],
    }, {
      title: 'Väri väriin × 6', goal: 'Sama liuku keltaisella, puolet lyhyempänä. Keltainen on kirkkain suuttimen alla ja sulaa oranssiin ilman rajaa.',
      steps: ['Keltainen Super Fat (purkki 2), aloita noin 10 cm seinästä', 'Sama liike: alas, taakse ja kiihdyttäen', 'Lopeta oranssin puoliväliin, älä liekin päähän'],
      tips: ['Vaalea sulaa tummempaan, kun viimeinen kolmannes on pelkkää sumua.', 'Maalaa kun oranssi on vielä vähän märkä: värit sekoittuvat pehmeämmin.', 'Hengitä ulos vedon aikana, niin hartia pysyy alhaalla ja liuku tasaisena.'],
      show: { lines: [{ polys: short, can: 1 }] },
      model: () => short.map((p) => st(1, p, { cap: 'superfat', dist: [10, 40], speed: [16, 80], pause: 0.5 })),
      checks: [...rockets.map((q, i) => ({ type: 'fade', zone: `b${i}`, top: 1, bottom: 0, name: `Raketti ${i + 1}`, w: 1 })), { type: 'clean', allow: 'cone1', base: 'cone1', color: 1, tol: 0.3 }, { type: 'drips', max: 1 }],
    }],
  };
}

// ---------- t-3d ----------
// four letter blocks around a painted sun: every shadow falls away from the light
function dirDrill() {
  const { box, can, st, fillS, traceS, Sh, BLACK } = K;
  const region = box(300, 172), cx = region.x + region.w / 2, cy = region.y + region.h / 2, D = [13, 11];
  const tee = (x, y, g) => { const W = 25 + g, a = y - 23 - g, b = y - 23 + 17 + g, c = y + 23 + g, s = 8.5 + g; return [[x - W, a], [x + W, a], [x + W, b], [x + s, b], [x + s, c], [x - s, c], [x - s, b], [x - W, b]]; };
  const spots = [{ name: 'Ylös vasemmalle', sx: -1, sy: -1 }, { name: 'Ylös oikealle', sx: 1, sy: -1 }, { name: 'Alas vasemmalle', sx: -1, sy: 1 }, { name: 'Alas oikealle', sx: 1, sy: 1 }]
    .map((q) => ({ ...q, x: cx + q.sx * 88, y: cy + q.sy * 42, v: [q.sx * D[0], q.sy * D[1]] }));
  const face = spots.map((q) => Sh.poly(tee(q.x, q.y, 0))), out = spots.map((q) => Sh.poly(tee(q.x, q.y, 2))), d3 = spots.map((q, i) => Sh.minus(Sh.extrude(out[i], ...q.v), out[i]));
  // corner lines: only the ones that leave the face
  const inPoly = (p, [x, y]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const edges = spots.map((q) => tee(q.x, q.y, 2).filter(([x, y]) => !inPoly(tee(q.x, q.y, 2), [x + q.v[0] * 0.12, y + q.v[1] * 0.12])).map(([x, y]) => [[x + q.v[0] * 0.06, y + q.v[1] * 0.06], [x + q.v[0], y + q.v[1]]]));
  const rays = range(10, (i) => { const a = i / 10 * 2 * PI; return [[cx + Math.cos(a) * 19, cy + Math.sin(a) * 19], [cx + Math.cos(a) * 28, cy + Math.sin(a) * 28]]; });
  // strokes along every edge that faces away from the light
  const shade = (q, Z) => { const p = tee(q.x, q.y, 2); return p.flatMap((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], d = n[0] * q.v[0] + n[1] * q.v[1]; return d > 0 ? [2.1 / d, 0.5, 1 - 1.9 / d].flatMap((f, k) => inside(k % 2 ? [[b[0] + q.v[0] * f, b[1] + q.v[1] * f], [a[0] + q.v[0] * f, a[1] + q.v[1] * f]] : [[a[0] + q.v[0] * f, a[1] + q.v[1] * f], [b[0] + q.v[0] * f, b[1] + q.v[1] * f]], Z)) : []; }); };
  return {
    region, wall: 'buff', seed: 31, cans: [can(BLACK, 'nyfat'), can('c106', 'superfat'), can('c102', 'superfat')],
    shapes: { faces: Sh.union(...face), faceCore: Sh.union(...spots.map((q) => Sh.poly(tee(q.x, q.y, -1)))), rim: Sh.grow(Sh.union(...face), 1), all: Sh.grow(Sh.union(...out, ...d3), 2.2), lines: Sh.stroke(edges.flat(), 5), shade: Sh.union(...d3), sun: Sh.circle(cx, cy, 14), ...Object.fromEntries(d3.map((s, i) => [`d${i}`, s])) },
    prep: (Z) => [...fillS(Z.faces, 1, { dist: 15, speed: 52, step: 2.8 }), ...traceS(Z.rim, 0, { cap: 'nyfat', dist: 7, speed: 26 }), ...fillS(Z.sun, 2, { dist: 14, speed: 50, step: 2.8 }), ...rays.map((p) => st(2, p, { cap: 'nyfat', dist: [12, 4], speed: [24, 60] }))],
    phases: [{
      title: 'Särmät neljään suuntaan', goal: 'Valo on keskellä, joten jokaisen T:n varjo lähtee poispäin siitä. Vedä kulmista lyhyet särmät samaan suuntaan ja yhtä pitkinä.',
      steps: ['Musta NY Fat, 6 cm seinästä', 'Yksi T kerrallaan: kaikki särmät samaan suuntaan', 'Jokainen särmä lähtee tarkasti kulmasta'],
      tips: ['Käännä koko käsivarsi suuntaan ja pidä ranne lukossa: kulma pysyy samana jokaisessa vedossa.', 'Ylös osoittavat vedot lähtevät polvista. Jousta alas ennen vetoa ja nouse sen mukana.'],
      show: { lines: [{ polys: edges.flat(), can: 0 }], labels: [{ x: cx - 13, y: cy + 4, text: 'valo' }] },
      model: () => edges.flat().map((p) => st(0, p, { cap: 'nyfat', dist: 6, speed: 24 })),
      checks: [...repRows(spots.map((q, i) => ({ name: q.name, ps: edges[i] }))), { type: 'clean', allow: 'all', base: 'lines', color: 0, tol: 0.4 }, { type: 'drips', max: 2 }],
    }, {
      title: 'Varjot umpeen × 4', goal: 'Täytä jokainen varjo mustalla särmien väliin. Oranssi pinta jää puhtaaksi, ja neljä samaa palikkaa nousee seinästä neljään suuntaan.',
      steps: ['Sama purkki, noin 12 cm', 'Vedot kirjaimen reunan suuntaisesti: ensin reunan viereen, sitten ulommas', 'Lopeta jokainen veto särmään'],
      tips: ['Siirry itse seuraavan T:n eteen. Vinosta kurkottaessa suihku kallistuu ja reuna sumenee.', 'Jos eksyt suunnasta, katso aurinkoon: varjo osoittaa aina siitä pois.', AGAIN],
      show: { zones: d3.map((_, i) => [`d${i}`, 0]) },
      model: (Z) => spots.flatMap((q, i) => shade(q, Z[`d${i}`]).map((p) => st(0, p, { cap: 'nyfat', dist: 12, speed: 26, pause: 0.12 }))),
      checks: [...spots.map((q, i) => ({ type: 'cover', zone: `d${i}`, color: 0, need: 0.9, name: q.name, label: 'Varjo', w: 1 })), { type: 'cover', zone: 'faceCore', color: 1, need: 0.92, name: 'Pinnat puhtaina', label: 'Pinnat', w: 1 }, { type: 'clean', allow: 'all', base: 'shade', color: 0, tol: 0.25 }, { type: 'drips', max: 2 }],
    }],
  };
}

export default {
  lessons: [
    { id: 't-outline', track: 'path', level: 0, title: 'Outline kylmänä', short: 'Neljä valmista filliä ja kahdeksan varmaa vetoa: jokainen kaari ulkoa ja sisältä.', drill: true, build: outlineDrill },
    { id: 't-hayvytys', track: 'path', level: 0, title: 'Häivytysliuku', short: 'Kuusi rakettia: liekki häipyy seinään ja keltainen oranssiin.', drill: true, build: fadeDrill },
    { id: 't-3d', track: 'path', level: 0, title: '3D-suunnat', short: 'Sama T neljästi: varjo lähtee aina valosta poispäin.', drill: true, build: dirDrill },
  ],
  styles: [],
  after: { 't-kirjain': ['t-outline', 't-hayvytys', 't-3d'] },
  styleAfter: {}, groups: { 't-outline': 'Toistot', 't-hayvytys': 'Toistot', 't-3d': 'Toistot' }, styleGroups: [],
};
