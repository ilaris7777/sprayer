// Secret detectors: what the player painted, where and when. Pure functions, no DOM, Node-testable (tests/secrets.test.mjs).
// Every answer is a number that also works as yes or no: 0 = no, otherwise how well it matches (matches are always 0.5..1),
// or a share 0..1. The same paint always gives the same answer.
//
//   app.lastMeasure            the last wall that was judged, in the career and outside it. Set before the secrets see the event
//                              ({ juryVerdict }, { battleDone } on 'app', and 'result' of the same job):
//                              { kind: 'jury' | 'battle' | 'jam' …, t, verdict, strokes, rect, wall: { w, h, id }, mission (career mission id or null),
//                                grid (0.5 cm samples), img, st, surface }
//                              rect = the player's own part of a shared wall in cm, or null. grid, img and st are measured on first use.
//   jobWall(app, out)          app.lastMeasure when it is the wall of the job that just gave this result ('result' event), else null
//   M below                    app.lastMeasure, a grid from judging/metrics.js sampleGrid(), or a result of measure() (colours only)
//   strokes below              app.lastMeasure.strokes or app.slog.active: { kind, cap, color, pts: [[x cm, y cm, t s, dist]] }
//
//   wordMatch(M, word, { rect })            is this word painted, readable and on one line? (A–Z and 0–9, Ä = A, Ö = O, 2–10 letters)
//   shapeMatch(strokes, 'circle'|'spiral'|'star', { min, tol, gap })   min = size in cm, tol = largest wobble, gap = largest opening in cm
//   circleFit(stroke)                       { cx, cy, r, dev, gap, turns } of one stroke
//   colourShare(M, ids)                     share of the paint that is one of these cans ('c110', 'g0', …)
//   paintIn(M, { x, y, w, h })              share of that area (cm) with paint on it
//   hotCovered(M, id)                       share of a wall part with paint on it: 1 pipe, 2 window, 3 grille, 4 door, 5 box, 6 crack, 7 sign
//   longestStroke(strokes)                  { cm, x0, x1, y0, y1, stroke }, compares like the number of cm: longestStroke(s) > 300
//   oneStroke(strokes, { spare })           the stroke when the whole work is one unbroken line (touches up to `spare` cm do not count), else null
//   strokesInCorner(strokes, corner, { wall, frac })   share of the line work in 'tl' 'tr' 'bl' 'br', or in the best corner without a name
//   cornerOf(strokes, { wall, frac, min })  the corner that holds nearly everything, or ''
//   colourOrder(strokes)                    colour ids in the order they were first used
//   strokeCm(stroke), firstStrokeAt()       length of a stroke; seconds on the job clock before the first stroke (null = nothing yet)
//   night(from = 22, to = 4)  hourNow()  weekdayNow() (0 = Sunday)  dayKey(date)  daysSince(time)  isDate('12-24', '12-26')   all through cond.now()
import { sampleGrid, measure } from '../judging/metrics.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { hexToRgb } from '../shared/color.js';
import { FONT } from '../lessons/font.js';
import { now } from '../career/cond.js';
import { beforeEvent } from './registry.js';
import { initStories } from './tarinat.js';

const PAINTED = 0.35; // same limit as the jury
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function gridOf(M) { return M?.a ? M : M?.grid?.a ? M.grid : null; }
const rectOf = (M, rect) => rect || M?.rect || null;
// cells of a rect in cm: [x0, y0, x1, y1), the whole grid without one
function cells(G, r) {
  if (!r) return [0, 0, G.gw, G.gh];
  const c = (v, n) => Math.max(0, Math.min(n, Math.round(v / G.cm)));
  return [c(r.x, G.gw), c(r.y, G.gh), c(r.x + r.w, G.gw), c(r.y + r.h, G.gh)];
}

