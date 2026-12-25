// Small pure detectors for the secrets of maalit.js: a word on the wall, a circle in one stroke, planned drips, how and with
// what the piece was sprayed. They read the sampled wall ({ gw, gh, cm, a, rgb, fin } from judging/metrics.js sampleGrid) and
// the stroke log. No DOM, tested in Node. The same paint always gives the same answer.
import { FONT, cleanWord } from '../lessons/font.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { hexToRgb } from '../shared/color.js';

// ---------- strokes ----------
export const lenOf = (r) => { let L = 0; const p = r.pts || []; for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); return L; };
export const dripsOf = (r, i, all, count) => r.drips ?? (i === all.length - 1 ? Math.max(0, (count ?? r.d0) - r.d0) : 0);
const sprays = (strokes) => strokes.filter((r) => r.kind === 'spray');

// One spray stroke that comes back to where it began: a fitted circle at least `minCm` across, true within six per cent.
export function circleIn(strokes, { minCm = 40, dev = 0.06, gapCm = 4 } = {}) {
  for (const r of sprays(strokes)) {
    const p = r.pts; if (!p || p.length < 24) continue;
    // least squares circle (Kasa)
    let n = 0, sx = 0, sy = 0; for (const [x, y] of p) { sx += x; sy += y; n++; }
    const mx = sx / n, my = sy / n; let suu = 0, svv = 0, suv = 0, suz = 0, svz = 0;
    for (const [x, y] of p) { const u = x - mx, v = y - my, z = u * u + v * v; suu += u * u; svv += v * v; suv += u * v; suz += u * z; svz += v * z; }
    const det = suu * svv - suv * suv; if (Math.abs(det) < 1e-6) continue;
    const a = (suz * svv - svz * suv) / (2 * det), b = (svz * suu - suz * suv) / (2 * det), cx = mx + a, cy = my + b;
    const rs = p.map(([x, y]) => Math.hypot(x - cx, y - cy)), R = rs.reduce((s, v) => s + v, 0) / n; if (R * 2 < minCm) continue;
    const sd = Math.sqrt(rs.reduce((s, v) => s + (v - R) ** 2, 0) / n) / R, worst = Math.max(...rs.map((v) => Math.abs(v - R))) / R;
    let turn = 0; for (let k = 1; k < n; k++) { let d = Math.atan2(p[k][1] - cy, p[k][0] - cx) - Math.atan2(p[k - 1][1] - cy, p[k - 1][0] - cx); if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; turn += d; }
    const gap = Math.max(0, 2 * Math.PI - Math.abs(turn)) * R;
    if (sd <= dev && worst <= dev * 3 && gap <= gapCm && Math.abs(turn) < 2 * Math.PI * 1.35) return { cx, cy, r: R, sd, gap };
  }
  return null;
}
// drips that were meant: the can held still until the paint ran
export function plannedDrips(strokes, dripCount) {
  return strokes.reduce((a, r, i) => { const p = r.pts || []; if (r.kind !== 'spray' || !p.length || lenOf(r) >= 1.5 || p[p.length - 1][2] - p[0][2] <= 0.3) return a; return a + (dripsOf(r, i, strokes, dripCount) > 0 ? 1 : 0); }, 0);
}
export const totalDrips = (strokes, dripCount) => strokes.reduce((a, r, i) => a + dripsOf(r, i, strokes, dripCount), 0);
// share of the sprayed line made from at least `cm` away, and the length it is a share of
export function farShare(strokes, cm = 45) {
  let far = 0, all = 0;
  for (const r of sprays(strokes)) for (let k = 1; k < r.pts.length; k++) { const a = r.pts[k - 1], b = r.pts[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]); all += d; if ((b[3] || 0) >= cm) far += d; }
  return { share: all ? far / all : 0, len: all };
}
// how much of the sprayed line is in each colour (by colour id)
export function colourShares(strokes) {
  const by = {}; let all = 0; for (const r of sprays(strokes)) { const L = lenOf(r) + 0.5; by[r.color] = (by[r.color] || 0) + L; all += L; }
  for (const k of Object.keys(by)) by[k] /= all || 1;
  return by;
}
export const capLength = (strokes, cap) => sprays(strokes).filter((r) => r.cap === cap).reduce((a, r) => a + lenOf(r), 0);
// colour families in the order they were first used (greys and short tests are left out)
export function familyOrder(strokes, minCm = 25) {
  const by = new Map();
  for (const r of strokes) { const f = COLOR_BY_ID[r.color]?.family; if (!f || f === 'Harmaat' || !r.pts) continue; by.set(f, (by.get(f) || 0) + lenOf(r)); }
  const out = []; for (const r of strokes) { const f = COLOR_BY_ID[r.color]?.family; if (f && !out.includes(f) && (by.get(f) || 0) >= minCm) out.push(f); }
  return out;
}

