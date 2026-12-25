import { STYLES, BY_ID } from '../lessons/catalog.js';
import { rasterize, Sh } from '../lessons/shapes.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { CURVE } from './expect.js';
import { sign } from './signature.js';

// Turns a writer into a painting plan: picks a style that fits the time,
// builds it with the lesson model builders, moves it onto the writer's half
// of the wall, adds the writer's signature move, recolours it and adds the
// writer's hand (skill noise). With a target (career battles) the style and the
// hand are chosen so that the jury's score lands near it (expect.js).
const PLAN_PPC = 3;
const rngOf = (seed) => { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const num = (v, f) => (Array.isArray(v) ? v.map(f) : v == null ? v : f(v));
const meanOf = (v, d) => (Array.isArray(v) ? (v[0] + v[v.length - 1]) / 2 : v ?? d);

// colour families a writer keeps to: family index (palette.js FAMILIES) to family index
const PALS = {
  cold: [6, 7, 5, 5, 5, 5, 6, 7, 8, 8, 7, 11], // Halla: blues, turquoise, petrol
  warm: [0, 1, 2, 3, 0, 2, 2, 1, 3, 2, 0, 11], // Loimu: embers
};
// shift the colour family (keeps the shade step); greys, metals and neons stay
export function recolor(id, shift, pal) {
  const m = /^c(\d+)$/.exec(id); if (!m || (!shift && !pal)) return id;
  const n = +m[1] - 101; if (n < 0 || n >= 48) return id;
  const f = Math.floor(n / 4), st = n % 4, f2 = PALS[pal] ? PALS[pal][f] : (f + shift) % 12;
  if (f === 11 || f2 === 11) return id; // keep browns as they are
  const out = `c${101 + f2 * 4 + st}`;
  return COLOR_BY_ID[out] ? out : id;
}

// Styles an AI writer can't paint on the battle wall, with the reason.
// Stencil sheets need the cutting table and placed stencils (B.stencils is
// caught below too); the rest depend on a wall or a viewpoint of their own.
export const PLAN_EXCLUDED = {
  's-tiili': 'kirjaimet tehdään tiiliseinän omista tiilistä, battleseinä on buff',
  's-anamorfinen': 'toimii vain vinosta katsottuna, suoraan katsottuna venynyt',
  's-rasteri': 'tarvitsee leikatun rasterisapluunan',
};

function buildStyle(id, word) {
  if (PLAN_EXCLUDED[id]) return null;
  const les = BY_ID[id] || STYLES.find((s) => s.id === id); if (!les) return null;
  const B = les.build({ word });
  if (B.stencils || B.phases.some((ph) => ph.place)) return null;
  const Z = {}; for (const [k, sh] of Object.entries(B.shapes)) Z[k] = rasterize(sh, B.region, PLAN_PPC);
  const D = {}; for (const [k, v] of Object.entries(B.data || {})) D[k] = typeof v === 'function' ? v(Z) : v;
  const phases = [];
  if (B.prep) phases.push(B.prep(Z, D));
  for (const ph of B.phases) phases.push(ph.model(Z, D));
  // finishing touches a shaky writer may forget; an outline or a 3D side never is one:
  // without it the whole piece falls apart, and the same writer would swing by two points
  B.phases.forEach((ph, i) => { if (i > 1 && FINISH.test(ph.title)) phases[i + (B.prep ? 1 : 0)].extra = true; });
  // tape and torn card (model {mask: shape} ... {unmask: true}) are fine:
  // planFor moves the mask shape with the strokes
  return { B, Z, D, phases, title: les.title };
}
const FINISH = /highlight|kipin|kiilto|second outline|välk|kimallus|kulunee|halkeam|häiriö|nimilista|vektori|kasvot/i;

export function estimateS(strokes) {
  let t = 0;
  for (const s of strokes) {
    if (!s.pts) continue; let L = 0;
    for (let i = 1; i < s.pts.length; i++) L += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
    t += L / Math.max(s.dwell ? 0.2 : 1, meanOf(s.speed, 25)) + (s.pause ?? 0.22) + (s.dip ? 1.2 : 0);
  }
  return t;
}

// ---------- expected score: which style and which hand lands near a target ----------
export const KNOTS = [0.2, 0.3, 0.4, 0.55, 0.75, 0.95]; // the hands measured for CURVE: most of the change is below 0.55
function curveAt(styleId, skill) {
  const c = CURVE[styleId]; if (!c) return null;
  let k = 0; while (k < KNOTS.length - 2 && skill > KNOTS[k + 1]) k++;
  const u = Math.max(0, Math.min(1, (skill - KNOTS[k]) / (KNOTS[k + 1] - KNOTS[k])));
  return c[k] + (c[k + 1] - c[k]) * u;
}
// the jury's score this writer is expected to get with a style at a skill; null = never measured
export function expectAt(writer, styleId, skill = writer.skill) {
  const e = writer.exp?.[styleId], c = curveAt(styleId, skill);
  if (e == null) return c;
  const c0 = curveAt(styleId, writer.base ?? writer.skill);
  return c == null || c0 == null ? e : Math.max(1, Math.min(9.8, e + c - c0));
}
// how far a writer can be off their usual hand when a job has a target: a little better, or clearly looser and in more of a hurry
const REACH_UP = 0.2, REACH_DOWN = 0.45;
// the skill that lands this style nearest to the target, within the writer's reach
export function handFor(writer, styleId, target) {
  const mid = writer.skill; if (target == null || expectAt(writer, styleId, mid) == null) return mid;
  let best = mid, bd = 1e9;
  for (let d = 0; d <= REACH_DOWN + 1e-6; d += 0.02) for (const s of d && d <= REACH_UP + 1e-6 ? [mid - d, mid + d] : [mid - d]) {
    if (s < 0.2 || s > 0.98) continue;
    const g = Math.abs(expectAt(writer, styleId, s) - target) + d * 0.1; if (g < bd - 1e-6) { bd = g; best = s; }
  }
  return Math.round(best * 100) / 100;
}
// can the writer land near the target with a style set by the job?
export function easyEnough(writer, styleId, target) {
  const w = { ...writer, styles: [styleId] }, e = PLAN_EXCLUDED[styleId] ? null : expectAt(w, styleId, handFor(w, styleId, target)); return e != null && Math.abs(e - target) <= 0.5;
}
// the writer's styles, the best one for the target first; a near tie is settled by the seed.
// want: styles the writer would rather use (Halla looks at the player's weak side)
export function stylesNear(writer, target, R = Math.random, { limitS = Infinity, want } = {}) {
  return writer.styles.filter((id) => !PLAN_EXCLUDED[id]).map((id) => {
    const k = handFor(writer, id, target), e = expectAt(writer, id, k), slow = (CURVE[id]?.[KNOTS.length] || 0) > limitS * 2.6;
    return { id, gap: (e == null ? 1.5 : Math.abs(e - target)) + (slow ? 5 : 0) + Math.max(0, writer.skill - k) * 0.6 + R() * 0.3 - (want?.includes(id) ? 0.45 : 0) };
  }).sort((a, b) => a.gap - b.gap).map((x) => x.id);
}

// half: { x, y, w, h } in wall cm. limitS: battle time. target: the jury score to aim at (career).
// recipe: [style, hand, seed] of a tested plan (recipes.js), used as it is.
// Returns { strokes, cans, style, styleId, estS, rate, scale, skill, wobble, sign, still }
export function planFor(writer, { half, limitS = 600, seed = 1, word, target, want, wall, recipe } = {}) {
  if (recipe) seed = recipe[2];
  const R = rngOf(seed * 7919 + writer.id.length * 31);
  const tag = word || writer.tag;
  const order = recipe ? [recipe[0]] : target != null ? stylesNear(writer, target, R, { limitS, want }) : writer.styles.slice().sort(() => R() - 0.5);
  let pick = null;
  for (const id of order) {
    const b = buildStyle(id, tag); if (!b) continue;
    const est = estimateS(b.phases.flat());
    if (!pick || (est <= limitS * 2.6 && (pick.est > limitS * 2.6 || (target == null && R() < 0.5)))) pick = { id, ...b, est };
    if (est <= limitS * 2.6) break;
  }
  if (!pick) pick = { id: 's-tagi', ...buildStyle('s-tagi', tag) };
  const { B } = pick, rg = B.region;
  const skill = recipe ? recipe[1] : handFor(writer, pick.id, target), shake = 1 - skill, sh2 = shake * shake;
  const s0 = Math.min(1, (half.w - 36) / rg.w, (half.h - 20) / rg.h), pad = Math.max(0, Math.min(34, ((half.h - 24) / s0 - rg.h) / 2));
  const c = sign(writer, { pad, id: pick.id, B, Z: pick.Z, D: pick.D, phases: pick.phases, cans: B.cans.map((k) => ({ ...k })), R, n: [...tag].length });
  // respect at the split line: some writers leave more air on both sides
  const air = c.keepAway || 0, hx = half.x + air, hw = half.w - air * 2;
  const s = Math.min(1, (hw - 16) / rg.w, (half.h - 20) / rg.h);
  const cx = hx + hw / 2, cy = half.y + half.h / 2, rcx = rg.x + rg.w / 2, rcy = rg.y + rg.h / 2;
  const T = ([x, y]) => [cx + (x - rcx) * s, cy + (y - rcy) * s];
  const mv = (shape) => Sh.move(Sh.scale(shape, s, rcx, rcy), cx - rcx, cy - rcy);
  // mistakes come at a steady pace, only their places change with the seed:
  // the same writer must not be a king on one wall and a toy on the next
  const every = (p) => { let owe = R(); return () => { owe += p; if (owe < 1) return false; owe -= 1; return true; }; };
  const miss = every(shake * 0.3), slowAt = every(sh2 * 0.3), farAt = every(sh2 * 0.3);
  // on glass and steel the paint runs at once: the better the writer, the more they speed up
  const slick = wall ? Math.max(0, Math.min(1, ((wall.dripMul ?? 1) - 1) * 0.9 + (0.25 - (wall.absorb ?? 0.3)) * 1.2)) : 0, haste = 1 + slick * (0.15 + skill * 0.35) + (c.dripless ? 0.1 : 0);
  const strokes = [];
  c.phases.forEach((ph) => {
    // lower skill: the last finishing phases (highlights, second outline) get skipped sometimes
    if (ph.extra && !ph.some((st) => st.mask || st.unmask) && R() < shake * 0.9 - 0.12) return;
    for (const st of ph) {
      if (st.mask) { strokes.push({ mask: mv(st.mask) }); continue; }
      if (st.unmask) { strokes.push({ unmask: true }); continue; }
      if (!st.pts) continue;
      const fat = ['superfat', 'astrofat'].includes(st.cap) && st.pts.length <= 3;
      const speed0 = meanOf(st.speed, 25), dwell = st.dwell || speed0 < 1.5; // a can held still on purpose: a planned drip
      // the hand: a steady offset per stroke plus a slow wobble along it.
      // A ruler has none, an even fill hardly any, and a signature move is always painted with care.
      const hand = st.ruler || (c.ruler && st.pts.length === 2 && /skinny|needle/.test(st.cap || '')) ? 0 : shake * (fat && c.even ? 0.1 : st.sure ? 0.45 : 1);
      // fills: a shaky hand misses passes, so fat fills get holes
      if (fat && !c.even && miss()) continue;
      const ox = (R() - 0.5) * hand * 2.4, oy = (R() - 0.5) * hand * 2.4, wa = hand * (0.4 + R() * 1.2), wf = 0.15 + R() * 0.3, ph0 = R() * 6.28;
      const ta = Math.pow(hand, 1.5) * 1.0, tf = 1.6 + R() * 1.2; // tremor: wobbly lines
      // resample long segments so the tremor shows up along them
      const src = [];
      for (let i = 0; i < st.pts.length; i++) {
        if (i) { const a2 = st.pts[i - 1], b2 = st.pts[i], L = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]), n2 = ta > 0.05 && !dwell ? Math.min(40, Math.floor(L / 1.2)) : 0; for (let k = 1; k < n2; k++) src.push([a2[0] + (b2[0] - a2[0]) * k / n2, a2[1] + (b2[1] - a2[1]) * k / n2]); }
        src.push(st.pts[i]);
      }
      let acc = 0; const cum = [];
      const pts = src.map((p, i) => {
        if (i) acc += Math.hypot(p[0] - src[i - 1][0], p[1] - src[i - 1][1]);
        cum.push(acc);
        const q = T(p); return [q[0] + ox + Math.sin(ph0 + acc * wf) * wa + Math.sin(acc * tf + ph0) * ta, q[1] + oy + Math.cos(ph0 * 1.3 + acc * wf * 0.8) * wa + Math.cos(acc * tf * 1.3) * ta];
      });
      const sv = 1 + (R() - 0.5) * 0.5 * hand, far = !dwell && farAt() && hand ? 8 : 0, dj = (R() - 0.5) * 10 * hand;
      const soft = c.softLine && !fat && !dwell && st.pts.length > 2 ? c.softLine : 1;
      // a dwell keeps its time when the piece is scaled down, or the drip never comes
      const speed = num(st.speed ?? 25, (v) => (dwell ? v * s : (v / s) * sv * haste));
      const out = { ...st, pts, speed, dist: num(st.dist ?? 15, (v) => Math.max(3, v * soft + dj + far)), pause: st.pause };
      // a slow moment now and then: that is where toys get runs. A hand's width of the line, not all of it.
      if (!dwell && !st.sure && slowAt() && acc > 4) {
        const from = R() * Math.max(0, acc - 16), a = Math.max(1, cum.findIndex((v) => v >= from)), e = cum.findIndex((v) => v >= from + 14), b2 = e < 0 ? pts.length - 1 : Math.max(a + 1, e);
        const part = (i, j, k, pause) => { if (j > i) strokes.push({ ...out, pts: pts.slice(i, j + 1), speed: num(speed, (v) => v * k), pause }); };
        if (b2 > a || pts.length > 2) { part(0, Math.min(a, b2), 1, 0); part(Math.min(a, b2), b2, 0.4, 0); part(b2, pts.length - 1, 1, st.pause); continue; }
      }
      strokes.push(out);
    }
  });
  const cans = cleanShades(c.cans.map((k) => ({ ...k, colorId: k.fixed ? k.colorId : recolor(k.colorId, writer.shift, writer.pal) })));
  const estS = estimateS(strokes);
  // a writer who finishes early stands and looks at the wall for the rest of the battle
  const rate = Math.max(1, Math.min(c.still ? 4 : 3, estS / (limitS * (c.still ? 0.6 : 0.85))));
  // letters: the word the jury may ask this work for; pictures and abstract work are never asked
  return { strokes, cans, word: tag, letters: NO_LETTERS.has(pick.id) ? null : { word: tag }, template: letterMask(B, { x: cx - rg.w * s / 2, y: cy - rg.h * s / 2, w: rg.w * s, h: rg.h * s }, half), style: pick.title, styleId: pick.id, estS, rate, scale: s, skill, wobble: 0.04 + shake * 0.25, sign: writer.sign || null, still: !!c.still };
}

