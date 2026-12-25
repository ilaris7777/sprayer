// Lesson pack 'sade': rain letters (controlled drips as stems) and northern lights
// (dark roller base, tilted soft-cap streaks, hollow letters). See packs/index.js.
import { K } from '../catalog.js';

// Rain letters: every letter is horizontal fat-cap bars; its vertical stems are
// controlled drips. Spray the bar, then hold the can still on the stem's spot
// until the run reaches the baseline.
// straight vertical skeleton segments become drips; everything else is sprayed
const isStem = (a, b, h) => Math.abs(b[1] - a[1]) >= h * 0.45 && Math.abs(b[0] - a[0]) <= Math.abs(b[1] - a[1]) * 0.2;
function splitLetter(lt, h) {
  const stems = [], rest = [];
  for (const s of lt.strokes) {
    let cur = [s[0]];
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1], b = s[i];
      if (isStem(a, b, h)) {
        if (cur.length > 1) rest.push(cur);
        stems.push({ x: (a[0] + b[0]) / 2, y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) });
        cur = [b];
      } else cur.push(b);
    }
    if (cur.length > 1) rest.push(cur);
  }
  // one drip per column
  const out = [];
  for (const st of stems.sort((p, q) => p.x - q.x)) { const o = out[out.length - 1]; if (o && st.x - o.x < 3) { o.y0 = Math.min(o.y0, st.y0); o.y1 = Math.max(o.y1, st.y1); } else out.push({ ...st }); }
  return { stems: out, rest };
}
function rainBuild(word, region, o = {}) {
  const { Sh, fitWord, st, dotS, can, BLACK } = K;
  // short, wide letters: a held drip reliably runs 10-12 cm, so the stems stay that long
  const top = { x: region.x + region.w * 0.08, y: region.y + region.h * 0.22, w: region.w * 0.84, h: o.h ?? 13 };
  const L = fitWord(word, top, { gap: 4, slant: 0, sx: 1.8 });
  const h = L.h;
  const ys = L.strokes.flat().map((p) => p[1]), yTop = Math.min(...ys), yBase = Math.max(...ys);
  const bars = [], stems = [];
  for (const lt of L.letters) {
    bars.push([[lt.x0 - 0.5, yTop], [lt.x1 + 0.5, yTop]]);
    const sp = splitLetter(lt, h);
    // drop short bits that sit on the top bar anyway
    for (const p of sp.rest) if (p.some(([, y]) => y > yTop + 1.5)) bars.push(p);
    stems.push(...sp.stems);
  }
  if (!stems.length) for (const lt of L.letters) stems.push({ x: (lt.x0 + lt.x1) / 2, y0: yTop, y1: yBase });
  const cap = o.cap || 'superfat';
  const dripPts = stems.map((s) => [s.x, s.y0 + 0.4]);
  const stemLines = stems.map((s) => [[s.x, s.y0 + 2], [s.x, s.y1]]);
  const stemLow = stems.map((s) => [[s.x, Math.max(s.y0 + 2, (s.y0 + s.y1) / 2)], [s.x, s.y1 - 1]]);
  const drops = L.letters.slice(0, -1).map((lt, i) => [(lt.x1 + L.letters[i + 1].x0) / 2, yBase - h * (i % 2 ? 0.25 : 0.55)]);
  drops.push([L.letters[0].x0 - 6, yBase - h * 0.3], [L.letters[L.letters.length - 1].x1 + 6, yBase - h * 0.6]);
  const barZ = Sh.stroke(bars, 3.2, 'round');
  const shapes = {
    bars: barZ, gbars: Sh.grow(barZ, 2.5),
    stems: Sh.stroke(stemLines, 2.4, 'butt'), stemLow: Sh.stroke(stemLow, 1.4, 'butt'),
    all: Sh.union(Sh.grow(barZ, 3), Sh.stroke(stems.map((s) => [[s.x, s.y0], [s.x, yBase + 24]]), 5, 'butt')),
    rain: Sh.union(Sh.grow(barZ, 3), Sh.stroke(stems.map((s) => [[s.x, s.y0], [s.x, yBase + 24]]), 5, 'butt'), ...drops.map(([x, y]) => Sh.circle(x, y, 3.5))),
  };
  const hold = o.hold ?? 0.12; // cm/s over 0.3 cm: about 2.5 s with the can still
  return {
    region, wall: o.wall || 'buff', seed: o.seed ?? 6, cans: [can(o.color || BLACK, cap), can(o.drop || 'c126', 'nyfat')], shapes, data: { dripPts, drops },
    phases: [
      { title: 'Vaakapalkit', goal: 'Vedä jokaisen kirjaimen yläpalkki ja kaikki muut osat paitsi suorat pystyrungot fat capilla. Reipas vauhti, ettei mikään valu vielä.',
        steps: ['Super Fat, noin 7 cm', 'Yläpalkki vasemmalta oikealle, sitten kaaret ja vinot', 'Älä pysähdy vedon päähän: valumat tehdään seuraavaksi'],
        tips: ['Sadekirjaimissa suorat pystyrungot tehdään valumilla. Jätä ne nyt tyhjiksi.', 'Pidä palkit samalla korkeudella, niin rivi näyttää räystäältä.'],
        show: { lines: [{ polys: bars, can: 0 }] }, model: () => bars.map((p) => st(0, p, { cap, dist: o.barDist ?? 7, speed: o.barSpeed ?? 34 })),
        checks: [{ type: 'cover', zone: 'bars', color: 0, need: 0.8, w: 3, label: 'Palkit ja kaaret' }, { type: 'clean', allow: 'gbars', base: 'bars', color: 0, tol: 0.4 }, { type: 'drips', max: 2, w: 2 }] },
      { title: 'Valumarungot', goal: 'Jokaisen pystyrungon kohdalla: lyhyt veto palkkiin ja purkki paikallaan, kunnes valuma ylettyy pohjaviivaan asti.',
        steps: ['Super Fat, lähelle seinää (4–5 cm)', 'Tähtää merkittyyn pisteeseen palkin päällä', 'Pidä suutin pohjassa ja purkki paikallaan: maali kerääntyy ja lähtee valumaan', 'Päästä irti, kun valuma on pohjaviivan kohdalla'],
        tips: ['Mitä kauemmin pidät, sitä pidemmälle valuma juoksee. Yksi valuma per runko.', 'Liian pitkä pito tekee lätäkön: kaksi valumaa vierekkäin näyttää vahingolta.'],
        show: { dots: 'dripPts', lines: [{ polys: stemLines, can: 0 }] },
        model: (Z, D) => D.dripPts.map(([x, y]) => st(0, [[x, y], [x, y + 0.3]], { cap, dist: o.dist ?? 4.5, speed: hold })),
        checks: [{ type: 'drips', min: stems.length, max: stems.length * 2 + 1, w: 3 }, { type: 'cover', zone: 'stemLow', color: 0, need: 0.25, w: 3, label: 'Rungot pohjaan asti' }, { type: 'clean', allow: 'all', base: 'stems', color: 0, tol: 1.2 }] },
      { title: 'Sadepisarat', goal: 'Lisää sininen pisara kirjainten väleihin ja sivuille. Lyhyt napautus riittää.',
        steps: ['Sininen NY Fat (purkki 2), noin 9 cm', 'Napauta merkittyihin kohtiin, purkki paikallaan'],
        tips: ['Pisarat jatkavat sadetta kirjainten ulkopuolelle: muutama riittää.'],
        show: { dots: 'drops' }, model: (Z, D) => D.drops.map((p) => dotS(1, p)),
        checks: [{ type: 'dots', points: 'drops', color: 1, r: 1.8, w: 3, label: 'Pisarat' }, { type: 'clean', allow: 'rain', base: 'bars', color: 1, tol: 0.5 }, { type: 'drips', max: 2 }] },
    ],
  };
}

