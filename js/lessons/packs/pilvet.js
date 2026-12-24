// Lesson pack 'pilvet': clouds with a hand-held torn card (Shift+C = 'Revitty reuna').
// Helpers come from K at build time. The torn edge is the same one the card tool draws.
import { K } from '../catalog.js';
import { tornCardPts, tornAmp } from '../../tools/masks.js';

// A torn card above each cloud: its torn bottom edge is the cloud's bumpy top.
// c: { x, y (card centre), w, h, seed, d (cloud depth below the edge) }
function cloudGeo(c) {
  const { Sh } = K;
  const pts = tornCardPts(c.w, c.h, c.seed).map(([x, y]) => [c.x + x, c.y + y]);
  const card = Sh.poly(pts), bot = c.y + c.h / 2, amp = tornAmp(c.w, c.h);
  const x0 = c.x - c.w / 2 + c.w * 0.06, w = c.w * 0.88, top = bot - amp - 1;
  const band = c.d * 0.45;
  // flat bottom, rounded ends: the cloud thins out where the spray stops
  const under = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; under.push([x0 + w * t, bot - (amp + 1) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 6))]); }
  for (let i = 1; i < 24; i++) { const t = 1 - i / 24; under.push([x0 + w * t, bot + c.d * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4))]); }
  const body = Sh.minus(Sh.poly(under), card);
  const edge = pts.filter(([x, y]) => y > bot - amp - 0.6 && x > c.x - c.w / 2 + 1 && x < c.x + c.w / 2 - 1).sort((a, b) => a[0] - b[0]);
  return {
    card, edge, rect: [[c.x - c.w / 2, c.y - c.h / 2], [c.x + c.w / 2, c.y - c.h / 2], [c.x + c.w / 2, bot], [c.x - c.w / 2, bot], [c.x - c.w / 2, c.y - c.h / 2]],
    body,
    top: K.interS(body, Sh.rect(x0 + w * 0.05, top, w * 0.9, amp + 1 + band)),
    low: K.interS(body, Sh.rect(x0, bot + band + 1, w, c.d)),
    shade: K.interS(body, Sh.rect(x0 + w * 0.08, bot + c.d * 0.5, w * 0.84, c.d)),
  };
}

// white from the torn edge down: dense near the edge, a lighter mist lower
function cloudStrokes(Z, k, white, geo) {
  const { fillS } = K;
  return [
    { mask: geo[k].card },
    ...fillS(Z['top' + k], white, { cap: 'nyfat', dist: 14, speed: 24, step: 2.2, fromTop: true }),
    ...fillS(Z['low' + k], white, { cap: 'superfat', dist: 28, speed: 70, step: 4.2, fromTop: true }),
    { unmask: true },
  ];
}

