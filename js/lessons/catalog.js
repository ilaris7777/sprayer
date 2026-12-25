import { Sh, hatch, contours, pickPoints } from './shapes.js';
import { fitWord, layoutWord, cleanWord } from './font.js';
import { newLayer, fillPolygon, ellipsePts, addBridges, GRID } from '../tools/stencil-grid.js';
import { PACKS } from './packs/index.js';

// Lessons. Techniques follow the sources in project memory (graffiti-wiki
// learning path, beginner guides on can control, the Graffiti ABC guide):
// can control first, then letters, then piece techniques, then special
// paints. Bigger lessons build one piece step by step; every step has a
// model, guides and its own grade.
//
// build(ctx) -> { region, wall, seed, cans, shapes, prep?, phases: [phase] }
// phase: { title, goal, steps, tips, show: { zones: [[key, can]], lines: [{polys, can, label}], labels, dots },
//          model(Z) -> strokes, checks: [...] }
// Coordinates are wall cm (wall 400 x 200).

const box = (w, h, dx = 0, dy = 0) => ({ x: Math.round((400 - w) / 2 + dx), y: Math.round((200 - h) / 2 + dy), w, h });
const can = (colorId, capId = 'universal', line = 'matte', shake = 1) => ({ colorId, capId, line, shake });
const tool = (colorId, id) => ({ colorId, capId: id, line: 'matte', shake: 1 });
// tilt in degrees from perpendicular, tdir in degrees: the side the mist spreads to (0 right, 90 down)
const st = (c, pts, o = {}) => ({ can: c, pts, cap: o.cap, dist: o.dist ?? 15, speed: o.speed ?? 25, flow: o.flow, pause: o.pause, ...(o.tilt ? { tilt: o.tilt * Math.PI / 180, tiltDir: (o.tdir ?? 90) * Math.PI / 180 } : {}) });
const fillS = (R, c, o = {}) => hatch(R, o.step ?? 2.6, { pad: o.pad ?? 0, fromTop: o.fromTop }).map((p) => st(c, p, { cap: 'superfat', dist: 20, speed: 38, ...o }));
const traceS = (R, c, o = {}) => contours(R).map((p) => st(c, p, { cap: 'nyfat', dist: 15, speed: 16, ...o }));
const outlineOpts = (ow) => ({ cap: 'nyfat', dist: Math.max(4, Math.min(24, 5 + (ow - 2.3) * 10)), speed: 21 });
const starS = (pts, c) => pts.flatMap(([x, y]) => [st(c, [[x - 1.8, y], [x + 1.8, y]], { cap: 'superskinny', dist: 5, speed: 14, pause: 0.05 }), st(c, [[x, y - 2.4], [x, y + 2.4]], { cap: 'superskinny', dist: 5, speed: 14 })]);
const H = (x0, x1, y) => [[x0, y], [x1, y]];
// roller / brush strokes: the virtual hand dips before each stroke when dip is set
const wetS = (c, pts, o = {}) => ({ can: c, pts, speed: o.speed ?? 34, pause: o.pause ?? 0.3, dip: o.dip ?? true });
// lengthen a path at both ends (a roller has to run past the corner to fill it)
function extendEnds(p, d) {
  const ext = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * d, a[1] + (a[1] - b[1]) / l * d]; };
  return [ext(p[0], p[1]), ...p.slice(1, -1), ext(p[p.length - 1], p[p.length - 2])];
}
// split long paths so a brush can be dipped before it runs dry
function chunk(p, max) {
  const out = []; let cur = [p[0]], len = 0;
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    cur.push(p[i]); len += l;
    if (len > max && i < p.length - 1) { out.push(cur); cur = [p[i - 1], p[i]]; len = 0; }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}
const brushTrace = (R, c, o = {}) => contours(R).flatMap((p) => chunk(p, o.max ?? 110)).map((p) => wetS(c, p, { speed: o.speed ?? 16 }));
// roller passes over a rectangle: vertical passes, one stroke each, slight overlap
function rollRect(r, c, w, o = {}) {
  const out = [], n = Math.max(1, Math.ceil((r.w - w * 0.15) / (w * 0.82)));
  const stepX = n > 1 ? (r.w - w) / (n - 1) : 0;
  for (let k = 0; k < n; k++) {
    const x = r.x + w / 2 + k * stepX, a = [x, r.y + 0.5], b = [x, r.y + r.h - 0.5];
    out.push(wetS(c, k % 2 ? [b, a] : [a, b], { speed: o.speed ?? 38, dip: k % (o.every ?? 2) === 0 }));
  }
  return out;
}

