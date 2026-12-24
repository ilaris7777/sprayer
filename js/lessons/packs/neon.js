// Lesson pack 'neon': neon tube letters on a dark wall, and double exposure
// (two words in transparent candy colours that mix where they overlap).
// See packs/index.js for the format. Helpers come from K at build time.
import { K } from '../catalog.js';

// shorten a polyline by a at the start and b at the end (cm)
function trim(p, a, b) {
  const cut = (q, d) => {
    let i = 1;
    while (i < q.length) {
      const l = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      if (l > d) { const u = d / l; return [[q[i - 1][0] + (q[i][0] - q[i - 1][0]) * u, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * u], ...q.slice(i)]; }
      d -= l; i++;
    }
    return q.slice(-2);
  };
  return cut(cut(p, a).reverse(), b).reverse();
}
const lenOf = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

// ---------- Neonputki ----------
// Single-line letters as glass tubes: dark roller base, glow of the same hue,
// the tube line with small breaks at the joints and a thin white core.
function tubeBuild(word, region, o = {}) {
  const { Sh, can, tool, st, fitWord, rollRect, contours } = K;
  const main = o.color || 'n2', base = o.base || 'g1';
  const L = fitWord(word, { x: region.x + region.w * 0.12, y: region.y + region.h * 0.2, w: region.w * 0.76, h: region.h * 0.6 }, { gap: 3.4, slant: o.slant ?? 0.06 });
  const tw = 2.8;
  // tubes break where they meet: each stroke ends a little short of its neighbour
  const segs = L.strokes.map((p) => { const l = lenOf(p), g = Math.min(2.4, l * 0.18); return trim(p, g, g); });
  const cores = segs.map((p) => { const l = lenOf(p), g = Math.min(1.2, l * 0.12); return trim(p, g, g); });
  const tube = Sh.stroke(segs, tw), core = Sh.stroke(cores, 0.9);
  const bgR = { x: region.x + 6, y: region.y + 6, w: region.w - 12, h: region.h - 12 };
  const bg = Sh.rect(bgR.x, bgR.y, bgR.w, bgR.h);
  const shapes = {
    bg, gbg: Sh.grow(bg, 4), tube, core, gTube: Sh.grow(tube, 1.6), gCore: Sh.grow(core, 1.1),
    ring: Sh.minus(tube, Sh.grow(core, 0.5)),
    halo: Sh.minus(Sh.grow(tube, 5), Sh.grow(tube, 0.6)), haloPath: Sh.grow(tube, 3),
    wallGlow: Sh.minus(Sh.grow(tube, 11), Sh.grow(tube, 5)), wallPath: Sh.grow(tube, 8.5), gWall: Sh.grow(tube, 16),
    far: Sh.minus(Sh.grow(bg, -3), Sh.grow(tube, 17)),
  };
  const cans = [tool(base, 'r18'), can(main, 'soft', 'neon'), can('g7', 'skinny')];
  const phases = [
    { title: 'Tumma pohja', goal: 'Rullaa koko alue tummaksi. Neonputki tarvitsee pimeän taustan, jotta hehku erottuu.',
      steps: ['Tela ja grafiitti, kasta (D)', 'Pystyvedot limittäin vasemmalta oikealle', 'Kasta, kun jälki alkaa raidoittua'],
      tips: ['Mitä tummempi pohja, sitä kirkkaampi hehku.', 'Telalla pohja syntyy nopeasti ja ilman sumua.'],
      show: { zones: [['bg', 0]] }, model: () => rollRect(bgR, 0, 18, { every: 1 }),
      checks: [{ type: 'cover', zone: 'bg', color: 0, need: 0.92, w: 3, label: 'Pohja' }, { type: 'even', zone: 'bg', color: 0, w: 2 }, { type: 'clean', allow: 'gbg', base: 'bg', color: 0, tol: 0.12 }] },
    { title: 'Hehku', goal: 'Pehmeä hehku putkien ympärille samalla sävyllä, kaukaa ja soft-capilla. Uloimmaksi vielä haalea kajo seinään.',
      steps: ['Neon pinkki ja soft-cap', 'Lähempi hehku 22–26 cm, kierrä putket', 'Seinän kajo 30–35 cm, nopeasti ja kevyesti'],
      tips: ['Hehku tehdään ennen putkea: sumu ei silloin sotke terävää viivaa.', 'Kajo saa jäädä läpikuultavaksi. Liika maali syö pimeän pohjan.'],
      show: { zones: [['halo', 1], ['wallGlow', 1]] },
      model: (Z) => [
        ...contours(Z.wallPath).map((p) => st(1, p, { cap: 'soft', dist: 34, speed: 34, flow: 0.55 })),
        ...contours(Z.haloPath).map((p) => st(1, p, { cap: 'soft', dist: 24, speed: 26 })),
        ...L.strokes.map((p) => st(1, p, { cap: 'soft', dist: 26, speed: 26 })),
      ],
      checks: [{ type: 'layers', zones: ['halo', 'wallGlow', 'far'], w: 3, label: 'Hehku himmenee ulospäin', hint: 'lisää soft-capilla hehkua putkien viereen ja haalea kajo sen ulkopuolelle' }, { type: 'clean', allow: 'gWall', base: 'halo', color: 1, tol: 0.3 }, { type: 'drips', max: 2 }] },
    { title: 'Putket', goal: 'Vedä jokainen putki yhtenä tasaisena viivana. Jätä pieni rako kohtiin, joissa putket kohtaavat.',
      steps: ['Sama pinkki, vaihda NY Fat (Q/E)', 'Noin 10 cm etäisyys, tasainen vauhti', 'Lopeta veto ennen liitosta: rako näyttää lasiputken päältä'],
      tips: ['Tasainen leveys tekee viivasta putken. Hidastus paksuntaa ja tekee siitä tussin.', 'Pinkki peittää tummalla huonosti: kaksi ohutta vetoa samaan kohtaan.'],
      show: { zones: [['tube', 1]], lines: [{ polys: segs, can: 1, faint: true }] },
      model: () => [...segs, ...segs.map((p) => p.slice().reverse())].map((p) => st(1, p, { cap: 'nyfat', dist: 10, speed: 18 })),
      checks: [{ type: 'cover', zone: 'tube', color: 1, need: 0.85, w: 3, label: 'Putket' }, { type: 'clean', allow: 'gWall', base: 'tube', color: 1, tol: 0.3 }, { type: 'drips', max: 2 }] },
    { title: 'Valkoinen ydin', goal: 'Ohut valkoinen viiva putken keskelle. Se on lasin kuumin kohta ja saa putken hehkumaan.',
      steps: ['Valkoinen skinny, 5–7 cm', 'Seuraa putken keskiviivaa', 'Aloita ja lopeta vähän ennen putken päätä'],
      tips: ['Ydin on selvästi putkea ohuempi: pinkki reuna jää näkyviin molemmin puolin.'],
      show: { lines: [{ polys: cores, can: 2 }] },
      model: () => cores.map((p) => st(2, p, { cap: 'skinny', dist: 6, speed: 16 })),
      checks: [{ type: 'cover', zone: 'core', color: 2, need: 0.6, w: 3, label: 'Ydin' }, { type: 'cover', zone: 'ring', color: 1, need: 0.45, w: 2, label: 'Putken reunat näkyvät' }, { type: 'clean', allow: 'gCore', base: 'core', color: 2, tol: 0.5 }, { type: 'drips', max: 1 }] },
  ];
  return { region, wall: o.wall || 'buff', seed: o.seed ?? 61, cans, shapes, phases };
}