const NO_LETTERS = new Set(['s-abstrakti', 's-hahmo']);

// The letters of a style as a 0/1 raster for the jury (ctx.template of the style battle). rect: where the region lies on
// the wall in cm, half: the judged part of the wall. Tags and hollow letters have no area to fill: null, never asked.
export function letterMask(B, rect, half = { x: 0, y: 0 }) {
  const zones = new Set(B.phases.flatMap((ph) => (ph.show?.zones || []).map(([k]) => k)).filter((k) => B.shapes[k]));
  const keys = zones.has('drop') ? ['d3', 'drop'].filter((k) => zones.has(k)) : [...zones].some((k) => !/^(outline|sketch|hl)$/.test(k)) && B.shapes.fill ? ['fill'] : [];
  if (!keys.length) return null;
  const Rs = keys.map((k) => rasterize(B.shapes[k], B.region, 2)), m = Rs[0].m.slice(); // drop shadows: the letters themselves stay bare wall
  for (const r of Rs.slice(1)) for (let i = 0; i < m.length; i++) if (r.m[i]) m[i] = 1;
  return { m, w: Rs[0].w, h: Rs[0].h, x: rect.x - half.x, y: rect.y - (half.y || 0), ppc: Rs[0].w / rect.w };
}

// The deepest shade of the quiet families is so near black that a 3D side painted with it melts
// into the outline, and the jury reads the two as one grey mud. One step lighter keeps it a colour.
function cleanShades(cans) {
  const ids = new Set(cans.map((c) => c.colorId));
  return cans.map((c) => {
    const m = /^c(\d+)$/.exec(c.colorId), n = m ? +m[1] - 101 : -1, f = Math.floor(n / 4);
    if (n < 0 || n % 4 !== 3 || ![4, 5, 8, 9, 10].includes(f)) return c;
    const up = `c${+m[1] - 1}`; return ids.has(up) ? c : { ...c, colorId: up };
  });
}