// ---------- paint and places ----------
export function paintIn(M, rect) {
  const G = gridOf(M); if (!G) return 0;
  const [x0, y0, x1, y1] = cells(G, rect); let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (G.a[y * G.gw + x] > PAINTED) n++;
  return n / Math.max(1, (x1 - x0) * (y1 - y0));
}
export function hotCovered(M, id) {
  const G = gridOf(M); if (!G?.hot) return 0;
  let all = 0, n = 0;
  for (let k = 0; k < G.hot.length; k++) if (G.hot[k] === id) { all++; if (G.a[k] > PAINTED) n++; }
  return all ? n / all : 0;
}
const rgbOf = (id) => { const c = COLOR_BY_ID[id]; return c ? hexToRgb(c.hex) : null; };
const far = (r, g, b, c) => Math.hypot(r - c[0], g - c[1], b - c[2]);
export function colourShare(M, ids) {
  const want = [].concat(ids), pal = want.map(rgbOf).filter(Boolean); if (!pal.length) return 0;
  // paint belongs to the nearest can that was used; without a stroke log anything close to the colour counts
  const others = colourOrder(M?.strokes || []).filter((id) => !want.includes(id)).map(rgbOf).filter(Boolean);
  const hit = (r, g, b) => {
    let d = Infinity; for (const c of pal) d = Math.min(d, far(r, g, b, c));
    if (!others.length) return d < 80;
    for (const c of others) if (far(r, g, b, c) < d) return false;
    return true;
  };
  const G = gridOf(M);
  if (!G) { let s = 0, all = 0; for (const c of M?.img?.colors || M?.colors || []) { const v = c.share ?? c.n ?? 0; all += v; if (hit(c.r, c.g, c.b)) s += v; } return all ? s / all : 0; }
  const [x0, y0, x1, y1] = cells(G, rectOf(M)); let all = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const k = y * G.gw + x; if (G.a[k] <= PAINTED) continue;
    all++; if (hit(G.rgb[k * 3], G.rgb[k * 3 + 1], G.rgb[k * 3 + 2])) n++;
  }
  return all ? n / all : 0;
}

// ---------- strokes ----------
export function strokeCm(s) { let L = 0; const p = s?.pts || []; for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); return L; }
// unbroken pieces of a stroke: a jump faster than a hand or a pause over 0.3 s breaks the line (same rule as progress/tracker.js)
function runs(s) {
  const out = []; let cur = [];
  for (const p of s?.pts || []) {
    const q = cur[cur.length - 1];
    if (q) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]), dt = (p[2] ?? 0) - (q[2] ?? 0); if (dt > 0.3 || (d > 2 && dt > 0 && d > 1500 * dt)) { out.push(cur); cur = []; } }
    cur.push(p);
  }
  if (cur.length) out.push(cur);
  return out;
}
export function longestStroke(strokes) {
  const best = { cm: 0, x0: 0, x1: 0, y0: 0, y1: 0, stroke: null };
  Object.defineProperty(best, 'valueOf', { value() { return this.cm; } }); // longestStroke(s) > 300 works too
  for (const s of strokes || []) for (const r of runs(s)) {
    const cm = strokeCm({ pts: r }); if (cm <= best.cm) continue;
    const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
    Object.assign(best, { cm, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), stroke: s });
  }
  return best;
}
export function oneStroke(strokes, { spare = 3 } = {}) {
  let line = null;
  for (const s of strokes || []) {
    const parts = runs(s).map((r) => strokeCm({ pts: r })).filter((cm) => cm > spare);
    if (!parts.length) continue;
    if (line || parts.length > 1) return null;
    line = s;
  }
  return line;
}
export function colourOrder(strokes) {
  const out = []; for (const s of strokes || []) if (s.color && s.pts?.length && !out.includes(s.color)) out.push(s.color);
  return out;
}
export const CORNERS = ['tl', 'tr', 'bl', 'br'];
function cornerShares(strokes, { wall = null, frac = 0.36 } = {}) {
  const W = wall?.w || 400, H = wall?.h || 200, X = wall?.x || 0, Y = wall?.y || 0, n = { tl: 0, tr: 0, bl: 0, br: 0 }; let all = 0;
  for (const s of strokes || []) for (let k = 0; k < (s.pts?.length || 0); k++) {
    const p = s.pts[k], q = s.pts[k - 1], len = q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0.5; all += len;
    const u = (p[0] - X) / W, v = (p[1] - Y) / H, l = u <= frac, r = u >= 1 - frac, t = v <= Math.max(frac, 0.5), b = v >= Math.min(1 - frac, 0.5);
    if (t && l) n.tl += len; else if (b && l) n.bl += len;
    if (t && r) n.tr += len; else if (b && r) n.br += len;
  }
  for (const c of CORNERS) n[c] = all ? n[c] / all : 0;
  return n;
}
export function strokesInCorner(strokes, corner, opts) { const n = cornerShares(strokes, opts); return corner ? n[corner] || 0 : Math.max(...CORNERS.map((c) => n[c])); }
export function cornerOf(strokes, opts = {}) { const n = cornerShares(strokes, opts), c = CORNERS.reduce((a, b) => (n[b] > n[a] ? b : a)); return n[c] >= (opts.min ?? 0.9) ? c : ''; }

