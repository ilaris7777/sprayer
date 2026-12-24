// Lesson pack 'bevel': bevelled block letters (needle + fill) and a finishing
// technique, cracks and worn edges. See packs/index.js for the format.
// Helpers come from K at build time only.
import { K } from '../catalog.js';
import { rasterize } from '../shapes.js';

const PPC = 3; // geometry raster, same as the lesson planner
const LX = -Math.SQRT1_2, LY = -Math.SQRT1_2; // light from the upper left

// nearest outside pixel for every pixel (8SSEDT): offset vectors in pixels
function nearestOut(R) {
  const { w, h, m } = R, N = w * h, BIG = 1 << 14;
  const ox = new Int16Array(N), oy = new Int16Array(N);
  for (let i = 0; i < N; i++) if (m[i]) { ox[i] = BIG; oy[i] = BIG; }
  const d2 = (i) => ox[i] * ox[i] + oy[i] * oy[i];
  const cmp = (i, x, y, ex, ey) => {
    const X = x + ex, Y = y + ey;
    let cx, cy;
    if (X < 0 || Y < 0 || X >= w || Y >= h) { cx = ex; cy = ey; } else { const j = Y * w + X; if (ox[j] === BIG) return; cx = ox[j] + ex; cy = oy[j] + ey; }
    if (cx * cx + cy * cy < d2(i)) { ox[i] = cx; oy[i] = cy; }
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i]) continue; cmp(i, x, y, -1, 0); cmp(i, x, y, 0, -1); cmp(i, x, y, -1, -1); cmp(i, x, y, 1, -1); }
    for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (m[i]) cmp(i, x, y, 1, 0); }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!m[i]) continue; cmp(i, x, y, 1, 0); cmp(i, x, y, 0, 1); cmp(i, x, y, 1, 1); cmp(i, x, y, -1, 1); }
    for (let x = 0; x < w; x++) { const i = y * w + x; if (m[i]) cmp(i, x, y, -1, 0); }
  }
  return { ox, oy };
}

const ring = (x, y, r) => Array.from({ length: 9 }, (_, i) => [x + Math.cos(i / 8 * Math.PI * 2) * r, y + Math.sin(i / 8 * Math.PI * 2) * r]);
const polyLen = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
// point and tangent at distance d along a polyline
function at(p, d) {
  let acc = 0;
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (acc + l >= d || i === p.length - 1) { const u = l ? Math.min(1, (d - acc) / l) : 0; return { x: p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, y: p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u, tx: (p[i][0] - p[i - 1][0]) / (l || 1), ty: (p[i][1] - p[i - 1][1]) / (l || 1) }; }
    acc += l;
  }
  return { x: p[0][0], y: p[0][1], tx: 1, ty: 0 };
}