// ---------- letter sets ----------
function bubbleSet(word, bx, o = {}) {
  const L = fitWord(word, { x: bx.x + bx.w * 0.1, y: bx.y + bx.h * 0.16, w: bx.w * 0.72, h: bx.h * 0.56 }, { gap: 0.9, slant: o.slant ?? 0.08 });
  const h = L.h, t = h * 0.34, ow = Math.max(2.6, h * 0.06);
  const S = Sh.stroke(L.strokes, t);
  const O = Sh.grow(S, ow);
  const sd = o.shadow ?? [h * 0.08, h * 0.09];
  return {
    L, h, t, ow, letters: L.strokes,
    fill: S, outer: O, outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), sketch: Sh.minus(Sh.grow(S, 1.2), Sh.grow(S, -1.2)),
    shadow: Sh.minus(Sh.extrude(O, sd[0], sd[1]), O), hl: Sh.minus(Sh.rim(S, h * 0.075), Sh.rim(S, h * 0.03)), hlc: Sh.rim(S, h * 0.05),
  };
}
function blockSet(word, bx, o = {}) {
  const L = fitWord(word, { x: bx.x + bx.w * 0.08, y: bx.y + bx.h * 0.14, w: bx.w * 0.74, h: bx.h * 0.58 }, { gap: o.gap ?? 2.9, slant: o.slant ?? 0 });
  const h = L.h, t = h * (o.t ?? 0.2), ow = Math.max(2.4, h * 0.045);
  const S = Sh.stroke(L.strokes, t, 'square', 'miter');
  const O = Sh.grow(S, ow);
  const d3 = Sh.minus(Sh.extrude(O, h * 0.11, h * 0.09), O);
  const all = Sh.union(O, d3);
  return {
    L, h, t, ow, letters: L.strokes,
    fill: S, outer: O, outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), sketch: Sh.minus(Sh.grow(S, 1.2), Sh.grow(S, -1.2)),
    d3, all, d3line: Sh.minus(Sh.grow(all, ow * 0.9), all), d3c: Sh.grow(all, ow * 0.45),
    hl: Sh.minus(Sh.rim(S, h * 0.06), Sh.rim(S, h * 0.022)), hlc: Sh.rim(S, h * 0.04),
    so: Sh.minus(Sh.grow(all, ow * 0.9 + 3.2), Sh.grow(all, ow * 0.9)), soc: Sh.grow(all, ow * 0.9 + 1.6),
  };
}
// arrows from the free ends of letter strokes (semi-wild)
function arrowsFor(L, h, every = 2) {
  const out = [];
  L.letters.forEach((lt, i) => {
    if (i % every) return;
    const s = lt.strokes[lt.strokes.length - 1]; const a = s[s.length - 2], b = s[s.length - 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    const len = h * 0.28, tip = [b[0] + ux * len, b[1] + uy * len], base = [b[0] + ux * len * 0.45, b[1] + uy * len * 0.45], wd = h * 0.17;
    out.push(Sh.stroke([[b, base]], h * 0.1, 'butt'), Sh.poly([[base[0] - uy * wd, base[1] + ux * wd], tip, [base[0] + uy * wd, base[1] - ux * wd]]));
  });
  return out;
}

// ---------- phase builders shared by step-by-step lessons ----------
const P = {
  sketch: (c, L, extra = {}) => ({
    title: 'Luonnos', goal: 'Luonnostele kirjainten ääriviivat ohuella, vaalealla viivalla. Luonnos jää fillin alle.',
    steps: ['Valitse vaalea purkki ja skinny-cap', 'Pidä 8–12 cm etäisyys ja liiku tasaisesti', 'Seuraa katkoviivaa yhtenäisinä vetoina'],
    tips: ['Luonnos saa olla kevyt: se peittyy myöhemmin.', 'Kirjainten rungot ensin, sitten kaaret.'],
    show: { zones: [['sketch', c]] }, model: (Z) => traceS(Z.fill, c, { cap: 'skinny', dist: 12, speed: 24 }),
    checks: [{ type: 'cover', zone: 'sketch', color: c, need: 0.25, w: 2, label: 'Luonnosviiva' }, { type: 'clean', allow: 'g3fill', base: 'fill', color: c, tol: 0.12 }, { type: 'drips', max: 2 }],
    ...extra,
  }),
  fill: (c, extra = {}) => ({
    title: 'Fill', goal: 'Täytä kirjaimet tasaisesti leveällä capilla. Reunan yli saa mennä vähän: outline siistii sen.',
    steps: ['Valitse fill-väri ja fat cap', 'Aloita alhaalta ja nouse ylöspäin vaakavedoin', 'Limitä vedot puoliksi, pidä 15–25 cm'],
    tips: ['Fill alhaalta ylös: valumat eivät valu tuoreen maalin päälle.', 'Ohuet kerrokset peittävät paremmin kuin yksi paksu.'],
    show: { zones: [['fill', c]] }, model: (Z) => fillS(Z.fill, c, { step: 2.6 }),
    checks: [{ type: 'cover', zone: 'fill', color: c, need: 0.9, w: 3, label: 'Fill' }, { type: 'clean', allow: 'gOuter', base: 'fill', color: c, tol: 0.15 }, { type: 'drips', max: 2 }],
    ...extra,
  }),
  fade: (cTop, cBot, extra = {}) => ({
    title: 'Häivytetty fill', goal: 'Tumma väri kirjainten alaosaan, vaalea yläosaan ja keskelle pehmeä liuku.',
    steps: ['Tumma purkki: täytä alaosa', 'Vaalea purkki: täytä yläosa', 'Sumuta värien raja kauempaa (25–35 cm) soft-capilla'],
    tips: ['Tumma alas, vaalea ylös: kirjain näyttää valaistulta.', 'Liukuun kannattaa käyttää soft-capia ja nopeaa liikettä.'],
    show: { zones: [['fill', cTop]] },
    model: (Z) => [...fillS(Z.fillLow, cBot, { step: 2.6 }), ...fillS(Z.fillHigh, cTop, { step: 2.6, fromTop: true }), ...blend(Z.fillMid, cTop, cBot)],
    checks: [{ type: 'cover', zone: 'fill', color: [cTop, cBot], need: 0.9, w: 2, label: 'Fill' }, { type: 'fade', zone: 'fill', top: cTop, bottom: cBot, w: 2 }, { type: 'clean', allow: 'gOuter', base: 'fill', color: [cTop, cBot], tol: 0.15 }, { type: 'drips', max: 2 }],
    ...extra,
  }),
  outline: (c, ow, extra = {}) => ({
    title: 'Outline', goal: 'Vedä terävä outline kirjainten ympärille ja sisäaukkoihin. Sama paksuus koko matkalta.',
    steps: ['Valitse musta ja NY Fat- tai pocket-cap', 'Purkki kohtisuoraan seinään, 8–15 cm', 'Yksi pitkä veto kerrallaan, älä pysähdy kesken'],
    tips: ['Liikuta koko kättä olkapäästä, ei pelkkää rannetta.', 'Aloita liike ennen kuin painat suutinta ja jatka sen jälkeen.'],
    show: { zones: [['outline', c]] }, model: (Z) => traceS(Z.olc, c, outlineOpts(ow)),
    checks: [{ type: 'cover', zone: 'outline', color: c, need: extra.need ?? 0.85, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: extra.fillColors ?? [1, 2], need: 0.85, label: 'Fill näkyy yhä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: c, tol: 0.25 }, { type: 'drips', max: 2 }],
    ...extra,
  }),
  shadow: (c, key = 'shadow', extra = {}) => ({
    title: 'Pudotusvarjo', goal: 'Maalaa kirjainten alle oikealle kiinteä varjo. Varjo samalla värillä kuin outline säästää aikaa.',
    steps: ['Valitse varjon väri', 'Täytä varjoalue: se kulkee jokaisen kirjaimen samaan suuntaan', 'Älä maalaa kirjainten päälle'],
    tips: ['Varjo samaan suuntaan kaikissa kirjaimissa.', 'Kova kontrasti erottaa kirjaimet seinästä.'],
    show: { zones: [[key, c]] }, model: (Z) => fillS(Z[key], c, { cap: 'nyfat', dist: 14, speed: 26, step: 2.2 }),
    checks: [{ type: 'cover', zone: key, color: c, need: 0.85, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'fillCore', color: extra.fillColors ?? [1, 2], need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gAll', base: key, color: c, tol: 0.25 }, { type: 'drips', max: 2 }],
    ...extra,
  }),
  d3: (c, extra = {}) => ({
    title: '3D', goal: 'Valo tulee vasemmalta ylhäältä. Täytä 3D-palikka kirjainten oikealle alapuolelle.',
    steps: ['Valitse 3D-väri (tummempi kuin fill)', 'Täytä palikka: kulmista lähtevät reunat kulkevat samaan suuntaan', 'Pidä outline ehjänä'],
    tips: ['3D noin kolmen viivan paksuinen.', 'Tumma 3D tuo kirjaimet eteen.'],
    show: { zones: [['d3', c]] }, model: (Z) => fillS(Z.d3, c, { cap: 'nyfat', dist: 15, speed: 28, step: 2.2 }),
    checks: [{ type: 'cover', zone: 'd3', color: c, need: 0.85, w: 3, label: '3D' }, { type: 'cover', zone: 'fillCore', color: extra.fillColors ?? [1, 2], need: 0.85, label: 'Fill ehjä' }, { type: 'clean', allow: 'gAll', base: 'd3', color: c, tol: 0.25 }, { type: 'drips', max: 2 }],
    ...extra,
  }),
  d3line: (c, ow, extra = {}) => ({
    title: '3D:n reunaviiva', goal: 'Vedä outline myös 3D-palikan ulkoreunaan, niin koko kappale on yhtenäinen.',
    steps: ['Musta ja outline-cap', 'Seuraa koko kappaleen ulkoreunaa'], tips: ['Viivan paksuus sama kuin kirjainten outlinessa.'],
    show: { zones: [['d3line', c]] }, model: (Z) => traceS(Z.d3c, c, outlineOpts(ow)),
    checks: [{ type: 'cover', zone: 'd3line', color: c, need: 0.8, w: 3, label: 'Reunaviiva' }, { type: 'clean', allow: 'gAll2', base: 'd3line', color: c, tol: 0.3 }, { type: 'drips', max: 2 }],
    ...extra,
  }),
  highlight: (c, stars = 3, extra = {}) => ({
    title: 'Highlightit', goal: 'Ohut valkoinen valoviiva kirjainten yläkaariin valon puolelle. Lopuksi muutama tähtikiilto.',
    steps: ['Valkoinen ja super skinny tai needle', 'Lähelle seinää (4–8 cm) ja nopea liike', 'Yksi valoviiva per kaari riittää', 'Tähtikiilto: kaksi lyhyttä ristikkäistä vetoa merkittyihin kohtiin'],
    tips: ['Liika koristelu tekee työstä sotkuisen.', 'Valon puoli sama kuin 3D:n vastakkainen puoli.'],
    show: { zones: [['hl', c]], dots: stars ? 'starPts' : null },
    model: (Z, D) => [...traceS(Z.hlc, c, { cap: 'superskinny', dist: 7, speed: 20 }), ...(stars ? starS(D.starPts, c) : [])],
    checks: [{ type: 'cover', zone: 'hl', color: c, need: 0.12, w: 2, label: 'Valoviivat' }, ...(stars ? [{ type: 'dots', points: 'starPts', color: c, r: 1.6, label: 'Tähtikiillot' }] : []), { type: 'clean', allow: 'fill', base: 'hl', color: c, tol: 0.8 }, { type: 'drips', max: 1 }],
    ...extra,
  }),
  secondOutline: (c, extra = {}) => ({
    title: 'Second outline', goal: 'Leveä vaalea reunus koko teoksen ympärille erottaa sen taustasta.',
    steps: ['Valkoinen tai vaalea, NY Fat', 'Seuraa ulkoreunaa tasaisena kaistana'], tips: ['Second outline tehdään viimeisenä.'],
    show: { zones: [['so', c]] }, model: (Z) => traceS(Z.soc, c, { cap: 'nyfat', dist: 16, speed: 19 }),
    checks: [{ type: 'cover', zone: 'so', color: c, need: 0.8, w: 3, label: 'Second outline' }, { type: 'clean', allow: 'gSo', base: 'so', color: c, tol: 0.3 }, { type: 'drips', max: 2 }],
    ...extra,
  }),
};
// soft gradient passes: light fades out downwards, dark fades out upwards
function blend(R, cTop, cBot) {
  const rows = hatch(R, 2); if (!rows.length) return [];
  const ys = rows.map((p) => p[0][1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return rows.flatMap((p) => { const u = (p[0][1] - y0) / Math.max(1, y1 - y0); return [st(cBot, p, { cap: 'soft', dist: 24, speed: 30, flow: 0.15 + 0.85 * u }), st(cTop, p.slice().reverse(), { cap: 'soft', dist: 24, speed: 30, flow: 0.15 + 0.85 * (1 - u) })]; });
}
// common derived zones for letter lessons
function letterZones(set, extra = {}) {
  const z = {
    fill: set.fill, sketch: set.sketch, outline: set.outline, olc: set.olc,
    g3fill: Sh.grow(set.fill, 3), gOuter: Sh.grow(set.outer, 1.5), g2outer: Sh.grow(set.outer, 2.5),
    fillCore: Sh.grow(set.fill, -set.ow * 0.5), hl: set.hl, hlc: set.hlc,
  };
  if (set.shadow) { z.shadow = set.shadow; z.gAll = Sh.grow(Sh.union(set.outer, set.shadow), 2.5); }
  if (set.d3) Object.assign(z, { d3: set.d3, gAll: Sh.grow(set.all, 2.5), d3line: set.d3line, d3c: set.d3c, gAll2: Sh.grow(set.all, set.ow + 2.5), so: set.so, soc: set.soc, gSo: Sh.grow(set.all, set.ow + 6.5) });
  return Object.assign(z, extra);
}
function fadeZones(set) {
  const ys = set.letters.flat().map((p) => p[1]);
  const y0 = Math.min(...ys) - set.t / 2, h = Math.max(...ys) + set.t / 2 - y0;
  return {
    fillLow: Sh.minus(set.fill, Sh.rect(0, 0, 400, y0 + h * 0.7)),
    fillHigh: Sh.minus(set.fill, Sh.rect(0, y0 + h * 0.3, 400, 200)),
    fillMid: Sh.minus(set.fill, Sh.union(Sh.rect(0, 0, 400, y0 + h * 0.28), Sh.rect(0, y0 + h * 0.72, 400, 200))),
  };
}

// ---------- the catalogue ----------
const BLACK = 'g0', WHITE = 'g7';
export const LEVELS = [
  { n: 0, name: 'Toistot', sub: 'Perusliikkeet yhä uudelleen: sama veto 6–12 kertaa, jokainen toisto arvioidaan' },
  { n: 1, name: 'Perusta', sub: 'Purkin hallinta: ravistus, etäisyys, nopeus, capit, viivat, kallistus, täyttö, maskit' },
  { n: 2, name: 'Kirjaimet', sub: 'Luuranko, kallistus, tagi, flare, fat cap -tagi, aakkoset, hollow, throw-up, päällekkäiset kuplat, cutback' },
  { n: 3, name: 'Piece-tekniikat', sub: 'Blockbuster, 3D-sarja (pudotusvarjo, palikka, perspektiivi, valo, 3D ilman outlinea), häivytys, tausta, highlightit, second outline' },
  { n: 4, name: 'Edistyneet', sub: 'Kromi, candy, neon, roiskeet, wildstylen alkeet ja liekehtivä rullalauta' },
  { n: 5, name: 'Tela ja sivellin', sub: 'Emulsio: pohjamaalaus, roller-kirjaimet, sivellinoutline ja -teksti' },
];

const lineLesson = (id, title, short, lines, o) => ({
  id, track: 'path', level: 1, title, short,
  build: () => {
    const region = o.region || box(220, 100);
    const polys = lines(region);
    return {
      region, cans: o.cans, shapes: { band: Sh.stroke(polys, o.band ?? 6) },
      phases: [{
        title, goal: o.goal, steps: o.steps, tips: o.tips,
        show: { lines: o.labels ? polys.map((p, i) => ({ polys: [p], can: 0, label: o.labels[i] })) : [{ polys, can: 0 }] },
        model: () => polys.map((p, i) => st(0, p, typeof o.stroke === 'function' ? o.stroke(i) : o.stroke)),
        checks: [
          ...(o.perLine ? polys.map((p, i) => ({ type: 'width', id: `w${i}`, guide: [p], color: 0, cal: true, label: o.labels[i], w: 2 })) : [{ type: 'width', id: 'w', guide: polys, color: 0, cal: true, w: 3 }]),
          { type: 'clean', allow: 'band', base: 'band', tol: 0.5 }, { type: 'drips', max: 2 },
        ],
      }],
    };
  },
});

// ---------- drills (repetition) and tag lessons ----------
// a short stop at the end of a stroke: wet paint gathers and runs
const dripS = (c, [x, y], o = {}) => st(c, [[x, y], [x, y + 0.25]], { cap: o.cap ?? 'nyfat', dist: o.dist ?? 6, speed: 0.45 });
const dotS = (c, [x, y], o = {}) => st(c, [[x - 0.15, y], [x + 0.15, y]], { cap: o.cap ?? 'nyfat', dist: o.dist ?? 9, speed: 2.6 });
const circlePts = (cx, cy, r, n = 40, a0 = -Math.PI / 2) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + i / n * Math.PI * 2) * r, cy + Math.sin(a0 + i / n * Math.PI * 2) * r]);
// one exercise repeated N times: every repetition graded on its own row
function drill(id, title, short, o) {
  return {
    id, track: 'path', level: 0, title, short, drill: true,
    build: () => {
      const region = o.region || box(330, 150);
      const reps = o.reps(region);
      const can0 = o.can || can(BLACK, o.stroke.cap);
      const band = Sh.stroke(reps, o.band ?? 7);
      const checks = [];
      reps.forEach((p, i) => {
        if (o.kind === 'tilt') checks.push({ type: 'tiltEdge', guide: [p], color: 0, sharp: o.sharp, name: `Toisto ${i + 1}`, w: 1 });
        else if (o.kind === 'taper' || o.kind === 'rtaper') checks.push({ type: 'taper', guide: [p], color: 0, reverse: o.kind === 'rtaper', name: `Toisto ${i + 1}`, w: 1 });
        else if (o.kind !== 'dots' && o.kind !== 'fill') checks.push({ type: 'width', id: `r${i}`, guide: [p], color: 0, cal: true, name: `Toisto ${i + 1}`, w: 1 });
      });
      if (o.kind === 'dots') checks.push({ type: 'dots', points: reps.map((p) => p[0]), color: 0, r: 1.8, name: 'Osumat', w: 3 });
      if (o.kind === 'fill') checks.push({ type: 'cover', zone: 'area', color: 0, need: 0.9, w: 3, name: 'Peitto' }, { type: 'even', zone: 'area', color: 0, w: 3 });
      checks.push({ type: 'clean', allow: 'band', base: 'band', tol: o.tol ?? 0.6, w: 1 });
      checks.push(o.drips ? { type: 'drips', min: o.drips[0], max: o.drips[1], w: 2 } : { type: 'drips', max: Math.ceil(reps.length / 4) });
      const shapes = { band };
      if (o.kind === 'fill') shapes.area = o.area(region);
      return {
        region, cans: [can0], shapes,
        phases: [{
          title: `${title} × ${reps.length}`, goal: o.goal, steps: o.steps, tips: [...(o.tips || []), 'Toista harjoitus monta kertaa: Tee uudelleen -nappi pyyhkii seinän. Kehitys näkyy lopputuloksessa.'],
          show: o.kind === 'dots' ? { dots: 'reps' } : { lines: [{ polys: reps, can: 0 }] },
          model: () => reps.flatMap((p) => (o.kind === 'dots' ? [dotS(0, p[0], o.stroke)] : [st(0, p, o.stroke), ...(o.drips ? [dripS(0, p[p.length - 1], o.stroke)] : [])])),
          checks,
        }],
        data: { reps: reps.map((p) => p[0]) },
      };
    },
  };
}
const cols = (r, n, f) => Array.from({ length: n }, (_, i) => f(r.x + 18 + i * (r.w - 36) / Math.max(1, n - 1), i));
export const DRILLS = [
  drill('t-pysty', 'Pystyveto', 'Sama suora pystyveto kymmenen kertaa: tasainen leveys alusta loppuun.', {
    stroke: { cap: 'skinny', dist: 10, speed: 25 }, reps: (r) => cols(r, 10, (x) => [[x, r.y + 20], [x, r.y + r.h - 20]]),
    goal: 'Vedä jokainen viiva ylhäältä alas yhtenä liikkeenä, sama etäisyys ja vauhti joka kerta.',
    steps: ['Skinny, noin 10 cm seinästä', 'Aloita liike ennen kuin painat ja jatka sen jälkeen', 'Noin 25 cm/s – katso mallista vauhti'], tips: ['Liike tulee olkapäästä, ei ranteesta.'] }),
  drill('t-vaaka', 'Vaakaveto', 'Pitkä vaakaveto kahdeksan kertaa: suora ja tasapaksu.', {
    stroke: { cap: 'nyfat', dist: 15, speed: 30 }, band: 10, reps: (r) => Array.from({ length: 8 }, (_, i) => [[r.x + 20, r.y + 14 + i * (r.h - 28) / 7], [r.x + r.w - 20, r.y + 14 + i * (r.h - 28) / 7]]),
    goal: 'Vedä vasemmalta oikealle yhtenä liikkeenä. Kävele mukana, jos käsi ei riitä.',
    steps: ['NY Fat, 15 cm', 'Katse viivan päässä, ei suuttimessa', 'Sama vauhti koko matkan'], tips: ['Viiva paksunee siitä kohtaa, missä hidastat.'] }),
  drill('t-fill', 'Tasainen fill', 'Kuusi limittäistä fill-vetoa: tasainen pinta ilman raitoja.', {
    stroke: { cap: 'superfat', dist: 20, speed: 36 }, kind: 'fill', band: 8, tol: 0.25, region: box(220, 100),
    area: (r) => Sh.rect(r.x + 40, r.y + 34, r.w - 80, 32),
    reps: (r) => Array.from({ length: 11 }, (_, i) => { const y = r.y + 34 + 32 - 1.5 - i * 2.9; return i % 2 ? [[r.x + r.w - 40, y], [r.x + 40, y]] : [[r.x + 40, y], [r.x + r.w - 40, y]]; }),
    goal: 'Täytä suorakaide alhaalta ylös yksitoista kertaa edestakaisin: jokainen veto limittyy puoliksi edellisen päälle.',
    steps: ['Super Fat, 20 cm', 'Alhaalta ylös, edestakaisin', 'Puolen vedon limitys'], tips: ['Raidat syntyvät, kun limitys on liian pieni tai vauhti vaihtelee.'] }),
  drill('t-flare', 'Flare', 'Kymmenen flarea: kaukaa leveänä, lähelle ja nopeasti ohueksi kärjeksi.', {
    stroke: { cap: 'nyfat', dist: [28, 5], speed: [12, 70] }, kind: 'taper', band: 12, reps: (r) => cols(r, 10, (x) => [[x - 8, r.y + r.h - 20], [x + 8, r.y + 20]]),
    goal: 'Aloita kaukaa ja hitaasti, tuo purkki W:llä lähelle ja kiihdytä. Päästä irti liikkeessä.',
    steps: ['NY Fat, aloita noin 28 cm', 'Paina W vedon aikana', 'Kiihdytä loppua kohti'], tips: ['Flaren kärki syntyy vauhdista, ei pelkästä etäisyydestä.'] }),
  drill('t-kflare', 'Käänteinen flare', 'Kymmenen vetoa toisin päin: terävä alku, leveä ja pehmeä loppu.', {
    stroke: { cap: 'nyfat', dist: [5, 28], speed: [70, 12] }, kind: 'rtaper', band: 12, reps: (r) => cols(r, 10, (x) => [[x - 8, r.y + r.h - 20], [x + 8, r.y + 20]]),
    goal: 'Aloita läheltä ja nopeasti, vie purkki S:llä kauas ja hidasta. Viiva levenee pehmeäksi sumuksi.',
    steps: ['NY Fat, aloita noin 5 cm', 'Paina S vedon aikana', 'Hidasta loppua kohti'], tips: ['Käänteistä flarea käytetään liekeissä, savussa ja nopeissa tausta-aksenteissa.'] }),
  drill('t-kallistus', 'Kallistettu veto', 'Kahdeksan vaakavetoa kallistetulla purkilla: terävä yläreuna, pehmeä alareuna.', {
    stroke: { cap: 'nyfat', dist: 12, speed: 22, tilt: 35, tdir: 90 }, kind: 'tilt', sharp: -1, band: 14, tol: 0.9,
    reps: (r) => Array.from({ length: 8 }, (_, i) => [[r.x + 25, r.y + 14 + i * (r.h - 34) / 7], [r.x + r.w - 25, r.y + 14 + i * (r.h - 34) / 7]]),
    goal: 'Kallista purkkia noin 35° niin, että sumu leviää alaspäin. Vedä jokainen viiva vasemmalta oikealle: yläreuna pysyy terävänä.',
    steps: ['NY Fat, noin 12 cm', 'Pidä A pohjassa ja vedä hiirtä alaspäin, kunnes mittarissa lukee noin 35°', 'Tähtäin näyttää jäljen: terävä reuna ylhäällä, sumu alhaalla', 'Napauta A, kun haluat purkin taas kohtisuoraan'],
    tips: ['Kallistettu purkki on kuin pehmeä maski: sillä tehdään varjot, hehkut ja nopeat 3D-reunat ilman teippiä.'] }),
  drill('t-pisteet', 'Pisteet', 'Kaksitoista pistettä merkittyihin kohtiin: lyhyt painallus, ei valumia.', {
    stroke: { cap: 'nyfat', dist: 9 }, kind: 'dots', band: 9,
    reps: (r) => Array.from({ length: 12 }, (_, i) => { const x = r.x + 30 + (i % 6) * (r.w - 60) / 5, y = r.y + 45 + Math.floor(i / 6) * (r.h - 90); return [[x, y], [x + 0.1, y]]; }),
    goal: 'Osu jokaiseen merkkiin lyhyellä painalluksella. Pidä purkki paikallaan.',
    steps: ['NY Fat, noin 9 cm', 'Lyhyt napautus, noin 0,2 sekuntia', 'Liian pitkä painallus valuu'], tips: ['Pisteitä käytetään tagien koristeina ja kipinöinä.'] }),
  drill('t-ympyra', 'Ympyrä', 'Kuusi ympyrää yhdellä vedolla: pyöreä muoto ja tasainen viiva.', {
    stroke: { cap: 'nyfat', dist: 12, speed: 22 }, band: 9, reps: (r) => Array.from({ length: 6 }, (_, i) => circlePts(r.x + 40 + (i % 3) * (r.w - 80) / 2, r.y + 38 + Math.floor(i / 3) * (r.h - 76), 15)),
    goal: 'Piirrä ympyrä myötäpäivään ylhäältä aloittaen, yhtenä liikkeenä.',
    steps: ['NY Fat, 12 cm', 'Liike koko käsivarrella', 'Sulje ympyrä samaan pisteeseen'], tips: ['Pyöreät muodot ovat throw-upin ja kuplakirjainten perusta.'] }),
  drill('t-skaari', 'S-kaari', 'Kahdeksan S-kaarta: pehmeä suunnanvaihto ilman nykäystä.', {
    stroke: { cap: 'nyfat', dist: 12, speed: 24 }, band: 9, reps: (r) => cols(r, 8, (x) => Array.from({ length: 25 }, (_, k) => { const u = k / 24; return [x + Math.sin(u * Math.PI * 2) * 9, r.y + 20 + u * (r.h - 40)]; })),
    goal: 'Vedä S-kaari ylhäältä alas niin, että suunta vaihtuu pehmeästi.',
    steps: ['NY Fat, 12 cm', 'Ranne pysyy suorana, kyynärpää ohjaa', 'Sama vauhti koko kaaren'], tips: ['S-kaari toistuu liekeissä, nuolissa ja wildstylen liitoksissa.'] }),
  drill('t-kirjain', 'Tagin perusliike', 'Sama kirjain kahdeksan kertaa samalla kallistuksella.', {
    stroke: { cap: 'skinny', dist: 9, speed: 26 }, band: 8,
    reps: (r) => Array.from({ length: 8 }, (_, i) => layoutWord('R', { x: r.x + 14 + i * (r.w - 28) / 8, y: r.y + 30, h: r.h - 60, slant: 0.25 }).strokes.reduce((a, s) => a.concat(a.length ? [s[0]] : [], s), [])),
    goal: 'Kirjoita R kahdeksan kertaa. Sama koko, sama kallistus, yksi jatkuva liike.',
    steps: ['Skinny, 9 cm', 'Kallistus noin 15° oikealle', 'Älä nosta purkkia kesken kirjaimen'], tips: ['Tagi on toistoja: sama kirjain sata kertaa blackbookiin ja seinälle.'] }),
  drill('t-valuma', 'Valuma vedon päähän', 'Kahdeksan vetoa, joiden päähän jätetään hallittu valuma.', {
    stroke: { cap: 'nyfat', dist: 8, speed: 22 }, band: 10, drips: [6, 12], tol: 0.9,
    reps: (r) => cols(r, 8, (x) => [[x - 5, r.y + 25], [x, r.y + r.h * 0.55]]),
    goal: 'Vedä veto ja pysäytä purkki lopussa noin puoleksi sekunniksi lähellä seinää. Märkä maali valuu alas.',
    steps: ['NY Fat, 8 cm', 'Pysähdy vedon lopussa (tai paina W lopussa)', 'Yksi valuma per veto – ei enempää'], tips: ['Tahalliset valumat ovat tyylikeino: liikaa niitä näyttää vahingolta.'] }),
];

// Fat cap tag with intentional drips, a crown, an underline and dots.
function fatTagBuild(word, region) {
  const tw = Math.min(region.w * 0.8, cleanWord(word).length * 30), th = Math.min(region.h * 0.36, 40);
  const top = { x: region.x + (region.w - tw) / 2, y: region.y + region.h * 0.32, w: tw, h: th };
  const L = fitWord(word, top, { gap: 1.2, slant: 0.22 });
  const first = L.letters[0], fx = (first.x0 + first.x1) / 2, cy = L.letters[0].strokes.flat().reduce((a, p) => Math.min(a, p[1]), 1e9) - 4;
  const crown = [[fx - 11, cy], [fx - 9, cy - 13], [fx - 3, cy - 5], [fx + 1, cy - 15], [fx + 5, cy - 5], [fx + 11, cy - 12], [fx + 10, cy]];
  const crownBase = [[fx - 12, cy + 1], [fx + 11, cy + 1]];
  const by = L.strokes.flat().reduce((a, p) => Math.max(a, p[1]), -1e9) + 15;
  const under = [[top.x + 8, by + 2], [top.x + top.w * 0.45, by - 1], [top.x + top.w * 0.95, by - 4]];
  const ends = L.strokes.map((p) => p[p.length - 1]).filter((p, i) => i % 2 === 0).slice(0, 5);
  const dotsP = [[top.x - 2, by - 8], [top.x + 5, by - 4], [top.x + top.w + 4, top.y + top.h * 0.6], [top.x + top.w + 11, top.y + top.h * 0.6]];
  const shapes = { body: Sh.stroke(L.strokes, 9), crownB: Sh.stroke([crown, crownBase], 6), under: Sh.stroke([under], 8), all: Sh.grow(Sh.stroke([...L.strokes, crown, crownBase, under], 9), 3) };
  return {
    region, wall: 'buff', seed: 4, cans: [can(BLACK, 'superfat')], shapes, data: { dotsP },
    phases: [
      { title: 'Rungot fat capilla', goal: 'Kirjoita tagi paksulla viivalla läheltä. Jätä muutaman vedon päähän tahallinen valuma pysäyttämällä purkki hetkeksi.',
        steps: ['Super Fat 5–7 cm: viiva noin 3,5 cm', 'Reipas vauhti kirjaimissa, sama kallistus', 'Vedon lopussa pysähdy puoleksi sekunniksi: valuma'],
        tips: ['Fat cap -tagissa paksuus tulee läheltä vedosta – ei hitaudesta.', 'Valuma vain joka toisen vedon päähän, muuten se näyttää vahingolta.'],
        show: { lines: [{ polys: L.strokes, can: 0 }] }, model: () => [...L.strokes.map((p) => st(0, p, { cap: 'superfat', dist: 6, speed: 24 })), ...ends.map((p) => dripS(0, p, { cap: 'superfat', dist: 5 }))],
        checks: [{ type: 'width', id: 'b', guide: L.strokes, color: 0, cal: true, w: 3 }, { type: 'clean', allow: 'all', base: 'body', tol: 0.7 }, { type: 'drips', min: 3, max: 12, w: 2 }] },
      { title: 'Kruunu ja alleviivaus', goal: 'Kruunu ensimmäisen kirjaimen päälle ja alleviivaus, joka ohenee flarena oikealle.',
        steps: ['Kruunu yhtenä siksak-vetona ja pohjaviiva perään (Super Fat, 5 cm)', 'Alleviivaus: aloita 16 cm:stä ja tuo purkki lähelle (W) samalla kun kiihdytät'],
        tips: ['Kruunu on tagin perinteinen koriste – yksi riittää.'],
        show: { lines: [{ polys: [crown, crownBase], can: 0 }, { polys: [under], can: 0 }] },
        model: () => [st(0, crown, { cap: 'superfat', dist: 4, speed: 22 }), st(0, crownBase, { cap: 'superfat', dist: 4, speed: 26 }), st(0, under, { cap: 'superfat', dist: [16, 3], speed: [18, 70] })],
        checks: [{ type: 'cover', zone: 'crownB', color: 0, need: 0.55, w: 2, label: 'Kruunu' }, { type: 'taper', guide: [under], color: 0, w: 2, name: 'Alleviivauksen flare' }, { type: 'clean', allow: 'all', base: 'crownB', tol: 0.8 }] },
      { title: 'Pisteet', goal: 'Lyö pisteet merkittyihin kohtiin lyhyillä painalluksilla.',
        steps: ['Super Fat, noin 9 cm', 'Lyhyt napautus, purkki paikallaan'], tips: ['Pisteet tasapainottavat tagin – kaksi kummallekin puolelle.'],
        show: { dots: 'dotsP' }, model: (Z, D) => D.dotsP.map((p) => dotS(0, p)),
        checks: [{ type: 'dots', points: 'dotsP', color: 0, r: 1.8, w: 3, label: 'Pisteet' }] },
    ],
  };
}

// RAW: rough, fast fat-cap letters with spiky ends, spatter and runs.
function rawBuild(word, region) {
  const top = { x: region.x + region.w * 0.08, y: region.y + region.h * 0.18, w: region.w * 0.84, h: region.h * 0.6 };
  const L = fitWord(word, top, { gap: 1.0, slant: 0.12 });
  const spiky = L.strokes.map((p) => extendEnds(p, 4));
  const bottoms = L.letters.map((l) => l.strokes.flat().reduce((a, p) => (p[1] > a[1] ? p : a), [0, -1e9]));
  const spat = L.letters.flatMap((l, i) => { const x = (l.x0 + l.x1) / 2; return [[x + (i % 2 ? 9 : -9), top.y - 4], [x + (i % 2 ? -12 : 12), top.y + top.h + 6]]; });
  const shapes = { body: Sh.stroke(L.strokes, 9), all: Sh.grow(Sh.stroke(spiky, 9), 8) };
  return {
    region, wall: 'render', seed: 67, cans: [can(BLACK, 'nyfat'), can(BLACK, 'needle')], shapes, data: { spat },
    phases: [
      { title: 'Rungot nopeasti', goal: 'Rungot lyhyinä, nopeina vetoina läheltä. Jokainen veto päättyy piikkiin: vedä yli ja nosta purkki lopussa.',
        steps: ['NY Fat, aloita noin 12 cm', 'Nopea, vihainen liike – 40 cm/s tai enemmän', 'Vedon lopussa purkki lähelle (W) ja vauhti ylös: piikki'],
        tips: ['RAW ei ole siisti: karheus, sumu ja epätasaisuus kuuluvat tyyliin.', 'Kirjaimen pitää silti erottua.'],
        show: { lines: [{ polys: spiky, can: 0 }] }, model: () => spiky.map((p) => st(0, p, { cap: 'nyfat', dist: [12, 2.5], speed: [30, 90] })),
        checks: [{ type: 'width', id: 'r', guide: L.strokes, color: 0, cal: true, tol: 0.8, w: 1 }, { type: 'taper', guide: spiky, color: 0, w: 2, name: 'Piikkipäät' }, { type: 'clean', allow: 'all', base: 'body', tol: 1.2 }] },
      { title: 'Roiskeet', goal: 'Needle-capilla roiskeita kirjainten ympärille merkittyihin kohtiin.',
        steps: ['Needle-cap', '15–20 cm etäisyys, lyhyet sykäykset', 'Roiske syntyy, kun suutin sylkee'], tips: ['Roiskeita säästeliäästi: muutama ryhmä riittää.'],
        show: { dots: 'spat' }, model: (Z, D) => D.spat.map((p) => st(1, [p, [p[0] + 1.2, p[1] + 0.6]], { cap: 'needle', dist: 16, speed: 1.4 })),
        checks: [{ type: 'dots', points: 'spat', color: 1, r: 3, w: 3, label: 'Roiskeryhmät' }] },
      { title: 'Valumat', goal: 'Lisää valumat kirjainten alareunoihin: pysäytä purkki hetkeksi lähelle.',
        steps: ['NY Fat, 5–6 cm', 'Pysähdy merkittyyn kohtaan puoleksi sekunniksi', 'Yksi valuma per kirjain'], tips: ['Valumat antavat RAW-tyylille sen märän, karkean ilmeen.'],
        show: { dots: 'bottoms' }, model: () => bottoms.map((p) => dripS(0, p)),
        checks: [{ type: 'drips', min: Math.max(2, bottoms.length - 1), max: bottoms.length * 3, w: 3 }] },
    ],
  };
}

// Overlapping bubble letters: every letter sits on top of the next one.
// Outline is drawn front to back: the back letter's line stops at the front letter.
function overlapBuild(word, region) {
  const L = fitWord(word, { x: region.x + region.w * 0.12, y: region.y + region.h * 0.16, w: region.w * 0.7, h: region.h * 0.52 }, { gap: 0.2, slant: 0.06, overlap: 0.55 });
  const h = L.h, t = h * 0.36, ow = Math.max(2.6, h * 0.06);
  const Ss = L.letters.map((l) => Sh.stroke(l.strokes, t)), Os = Ss.map((s) => Sh.grow(s, ow));
  const front = (i) => (i ? Sh.union(...Os.slice(0, i)) : null);
  const vis = Os.map((O, i) => (i ? Sh.minus(O, front(i)) : O));
  const visFill = Ss.map((S, i) => (i ? Sh.minus(S, front(i)) : S));
  const fill = Sh.union(...visFill), outer = Sh.union(...Os), S = Sh.union(...Ss);
  const outline = Sh.minus(outer, fill);
  const sd = [h * 0.08, h * 0.09];
  const shadow = Sh.minus(Sh.extrude(outer, sd[0], sd[1]), outer);
  const ys = L.strokes.flat().map((p) => p[1]), yb = Math.max(...ys) + t / 2 + ow;
  const under = [[L.letters[0].x0 - 4, yb + 9], [L.letters[L.letters.length - 1].x1 + 6, yb + 5]];
  const dripPts = L.letters.map((l) => { const b = l.strokes.flat().reduce((a, p) => (p[1] > a[1] ? p : a), [0, -1e9]); return [b[0], b[1] + t / 2 + ow * 0.5]; });
  const set = { fill, outer, outline, olc: Sh.grow(S, ow / 2), sketch: Sh.minus(Sh.grow(S, 1.2), Sh.grow(S, -1.2)), shadow, ow, hl: Sh.minus(Sh.rim(fill, h * 0.075), Sh.rim(fill, h * 0.03)), hlc: Sh.rim(fill, h * 0.05) };
  const shapes = { ...letterZones(set), under: Sh.stroke([under], 6), gUnder: Sh.stroke([under], 12) };
  Ss.forEach((S1, i) => { const c = Sh.grow(S1, ow / 2); shapes[`v${i}`] = i ? Sh.minus(c, front(i)) : c; });
  void vis;
  const order = (Z, c, o) => vis.flatMap((_, i) => traceS(Z[`v${i}`], c, o));
  return {
    region, cans: [can('c105', 'skinny'), can('c101', 'superfat'), can(BLACK, 'nyfat'), can(WHITE, 'superskinny')], shapes,
    data: { starPts: (Z) => pickPoints(Z.hl, 3), dripPts },
    phases: [
      { title: 'Kuplat edestä taakse', goal: 'Luonnostele kirjaimet pulleina kuplina. Aloita etummaisesta (vasen): takimmaisen kirjaimen viiva pysähtyy edellisen reunaan.',
        steps: ['Vaalea skinny, 10 cm', 'Ensimmäinen kirjain kokonaan', 'Seuraavan kirjaimen ääriviiva alkaa ja loppuu edellisen reunaan', 'Jatka oikealle kirjain kerrallaan'],
        tips: ['Päällekkäisyys tekee sanasta yhden kappaleen.', 'Vasen kirjain on aina oikean päällä – sama järjestys koko sanassa.'],
        show: { zones: [['outline', 0]] }, model: (Z) => order(Z, 0, { cap: 'skinny', dist: 10, speed: 24 }),
        checks: [{ type: 'cover', zone: 'outline', color: 0, need: 0.14, w: 2, label: 'Luonnos' }, { type: 'clean', allow: 'g3fill', base: 'fill', color: 0, tol: 0.15 }, { type: 'drips', max: 2 }] },
      P.fill(1),
      { ...P.outline(2, set.ow, { fillColors: [1] }), title: 'Outline edestä taakse', goal: 'Musta outline samassa järjestyksessä: etummainen kirjain kokonaan, sitten takimmaiset vain näkyviltä osin. Rajat kirjainten välissä erottavat ne.',
        model: (Z) => order(Z, 2, outlineOpts(set.ow)) },
      P.shadow(2, 'shadow', { fillColors: [1] }),
      P.highlight(3, 3),
      { title: 'Valumat ja alleviivaus', goal: 'Valumat kirjainten alareunoihin ja alleviivaus koko sanan alle.',
        steps: ['Musta NY Fat, 6 cm', 'Pysähdy merkittyihin kohtiin hetkeksi: valuma', 'Alleviivaus yhtenä vetona vasemmalta oikealle'],
        tips: ['Valuvat kuplat ovat oma tyylinsä – pidä valumat lyhyinä ja harvassa.'],
        show: { dots: 'dripPts', lines: [{ polys: [under], can: 2 }] },
        model: (Z, D) => [...D.dripPts.map((p) => dripS(2, p)), st(2, under, { cap: 'nyfat', dist: [12, 5], speed: [20, 50] })],
        checks: [{ type: 'drips', min: 2, max: dripPts.length * 3, w: 2 }, { type: 'cover', zone: 'under', color: 2, need: 0.5, w: 2, label: 'Alleviivaus' }] },
    ],
  };
}

// handstyle alphabet: four rows of letters, same slant and size
function alphaBuild(region) {
  const rows = ['ABCDEFG', 'HIJKLMN', 'OPQRSTU', 'VWXYZ'];
  const lay = rows.map((r, i) => layoutWord(r, { x: region.x + 12, y: region.y + 8 + i * (region.h - 16) / 4, h: (region.h - 16) / 4 - 9, gap: 3.2, slant: 0.25 }));
  const shapes = Object.fromEntries(lay.map((l, i) => [`r${i}`, Sh.stroke(lay.slice(0, i + 1).flatMap((q) => q.strokes), 7)]));
  lay.forEach((l, i) => { shapes[`o${i}`] = Sh.stroke(l.strokes, 7); });
  return {
    region, wall: 'brick', seed: 2, cans: [can(BLACK, 'nyfat')], shapes,
    phases: lay.map((l, i) => ({
      title: `Kirjaimet ${rows[i][0]}–${rows[i][rows[i].length - 1]}`, goal: 'Kirjoita rivin kirjaimet yksi kerrallaan. Sama kallistus, sama korkeus, jokainen kirjain mahdollisimman vähin vedoin.',
      steps: ['NY Fat 6–10 cm tai Pocket 25–35 cm', 'Reipas vauhti, noin 25 cm/s', 'Kallistus noin 15° – sama joka kirjaimessa', 'Halutessasi pieni valuma vedon päähän pysähtymällä'],
      tips: ['Handstyle syntyy toistoista: kirjoita sama aakkosto blackbookiin kunnes käsi muistaa sen.', 'Päällekkäiset vedot tummuvat – se on spraymaalin luonne.'],
      show: { lines: [{ polys: l.strokes, can: 0 }] }, model: () => l.strokes.map((p) => st(0, p, { cap: 'nyfat', dist: 8, speed: 26 })),
      checks: [{ type: 'width', id: `a${i}`, guide: l.strokes, color: 0, cal: true, w: 3 }, { type: 'clean', allow: `r${i}`, base: `o${i}`, tol: 0.7 }, { type: 'drips', max: 4 }],
    })),
  };
}

export const LESSONS = [
  ...DRILLS,
  // ===== Level 1: foundation =====
  {
    id: 'p1-ravistus', track: 'path', level: 1, title: 'Ravista ja testaa', short: 'Ravistus ennen ensimmäistä vetoa ja testisuihkaus sivuun.',
    build: () => {
      const region = box(140, 70), sq = Sh.rect(region.x + 15, region.y + 20, 26, 26);
      return {
        region, cans: [can('c126', 'universal', 'matte', 0.15)], shapes: { test: sq, gtest: Sh.grow(sq, 6) },
        phases: [{
          title: 'Ravista ja testaa', goal: 'Ravista purkki kunnolla ja tee testisuihkaus merkittyyn ruutuun.',
          steps: ['Pidä R pohjassa, kunnes purkin mittari on täynnä (oikeasti 2–3 minuuttia)', 'Testaa suihku ruutuun: näet värin ja capin leveyden', 'Täytä ruutu lyhyin vedoin'],
          tips: ['Ravistamaton maali suihkuaa laikukkaasti ja tukkii suuttimen.', 'Testaa aina sivuun ennen teosta, myös capin vaihdon jälkeen.'],
          show: { zones: [['test', 0]] }, model: (Z) => fillS(Z.test, 0, { cap: 'universal', dist: 10, speed: 30, step: 1.6 }),
          checks: [{ type: 'shook', w: 2 }, { type: 'cover', zone: 'test', color: 0, need: 0.7, label: 'Testiruutu' }, { type: 'clean', allow: 'gtest', base: 'test', tol: 0.5 }],
        }],
      };
    },
  },
  {
    id: 'p1-capit', track: 'path', level: 1, title: 'Capit ja tähtäin', short: 'Neljä capia samalta etäisyydeltä, sitten tietty leveys tähtäimen avulla.',
    build: () => {
      const region = box(300, 160), x0 = region.x + 14, x1 = region.x + 136, X0 = region.x + 164, X1 = region.x + 286;
      const ys = [20, 46, 78, 122].map((y) => region.y + y), caps = ['skinny', 'universal', 'nyfat', 'superfat'];
      const L1 = ys.map((y) => H(x0, x1, y)), T = [1, 3, 6], Y2 = [24, 62, 116].map((y) => region.y + y), L2 = Y2.map((y) => H(X0, X1, y));
      const m2 = [{ cap: 'skinny', dist: 10, speed: 18 }, { cap: 'nyfat', dist: 14, speed: 20 }, { cap: 'superfat', dist: 26, speed: 16 }];
      const band1 = Sh.stroke(L1, 14), band2 = Sh.union(band1, Sh.stroke(L2, 16));
      return {
        region, cans: caps.map((c) => can(BLACK, c)), shapes: { band1, band2, ...Object.fromEntries(L2.map((l, i) => [`t${i}`, Sh.stroke([l], T[i])])) },
        phases: [{
          title: 'Neljä capia', goal: 'Vedä neljä viivaa 15 cm etäisyydeltä: jokainen viiva omalla purkillaan (1–4). Katso, miten cap muuttaa jäljen.',
          steps: ['Purkki 1 Skinny, 2 Universal, 3 NY Fat, 4 Super Fat', 'Pidä etäisyys 15 cm kaikissa – vain cap vaihtuu', 'Katso tähtäintä ennen vetoa: sen koko on jäljen todellinen koko', 'Sama rauhallinen vauhti joka viivassa'],
          tips: ['Skinny ja Universal ovat tarkkoja tagi- ja outlinecapeja, NY Fat ja Super Fat täyttöön ja leveisiin vetoihin.', 'Fat capeissa jäljen reunalla on rengas ja keskellä tiheämpi ydin – se näkyy tähtäimessä.'],
          show: { lines: L1.map((p, i) => ({ polys: [p], can: i, label: ['Skinny', 'Universal', 'NY Fat', 'Super Fat'][i] })) },
          model: () => L1.map((p, i) => st(i, p, { cap: caps[i], dist: 15, speed: 22 })),
          checks: [...L1.map((p, i) => ({ type: 'width', id: `c${i}`, guide: [p], color: 0, cal: true, tol: 0.4, label: ['Skinny', 'Universal', 'NY Fat', 'Super Fat'][i], w: 2 })), { type: 'clean', allow: 'band1', base: 'band1', tol: 0.5 }, { type: 'drips', max: 2 }],
        }, {
          title: 'Leveys tähtäimen avulla', goal: 'Tee kolme viivaa, jotka ovat raitojen levyisiä: 1 cm, 3 cm ja 6 cm. Valitse itse cap ja etäisyys.',
          steps: ['Valitse purkki (cap) ja säädä etäisyys rullalla', 'Tähtäimen tiivis keskiosa on peittävä viiva, utuinen reuna jää ohueksi sumuksi', 'Kokeile tarvittaessa sivuun – kaukaa jälki levenee, mutta reuna pehmenee'],
          tips: ['Sama leveys syntyy monella tavalla: pieni cap kaukaa on pehmeämpi kuin iso cap läheltä.', 'Malli: Skinny 10 cm, NY Fat 14 cm, Super Fat 26 cm.'],
          show: { zones: [['t0', 0], ['t1', 0], ['t2', 0]], labels: L2.map((l, i) => ({ x: X1 - 22, y: Y2[i] - T[i] / 2 - 3, text: `${String(T[i]).replace('.', ',')} cm` })) },
          model: () => L2.map((p, i) => st(i === 0 ? 0 : i === 1 ? 2 : 3, p, m2[i])),
          checks: [...L2.map((p, i) => ({ type: 'width', guide: [p], color: 0, target: T[i], tol: 0.4, search: T[i] + 2, label: `${String(T[i]).replace('.', ',')} cm`, w: 2 })), { type: 'clean', allow: 'band2', base: 'band2', tol: 0.5 }, { type: 'drips', max: 2 }],
        }],
      };
    },
  },
  {
    id: 'p1-saato', track: 'path', level: 1, title: 'Säädettävä cap', short: 'Yksi cap, sivusäätö: kapea viiva, leveä fill ja pehmeä häivytys.',
    build: () => {
      const r = box(300, 150), L = [30, 52].map((y) => H(r.x + 20, r.x + 280, r.y + y));
      const block = Sh.rect(r.x + 20, r.y + 72, 260, 34), fade = Sh.rect(r.x + 20, r.y + 106, 260, 30);
      const fadeRows = [0, 1, 2, 3, 4].map((k) => ({ y: r.y + 108 + k * 5.5, f: 1 - k * 0.15 }));
      return {
        region: r, seed: 58, cans: [can('c114', 'saato')], shapes: { lines: Sh.stroke(L, 8), block, gBlock: Sh.grow(block, 4), fade, gAll: Sh.grow(Sh.union(block, fade), 5) },
        phases: [
          { title: 'Säätö 1: kapea viiva', dial: 1, goal: 'Säädettävän capin sivussa on säätö. Pienimmällä säädöllä se piirtää kapean, terävän viivan kuin skinny.',
            steps: ['Säätö on valmiiksi 1 (Shift+Q pienentää, Shift+E suurentaa)', 'Etäisyys 8–10 cm', 'Kaksi suoraa viivaa apuviivoja pitkin'],
            tips: ['Tähtäin näyttää säädön vaikutuksen ennen vetoa.', 'Yhdellä capilla pärjää koko työssä: viivat, fillit ja häivytykset.'],
            show: { lines: [{ polys: L, can: 0 }] }, model: () => L.map((p) => ({ ...st(0, p, { cap: 'saato', dist: 9, speed: 22 }), dial: 1 })),
            checks: [{ type: 'width', id: 'n', guide: L, color: 0, cal: true, tol: 0.4, w: 3, label: 'Kapea viiva' }, { type: 'clean', allow: 'lines', base: 'lines', tol: 0.5 }, { type: 'drips', max: 2 }] },
          { title: 'Säätö 5: leveä fill', dial: 5, goal: 'Käännä säätö täysille. Sama cap täyttää nyt leveän alueen nopeasti.',
            steps: ['Shift+E neljä kertaa: säätö 5', 'Etäisyys 18–22 cm', 'Vaakavedot alhaalta ylös, limittäin'],
            tips: ['Leveällä säädöllä maali kuluu nopeammin.'],
            show: { zones: [['block', 0]] }, model: (Z) => fillS(Z.block, 0, { cap: 'saato', dist: 20, speed: 34, step: 3.4 }).map((s) => ({ ...s, dial: 5 })),
            checks: [{ type: 'cover', zone: 'block', color: 0, need: 0.9, w: 3, label: 'Fill' }, { type: 'clean', allow: 'gBlock', base: 'block', color: 0, tol: 0.25 }, { type: 'drips', max: 2 }] },
          { title: 'Häivytys samalla capilla', dial: 5, goal: 'Liu\'uta fillin alareuna pehmeästi seinään: kauempaa ja kevyemmin jokaisella vedolla.',
            steps: ['Säätö 5, aloita 25 cm ja kauempaa alaspäin mentäessä', 'Nopeat vedot, ei pysähdyksiä', 'Viimeinen veto vain kevyt utu'],
            tips: ['Säädettävä cap on kätevä häivytyksiin: leveä pehmeä suihku ilman capin vaihtoa.'],
            show: { zones: [['fade', 0]] }, model: () => fadeRows.map((q, k) => ({ ...st(0, k % 2 ? [[r.x + 280, q.y], [r.x + 20, q.y]] : [[r.x + 20, q.y], [r.x + 280, q.y]], { cap: 'saato', dist: 20 + k * 3, speed: 30 + k * 5, flow: q.f }), dial: 5 })),
            checks: [{ type: 'cover', zone: 'fade', color: 0, need: 0.3, w: 2, label: 'Häivytys' }, { type: 'cover', zone: 'block', color: 0, need: 0.9, label: 'Fill ehjänä' }, { type: 'clean', allow: 'gAll', base: 'fade', color: 0, tol: 0.4 }, { type: 'drips', max: 2 }] },
        ],
      };
    },
  },
  lineLesson('p1-vaaka', 'Vaakaviivat', 'Suora, tasapaksu viiva koko käsivarrella.', (r) => [25, 50, 75].map((y) => H(r.x + 20, r.x + r.w - 20, r.y + y)), {
    cans: [can(BLACK, 'skinny')], stroke: { cap: 'skinny', dist: 10, speed: 22 }, band: 7,
    goal: 'Vedä kolme suoraa vaakaviivaa apuviivoja pitkin. Sama leveys alusta loppuun.',
    steps: ['Skinny-cap, etäisyys noin 10 cm', 'Aloita liike ennen kuin painat ja jatka viivan yli', 'Liiku tasaisella nopeudella koko käsivarrella'],
    tips: ['Harjoittele liike ensin ilmassa ja suihkuta vasta sitten.', 'Pisaramaiset päät syntyvät, kun painat paikallaan.'],
  }),
  lineLesson('p1-pysty', 'Pysty- ja vinoviivat', 'Pystyviivat ylhäältä alas ja vinot 45°.', (r) => [...[40, 70, 100].map((x) => [[r.x + x, r.y + 12], [r.x + x, r.y + r.h - 12]]), [[r.x + 130, r.y + r.h - 12], [r.x + 200, r.y + 12]], [[r.x + 150, r.y + 12], [r.x + 205, r.y + r.h - 12]]], {
    cans: [can(BLACK, 'skinny')], stroke: { cap: 'skinny', dist: 10, speed: 22 }, band: 7,
    goal: 'Pystyviivat ylhäältä alas ja kaksi vinoviivaa. Pidä purkki koko ajan samalla etäisyydellä.',
    steps: ['Pystyviivat: liike ylhäältä alas, ranne suorana', 'Vinoviivat: seuraa kulmaa koko kehollasi', 'Sama nopeus kaikissa'],
    tips: ['Purkki seinän suuntaisesti: kallistus tekee viivan toisesta reunasta sumean.'],
  }),
  lineLesson('p1-etaisyys', 'Etäisyys', 'Sama cap, kolme etäisyyttä: 5, 15 ja 30 cm.', (r) => [22, 50, 78].map((y) => H(r.x + 25, r.x + r.w - 25, r.y + y)), {
    cans: [can(BLACK, 'nyfat')], stroke: (i) => ({ cap: 'nyfat', dist: [5, 15, 30][i], speed: 18 }), band: 12, perLine: true,
    labels: ['5 cm', '15 cm', '30 cm'], region: box(220, 110),
    goal: 'Vedä kolme viivaa: ylin 5 cm, keskimmäinen 15 cm ja alin 30 cm etäisyydeltä.',
    steps: ['Säädä etäisyys rullalla, mittari näkyy kursorin vieressä', 'Lähellä viiva on ohut ja terävä, mutta valuu helposti', 'Kaukaa viiva on leveä ja pehmeä'],
    tips: ['Vihreä alue 15–25 cm on turvallisin.', 'L lukitsee etäisyyden.'],
  }),
  lineLesson('p1-nopeus', 'Nopeus', 'Hidas veto on paksu, nopea ohut.', (r) => [22, 50, 78].map((y) => H(r.x + 25, r.x + r.w - 25, r.y + y)), {
    cans: [can(BLACK, 'universal')], stroke: (i) => ({ cap: 'universal', dist: 14, speed: [12, 24, 45][i] }), band: 9, perLine: true,
    labels: ['hidas', 'keskitaso', 'nopea'], region: box(220, 100),
    goal: 'Samalla etäisyydellä kolme nopeutta: hidas, keskitaso ja nopea.',
    steps: ['Pidä etäisyys 12 cm', 'Ylin hitaasti: paksu viiva', 'Alin nopeasti: ohut viiva'],
    tips: ['Liian hidas lähellä seinää = valuma.', 'Liian nopea = katkeileva viiva.'],
  }),
  lineLesson('p1-kaaret', 'Kaaret ja ympyrät', 'Pyöreät muodot yhdellä liikkeellä.', (r) => {
    const c = [], cx = r.x + 55, cy = r.y + r.h / 2; for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2 - Math.PI / 2; c.push([cx + Math.cos(a) * 28, cy + Math.sin(a) * 28]); }
    const s = []; for (let k = 0; k <= 40; k++) { const u = k / 40; s.push([r.x + 110 + u * 95, r.y + r.h / 2 + Math.sin(u * Math.PI * 2) * 24]); }
    return [c, s];
  }, {
    cans: [can(BLACK, 'skinny')], stroke: { cap: 'skinny', dist: 10, speed: 20 }, band: 7, region: box(230, 90),
    goal: 'Ympyrä yhdellä vedolla ja aaltoviiva. Kaaret syntyvät olkapäästä, ei ranteesta.',
    steps: ['Ympyrä: aloita ylhäältä ja kierrä myötäpäivään', 'Aaltoviiva: vasemmalta oikealle tasaisella rytmillä'],
    tips: ['Pysy samalla etäisyydellä myös kaaren ulkoreunalla.'],
  }),
  {
    id: 'p1-tahtays', track: 'path', level: 1, title: 'Tähtäys ja pisteet', short: 'Lyhyet suihkut tarkasti merkkeihin.',
    build: () => {
      const region = box(180, 80), pts = [];
      for (let i = 0; i < 8; i++) pts.push([region.x + 20 + i * 20, region.y + 25 + (i % 2) * 30]);
      return {
        region, cans: [can('c110', 'universal')], shapes: { tgt: Sh.union(...pts.map(([x, y]) => Sh.circle(x, y, 4.5))) }, data: { pts },
        phases: [{
          title: 'Tähtäys', goal: 'Tee lyhyt suihkaus jokaisen merkin keskelle. Pidä käsi paikallaan.',
          steps: ['Etäisyys noin 8 cm', 'Lyhyt painallus jokaiseen merkkiin', 'Ei liikettä suihkun aikana'],
          tips: ['Pisteet ovat silmiä, tähtiä ja kiiltoja varten.'],
          show: { dots: 'pts' }, model: (Z, D) => D.pts.map(([x, y]) => st(0, [[x, y], [x + 0.3, y]], { cap: 'universal', dist: 10, speed: 3, pause: 0.12 })),
          checks: [{ type: 'dots', points: 'pts', color: 0, r: 1.4, w: 3, label: 'Osumat' }, { type: 'clean', allow: 'tgt', base: 'tgt', tol: 0.8 }, { type: 'drips', max: 10, w: 0.5 }],
        }],
      };
    },
  },
  {
    id: 'p1-tayttö', track: 'path', level: 1, title: 'Tasainen täyttö', short: 'Iso alue peittäväksi ilman laikkuja.',
    build: () => {
      const region = box(140, 80), r = Sh.rect(region.x + 25, region.y + 15, 90, 50);
      return {
        region, cans: [can('c126', 'superfat', 'gloss')], shapes: { r, gr: Sh.grow(r, 4) },
        phases: [{
          title: 'Tasainen täyttö', goal: 'Täytä suorakulmio peittäväksi. Ei aukkoja eikä valumia.',
          steps: ['Super Fat, etäisyys 18–25 cm', 'Vaakavedot alhaalta ylös', 'Jokainen veto peittää puolet edellisestä', 'Vedä aina reunan yli ennen suunnan vaihtoa'],
          tips: ['Fill alhaalta ylös: valumat eivät valu märän maalin läpi.', 'Kaksi ohutta kerrosta on parempi kuin yksi paksu.'],
          show: { zones: [['r', 0]] }, model: (Z) => fillS(Z.r, 0, { step: 2.6, pad: 1 }),
          checks: [{ type: 'cover', zone: 'r', color: 0, need: 0.93, w: 2 }, { type: 'even', zone: 'r', color: 0, w: 2 }, { type: 'clean', allow: 'gr', base: 'r', tol: 0.15 }, { type: 'drips', max: 2 }],
        }],
      };
    },
  },
  {
    id: 'p1-valumat', track: 'path', level: 1, title: 'Valumat kuriin', short: 'Paksu viiva monella ohuella kerroksella.',
    build: () => {
      const region = box(170, 60), r = Sh.rect(region.x + 20, region.y + 24, 130, 12);
      return {
        region, cans: [can('c110', 'nyfat', 'gloss')], shapes: { r, gr: Sh.grow(r, 5) },
        phases: [{
          title: 'Valumat kuriin', goal: 'Peitä 12 cm leveä kaista kiiltävällä, helposti valuvalla maalilla ilman yhtään valumaa.',
          steps: ['Kevyitä, nopeita vetoja: ei pysähdyksiä', 'Anna kerroksen vetäytyä hetki ennen seuraavaa', 'Pidä vähintään 12 cm etäisyys'],
          tips: ['Valuma syntyy, kun märkää maalia kertyy yhteen kohtaan liikaa.', 'Jos valuma syntyy, älä paikkaa heti märkää: odota.'],
          show: { zones: [['r', 0]] }, model: (Z) => [...fillS(Z.r, 0, { cap: 'nyfat', dist: 16, speed: 40, step: 2.4, pad: 1 }), ...fillS(Z.r, 0, { cap: 'nyfat', dist: 16, speed: 40, step: 2.4, pad: 1, fromTop: true })],
          checks: [{ type: 'cover', zone: 'r', color: 0, need: 0.88, w: 2 }, { type: 'drips', max: 1, w: 3 }, { type: 'clean', allow: 'gr', base: 'r', tol: 0.3 }],
        }],
      };
    },
  },
  {
    id: 'p1-hayvytys', track: 'path', level: 1, title: 'Häivytys', short: 'Kahden värin pehmeä liuku: tumma alas, vaalea ylös.',
    build: () => {
      const region = box(140, 90), r = Sh.rect(region.x + 25, region.y + 15, 90, 60);
      const low = Sh.rect(region.x + 25, region.y + 56, 90, 19), high = Sh.rect(region.x + 25, region.y + 15, 90, 19), mid = Sh.rect(region.x + 25, region.y + 31, 90, 28);
      return {
        region, cans: [can('c128', 'superfat'), can('c125', 'superfat'), can('c125', 'soft'), can('c128', 'soft')], shapes: { r, gr: Sh.grow(r, 4), low, high, mid },
        phases: [{
          title: 'Häivytys', goal: 'Tumma sininen alaosaan, vaalea yläosaan ja keskelle pehmeä liukuma.',
          steps: ['Purkki 1 (tumma): täytä alin kolmannes', 'Purkki 2 (vaalea): täytä ylin kolmannes', 'Keskivyöhyke soft-capeilla 25–30 cm:stä: tumma (purkki 4) ohenee ylöspäin, vaalea (purkki 3) ohenee alaspäin', 'Nopeat kevyet vedot – älä kuormita rajaa'],
          tips: ['Liuku syntyy etäisyydestä: kauempaa maali leviää pehmeämmin.', 'Älä kuormita rajaa: muutama nopea veto riittää.'],
          show: { zones: [['r', 0]], labels: [{ x: region.x + 120, y: region.y + 20, text: 'vaalea' }, { x: region.x + 120, y: region.y + 72, text: 'tumma' }] },
          model: (Z) => [...fillS(Z.low, 0, { pad: 1 }), ...fillS(Z.high, 1, { pad: 1, fromTop: true }), ...blend(Z.mid, 2, 3)],
          checks: [{ type: 'cover', zone: 'r', color: [0, 1], need: 0.92, w: 2 }, { type: 'fade', zone: 'r', top: 1, bottom: 0, w: 3 }, { type: 'clean', allow: 'gr', base: 'r', tol: 0.2 }, { type: 'drips', max: 2 }],
        }],
      };
    },
  },
  {
    id: 'p1-teippi', track: 'path', level: 1, title: 'Teippiviiva', short: 'Maalarinteipillä terävä suora reuna.',
    build: () => {
      const region = box(170, 80), y = region.y + 50, x0 = region.x + 20, x1 = region.x + 150;
      const above = Sh.rect(x0 + 5, region.y + 18, 120, 32);
      return {
        region, cans: [can('c138', 'nyfat')], shapes: { above, allow: Sh.rect(x0 - 4, region.y + 10, 138, 40.6) },
        phases: [{
          title: 'Teippiviiva', goal: 'Teippaa apuviivaa pitkin, maalaa alue teipin yläpuolelta ja irrota teippi.',
          steps: ['T = teippi: vedä teippi katkoviivaa pitkin (Shift pitää suorana)', 'B = spray: maalaa yläpuolinen alue niin, että maali ulottuu teipin päälle', 'P irrottaa teipin: alle jää terävä reuna'],
          tips: ['Paina teippi tiiviisti kiinni, muuten maali pääsee alle.', 'Irrota teippi, kun maali on vielä vähän märkää.'],
          show: { zones: [['above', 0]], lines: [{ polys: [H(x0, x1, y)], can: null, label: 'teippi tähän' }] },
          model: () => [{ mask: Sh.rect(x0 - 2, y, x1 - x0 + 4, 5) }, ...hatch({ ...rectR(x0 + 5, region.y + 18, 120, 34) }, 2.4).map((p) => st(0, p, { cap: 'nyfat', dist: 15, speed: 32 })), { unmask: true }],
          checks: [{ type: 'peeled' }, { type: 'edge', line: H(x0 + 8, x1 - 8, y), side: -1, w: 3 }, { type: 'cover', zone: 'above', color: 0, need: 0.85 }, { type: 'clean', allow: 'allow', base: 'above', tol: 0.2 }],
        }],
      };
    },
  },
  {
    id: 'p1-kallistus', track: 'path', level: 1, title: 'Purkin kallistus', short: 'Kallistettu purkki: toinen reuna terävä, toinen pehmeä sumu. Varjot ilman maskia.',
    build: () => {
      const region = box(260, 150), r = region;
      const L1 = [22, 46].map((y) => H(r.x + 14, r.x + 124, r.y + y));
      const L2 = [154, 184].map((x) => [[r.x + x, r.y + 12], [r.x + x, r.y + 76]]);
      const blk = Sh.rect(r.x + 40, r.y + 86, 100, 34);
      const L3 = [H(r.x + 44, r.x + 143, r.y + 122.5), [[r.x + 142.5, r.y + 90], [r.x + 142.5, r.y + 123]]];
      const b1 = Sh.stroke(L1, 16), b2 = Sh.union(b1, Sh.stroke(L2, 16)), b3 = Sh.union(b2, Sh.grow(blk, 9));
      const tdemo = { cap: 'nyfat', dist: 15, speed: 20, tilt: 45 };
      return {
        region, cans: [can('c126', 'nyfat'), can('c102', 'superfat'), can(BLACK, 'superfat')], shapes: { b1, b2, b3, blk },
        prep: (Z) => fillS(Z.blk, 1, { pad: 1 }),
        phases: [{
          title: 'Terävä yläreuna', goal: 'Kallista purkkia niin, että sumu leviää alaspäin, ja vedä kaksi vaakaviivaa. Yläreunan pitää jäädä teräväksi.',
          steps: ['Pidä A pohjassa ja vedä hiirtä alaspäin: kallistus kasvaa (noin 35°), nuoli näyttää sumun suunnan', 'Päästä A: kallistus lukittuu, tähtäin näyttää jäljen', 'Vedä viivat vasemmalta oikealle NY Fatilla noin 12 cm:stä'],
          tips: ['Purkin lähempi reuna tekee terävän rajan, kauempi reuna levittää maalin sumuksi.', 'Mitä enemmän kallistat, sitä leveämpi ja pehmeämpi sumu.'],
          show: { lines: [{ polys: L1, can: 0, label: 'terävä ylös' }] },
          model: () => L1.map((p) => st(0, p, { ...tdemo, tdir: 90 })),
          checks: [{ type: 'tiltEdge', guide: L1, color: 0, sharp: -1, w: 3 }, { type: 'width', id: 'w1', guide: L1, color: 0, cal: true, cvOk: 0.3, w: 1 }, { type: 'clean', allow: 'b1', base: 'b1', color: 0, tol: 0.6 }, { type: 'drips', max: 2 }],
        }, {
          title: 'Terävä vasen reuna', goal: 'Käännä kallistus oikealle ja vedä kaksi pystyviivaa ylhäältä alas. Vasen reuna terävä, sumu oikealle.',
          steps: ['A pohjassa + hiiri oikealle: sumu kääntyy oikealle', 'Pystyviivat ylhäältä alas', 'Pidä sama kallistus koko vedon ajan'],
          tips: ['Kallistuksen suunta ratkaisee, kumpi reuna on terävä – katso tähtäimen keltaista nuolta.'],
          show: { lines: [{ polys: L2, can: 0, label: 'terävä vasemmalle' }] },
          model: () => L2.map((p) => st(0, p, { ...tdemo, tdir: 0 })),
          checks: [{ type: 'tiltEdge', guide: L2, color: 0, sharp: 1, w: 3 }, { type: 'width', id: 'w2', guide: L2, color: 0, cal: true, cvOk: 0.3, w: 1 }, { type: 'clean', allow: 'b2', base: 'b2', color: 0, tol: 0.6 }, { type: 'drips', max: 2 }],
        }, {
          title: 'Varjo kappaleelle', goal: 'Tee keltaiselle palikalle varjo alle ja oikealle: terävä reuna kiinni palikassa, sumu poispäin.',
          steps: ['Purkki 3 (musta Super Fat)', 'Alareuna: kallistus alaspäin, veto vasemmalta oikealle palikan reunaa pitkin', 'Oikea reuna: kallistus oikealle, veto ylhäältä alas', 'Pidä terävä reuna tiiviisti palikassa'],
          tips: ['Näin tehdään pehmeät pudotusvarjot ja 3D-reunat nopeasti ilman teippiä.', 'Valo tulee vasemmalta ylhäältä, joten varjo jää alas oikealle.'],
          show: { lines: [{ polys: L3, can: 2, label: 'varjo' }] },
          model: () => [st(2, L3[0], { ...tdemo, cap: 'superfat', speed: 24, tdir: 90 }), st(2, L3[1], { ...tdemo, cap: 'superfat', speed: 24, tdir: 0 })],
          checks: [{ type: 'tiltEdge', guide: [L3[0]], color: 2, sharp: -1, w: 2, name: 'Alavarjo' }, { type: 'tiltEdge', guide: [L3[1]], color: 2, sharp: 1, w: 2, name: 'Sivuvarjo' }, { type: 'clean', allow: 'b3', base: 'blk', color: 2, tol: 0.5 }, { type: 'drips', max: 2 }],
        }],
      };
    },
  },
  {
    id: 'p1-pahvi', track: 'path', level: 1, title: 'Pahvimaski', short: 'Käsin pidetty pahvi: nopea, hieman pehmeä reuna.',
    build: () => {
      const region = box(150, 90), a = [region.x + 30, region.y + 75], b = [region.x + 115, region.y + 15];
      const tri = Sh.poly([[region.x + 25, region.y + 12], b, a]);
      return {
        region, cans: [can('c106', 'nyfat')], shapes: { tri, allow: Sh.grow(tri, 0.8) }, data: { a, b },
        phases: [{
          title: 'Pahvimaski', goal: 'Aseta pahvi vinoa apuviivaa pitkin ja suihkuta reunan yli vasemmalle.',
          steps: ['C = pahvi: klikkaa paikalleen, kahvasta tai Shift+rullalla kääntö', 'Kohdistus (G) auttaa osumaan viivaan', 'Suihkuta kohtisuoraan pahvin reunaa kohti', 'Irrota pahvi (P)'],
          tips: ['Pahvin reuna on vähän pehmeämpi kuin teipin: se ei ole liimattu seinään.'],
          show: { zones: [['tri', 0]], lines: [{ polys: [[a, b]], can: null, label: 'pahvin reuna' }] },
          model: () => [{ mask: Sh.poly([a, b, [b[0] + 60, b[1]], [a[0] + 60, a[1] + 10]]) }, ...hatch(rectR(region.x + 25, region.y + 12, 95, 66), 2.6).map((p) => st(0, p, { cap: 'nyfat', dist: 16, speed: 32 })), { unmask: true }],
          checks: [{ type: 'peeled' }, { type: 'edge', line: [a, b], side: -1, w: 3 }, { type: 'cover', zone: 'tri', color: 0, need: 0.8 }],
        }],
      };
    },
  },

  // ===== Level 2: letters =====
  {
    id: 'p2-anatomia', track: 'path', level: 2, title: 'Kirjaimen rakenne', short: 'Rungot, kaaret ja apuviivat baseline–midline–capline.',
    build: () => {
      const region = box(230, 100), L = fitWord('ABC', { x: region.x + 30, y: region.y + 18, w: 170, h: 64 }, { gap: 3 });
      const stems = L.strokes.filter((s) => s.length === 2), bowls = L.strokes.filter((s) => s.length > 2);
      const guide = [L.letters[0].x0 - 8, L.letters[L.letters.length - 1].x1 + 8];
      const yTop = L.strokes.flat().reduce((m, p) => Math.min(m, p[1]), 999), yBot = yTop + L.h;
      return {
        region, cans: [can(BLACK, 'skinny')], shapes: { all: Sh.stroke(L.strokes, 7) },
        phases: [
          { title: 'Rungot ja poikkiviivat', goal: 'Ensin suorat osat: rungot ja poikkiviivat. Ne ovat kirjaimen luuranko.', steps: ['Skinny, 10 cm', 'Vedä jokainen suora osa yhtenä vetona', 'Pysy baselinen ja caplinen välissä'], tips: ['Selkeä rakenne ensin, tyyli vasta sen jälkeen.'],
            show: { lines: [{ polys: stems, can: 0 }, { polys: [H(guide[0], guide[1], yTop), H(guide[0], guide[1], (yTop + yBot) / 2), H(guide[0], guide[1], yBot)], can: null, label: 'capline · midline · baseline', faint: true }] },
            model: () => stems.map((p) => st(0, p, { cap: 'skinny', dist: 10, speed: 22 })), checks: [{ type: 'width', id: 's', guide: stems, color: 0, cal: true, w: 3 }, { type: 'clean', allow: 'all', base: 'all', tol: 0.6 }, { type: 'drips', max: 2 }] },
          { title: 'Kaaret', goal: 'Lisää kaaret (bowls) yhtenäisinä liikkeinä. Kaari liittyy runkoon ilman nykäystä.', steps: ['Aloita kaari rungon kohdalta', 'Pidä nopeus tasaisena koko kaaren ajan'], tips: ['Sisäaukot (counterit) pieniksi = aggressiivinen, isoiksi = pehmeä.'],
            show: { lines: [{ polys: bowls, can: 0 }] }, model: () => bowls.map((p) => st(0, p, { cap: 'skinny', dist: 10, speed: 20 })), checks: [{ type: 'width', id: 'b', guide: bowls, color: 0, cal: true, w: 3 }, { type: 'clean', allow: 'all', base: 'all', tol: 0.6 }, { type: 'drips', max: 2 }] },
        ],
      };
    },
  },
  {
    id: 'p2-kallistus', track: 'path', level: 2, title: 'Kallistus ja rytmi', short: 'Sama 15° kallistus jokaisessa kirjaimessa.',
    build: () => {
      const region = box(240, 100), L = fitWord('WAVE', { x: region.x + 20, y: region.y + 18, w: 200, h: 62 }, { gap: 2.4, slant: 0.27 });
      return {
        region, cans: [can('c122', 'skinny')], shapes: { all: Sh.stroke(L.strokes, 7) },
        phases: [{ title: 'Kallistus', goal: 'Kirjoita sana luurankoa pitkin. Jokainen kirjain kallistuu samaan 15° kulmaan.', steps: ['Skinny, 10 cm', 'Kirjain kerrallaan, vasemmalta oikealle', 'Rungot samansuuntaisiksi'], tips: ['Yhtenäinen kallistus sitoo kirjaimet yhdeksi kokonaisuudeksi.'],
          show: { lines: [{ polys: L.strokes, can: 0 }] }, model: () => L.strokes.map((p) => st(0, p, { cap: 'skinny', dist: 10, speed: 24 })),
          checks: [{ type: 'width', id: 'w', guide: L.strokes, color: 0, cal: true, w: 3 }, { type: 'clean', allow: 'all', base: 'all', tol: 0.6 }, { type: 'drips', max: 2 }] }],
      };
    },
  },
  {
    id: 'p2-tagi', track: 'path', level: 2, title: 'Tagi', short: 'Ensin tarkasti, sitten sama nopeasti ja harvoin vedoin.',
    build: () => tagBuild('FLOW', box(240, 120)),
  },
  {
    id: 'p2-flare', track: 'path', level: 2, title: 'Flare', short: 'Leveästä ohueksi: veto, joka häipyy.',
    build: () => {
      const region = box(200, 90), lines = [0, 1, 2, 3, 4].map((i) => [[region.x + 25 + i * 34, region.y + 70], [region.x + 45 + i * 34, region.y + 22]]);
      return {
        region, cans: [can(BLACK, 'nyfat')], shapes: { all: Sh.stroke(lines, 12) },
        phases: [{ title: 'Flare', goal: 'Viisi vetoa: aloita kaukaa (leveä) ja tuo purkki lähelle samalla kun vauhti kiihtyy (ohut kärki).', steps: ['Aloita 25–30 cm etäisyydeltä', 'Paina W kesken vedon: purkki tulee lähemmäs', 'Kiihdytä loppua kohti ja päästä irti liikkeessä'], tips: ['Flare on merkki hyvästä purkin hallinnasta.', 'Sama liike sopii tagin loppuvetoihin.'],
          show: { lines: [{ polys: lines, can: 0 }] }, model: () => lines.map((p) => st(0, p, { cap: 'nyfat', dist: [28, 5], speed: [12, 70] })),
          checks: [{ type: 'taper', guide: lines, color: 0, w: 3 }, { type: 'clean', allow: 'all', base: 'all', tol: 0.6 }, { type: 'drips', max: 2 }] }],
      };
    },
  },
  {
    id: 'p2-kflare', track: 'path', level: 2, title: 'Käänteinen flare', short: 'Ohuesta leveäksi: terävä alku, pehmeä sumuinen loppu.',
    build: () => {
      const region = box(200, 90), lines = [0, 1, 2, 3, 4].map((i) => [[region.x + 25 + i * 34, region.y + 70], [region.x + 45 + i * 34, region.y + 22]]);
      return {
        region, cans: [can(BLACK, 'nyfat')], shapes: { all: Sh.stroke(lines, 14) },
        phases: [{ title: 'Käänteinen flare', goal: 'Viisi vetoa: aloita läheltä ja nopeasti (terävä), vie purkki kauas ja hidasta (leveä, pehmeä loppu).', steps: ['Aloita noin 5 cm etäisyydeltä', 'Paina S kesken vedon: purkki loittonee', 'Hidasta loppua kohti'], tips: ['Käänteinen flare sopii liekkeihin, savuun ja vauhtiviivoihin.', 'Sumu loppupäässä kuuluu tekniikkaan.'],
          show: { lines: [{ polys: lines, can: 0 }] }, model: () => lines.map((p) => st(0, p, { cap: 'nyfat', dist: [5, 28], speed: [70, 12] })),
          checks: [{ type: 'taper', guide: lines, color: 0, reverse: true, w: 3 }, { type: 'clean', allow: 'all', base: 'all', tol: 0.9 }, { type: 'drips', max: 2 }] }],
      };
    },
  },
  {
    id: 'p2-fatcap', track: 'path', level: 2, title: 'Fat cap -tagi', short: 'Paksu tagi, hallitut valumat, kruunu, alleviivaus ja pisteet.',
    build: () => fatTagBuild('KUNKKU', box(300, 150)),
  },
  {
    id: 'p2-aakkoset', track: 'path', level: 2, title: 'Tagiaakkoset', short: 'Koko aakkosto handstylena: sama kallistus ja koko joka kirjaimessa.',
    build: () => alphaBuild(box(370, 190)),
  },
  {
    id: 'p2-hollow', track: 'path', level: 2, title: 'Hollow', short: 'Pelkkä outline yhdellä värillä: nopea ja paljastava.',
    build: () => hollowBuild('OK', box(210, 110)),
  },
  {
    id: 'p2-hollow-luonnos', track: 'path', level: 2, title: 'Hollow luonnoksen kautta', short: 'Ensin vaalea luonnos, sitten musta outline sen päälle.',
    build: () => {
      const region = box(200, 110), set = bubbleSet('OK', region);
      return {
        region, cans: [can('c105', 'skinny'), can(BLACK, 'nyfat')], shapes: letterZones(set),
        phases: [P.sketch(0), { ...P.outline(1, set.ow), goal: 'Vedä outline luonnoksen päälle. Hollow jää sisältä tyhjäksi.', checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.85, w: 3, label: 'Outline' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.25 }, { type: 'drips', max: 2 }] }],
      };
    },
  },
  {
    id: 'p2-dusting', track: 'path', level: 2, title: 'Dusting-fill', short: 'Kevyt, nopea fill joka säästää maalia.',
    build: () => {
      const region = box(200, 110), set = bubbleSet('OK', region);
      return {
        region, cans: [can('c114', 'superfat')], shapes: letterZones(set),
        phases: [{ title: 'Dusting', goal: 'Täytä kirjaimet nopealla, kevyellä sumutuksella. Pohja saa kuultaa, mutta väriä on joka kohdassa.', steps: ['Super Fat 25–30 cm', 'Nopeat, harvat vedot', 'Yksi kerros riittää'], tips: ['Dusting on nopea ja säästää maalia, mutta peitto jää kevyeksi.'],
          show: { zones: [['fill', 0]] }, model: (Z) => fillS(Z.fill, 0, { dist: 28, speed: 60, step: 4.5 }),
          checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.6, w: 2 }, { type: 'speed', max: 14, w: 2 }, { type: 'clean', allow: 'gOuter', base: 'fill', color: 0, tol: 0.3 }] }],
      };
    },
  },
  {
    id: 'p2-throwup', track: 'path', level: 2, title: 'Throw-up vaihe vaiheelta', short: 'Luonnos, fill, outline, varjo ja highlightit samaan teokseen.',
    build: () => throwBuild('OHO', box(240, 120)),
  },
  {
    id: 'p2-kuplat', track: 'path', level: 2, title: 'Päällekkäiset kuplat', short: 'Kuplakirjaimet limittäin: ääriviiva edestä taakse, valumat ja alleviivaus.',
    build: () => overlapBuild('BOOM', box(280, 140)),
  },
  {
    id: 'p2-throw2', track: 'path', level: 2, title: 'Kaksivärinen throw-up', short: 'Kaksi fill-väriä terävällä rajalla ja musta outline. Nopeus ratkaisee.',
    build: () => {
      const region = box(230, 115), set = bubbleSet('YES', region);
      const ys = set.letters.flat().map((p) => p[1]), y0 = Math.min(...ys) - set.t / 2, hh = Math.max(...ys) + set.t / 2 - y0, ym = y0 + hh * 0.52;
      const top = Sh.minus(set.fill, Sh.rect(0, ym, 400, 200)), bot = Sh.minus(set.fill, Sh.rect(0, 0, 400, ym));
      const Z = letterZones(set, { top, bot, topCore: Sh.minus(Sh.grow(top, -1.5), Sh.rect(0, ym - 2.5, 400, 5)), botCore: Sh.minus(Sh.grow(bot, -1.5), Sh.rect(0, ym - 2.5, 400, 5)) });
      return {
        region, cans: [can('c126', 'superfat', 'gloss'), can('c114', 'superfat', 'gloss'), can(BLACK, 'nyfat')], shapes: Z,
        phases: [
          { ...P.fill(0), title: 'Ensimmäinen väri', goal: 'Sininen kirjainten yläpuoliskoon nopeasti ja peittävästi. Ei luonnosta: kirjaimet syntyvät suoraan.',
            steps: ['Sininen super fat (purkki 1), 18–20 cm', 'Täytä merkitty yläpuolisko, keskilinjan yli saa mennä vähän', 'Nopeat vaakavedot'],
            tips: ['Kaksivärinen fill: kaksi väriä vierekkäin terävällä rajalla, ei häivytystä.', 'Valitse värit, jotka erottuvat toisistaan ja mustasta.'],
            show: { zones: [['top', 0]] }, model: (Zz) => fillS(Zz.top, 0, { step: 2.6, fromTop: true }),
            checks: [{ type: 'cover', zone: 'topCore', color: 0, need: 0.88, w: 3, label: 'Yläpuolisko' }, { type: 'clean', allow: 'gOuter', base: 'top', color: 0, tol: 0.2 }, { type: 'drips', max: 2 }, { type: 'speed', max: 30 }] },
          { ...P.fill(1), title: 'Toinen väri', goal: 'Pinkki alapuoliskoon. Vedä raja ensin yhdellä suoralla vedolla, sitten täytä alas.',
            steps: ['Pinkki super fat (purkki 2), 18 cm', 'Rajaveto ensin keskilinjaan, vähän lähempää (14 cm), jotta raja on terävä', 'Täytä loput alaspäin'],
            tips: ['Raja voi olla suora, vino tai aaltoileva – tärkeintä että se kulkee samalla korkeudella kaikissa kirjaimissa.', 'Toinen väri peittää ensimmäisen yli menneen reunan.'],
            show: { zones: [['bot', 1]] }, model: (Zz) => fillS(Zz.bot, 1, { step: 2.6 }),
            checks: [{ type: 'cover', zone: 'botCore', color: 1, need: 0.88, w: 3, label: 'Alapuolisko' }, { type: 'cover', zone: 'topCore', color: 0, need: 0.8, label: 'Sininen ehjänä' }, { type: 'clean', allow: 'gOuter', base: 'bot', color: 1, tol: 0.2 }, { type: 'drips', max: 2 }, { type: 'speed', max: 30 }] },
          { ...P.outline(2, set.ow, { fillColors: [0, 1] }), goal: 'Musta outline yhdellä kierroksella. Kaksi fill-väriä ja musta reuna: kova kontrasti.' },
        ],
      };
    },
  },
  {
    id: 'p2-calli', track: 'path', level: 2, title: 'Calligraffiti', short: 'Calligraphy-cap lukitulla 45° kulmalla: ohut ja paksu veto.',
    build: () => calliBuild('RAUHA', box(250, 120)),
  },
  {
    id: 'p2-cutback', track: 'path', level: 2, title: 'Cutback', short: 'Leikkaa sotkuinen outline teräväksi fillin värillä.',
    build: () => {
      const region = box(200, 110), set = bubbleSet('OK', region);
      return {
        region, cans: [can('c114', 'nyfat'), can(BLACK, 'nyfat')], shapes: letterZones(set, { cutc: Sh.grow(set.fill, -1.2) }),
        prep: (Z) => [...fillS(Z.fill, 0, { step: 3 }), ...traceS(Z.olc, 1, { cap: 'superfat', dist: 26, speed: 12 })],
        phases: [{ title: 'Cutback', goal: 'Outline on liian paksu ja epätasainen. Leikkaa sitä sisäpuolelta fillin värillä, kunnes se on merkityn paksuinen.', steps: ['Purkki 1 (fillin väri), NY Fat 8–12 cm', 'Vedä outlinen sisäreunaa pitkin nopein vedoin', 'Tee kaaret ja kulmat yhtä terävästi'], tips: ['Cutback on nopein tapa saada terävä reuna ilman teippiä.'],
          show: { zones: [['outline', 1]] }, model: (Z) => traceS(Z.cutc, 0, { cap: 'nyfat', dist: 9, speed: 22 }),
          checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.9, w: 3, label: 'Fill puhdas' }, { type: 'cover', zone: 'outline', color: 1, need: 0.8, w: 2, label: 'Outline jäljellä' }, { type: 'drips', max: 2 }] }],
      };
    },
  },

  // ===== Level 3: piece techniques =====
  {
    id: 'p3-block', track: 'path', level: 3, title: 'Blockbuster vaihe vaiheelta', short: 'Valtavat suorat kirjaimet 2–3 värillä: hopea, musta outline ja 3D.',
    build: () => blockBuild('TOP', box(250, 120), { simple: true }),
  },
  {
    id: 'p3-block-color', track: 'path', level: 3, title: 'Värikäs block-piece', short: 'Suorat kirjaimet: luonnos, fill, outline, 3D, reunaviiva ja highlight.',
    build: () => blockBuild('TOP', box(250, 120), { fade: false }),
  },
  {
    id: 'p3-dub', track: 'path', level: 3, title: 'Dub', short: 'Straight letter hopealla ja mustalla: nopea ja selkeä.',
    build: () => blockBuild('DUB', box(240, 120), { dub: true, t: 0.16, slant: 0.12, gap: 3.2 }),
  },
  {
    id: 'p3-sapluuna', track: 'path', level: 3, title: 'Sapluuna kahdella kerroksella', short: 'Saaret ja sillat, kohdistusmerkit ja kevyet kerrokset 15–20 cm päästä.',
    build: () => stencilBuild(box(120, 80)),
  },
  {
    id: 'p3-fullcolor', track: 'path', level: 3, title: 'Full colour piece', short: 'Pohjustus ensin, sitten värikäs piece taustoineen.',
    build: () => blockBuild('COLOR', box(310, 145), { fade: true, clouds: true, second: true, prime: true }),
  },
  {
    id: 'p3-3d-pudotus', track: 'path', level: 3, title: '3D 1: pudotusvarjo', short: 'Kirjaimen siirretty kopio alas oikealle: helpoin 3D.',
    build: () => d3DropBuild('BOX', box(240, 120)),
  },
  {
    id: 'p3-3d-palikka', track: 'path', level: 3, title: '3D 2: umpinainen palikka', short: 'Särmät kulmista samaan suuntaan, täyttö ja reunaviiva.',
    build: () => d3BlockBuild('BOX', box(240, 120)),
  },
  {
    id: 'p3-3d-persp', track: 'path', level: 3, title: '3D 3: perspektiivi', short: 'Särmät kohti katoamispistettä: kirjaimet nousevat seinästä.',
    build: () => d3PerspBuild('TOP', box(250, 140)),
  },
  {
    id: 'p3-3d-valo', track: 'path', level: 3, title: '3D 4: valo ja varjo', short: 'Kolme sävyä: valaistu etupinta, keskitumma sivu, tummin pohja.',
    build: () => d3LightBuild('BOX', box(240, 120)),
  },
  {
    id: 'p3-3d-tyyli', track: 'path', level: 3, title: '3D 5: 3D ilman outlinea', short: 'Kirjaimet pelkkinä valaistuina kappaleina, ei ääriviivoja.',
    build: () => d3StyleBuild('BOX', box(240, 120)),
  },
  {
    id: 'p3-fade', track: 'path', level: 3, title: 'Kaksivärinen häivytys', short: 'Vaalea ylhäältä, tumma alhaalta ja liukuma kauempaa – sama korkeus koko sanassa.',
    build: () => fadeFillBuild('TILA', box(300, 140)),
  },
  {
    id: 'p3-piece', track: 'path', level: 3, title: 'Piece vaihe vaiheelta', short: 'Luonnos, häivytys, tausta, outline, 3D, highlight ja second outline.',
    build: () => blockBuild('FRESH', box(300, 140), { fade: true, clouds: true, second: true }),
  },

  // ===== Level 4: advanced =====
  {
    id: 'p4-kromi', track: 'path', level: 4, title: 'Kromi ja musta', short: 'Klassinen silver: kromifill ja musta outline.',
    build: () => {
      const region = box(220, 110), set = bubbleSet('ZAP', region);
      return {
        region, cans: [can('m0', 'superfat', 'chrome'), can(BLACK, 'nyfat')], shapes: letterZones(set),
        phases: [{ ...P.fill(0), title: 'Kromifill', goal: 'Kromi peittää nopeasti ja kiiltää. Täytä kirjaimet yhdellä kerroksella.', tips: ['Kromi on korkeapaineista: liiku ripeästi, ettei se valu.'] }, P.outline(1, set.ow, { fillColors: [0] })],
      };
    },
  },
  {
    id: 'p4-candy', track: 'path', level: 4, title: 'Candy-kerrokset', short: 'Läpikuultava sävy syvenee kerros kerrallaan.',
    build: () => {
      const region = box(200, 80), bx = (i) => Sh.rect(region.x + 20 + i * 55, region.y + 20, 45, 40);
      return {
        region, cans: [can('k0', 'nyfat', 'candy'), can('m0', 'superfat', 'chrome')], shapes: { b0: bx(0), b1: bx(1), b2: bx(2), all: Sh.grow(Sh.union(bx(0), bx(1), bx(2)), 4) },
        prep: (Z) => [...fillS(Z.b0, 1, { pad: 1 }), ...fillS(Z.b1, 1, { pad: 1 }), ...fillS(Z.b2, 1, { pad: 1 })],
        phases: [{ title: 'Candy', goal: 'Kromipohjan päälle candy: vasempaan ruutuun 1 kerros, keskimmäiseen 2 ja oikeaan 3.', steps: ['Candy punainen, NY Fat 15–20 cm', 'Yksi tasainen kerros = yksi kierros koko ruudun yli', 'Anna kerroksen vetäytyä ennen seuraavaa'], tips: ['Candy kuultaa: pohjan väri ja kerrosten määrä ratkaisevat sävyn.', 'Kirkas pohja (kromi tai valkoinen) tekee candysta hehkuvan.'],
          show: { zones: [['b0', 0], ['b1', 0], ['b2', 0]], labels: [0, 1, 2].map((i) => ({ x: region.x + 22 + i * 55, y: region.y + 16, text: `${i + 1} kerros${i ? 'ta' : ''}` })) },
          model: (Z) => [0, 1, 2].flatMap((i) => Array.from({ length: i + 1 }, (_, k) => fillS(Z[`b${i}`], 0, { cap: 'nyfat', dist: 16, speed: 34, step: 2.4, pad: 1, fromTop: k % 2 === 1 })).flat()),
          checks: [{ type: 'layers', zones: ['b0', 'b1', 'b2'], w: 3 }, { type: 'clean', allow: 'all', base: 'b0', color: 0, tol: 0.6 }, { type: 'drips', max: 2 }] }],
      };
    },
  },
  {
    id: 'p4-neon', track: 'path', level: 4, title: 'Neon valkoisen päälle', short: 'Heikosti peittävä neon tarvitsee valkoisen pohjan.',
    build: () => {
      const region = box(190, 80), a = Sh.rect(region.x + 20, region.y + 18, 65, 44), b = Sh.rect(region.x + 105, region.y + 18, 65, 44);
      return {
        region, cans: [can('n2', 'nyfat', 'neon'), can(WHITE, 'superfat')], shapes: { a, b, all: Sh.grow(Sh.union(a, b), 4) },
        prep: (Z) => fillS(Z.b, 1, { pad: 1 }),
        phases: [{ title: 'Neon', goal: 'Maalaa neonpinkki molempiin ruutuihin. Vertaa: oikealla on valkoinen pohja.', steps: ['Neon pinkki, NY Fat 15 cm', 'Kaksi ohutta kerrosta molempiin ruutuihin'], tips: ['Neon hehkuu vain vaalealla pohjalla.', 'Neon haalistuu auringossa nopeimmin.'],
          show: { zones: [['a', 0], ['b', 0]], labels: [{ x: region.x + 22, y: region.y + 14, text: 'paljas seinä' }, { x: region.x + 107, y: region.y + 14, text: 'valkoinen pohja' }] },
          model: (Z) => [...fillS(Z.a, 0, { cap: 'nyfat', dist: 15, speed: 30, step: 2.2, pad: 1 }), ...fillS(Z.b, 0, { cap: 'nyfat', dist: 15, speed: 30, step: 2.2, pad: 1 }), ...fillS(Z.a, 0, { cap: 'nyfat', dist: 15, speed: 30, step: 2.2, pad: 1, fromTop: true }), ...fillS(Z.b, 0, { cap: 'nyfat', dist: 15, speed: 30, step: 2.2, pad: 1, fromTop: true })],
          checks: [{ type: 'cover', zone: 'a', color: 0, need: 0.8, label: 'Vasen' }, { type: 'cover', zone: 'b', color: 0, need: 0.8, label: 'Oikea' }, { type: 'clean', allow: 'all', base: 'a', color: 0, tol: 0.4 }, { type: 'drips', max: 2 }] }],
      };
    },
  },
  {
    id: 'p4-roiske', track: 'path', level: 4, title: 'Needle-roiskeet', short: 'Pistemäinen tekstuuri needle-capilla.',
    build: () => {
      const region = box(170, 90), c = Sh.circle(region.x + 85, region.y + 45, 30);
      return {
        region, cans: [can('c118', 'needle')], shapes: { c, gc: Sh.grow(c, 4) },
        phases: [{ title: 'Roiskeet', goal: 'Tee ympyrän sisään pisteistä ja roiskeista tekstuuri. Ei kokonaan peittävä.', steps: ['Needle-cap: se roiskii pisaroita', 'Lyhyitä nykäyksiä 15–25 cm etäisyydeltä', 'Tavoite noin puolet pinnasta'], tips: ['Roiskeita käytetään taustoissa ja tekstuureissa.'],
          show: { zones: [['c', 0]] }, model: (Z) => hatch(Z.c, 3).map((p) => st(0, p, { cap: 'needle', dist: 18, speed: 22 })),
          checks: [{ type: 'cover', zone: 'c', color: 0, need: 0.15, w: 2, label: 'Tekstuuri' }, { type: 'clean', allow: 'gc', base: 'c', tol: 0.4 }] }],
      };
    },
  },
  {
    id: 'p4-wild', track: 'path', level: 4, title: 'Wildstylen alkeet', short: 'Luuranko, paksuus, nuolet rungoista ja outline.',
    build: () => wildBuild('ARK', box(260, 130)),
  },
  {
    id: 'p4-wildfull', track: 'path', level: 4, title: 'Wildstyle', short: 'Nuolet joka kirjaimessa, piikit, 3D ja kipinät.',
    build: () => wildBuild('NOVA', box(300, 145), { full: true }),
  },

  // ===== Level 5: roller and brush (emulsion) =====
  {
    id: 'p4-rullalauta', track: 'path', level: 4, title: 'Liekehtivä rullalauta', short: 'Esine ensin, sitten flare-liekit S-kaarina, ääriviiva ja kiilto.',
    build: () => skateBuild(box(320, 150)),
  },
  {
    id: 'p5-tela-pohja', track: 'path', level: 5, title: 'Telapohja', short: 'Tausta emulsiolla: yksi veto peittää, kasta ajoissa, limitä vedot.',
    build: () => {
      const region = box(300, 150), r = { x: region.x + 10, y: region.y + 10, w: region.w - 20, h: region.h - 20 };
      const all = Sh.rect(r.x, r.y, r.w, r.h), lowR = { x: r.x, y: r.y + r.h * 0.62, w: r.w, h: r.h * 0.38 };
      const low = Sh.rect(lowR.x, lowR.y, lowR.w, lowR.h), up = Sh.rect(r.x, r.y, r.w, r.h * 0.58);
      return {
        region, wall: 'underpass', seed: 8, cans: [tool('c126', 'r18'), tool('c128', 'r18')],
        shapes: { all, gall: Sh.grow(all, 3.5), low, glow: Sh.grow(low, 3.5), up },
        phases: [
          { title: 'Pohjamaalaus', goal: 'Rullaa koko alue siniseksi pystyvedoin. Emulsio peittää yhdellä vedolla, kun telassa on maalia.',
            steps: ['Tela (J) on valittu: kasta maaliin painamalla D', 'Rullaa ylhäältä alas, seuraava veto limittäin edellisen viereen', 'Kun jälki alkaa raidoittua, kasta uudelleen (D)'],
            tips: ['Kuiva tela jättää raitoja ja aukkoja: kasta ennen kuin maali loppuu.', 'Telan reunoihin jää ohut paksumpi maalijuova. Limitä vedot, niin juovat sulautuvat.', 'Lautamuotin saumat ja huokoset jäävät näkyviin vähän: se kuuluu pintaan.'],
            show: { zones: [['all', 0]] }, model: () => rollRect(r, 0, 18, { every: 1 }),
            checks: [{ type: 'cover', zone: 'all', color: 0, need: 0.92, w: 3, label: 'Pohja' }, { type: 'even', zone: 'all', color: 0, w: 2 }, { type: 'clean', allow: 'gall', base: 'all', color: 0, tol: 0.12 }] },
          { title: 'Kaksisävyinen pohja', goal: 'Rullaa alaosaan tummempi kaista vaakavedoin. Raja pysyy suorana, kun tela kulkee rajan suuntaisesti.',
            steps: ['Valitse tumma sininen (purkki 2) ja kasta (D)', 'Rullaa vaakaan vasemmalta oikealle: tela kääntyy kulkusuuntaan', 'Pidä telan yläreuna merkityllä rajalla'],
            tips: ['Kaksisävyinen tausta antaa piecelle horisontin.', 'Tela kääntyy aina poikittain kulkusuuntaan nähden.'],
            show: { zones: [['low', 1]] },
            model: () => { const out = []; const n = Math.ceil(lowR.h / 15); for (let k = 0; k < n; k++) { const y = lowR.y + 9 + k * ((lowR.h - 18) / Math.max(1, n - 1)); const xs = [lowR.x + 0.5, lowR.x + lowR.w / 2 + 6, lowR.x + lowR.w / 2 - 6, lowR.x + lowR.w - 0.5]; out.push(wetS(1, [[xs[0], y], [xs[1], y]], { speed: 40 }), wetS(1, [[xs[3], y], [xs[2], y]], { speed: 40 })); } return out; },
            checks: [{ type: 'cover', zone: 'low', color: 1, need: 0.9, w: 3, label: 'Alakaista' }, { type: 'cover', zone: 'up', color: 0, need: 0.9, w: 2, label: 'Yläosa ehjänä' }, { type: 'clean', allow: 'glow', base: 'low', color: 1, tol: 0.15 }] },
        ],
      };
    },
  },
  {
    id: 'p5-roller', track: 'path', level: 5, title: 'Roller-kirjaimet', short: 'Isot kirjaimet suoraan telalla, ääriviiva siveltimellä.',
    build: () => rollerBuild('TELA', box(340, 160)),
  },
  {
    id: 'p5-sivellin', track: 'path', level: 5, title: 'Sivellin: outline ja teksti', short: 'Throw-upin outline ja pieni teksti siveltimellä.',
    build: () => brushBuild('OK', box(240, 140)),
  },
  {
    id: 'p5-muraali', track: 'path', level: 5, title: 'Muraali', short: 'Tausta telalla, pyöreä hahmo spraylla, ääriviivat siveltimellä.',
    build: () => muralBuild(box(300, 170)),
  },
  {
    id: 'p2-freestyle', track: 'path', level: 2, title: 'Freestyle', short: 'Kuplakirjaimet suoraan ilman luonnosta: fill, outline ja kiilto.',
    build: () => freestyleBuild('VAPA', box(280, 130)),
  },
  {
    id: 'p3-rosoinen', track: 'path', level: 3, title: 'Rosoinen outline', short: 'Halkeillut outline pätkinä, paksunnokset ja terävöinti needlellä.',
    build: () => crustyBuild('KAJ', box(260, 130)),
  },
  {
    id: 'p3-varjokirjaimet', track: 'path', level: 3, title: 'Varjokirjaimet', short: 'Kirjain jää seinän väriseksi: näkyviin vain 3D-sivut ja pudotusvarjo.',
    build: () => shadowLetterBuild('VARJO', box(310, 130)),
  },
  {
    id: 'p3-sirpale', track: 'path', level: 3, title: 'Sirpale', short: 'Teipillä vinot sirpaleet, jokaisessa oma häivytys, ja yksi outline.',
    build: () => shardBuild('SIRU', box(300, 135)),
  },
  {
    id: 'p3-liekkitausta', track: 'path', level: 3, title: 'Liekkitausta ja pilkut', short: 'Tumma pohja liekinkielinä, vaaleammat sävyt kerroksina ja kipinäpisteet.',
    build: () => flameBgBuild('ROK', box(300, 165)),
  },
  {
    id: 'p3-routa', track: 'path', level: 3, title: 'Routa', short: 'Kylmä häivytys, jäätausta, 3D, halkeillut outline ja huurre kallistuksella.',
    build: () => frostBuild('ROUTA', box(330, 170)),
  },
];

