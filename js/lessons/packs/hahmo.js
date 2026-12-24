// Lesson pack 'hahmo': an original cartoon character beside the letters, and glitter letters made of dots.
// See packs/index.js for the format. Helpers come from K, only inside build().
import { K } from '../catalog.js';

// ---------- small geometry helpers (plain maths, no K needed) ----------
const hashWord = (w) => { let h = 7; for (const ch of String(w || '')) h = (h * 31 + ch.charCodeAt(0)) % 2147483646; return h + 1; };
function inPoly(x, y, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
// closed polygon resampled to about `step` cm, closing point included
function resample(P, step = 0.8) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}
// the visible parts of a closed outline: points hidden by parts in front are dropped, the rest split into runs
function visibleRuns(P, front) {
  const pts = resample(P), vis = pts.map(([x, y]) => !front.some((F) => inPoly(x, y, F)));
  const start = vis.indexOf(false);
  if (start < 0) return [[...pts, pts[0]]];
  const runs = []; let cur = [];
  for (let k = 1; k <= pts.length; k++) {
    const i = (start + k) % pts.length;
    if (vis[i]) cur.push(pts[i]); else if (cur.length) { runs.push(cur); cur = []; }
  }
  if (cur.length) runs.push(cur);
  return runs.filter((r) => r.length > 2);
}
const ellipse = (cx, cy, rx, ry, n = 56, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const capsule = (a, b, w, n = 10) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], ang = Math.atan2(dy, dx), r = w / 2, out = [];
  for (let i = 0; i <= n; i++) { const t = ang - Math.PI / 2 + Math.PI * i / n; out.push([b[0] + Math.cos(t) * r, b[1] + Math.sin(t) * r]); }
  for (let i = 0; i <= n; i++) { const t = ang + Math.PI / 2 + Math.PI * i / n; out.push([a[0] + Math.cos(t) * r, a[1] + Math.sin(t) * r]); }
  return out;
};

// colour schemes: [body, body shade, cap and sneakers, their shade]
const SCHEMES = [
  ['c102', 'c103', 'c110', 'c111'], // yellow, red cap
  ['c130', 'c131', 'c106', 'c107'], // turquoise, orange cap
  ['c114', 'c115', 'c126', 'c127'], // pink, blue cap
  ['c142', 'c143', 'c118', 'c119'], // lime, violet cap
  ['c106', 'c107', 'c138', 'c139'], // orange, green cap
];