// bevel geometry: light / dark faces, crease lines (corner -> centre line), ridge, glow points
const GEO = new Map();
function bevelGeo(word, region, o = {}) {
  const key = `${word}|${region.x},${region.y},${region.w},${region.h}|${o.t ?? ''}`;
  if (GEO.has(key)) return GEO.get(key);
  const { Sh, blockSet, contours } = K;
  const set = blockSet(word, region, { t: o.t ?? 0.26, gap: o.gap ?? 3 });
  const R = rasterize(set.fill, region, PPC);
  const { w, h, m } = R, { ox, oy } = nearestOut(R);
  const layer = { w, h, cut: new Uint8Array(w * h) };
  for (let i = 0; i < w * h; i++) if (m[i]) layer.cut[i] = ox[i] * LX + oy[i] * LY > 0 ? 1 : 2;
  const inside = (x, y) => { const i = Math.floor((x - R.x) * PPC), j = Math.floor((y - R.y) * PPC); return i >= 0 && j >= 0 && i < w && j < h && m[j * w + i] ? j * w + i : -1; };
  const depth = (x, y) => { const i = inside(x, y); return i < 0 ? -1 : Math.hypot(ox[i], oy[i]) / PPC; };
  // corners of the letter outline: sharp turns of the traced contour
  const creases = [], ends = [];
  for (const c of contours(R)) {
    const pts = c.slice(0, -1), n = pts.length, k = 2;
    if (n < 8) continue;
    const ang = pts.map((p, i) => {
      const a = pts[(i - k + n) % n], b = pts[(i + k) % n];
      const ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
      return Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / ((Math.hypot(ax, ay) * Math.hypot(bx, by)) || 1))));
    });
    for (let i = 0; i < n; i++) {
      if (ang[i] > 2.45) continue; // straight enough
      let best = true; for (let q = -2; q <= 2; q++) if (q && ang[(i + q + n) % n] < ang[i] - 1e-6) best = false;
      if (!best) continue;
      const p = pts[i], a = pts[(i - k + n) % n], b = pts[(i + k) % n];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      let dx = (a[0] - p[0]) / la + (b[0] - p[0]) / lb, dy = (a[1] - p[1]) / la + (b[1] - p[1]) / lb;
      const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      if (inside(p[0] + dx * 1.2, p[1] + dy * 1.2) < 0) { dx = -dx; dy = -dy; }
      // walk along the bisector until the depth stops growing: that is the centre line
      let bestD = 0, end = null;
      for (let s = 0.3; s < set.t * 1.2; s += 0.25) {
        const x = p[0] + dx * s, y = p[1] + dy * s, dd = depth(x, y);
        if (dd < 0) break;
        if (dd > bestD + 0.02) { bestD = dd; end = [x, y]; } else if (dd < bestD - 0.6) break;
      }
      if (!end || Math.hypot(end[0] - p[0], end[1] - p[1]) < set.t * 0.2) continue;
      creases.push([[p[0], p[1]], end]); ends.push(end);
    }
  }
  // glow points: where creases meet the centre line (three faces meet), merged
  const glow = [];
  for (const e of ends) { const g = glow.find((q) => Math.hypot(q[0] - e[0], q[1] - e[1]) < set.t * 0.35); if (g) g.n++; else glow.push(Object.assign([e[0], e[1]], { n: 1 })); }
  glow.sort((a, b) => b.n - a.n);
  const glowPts = glow.slice(0, 9).map(([x, y]) => [x, y]);
  // ridge: the letter centre lines, ends trimmed to stay inside the letter
  const ridge = set.letters.filter((p) => polyLen(p) > 2);
  // jagged highlights along the middle of each centre line
  const zig = [];
  for (const p of ridge) {
    const L = polyLen(p); if (L < 8) continue;
    const pts = [];
    for (let d = L * 0.22, s = 1; d <= L * 0.78; d += 1.1, s = -s) { const q = at(p, d); pts.push([q.x - q.ty * 0.55 * s, q.y + q.tx * 0.55 * s]); }
    if (pts.length > 2) zig.push(pts);
  }
  const lines = [...ridge, ...creases];
  const g = {
    set, R, layer, creases, ridge, lines, zig, glowPts, inside, depth, nearest: (x, y) => { const i = inside(x, y); return i < 0 ? null : [ox[i] / PPC, oy[i] / PPC]; },
    light: Sh.grid(layer, R.x, R.y, 1, PPC), dark: Sh.grid(layer, R.x, R.y, 2, PPC),
  };
  GEO.set(key, g);
  return g;
}

