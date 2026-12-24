// Lesson pack 'sylinteri': colour and light techniques.
// 1. Sylinterivarjostus: tubes with highlight, mid-tone, core shadow and reflected light.
// 2. Irrotettu pudotusvarjo: a far, soft-edged drop shadow that lifts the letters off the wall.
// 3. Reunavalo ja vastavärit: a second (violet) light on the edges of an orange fill, triad palette.
// Helpers come from K at build time (see packs/index.js).
import { K } from '../catalog.js';

const LOWER_RIGHT = Math.PI / 4; // rim() angle for the band facing down-right (away from the light)

// ---------- 1. cylinder shading ----------
function cylinderBuild(word, region, o = {}) {
  const { Sh, can, st, fillS, hatch, contours, pickPoints, bubbleSet, letterZones, P, BLACK } = K;
  const WHITE = 'g7';
  const set = bubbleSet(word, region, { slant: 0.06 });
  const S = set.fill, t = set.t;
  const hlBand = Sh.minus(Sh.rim(S, t * 0.42), Sh.rim(S, t * 0.12));
  const core = Sh.minus(Sh.rim(S, t * 0.52, LOWER_RIGHT), Sh.rim(S, t * 0.17, LOWER_RIGHT));
  const refl = Sh.rim(S, t * 0.17, LOWER_RIGHT);
  const mid = Sh.minus(Sh.grow(S, -1), Sh.union(Sh.grow(hlBand, 1.5), Sh.grow(core, 1.5), Sh.grow(refl, 1.5)));
  const Z0 = letterZones(set);
  const shapes = { ...Z0, hlBand, core, refl, mid, reflG: Sh.grow(refl, 1.2), reflC: Sh.grow(S, -t * 0.07), gS: Sh.grow(S, 2) };
  // contour runs of an inset outline that fall inside the reflected-light band
  const runs = (Z) => {
    const Zm = Z.reflG, inside = (x, y) => { const i = Math.round((x - Zm.x) * Zm.ppc), j = Math.round((y - Zm.y) * Zm.ppc); return i >= 0 && j >= 0 && i < Zm.w && j < Zm.h && Zm.m[j * Zm.w + i]; };
    const out = [];
    for (const p of contours(Z.reflC)) { let run = []; for (const q of p) { if (inside(q[0], q[1])) run.push(q); else { if (run.length > 2) out.push(run); run = []; } } if (run.length > 2) out.push(run); }
    return out;
  };
  const c = o.colors || { mid: 'c126', core: 'c127', refl: 'c130', hl: 'c125' };
  return {
    region, seed: o.seed ?? 61,
    cans: [can(c.mid, 'superfat'), can(c.core, 'soft'), can(c.refl, 'nyfat'), can(c.hl, 'soft'), can(BLACK, 'nyfat'), can(WHITE, 'superskinny')],
    shapes, data: { starPts: (Z) => pickPoints(Z.hl, 2) },
    phases: [
      { ...P.fill(0), title: 'Perussävy', goal: 'Täytä kirjaimet keskisävyllä. Se on sylinterin väri siellä, missä valo ei ole suoraan eikä varjo syvä.',
        tips: ['Kuvittele jokainen kirjaimen veto putkeksi, jota valo osuu vasemmalta ylhäältä.', 'Tasainen pohja ensin: varjostus tulee sen päälle.'] },
      { title: 'Varjoydin', goal: 'Tummin kaista ei ole aivan reunassa vaan vähän sen sisäpuolella, oikealla alhaalla. Pehmeä cap ja kallistus: sumu leviää kohti valoa.',
        steps: ['Tumma sininen, soft-cap, 15–20 cm', 'Kallista purkkia noin 30°, sumu ylös vasemmalle (A + hiiri)', 'Täytä merkitty kaista, jätä reunaan kapea rako'],
        tips: ['Varjoydin on kohta, josta pinta kääntyy pois valosta. Se tekee kirjaimesta pyöreän.', 'Kallistus pitää varjon reunan pehmeänä valon puolella.'],
        show: { zones: [['core', 1]] }, model: (Z) => fillS(Z.core, 1, { cap: 'soft', dist: 17, speed: 27, step: 2, tilt: 30, tdir: -135 }),
        checks: [{ type: 'cover', zone: 'core', color: 1, need: 0.6, w: 3, label: 'Varjoydin' }, { type: 'cover', zone: 'mid', color: 0, need: 0.6, w: 2, label: 'Keskisävy näkyy' }, { type: 'clean', allow: 'gS', base: 'core', color: 1, tol: 0.5 }, { type: 'drips', max: 2 }] },
      { title: 'Heijastunut valo', goal: 'Aivan reunaan varjon alle kapea vaaleampi kaista. Seinästä heijastuva valo erottaa putken taustasta.',
        steps: ['Turkoosi, NY Fat, 6–8 cm', 'Seuraa kirjaimen alaoikeaa reunaa sisäpuolelta', 'Pidä kaista kapeana: se ei saa voittaa varjoa'],
        tips: ['Heijastus on aina himmeämpi kuin valokohta.', 'Ilman heijastusta varjo näyttää liimatulta, sen kanssa kappale pyöristyy.'],
        show: { zones: [['refl', 2]] }, model: (Z) => runs(Z).map((p) => st(2, p, { cap: 'nyfat', dist: 7, speed: 20 })),
        checks: [{ type: 'cover', zone: 'refl', color: 2, need: 0.4, w: 3, label: 'Heijastus' }, { type: 'cover', zone: 'core', color: 1, need: 0.5, w: 1, label: 'Varjoydin ehjä' }, { type: 'clean', allow: 'gS', base: 'refl', color: 2, tol: 0.8 }, { type: 'drips', max: 2 }] },
      { title: 'Valokohta', goal: 'Vaalea kaista valon puolelle, vähän reunan sisäpuolelle. Soft-cap ja kallistus: sumu liukuu keskisävyyn.',
        steps: ['Vaalea sininen, soft-cap, 15–20 cm', 'Kallistus noin 30°, sumu alas oikealle', 'Täytä merkitty kaista kevyin vedoin'],
        tips: ['Valokohta ja varjoydin ovat vastakkain: yhdessä ne tekevät putken.', 'Älä vie valoa ihan reunaan asti, muuten kirjain litistyy.'],
        show: { zones: [['hlBand', 3]] }, model: (Z) => fillS(Z.hlBand, 3, { cap: 'soft', dist: 17, speed: 27, step: 2, tilt: 30, tdir: 45 }),
        checks: [{ type: 'cover', zone: 'hlBand', color: 3, need: 0.55, w: 3, label: 'Valokohta' }, { type: 'cover', zone: 'mid', color: 0, need: 0.5, w: 1, label: 'Keskisävy näkyy' }, { type: 'cover', zone: 'core', color: 1, need: 0.5, w: 1, label: 'Varjo ehjä' }, { type: 'clean', allow: 'gS', base: 'hlBand', color: 3, tol: 0.5 }, { type: 'drips', max: 2 }] },
      P.outline(4, set.ow, { fillColors: [0, 1, 2, 3], need: 0.8 }),
      { ...P.highlight(5, 2), goal: 'Kirkkain kiilto valokohdan keskelle: ohut valkoinen viiva ja pari tähteä. Nyt putki kiiltää.',
        checks: [{ type: 'cover', zone: 'hl', color: 5, need: 0.12, w: 2, label: 'Kiilto' }, { type: 'dots', points: 'starPts', color: 5, r: 1.6, label: 'Tähtikiillot' }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- 2. lifted drop shadow ----------
function liftShadowBuild(word, region, o = {}) {
  const { Sh, can, fillS, traceS, outlineOpts, st, contours, pickPoints, blockSet, letterZones, P, BLACK } = K;
  const set = blockSet(word, region, { t: 0.22, gap: 3.4 });
  const { h, ow } = set, O = set.outer;
  const off = [h * 0.21, h * 0.18], gap = ow + 3, soft = h * 0.07;
  const far = Sh.move(O, off[0], off[1]);
  const keepOut = Sh.grow(O, gap);
  const farBand = Sh.minus(Sh.rim(far, soft, LOWER_RIGHT), keepOut);
  const core = Sh.minus(Sh.minus(far, Sh.rim(far, soft * 0.8, LOWER_RIGHT)), keepOut);
  // the prep outline's soft grey halo (about 1.5 cm) reads as shadow grey, so it is left out of the gap checks
  const halo = Sh.grow(O, 1.5), gapRing = Sh.minus(Sh.grow(O, gap * 0.55), halo);
  const shapes = {
    ...letterZones(set), core, farBand, gapRing, notGap: Sh.minus(Sh.rect(0, 0, 400, 200), gapRing),
    allowCore: Sh.minus(Sh.grow(far, 3), Sh.minus(Sh.grow(O, gap * 0.45), halo)), allowFar: Sh.minus(Sh.grow(far, soft + 5), Sh.minus(Sh.grow(O, gap * 0.45), halo)),
    farG: Sh.grow(farBand, 1.5), coreIn: Sh.grow(core, -1.2), farC: Sh.grow(far, -soft * 0.3),
  };
  const runs = (Z) => {
    const Zm = Z.farG, inside = (x, y) => { const i = Math.round((x - Zm.x) * Zm.ppc), j = Math.round((y - Zm.y) * Zm.ppc); return i >= 0 && j >= 0 && i < Zm.w && j < Zm.h && Zm.m[j * Zm.w + i]; };
    const out = [];
    for (const p of contours(Z.farC)) { let run = []; for (const q of p) { if (inside(q[0], q[1])) run.push(q); else { if (run.length > 2) out.push(run); run = []; } } if (run.length > 2) out.push(run); }
    return out;
  };
  const c = o.colors || { fill: 'c102', shadow: 'g2' };
  return {
    region, seed: o.seed ?? 62,
    cans: [can(c.fill, 'superfat'), can(BLACK, 'nyfat'), can(c.shadow, 'nyfat'), can(c.shadow, 'soft'), can('g7', 'superskinny')],
    shapes, data: { starPts: (Z) => pickPoints(Z.hl, 3) },
    prep: (Z) => [...fillS(Z.fill, 0, { step: 2.6 }), ...traceS(Z.olc, 1, outlineOpts(ow))],
    phases: [
      { title: 'Varjon ydin', goal: 'Varjo on kauempana kuin tavallinen pudotusvarjo, ja sen ja kirjaimen väliin jää seinän värinen rako. Täytä varjon ydin terävästi.',
        steps: ['Tumma harmaa, NY Fat 12–15 cm', 'Täytä merkitty alue alas oikealle', 'Jätä rako kirjaimen ympärille tyhjäksi'],
        tips: ['Mitä kauempana varjo on, sitä korkeammalla kirjain leijuu.', 'Rako kirjaimen ja varjon välissä on koko tempun ydin: älä täytä sitä.'],
        show: { zones: [['core', 2]] }, model: (Z) => fillS(Z.coreIn, 2, { cap: 'nyfat', dist: 12, speed: 26, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'core', color: 2, need: 0.85, w: 3, label: 'Varjon ydin' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'allowCore', base: 'core', color: 2, tol: 0.4, w: 2 }, { type: 'drips', max: 2 }] },
      { title: 'Pehmeä kaukoreuna', goal: 'Varjon kaukaisin reuna sumenee. Kallista purkkia ja suihkuta kauempaa: sumu leviää poispäin kirjaimesta.',
        steps: ['Sama harmaa soft-capilla (Q/E vaihtaa capin), 20–25 cm', 'Kallistus noin 35°, sumu alas oikealle (A + hiiri)', 'Kulje varjon alaoikea reuna yhtenä vetona'],
        tips: ['Lähellä kirjainta varjo on terävä, kaukana pehmeä. Juuri niin oikea varjo käyttäytyy.', 'Kallistus tekee yhdestä vedosta sekä terävän että pehmeän reunan.'],
        show: { zones: [['farBand', 3]] }, model: (Z) => runs(Z).map((p) => st(3, p, { cap: 'soft', dist: 21, speed: 18, tilt: 35, tdir: 45 })),
        checks: [{ type: 'cover', zone: 'farBand', color: [2, 3], need: 0.45, w: 3, label: 'Kaukoreuna' }, { type: 'cover', zone: 'core', color: [2, 3], need: 0.8, w: 1, label: 'Ydin ehjä' }, { type: 'clean', allow: 'allowFar', base: 'farBand', color: [2, 3], tol: 1.2 }, { type: 'clean', allow: 'notGap', base: 'gapRing', color: [2, 3], tol: 0.25, w: 2 }, { type: 'drips', max: 2 }] },
      { ...P.highlight(4, 3), goal: 'Valkoiset valoviivat kirjainten yläreunoihin ja muutama tähti. Kirkas kirjain ja kaukainen varjo: kirjaimet nousevat seinästä.',
        checks: [{ type: 'cover', zone: 'hl', color: 4, need: 0.12, w: 2, label: 'Valoviivat' }, { type: 'dots', points: 'starPts', color: 4, r: 1.6, label: 'Tähtikiillot' }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- 3. rim light and complementary colours ----------
function rimLightBuild(word, region, o = {}) {
  const { Sh, can, st, fillS, hatch, contours, pickPoints, blockSet, letterZones, P, BLACK } = K;
  const WHITE = 'g7';
  const set = blockSet(word, { x: region.x + region.w * 0.04, y: region.y + region.h * 0.06, w: region.w * 0.92, h: region.h * 0.88 }, { t: 0.24, gap: 3.2 });
  const S = set.fill, O = set.outer, t = set.t, ow = set.ow;
  const bgOuter = Sh.grow(O, 11), gap = ow * 0.6;
  const bg = Sh.minus(bgOuter, Sh.grow(O, gap));
  const rim = Sh.rim(S, t * 0.28, LOWER_RIGHT);
  const spill = Sh.minus(Sh.rim(Sh.grow(O, 6), 6, LOWER_RIGHT), Sh.grow(O, 0.5));
  const Z0 = letterZones(set);
  const shapes = { ...Z0, bg, gBg: Sh.grow(bgOuter, 4), rim, rimG: Sh.grow(rim, 1.2), rimC: Sh.grow(S, -t * 0.1), gS: Sh.grow(S, 2), spill, spillG: Sh.grow(spill, 1.5), spillC: Sh.grow(O, 2.2), gSpill: Sh.grow(O, 12), fillNoRim: Sh.minus(Sh.grow(S, -1.5), Sh.grow(rim, 2)) };
  const runsOf = (Zc, Zm) => {
    const inside = (x, y) => { const i = Math.round((x - Zm.x) * Zm.ppc), j = Math.round((y - Zm.y) * Zm.ppc); return i >= 0 && j >= 0 && i < Zm.w && j < Zm.h && Zm.m[j * Zm.w + i]; };
    const out = [];
    for (const p of contours(Zc)) { let run = []; for (const q of p) { if (inside(q[0], q[1])) run.push(q); else { if (run.length > 2) out.push(run); run = []; } } if (run.length > 2) out.push(run); }
    return out;
  };
  const c = o.colors || { fill: 'c106', bg: 'c139', rim: 'c118' };
  return {
    region, seed: o.seed ?? 63,
    cans: [can(c.fill, 'superfat'), can(c.bg, 'superfat'), can(c.rim, 'soft'), can(BLACK, 'nyfat'), can(WHITE, 'superskinny')],
    shapes, data: { starPts: (Z) => pickPoints(Z.hl, 3) },
    phases: [
      { ...P.fill(0), goal: 'Oranssi fill. Triadissa oranssi, violetti ja vihreä ovat väriympyrällä tasavälein, joten ne tukevat toisiaan.',
        tips: ['Triadi: kolme väriä tasavälein väriympyrällä. Yksi hallitsee, kaksi muuta tukevat.', 'Oranssi on lämmin pääväri, violetti ja vihreä kylmiä vastapainoja.'] },
      { title: 'Vihreä tausta', goal: 'Tumma vihreä tausta kirjainten ympärille. Jätä kapea rako, outline tulee siihen.',
        steps: ['Tumma vihreä super fat, 20–25 cm', 'Kierrä kirjaimet tasaisena kaistana', 'Älä mene kirjainten päälle'],
        tips: ['Tumma tausta saa reunavalon hehkumaan.', 'Triadin kolmas väri taustaan sitoo työn yhteen.'],
        show: { zones: [['bg', 1]] }, model: (Z) => fillS(Z.bg, 1, { dist: 22, speed: 40 }),
        checks: [{ type: 'cover', zone: 'bg', color: 1, need: 0.8, w: 3, label: 'Tausta' }, { type: 'cover', zone: 'fillCore', color: 0, need: 0.85, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gBg', base: 'bg', color: 1, tol: 0.25 }, { type: 'drips', max: 3 }] },
      { title: 'Violetti reunavalo', goal: 'Toinen valonlähde tulee oikealta alhaalta. Violetti kaista kirjainten alaoikeaan reunaan, terävä reunassa ja pehmeä sisäänpäin.',
        steps: ['Violetti, soft-cap, 10–14 cm', 'Kallistus noin 35°, sumu ylös vasemmalle eli kirjaimen sisään (A + hiiri)', 'Seuraa kirjainten alaoikeaa reunaa'],
        tips: ['Reunavalo on kylmä ja täyttö lämmin: vastaväri saa reunan hehkumaan.', 'Pidä kaista kapeana. Oranssi on yhä pääväri.'],
        show: { zones: [['rim', 2]] }, model: (Z) => runsOf(Z.rimC, Z.rimG).map((p) => st(2, p, { cap: 'soft', dist: 13, speed: 17, tilt: 35, tdir: -135 })),
        checks: [{ type: 'cover', zone: 'rim', color: 2, need: 0.45, w: 3, label: 'Reunavalo' }, { type: 'cover', zone: 'fillNoRim', color: 0, need: 0.7, w: 2, label: 'Oranssi hallitsee' }, { type: 'clean', allow: 'gS', base: 'rim', color: 2, tol: 0.7 }, { type: 'drips', max: 2 }] },
      P.outline(3, ow, { fillColors: [0, 2], need: 0.8 }),
      { title: 'Valo taustaan', goal: 'Sama violetti valo osuu myös taustaan: kevyt hehku outlinen ulkopuolelle alaoikealle.',
        steps: ['Violetti soft-cap, 18–22 cm', 'Kallistus, sumu poispäin kirjaimesta (alas oikealle)', 'Yksi nopea veto reunaa pitkin'],
        tips: ['Hehku taustassa kertoo, että valo on oikea eikä vain maalattu raita.', 'Kevyesti: violetti tumman vihreän päällä riittää vähällä.'],
        show: { zones: [['spill', 2]] }, model: (Z) => runsOf(Z.spillC, Z.spillG).map((p) => st(2, p, { cap: 'soft', dist: 17, speed: 17, tilt: 35, tdir: 45 })),
        checks: [{ type: 'cover', zone: 'spill', color: 2, need: 0.35, w: 3, label: 'Hehku' }, { type: 'cover', zone: 'outline', color: 3, need: 0.75, w: 1, label: 'Outline ehjä' }, { type: 'clean', allow: 'gSpill', base: 'spill', color: 2, tol: 1 }, { type: 'drips', max: 2 }] },
      { ...P.highlight(4, 3), goal: 'Päävalo tulee yhä vasemmalta ylhäältä: valkoiset valoviivat yläkulmiin ja pari tähteä.',
        checks: [{ type: 'cover', zone: 'hl', color: 4, need: 0.12, w: 2, label: 'Valoviivat' }, { type: 'dots', points: 'starPts', color: 4, r: 1.6, label: 'Tähtikiillot' }, { type: 'drips', max: 1 }] },
    ],
  };
}

const lessons = [
  { id: 'p3-sylinteri', track: 'path', level: 3, title: 'Sylinterivarjostus', short: 'Kirjaimet putkina: valokohta, keskisävy, varjoydin ja heijastunut valo.', build: () => cylinderBuild('ROLL', K.box(280, 135)) },
  { id: 'p3-irtovarjo', track: 'path', level: 3, title: 'Irrotettu pudotusvarjo', short: 'Varjo kauempana ja pehmeä kaukoreuna: kirjaimet leijuvat seinän edessä.', build: () => liftShadowBuild('LIFT', K.box(270, 140)) },
  { id: 'p4-reunavalo', track: 'path', level: 4, title: 'Reunavalo ja vastavärit', short: 'Oranssi fill, violetti reunavalo toisesta valosta ja vihreä tausta: triadi.', build: () => rimLightBuild('GLOW', K.box(300, 150)) },
];
const styles = [
  { id: 's-sylinteri', track: 'style', title: 'Sylinterivarjostus', short: 'Oma nimi putkina: valo, keskisävy, varjoydin ja heijastus.', build: (ctx) => cylinderBuild(ctx.word, K.box(290, 135), { seed: 64 }) },
  { id: 's-irtovarjo', track: 'style', title: 'Leijuvat kirjaimet', short: 'Oma nimi ja kauas irrotettu, pehmeäreunainen varjo.', build: (ctx) => liftShadowBuild(ctx.word, K.box(290, 140), { seed: 65, colors: { fill: 'c114', shadow: 'g2' } }) },
  { id: 's-reunavalo', track: 'style', title: 'Reunavalo', short: 'Oma nimi oranssina, violetti reunavalo ja vihreä tausta.', build: (ctx) => rimLightBuild(ctx.word, K.box(310, 155), { seed: 66 }) },
];

export default {
  lessons, styles,
  after: { 'p3-3d-tyyli': ['p3-sylinteri', 'p3-irtovarjo'], 'p4-wildfull': ['p4-reunavalo'] },
  styleAfter: { 's-3d-tyyli': ['s-sylinteri', 's-irtovarjo'], 's-routa': ['s-reunavalo'] },
  groups: { 'p3-sylinteri': '3D-sarja', 'p3-irtovarjo': '3D-sarja', 'p4-reunavalo': 'Piecet', 's-sylinteri': 'Block ja 3D', 's-irtovarjo': 'Block ja 3D', 's-reunavalo': 'Piecet ja wildstyle' },
  styleGroups: [],
};
