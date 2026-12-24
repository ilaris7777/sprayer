// Lesson pack 'oldenglish': Old English (gothic blackletter) lettering.
// Helpers come from K at build time (catalog.js imports the packs, so K is ready only inside build()).
import { K } from '../catalog.js';

// ---------- gothic skeletons ----------
// Built from the font.js skeletons: letters are condensed, every curve is
// broken into straight angular strokes (Ramer-Douglas-Peucker), so an O
// becomes a narrow hexagon and a C a set of hard corners.
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1];
  const l = Math.hypot(bx - ax, by - ay);
  let best = -1, bi = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i];
    const d = l < 1e-6 ? Math.hypot(px - ax, py - ay) : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / l;
    if (d > best) { best = d; bi = i; }
  }
  if (best <= eps) return [pts[0], pts[pts.length - 1]];
  return [...rdp(pts.slice(0, bi + 1), eps).slice(0, -1), ...rdp(pts.slice(bi), eps)];
}
// a closed loop needs a split point first, or RDP collapses it to a line
function breakStroke(p, eps) {
  const closed = p.length > 3 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-3;
  if (!closed) return rdp(p, eps);
  const m = Math.floor(p.length / 2);
  return [...rdp(p.slice(0, m + 1), eps).slice(0, -1), ...rdp(p.slice(m), eps)];
}
function gothicWord(word, bx, o = {}) {
  const L = K.fitWord(word, bx, { gap: o.gap ?? 1.9, sx: o.sx ?? 0.72, slant: 0 });
  const eps = L.h * (o.eps ?? 0.055);
  const letters = L.letters.map((lt) => ({ ...lt, strokes: lt.strokes.map((p) => breakStroke(p, eps)) }));
  return { ...L, letters, strokes: letters.flatMap((l) => l.strokes) };
}

// diamond (lozenge) serifs at the top and bottom ends of open strokes, and hairline spurs from top ends
function ornaments(G, nib) {
  const ys = G.strokes.flat().map((p) => p[1]);
  const top = Math.min(...ys), bot = Math.max(...ys), h = bot - top;
  const dia = [], spur = [];
  for (const lt of G.letters) {
    let spurs = 0;
    for (const p of lt.strokes) {
      const closed = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-3;
      if (closed) continue;
      for (const [e, n] of [[p[0], p[1]], [p[p.length - 1], p[p.length - 2]]]) {
        const up = e[1] < top + h * 0.15, down = e[1] > bot - h * 0.15;
        if (!up && !down) continue;
        const vert = Math.abs(e[1] - n[1]) > Math.abs(e[0] - n[0]) * 0.8;
        if (!vert) continue;
        const c = [e[0], e[1] + (up ? -1 : 1) * nib * 0.4];
        if (dia.some((d) => Math.hypot(d[0] - c[0], d[1] - c[1]) < nib * 2)) continue;
        dia.push(c);
        if (up && spurs < 1) { spurs++; spur.push([[e[0] - nib * 0.3, e[1] - nib * 0.1], [e[0] - nib * 0.3 - h * 0.11, e[1] - nib * 0.1 + h * 0.11]]); }
      }
    }
  }
  return { dia, spur };
}

const SKETCH = 0, INK = 1, PEN = 2, SHADE = 3;

