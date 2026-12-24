// Lesson pack 'rasteri': pop art halftone dots through a cut stencil.
// Big, dense dots read dark and small, sparse dots read light.
import { K } from '../catalog.js';

// Halftone dot sheet built with the cutting table's own knife (fillPolygon).
// inside(x, y, r): wall cm, true when a dot of radius r fits the shape.
// size(x, y): 0..1, 0 = smallest dot (light), 1 = biggest (dark).
function halftoneSheet(id, name, sx, sy, wCm, hCm, step, dMin, dMax, inside, size) {
  const G = K.GRID, L = K.newLayer(wCm, hCm);
  let row = 0, n = 0;
  for (let v = step / 2; v < hCm; v += step * 0.866, row++) {
    for (let u = step / 2 + (row % 2 ? step / 2 : 0); u < wCm; u += step) {
      const x = sx + u, y = sy + v, t = Math.max(0, Math.min(1, size(x, y)));
      const r = (dMin + (dMax - dMin) * t) / 2;
      if (!inside(x, y, r)) continue;
      K.fillPolygon(L, K.ellipsePts(u * G, v * G, r * G, r * G, r < 0.6 ? 12 : 20), 1);
      n++;
    }
  }
  return { id, name, wCm, hCm, layers: [L], preset: true, dots: n };
}

// distance from a point to a polyline set (letter skeletons)
function distToStrokes(strokes, x, y) {
  let best = Infinity;
  for (const p of strokes) for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}

const dotPhase = (sten, sx, sy, sprayZone, c, o) => {
  const { Sh, fillS } = K;
  const dots = Sh.grid(sten.layers[0], sx, sy, 1, K.GRID), sheet = Sh.rect(sx, sy, sten.wCm, sten.hCm);
  return {
    dots, sheet,
    phase: {
      title: o.title || 'Rasteri tummalla', goal: o.goal,
      steps: ['Rasterisapluuna on jo seinässä', 'Tumma purkki, 15–20 cm ja kevyet nopeat vedot koko arkin yli', 'Kaksi ohutta kerrosta: pienetkin pisteet saavat maalia', 'Irrota sapluuna (P)'],
      tips: ['Isot ja tiheät pisteet näyttävät tummalta, pienet ja harvat vaalealta.', 'Liian märkä maali vuotaa pisteiden alle ja pisteet sulautuvat yhteen.', 'Leikkuupöydän Kuvioinnissa on Koon liukuma: sillä teet oman rasterin.'],
      place: { sid: sten.id, layer: 0, x: sx + sten.wCm / 2, y: sy + sten.hCm / 2 },
      show: { zones: [['dots', c]] },
      model: (Z) => [{ mask: Sh.minus(sheet, dots) }, ...fillS(Z[sprayZone], c, { cap: 'nyfat', dist: 18, speed: 36, step: 2.2 }), { unmask: true }],
      checks: [
        { type: 'cover', zone: 'dots', color: c, need: 0.8, w: 3, label: 'Rasteripisteet' },
        { type: 'cover', zone: 'between', color: o.under, need: 0.8, label: 'Pohjaväri pisteiden välissä' },
        { type: 'clean', allow: 'gdots', base: 'dots', color: c, tol: 0.2, w: 2 },
        { type: 'peeled' }, { type: 'drips', max: 2 },
      ],
    },
  };
};

