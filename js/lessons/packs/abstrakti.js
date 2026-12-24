// Lesson pack 'abstrakti'. See packs/index.js for the format.
// 1) Abstrakti ja futuristinen: letters broken into geometric pieces and space.
//    Graded on the shapes, never on how readable the letters are.
// 2) Kaksivärinen needle-fill: simple letters, loose needle base, open
//    crisscross fill in a second colour, border and drips in that colour.
import { K } from '../catalog.js';

// ---------- shared geometry (plain math, no K needed) ----------
const rndOf = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const turn = (a, b, c) => {
  const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
  const d = (Math.hypot(...u) * Math.hypot(...v)) || 1;
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / d))) * 180 / Math.PI;
};
const plen = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
function at(p, d) {
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (d <= l || i === p.length - 1) { const t = l ? Math.min(1, d / l) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; }
    d -= l;
  }
  return p[p.length - 1];
}
// split a letter stroke at its sharp corners, then cut curves into straight chords
function chords(stroke, segLen) {
  const parts = []; let cur = [stroke[0]];
  for (let i = 1; i < stroke.length; i++) {
    cur.push(stroke[i]);
    if (i < stroke.length - 1 && turn(stroke[i - 1], stroke[i], stroke[i + 1]) > 35) { parts.push(cur); cur = [stroke[i]]; }
  }
  parts.push(cur);
  const out = [];
  for (const p of parts) {
    const L = plen(p); if (L < 0.5) continue;
    const n = Math.max(1, Math.round(L / segLen));
    for (let k = 0; k < n; k++) out.push([at(p, L * k / n), at(p, L * (k + 1) / n)]);
  }
  return out;
}
// clip straight lines to a raster zone: inside runs only (for the model hand)
function clipRuns(lines, Zm, step = 0.5) {
  const inside = (x, y) => { const i = Math.round((x - Zm.x) * Zm.ppc), j = Math.round((y - Zm.y) * Zm.ppc); return i >= 0 && j >= 0 && i < Zm.w && j < Zm.h && Zm.m[j * Zm.w + i]; };
  const out = [];
  for (const [a, b] of lines) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / step));
    let run = [];
    for (let k = 0; k <= n; k++) {
      const q = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      if (inside(q[0], q[1])) run.push(q); else { if (run.length > 3) out.push([run[0], run[run.length - 1]]); run = []; }
    }
    if (run.length > 3) out.push([run[0], run[run.length - 1]]);
  }
  return out;
}

