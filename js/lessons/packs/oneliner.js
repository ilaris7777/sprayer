// Lesson pack 'oneliner': one-liner tags and throw-ups (one unbroken stroke),
// toistoseinä (the same tag row by row) and kaikuviiva (a tag echoed from
// farther and farther away, then a sharp tag on top).
// Helpers come from K at build time only (see packs/index.js).
import { K } from '../catalog.js';

const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
// Join open strokes into one continuous path: each next stroke runs the way
// whose start is nearer to where the can already is.
function joinOpen(strokes) {
  const out = [];
  for (const s of strokes) {
    if (!out.length) { out.push(...s); continue; }
    const at = out[out.length - 1];
    out.push(...(d2(at, s[s.length - 1]) < d2(at, s[0]) ? [...s].reverse() : s));
  }
  return out;
}
// Join closed loops (outline contours) into one path: enter each loop at its
// point nearest to the can, go round it once and close it.
function joinLoops(loops) {
  const left = loops.slice(), out = [];
  let at = left.length ? left[0][0] : [0, 0];
  while (left.length) {
    let bi = 0, bj = 0, bd = Infinity;
    left.forEach((p, i) => p.forEach((q, j) => { const d = d2(at, q); if (d < bd) { bd = d; bi = i; bj = j; } }));
    const p = left.splice(bi, 1)[0];
    const loop = [...p.slice(bj), ...p.slice(0, bj), p[bj]];
    out.push(...loop); at = loop[loop.length - 1];
  }
  return out;
}

// ---------- one-liner ----------
function onelinerBuild(word, region) {
  const { can, st, Sh, fitWord, bubbleSet, letterZones, contours, BLACK } = K;
  const tagBox = { x: region.x + 24, y: region.y + 8, w: region.w - 48, h: 40 };
  const A = fitWord(word, tagBox, { gap: 1.4, slant: 0.3 });
  const line = joinOpen(A.strokes);
  const tbBox = { x: region.x + region.w * 0.11, y: region.y + 50, w: region.w * 0.78, h: region.h - 50 };
  const set = bubbleSet(word, tbBox, { slant: 0.06 });
  const z = letterZones(set);
  const cans = [can(BLACK, 'skinny'), can('g7', 'nyfat')];
  return {
    region, wall: 'shutter', seed: 23, cans,
    shapes: { ...z, tag: Sh.stroke([line], 8) },
    phases: [
      { title: 'Tagi yhdellä vedolla', goal: 'Kirjoita tagi yhtenä jatkuvana viivana: purkki ei nouse kertaakaan. Kirjainten väliset siirrot jäävät näkyviin ja kuuluvat tyyliin.',
        steps: ['Skinny, noin 9 cm', 'Paina suutin pohjaan ensimmäisen kirjaimen alussa', 'Kulje koko ohjeviiva läpi ja päästä vasta lopussa'],
        tips: ['One-liner vaatii, että tiedät koko reitin etukäteen: kokeile ensin ilmassa.', 'Jos joudut nostamaan, aloita alusta (Tee uudelleen): arvio laskee vedot.'],
        show: { lines: [{ polys: [line], can: 0 }] },
        model: () => [st(0, line, { cap: 'skinny', dist: 9, speed: 26 })],
        checks: [{ type: 'strokeCount', n: 1, w: 3 }, { type: 'width', id: 'tag', guide: [line], color: 0, cal: true, tol: 0.6, w: 3 }, { type: 'clean', allow: 'tag', base: 'tag', color: 0, tol: 0.8 }, { type: 'drips', max: 2 }] },
      { title: 'Throw-up yhdellä vedolla', goal: 'Vedä throw-upin ääriviiva yhtenä vetona: ulkoreuna ja aukot samalla liikkeellä, siirrot suoraan seuraavaan muotoon.',
        steps: ['Valkoinen ja NY Fat, 10–14 cm', 'Aloita vasemmalta ulkoreunasta', 'Pidä vauhti tasaisena, älä pysähdy kulmissa'],
        tips: ['Nopea one-liner throw-up on klassinen tapa saada iso nimi seinälle hetkessä.', 'Sama paksuus koko matkalta näyttää varmalta kädeltä.'],
        show: { zones: [['outline', 1]] },
        model: (Z) => [st(1, joinLoops(contours(Z.olc)), { cap: 'nyfat', dist: 12, speed: 30 })],
        checks: [{ type: 'strokeCount', n: 1, w: 3 }, { type: 'cover', zone: 'outline', color: 1, need: 0.75, w: 3, label: 'Ääriviiva' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 1, tol: 0.4 }, { type: 'drips', max: 2 }] },
    ],
  };
}