// ---------- 3D series ----------
// block letters painted in prep (fill + outline); the lesson is only the 3D.
function d3Base(word, region, o = {}) {
  const set = blockSet(word, region, { t: 0.2, gap: 3.4 });
  const { h, ow } = set, O = set.outer;
  return { set, h, ow, O, Z0: letterZones(set) };
}
// corner guide lines: from skeleton end points of each stroke, in the 3D direction
function cornerLines(set, dx, dy, k = 1) {
  const out = [];
  for (const p of set.letters) for (const q of [p[0], p[p.length - 1]]) out.push([[q[0] + set.t / 2, q[1] + set.t / 2], [q[0] + set.t / 2 + dx * k, q[1] + set.t / 2 + dy * k]]);
  return out;
}
function d3DropBuild(word, region) {
  const { set, h, ow, O, Z0 } = d3Base(word, region);
  const off = [h * 0.12, h * 0.1];
  const drop = Sh.minus(Sh.move(O, off[0], off[1]), O);
  const shapes = { ...Z0, drop, gDrop: Sh.grow(Sh.union(O, Sh.move(O, off[0], off[1])), 2.5) };
  return {
    region, cans: [can('c114', 'superfat'), can(BLACK, 'nyfat'), can('g2', 'nyfat')], shapes,
    prep: (Z) => [...fillS(Z.fill, 0, { step: 2.6 }), ...traceS(Z.olc, 1, outlineOpts(ow))],
    phases: [{ title: 'Pudotusvarjo', goal: 'Varjo on kirjaimen kopio, joka on siirretty alas oikealle – se ei ole kiinni kirjaimessa. Valo tulee vasemmalta ylhäältä.',
      steps: ['Tumma harmaa, NY Fat 12–15 cm', 'Kuvittele kirjain siirrettynä merkittyyn kohtaan', 'Täytä vain se osa, joka jää kirjaimen ulkopuolelle'],
      tips: ['Pudotusvarjo on 3D:n helpoin muoto: se nostaa kirjaimet irti seinästä.', 'Kaikki varjot samaan suuntaan ja yhtä kauas.'],
      show: { zones: [['drop', 2]] }, model: (Z) => fillS(Z.drop, 2, { cap: 'nyfat', dist: 14, speed: 26, step: 2.2 }),
      checks: [{ type: 'cover', zone: 'drop', color: 2, need: 0.85, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gDrop', base: 'drop', color: 2, tol: 0.25 }, { type: 'drips', max: 2 }] }],
  };
}
function d3BlockBuild(word, region) {
  const { set, h, ow, O, Z0 } = d3Base(word, region);
  const v = [h * 0.13, h * 0.11];
  const d3 = Sh.minus(Sh.extrude(O, v[0], v[1]), O), all = Sh.union(O, d3);
  const lines = cornerLines(set, v[0], v[1]);
  const shapes = { ...Z0, d3, gAll: Sh.grow(all, 2.5), d3line: Sh.minus(Sh.grow(all, ow * 0.9), all), d3c: Sh.grow(all, ow * 0.45), gAll2: Sh.grow(all, ow + 2.5), guides: Sh.stroke(lines, 4) };
  return {
    region, cans: [can('c102', 'superfat'), can(BLACK, 'nyfat'), can('c108', 'nyfat'), can('c105', 'skinny')], shapes,
    prep: (Z) => [...fillS(Z.fill, 0, { step: 2.6 }), ...traceS(Z.olc, 1, outlineOpts(ow))],
    phases: [
      { title: 'Apuviivat kulmista', goal: 'Vedä jokaisesta kulmasta lyhyt viiva samaan suuntaan (alas oikealle) ja yhtä pitkäksi. Ne ovat 3D-palikan särmät.',
        steps: ['Vaalea skinny, 8–10 cm', 'Kaikki viivat samansuuntaisia', 'Sama pituus joka kulmassa'], tips: ['Samansuuntaiset särmät = umpinainen, uskottava kappale.', 'Jos yksikin viiva kääntyy eri suuntaan, palikka näyttää rikkinäiseltä.'],
        show: { lines: [{ polys: lines, can: 3 }] }, model: () => lines.map((p) => st(3, p, { cap: 'skinny', dist: 9, speed: 22 })),
        checks: [{ type: 'width', id: 'g', guide: lines, color: 3, cal: true, w: 3, name: 'Särmät' }, { type: 'clean', allow: 'gAll', base: 'guides', color: 3, tol: 0.6 }] },
      { ...P.d3(2, { fillColors: [0] }), title: 'Palikan täyttö', goal: 'Yhdistä särmien päät ja täytä palikka. Se näkyy vain kirjainten ulkopuolella.' },
      P.d3line(1, ow),
    ],
  };
}
function d3PerspBuild(word, region) {
  const { set, h, ow, O, Z0 } = d3Base(word, { x: region.x, y: region.y - region.h * 0.08, w: region.w, h: region.h });
  const xs = set.letters.flat().map((p) => p[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const vp = [cx + region.w * 0.05, region.y + region.h * 0.98];
  const d3 = Sh.minus(Sh.toward(O, vp[0], vp[1], 0.22), O), all = Sh.union(O, d3);
  const corners = set.letters.flatMap((p) => [p[0], p[p.length - 1]]);
  const rays = corners.map((q) => [q, [q[0] + (vp[0] - q[0]) * 0.3, q[1] + (vp[1] - q[1]) * 0.3]]);
  const shapes = { ...Z0, d3, gAll: Sh.grow(all, 2.5), d3line: Sh.minus(Sh.grow(all, ow * 0.9), all), d3c: Sh.grow(all, ow * 0.45), gAll2: Sh.grow(all, ow + 2.5), rays: Sh.stroke(rays, 4) };
  return {
    region, cans: [can('c126', 'superfat'), can(BLACK, 'nyfat'), can('c128', 'nyfat'), can('c105', 'skinny')], shapes, data: { vp: [vp] },
    prep: (Z) => [...fillS(Z.fill, 0, { step: 2.6 }), ...traceS(Z.olc, 1, outlineOpts(ow))],
    phases: [
      { title: 'Katoamispiste', goal: 'Kaikki 3D-särmät osoittavat yhteen pisteeseen kirjainten alla. Vedä apuviivat kulmista kohti merkittyä pistettä.',
        steps: ['Vaalea skinny', 'Jokainen viiva kohti katoamispistettä', 'Viivat ovat sitä lyhyempiä, mitä lähempänä pistettä kulma on'], tips: ['Perspektiivi saa kirjaimet näyttämään siltä, että katsot niitä ylhäältä.', 'Yksi katoamispiste riittää – kaksi tekee jo arkkitehtuuria.'],
        show: { lines: [{ polys: rays, can: 3 }], dots: 'vp' }, model: () => rays.map((p) => st(3, p, { cap: 'skinny', dist: 9, speed: 22 })),
        checks: [{ type: 'width', id: 'r', guide: rays, color: 3, cal: true, w: 3, name: 'Säteet' }, { type: 'clean', allow: 'gAll', base: 'rays', color: 3, tol: 0.7 }] },
      { ...P.d3(2, { fillColors: [0] }), title: 'Perspektiivi-3D', goal: 'Täytä kappale säteiden välistä. Kauempana olevat reunat ovat pienempiä.' },
      P.d3line(1, ow),
    ],
  };
}
function d3LightBuild(word, region) {
  const { set, h, ow, O, Z0 } = d3Base(word, region);
  const v = [h * 0.13, h * 0.11];
  const d3 = Sh.minus(Sh.extrude(O, v[0], v[1]), O);
  const bottom = Sh.minus(Sh.minus(Sh.extrude(O, 0, v[1]), O), Sh.move(O, v[0], 0)); // faces looking down
  const side = Sh.minus(d3, bottom);
  const all = Sh.union(O, d3);
  const shapes = { ...Z0, d3, side, bottom, gAll: Sh.grow(all, 2.5), d3line: Sh.minus(Sh.grow(all, ow * 0.9), all), d3c: Sh.grow(all, ow * 0.45), gAll2: Sh.grow(all, ow + 2.5) };
  return {
    region, cans: [can('c138', 'superfat'), can(BLACK, 'nyfat'), can('c139', 'nyfat'), can('c141', 'nyfat'), can(WHITE, 'superskinny')], shapes,
    data: { starPts: (Z) => pickPoints(Z.hl, 2) },
    prep: (Z) => [...fillS(Z.fill, 0, { step: 2.6 }), ...traceS(Z.olc, 1, outlineOpts(ow))],
    phases: [
      { title: 'Sivupinnat', goal: 'Valo tulee vasemmalta ylhäältä. Oikealle osoittavat sivut saavat keskitumman sävyn.',
        steps: ['Tumma vihreä, NY Fat', 'Täytä vain merkityt sivupinnat'], tips: ['Kolme sävyä: valaistu etupinta, keskitumma sivu, tummin pohja.'],
        show: { zones: [['side', 2]] }, model: (Z) => fillS(Z.side, 2, { cap: 'nyfat', dist: 14, speed: 26, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'side', color: 2, need: 0.8, w: 3, label: 'Sivut' }, { type: 'clean', allow: 'gAll', base: 'side', color: 2, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Pohjapinnat', goal: 'Alas osoittavat pinnat ovat varjossa: tummin sävy.',
        steps: ['Syvä vihreä, NY Fat', 'Täytä merkityt pohjapinnat'], tips: ['Tumma pohja painaa kappaleen maahan.'],
        show: { zones: [['bottom', 3]] }, model: (Z) => fillS(Z.bottom, 3, { cap: 'nyfat', dist: 14, speed: 26, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'bottom', color: 3, need: 0.8, w: 3, label: 'Pohjat' }, { type: 'cover', zone: 'side', color: 2, need: 0.7, label: 'Sivut ehjinä' }, { type: 'clean', allow: 'gAll', base: 'bottom', color: 3, tol: 0.4 }, { type: 'drips', max: 2 }] },
      P.d3line(1, ow),
      P.highlight(4, 2),
    ],
  };
}
// 3D only: no outline, the letters are pure lit volume
function d3StyleBuild(word, region) {
  const set = blockSet(word, region, { t: 0.24, gap: 3.4 });
  const { h, fill: S } = set;
  const v = [h * 0.14, h * 0.12];
  const d3 = Sh.minus(Sh.extrude(S, v[0], v[1]), S);
  const bottom = Sh.minus(Sh.minus(Sh.extrude(S, 0, v[1]), S), Sh.move(S, v[0], 0));
  const side = Sh.minus(d3, bottom);
  const all = Sh.union(S, d3);
  const ys = set.letters.flat().map((p) => p[1]), y0 = Math.min(...ys) - set.t / 2, hh = Math.max(...ys) + set.t / 2 - y0;
  const shapes = { fill: S, fillCore: Sh.grow(S, -1.5), side, bottom, gAll: Sh.grow(all, 2.5), gS: Sh.grow(S, 1.5), top: Sh.minus(S, Sh.rect(0, y0 + hh * 0.5, 400, 200)) };
  return {
    region, cans: [can('c125', 'superfat'), can('c128', 'nyfat'), can('c124', 'nyfat'), can(WHITE, 'soft')], shapes,
    phases: [
      { ...P.fill(0), checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.9, w: 3, label: 'Etupinta' }, { type: 'clean', allow: 'gS', base: 'fill', color: 0, tol: 0.15 }, { type: 'drips', max: 2 }], title: 'Etupinnat', goal: 'Täytä kirjainten etupinnat vaalealla. Reunan on oltava terävä, koska outlinea ei tule.', steps: ['Vaalea sininen, Super Fat', 'Reunat lähempää (10 cm), keskusta kauempaa', 'Ei outlinea: reuna on itse muoto'] },
      { title: 'Sivut', goal: 'Sivupinnat keskitummalla – suoraan etupinnan reunaan kiinni.', steps: ['Sininen, NY Fat 10 cm', 'Aloita etupinnan reunasta'], tips: ['Ilman outlinea sävyjen ero erottaa pinnat.'],
        show: { zones: [['side', 1]] }, model: (Z) => fillS(Z.side, 1, { cap: 'nyfat', dist: 11, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'side', color: 1, need: 0.8, w: 3 }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Etupinta ehjänä' }, { type: 'clean', allow: 'gAll', base: 'side', color: 1, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Pohjat', goal: 'Alas osoittavat pinnat tummimmalla.', steps: ['Tumma indigo, NY Fat'], tips: ['Tumma pohja tekee kappaleesta raskaan.'],
        show: { zones: [['bottom', 2]] }, model: (Z) => fillS(Z.bottom, 2, { cap: 'nyfat', dist: 11, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'bottom', color: 2, need: 0.8, w: 3 }, { type: 'cover', zone: 'side', color: 1, need: 0.7, label: 'Sivut ehjinä' }, { type: 'clean', allow: 'gAll', base: 'bottom', color: 2, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Valo yläreunaan', goal: 'Pehmeä valkoinen hehku etupintojen yläosaan kauempaa.', steps: ['Valkoinen soft-cap, 25–30 cm', 'Nopea liike, ohut kerros'], tips: ['Valo yläreunassa saa pinnan kaartumaan.'],
        show: { zones: [['top', 3]] }, model: (Z) => fillS(Z.top, 3, { cap: 'soft', dist: 28, speed: 40, step: 3, flow: 0.35 }),
        checks: [{ type: 'cover', zone: 'top', color: [0, 3], need: 0.9, w: 2, label: 'Yläosa' }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- flames, skateboard and icons ----------
// S-shaped flame centre line from p0 in direction ang, length len, wiggle amp
function flameCurve([x, y], ang, len, amp, n = 16, ph = 0) {
  const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, o = amp * Math.sin(t * Math.PI * 2 + ph) * Math.min(1, t * 2.2); return [x + ux * len * t + nx * o, y + uy * len * t + ny * o]; });
}
// tapered flame body around a centre line: wide at the start, a point at the end
function flamePoly(c, W) {
  const L = [], R = [];
  for (let i = 0; i < c.length; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const t = i / (c.length - 1), w = (W / 2) * Math.pow(1 - t, 0.85);
    L.push([c[i][0] - dy / d * w, c[i][1] + dx / d * w]); R.push([c[i][0] + dy / d * w, c[i][1] - dx / d * w]);
  }
  return Sh.poly([...L, ...R.reverse()]);
}
const headOf = (c, f = 0.55) => c.slice(0, Math.max(2, Math.round((c.length - 1) * f) + 1));
function stadiumPts(cx, cy, len, wid, ang, n = 14) {
  const ux = Math.cos(ang), uy = Math.sin(ang), r = wid / 2, out = [];
  for (const [ex, s] of [[len / 2 - r, -1], [-(len / 2 - r), 1]]) for (let i = 0; i <= n; i++) {
    const a2 = s < 0 ? ang - Math.PI / 2 + Math.PI * i / n : ang + Math.PI / 2 + Math.PI * i / n;
    out.push([cx + ux * ex + Math.cos(a2) * r, cy + uy * ex + Math.sin(a2) * r]);
  }
  return out;
}
const flameModel = (curves, c, o) => curves.map((p) => st(c, p, { cap: o.cap, dist: o.dist, speed: o.speed }));
const FLAME_TIPS = ['Liekki on käänteinen tagi: aloita leveästä liekin juuresta ja vedä S-kaari, joka ohenee kärkeä kohti.', 'Flare syntyy, kun aloitat kaukaa ja tuot purkin lähelle (W) samalla kun kiihdytät.'];

function skateBuild(region) {
  const cx = region.x + region.w * 0.66, cy = region.y + region.h * 0.42, ang = -0.12, len = 104, wid = 23;
  const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
  const deckS = Sh.poly(stadiumPts(cx, cy, len, wid, ang));
  const edge = Sh.minus(Sh.extrude(deckS, 0, 4, 10), deckS);
  const body = Sh.union(deckS, edge);
  const wheelC = [-0.3, 0.3].map((k) => [cx + ux * len * k + nx * (wid / 2 + 8.5), cy + uy * len * k + ny * (wid / 2 + 8.5)]);
  const wheels = Sh.union(...wheelC.map(([x, y]) => Sh.circle(x, y, 6.5)));
  const trucks = wheelC.map(([x, y]) => [[x - nx * 7.5, y - ny * 7.5], [x - nx * 4.5, y - ny * 4.5]]);
  const all = Sh.union(body, wheels);
  const tail = [cx - ux * len / 2, cy - uy * len / 2];
  const spec = [[-1.0, 40, 4, 0], [-0.5, 56, 5, 1], [0, 72, 6, 0.4], [0.5, 58, 5, 2], [1.0, 42, 4, 1.4]];
  const curves = spec.map(([da, L, amp, ph]) => {
    const a = Math.PI + ang + da * 0.28, base = [tail[0] + Math.cos(Math.PI + ang + da) * (wid / 2 - 3), tail[1] + Math.sin(Math.PI + ang + da) * (wid / 2 - 3)];
    return flameCurve(base, a, L, amp, 18, ph);
  });
  const inner = curves.map((c) => headOf(c, 0.58).slice(2));
  const flames = Sh.union(...curves.map((c) => flamePoly(c, 13))), innerS = Sh.union(...inner.map((c) => flamePoly(c, 7)));
  const ow = 2.2;
  const shapes = {
    deck: deckS, fill: deckS, deckAll: all, deckCore: Sh.grow(deckS, -2.5), wheels, wheelCore: Sh.grow(wheels, -1.5), gDeck: Sh.grow(all, 2.5),
    sketch: Sh.minus(Sh.grow(all, 1.2), Sh.grow(all, -1.2)), gSketch: Sh.grow(Sh.union(all, Sh.stroke(curves, 5)), 3),
    flames, flameCore: Sh.stroke(curves.map((c) => headOf(c, 0.45)), 3), innerCore: Sh.stroke(inner.map((c) => headOf(c, 0.6)), 1.8), innerS,
    gFlames: Sh.grow(Sh.union(flames, deckS), 4), edge, outline: Sh.minus(Sh.grow(all, ow), all), olc: Sh.grow(all, ow / 2), gAll2: Sh.grow(Sh.union(all, Sh.stroke(trucks, 4)), ow + 2.5),
    hl: Sh.minus(Sh.rim(deckS, 5), Sh.rim(deckS, 2)), hlc: Sh.rim(deckS, 3.4),
  };
  return {
    region, wall: 'buff', seed: 12, shapes,
    cans: [can('g5', 'skinny'), can('c118', 'superfat'), can('c129', 'nyfat'), can('c106', 'astrofat'), can('c101', 'superfat'), can(BLACK, 'nyfat'), can(WHITE, 'superskinny')],
    data: { starPts: (Z) => pickPoints(Z.hl, 2) },
    phases: [
      { title: 'Luonnos', goal: 'Luonnostele lauta vinoon, pyörät alle ja liekkien keskilinjat laudan takapäästä. Vino lauta näyttää liikkuvan.',
        steps: ['Vaaleanharmaa skinny, 10–12 cm', 'Ensin lauta: pitkä pyöreäpäinen muoto', 'Sitten pyörät ja lopuksi liekkien S-kaaret taaksepäin'],
        tips: ['Esine ensin, efektit sitten: liekit sovitetaan laudan muotoon.', 'Viisi liekkiä riittää. Keskimmäinen pisin, reunoilla lyhyemmät.'],
        show: { zones: [['sketch', 0]], lines: [{ polys: curves, can: 0 }] }, model: (Z) => [...traceS(Z.deckAll, 0, { cap: 'skinny', dist: 11, speed: 24 }), ...curves.map((p) => st(0, p, { cap: 'skinny', dist: 11, speed: 26 }))],
        checks: [{ type: 'cover', zone: 'sketch', color: 0, need: 0.25, w: 2, label: 'Laudan luonnos' }, { type: 'width', id: 'sk', guide: curves, color: 0, cal: true, w: 2, label: 'Liekkien keskilinjat', name: 'Keskilinjat' }, { type: 'clean', allow: 'gSketch', base: 'sketch', color: 0, tol: 0.2 }] },
      { title: 'Lauta ja pyörät', goal: 'Täytä lauta violetilla ja pyörät vaalealla turkoosilla. Laudan reuna tulee myöhemmin.',
        steps: ['Violetti super fat (purkki 2), 18–20 cm, vaakavedot alhaalta ylös', 'Vaalea turkoosi NY Fat (purkki 3), 12 cm: pyörät pienin kierroksin'],
        tips: ['Täytä esine ennen liekkejä: liekin juuri menee laudan reunan yli ja outline siistii sen.'],
        show: { zones: [['deck', 1], ['wheels', 2]] }, model: (Z) => [...fillS(Z.deck, 1, { step: 2.6 }), ...fillS(Z.wheels, 2, { cap: 'nyfat', dist: 12, speed: 20, step: 1.8 })],
        checks: [{ type: 'cover', zone: 'deck', color: 1, need: 0.88, w: 3, label: 'Lauta' }, { type: 'even', zone: 'deckCore', color: 1 }, { type: 'cover', zone: 'wheelCore', color: 2, need: 0.8, w: 2, label: 'Pyörät' }, { type: 'clean', allow: 'gDeck', base: 'deck', color: [1, 2], tol: 0.15 }, { type: 'drips', max: 2 }] },
      { title: 'Liekit', goal: 'Vedä jokainen liekki yhtenä S-kaarena laudan takapäästä taaksepäin. Leveä juuri, terävä kärki.',
        steps: ['Oranssi astro fat (purkki 4)', 'Aloita 25 cm:stä laudan takapään päältä', 'Kiihdytä ja tuo purkki lähelle (W) – viiva ohenee kärkeen', 'Keskimmäinen liekki ensin, sitten reunat'],
        tips: FLAME_TIPS,
        show: { zones: [['flames', 3]], lines: [{ polys: curves, can: 3 }] }, model: () => flameModel(curves, 3, { cap: 'astrofat', dist: [26, 4], speed: [12, 62] }),
        checks: [{ type: 'taper', guide: curves, color: 3, w: 3, name: 'Liekkien flare' }, { type: 'cover', zone: 'flameCore', color: 3, need: 0.75, w: 2, label: 'Liekit' }, { type: 'clean', allow: 'gFlames', base: 'flames', color: 3, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Sisäliekit', goal: 'Keltainen lyhyempi liekki jokaisen oranssin sisään. Kuuma ydin on vaaleampi.',
        steps: ['Keltainen super fat (purkki 5), aloita 18 cm:stä', 'Sama S-kaari kuin oranssissa, puolet lyhyempi', 'Flare kärkeen samalla tavalla'],
        tips: ['Vaalea sisällä, tumma reunoilla: liekki hehkuu.', 'Jätä oranssia näkyviin keltaisen ympärille.'],
        show: { zones: [['innerS', 4]], lines: [{ polys: inner, can: 4 }] }, model: () => flameModel(inner, 4, { cap: 'superfat', dist: [20, 3], speed: [10, 52] }),
        checks: [{ type: 'taper', guide: inner, color: 4, w: 3, name: 'Sisäliekkien flare', byColor: true }, { type: 'cover', zone: 'innerCore', color: 4, need: 0.7, w: 2, label: 'Sisäliekit' }, { type: 'clean', allow: 'gFlames', base: 'innerS', color: 4, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Reuna ja ääriviivat', goal: 'Laudan paksuus mustalla laudan alle, trukit pyöriin ja ääriviiva koko laudan ja pyörien ympäri.',
        steps: ['Musta NY Fat (purkki 6), 10–12 cm', 'Ensin reunakaista laudan alle', 'Trukit: lyhyet vedot laudasta pyöriin', 'Lopuksi ääriviiva yhtenäisinä vetoina'],
        tips: ['Ääriviiva siistii liekkien juuren laudan reunassa.', 'Liekkeihin ei tarvitse ääriviivaa: ne saavat jäädä pehmeiksi.'],
        show: { zones: [['outline', 5], ['edge', 5]], lines: [{ polys: trucks, can: 5 }] },
        model: (Z) => [...fillS(Z.edge, 5, { cap: 'nyfat', dist: 10, speed: 22, step: 1.6 }), ...trucks.map((p) => st(5, p, { cap: 'nyfat', dist: 9, speed: 14 })), ...traceS(Z.olc, 5, outlineOpts(ow))],
        checks: [{ type: 'cover', zone: 'outline', color: 5, need: 0.8, w: 3, label: 'Ääriviiva' }, { type: 'cover', zone: 'edge', color: 5, need: 0.7, w: 2, label: 'Laudan reuna' }, { type: 'cover', zone: 'deckCore', color: 1, need: 0.8, label: 'Lauta ehjänä' }, { type: 'clean', allow: 'gAll2', base: 'outline', color: 5, tol: 0.3 }, { type: 'drips', max: 2 }] },
      { ...P.highlight(6, 2), goal: 'Ohut valkoinen valoviiva laudan yläreunaan ja kaksi kiiltoa. Lauta kiiltää liekkien edessä.' },
    ],
  };
}

// short icon lessons: fill → effect → outline → details → light
function heartPts(cx, cy, s, n = 48) {
  return Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [cx + 16 * Math.sin(t) ** 3 * s, cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s]; });
}
function starPolyPts(cx, cy, R, r, rot = -Math.PI / 2) {
  return Array.from({ length: 10 }, (_, i) => { const a = rot + i * Math.PI / 5, q = i % 2 ? r : R; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
}
function iconBase(S, ow = 2) {
  return { fill: S, fillCore: Sh.grow(S, -2), gOuter: Sh.grow(S, 3), outline: Sh.minus(Sh.grow(S, ow), S), olc: Sh.grow(S, ow / 2), g2outer: Sh.grow(S, ow + 2.5), hl: Sh.minus(Sh.rim(S, 4.5), Sh.rim(S, 1.8)), hlc: Sh.rim(S, 3) };
}
const dripPhase = (c, pts, cap, extra = {}) => ({
  title: 'Valumat', goal: 'Tee hallitut valumat merkittyihin kohtiin alareunaan: pysäytä purkki lähelle seinää hetkeksi.',
  steps: [`Sama väri ja ${cap === 'superfat' ? 'super fat' : 'NY Fat'}, 5–6 cm`, 'Vie purkki merkkiin, paina ja pidä paikallaan puoli sekuntia', 'Eri pituiset valumat näyttävät luonnollisilta'],
  tips: ['Valuva ikoni on tahallinen tyylikeino – valumien pitää näyttää valituilta, ei vahingoilta.', 'Valumat tehdään ennen outlinea, jotta outline rajaa niiden yläpään.'],
  show: { dots: 'dripPts' }, model: (Z, D) => D.dripPts.map((p) => dripS(c, p, { cap, dist: 5 })),
  checks: [{ type: 'drips', min: Math.max(2, pts.length - 1), max: pts.length + 4, w: 3 }, { type: 'dots', points: 'dripPts', color: c, r: 2, label: 'Valumakohdat' }], ...extra,
});
const iconOutline = (c, ow, fillColors) => ({ ...P.outline(c, ow, { fillColors }), goal: 'Musta ääriviiva koko muodon ympäri yhtenäisinä vetoina. Valumat jäävät ääriviivan ulkopuolelle.', steps: ['Musta NY Fat, 10–12 cm', 'Kärjet ja kulmat terävinä: pysähdy kulmassa, aloita uusi veto', 'Älä pysähdy kesken suoran'] });

function smileyBuild(region) {
  const cx = region.x + region.w / 2, cy = region.y + region.h * 0.45, R = 36;
  const S = Sh.circle(cx, cy, R);
  const eyes = [[cx - 13, cy - 10], [cx + 13, cy - 10]];
  const smile = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (0.15 + 0.7 * i / 12); return [cx + Math.cos(a) * 21, cy + 2 + Math.sin(a) * 15]; });
  const dripPts = [0.3, 0.42, 0.55, 0.68].map((t) => { const a = Math.PI * t; return [cx + Math.cos(a) * (R - 1), cy + Math.sin(a) * (R - 1)]; });
  const eyeS = Sh.union(...eyes.map(([x, y]) => Sh.poly(circlePts(x, y, 3.6, 20).map(([px, py]) => [px, y + (py - y) * 1.5]))));
  const shapes = { ...iconBase(S), eyes: eyeS, gEyes: Sh.grow(eyeS, 2.5), mouth: Sh.stroke([smile], 3), gFace: Sh.union(Sh.grow(Sh.union(eyeS, Sh.stroke([smile], 4)), 2), Sh.minus(Sh.grow(S, 4.5), Sh.grow(S, -1))) };
  return {
    region, wall: 'buff', seed: 31, shapes, data: { dripPts, starPts: (Z) => pickPoints(Z.hl, 1) },
    cans: [can('c102', 'superfat'), can(BLACK, 'nyfat'), can(WHITE, 'superskinny')],
    phases: [
      { ...P.fill(0), title: 'Ympyrä', goal: 'Täytä keltainen ympyrä. Ensin reuna kiertäen, sitten keskusta vaakavedoin.', steps: ['Keltainen super fat, 18 cm', 'Kierrä reuna yhdellä pyöreällä vedolla', 'Täytä keskusta alhaalta ylös'] },
      dripPhase(0, dripPts, 'superfat'),
      iconOutline(1, 2, [0]),
      { title: 'Kasvot', goal: 'Kaksi pystysoikeaa silmää ja hymy yhtenä kaarena.', steps: ['Musta NY Fat, 10 cm', 'Silmät: kaksi lyhyttä pystyvetoa vierekkäin, älä pysähdy (valuu)', 'Hymy: tasainen kaari vasemmalta oikealle, ei pysähdyksiä'],
        tips: ['Hymyn päät hieman ylös – ilme syntyy päistä.', 'Kasvot keskelle ylemmäs: tila valumille jää alas.'],
        show: { zones: [['eyes', 1]], lines: [{ polys: [smile], can: 1 }] }, model: () => [...eyes.flatMap(([x, y]) => [-1.1, 1.1].map((dx) => st(1, [[x + dx, y - 3.6], [x + dx, y + 3.6]], { cap: 'nyfat', dist: 10, speed: 13 }))), st(1, smile, { cap: 'nyfat', dist: 10, speed: 18 })],
        checks: [{ type: 'cover', zone: 'eyes', color: 1, need: 0.75, w: 2, label: 'Silmät' }, { type: 'width', id: 'm', guide: [smile], color: 1, cal: true, w: 2, label: 'Hymy', name: 'Hymy' }, { type: 'clean', allow: 'gFace', base: 'mouth', color: 1, tol: 0.4 }, { type: 'drips', max: 1 }] },
      { ...P.highlight(2, 1), goal: 'Ohut valkoinen valoviiva muodon reunaan valon puolelle (vasen yläkulma) ja kiilto. Vähän riittää.' },
    ],
  };
}
function crownBuild(region) {
  const cx = region.x + region.w / 2, cy = region.y + region.h * 0.52, s = 1;
  const pts = [[-42, 24], [-48, -26], [-22, 0], [0, -34], [22, 0], [48, -26], [42, 24]].map(([x, y]) => [cx + x * s, cy + y * s]);
  const S = Sh.poly(pts), band = Sh.minus(S, Sh.rect(0, 0, 400, cy + 12));
  const tips = [pts[1], pts[3], pts[5]], jewels = [[cx - 22, cy + 18], [cx, cy + 18], [cx + 22, cy + 18]];
  const balls = Sh.union(...tips.map(([x, y]) => Sh.circle(x, y - 3, 4)));
  const shapes = { ...iconBase(S), band, bandCore: Sh.grow(band, -1), gS: Sh.grow(Sh.union(S, balls), 3) };
  return {
    region, wall: 'brick', seed: 32, shapes, data: { tipPts: tips.map(([x, y]) => [x, y - 3.5]), jewels, starPts: (Z) => pickPoints(Z.hl, 2) },
    cans: [can('c102', 'superfat'), can('c104', 'nyfat'), can(BLACK, 'nyfat'), can('c110', 'nyfat'), can(WHITE, 'superskinny')],
    phases: [
      { ...P.fill(0), title: 'Kruunun muoto', goal: 'Täytä kruunu keltaisella: kolme piikkiä ja leveä pohja.', steps: ['Keltainen super fat, 18 cm', 'Pohja ensin vaakavedoin', 'Piikit pystyvedoin alhaalta kärkeen'] },
      { title: 'Varjo pohjaan', goal: 'Tummempi keltainen kruunun alaosan kaistaan: kruunu saa painoa.', steps: ['Tumma keltainen NY Fat, 14 cm', 'Vaakavedot kaistan sisällä'], tips: ['Tummempi pohja ja vaalea yläosa = metallinen kiilto.'],
        show: { zones: [['band', 1]] }, model: (Z) => fillS(Z.band, 1, { cap: 'nyfat', dist: 14, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'bandCore', color: 1, need: 0.8, w: 3, label: 'Varjokaista' }, { type: 'clean', allow: 'gOuter', base: 'band', color: 1, tol: 0.3 }, { type: 'drips', max: 2 }] },
      iconOutline(2, 2, [0, 1]),
      { title: 'Pallot ja jalokivet', goal: 'Musta pallo jokaisen piikin päähän ja punaiset jalokivet pohjaan.', steps: ['Musta (purkki 3): pieni ympyrä jokaisen piikin kärkeen', 'Punainen (purkki 4): kolme pientä ympyrää pohjaan', 'NY Fat noin 10 cm:stä, yksi nopea kierros (hidas valuu)'],
        tips: ['Pisteet ovat kruunun koru – samankokoiset näyttävät siisteiltä.'], show: { dots: 'jewels' },
        model: (Z, D) => [...D.tipPts.map(([x, y]) => st(2, circlePts(x, y, 1.4, 12), { cap: 'nyfat', dist: 10, speed: 15 })), ...D.jewels.map(([x, y]) => st(3, circlePts(x, y, 1.6, 12), { cap: 'nyfat', dist: 10, speed: 15 }))],
        checks: [{ type: 'dots', points: 'tipPts', color: 2, r: 2, w: 2, label: 'Pallot' }, { type: 'dots', points: 'jewels', color: 3, r: 2, w: 2, label: 'Jalokivet' }, { type: 'drips', max: 2 }] },
      { ...P.highlight(4, 2), goal: 'Ohut valkoinen valoviiva muodon reunaan valon puolelle (vasen yläkulma) ja kiilto. Vähän riittää.' },
    ],
  };
}
function flameStarBuild(region) {
  const cx = region.x + region.w * 0.64, cy = region.y + region.h * 0.4;
  const S = Sh.poly(starPolyPts(cx, cy, 30, 13, -Math.PI / 2 + 0.2));
  const back = Math.PI * 0.82;
  const curves = [[-0.5, 52, 4, 0.3], [0, 70, 6, 0], [0.5, 50, 4, 1.2]].map(([da, L, amp, ph]) => flameCurve([cx + Math.cos(back + da * 0.9) * 12, cy + Math.sin(back + da * 0.9) * 12], back + da * 0.35, L, amp, 18, ph));
  const inner = curves.map((c) => headOf(c, 0.58).slice(2));
  const flames = Sh.union(...curves.map((c) => flamePoly(c, 12))), innerS = Sh.union(...inner.map((c) => flamePoly(c, 6)));
  const shapes = { ...iconBase(S), flames, innerS, flameCore: Sh.stroke(curves.map((c) => headOf(c, 0.45)), 3), innerCore: Sh.stroke(inner.map((c) => headOf(c, 0.6)), 1.8), gFlames: Sh.grow(Sh.union(flames, S), 4) };
  return {
    region, wall: 'buff', seed: 33, shapes, data: { starPts: (Z) => pickPoints(Z.hl, 1) },
    cans: [can('c110', 'astrofat'), can('c101', 'superfat'), can('c102', 'superfat'), can(BLACK, 'nyfat'), can(WHITE, 'superskinny')],
    phases: [
      { title: 'Liekit', goal: 'Kolme punaista liekkiä tähden taakse. Liekit ensin, koska tähti tulee niiden päälle.', steps: ['Punainen astro fat (purkki 1), aloita tähden keskeltä 25 cm:stä', 'S-kaari taaksepäin, kiihdytä ja tuo purkki lähelle (W)'],
        tips: FLAME_TIPS, show: { zones: [['flames', 0]], lines: [{ polys: curves, can: 0 }] }, model: () => flameModel(curves, 0, { cap: 'astrofat', dist: [26, 4], speed: [12, 62] }),
        checks: [{ type: 'taper', guide: curves, color: 0, w: 3, name: 'Liekkien flare' }, { type: 'cover', zone: 'flameCore', color: 0, need: 0.75, w: 2, label: 'Liekit' }, { type: 'clean', allow: 'gFlames', base: 'flames', color: 0, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Sisäliekit', goal: 'Keltainen ydin jokaisen punaisen liekin sisään, puolet lyhyempänä.', steps: ['Keltainen super fat (purkki 2), 18 cm:stä lähelle', 'Sama kaari kuin punaisessa'], tips: ['Kuuma ydin vaalea, reunat tummat.'],
        show: { zones: [['innerS', 1]], lines: [{ polys: inner, can: 1 }] }, model: () => flameModel(inner, 1, { cap: 'superfat', dist: [20, 3], speed: [10, 52] }),
        checks: [{ type: 'taper', guide: inner, color: 1, w: 3, name: 'Sisäliekkien flare', byColor: true }, { type: 'cover', zone: 'innerCore', color: 1, need: 0.7, w: 2, label: 'Sisäliekit' }, { type: 'clean', allow: 'gFlames', base: 'innerS', color: 1, tol: 0.35 }] },
      { ...P.fill(2), title: 'Tähti', goal: 'Täytä viisikärkinen tähti liekkien päälle. Kärjet terävinä.', steps: ['Keltainen super fat (purkki 3), 16 cm', 'Keskusta ensin, sitten jokainen kärki vedolla keskeltä ulos'] },
      { ...iconOutline(3, 2, [2]), goal: 'Musta ääriviiva tähden ympäri. Kulmissa pysähdy ja aloita uusi veto.' },
      { ...P.highlight(4, 1), goal: 'Ohut valkoinen valoviiva muodon reunaan valon puolelle (vasen yläkulma) ja kiilto. Vähän riittää.' },
    ],
  };
}
function heartBuild(region) {
  const cx = region.x + region.w / 2, cy = region.y + region.h * 0.42;
  const pts = heartPts(cx, cy, 2.3), S = Sh.poly(pts);
  const bottom = pts[24];
  const dripPts = [[bottom[0], bottom[1] - 1.5], [cx - 18, cy + 18], [cx + 21, cy + 15]];
  const shapes = { ...iconBase(S) };
  return {
    region, wall: 'underpass', seed: 34, shapes, data: { dripPts, starPts: (Z) => pickPoints(Z.hl, 1) },
    cans: [can('c110', 'superfat'), can(BLACK, 'nyfat'), can(WHITE, 'superskinny')],
    phases: [
      { ...P.fill(0), title: 'Sydän', goal: 'Täytä sydän punaisella. Kaksi pyöreää yläkaarta ja terävä kärki alas.', steps: ['Punainen super fat, 18 cm', 'Kierrä kaaret reunasta', 'Keskusta alhaalta ylös'] },
      dripPhase(0, dripPts, 'superfat'),
      iconOutline(1, 2, [0]),
      { ...P.highlight(2, 1), goal: 'Ohut valkoinen valoviiva muodon reunaan valon puolelle (vasen yläkulma) ja kiilto. Vähän riittää.' },
    ],
  };
}

// two-colour fade fill in straight letters: light from above, dark from below, blend from a distance
function fadeFillBuild(word, region, o = {}) {
  const set = blockSet(word, region, { t: 0.26, gap: 3 });
  const Z = { ...letterZones(set), ...fadeZones(set) };
  const cT = 1, cB = 2;
  return {
    region, wall: o.wall || 'buff', seed: o.seed ?? 41, shapes: Z,
    cans: [can('c105', 'skinny'), can(o.top || 'c102', 'superfat'), can(o.bottom || 'c130', 'superfat'), can(BLACK, 'nyfat')],
    phases: [
      { ...P.sketch(0), goal: 'Merkitse kirjainten rajat kevyesti. Päätä samalla yksi vaakasuora häivytyskorkeus koko sanalle – noin puolivälissä.',
        tips: ['Häivytys on vyöhyke, ei viiva: kuvittele noin kolmasosan korkuinen kaista keskelle.', 'Sama korkeus joka kirjaimessa, myös kapeissa rungoissa ja sisäaukkojen ympärillä.'] },
      { title: 'Vaalea yläosa', goal: 'Vaalea väri ensin kirjainten yläosaan. Jatka vähän suunnitellun rajan alapuolelle ja jätä alareuna pehmeäksi.',
        steps: ['Keltainen super fat (purkki 2), 15–20 cm', 'Vaakavedot ylhäältä alas koko sanan yli, ei kirjain kerrallaan', 'Liike alkaa ennen painallusta ja suutin vapautetaan ennen pysähtymistä – ei pisteitä vedon päihin', 'Alimmat vedot kauempaa (25 cm): pehmeä reuna'],
        tips: ['Vaalea ensin: tumma peittää vaaleaa helpommin kuin päinvastoin.', 'Valitse värit, jotka eivät sekoitu sameaksi – keltainen ja turkoosi tekevät välivyöhykkeeseen raikkaan vihreän.'],
        show: { zones: [['fillHigh', cT]] }, model: (Zz) => fillS(Zz.fillHigh, cT, { step: 2.6, fromTop: true }),
        checks: [{ type: 'cover', zone: 'fillHigh', color: cT, need: 0.88, w: 3, label: 'Yläosa' }, { type: 'clean', allow: 'gOuter', base: 'fillHigh', color: cT, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Tumma alaosa', goal: 'Tumma väri alhaalta ylöspäin normaalilla peitolla. Pysähdy ennen häivytysvyöhykettä.',
        steps: ['Turkoosi super fat (purkki 3), 15–20 cm', 'Vaakavedot alhaalta ylös', 'Jätä keskivyöhyke vielä rauhaan'],
        tips: ['Alhaalta ylös: valumat eivät valu tuoreen maalin päälle.', 'Tarkista välillä kauempaa, että raja on joka kirjaimessa samalla korkeudella.'],
        show: { zones: [['fillLow', cB]] }, model: (Zz) => fillS(Zz.fillLow, cB, { step: 2.6 }),
        checks: [{ type: 'cover', zone: 'fillLow', color: cB, need: 0.88, w: 3, label: 'Alaosa' }, { type: 'cover', zone: 'fillHigh', color: cT, need: 0.75, label: 'Yläosa ehjänä' }, { type: 'clean', allow: 'gOuter', base: 'fillLow', color: cB, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Häivytys', goal: 'Astu kauemmas ja sumuta tummaa kevyin liikkuvin vedoin vyöhykkeen alaosaan – sumu tekee liukuman. Jos tumma nousee liian ylös, palaa vaalealla ylhäältä samalla tavalla.',
        steps: ['Turkoosi 30–35 cm, nopeat kevyet vedot vyöhykkeen alaosaan', 'Keltainen 30–35 cm vyöhykkeen yläosaan', 'Älä pysähdy rajalle: jatka vetoa vyöhykkeen yli', 'Katso kauempaa: raitaa ei saa näkyä'],
        tips: ['Värit sekoittuvat kuin pigmentit: keltainen ja turkoosi tekevät rajalle vihreää. Märkä maali sekoittuu voimakkaimmin, joten häivytä heti kun alaosa on vielä märkä.', 'Raita (kova raja): pehmennä kevyellä vedolla kauempaa molemmin puolin.', 'Samea välivyöhyke: lopeta lisääminen ja rakenna puhtaampi väri uudelleen harvemmin vaihdoin.', 'Valuma: älä jahtaa sitä märkänä, anna asettua.'],
        show: { zones: [['fillMid', cB]] }, model: (Zz) => blend(Zz.fillMid, cT, cB),
        checks: [{ type: 'fade', zone: 'fill', top: cT, bottom: cB, w: 3 }, { type: 'cover', zone: 'fill', color: [cT, cB], need: 0.9, w: 2, label: 'Fill' }, { type: 'clean', allow: 'gOuter', base: 'fillMid', color: [cT, cB], tol: 0.3 }, { type: 'drips', max: 2 }] },
      { ...P.outline(3, set.ow, { fillColors: [cT, cB] }), model: (Zz) => traceS(Zz.olc, 3, { ...outlineOpts(set.ow), speed: 25 }), goal: 'Kun fill on kuivahko, musta outline palauttaa terävät reunat. Outline vasta kun fill on vakaa, ettei musta sekoitu märkään väriin.' },
    ],
  };
}

// ---------- step-by-step builders ----------
function calliBuild(word, region) {
  const rows = [0, 1, 2, 3, 4, 5].map((i) => [[region.x + 30 + i * 14, region.y + 15], [region.x + 30 + i * 14, region.y + 45]]);
  const thin = [0, 1, 2].map((i) => [[region.x + 125 + i * 30, region.y + 45], [region.x + 150 + i * 30, region.y + 15]]);
  const L = fitWord(word, { x: region.x + 20, y: region.y + 58, w: region.w - 40, h: 50 }, { gap: 1.4, slant: 0.1, sx: 0.8 });
  const ang = -Math.PI / 4;
  const s = (p, sp = 28) => ({ ...st(0, p, { cap: 'calli', dist: 12, speed: sp }), angle: ang });
  return {
    region, cans: [can(WHITE, 'calli')], shapes: { a: Sh.stroke([...rows, ...thin], 8), w: Sh.stroke(L.strokes, 9) }, angle: ang,
    phases: [
      { title: 'Kulma ja vedot', goal: 'Calligraphy-capin suutin on litteä. Pidä kulma 45°: pystyvedosta tulee paksu, vastakkaisesta vinosta ohut.', steps: ['Kulma on valmiiksi 45° (Shift+rulla kääntää)', 'Vedä pystyviivat ylhäältä alas', 'Vinot viivat alhaalta ylös oikealle: ne jäävät ohuiksi'], tips: ['Kulma pysyy samana koko ajan, käsi ei käänny.'],
        show: { lines: [{ polys: rows, can: 0, label: 'paksu' }, { polys: thin, can: 0, label: 'ohut' }] }, model: () => [...rows, ...thin].map((p) => s(p, 34)),
        checks: [{ type: 'width', id: 'v', guide: rows, color: 0, cal: true, w: 2, label: 'Paksut vedot' }, { type: 'width', id: 't', guide: thin, color: 0, cal: true, w: 2, label: 'Ohuet vedot' }, { type: 'clean', allow: 'a', base: 'a', tol: 0.6 }, { type: 'drips', max: 14, w: 0.5 }] },
      { title: 'Sana', goal: 'Kirjoita sana samalla 45° kulmalla. Leveyden vaihtelu tekee kalligrafian.', steps: ['Kirjain kerrallaan', 'Pystyrungot paksuina, yhdysvedot ohuina'], tips: ['Calligraffiti yhdistää kalligrafian kirjaimet ja graffitin rytmin.'],
        show: { lines: [{ polys: L.strokes, can: 0 }] }, model: () => L.strokes.map((p) => s(p, 34)),
        checks: [{ type: 'width', id: 'w', guide: L.strokes, color: 0, cal: true, tol: 0.6, cvOk: 0.4, w: 3 }, { type: 'clean', allow: 'w', base: 'w', tol: 0.9 }, { type: 'drips', max: 14, w: 0.5 }] },
    ],
  };
}
function pichoBuild(word, region) {
  const L = fitWord(word, { x: region.x + 20, y: region.y + 12, w: region.w - 40, h: region.h - 30 }, { gap: 1.6, sx: 0.45 });
  const ticks = L.letters.map((lt) => { const top = lt.strokes.flat().reduce((m, p) => (p[1] < m[1] ? p : m)); return [[top[0] - 3, top[1] - 1], [top[0] + 3, top[1] - 6]]; });
  const base = [[L.letters[0].x0 - 4, L.letters[0].strokes.flat().reduce((m, p) => Math.max(m, p[1]), 0) + 6], [L.letters[L.letters.length - 1].x1 + 4, L.letters[0].strokes.flat().reduce((m, p) => Math.max(m, p[1]), 0) + 6]];
  return {
    region, wall: 'render', seed: 67, cans: [can(BLACK, 'skinny')], shapes: { a: Sh.stroke(L.strokes, 8), b: Sh.stroke([...ticks, base], 11) },
    phases: [
      { title: 'Korkeat kirjaimet', goal: 'Ohuet, korkeat ja kulmikkaat kirjaimet. Rungot pitkiä ja suoria, kaaret kapeita.', steps: ['Skinny, 8–10 cm', 'Pitkät pystyvedot yhdellä liikkeellä', 'Kirjaimet tiiviisti vierekkäin'], tips: ['Tyyli syntyi seinäkirjoituksena: kirjainten rytmi on tärkeämpi kuin luettavuus.'],
        show: { lines: [{ polys: L.strokes, can: 0 }] }, model: () => L.strokes.map((p) => st(0, p, { cap: 'skinny', dist: 9, speed: 26 })),
        checks: [{ type: 'width', id: 'a', guide: L.strokes, color: 0, cal: true, w: 3 }, { type: 'clean', allow: 'a', base: 'a', tol: 0.6 }, { type: 'drips', max: 2 }] },
      { title: 'Terävät aksentit', goal: 'Lisää kirjainten yläpäihin terävät vinot aksentit ja alle pitkä viiva.', steps: ['Nopeat lyhyet nykäykset', 'Alaviiva yhdellä vedolla'], tips: ['Aksentit tekevät kirjoituksesta aggressiivisen.'],
        show: { lines: [{ polys: [...ticks, base], can: 0 }] }, model: () => [...ticks, base].map((p) => st(0, p, { cap: 'skinny', dist: 9, speed: 30 })),
        checks: [{ type: 'width', id: 'b', guide: [...ticks, base], color: 0, cal: true, w: 3 }, { type: 'clean', allow: 'b', base: 'b', tol: 1.3 }] },
    ],
  };
}
function antiBuild(word, region) {
  let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647 - 0.5; };
  const L = fitWord(word, { x: region.x + region.w * 0.12, y: region.y + region.h * 0.18, w: region.w * 0.72, h: region.h * 0.56 }, { gap: 1.4 });
  const wob = L.strokes.map((s) => s.map(([x, y]) => [x + rnd() * L.h * 0.12, y + rnd() * L.h * 0.12]));
  const h = L.h, t = h * 0.22, ow = Math.max(2.4, h * 0.04);
  const S = Sh.stroke(wob, t, 'round', 'bevel'), O = Sh.grow(S, ow);
  const shapes = { fill: S, outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), gOuter: Sh.grow(O, 4), g2outer: Sh.grow(O, 5), fillCore: Sh.grow(S, -ow * 0.5) };
  return {
    region, cans: [can('c130', 'superfat'), can('c114', 'nyfat')], shapes,
    phases: [
      { ...P.fill(0), title: 'Vapaa fill', goal: 'Anti-style rikkoo sääntöjä tarkoituksella: kirjaimet saavat olla vinksallaan. Täytä ne silti rohkeasti.', checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.7, w: 2 }, { type: 'clean', allow: 'gOuter', base: 'fill', color: 0, tol: 0.5 }] },
      { ...P.outline(1, ow, { fillColors: [0] }), title: 'Outline', goal: 'Outline epätavallisella värillä. Tärkeintä on asenne, ei siisteys.', checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.7, w: 2 }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.6 }] },
    ],
  };
}
// Two-layer stencil (spray can and its mist), built with the same cutting
// tools the player has: layer 1 light silhouette, layer 2 dark details with an
// island (the ring's middle) held by bridges, registration crosses on both.
function canStencil(id, name) {
  const G = GRID, W = 60, Hh = 44;
  const P = (pts) => pts.map(([x, y]) => [x * G, y * G]);
  const cross = (L) => { for (const [x, y] of [[3.5, 3.5], [56.5, 40.5]]) { fillPolygon(L, P([[x - 1.6, y - 0.3], [x + 1.6, y - 0.3], [x + 1.6, y + 0.3], [x - 1.6, y + 0.3]]), 1); fillPolygon(L, P([[x - 0.3, y - 1.6], [x + 0.3, y - 1.6], [x + 0.3, y + 1.6], [x - 0.3, y + 1.6]]), 1); } };
  const L1 = newLayer(W, Hh);
  fillPolygon(L1, P([[20, 14], [23, 10.5], [37, 10.5], [40, 14], [40, 39], [38.5, 40.5], [21.5, 40.5], [20, 39]]), 1);
  fillPolygon(L1, P([[24, 6.5], [36, 6.5], [36, 10.6], [24, 10.6]]), 1);
  fillPolygon(L1, P([[28.2, 3.6], [31.8, 3.6], [31.8, 6.6], [28.2, 6.6]]), 1);
  for (const [x, y, r] of [[45.5, 6.5, 2.2], [50.5, 10, 1.7], [49.5, 3.6, 1.3], [54, 6, 1.1]]) fillPolygon(L1, ellipsePts(x * G, y * G, r * G, r * G), 1);
  cross(L1);
  const L2 = newLayer(W, Hh);
  fillPolygon(L2, ellipsePts(30 * G, 26 * G, 6 * G, 6 * G), 1);
  fillPolygon(L2, ellipsePts(30 * G, 26 * G, 3.2 * G, 3.2 * G), 0);
  addBridges(L2, 0.6);
  fillPolygon(L2, P([[37.2, 14.5], [39.2, 14.5], [39.2, 38.5], [37.2, 38.5]]), 1);
  fillPolygon(L2, P([[24, 9.4], [36, 9.4], [36, 10.6], [24, 10.6]]), 1);
  cross(L2);
  return { id, name, wCm: W, hCm: Hh, layers: [L1, L2], preset: true };
}
function stencilBuild(region, o = {}) {
  const sten = canStencil(o.sid || 'lesson-purkki', o.name || 'Purkki (2 kerrosta)');
  const sx = region.x + (region.w - sten.wCm) / 2, sy = region.y + (region.h - sten.hCm) / 2;
  const [L1, L2] = sten.layers;
  const h1 = Sh.grid(L1, sx, sy, 1, GRID), h2 = Sh.grid(L2, sx, sy, 1, GRID), sheet = Sh.rect(sx, sy, sten.wCm, sten.hCm);
  const place = { sid: sten.id, layer: 0, x: sx + sten.wCm / 2, y: sy + sten.hCm / 2 };
  return {
    region, stencils: [sten], cans: [can(o.c1 || 'c106', 'nyfat'), can(o.c2 || 'c128', 'nyfat')],
    shapes: { h1, h2, sheet, h1s: Sh.grow(h1, 2.5), h2s: Sh.grow(h2, 2.5), g1: Sh.grow(h1, 1.2), g2: Sh.grow(h2, 1.2), only1: Sh.minus(Sh.grow(h1, -0.6), Sh.grow(h2, 1)) },
    phases: [
      { title: 'Kerros 1', goal: 'Sapluuna on seinässä kohdistusmerkkien kohdalla. Suihkuta vaalea kerros aukkojen läpi: kevyet nopeat vedot 15–20 cm päästä.',
        steps: ['Ravista (R) ja valitse purkki 1', 'Purkki kohtisuoraan seinään, 15–20 cm', 'Kevyitä nopeita vetoja, kaksi ohutta kerrosta mieluummin kuin yksi paksu', 'Älä irrota vielä: seuraava kerros tulee samaan kohtaan'],
        tips: ['Sapluunan saaret, kuten renkaan keskusta, pysyvät paikallaan siltojen ansiosta.', 'Kulmasta suihkuttaminen ajaa maalia reunan alle.', 'Kulmien ristit ovat kohdistusmerkit: ne kertovat, mihin seuraava kerros asetetaan.'],
        place, show: { zones: [['h1', 0]] },
        model: (Z) => [{ mask: Sh.minus(sheet, h1) }, ...fillS(Z.h1s, 0, { cap: 'nyfat', dist: 18, speed: 36, step: 2.2 }), { unmask: true }],
        checks: [{ type: 'cover', zone: 'h1', color: 0, need: 0.88, w: 3, label: 'Kerros 1' }, { type: 'clean', allow: 'g1', base: 'h1', color: 0, tol: 0.12, w: 2 }, { type: 'drips', max: 1 }] },
      { title: 'Kerros 2', goal: 'Vaihda sapluunan toinen kerros samaan kohtaan (]-näppäin) ja suihkuta tumma väri. Lopuksi irrota sapluuna (P).',
        steps: ['Paina ] : toinen kerros tulee täsmälleen kohdistusmerkkien kohdalle', 'Purkki 2, sama 15–20 cm ja kevyet vedot', 'Irrota sapluuna (P) kun maali on pinnassa'],
        tips: ['Ensimmäinen kerros saa kuivua hetken, muuten tumma maali leviää siihen.', 'Pieni sillan jälki renkaassa kuuluu sapluunan tyyliin.'],
        show: { zones: [['h2', 1]] },
        model: (Z) => [{ mask: Sh.minus(sheet, h2) }, ...fillS(Z.h2s, 1, { cap: 'nyfat', dist: 18, speed: 36, step: 2.2 }), { unmask: true }],
        checks: [{ type: 'cover', zone: 'h2', color: 1, need: 0.82, w: 3, label: 'Kerros 2' }, { type: 'cover', zone: 'only1', color: 0, need: 0.85, label: 'Ensimmäinen kerros näkyy' }, { type: 'clean', allow: 'g2', base: 'h2', color: 1, tol: 0.15, w: 2 }, { type: 'peeled' }, { type: 'drips', max: 1 }] },
    ],
  };
}
// Roller letters: letter strokes as wide as the roller, then a brush outline.
function rollerBuild(word, region, o = {}) {
  const rw = o.roller === 'r25' ? 25 : o.roller === 'r10' ? 10 : 18;
  // letters at least ~6 roller widths tall, so curves stay rollable
  const L = fitWord(word, { x: region.x + region.w * 0.07, y: region.y + region.h * 0.1, w: region.w * 0.86, h: region.h * 0.7 }, { gap: 1.6 * rw / 10, slant: 0 });
  const S = Sh.stroke(L.strokes, rw, 'square', 'miter');
  const ow = 2.6;
  const O = Sh.grow(S, ow);
  const shapes = { fill: S, gfill: Sh.grow(S, 4), core: Sh.grow(S, -2), outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), g2outer: Sh.grow(O, 3) };
  const cans = [tool(o.fill || 'c101', o.roller || 'r18'), tool(BLACK, 'b25')];
  const phases = [
    { title: 'Rungot telalla', goal: 'Rullaa jokainen kirjaimen veto yhdellä vedolla luurankoa pitkin. Telan leveys on kirjaimen paksuus.',
      steps: ['Tela ja vaalea emulsio, kasta (D) ennen jokaista vetoa', 'Aloita rungot ylhäältä alas, poikkiviivat vasemmalta oikealle', 'Aloita ja lopeta veto puoli telan leveyttä viivan pään yli, niin kulmat täyttyvät', 'Kulmissa nosta tela ja aloita uusi veto'],
      tips: ['Roller-kirjaimissa yksi veto on yksi kirjaimen osa: suunnittele vedot ennen aloittamista.', 'Pitkä jatkovarsi auttaa ylettymään, mutta käsi heiluu enemmän.'],
      show: { zones: [['fill', 0]], lines: [{ polys: L.strokes, can: 0 }] }, model: () => L.strokes.map((p) => extendEnds(p, rw / 2)).flatMap((p) => chunk(p, 140)).map((p) => wetS(0, p, { speed: 36, dip: true })),
      checks: [{ type: 'cover', zone: 'core', color: 0, need: 0.85, w: 3, label: 'Kirjaimet' }, { type: 'clean', allow: 'gfill', base: 'fill', color: 0, tol: 0.3 }] },
    { title: 'Outline siveltimellä', goal: 'Vedä musta ääriviiva siveltimellä kirjainten ympärille. Kasta usein, ettei viiva kuivu raidoiksi.',
      steps: ['Sivellin (K) ja musta, kasta (D)', 'Seuraa kirjaimen reunaa rauhallisesti, noin 15 cm/s', 'Kasta uudelleen, kun viiva alkaa raidoittua'],
      tips: ['Sivellin piirtää terävämmän reunan kuin spray, mutta on hitaampi.', 'Telan rosoinen reuna peittyy outlinen alle.'],
      show: { zones: [['outline', 1]] }, model: (Z) => brushTrace(Z.olc, 1, { speed: 16 }),
      checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.7, w: 3, label: 'Outline' }, { type: 'cover', zone: 'core', color: 0, need: 0.8, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.35 }] },
  ];
  return { region, wall: o.wall || 'underpass', seed: 18, cans, shapes, phases };
}
// Brush outline on a sprayed throw-up, then small brush lettering under it.
function brushBuild(word, region) {
  const top = { x: region.x, y: region.y, w: region.w, h: region.h * 0.74 };
  const set = bubbleSet(word, top);
  const tb = { x: region.x + region.w * 0.18, y: region.y + region.h * 0.78, w: region.w * 0.64, h: region.h * 0.16 };
  const T = fitWord('KIITOS', tb, { gap: 1.4, slant: 0.1 });
  const shapes = { ...letterZones(set), text: Sh.stroke(T.strokes, 3.5) };
  return {
    region, cans: [can('c130', 'superfat'), tool(BLACK, 'b25'), tool(WHITE, 'b1')], shapes,
    prep: (Z) => fillS(Z.fill, 0, { step: 2.6 }),
    phases: [
      { title: 'Outline siveltimellä', goal: 'Fill on valmiina. Vedä outline siveltimellä: reuna on terävä, eikä valumia tule.',
        steps: ['Sivellin (K) 2,5 cm ja musta, kasta (D)', 'Ulkoreuna ensin, sisäaukot perään', 'Kasta noin metrin välein'],
        tips: ['Siveltimellä saa tasaisen paksun linjan, jota on vaikea tehdä spraylla.', 'Nopea veto ohentaa viivaa, hidas leventää vähän.'],
        show: { zones: [['outline', 1]] }, model: (Z) => brushTrace(Z.olc, 1, { speed: 15 }),
        checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.72, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Fill näkyy yhä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.3 }] },
      { title: 'Teksti', goal: 'Kirjoita pieni teksti ohuella siveltimellä merkittyjä viivoja pitkin. Sama kallistus joka kirjaimessa.',
        steps: ['Sivellin 1 cm ja valkoinen, kasta (D)', 'Yksi rauhallinen veto per kirjaimen osa', 'Kasta sanan puolivälissä'],
        tips: ['Siveltimellä tehdään piecen pikkutekstit: päiväys, omistus tai kiitokset.'],
        show: { lines: [{ polys: T.strokes, can: 2 }] }, model: () => T.strokes.map((p, i) => wetS(2, p, { speed: 12, dip: i % 4 === 0, pause: 0.15 })),
        checks: [{ type: 'width', id: 't', guide: T.strokes, color: 2, cal: true, w: 3 }, { type: 'clean', allow: 'text', base: 'text', color: 2, tol: 0.8 }] },
    ],
  };
}
// Mural: roller background, an original round character in spray, brush outline.
// Murals are painted with permission (festival, commission), often over days.
function muralBuild(region, o = {}) {
  const gy = region.y + region.h * 0.68, cx = region.x + region.w * 0.5;
  const sky = { x: region.x + 6, y: region.y + 6, w: region.w - 12, h: gy - region.y - 6 };
  const grd = { x: sky.x, y: gy, w: sky.w, h: region.y + region.h - 6 - gy };
  const R = 34, cy = gy - R + 2;
  const body = Sh.union(Sh.circle(cx, cy, R), Sh.circle(cx - 15, gy + 3, 8), Sh.circle(cx + 15, gy + 3, 8));
  const eyes = Sh.union(Sh.circle(cx - 12, cy - 8, 7), Sh.circle(cx + 12, cy - 8, 7));
  const shadow = Sh.minus(body, Sh.move(body, -7, -7));
  const smile = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.2 + 0.6 * i / 8); return [cx + Math.cos(a) * 14, cy + 4 + Math.sin(a) * 9]; });
  const pupils = [[cx - 10, cy - 6], [cx + 14, cy - 6]];
  const skyS = Sh.rect(sky.x, sky.y, sky.w, sky.h), grdS = Sh.rect(grd.x, grd.y, grd.w, grd.h);
  const ring = Sh.minus(Sh.grow(body, 1.3), Sh.grow(body, -1.3)), eyeRing = Sh.minus(Sh.grow(eyes, 1), Sh.grow(eyes, -1));
  const shapes = {
    sky: skyS, grd: grdS, all: Sh.union(skyS, grdS), gall: Sh.grow(Sh.union(skyS, grdS), 4),
    skyCore: Sh.minus(Sh.grow(skyS, -2), Sh.grow(body, 4)), grdCore: Sh.minus(Sh.grow(grdS, -2), Sh.grow(body, 4)),
    body, gbody: Sh.grow(body, 3), bodyCore: Sh.grow(Sh.minus(body, shadow), -2),
    shadow, gshadow: Sh.grow(shadow, 2.5), eyes, geyes: Sh.grow(eyes, 2), eyesCore: Sh.grow(eyes, -1.2),
    ring, eyeRing, lines: Sh.union(Sh.grow(body, 2.5), Sh.stroke([smile], 4)), face: Sh.stroke([smile], 3),
    hl: Sh.minus(Sh.rim(body, 5.5), Sh.rim(body, 2.2)), hlc: Sh.rim(body, 3.6),
  };
  const cans = [tool(o.sky || 'c125', 'r25'), tool(o.ground || 'c138', 'r25'), can(o.body || 'c106', 'superfat'), can(o.shade || 'c107', 'soft'), can(WHITE, 'nyfat'), tool(BLACK, 'b25'), can(WHITE, 'superskinny')];
  const groundPasses = () => {
    const out = [], n = Math.max(1, Math.ceil(grd.h / 20));
    for (let k = 0; k < n; k++) {
      const y = n > 1 ? grd.y + 11 + k * ((grd.h - 22) / (n - 1)) : grd.y + grd.h / 2, m = grd.x + grd.w / 2;
      out.push(wetS(1, [[grd.x + 0.5, y], [m + 8, y]], { speed: 40 }), wetS(1, [[grd.x + grd.w - 0.5, y], [m - 8, y]], { speed: 40 }));
    }
    return out;
  };
  const phases = [
    { title: 'Tausta telalla', goal: 'Rullaa taivas pystyvedoin ja maa vaakavedoin. Iso tausta syntyy telalla nopeasti ja peittävästi.',
      steps: ['Tela 25 cm ja vaalea sininen (purkki 1), kasta (D)', 'Taivas ylhäältä alas, vedot limittäin', 'Vaihda vihreään (purkki 2) ja rullaa maa vaakaan', 'Kasta ennen kuin jälki raidoittuu'],
      tips: ['Muraali maalataan luvalla, usein useana päivänä. Tausta kannattaa tehdä telalla: säästät spraymaalia hahmoon.', 'Tausta saa olla vähän epätasainen, hahmo nousee sen päälle.'],
      show: { zones: [['sky', 0], ['grd', 1]] }, model: () => [...rollRect(sky, 0, 25, { every: 1 }), ...groundPasses()],
      checks: [{ type: 'cover', zone: 'skyCore', color: 0, need: 0.9, w: 3, label: 'Taivas' }, { type: 'cover', zone: 'grdCore', color: 1, need: 0.88, w: 3, label: 'Maa' }, { type: 'clean', allow: 'gall', base: 'all', color: [0, 1], tol: 0.15 }] },
    { title: 'Hahmon pohja', goal: 'Täytä hahmon pyöreä vartalo ja jalat spraylla. Fill alhaalta ylös tasaisin vedoin.',
      steps: ['Oranssi ja super fat (purkki 3), 18–22 cm', 'Ääriviivan läheltä ensin, sitten keskusta', 'Vedot alhaalta ylös, ettei synny vesiputousvalumia'],
      tips: ['Hahmo on muraalin katseenvangitsija: yksinkertainen muoto toimii kaukaa katsottuna.', 'Lämmin väri tulee kylmän taustan edessä esiin.'],
      show: { zones: [['body', 2]] }, model: (Z) => fillS(Z.body, 2, { step: 2.6 }),
      checks: [{ type: 'cover', zone: 'body', color: [2, 3], need: 0.9, w: 3, label: 'Vartalo' }, { type: 'even', zone: 'bodyCore', color: 2 }, { type: 'clean', allow: 'gbody', base: 'body', color: 2, tol: 0.15 }, { type: 'drips', max: 1 }] },
    { title: 'Varjo ja muoto', goal: 'Pehmeä tumma varjo hahmon alaoikealle tekee siitä pyöreän. Valo tulee vasemmalta ylhäältä.',
      steps: ['Tumma oranssi ja soft cap (purkki 4)', 'Kauempaa, noin 22 cm, jotta reuna on pehmeä', 'Kuunsirppi reunaa pitkin, ei keskelle'],
      tips: ['Varjo samalla puolella kuin teoksen muissakin osissa: yksi valonlähde.', 'Pehmeä reuna kertoo pyöreästä pinnasta, terävä kulmasta.'],
      show: { zones: [['shadow', 3]] }, model: (Z) => fillS(Z.shadow, 3, { cap: 'soft', dist: 22, speed: 32, step: 2.3 }),
      checks: [{ type: 'cover', zone: 'shadow', color: 3, need: 0.55, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'bodyCore', color: 2, need: 0.75, label: 'Valopuoli' }, { type: 'clean', allow: 'gbody', base: 'shadow', color: 3, tol: 0.3 }] },
    { title: 'Silmät', goal: 'Kaksi valkoista silmää merkittyihin kohtiin. Lähempää ja hitaammin kuin fill.',
      steps: ['Valkoinen ja NY Fat (purkki 5), 10–12 cm', 'Pieni ympyrä kerrallaan', 'Älä mene lähemmäs kuin 8 cm, ettei valu'],
      tips: ['Silmät ja katse antavat hahmolle luonteen.'],
      show: { zones: [['eyes', 4]] }, model: (Z) => fillS(Z.eyes, 4, { cap: 'nyfat', dist: 11, speed: 20, step: 1.8 }),
      checks: [{ type: 'cover', zone: 'eyesCore', color: 4, need: 0.85, w: 3, label: 'Silmät' }, { type: 'clean', allow: 'geyes', base: 'eyes', color: 4, tol: 0.25 }, { type: 'drips', max: 1 }] },
    { title: 'Ääriviivat siveltimellä', goal: 'Musta ääriviiva hahmon ja silmien ympärille, pupillit ja hymy. Sivellin tekee tasaisen terävän linjan.',
      steps: ['Sivellin (K) 2,5 cm ja musta, kasta (D)', 'Vartalon reuna ensin rauhallisesti, sitten silmät', 'Pupillit lyhyillä painalluksilla ja hymy yhtenä kaarena'],
      tips: ['Muraaleissa ääriviivat tehdään usein siveltimellä: viiva pysyy samanpaksuisena myös isossa koossa.', 'Kasta noin metrin välein.'],
      show: { zones: [['ring', 5], ['eyeRing', 5]], lines: [{ polys: [smile], can: 5 }], dots: 'pupils' },
      model: (Z, D) => [...brushTrace(Z.body, 5, { speed: 15 }), ...brushTrace(Z.eyes, 5, { speed: 12 }), ...D.pupils.map(([x, y]) => wetS(5, [[x - 0.8, y], [x + 0.8, y + 0.4]], { speed: 6 })), wetS(5, smile, { speed: 12 })],
      checks: [{ type: 'cover', zone: 'ring', color: 5, need: 0.7, w: 3, label: 'Ääriviiva' }, { type: 'cover', zone: 'eyeRing', color: 5, need: 0.5, label: 'Silmien reunat' }, { type: 'dots', points: 'pupils', color: 5, r: 1.5, label: 'Pupillit' }, { type: 'clean', allow: 'lines', base: 'ring', color: 5, tol: 0.4 }] },
    { title: 'Valot', goal: 'Ohut valkoinen valoviiva vartalon reunaan valon puolelle ja muutama kiilto.',
      steps: ['Valkoinen ja super skinny (purkki 7)', 'Lähelle seinää, 5–7 cm, nopea liike', 'Kiillot: kaksi lyhyttä ristikkäistä vetoa'],
      tips: ['Valoviiva ääriviivan sisäpuolella saa hahmon kiiltämään.', 'Vähän riittää: liika valo latistaa muodon.'],
      show: { zones: [['hl', 6]], dots: 'starPts' },
      model: (Z, D) => [...traceS(Z.hlc, 6, { cap: 'superskinny', dist: 7, speed: 20 }), ...starS(D.starPts, 6)],
      checks: [{ type: 'cover', zone: 'hl', color: 6, need: 0.12, w: 2, label: 'Valoviiva' }, { type: 'dots', points: 'starPts', color: 6, r: 1.6, label: 'Kiillot' }, { type: 'clean', allow: 'gbody', base: 'hl', color: 6, tol: 0.8 }, { type: 'drips', max: 1 }] },
  ];
  return { region, wall: o.wall || 'underpass', seed: o.seed ?? 19, cans, shapes, data: { pupils, starPts: (Z) => pickPoints(Z.hl, 2) }, phases };
}
function tagBuild(word, region) {
  const top = { x: region.x + 20, y: region.y + 10, w: region.w - 40, h: 46 }, bot = { ...top, y: region.y + 64 };
  const A = fitWord(word, top, { gap: 1.6, slant: 0.3 }), B = fitWord(word, bot, { gap: 1.6, slant: 0.3 });
  return {
    region, cans: [can(BLACK, 'skinny')], shapes: { a: Sh.stroke(A.strokes, 8), b: Sh.stroke(B.strokes, 8) },
    phases: [
      { title: 'Tarkasti', goal: 'Kirjoita tagi ylempään riviin luurankoa pitkin. Rauhassa ja tarkasti.', steps: ['Skinny, 8–10 cm', 'Sama kallistus joka kirjaimessa', 'Kirjaimet nojaavat toisiinsa'], tips: ['Tagi on kaiken pohja: jos tagissa ei ole flow’ta, sitä ei ole isommissakaan.'],
        show: { lines: [{ polys: A.strokes, can: 0 }] }, model: () => A.strokes.map((p) => st(0, p, { cap: 'skinny', dist: 9, speed: 22 })),
        checks: [{ type: 'width', id: 'a', guide: A.strokes, color: 0, cal: true, w: 3 }, { type: 'clean', allow: 'a', base: 'a', tol: 0.6 }, { type: 'drips', max: 2 }] },
      { title: 'Nopeasti', goal: 'Sama tagi alempaan riviin: vähän vetoja ja koko tagi alle 3 sekunnissa.', steps: ['Liikuta koko kättä olkapäästä', 'Älä nosta purkkia kirjainten välissä, jos voit', 'Katse koko tagissa, ei kädessä'], tips: ['Nopeus tuo flow’n: harjoittele, kunnes liike on automaattinen.', 'Älä lisää liikaa koristeita.'],
        show: { lines: [{ polys: B.strokes, can: 0 }] }, model: () => B.strokes.map((p) => st(0, p, { cap: 'skinny', dist: 9, speed: 60, pause: 0.03 })),
        checks: [{ type: 'width', id: 'b', guide: B.strokes, color: 0, cal: true, tol: 0.7, w: 2 }, { type: 'speed', max: 3, w: 2 }, { type: 'strokes', max: B.strokes.length + 1 }, { type: 'clean', allow: 'b', base: 'b', tol: 1.3 }] },
    ],
  };
}
function hollowBuild(word, region) {
  const set = bubbleSet(word, region);
  return {
    region, wall: 'shutter', seed: 11, cans: [can(WHITE, 'nyfat')], shapes: letterZones(set),
    phases: [{ ...P.outline(0, set.ow), title: 'Hollow', goal: 'Vedä kirjainten outline yhdellä värillä, ilman filliä. Virheitä ei voi peittää, joten jokaisen vedon on oltava puhdas.',
      steps: ['Valkoinen ja NY Fat, 10–15 cm', 'Ulkoreuna yhtenä pitkänä vetona per kirjain', 'Sisäkaaret ja aukot perään'],
      tips: ['Hollow on throw-up ilman filliä: nopea, iso ja säästää maalia.', 'Hollow paljastaa purkin hallinnan: tasainen paksuus ratkaisee.'],
      checks: [{ type: 'cover', zone: 'outline', color: 0, need: 0.85, w: 3, label: 'Outline' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 0, tol: 0.25, w: 2 }, { type: 'drips', max: 1 }] }],
  };
}
function throwBuild(word, region, o = {}) {
  const set = bubbleSet(word, region, { slant: o.slant ?? 0.08 });
  return {
    region, cans: [can('c105', 'skinny'), can(o.fill || 'c114', 'superfat', o.fillLine || 'gloss'), can(BLACK, 'nyfat'), can(WHITE, 'superskinny')],
    shapes: letterZones(set), data: { starPts: (Z) => pickPoints(Z.hl, 3) },
    phases: [P.sketch(0), P.fill(1), P.outline(2, set.ow, { fillColors: [1] }), P.shadow(2, 'shadow', { fillColors: [1] }), P.highlight(3, 3)],
  };
}
function blockBuild(word, region, o = {}) {
  const set = blockSet(word, region, o);
  if (o.dub) {
    // straight letters in silver and black, painted fast
    return { region, cans: [can('c105', 'skinny'), can('m0', 'superfat', 'chrome'), can(BLACK, 'nyfat')], shapes: letterZones(set),
      phases: [P.sketch(0), { ...P.fill(1), title: 'Hopea', goal: 'Hopeafill nopeasti ja peittävästi. Dub tehdään vauhdilla, joten pitkät rytmikkäät vedot.', checks: [...P.fill(1).checks, { type: 'speed', max: 40 }] }, P.outline(2, set.ow, { fillColors: [1] }), { ...P.d3(2, { fillColors: [1] }), title: 'Musta 3D', goal: 'Kapea musta 3D samalla purkilla kuin outline.' }] };
  }
  if (o.simple) {
    // classic blockbuster: 2–3 colours, silver fill, black outline and 3D
    return { region, cans: [can('c105', 'skinny'), can('m0', 'superfat', 'chrome'), can(BLACK, 'nyfat')], shapes: letterZones(set),
      phases: [P.sketch(0), { ...P.fill(1), title: 'Hopeafill', goal: 'Täytä isot kirjaimet hopealla. Blockbusterissa on vain 2–3 väriä, joten jokaisen on oltava siisti.' }, P.outline(2, set.ow, { fillColors: [1] }), { ...P.d3(2, { fillColors: [1] }), goal: 'Musta 3D kirjainten oikealle alapuolelle samalla värillä kuin outline.' }] };
  }
  const cans = [can('c105', 'skinny'), can(o.fade ? 'c107' : 'c103', 'superfat'), can('c102', 'superfat'), can(BLACK, 'nyfat'), can('c119', 'nyfat'), can(WHITE, 'superskinny'), can('c125', 'soft'), can(WHITE, 'nyfat')];
  const shapes = { ...letterZones(set), ...fadeZones(set) };
  const phases = [];
  if (o.prime) {
    cans.push(can('g4', 'superfat'));
    shapes.prime = Sh.rect(region.x + 4, region.y + 4, region.w - 8, region.h - 8);
    shapes.gprime = Sh.grow(shapes.prime, 4);
    phases.push({ title: 'Pohjustus', goal: 'Maalaa neutraali harmaa tausta koko alueelle, jotta vanhat jäljet eivät häiritse piecea.', steps: ['Harmaa, Super Fat 20–25 cm', 'Isot tasaiset vaakavedot alhaalta ylös', 'Telalla ja emulsiolla pohja syntyy nopeammin: katso tunti Telapohja'], tips: ['Neutraali pohja saa värit hehkumaan.'],
      show: { zones: [['prime', 8]] }, model: (Z) => fillS(Z.prime, 8, { step: 3, dist: 22, speed: 40, pad: 1 }),
      checks: [{ type: 'cover', zone: 'prime', color: 8, need: 0.9, w: 2 }, { type: 'even', zone: 'prime', color: 8 }, { type: 'clean', allow: 'gprime', base: 'prime', color: 8, tol: 0.1 }, { type: 'drips', max: 3 }] });
  }
  phases.push(P.sketch(0));
  if (o.fade) phases.push(P.fade(2, 1));
  else phases.push(P.fill(1));
  const fc = o.fade ? [1, 2] : [1];
  if (o.clouds) {
    shapes.bg = Sh.minus(Sh.rect(region.x + 8, region.y + 8, region.w - 16, region.h - 16), Sh.grow(set.all, set.ow * 0.9));
    shapes.gbg = Sh.rect(region.x, region.y, region.w, region.h);
    phases.push({ title: 'Tausta', goal: 'Pehmeä pilvitausta kirjainten taakse. Saa jäädä kevyeksi, mutta ei kirjainten päälle.', steps: ['Vaaleansininen, soft-cap 25–35 cm', 'Kierrä pehmeitä pilviä kirjainten ympärille', 'Kylmä väri taakse: kirjaimet nousevat eteen'], tips: ['Tausta ennen outlinea: outline siistii kirjainten reunat.'],
      show: { zones: [['bg', 6]] }, model: (Z) => hatch(Z.bg, 3).map((p) => st(6, p, { cap: 'soft', dist: 24, speed: 30 })),
      checks: [{ type: 'cover', zone: 'bg', color: 6, need: 0.5, w: 2, label: 'Tausta' }, { type: 'cover', zone: 'fillCore', color: fc, need: 0.85, label: 'Kirjaimet ehjinä' }] });
  }
  phases.push(P.outline(3, set.ow, { fillColors: fc }), P.d3(4, { fillColors: fc }), P.d3line(3, set.ow), P.highlight(5, o.fade ? 3 : 2));
  if (o.second) phases.push(P.secondOutline(7));
  return { region, cans, shapes, data: { starPts: (Z) => pickPoints(Z.hl, o.fade ? 3 : 2) }, phases };
}
function wildBuild(word, region, o = {}) {
  const L = fitWord(word, { x: region.x + region.w * 0.1, y: region.y + region.h * 0.2, w: region.w * 0.7, h: region.h * 0.5 }, { gap: o.full ? 0.4 : 1.2, slant: o.full ? 0.26 : 0.18 });
  const h = L.h, t = h * 0.18, ow = Math.max(2.4, h * 0.045);
  const arrows = [...arrowsFor(L, h, 1), ...(o.full ? spikesFor(L, h) : [])];
  const body = Sh.stroke(L.strokes, t, 'butt', 'miter');
  const S = Sh.union(body, ...arrows);
  const O = Sh.grow(S, ow);
  const shapes = { skel: Sh.stroke(L.strokes, 6), fill: body, arrows: Sh.minus(Sh.union(...arrows), body), allS: S, gS: Sh.grow(S, ow + 1.5), outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), g2outer: Sh.grow(O, 2.5), fillCore: Sh.grow(S, -ow * 0.5), gOuter: Sh.grow(body, ow + 1.5) };
  const cans = [can('c105', 'skinny'), can('c141', 'superfat'), can('c106', 'nyfat'), can(BLACK, 'nyfat'), can('c120', 'nyfat'), can(WHITE, 'superskinny')];
  if (o.full) {
    const all = Sh.union(O, Sh.minus(Sh.extrude(O, h * 0.1, h * 0.08), O));
    Object.assign(shapes, { d3: Sh.minus(Sh.extrude(O, h * 0.1, h * 0.08), O), gAll: Sh.grow(all, 2.5), hl: Sh.minus(Sh.rim(S, h * 0.06), Sh.rim(S, h * 0.02)) });
  }
  return {
    region, cans, shapes, data: o.full ? { starPts: (Z) => pickPoints(Z.hl, 5) } : undefined,
    phases: [
      { title: 'Luuranko', goal: 'Luonnostele kirjainten luuranko ohuella viivalla. Kallistus sama kaikissa.', steps: ['Skinny, vaalea väri', 'Pelkät keskilinjat'], tips: ['Wildstyle näyttää kaaokselta, mutta pohjalla on aina luettava luuranko.'],
        show: { lines: [{ polys: L.strokes, can: 0 }] }, model: () => L.strokes.map((p) => st(0, p, { cap: 'skinny', dist: 10, speed: 24 })),
        checks: [{ type: 'width', id: 'w', guide: L.strokes, color: 0, cal: true, w: 2 }, { type: 'clean', allow: 'skel', base: 'skel', color: 0, tol: 0.6 }] },
      { title: 'Paksuus', goal: 'Tee luurangosta paksuja palkkeja. Kirjaimet saavat koskettaa toisiaan.', steps: ['Fat cap, fillin väri', 'Täytä palkit tasaisesti'], tips: ['Päällekkäisyys sitoo kirjaimet yhteen.'],
        show: { zones: [['fill', 1]] }, model: (Z) => fillS(Z.fill, 1, { step: 2.4 }),
        checks: [{ type: 'cover', zone: 'fill', color: 1, need: 0.88, w: 3 }, { type: 'clean', allow: 'gOuter', base: 'fill', color: 1, tol: 0.2 }, { type: 'drips', max: 2 }] },
      { title: 'Nuolet', goal: 'Lisää nuolet vetojen päihin. Ne jatkavat rungon suuntaa, eivät tule satunnaisesti.', steps: ['Toinen väri, NY Fat', 'Täytä nuolialueet'], tips: ['Tasapaino: raskas nuoli vasemmalla tarvitsee vastapainon oikealle.'],
        show: { zones: [['arrows', 2]] }, model: (Z) => fillS(Z.arrows, 2, { cap: 'nyfat', dist: 14, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'arrows', color: 2, need: 0.82, w: 3 }, { type: 'clean', allow: 'gS', base: 'arrows', color: 2, tol: 0.3 }, { type: 'drips', max: 2 }] },
      P.outline(3, ow, { fillColors: [1, 2], need: 0.72 }),
      ...(o.full ? [
        { ...P.d3(4, { fillColors: [1, 2] }), goal: '3D palikka kaikkien kirjainten ja nuolten alle oikealle. Valo vasemmalta ylhäältä.' },
        { title: 'Kipinät', goal: 'Lisää tähtikiillot ja muutama kipinä merkittyihin kohtiin. Säästeliäästi.', steps: ['Valkoinen super skinny, 5 cm', 'Kaksi ristikkäistä lyhyttä vetoa per tähti'], tips: ['Wildstyle tarvitsee tyhjää tilaa: kipinät vain korostuksiksi.'],
          show: { dots: 'starPts' }, model: (Z, D) => starS(D.starPts, 5), checks: [{ type: 'dots', points: 'starPts', color: 5, r: 1.6, w: 3, label: 'Kipinät' }, { type: 'drips', max: 1 }] },
      ] : []),
    ],
  };
}
// short spikes from the first stroke start of every other letter (full wildstyle)
function spikesFor(L, h) {
  const out = [];
  L.letters.forEach((lt, i) => {
    if (i % 2 === 0) return;
    const s = lt.strokes[0]; const a = s[1], b = s[0];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, wd = h * 0.08;
    out.push(Sh.poly([[b[0] - uy * wd, b[1] + ux * wd], [b[0] + ux * h * 0.22, b[1] + uy * h * 0.22], [b[0] + uy * wd, b[1] - ux * wd]]));
  });
  return out;
}

// a rect raster stand-in for hatch() without a canvas (model planning only)
function rectR(x, y, w, h) { const ppc = 2, W = Math.round(w * ppc), Hh = Math.round(h * ppc); return { w: W, h: Hh, ppc, m: new Uint8Array(W * Hh).fill(1), n: W * Hh, x, y }; }

// ---------- research round 2 (9.12.2026): crusty outline, flame background, freestyle, shards, shadow letters, frost ----------
const interS = (a, b) => Sh.minus(a, Sh.minus(a, b));
function seeded(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
// a closed outline cut into segments with gaps (cracks)
function brokenPath(p, rnd, segMin, segMax, gap) {
  const out = []; let cur = [p[0]], acc = 0, want = segMin + rnd() * (segMax - segMin), skip = 0;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (skip > 0) { skip -= d; if (skip <= 0) cur = [p[i]]; continue; }
    cur.push(p[i]); acc += d;
    if (acc >= want) { if (cur.length > 1) out.push(cur); cur = []; acc = 0; want = segMin + rnd() * (segMax - segMin); skip = gap * (0.5 + rnd()); }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}
const crackS = (Z, c, seed, o = {}) => { const rnd = seeded(seed); return contours(Z).flatMap((p) => brokenPath(p, rnd, o.min ?? 6, o.max ?? 16, o.gap ?? 2.2)).map((p) => st(c, p, { cap: 'nyfat', dist: o.dist ?? 12, speed: o.speed ?? 20 })); };
function runsIn(contourZ, Zm) {
  const inside = (x, y) => { const i = Math.round((x - Zm.x) * Zm.ppc), j = Math.round((y - Zm.y) * Zm.ppc); return i >= 0 && j >= 0 && i < Zm.w && j < Zm.h && Zm.m[j * Zm.w + i]; };
  const out = [];
  for (const p of contours(contourZ)) { let run = []; for (const q of p) { if (inside(q[0], q[1])) run.push(q); else { if (run.length > 2) out.push(run); run = []; } } if (run.length > 2) out.push(run); }
  return out;
}
const chunkS = (pts, c) => pts.map(([x, y]) => st(c, [[x - 1.5, y - 0.4], [x + 1.5, y + 0.4], [x - 1.5, y + 0.4]], { cap: 'nyfat', dist: 14, speed: 16 }));
// runs of a contour that face up (top edges), for frost / rim light
function topRuns(Z, contourZ, h = 2.5) {
  const inside = (x, y) => { const i = Math.round((x - Z.x) * Z.ppc), j = Math.round((y - Z.y) * Z.ppc); return i >= 0 && j >= 0 && i < Z.w && j < Z.h && Z.m[j * Z.w + i]; };
  const out = [];
  for (const p of contours(contourZ)) { let run = []; for (const q of p) { if (!inside(q[0], q[1] - h) && inside(q[0], q[1] + h)) run.push(q); else { if (run.length > 3) out.push(run); run = []; } } if (run.length > 3) out.push(run); }
  return out;
}
function tongues(x0, x1, yTop, len, step, ph = 0) {
  const out = [];
  for (let x = x0; x <= x1; x += step) { const L = len * (0.55 + 0.45 * Math.abs(Math.sin(x * 0.37 + ph))); const tip = x + Math.sin(x * 1.3 + ph) * step * 0.4; out.push(Sh.poly([[x - step * 0.75, yTop + 10], [x + step * 0.75, yTop + 10], [tip, yTop - L]])); }
  return out;
}
function bbOf(set) { const pts = set.letters.flat(); const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return { x0: Math.min(...xs) - set.t, x1: Math.max(...xs) + set.t, y0: Math.min(...ys) - set.t / 2, y1: Math.max(...ys) + set.t / 2 }; }

function crustyBuild(word, region) {
  const set = blockSet(word, region, { t: 0.24, gap: 3.2 });
  const Z0 = letterZones(set);
  return {
    region, seed: 52, cans: [can('c106', 'superfat'), can(BLACK, 'nyfat')], shapes: Z0,
    data: { chunkPts: (Z) => pickPoints(Z.outline, 9) },
    prep: (Z) => fillS(Z.fill, 0, { step: 2.6 }),
    phases: [
      { title: 'Pohjaoutline raoin', goal: 'Vedä outline lyhyinä vetoina ja jätä väliin pieniä rakoja. Raot ovat halkeamia: niistä syntyy rosoinen, rapautunut reuna.',
        steps: ['Musta NY Fat, 10–15 cm', 'Vedä 6–16 cm pätkiä ja nosta sormi hetkeksi', 'Raon kohta vaihtelee: ei tasaista katkoviivaa'],
        tips: ['Rosoinen outline näyttää rapautuneelta, mutta jokainen pätkä vedetään silti tarkasti reunaa pitkin.', 'Raot kannattaa jättää kulmiin ja pitkille suorille, ei kaarien keskelle.'],
        show: { zones: [['outline', 1]] }, model: (Z) => crackS(Z.olc, 1, 11),
        checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.6, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Fill ehjänä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.3 }, { type: 'drips', max: 3 }] },
      { title: 'Paksunnokset ja palat', goal: 'Lisää outlineen muutama paksumpi kohta: lyhyt, hidas painallus merkittyihin kohtiin. Ne näyttävät irronneilta paloilta.',
        steps: ['Sama purkki, 8–10 cm', 'Lyhyt edestakainen liike, noin 3 cm', 'Älä pysähdy kokonaan: paikallaan pito valuu'],
        tips: ['Palat tekevät viivasta elävän. Muutama riittää, liika näyttää sotkulta.'],
        show: { dots: 'chunkPts' }, model: (Z, D) => chunkS(D.chunkPts, 1),
        checks: [{ type: 'dots', points: 'chunkPts', color: 1, r: 2, label: 'Paksunnokset' }, { type: 'drips', min: 0, max: 4 }] },
      { title: 'Terävöinti needlellä', goal: 'Vaihda needle-cap ja kulje reuna läheltä. Ohut viiva yhdistää pätkät ja terävöittää kulmat, mutta halkeamat jäävät näkyviin.',
        steps: ['Sama musta, needle-cap (E vaihtaa capin)', '3–5 cm etäisyys, nopea liike', 'Terävöitä erityisesti kulmat ja halkeamien päät'],
        tips: ['Needle roiskii, jos liikut hitaasti. Pidä vauhti tasaisena.'],
        show: { zones: [['outline', 1]] }, model: (Z) => traceS(Z.olc, 1, { cap: 'needle', dist: 4, speed: 34 }),
        checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.75, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Fill ehjänä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.3 }, { type: 'drips', max: 3 }] },
    ],
  };
}

function flameBgBuild(word, region) {
  const set = blockSet(word, { x: region.x + region.w * 0.1, y: region.y + region.h * 0.12, w: region.w * 0.8, h: region.h * 0.82 }, { t: 0.22, gap: 3 });
  const Z0 = letterZones(set), all = set.all, bb = bbOf(set), gap = set.ow * 0.9;
  const ring = (g, len, ph) => Sh.minus(Sh.union(Sh.grow(all, g), ...tongues(bb.x0 + 4, bb.x1 + 6, bb.y0 - g * 0.6, len, 9, ph)), Sh.grow(all, gap));
  const bgDark = ring(16, 22, 0), bgMid = ring(10, 13, 0.8), bgLight = Sh.minus(Sh.grow(all, 5), Sh.grow(all, gap));
  return {
    region, seed: 53, cans: [can('c106', 'superfat'), can('c147', 'nyfat'), can(BLACK, 'nyfat'), can('c140', 'astrofat'), can('c138', 'soft'), can('c137', 'soft'), can(WHITE, 'needle')],
    shapes: { ...Z0, bgDark, bgMid, bgLight, gBg: Sh.grow(Sh.union(all, bgDark), 4) },
    data: { dotPts: (Z) => pickPoints(Z.bgDark, 12), speckPts: (Z) => pickPoints(Z.bgMid, 9) },
    prep: (Z) => [...fillS(Z.fill, 0, { step: 2.6 }), ...fillS(Z.d3, 1, { cap: 'nyfat', dist: 15, speed: 28, step: 2.2 }), ...traceS(Z.olc, 2, outlineOpts(set.ow)), ...traceS(Z.d3c, 2, outlineOpts(set.ow))],
    phases: [
      { title: 'Tumma pohja liekeiksi', goal: 'Kirjaimet ovat valmiina. Maalaa niiden ympärille tumma vihreä pohja, joka nousee yläreunasta liekinkielinä.',
        steps: ['Tumma vihreä, astro fat 20–28 cm', 'Kierrä kirjaimet tasaisena kaistana, pieni rako outlineen', 'Liekinkielet ylöspäin: veto alhaalta kärkeä kohti ja nopeutta lisäten'],
        tips: ['Tumma ensin, vaaleat päälle: valo rakentuu kerroksina.', 'Älä osu kirjaimiin. Rako outlinen ympärillä erottaa piecen taustasta.'],
        show: { zones: [['bgDark', 3]] }, model: (Z) => fillS(Z.bgDark, 3, { cap: 'astrofat', step: 4, dist: 26, speed: 40 }),
        checks: [{ type: 'cover', zone: 'bgDark', color: 3, need: 0.8, w: 3, label: 'Tumma pohja' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gBg', base: 'bgDark', color: 3, tol: 0.25 }, { type: 'drips', max: 3 }] },
      { title: 'Keskisävy kerroksina', goal: 'Sumuta keskivihreää kauempaa pohjan keskiosaan. Jätä tumma reuna näkyviin, niin liekeille tulee syvyyttä.',
        steps: ['Keskivihreä, soft-cap 25–35 cm', 'Nopeat kevyet vedot, ei pysähdyksiä', 'Pienemmät kielet tumman kielten sisään'],
        tips: ['Sumuttaminen kauempaa tekee pehmeän liukuman ilman raitoja.'],
        show: { zones: [['bgMid', 4]] }, model: (Z) => hatch(Z.bgMid, 2.2).map((p) => st(4, p, { cap: 'soft', dist: 22, speed: 30, flow: 1 })),
        checks: [{ type: 'cover', zone: 'bgMid', color: [3, 4], need: 0.85, w: 1, label: 'Keskiosa' }, { type: 'cover', zone: 'bgMid', color: 4, need: 0.3, w: 2, label: 'Keskisävy' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'drips', max: 3 }] },
      { title: 'Vaalein lähelle kirjaimia', goal: 'Vaalein vihreä kapeana hohteena kirjainten ympärille. Valo näyttää tulevan piecen takaa.',
        steps: ['Vaalea vihreä, soft-cap 25–30 cm', 'Kierrä kirjainten ulkoreuna kerran', 'Pidä rako outlineen'],
        tips: ['Vaalein sävy keskelle ja kirjainten reunaan: se tuo piecen eteen.'],
        show: { zones: [['bgLight', 5]] }, model: (Z) => hatch(Z.bgLight, 2).map((p) => st(5, p, { cap: 'soft', dist: 20, speed: 28, flow: 1 })),
        checks: [{ type: 'cover', zone: 'bgLight', color: 5, need: 0.3, w: 2, label: 'Hohde' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'drips', max: 3 }] },
      { title: 'Pisteet ja pilkut', goal: 'Pienet valkoiset pisteet merkittyihin kohtiin ja muutama kaukaa sumutettu pilkkuryhmä. Ne näyttävät kipinöiltä.',
        steps: ['Valkoinen, needle-cap', 'Piste: hyvin lyhyt painallus läheltä (4–6 cm)', 'Pilkut: nopea veto 40–50 cm päästä, needle sylkee pieniä pisaroita'],
        tips: ['Oikeassa maalauksessa pisteitä tehdään myös napauttamalla purkin kärkeä toisella purkilla. Pelissä sama syntyy lyhyellä painalluksella.', 'Kipinöitä vain taustaan, ei kirjainten päälle.'],
        show: { dots: 'dotPts' }, model: (Z, D) => [...D.dotPts.map(([x, y]) => st(6, [[x - 0.3, y], [x + 0.3, y]], { cap: 'nyfat', dist: 6, speed: 5 })), ...D.speckPts.map(([x, y]) => st(6, [[x - 2, y], [x + 2, y + 1]], { cap: 'needle', dist: 45, speed: 30 }))],
        checks: [{ type: 'dots', points: 'dotPts', color: 6, r: 1.8, label: 'Pisteet' }, { type: 'clean', allow: 'gBg', color: 6, tol: 0.5 }, { type: 'drips', max: 3 }] },
    ],
  };
}

function freestyleBuild(word, region) {
  const set = bubbleSet(word, region, { slant: 0.14 });
  const Z0 = letterZones(set);
  return {
    region, seed: 54, cans: [can('c142', 'superfat'), can(BLACK, 'nyfat'), can(WHITE, 'skinny')], shapes: Z0,
    data: { starPts: (Z) => pickPoints(Z.hl, 2) },
    phases: [
      { ...P.fill(0), title: 'Fill suoraan', goal: 'Freestyle tarkoittaa maalaamista ilman luonnosta. Muodosta kirjaimet suoraan fillillä: katso mallia, mutta älä hae täydellistä reunaa.',
        steps: ['Lime super fat, 15–25 cm', 'Hahmottele ensin jokaisen kirjaimen runko yhdellä vedolla', 'Täytä sitten vaakavedoin alhaalta ylös'],
        tips: ['Reunat saavat elää: outline siistii ne.', 'Pidä kirjainten koko ja väli samana koko sanassa.'],
        checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.85, w: 3, label: 'Fill' }, { type: 'clean', allow: 'gOuter', base: 'fill', color: 0, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { ...P.outline(1, set.ow, { fillColors: [0] }), goal: 'Outline vapaalla kädellä fillin reunaa pitkin. Freestylessä outline päättää lopullisen muodon.' },
      P.highlight(2, 2),
    ],
  };
}

function shardBuild(word, region) {
  const set = blockSet(word, region, { t: 0.27, gap: 2.8 });
  const Z0 = letterZones(set), bb = bbOf(set);
  const w = 30, slope = 22, xs = [];
  for (let x = bb.x0 - slope - w; x < bb.x1 + w; x += w) xs.push(x);
  const band = (x) => Sh.poly([[x, bb.y0 - 4], [x + w, bb.y0 - 4], [x + w + slope, bb.y1 + 4], [x + slope, bb.y1 + 4]]);
  const A = Sh.union(...xs.filter((_, i) => i % 2 === 0).map(band)), B = Sh.union(...xs.filter((_, i) => i % 2 === 1).map(band));
  const tapeLines = xs.map((x) => [[x, bb.y0 - 6], [x + slope * (bb.y1 - bb.y0 + 12) / (bb.y1 - bb.y0 + 8), bb.y1 + 6]]);
  const tape = Sh.stroke(tapeLines, 2.4, 'butt');
  const fA = Sh.minus(interS(set.fill, A), tape), fB = Sh.minus(interS(set.fill, B), tape);
  const yA = bb.y0 + (bb.y1 - bb.y0) * 0.45, yB = bb.y0 + (bb.y1 - bb.y0) * 0.55;
  const parts = (f) => ({ hi: Sh.minus(f, Sh.rect(0, yB, 400, 200)), lo: Sh.minus(f, Sh.rect(0, 0, 400, yA)), mid: Sh.minus(f, Sh.union(Sh.rect(0, 0, 400, bb.y0 + (bb.y1 - bb.y0) * 0.3), Sh.rect(0, bb.y0 + (bb.y1 - bb.y0) * 0.7, 400, 200))) });
  const pa = parts(fA), pb = parts(fB);
  const fadeM = (Z, k, t, u) => [...fillS(Z[k + 'hi'], t, { cap: 'nyfat', step: 2.2, dist: 16, speed: 30, fromTop: true }), ...fillS(Z[k + 'lo'], u, { cap: 'nyfat', step: 2.2, dist: 16, speed: 30 }), ...blend(Z[k + 'mid'], t, u)];
  return {
    region, seed: 55, cans: [can('c113', 'nyfat'), can('c118', 'nyfat'), can('c102', 'nyfat'), can('c129', 'nyfat'), can(BLACK, 'nyfat'), can('g6', 'skinny')],
    shapes: { ...Z0, fA, fB, Ahi: pa.hi, Alo: pa.lo, Amid: pa.mid, Bhi: pb.hi, Blo: pb.lo, Bmid: pb.mid, tapeZ: tape },
    phases: [
      P.sketch(5),
      { title: 'Teippi ja ensimmäiset sirpaleet', goal: 'Teippaa vinot sirpalerajat merkittyjä viivoja pitkin. Täytä sitten joka toinen sirpale häivytyksellä: vaaleanpunainen ylhäällä, violetti alhaalla.',
        steps: ['T = teippi: vedä teippi jokaista vinoa viivaa pitkin kirjainten yli', 'Purkki 1 ylös, purkki 2 alas, NY Fat 15 cm', 'Liuku keskelle soft-capilla kauempaa', 'Älä irrota teippiä vielä'],
        tips: ['Teippi pitää rajan terävänä, vaikka suihku menee sen yli.', 'Sirpale = yksi kaista. Joka toinen kaista nyt, loput seuraavaksi.'],
        show: { zones: [['fA', 0]], lines: [{ polys: tapeLines, can: null, label: 'teippi' }] },
        model: (Z) => [{ mask: tape }, ...fadeM(Z, 'A', 0, 1)],
        checks: [{ type: 'cover', zone: 'fA', color: [0, 1], need: 0.85, w: 3, label: 'Sirpaleet A' }, { type: 'fade', zone: 'fA', top: 0, bottom: 1, w: 2 }, { type: 'clean', allow: 'gOuter', base: 'fA', color: [0, 1], tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Toiset sirpaleet ja irrotus', goal: 'Täytä loput sirpaleet toisella häivytyksellä: keltainen ylhäällä, turkoosi alhaalla. Irrota lopuksi teippi (P): rajoihin jää terävät seinänväriset raot.',
        steps: ['Purkki 3 ylös, purkki 4 alas', 'Pidä edelliset sirpaleet puhtaina: vedot rajasta poispäin', 'P irrottaa teipin'],
        tips: ['Keltainen ja turkoosi sekoittuvat liukumassa raikkaaksi vihreäksi.', 'Irrota teippi, kun maali on vielä vähän märkää.'],
        show: { zones: [['fB', 2]] }, model: (Z) => [{ mask: tape }, ...fadeM(Z, 'B', 2, 3), { unmask: true }],
        checks: [{ type: 'peeled' }, { type: 'cover', zone: 'fB', color: [2, 3], need: 0.85, w: 3, label: 'Sirpaleet B' }, { type: 'fade', zone: 'fB', top: 2, bottom: 3, w: 2 }, { type: 'cover', zone: 'fA', color: [0, 1], need: 0.7, label: 'Ensimmäiset ehjinä' }, { type: 'drips', max: 2 }] },
      { ...P.outline(4, set.ow, { fillColors: [0, 1, 2, 3], need: 0.8 }), goal: 'Yksi musta outline kokoaa sirpaleet takaisin kirjaimiksi.' },
    ],
  };
}

function shadowLetterBuild(word, region) {
  const set = blockSet(word, region, { t: 0.24, gap: 3.2 });
  const Z0 = letterZones(set), all = set.all, h = set.h;
  const d3top = interS(set.d3, Sh.minus(set.d3, Sh.move(set.d3, 0, 3.2)));
  const drop = Sh.minus(Sh.move(all, h * 0.12, h * 0.1), all);
  const noLetter = Sh.minus(Sh.grow(all, 2.5), Sh.grow(set.fill, -1));
  return {
    region, seed: 56, cans: [can('c123', 'nyfat'), can('c121', 'nyfat'), can('g3', 'superfat'), can(BLACK, 'skinny'), can('g6', 'skinny')],
    shapes: { ...Z0, d3top, drop, noLetter, gDrop: Sh.grow(Sh.union(all, drop), 3), dropNL: Sh.minus(Sh.grow(Sh.union(all, drop), 3), Sh.grow(set.fill, -1)), d3rim: interS(Sh.minus(Sh.grow(all, 0.8), Sh.grow(all, -0.4)), Sh.grow(set.d3, 1.5)), allc: all, d3g: Sh.grow(set.d3, 1.5), gD3: Sh.grow(all, 3) },
    phases: [
      { ...P.sketch(4), goal: 'Luonnostele kirjainten rajat hyvin kevyesti. Tässä tyylissä kirjainta ei maalata: se jää seinän väriseksi ja näkyy vain varjojen avulla.' },
      { title: '3D-sivut', goal: 'Täytä 3D-palikka kirjainten oikealle alapuolelle. Kirjainten sisälle ei tule maalia.',
        steps: ['Tumma indigo, NY Fat 12–15 cm', 'Kulmista lähtevät särmät samaan suuntaan', 'Pysähdy kirjaimen reunaan: siitä tulee kirjaimen ääriviiva'],
        tips: ['Kirjain syntyy siitä, mitä jätät maalaamatta.', 'Terävä raja kirjaimen ja 3D:n välissä on koko tyylin ydin.'],
        show: { zones: [['d3', 0]] }, model: (Z) => fillS(Z.d3, 0, { cap: 'nyfat', dist: 14, speed: 28, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'd3', color: 0, need: 0.85, w: 3, label: '3D' }, { type: 'clean', allow: 'noLetter', base: 'd3', tol: 0.2, w: 2 }, { type: 'drips', max: 2 }] },
      { title: 'Valoreuna', goal: 'Vaaleampi indigo 3D-sivujen yläreunoihin. Valo tulee vasemmalta ylhäältä.',
        steps: ['Vaalea indigo, NY Fat 10–12 cm', 'Ohut kaista jokaisen 3D-sivun yläreunaan'], tips: ['Kaksi sävyä tekee 3D:stä kappaleen, yksi sävy jää litteäksi.'],
        show: { zones: [['d3top', 1]] }, model: (Z) => fillS(Z.d3top, 1, { cap: 'nyfat', dist: 11, speed: 30, step: 1.6 }),
        checks: [{ type: 'cover', zone: 'd3top', color: 1, need: 0.5, w: 3, label: 'Valoreuna' }, { type: 'cover', zone: 'd3', color: [0, 1], need: 0.85, label: '3D ehjä' }, { type: 'clean', allow: 'noLetter', base: 'd3top', color: 1, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Pudotusvarjo dustingilla', goal: 'Harmaa pudotusvarjo kauempaa ja nopeasti, jolloin se jää läpikuultavaksi. Kirjaimet irtoavat seinästä.',
        steps: ['Betoninharmaa super fat, 30–35 cm', 'Nopeat vedot, ei toista kerrosta', 'Varjo kulkee 3D:n kanssa samaan suuntaan'],
        tips: ['Dusting = kevyt läpikuultava kerros. Liian lähellä varjosta tulee raskas.'],
        show: { zones: [['drop', 2]] }, model: (Z) => fillS(Z.drop, 2, { cap: 'nyfat', step: 2.2, dist: 20, speed: 42, flow: 0.75 }),
        checks: [{ type: 'cover', zone: 'drop', color: 2, need: 0.45, w: 3, label: 'Varjo' }, { type: 'clean', allow: 'gDrop', base: 'drop', color: 2, tol: 0.3 }, { type: 'clean', allow: 'dropNL', base: 'd3', tol: 0.3, w: 2 }, { type: 'drips', max: 2 }] },
      { title: 'Ohut reunaviiva', goal: 'Musta ohut viiva 3D:n ulkoreunaan. Kirjaimen puoleinen reuna jää ilman viivaa.',
        steps: ['Musta skinny, 6–8 cm', 'Seuraa 3D-palikan ulkoreunaa'], tips: ['Viiva vain 3D:n ympäri, ei kirjainten ympäri: muuten tyyli muuttuu tavalliseksi blockiksi.'],
        show: { zones: [['d3rim', 3]] }, model: (Z) => runsIn(Z.allc, Z.d3g).map((p) => st(3, p, { cap: 'skinny', dist: 8, speed: 24 })),
        checks: [{ type: 'cover', zone: 'd3rim', color: 3, need: 0.35, w: 2, label: 'Reunaviiva' }, { type: 'clean', allow: 'gD3', base: 'd3rim', color: 3, tol: 0.4 }, { type: 'drips', max: 2 }] },
    ],
  };
}

function frostBuild(word, region) {
  const set = blockSet(word, { x: region.x + region.w * 0.06, y: region.y + region.h * 0.14, w: region.w * 0.84, h: region.h * 0.74 }, { t: 0.24, gap: 3 });
  const Z0 = { ...letterZones(set), ...fadeZones(set) }, all = set.all, bb = bbOf(set), gap = set.ow * 0.9;
  const spikes = (y, dir) => { const out = []; for (let x = bb.x0; x <= bb.x1 + 10; x += 11) { const L = 9 + 9 * Math.abs(Math.sin(x * 0.53)); out.push(Sh.poly([[x - 5, y], [x + 5, y], [x + Math.sin(x) * 2, y + dir * L]])); } return out; };
  const iceOuter = Sh.union(Sh.grow(all, 12), ...spikes(bb.y0 - 6, -1), ...spikes(bb.y1 + set.h * 0.1 + 6, 1));
  const ice = Sh.minus(iceOuter, Sh.grow(all, gap)), glow = Sh.minus(Sh.grow(all, 5), Sh.grow(all, gap));
  const frost = Sh.minus(Sh.grow(set.outer, 2.5), Sh.move(Sh.grow(set.outer, 2.5), 0, 3.5));
  return {
    region, seed: 57, cans: [can('c125', 'superfat'), can('c127', 'superfat'), can('c129', 'superfat'), can(WHITE, 'soft'), can('c128', 'nyfat'), can('c124', 'nyfat'), can('g6', 'skinny')],
    shapes: { ...Z0, outer: set.outer, ice, glow, gIce: Sh.grow(iceOuter, 4), frost, gFrost: Sh.grow(set.outer, 6) },
    data: { starPts: (Z) => pickPoints(Z.hl, 4) },
    phases: [
      P.sketch(6),
      P.fade(0, 1, { goal: 'Kylmä häivytys: vaalea sininen ylös, tumma sininen alas ja pehmeä liuku keskelle.' }),
      { title: 'Jäätausta', goal: 'Vaalea turkoosi tausta kirjainten ympärille. Ylä- ja alareunaan piikit kuin jääpuikot ja kuura.',
        steps: ['Vaalea turkoosi super fat, 20–25 cm', 'Kierrä kirjaimet, pieni rako outlineen', 'Piikit: veto tyvestä kärkeen ja nopeus kasvaa loppua kohti'],
        tips: ['Kylmä vaalea tausta saa sinisen piecen näyttämään jäältä.', 'Jääpuikot alaspäin, kuurapiikit ylöspäin.'],
        show: { zones: [['ice', 2]] }, model: (Z) => fillS(Z.ice, 2, { dist: 24, speed: 42 }),
        checks: [{ type: 'cover', zone: 'ice', color: 2, need: 0.8, w: 3, label: 'Jäätausta' }, { type: 'cover', zone: 'fillCore', color: [0, 1], need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gIce', base: 'ice', color: 2, tol: 0.25 }, { type: 'drips', max: 3 }] },
      { title: 'Huurrehohde', goal: 'Valkoinen kapea hohde kirjainten ympärille soft-capilla kauempaa. Tausta näyttää hohtavan jäältä.',
        steps: ['Valkoinen soft-cap, 25–30 cm', 'Yksi kierros kirjainten ympäri, nopea liike'], tips: ['Valkoinen vain hohteeksi: liika valkoinen tekee taustasta sameaa.'],
        show: { zones: [['glow', 3]] }, model: (Z) => hatch(Z.glow, 2).map((p) => st(3, p, { cap: 'soft', dist: 20, speed: 28, flow: 1 })),
        checks: [{ type: 'cover', zone: 'glow', color: 3, need: 0.3, w: 2, label: 'Hohde' }, { type: 'cover', zone: 'fillCore', color: [0, 1], need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'drips', max: 2 }] },
      P.d3(4, { fillColors: [0, 1] }),
      { title: 'Halkeileva outline', goal: 'Tumma indigo outline lyhyinä vetoina ja pienin raoin, kuin halkeillut jää. Sama viiva myös 3D:n ulkoreunaan.',
        steps: ['Tumma indigo NY Fat, 10–14 cm', '6–20 cm pätkiä, pienet raot väliin', 'Kulmat tarkasti'], tips: ['Halkeamat vain siellä täällä: liian monta rakoa hajottaa kirjaimen.'],
        show: { zones: [['outline', 5], ['d3line', 5]] }, model: (Z) => [...crackS(Z.olc, 5, 21, { min: 8, max: 20, gap: 1.6, dist: 12 }), ...traceS(Z.d3c, 5, outlineOpts(set.ow))],
        checks: [{ type: 'cover', zone: 'outline', color: 5, need: 0.65, w: 3, label: 'Outline' }, { type: 'cover', zone: 'd3line', color: 5, need: 0.75, w: 2, label: '3D:n reuna' }, { type: 'cover', zone: 'fillCore', color: [0, 1], need: 0.85, label: 'Fill ehjänä' }, { type: 'clean', allow: 'gAll2', base: 'outline', color: 5, tol: 0.3 }, { type: 'drips', max: 3 }] },
      { title: 'Huurrereuna kallistuksella', goal: 'Valkoinen kuura kirjainten yläreunoihin. Kallista purkkia niin, että sumu leviää ylöspäin ja reuna jää kirjaimen puolelle terävänä.',
        steps: ['Valkoinen, NY Fat 15 cm (Q/E vaihtaa capin)', 'Kallistus noin 45°, sumu ylöspäin (A + hiiri)', 'Kulje jokaisen kirjaimen yläreuna'],
        tips: ['Kallistus tekee yhdestä vedosta sekä terävän että pehmeän reunan, kuten Purkin kallistus -tunnissa.'],
        show: { zones: [['frost', 3]] }, model: (Z) => topRuns(Z.outer, Z.gOuter).map((p) => st(3, p, { cap: 'nyfat', dist: 13, speed: 15, tilt: 45, tdir: -90 })),
        checks: [{ type: 'cover', zone: 'frost', color: 3, need: 0.25, w: 3, label: 'Huurre' }, { type: 'cover', zone: 'fillCore', color: [0, 1], need: 0.8, label: 'Fill ehjänä' }, { type: 'clean', allow: 'gFrost', color: 3, tol: 0.6 }, { type: 'drips', max: 2 }] },
      { ...P.highlight(3, 4), checks: [{ type: 'cover', zone: 'hl', color: 3, need: 0.12, w: 2, label: 'Valoviivat' }, { type: 'dots', points: 'starPts', color: 3, r: 1.6, label: 'Tähtikiillot' }, { type: 'drips', max: 1 }], goal: 'Ohuet valkoiset valoviivat kirjainten yläkaariin ja muutama tähtikiilto, kuin jään välke.' },
    ],
  };
}

export const STYLES = [
  { id: 's-rosoinen', track: 'style', title: 'Rosoinen outline', short: 'Oma nimi suorin kirjaimin, halkeillut outline.', build: (ctx) => crustyBuild(ctx.word, box(280, 130)) },
  { id: 's-freestyle', track: 'style', title: 'Freestyle', short: 'Oma nimi kuplakirjaimin ilman luonnosta.', build: (ctx) => freestyleBuild(ctx.word, box(290, 130)) },
  { id: 's-varjo', track: 'style', title: 'Varjokirjaimet', short: 'Oma nimi pelkkinä 3D-sivuina ja varjona.', build: (ctx) => shadowLetterBuild(ctx.word, box(310, 130)) },
  { id: 's-sirpale', track: 'style', title: 'Sirpale', short: 'Oma nimi teipattuina sirpaleina.', build: (ctx) => shardBuild(ctx.word, box(310, 135)) },
  { id: 's-liekki', track: 'style', title: 'Liekkitausta', short: 'Oma nimi liekkitaustan ja kipinöiden kanssa.', build: (ctx) => flameBgBuild(ctx.word, box(310, 165)) },
  { id: 's-routa', track: 'style', title: 'Routa', short: 'Oma nimi jäisenä piecenä.', build: (ctx) => frostBuild(ctx.word, box(330, 170)) },
  { id: 's-tagi', track: 'style', title: 'Tagi', short: 'Oma tagi: ensin tarkasti, sitten nopeasti.', build: (ctx) => tagBuild(ctx.word, box(260, 120)) },
  { id: 's-hollow', track: 'style', title: 'Hollow', short: 'Oma nimi pelkkänä outlinena.', build: (ctx) => hollowBuild(ctx.word, box(260, 120)) },
  { id: 's-throw', track: 'style', title: 'Throw-up', short: 'Kuplakirjaimet, fill, outline, varjo ja highlight.', build: (ctx) => throwBuild(ctx.word, box(270, 125)) },
  { id: 's-silver', track: 'style', title: 'Silver', short: 'Kromifillinen throw-up mustalla outlinella.', build: (ctx) => throwBuild(ctx.word, box(270, 125), { fill: 'm0', fillLine: 'chrome' }) },
  { id: 's-block', track: 'style', title: 'Blockbuster', short: 'Suorat isot kirjaimet ja 3D.', build: (ctx) => blockBuild(ctx.word, box(280, 130), { simple: true }) },
  { id: 's-blockc', track: 'style', title: 'Värikäs block', short: 'Suorat kirjaimet, värikäs 3D ja highlightit.', build: (ctx) => blockBuild(ctx.word, box(280, 130), {}) },
  { id: 's-hollowl', track: 'style', title: 'Hollow luonnoksella', short: 'Luonnos ja musta outline omalla nimellä.', build: (ctx) => { const region = box(260, 120), set = bubbleSet(ctx.word, region); return { region, cans: [can('c105', 'skinny'), can(BLACK, 'nyfat')], shapes: letterZones(set), phases: [P.sketch(0), { ...P.outline(1, set.ow), checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.85, w: 3 }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.25 }, { type: 'drips', max: 2 }] }] }; } },
  { id: 's-piece', track: 'style', title: 'Straight letter piece', short: 'Häivytys, tausta, 3D, highlight ja second outline.', build: (ctx) => blockBuild(ctx.word, box(310, 145), { fade: true, clouds: true, second: true }) },
  { id: 's-throw2l', track: 'style', title: 'Kahden kirjaimen throw-up', short: 'Tagin kaksi ensimmäistä kirjainta: mahtuu pieneen tilaan.', build: (ctx) => throwBuild(ctx.word.slice(0, 2), box(220, 120)) },
  { id: 's-calli', track: 'style', title: 'Calligraffiti', short: 'Oma nimi calligraphy-capilla 45° kulmassa.', build: (ctx) => calliBuild(ctx.word, box(260, 120)) },
  { id: 's-picho', track: 'style', title: 'Pichação', short: 'Korkeat, ohuet ja kulmikkaat kirjaimet.', build: (ctx) => pichoBuild(ctx.word, box(240, 120)) },
  { id: 's-dub', track: 'style', title: 'Dub', short: 'Straight letter hopealla ja mustalla.', build: (ctx) => blockBuild(ctx.word, box(280, 130), { dub: true, t: 0.16, slant: 0.12, gap: 3.2 }) },
  { id: 's-full', track: 'style', title: 'Full colour piece', short: 'Pohjustus, häivytys, tausta, 3D ja second outline.', build: (ctx) => blockBuild(ctx.word, box(310, 145), { fade: true, clouds: true, second: true, prime: true }) },
  { id: 's-anti', track: 'style', title: 'Anti-style', short: 'Säännöt rikki tarkoituksella. Arvio on väljä.', build: (ctx) => antiBuild(ctx.word, box(260, 125)) },
  { id: 's-wildfull', track: 'style', title: 'Wildstyle', short: 'Nuolet, piikit, 3D ja kipinät omaan nimeen.', build: (ctx) => wildBuild(ctx.word, box(300, 145), { full: true }) },
  { id: 's-roller', track: 'style', title: 'Roller graffiti', short: 'Oma nimi telalla ja emulsiolla, outline siveltimellä.', build: (ctx) => rollerBuild(ctx.word, box(370, 170), { roller: 'r18', fill: 'c110' }) },
  { id: 's-fatcap', track: 'style', title: 'Fat cap -tagi', short: 'Oma tagi paksulla capilla, valumat, kruunu ja pisteet.', build: (ctx) => fatTagBuild(ctx.word, box(300, 150)) },
  { id: 's-raw', track: 'style', title: 'RAW', short: 'Karhea, nopea ja piikikäs: roiskeet ja valumat kuuluvat tyyliin.', build: (ctx) => rawBuild(ctx.word, box(290, 140)) },
  { id: 's-kuplat', track: 'style', title: 'Päällekkäiset kuplat', short: 'Oma nimi pulleina limittäisinä kuplina, valumat ja alleviivaus.', build: (ctx) => overlapBuild(ctx.word, box(290, 140)) },
  { id: 's-3d-persp', track: 'style', title: 'Perspektiivi-3D', short: 'Oma nimi block-kirjaimin, 3D kohti katoamispistettä.', build: (ctx) => d3PerspBuild(ctx.word, box(300, 140)) },
  { id: 's-3d-valo', track: 'style', title: 'Kolmisävyinen 3D', short: 'Valaistu etupinta, sävytetyt sivut ja pohjat, highlightit.', build: (ctx) => d3LightBuild(ctx.word, box(300, 130)) },
  { id: 's-3d-tyyli', track: 'style', title: '3D-tyyli', short: 'Ei outlinea: kirjaimet syntyvät pelkistä valaistuista pinnoista.', build: (ctx) => d3StyleBuild(ctx.word, box(300, 130)) },
  { id: 's-muraali', track: 'style', title: 'Muraali vesitornissa', short: 'Festivaalin vesitornin kylkeen hahmo: tela, spray ja sivellin.', build: () => muralBuild(box(320, 175), { wall: 'tower', sky: 'c126', ground: 'c139', body: 'c102', shade: 'c107', seed: 21 }) },
  { id: 's-rollerblock', track: 'style', title: 'Blockbuster telalla', short: 'Kapealla telalla suorat kirjaimet ja siveltimellä outline.', build: (ctx) => rollerBuild(ctx.word, box(330, 150), { roller: 'r10', fill: 'c126', wall: 'buff' }) },
  { id: 's-ikoni-hymy', track: 'style', title: 'Ikoni: valuva hymy', short: 'Keltainen hymynaama ja tahalliset valumat.', build: () => smileyBuild(box(170, 150)) },
  { id: 's-ikoni-kruunu', track: 'style', title: 'Ikoni: kruunu', short: 'Kolmipiikkinen kruunu, varjokaista ja jalokivet.', build: () => crownBuild(box(170, 140)) },
  { id: 's-ikoni-tahti', track: 'style', title: 'Ikoni: liekkitähti', short: 'Tähti ja flare-liekit sen takana.', build: () => flameStarBuild(box(190, 140)) },
  { id: 's-ikoni-sydan', track: 'style', title: 'Ikoni: sydän', short: 'Punainen sydän, valumat ja kiilto.', build: () => heartBuild(box(170, 150)) },
  { id: 's-fade', track: 'style', title: 'Häivytetty fill', short: 'Oma nimi suorin kirjaimin, kaksivärinen häivytys ja outline.', build: (ctx) => fadeFillBuild(ctx.word, box(310, 140), { top: 'c142', bottom: 'c127', seed: 43 }) },
  { id: 's-wild', track: 'style', title: 'Semi-wild', short: 'Kallistetut kirjaimet ja nuolet.', build: (ctx) => wildBuild(ctx.word, box(290, 140)) },
];
// learning order: each lesson builds on the ones before it
const ORDER_PATH = ['t-pysty', 't-vaaka', 't-ympyra', 't-skaari', 't-fill', 't-pisteet', 't-valuma', 't-flare', 't-kflare', 't-kallistus', 't-kirjain', 'p1-ravistus', 'p1-etaisyys', 'p1-nopeus', 'p1-capit', 'p1-saato', 'p1-vaaka', 'p1-pysty', 'p1-kaaret', 'p1-tahtays', 'p1-kallistus', 'p1-tayttö', 'p1-valumat', 'p1-hayvytys', 'p1-teippi', 'p1-pahvi', 'p2-anatomia', 'p2-kallistus', 'p2-tagi', 'p2-flare', 'p2-kflare', 'p2-aakkoset', 'p2-fatcap', 'p2-hollow-luonnos', 'p2-hollow', 'p2-dusting', 'p2-throwup', 'p2-throw2', 'p2-cutback', 'p2-kuplat', 'p2-freestyle', 'p2-calli', 'p3-block', 'p3-dub', 'p3-rosoinen', 'p3-sapluuna', 'p3-3d-pudotus', 'p3-3d-palikka', 'p3-block-color', 'p3-3d-persp', 'p3-3d-valo', 'p3-3d-tyyli', 'p3-varjokirjaimet', 'p3-fade', 'p3-sirpale', 'p3-piece', 'p3-liekkitausta', 'p3-routa', 'p3-fullcolor', 'p4-kromi', 'p4-candy', 'p4-neon', 'p4-roiske', 'p4-rullalauta', 'p4-wild', 'p4-wildfull', 'p5-tela-pohja', 'p5-roller', 'p5-sivellin', 'p5-muraali'];
const ORDER_STYLE = ['s-tagi', 's-fatcap', 's-raw', 's-calli', 's-picho', 's-hollowl', 's-hollow', 's-throw', 's-freestyle', 's-throw2l', 's-silver', 's-kuplat', 's-ikoni-hymy', 's-ikoni-sydan', 's-ikoni-kruunu', 's-ikoni-tahti', 's-block', 's-blockc', 's-dub', 's-fade', 's-3d-persp', 's-3d-valo', 's-3d-tyyli', 's-varjo', 's-rosoinen', 's-sirpale', 's-piece', 's-liekki', 's-routa', 's-full', 's-wild', 's-wildfull', 's-anti', 's-roller', 's-rollerblock', 's-muraali'];
// ---- lesson packs (js/lessons/packs/) ----
// Helpers for pack builders: only read inside build(), never at a pack's top level.
export const K = { box, can, tool, st, fillS, traceS, outlineOpts, starS, H, wetS, extendEnds, chunk, brushTrace, rollRect, bubbleSet, blockSet, arrowsFor, P, blend, letterZones, fadeZones, BLACK,
  Sh, hatch, contours, pickPoints, fitWord, layoutWord, cleanWord, newLayer, fillPolygon, ellipsePts, addBridges, GRID, dripS, dotS, circlePts, drill,
  d3Base, cornerLines, flameCurve, flamePoly, stadiumPts, heartPts, starPolyPts, iconBase, dripPhase, iconOutline, canStencil, rectR, interS, seeded, brokenPath, crackS, runsIn, chunkS, topRuns, tongues, bbOf,
  tagBuild, hollowBuild, throwBuild, blockBuild, wildBuild, fadeFillBuild, calliBuild, rollerBuild, brushBuild, muralBuild, stencilBuild, fatTagBuild, d3PerspBuild, d3LightBuild, crustyBuild, flameBgBuild, shadowLetterBuild, frostBuild, shardBuild };
const STYLE_GROUP_EXTRA = [];
for (const pk of PACKS) {
  for (const l of pk.lessons || []) LESSONS.push(l);
  for (const l of pk.styles || []) STYLES.push(l);
  const ins = (order, after) => { for (const [id, ids] of Object.entries(after || {})) { const i = order.indexOf(id); if (i < 0) order.push(...ids); else order.splice(i + 1, 0, ...ids); } };
  ins(ORDER_PATH, pk.after); ins(ORDER_STYLE, pk.styleAfter);
  for (const g of pk.styleGroups || []) if (!STYLE_GROUP_EXTRA.includes(g)) STYLE_GROUP_EXTRA.push(g);
}
const byOrder = (o) => (a, b) => (o.indexOf(a.id) + 1 || 999) - (o.indexOf(b.id) + 1 || 999);
LESSONS.sort(byOrder(ORDER_PATH));
STYLES.sort(byOrder(ORDER_STYLE));
// sub-groups shown as headings and filter chips in the lesson list
export const STYLE_GROUPS = ['Tagit ja käsiala', 'Hollow ja throw-up', 'Ikonit', 'Block ja 3D', 'Piecet ja wildstyle', 'Tela, sivellin ja muraali', ...STYLE_GROUP_EXTRA];
const GROUP_OF = {'p1-saato': 'Purkin hallinta', 'p2-freestyle': 'Hollow ja throw-up', 'p3-rosoinen': 'Suorat kirjaimet', 'p3-varjokirjaimet': '3D-sarja', 'p3-sirpale': 'Piecet', 'p3-liekkitausta': 'Piecet', 'p3-routa': 'Piecet', 's-freestyle': 'Hollow ja throw-up', 's-varjo': 'Block ja 3D', 's-rosoinen': 'Block ja 3D', 's-sirpale': 'Piecet ja wildstyle', 's-liekki': 'Piecet ja wildstyle', 's-routa': 'Piecet ja wildstyle', 't-pysty': 'Toistot', 't-vaaka': 'Toistot', 't-ympyra': 'Toistot', 't-skaari': 'Toistot', 't-fill': 'Toistot', 't-pisteet': 'Toistot', 't-valuma': 'Toistot', 't-flare': 'Toistot', 't-kflare': 'Toistot', 't-kallistus': 'Toistot', 'p1-capit': 'Purkin hallinta', 'p1-kallistus': 'Viivat ja tähtäys', 't-kirjain': 'Toistot', 'p1-ravistus': 'Purkin hallinta', 'p1-etaisyys': 'Purkin hallinta', 'p1-nopeus': 'Purkin hallinta', 'p1-vaaka': 'Viivat ja tähtäys', 'p1-pysty': 'Viivat ja tähtäys', 'p1-kaaret': 'Viivat ja tähtäys', 'p1-tahtays': 'Viivat ja tähtäys', 'p1-tayttö': 'Täyttö ja häivytys', 'p1-valumat': 'Täyttö ja häivytys', 'p1-hayvytys': 'Täyttö ja häivytys', 'p1-teippi': 'Maskit', 'p1-pahvi': 'Maskit', 'p2-anatomia': 'Kirjaimet ja tagi', 'p2-kallistus': 'Kirjaimet ja tagi', 'p2-tagi': 'Kirjaimet ja tagi', 'p2-flare': 'Kirjaimet ja tagi', 'p2-kflare': 'Kirjaimet ja tagi', 'p2-aakkoset': 'Kirjaimet ja tagi', 'p2-fatcap': 'Kirjaimet ja tagi', 'p2-hollow-luonnos': 'Hollow ja throw-up', 'p2-hollow': 'Hollow ja throw-up', 'p2-dusting': 'Hollow ja throw-up', 'p2-throwup': 'Hollow ja throw-up', 'p2-throw2': 'Hollow ja throw-up', 'p2-cutback': 'Hollow ja throw-up', 'p2-kuplat': 'Hollow ja throw-up', 'p2-calli': 'Kalligrafia', 'p3-block': 'Suorat kirjaimet', 'p3-dub': 'Suorat kirjaimet', 'p3-sapluuna': 'Suorat kirjaimet', 'p3-3d-pudotus': '3D-sarja', 'p3-3d-palikka': '3D-sarja', 'p3-block-color': '3D-sarja', 'p3-3d-persp': '3D-sarja', 'p3-3d-valo': '3D-sarja', 'p3-3d-tyyli': '3D-sarja', 'p3-fade': 'Piecet', 'p3-piece': 'Piecet', 'p3-fullcolor': 'Piecet', 'p4-kromi': 'Erikoismaalit', 'p4-candy': 'Erikoismaalit', 'p4-neon': 'Erikoismaalit', 'p4-roiske': 'Erikoismaalit', 'p4-rullalauta': 'Esineet ja liekit', 'p4-wild': 'Wildstyle', 'p4-wildfull': 'Wildstyle', 'p5-tela-pohja': 'Tela ja sivellin', 'p5-roller': 'Tela ja sivellin', 'p5-sivellin': 'Tela ja sivellin', 'p5-muraali': 'Tela ja sivellin', 's-tagi': 'Tagit ja käsiala', 's-fatcap': 'Tagit ja käsiala', 's-raw': 'Tagit ja käsiala', 's-calli': 'Tagit ja käsiala', 's-picho': 'Tagit ja käsiala', 's-hollowl': 'Hollow ja throw-up', 's-hollow': 'Hollow ja throw-up', 's-throw': 'Hollow ja throw-up', 's-throw2l': 'Hollow ja throw-up', 's-silver': 'Hollow ja throw-up', 's-kuplat': 'Hollow ja throw-up', 's-ikoni-hymy': 'Ikonit', 's-ikoni-sydan': 'Ikonit', 's-ikoni-kruunu': 'Ikonit', 's-ikoni-tahti': 'Ikonit', 's-block': 'Block ja 3D', 's-blockc': 'Block ja 3D', 's-dub': 'Block ja 3D', 's-fade': 'Block ja 3D', 's-3d-persp': 'Block ja 3D', 's-3d-valo': 'Block ja 3D', 's-3d-tyyli': 'Block ja 3D', 's-piece': 'Piecet ja wildstyle', 's-full': 'Piecet ja wildstyle', 's-wild': 'Piecet ja wildstyle', 's-wildfull': 'Piecet ja wildstyle', 's-anti': 'Piecet ja wildstyle', 's-roller': 'Tela, sivellin ja muraali', 's-rollerblock': 'Tela, sivellin ja muraali', 's-muraali': 'Tela, sivellin ja muraali'};
for (const pk of PACKS) Object.assign(GROUP_OF, pk.groups || {});
for (const l of [...LESSONS, ...STYLES]) l.group = GROUP_OF[l.id] || 'Muut';
export const ALL = [...LESSONS, ...STYLES];
export const BY_ID = Object.fromEntries(ALL.map((l) => [l.id, l]));
export const styleWord = (writer) => { const w = cleanWord(writer, 6); return w.length >= 2 ? w : 'SPRAY'; };
export { layoutWord };