// ---------- 1) Abstrakti ja futuristinen ----------
function abstractBuild(word, region, o = {}) {
  const { Sh, can, st, fillS, traceS, outlineOpts, fitWord, BLACK } = K;
  const L = fitWord(word, { x: region.x + region.w * 0.1, y: region.y + region.h * 0.2, w: region.w * 0.8, h: region.h * 0.5 }, { gap: 2.2, slant: 0.12 });
  const h = L.h, t = Math.max(7, h * 0.22), ow = Math.max(2, t * 0.17);
  const gap = Math.max(t * 0.55, ow * 2 + 3.2);
  const rnd = rndOf(o.seed ?? 77);
  const bars = [], tris = [], dots = [], cuts = [];
  let k = 0;
  for (const s of L.strokes) {
    for (const [a, b] of chords(s, h * 0.42)) {
      const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l0 < 1) continue;
      const ux = (b[0] - a[0]) / l0, uy = (b[1] - a[1]) / l0, nx = -uy, ny = ux;
      cuts.push([a, b]);
      // pull the piece apart: a gap at both ends, a small push off the letter line
      const g = Math.min(gap / 2, l0 * 0.3), push = (rnd() - 0.5) * t * 0.45, ox = nx * push, oy = ny * push;
      const A = [a[0] + ux * g + ox, a[1] + uy * g + oy], B = [b[0] - ux * g + ox, b[1] - uy * g + oy], l = l0 - 2 * g;
      const kind = l < t * 0.9 ? 2 : [0, 1, 0, 2, 1, 0][(k * 5 + (o.seed ?? 0)) % 6];
      const hw = t / 2;
      if (kind === 0) {
        // bar with one slanted cut end
        const sk = Math.min(l * 0.3, t * 0.5) * (k % 2 ? 1 : -1);
        bars.push(Sh.poly([[A[0] + nx * hw + ux * Math.max(0, sk), A[1] + ny * hw + uy * Math.max(0, sk)], [B[0] + nx * hw, B[1] + ny * hw], [B[0] - nx * hw - ux * Math.max(0, -sk), B[1] - ny * hw - uy * Math.max(0, -sk)], [A[0] - nx * hw, A[1] - ny * hw]]));
      } else if (kind === 1) {
        // wedge: wide end on one side, point on the other
        const [W, P] = k % 2 ? [A, B] : [B, A];
        tris.push(Sh.poly([[W[0] + nx * hw * 1.25, W[1] + ny * hw * 1.25], [W[0] - nx * hw * 1.25, W[1] - ny * hw * 1.25], P]));
      } else {
        const r = Math.max(t * 0.42, Math.min(l / 2 + g * 0.3, t * 0.7));
        dots.push(Sh.circle((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, r));
      }
      k++;
    }
  }
  // floating shards above and below the word: the letters fly apart into space
  const xs = L.strokes.flat().map((p) => p[0]), ys = L.strokes.flat().map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) - t / 2, y1 = Math.max(...ys) + t / 2;
  const shards = [];
  const nS = o.shards ?? 5;
  for (let i = 0; i < nS; i++) {
    const cx = x0 + (x1 - x0) * (i + 0.5) / nS + (rnd() - 0.5) * 8, up = i % 2 === 0;
    const cy = up ? y0 - gap - t * 0.55 : y1 + gap + t * 0.55, s = t * (0.5 + rnd() * 0.25);
    const ang = rnd() * Math.PI * 2;
    shards.push(Sh.poly([0, 1, 2].map((j) => [cx + Math.cos(ang + j * 2.2) * s, cy + Math.sin(ang + j * 2.2) * s * 0.8])));
  }
  const barsS = Sh.union(...bars), trisRaw = Sh.union(...tris), dotRaw = Sh.union(...dots, ...shards);
  const trisS = Sh.minus(trisRaw, Sh.grow(barsS, 0.4));
  const dotsS = Sh.minus(dotRaw, Sh.grow(Sh.union(barsS, trisRaw), 0.4));
  const all = Sh.union(barsS, trisRaw, dotRaw);
  // vector lines: long thin straight lines that cut through the composition
  const ym = (y0 + y1) / 2, sl = 0.12;
  const vec = [
    [[x0 - 18, y0 + (y1 - y0) * 0.28], [x1 + 12, y0 + (y1 - y0) * 0.2]],
    [[x0 - 8, y1 - (y1 - y0) * 0.18], [x1 + 20, y1 - (y1 - y0) * 0.26]],
    [[x0 + (x1 - x0) * 0.3 + (ym - y0 + 14) * sl * 3, y0 - 14], [x0 + (x1 - x0) * 0.3 - (y1 + 14 - ym) * sl * 3, y1 + 14]],
    [[x0 + (x1 - x0) * 0.72 + (ym - y0 + 14) * sl * 3, y0 - 14], [x0 + (x1 - x0) * 0.72 - (y1 + 14 - ym) * sl * 3, y1 + 14]],
  ];
  const vecBand = Sh.stroke(vec, 5);
  const shapes = {
    cutBand: Sh.stroke(cuts, 6), bars: barsS, tris: trisS, dots: dotsS, all,
    gBars: Sh.grow(barsS, 2.2), gTris: Sh.grow(trisRaw, 2.2), gDots: Sh.grow(dotRaw, 2.2),
    outline: Sh.minus(Sh.grow(all, ow), all), olc: Sh.grow(all, ow / 2), g2outer: Sh.grow(all, ow + 2.5),
    core: Sh.grow(all, -ow * 0.4), vecBand, gVec: Sh.grow(vecBand, 1.5),
  };
  const C = { sketch: 0, bar: 1, tri: 2, dot: 3, line: 4, vec: 5 }, N = o.names || ['Sininen', 'Oranssi', 'Keltainen'];
  const cans = [can('g5', 'skinny'), can(o.bar || 'c126', 'superfat'), can(o.tri || 'c106', 'nyfat'), can(o.dot || 'c102', 'nyfat'), can(BLACK, 'nyfat'), can('g7', 'skinny')];
  return {
    region, seed: o.seed ?? 61, cans, shapes,
    phases: [
      { title: 'Pilko kirjaimet', goal: 'Jaa jokainen kirjain suoriksi paloiksi. Kaaret muuttuvat suoriksi janoiksi ja kulmat katkeavat. Luettavuus ei ole tässä tavoite.',
        steps: ['Vaalea harmaa, skinny, 10 cm', 'Vedä jokainen jana yhtenä suorana vetona', 'Kaarta ei tehdä kaarena: se on kaksi tai kolme suoraa'],
        tips: ['Abstraktissa kirjain on vain lähtökohta. Muodot ratkaisevat, ei se, saako nimestä selvää.', 'Suorat palat näyttävät heti teknisemmiltä kuin pyöreät kaaret.'],
        show: { lines: [{ polys: cuts, can: C.sketch }] }, model: () => cuts.map((p) => st(C.sketch, p, { cap: 'skinny', dist: 10, speed: 26 })),
        checks: [{ type: 'width', id: 'w', guide: cuts, color: C.sketch, cal: true, w: 2, label: 'Janat' }, { type: 'clean', allow: 'cutBand', base: 'cutBand', color: C.sketch, tol: 0.6 }, { type: 'drips', max: 2 }] },
      { title: 'Palkit', goal: 'Täytä isot palkit. Jätä palojen väliin tyhjää: tila kuuluu muotoon yhtä paljon kuin maali.',
        steps: [`${N[0]} super fat, 15–20 cm`, 'Täytä palkki kerrallaan', 'Vinot päät terävinä: lopeta veto ennen kulmaa'],
        tips: ['Tyhjä rako palojen välissä tekee työstä futuristisen. Jos täytät raon, kirjain palaa takaisin.'],
        show: { zones: [['bars', C.bar]] }, model: (Z) => fillS(Z.bars, C.bar, { step: 2.4 }),
        checks: [{ type: 'cover', zone: 'bars', color: C.bar, need: 0.88, w: 3, label: 'Palkit' }, { type: 'clean', allow: 'gBars', base: 'bars', color: C.bar, tol: 0.25, label: 'Raot tyhjinä' }, { type: 'drips', max: 2 }] },
      { title: 'Kiilat', goal: 'Täytä kolmion muotoiset kiilat toisella värillä. Kärki osoittaa liikkeen suunnan.',
        steps: [`${N[1]} NY Fat, 12–15 cm`, 'Aloita leveästä päästä ja kavenna kohti kärkeä', 'Kärki terävänä: nopea veto ulos'],
        tips: ['Kiilat tuovat liikettä. Tasapainota: kiila vasemmalla, kiila oikealla.'],
        show: { zones: [['tris', C.tri]] }, model: (Z) => fillS(Z.tris, C.tri, { cap: 'nyfat', dist: 14, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'tris', color: C.tri, need: 0.85, w: 3, label: 'Kiilat' }, { type: 'cover', zone: 'bars', color: C.bar, need: 0.85, label: 'Palkit ehjinä' }, { type: 'clean', allow: 'gTris', base: 'tris', color: C.tri, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Ympyrät ja sirut', goal: 'Pyöreät palat ja irralliset sirut kolmannella värillä. Sirut leijuvat sanan ympärillä kuin räjäytyskuvassa.',
        steps: [`${N[2]} NY Fat, 12–15 cm`, 'Ympyrä: kierrä reunaa pitkin ja täytä keskeltä', 'Sirut: pieni kolmio, kolme lyhyttä vetoa'],
        tips: ['Pieniä irtopaloja kannattaa tehdä vähän. Viisi sirua riittää, kymmenen on jo sotkua.'],
        show: { zones: [['dots', C.dot]] }, model: (Z) => fillS(Z.dots, C.dot, { cap: 'nyfat', dist: 13, speed: 24, step: 1.9 }),
        checks: [{ type: 'cover', zone: 'dots', color: C.dot, need: 0.85, w: 3, label: 'Ympyrät ja sirut' }, { type: 'cover', zone: 'bars', color: C.bar, need: 0.85, label: 'Palkit ehjinä' }, { type: 'clean', allow: 'gDots', base: 'dots', color: C.dot, tol: 0.35 }, { type: 'drips', max: 2 }] },
      { title: 'Terävät reunat', goal: 'Musta ohut rajaus jokaisen palan ympäri erikseen. Rako palojen välissä jää näkyviin.',
        steps: ['Musta NY Fat, 6–10 cm', 'Kierrä jokainen pala omana vetonaan', 'Kulmissa pysähdy ja aloita uusi veto'],
        tips: ['Rajaus tekee muodoista kovia ja koneellisia. Älä yhdistä paloja viivalla.'],
        show: { zones: [['outline', C.line]] }, model: (Z) => traceS(Z.olc, C.line, { ...outlineOpts(ow), dist: Math.max(5, outlineOpts(ow).dist - 2) }),
        checks: [{ type: 'cover', zone: 'outline', color: C.line, need: 0.8, w: 3, label: 'Rajaus' }, { type: 'cover', zone: 'core', color: [C.bar, C.tri, C.dot], need: 0.85, label: 'Muodot ehjinä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: C.line, tol: 0.3 }, { type: 'drips', max: 2 }] },
      { title: 'Vektoriviivat', goal: 'Lopuksi pitkät ohuet valkoiset suorat koko sommitelman läpi. Ne sitovat palat yhdeksi kuvaksi.',
        steps: ['Valkoinen skinny, 8–10 cm', 'Katse viivan päässä, ei suuttimessa', 'Yksi suora veto, viiva jatkuu palojen yli'],
        tips: ['Suorat viivat tuovat tekniikan ja nopeuden tunnun. Neljä riittää.'],
        show: { lines: [{ polys: vec, can: C.vec }] }, model: () => vec.map((p) => st(C.vec, p, { cap: 'skinny', dist: 9, speed: 30 })),
        checks: [{ type: 'width', id: 'v', guide: vec, color: C.vec, cal: true, cvOk: 0.35, w: 3, label: 'Viivat' }, { type: 'cover', zone: 'core', color: [C.bar, C.tri, C.dot], need: 0.75, label: 'Muodot näkyvät' }, { type: 'clean', allow: 'gVec', base: 'vecBand', color: C.vec, tol: 0.5 }, { type: 'drips', max: 2 }] },
    ],
  };
}

// ---------- 2) Kaksivärinen needle-fill ----------
function needleFillBuild(word, region, o = {}) {
  const { Sh, can, st, hatch, traceS, contours, bubbleSet, letterZones, dripS, pickPoints } = K;
  const set = bubbleSet(word, region, { slant: 0.06 });
  const Z0 = letterZones(set), h = set.h;
  const xs = set.letters.flat().map((p) => p[0]), ys = set.letters.flat().map((p) => p[1]);
  const bx0 = Math.min(...xs) - set.t, bx1 = Math.max(...xs) + set.t, by0 = Math.min(...ys) - set.t, by1 = Math.max(...ys) + set.t;
  // crisscross: two families of diagonal lines, about 5 cm apart
  const sp = o.spacing ?? Math.max(4.2, h * 0.11), H = by1 - by0, diag = [];
  for (let x = bx0 - H; x <= bx1 + H; x += sp) { diag.push([[x, by0], [x + H, by1]]); diag.push([[x + H, by0], [x, by1]]); }
  const fillIn = Sh.grow(set.fill, -0.8);
  const crossLine = Sh.stroke(diag, 1.1, 'butt');
  const crossBand = Sh.minus(fillIn, Sh.minus(fillIn, crossLine));
  const gapsZ = Sh.minus(Sh.grow(set.fill, -1.6), Sh.stroke(diag, 3.2, 'butt'));
  const rimZ = Sh.minus(Sh.grow(set.fill, 1.1), Sh.grow(set.fill, -0.1));
  const bottom = Sh.minus(Sh.minus(Sh.grow(set.fill, 0.4), Sh.move(set.fill, 0, -1.6)), Sh.rect(0, 0, 400, by0 + H * 0.55));
  const C = { sketch: 0, base: 1, top: 2 }, N = o.names || ['Turkoosi', 'Violetti'];
  const cans = [can('g5', 'skinny'), can(o.base || 'c130', 'needle'), can(o.top || 'c118', 'needle')];
  const nDrips = o.drips ?? 6;
  return {
    region, seed: o.seed ?? 62, cans,
    shapes: { ...Z0, fillIn, crossBand, gapsZ, rimZ, rimC: Sh.grow(set.fill, 0.5), gRim: Sh.grow(set.fill, 3.5), bottom, gAll: Sh.grow(set.fill, 9) },
    data: { dripPts: (Z) => pickPoints(Z.bottom, nDrips) },
    phases: [
      { ...K.P.sketch(C.sketch), title: 'Pelkistetyt kirjaimet', goal: 'Pidä kirjaimet yksinkertaisina: pyöreät, tukevat muodot ilman nuolia ja koukkuja. Ristikko tarvitsee tilaa kirjaimen sisällä.',
        steps: ['Vaalea harmaa, skinny, 10 cm', 'Seuraa katkoviivaa yhtenäisinä vetoina', 'Ei koristeita: pelkkä ääriviiva'],
        tips: ['Mitä yksinkertaisempi kirjain, sitä paremmin kuvio näkyy sen sisällä.'] },
      { title: 'Löysä needle-pohja', goal: 'Sumuta pohjaväri needle-capilla löysästi koko kirjaimen alueelle. Pinnan ei tarvitse peittää: pieni rakeisuus kuuluu tyyliin.',
        steps: [`${N[0]}, needle-cap, 8–12 cm`, 'Nopeat vaakavedot alhaalta ylös', 'Älä jää paikalleen: needle roiskii ja valuu herkästi'],
        tips: ['Needle antaa ohuen, pisteisen jäljen. Sillä tehty pohja näyttää elävältä eikä kiiltävältä levyltä.', 'Pohjan saa vetää vähän reunan yli: reuna siistitään myöhemmin.'],
        show: { zones: [['fill', C.base]] }, model: (Z) => hatch(Z.fill, 1.3).map((p) => st(C.base, p, { cap: 'needle', dist: 9, speed: 13 })),
        checks: [{ type: 'cover', zone: 'fill', color: C.base, need: 0.6, w: 3, label: 'Pohja' }, { type: 'clean', allow: 'gOuter', base: 'fill', color: C.base, tol: 0.3 }, { type: 'drips', max: 3 }] },
      { title: 'Avoin ristikko', goal: 'Toisella värillä ristikkäiset vinoviivat kirjainten sisään. Jätä väliin tilaa, niin pohjaväri näkyy ruutujen läpi.',
        steps: [`${N[1]}, needle-cap, 5–7 cm`, 'Ensin kaikki viivat yhteen suuntaan, sitten ristiin', 'Lopeta viiva kirjaimen reunaan'],
        tips: ['Tasavälinen ristikko näyttää harkitulta. Väli noin kahden sormen leveys.', 'Ristikko jää avoimeksi: jos täytät ruudut, pohja katoaa.'],
        show: { lines: [{ polys: diag, can: C.top, label: 'ristikko' }], zones: [['crossBand', C.top]] },
        model: (Z) => clipRuns(diag, Z.fillIn).map((p) => st(C.top, p, { cap: 'needle', dist: 5, speed: 15 })),
        checks: [{ type: 'cover', zone: 'crossBand', color: C.top, need: 0.6, w: 3, label: 'Ristikko' }, { type: 'cover', zone: 'gapsZ', color: C.base, need: 0.5, w: 2, label: 'Pohja näkyy läpi' }, { type: 'clean', allow: 'gOuter', base: 'crossBand', color: C.top, tol: 0.3 }, { type: 'drips', max: 3 }] },
      { title: 'Reunaviiva', goal: 'Sama toinen väri ohuena viivana kirjainten reunaan. Se rajaa löysän pohjan siistiksi.',
        steps: [`${N[1]}, needle-cap, 4–6 cm`, 'Kierrä jokainen kirjain yhtenäisin vetoin', 'Sisäaukot myös'],
        tips: ['Ohut reuna sopii kevyeen fillin: paksu musta outline tekisi työstä raskaan.'],
        show: { zones: [['rimZ', C.top]] }, model: (Z) => traceS(Z.rimC, C.top, { cap: 'needle', dist: 5, speed: 11 }),
        checks: [{ type: 'cover', zone: 'rimZ', color: C.top, need: 0.55, w: 3, label: 'Reuna' }, { type: 'cover', zone: 'gapsZ', color: C.base, need: 0.5, label: 'Pohja näkyy yhä' }, { type: 'clean', allow: 'gRim', base: 'rimZ', color: C.top, tol: 0.3 }, { type: 'drips', max: 3 }] },
      { title: 'Valumat reunasta', goal: 'Tee toisella värillä valumat kirjainten alareunaan merkittyihin kohtiin. Ne valuvat reunasta alas kuin maali olisi vielä märkää.',
        steps: [`${N[1]}, vaihda NY Fat (E), 5–6 cm`, 'Vie purkki merkkiin, paina ja pidä paikallaan puoli sekuntia', 'Eri pituiset valumat näyttävät luonnollisilta'],
        tips: ['Valumat vain alareunaan: ylhäältä lähtevä valuma kulkisi kirjaimen yli.', 'Muutama valuma riittää. Liika näyttää vahingolta.'],
        show: { dots: 'dripPts' }, model: (Z, D) => D.dripPts.map((p) => dripS(C.top, p, { cap: 'nyfat', dist: 5 })),
        checks: [{ type: 'drips', min: Math.max(2, nDrips - 1), max: nDrips + 4, w: 3 }, { type: 'dots', points: 'dripPts', color: C.top, r: 2, label: 'Valumakohdat' }, { type: 'clean', allow: 'gAll', base: 'rimZ', color: C.top, tol: 0.6 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p3-needlefill', track: 'path', level: 3, title: 'Kaksivärinen needle-fill', short: 'Löysä needle-pohja, avoin ristikko toisella värillä ja valumat reunasta.',
      build: () => needleFillBuild('LUMO', K.box(290, 135)) },
    { id: 'p4-abstrakti', track: 'path', level: 4, title: 'Abstrakti ja futuristinen', short: 'Kirjaimet palasiksi: palkit, kiilat, ympyrät, tyhjä tila ja vektoriviivat.',
      build: () => abstractBuild('ZETA', K.box(310, 150), { seed: 3 }) },
  ],
  styles: [
    { id: 's-abstrakti', track: 'style', title: 'Abstrakti ja futuristinen', short: 'Oma nimi geometrisiksi paloiksi. Arvio katsoo muotoja, ei luettavuutta.',
      build: (ctx) => abstractBuild(ctx.word, K.box(310, 150), { seed: 5, bar: 'c128', tri: 'c114', dot: 'c142', names: ['Tummansininen', 'Pinkki', 'Lime'] }) },
    { id: 's-needlefill', track: 'style', title: 'Kaksivärinen needle-fill', short: 'Oma nimi: needle-pohja, ristikko, ohut reuna ja valumat.',
      build: (ctx) => needleFillBuild(ctx.word, K.box(290, 135), { base: 'c102', top: 'c122', names: ['Keltainen', 'Indigo'] }) },
  ],
  after: { 'p3-fade': ['p3-needlefill'], 'p4-wildfull': ['p4-abstrakti'] },
  styleAfter: { 's-piece': ['s-needlefill'], 's-wildfull': ['s-abstrakti'] },
  groups: { 'p3-needlefill': 'Piecet', 'p4-abstrakti': 'Wildstyle', 's-abstrakti': 'Piecet ja wildstyle', 's-needlefill': 'Piecet ja wildstyle' },
  styleGroups: [],
};
