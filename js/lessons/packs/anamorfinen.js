// Lesson pack 'anamorfinen': anamorphic illusion. The piece is painted stretched on the wall so
// that from one viewpoint (Katselupiste, js/ui/viewpoint.js) it looks like it stands out of the wall.
// The model is computed by the inverse warp: a real 3D cube in front of the wall is projected
// from the eye point onto the wall plane, so from the eye the paint lines up with the cube.
// Wall cm: x right, y down, z out of the wall toward the viewer.
import { K } from '../catalog.js';

// project a 3D point onto the wall (z = 0) along the ray from S (eye or light)
const proj = ([px, py, pz], [sx, sy, sz]) => { const t = sz / (sz - pz); return [sx + t * (px - sx), sy + t * (py - sy)]; };
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
// convex hull (monotone chain)
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}
// bounding box of wall points, grown by m cm (what the viewpoint preview frames)
const fitBox = (pts, m) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); const x = Math.min(...xs) - m, y = Math.min(...ys) - m; return { x, y, w: Math.max(...xs) + m - x, h: Math.max(...ys) + m - y }; };
const VIEW_TIP = 'Avaa yläpalkista Katselupiste: tehtävän oma piste näyttää seinän siitä kohdasta, josta illuusio toimii.';

// ---------- the cube that stands out of the wall ----------
function cubeBuild() {
  const { Sh, st, fillS, traceS, can, BLACK } = K;
  const E = [80, 38, 80], LIGHT = [580, -312, 340];
  const s = 36, x0 = 160, y0 = 58;
  const v = (x, y, z) => [x0 + x * s, y0 + y * s, z * s];
  // wall points of the cube corners: b = back face (on the wall), f = front face (out of the wall)
  const bTL = proj(v(0, 0, 0), E), bTR = proj(v(1, 0, 0), E), bBL = proj(v(0, 1, 0), E);
  const fTL = proj(v(0, 0, 1), E), fTR = proj(v(1, 0, 1), E), fBL = proj(v(0, 1, 1), E), fBR = proj(v(1, 1, 1), E);
  // faces seen from the eye (left of and above the cube): front, left and top
  const front = [fTL, fTR, fBR, fBL], left = [bTL, fTL, fBL, bBL], top = [bTL, bTR, fTR, fTL];
  const Fr = Sh.poly(front), Lf = Sh.poly(left), Tp = Sh.poly(top);
  const solid = Sh.union(Fr, Lf, Tp);
  const sil = [bTL, bTR, fTR, fBR, fBL, bBL, bTL];
  const edges = [sil, [fTL, fTR], [fTL, fBL], [bTL, fTL]];
  // cast shadow on the wall from a light up and to the right, minus the part the cube hides from the eye
  const corners = []; for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) corners.push(proj(v(x, y, z), LIGHT));
  const shHull = Sh.poly(hull(corners));
  const shadow = Sh.minus(shHull, Sh.grow(solid, 0.6));
  // light catches the front face's top and right edges
  const inset = 1.6;
  const hlA = [[lerp(fTL, fTR, 0.08)[0], fTL[1] + inset], [fTR[0] - inset, fTR[1] + inset], [fTR[0] - inset, lerp(fTR, fBR, 0.85)[1]]];
  const hlB = [lerp(bTR, fTR, 0.12), lerp(bTR, fTR, 0.8)].map(([x, y]) => [x - 1.6, y + 0.6]);
  const hlLines = [hlA, hlB];
  const region = { x: 95, y: 40, w: 220, h: 125 };
  const shapes = {
    sketch: Sh.stroke(edges, 2.4), gSketch: Sh.grow(Sh.stroke(edges, 2.4), 3),
    front: Fr, left: Lf, top: Tp, solid, gSolid: Sh.grow(solid, 2.5),
    frontCore: Sh.grow(Fr, -2.5), leftCore: Sh.grow(Lf, -2.2), topCore: Sh.grow(Tp, -1.6),
    shadow, shadowCore: Sh.grow(shadow, -2.2), gShadow: Sh.grow(Sh.union(shadow, solid), 2.5),
    hl: Sh.stroke(hlLines, 1.4), gHl: Sh.grow(Sh.stroke(hlLines, 1.4), 2.6),
  };
  return {
    region, wall: 'buff', seed: 31, shapes,
    viewpoint: { label: 'Tehtävän piste', mode: 'yaw', eye: E, target: [(bTL[0] + fBR[0]) / 2, (bTL[1] + fBR[1]) / 2], fit: fitBox(sil, 22) },
    cans: [can('g5', 'skinny'), can('c127', 'superfat'), can('c125', 'nyfat'), can('c126', 'superfat'), can('g2', 'nyfat'), can('g7', 'superskinny')],
    phases: [
      { title: 'Venytetty ääriviiva', goal: 'Luonnostele kuution reunat. Seinällä kuva näyttää vinolta ja venyneeltä: niin kuuluu. Silmä on vasemmalla ylhäällä.',
        steps: ['Vaaleanharmaa skinny, 10–12 cm', 'Ensin ulkoreuna yhtenä kierroksena', 'Sitten kolme sisäreunaa: etutahkon yläreuna, vasen reuna ja katon viisto'],
        tips: [VIEW_TIP, 'Anamorfinen kuva lasketaan katselupisteestä: kaukana silmästä kaikki venyy isommaksi.', 'Älä korjaa venymää silmämääräisesti suoraksi, muuten illuusio hajoaa.'],
        show: { zones: [['sketch', 0]], lines: [{ polys: edges, can: 0 }] },
        model: () => edges.map((p) => st(0, p, { cap: 'skinny', dist: 11, speed: 24 })),
        checks: [{ type: 'cover', zone: 'sketch', color: 0, need: 0.25, w: 3, label: 'Reunaviivat' }, { type: 'clean', allow: 'gSketch', base: 'sketch', color: 0, tol: 0.5 }, { type: 'drips', max: 2 }] },
      { title: 'Täyttö kolmella sävyllä', goal: 'Täytä kolme tahkoa: vasen sivu tummalla, katto vaalealla ja etutahko perussinisellä. Sävyerot tekevät kappaleesta kolmiulotteisen.',
        steps: ['Tumma sininen (purkki 2): vasen sivu', 'Vaalea sininen NY Fat (purkki 3), 12 cm: kapea katto', 'Perussininen (purkki 4): iso etutahko vaakavedoin alhaalta ylös'],
        tips: ['Valo tulee oikealta ylhäältä: katto vaalein, varjopuoli tummin.', 'Tahkojen rajat tekevät reunat: pidä raja suorana.', VIEW_TIP],
        show: { zones: [['left', 1], ['top', 2], ['front', 3]] },
        model: (Z) => [...fillS(Z.left, 1, { step: 2.4 }), ...fillS(Z.top, 2, { cap: 'nyfat', dist: 12, speed: 24, step: 1.6 }), ...fillS(Z.front, 3, { step: 2.6 })],
        checks: [{ type: 'cover', zone: 'frontCore', color: 3, need: 0.88, w: 3, label: 'Etutahko' }, { type: 'cover', zone: 'leftCore', color: 1, need: 0.8, w: 2, label: 'Vasen sivu' }, { type: 'cover', zone: 'topCore', color: 2, need: 0.7, w: 2, label: 'Katto' }, { type: 'even', zone: 'frontCore', color: 3 }, { type: 'clean', allow: 'gSolid', base: 'solid', color: [1, 2, 3], tol: 0.15 }, { type: 'drips', max: 2 }] },
      { title: 'Varjo seinällä', goal: 'Maalaa kuution varjo seinään vasemmalle alas. Varjo on oikeasti seinällä, joten se ei veny: se myy illuusion.',
        steps: ['Tummanharmaa NY Fat (purkki 5), 12–14 cm', 'Täytä varjoalue kuution vasemmalla puolella', 'Älä maalaa kuution päälle'],
        tips: ['Varjo kiinni kuution reunassa: kappale näyttää nojaavan seinään.', 'Katselupisteestä varjo ja kuutio yhdessä kertovat, että kappale tulee ulos seinästä.'],
        show: { zones: [['shadow', 4]] },
        model: (Z) => fillS(Z.shadow, 4, { cap: 'nyfat', dist: 13, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'shadowCore', color: 4, need: 0.85, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'frontCore', color: 3, need: 0.85, label: 'Kuutio ehjänä' }, { type: 'clean', allow: 'gShadow', base: 'shadow', color: 4, tol: 0.3 }, { type: 'drips', max: 2 }] },
      { title: 'Valot', goal: 'Ohut valkoinen valoviiva etutahkon yläreunaan ja oikeaan reunaan sekä katon kulmaan. Tarkista lopuksi Katselupisteestä.',
        steps: ['Valkoinen super skinny, 5–7 cm', 'Nopea, tasainen veto reunan sisäpuolelle', 'Avaa Katselupiste ja katso kuution nousevan seinästä'],
        tips: ['Valoviiva vain valon puolelle: muuten muoto litistyy.', VIEW_TIP],
        show: { zones: [['hl', 5]], lines: [{ polys: hlLines, can: 5 }] },
        model: () => hlLines.map((p) => st(5, p, { cap: 'superskinny', dist: 6, speed: 20 })),
        checks: [{ type: 'cover', zone: 'hl', color: 5, need: 0.15, w: 3, label: 'Valoviivat' }, { type: 'clean', allow: 'gHl', base: 'hl', color: 5, tol: 0.8 }, { type: 'drips', max: 1 }] },
    ],
  };
}

