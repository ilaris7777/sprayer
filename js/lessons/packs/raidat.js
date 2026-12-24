// Lesson pack 'raidat': tape-based styles.
//  - Iltaraidat: block letters filled with taped horizontal stripes, warm yellow at the top to dark violet
//    at the bottom, narrow wall-coloured gaps between them, chrome outline and a drop shadow.
//  - Glitch: two shifted copies of the word (cyan and pink), light where they overlap, and taped
//    horizontal slices pushed sideways like a torn image.
import { K } from '../catalog.js';

// ---------- Iltaraidat ----------
function sunsetBuild(word, region, o = {}) {
  const { Sh, blockSet, letterZones, bbOf, interS, can, st, fillS, traceS, outlineOpts, P, BLACK } = K;
  const set = blockSet(word, region, { t: 0.28, gap: 4 });
  const Z0 = letterZones(set), bb = bbOf(set), h = set.h, ow = set.ow;
  const N = 5, gapW = 1.8, y0 = bb.y0, H = bb.y1 - bb.y0;
  const cuts = Array.from({ length: N - 1 }, (_, i) => y0 + H * (i + 1) / N);
  const tapeLines = cuts.map((y) => [[bb.x0 - 8, y], [bb.x1 + 8, y]]);
  const tape = Sh.stroke(tapeLines, gapW, 'butt');
  const band = (i) => Sh.rect(0, i === 0 ? 0 : cuts[i - 1], 400, (i === N - 1 ? 200 : cuts[i]) - (i === 0 ? 0 : cuts[i - 1]));
  const stripes = Array.from({ length: N }, (_, i) => Sh.minus(interS(set.fill, band(i)), tape));
  const allStripes = Sh.union(...stripes);
  const off = [h * 0.1, h * 0.09];
  const drop = Sh.minus(Sh.move(set.outer, off[0], off[1]), set.outer);
  const shapes = { ...Z0, tapeZ: tape, allStripes, stripesCore: Sh.grow(allStripes, -0.6), coreS: Sh.grow(set.fill, -ow * 0.5),
    drop, gDrop: Sh.grow(Sh.union(set.outer, drop), 2.5), gOutT: Sh.grow(set.outer, 1.2) };
  stripes.forEach((s, i) => { shapes['s' + i] = s; shapes['sc' + i] = Sh.grow(s, -0.8); });
  // cans: 0..4 stripes (yellow, orange, pink, violet, deep violet), 5 outline, 6 shadow, 7 sketch
  const cans = [can('c102', 'nyfat'), can('c106', 'nyfat'), can('c114', 'nyfat'), can('c118', 'nyfat'), can('c120', 'nyfat'),
    can(o.outline ?? 'm0', 'nyfat'), can('g1', 'nyfat'), can('c121', 'skinny')];
  const stripeS = (Z, i) => fillS(Z['s' + i], i, { cap: 'nyfat', step: 2.1, dist: 14, speed: 30, fromTop: true });
  const stripeChecks = (ids) => [
    ...ids.map((i) => ({ type: 'cover', zone: 'sc' + i, color: i, need: 0.8, w: 2, label: `Raita ${i + 1}` })),
    { type: 'clean', allow: 'gOuter', base: 'allStripes', color: [0, 1, 2, 3, 4], tol: 0.3 }, { type: 'drips', max: 2 }];
  const fc = [0, 1, 2, 3, 4];
  return {
    region, seed: 61, cans, shapes,
    phases: [
      { ...P.sketch(7), goal: 'Luonnostele block-kirjaimet kevyesti. Iltaraidoissa kirjaimet täytetään vaakaraidoin, kuin auringonlasku.' },
      { title: 'Teipit ja lämpimät raidat', goal: 'Teippaa vaakaviivat kirjainten yli. Täytä sitten kolme ylintä raitaa: keltainen, oranssi ja pinkki.',
        steps: ['T = teippi: vedä teippi jokaista vaakaviivaa pitkin', 'Purkki 1 ylimpään raitaan, purkki 2 seuraavaan, purkki 3 kolmanteen', 'NY Fat 12–15 cm, vaakavedot raidan suuntaan', 'Älä irrota teippiä vielä'],
        tips: ['Teippi pitää raitojen rajat suorina, vaikka suihku menee vähän yli.', 'Vaakavedot raidan suuntaan: silloin sumu ei karkaa naapuriraitaan.'],
        show: { zones: [['s0', 0], ['s1', 1], ['s2', 2]], lines: [{ polys: tapeLines, can: null, label: 'teippi' }] },
        model: (Z) => [{ mask: tape }, ...stripeS(Z, 0), ...stripeS(Z, 1), ...stripeS(Z, 2)],
        checks: stripeChecks([0, 1, 2]) },
      { title: 'Illan raidat ja irrotus', goal: 'Täytä kaksi alinta raitaa violetilla ja syvällä violetilla. Irrota lopuksi teippi (P): raitojen väliin jää kapeat seinänväriset raot.',
        steps: ['Purkki 4 neljänteen raitaan, purkki 5 alimpaan', 'Pidä ylemmät raidat puhtaina', 'P irrottaa teipin'],
        tips: ['Tumma alhaalla, vaalea ylhäällä: kirjaimet näyttävät hehkuvan illan valossa.', 'Irrota teippi, kun maali on vielä vähän märkää.'],
        show: { zones: [['s3', 3], ['s4', 4]] },
        model: (Z) => [{ mask: tape }, ...stripeS(Z, 3), ...stripeS(Z, 4), { unmask: true }],
        checks: [{ type: 'peeled' }, ...stripeChecks([3, 4]), { type: 'cover', zone: 'stripesCore', color: fc, need: 0.8, label: 'Kaikki raidat' }] },
      { title: o.outline === 'g7' ? 'Valkoinen outline' : 'Kromioutline', goal: 'Vedä tasainen kromi-outline kirjainten ympäri. Raidat jäävät sen sisään kuin ikkunaan.',
        steps: ['Kromi ja NY Fat, 10–14 cm', 'Yksi pitkä veto kerrallaan', 'Sama paksuus koko matkalta'],
        tips: ['Kromi heijastaa valoa: tummaa seinää vasten se loistaa.', 'Outline peittää raitojen rosoiset päät.'],
        show: { zones: [['outline', 5]] }, model: (Z) => traceS(Z.olc, 5, { ...outlineOpts(ow), dist: Math.max(7, outlineOpts(ow).dist), speed: 31, flow: 0.8 }),
        checks: [{ type: 'cover', zone: 'outline', color: 5, need: 0.8, w: 3, label: 'Outline' }, { type: 'cover', zone: 'stripesCore', color: fc, need: 0.75, label: 'Raidat näkyvät yhä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 5, tol: 0.25 }, { type: 'drips', max: 3 }] },
      { title: 'Pudotusvarjo', goal: 'Tumma varjo kirjainten alle oikealle. Se nostaa kirjaimet irti seinästä.',
        steps: ['Grafiitti, NY Fat 12–15 cm', 'Kaikki varjot samaan suuntaan ja yhtä kauas', 'Älä maalaa kirjainten päälle'],
        tips: ['Varjo on kirjaimen kopio, joka on siirretty alas oikealle.'],
        show: { zones: [['drop', 6]] }, model: (Z) => fillS(Z.drop, 6, { cap: 'nyfat', dist: 14, speed: 26, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'drop', color: 6, need: 0.85, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'outline', color: 5, need: 0.7, label: 'Outline ehjänä' }, { type: 'clean', allow: 'gDrop', base: 'drop', color: 6, tol: 0.25 }, { type: 'drips', max: 2 }] },
    ],
  };
}

// ---------- Glitch ----------
function glitchBuild(word, region, o = {}) {
  const { Sh, blockSet, bbOf, interS, can, st, fillS, traceS, P } = K;
  const set = blockSet(word, region, { t: 0.26, gap: 4.6 });
  const bb = bbOf(set), h = set.h, H = bb.y1 - bb.y0;
  const d = h * 0.085;
  // slices: [top fraction, bottom fraction, sideways shift]
  const sl = [[0.2, 0.36, h * 0.16], [0.62, 0.74, -h * 0.12]].map(([a, b, s]) => ({ ya: bb.y0 + H * a, yb: bb.y0 + H * b, s }));
  const slR = (q) => Sh.rect(0, q.ya, 400, q.yb - q.ya);
  const rest = Sh.union(...sl.map(slR));
  const tear = (S) => Sh.union(Sh.minus(S, rest), ...sl.map((q) => Sh.move(interS(S, slR(q)), q.s, 0)));
  const tapeLines = sl.flatMap((q) => [[[bb.x0 - 20, q.ya], [bb.x1 + 20, q.ya]], [[bb.x0 - 20, q.yb], [bb.x1 + 20, q.yb]]]);
  const tape = Sh.stroke(tapeLines, 1.6, 'butt');
  const C0 = Sh.move(set.fill, -d, 0), M0 = Sh.move(set.fill, d, 0);
  const C = Sh.minus(tear(C0), tape), M = Sh.minus(tear(M0), tape);
  const both = interS(C, M), cyan = Sh.minus(C, M), pink = Sh.minus(M, C), all = Sh.union(C, M);
  // glitch blocks: short bars beside the torn slices
  const rx0 = region.x + 3, rx1 = region.x + region.w - 3;
  const bars = sl.flatMap((q) => {
    const y = (q.ya + q.yb) / 2;
    if (q.s > 0) { const a = Math.min(bb.x1 + q.s + d + 3, rx1 - 14), b = Math.min(a + 16, rx1), c = Math.min(a + 5, rx1 - 10), e = Math.min(c + 22, rx1); return [Sh.rect(a, y - 6.5, b - a, 4), Sh.rect(c, y + 2.5, e - c, 3.6)]; }
    const b = Math.max(bb.x0 + q.s - d - 3, rx0 + 14), a = Math.max(b - 16, rx0), e = Math.max(b - 5, rx0 + 10), c = Math.max(e - 22, rx0);
    return [Sh.rect(a, y - 6.5, b - a, 4), Sh.rect(c, y + 2.5, e - c, 3.6)];
  });
  const barC = bars.filter((_, i) => i % 2 === 0), barM = bars.filter((_, i) => i % 2 === 1);
  const barsC = Sh.union(...barC), barsM = Sh.union(...barM);
  const shapes = { tapeZ: tape, cyan, pink, both, all, cyanC: Sh.grow(cyan, -0.7), pinkC: Sh.grow(pink, -0.7), bothC: Sh.grow(both, -0.6),
    gAll: Sh.grow(all, 2), gBoth: Sh.grow(both, 2.2), sketch: Sh.minus(Sh.grow(all, 1), Sh.grow(all, -1)), g3all: Sh.grow(all, 3),
    barsC, barsM, bars: Sh.union(barsC, barsM), gBars: Sh.grow(Sh.union(all, barsC, barsM), 2.5) };
  // cans: 0 cyan, 1 pink, 2 light (overlap), 3 sketch
  const cans = [can(o.c ?? 'c130', 'nyfat'), can(o.m ?? 'n2', 'nyfat'), can('g7', 'nyfat'), can('c121', 'skinny')];
  const fl = (Z, k, c) => fillS(Z[k], c, { cap: 'nyfat', step: 2, dist: 13, speed: 30 });
  return {
    region, seed: 62, cans, shapes,
    phases: [
      { title: 'Luonnos ja repeämät', goal: 'Luonnostele sana kevyesti kahtena kopiona vähän sivuttain. Muutama vaakasiivu on siirtynyt sivuun kuin repeytynyt kuva.',
        steps: ['Tumma indigo, skinny-cap 10 cm', 'Seuraa katkoviivaa: siivut ovat jo valmiiksi siirretyt', 'Kevyt käsi: luonnos peittyy'],
        tips: ['Glitch on häiriö kuvassa: sama sana kahdesti, värit irti toisistaan.'],
        show: { zones: [['sketch', 3]] }, model: (Z) => traceS(Z.all, 3, { cap: 'skinny', dist: 10, speed: 24 }),
        checks: [{ type: 'cover', zone: 'sketch', color: 3, need: 0.25, w: 2, label: 'Luonnosviiva' }, { type: 'clean', allow: 'g3all', base: 'all', color: 3, tol: 0.15 }, { type: 'drips', max: 2 }] },
      { title: 'Teipit ja syaani kopio', goal: 'Teippaa repeämien vaakaviivat. Täytä sitten syaani kopio, mutta jätä päällekkäinen alue tyhjäksi.',
        steps: ['T = teippi: vedä teippi jokaista vaakaviivaa pitkin', 'Syaani NY Fat 12–14 cm, vaakavedot', 'Päällekkäisalue jää seinän väriseksi'],
        tips: ['Teippi tekee repeämän reunasta veitsenterävän.', 'Vaakavedot sopivat glitchiin: kuvaruudun rivit kulkevat vaakaan.'],
        show: { zones: [['cyan', 0]], lines: [{ polys: tapeLines, can: null, label: 'teippi' }] },
        model: (Z) => [{ mask: tape }, ...fl(Z, 'cyan', 0)],
        checks: [{ type: 'cover', zone: 'cyanC', color: 0, need: 0.82, w: 3, label: 'Syaani' }, { type: 'clean', allow: 'gAll', base: 'cyan', color: 0, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Pinkki kopio', goal: 'Täytä pinkki kopio, joka on siirretty oikealle. Päällekkäisalue jää edelleen tyhjäksi.',
        steps: ['Pinkki NY Fat 12–14 cm', 'Vedot syaanista poispäin', 'Teippi saa jäädä paikalleen'],
        tips: ['Kaksi kirkasta väriä vierekkäin tärisee silmissä: juuri sitä haetaan.'],
        show: { zones: [['pink', 1]] }, model: (Z) => [{ mask: tape }, ...fl(Z, 'pink', 1)],
        checks: [{ type: 'cover', zone: 'pinkC', color: 1, need: 0.82, w: 3, label: 'Pinkki' }, { type: 'cover', zone: 'cyanC', color: 0, need: 0.75, label: 'Syaani ehjänä' }, { type: 'clean', allow: 'gAll', base: 'pink', color: 1, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Vaalea päällekkäisalue ja irrotus', goal: 'Missä kopiot menevät päällekkäin, väri vaalenee. Täytä se valkoisella ja irrota sitten teippi (P).',
        steps: ['Valkoinen NY Fat, 10–12 cm', 'Pysy kapealla kaistalla, älä peitä värejä', 'P irrottaa teipin: repeämät jäävät teräviksi'],
        tips: ['Valot laskettuina yhteen tekevät vaaleaa: siksi päällekkäinen kohta on melkein valkoinen.'],
        show: { zones: [['both', 2]] }, model: (Z) => [{ mask: tape }, ...fillS(Z.both, 2, { cap: 'nyfat', step: 1.8, dist: 10, speed: 30 }), { unmask: true }],
        checks: [{ type: 'peeled' }, { type: 'cover', zone: 'bothC', color: 2, need: 0.75, w: 3, label: 'Vaalea alue' }, { type: 'cover', zone: 'cyanC', color: 0, need: 0.7, label: 'Syaani näkyy' }, { type: 'cover', zone: 'pinkC', color: 1, need: 0.7, label: 'Pinkki näkyy' }, { type: 'clean', allow: 'gBoth', base: 'both', color: 2, tol: 0.5 }, { type: 'drips', max: 2 }] },
      { title: 'Häiriöpalat', goal: 'Lisää repeämien viereen muutama terävä palkki: syaani ja pinkki vuorotellen. Ne näyttävät karanneilta pikseleiltä.',
        steps: ['Syaani palkit ylös, pinkit alle', 'NY Fat 10 cm, lyhyet suorat vedot', 'Pidä palkit suorakaiteina'],
        tips: ['Vähän riittää: kaksi tai neljä palaa kertoo häiriöstä.'],
        show: { zones: [['barsC', 0], ['barsM', 1]] },
        model: (Z) => [...fillS(Z.barsC, 0, { cap: 'nyfat', step: 1.6, dist: 10, speed: 26 }), ...fillS(Z.barsM, 1, { cap: 'nyfat', step: 1.6, dist: 10, speed: 26 })],
        checks: [{ type: 'cover', zone: 'barsC', color: 0, need: 0.75, w: 2, label: 'Syaanit palat' }, { type: 'cover', zone: 'barsM', color: 1, need: 0.75, w: 2, label: 'Pinkit palat' }, { type: 'clean', allow: 'gBars', base: 'bars', color: [0, 1], tol: 0.8 }, { type: 'drips', max: 2 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p3-iltaraidat', track: 'path', level: 3, title: 'Iltaraidat', short: 'Teipatut vaakaraidat keltaisesta violettiin, kromioutline ja varjo.',
      build: () => sunsetBuild('ILTA', K.box(300, 135)) },
    { id: 'p4-glitch', track: 'path', level: 4, title: 'Glitch-kirjaimet', short: 'Kaksi siirrettyä kopiota, vaalea päällekkäisalue ja teipatut repeämät.',
      build: () => glitchBuild('HUMU', K.box(300, 140)) },
  ],
  styles: [
    { id: 's-iltaraidat', track: 'style', title: 'Iltaraidat', short: 'Oma nimi auringonlaskun raidoin ja kromioutlinella.', build: (ctx) => sunsetBuild(ctx.word, K.box(310, 135)) },
    { id: 's-glitch', track: 'style', title: 'Glitch', short: 'Oma nimi kahtena värikopiona ja repeytyneinä siivuina.', build: (ctx) => glitchBuild(ctx.word, K.box(310, 140)) },
  ],
  after: { 'p3-sirpale': ['p3-iltaraidat'], 'p4-roiske': ['p4-glitch'] },
  styleAfter: { 's-sirpale': ['s-iltaraidat', 's-glitch'] },
  groups: { 'p3-iltaraidat': 'Piecet', 'p4-glitch': 'Erikoismaalit', 's-iltaraidat': 'Piecet ja wildstyle', 's-glitch': 'Piecet ja wildstyle' },
  styleGroups: [],
};