// ---------- Kaksoisvalotus ----------
// Two words in candy over a chrome base: blue and yellow give green where they
// overlap, like two exposures on one frame. Each word gets its own outline.
function doubleBuild(wA, wB, region, o = {}) {
  const { Sh, can, fillS, traceS, outlineOpts, bubbleSet } = K;
  // the second word sits lower and to the right: the words cross in a band, both stay readable
  const bA = { x: region.x, y: region.y, w: region.w * 0.88, h: region.h * 0.72 };
  const bB = { x: region.x + region.w * 0.12, y: region.y + region.h * 0.26, w: region.w * 0.88, h: region.h * 0.72 };
  const A = bubbleSet(wA, bA, { slant: 0.06 }), B = bubbleSet(wB, bB, { slant: 0.06 });
  const fillAll = Sh.union(A.fill, B.fill), outerAll = Sh.union(A.outer, B.outer);
  const shapes = {
    fillAll, gAll: Sh.grow(outerAll, 1.5), gAll2: Sh.grow(outerAll, 2.5),
    fillA: A.fill, gA: Sh.grow(A.outer, 1.5), olA: A.outline, olcA: A.olc, coreA: Sh.grow(A.fill, -A.ow * 0.5),
    fillB: B.fill, gB: Sh.grow(B.outer, 1.5), olB: B.outline, olcB: B.olc, coreB: Sh.grow(B.fill, -B.ow * 0.5),
    onlyA: Sh.minus(Sh.grow(A.fill, -1), Sh.grow(B.fill, 1)), onlyB: Sh.minus(Sh.grow(B.fill, -1), Sh.grow(A.fill, 1)),
    mix: Sh.minus(Sh.grow(A.fill, -1), Sh.minus(Sh.grow(A.fill, -1), Sh.grow(B.fill, -1))),
    gOlA: Sh.grow(A.outer, 2.5), gOlB: Sh.grow(B.outer, 2.5),
  };
  const cA = o.colorA || 'k1', cB = o.colorB || 'c102';
  // 0 chrome, 1 candy A, 2 candy B, 3 outline A, 4 outline B
  const cans = [can('m0', 'superfat', 'chrome'), can(cA, 'nyfat', 'candy'), can(cB, 'nyfat', 'candy'), can(o.lineA || 'c124', 'nyfat'), can(o.lineB || 'c147', 'nyfat')];
  const candy = (k, R) => [...fillS(R, k, { cap: 'nyfat', dist: 16, speed: 34, step: 2.4 }), ...fillS(R, k, { cap: 'nyfat', dist: 16, speed: 34, step: 2.4, fromTop: true })];
  const phases = [
    { title: 'Kromipohja', goal: 'Täytä molempien sanojen kirjaimet kromilla. Kirkas pohja saa candyn kuultamaan.',
      steps: ['Kromi ja Super Fat, 18–22 cm', 'Vaakavedot alhaalta ylös', 'Yksi peittävä kerros riittää'],
      tips: ['Candy ei peitä: pohjan väri näkyy läpi. Siksi kromi tai valkoinen.'],
      show: { zones: [['fillAll', 0]] }, model: (Z) => fillS(Z.fillAll, 0, { step: 2.6 }),
      checks: [{ type: 'cover', zone: 'fillAll', color: 0, need: 0.9, w: 3, label: 'Kromipohja' }, { type: 'clean', allow: 'gAll', base: 'fillAll', color: 0, tol: 0.15 }, { type: 'drips', max: 2 }] },
    { title: `Sininen ${wA === wB ? 'kerros' : 'sana'}`, goal: 'Candy sininen ensimmäisen sanan päälle. Kaksi ohutta kerrosta, ei yhtä paksua.',
      steps: ['Candy sininen, NY Fat 15–18 cm', 'Ensimmäinen kerros alhaalta ylös', 'Toinen kerros ylhäältä alas'],
      tips: ['Candy tummuu joka kerroksella. Pidä kerrokset tasaisina, niin sävy pysyy samana.'],
      show: { zones: [['fillA', 1]] }, model: (Z) => candy(1, Z.fillA),
      checks: [{ type: 'cover', zone: 'fillA', color: 1, need: 0.85, w: 3, label: 'Sininen' }, { type: 'clean', allow: 'gA', base: 'fillA', color: 1, tol: 0.2 }, { type: 'drips', max: 2 }] },
    { title: 'Keltainen päälle', goal: 'Candy keltainen toisen sanan päälle. Siellä missä sanat menevät ristiin, sininen ja keltainen sekoittuvat vihreäksi.',
      steps: ['Keltainen candy-viivalla, NY Fat 15–18 cm', 'Kaksi ohutta kerrosta, myös sinisen päälle', 'Katso, miten päällekkäinen alue muuttuu'],
      tips: ['Läpikuultavat värit sekoittuvat kuin kaksi valotusta samaan kuvaan.', 'Kokeile myös toisin päin: keltainen alle ja sininen päälle.'],
      show: { zones: [['fillB', 2]] }, model: (Z) => candy(2, Z.fillB),
      checks: [{ type: 'cover', zone: 'onlyB', color: 2, need: 0.85, w: 3, label: 'Keltainen' }, { type: 'layers', zones: ['onlyB', 'onlyA', 'mix'], w: 2, label: 'Värit sekoittuvat ristikohdassa', hint: 'maalaa keltainen myös sinisen päälle' }, { type: 'clean', allow: 'gB', base: 'fillB', color: 2, tol: 0.2 }, { type: 'drips', max: 2 }] },
    { title: 'Ensimmäinen outline', goal: 'Tummansininen outline ensimmäisen sanan ympärille. Viiva kulkee myös toisen sanan päältä.',
      steps: ['Tumma indigo, NY Fat 8–14 cm', 'Seuraa sinisen sanan reunaa koko matkan', 'Älä katkaise viivaa toisen sanan kohdalla'],
      tips: ['Molemmat sanat saavat oman outlinen: silloin kumpikin luetaan erikseen.'],
      show: { zones: [['olA', 3]] }, model: (Z) => traceS(Z.olcA, 3, outlineOpts(A.ow)),
      checks: [{ type: 'cover', zone: 'olA', color: 3, need: 0.8, w: 3, label: 'Outline' }, { type: 'clean', allow: 'gOlA', base: 'olA', color: 3, tol: 0.25 }, { type: 'drips', max: 2 }] },
    { title: 'Toinen outline', goal: 'Tumma ruskea outline toisen sanan ympärille, myös sinisen sanan päältä.',
      steps: ['Tumma ruskea, NY Fat 8–14 cm', 'Seuraa keltaisen sanan reunaa', 'Kahden outlinen risteyksissä vedä viiva yhtenäisenä yli'],
      tips: ['Eri sävyiset outlinet kertovat, kumpi kirjain kuuluu kumpaankin sanaan.'],
      show: { zones: [['olB', 4]] }, model: (Z) => traceS(Z.olcB, 4, outlineOpts(B.ow)),
      checks: [{ type: 'cover', zone: 'olB', color: 4, need: 0.8, w: 3, label: 'Outline' }, { type: 'cover', zone: 'olA', color: [3, 4], need: 0.8, label: 'Ensimmäinen outline ehjänä' }, { type: 'clean', allow: 'gOlB', base: 'olB', color: 4, tol: 0.25 }, { type: 'drips', max: 2 }] },
  ];
  return { region, seed: o.seed ?? 62, cans, shapes, phases };
}