// cracks: jagged lines from the edge into the letter, one branch each
function crackLines(G, n, seed) {
  const rnd = K.seeded(seed), out = [];
  const edge = K.contours(G.R).flat();
  for (let k = 0; k < n * 4 && out.length < n; k++) {
    const p = edge[Math.floor((k * 0.618 % 1) * edge.length)];
    // inward: towards the letter's inside
    let ux = 0, uy = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (G.inside(p[0] + dx, p[1] + dy) >= 0) { ux += dx; uy += dy; }
    const ul = Math.hypot(ux, uy); if (!ul) continue;
    ux /= ul; uy /= ul;
    const walk = (x, y, ax, ay, steps) => {
      const pts = [[x, y]];
      for (let s = 0; s < steps; s++) {
        const a = Math.atan2(ay, ax) + (rnd() - 0.5) * 1.3, l = 1.6 + rnd() * 1.8;
        const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l;
        if (G.depth(nx, ny) < 0.9) break;
        x = nx; y = ny; pts.push([x, y]);
      }
      return pts;
    };
    const main = walk(p[0] + ux * 0.4, p[1] + uy * 0.4, ux, uy, 7);
    if (main.length < 4 || out.some((c) => Math.hypot(c[0][0] - main[0][0], c[0][1] - main[0][1]) < 14)) continue;
    out.push(main);
    const b = main[2], dir = rnd() < 0.5 ? 1 : -1;
    const br = walk(b[0], b[1], ux - uy * dir, uy + ux * dir, 3);
    if (br.length > 2) out.push(br);
  }
  return out;
}