function oldEnglishBuild(heading, names, sign, region, o = {}) {
  const { Sh, st, can, fillS, fitWord } = K;
  const ang = -Math.PI / 4, nib = 2.8, D = 1.1;
  const sh = (p, dx) => p.map(([x, y]) => [x + dx, y]);
  const G = gothicWord(heading, { x: region.x + 24, y: region.y + 14, w: region.w - 48, h: o.headH ?? 21 });
  const ys = G.strokes.flat().map((p) => p[1]), xs = G.strokes.flat().map((p) => p[0]);
  const gTop = Math.min(...ys), gBot = Math.max(...ys), gx0 = Math.min(...xs) - 6, gx1 = Math.max(...xs) + 6;
  const rules = [[[gx0, gTop], [gx1, gTop]], [[gx0, gBot], [gx1, gBot]]];
  const { dia, spur } = ornaments(G, nib);
  const dd = nib * 0.62;
  const diamonds = dia.map(([x, y]) => Sh.poly([[x, y - dd], [x + dd, y], [x, y + dd], [x - dd, y]]));
  // notice board: a short list of names under the heading and a signature at the bottom right
  const rowY = gBot + 12;
  const list = names.map((nm, i) => gothicWord(nm, { x: region.x + 60, y: rowY + i * 15, w: region.w - 120, h: 9 }, { sx: 0.7, gap: 1.6, eps: 0.07 }));
  const sg = fitWord(sign, { x: region.x + region.w - 112, y: region.y + region.h - 30, w: 84, h: 11 }, { gap: 1.3, slant: 0.35, sx: 0.8 });
  const sgYs = sg.strokes.flat().map((p) => p[1]), sgXs = sg.strokes.flat().map((p) => p[0]);
  const swY = Math.max(...sgYs) + 4, swX0 = Math.min(...sgXs) - 2, swX1 = Math.max(...sgXs) + 6;
  const swash = [[swX0, swY + 1.5], [swX0 + (swX1 - swX0) * 0.35, swY - 0.5], [swX0 + (swX1 - swX0) * 0.7, swY + 0.8], [swX1, swY - 1.8]];
  const listStrokes = list.flatMap((l) => l.strokes), signStrokes = [...sg.strokes, swash];

  const ink = Sh.union(Sh.stroke(G.strokes, nib), ...diamonds);
  const sd = Math.max(1.6, G.h * 0.07);
  const shadow = Sh.minus(Sh.move(ink, sd, sd), Sh.grow(ink, 0.5));
  const spurZone = Sh.minus(Sh.stroke(spur, 1.4), Sh.grow(Sh.stroke(G.strokes, nib), 0.6));
  const shapes = {
    skel: Sh.stroke([...G.strokes, ...rules], 6), w: Sh.stroke(G.strokes, 9),
    dia: Sh.union(...diamonds), spur: spurZone,
    orn: Sh.grow(Sh.union(Sh.stroke(G.strokes, 9), ...diamonds, Sh.stroke(spur, 1.6)), 1.5),
    shadow, core: Sh.stroke(G.strokes, 0.8), gAll: Sh.grow(Sh.union(Sh.stroke(G.strokes, 9), ...diamonds, Sh.stroke(spur, 1.6), Sh.move(ink, sd, sd)), 1.5),
    list: Sh.stroke([...listStrokes, ...signStrokes], 6),
    gList: Sh.union(Sh.stroke([...listStrokes, ...signStrokes], 6), Sh.grow(Sh.union(Sh.stroke(G.strokes, 9), ...diamonds, Sh.stroke(spur, 1.6)), 1.5)),
  };
  const calli = (p, sp = 30) => ({ ...st(INK, p, { cap: 'calli', dist: 18, speed: sp }), angle: ang });
  const u = Math.SQRT1_2;
  return {
    region, wall: o.wall ?? 'buff', seed: o.seed ?? 31, angle: ang,
    cans: [can(o.sketch ?? 'c125', 'skinny'), can(K.BLACK, 'calli'), can(K.BLACK, 'skinny'), can(o.shade ?? 'g3', 'universal')],
    shapes, data: { dia },
    phases: [
      { title: 'Apuviivat ja luuranko', goal: 'Vedä vaalealla kaksi vaakaviivaa kirjainten ylä- ja alarajaksi ja niiden väliin luuranko. Old English on kapeaa ja kulmikasta: kaaret katkeavat suoriksi paloiksi.',
        steps: ['Vaalea purkki ja skinny-cap, 8–10 cm', 'Ensin ylä- ja alaviiva koko otsikon mitalta', 'Sitten rungot ylhäältä alas, kaaret suorina paloina'],
        tips: ['Apuviivat pitävät korkeuden samana: goottilaisessa kirjaimessa kaikki rungot ovat yhtä pitkiä.', 'O on kapea kuusikulmio, ei ympyrä.'],
        show: { lines: [{ polys: rules, can: SKETCH, label: 'apuviiva' }, { polys: G.strokes, can: SKETCH }] },
        model: () => [...rules, ...G.strokes].map((p) => st(SKETCH, p, { cap: 'skinny', dist: 9, speed: 26 })),
        checks: [{ type: 'width', id: 'sk', guide: G.strokes, color: SKETCH, cal: true, tol: 0.6, w: 3, label: 'Luuranko' }, { type: 'width', id: 'ru', guide: rules, color: SKETCH, cal: true, w: 1, label: 'Apuviivat' }, { type: 'clean', allow: 'skel', base: 'skel', color: SKETCH, tol: 0.6 }, { type: 'drips', max: 2 }] },
      { title: 'Paksu ja ohut', goal: 'Musta calligraphy-cap ja kulma lukittuna 45°. Pystyrungoista tulee paksuja, vinoista ohuita. Käsi ei käänny kesken kirjaimen.',
        steps: ['Kulma on valmiiksi 45° (Shift+rulla kääntää)', 'Rungot ylhäältä alas yhtenä vetona', 'Leveä runko: toinen veto heti viereen, niin että ne sulautuvat', 'Kulmissa pysähdy hetkeksi ja jatka uuteen suuntaan'],
        tips: ['Paksun ja ohuen vaihtelu tulee suuttimesta, ei painalluksesta.', 'Murtuneet kulmat tekevät goottilaisen kirjaimen: älä pyöristä.', 'Alkuperäinen Old English oli pelkkää mustaa.'],
        show: { lines: [{ polys: G.strokes, can: INK }] }, model: () => G.strokes.flatMap((p) => [calli(sh(p, -D / 2), 30), calli(sh(p, D / 2), 30)]),
        checks: [{ type: 'width', id: 'g', guide: G.strokes, color: INK, cal: true, tol: 0.6, cvOk: 0.4, w: 3, label: 'Paksu–ohut-veto' }, { type: 'cover', zone: 'core', color: INK, need: 0.85, w: 1, label: 'Rungot' }, { type: 'clean', allow: 'w', base: 'w', color: INK, tol: 0.9 }, { type: 'drips', max: 6, w: 0.5 }] },
      { title: 'Seriffit ja kannukset', goal: 'Lisää rungon päihin vinoneliöseriffit ja ylänurkkiin ohut kannus. Ne tekevät kirjaimesta koristeellisen.',
        steps: ['Sama calli-cap ja kulma', 'Vinoneliö: lyhyt napautus vinosti alas oikealle, suoraan suutinta vastaan', 'Kannus: vedä ylänurkasta vasemmalle alas suuttimen terän suuntaan, viiva jää hiusohueksi'],
        tips: ['Suutinta vastaan liikkuessa jälki on leveä, sen suuntaan liikkuessa ohut.', 'Vähemmän on enemmän: yksi kannus per kirjain riittää.'],
        show: { zones: [['dia', INK], ['spur', INK]], dots: 'dia' },
        model: () => [...dia.map(([x, y]) => calli([[x - u * 0.8, y - u * 0.8], [x + u * 0.8, y + u * 0.8]], 8)), ...spur.map((p) => calli(p, 26))],
        checks: [{ type: 'dots', points: dia, color: INK, r: 0.9, w: 2, label: 'Vinoneliöt' }, { type: 'cover', zone: 'dia', color: INK, need: 0.8, w: 2, label: 'Seriffien muoto' }, { type: 'cover', zone: 'spur', color: INK, need: 0.45, w: 1, label: 'Kannukset' }, { type: 'clean', allow: 'orn', base: 'dia', color: INK, tol: 1.5 }, { type: 'drips', max: 6, w: 0.5 }] },
      { title: 'Pudotusvarjo', goal: 'Varjo tuli Old Englishiin myöhemmin. Maalaa harmaa varjo kirjainten oikealle alapuolelle, vain mustan ulkopuolelle.',
        steps: ['Harmaa ja universal-cap, lähelle seinää', 'Sama siirto jokaiseen kirjaimeen: alas ja oikealle', 'Älä maalaa mustan päälle'],
        tips: ['Kapea varjo nostaa ohuetkin vedot irti seinästä.', 'Varjo samaan suuntaan joka kirjaimessa.'],
        show: { zones: [['shadow', SHADE]] }, model: (Z) => fillS(Z.shadow, SHADE, { cap: 'universal', dist: 8, speed: 24, step: 0.6 }),
        checks: [{ type: 'cover', zone: 'shadow', color: SHADE, need: 0.8, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'core', color: INK, need: 0.85, w: 2, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gAll', base: 'shadow', color: SHADE, tol: 0.5 }, { type: 'drips', max: 2 }] },
      { title: 'Nimilista ja allekirjoitus', goal: 'Ilmoitustaulun tapaan otsikon alle lista nimiä pienellä ja oikeaan alakulmaan allekirjoitus.',
        steps: ['Musta skinny, 6–8 cm', 'Nimet samalla kapealla kulmikkaalla kirjaimella, rivit keskelle', 'Allekirjoitus vinona ja alle yksi kaari'],
        tips: ['Pienet nimet ilman calli-capia: liian iso suutin tukkii pienet aukot.', 'Allekirjoitus kertoo kuka teki, pidä se pienenä.'],
        show: { lines: [{ polys: listStrokes, can: PEN }, { polys: signStrokes, can: PEN }] },
        model: () => [...listStrokes, ...signStrokes].map((p) => st(PEN, p, { cap: 'skinny', dist: 6, speed: 18 })),
        checks: [{ type: 'width', id: 'li', guide: listStrokes, color: INK, cal: true, tol: 0.6, w: 3, cvOk: 0.3, label: 'Nimet' }, { type: 'width', id: 'si', guide: signStrokes, color: INK, cal: true, tol: 0.6, w: 1, cvOk: 0.3, label: 'Allekirjoitus' }, { type: 'clean', allow: 'gList', base: 'list', color: INK, tol: 0.8 }, { type: 'drips', max: 2 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p2-oldenglish', track: 'path', level: 2, title: 'Old English', short: 'Goottilaiset kirjaimet: luuranko, paksu–ohut calli-capilla, seriffit ja varjo.',
      build: (ctx) => oldEnglishBuild('KIITOS', ['AINO', 'OTSO', 'VEERA'], 'SPRAY', K.box(260, 140)) },
  ],
  styles: [
    { id: 's-oldenglish', track: 'style', title: 'Old English', short: 'Oma nimi goottilaisin kirjaimin, nimilista ja varjo.',
      build: (ctx) => oldEnglishBuild(ctx.word, ['AINO', 'OTSO', 'VEERA'], ctx.word, K.box(260, 140), { seed: 33, wall: 'render' }) },
  ],
  after: { 'p2-calli': ['p2-oldenglish'] },
  styleAfter: { 's-calli': ['s-oldenglish'] },
  groups: { 'p2-oldenglish': 'Kalligrafia', 's-oldenglish': 'Tagit ja käsiala' },
  styleGroups: [],
};