// The character: a round mascot with a cap and sneakers. cx = centre, by = ground line, s = scale (1 ≈ 110 cm tall).
// Returns shapes (keys prefixed with `px`), data and phase makers. Cans: sk sketch, b body, cp cap, bs/cs shades, k black, w white.
function character(cx, by, s, seed, px = 'h') {
  const rnd = K.seeded(seed * 7919 + 13);
  const { Sh } = K;
  const dir = rnd() < 0.5 ? -1 : 1, wave = rnd() < 0.6, hop = rnd() * 3;
  const T = (x, y) => [cx + x * s, by + (y - hop) * s];
  const hx = 0, hy = -80, R = 26;
  const head = ellipse(...T(hx, hy), R * s, R * s, 64, -Math.PI / 2);
  // cap dome: arc of a slightly bigger circle above the cap line
  const capY = hy - 5, Rc = R + 1.6, half = Math.acos((hy - capY) / Rc);
  const cap = Array.from({ length: 33 }, (_, i) => { const a = -Math.PI / 2 - half + 2 * half * i / 32; return T(hx + Math.cos(a) * Rc, hy + Math.sin(a) * Rc); });
  const brim = capsule(T(hx + dir * 8, capY), T(hx + dir * 40, capY + 1.5), 7 * s);
  const body = ellipse(...T(0, -41), 21 * s, 19 * s);
  const shoulder = (sx) => T(sx * 15, -48);
  const armR = wave ? [shoulder(dir), T(dir * 33, -70 - rnd() * 6)] : [shoulder(dir), T(dir * 30, -30)];
  const armL = [shoulder(-dir), T(-dir * 31, -30 + rnd() * 4)];
  const arms = [capsule(armR[0], armR[1], 8 * s), capsule(armL[0], armL[1], 8 * s)];
  const hands = [armR[1], armL[1]].map(([x, y]) => ellipse(x, y, 5 * s, 5 * s, 24));
  const legs = [-1, 1].map((k) => capsule(T(k * 9, -26), T(k * 10, -8), 8 * s));
  const shoes = [-1, 1].map((k) => { const [x, y] = T(k * 13, -5); return ellipse(x + k * 2 * s, y, 11 * s, 5.2 * s, 40); });
  // painter's order, front to back
  const parts = [brim, cap, head, ...hands, ...shoes, body, ...arms, ...legs];
  const capParts = [brim, cap, ...shoes], skinParts = [head, ...hands, body, ...arms, ...legs];
  const P = (pts) => Sh.poly(pts);
  const ow = Math.max(2, 2.1 * s);
  const lines = parts.flatMap((p, i) => visibleRuns(p, parts.slice(0, i)));
  const capU = Sh.union(...capParts.map(P)), skinU = Sh.union(...skinParts.map(P));
  const all = Sh.union(capU, skinU);
  const skinV = Sh.minus(skinU, capU);
  const d = 5 * s;
  const cres = (pts) => Sh.minus(P(pts), Sh.move(P(pts), -d, -d));
  const shSkin = Sh.minus(Sh.union(cres(head), cres(body)), capU);
  const shCap = Sh.union(cres(cap), ...shoes.map(cres));
  const eyeC = [T(hx - 9 + dir * 3, hy + 3), T(hx + 9 + dir * 3, hy + 3)];
  const eyes = Sh.union(...eyeC.map(([x, y]) => P(ellipse(x, y, 3 * s, 4.4 * s, 24))));
  const smile = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.18 + 0.64 * i / 10); return T(hx + dir * 3 + Math.cos(a) * 10, hy + 9 + Math.sin(a) * 6); });
  const lineS = Sh.stroke(lines, ow);
  const rimBand = (S) => Sh.minus(Sh.rim(S, 4 * s), Sh.rim(S, 1.6 * s));
  const shapes = {
    [px + 'All']: all, [px + 'G']: Sh.grow(all, 3), [px + 'G2']: Sh.grow(all, ow + 2.5),
    [px + 'Sk']: Sh.union(...parts.map((p) => Sh.minus(Sh.grow(P(p), 1.2), Sh.grow(P(p), -1.2)))),
    [px + 'Skin']: skinV, [px + 'SkinCore']: Sh.minus(Sh.grow(skinU, -1.5), Sh.grow(capU, 1.5)),
    [px + 'Cap']: capU, [px + 'CapCore']: Sh.grow(capU, -1.2),
    [px + 'ShS']: shSkin, [px + 'ShC']: shCap, [px + 'Lit']: Sh.minus(Sh.grow(skinU, -2.5), Sh.union(Sh.grow(shSkin, 1.5), capU)),
    [px + 'Line']: lineS, [px + 'Inner']: Sh.minus(Sh.grow(all, -1), Sh.grow(lineS, 1.5)),
    [px + 'Eyes']: eyes, [px + 'EyesCore']: Sh.grow(eyes, -0.6), [px + 'Mouth']: Sh.stroke([smile], 2.2),
    [px + 'Face']: Sh.union(Sh.grow(eyes, 2), Sh.stroke([smile], 5)),
    [px + 'Hl']: Sh.union(rimBand(P(cap)), rimBand(P(body))), [px + 'Hlc']: Sh.union(Sh.rim(P(cap), 2.8 * s), Sh.rim(P(body), 2.8 * s)),
  };
  const glints = eyeC.map(([x, y]) => [x - 1 * s, y - 1.6 * s]);
  const data = { [px + 'Glints']: glints, [px + 'Stars']: (Z) => K.pickPoints(Z[px + 'Hl'], 2) };
  const k = (n) => px + n;
  const { st, fillS, traceS, starS, dotS } = K;
  const phases = (c, allow = (key) => key) => ({
    sketch: {
      title: 'Hahmon muodot', goal: 'Luonnostele hahmo perusmuodoista: iso ympyrä päälle, soikio vartaloksi, lippis, kädet, jalat ja lenkkarit.',
      steps: ['Vaalea purkki ja skinny, 10–12 cm', 'Pää ja vartalo ensin isoina muotoina', 'Sitten lippis, kädet, jalat ja kengät'],
      tips: ['Hahmo rakentuu ympyröistä ja soikioista: muodot saavat mennä päällekkäin, fill peittää apuviivat.', 'Iso pää ja pieni vartalo tekee hahmosta söpön.'],
      show: { zones: [[k('Sk'), c.sk]] }, model: (Z) => skinPolysTrace(Z, c.sk),
      checks: [{ type: 'cover', zone: k('Sk'), color: c.sk, need: 0.25, w: 2, label: 'Muodot' }, { type: 'clean', allow: allow(k('G')), base: k('All'), color: c.sk, tol: 0.12 }, { type: 'drips', max: 2 }],
    },
    fill: {
      title: 'Hahmon fill', goal: 'Täytä vartalo ja pää yhdellä värillä, sitten lippis ja lenkkarit toisella.',
      steps: ['Vartalon väri (purkki ' + (c.b + 1) + ') ja super fat, 18–20 cm', 'Vaakavedot alhaalta ylös', 'Lippis ja kengät (purkki ' + (c.cp + 1) + ') NY Fatilla lähempää'],
      tips: ['Kaksi väriä riittää: hahmo erottuu kaukaa, kun värit ovat selvästi eri.', 'Pienet osat lähempää ja pienemmällä capilla.'],
      show: { zones: [[k('Skin'), c.b], [k('Cap'), c.cp]] },
      model: (Z) => [...fillS(Z[k('Skin')], c.b, { step: 2.6 }), ...fillS(Z[k('Cap')], c.cp, { cap: 'nyfat', dist: 14, speed: 26, step: 2 })],
      checks: [{ type: 'cover', zone: k('SkinCore'), color: c.b, need: 0.88, w: 3, label: 'Vartalo' }, { type: 'cover', zone: k('CapCore'), color: c.cp, need: 0.85, w: 2, label: 'Lippis ja kengät' }, { type: 'clean', allow: allow(k('G')), base: k('All'), color: [c.b, c.cp], tol: 0.15 }, { type: 'drips', max: 2 }],
    },
    shade: {
      title: 'Varjostus', goal: 'Tummempi sävy jokaisen pyöreän osan alaoikealle. Valo tulee vasemmalta ylhäältä.',
      steps: ['Tumma vartalon sävy (purkki ' + (c.bs + 1) + ') ja soft cap, noin 20 cm', 'Kuunsirppi pään ja vartalon reunaan', 'Tumma lippiksen sävy (purkki ' + (c.cs + 1) + ') lippikseen ja kenkiin'],
      tips: ['Kuunsirppivarjo tekee litteästä ympyrästä pallon.', 'Kaikki varjot samalle puolelle: yksi valonlähde.'],
      show: { zones: [[k('ShS'), c.bs], [k('ShC'), c.cs]] },
      model: (Z) => [...fillS(Z[k('ShS')], c.bs, { cap: 'soft', dist: 20, speed: 30, step: 2.2 }), ...fillS(Z[k('ShC')], c.cs, { cap: 'nyfat', dist: 13, speed: 28, step: 1.8 })],
      checks: [{ type: 'cover', zone: k('ShS'), color: c.bs, need: 0.55, w: 3, label: 'Vartalon varjo' }, { type: 'cover', zone: k('ShC'), color: c.cs, need: 0.5, w: 2, label: 'Lippiksen varjo' }, { type: 'cover', zone: k('Lit'), color: c.b, need: 0.75, label: 'Valopuoli' }, { type: 'clean', allow: allow(k('G')), base: k('ShS'), color: [c.bs, c.cs], tol: 0.3 }],
    },
    outline: {
      title: 'Hahmon ääriviiva', goal: 'Musta ääriviiva hahmon ympäri ja osien väliin: lippiksen reuna, pää, kädet ja kengät.',
      steps: ['Musta ja NY Fat (purkki ' + (c.k + 1) + '), 10–12 cm', 'Ulkoreuna ensin, sitten sisäviivat', 'Lopeta viiva siihen, missä osa menee toisen taakse'],
      tips: ['Edessä oleva osa saa koko ääriviivan, takana olevan viiva katkeaa siihen.', 'Sama viivan paksuus kaikkialla: hahmo näyttää siistiltä.'],
      show: { zones: [[k('Line'), c.k]] }, model: () => lines.map((p) => st(c.k, p, { ...K.outlineOpts(ow), speed: 18 })),
      checks: [{ type: 'cover', zone: k('Line'), color: c.k, need: 0.8, w: 3, label: 'Ääriviiva' }, { type: 'cover', zone: k('Inner'), color: [c.b, c.cp, c.bs, c.cs], need: 0.82, label: 'Värit näkyvät yhä' }, { type: 'clean', allow: allow(k('G2')), base: k('Line'), color: c.k, tol: 0.3 }, { type: 'drips', max: 2 }],
    },
    face: {
      title: 'Kasvot', goal: 'Kaksi soikeaa silmää ja hymy. Katse lippiksen lipan suuntaan.',
      steps: ['Musta NY Fat, 10 cm', 'Silmät: kaksi lyhyttä pystyvetoa vierekkäin', 'Hymy yhtenä tasaisena kaarena'],
      tips: ['Silmät vähän sivuun: hahmo katsoo jonnekin ja näyttää elävältä.', 'Hymyn päät ylös.'],
      show: { zones: [[k('Eyes'), c.k]], lines: [{ polys: [smile], can: c.k }] },
      model: () => [...eyeC.flatMap(([x, y]) => [-1, 1].map((dx) => st(c.k, [[x + dx * s, y - 3.2 * s], [x + dx * s, y + 3.2 * s]], { cap: 'nyfat', dist: 10, speed: 12 }))), st(c.k, smile, { cap: 'nyfat', dist: 10, speed: 16 })],
      checks: [{ type: 'cover', zone: k('EyesCore'), color: c.k, need: 0.75, w: 2, label: 'Silmät' }, { type: 'cover', zone: k('Mouth'), color: c.k, need: 0.6, w: 2, label: 'Hymy' }, { type: 'clean', allow: allow(k('G2')), base: k('Face'), color: c.k, tol: 0.5 }, { type: 'drips', max: 1 }],
    },
    hl: {
      title: 'Hahmon valot', goal: 'Ohut valkoinen valoviiva lippikseen ja vartaloon valon puolelle, kiilto silmiin ja pari tähteä.',
      steps: ['Valkoinen super skinny (purkki ' + (c.w + 1) + '), 5–7 cm', 'Valoviiva vasempaan yläreunaan', 'Silmiin pieni piste: hahmo herää eloon'],
      tips: ['Silmän kiilto on pienin mutta tärkein valo.', 'Vähän riittää.'],
      show: { zones: [[k('Hl'), c.w]], dots: k('Glints') },
      model: (Z, D) => [...traceS(Z[k('Hlc')], c.w, { cap: 'superskinny', dist: 7, speed: 20 }), ...D[k('Glints')].map((p) => dotS(c.w, p, { cap: 'skinny', dist: 7 })), ...starS(D[k('Stars')], c.w)],
      checks: [{ type: 'cover', zone: k('Hl'), color: c.w, need: 0.12, w: 2, label: 'Valoviiva' }, { type: 'dots', points: k('Glints'), color: c.w, r: 1, label: 'Silmien kiilto' }, { type: 'dots', points: k('Stars'), color: c.w, r: 1.6, label: 'Tähdet' }, { type: 'clean', allow: allow(k('G')), base: k('Hl'), color: c.w, tol: 0.8 }, { type: 'drips', max: 1 }],
    },
  });
  // construction shapes: trace every part as its own shape
  const sketchLines = parts.map((p) => [...resample(p, 1.2), p[0]]);
  function skinPolysTrace(Z, cc) { return sketchLines.map((p) => st(cc, p, { cap: 'skinny', dist: 12, speed: 24 })); }
  return { shapes, data, phases, all, scheme: SCHEMES[Math.floor(rnd() * SCHEMES.length)] };
}
const canSet = (sc) => [K.can('c105', 'skinny'), K.can(sc[0], 'superfat'), K.can(sc[2], 'nyfat'), K.can(sc[1], 'soft'), K.can(sc[3], 'nyfat'), K.can(K.BLACK, 'nyfat'), K.can('g7', 'superskinny')];
const CI = { sk: 0, b: 1, cp: 2, bs: 3, cs: 4, k: 5, w: 6 };