// ---------- shapes ----------
export function circleFit(stroke) {
  const p = stroke?.pts || []; if (p.length < 8) return null;
  // resample by length so that a slow hand does not weigh more, then a least-squares circle (Kåsa)
  const q = resample(p, 72); let sx = 0, sy = 0; for (const [x, y] of q) { sx += x; sy += y; } sx /= q.length; sy /= q.length;
  let uu = 0, vv = 0, uv = 0, uuu = 0, vvv = 0, uvv = 0, vuu = 0;
  for (const [x, y] of q) { const u = x - sx, v = y - sy; uu += u * u; vv += v * v; uv += u * v; uuu += u * u * u; vvv += v * v * v; uvv += u * v * v; vuu += v * u * u; }
  const det = uu * vv - uv * uv; if (Math.abs(det) < 1e-6) return null;
  const a = (uuu + uvv) / 2, b = (vvv + vuu) / 2, uc = (a * vv - b * uv) / det, vc = (b * uu - a * uv) / det;
  const cx = uc + sx, cy = vc + sy, r = Math.sqrt(uc * uc + vc * vc + (uu + vv) / q.length);
  let dev = 0, turn = 0, prev = null;
  for (const [x, y] of q) { dev += (Math.hypot(x - cx, y - cy) - r) ** 2; const t = Math.atan2(y - cy, x - cx); if (prev != null) { let d = t - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn += d; } prev = t; }
  // the opening: how far the end stays from the beginning of the line (an overlap closes it)
  const e = q[q.length - 1], head = q.slice(0, 14); let gap = Infinity; for (const h of head) gap = Math.min(gap, Math.hypot(e[0] - h[0], e[1] - h[1]));
  return { cx, cy, r, dev: Math.sqrt(dev / q.length) / Math.max(1e-6, r), gap, turns: Math.abs(turn) / (2 * Math.PI) };
}
function resample(p, n) {
  const c = [0]; for (let k = 1; k < p.length; k++) c.push(c[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
  const L = c[c.length - 1], out = []; let j = 0;
  for (let i = 0; i < n; i++) { const d = (L * i) / (n - 1); while (j < c.length - 2 && c[j + 1] < d) j++; const s = c[j + 1] - c[j] || 1, u = clamp01((d - c[j]) / s); out.push([p[j][0] + (p[j + 1][0] - p[j][0]) * u, p[j][1] + (p[j + 1][1] - p[j][1]) * u]); }
  return out;
}
const boxOf = (p) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; };
function circleScore(s, { min = 20, tol = 0.08, gap }) { // a square is 0.1 off
  const f = circleFit(s); if (!f || f.r * 2 < min || f.dev > tol || f.turns < 0.9 || f.turns > 1.6) return 0;
  if (f.gap > (gap ?? Math.max(3, f.r * 0.3))) return 0;
  return 1 - 0.5 * f.dev / tol;
}
function spiralScore(s, { min = 20, tol = 0.35 }) {
  if ((s.pts?.length || 0) < 16) return 0;
  const q = resample(s.pts, 160), b = boxOf(q); if (Math.max(b.w, b.h) < min || Math.min(b.w, b.h) < Math.max(b.w, b.h) * 0.45) return 0;
  // the middle is one end of the line; the other end is out on the rim
  const from = (list) => {
    const [cx, cy] = [list.slice(0, 6).reduce((a, p) => a + p[0], 0) / 6, list.slice(0, 6).reduce((a, p) => a + p[1], 0) / 6];
    let ang = 0, prev = null, wrong = 0, all = 0; const rs = [];
    for (let k = 10; k < list.length; k++) {
      const x = list[k][0] - cx, y = list[k][1] - cy, t = Math.atan2(y, x); rs.push(Math.hypot(x, y));
      if (prev != null) { let d = t - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; ang += d; all += Math.abs(d); }
      prev = t;
    }
    wrong = (all - Math.abs(ang)) / Math.max(1e-6, all);
    // the radius grows from turn to turn: compare it with a straight line
    const n = rs.length, mx = (n - 1) / 2, my = rs.reduce((a, v) => a + v, 0) / n; let sxy = 0, sxx = 0, syy = 0;
    rs.forEach((v, i) => { sxy += (i - mx) * (v - my); sxx += (i - mx) ** 2; syy += (v - my) ** 2; });
    const corr = sxy / Math.sqrt(sxx * syy || 1);
    return Math.abs(ang) / (2 * Math.PI) < 1.75 || wrong > tol * 0.5 || corr < 1 - tol * 0.5 ? 0 : 0.5 + 0.5 * clamp01((corr - (1 - tol * 0.5)) / (tol * 0.5));
  };
  return Math.max(from(q), from(q.slice().reverse()));
}
// Douglas–Peucker
function simplify(p, eps) {
  if (p.length < 3) return p.slice();
  const [a, b] = [p[0], p[p.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let best = 0, at = 0;
  for (let k = 1; k < p.length - 1; k++) { const d = L < 1e-6 ? Math.hypot(p[k][0] - a[0], p[k][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[k][1]) - (a[0] - p[k][0]) * (b[1] - a[1])) / L; if (d > best) { best = d; at = k; } }
  return best <= eps ? [a, b] : [...simplify(p.slice(0, at + 1), eps).slice(0, -1), ...simplify(p.slice(at), eps)];
}
// strokes that continue each other become one line (a star is often painted side by side)
function chains(strokes, tol) {
  const segs = (strokes || []).flatMap((s) => runs(s)).filter((r) => r.length > 1 && strokeCm({ pts: r }) > 4).map((r) => r.map((p) => [p[0], p[1]]));
  const out = [];
  for (const s of segs) {
    out.push(s);
    const last = out[out.length - 2]; if (!last) continue;
    const e = last[last.length - 1], near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;
    if (near(e, s[0])) out.push([...last, ...s]); else if (near(e, s[s.length - 1])) out.push([...last, ...s.slice().reverse()]);
    else if (near(last[0], s[0])) out.push([...last.slice().reverse(), ...s]); else if (near(last[0], s[s.length - 1])) out.push([...last.slice().reverse(), ...s.slice().reverse()]);
  }
  return out;
}
function starScore(p, { min = 20, tol = 0.45 }) {
  const b = boxOf(p), size = Math.max(b.w, b.h); if (size < min || Math.min(b.w, b.h) < size * 0.55) return 0;
  if (Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) > size * 0.22) return 0;
  // start from the point farthest from the middle, so that the seam is a corner
  const cx0 = p.reduce((a, q) => a + q[0], 0) / p.length, cy0 = p.reduce((a, q) => a + q[1], 0) / p.length;
  let at = 0; p.forEach((q, i) => { if (Math.hypot(q[0] - cx0, q[1] - cy0) > Math.hypot(p[at][0] - cx0, p[at][1] - cy0)) at = i; });
  const loop = [...p.slice(at), ...p.slice(0, at + 1)];
  let v = simplify(loop, size * 0.07).slice(0, -1);
  v = v.filter((q, i) => { const r = v[(i + 1) % v.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > size * 0.08; });
  for (let i = 0; i < v.length && v.length > 4;) { const a = v[(i + v.length - 1) % v.length], b = v[(i + 1) % v.length], q = v[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (L * L); if (t > 0 && t < 1 && Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L < size * 0.05) v.splice(i, 1); else i++; } // a point halfway along a side is no corner
  const n = v.length, cx = v.reduce((a, q) => a + q[0], 0) / n, cy = v.reduce((a, q) => a + q[1], 0) / n, R = v.map((q) => Math.hypot(q[0] - cx, q[1] - cy)), T = v.map((q) => Math.atan2(q[1] - cy, q[0] - cx));
  const step = (i) => { let d = T[(i + 1) % n] - T[i]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d * 180 / Math.PI; };
  const steps = v.map((_, i) => step(i)), dir = Math.sign(steps.reduce((a, d) => a + d, 0)) || 1;
  if (n === 5) { // one line that crosses itself: every step jumps over a point
    const err = steps.reduce((a, d) => a + Math.abs(Math.abs(d) - 144), 0) / 5 / 144, same = steps.every((d) => Math.sign(d) === Math.sign(steps[0]) || Math.abs(Math.abs(d) - 180) < 20), rr = Math.min(...R) / Math.max(...R);
    return same && rr > 0.5 && err < tol * 0.5 ? 1 - err / tol : 0;
  }
  if (n >= 8 && n <= 14 && n % 2 === 0) { // the outline of a star with 4 to 7 points: out, in, out, in
    const out = [0, 1].map((o) => R.filter((_, i) => i % 2 === o)), hi = out[0][0] > out[1][0] ? 0 : 1, lo = Math.max(...out[1 - hi]), top = Math.min(...out[hi]), ideal = 360 / n;
    const err = steps.reduce((a, d) => a + Math.abs(d * dir - ideal), 0) / n / ideal;
    return lo < top * 0.8 && err < tol ? 1 - 0.5 * err / tol : 0;
  }
  return 0;
}
export function shapeMatch(strokes, kind, opts = {}) {
  let best = 0;
  if (kind === 'star') { const size = boxOf((strokes || []).flatMap((s) => s.pts || [])); for (const c of chains(strokes, Math.max(6, Math.min(size.w, size.h) * 0.14))) best = Math.max(best, starScore(c, opts)); return best; }
  const f = kind === 'circle' ? circleScore : kind === 'spiral' ? spiralScore : null; if (!f) return 0;
  for (const s of strokes || []) for (const r of runs(s)) best = Math.max(best, f({ pts: r }, opts));
  return best;
}

// ---------- reading a word ----------
// The paint is split into rows of letters, every row is thinned to its centre lines and cut into as many pieces as the word has
// letters where the pieces fit best. A piece has to look like its letter and more like it than like most other letters, so
// a blob, a scribble or another word does not pass. Works for thin tags, fat caps, slanted hands and coloured fills.
const TALL = 24; // a row of letters is scaled to this height
const CHARS = Object.keys(FONT);
const SAME = ['O0QD', '1I', 'S5', 'Z2', 'B8', 'G6', 'UV', 'VY']; // easy to mix up by hand, so they do not count against each other
const twin = (a, b) => a === b || SAME.some((s) => s.includes(a) && s.includes(b));
const BW = 14, BH = 20; // letters in a unit box
const TPL = Object.fromEntries(CHARS.map((ch) => {
  const L = FONT[ch], pts = [];
  for (const s of L.strokes) for (let k = 1; k < s.length; k++) {
    const [a, b] = [s[k - 1], s[k]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(d / 0.55));
    for (let i = k === 1 ? 0 : 1; i <= m; i++) pts.push([L.w ? (a[0] + (b[0] - a[0]) * i / m) / L.w : 0.5, Math.min(1, (a[1] + (b[1] - a[1]) * i / m) / 10)]);
  }
  // distance (in letter heights) from every cell of the unit box to the letter
  const w = Math.max(0.2, L.w / 10), map = new Float32Array(BW * BH);
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    let d = 1e9; const u = (x + 0.5) / BW, v = (y + 0.5) / BH;
    for (const [px, py] of pts) d = Math.min(d, Math.hypot((u - px) * w, v - py));
    map[y * BW + x] = d;
  }
  return [ch, { pts, map, w: L.w / 10 }];
}));
export const readable = (word) => [...String(word || '').toUpperCase()].map((c) => ({ Ä: 'A', Å: 'A', Ö: 'O', Ü: 'U', É: 'E' }[c] || c)).filter((c) => TPL[c]).join('');

// Zhang–Suen thinning of a 0/1 mask
function thin(m, w, h) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
  for (let round = 0; round < 40; round++) {
    let gone = 0;
    for (const odd of [0, 1]) {
      const kill = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!m[y * w + x]) continue;
        const p = [at(x, y - 1), at(x + 1, y - 1), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1), at(x - 1, y + 1), at(x - 1, y), at(x - 1, y - 1)];
        const n = p[0] + p[1] + p[2] + p[3] + p[4] + p[5] + p[6] + p[7]; if (n < 2 || n > 6) continue;
        let t = 0; for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) t++;
        if (t !== 1) continue;
        if (odd ? p[0] * p[2] * p[6] || p[0] * p[4] * p[6] : p[0] * p[2] * p[4] || p[2] * p[4] * p[6]) continue;
        kill.push(y * w + x);
      }
      for (const k of kill) m[k] = 0;
      gone += kill.length;
    }
    if (!gone) break;
  }
  return m;
}
// distance to the nearest set cell, chamfer 3-4
function distances(m, w, h) {
  const d = new Float32Array(w * h).fill(1e6);
  for (let k = 0; k < d.length; k++) if (m[k]) d[k] = 0;
  const g = (x, y, a, b, c) => { if (a < 0 || b < 0 || a >= w || b >= h) return; const v = d[b * w + a] + c; if (v < d[y * w + x]) d[y * w + x] = v; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g(x, y, x - 1, y, 1); g(x, y, x, y - 1, 1); g(x, y, x - 1, y - 1, 1.38); g(x, y, x + 1, y - 1, 1.38); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { g(x, y, x + 1, y, 1); g(x, y, x, y + 1, 1); g(x, y, x + 1, y + 1, 1.38); g(x, y, x - 1, y + 1, 1.38); }
  return d;
}
// masks worth reading: all paint, and every colour on its own (letters on a painted background)
function masks(G, box) {
  const [x0, y0, x1, y1] = box, w = Math.ceil((x1 - x0) / 2), h = Math.ceil((y1 - y0) / 2), bins = new Map(), all = new Uint8Array(w * h);
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const k = y * G.gw + x; if (G.a[k] <= PAINTED) continue;
    n++; all[((y - y0) >> 1) * w + ((x - x0) >> 1)] = 1;
    if (!G.rgb) continue;
    const r = G.rgb[k * 3], g = G.rgb[k * 3 + 1], b = G.rgb[k * 3 + 2], key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    let e = bins.get(key); if (!e) bins.set(key, (e = { n: 0, r: 0, g: 0, b: 0 }));
    e.n++; e.r += r; e.g += g; e.b += b;
  }
  const list = n ? [all] : [];
  const cl = []; // greedy merge of close bins, biggest first
  for (const e of [...bins.values()].map((e) => ({ n: e.n, r: e.r / e.n, g: e.g / e.n, b: e.b / e.n })).sort((p, q) => q.n - p.n)) { const c = cl.find((c) => far(e.r, e.g, e.b, [c.r, c.g, c.b]) < 62); if (c) c.n += e.n; else cl.push({ ...e }); }
  const big = cl.filter((c) => c.n > n * 0.006 && c.n * G.cm * G.cm > 60).sort((p, q) => q.n - p.n).slice(0, 6);
  if (big.length > 1) {
    const sets = big.map(() => new Uint8Array(w * h));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const k = y * G.gw + x; if (G.a[k] <= PAINTED) continue;
      let at = 0, d = 1e9; big.forEach((c, i) => { const q = far(G.rgb[k * 3], G.rgb[k * 3 + 1], G.rgb[k * 3 + 2], [c.r, c.g, c.b]); if (q < d) { d = q; at = i; } });
      if (d < 90) sets[at][((y - y0) >> 1) * w + ((x - x0) >> 1)] = 1;
    }
    list.push(...sets);
  }
  return list.map((m) => ({ m, w, h }));
}
// connected pieces, grouped into rows of letters: [{ x0, y0, x1, y1, ids }]
function rowsOf({ m, w, h }) {
  const id = new Int32Array(w * h), comps = [], stack = [];
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || id[s]) continue;
    const c = { id: comps.length + 1, n: 0, x0: w, y0: h, x1: 0, y1: 0 }; comps.push(c); id[s] = c.id; stack.push(s);
    while (stack.length) {
      const k = stack.pop(), x = k % w, y = (k - x) / w; c.n++;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= w || b >= h) continue; const q = b * w + a; if (m[q] && !id[q]) { id[q] = c.id; stack.push(q); } }
    }
  }
  const H = (c) => c.y1 - c.y0 + 1, max = Math.max(0, ...comps.map(H));
  const big = comps.filter((c) => H(c) >= 6 && (H(c) >= max * 0.2 || c.n > 40)).sort((p, q) => H(q) - H(p)).slice(0, 60);
  // neighbours on the same line belong together
  const up = big.map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i]; return i; };
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
    const a = big[i], b = big[j], o = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + 1, gap = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1);
    if (o > H(b) * 0.55 && H(b) > H(a) * 0.42 && gap < H(a) * 0.8) up[top(j)] = top(i);
  }
  const by = new Map(); big.forEach((c, i) => { const k = top(i), r = by.get(k); if (!r) by.set(k, { x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, n: c.n, ids: new Set([c.id]) }); else { r.ids.add(c.id); r.n += c.n; r.x0 = Math.min(r.x0, c.x0); r.y0 = Math.min(r.y0, c.y0); r.x1 = Math.max(r.x1, c.x1); r.y1 = Math.max(r.y1, c.y1); } });
  const rows = [...by.values()].sort((p, q) => q.n - p.n);
  return rows.slice(0, 8).map((r) => ({ ...r, id, src: { m, w, h } }));
}
// one row, scaled, straightened by `slant`, thinned
function rowView(r, slant) {
  const H = r.y1 - r.y0 + 1, W = r.x1 - r.x0 + 1, k = TALL / H, pad = Math.ceil(Math.abs(slant) * TALL), w = Math.ceil(W * k) + 2 + pad, h = TALL + 2;
  if (w > 420) return null;
  const m = new Uint8Array(w * h), { w: sw } = r.src;
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
    if (!r.ids.has(r.id[y * sw + x])) continue;
    const v = Math.min(TALL - 1, ((y - r.y0 + 0.5) * k) | 0), lean = slant * (slant > 0 ? v : v - TALL);
    const u = Math.floor((x - r.x0 + 0.5) * k + lean);
    if (k <= 1) { if (u >= 0 && u < w - 2) m[(v + 1) * w + u + 1] = 1; continue; }
    for (let a = 0; a < Math.ceil(k); a++) for (let b = 0; b < Math.ceil(k); b++) { const vv = Math.min(TALL - 1, ((y - r.y0) * k + b) | 0), uu = Math.floor((x - r.x0) * k + a + lean); if (uu >= 0 && uu < w - 2) m[(vv + 1) * w + uu + 1] = 1; }
  }
  const col = new Uint16Array(w); for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) col[x] += m[y * w + x];
  const s = thin(m, w, h), pts = []; for (let x = 0; x < w; x++) { const c = []; for (let y = 0; y < h; y++) if (s[y * w + x]) c.push(y); pts.push(c); }
  let ink = 0; for (const v of col) ink += v * v;
  return { w, h, col, pts, dist: distances(s, w, h), ink, memo: new Map() };
}
// how much columns a..b-1 look like the letter: 0..1
function letterFit(V, ch, a, b) {
  const key = `${ch}${a},${b}`; let s = V.memo.get(key); if (s != null) return s;
  s = 0;
  const T = TPL[ch]; let x0 = a, x1 = b - 1; while (x0 < b && !V.pts[x0].length) x0++; while (x1 > x0 && !V.pts[x1].length) x1--;
  if (x0 < b) {
    let y0 = 99, y1 = -1, n = 0; for (let x = x0; x <= x1; x++) for (const y of V.pts[x]) { if (y < y0) y0 = y; if (y > y1) y1 = y; n++; }
    const H = y1 - y0 + 1, W = x1 - x0 + 1, asp = W / H;
    if (H >= TALL * 0.42 && n > 4) {
      let near = 0; for (const [u, v] of T.pts) { const px = T.w ? x0 + u * (W - 1) : (x0 + x1) / 2; near += Math.min(0.3, V.dist[Math.round(y0 + v * (H - 1)) * V.w + Math.round(px)] / H); }
      near /= T.pts.length;
      let off = 0; for (let x = x0; x <= x1; x++) for (const y of V.pts[x]) { const u = T.w ? (x - x0 + 0.5) / W : 0.5 + ((x - (x0 + x1) / 2) / H) / 0.2, v = (y - y0 + 0.5) / H; off += u < 0 || u > 1 ? 0.3 : Math.min(0.3, T.map[Math.min(BH - 1, (v * BH) | 0) * BW + Math.min(BW - 1, (u * BW) | 0)]); }
      off /= n;
      // wide and narrow hands are fine, but an I is not an O
      const want = Math.max(0.14, T.w), q = asp / want, wide = q > 1 ? Math.max(0, q - 1.7) * 0.5 : Math.max(0, 0.58 - q) * 1.4;
      s = clamp01(1 - Math.max(0, (near + off) / 2 - 0.018) / 0.1 - wide - Math.max(0, 0.6 - H / TALL) * 1.2);
    }
  }
  V.memo.set(key, s); return s;
}
const STEP = 2; // columns between possible cuts
function readRow(V, word) {
  const N = Math.ceil((V.w - 1) / STEP) + 1, n = word.length, X = (i) => Math.min(V.w, i * STEP), maxW = Math.ceil(TALL * 1.7 / STEP);
  if ((V.w / TALL) < n * 0.16 || (V.w / TALL) > n * 2.3) return 0;
  let prev = new Float32Array(N + 1).fill(-1e9); prev[0] = 0; const back = [];
  for (let i = 0; i < n; i++) {
    const cur = new Float32Array(N + 1).fill(-1e9), bk = new Int16Array(N + 1).fill(-1);
    for (let e = i + 1; e <= N; e++) for (let s = Math.max(i, e - maxW); s < e; s++) {
      if (prev[s] < -1e8) continue;
      const cut = s ? Math.min(0.12, (V.col[Math.min(V.w - 1, X(s))] || 0) / TALL * 0.3) : 0, v = prev[s] + letterFit(V, word[i], X(s), X(e)) - cut;
      if (v > cur[e]) { cur[e] = v; bk[e] = s; }
    }
    prev = cur; back.push(bk);
  }
  let e = N; if (prev[N] < 0) return 0;
  const cuts = [N]; for (let i = n - 1; i >= 0; i--) { e = back[i][e]; if (e < 0) return 0; cuts.unshift(e); }
  let sum = 0, low = 1, lost = 0;
  for (let i = 0; i < n; i++) {
    const a = X(cuts[i]), b = X(cuts[i + 1]), s = letterFit(V, word[i], a, b); sum += s; if (s < low) low = s;
    let other = 0; for (const ch of CHARS) if (!twin(ch, word[i])) other = Math.max(other, letterFit(V, ch, a, b));
    if (other > s + 0.04) lost += other > s + 0.16 ? 1.6 : 1;
  }
  return { mean: sum / n, low, lost: lost / n };
}
// one number for a reading: all letters fit on average, the worst one still looks like itself, few would rather be another letter
const quality = (r) => (r ? r.mean + 0.5 * r.low - 0.5 * r.lost : 0);
const needed = (n) => (n <= 2 ? 1 : 0.85); // tuned with 600 bent, slanted, thin and fat words: 5 % missed, no other word passes
const reads = new WeakMap();
function viewsOf(G, rect) {
  const key = rect ? `${rect.x},${rect.y},${rect.w},${rect.h}` : ''; let by = reads.get(G); if (!by) reads.set(G, (by = new Map()));
  if (by.has(key)) return by.get(key);
  const out = [];
  for (const m of masks(G, cells(G, rect))) for (const r of rowsOf(m)) {
    // the slant that leaves the clearest gaps between letters, and the row as it is
    const all = [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45].map((s) => ({ s, V: rowView(r, s) })).filter((o) => o.V); if (!all.length) continue;
    const best = all.reduce((a, b) => (b.V.ink > a.V.ink * 1.02 ? b : a)); out.push(best.V); const as = all.find((o) => o.s === 0); if (as && as !== best) out.push(as.V);
  }
  by.set(key, out); return out;
}
export function wordMatch(M, word, { rect } = {}) {
  const G = gridOf(M), w = readable(word); if (!G || w.length < 2 || w.length > 10) return 0;
  let best = 0; for (const V of viewsOf(G, rectOf(M, rect))) best = Math.max(best, quality(readRow(V, w)));
  const need = needed(w.length); return best < need ? 0 : 0.5 + 0.5 * clamp01((best - need) / (1.45 - need));
}