// ---------- toistoseinä: the same tag row by row ----------
function punitionBuild(word, region, o = {}) {
  const { can, st, Sh, fitWord, BLACK } = K;
  const rows = o.rows ?? 4, per = o.per ?? 3, rh = (region.h - 16) / rows, cw = (region.w - 20) / per;
  const R = [];
  for (let r = 0; r < rows; r++) {
    const strokes = [];
    for (let k = 0; k < per; k++) strokes.push(...fitWord(word, { x: region.x + 10 + k * cw + 3, y: region.y + 8 + r * rh + 3, w: cw - 6, h: rh - 8 }, { gap: 1.5, slant: 0.28 }).strokes);
    R.push(strokes);
  }
  const all = R.flat();
  const nStrokes = all.length;
  return {
    region, wall: o.wall || 'brick', seed: 31, cans: [can(BLACK, 'skinny')],
    shapes: { band: Sh.stroke(all, 7) },
    phases: [{
      title: 'Toistoseinä', goal: `Kirjoita sama tagi rivi riviltä, ${per} kertaa joka riville. Jokainen rivi arvioidaan: sama koko, sama paksuus ja sama rytmi alusta loppuun.`,
      steps: ['Skinny, noin 9 cm', 'Vasemmalta oikealle, sitten seuraava rivi', 'Pidä sama vauhti: tagi, tauko, tagi'],
      tips: ['Toistoseinä on kuin kirjoitusharjoitus vihkoon: käsi oppii liikkeen, kun sitä toistaa.', 'Viimeinen rivi kertoo eniten: väsynyt käsi paljastaa epätasaisuuden.'],
      show: { lines: [{ polys: all, can: 0 }] },
      model: () => all.map((p) => st(0, p, { cap: 'skinny', dist: 9, speed: 34, pause: 0.04 })),
      checks: [
        ...R.map((g, i) => ({ type: 'width', id: `row${i}`, guide: g, color: 0, cal: true, tol: 0.5, name: `Rivi ${i + 1}`, w: 2 })),
        { type: 'speed', max: Math.round(rows * per * 4), name: 'Rytmi', w: 1 },
        { type: 'strokes', max: nStrokes + rows, w: 1 },
        { type: 'clean', allow: 'band', base: 'band', color: 0, tol: 0.7 }, { type: 'drips', max: 3 },
      ],
    }],
  };
}

