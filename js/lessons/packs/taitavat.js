// Lesson pack: Surface, composition, colour, budget and timed lessons. Format in index.js.
// What the game judges elsewhere but never taught: where a piece sits on its wall, how each surface takes paint,
// a small palette, one direction of light, a paint budget and the clock.
import { K } from '../catalog.js';
import { bakeWall, SURFACE_BY_ID } from '../../surfaces/index.js';

// ---------- helpers ----------
// The model picture and the thumbnail are painted on the same piece of wall the player gets, because the pipe, the lamp,
// the ribs or the joints are what the lesson is about. ppc = pixels per cm, live = the wall on the stage right now.
const wallFor = (id, seed, region) => (ppc, live) => {
  const same = live && live.id === id && live.seed === seed && live.ppc === ppc;
  const w = same ? live : bakeWall(SURFACE_BY_ID[id], Math.round(400 * ppc), Math.round(200 * ppc), ppc, seed);
  const x0 = Math.round(region.x * ppc), y0 = Math.round(region.y * ppc), W = Math.round(region.w * ppc), H = Math.round(region.h * ppc), N = w.W * w.H, out = { ...w, W, H };
  for (const [k, a] of Object.entries(w)) {
    if (!ArrayBuffer.isView(a) || a.length % N) continue; // per-pixel layers: height, light, grain, hotspots
    const n = a.length / N, b = new a.constructor(W * H * n);
    for (let y = 0; y < H; y++) { const s = ((y0 + y) * w.W + x0) * n; b.set(a.subarray(s, s + W * n), y * W * n); }
    out[k] = b;
  }
  return out;
};
const onWall = (wall, seed, region) => ({ region, wall, seed, wallFor: wallFor(wall, seed, region) });
// prep painting with crisp edges: tape around the shape S, spray its raster R solid, peel
const taped = (S, R, c, o = {}) => [{ mask: K.Sh.minus(K.Sh.rect(0, 0, 400, 200), S) }, ...K.fillS(R, c, { pad: 2, step: 2.6, ...o }), { unmask: true }];
// smooth curve through points (Catmull-Rom); closed: back to the start
const curve = (p, closed = false, n = 7) => {
  const N = p.length, at = (i) => (closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]), out = [];
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  }
  out.push(closed ? out[0].slice() : p[N - 1].slice());
  return out;
};
// the parts of the lines that stay r cm away from every other line: widths are measured where strokes don't cross
const apart = (polys, r) => polys.flatMap((p, k) => {
  const seg = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(q[0] - a[0] - dx * u, q[1] - a[1] - dy * u); };
  const free = (q) => polys.every((o, j) => j === k || o.every((b, i) => !i || seg(q, o[i - 1], b) > r)), out = []; let run = [];
  for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const q = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; if (free(q)) run.push(q); else { if (run.length > 5) out.push(run); run = []; } } }
  if (run.length > 5) out.push(run);
  return out;
});
// vertical fill passes over a raster (K.hatch runs sideways)
const down = (R, step, o = {}) => {
  const m = new Uint8Array(R.w * R.h); for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) m[x * R.h + y] = R.m[y * R.w + x];
  return K.hatch({ w: R.h, h: R.w, ppc: R.ppc, m, x: R.y, y: R.x }, step, o).map((p) => p.map(([a, b]) => [b, a]));
};
const len = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };

// Letters with their own thickness and gap, fitted into a box with outline and shadow counted in. t, ow and shadow are shares of
// the letter height, gap is the space between two outlines in the same measure (negative: outlines overlap).
function letters(word, bx, o = {}) {
  const { Sh, layoutWord } = K, t = o.t ?? 0.34, ow = o.ow ?? 0.055, sd = o.shadow || [0, 0], cap = o.cap ?? 'round', join = o.join ?? 'round';
  const opt = { gap: (t + 2 * ow + (o.gap ?? 0)) * 10, slant: o.slant ?? 0, sx: o.sx ?? 1 }, one = layoutWord(word, { ...opt, h: 1 }).w;
  const h = Math.min(bx.w / (one + t + 2 * ow + sd[0]), bx.h / (1 + t + 2 * ow + sd[1])), T = t * h, W = ow * h;
  const x = bx.x + (bx.w - (one + sd[0]) * h) / 2, y = bx.y + (bx.h - (1 + sd[1]) * h) / 2;
  const L = layoutWord(word, { ...opt, h, x, y }), S = Sh.stroke(L.strokes, T, cap, join), O = Sh.grow(S, W);
  return {
    L, h, t: T, ow: W, letters: L.strokes, x, y, fill: S, outer: O, outline: Sh.minus(O, S), olc: Sh.grow(S, W / 2), sketch: Sh.minus(Sh.grow(S, 1.2), Sh.grow(S, -1.2)),
    hl: Sh.minus(Sh.rim(S, h * 0.075), Sh.rim(S, h * 0.03)), hlc: Sh.rim(S, h * 0.05),
    ...(o.shadow ? { shadow: Sh.minus(Sh.extrude(O, sd[0] * h, sd[1] * h), O) } : {}),
  };
}