// ---------- clock (through cond.now(), so tests can set it) ----------
export const hourNow = () => { const d = now(); return d.getHours() + d.getMinutes() / 60; };
export const night = (from = 22, to = 4) => { const h = hourNow(); return from <= to ? h >= from && h < to : h >= from || h < to; };
export const weekdayNow = () => now().getDay();
export const dayKey = (d = now()) => { const t = new Date(d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
// calendar days between a time and today (summer time does not matter)
export const daysSince = (t) => { const a = new Date(t), b = now(); return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); };
export const isDate = (from, to = from) => { const k = dayKey().slice(5); return from <= to ? k >= from && k <= to : k >= from || k <= to; };

// ---------- the last wall and the running job ----------
const job = { run: null, first: null, rect: null, done: false };
export const firstStrokeAt = () => job.first; // seconds the job had run when the first stroke began (null = nothing painted yet)
export const jobWall = (app, out) => { const M = app?.lastMeasure; return job.done && M && (!out || M.mission === out.m.id) ? M : null; };
const myPart = (app) => (app.jam?.me ? { ...app.jam.me } : app.battle ? { x: 0, y: 0, w: 200, h: 200 } : null);
export function lastWall(app, { kind = 'jury', verdict = null, rect = null, mission = null } = {}) {
  const eng = app.eng, strokes = (app.slog?.active || []).filter((s) => s.pts?.length); let grid = null, M = null;
  const all = () => (M ||= measure(eng, strokes, { surfaceParams: eng.wall?.params }));
  return {
    kind, t: Date.now(), verdict, strokes, rect, mission, wall: { w: eng.W / eng.ppc, h: eng.H / eng.ppc, id: app.settings?.wall || '' },
    get grid() { return (grid ||= sampleGrid(eng)); }, get img() { return all().img; }, get st() { return all().st; }, get surface() { return all().surface; },
  };
}
export function init(app, hub) {
  const running = () => hub?.runner?.active || null;
  beforeEvent((ev, w) => {
    if (ev === 'app') {
      const run = running();
      if (w.career === 'start' || (run && run !== job.run)) Object.assign(job, { run, first: null, rect: null, done: false });
      if (w.stroke && run) { if (job.first == null) job.first = run.elapsed; job.rect = myPart(app); }
      if ((w.juryVerdict || (w.battleDone && !w.battleDone.quit)) && app.eng) { app.lastMeasure = lastWall(app, { mission: run?.m.id || null, ...(w.battleDone ? { kind: 'battle', verdict: w.battleDone, rect: { x: 0, y: 0, w: 200, h: 200 } } : { verdict: w.juryVerdict }) }); if (run) job.done = true; }
    } else if (ev === 'result' && !job.done && app.eng && job.first != null && (w.res?.verdict || w.res?.extra)) { app.lastMeasure = lastWall(app, { kind: w.m.type, verdict: w.res.verdict || w.res.extra, rect: job.rect, mission: w.m.id }); job.done = true; } // jams judge without an app event
  });
  initStories(app, hub);
}