// ---------- kaikuviiva: echoes from farther away, sharp tag on top ----------
function echoBuild(word, region) {
  const { can, st, Sh, fitWord, BLACK } = K;
  const base = { x: region.x + 24, y: region.y + 16, w: region.w - 84, h: region.h - 62 };
  const L = fitWord(word, base, { gap: 1.6, slant: 0.3 });
  const shift = (k) => L.strokes.map((p) => p.map(([x, y]) => [x + k * 9, y + k * 6]));
  const E = [shift(1), shift(2), shift(3)];
  const pass = [{ dist: 6, speed: 30, cap: 'nyfat' }, { dist: 14, speed: 22, cap: 'nyfat' }, { dist: 24, speed: 16, cap: 'nyfat' }];
  const cans = [can('c127', 'nyfat'), can('c126', 'nyfat'), can('c125', 'nyfat'), can(BLACK, 'skinny')];
  const echoPhase = (k) => ({
    title: ['Kaiku 1: lähellä', 'Kaiku 2: kauempana', 'Kaiku 3: kaukana'][k],
    goal: [
      'Ensimmäinen kaiku läheltä: terävä ja täyteläinen viiva vähän sivuun lopullisesta paikasta.',
      'Sama tagi taas vähän kauemmas siirrettynä ja kauempaa seinästä: viiva pehmenee ja levenee.',
      'Viimeinen kaiku kaukaa: leveä, pehmeä ja haalea, kuin ääni joka hiipuu.',
    ][k],
    steps: [`${['Tummansininen', 'Sininen', 'Vaaleansininen'][k]} ja NY Fat, noin ${pass[k].dist} cm seinästä`, 'Seuraa ohjeviivaa samalla liikkeellä kuin edellisessä', k ? 'Etäisyys tekee kaiun, ei eri cap' : 'Lähellä viiva on kapea ja terävä'],
    tips: k === 2 ? ['Mitä kauempaa suihkutat, sitä leveämpi ja haaleampi jälki: sama maalimäärä leviää isommalle alalle.', 'Joka kaiulla vähän vaaleampi sävy: kaiku hiipuu taustaan.'] : ['Etäisyys on purkin äänenvoimakkuus: lähellä kovaa ja terävää, kaukana hiljaista ja pehmeää.'],
    show: { lines: [{ polys: E[k], can: k }] },
    model: () => E[k].map((p) => st(k, p, pass[k])),
    checks: [{ type: 'width', id: `e${k}`, guide: E[k], color: k, cal: true, tol: 0.45 + k * 0.1, cvOk: 0.12 + k * 0.12, label: `Kaiku ${k + 1}`, w: 3 }, { type: 'clean', allow: `g${k}`, base: `g${k}`, color: k, tol: 1.2 }, { type: 'drips', max: 2 }],
  });
  return {
    region, wall: 'buff', seed: 17, cans,
    shapes: { g0: Sh.stroke(E[0], 8), g1: Sh.stroke(E[1], 11), g2: Sh.stroke(E[2], 16), top: Sh.stroke(L.strokes, 6) },
    phases: [echoPhase(0), echoPhase(1), echoPhase(2), {
      title: 'Terävä tagi päälle', goal: 'Lopuksi musta tagi kaikujen eteen läheltä ja varmasti. Kaiut jäävät taakse kuin liikkeen jälki.',
      steps: ['Musta ja skinny, noin 8 cm', 'Ohjeviiva on alkuperäinen paikka', 'Nopea, varma liike'],
      tips: ['Terävä etuala ja pehmeät kaiut tekevät syvyyttä ilman yhtään 3D-viivaa.'],
      show: { lines: [{ polys: L.strokes, can: 3 }] },
      model: () => L.strokes.map((p) => st(3, p, { cap: 'skinny', dist: 8, speed: 26 })),
      checks: [{ type: 'width', id: 'top', guide: L.strokes, color: 3, cal: true, tol: 0.45, cvOk: 0.2, label: 'Terävä tagi', w: 3 }, { type: 'clean', allow: 'top', base: 'top', color: 3, tol: 0.6 }, { type: 'drips', max: 2 }],
    }],
  };
}

export default {
  lessons: [
    { id: 'p2-oneliner', track: 'path', level: 2, title: 'One-liner', short: 'Tagi ja throw-up yhdellä vedolla: purkki ei nouse kertaakaan.', build: () => onelinerBuild('LOOP', K.box(300, 160)) },
    { id: 'p2-toistoseina', track: 'path', level: 2, title: 'Toistoseinä', short: 'Sama tagi rivi riviltä: tasainen jälki ja rytmi.', build: () => punitionBuild('SOLO', K.box(320, 170)) },
  ],
  styles: [
    { id: 's-oneliner', track: 'style', title: 'One-liner', short: 'Oma tagi ja throw-up yhdellä jatkuvalla vedolla.', build: (ctx) => onelinerBuild(ctx.word, K.box(300, 160)) },
    { id: 's-kaikuviiva', track: 'style', title: 'Kaikuviiva', short: 'Sama tagi kolmesti yhä kauempaa ja terävä tagi päälle.', build: (ctx) => echoBuild(ctx.word, K.box(300, 150)) },
  ],
  after: { 'p2-tagi': ['p2-oneliner', 'p2-toistoseina'] },
  styleAfter: { 's-tagi': ['s-oneliner', 's-kaikuviiva'] },
  groups: { 'p2-oneliner': 'Kirjaimet ja tagi', 'p2-toistoseina': 'Kirjaimet ja tagi', 's-oneliner': 'Tagit ja käsiala', 's-kaikuviiva': 'Tagit ja käsiala' },
  styleGroups: [],
};