// the bevel phases; c = [base, light, line, highlight]
function bevelPhases(G, c) {
  const { st, fillS, contours } = K;
  return [
    { title: 'Pohjafill', goal: 'Täytä kirjaimet tummemmalla sävyllä. Se jää varjon puoleisiksi pinnoiksi.',
      steps: ['Tumma sävy, fat cap 15–25 cm', 'Vaakavedot alhaalta ylös ja limitä puoliksi', 'Reunat saavat olla tarkat: outline tulee vain needlellä'],
      tips: ['Bevelissä koko kirjain on ensin yhtä tummaa pintaa. Valo tuodaan päälle.'],
      show: { zones: [['fill', c[0]]] }, model: (Z) => fillS(Z.fill, c[0], { step: 2.6 }),
      checks: [{ type: 'cover', zone: 'fill', color: c[0], need: 0.9, w: 3, label: 'Pohjafill' }, { type: 'clean', allow: 'gOuter', base: 'fill', color: c[0], tol: 0.15 }, { type: 'drips', max: 2 }] },
    { title: 'Valon puoleiset pinnat', goal: 'Valo tulee vasemmalta ylhäältä. Maalaa ylös ja vasemmalle kääntyvät pinnat vaaleammalla. Muut jäävät tummiksi.',
      steps: ['Vaalea sävy, fat cap lähempää (10 cm)', 'Täytä vain merkityt pinnat', 'Pinta päättyy kulmasta keskiviivaan kulkevaan vinoon rajaan'],
      tips: ['Jokaisella kirjaimen palkilla on kaksi lappeutta kuin katolla: valon puoli vaalea, toinen tumma.', 'Vino raja kannattaa ajaa vedon päätteellä tarkasti. Needle siistii sen lopuksi.'],
      show: { zones: [['light', c[1]]] }, model: (Z) => fillS(Z.light, c[1], { cap: 'nyfat', dist: 9, speed: 30, step: 1.6 }),
      checks: [{ type: 'cover', zone: 'light', color: c[1], need: 0.8, w: 3, label: 'Valopinnat' }, { type: 'cover', zone: 'darkCore', color: c[0], need: 0.7, w: 2, label: 'Varjopinnat tummina' }, { type: 'clean', allow: 'gLight', base: 'light', color: c[1], tol: 0.45 }, { type: 'drips', max: 2 }] },
    { title: 'Särmät needlellä', goal: 'Vedä ohut viiva jokaisesta kulmasta kirjaimen keskiviivaan ja sitten keskiviiva itse. Särmät erottavat pinnat toisistaan.',
      steps: ['Tumma purkki ja needle-cap', '8–10 cm etäisyys, tasainen nopea liike', 'Kulmasta sisäänpäin: viiva päättyy keskiviivaan'],
      tips: ['Needle roiskii, jos liikut hitaasti tai pysähdyt.', 'Kaikki kulmaviivat kohtaavat keskiviivan: siitä kirjain saa terävän harjan.'],
      show: { lines: [{ polys: G.lines, can: c[2] }] }, model: () => G.lines.map((p) => st(c[2], p, { cap: 'needle', dist: 9, speed: 20 })),
      checks: [{ type: 'width', id: 'cr', guide: G.lines, color: c[2], cal: true, cvOk: 0.35, w: 2, name: 'Särmät' }, { type: 'cover', zone: 'lineN', color: c[2], need: 0.45, w: 2, label: 'Särmät' }, { type: 'clean', allow: 'gOuter', color: c[2], base: 'lineZ', tol: 0.6 }, { type: 'drips', max: 2 }] },
    { title: 'Ääriviiva needlellä', goal: 'Kierrä kirjaimet ohuella needle-viivalla. Bevelissä ei tarvita paksua outlinea: pinnat tekevät muodon.',
      steps: ['Sama tumma, needle-cap', '8–10 cm, yksi pitkä veto kerrallaan', 'Pysy kirjaimen reunalla'],
      tips: ['Liikuta koko kättä olkapäästä. Ohut viiva näyttää heti, jos ranne nykii.'],
      show: { zones: [['olN', c[2]]] }, model: (Z) => contours(Z.olNc).map((p) => st(c[2], p, { cap: 'needle', dist: 9, speed: 18 })),
      checks: [{ type: 'cover', zone: 'olN', color: c[2], need: 0.5, w: 3, label: 'Ääriviiva' }, { type: 'cover', zone: 'lightCore', color: c[1], need: 0.6, label: 'Pinnat ehjinä' }, { type: 'clean', allow: 'g2outer', base: 'olN', color: c[2], tol: 0.4 }, { type: 'drips', max: 2 }] },
    { title: 'Välkkeet ja hehku', goal: 'Rosoinen valkoinen välke keskiviivan päälle ja pieni hehku jokaiseen kohtaan, jossa kolme pintaa kohtaa.',
      steps: ['Valkoinen needle, 5–7 cm', 'Välke: lyhyt siksak keskiviivaa pitkin', 'Hehku: pieni ympyrä 8–10 cm päästä merkittyihin pisteisiin'],
      tips: ['Välke vain palkin keskiosaan: päät jäävät rauhallisiksi.', 'Hehku kauempaa leviää pehmeäksi pilveksi.'],
      show: { zones: [['zigZ', c[3]]], dots: 'glowPts' },
      model: (Z, D) => [...G.zig.map((p) => st(c[3], p, { cap: 'needle', dist: 6, speed: 14 })), ...D.glowPts.map(([x, y]) => st(c[3], ring(x, y, 0.6), { cap: 'needle', dist: 9, speed: 7 }))],
      checks: [{ type: 'cover', zone: 'zigZ', color: c[3], need: 0.25, w: 2, label: 'Välkkeet' }, { type: 'dots', points: 'glowPts', color: c[3], r: 1.6, label: 'Hehkut' }, { type: 'clean', allow: 'gOuter', color: c[3], base: 'zigZ', tol: 0.8 }, { type: 'drips', max: 1 }] },
  ];
}
// finishing: cracks with a lit edge and worn edges; c = [crack, lit edge, wear]
function crackPhases(G, c, seed) {
  const { st, crackS, brokenPath, seeded } = K;
  const lit = G.cracks.map((p) => p.map(([x, y]) => [x - 0.6, y - 0.6]));
  return [
    { title: 'Halkeamat', goal: 'Vedä muutama rosoinen halkeama reunasta kirjaimen sisään. Suunta vaihtuu joka pätkällä ja yksi haara lähtee sivuun.',
      steps: ['Tumma needle, 7–9 cm', 'Lyhyet suorat pätkät, käännös joka 2–3 cm', 'Halkeama ohenee loppua kohti: nopeuta lopussa'],
      tips: ['Muutama halkeama riittää. Liika rikkoo kirjaimen.', 'Halkeama alkaa aina reunasta, ei keskeltä tyhjästä.'],
      show: { lines: [{ polys: G.cracks, can: c[0] }] }, model: () => G.cracks.map((p) => st(c[0], p, { cap: 'needle', dist: 8, speed: 16 })),
      checks: [{ type: 'cover', zone: 'crackZ', color: c[0], need: 0.45, w: 3, label: 'Halkeamat' }, { type: 'clean', allow: 'gOuter', base: 'crackZ', color: c[0], tol: 1.5 }, { type: 'drips', max: 2 }] },
    { title: 'Valoreuna halkeamaan', goal: 'Vaalea ohut reuna halkeaman valon puolelle, vasemmalle ylös. Katkonainen viiva riittää: valo osuu vain lohkeaman reunaan.',
      steps: ['Vaalea needle, 5–7 cm', 'Kulje halkeaman vieressä sen yläpuolella', 'Pieniä taukoja väliin'],
      tips: ['Kevyt vaalea reuna tekee halkeamasta syvän uran.'],
      show: { lines: [{ polys: lit, can: c[1] }] },
      model: () => { const rnd = seeded(seed); return lit.flatMap((p) => brokenPath(p, rnd, 3, 6, 0.7)).map((p) => st(c[1], p, { cap: 'needle', dist: 6, speed: 16 })); },
      checks: [{ type: 'cover', zone: 'litZ', color: c[1], need: 0.2, w: 3, label: 'Valoreuna' }, { type: 'cover', zone: 'crackZ', color: c[0], need: 0.3, label: 'Halkeamat näkyvät' }, { type: 'drips', max: 2 }] },
    { title: 'Kuluneet reunat', goal: 'Lyhyitä vaaleita naarmuja kirjainten reunoille. Ne näyttävät kuluneelta maalilta.',
      steps: ['Vaalea purkki, NY Fat 4–6 cm', 'Lyhyitä pätkiä reunaa pitkin, isot raot väliin', 'Kulmiin enemmän: ne kuluvat ensin'],
      tips: ['Kuluma kuuluu reunalle. Keskelle se näyttää vain roiskeelta.'],
      show: { zones: [['wearZ', c[2]]] }, model: (Z) => crackS(Z.wearC, c[2], seed + 7, { min: 1.5, max: 5, gap: 7, dist: 3, speed: 26 }),
      checks: [{ type: 'cover', zone: 'wearZ', color: c[2], need: 0.2, w: 3, label: 'Kuluma' }, { type: 'clean', allow: 'g2outer', base: 'wearZ', color: c[2], tol: 0.5 }, { type: 'drips', max: 2 }] },
  ];
}