// ---------- style: the player's own word as a sign standing out toward the viewer ----------
function wordBuild(word) {
  const { Sh, st, fillS, traceS, can, fitWord, outlineOpts, BLACK } = K;
  const E = [40, 70, 90], T = [210, 100];
  // plane facing the eye through T: Q(a, b) = T + a * right + b * down; right turns out of the wall
  let fx = T[0] - E[0], fz = -E[2]; const l = Math.hypot(fx, fz); fx /= l; fz /= l;
  const rx = -fz, rz = fx;
  const map = ([a, b]) => proj([T[0] + a * rx, T[1] + b, a * rz], E);
  // letters laid out in plane coords (a, b) centred on T
  // shrink the word until its stretched image fits on the wall
  let L = null;
  for (let sc = 1; sc > 0.3; sc *= 0.9) {
    L = fitWord(word, { x: -78 * sc, y: -26 * sc, w: 156 * sc, h: 52 * sc }, { gap: 2.6 });
    const xs = L.strokes.flat().map((p) => map(p)[0]), ys = L.strokes.flat().map((p) => map(p)[1]);
    if (Math.min(...xs) > 30 && Math.max(...xs) < 372 && Math.min(...ys) > 26 && Math.max(...ys) < 168) break;
  }
  const h = L.h, t = h * 0.2;
  const dens = (p) => { const out = [p[0]]; for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 3)); for (let k = 1; k <= n; k++) out.push(lerp(p[i - 1], p[i], k / n)); } return out; };
  // per letter: map the skeleton and thicken by the local stretch (width at the letter's centre)
  const fills = [], outs = [], strokesAll = [];
  for (const lt of L.letters) {
    const pts = lt.strokes.flat(); const ca = pts.reduce((s, p) => s + p[0], 0) / pts.length, cb = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const p0 = map([ca, cb]), p1 = map([ca, cb + 1]), k = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const polys = lt.strokes.map((p) => dens(p).map(map));
    strokesAll.push(...polys);
    fills.push(Sh.stroke(polys, t * k, 'square', 'miter'));
    outs.push({ polys, k });
  }
  const fill = Sh.union(...fills);
  const ow = 2.4, outer = Sh.grow(fill, ow);
  const shadow = Sh.minus(Sh.extrude(outer, -5, 6), outer);
  const all = Sh.union(outer, shadow);
  const bb = (() => { const ps = strokesAll.flat(); const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; })();
  const region = { x: Math.max(0, Math.floor(bb.x0 - 22)), y: Math.max(0, Math.floor(bb.y0 - 20)), w: 0, h: 0 };
  region.w = Math.min(400 - region.x, Math.ceil(bb.x1 + 22) - region.x); region.h = Math.min(200 - region.y, Math.ceil(bb.y1 + 24) - region.y);
  const shapes = {
    fill, fillCore: Sh.grow(fill, -1.4), outline: Sh.minus(outer, fill), olc: Sh.grow(fill, ow / 2), gOuter: Sh.grow(outer, 1.5), g2outer: Sh.grow(outer, 2.5),
    sketch: Sh.minus(Sh.grow(fill, 1.2), Sh.grow(fill, -1.2)), g3fill: Sh.grow(fill, 3), shadow, gAll: Sh.grow(all, 2.5),
  };
  return {
    region, wall: 'buff', seed: 52, shapes,
    viewpoint: { label: 'Tehtävän piste', mode: 'yaw', eye: E, target: T, fit: fitBox(strokesAll.flat(), 14) },
    cans: [can('g5', 'skinny'), can('c110', 'superfat'), can(BLACK, 'nyfat'), can('c112', 'nyfat')],
    phases: [
      { title: 'Venytetty luonnos', goal: 'Luonnostele nimi venytettynä: kirjaimet kasvavat oikealle. Vasemmalta katsottuna ne näyttävät tasakokoisilta.',
        steps: ['Vaaleanharmaa skinny, 10–12 cm', 'Seuraa katkoviivaa: älä korjaa venymää', 'Tarkista Katselupisteestä'],
        tips: [VIEW_TIP, 'Mitä kauempana silmästä, sitä isompi kirjain.'],
        show: { zones: [['sketch', 0]] }, model: (Z) => traceS(Z.fill, 0, { cap: 'skinny', dist: 12, speed: 24 }),
        checks: [{ type: 'cover', zone: 'sketch', color: 0, need: 0.25, w: 2, label: 'Luonnosviiva' }, { type: 'clean', allow: 'g3fill', base: 'fill', color: 0, tol: 0.12 }, { type: 'drips', max: 2 }] },
      { title: 'Fill', goal: 'Täytä venytetyt kirjaimet punaisella.',
        steps: ['Punainen super fat (purkki 2), 18–20 cm', 'Vaakavedot alhaalta ylös'], tips: ['Leveä pää oikealla vaatii enemmän maalia: pidä tahti samana.'],
        show: { zones: [['fill', 1]] }, model: (Z) => fillS(Z.fill, 1, { step: 2.6 }),
        checks: [{ type: 'cover', zone: 'fill', color: 1, need: 0.9, w: 3, label: 'Fill' }, { type: 'clean', allow: 'gOuter', base: 'fill', color: 1, tol: 0.15 }, { type: 'drips', max: 2 }] },
      { title: 'Outline', goal: 'Musta outline venytettyjen kirjainten ympäri.',
        steps: ['Musta NY Fat (purkki 3), 8–12 cm', 'Yhtenäiset vedot'], tips: ['Outline pitää muodon terävänä myös vinosta katsottuna.'],
        show: { zones: [['outline', 2]] }, model: (Z) => traceS(Z.olc, 2, outlineOpts(ow)),
        checks: [{ type: 'cover', zone: 'outline', color: 2, need: 0.8, w: 3, label: 'Outline' }, { type: 'cover', zone: 'fillCore', color: 1, need: 0.8, label: 'Fill näkyy yhä' }, { type: 'clean', allow: 'g2outer', base: 'outline', color: 2, tol: 0.3 }, { type: 'drips', max: 2 }] },
      { title: 'Varjo', goal: 'Tumma varjo kirjainten alle vasemmalle. Varjo irrottaa nimen seinästä.',
        steps: ['Tumma punainen NY Fat (purkki 4)', 'Täytä varjoalue, älä kirjainten päälle'], tips: [VIEW_TIP],
        show: { zones: [['shadow', 3]] }, model: (Z) => fillS(Z.shadow, 3, { cap: 'nyfat', dist: 13, speed: 26, step: 2 }),
        checks: [{ type: 'cover', zone: 'shadow', color: 3, need: 0.8, w: 3, label: 'Varjo' }, { type: 'cover', zone: 'fillCore', color: 1, need: 0.8, label: 'Kirjaimet ehjinä' }, { type: 'clean', allow: 'gAll', base: 'shadow', color: 3, tol: 0.3 }, { type: 'drips', max: 2 }] },
    ],
  };
}

export default {
  lessons: [
    { id: 'p4-anamorfinen', track: 'path', level: 4, title: 'Anamorfinen illuusio', short: 'Venytetty kuutio näyttää oikealta vain yhdestä kohdasta: sieltä se nousee seinästä.', build: () => cubeBuild() },
  ],
  styles: [
    { id: 's-anamorfinen', track: 'style', title: 'Anamorfinen nimi', short: 'Oma nimi venytettynä: vinosta katsottuna se seisoo kuin kyltti.', build: (ctx) => wordBuild(ctx.word) },
  ],
  after: { 'p4-rullalauta': ['p4-anamorfinen'] },
  styleAfter: { 's-3d-tyyli': ['s-anamorfinen'] },
  groups: { 'p4-anamorfinen': 'Illuusiot', 's-anamorfinen': 'Illuusiot' },
  styleGroups: ['Illuusiot'],
};
