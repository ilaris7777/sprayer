// Lesson pack 'kuutio3d': two-point perspective 3D and the cube 3D.
// Helpers come from K at build time (catalog.js imports this pack, so K is ready only inside build()).
import { K } from '../catalog.js';

// split a polyline into short pieces so a warp keeps it smooth
function densify(p, step = 2) {
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
  }
  return out;
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const thin = (pts, c, o = {}) => K.st(c, pts, { cap: o.cap ?? 'skinny', dist: o.dist ?? 9, speed: o.speed ?? 22 });

// ---------- 1: two vanishing points ----------
function twoPointBuild(word, region) {
  const { Sh, st, can, fillS, traceS, outlineOpts, fitWord, BLACK } = K;
  const hy = region.y + 16;                                    // horizon high up: off centre
  const vL = [region.x + 4, hy], vR = [region.x + region.w - 4, hy];
  const L = fitWord(word, { x: region.x + region.w * 0.24, y: region.y + 66, w: region.w * 0.52, h: 74 }, { gap: 3.6 });
  const h = L.h, t = h * 0.2, ow = Math.max(2.4, h * 0.045), pad = h * 0.15;
  const n = L.letters.length, m = Math.max(1, Math.floor(n / 2));
  const xc = n > 1 ? (L.letters[m - 1].x1 + L.letters[m].x0) / 2 : L.letters[0].x1 + t;
  const ys = L.strokes.flat().map((q) => q[1]), xs = L.strokes.flat().map((q) => q[0]);
  const cy0 = Math.min(...ys) - t / 2 - pad, cy1 = Math.max(...ys) + t / 2 + pad;
  const xl = Math.min(...xs) - t / 2 - pad * 0.7, xr = Math.max(...xs) + t / 2 + pad * 0.7;
  // frame edges: from the corner line's ends toward the vanishing point on that side
  const edgeY = (x, y0) => { const v = x < xc ? vL : vR; return y0 + (v[1] - y0) * (x - xc) / (v[0] - xc); };
  const warp = ([x, y]) => { const s = (y - cy0) / (cy1 - cy0), a = edgeY(x, cy0), b = edgeY(x, cy1); return [x, a + s * (b - a)]; };
  const fac = (x) => (edgeY(x, cy1) - edgeY(x, cy0)) / (cy1 - cy0);
  const parts = L.letters.map((lt, i) => {
    const cx = (lt.x0 + lt.x1) / 2, f = fac(cx), polys = lt.strokes.map((p) => densify(p).map(warp));
    const S = Sh.stroke(polys, t * (0.55 + 0.45 * f), 'square', 'miter');
    return { S, O: Sh.grow(S, ow), polys, left: i < m, cx, f };
  });
  const S = Sh.union(...parts.map((p) => p.S)), O = Sh.union(...parts.map((p) => p.O));
  // 3D: each half goes toward its own vanishing point
  const dep = 0.1;
  const OL = Sh.union(...parts.filter((p) => p.left).map((p) => p.O)), OR = Sh.union(...parts.filter((p) => !p.left).map((p) => p.O));
  const d3 = Sh.minus(Sh.union(Sh.toward(OL, vL[0], vL[1], dep, 16), Sh.toward(OR, vR[0], vR[1], dep, 16)), O);
  const tops = parts.map((p) => {
    const v = p.left ? vL : vR, cy = edgeY(p.cx, (cy0 + cy1) / 2), dx = (v[0] - p.cx) * dep, dy = (v[1] - cy) * dep;
    return Sh.minus(Sh.extrude(p.O, 0, dy, 12), Sh.move(p.O, dx, 0));
  });
  const top = Sh.minus(d3, Sh.minus(d3, Sh.union(...tops))), side = Sh.minus(d3, top);
  const all = Sh.union(O, d3);
  // guide lines
  const horizon = [vL, vR], corner = [[xc, cy0], [xc, cy1]];
  const ends = [[[xl, edgeY(xl, cy0)], [xl, edgeY(xl, cy1)]], [[xr, edgeY(xr, cy0)], [xr, edgeY(xr, cy1)]]];
  const rays = [[[xc, cy0], ends[0][0]], [[xc, cy1], ends[0][1]], [[xc, cy0], ends[1][0]], [[xc, cy1], ends[1][1]]];
  const toVp = [[ends[0][0], vL], [ends[0][1], vL], [ends[1][0], vR], [ends[1][1], vR]];
  const frame = [...rays, ...ends];
  const base = [{ polys: [horizon], faint: true, label: 'horisontti' }];
  const frameShow = [...base, { polys: [corner, ...frame], faint: true }];
  const shapes = {
    fill: S, outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), fillCore: Sh.grow(S, -ow * 0.5), gOuter: Sh.grow(O, 1.5),
    d3, top, side, gAll: Sh.grow(all, 2.5), d3line: Sh.minus(Sh.grow(all, ow * 0.9), all), d3c: Sh.grow(all, ow * 0.45), gAll2: Sh.grow(all, ow + 2.5),
    ln1: Sh.stroke([horizon, corner], 4), g1: Sh.stroke([horizon, corner], 7), ln2: Sh.stroke(frame, 4), g2: Sh.grow(Sh.stroke([...frame, corner], 4), 3),
    line: Sh.union(Sh.minus(O, S), Sh.minus(Sh.grow(all, ow * 0.9), all)),
  };
  const cans = [can('c130', 'superfat'), can('c131', 'nyfat'), can('c132', 'nyfat'), can(BLACK, 'nyfat'), can('c105', 'skinny')];
  return {
    region, cans, shapes, data: { vp: [vL, vR] },
    phases: [
      { title: 'Horisontti ja kulma', goal: 'Vedä horisontti pakopisteestä toiseen ja sen alle pystysuora kulmaviiva. Kulma on kuution lähin särmä.',
        steps: ['Vaalea skinny, 8–10 cm', 'Horisontti yhtenä pitkänä vetona', 'Kulmaviiva suoraan alas, ei kallistusta'],
        tips: ['Horisontti ylhäällä tarkoittaa, että katsot kuutiota yläviistosta.', 'Pakopisteet kauas toisistaan, muuten kuutio vääristyy.'],
        show: { lines: [{ polys: [horizon], can: 4, label: 'horisontti' }, { polys: [corner], can: 4, label: 'kulma' }], dots: 'vp' },
        model: () => [thin(horizon, 4, { speed: 30 }), thin(corner, 4)],
        checks: [{ type: 'width', id: 'h', guide: [horizon], color: 4, cal: true, w: 2, name: 'Horisontti' }, { type: 'width', id: 'c', guide: [corner], color: 4, cal: true, w: 2, name: 'Kulmaviiva' }, { type: 'clean', allow: 'g1', base: 'ln1', color: 4, tol: 0.6 }] },
      { title: 'Särmät pakopisteisiin', goal: 'Vedä kulman ylä- ja alapäästä särmät kohti pakopisteitä. Vasen puoli vasempaan pisteeseen, oikea oikeaan. Sulje laatikko pystyviivoilla.',
        steps: ['Sama skinny', 'Tähtää pakopisteeseen, mutta pysähdy laatikon reunaan', 'Lopuksi kaksi pystyviivaa päätyihin'],
        tips: ['Alasärmät kallistuvat jyrkemmin kuin yläsärmät, koska ne ovat kauempana horisontista.', 'Laatikko on kirjainten raami: sen sisään mahtuu koko sana.'],
        show: { lines: [...base, { polys: toVp, faint: true }, { polys: frame, can: 4 }], dots: 'vp' },
        model: () => frame.map((p) => thin(p, 4)),
        checks: [{ type: 'width', id: 'r', guide: frame, color: 4, cal: true, w: 3, name: 'Särmät' }, { type: 'clean', allow: 'g2', base: 'ln2', color: 4, tol: 0.6 }] },
      { ...K.P.fill(0), title: 'Kirjaimet laatikkoon', goal: 'Täytä kirjaimet laatikon sisään. Rakenne ensin: kirjaimen on näytettävä kirjaimelta, vaikka perspektiivi joustaa vähän.',
        steps: ['Turkoosi, Super Fat', 'Pystyrungot pysyvät pystyssä', 'Vaakaviivat kallistuvat samaan suuntaan kuin särmät'],
        tips: ['Kirjaimet pienenevät pakopistettä kohti.', 'Jos perspektiivi ja luettavuus riitelevät, luettavuus voittaa.'],
        show: { zones: [['fill', 0]], lines: frameShow, dots: 'vp' } },
      { title: '3D valon puolelle', goal: 'Valo tulee ylhäältä. Kirjainten yläpinnat saavat keskisävyn. 3D lähtee vasemmalla vasempaan ja oikealla oikeaan pakopisteeseen.',
        steps: ['Tumma turkoosi, NY Fat 12–15 cm', 'Täytä vain merkityt yläpinnat'],
        tips: ['Särmät kulkevat aina oman puolensa pakopisteeseen.', 'Valoon päin oleva pinta on vaaleampi.'],
        show: { zones: [['top', 1]], lines: base, dots: 'vp' }, model: (Z) => fillS(Z.top, 1, { cap: 'nyfat', dist: 13, speed: 26, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'top', color: 1, need: 0.8, w: 3, label: 'Yläpinnat' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Fill ehjä' }, { type: 'clean', allow: 'gAll', base: 'top', color: 1, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: '3D varjon puolelle', goal: 'Valosta poispäin kääntyvät sivut ovat tummimpia. Täytä loput 3D-pinnat syvällä sävyllä.',
        steps: ['Syvä turkoosi, NY Fat', 'Täytä merkityt sivupinnat'], tips: ['Kolme sävyä: valaistu etupinta, keskisävy ylhäällä, tummin sivuilla.'],
        show: { zones: [['side', 2]], lines: base, dots: 'vp' }, model: (Z) => fillS(Z.side, 2, { cap: 'nyfat', dist: 13, speed: 26, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'side', color: 2, need: 0.8, w: 3, label: 'Sivupinnat' }, { type: 'cover', zone: 'top', color: 1, need: 0.7, label: 'Yläpinnat ehjinä' }, { type: 'clean', allow: 'gAll', base: 'side', color: 2, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Outline koko kappaleelle', goal: 'Vedä musta outline kirjainten ympärille ja 3D:n ulkoreunaan. Nyt kuutio näyttää kääntyvän kulman ympäri.',
        steps: ['Musta NY Fat, 8–15 cm', 'Ensin kirjaimet, sitten 3D:n ulkoreuna'], tips: ['Sama viivan paksuus joka puolella.'],
        show: { zones: [['line', 3]], lines: base, dots: 'vp' }, model: (Z) => [...traceS(Z.olc, 3, outlineOpts(ow)), ...traceS(Z.d3c, 3, outlineOpts(ow))],
        checks: [{ type: 'cover', zone: 'outline', color: 3, need: 0.8, w: 3, label: 'Outline' }, { type: 'cover', zone: 'd3line', color: 3, need: 0.75, w: 2, label: 'Reunaviiva' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Fill ehjä' }, { type: 'clean', allow: 'gAll2', base: 'line', color: 3, tol: 0.3 }, { type: 'drips', max: 2 }] },
    ],
  };
}

// ---------- 2: one big cube split into letter sections ----------
function cubeBuild(word, region) {
  const { Sh, st, can, fillS, traceS, outlineOpts, fitWord, hatch, seeded, brokenPath, BLACK } = K;
  const n = word.length, fw = Math.min(250, 34 + n * 38), fh = 96;
  const x0 = region.x + 12, y0 = region.y + 60;
  const vp = [x0 + fw + 64, region.y + 6], k = 0.24;
  const back = (p) => lerp(p, vp, k);
  const FTL = [x0, y0], FTR = [x0 + fw, y0], FBR = [x0 + fw, y0 + fh], FBL = [x0, y0 + fh];
  const BTL = back(FTL), BTR = back(FTR), BBR = back(FBR);
  const front = Sh.poly([FTL, FTR, FBR, FBL]), topF = Sh.poly([FTL, FTR, BTR, BTL]), right = Sh.poly([FTR, FBR, BBR, BTR]);
  const cube = Sh.union(front, topF, right);
  const cw = fw / n;
  const letters = [...word].map((ch, i) => {
    const cell = { x: x0 + i * cw, y: y0, w: cw, h: fh };
    const L = fitWord(ch, { x: cell.x + cw * 0.16, y: cell.y + fh * 0.17, w: cw * 0.62, h: fh * 0.58 }, { gap: 3 });
    return { cell, L };
  });
  const h = Math.min(...letters.map((l) => l.L.h)), t = h * 0.22, ow = Math.max(2.2, h * 0.05);
  const S = Sh.union(...letters.map((l) => Sh.stroke(l.L.strokes, t, 'square', 'miter'))), O = Sh.grow(S, ow);
  // the letters' depth goes toward the same vanishing point, kept inside each section
  const deep = Sh.minus(Sh.union(...letters.map((l) => {
    const So = Sh.grow(Sh.stroke(l.L.strokes, t, 'square', 'miter'), ow), cellR = Sh.rect(l.cell.x + 1.5, l.cell.y + 1.5, cw - 3, fh - 3);
    const sweep = Sh.toward(So, vp[0], vp[1], 0.09, 14);
    return Sh.minus(sweep, Sh.minus(sweep, cellR));
  })), O);
  const frontBg = Sh.minus(front, Sh.grow(Sh.union(O, deep), 0.3));
  const dark = Sh.union(right, deep);
  // guides
  const horizon = [[region.x + 2, vp[1]], [region.x + region.w - 2, vp[1]]];
  const cubeLines = [[FTL, FTR, FBR, FBL, FTL], [FTL, BTL, BTR, BBR, FBR], [FTR, BTR]];
  const divs = Array.from({ length: n - 1 }, (_, i) => { const x = x0 + (i + 1) * cw; return [[x, y0 + fh], [x, y0], back([x, y0])]; });
  const toVp = [[FTL, vp], [FTR, vp], [FBR, vp]];
  const base = [{ polys: [horizon], faint: true, label: 'horisontti' }];
  const cubeShow = [...base, { polys: [...cubeLines, ...divs], faint: true }];
  // worn edges: broken white needle lines along the lit edges, mist over the faces
  const lit = [[FBL, FTL, FTR], [FTL, BTL, BTR]];
  const rnd = seeded(77);
  const worn = lit.flatMap((p) => brokenPath(densify(p, 1.5), rnd, 5, 12, 3)).map((p) => p.map(([x, y]) => [x + 1.6, y + 1.6]));
  // cracks: short zigzags from the cube's edges inward
  const crk = seeded(31), cracks = [];
  for (let i = 0; i < Math.max(2, Math.ceil(n / 2)); i++) {
    const sx = x0 + cw * (i * 2 + 0.5 + crk() * 0.8) * (n > 1 ? 1 : 0.5), sy = y0 + fh;
    const p = [[Math.min(sx, x0 + fw - 4), sy - 1]];
    for (let j = 0; j < 3; j++) { const q = p[p.length - 1]; p.push([q[0] + (crk() - 0.5) * 6, q[1] - 4 - crk() * 3]); }
    cracks.push(p);
  }
  const rc = [FTR[0] + (BTR[0] - FTR[0]) * 0.5, FTR[1] + 2];
  cracks.push([rc, [rc[0] + 2, rc[1] + 5], [rc[0] - 0.5, rc[1] + 10], [rc[0] + 2.5, rc[1] + 15]]);
  const cubeEdge = Sh.minus(Sh.grow(cube, ow), cube);
  const border = Sh.minus(Sh.grow(cube, ow + 5.5), Sh.grow(cube, ow + 1.5));
  const shapes = {
    fill: S, outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), fillCore: Sh.grow(S, -ow * 0.5), gOuter: Sh.grow(O, 1.5),
    topF, frontBg, dark, right, deep, cube, gCube: Sh.grow(cube, 2.5), cubeEdge, cubeC: Sh.grow(cube, ow / 2),
    ln1: Sh.stroke(cubeLines, 3), g1: Sh.stroke(cubeLines, 9), ln2: Sh.stroke(divs, 3), g2: Sh.stroke(divs, 9),
    wornZ: Sh.stroke(worn, 1.6), gWorn: Sh.grow(cube, 3), crackZ: Sh.stroke(cracks, 1.6),
    lineAll: Sh.union(Sh.minus(O, S), cubeEdge, Sh.stroke(cracks, 2)), gLine: Sh.grow(Sh.union(cube, Sh.stroke(cracks, 2)), ow + 2.5),
    border, borderC: Sh.grow(cube, ow + 3.5), gBorder: Sh.grow(cube, ow + 8.5),
  };
  const cans = [can('c126', 'superfat'), can('g6', 'nyfat'), can('g4', 'nyfat'), can('g2', 'nyfat'), can(BLACK, 'nyfat'), can('g7', 'needle'), can('c105', 'needle')];
  return {
    region, cans, shapes, data: { vp: [vp] },
    phases: [
      { title: 'Iso kuutio needlellä', goal: 'Piirrä yksi iso kuutio ohuella needle-viivalla. Etupinta on suorakulmio, katto ja kylki pakenevat samaan pakopisteeseen.',
        steps: ['Vaalea purkki, needle-cap', '4–6 cm etäisyys ja reipas vauhti', 'Ensin etupinta, sitten katto ja kylki pakopistettä kohti'],
        tips: ['Needle tekee terävän viivan, mutta roiskii jos liikut hitaasti.', 'Kaikki takasärmät osoittavat samaan pisteeseen.'],
        show: { lines: [...base, { polys: toVp, faint: true }, { polys: cubeLines, can: 6 }], dots: 'vp' },
        model: () => cubeLines.map((p) => thin(p, 6, { cap: 'needle', dist: 6, speed: 24 })),
        checks: [{ type: 'width', id: 'k', guide: cubeLines, color: 6, cal: true, cvOk: 0.22, w: 3, name: 'Kuution särmät' }, { type: 'clean', allow: 'g1', base: 'ln1', color: 6, tol: 0.7 }] },
      { title: 'Lohko jokaiselle kirjaimelle', goal: 'Jaa kuutio pystyviivoilla yhtä leveisiin lohkoihin, yksi per kirjain. Katolla viiva jatkuu kohti samaa pakopistettä.',
        steps: ['Sama needle', 'Pystyviiva alhaalta ylös', 'Katolla käänny pakopisteeseen'],
        tips: ['Kaikki lohkot samassa perspektiivissä: silloin ne näyttävät yhdeltä kappaleelta.'],
        show: { lines: [...base, { polys: cubeLines, faint: true }, { polys: divs.length ? divs : [[FTL, FTL]], can: 6 }], dots: 'vp' },
        model: () => divs.map((p) => thin(p, 6, { cap: 'needle', dist: 5, speed: 30 })),
        checks: divs.length ? [{ type: 'width', id: 'd', guide: divs, color: 6, cal: true, cvOk: 0.22, w: 3, name: 'Lohkoviivat' }, { type: 'clean', allow: 'g2', base: 'ln2', color: 6, tol: 1.2 }] : [{ type: 'drips', max: 2 }] },
      { ...K.P.fill(0), title: 'Kirjaimet lohkoihin', goal: 'Täytä yksi kirjain jokaiseen lohkoon. Jätä kirjaimen ympärille tilaa: siihen tulee harmaa pinta.',
        steps: ['Sininen, Super Fat', 'Kirjain keskelle lohkoa', 'Vaakavedoin alhaalta ylös'],
        tips: ['Kaikki kirjaimet samankokoisia, niin kuutio pysyy rauhallisena.'],
        show: { zones: [['fill', 0]], lines: cubeShow, dots: 'vp' } },
      { title: 'Vaalein harmaa kattoon', goal: 'Valo tulee ylhäältä. Kuution katto saa vaaleimman harmaan.',
        steps: ['Vaaleanharmaa, NY Fat 12–15 cm', 'Täytä katto reunasta reunaan'], tips: ['Harmaat sävyt tekevät kuutiosta kiven näköisen.'],
        show: { zones: [['topF', 1]], lines: cubeShow, dots: 'vp' }, model: (Z) => fillS(Z.topF, 1, { cap: 'nyfat', dist: 13, speed: 28, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'topF', color: 1, need: 0.85, w: 3, label: 'Katto' }, { type: 'clean', allow: 'gCube', base: 'topF', color: 1, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Keskiharmaa etupintaan', goal: 'Täytä etupinta kirjainten ympäriltä keskiharmaalla. Jätä kirjainten 3D-kohdat vielä tyhjiksi.',
        steps: ['Harmaa, NY Fat 10–12 cm', 'Lähempää kirjainten reunoilla', 'Älä osu kirjaimiin'], tips: ['Tarkkuus kirjainten vieressä säästää outlinen vaivaa.'],
        show: { zones: [['frontBg', 2]], lines: cubeShow, dots: 'vp' }, model: (Z) => fillS(Z.frontBg, 2, { cap: 'nyfat', dist: 11, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'frontBg', color: 2, need: 0.8, w: 3, label: 'Etupinta' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gCube', base: 'frontBg', color: 2, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Tummin syvimpiin kohtiin', goal: 'Tummin harmaa kuution varjokylkeen ja kirjainten syvennyksiin. Syvyys osoittaa samaan pakopisteeseen.',
        steps: ['Tummanharmaa, NY Fat', 'Kylki ensin, sitten syvennykset kirjainten viereen'], tips: ['Mitä syvempi kohta, sitä tummempi sävy.'],
        show: { zones: [['dark', 3]], lines: base, dots: 'vp' }, model: (Z) => fillS(Z.dark, 3, { cap: 'nyfat', dist: 11, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'right', color: 3, need: 0.85, w: 2, label: 'Kylki' }, { type: 'cover', zone: 'deep', color: 3, need: 0.75, w: 2, label: 'Syvennykset' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gCube', base: 'dark', color: 3, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Kuluneet reunat ja sumu', goal: 'Valkoinen needle katkonaisesti valoisiin reunoihin, niin kuutio näyttää kuluneelta. Lopuksi kevyt needle-sumu kaukaa pinnoille.',
        steps: ['Valkoinen, needle-cap 4–6 cm', 'Lyhyitä pätkiä reunaa pitkin', 'Sumu: 25–30 cm, nopea liike, vain vähän maalia'],
        tips: ['Kulunut reuna saa kiven tuntumaan vanhalta.', 'Sumu on pintarakenne, ei maalikerros.'],
        show: { zones: [['wornZ', 5]], lines: base, dots: 'vp' },
        model: (Z) => [...worn.map((p) => st(5, p, { cap: 'needle', dist: 6, speed: 14 })), ...hatch(Z.cube, 9).map((p) => st(5, p, { cap: 'needle', dist: 28, speed: 70, flow: 0.25 }))],
        checks: [{ type: 'cover', zone: 'wornZ', color: 5, need: 0.25, w: 3, label: 'Kuluneet reunat' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.8, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gWorn', base: 'wornZ', color: 5, tol: 1.5 }, { type: 'drips', max: 2 }] },
      { title: 'Outline ja halkeamat', goal: 'Musta outline kirjaimiin ja kuution ulkoreunaan. Sitten muutama halkeama reunoista sisäänpäin.',
        steps: ['Musta NY Fat, 8–12 cm', 'Kirjaimet ensin, sitten kuution reuna', 'Halkeamat needlellä (E vaihtaa capin): lyhyt siksak'],
        tips: ['Pari halkeamaa riittää. Liian monta tekee kivestä murskaa.'],
        show: { zones: [['lineAll', 4]], lines: base, dots: 'vp' },
        model: (Z) => [...traceS(Z.olc, 4, outlineOpts(ow)), ...traceS(Z.cubeC, 4, outlineOpts(ow)), ...cracks.map((p) => st(4, p, { cap: 'needle', dist: 6, speed: 12 }))],
        checks: [{ type: 'cover', zone: 'outline', color: 4, need: 0.8, w: 3, label: 'Outline' }, { type: 'cover', zone: 'cubeEdge', color: 4, need: 0.75, w: 2, label: 'Kuution reuna' }, { type: 'cover', zone: 'crackZ', color: 4, need: 0.4, w: 1, label: 'Halkeamat' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.8, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gLine', base: 'lineAll', color: 4, tol: 0.4 }, { type: 'drips', max: 2 }] },
      { title: 'Reunus (valinnainen)', goal: 'Halutessasi vedä vaalea reunus koko kuution ympärille. Se irrottaa kuution seinästä. Voit myös jättää sen pois.',
        steps: ['Vaaleanharmaa, NY Fat 14–16 cm', 'Kierrä kuutio tasaisena kaistana, pieni rako outlineen'], tips: ['Reunus tehdään viimeisenä.'],
        show: { zones: [['border', 1]], lines: base, dots: 'vp' }, model: (Z) => traceS(Z.borderC, 1, { cap: 'nyfat', dist: 14, speed: 20 }),
        checks: [{ type: 'cover', zone: 'border', color: 1, need: 0.75, w: 3, label: 'Reunus' }, { type: 'clean', allow: 'gBorder', base: 'border', color: 1, tol: 0.35 }, { type: 'drips', max: 2 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p3-3d-2pp', track: 'path', level: 3, title: 'Kahden pakopisteen 3D', short: 'Horisontti, kaksi pakopistettä ja kulmaviiva: sana kääntyy kulman ympäri.',
      build: () => twoPointBuild('KULMA', K.box(388, 188)) },
    { id: 'p3-kuutio', track: 'path', level: 3, title: 'Kuutio-3D', short: 'Yksi iso kuutio, lohko per kirjain ja harmaat sävyt syvyyteen.',
      build: () => cubeBuild('KIVI', K.box(300, 180)) },
  ],
  styles: [
    { id: 's-3d-2pp', track: 'style', title: 'Kahden pakopisteen 3D', short: 'Oma nimi kuution kulmalle, 3D kahteen pakopisteeseen.', build: (ctx) => twoPointBuild(ctx.word, K.box(388, 188)) },
    { id: 's-kuutio', track: 'style', title: 'Kuutio-3D', short: 'Oma nimi isoon harmaaseen kuutioon, kirjain per lohko.', build: (ctx) => cubeBuild(ctx.word, K.box(Math.min(390, 140 + ctx.word.length * 38), 180)) },
  ],
  after: { 'p3-3d-persp': ['p3-3d-2pp', 'p3-kuutio'] },
  styleAfter: { 's-3d-persp': ['s-3d-2pp', 's-kuutio'] },
  groups: { 'p3-3d-2pp': '3D-sarja', 'p3-kuutio': '3D-sarja', 's-3d-2pp': 'Block ja 3D', 's-kuutio': 'Block ja 3D' },
  styleGroups: [],
};
