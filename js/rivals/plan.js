import { STYLES, BY_ID } from '../lessons/catalog.js';
import { rasterize, Sh } from '../lessons/shapes.js';
import { COLOR_BY_ID } from '../data/palette.js';

// Turns a writer into a painting plan: picks a style that fits the time,
// builds it with the lesson model builders, moves it onto the writer's half
// of the wall, recolours it and adds the writer's hand (skill noise).
const PLAN_PPC = 3;
const rngOf = (seed) => { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const num = (v, f) => (Array.isArray(v) ? v.map(f) : v == null ? v : f(v));
const meanOf = (v, d) => (Array.isArray(v) ? (v[0] + v[v.length - 1]) / 2 : v ?? d);

// shift the colour family (keeps the shade step); greys, metals and neons stay
export function recolor(id, shift) {
  const m = /^c(\d+)$/.exec(id); if (!m || !shift) return id;
  const n = +m[1] - 101; if (n < 0 || n >= 48) return id;
  const f = Math.floor(n / 4), st = n % 4, f2 = (f + shift) % 12;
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
  // tape and torn card (model {mask: shape} ... {unmask: true}) are fine:
  // planFor moves the mask shape with the strokes
  return { B, phases, title: les.title };
}

export function estimateS(strokes) {
  let t = 0;
  for (const s of strokes) {
    if (!s.pts) continue; let L = 0;
    for (let i = 1; i < s.pts.length; i++) L += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
    t += L / Math.max(1, meanOf(s.speed, 25)) + (s.pause ?? 0.22) + (s.dip ? 1.2 : 0);
  }
  return t;
}

// half: { x, y, w, h } in wall cm. limitS: battle time. Returns { strokes, cans, style, estS, rate }
export function planFor(writer, { half, limitS = 600, seed = 1, word } = {}) {
  const R = rngOf(seed * 7919 + writer.id.length * 31);
  const tag = word || writer.tag;
  const order = writer.styles.slice().sort(() => R() - 0.5);
  let pick = null;
  for (const id of order) {
    const b = buildStyle(id, tag); if (!b) continue;
    const est = estimateS(b.phases.flat());
    if (!pick || (est <= limitS * 2.6 && (pick.est > limitS * 2.6 || R() < 0.5))) pick = { id, ...b, est };
    if (est <= limitS * 2.6) break;
  }
  if (!pick) pick = { id: 's-tagi', ...buildStyle('s-tagi', tag) };
  const { B } = pick, rg = B.region;
  const s = Math.min(1, (half.w - 16) / rg.w, (half.h - 20) / rg.h);
  const cx = half.x + half.w / 2, cy = half.y + half.h / 2, rcx = rg.x + rg.w / 2, rcy = rg.y + rg.h / 2;
  const T = ([x, y]) => [cx + (x - rcx) * s, cy + (y - rcy) * s];
  const sk = writer.skill, shake = 1 - sk;
  // lower skill: the last finishing phases (highlights, second outline) get skipped sometimes
  const n = pick.phases.length;
  // phases that put on or take off tape always stay, or the tape would be left on
  const keep = pick.phases.map((ph, i) => ph.some((st) => st.mask || st.unmask) || !(i >= n - 2 && i > 1 && R() < shake * 0.9));
  const mv = (shape) => Sh.move(Sh.scale(shape, s, rcx, rcy), cx - rcx, cy - rcy);
  const strokes = [];
  pick.phases.forEach((ph, pi) => {
    if (!keep[pi]) return;
    for (const st of ph) {
      if (st.mask) { strokes.push({ mask: mv(st.mask) }); continue; }
      if (st.unmask) { strokes.push({ unmask: true }); continue; }
      if (!st.pts) continue;
      // the hand: a steady offset per stroke plus a slow wobble along it
      const sh2 = shake * shake;
      // fills: a shaky hand misses passes, so fat fills get holes
      const fat = ['superfat', 'astrofat'].includes(st.cap) && st.pts.length <= 3;
      if (fat && R() < shake * 0.3) continue;
      const ox = (R() - 0.5) * shake * 2.4, oy = (R() - 0.5) * shake * 2.4, wa = shake * (0.4 + R() * 1.2), wf = 0.15 + R() * 0.3, ph0 = R() * 6.28;
      const ta = Math.pow(shake, 1.5) * 1.0, tf = 1.6 + R() * 1.2; // tremor: wobbly lines
      // resample long segments so the tremor shows up along them
      const src = [];
      for (let i = 0; i < st.pts.length; i++) {
        if (i) { const a2 = st.pts[i - 1], b2 = st.pts[i], L = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]), n2 = ta > 0.05 ? Math.min(40, Math.floor(L / 1.2)) : 0; for (let k = 1; k < n2; k++) src.push([a2[0] + (b2[0] - a2[0]) * k / n2, a2[1] + (b2[1] - a2[1]) * k / n2]); }
        src.push(st.pts[i]);
      }
      let acc = 0;
      const pts = src.map((p, i) => {
        if (i) acc += Math.hypot(p[0] - src[i - 1][0], p[1] - src[i - 1][1]);
        const q = T(p); return [q[0] + ox + Math.sin(ph0 + acc * wf) * wa + Math.sin(acc * tf + ph0) * ta, q[1] + oy + Math.cos(ph0 * 1.3 + acc * wf * 0.8) * wa + Math.cos(acc * tf * 1.3) * ta];
      });
      const sv = 1 + (R() - 0.5) * 0.5 * shake;
      // a slow, too-close moment now and then: that is where toys get runs
      const slow = R() < sh2 * 0.3 ? 0.4 : 1;
      strokes.push({
        ...st, pts,
        speed: num(st.speed ?? 25, (v) => (v / s) * sv * slow),
        dist: num(st.dist ?? 15, (v) => Math.max(3, v + (R() - 0.5) * 10 * shake + (R() < sh2 * 0.3 ? 8 : 0))),
        pause: st.pause, 
      });
    }
  });
  const cans = B.cans.map((c) => ({ ...c, colorId: recolor(c.colorId, writer.shift) }));
  const estS = estimateS(strokes);
  const rate = Math.max(1, Math.min(3, estS / (limitS * 0.85)));
  return { strokes, cans, style: pick.title, styleId: pick.id, estS, rate, scale: s };
}