export default {
  lessons: [
    { id: 'p4-neonputki', track: 'path', level: 4, title: 'Neonputki', short: 'Kirjaimet hehkuvina lasiputkina tummalla seinällä.', build: () => tubeBuild('NEON', K.box(270, 125)) },
    { id: 'p4-kaksoisvalotus', track: 'path', level: 4, title: 'Kaksoisvalotus', short: 'Kaksi sanaa candyllä ristiin: sininen ja keltainen sekoittuvat vihreäksi.', build: () => doubleBuild('VESI', 'TULI', K.box(300, 150)) },
  ],
  styles: [
    { id: 's-neonputki', track: 'style', title: 'Neonputki', short: 'Oma nimi hehkuvina lasiputkina tummalla pohjalla.', build: (ctx) => tubeBuild(ctx.word, K.box(290, 130), { color: 'n2', seed: 63 }) },
    { id: 's-kaksoisvalotus', track: 'style', title: 'Kaksoisvalotus', short: 'Oma nimi kahdesti päällekkäin candyllä: värit sekoittuvat.', build: (ctx) => doubleBuild(ctx.word, ctx.word, K.box(310, 155), { seed: 64 }) },
  ],
  after: { 'p4-candy': ['p4-kaksoisvalotus'], 'p4-neon': ['p4-neonputki'] },
  styleAfter: { 's-silver': ['s-neonputki', 's-kaksoisvalotus'] },
  groups: { 'p4-neonputki': 'Erikoismaalit', 'p4-kaksoisvalotus': 'Erikoismaalit', 's-neonputki': 'Erikoismaalit', 's-kaksoisvalotus': 'Erikoismaalit' },
  styleGroups: ['Erikoismaalit'],
};