function zonesFor(G, withCracks) {
  const { Sh, letterZones } = K, s = G.set;
  const Z = {
    ...letterZones(s), light: G.light, dark: G.dark,
    gLight: Sh.grow(G.light, 1.6), darkCore: Sh.grow(Sh.minus(s.fill, Sh.grow(G.light, 1.6)), -0.6), lightCore: Sh.grow(Sh.minus(G.light, Sh.grow(G.dark, 1.2)), -0.8),
    lineZ: Sh.stroke(G.lines, 1.6), lineN: Sh.stroke(G.lines, 0.7), olN: Sh.minus(Sh.grow(s.fill, 0.8), Sh.grow(s.fill, -0.4)), olNc: Sh.grow(s.fill, 0.25),
    zigZ: Sh.stroke(G.zig, 1.3),
  };
  if (withCracks) Object.assign(Z, {
    crackZ: Sh.stroke(G.cracks, 1.1), litZ: Sh.stroke(G.cracks.map((p) => p.map(([x, y]) => [x - 0.6, y - 0.6])), 1.1),
    wearC: Sh.grow(s.fill, -0.4), wearZ: Sh.minus(Sh.grow(s.fill, 1.2), Sh.grow(s.fill, -2)),
  });
  return Z;
}

function bevelBuild(word, region, o = {}) {
  const { can, BLACK } = K;
  const G = bevelGeo(word, region, o);
  const pal = o.pal || ['c107', 'c102'];
  const cans = [can(pal[0], 'superfat'), can(pal[1], 'nyfat'), can(BLACK, 'needle'), can('g7', 'needle')];
  const phases = bevelPhases(G, [0, 1, 2, 3]);
  if (o.cracks) {
    G.cracks = G.cracks || crackLines(G, o.cracks, o.seed ?? 31);
    cans.push(can(o.wear || 'g5', 'nyfat'));
    // crack lines black (can 2), lit edge white (can 3), wear (can 4)
    phases.push(...crackPhases(G, [2, 3, 4], o.seed ?? 31));
  }
  return { region, seed: 61, cans, shapes: zonesFor(G, !!o.cracks), data: { glowPts: G.glowPts }, phases };
}