function hahmoBuild(region, seed) {
  const s = (region.h - 22) / 110;
  const ch = character(region.x + region.w / 2, region.y + region.h - 8, s, seed);
  const ph = ch.phases(CI);
  return { region, wall: 'brick', seed: 40 + (seed % 7), cans: canSet(ch.scheme), shapes: ch.shapes, data: ch.data, phases: [ph.sketch, ph.fill, ph.shade, ph.outline, ph.face, ph.hl] };
}

// throw-up letters with the character beside them
function hahmoStyleBuild(word, region) {
  const { Sh, P } = K;
  const seed = hashWord(word);
  const lw = region.w * 0.76, s = (region.h - 24) / 110;
  const set = K.bubbleSet(word, { x: region.x, y: region.y, w: lw, h: region.h });
  const ch = character(region.x + lw + (region.w - lw) * 0.42, region.y + region.h - 8, s, seed);
  const LZ = K.letterZones(set);
  const lettersG = Sh.grow(Sh.union(set.outer, set.shadow), 3);
  const shapes = { ...LZ, ...ch.shapes };
  // every clean check must allow the other half of the piece too
  const widenL = (ph) => ({ ...ph, checks: ph.checks.map((c) => (c.type === 'clean' ? { ...c, allow: c.allow + '+H' } : c)) });
  for (const key of ['g3fill', 'gOuter', 'g2outer', 'gAll', 'fill']) shapes[key + '+H'] = Sh.union(LZ[key], Sh.grow(ch.all, 3.5));
  for (const key of ['hG', 'hG2']) shapes[key + '+L'] = Sh.union(ch.shapes[key], lettersG);
  const ph = ch.phases(CI, (key) => key + '+L');
  const c = CI;
  const sketch = widenL(P.sketch(c.sk));
  const both = {
    title: 'Luonnos', goal: 'Luonnostele kirjaimet ja niiden viereen hahmo perusmuodoista. Kevyt viiva, fill peittää sen.',
    steps: ['Vaalea purkki ja skinny', 'Kirjainten ääriviivat ensin', 'Hahmo: pää ympyränä, vartalo soikiona, lippis, kädet ja lenkkarit'],
    tips: ['Hahmo kirjainten vieressä kertoo tarinan: se esittelee nimesi.', 'Pidä hahmo samankorkuisena kuin kirjaimet.'],
    show: { zones: [['sketch', c.sk], ['hSk', c.sk]] },
    model: (Z, D) => [...sketch.model(Z, D), ...ph.sketch.model(Z, D)],
    checks: [{ ...sketch.checks[0], label: 'Kirjainten luonnos' }, { ...ph.sketch.checks[0], label: 'Hahmon muodot' }, sketch.checks[1], ph.sketch.checks[1], { type: 'drips', max: 3 }],
  };
  const lfill = widenL({ ...P.fill(c.b), title: 'Kirjainten fill', goal: 'Täytä kirjaimet hahmon vartalon värillä: piece ja hahmo sopivat yhteen.' });
  const outline = {
    title: 'Outline', goal: 'Musta outline kirjainten ympärille ja hahmon ääriviivat samalla purkilla.',
    steps: ['Musta NY Fat, 10–12 cm', 'Kirjaimet ensin, sitten hahmo', 'Hahmon sisäviivat lopuksi'],
    tips: ['Sama viivan paksuus kirjaimissa ja hahmossa sitoo ne yhdeksi teokseksi.'],
    show: { zones: [['outline', c.k], ['hLine', c.k]] },
    model: (Z, D) => [...P.outline(c.k, set.ow).model(Z, D), ...ph.outline.model(Z, D)],
    checks: [...widenL(P.outline(c.k, set.ow, { fillColors: [c.b] })).checks.filter((x) => x.type !== 'drips'), ph.outline.checks[0], ph.outline.checks[1], ph.outline.checks[2], { type: 'drips', max: 3 }],
  };
  const shadow = widenL(P.shadow(c.k, 'shadow', { fillColors: [c.b] }));
  const hlL = widenL(P.highlight(c.w, 2));
  const hl = {
    ...ph.hl, title: 'Highlightit', goal: 'Valoviivat kirjainten yläkaariin ja hahmoon, kiilto silmiin ja muutama tähti.',
    show: { zones: [['hl', c.w], ['hHl', c.w]], dots: 'starPts' },
    model: (Z, D) => [...hlL.model(Z, D), ...ph.hl.model(Z, D)],
    checks: [{ ...hlL.checks[0], label: 'Kirjainten valot' }, hlL.checks[1], ...ph.hl.checks.filter((x) => x.type !== 'drips' && x.type !== 'clean'), { type: 'drips', max: 2 }],
  };
  return {
    region, wall: 'buff', seed: 44, cans: canSet(ch.scheme), shapes, data: { ...ch.data, starPts: (Z) => K.pickPoints(Z.hl, 2) },
    phases: [both, lfill, ph.fill, ph.shade, outline, shadow, ph.face, hl],
  };
}