function cloudBuild(region, clouds, o = {}) {
  const { Sh, can, fillS, st } = K;
  const geo = clouds.map(cloudGeo);
  const shapes = { sky: Sh.rect(region.x, region.y, region.w, region.h) };
  geo.forEach((g, k) => { shapes['body' + k] = g.body; shapes['top' + k] = g.top; shapes['low' + k] = g.low; shapes['cShade' + k] = g.shade; });
  const big = clouds.map((c, k) => (c.big ? k : -1)).filter((k) => k >= 0), small = clouds.map((c, k) => (c.big ? -1 : k)).filter((k) => k >= 0);
  const U = (ks, key) => Sh.union(...ks.map((k) => shapes[key + k]));
  Object.assign(shapes, {
    bigTop: U(big, 'top'), smallTop: U(small, 'top'), allTop: U([...big, ...small], 'top'), cShade: U([...big, ...small], 'cShade'),
    cBig: Sh.grow(U(big, 'body'), 3), cSmall: Sh.grow(U(small, 'body'), 3), cAll: Sh.grow(U([...big, ...small], 'body'), 3),
  });
  const SKY = 0, WHITE = 1, SHADE = 2;
  const cardLines = (ks) => [{ polys: ks.map((k) => geo[k].rect), can: null, label: 'pahvi', faint: true }, { polys: ks.map((k) => geo[k].edge), can: WHITE, label: 'revitty reuna' }];
  const phaseClouds = (ks, extra) => (Z) => [...ks.flatMap((k) => cloudStrokes(Z, k, WHITE, geo)), ...extra];
  return {
    region, seed: 77, cans: [can('c126', 'superfat'), can('g7', 'nyfat'), can('c121', 'nyfat'), ...(o.cans || [])], shapes: { ...shapes, ...(o.shapes || {}) },
    prep: (Z) => fillS(Z.sky, SKY, { step: 3, pad: 1 }),
    phases: [
      {
        title: 'Isot pilvet', goal: 'Isot muodot ensin. Pidä revittyä pahvia pilven yläpuolella ja suihkuta valkoista reunasta alaspäin: yläreuna jää kuhmuiseksi, alaosa haihtuu taivaaseen.',
        steps: ['C = pahvi, Shift+C = revitty reuna', 'Aseta pahvi merkittyyn kohtaan, revitty reuna alas', 'Valkoinen, NY Fat 14 cm: tiheät vedot reunan alle', 'Alemmas kevyesti kauempaa (25 cm)', 'Irrota pahvi (P) ja tee toinen pilvi samoin'],
        tips: ['Mitä kauempana pahvi on seinästä, sitä pehmeämpi reuna. Pilveen sopii pehmeä.', 'Suihkuta reunan yli pahvin päälle, niin reuna tulee täyteen.', 'Käännä tai siirrä pahvia vähän, niin kuhmut eivät toistu samoina.'],
        show: { zones: [['bigTop', WHITE]], lines: cardLines(big) },
        model: phaseClouds(big, []),
        checks: [{ type: 'peeled' }, { type: 'cover', zone: 'bigTop', color: WHITE, need: 0.8, w: 3, label: 'Isot pilvet' }, { type: 'clean', allow: 'cBig', base: 'bigTop', color: WHITE, tol: 0.6 }, { type: 'drips', max: 2 }],
      },
      {
        title: 'Pienet pilvet', goal: 'Sitten pienemmät pilvet isojen väliin. Pienempi pahvi, sama liike: reuna terävänä ylhäällä, häivytys alas.',
        steps: ['Tee pienempi revitty pahvi (vedä nurkasta nurkkaan)', 'Valkoinen tiheästi reunan alle, alempana kevyesti', 'Irrota pahvi (P)'],
        tips: ['Pienet pilvet tuntuvat kaukaisemmilta: pidä ne vaaleina ja kevyinä.', 'Isot ensin, pienet sitten: kokonaisuus pysyy hallussa.'],
        show: { zones: [['smallTop', WHITE]], lines: cardLines(small) },
        model: phaseClouds(small, []),
        checks: [{ type: 'peeled' }, { type: 'cover', zone: 'smallTop', color: WHITE, need: 0.8, w: 3, label: 'Pienet pilvet' }, { type: 'cover', zone: 'bigTop', color: WHITE, need: 0.7, label: 'Isot ehjinä' }, { type: 'clean', allow: 'cAll', base: 'smallTop', color: WHITE, tol: 0.8 }, { type: 'drips', max: 2 }],
      },
      {
        title: 'Varjopuoli', goal: 'Lopuksi tumma puoli: pilven alaosa on varjossa. Sumuta laventelia kevyesti pilvien pohjaan, yläreuna jää valkoiseksi.',
        steps: ['Laventeli, NY Fat 18 cm', 'Vedä pilven pohjaa pitkin, ei reunaan asti', 'Kevyesti: varjo on kalvo, ei peitto'],
        tips: ['Valo tulee ylhäältä: yläreuna kirkas, pohja tumma.', 'Varjo tekee litteästä muodosta pyöreän.'],
        show: { zones: [['cShade', SHADE]] },
        model: (Z) => K.fillS(Z.cShade, SHADE, { cap: 'nyfat', dist: 18, speed: 30, step: 2.4 }),
        checks: [{ type: 'cover', zone: 'cShade', color: SHADE, need: 0.6, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'allTop', color: WHITE, need: 0.7, w: 2, label: 'Valoreunat' }, { type: 'clean', allow: 'cAll', base: 'cShade', color: SHADE, tol: 0.5 }, { type: 'drips', max: 2 }],
      },
      ...(o.more || []),
    ],
  };
}

// tag in front of the clouds: sky and clouds first, then fill and outline over them
function cloudWordBuild(word, region, clouds) {
  const { bubbleSet, letterZones, P } = K;
  const set = bubbleSet(word, region);
  const B = cloudBuild(region, clouds, { cans: [K.can('c106', 'superfat'), K.can(K.BLACK, 'nyfat')], shapes: letterZones(set) });
  B.phases.push(
    { ...P.fill(3), goal: 'Kirjaimet pilvien eteen. Täytä oranssilla: pilvet jäävät taakse ja kuva saa syvyyttä.' },
    { ...P.outline(4, set.ow, { fillColors: [3] }), goal: 'Musta outline irrottaa kirjaimet taivaasta.' },
  );
  return B;
}

const CLOUDS_W = [
  { x: 120, y: 45, w: 130, h: 46, seed: 4, d: 22, big: true },
  { x: 275, y: 70, w: 120, h: 46, seed: 9, d: 22, big: true },
  { x: 85, y: 125, w: 56, h: 28, seed: 12, d: 13 },
  { x: 322, y: 34, w: 50, h: 24, seed: 6, d: 12 },
  { x: 300, y: 142, w: 54, h: 26, seed: 2, d: 12 },
];

const CLOUDS = [
  { x: 135, y: 52, w: 120, h: 50, seed: 3, d: 22, big: true },
  { x: 268, y: 82, w: 110, h: 50, seed: 7, d: 22, big: true },
  { x: 100, y: 118, w: 56, h: 30, seed: 11, d: 14 },
  { x: 305, y: 37, w: 50, h: 24, seed: 5, d: 12 },
  { x: 200, y: 135, w: 54, h: 28, seed: 13, d: 13 },
];

export default {
  lessons: [
    {
      id: 'p3-pilvet', track: 'path', level: 3, title: 'Pilvitausta revityllä pahvilla', short: 'Revitty pahvi käsissä: isot pilvet, pienet pilvet ja varjopuoli.',
      build: () => cloudBuild(K.box(300, 150), CLOUDS),
    },
  ],
  styles: [
    { id: 's-pilvet', track: 'style', title: 'Tagi pilvien edessä', short: 'Revityllä pahvilla pilvitausta, sitten oma tagi eteen.', build: (ctx) => cloudWordBuild(ctx.word, K.box(320, 160), CLOUDS_W) },
  ],
  after: { 'p3-piece': ['p3-pilvet'] },
  styleAfter: { 's-piece': ['s-pilvet'] },
  groups: { 'p3-pilvet': 'Piecet', 's-pilvet': 'Piecet ja wildstyle' },
  styleGroups: [],
};