// ---------- level 1: place on the wall ----------
function seina() {
  const { box, can, st, Sh, rollRect, tool } = K;
  const region = box(260, 130), pn = { x: 84, y: 48, w: 232, h: 104 }, m = 14; // the painted panel, and a hand's width of margin inside it
  const f = { x0: pn.x + m, x1: pn.x + pn.w - m, y0: pn.y + m, y1: pn.y + pn.h - m };
  const frame = [[f.x0, f.y0], [f.x1, f.y0], [f.x1, f.y1], [f.x0, f.y1], [f.x0, f.y0]];
  const sides = frame.slice(1).map((q, i) => { const p = frame[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = (k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; return [t(4 / l), t(1 - 4 / l)]; }); // corners are left out of the width
  const T = [curve([[108, 79], [128, 74], [161, 76]]), curve([[138, 76], [135, 98], [129, 119]])], I = [curve([[173, 73], [171, 97], [166, 119]])];
  const Lk = [curve([[195, 73], [191, 97], [189, 114], [200, 119], [227, 114]])], A = [curve([[233, 119], [246, 97], [258, 73]]), curve([[258, 73], [267, 95], [276, 119]]), curve([[239, 105], [262, 102], [291, 94]])];
  const tag = [...T, ...I, ...Lk, ...A], under = curve([[f.x0 + 9, f.y1 - 9], [190, f.y1 - 7], [f.x1 - 9, f.y1 - 10]]);
  const marks = [[138, 76], [129, 119], [173, 73], [166, 119], [195, 73], [189, 117], [258, 73], [276, 119]];
  return {
    region, seed: 12, cans: [can('c102', 'universal'), can('g7', 'superfat'), can('c102', 'superfat'), tool('c135', 'r18')],
    shapes: { panel: Sh.rect(pn.x, pn.y, pn.w, pn.h), inner: Sh.rect(f.x0 + 1, f.y0 + 1, f.x1 - f.x0 - 2, f.y1 - f.y0 - 2), band: Sh.stroke([frame], 5), tag: Sh.stroke(tag, 5), under: Sh.stroke([under], 3) },
    prep: () => rollRect(pn, 3, 18, { every: 1 }),
    phases: [
      { title: 'Marginaalit', goal: 'Seinään on telattu valmis ruutu. Vedä sen sisään kehys kämmenen mitan päähän reunoista. Kaikki, mitä maalaat, pysyy tämän viivan sisällä.',
        steps: ['Keltainen universal, noin 12 cm seinästä', 'Mittaa väli reunaan omalla kädelläsi, sama mitta joka sivulle', 'Vedä sivu kerrallaan ja nosta purkki kulmassa'],
        tips: ['Tyhjä reuna ei ole hukkatilaa. Se näyttää, että työ loppuu juuri siihen, mihin sinä päätit.', 'Oikealla seinällä kehykseksi riittää neljä pientä kulmamerkkiä.'],
        show: { lines: [{ polys: [frame], can: 0 }] },
        model: () => frame.slice(1).map((q, i) => st(0, [frame[i], q], { cap: 'universal', dist: 12, speed: 22 })),
        checks: [{ type: 'width', id: 'f', label: 'Kehys', guide: sides, color: 0, cal: true, cvOk: 0.25, w: 3 }, { type: 'clean', allow: 'band', base: 'band', color: 0, tol: 0.4 }, { type: 'drips', max: 1 }] },
      { title: 'Kirjainten paikat', goal: 'Merkitse kirjainten ylä- ja alapäät pienillä viivoilla ennen kuin kirjoitat. Näin viimeinen kirjain saa yhtä paljon tilaa kuin ensimmäinen.',
        steps: ['Sama purkki, noin 7 cm seinästä', 'Lyhyt pystyviiva jokaiseen merkittyyn kohtaan', 'Astu viisi askelta taakse ja katso, ovatko välit tasaiset'],
        tips: ['Mittaa silmällä, älä sentillä: leveä A vie enemmän tilaa kuin kapea I.', 'Jos sana karkaa oikealle, huomaat sen nyt etkä vasta viimeisen kirjaimen kohdalla.'],
        show: { dots: 'marks' }, model: (Z, D) => D.marks.map(([x, y]) => st(0, [[x, y - 2], [x, y + 2]], { cap: 'universal', dist: 7, speed: 22 })),
        checks: [{ type: 'dots', points: 'marks', color: 0, r: 2, w: 3, label: 'Merkit' }, { type: 'drips', max: 1 }] },
      { title: 'Tagi kehyksen täydeltä', goal: 'Kirjoita TILA paksulla viivalla merkistä merkkiin. Tagi täyttää kehyksen mutta ei koske siihen.',
        steps: ['Valkoinen Super Fat, noin 24 cm seinästä', 'Kirjoita samassa järjestyksessä kuin paperille: T, I, L ja A', 'Anna koko käden liikkua ja astu sivulle sanan mukana'],
        tips: ['Iso tagi tehdään olkapäällä. Jos ranne kirjoittaa, kirjaimet kutistuvat loppua kohti.', 'Hyvä mitta on se, että tyhjää jää joka puolelle suunnilleen yhtä paljon.'],
        show: { lines: [{ polys: tag, can: 1 }] }, model: () => tag.map((q) => st(1, q, { cap: 'superfat', dist: 24, speed: 20 })),
        checks: [{ type: 'width', id: 't', label: 'Tagi', guide: apart(tag, 7), color: 1, cal: true, cvOk: 0.2, w: 3 }, { type: 'clean', allow: 'inner', base: 'tag', color: 1, tol: 0.1, w: 2 }, { type: 'drips', max: 2 }] },
      { title: 'Alleviivaus', goal: 'Yksi pitkä veto sanan alle sitoo kirjaimet yhteen ja täyttää tyhjän alareunan. Aloita läheltä ja vie purkki kauemmas, niin viiva levenee loppua kohti.',
        steps: ['Keltainen Super Fat, aloita noin 9 cm seinästä', 'Vedä vasemmalta oikealle ja paina samalla S, niin etäisyys kasvaa', 'Lopeta ennen kehystä, samaan kohtaan kuin A'],
        tips: ['Alleviivaus on myös korjauskeino: se tasapainottaa sanan, joka jäi vähän ylös.', 'Yksi varma veto. Jos se epäonnistuu, peru ja vedä uudelleen, älä paikkaa.'],
        show: { lines: [{ polys: [under], can: 2 }] }, model: () => [st(2, under, { cap: 'superfat', dist: [9, 26], speed: [30, 22] })],
        checks: [{ type: 'cover', zone: 'under', color: 2, need: 0.8, w: 3, label: 'Alleviivaus' }, { type: 'drips', max: 2 }] },
    ],
    data: { marks },
  };
}

// ---------- level 2: porous concrete ----------
function betoni() {
  const { box, can, st, Sh, letterZones, fillS, traceS, BLACK } = K;
  const region = box(260, 130, 0, 0), set = letters('IMU', { x: region.x + 14, y: region.y + 11, w: region.w - 28, h: region.h - 22 }, { t: 0.4, ow: 0.06, gap: -0.04, sx: 0.96 });
  const { L, h, t } = set, y = set.y;
  // light sits on the upper left shoulder of every stem
  const lit = [L.letters[0].x0, L.letters[1].x0, L.letters[2].x0, L.letters[2].x1].map((x, i) => curve([[x - t * 0.24, y + h * (i % 2 ? 0.55 : 0.42)], [x - t * 0.26, y + h * 0.12], [x - t * 0.14, y - t * 0.2], [x + t * 0.06, y - t * 0.28]]));
  const shapes = { ...letterZones(set), lit: Sh.stroke(lit, 3) };
  return {
    ...onWall('blocks', 2, region), cans: [can('c102', 'superfat'), can(BLACK, 'superfat'), can('g7', 'nyfat')], shapes,
    phases: [
      { title: 'Ensimmäinen kerros', goal: 'Harkko juo maalia. Levitä ensimmäinen kerros nopeasti ja kevyesti: sen kuuluu jäädä laikukkaaksi, koska se tukkii seinän huokoset.',
        steps: ['Keltainen Super Fat, noin 18 cm seinästä', 'Vaakavedot alhaalta ylös, puolet edellisen päälle', 'Reipas vauhti, älä jää paikkaamaan laikkuja'],
        tips: ['Kun seinä kohisee kuivana ja väri katoaa siihen, se on huokoinen. Silloin leveä cap ja kaksi kerrosta.', 'Yksi paksu kerros kuluttaa enemmän maalia ja peittää silti huonommin.'],
        show: { zones: [['fill', 0]] }, model: (Z) => fillS(Z.fill, 0, { step: 3, dist: 18, speed: 46 }),
        checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.6, w: 3, label: 'Eka kerros' }, { type: 'clean', allow: 'gOuter', base: 'fill', tol: 0.2 }, { type: 'drips', max: 1 }] },
      { title: 'Toinen kerros ristiin', goal: 'Vedä toinen kerros pystyyn, ristiin ensimmäisen kanssa. Nyt väri jää pintaan ja harkkojen kuopat täyttyvät.',
        steps: ['Sama purkki, vähän lähempää kuin äsken', 'Pystyvedot vasemmalta oikealle, puolet edellisen päälle', 'Katso sivusta: kuopat näkyvät tummina pisteinä, jos väri ei ylety niihin'],
        tips: ['Ristiin vedetty kerros osuu huokosiin toisesta suunnasta. Samansuuntainen jättää samat aukot.', 'Anna ensimmäisen kerroksen levätä hetki. Käytä odotus outlinen suunnitteluun.'],
        show: { zones: [['fill', 0]] }, model: (Z) => down(Z.fill, 2.8).map((p) => st(0, p, { cap: 'superfat', dist: 16, speed: 42 })),
        checks: [{ type: 'even', zone: 'fill', color: 0, w: 3 }, { type: 'cover', zone: 'fill', color: 0, need: 0.95, w: 1, label: 'Fill' }, { type: 'clean', allow: 'gOuter', base: 'fill', tol: 0.2 }, { type: 'drips', max: 1 }] },
      { title: 'Leveä outline', goal: 'Ohut viiva hajoaa harkon rakeisiin. Vedä musta outline Super Fatilla niin leveänä, että pinta ei pääse syömään sen reunaa.',
        steps: ['Musta Super Fat, noin 14 cm seinästä', 'Rauhallinen vauhti, koska seinä imee osan viivasta', 'Seuraa kirjaimen reunaa yhtenä pitkänä vetona'],
        tips: ['Sileällä pinnalla näin hidas viiva valuisi. Betoni antaa anteeksi.', 'Karhealla seinällä iso ja yksinkertainen voittaa aina pienen ja tarkan.'],
        show: { zones: [['outline', 1]] }, model: (Z) => traceS(Z.olc, 1, { cap: 'superfat', dist: 14, speed: 17 }),
        checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.85, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Fill näkyy yhä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Paksut valot', goal: 'Neljä paksua valkoista valoa kirjainten vasempaan hartiaan. Karhealla pinnalla valokin on leveä, muuten se katoaa.',
        steps: ['Valkoinen NY Fat, noin 12 cm seinästä', 'Aloita kyljestä, nouse ylös ja kaarra hartian yli', 'Yksi hidas veto per valo'],
        tips: ['Kaikki valot samalle puolelle: katsoja uskoo silloin yhteen lamppuun.', 'Jos valo jää harmaaksi, seinä joi sen. Vedä sama viiva heti toisen kerran.'],
        show: { zones: [['lit', 2]] }, model: () => lit.map((p) => st(2, p, { cap: 'nyfat', dist: 12, speed: 14 })),
        checks: [{ type: 'cover', zone: 'lit', color: 2, need: 0.6, w: 3, label: 'Valot' }, { type: 'clean', allow: 'fill', base: 'lit', color: 2, tol: 0.5 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- level 3: ribs of a container ----------
// Ridge geometry of the container wall at RIB.seed (js/surfaces/container.js): x of the first ridge used, spacing, face width.
const RIB = { seed: 1, x: 72.58, pitch: 25.09, face: 9.46 };
function pelti() {
  const { can, st, Sh, fillS, traceS, BLACK } = K;
  const region = { x: 50, y: 46, w: 272, h: 136 }, r = (k) => RIB.x + RIB.pitch * k, w = RIB.face + 4.4, y0 = 68, y1 = 160, b = 15.5, ym = 108;
  const stem = (k, a = y0, z = y1) => Sh.rect(r(k) - w / 2, a, w, z - a), bar = (k, n, y) => Sh.rect(r(k) + w / 2 - 0.5, y, n * RIB.pitch - w / 2 + 0.5, b); // bar: from the stem to the middle of ridge k + n
  const tip = (k, n, y) => Sh.rect(r(k), y, n * RIB.pitch + w / 2, b);
  // stems stand on the ridges, bars bridge the grooves
  const stems = Sh.union(stem(0), stem(1, y0, ym + b), stem(2), stem(4), stem(7), stem(9));
  const all = Sh.union(stems, tip(0, 1, y0), tip(0, 1, ym), tip(2, 1, y0), tip(2, 0.86, ym - 2), tip(2, 1, y1 - b), tip(4, 1, y1 - b), Sh.rect(r(6) - w / 2, y0, 2 * RIB.pitch + w, b));
  const bars = Sh.minus(all, stems), ow = 4, O = Sh.grow(all, ow);
  const lit = [[0, y0 + 5, 140], [2, y0 + 5, 132], [4, y0 + 5, 138], [7, y0 + 22, 146], [9, y0 + 5, 136]].map(([k, a, z]) => [[r(k) - 2.9, a], [r(k) - 2.9, z]]);
  return {
    ...onWall('container', RIB.seed, region), cans: [can('c106', 'superfat'), can(BLACK, 'nyfat'), can('g7', 'nyfat')],
    shapes: { stems, bars, all, outline: Sh.minus(O, all), olc: Sh.grow(all, ow / 2), g1: Sh.grow(all, 5), g2: Sh.grow(O, 2.5), core: Sh.grow(all, -1.5), lit: Sh.stroke(lit, 2.4) },
    phases: [
      { title: 'Rungot harjanteille', goal: 'Kontin kylki on täynnä pystysuoria harjanteita. Anna niiden kantaa kirjaimet: jokainen pystyrunko seisoo omalla harjanteellaan.',
        steps: ['Oranssi Super Fat, noin 15 cm seinästä', 'Lyhyitä pystyvetoja harjanteen suuntaan, ylhäältä alas', 'Kaksi ohutta kerrosta ja pieni tauko välissä'],
        tips: ['Pelti ei ime mitään. Kaikki, mikä ei tartu, lähtee valumaan.', 'Laske harjanteet ennen kuin aloitat, niin tiedät, mihin sana loppuu.'],
        show: { zones: [['stems', 0]] }, model: (Z) => [0, 1].flatMap((k) => down(Z.stems, 3.1).map((p) => st(0, k ? p.slice().reverse() : p, { cap: 'superfat', dist: 15, speed: 54, pause: 0.5 }))),
        checks: [{ type: 'cover', zone: 'stems', color: 0, need: 0.92, w: 3, label: 'Rungot' }, { type: 'drips', max: 2, w: 2 }, { type: 'clean', allow: 'g1', base: 'stems', tol: 0.15 }] },
      { title: 'Palkit uurteen yli', goal: 'Vaakapalkit kulkevat harjanteelta uurteen yli seuraavalle. Uurre on syvemmällä, joten sinne maali lentää pidemmän matkan ja jää helposti ohueksi.',
        steps: ['Sama purkki, lyhyet vaakavedot', 'Aja veto uurteen yli pysähtymättä, muuten sen reunaan kertyy valuma', 'Toinen kerros vastakkaisesta suunnasta, niin uurteen molemmat kyljet saavat väriä'],
        tips: ['Katso työtä vinosti sivulta: vain siitä näet, jäikö uurteen kylki paljaaksi.', 'Palkit pysyvät lyhyinä, kun kirjain vie vain kaksi harjannetta.'],
        show: { zones: [['bars', 0]] }, model: (Z) => [0, 1].flatMap((k) => fillS(Z.bars, 0, { step: 2.9, dist: 15, speed: 50, pause: 0.35, fromTop: !!k })),
        checks: [{ type: 'cover', zone: 'bars', color: 0, need: 0.9, w: 3, label: 'Palkit' }, { type: 'drips', max: 2, w: 2 }, { type: 'clean', allow: 'g1', base: 'bars', tol: 0.25 }] },
      { title: 'Outline uurteen reunaa pitkin', goal: 'Musta outline kirjainten ympärille. Pystysuorat osuudet kulkevat harjanteen reunassa, joka ohjaa viivaa kuin viivain.',
        steps: ['Musta NY Fat, noin 19 cm seinästä', 'Vedä pystyreunat yhtenä liikkeenä, vaakareunat lyhyinä pätkinä', 'Pidä käsi liikkeessä myös kulmissa'],
        tips: ['Pellillä paksukin viiva pysyy siistinä, kun etäisyys on tavallista suurempi.', 'Jos viiva kiiltää märkänä, se on valumassa. Siirry eteenpäin.'],
        show: { zones: [['outline', 1]] }, model: (Z) => traceS(Z.olc, 1, { cap: 'nyfat', dist: 19, speed: 19 }),
        checks: [{ type: 'cover', zone: 'outline', color: 1, need: 0.82, w: 3, label: 'Outline' }, { type: 'cover', zone: 'core', color: 0, need: 0.85, label: 'Fill näkyy yhä' }, { type: 'drips', max: 2, w: 2 }, { type: 'clean', allow: 'g2', base: 'outline', color: 1, tol: 0.25 }] },
      { title: 'Valo harjanteelle', goal: 'Yksi ohut valkoinen valo jokaiseen runkoon, harjanteen vasempaan reunaan. Siinä oikeakin valo osuu peltiin.',
        steps: ['Valkoinen NY Fat läheltä, noin 8 cm', 'Suora veto ylhäältä alas, reipas vauhti', 'Jätä valon ja outlinen väliin sormen leveys oranssia'],
        tips: ['Katso, missä pelti jo kiiltää. Valo on helpointa laittaa sinne, missä se on valmiiksi.', 'Yksi valo runkoa kohti riittää.'],
        show: { zones: [['lit', 2]] }, model: () => lit.map((p) => st(2, p, { cap: 'nyfat', dist: 8, speed: 24 })),
        checks: [{ type: 'cover', zone: 'lit', color: 2, need: 0.6, w: 3, label: 'Valot' }, { type: 'clean', allow: 'all', base: 'lit', color: 2, tol: 0.5 }, { type: 'drips', max: 1, w: 2 }] },
    ],
  };
}

// Brick geometry of the wall at BOND.seed (js/surfaces/brick.js): brick length and height with the joint, joint width.
const BOND = { seed: 10, bw: 22.36, bh: 7.27, m: 0.9 };
const CELLS = { S: ['111', '100', '111', '001', '111'], A: ['111', '101', '111', '101', '101'], U: ['101', '101', '101', '101', '111'], M: ['11111', '10101', '10101', '10101', '10101'] };
function tiilisauma() {
  const { can, st, Sh, fillS, traceS, BLACK } = K;
  const region = { x: 63, y: 33, w: 274, h: 137 }, u = BOND.bw / 2, v = BOND.bh, x0 = 7 * u - BOND.m / 2, y0 = 9 * v - BOND.m / 2, parts = [];
  // letters built on the bond: a stem is half a brick wide, a bar is two courses high
  let cx = 0; const cell = new Set(), on = (r, i) => cell.has(`${r}:${i}`);
  for (const ch of 'SAUMA') { const c = CELLS[ch]; c.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') { cell.add(`${j * 2}:${cx + i}`).add(`${j * 2 + 1}:${cx + i}`); let n = 1; while (row[i + n] === '1') { cell.add(`${j * 2}:${cx + i + n}`).add(`${j * 2 + 1}:${cx + i + n}`); n++; } parts.push(Sh.rect(x0 + (cx + i) * u, y0 + j * 2 * v, n * u, 2 * v)); i += n; } }); cx += c[0].length + 1; }
  const all = Sh.union(...parts), beds = [], heads = [];
  // joints inside the letters: bed joints between two painted courses, head joints between two painted bricks (every other course)
  for (let r = 0; r < 10; r++) for (let i = 0; i < cx; i++) {
    if (r && on(r, i) && on(r - 1, i) && !(on(r, i - 1) && on(r - 1, i - 1))) { let n = 1; while (on(r, i + n) && on(r - 1, i + n)) n++; beds.push([[x0 + i * u, y0 + r * v], [x0 + (i + n) * u, y0 + r * v]]); }
    if ((r + i) % 2 === 0 && on(r, i) && on(r, i - 1)) heads.push([[x0 + i * u, y0 + r * v + 0.6], [x0 + i * u, y0 + (r + 1) * v - 0.6]]);
  }
  const joints = Sh.stroke([...beds, ...heads], BOND.m, 'butt');
  const ow = 3.6, O = Sh.grow(all, ow), shade = Sh.minus(Sh.extrude(O, u * 0.55, v), O);
  return {
    ...onWall('brick', BOND.seed, region), cans: [can('c129', 'superfat'), can('c129', 'universal'), can(BLACK, 'nyfat'), can('c102', 'nyfat')],
    shapes: { all, faces: Sh.minus(all, Sh.stroke([...beds, ...heads], BOND.m + 0.6, 'butt')), joints, outline: Sh.minus(O, all), olc: Sh.grow(all, ow / 2), shade, g1: Sh.grow(all, 4.5), g2: Sh.grow(O, 2.5), g3: Sh.grow(Sh.union(O, shade), 2.5), core: Sh.grow(all, -1.5) },
    phases: [
      { title: 'Tiilen pinta', goal: 'Tiiliseinä on valmis ruudukko. Runko on puolen tiilen levyinen ja jokainen palkki kahden tiilirivin korkuinen. Täytä kirjaimet tiili kerrallaan.',
        steps: ['Vaaleansininen Super Fat, noin 18 cm seinästä', 'Vedä tiilirivin suuntaan ja aloita alimmasta rivistä', 'Lopeta veto saumaan: siinä reuna näyttää suoralta itsestään'],
        tips: ['Laske leveys tiilinä ennen kuin aloitat. Sauma ei liiku, vaikka käsi liikkuu.', 'Täältä kaukaa väri osuu tiilen kylkeen mutta ei sauman pohjalle. Se hoidetaan seuraavaksi.'],
        show: { zones: [['all', 0]] }, model: (Z) => fillS(Z.all, 0, { step: 2.9, dist: 18, speed: 40 }),
        checks: [{ type: 'cover', zone: 'faces', color: 0, need: 0.92, w: 3, label: 'Tiilet' }, { type: 'clean', allow: 'g1', base: 'all', tol: 0.15 }, { type: 'drips', max: 1 }] },
      { title: 'Saumat kiinni', goal: 'Kohtisuoraan suihkutettu maali lentää saumojen yli. Tule lähelle, kallista purkkia ja vedä jokainen sauma omana viivanaan.',
        steps: ['Ota purkki 2: sama väri Universal-capilla, noin 8 cm seinästä', 'Pidä A pohjassa ja kallista purkkia: ensin kerran ylhäältä, sitten kerran alhaalta', 'Vaakasaumat ensin, lyhyet pystysaumat perään'],
        tips: ['Kallistus vie maalin sauman kylkeen, ja sieltä se leviää pohjalle.', 'Avoin sauma on tyylivalinta. Kiinni maalattu sauma saa kirjaimen näyttämään yhtenäiseltä.'],
        show: { zones: [['joints', 1]] }, model: () => [...[-90, 90].flatMap((t) => beds.map((p) => [p, t])), ...heads.map((p) => [p, 0])].map(([p, t]) => st(1, p, { cap: 'universal', dist: 8, speed: 20, tilt: 30, tdir: t })),
        checks: [{ type: 'cover', zone: 'joints', color: 1, need: 0.85, w: 3, label: 'Saumat' }, { type: 'clean', allow: 'g1', base: 'all', tol: 0.15 }, { type: 'drips', max: 1 }] },
      { title: 'Outline saumaa pitkin', goal: 'Musta outline kulkee saumaa pitkin. Kirjaimen reuna on jo suorassa, joten sinun tarvitsee vain pysyä uralla.',
        steps: ['Musta NY Fat, noin 14 cm seinästä', 'Hidas ja tasainen vauhti: huokoinen tiili imee osan viivasta', 'Käänny kulmassa vasta sauman risteyksessä'],
        tips: ['Kun viiva kulkee saumassa, pienet heitot katoavat varjoon.', 'Tee ensin ulkoreunat, sitten kirjainten sisäaukot.'],
        show: { zones: [['outline', 2]] }, model: (Z) => traceS(Z.olc, 2, { cap: 'nyfat', dist: 14, speed: 15 }),
        checks: [{ type: 'cover', zone: 'outline', color: 2, need: 0.82, w: 3, label: 'Outline' }, { type: 'cover', zone: 'core', color: 0, need: 0.85, label: 'Fill näkyy yhä' }, { type: 'clean', allow: 'g2', base: 'outline', color: 2, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Varjo yhden rivin alas', goal: 'Keltainen varjo putoaa jokaisesta kirjaimesta yhden tiilirivin alas ja puolikkaan tiilen verran oikealle. Tiilet näyttävät, mihin se loppuu.',
        steps: ['Keltainen NY Fat, noin 11 cm seinästä', 'Täytä varjo rivi kerrallaan mustan viivan reunaan asti', 'Tarkista jokaisesta kirjaimesta sama mitta: yksi rivi alas'],
        tips: ['Kun varjo mitataan tiilinä, se on joka kirjaimessa täsmälleen samanlainen.', 'Lämmin varjo nostaa kylmän kirjaimen irti punaisesta seinästä.'],
        show: { zones: [['shade', 3]] }, model: (Z) => fillS(Z.shade, 3, { cap: 'nyfat', dist: 11, speed: 20, step: 2 }),
        checks: [{ type: 'cover', zone: 'shade', color: 3, need: 0.8, w: 3, label: 'Varjo' }, { type: 'clean', allow: 'g3', base: 'shade', color: 3, tol: 0.3 }, { type: 'drips', max: 2 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p1-seina', track: 'path', level: 1, title: 'Paikka seinällä', short: 'Koko, reunat ja tyhjä tila: tagi, joka sopii omalle paikalleen.', build: seina },
    { id: 'p2-betoni', track: 'path', level: 2, title: 'Huokoinen betoni', short: 'Harkko juo maalia: leveä cap, kaksi kerrosta ja reilu outline.', build: betoni },
    { id: 'p3-pelti', track: 'path', level: 3, title: 'Kontin uurteet', short: 'Rungot harjanteille, lyhyet vedot eikä yhtään valumaa pellillä.', build: pelti },
    { id: 'p3-tiilisauma', track: 'path', level: 3, title: 'Tiili ja saumat', short: 'Tiilet ruudukkona, saumat kiinni kallistamalla ja varjo riveinä.', build: tiilisauma },
  ],
  styles: [], styleAfter: {}, styleGroups: [],
  // own block at the end of each level's basics, so the list shows one heading per level
  after: { 'p1-pahvi': ['p1-seina'], 'p2-freestyle': ['p2-betoni'], 'p3-tiili': ['p3-pelti', 'p3-tiilisauma'] },
  groups: Object.fromEntries(['p1-seina', 'p2-betoni', 'p3-pelti', 'p3-tiilisauma'].map((id) => [id, 'Seinä ja sommittelu'])),
};