// ---------- glitter letters: dots in three shades, light to dark away from the light ----------
const GLITTER = [['c113', 'c114', 'c115', 'c116'], ['c129', 'c130', 'c131', 'c132'], ['c117', 'c118', 'c119', 'c120'], ['c101', 'c102', 'c103', 'c104'], ['c125', 'c126', 'c127', 'c128']];
function kimalleBuild(word, region, o = {}) {
  const { Sh, P } = K;
  const seed = o.seed ?? hashWord(word);
  const fam = GLITTER[seed % GLITTER.length];
  const set0 = K.bubbleSet(word, region, { slant: 0.06 });
  const set = K.bubbleSet(word, region, { slant: 0.06, shadow: [set0.h * 0.065, set0.h * 0.075] });
  const LZ = K.letterZones(set);
  const gap = Math.max(5, set.h * 0.085), rd = gap * 0.3;
  // a short tap from further away: a round dot that does not drip
  const dot = (c, [x, y]) => K.st(c, [[x - 0.3, y], [x + 0.3, y]], { cap: 'superfat', dist: 12, speed: 3 });
  const shapes = { fill: set.fill, dotsIn: Sh.grow(set.fill, -rd * 0.8), gDots: Sh.grow(set.fill, 2.2), shadow: set.shadow, gAll: LZ.gAll, fillCore: LZ.fillCore, hl: set.hl, hlc: set.hlc };
  // per letter box: shade goes from light (top left) to dark (bottom right)
  const boxes = set.L.letters.map((lt) => { const p = lt.strokes.flat(); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return { x0: Math.min(...xs) - set.t / 2, x1: Math.max(...xs) + set.t / 2, y0: Math.min(...ys) - set.t / 2, y1: Math.max(...ys) + set.t / 2, p }; });
  const near = (x, y) => { let best = boxes[0], bd = 1e9; for (const b of boxes) for (const q of b.p) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < bd) { bd = d; best = b; } } return best; };
  let cache = null;
  const bands = (Z) => {
    if (cache) return cache;
    const R = Z.dotsIn, out = [[], [], []];
    const at = (x, y) => { const i = Math.round((y - R.y) * R.ppc), j = Math.round((x - R.x) * R.ppc); return i >= 0 && j >= 0 && i < R.h && j < R.w && R.m[i * R.w + j]; };
    let row = 0;
    for (let y = region.y; y < region.y + region.h; y += gap * 0.87, row++) {
      for (let x = region.x + (row % 2 ? gap / 2 : 0); x < region.x + region.w; x += gap) {
        if (!at(x, y)) continue;
        const b = near(x, y), u = 0.7 * (y - b.y0) / (b.y1 - b.y0) + 0.3 * (x - b.x0) / (b.x1 - b.x0);
        out[u < 0.4 ? 0 : u < 0.66 ? 1 : 2].push([x, y]);
      }
    }
    return (cache = out);
  };
  const rnd = K.seeded(seed + 5);
  const dotPhase = (k, title, goal, steps) => ({
    title, goal, steps, tips: k === 0 ? ['Pisteet samankokoisiksi: sama etäisyys ja sama lyhyt painallus joka kerta.', 'Valo tulee vasemmalta ylhäältä: vaaleat pisteet sinne.'] : k === 1 ? ['Keskisävy sitoo vaalean ja tumman: raja saa olla vähän rosoinen.'] : ['Tummat pisteet kauimpana valosta tekevät kirjaimista pyöreitä.'],
    show: { zones: [['fill', k]], dots: 'b' + k },
    model: (Z, D) => D['b' + k].map((p) => dot(k, p)),
    checks: [{ type: 'dots', points: 'b' + k, color: k, r: rd, w: 3, label: 'Pisteet' }, { type: 'clean', allow: 'gDots', base: 'fill', color: k, tol: 0.25 }, { type: 'drips', max: 2 }],
  });
  const sparkle = (Z) => { const all = bands(Z).flat(); const pts = []; for (let i = 0; i < 8 && all.length; i++) pts.push(all[Math.floor(rnd() * all.length)]); return pts.map(([x, y]) => [x + gap * 0.5, y]); };
  return {
    region, wall: o.wall || 'buff', seed: 60 + (seed % 5),
    cans: [K.can(fam[0], 'superfat'), K.can(fam[1], 'superfat'), K.can(fam[2], 'superfat'), K.can(fam[3], 'nyfat'), K.can('g7', 'superskinny')],
    shapes, data: { b0: (Z) => bands(Z)[0], b1: (Z) => bands(Z)[1], b2: (Z) => bands(Z)[2], sparks: sparkle, starPts: (Z) => K.pickPoints(Z.hl, 3) },
    phases: [
      dotPhase(0, 'Vaaleat pisteet', 'Vaaleimmat pisteet kirjainten valon puolelle, vasempaan yläosaan. Yksi lyhyt painallus per piste.', ['Vaalein sävy (purkki 1) ja super fat, noin 12 cm', 'Lyhyt napautus per piste: liian pitkä painallus valuu', 'Seuraa merkittyjä kohtia rivi kerrallaan']),
      dotPhase(1, 'Keskisävy', 'Keskisävyn pisteet kirjainten keskelle vaaleiden jatkoksi.', ['Keskisävy (purkki 2), sama etäisyys', 'Pidä rivit suorina ja välit tasaisina']),
      dotPhase(2, 'Tummat pisteet', 'Tummimmat pisteet alas oikealle, kauimmas valosta.', ['Tumma sävy (purkki 3)', 'Viimeiset rivit kirjainten alareunaan']),
      { title: 'Varjo', goal: 'Kiinteä varjo kirjainten alle oikealle syvimmällä sävyllä. Pistekirjaimet irtoavat seinästä.',
        steps: ['Syvin sävy (purkki 4) ja NY Fat, 14 cm', 'Täytä varjoalue vaakavedoin', 'Älä maalaa pisteiden päälle'],
        tips: ['Saman värin syvin sävy varjona pitää teoksen yhtenäisenä.'],
        show: { zones: [['shadow', 3]] }, model: (Z) => K.fillS(Z.shadow, 3, { cap: 'nyfat', dist: 14, speed: 26, step: 2.2 }),
        checks: [{ type: 'cover', zone: 'shadow', color: 3, need: 0.85, w: 3, label: 'Varjo' }, { type: 'clean', allow: 'gAll', base: 'shadow', color: 3, tol: 0.25 }, { type: 'drips', max: 2 }] },
      { title: 'Kimallus', goal: 'Valkoiset kimallepisteet pisteiden väleihin ja muutama tähti valon puolelle.',
        steps: ['Valkoinen super skinny (purkki 5), 5 cm', 'Pienet pisteet merkittyihin kohtiin', 'Tähti: kaksi lyhyttä ristikkäistä vetoa'],
        tips: ['Kimallus toimii säästeliäästi: muutama piste riittää.'],
        show: { dots: 'sparks' }, model: (Z, D) => [...D.sparks.map(([x, y]) => K.st(4, [[x - 0.4, y], [x + 0.4, y]], { cap: 'superskinny', dist: 6, speed: 5 })), ...K.starS(D.starPts, 4)],
        checks: [{ type: 'dots', points: 'sparks', color: 4, r: 1, w: 2, label: 'Kimallepisteet' }, { type: 'dots', points: 'starPts', color: 4, r: 1.6, label: 'Tähdet' }, { type: 'drips', max: 1 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p4-hahmo', track: 'path', level: 4, title: 'Hahmo', short: 'Pyöreä hahmo lippiksellä ja lenkkareilla: muodot, fill, varjot, ääriviiva ja valot.', build: () => hahmoBuild(K.box(200, 170), 3) },
    { id: 'p3-kimalle', track: 'path', level: 3, title: 'Kimallekirjaimet', short: 'Kirjaimet pisteistä kolmella sävyllä, syvä varjo ja valkoinen kimallus.', build: () => kimalleBuild('HOHTO', K.box(280, 130), { seed: 0 }) },
  ],
  styles: [
    { id: 's-hahmo', track: 'style', title: 'Hahmo ja throw-up', short: 'Oma nimi pullakirjaimin ja viereen pyöreä hahmo lippiksellä.', build: (ctx) => hahmoStyleBuild(ctx.word, K.box(370, 160)) },
    { id: 's-kimalle', track: 'style', title: 'Kimallekirjaimet', short: 'Oma nimi pisteistä kolmella sävyllä, varjo ja kimallus.', build: (ctx) => kimalleBuild(ctx.word, K.box(290, 130)) },
  ],
  after: { 'p4-rullalauta': ['p4-hahmo'], 'p3-fade': ['p3-kimalle'] },
  styleAfter: { 's-full': ['s-hahmo'], 's-kuplat': ['s-kimalle'] },
  groups: { 'p4-hahmo': 'Hahmot', 'p3-kimalle': 'Piecet', 's-hahmo': 'Piecet ja wildstyle', 's-kimalle': 'Hollow ja throw-up' },
  styleGroups: [],
};