// Northern lights: dark roller base, vertical green and violet soft-cap streaks
// with a tilted can, hollow letters on top so the lights show through.
function auroraBuild(word, region, o = {}) {
  const { Sh, st, tool, can, rollRect, bubbleSet, traceS, outlineOpts, starS, pickPoints } = K, WHITE = 'g7';
  const r = { x: region.x + 8, y: region.y + 8, w: region.w - 16, h: region.h - 16 };
  const base = Sh.rect(r.x, r.y, r.w, r.h);
  const set = bubbleSet(word, { x: region.x + region.w * 0.04, y: region.y + region.h * 0.12, w: region.w * 0.92, h: region.h * 0.86 }, { slant: 0.04 });
  // streak columns: alternating green and violet, curtain-like ripples
  const n = Math.max(6, Math.round(r.w / 26)), cols = [];
  for (let i = 0; i < n; i++) {
    const x = r.x + 14 + i * (r.w - 28) / (n - 1), y0 = r.y + 6 + (i % 3) * 5, y1 = r.y + r.h * (0.62 + 0.12 * ((i * 7) % 3) / 2);
    const bend = (i % 2 ? 1 : -1) * 3;
    cols.push({ k: i % 2, pts: [[x, y0], [x + bend, (y0 + y1) / 2], [x, y1]] });
  }
  const green = cols.filter((c) => c.k === 0).map((c) => c.pts), violet = cols.filter((c) => c.k === 1).map((c) => c.pts);
  const sZ = (ps) => Sh.stroke(ps, 4, 'round');
  const shapes = {
    base, gbase: Sh.grow(base, 3.5), baseCore: Sh.grow(base, -2),
    green: sZ(green), violet: sZ(violet), streaks: Sh.union(sZ(green), sZ(violet)),
    outline: set.outline, olc: set.olc, g2outer: Sh.grow(set.outer, 2.5), fillCore: Sh.grow(set.fill, -set.ow * 0.6),
    hl: set.hl, sky: Sh.minus(base, Sh.grow(set.outer, 4)),
  };
  const cans = [tool(o.base || 'c124', 'r18'), can(o.green || 'c138', 'soft'), can(o.violet || 'c118', 'soft'), can(o.line || WHITE, 'nyfat'), can(WHITE, 'superskinny')];
  const streak = (c) => (p) => st(c, p, { cap: 'soft', dist: 20, speed: 16, tilt: 35, tdir: -90 });
  return {
    region, wall: o.wall || 'underpass', seed: o.seed ?? 15, cans, shapes,
    data: { starPts: (Z) => pickPoints(Z.sky, 5) },
    phases: [
      { title: 'Tumma pohja telalla', goal: 'Rullaa koko alue tummaksi yötaivaaksi pystyvedoin. Revontulet hehkuvat vain tummaa vasten.',
        steps: ['Tela (J) ja syvä indigo, kasta (D)', 'Pystyvedot ylhäältä alas limittäin', 'Kasta ennen kuin jälki raidoittuu'],
        tips: ['Mitä tummempi pohja, sitä kirkkaammalta valo näyttää.', 'Anna pohjan kuivua hetki ennen sprayta.'],
        show: { zones: [['base', 0]] }, model: () => rollRect(r, 0, 18, { every: 1 }),
        checks: [{ type: 'cover', zone: 'base', color: 0, need: 0.9, w: 3, label: 'Pohja' }, { type: 'even', zone: 'baseCore', color: 0, w: 2 }, { type: 'clean', allow: 'gbase', base: 'base', color: 0, tol: 0.12 }] },
      { title: 'Valoverhot', goal: 'Vedä pystysuorat vihreät ja violetit juovat soft capilla ylhäältä alas. Kallista purkkia, niin juovan yläreuna jää pehmeäksi ja sumu nousee ylös.',
        steps: ['Vihreä soft cap (purkki 2), noin 20 cm', 'Kallista purkkia noin 35° (Q/E), sumu ylöspäin', 'Rauhallinen veto ylhäältä alas, pieni mutka keskellä', 'Violetti (purkki 3) väleihin samalla tavalla'],
        tips: ['Revontulet ovat verhoja: pystyjuovat, jotka aaltoilevat vähän.', 'Kaukaa ja kallistettuna väri jää läpikuultavaksi, eikä valu.'],
        show: { lines: [{ polys: green, can: 1, label: 'vihreä' }, { polys: violet, can: 2, label: 'violetti' }] },
        model: () => [...green.map(streak(1)), ...violet.map(streak(2))],
        checks: [{ type: 'cover', zone: 'green', color: 1, need: 0.4, w: 3, label: 'Vihreät juovat' }, { type: 'cover', zone: 'violet', color: 2, need: 0.4, w: 3, label: 'Violetit juovat' }, { type: 'clean', allow: 'gbase', base: 'streaks', color: [1, 2], tol: 0.3 }, { type: 'drips', max: 1 }] },
      { title: 'Ontot kirjaimet', goal: 'Vedä kirjainten ääriviivat vaalealla. Sisus jää tyhjäksi, joten revontulet näkyvät kirjainten läpi.',
        steps: ['Valkoinen NY Fat (purkki 4)', 'Purkki kohtisuoraan, 8–12 cm', 'Ulkoreuna ensin, sitten sisäaukot', 'Toinen kerros perään: vaalea peittää tumman vasta kahdella'],
        tips: ['Hollow-kirjain on pelkkä outline: tausta tekee fillin.', 'Tasainen viiva pitää kirjaimen koossa kirjavan taustan päällä.'],
        show: { zones: [['outline', 3]] }, model: (Z) => [...traceS(Z.olc, 3, outlineOpts(set.ow)), ...traceS(Z.olc, 3, { ...outlineOpts(set.ow), speed: 26 })],
        checks: [{ type: 'cover', zone: 'outline', color: 3, need: 0.8, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: [0, 1, 2], need: 0.75, w: 2, label: 'Valo näkyy läpi' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 3, tol: 0.3 }, { type: 'drips', max: 2 }] },
      { title: 'Tähdet', goal: 'Muutama tähti taivaalle kirjainten ulkopuolelle.',
        steps: ['Valkoinen super skinny (purkki 5), 5 cm', 'Kaksi lyhyttä ristikkäistä vetoa per tähti'],
        tips: ['Tähdet vain tummaan kohtaan: revontulten päällä ne katoavat.'],
        show: { dots: 'starPts' }, model: (Z, D) => starS(D.starPts, 4),
        checks: [{ type: 'dots', points: 'starPts', color: [3, 4], r: 1.6, w: 3, label: 'Tähdet' }, { type: 'drips', max: 1 }] },
    ],
  };
}