// cracks lesson: the bevel piece is painted in prep, the lesson is only the finish
function crackBuild(word, region, o = {}) {
  const { can, BLACK } = K;
  const G = bevelGeo(word, region, o);
  G.cracks = G.cracks || crackLines(G, o.cracks ?? 6, o.seed ?? 37);
  const pal = o.pal || ['c135', 'c133'];
  const cans = [can(pal[0], 'superfat'), can(pal[1], 'nyfat'), can(BLACK, 'needle'), can('g7', 'needle'), can(o.wear || 'g5', 'nyfat')];
  const bev = bevelPhases(G, [0, 1, 2, 3]);
  return {
    region, seed: 62, cans, shapes: zonesFor(G, true), data: { glowPts: G.glowPts },
    prep: (Z, D) => [0, 1, 2, 3].flatMap((k) => bev[k].model(Z, D)),
    phases: crackPhases(G, [2, 3, 4], o.seed ?? 37),
  };
}

export default {
  lessons: [
    { id: 'p3-bevel', track: 'path', level: 3, title: 'Bevel-kirjaimet', short: 'Viistetyt block-kirjaimet: fill, valopinnat, needle-särmät, välkkeet ja hehku.',
      build: () => bevelBuild('TEHO', K.box(260, 125)) },
    { id: 'p4-halkeamat', track: 'path', level: 4, title: 'Halkeamat ja kuluma', short: 'Viimeistely: halkeamat valoreunalla ja kuluneet reunat valmiiseen bevel-pieceen.',
      build: () => crackBuild('KIVI', K.box(250, 125)) },
  ],
  styles: [
    { id: 's-bevel', track: 'style', title: 'Bevel', short: 'Oma nimi viistetyin pinnoin: vain fill ja needle.',
      build: (ctx) => bevelBuild(ctx.word, K.box(300, 130), { pal: ['c126', 'c125'] }) },
    { id: 's-bevel-kulunut', track: 'style', title: 'Kulunut bevel', short: 'Bevel, halkeamat ja kuluneet reunat omaan nimeen.',
      build: (ctx) => bevelBuild(ctx.word, K.box(300, 130), { pal: ['c111', 'c109'], cracks: 4, wear: 'g5' }) },
  ],
  after: { 'p3-block-color': ['p3-bevel'], 'p3-fullcolor': ['p4-halkeamat'] },
  styleAfter: { 's-3d-valo': ['s-bevel', 's-bevel-kulunut'] },
  groups: { 'p3-bevel': '3D-sarja', 'p4-halkeamat': 'Piecet', 's-bevel': 'Block ja 3D', 's-bevel-kulunut': 'Block ja 3D' },
  styleGroups: [],
};