// ---------- a word on the wall ----------
// The painted cells are cut into letters so that every letter fits its own skeleton as well as it can, and then each letter is
// asked if it would rather be some other letter. Letters may be thin or fat, narrow or wide, a little slanted and in any colour,
// but they have to be readable: the open parts must be open.
const ROWS = 22, SOFT = 2.6, ABC = 'ABCDEFGHIJKLMNOPRSTUVWXYZ';
const tplCache = new Map();
// distances (in cells) from every cell of a w x ROWS box to the skeleton of a letter drawn into it, inset by r
function template(ch, w, r) {
  const key = `${ch}|${w}|${r}`; let t = tplCache.get(key); if (t) return t;
  const L = FONT[ch], x0 = r, x1 = Math.max(r, w - 1 - r), y0 = r, y1 = ROWS - 1 - r, sx = L.w > 0.01 ? (x1 - x0) / L.w : 0, sy = (y1 - y0) / 10;
  const segs = [];
  for (const s of L.strokes) for (let k = 1; k < s.length; k++) { const q = (p) => [L.w > 0.01 ? x0 + p[0] * sx : (w - 1) / 2, y0 + p[1] * sy]; const a = q(s[k - 1]), b = q(s[k]); segs.push([a[0], a[1], b[0] - a[0], b[1] - a[1]]); }
  const d = new Float32Array(w * ROWS); let open = 0;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < w; x++) {
    let best = 1e9;
    for (const [ax, ay, vx, vy] of segs) { const l2 = vx * vx + vy * vy, u = l2 ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2)) : 0, dx = x - ax - vx * u, dy = y - ay - vy * u, q = dx * dx + dy * dy; if (q < best) best = q; }
    const v = Math.sqrt(best); if (v > r + 1.4) open++;
    d[y * w + x] = Math.max(0, Math.min(1, (v - r - 0.6) / SOFT)); // 0 on the letter, 1 far from it
  }
  // points along the skeleton, one per cell of length
  const pts = [];
  for (const [ax, ay, vx, vy] of segs) { const n = Math.max(1, Math.ceil(Math.hypot(vx, vy))); for (let k = 0; k <= n; k++) pts.push(Math.min(ROWS - 1, Math.max(0, Math.round(ay + vy * k / n))) * 1000 + Math.min(w - 1, Math.max(0, Math.round(ax + vx * k / n)))); }
  t = { d, pts, open: open / (w * ROWS) }; if (tplCache.size > 6000) tplCache.clear(); tplCache.set(key, t);
  return t;
}
// how well the cells a..a+w read as the letter: 1 = every painted cell is on the letter and all of the letter is painted
function letterScore(N, a, w, ch, r) {
  const { M, off, W } = N, t = template(ch, w, r); let e1 = 0, all = 0;
  if (FONT[ch].w < 0.01 ? w > 2 * r + 4 : t.open < 0.08) return 0; // a blob can be any letter, so it is none
  for (let y = 0; y < ROWS; y++) { const row = y * W + a, tr = y * w; for (let x = 0; x < w; x++) if (M[row + x]) { all++; e1 += t.d[tr + x]; } }
  if (all < 5) return 0;
  let e2 = 0; for (const p of t.pts) e2 += off[((p / 1000) | 0) * W + a + (p % 1000)];
  e1 /= all; e2 /= t.pts.length;
  return Math.max(0, 1 - Math.max(e1, e2) - 0.5 * Math.min(e1, e2));
}
// tall connected parts of a mask (letters); dots, stars and a loose underline are left out
function tallParts(P, w, h) {
  const seen = new Uint8Array(w * h), comps = [], stack = [];
  for (let s = 0; s < P.length; s++) {
    if (!P[s] || seen[s]) continue;
    const c = { cells: [], x0: 1e9, y0: 1e9, x1: -1, y1: -1 }; seen[s] = 1; stack.push(s);
    while (stack.length) {
      const k = stack.pop(), x = k % w, y = (k / w) | 0; c.cells.push(k); if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (P[q] && !seen[q]) { seen[q] = 1; stack.push(q); } }
    }
    comps.push(c);
  }
  const H = Math.max(0, ...comps.map((c) => c.y1 - c.y0 + 1));
  return comps.filter((c) => c.y1 - c.y0 + 1 >= H * 0.42);
}
// the wall as candidate masks: everything painted, and each main colour alone (letters on a background or with an outline)
function masksOf(G) {
  const n = G.gw * G.gh, all = new Uint8Array(n), bins = new Map(); let tot = 0;
  for (let k = 0; k < n; k++) { if (G.a[k] < 0.3) continue; all[k] = 1; tot++; const key = ((G.rgb[k * 3] >> 5) << 6) | ((G.rgb[k * 3 + 1] >> 5) << 3) | (G.rgb[k * 3 + 2] >> 5); let e = bins.get(key); if (!e) bins.set(key, (e = [0, 0, 0, 0])); e[0]++; e[1] += G.rgb[k * 3]; e[2] += G.rgb[k * 3 + 1]; e[3] += G.rgb[k * 3 + 2]; }
  if (tot < 60) return [];
  const cl = [];
  for (const e of [...bins.values()].sort((a, b) => b[0] - a[0])) { const c = [e[1] / e[0], e[2] / e[0], e[3] / e[0]], m = cl.find((q) => Math.hypot(q.c[0] - c[0], q.c[1] - c[1], q.c[2] - c[2]) < 70); if (m) m.n += e[0]; else cl.push({ n: e[0], c }); }
  const out = [all];
  if (cl.length > 1) for (const m of cl.filter((q) => q.n > tot * 0.1).slice(0, 3)) {
    const P = new Uint8Array(n); for (let k = 0; k < n; k++) if (all[k] && Math.hypot(G.rgb[k * 3] - m.c[0], G.rgb[k * 3 + 1] - m.c[1], G.rgb[k * 3 + 2] - m.c[2]) < 78) P[k] = 1;
    P.tone = m.c; out.push(P);
  }
  return out;
}
// the letters of a mask brought to ROWS cells of height (thin lines survive), sheared upright by `slant`
function normalise(P, w, h, slant, minCols) {
  const parts = tallParts(P, w, h); if (!parts.length) return null;
  const cells = parts.flatMap((c) => c.cells); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const k of cells) { const y = (k / w) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const X = (k) => (k % w) + slant * (((k / w) | 0) - y1);
  for (const k of cells) { const x = X(k); if (x < x0) x0 = x; if (x > x1) x1 = x; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bh < 16 || bw < bh * 0.8) return null; // smaller than 8 cm is not a word on a wall
  const W = Math.round((bw / bh) * ROWS); if (W < minCols || W > 220) return null;
  const n = new Float32Array(W * ROWS), M = new Uint8Array(W * ROWS), per = (bw / W) * (bh / ROWS);
  for (const k of cells) { const cx = Math.min(W - 1, Math.floor(((X(k) - x0) / bw) * W)), cy = Math.min(ROWS - 1, Math.floor(((((k / w) | 0) - y0) / bh) * ROWS)); n[cy * W + cx]++; }
  let area = 0; for (let k = 0; k < M.length; k++) if (n[k] >= Math.max(1, per * 0.14)) { M[k] = 1; area++; }
  // how far each cell is from paint (0 on it, 1 at SOFT cells or more), and the paint in the columns before x
  const off = new Float32Array(W * ROWS).fill(1), R = Math.ceil(SOFT + 0.6), ink = new Float32Array(W + 1);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < W; x++) {
    if (M[y * W + x]) { ink[x + 1]++; off[y * W + x] = 0; continue; }
    let q = 1e9; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < ROWS && i * i + j * j < q && M[(y + j) * W + x + i]) q = i * i + j * j;
    off[y * W + x] = Math.max(0, Math.min(1, (Math.sqrt(q) - 0.6) / SOFT));
  }
  for (let x = 0; x < W; x++) ink[x + 1] += ink[x];
  return { M, off, ink, W, area };
}
const inkOf = (ch, k) => FONT[ch].strokes.reduce((a, s) => { for (let i = 1; i < s.length; i++) a += Math.hypot((s[i][0] - s[i - 1][0]) * k, (s[i][1] - s[i - 1][1]) * (ROWS / 10)); return a; }, 0);
function align(N, word) {
  const { W, area, ink } = N, gap = 1.6, nat = [...word].map((ch) => FONT[ch].w), total = nat.reduce((a, v) => a + v + gap, -gap) + 1.2, k = W / total; // grid units to cells
  let best = { score: 0, min: 0 };
  // half the line's thickness, from the painted area and the length of the word's skeleton
  const half = (area / [...word].reduce((a, ch) => a + inkOf(ch, k), 0) - 1) / 2, each = area / word.length;
  if (half > 3.6) return best; // a filled block, not letters
  for (const r of new Set([Math.max(0, Math.floor(half)), Math.max(0, Math.ceil(half))])) {
    // dynamic programming over the letters: the best way to cut the columns; paint left between the letters costs
    let at = 0.6, prev = null, ok = true;
    for (let i = 0; i < word.length && ok; i++) {
      const ch = word[i], thin = nat[i] < 0.01, w0 = thin ? 2 * r + 1 : nat[i] * k + 2 * r * 0.6, mid = (at + nat[i] / 2) * k, slack = Math.max(4, W * 0.13), cur = new Map();
      const wMin = thin ? Math.max(1, 2 * r - 1) : Math.max(4 + r, Math.round(w0 * 0.55)), wMax = thin ? 2 * r + 4 : Math.max(wMin + 1, Math.round(w0 * 1.7)), step = wMax - wMin > 14 ? 2 : 1;
      for (let w = wMin; w <= wMax; w += step) for (let a = Math.max(0, Math.round(mid - w / 2 - slack)); a <= Math.min(W - w, Math.round(mid - w / 2 + slack)); a++) {
        let from = null, q0 = 0;
        if (prev) { for (const [e, s] of prev) { const g = a - e; if (g < -2 || g > Math.max(6, 3.4 * k)) continue; const q = s.sum - (g < 0 ? 0.03 * -g : (ink[a] - ink[e]) / each); if (!from || q > q0) { q0 = q; from = s; } } if (!from) continue; } else if (a > Math.max(3, 2 * k)) continue; else q0 = -ink[a] / each;
        const s = letterScore(N, a, w, ch, r); if (s < 0.4) continue;
        const sum = q0 + s, e = a + w, old = cur.get(e);
        if (!old || sum > old.sum) cur.set(e, { sum, s, a, w, from });
      }
      if (!cur.size) ok = false; prev = cur; at += nat[i] + gap;
    }
    if (!ok) continue;
    let end = null; for (const [e, s] of prev) { if (W - e > Math.max(3, 2 * k)) continue; const q = s.sum - (ink[W] - ink[e]) / each; if (!end || q > end.q) end = { q, s }; }
    if (!end || end.q / word.length <= best.score) continue;
    const cut = []; for (let s = end.s; s; s = s.from) cut.unshift(s);
    best = { score: end.q / word.length, min: Math.min(...cut.map((s) => s.s)), r, cut };
  }
  // would a letter rather be another one? doubt = how much better the best other letter fits, worst letter first
  if (best.cut && best.score > 0.6) best.doubt = best.cut.map((s, i) => { let o = 0; for (const ch of ABC) if (ch !== word[i]) o = Math.max(o, letterScore(N, s.a, s.w, ch, best.r)); return o - s.s; }).sort((a, b) => b - a);
  return best;
}
// How surely the wall says `word` (0..1). `read` is the plain yes or no.
export function wordScore(G, word, { slants = [0, 0.22, -0.16] } = {}) {
  const w = cleanWord(word, 12); let best = { score: 0, min: 0 }; if (w.length < 3) return best;
  for (const P of masksOf(G)) for (const s of slants) {
    const N = normalise(P, G.gw, G.gh, s, w.length * 3); if (!N) continue;
    const nat = [...w].reduce((a, ch) => a + FONT[ch].w + 1.6, -1.6) / 10, asp = N.W / ROWS; if (asp < nat * 0.45 || asp > nat * 2.1) continue;
    const q = align(N, w); if (q.score > best.score) best = { ...q, tone: P.tone || null };
  }
  return best;
}
export const readable = (q) => q.score >= 0.76 && q.min >= 0.6 && !!q.doubt && q.doubt[0] < 0.12 && (q.doubt[1] ?? 0) < 0.05;
export function reads(G, word, opts) { const q = wordScore(G, word, opts); return readable(q) ? q : null; }
// the first of these words that is on the wall; the surest one when several fit
export function wordOf(G, words) {
  let best = null; for (const w of words) { const q = reads(G, w); if (q && (!best || q.score > best.score)) best = { ...q, word: w }; }
  return best;
}
// share of the painted cells near one of these colours (fin: an exact finish as well)
export function toneShare(G, hexes, { fin = null, within = 80 } = {}) {
  const T = hexes.map(hexToRgb); let n = 0, hit = 0;
  for (let k = 0; k < G.a.length; k++) { if (G.a[k] < 0.3) continue; n++; if (fin != null && G.fin[k] !== fin) continue; if (!T.length || T.some((t) => Math.hypot(G.rgb[k * 3] - t[0], G.rgb[k * 3 + 1] - t[1], G.rgb[k * 3 + 2] - t[2]) < within)) hit++; }
  return n ? hit / n : 0;
}