// Path lesson: a ball shaded with halftone dots (light from the upper left).
function rasterLesson() {
  const { box, can, Sh, traceS, fillS } = K;
  const region = box(120, 100), cx = region.x + region.w / 2, cy = region.y + region.h / 2, R = 36;
  const W = 2 * R + 8, sx = cx - W / 2, sy = cy - W / 2;
  const lx = cx - R * 0.45, ly = cy - R * 0.45;
  const sten = halftoneSheet('lesson-rasteri', 'Rasteripallo', sx, sy, W, W, 3.4, 0.7, 2.9,
    (x, y, r) => Math.hypot(x - cx, y - cy) + r <= R - 0.8,
    (x, y) => (Math.hypot(x - lx, y - ly) - R * 0.25) / (R * 1.2));
  const ball = Sh.circle(cx, cy, R);
  const D = dotPhase(sten, sx, sy, 'ballS', 2, {
    under: 1,
    goal: 'Rasterisapluunassa pisteet kasvavat pallon varjopuolelle. Suihkuta tumma väri koko arkin yli: isot pisteet tekevät varjon.',
  });
  return {
    region, stencils: [sten], cans: [can('c101', 'skinny'), can('c102', 'superfat'), can('c110', 'nyfat')],
    shapes: {
      ball, ring: Sh.minus(Sh.grow(ball, 1.4), Sh.grow(ball, -1.4)), gball3: Sh.grow(ball, 3), gball: Sh.grow(ball, 2.2), ballS: Sh.grow(ball, 1.5),
      dots: D.dots, gdots: Sh.grow(D.dots, 1.2), between: Sh.minus(Sh.grow(ball, -1.5), Sh.grow(D.dots, 0.9)),
    },
    phases: [
      { title: 'Apuviiva', goal: 'Luonnostele pallon ääriviiva ohuella vaalealla viivalla. Se näyttää, mihin pohjaväri tulee.',
        steps: ['Vaalea purkki ja skinny-cap', '8–12 cm päästä, tasainen liike', 'Yksi rauhallinen kierros riittää'],
        tips: ['Apuviiva saa olla kevyt: pohjaväri peittää sen.'],
        show: { zones: [['ring', 0]] }, model: (Z) => traceS(Z.ball, 0, { cap: 'skinny', dist: 12, speed: 24 }),
        checks: [{ type: 'cover', zone: 'ring', color: 0, need: 0.3, w: 2, label: 'Apuviiva' }, { type: 'clean', allow: 'gball3', base: 'ball', color: 0, tol: 0.12 }, { type: 'drips', max: 2 }] },
      { title: 'Vaalea pohja', goal: 'Täytä pallo tasaisesti vaalealla. Pop art -rasteri tarvitsee kirkkaan, tasaisen pohjan.',
        steps: ['Pohjaväri ja fat cap', 'Vaakavedot alhaalta ylös, limitä puoliksi', '15–25 cm päästä'],
        tips: ['Tasainen pohja: rasteri näyttää siistiltä vain tasaisella värillä.'],
        show: { zones: [['ball', 1]] }, model: (Z) => fillS(Z.ball, 1, { step: 2.6 }),
        checks: [{ type: 'cover', zone: 'ball', color: 1, need: 0.9, w: 3, label: 'Pohja' }, { type: 'clean', allow: 'gball', base: 'ball', color: 1, tol: 0.15 }, { type: 'drips', max: 2 }] },
      D.phase,
    ],
  };
}

// Style: the player's own tag, light fill, halftone shading growing downward, black outline.
function rasterStyle(word) {
  const { box, can, Sh, P, blockSet, letterZones, BLACK } = K;
  const region = box(300, 140), set = blockSet(word, region, { t: 0.24 });
  const pts = set.letters.flat(), m = set.t / 2 + 2;
  const x0 = Math.min(...pts.map((p) => p[0])) - m, x1 = Math.max(...pts.map((p) => p[0])) + m;
  const y0 = Math.min(...pts.map((p) => p[1])) - m, y1 = Math.max(...pts.map((p) => p[1])) + m;
  const sx = Math.floor(x0), sy = Math.floor(y0), W = Math.ceil(x1 - sx), Hh = Math.ceil(y1 - sy);
  const top = y0 + m, hh = Math.max(1, y1 - y0 - 2 * m);
  const sten = halftoneSheet('style-rasteri', 'Rasterikirjaimet', sx, sy, W, Hh, 2.8, 0.6, 2.4,
    (x, y, r) => distToStrokes(set.letters, x, y) + r <= set.t / 2 - 0.7,
    (x, y) => (y - top) / hh * 1.1 - 0.05);
  const D = dotPhase(sten, sx, sy, 'dotS', 2, {
    under: 1, title: 'Rasterivarjo',
    goal: 'Pisteet kasvavat kirjainten alaosaa kohti, joten alaosa tummuu. Suihkuta tumma väri koko arkin yli.',
  });
  const shapes = letterZones(set, {
    dots: D.dots, gdots: Sh.grow(D.dots, 1.2), dotS: Sh.grow(set.fill, 1),
    between: Sh.minus(Sh.grow(set.fill, -1.2), Sh.grow(D.dots, 0.9)),
  });
  return {
    region, stencils: [sten], cans: [can('c105', 'skinny'), can('c125', 'superfat'), can('c127', 'nyfat'), can(BLACK, 'nyfat')], shapes,
    phases: [
      P.sketch(0),
      { ...P.fill(1), title: 'Vaalea fill', goal: 'Täytä kirjaimet vaalealla. Rasteri tulee tämän päälle.' },
      D.phase,
      P.outline(3, set.ow, { fillColors: [1, 2], goal: 'Musta outline siistii kirjainten reunat ja pisteiden reunat samalla.' }),
    ],
  };
}

export default {
  lessons: [{ id: 'p3-rasteri', track: 'path', level: 3, title: 'Rasteripisteet', short: 'Pop art -rasteri sapluunalla: isot pisteet tummaa, pienet vaaleaa.', build: () => rasterLesson() }],
  styles: [{ id: 's-rasteri', track: 'style', title: 'Pop art -rasteri', short: 'Oma nimi, vaalea fill ja rasteripisteillä tehty varjo.', build: (ctx) => rasterStyle(ctx.word) }],
  after: { 'p3-sapluuna': ['p3-rasteri'] },
  styleAfter: { 's-fade': ['s-rasteri'] },
  groups: { 'p3-rasteri': 'Suorat kirjaimet', 's-rasteri': 'Block ja 3D' },
  styleGroups: [],
};