const lessons = [
  { id: 'p2-sade', track: 'path', level: 2, title: 'Sadekirjaimet', short: 'Vaakapalkit fat capilla ja pystyrungot hallituilla valumilla.', build: () => rainBuild('SADE', K.box(200, 90)) },
  { id: 'p5-revontulet', track: 'path', level: 5, title: 'Revontulet', short: 'Tumma telapohja, kallistetut soft cap -juovat ja ontot kirjaimet.', build: () => auroraBuild('YÖ', K.box(320, 160)) },
];
const styles = [
  { id: 's-sade', track: 'style', title: 'Sadekirjaimet', short: 'Oma nimi palkeista, joista valuu sadetta.', build: (ctx) => rainBuild(ctx.word, K.box(210, 90), { wall: 'shutter', seed: 8, barDist: 8, barSpeed: 44 }) },
  { id: 's-revontulet', track: 'style', title: 'Revontulet', short: 'Oma nimi onttona revontulten edessä, vesitornin kyljessä.', build: (ctx) => auroraBuild(ctx.word, K.box(360, 170), { wall: 'tower', seed: 13 }) },
];

export default {
  lessons, styles,
  after: { 'p2-fatcap': ['p2-sade'], 'p5-tela-pohja': ['p5-revontulet'] },
  styleAfter: { 's-fatcap': ['s-sade'], 's-roller': ['s-revontulet'] },
  groups: { 'p2-sade': 'Kirjaimet ja tagi', 'p5-revontulet': 'Tela ja sivellin', 's-sade': 'Tagit ja käsiala', 's-revontulet': 'Tela, sivellin ja muraali' },
  styleGroups: [],
};
