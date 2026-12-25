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
// a raster zone shrunk by d cm, so that a line of width 2d drawn along its edge ends exactly at the edge
const inset = (R, d) => {
  const { w, h, m, ppc } = R, r = d * ppc, k = Math.ceil(r), off = [], out = new Uint8Array(w * h);
  for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) if (x * x + y * y <= r * r && x * x + y * y > (r - 1.6) ** 2) off.push([x, y]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) out[y * w + x] = off.every(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < w && y + b < h && m[(y + b) * w + x + a]) ? 1 : 0;
  return { ...R, m: out };
};
// a neat fill: the edge first with a thin close line, then the middle
const neat = (R, c, o = {}) => [...K.contours(inset(R, o.edge ?? 1.2)).map((p) => K.st(c, p, { cap: 'nyfat', dist: 6, speed: 24, ...o.line })), ...K.fillS(inset(R, o.in ?? 0.9), c, { cap: 'nyfat', dist: 11, speed: 27, step: 2, ...o })];
// highlight lines: the stretches of a letter edge (d cm inside it) that face the light, ang = where the light comes from
const facing = (R, d, ang, o = {}) => {
  const lx = Math.cos(ang), ly = Math.sin(ang), at = (x, y) => { const i = Math.round((x - R.x) * R.ppc), j = Math.round((y - R.y) * R.ppc); return i >= 0 && j >= 0 && i < R.w && j < R.h && R.m[j * R.w + i]; }, out = [];
  for (const p of K.contours(inset(R, d))) {
    const n = p.length - 1, on = p.slice(0, n).map((q, i) => { const a = p[(i - 2 + n) % n], b = p[(i + 2) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; if (at(q[0] + nx * 2, q[1] + ny * 2) && !at(q[0] - nx * (d + 1.5), q[1] - ny * (d + 1.5))) { nx = -nx; ny = -ny; } return nx * lx + ny * ly > (o.cos ?? 0.6); });
    const s = Math.max(0, on.findIndex((v) => !v)); let run = [];
    for (let k = 0; k <= n; k++) { const i = (s + k) % n; if (on[i] && k < n) run.push(p[i]); else { if (run.length > 2 && len(run) > (o.min ?? 10)) out.push(run); run = []; } }
  }
  return out;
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

// ---------- level 3: a small palette ----------
function varit() {
  const { box, can, st, Sh, letterZones, fillS, traceS, interS } = K;
  const region = box(316, 156), set = letters('SOPU', { x: region.x + 10, y: region.y + 15, w: 244, h: 106 }, { t: 0.37, ow: 0.055, gap: 0.01, shadow: [0.1, 0.11] }), { h, x, y } = set, x1 = region.x + 254;
  const wave = Sh.poly([...curve(Array.from({ length: 13 }, (_, i) => [region.x + i * 22, y + h * 0.58 + (i % 2 ? 5 : -5)])), [x1 + 12, 200], [region.x, 200]]), low = interS(set.fill, wave);
  const sw = [0, 1, 2, 3].map((i) => ({ x: region.x + region.w - 42, y: region.y + 19 + i * 31, s: 23 })), tile = sw.map((q) => Sh.rect(q.x, q.y, q.s, q.s)), swatches = Sh.union(...tile);
  const uy = region.y + region.h - 20, under = curve([[region.x + 20, uy + 2], [region.x + 90, uy - 3], [region.x + 170, uy + 1], [x1 - 26, uy - 3]]), dots = [[x1 - 14, uy - 3], [x1 - 4, uy - 4], [x1 + 4, uy - 5]];
  const extra = Sh.union(Sh.stroke([under], 5), ...dots.map(([a, b]) => Sh.circle(a, b, 3)));
  return {
    region, wall: 'buff', seed: 21, cans: [can('c133', 'superfat'), can('c135', 'superfat'), can('c136', 'nyfat'), can('c114', 'nyfat')],
    shapes: { ...letterZones(set), dark: Sh.union(set.outline, set.shadow), high: Sh.minus(set.fill, Sh.grow(wave, 3)), low, swatches, gSw: Sh.grow(swatches, 3.5), gLow: Sh.union(Sh.grow(set.outer, 2.5), Sh.grow(swatches, 3.5)), gAll: Sh.union(Sh.grow(Sh.union(set.outer, set.shadow), 2.5), Sh.grow(swatches, 3.5)), ...Object.fromEntries(tile.map((t, i) => [`s${i}`, t])), extra, gExtraS: Sh.union(Sh.grow(extra, 3), Sh.grow(tile[3], 3.5)) },
    data: { dots },
    phases: [
      { title: 'Neljä koeruutua', goal: 'Tee sopimus ennen kuin aloitat: vaalea, keskisävy ja tumma samasta väriperheestä ja yksi vieras väri. Maalaa ne allekkain ja katso, tulevatko ne toimeen.',
        steps: ['Purkit 1, 2 ja 3 ovat petroolia: vaalein ylös, tummin alas', 'Purkki 4 on vieras: pinkki alimmaksi', 'Astu taakse ja siristä silmiä: kolmen ylimmän pitää erottua toisistaan'],
        tips: ['Samaa perhettä olevat värit eivät koskaan riitele. Riita syntyy vasta, kun vieraita on kaksi.', 'Koeruutu maksaa muutaman pisaran. Väärä fill maksaa koko purkin.'],
        show: { zones: sw.map((_, i) => [`s${i}`, i]) }, model: (Z) => sw.flatMap((_, i) => fillS(Z[`s${i}`], i, { cap: 'nyfat', dist: 11, speed: 28, step: 1.9 })),
        checks: [...sw.map((_, i) => ({ type: 'cover', zone: `s${i}`, color: i, need: 0.85, name: `Ruutu ${i + 1}`, label: ['Vaalea', 'Keskisävy', 'Tumma', 'Vieras väri'][i] })), { type: 'layers', zones: ['s0', 's1', 's2'], label: 'Sävyt vaaleasta tummaan', hint: 'järjestys on vaalea, keski ja tumma', w: 2 }, { type: 'clean', allow: 'gSw', base: 'swatches', tol: 0.3 }, { type: 'drips', max: 1 }] },
      { title: 'Vaalea vie eniten', goal: 'Täytä kirjaimet kokonaan vaaleimmalla. Se on sopimuksen isoin osakas: noin puolet koko työstä.',
        steps: ['Vaalea petrooli Super Fatilla, noin 18 cm seinästä', 'Alhaalta ylös, puolet edellisen vedon päälle', 'Peitä koko kirjain, myös se osa, joka tummenee myöhemmin'],
        tips: ['Vaalea pohja saa seuraavankin sävyn hehkumaan.', 'Tasainen on tässä tärkeämpi kuin tarkka, koska outline siistii reunan.'],
        show: { zones: [['fill', 0]] }, model: (Z) => fillS(Z.fill, 0, { step: 2.7, dist: 17, speed: 42 }),
        checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.92, w: 3, label: 'Vaalea' }, { type: 'clean', allow: 'gLow', base: 'fill', color: 0, tol: 0.2 }, { type: 'drips', max: 2 }] },
      { title: 'Keskisävy vesirajaan', goal: 'Vedä keskisävy kirjainten alaosaan aaltoilevaan rajaan asti. Raja kulkee saman aallon läpi koko sanan, joten kirjaimet kuuluvat yhteen.',
        steps: ['Purkki 2, ensin aallon raja ohuesti läheltä', 'Täytä sitten rajan alapuoli', 'Jatka aaltoa kirjaimesta toiseen, vaikka välissä on tyhjää'],
        tips: ['Tumma alas, vaalea ylös: kirjaimet seisovat tukevasti.', 'Kun sama muoto kulkee kaikkien kirjainten läpi, silmä lukee sanan yhtenä kuvana.'],
        show: { zones: [['low', 1]] }, model: (Z) => neat(Z.low, 1),
        checks: [{ type: 'cover', zone: 'low', color: 1, need: 0.88, w: 3, label: 'Alaosa' }, { type: 'cover', zone: 'high', color: 0, need: 0.88, w: 2, label: 'Yläosa vaaleana' }, { type: 'clean', allow: 'gLow', base: 'low', color: 1, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Tumma sitoo', goal: 'Tummin sävy tekee sekä outlinen että varjon. Mustaa et tarvitse: saman perheen syvin väri näyttää pehmeämmältä ja pitää työn yhtenä.',
        steps: ['Purkki 3, outline noin 11 cm seinästä', 'Varjo oikealle alas, joka kirjaimessa yhtä pitkä', 'Tarkista, ettei varjo syö kirjainten välejä kokonaan'],
        tips: ['Jos työ näyttää lattealta, vika on melkein aina tummassa: sitä on liian vähän.', 'Musta kävisi myös, mutta silloin sopimuksessa olisi jo viisi väriä.'],
        show: { zones: [['outline', 2], ['shadow', 2]] }, model: (Z) => [...neat(Z.shadow, 2, { line: { speed: 28 } }), ...traceS(Z.olc, 2, { cap: 'nyfat', dist: 11 + set.ow, speed: 22 })],
        checks: [{ type: 'cover', zone: 'outline', color: 2, need: 0.85, w: 3, label: 'Outline' }, { type: 'cover', zone: 'shadow', color: 2, need: 0.85, w: 2, label: 'Varjo' }, { type: 'layers', zones: ['high', 'low', 'dark'], label: 'Sävyjärjestys', hint: 'vaalea ylös, keskisävy alas ja tummin reunaan', w: 2 }, { type: 'clean', allow: 'gAll', base: 'dark', color: 2, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Yksi vieras', goal: 'Pinkki saa vain yhden pienen paikan: alleviivauksen ja kolme pistettä. Juuri siksi se näkyy.',
        steps: ['Purkki 4, noin 12 cm seinästä', 'Yksi veto sanan alle ja kolme napautusta sen perään', 'Lopeta siihen, vaikka tekisi mieli jatkaa'],
        tips: ['Vieras väri saa viedä korkeintaan kymmenesosan pinnasta. Sen jälkeen se ei ole enää mauste.', 'Etsi vieras väri perheen vastakkaiselta puolelta: petroolille se on pinkki tai oranssi.'],
        show: { zones: [['extra', 3]] }, model: () => [st(3, under, { cap: 'nyfat', dist: 22, speed: 13 }), ...dots.map(([a, b]) => st(3, [[a - 0.7, b], [a + 0.7, b]], { cap: 'nyfat', dist: 22, speed: 4.5 }))],
        checks: [{ type: 'cover', zone: 'extra', color: 3, need: 0.75, w: 3, label: 'Pinkki' }, { type: 'dots', points: 'dots', color: 3, r: 2.2 }, { type: 'clean', allow: 'gExtraS', base: 'extra', color: 3, tol: 0.35, w: 2 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- level 3: a paint budget ----------
function budjetti() {
  const { box, can, st, Sh, letterZones, fillS, traceS, BLACK } = K;
  const region = box(180, 92), set = letters('PIHI', { x: region.x + 18, y: region.y + 9, w: region.w - 42, h: region.h - 18 }, { t: 0.32, ow: 0.052, gap: -0.03, shadow: [0.07, 0.08] }), { h, t, y } = set;
  const lit = set.L.letters.flatMap((l) => [l.x0, ...(l.ch === 'H' ? [l.x1] : [])]).map((x) => curve([[x - t * 0.22, y + h * 0.42], [x - t * 0.25, y + h * 0.1], [x - t * 0.1, y - t * 0.2]]));
  return {
    region, wall: 'buff', seed: 33, cans: [can('c106', 'skinny'), can('c102', 'superfat'), can(BLACK, 'nyfat'), can('g7', 'universal')],
    shapes: { ...letterZones(set), lit: Sh.stroke(lit, 2.2) },
    phases: [
      { title: 'Luonnos: 30 ml', goal: 'Koko throw-upiin on yksi purkillinen maalia, 400 ml, ja jokaisella vaiheella on oma osuutensa. Luonnos saa viedä 30 ml, joten vedä se ohuella capilla yhteen kertaan.',
        steps: ['Oranssi skinny, noin 10 cm seinästä', 'Yksi yhtenäinen veto kirjainta kohti', 'Nosta sormi suuttimelta aina, kun käsi ei ole menossa minnekään'],
        tips: ['Suunnittelu on ilmaista: piirrä kirjain ensin ilmaan ja vasta sitten seinään.', 'Skinny kuluttaa neljäsosan siitä, mitä NY Fat.'],
        show: { zones: [['sketch', 0]] }, model: (Z) => traceS(Z.fill, 0, { cap: 'skinny', dist: 10, speed: 38 }),
        checks: [{ type: 'budget', ml: 30, tol: 0.5, w: 2, hint: 'yksi kierros kirjainta kohti riittää' }, { type: 'cover', zone: 'sketch', color: 0, need: 0.25, w: 2, label: 'Luonnosviiva' }, { type: 'clean', allow: 'g3fill', base: 'fill', color: 0, tol: 0.12 }, { type: 'drips', max: 1 }] },
      { title: 'Fill: 225 ml', goal: 'Yli puolet purkista menee filliin, joten säästä tässä. Reippaat pitkät vedot, jotka juuri ja juuri koskettavat toisiaan. Pieni laikku saa jäädä.',
        steps: ['Keltainen Super Fat, noin 14 cm seinästä', 'Vauhti kaksinkertainen tavalliseen filliin verrattuna', 'Päästä suutin aina kirjainten välissä, älä suihkuta tyhjää seinää'],
        tips: ['Kaukaa maalattu fill lentää osaksi ohi. Läheltä ja nopeasti saat samalla maalilla enemmän peittoa.', 'Vaalea fill vaalealla seinällä on halvin mahdollinen: siinä ohutkin kerros riittää.', 'Kuuntele purkkia: jos suihku käy eikä mitään uutta peity, maali menee hukkaan.'],
        show: { zones: [['fill', 1]] }, model: (Z) => fillS(Z.fill, 1, { step: 3.6, dist: 14, speed: 64 }),
        checks: [{ type: 'budget', ml: 225, tol: 0.4, w: 3 }, { type: 'cover', zone: 'fill', color: 1, need: 0.8, w: 3, label: 'Fill' }, { type: 'clean', allow: 'gOuter', base: 'fill', color: 1, tol: 0.2 }, { type: 'drips', max: 1 }] },
      { title: 'Outline: 95 ml', goal: 'Musta outline kerralla valmiiksi. Kun viivaa ei tarvitse korjata, se kuluttaa puolet vähemmän.',
        steps: ['Musta NY Fat läheltä, noin 8 cm seinästä', 'Reipas vauhti ja yksi kierros kirjainta kohti', 'Aloita kohdasta, johon viimeinenkin veto päättyy: silloin saumaa ei näy'],
        tips: ['Läheltä vedetty viiva on kapeampi ja mustempi, joten vähempikin maali riittää.', 'Tee sisäaukot samalla reissulla, niin et palaa samaan kirjaimeen kahdesti.'],
        show: { zones: [['outline', 2]] }, model: (Z) => traceS(Z.olc, 2, { cap: 'nyfat', dist: 8, speed: 46 }),
        checks: [{ type: 'budget', ml: 95, tol: 0.4, w: 3, hint: 'vedä nopeammin, älä kulje samaa reunaa kahdesti' }, { type: 'cover', zone: 'outline', color: 2, need: 0.8, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: 1, need: 0.85, label: 'Fill näkyy yhä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 2, tol: 0.25 }, { type: 'drips', max: 1 }] },
      { title: 'Varjo ja valot: 50 ml', goal: 'Viimeiset 50 ml viimeistelevät työn: varjo oikealle alas yhdellä pyyhkäisyllä ja lyhyet valkoiset valot vasempaan hartiaan.',
        steps: ['Ensin varjo mustalla: ohut kerros riittää, koska outline kantaa sen', 'Sitten valkoinen universal, noin 12 cm, yksi veto valoa kohti', 'Lopeta, kun budjetti on täynnä, vaikka mieli tekisi jatkaa'],
        tips: ['Varjo antaa eniten näköä millilitraa kohti. Siksi se maalataan viimeisillä pisaroilla.', 'Tyhjenevä purkki alkaa yskiä. Säästä valot purkille, jossa on vielä painetta.'],
        show: { zones: [['shadow', 2], ['lit', 3]] }, model: (Z) => [...K.contours(inset(Z.shadow, 1.4)).map((p) => st(2, p, { cap: 'nyfat', dist: 13, speed: 54 })), ...lit.map((p) => st(3, p, { cap: 'universal', dist: 12, speed: 28 }))],
        checks: [{ type: 'budget', ml: 50, tol: 0.5, w: 2, hint: 'yksi pyyhkäisy varjoon riittää' }, { type: 'cover', zone: 'shadow', color: 2, need: 0.72, w: 2, label: 'Varjo' }, { type: 'cover', zone: 'lit', color: 3, need: 0.42, w: 2, label: 'Valot' }, { type: 'clean', allow: 'gAll', base: 'fill', tol: 0.15 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- level 4: three tones, one light ----------
function kolmivari() {
  const { box, can, st, Sh, letterZones, fillS, traceS, contours, interS } = K;
  const region = box(300, 150), set = letters('TRIO', { x: region.x + 12, y: region.y + 15, w: region.w - 26, h: region.h - 32 }, { t: 0.36, ow: 0.05, gap: 0.0, shadow: [0.1, 0.12] }), { fill: S, h, ow } = set, d = h * 0.105;
  const dark = Sh.minus(S, Sh.move(S, -d * 0.72, -d)), light = Sh.minus(S, Sh.move(S, d * 0.6, d * 0.85)), mid = Sh.minus(S, Sh.union(Sh.grow(dark, 2.5), Sh.grow(light, 2.5)));
  return {
    region, wall: 'buff', seed: 40, cans: [can('c126', 'superfat'), can('c128', 'soft'), can('c125', 'soft'), can('g0', 'nyfat'), can('g7', 'universal')],
    shapes: { ...letterZones(set), dark, light, mid, glint: Sh.minus(Sh.rim(S, h * 0.085), Sh.rim(S, h * 0.02)), darkCore: Sh.minus(S, Sh.move(S, -d * 0.4, -d * 0.55)), lightCore: Sh.minus(Sh.minus(S, Sh.move(S, d * 0.35, d * 0.5)), dark) },
    phases: [
      { title: 'Perussävy', goal: 'Valitse valon suunta ennen ensimmäistä vetoa: tänään se tulee vasemmalta ylhäältä. Täytä sitten kirjaimet perussinisellä tasaisesti reunasta reunaan.',
        steps: ['Sininen Super Fat, noin 17 cm seinästä', 'Alhaalta ylös, puolet edellisen vedon päälle', 'Tarkista lopuksi, että pinta on sileä: varjostus paljastaa jokaisen aukon'],
        tips: ['Piirrä seinän reunaan pieni nuoli valon suuntaan. Se muistuttaa, kun alat epäröidä.', 'Perussävy on keskimmäinen kolmesta. Se saa olla juuri sellainen, miltä kirjain näyttäisi pilvisellä säällä.'],
        show: { zones: [['fill', 0]] }, model: (Z) => fillS(Z.fill, 0, { step: 2.7, dist: 17, speed: 42 }),
        checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.92, w: 3, label: 'Perussävy' }, { type: 'even', zone: 'fill', color: 0 }, { type: 'clean', allow: 'gOuter', base: 'fill', color: 0, tol: 0.2 }, { type: 'drips', max: 2 }] },
      { title: 'Tumma taakse', goal: 'Syvä sininen jokaisen muodon oikeaan ja alareunaan, siis sinne, minne valo ei ylety. Kirjain alkaa pyöristyä.',
        steps: ['Purkki 2, soft-cap, noin 13 cm seinästä', 'Vedä ensin nauhan ulkoreuna, sitten täytä se sisäänpäin', 'Kierrä myös sisäaukot: niiden vasen yläreuna on varjossa'],
        tips: ['Kysy jokaisen reunan kohdalla sama kysymys: näkeekö tämä kohta lampun?', 'Sama leveys joka kirjaimessa. Jos nauha levenee, valo näyttää liikkuvan.'],
        show: { zones: [['dark', 1]] }, model: (Z) => neat(Z.dark, 1, { cap: 'soft', dist: 13, speed: 28, line: { cap: 'soft', dist: 14, speed: 26 } }),
        checks: [{ type: 'cover', zone: 'darkCore', color: 1, need: 0.8, w: 3, label: 'Varjon puoli' }, { type: 'cover', zone: 'mid', color: 0, need: 0.85, w: 2, label: 'Perussävy jäljellä' }, { type: 'clean', allow: 'gOuter', base: 'dark', color: 1, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Vaalea valon puolelle', goal: 'Vaaleansininen vasempaan ja yläreunaan, peilikuvana tummalle. Keskelle jää perussävy, ja kolmesta väristä tulee pyöreä muoto.',
        steps: ['Purkki 3, soft-cap, noin 13 cm seinästä', 'Aloita vasemmasta yläkulmasta ja seuraa reunaa molempiin suuntiin', 'Lopeta ennen kuin kohtaat tumman: väliin kuuluu perussävyä'],
        tips: ['Vaalea ja tumma eivät saa koskettaa toisiaan. Silloin niiden väliin ei jää muotoa.', 'Värin saa vaihtaa miksi vain, järjestystä ei: vaalea, perus ja tumma.'],
        show: { zones: [['light', 2]] }, model: (Z) => neat(Z.light, 2, { cap: 'soft', dist: 13, speed: 28, line: { cap: 'soft', dist: 14, speed: 24 } }),
        checks: [{ type: 'cover', zone: 'lightCore', color: 2, need: 0.75, w: 3, label: 'Valon puoli' }, { type: 'layers', zones: ['lightCore', 'mid', 'darkCore'], label: 'Kolme sävyä', hint: 'vaalea, perus ja tumma eivät erotu', w: 2 }, { type: 'clean', allow: 'gOuter', base: 'light', color: 2, tol: 0.3 }, { type: 'drips', max: 2 }] },
      { title: 'Outline ja varjo samaan suuntaan', goal: 'Musta outline ja kova varjo seinään. Varjo putoaa oikealle alas eli poispäin samasta lampusta, joka valaisee kirjaimet.',
        steps: ['Musta NY Fat, varjo ensin noin 11 cm seinästä', 'Outline sen jälkeen yhdellä kierroksella', 'Katso, että tumma puoli ja varjo ovat samalla puolella kirjainta'],
        tips: ['Tavallisin virhe on varjo, joka putoaa eri suuntaan kuin sävyt. Silloin kuvassa on kaksi aurinkoa.', 'Varjo on yhtä pitkä kaikissa kirjaimissa, koska ne ovat yhtä kaukana seinästä.'],
        show: { zones: [['outline', 3], ['shadow', 3]] }, model: (Z) => [...neat(Z.shadow, 3), ...traceS(Z.olc, 3, { cap: 'nyfat', dist: 14 + ow, speed: 19 })],
        checks: [{ type: 'cover', zone: 'outline', color: 3, need: 0.85, w: 3, label: 'Outline' }, { type: 'cover', zone: 'shadow', color: 3, need: 0.85, w: 2, label: 'Varjo' }, { type: 'cover', zone: 'mid', color: 0, need: 0.8, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gAll', base: 'shadow', color: 3, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Kiilto kirkkaimpaan kohtaan', goal: 'Valkoinen kiilto kulkee siinä kohdassa, joka on lähimpänä valoa. Yksi katkeamaton viiva muotoa kohti riittää.',
        steps: ['Valkoinen universal, noin 14 cm seinästä', 'Vedä vaalean nauhan keskelle, ei outlinen viereen', 'Nosta purkki ennen kuin reuna kääntyy varjoon'],
        tips: ['Kiilto kertoo pinnasta: terävä viiva on lakkaa, pehmeä sumu on mattaa.', 'Jos kaikki kiiltää, mikään ei kiillä. Jätä osa muodoista rauhaan.'],
        show: { zones: [['glint', 4]] }, model: (Z) => facing(Z.fill, 4, -2.35, { cos: 0.5, min: 12 }).map((p) => st(4, p, { cap: 'universal', dist: 14, speed: 17 })),
        checks: [{ type: 'cover', zone: 'glint', color: 4, need: 0.2, w: 2, label: 'Kiilto' }, { type: 'clean', allow: 'fill', base: 'light', color: 4, tol: 0.2 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- level 4: a wall under a street lamp ----------
// The lamp of the night wall at this seed (js/surfaces/yotiili.js): every light and shadow of the piece is measured from it.
const LAMP = { seed: 4, x: 134.4, y: 13 };
function yovalo() {
  const { can, st, Sh, fillS, traceS, starS, layoutWord } = K;
  const region = { x: 14, y: 0, w: 272, h: 182 }, h = 80, t = 26, ow = 4.4, y = 78, lx = LAMP.x, ly = LAMP.y;
  const L = layoutWord('YO', { h, x: 73, y, gap: 4.5, sx: 1.05 }), o = L.letters[1], ox = (o.x0 + o.x1) / 2, far = (S, f) => Sh.scale(S, f, lx, ly);
  const S = Sh.union(Sh.stroke(L.strokes, t), Sh.circle(ox - 15, y - 28, 8.5), Sh.circle(ox + 15, y - 28, 8.5)), O = Sh.grow(S, ow);
  const warm = Sh.minus(S, far(S, 1.075)), cold = Sh.minus(S, far(S, 0.925)), shadow = Sh.minus(Sh.toward(O, lx, ly, -0.13), O);
  const moon = Sh.minus(Sh.circle(258, 38, 13), Sh.circle(252, 34, 11.5)), stars = [[224, 22], [250, 74], [274, 66], [232, 52], [36, 30], [62, 44]];
  return {
    ...onWall('yotiili', LAMP.seed, region), cans: [can('c130', 'superfat'), can('c132', 'soft'), can('g0', 'nyfat'), can('c101', 'nyfat'), can('g7', 'universal')],
    shapes: { fill: S, core: Sh.minus(S, Sh.union(Sh.grow(warm, 2), Sh.grow(cold, 2))), warm, cold, warmCore: Sh.minus(S, far(S, 1.04)), coldCore: Sh.minus(Sh.minus(S, far(S, 0.955)), warm), outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), shadow, moon, sky: Sh.union(moon, ...stars.map(([a, b]) => Sh.circle(a, b, 3))),
      g1: Sh.grow(O, 1.5), gAll: Sh.grow(Sh.union(O, shadow), 2.5), gSky: Sh.union(Sh.grow(moon, 3), ...stars.map(([a, b]) => Sh.circle(a, b, 6))) },
    data: { stars },
    phases: [
      { title: 'Väri, joka kestää lampun', goal: 'Katulampun keltainen valo syö värejä: keltainen ja valkoinen näyttävät samalta, tummansininen mustalta. Turkoosi pysyy omana itsenään, joten täytä kirjaimet sillä.',
        steps: ['Turkoosi Super Fat, noin 16 cm seinästä', 'Tiili imee, joten limitä vedot puoliksi', 'Katso väriä sekä lampun alla että varjon puolella ennen kuin jatkat'],
        tips: ['Merkitse purkit teipinpalalla, kun on vielä valoisaa. Yöllä korkki valehtelee.', 'Tee koeveto lampun alle ja toinen pimeään: sama väri voi olla kaksi eri väriä.'],
        show: { zones: [['fill', 0]] }, model: (Z) => fillS(Z.fill, 0, { step: 2.7, dist: 16, speed: 36 }),
        checks: [{ type: 'cover', zone: 'fill', color: 0, need: 0.9, w: 3, label: 'Fill' }, { type: 'clean', allow: 'g1', base: 'fill', color: 0, tol: 0.2 }, { type: 'drips', max: 2 }] },
      { title: 'Yön puoli', goal: 'Tumma turkoosi jokaisen muodon siihen reunaan, joka on kauimpana lampusta. Y:ssä se on vasen kylki, Ö:ssä oikea, koska lamppu on niiden välissä.',
        steps: ['Purkki 2, soft-cap, noin 13 cm seinästä', 'Osoita ensin kädellä lamppua: tumma tulee vastakkaiselle puolelle', 'Seuraa reunaa ja täytä nauha sisäänpäin'],
        tips: ['Yöllä valo ei tule vasemmalta ylhäältä vaan lampusta. Jokaisella kirjaimella on oma suuntansa.', 'Lampusta kaukana tumma nauha saa olla leveämpi.'],
        show: { zones: [['cold', 1]] }, model: (Z) => neat(Z.cold, 1, { cap: 'soft', dist: 13, speed: 25, line: { cap: 'soft', dist: 14, speed: 22 } }),
        checks: [{ type: 'cover', zone: 'coldCore', color: 1, need: 0.8, w: 3, label: 'Yön puoli' }, { type: 'cover', zone: 'core', color: 0, need: 0.85, w: 2, label: 'Fill näkyy yhä' }, { type: 'clean', allow: 'g1', base: 'cold', color: 1, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Varjot poispäin lampusta', goal: 'Musta outline ja varjo, joka karkaa lampusta poispäin. Mitä kauempana lamppu on, sitä pidemmäksi varjo venyy.',
        steps: ['Musta NY Fat, varjo ensin noin 11 cm seinästä', 'Ajattele naru lampusta kirjaimen kulmaan: varjo jatkaa samaa narua', 'Outline lopuksi kauempaa ja hitaasti, niin se on leveä'],
        tips: ['Ulkovalossa varjot leviävät kuin viuhka. Jos ne ovat yhdensuuntaisia, kuva näyttää päivältä.', 'Musta katoaa pimeässä tiileen. Juuri siksi kirjain näyttää irtoavan seinästä.'],
        show: { zones: [['outline', 2], ['shadow', 2]] }, model: (Z) => [...neat(Z.shadow, 2, { dist: 11, speed: 24, line: { speed: 20 } }), ...traceS(Z.olc, 2, { cap: 'nyfat', dist: 22, speed: 15 })],
        checks: [{ type: 'cover', zone: 'outline', color: 2, need: 0.82, w: 3, label: 'Outline' }, { type: 'cover', zone: 'shadow', color: 2, need: 0.8, w: 3, label: 'Varjot' }, { type: 'cover', zone: 'core', color: 0, need: 0.8, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gAll', base: 'shadow', color: 2, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Lampun reuna', goal: 'Vaaleankeltainen reuna sinne, mihin lamppu osuu ensimmäisenä. Sama valo on jo seinässä, sinä vain jatkat sen kirjaimiin.',
        steps: ['Purkki 4, noin 9 cm seinästä', 'Lyhyet ja reippaat vedot lampun puoleiseen reunaan', 'Ö:n sisällä valo osuu alareunaan, älä unohda sitä'],
        tips: ['Valitse valon väri lampusta. Puhdas valkoinen näyttäisi täällä liimatulta.', 'Mitä lähempänä lamppua muoto on, sitä kirkkaampi reuna.'],
        show: { zones: [['warm', 3]] }, model: (Z) => neat(Z.warm, 3, { dist: 9, speed: 30, line: { speed: 25 } }),
        checks: [{ type: 'cover', zone: 'warmCore', color: 3, need: 0.8, w: 3, label: 'Valoreuna' }, { type: 'layers', zones: ['warmCore', 'core', 'coldCore'], label: 'Valosta varjoon', hint: 'lampun puoli vaaleimmaksi, yön puoli tummimmaksi', w: 2 }, { type: 'clean', allow: 'g1', base: 'warm', color: 3, tol: 0.25 }, { type: 'drips', max: 1 }] },
      { title: 'Kuu ja tähdet pimeään', goal: 'Lampun valo ei ylety reunoille, ja siellä valkoinen näyttää kylmältä. Maalaa kuunsirppi oikealle ylös ja tähdet pimeisiin kohtiin.',
        steps: ['Valkoinen universal, noin 8 cm seinästä', 'Kuun reuna ensin, sitten täyttö', 'Tähti on kaksi lyhyttä vetoa ristiin, pysty vähän vaakaa pidempi'],
        tips: ['Lämmin valo ja kylmä valo samassa kuvassa: siitä syntyy yön tuntu.', 'Älä vie tähtiä lampun alle. Siellä ne hukkuvat kellertävään.'],
        show: { zones: [['moon', 4]], dots: 'stars' }, model: (Z, D) => [...neat(Z.moon, 4, { dist: 8, speed: 32, step: 1.8, edge: 1, line: { dist: 4, speed: 28 } }), ...D.stars.flatMap(([a, b]) => [st(4, [[a - 2.6, b], [a + 2.6, b]], { cap: 'universal', dist: 9, speed: 17, pause: 0.05 }), st(4, [[a, b - 3.6], [a, b + 3.6]], { cap: 'universal', dist: 9, speed: 17 })])],
        checks: [{ type: 'cover', zone: 'moon', color: 4, need: 0.8, w: 3, label: 'Kuu' }, { type: 'dots', points: 'stars', color: 4, r: 2, w: 2, label: 'Tähdet' }, { type: 'clean', allow: 'gSky', base: 'sky', color: 4, tol: 0.3 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- level 4: the curved wall of a water tower ----------
// The tank at this seed (js/surfaces/tower.js): centre of the visible curve and its radius. The wall turns away to the right.
const TANK = { seed: 48, cx: 62.5, R: 267.8 };
function kaari() {
  const { can, st, Sh, fillS, traceS } = K;
  const region = { x: 20, y: 24, w: 286, h: 170 }, y0 = 50, y1 = 168, H = y1 - y0, b = 22, ow = 3.2, gap = 4.2;
  // five letters of equal width on the tank: seen from the ground they get narrower towards the side that turns away
  const at = (i) => TANK.cx + TANK.R * Math.sin(-0.1 + 1.08 * i / 5), slot = Array.from({ length: 5 }, (_, i) => ({ a: at(i) + gap, z: at(i + 1) - gap }));
  const make = {
    T: (a, z, w, s) => [Sh.rect(a, y0, w, b), Sh.rect((a + z - s) / 2, y0, s, H)],
    O: (a, z, w, s) => [Sh.rect(a, y0, s, H), Sh.rect(z - s, y0, s, H), Sh.rect(a, y0, w, b), Sh.rect(a, y1 - b, w, b)],
    R: (a, z, w, s) => [Sh.rect(a, y0, s, H), Sh.rect(a, y0, w, b), Sh.rect(z - s, y0, s, H * 0.55), Sh.rect(a, y0 + H * 0.55 - b, w, b), Sh.poly([[a + w * 0.36, y0 + H * 0.54], [a + w * 0.36 + s * 1.1, y0 + H * 0.54], [z, y1], [z - s * 1.15, y1]])],
    N: (a, z, w, s) => [Sh.rect(a, y0, s, H), Sh.rect(z - s, y0, s, H), Sh.poly([[a, y0], [a + s * 1.1, y0], [z, y1], [z - s * 1.1, y1]])],
    I: (a, z, w, s) => [Sh.rect((a + z) / 2 - s * 0.58, y0, s * 1.16, H), Sh.rect(a, y0, w, b * 0.8), Sh.rect(a, y1 - b * 0.8, w, b * 0.8)],
  };
  const letter = [...'TORNI'].map((c, i) => { const { a, z } = slot[i], w = z - a; return Sh.union(...make[c](a, z, w, w * 0.34)); });
  const S = Sh.union(...letter), O = Sh.grow(S, ow), plumb = Array.from({ length: 6 }, (_, i) => [[at(i), y0 - 12], [at(i), y1 + 12]]), turn = Sh.union(letter[2], letter[3], letter[4]);
  // left edges of the upright stems: where the light catches, and where a leaning line would show first
  const edge = [[0, (slot[0].a + slot[0].z) / 2 - (slot[0].z - slot[0].a) * 0.17, y0 + b], [1, slot[1].a, y0], [2, slot[2].a, y0], [3, slot[3].a, y0], [4, (slot[4].a + slot[4].z) / 2 - (slot[4].z - slot[4].a) * 0.197, y0 + b * 0.8]];
  const lit = edge.map(([i, x, a]) => [[x + 4.2 - i * 0.35, a + 7], [x + 4.2 - i * 0.35, y1 - (i === 0 || i === 4 ? 30 : 46)]]);
  return {
    ...onWall('tower', TANK.seed, region), cans: [can('g7', 'skinny'), can('c110', 'superfat'), can('c112', 'soft'), can('g0', 'nyfat'), can('g7', 'nyfat')],
    shapes: { fill: S, turn, l0: letter[0], l2: letter[2], l4: letter[4], end: Sh.union(letter[3], letter[4]), front: Sh.union(letter[0], letter[1]), outline: Sh.minus(O, S), olc: Sh.grow(S, ow / 2), plumb: Sh.stroke(plumb, 6), gLit: Sh.union(S, Sh.stroke(plumb, 6)), lit: Sh.stroke(lit, 2.2), g1: Sh.grow(O, 1.5), g2: Sh.grow(O, 2.5) },
    phases: [
      { title: 'Luotilangat', goal: 'Kaarevalla seinällä silmä pettää ja pystyviivat alkavat kallistua. Vedä ensin kuusi pystysuoraa apuviivaa: ne ovat sinun luotilankasi koko työn ajan.',
        steps: ['Valkoinen skinny, noin 9 cm seinästä', 'Vedä ylhäältä alas niittirivien väliin, yksi viiva kerrallaan', 'Katso seuraavaa viivaa varten edellistä, älä säiliön reunaa'],
        tips: ['Oikealla seinällä pystysuoran näyttää lanka ja sen päässä roikkuva paino. Silmä ei siihen pysty.', 'Huomaa välit: oikealle päin ne kapenevat, koska seinä kääntyy siellä poispäin.'],
        show: { lines: [{ polys: plumb, can: 0 }] },
        model: () => plumb.map((p) => st(0, p, { cap: 'skinny', dist: 9, speed: 30 })),
        checks: [{ type: 'width', id: 'p', guide: plumb, color: 0, cal: true, w: 4, label: 'Langat' }, { type: 'clean', allow: 'plumb', base: 'plumb', color: 0, tol: 0.2 }, { type: 'drips', max: 1 }] },
      { title: 'Kirjain lankojen väliin', goal: 'Täytä jokainen kirjain omaan väliinsä. Leveys muuttuu, mutta korkeus ja pystyreunat pysyvät samoina.',
        steps: ['Punainen Super Fat, noin 18 cm seinästä', 'Alhaalta ylös lyhyinä vaakavetoina, langasta lankaan', 'Metalli ei ime: ohut kerros, pidä käsi koko ajan liikkeessä'],
        tips: ['Jos kaikki kirjaimet olisivat yhtä leveitä, viimeinen näyttäisi maasta katsottuna liian leveältä.', 'Seiso aina suoraan sen kohdan edessä, jota maalaat. Kurottaessa purkki kallistuu ja reuna karkaa.'],
        show: { zones: [['fill', 1]] },
        model: (Z) => fillS(Z.fill, 1, { step: 2.9, dist: 18, speed: 38, pause: 0.3 }),
        checks: [{ type: 'cover', zone: 'fill', color: 1, need: 0.92, w: 3, label: 'Fill' }, { type: 'clean', allow: 'g1', base: 'fill', color: 1, tol: 0.15 }, { type: 'drips', max: 2, w: 2 }] },
      { title: 'Seinä kääntyy pois', goal: 'Säiliö tummenee oikealle, joten kirjainten pitää tummua sen mukana. Sumuta syvää punaista kevyesti R:stä alkaen, eniten viimeiseen kirjaimeen.',
        steps: ['Purkki 3, soft-cap, noin 20 cm seinästä', 'Nopeat pystyvedot, vasemmalla vain henkäys väriä', 'Hidasta sitä mukaa, kun menet oikealle'],
        tips: ['Kun väri tummuu samaan tahtiin seinän kanssa, sana tuntuu kiertyvän säiliön ympäri.', 'Pystyvedot pystypinnassa: suunta kertoo muodon, vaikka kukaan ei huomaisi sitä.'],
        show: { zones: [['turn', 2]] },
        model: (Z) => down(Z.turn, 2.6).map((p) => { const k = Math.max(0, Math.min(1, (p[0][0] - at(2)) / (at(5) - at(2)))); return st(2, p, { cap: 'soft', dist: 20, speed: 42 - 16 * k, flow: 0.08 + 0.92 * k ** 1.2 }); }),
        checks: [{ type: 'layers', zones: ['l0', 'l2', 'l4'], label: 'Tumma lisääntyy oikealle', hint: 'viimeinen kirjain saa eniten tummaa', w: 3 }, { type: 'cover', zone: 'l4', color: 2, need: 0.6, w: 2, label: 'Viimeinen kirjain' }, { type: 'cover', zone: 'front', color: 1, need: 0.9, label: 'Alkupää kirkkaana' }, { type: 'clean', allow: 'g1', base: 'turn', color: 2, tol: 0.2 }, { type: 'drips', max: 2 }] },
      { title: 'Pystyt pystyssä', goal: 'Musta outline paljastaa jokaisen vinon viivan, joten vertaa sitä koko ajan lankaan. Vain R ja N saavat olla vinoja, ja nekin tarkoituksella.',
        steps: ['Musta NY Fat, noin 17 cm seinästä', 'Pystyviiva yhtenä vetona ylhäältä alas, sama väli lankaan koko matkan', 'Sisäaukot viimeiseksi'],
        tips: ['Laske polvista, älä vyötäröstä. Kun koko vartalo menee alas, viiva pysyy suorana.', 'Tarkista työ maasta. Sieltä kaikki muutkin sitä katsovat.'],
        show: { zones: [['outline', 3]] },
        model: (Z) => traceS(Z.olc, 3, { cap: 'nyfat', dist: 17, speed: 23 }),
        checks: [{ type: 'cover', zone: 'outline', color: 3, need: 0.85, w: 3, label: 'Outline' }, { type: 'width', id: 'v', guide: edge.slice(1, 4).map(([, x]) => [[x - ow / 2, y0 + 6], [x - ow / 2, y1 - 6]]), color: 3, cal: true, w: 2, label: 'Pystyviivat', name: 'Luotisuorat pystyt' }, { type: 'clean', allow: 'g2', base: 'outline', color: 3, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Valo auringon puolelle', goal: 'Aurinko tulee vasemmalta. Vedä jokaiseen kirjaimeen yksi valkoinen pystyvalo vasempaan reunaan, ja kavenna sitä kirjain kirjaimelta.',
        steps: ['Valkoinen NY Fat läheltä, noin 7 cm seinästä', 'T saa leveimmän valon ja I kapeimman: mene joka kirjaimella vähän lähemmäs', 'Reipas veto, ettei valo lähde valumaan'],
        tips: ['Kun valokin kapenee, kaari näkyy vielä puistonkin toiselta laidalta.', 'Langat saa jättää näkyviin. Ne kertovat, miten työ tehtiin.'],
        show: { zones: [['lit', 4]] },
        model: () => lit.map((p, i) => st(4, p, { cap: 'nyfat', dist: 7.5 - i, speed: 26 })),
        checks: [{ type: 'cover', zone: 'lit', color: 4, need: 0.6, w: 3, label: 'Valot' }, { type: 'clean', allow: 'gLit', base: 'lit', color: 4, tol: 0.5 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- level 4: a wall that already draws ----------
// The rendered gable at this seed (js/surfaces/render.js): copper downpipe, a crack in the plaster and an electrical cabinet.
const GABLE = { seed: 47, pipe: [204.3, 214.6], foot: 169, crack: [[326.2, 51.5], [327.5, 54.2], [330, 56], [333, 57.6], [334.4, 59.2], [338.5, 60.8], [343.4, 62.5]], box: { x: 334.6, y: 91, w: 47.8, h: 85.4 } };
function osat() {
  const { can, st, Sh, contours } = K;
  const region = { x: 126, y: 4, w: 264, h: 178 }, [p0, p1] = GABLE.pipe, px = (p0 + p1) / 2, c = [px, 31], sea = 126;
  // palm leaves: a bent spine with a pointed blade around it
  const leaf = (dx, dy, up, wd) => {
    const q = (t) => { const a = (1 - t) ** 2, b = 2 * t * (1 - t), d = t * t; return [c[0] * a + (c[0] + dx * 0.5) * b + (c[0] + dx) * d, c[1] * a + (c[1] + dy * 0.5 - up) * b + (c[1] + dy) * d]; };
    const spine = Array.from({ length: 21 }, (_, i) => q(i / 20)), side = (s) => spine.map((p, i) => { const a = spine[Math.max(0, i - 1)], b = spine[Math.min(20, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wd * Math.sin(Math.PI * (i / 20) ** 0.75) + (i < 2 ? 2.5 : 0); return [p[0] - (b[1] - a[1]) / l * w * s, p[1] + (b[0] - a[0]) / l * w * s]; });
    return { shape: Sh.poly([...side(1), ...side(-1).reverse()]), spine: spine.slice(3, 17), full: spine.slice(0, 20) };
  };
  const back = [[-52, 38, 26, 6], [52, 38, 26, 6], [-20, -17, 8, 6], [20, -17, 8, 6]].map((a) => leaf(...a)), front = [[-68, 12, 30, 7], [68, 12, 30, 7], [-30, 47, 18, 6], [30, 47, 18, 6], [-46, -14, 12, 6], [46, -14, 12, 6], [0, -22, 0, 6]].map((a) => leaf(...a));
  const backS = Sh.union(...back.map((l) => l.shape)), frontS = Sh.union(...front.map((l) => l.shape)), leaves = Sh.union(backS, frontS), nuts = Sh.union(Sh.circle(px - 7.5, c[1] + 9, 5.2), Sh.circle(px + 7.5, c[1] + 9, 5.2), Sh.circle(px, c[1] + 15, 5.4));
  const pipe = Sh.rect(p0, 0, p1 - p0, GABLE.foot + 2), sun = Sh.minus(Sh.circle(px, 100, 44), Sh.rect(0, sea, 400, 80)), water = Sh.union(...[[150, 298, 131], [138, 312, 141], [147, 304, 151.5]].map(([a, b, y]) => Sh.stroke([[[a, y], [b, y]]], 11.5)), Sh.rect(150, sea, 148, 20));
  const sand = Sh.poly(curve([[148, 176], [166, 162], [190, 152], [px, 149], [230, 152], [254, 162], [272, 176]])), G = GABLE.box;
  const cloud = Sh.union(Sh.circle(306, 38, 11), Sh.circle(322, 28, 14), Sh.circle(342, 26, 15), Sh.circle(359, 36, 12), Sh.rect(306, 34, 53, 15)), bolt = [[322, 45], ...GABLE.crack, [337, 74], [347.5, 75.5], [342.5, 88]];
  const waves = [[[146, 134], [170, 134]], [[256, 137], [288, 137]], [[158, 145], [176, 145]], [[270, 148], [296, 148]], [[262, 129.5], [276, 129.5]]], line = 2.4, ringed = [leaves, nuts, sand, cloud, Sh.stroke([bolt], 3)], O = Sh.union(...ringed.map((s) => Sh.grow(s, line))), solid = Sh.union(...ringed);
  return {
    ...onWall('render', GABLE.seed, region), cans: [can('c106', 'superfat'), can('c131', 'superfat'), can('c140', 'nyfat'), can('c142', 'nyfat'), can('c105', 'superfat'), can('c148', 'nyfat'), can('g2', 'superfat'), can('c102', 'nyfat'), can('g0', 'nyfat'), can('g7', 'universal')],
    shapes: { sun: Sh.minus(sun, pipe), water: Sh.minus(water, pipe), sky: Sh.union(sun, water), gSky: Sh.grow(Sh.union(sun, water), 3), behind: Sh.rect(p0, 56, p1 - p0, 98), back: Sh.minus(backS, frontS), front: frontS, leaves, gLeaves: Sh.grow(leaves, 3), crown: Sh.rect(px - 30, 6, 60, 46), trunk: Sh.rect(px - 9, 62, 18, 84), nuts, sand, foot: Sh.rect(px - 22, 154, 44, 16), gGround: Sh.grow(Sh.union(sand, nuts), 3),
      cloud, bolt: Sh.stroke([bolt], 2.8), boltC: Sh.stroke([bolt], 1.6), gStorm: Sh.union(Sh.grow(cloud, 3), Sh.stroke([bolt], 8)), outline: Sh.minus(O, solid), ...Object.fromEntries(ringed.map((s, i) => [`r${i}`, Sh.grow(s, line / 2)])), waves: Sh.stroke(waves, 1.6), g5: Sh.union(Sh.grow(O, 2.5), Sh.stroke(front.concat(back).map((l) => l.spine), 4)), g5w: Sh.union(water, sun) },
    phases: [
      { title: 'Aurinko putken taakse', goal: 'Katso seinää ennen luonnosta. Kuparinen syöksytorvi on valmis palmun runko, joten kaikki sen takana oleva maalataan ensin. Teippaa putki, niin se pysyy puhtaana.',
        steps: ['Teippi putken päälle aurinkoa ja merta varten (T)', 'Oranssi aurinko, puolikas kummallekin puolelle putkea, ja sen alle turkoosi meri', 'Irrota teippi (P) ja tarkista, että kupari on ennallaan'],
        tips: ['Teippi putken päälle maksaa minuutin. Putken puhdistaminen maksaa illan.', 'Kun taustan kaksi puolikasta osuvat kohdakkain, silmä uskoo niiden jatkuvan putken takana.'],
        show: { zones: [['sun', 0], ['water', 1]] },
        model: (Z) => [{ mask: Sh.rect(p0 - 0.3, 40, p1 - p0 + 0.6, 134) }, ...neat(Z.sun, 0, { cap: 'superfat', dist: 15, speed: 32, step: 2.6, line: { dist: 8 } }), ...neat(Z.water, 1, { cap: 'superfat', dist: 14, speed: 34, step: 2.6, line: { dist: 8 } }), { unmask: true }],
        checks: [{ type: 'peeled' }, { type: 'feature', id: 'pipe', mode: 'keep', zone: 'behind', max: 0.12, w: 3 }, { type: 'cover', zone: 'sun', color: 0, need: 0.88, w: 2, label: 'Aurinko' }, { type: 'cover', zone: 'water', color: 1, need: 0.85, w: 2, label: 'Meri' }, { type: 'clean', allow: 'gSky', base: 'sky', tol: 0.2 }, { type: 'drips', max: 2 }] },
      { title: 'Putki on runko', goal: 'Lehdet kasvavat putken yläpäästä ja peittävät sen. Tummat lehdet taakse, kirkkaat eteen, ja putkesta tulee puu.',
        steps: ['Tummanvihreät takalehdet ensin: kaksi ylös ja kaksi sivuille alas', 'Lime-vihreät etulehdet niiden päälle, tyvi aina putken kohdalla', 'Tumma keskisuoni jokaiseen lehteen yhdellä vedolla'],
        tips: ['Vie maali kiinni seinän omaan osaan. Jos väliin jää rako, putki on taas pelkkä putki.', 'Lehti on leveä keskeltä ja terävä kärjestä: aloita läheltä, käy kaukana ja palaa lähelle.'],
        show: { zones: [['back', 2], ['front', 3]] },
        model: (Z) => [...neat(Z.back, 2, { dist: 10, speed: 28, line: { dist: 5 } }), ...back.map((l) => st(2, l.full, { cap: 'nyfat', dist: 5, speed: 30 })), ...neat(Z.front, 3, { dist: 10, speed: 28, line: { dist: 5 } }), ...front.map((l) => st(3, l.full, { cap: 'nyfat', dist: 5, speed: 30 })), ...[...front, ...back].map((l) => st(2, l.spine, { cap: 'universal', dist: 9, speed: 24 }))],
        checks: [{ type: 'feature', id: 'pipe', mode: 'use', zone: 'crown', color: [2, 3], need: 0.6, w: 3 }, { type: 'cover', zone: 'front', color: [2, 3], need: 0.85, w: 2, label: 'Etulehdet' }, { type: 'cover', zone: 'back', color: [2, 3], need: 0.75, w: 2, label: 'Takalehdet' }, { type: 'clean', allow: 'gLeaves', base: 'leaves', color: [2, 3], tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Saari putken juureen', goal: 'Hiekkasaari peittää kohdan, jossa putki loppuu. Kolme kookospähkinää lehtien alle, ja puu on valmis.',
        steps: ['Vaalea oranssi Super Fat, noin 14 cm seinästä', 'Hiekka saa mennä putken alapään yli: siihen runko juurtuu', 'Ruskealla kolme pähkinää aivan lehtien tyveen'],
        tips: ['Kohta, jossa seinän osa loppuu, paljastaa tempun. Peitä se aina jollakin.', 'Vaalea väri tumman sokkelin päällä vaatii tavallista paksumman kerroksen.'],
        show: { zones: [['sand', 4], ['nuts', 5]] },
        model: (Z) => [...neat(Z.sand, 4, { cap: 'superfat', dist: 14, speed: 24, step: 2.4, line: { dist: 8 } }), ...neat(Z.nuts, 5, { dist: 8, speed: 26, line: { dist: 5, speed: 26 } })],
        checks: [{ type: 'feature', id: 'pipe', mode: 'use', zone: 'foot', color: 4, need: 0.7, w: 3 }, { type: 'cover', zone: 'sand', color: 4, need: 0.85, w: 2, label: 'Hiekka' }, { type: 'cover', zone: 'nuts', color: 5, need: 0.8, label: 'Kookospähkinät' }, { type: 'clean', allow: 'gGround', base: 'sand', color: [4, 5], tol: 0.2 }, { type: 'drips', max: 2 }] },
      { title: 'Halkeama on salama', goal: 'Halkeama kulkee vinosti alas kuin salama. Maalaa sen yläpuolelle ukkospilvi, seuraa halkeamaa keltaisella ja jatka viiva sähkökaapin reunalle asti.',
        steps: ['Tummanharmaa pilvi halkeaman yläpäähän', 'Keltainen NY Fat, noin 9 cm: ensin halkeamaa pitkin, sitten kaksi terävää mutkaa', 'Pysäytä salama juuri ennen kaappia'],
        tips: ['Älä taistele halkeamaa vastaan. Se on viiva, jonka seinä on piirtänyt jo valmiiksi.', 'Sähkökaappi jätetään aina rauhaan: siinä on varoituksia, jotka jonkun täytyy nähdä. Kuvassa se on nyt vitsin loppu.'],
        show: { zones: [['cloud', 6]], lines: [{ polys: [bolt], can: 7 }] },
        model: (Z) => [...neat(Z.cloud, 6, { cap: 'superfat', dist: 12, speed: 40, step: 2.6, line: { dist: 7 } }), st(7, bolt, { cap: 'nyfat', dist: 9, speed: 17 })],
        checks: [{ type: 'feature', id: 'crack', mode: 'use', color: 7, ring: 1, need: 0.5, max: 1, w: 3 }, { type: 'feature', id: 'box', mode: 'keep', max: 0.05, w: 2 }, { type: 'cover', zone: 'cloud', color: 6, need: 0.85, w: 2, label: 'Pilvi' }, { type: 'cover', zone: 'boltC', color: 7, need: 0.8, w: 2, label: 'Salama' }, { type: 'clean', allow: 'gStorm', base: 'cloud', color: [6, 7], tol: 0.2 }, { type: 'drips', max: 1 }] },
      { title: 'Ääriviiva sitoo kaiken', goal: 'Musta ääriviiva lehtiin, pähkinöihin, saareen, pilveen ja salamaan. Aurinko ja meri jäävät ilman, niin ne pysyvät kaukana.',
        steps: ['Musta NY Fat läheltä, noin 7 cm seinästä', 'Putkeen ei tule ääriviivaa: sen omat reunat riittävät', 'Lopuksi muutama valkoinen aalto mereen'],
        tips: ['Edessä olevat asiat saavat ääriviivan, kaukaiset eivät. Syvyys syntyy siitä.', 'Kun olet valmis, kysy ohikulkijalta, missä putki on. Jos hän joutuu etsimään, onnistuit.'],
        show: { zones: [['outline', 8]], lines: [{ polys: waves, can: 9 }] },
        model: (Z) => [...ringed.flatMap((_, i) => contours(Z[`r${i}`]).map((p) => st(8, p, { cap: 'nyfat', dist: 7, speed: 23 }))), ...waves.map((p) => st(9, p, { cap: 'universal', dist: 13, speed: 22 }))],
        checks: [{ type: 'cover', zone: 'outline', color: 8, need: 0.6, w: 3, label: 'Ääriviiva' }, { type: 'cover', zone: 'waves', color: 9, need: 0.5, w: 2, label: 'Aallot' }, { type: 'feature', id: 'box', mode: 'keep', max: 0.05, w: 2 }, { type: 'clean', allow: 'g5', base: 'outline', color: 8, tol: 0.3 }, { type: 'drips', max: 2 }] },
    ],
  };
}

// ---------- level 4: from the sketch to the wall ----------
function luonnoksesta() {
  const { box, can, st, Sh, fillS, rollRect, tool } = K;
  const region = box(272, 156), u = 25, gx = region.x + 98, gy = region.y + 14, k = 0.36, py = region.y + 46, px = region.x + 20;
  const big = ([x, y]) => [gx + x * u, gy + y * u], small = ([x, y]) => [px + 3 + x * u * k, py + 3 + y * u * k], mirror = (p) => p.map(([x, y]) => [6 - x, y]);
  // the fox in grid squares: x 0..6, y 0..5
  const half = [[3, 1.5], [2.15, 1.3], [0.95, 0.2], [0.75, 2], [0.3, 3.05], [1.55, 3.95], [3, 4.8]], face = [...half, ...mirror(half).reverse().slice(1)];
  const cheek = [[0.3, 3.05], [1.7, 2.95], [2.55, 3.75], [3, 4.8], [1.55, 3.95]], ear = [[1.2, 0.95], [1.05, 1.75], [1.85, 1.5]], eye = [[1.7, 2.42], [2.05, 2.7], [2.5, 2.74]], nose = [[2.65, 4.2], [3.35, 4.2], [3, 4.7]];
  const both = (p) => [p, mirror(p)], close = (p) => [...p, p[0]], lines = [close(face), ...both([cheek[0], cheek[1], cheek[2], cheek[3]]), ...both(close(ear)), ...both(eye), close(nose)];
  const grid = (f) => [...Array.from({ length: 7 }, (_, i) => [f([i, 0]), f([i, 5])]), ...Array.from({ length: 6 }, (_, i) => [f([0, i]), f([6, i])])], G = grid(big), marks = face.slice(0, -1).map(big);
  const P2 = (p) => Sh.poly(p.map(big)), F = P2(face), C = Sh.union(...both(cheek).map(P2)), E = Sh.union(...both(ear).map(P2)), Nn = P2(nose), orange = Sh.minus(F, Sh.union(C, E)), sketch = lines.map((p) => p.map(big)), ow = 3.2;
  const shine = [[[1.04, 0.72], [0.95, 1.95], [0.66, 2.68]], [[4.0, 1.42], [4.42, 1.07], [4.82, 0.66]]].map((p) => curve(p.map(big))), paper = Sh.rect(px - 3, py - 3, 6 * u * k + 12, 5 * u * k + 12), panel = { x: region.x + 6, y: region.y + 5, w: region.w - 12, h: region.h - 10 };
  return {
    region, wall: 'buff', seed: 26, cans: [can('g6', 'skinny'), can('c102', 'universal'), can('c106', 'superfat'), can('g7', 'superfat'), can('c112', 'nyfat'), can('g0', 'nyfat'), tool('c136', 'r25'), tool('g7', 'r18')],
    shapes: { grid: Sh.stroke(G, 5), gGrid: Sh.union(Sh.stroke(G, 5), paper), gMarks: Sh.union(...marks.map(([x, y]) => Sh.circle(x, y, 5)), paper), line: Sh.stroke(sketch, 1.6), gLine: Sh.union(paper, Sh.stroke(sketch, 7), Sh.union(...marks.map(([x, y]) => Sh.circle(x, y, 4)))), face: F, orange, cheek: C, ear: E, orangeCore: Sh.minus(P2(face), Sh.union(Sh.grow(C, 2.5), Sh.grow(E, 2.5), Sh.stroke([close(face).map(big)], 5))), gFace: Sh.union(Sh.grow(F, 3.5), paper), nose: Nn,
      ink: Sh.stroke(sketch.filter((_, i) => i !== 5 && i !== 6), ow), eyes: Sh.stroke([sketch[5], sketch[6]], 3.4), gInk: Sh.union(Sh.stroke(sketch, ow + 6), Nn, paper), shine: Sh.stroke(shine, 2) },
    prep: (Z) => [...rollRect(panel, 6, 25, { every: 1 }), ...rollRect({ x: px, y: py, w: 6 * u * k + 6, h: 5 * u * k + 6 }, 7, 18, { every: 1 }), ...fillS({ ...Z.orange, x: px + 3 + (Z.orange.x - gx) * k, y: py + 3 + (Z.orange.y - gy) * k, ppc: Z.orange.ppc / k }, 2, { cap: 'skinny', dist: 9, speed: 34, step: 0.9 }),
      ...grid(small).map((p) => st(4, p, { cap: 'superskinny', dist: 2.5, speed: 60, pause: 0.02 })), ...lines.map((p) => st(5, p.map(small), { cap: 'superskinny', dist: 4, speed: 22, pause: 0.02 }))],
    data: { marks },
    phases: [
      { title: 'Ruudukko seinään', goal: 'Paperilla on pieni kettu ja sen päällä ruudukko, kuusi ruutua leveä ja viisi korkea. Vedä seinään samanlainen, vain melkein kolme kertaa isompi.',
        steps: ['Vaalea skinny, noin 7 cm seinästä', 'Ensin seitsemän pystyviivaa, sitten kuusi vaakaviivaa', 'Tarkista, että ruudut ovat neliöitä: muuten kettu venyy'],
        tips: ['Oikealla seinällä viivat saa suoriksi liituun kastetulla narulla: pingota, nykäise ja irti.', 'Ruudun koko päättää työn koon. Laske se seinästä, älä paperista.'],
        show: { lines: [{ polys: G, can: 0 }] },
        model: () => G.map((p, i) => st(0, i % 2 ? p.slice().reverse() : p, { cap: 'skinny', dist: 7, speed: 34 })),
        checks: [{ type: 'width', id: 'g', guide: apart(G, 3), color: 0, cal: true, cvOk: 0.2, w: 4, label: 'Ruudukko' }, { type: 'clean', allow: 'gGrid', base: 'grid', color: 0, tol: 0.2 }, { type: 'drips', max: 1 }] },
      { title: 'Kulmat ruutu kerrallaan', goal: 'Katso paperista, missä ruudussa kulma on ja missä kohdassa ruutua. Merkitse sama kohta seinään pisteellä. Kaksitoista pistettä riittää koko pään ääriviivaan.',
        steps: ['Keltainen universal, noin 12 cm seinästä', 'Laske ruudut reunasta: korvan kärki on ensimmäisen ja toisen ruudun rajalla', 'Lyhyt napautus, ei pitkää painallusta'],
        tips: ['Älä ajattele kettua, ajattele yhtä ruutua. Silloin silmä ei korjaa mittoja omin päin.', 'Jos piste tuntuu olevan väärässä, laske uudelleen. Tunne on isossa koossa huono mittari.'],
        show: { dots: 'marks' },
        model: (Z, D) => D.marks.map(([x, y]) => st(1, [[x - 1, y], [x + 1, y]], { cap: 'universal', dist: 13, speed: 19 })),
        checks: [{ type: 'dots', points: 'marks', color: 1, r: 1.8, w: 4, label: 'Kulmat' }, { type: 'clean', allow: 'gMarks', base: 'line', color: 1, tol: 0.3 }, { type: 'drips', max: 1 }] },
      { title: 'Viiva pisteestä pisteeseen', goal: 'Yhdistä pisteet ja lisää posket, korvat, silmät ja kuono. Ruudukko näyttää, missä kohdassa viiva leikkaa ruudun reunan.',
        steps: ['Sama keltainen, pitkät ja kevyet vedot', 'Pään ääriviiva ensin, kasvot vasta sitten', 'Joka rivin jälkeen kymmenen askelta taakse'],
        tips: ['Katso viivaa vetäessäsi seuraavaa pistettä, älä suutinta.', 'Läheltä iso kuva näyttää aina väärältä. Totuus on kymmenen askeleen päässä.'],
        show: { lines: [{ polys: sketch, can: 1 }] },
        model: () => sketch.map((p) => st(1, p, { cap: 'universal', dist: 14, speed: 24 })),
        checks: [{ type: 'cover', zone: 'line', color: 1, need: 0.6, w: 4, label: 'Luonnosviiva' }, { type: 'clean', allow: 'gLine', base: 'line', color: 1, tol: 0.4 }, { type: 'drips', max: 1 }] },
      { title: 'Väri omaan ruutuunsa', goal: 'Oranssi pää, valkoiset posket ja tummat korvat. Väri peittää ruudukon ketun kohdalta, ja muu saa jäädä näkyviin.',
        steps: ['Oranssi Super Fat isoille pinnoille, reunat ensin lähempää', 'Posket valkoisella NY Fatilla', 'Korvien sisäpuoli tummanpunaisella, noin 8 cm seinästä'],
        tips: ['Iso pinta täyttyy nopeammin, kun teet sen ruutu kerrallaan etkä koko päätä yhtenä kenttänä.', 'Vertaa välillä paperiin: isossa koossa on helppo unohtaa, mikä jäi valkoiseksi.'],
        show: { zones: [['orange', 2], ['cheek', 3], ['ear', 4]] },
        model: (Z) => [...neat(Z.orange, 2, { cap: 'superfat', dist: 14, speed: 34, step: 2.6, line: { dist: 6 } }), ...neat(Z.cheek, 3, { cap: 'nyfat', dist: 11, speed: 26, line: { dist: 6 } }), ...neat(Z.ear, 4, { dist: 8, speed: 28, line: { dist: 5 } })],
        checks: [{ type: 'cover', zone: 'orange', color: 2, need: 0.88, w: 3, label: 'Oranssi' }, { type: 'cover', zone: 'cheek', color: [0, 3], need: 0.85, w: 2, label: 'Valkoiset posket' }, { type: 'cover', zone: 'ear', color: 4, need: 0.8, label: 'Korvat' }, { type: 'clean', allow: 'gFace', base: 'face', color: [2, 4], tol: 0.15 }, { type: 'drips', max: 2 }] },
      { title: 'Outline ja katse', goal: 'Musta outline luonnosviivan päälle, sitten kuono ja silmät. Lopuksi kaksi valkoista valoa vasemmalta tulevaan valoon.',
        steps: ['Musta NY Fat, noin 16 cm seinästä, rauhallinen vauhti', 'Silmät kahdella kaarella: tästä kettu saa ilmeensä', 'Valkoinen läheltä: yksi valo otsan reunaan ja yksi oikeaan korvaan'],
        tips: ['Viivan paksuus kasvaa kuvan mukana. Ohut outline isossa kuvassa näyttää lyijykynältä.', 'Jätä ruudukko taustalle, jos se on suora. Se kertoo, että osaat tämän.'],
        show: { zones: [['ink', 5], ['eyes', 5], ['nose', 5]], lines: [{ polys: shine, can: 3 }] },
        model: (Z) => [...sketch.map((p, i) => st(5, p, { cap: 'nyfat', dist: i === 5 || i === 6 ? 22 : 16, speed: i === 5 || i === 6 ? 11 : 15 })), ...fillS(Z.nose, 5, { cap: 'nyfat', dist: 7, speed: 26, step: 1.7 }), ...shine.map((p) => st(3, p, { cap: 'nyfat', dist: 5, speed: 26 }))],
        checks: [{ type: 'cover', zone: 'ink', color: 5, need: 0.82, w: 3, label: 'Outline' }, { type: 'cover', zone: 'eyes', color: 5, need: 0.75, w: 2, label: 'Silmät' }, { type: 'cover', zone: 'orangeCore', color: 2, need: 0.8, label: 'Oranssi ehjänä' }, { type: 'clean', allow: 'gInk', base: 'ink', color: 5, tol: 0.2 }, { type: 'drips', max: 2 }] },
    ],
  };
}

// ---------- level 4: a throw-up against the clock ----------
function kello() {
  const { box, can, st, Sh, letterZones, fillS, traceS } = K;
  const region = box(300, 150), set = letters('NYT', { x: region.x + 10, y: region.y + 14, w: 208, h: region.h - 30 }, { t: 0.36, ow: 0.05, gap: -0.015, shadow: [0.08, 0.09] }), { h } = set;
  // the clock beside the word: face, bells, feet and hands
  const cx = region.x + 254, cy = region.y + 78, r = 27, face = Sh.circle(cx, cy, r), bells = Sh.union(Sh.circle(cx - 17, cy - 29, 9), Sh.circle(cx + 17, cy - 29, 9)), feet = [[[cx - 15, cy + 25], [cx - 21, cy + 36]], [[cx + 15, cy + 25], [cx + 21, cy + 36]]], hands = [[[cx, cy], [cx, cy - 18]], [[cx, cy], [cx + 11, cy + 8]]];
  const rim = K.circlePts(cx, cy, r + 1.6), clock = Sh.union(Sh.grow(face, 4), Sh.grow(bells, 3), Sh.stroke(feet, 7)), z = letterZones(set);
  const ring = Sh.union(Sh.stroke([rim], 3.4), Sh.stroke(feet, 4.4), Sh.stroke(hands, 2.6)), limit = (max, w = 2) => ({ type: 'speed', max, w });
  return {
    region, wall: 'buff', seed: 45, cans: [can('c113', 'skinny'), can('c114', 'superfat'), can('g0', 'superfat'), can('g7', 'nyfat'), can('c102', 'superfat')],
    shapes: { ...z, face, bells, clock, ring, gAll: Sh.union(Sh.grow(Sh.union(set.outer, set.shadow), 2.5), Sh.grow(clock, 4)), gFast: Sh.grow(set.outer, 4), gClock: Sh.grow(clock, 3.5), glint: Sh.minus(Sh.rim(set.fill, 8), Sh.rim(set.fill, 4)) },
    phases: [
      { title: '0–1 min: luonnos', goal: 'Kello käy. Ensimmäinen minuutti kuuluu luonnokselle: kolme kirjainta ja herätyskellon ympyrä yhteen putkeen, ilman korjauksia.',
        steps: ['Vaaleanpunainen skinny, noin 11 cm seinästä, reipas vauhti', 'Kirjain kerrallaan ulkoreunaa pitkin', 'Päätä nyt, mihin varjo putoaa ja mikä jää pois, jos aika loppuu'],
        tips: ['Laita purkit riviin siinä järjestyksessä, jossa käytät niitä. Etsimiseen kuluu enemmän aikaa kuin maalaamiseen.', 'Luonnosta ei korjata. Fill peittää sen, mikä meni vinoon.'],
        show: { zones: [['sketch', 0]] }, model: (Z) => [...traceS(Z.fill, 0, { cap: 'skinny', dist: 11, speed: 42 }), st(0, K.circlePts(cx, cy, r), { cap: 'skinny', dist: 11, speed: 42 })],
        checks: [limit(35), { type: 'cover', zone: 'sketch', color: [0, 1], need: 0.22, w: 3, label: 'Luonnosviiva' }, { type: 'clean', allow: 'gAll', base: 'fill', tol: 0.12 }, { type: 'drips', max: 1 }] },
      { title: '1–4 min: fill', goal: 'Eniten aikaa vievä vaihe heti alkuun, kun kädet ovat tuoreet. Pinkki kirjaimiin, keltainen kelloon. Korkeintaan 110 sekuntia suihkua, loput ajasta liikut.',
        steps: ['Pinkki Super Fat, noin 18 cm seinästä', 'Pitkät vaakavedot suoraan kirjaimesta toiseen', 'Vaihda keltaiseen vasta, kun kaikki pinkki on valmis'],
        tips: ['Jokainen purkin vaihto vie viisi sekuntia. Tee yksi väri kerralla loppuun.', 'Reunat saavat jäädä rosoisiksi. Outline tulee kahden minuutin päästä ja siistii ne.'],
        show: { zones: [['fill', 1], ['face', 4]] }, model: (Z) => [...fillS(Z.fill, 1, { step: 3.3, dist: 18, speed: 50, pause: 0.16 }), ...fillS(Z.face, 4, { step: 3, dist: 14, speed: 46, pause: 0.16 })],
        checks: [limit(110, 3), { type: 'cover', zone: 'fill', color: [0, 1], need: 0.88, w: 3, label: 'Fill' }, { type: 'cover', zone: 'face', color: 4, need: 0.85, label: 'Kellotaulu' }, { type: 'clean', allow: 'gAll', base: 'fill', tol: 0.15 }, { type: 'drips', max: 2 }] },
      { title: '4–6 min: outline', goal: 'Outline tekee throw-upista luettavan, joten sille varataan kaksi minuuttia. Leveä cap kulkee nopeasti ja peittää fillin rosot.',
        steps: ['Musta Super Fat, noin 12 cm seinästä', 'Aloita vasemmalta ja kulje yhteen suuntaan, älä hypi', 'Hengitä: kiire kuuluu jalkoihin, ei käteen'],
        tips: ['Hidas on tasaista ja tasainen on nopeaa. Tärisevä viiva pitäisi vetää uudelleen, ja siihen ei ole aikaa.', 'Jos olet jäljessä aikataulusta, jätä sisäaukkojen viivat ohuiksi, älä pois.'],
        show: { zones: [['outline', 2]] }, model: (Z) => traceS(Z.olc, 2, { cap: 'superfat', dist: 12, speed: 27 }),
        checks: [limit(60, 3), { type: 'cover', zone: 'outline', color: 2, need: 0.85, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: [0, 1], need: 0.85, label: 'Fill näkyy yhä' }, { type: 'clean', allow: 'gFast', base: 'outline', color: 2, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: '6–7 min: varjo ja kello', goal: 'Sama musta purkki kädessä, joten tee kaikki muukin musta nyt: varjo kirjaimiin ja kellolle reunat, soittokuvut, jalat ja viisarit.',
        steps: ['Varjo oikealle alas, yksi leveä pyyhkäisy joka reunaan', 'Kellon ympyrä yhdellä vedolla, sitten kaksi pyöreää kupua', 'Viisarit viimeiseksi, läheltä'],
        tips: ['Varjo samalla värillä kuin outline säästää kokonaisen purkin vaihdon.', 'Tässä kohdassa voi jo lopettaa, jos aika loppui. Hyvä järjestys tarkoittaa, että työ on valmis joka vaiheen jälkeen.'],
        show: { zones: [['shadow', 2], ['ring', 2], ['bells', 2]] }, model: (Z) => [...K.contours(inset(Z.shadow, 1.7)).map((p) => st(2, p, { cap: 'superfat', dist: 13, speed: 40 })), st(2, rim, { cap: 'nyfat', dist: 16, speed: 26 }), ...[-17, 17].flatMap((d) => [K.circlePts(cx + d, cy - 29, 6.6), K.circlePts(cx + d, cy - 29, 3)]).map((p) => st(2, p, { cap: 'superfat', dist: 13, speed: 36 })), ...feet.map((p) => st(2, p, { cap: 'nyfat', dist: 22, speed: 22 })), ...hands.map((p) => st(2, p, { cap: 'nyfat', dist: 9, speed: 24 }))],
        checks: [limit(50), { type: 'cover', zone: 'shadow', color: 2, need: 0.75, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'ring', color: 2, need: 0.75, w: 2, label: 'Kellon viivat' }, { type: 'cover', zone: 'bells', color: 2, need: 0.75, label: 'Kellon soittokuvut' }, { type: 'clean', allow: 'gAll', base: 'shadow', color: 2, tol: 0.3 }, { type: 'drips', max: 2 }] },
      { title: '7–8 min: valot', goal: 'Viimeinen minuutti. Lyhyet valkoiset valot kirjainten vasempiin hartioihin ja yksi kellon lasiin. Sitten purkki maahan.',
        steps: ['Valkoinen NY Fat läheltä, noin 9 cm', 'Yksi veto valoa kohti, kaikki samalta puolelta', 'Kun viimeinen valo on seinässä, astu taakse äläkä koske enää'],
        tips: ['Valot jätetään viimeiseksi, koska ne voi jättää pois. Luonnosta ei voi.', 'Ota aika ylös ja tee sama huomenna. Kolmannella kerralla sinulle jää minuutti yli.'],
        show: { zones: [['glint', 3]] }, model: (Z) => [...facing(Z.fill, 5.5, -2.35, { cos: 0.7, min: 7 }).map((p) => st(3, (p[0][1] > p[p.length - 1][1] ? p.slice().reverse() : p).slice(0, 34), { cap: 'nyfat', dist: 9, speed: 26 })), st(3, ellArc(cx, cy, r - 7, -2.8, -1.9), { cap: 'nyfat', dist: 7, speed: 26 })],
        checks: [limit(20), { type: 'cover', zone: 'glint', color: 3, need: 0.14, w: 3, label: 'Valot' }, { type: 'clean', allow: 'gAll', base: 'glint', color: 3, tol: 0.2 }, { type: 'drips', max: 1 }] },
    ],
  };
}
const ellArc = (cx, cy, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

export default {
  lessons: [
    { id: 'p1-seina', track: 'path', level: 1, title: 'Paikka seinällä', short: 'Koko, reunat ja tyhjä tila: tagi, joka sopii omalle paikalleen.', build: seina },
    { id: 'p2-betoni', track: 'path', level: 2, title: 'Huokoinen betoni', short: 'Harkko juo maalia: leveä cap, kaksi kerrosta ja reilu outline.', build: betoni },
    { id: 'p3-pelti', track: 'path', level: 3, title: 'Kontin uurteet', short: 'Rungot harjanteille, lyhyet vedot eikä yhtään valumaa pellillä.', build: pelti },
    { id: 'p3-tiilisauma', track: 'path', level: 3, title: 'Tiili ja saumat', short: 'Tiilet ruudukkona, saumat kiinni kallistamalla ja varjo riveinä.', build: tiilisauma },
    { id: 'p3-varit', track: 'path', level: 3, title: 'Kolmen värin sopimus', short: 'Vaalea, keskisävy ja tumma samasta perheestä ja yksi vieras väri.', build: varit },
    { id: 'p3-budjetti', track: 'path', level: 3, title: 'Yhden purkin throw-up', short: 'Valmis throw-up 400 millilitralla: joka vaiheella on oma osuutensa.', build: budjetti },
    { id: 'p4-kolmivari', track: 'path', level: 4, title: 'Valo kolmella sävyllä', short: 'Vaalea, perus ja tumma: kirjaimet pyöristyvät, kun valo tulee yhdestä suunnasta.', build: kolmivari },
    { id: 'p4-yovalo', track: 'path', level: 4, title: 'Yöseinä', short: 'Katulampun alla: värit, jotka kestävät keltaisen valon, ja varjot poispäin lampusta.', build: yovalo },
    { id: 'p4-kaari', track: 'path', level: 4, title: 'Kaareva pinta', short: 'Vesitornin kylki kääntyy pois: pystyviivat pysyvät pystyssä ja kirjaimet kapenevat reunaa kohti.', build: kaari },
    { id: 'p4-osat', track: 'path', level: 4, title: 'Seinän osat mukaan', short: 'Putkesta palmun runko, halkeamasta salama ja kaapista kuvan ainoa kohta, johon ei kosketa.', build: osat },
    { id: 'p4-luonnoksesta', track: 'path', level: 4, title: 'Luonnoksesta seinälle', short: 'Sama ruudukko paperissa ja seinässä: pieni kettu kasvaa isoksi ruutu kerrallaan.', build: luonnoksesta },
    { id: 'p4-kello', track: 'path', level: 4, title: 'Kahdeksan minuutin throw-up', short: 'Järjestys ratkaisee: luonnos, fill, outline, varjo ja valot kelloa vastaan.', build: kello },
  ],
  styles: [], styleAfter: {}, styleGroups: [],
  // own block at the end of each level's basics, so the list shows one heading per level
  after: { 'p1-pahvi': ['p1-seina'], 'p2-freestyle': ['p2-betoni'], 'p3-tiili': ['p3-pelti', 'p3-tiilisauma', 'p3-varit', 'p3-budjetti'],
    'p4-rullalauta': ['p4-kolmivari', 'p4-yovalo', 'p4-kaari', 'p4-osat', 'p4-luonnoksesta', 'p4-kello'] },
  groups: Object.fromEntries(['p1-seina', 'p2-betoni', 'p3-pelti', 'p3-tiilisauma', 'p3-varit', 'p3-budjetti', 'p4-kolmivari', 'p4-yovalo', 'p4-kaari', 'p4-osat', 'p4-luonnoksesta', 'p4-kello'].map((id) => [id, 'Seinä ja sommittelu'])),
};
