// Lesson pack 'vesi': a piece mirrored in water, and letters built from a brick wall's own bricks.
// Helpers come from K at build time only (catalog.js imports this file).
import { K } from '../catalog.js';
import { seeded, range, pick } from '../../surfaces/kit.js';

// ---------- shared bits ----------
// horizontal spans of a rasterised zone on row y (cm), as [x0, x1] pairs in cm
function spansAt(R, y) {
  const row = Math.round((y - R.y) * R.ppc); if (row < 0 || row >= R.h) return [];
  const out = []; let a = -1;
  for (let x = 0; x <= R.w; x++) {
    const on = x < R.w && R.m[row * R.w + x];
    if (on && a < 0) a = x;
    if (!on && a >= 0) { if (x - a > 1) out.push([R.x + a / R.ppc, R.x + (x - 1) / R.ppc]); a = -1; }
  }
  return out;
}
// A ∩ B with the shape ops we have
const inter = (Sh, a, b) => Sh.minus(a, Sh.minus(a, b));

// ---------- 1. Vesiheijastus ----------
// The piece stands on a waterline; below it the same letters, mirrored, fainter and bluer,
// broken into horizontal wave bands that thin out and drift sideways away from the line.
function reflectionBuild(word, region, o = {}) {
  const { Sh, fitWord, can, st, fillS, traceS, outlineOpts, P, letterZones, BLACK } = K;
  const L = fitWord(word, { x: region.x + region.w * 0.09, y: region.y + 8, w: region.w * 0.82, h: region.h * 0.3 }, { gap: 2.9 });
  const h = L.h, t = h * 0.22, ow = Math.max(2.4, h * 0.045);
  const S = Sh.stroke(L.strokes, t, 'square', 'miter'), O = Sh.grow(S, ow);
  const ys = L.strokes.flat().map((p) => p[1]), xs = L.strokes.flat().map((p) => p[0]);
  const yTop = Math.min(...ys) - t / 2 - ow, yBot = Math.max(...ys) + t / 2 + ow;
  const yw = yBot + 2.5; // waterline
  // mirror the letter skeletons about the waterline
  const mir = L.strokes.map((p) => p.map(([x, y]) => [x, 2 * yw - y]));
  const MO = Sh.grow(Sh.stroke(mir, t, 'square', 'miter'), ow);
  const refBot = 2 * yw - yTop;
  // wave bands: thick near the line, thinner, sparser and more displaced further down
  const bands = [];
  for (let y = yw + 1.6, i = 0; y < refBot - 0.8; i++) {
    const hb = Math.max(1.5, 6.2 - i * 0.95), gap = 1.1 + i * 0.55, dx = (i % 2 ? 1 : -1) * (0.8 + i * 0.45);
    bands.push({ y0: y, y1: Math.min(refBot, y + hb), dx });
    y += hb + gap;
  }
  const bandZ = bands.map((b) => Sh.move(inter(Sh, MO, Sh.rect(region.x, b.y0, region.w, b.y1 - b.y0)), b.dx, 0));
  const refl = Sh.union(...bandZ);
  const x0 = Math.min(...xs) - t, x1 = Math.max(...xs) + t;
  const wline = [[region.x + 8, yw], [region.x + region.w - 8, yw]];
  // glints: short white dashes in the gaps between bands, fewer further down
  const glints = [];
  bands.slice(0, -1).forEach((b, i) => {
    const gy = (b.y1 + bands[i + 1].y0) / 2, n = Math.max(1, 3 - (i >> 1));
    for (let k = 0; k < n; k++) {
      const gx = x0 + (x1 - x0) * ((k + 0.5 + (i % 2) * 0.35) / (n + 0.35)), len = Math.max(5, 11 - i * 1.4);
      glints.push([[gx - len / 2, gy], [gx + len / 2, gy]]);
    }
  });
  const set = { fill: S, outer: O, outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), sketch: Sh.minus(Sh.grow(S, 1.2), Sh.grow(S, -1.2)), ow,
    hl: Sh.minus(Sh.rim(S, h * 0.06), Sh.rim(S, h * 0.022)), hlc: Sh.rim(S, h * 0.04) };
  const shapes = {
    ...letterZones(set),
    wl: Sh.stroke([wline], 2.2), gwl: Sh.stroke([wline], 7),
    refl, reflCore: Sh.grow(refl, -0.5), gRefl: Sh.grow(refl, 2.6), gUp: Sh.grow(O, 2.5),
    gl: Sh.stroke(glints, 1.1), ggl: Sh.stroke(glints, 5),
  };
  bandZ.forEach((z, i) => { shapes[`wb${i}`] = z; });
  const cans = [can('c105', 'skinny'), can(o.fill || 'c102', 'superfat'), can(BLACK, 'nyfat'), can('c127', 'nyfat'), can(o.refl || 'c125', 'nyfat'), can('g7', 'skinny')];
  // reflection passes: rows inside each band, painted from far so the edges stay soft
  const reflModel = (Z) => bands.flatMap((b, i) => {
    const R = Z[`wb${i}`], n = Math.max(1, Math.round((b.y1 - b.y0) / 1.7)), out = [];
    for (let k = 0; k < n; k++) {
      const y = b.y0 + (b.y1 - b.y0) * (k + 0.5) / n;
      const sp = spansAt(R, y); if (!sp.length) continue;
      const seq = k % 2 ? sp.slice().reverse() : sp;
      for (const [a, c] of seq) out.push(st(4, k % 2 ? [[c + 0.3, y], [a - 0.3, y]] : [[a - 0.3, y], [c + 0.3, y]], { cap: 'nyfat', dist: i < 2 ? 13 : 11, speed: 26 }));
    }
    return out;
  });
  return {
    region, wall: o.wall || 'buff', seed: o.seed ?? 61, cans, shapes,
    phases: [
      { ...P.sketch(0), goal: 'Luonnostele suorat kirjaimet ylös. Jätä alle tilaa: vesi ja heijastus tulevat sinne.' },
      P.fill(1),
      { ...P.outline(2, ow, { fillColors: [1] }), model: (Z) => traceS(Z.olc, 2, { ...outlineOpts(ow), speed: 26 }), tips: ['Heijastus toistaa kaiken, myös outlinen virheet: tee se nyt siistiksi.'] },
      { title: 'Vesiraja', goal: 'Vedä tumma vaakaviiva heti kirjainten alle koko kuvan levyiseksi. Se on veden pinta.',
        steps: ['Tummansininen ja NY Fat', 'Purkki lähelle, noin 8 cm', 'Yksi pitkä suora veto vasemmalta oikealle'],
        tips: ['Suora vesiraja tekee kuvasta heti uskottavan.', 'Katse viivan päässä, ei suuttimessa.'],
        show: { lines: [{ polys: [wline], can: 3 }] }, model: () => [st(3, wline, { cap: 'nyfat', dist: 7, speed: 30 })],
        checks: [{ type: 'width', id: 'wl', guide: [wline], color: 3, cal: true, w: 3, label: 'Vesiraja' }, { type: 'clean', allow: 'gwl', base: 'wl', color: 3, tol: 0.6 }, { type: 'drips', max: 1 }] },
      { title: 'Heijastus', goal: 'Maalaa kirjaimet peilikuvana veden alle vaaleansinisellä. Ne katkeavat vaakasuoriksi aaltokaistoiksi, jotka ohenevat ja siirtyvät sivulle alaspäin mentäessä.',
        steps: ['Vaaleansininen ja NY Fat, vähän kauempaa (11–13 cm)', 'Vaakavedot kaistan sisällä, ei pystyvetoja', 'Ylimmät kaistat paksuina, alimmat ohuina', 'Jätä kaistojen väliin paljasta seinää'],
        tips: ['Heijastus on aina himmeämpi ja sinisempi kuin itse kirjain.', 'Kaistat kertovat aalloista: mitä kauempana vesirajasta, sitä rikkonaisempi kuva.', 'Kallistettu purkki pehmentää kaistan alareunaa entisestään.'],
        show: { zones: [['refl', 4]] }, model: reflModel,
        checks: [{ type: 'cover', zone: 'reflCore', color: 4, need: 0.8, w: 3, label: 'Heijastus' }, { type: 'cover', zone: 'fillCore', color: 1, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gRefl', base: 'refl', color: 4, tol: 0.45 }, { type: 'drips', max: 2 }] },
      { title: 'Välkkeet', goal: 'Lyhyet valkoiset viivat kaistojen väliin: vesi kimmeltää. Alempana harvemmin ja lyhyempinä.',
        steps: ['Valkoinen ja skinny', 'Lähelle (noin 7 cm) ja reipas vaakaveto', 'Yksi veto per merkki'],
        tips: ['Muutama välke riittää. Liika valkoinen sotkee heijastuksen.'],
        show: { lines: [{ polys: glints, can: 5 }] }, model: () => glints.map((p) => st(5, p, { cap: 'skinny', dist: 7, speed: 18 })),
        checks: [{ type: 'cover', zone: 'gl', color: 5, need: 0.5, w: 3, label: 'Välkkeet' }, { type: 'clean', allow: 'ggl', base: 'gl', color: 5, tol: 0.8 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- 2. Tiilikirjaimet ----------
// The brick wall's own bricks are the pixels: the layout below mirrors js/surfaces/brick.js
// (same seeded rng draws), so every zone lands exactly on a brick face.
function brickLayout(seed) {
  const rng = seeded(seed, 0xb71c);
  const BW = range(rng, 21, 25), BH = range(rng, 6.5, 8.5), M = range(rng, 0.8, 1.4);
  pick(rng, [0, 1, 2, 3]); pick(rng, [0, 1, 2, 3]); // palette, mortar
  if (rng() < 0.2) pick(rng, [0, 1, 2]); // painted wall colour
  const header = rng() < 0.25;
  const off = (row) => (header ? ((row & 1) ? BW / 4 : 0) : (row & 1) ? BW / 2 : 0);
  const bwr = (row) => (header && (row & 1) ? BW / 2 : BW);
  // brick (row, bx) face in wall cm
  const brick = (row, bx) => ({ row, bx, x: bx * bwr(row) - off(row), y: row * BH, w: bwr(row) - M, h: BH - M });
  return { BW, BH, M, header, off, bwr, brick };
}
const dseg = (px, py, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
};
function brickLetterBuild(word, region, o = {}) {
  const { Sh, layoutWord, cleanWord, can, st, BLACK } = K;
  const seed = o.seed ?? 20, G = brickLayout(seed), rows = 9;
  const w = cleanWord(word, 4) || 'TALO';
  const L = layoutWord(w, { x: 0, y: 0, h: 10, gap: 3.2 });
  const kx = Math.min(0.6, (region.w - 30) / (L.w * G.BW));
  const sx = kx * G.BW, sy = (rows - 1) * G.BH / 10;
  const r0 = Math.max(1, Math.round((region.y + region.h * 0.45) / G.BH - rows / 2));
  const X0 = region.x + (region.w - L.w * sx) / 2, Y0 = r0 * G.BH + (G.BH - G.M) / 2;
  // skeleton in brick units (1 = one brick wide or one course tall)
  const segs = L.strokes.flatMap((p) => p.slice(1).map((q, i) => [
    [(X0 + p[i][0] * sx) / G.BW, (Y0 + p[i][1] * sy) / G.BH], [(X0 + q[0] * sx) / G.BW, (Y0 + q[1] * sy) / G.BH]]));
  const on = new Map(), key = (r, b) => `${r},${b}`;
  for (let r = r0 - 1; r <= r0 + rows; r++) {
    for (let bx = -1; bx * G.bwr(r) - G.off(r) < 400; bx++) {
      const B = G.brick(r, bx), cx = B.x + B.w / 2, cy = B.y + B.h / 2;
      if (B.x < region.x + 2 || B.x + B.w > region.x + region.w - 2) continue;
      if (segs.some(([a, b]) => dseg(cx / G.BW, cy / G.BH, a, b) < 0.76)) on.set(key(r, bx), B);
    }
  }
  // three shades so no two touching bricks share one (stretcher bond is a triangular lattice)
  const shade = (B) => (((2 * B.bx - (B.row & 1)) % 3) + 3) % 3;
  const bricks = [...on.values()];
  // shadow: the brick one course down and half a brick right of each letter brick
  const sh = new Map();
  for (const B of bricks) {
    const r = B.row + 1, cx = B.x + B.w / 2 + G.bwr(B.row) / 2;
    const bx = Math.floor((cx + G.off(r)) / G.bwr(r));
    const S2 = G.brick(r, bx);
    if (!on.has(key(r, bx)) && S2.x + S2.w <= region.x + region.w - 1) sh.set(key(r, bx), S2);
  }
  const face = (B, ins = 0) => Sh.rect(B.x + ins, B.y + ins, B.w - 2 * ins, B.h - 2 * ins);
  const zone = (list, ins = 0) => Sh.union(...list.map((B) => face(B, ins)));
  const sA = bricks.filter((B) => shade(B) === 0), sB = bricks.filter((B) => shade(B) !== 0), shadows = [...sh.values()];
  const all = zone(bricks);
  const shapes = {
    a: zone(sA), aCore: zone(sA, 0.8), bc: zone(sB), bCore: zone(sB, 0.8), lt: zone(sB.filter((B) => shade(B) === 1)), dk: zone(sB.filter((B) => shade(B) === 2)),
    all, allCore: zone(bricks, 0.8), gAll: Sh.grow(all, 1.6), sh: zone(shadows), shCore: zone(shadows, 0.8), gSh: Sh.grow(Sh.union(all, zone(shadows)), 1.6),
  };
  const cols = o.cols || ['c130', 'c129', 'c131'];
  const cans = [can(cols[0], 'nyfat'), can(cols[1], 'nyfat'), can(cols[2], 'nyfat'), can(o.shadow || BLACK, 'nyfat')];
  // passes inside one brick face: kept off the joints
  const brickS = (B, c) => {
    const n = Math.max(2, Math.round(B.h / 2.3)), out = [];
    for (let k = 0; k < n; k++) {
      const y = B.y + 1.1 + (B.h - 2.2) * k / (n - 1), a = [B.x + 1.2, y], b = [B.x + B.w - 1.2, y];
      out.push(st(c, k % 2 ? [b, a] : [a, b], { cap: 'nyfat', dist: 8, speed: 24 }));
    }
    return out;
  };
  const order = (list) => list.slice().sort((p, q) => q.row - p.row || p.x - q.x); // bottom courses first
  return {
    region, wall: 'brick', seed, cans, shapes,
    phases: [
      { title: 'Tiilet: perussävy', goal: 'Seinän tiilet ovat pikseleitä. Maalaa merkityt tiilet perussävyllä aina saumaan asti, mutta jätä saumat paljaiksi.',
        steps: ['Turkoosi ja NY Fat, lähelle (noin 8 cm)', 'Kaksi tai kolme vaakavetoa per tiili', 'Aloita ja lopeta veto ennen saumaa', 'Alimmat tiilirivit ensin'],
        tips: ['Sauma on kirjaimen oma ruudukko: kun se jää näkyviin, kirjain näyttää muuratulta.', 'Rappaus imee maalia, joten saumat jäävät muutenkin tummemmiksi.'],
        show: { zones: [['a', 0]] }, model: () => order(sA).flatMap((B) => brickS(B, 0)),
        checks: [{ type: 'cover', zone: 'aCore', color: 0, need: 0.85, w: 3, label: 'Perussävyn tiilet' }, { type: 'clean', allow: 'gAll', base: 'a', color: 0, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Sävyvaihtelu', goal: 'Loput kirjaimen tiilet vaaleammalla ja tummemmalla sävyllä. Vierekkäiset tiilet eivät koskaan saa samaa sävyä.',
        steps: ['Vaalea turkoosi merkittyihin vaaleisiin tiiliin', 'Tumma turkoosi tummiin', 'Edelleen saumaan asti, ei yli'],
        tips: ['Pieni sävyero tekee pinnasta elävän, kuin oikeassa tiilimuurissa.', 'Kolme sävyä riittää: limitetyssä muurissa jokaisella tiilellä on kuusi naapuria.'],
        show: { zones: [['lt', 1], ['dk', 2]] }, model: () => order(sB).flatMap((B) => brickS(B, shade(B))),
        checks: [{ type: 'cover', zone: 'lt', color: 1, need: 0.8, w: 2, label: 'Vaaleat tiilet' }, { type: 'cover', zone: 'dk', color: 2, need: 0.8, w: 2, label: 'Tummat tiilet' }, { type: 'cover', zone: 'aCore', color: 0, need: 0.8, label: 'Perussävy ehjänä' }, { type: 'clean', allow: 'gAll', base: 'bc', color: [1, 2], tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Tiilivarjo', goal: 'Varjo yhden tiilirivin alas ja puoli tiiltä oikealle: jokaisen kirjaintiilen alaoikealla oleva tiili mustaksi.',
        steps: ['Musta ja NY Fat, 8 cm', 'Täytä merkityt tiilet saumaan asti', 'Älä koske kirjaimen tiiliin'],
        tips: ['Varjo noudattaa muurausta: se porrastuu itsestään.', 'Musta varjo nostaa vaalean kirjaimen irti punaisesta seinästä.'],
        show: { zones: [['sh', 3]] }, model: () => order(shadows).flatMap((B) => brickS(B, 3)),
        checks: [{ type: 'cover', zone: 'shCore', color: 3, need: 0.85, w: 3, label: 'Varjotiilet' }, { type: 'cover', zone: 'allCore', color: [0, 1, 2], need: 0.8, label: 'Kirjain ehjänä' }, { type: 'clean', allow: 'gSh', base: 'sh', color: 3, tol: 0.35 }, { type: 'drips', max: 2 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p4-heijastus', track: 'path', level: 4, title: 'Vesiheijastus', short: 'Piece vesirajalla: peilikuva himmeänä, sinisenä ja aaltokaistoiksi rikottuna.',
      build: () => reflectionBuild('AALTO', K.box(320, 180)) },
    { id: 'p3-tiili', track: 'path', level: 3, title: 'Tiilikirjaimet', short: 'Seinän tiilet pikseleinä: jokainen tiili saumaan asti, sävyvaihtelu ja porrastettu varjo.',
      build: () => brickLetterBuild('TALO', K.box(380, 150)) },
  ],
  styles: [
    { id: 's-heijastus', track: 'style', title: 'Vesiheijastus', short: 'Oma nimi vesirajalla ja sen peilikuva aaltoina.', build: (ctx) => reflectionBuild(ctx.word, K.box(320, 180), { fill: 'c110', refl: 'c125' }) },
    { id: 's-tiili', track: 'style', title: 'Tiilikirjaimet', short: 'Tagin neljä ensimmäistä kirjainta tiiliseinän tiilistä.', build: (ctx) => brickLetterBuild(ctx.word, K.box(380, 150)) },
  ],
  after: { 'p4-wildfull': ['p4-heijastus'], 'p3-sapluuna': ['p3-tiili'] },
  styleAfter: { 's-routa': ['s-heijastus'], 's-rosoinen': ['s-tiili'] },
  groups: { 'p4-heijastus': 'Piecet', 'p3-tiili': 'Suorat kirjaimet', 's-heijastus': 'Piecet ja wildstyle', 's-tiili': 'Block ja 3D' },
  styleGroups: [],
};
