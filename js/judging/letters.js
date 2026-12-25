import { labelGrid } from './seen.js';

// Are there letters in the work? No reading, only shapes: letters have notches (E, K, the gap between two letters) and holes (A, O, R) spread
// along the word. A box, a disc, stripes and a blob have none. Tags are also looked at stroke by stroke: the strokes of a word stand in a row,
// are about as tall as the row and go in more than one direction, scribbles do not. Generous on purpose: wildstyle, bubbles and one-liners pass.
// Pure: no DOM. Lengths in cells of 1 cm.

const MIN_H = 9; // cm: smaller parts are dots, highlights and signatures
function parts(m, w, h) {
  const lab = new Int32Array(w * h).fill(-1), out = [], st = [];
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || lab[s] >= 0) continue;
    const c = { n: 0, x0: w, y0: h, x1: -1, y1: -1, id: out.length }; lab[s] = c.id; st.push(s);
    while (st.length) {
      const k = st.pop(), x = k % w, y = (k / w) | 0; c.n++;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (m[q] && lab[q] < 0) { lab[q] = c.id; st.push(q); } }
    }
    out.push(c);
  }
  return { lab, list: out };
}
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function hull(p) { // convex hull of points sorted by y, then x
  const half = (q) => { const s = []; for (const c of q) { while (s.length > 1 && cross(s[s.length - 2], s[s.length - 1], c) <= 0) s.pop(); s.push(c); } s.pop(); return s; };
  return [...half(p), ...half([...p].reverse())];
}
// notches and holes of one part: the places inside its convex hull that it leaves empty and that a disc of radius r fits in
function marksOf(lab, w, c, top, dents, clear) {
  const W = c.x1 - c.x0 + 3, H = c.y1 - c.y0 + 3, P = new Uint8Array(W * H), edge = [];
  for (let y = c.y0; y <= c.y1; y++) { let a = -1, b = -1; for (let x = c.x0; x <= c.x1; x++) if (lab[y * w + x] === c.id) { P[(y - c.y0 + 1) * W + x - c.x0 + 1] = 1; if (a < 0) a = x; b = x; } if (a >= 0) { edge.push([a - c.x0 + 1, y - c.y0 + 1]); if (b > a) edge.push([b - c.x0 + 1, y - c.y0 + 1]); } }
  const hu = hull(edge.sort((p, q) => p[0] - q[0] || p[1] - q[1])), E = new Uint8Array(W * H); let hn = 0;
  for (let y = 1; y < H - 1; y++) { // the cells of the hull that the part leaves empty
    let a = Infinity, b = -Infinity;
    for (let i = 0, j = hu.length - 1; i < hu.length; j = i++) { const [xi, yi] = hu[i], [xj, yj] = hu[j]; if (yi === yj) { if (yi === y) { a = Math.min(a, xi, xj); b = Math.max(b, xi, xj); } } else if ((y >= yi && y <= yj) || (y >= yj && y <= yi)) { const x = xi + (y - yi) / (yj - yi) * (xj - xi); a = Math.min(a, x); b = Math.max(b, x); } }
    for (let x = Math.max(1, Math.ceil(a)); x <= Math.min(W - 2, Math.floor(b)); x++) { hn++; if (!P[y * W + x]) E[y * W + x] = 1; }
  }
  const open = (r) => { // only what is wide enough
    const T = new Uint8Array(W * H), O = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) { let run = 0; for (let x = 0; x < W; x++) { run = E[y * W + x] ? run + 1 : 0; if (run >= 2 * r) T[y * W + x - r + 1] = 1; } }
    for (let x = 0; x < W; x++) { let run = 0; for (let y = 0; y < H; y++) { run = T[y * W + x] ? run + 1 : 0; if (run >= 2 * r) O[(y - r + 1) * W + x] = 1; } }
    return parts(O, W, H);
  };
  // enclosed cells: a hole. The inside of a wide or square-cornered frame is no hole of a letter, the inside of an O is.
  const out = new Uint8Array(W * H), st = [0]; out[0] = 1;
  while (st.length) { const k = st.pop(), x = k % W, y = (k / W) | 0; if (x && !P[k - 1] && !out[k - 1]) { out[k - 1] = 1; st.push(k - 1); } if (x < W - 1 && !P[k + 1] && !out[k + 1]) { out[k + 1] = 1; st.push(k + 1); } if (y && !P[k - W] && !out[k - W]) { out[k - W] = 1; st.push(k - W); } if (y < H - 1 && !P[k + W] && !out[k + W]) { out[k + W] = 1; st.push(k + W); } }
  const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1, round = bw <= bh * 1.35 && hn < bw * bh * 0.93, pq = open(Math.max(1, Math.round((c.y1 - c.y0 + 1) * 0.022))), q = pq.list.filter((k) => {
    const kw = k.x1 - k.x0 + 1, kh = k.y1 - k.y0 + 1;
    if (k.n < Math.max(4, bh * bh * 0.012, top * top * 0.005) || kw > kh * 5) return false; // too small for a letter, or a slit that the hatching left
    if (clear && (Math.min(kw, kh) < bh * 0.15 || k.n < bh * bh * 0.03)) return false; // inside a box only a clear notch or hole counts
    if ((k.x1 - k.x0) * (k.y1 - k.y0) < hn * 0.55) return true;
    let enclosed = true; for (let y = k.y0; y <= k.y1 && enclosed; y++) for (let x = k.x0; x <= k.x1; x++) if (pq.lab[y * W + x] === k.id) { enclosed = !out[y * W + x]; break; }
    return !enclosed || round;
  });
  // the shallow dips between bubble letters that lean on each other
  const dips = dents ? open(Math.max(1, Math.round(bh * 0.014))).list.filter((k) => k.n >= Math.max(5, bh * bh * 0.0035, top * top * 0.002) && k.y1 - k.y0 + 1 >= bh * 0.035).length : 0;
  return { hn, dips, marks: q.map((k) => (k.x0 + k.x1) / 2 + c.x0 - 1) };
}
function look(m, w, h, top, dents, clear) {
  const { lab, list } = parts(m, w, h), big = list.filter((c) => c.y1 - c.y0 + 1 >= Math.max(MIN_H, top * 0.22)).sort((a, b) => b.n - a.n).slice(0, 24);
  let xs = [], area = 0, hn = 0, dips = 0, bb = 0;
  for (const c of big) { const k = marksOf(lab, w, c, top, dents, clear); xs.push(...k.marks); dips += k.dips; area += c.n; hn += k.hn; bb += (c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1); }
  if (!big.length) return { marks: 0, dips: 0, span: 0, conv: 1, square: 0 };
  const x0 = Math.min(...big.map((c) => c.x0)), x1 = Math.max(...big.map((c) => c.x1));
  xs = xs.sort((a, b) => a - b);
  return { marks: xs.length, span: xs.length ? (xs[xs.length - 1] - xs[0]) / Math.max(1, x1 - x0) : 0, dips, conv: area / (hn || 1), square: hn / (bb || 1) }; // square: how much of their boxes the shapes fill
}
const EDGE = 5; // cm: a frame line and the wobble of the hand that drew it
function shrink(m, w, h, r) { // the cells that are more than r cells from the edge of the shape
  let a = m;
  for (const [step, len, lines] of [[1, w, h], [w, h, w]]) {
    const o = new Uint8Array(m.length);
    for (let l = 0; l < lines; l++) { const s = step === 1 ? l * w : l; let run = 0; for (let i = 0; i < len; i++) { run = a[s + i * step] ? run + 1 : 0; if (run > 2 * r) o[s + (i - r) * step] = 1; } }
    a = o;
  }
  return a;
}
const fillHoles = (m, w, h) => { const o = new Uint8Array(m.length).fill(1), st = []; const add = (k) => { if (!m[k] && o[k]) { o[k] = 0; st.push(k); } }; for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); } for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); } while (st.length) { const k = st.pop(), x = k % w; if (x) add(k - 1); if (x < w - 1) add(k + 1); if (k >= w) add(k - w); if (k < w * (h - 1)) add(k + w); } return o; };

// the lines of a tag: how much of their length belongs to strokes as tall as their row, and how many directions they have
function rows(strokes) {
  const S = strokes.filter((r) => r.pts?.length > 1 && r.kind !== 'roller').slice(0, 400).map((r) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of r.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const a = r.pts[0], b = r.pts[r.pts.length - 1]; return { r, x0, x1, y0, y1, ends: [a, b], g: null }; });
  const find = (o) => { while (o.g) o = o.g; return o; }; // a letter drawn in pieces: strokes that begin where another ends
  for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) { const a = find(S[i]), b = find(S[j]); if (a !== b && S[i].ends.some(([x, y]) => S[j].ends.some(([u, v]) => Math.hypot(x - u, y - v) < 3))) a.g = b; }
  const G = new Map(); for (const o of S) { const g = find(o), q = G.get(g) || { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, len: 0 }; G.set(g, q); q.x0 = Math.min(q.x0, o.x0); q.x1 = Math.max(q.x1, o.x1); q.y0 = Math.min(q.y0, o.y0); q.y1 = Math.max(q.y1, o.y1); for (let i = 1; i < o.r.pts.length; i++) q.len += Math.hypot(o.r.pts[i][0] - o.r.pts[i - 1][0], o.r.pts[i][1] - o.r.pts[i - 1][1]); }
  let cx = 0, sy = 0, len = 0, tall = 0, all = 0;
  for (const { r } of S) for (let i = 1; i < r.pts.length; i++) { const dx = r.pts[i][0] - r.pts[i - 1][0], dy = r.pts[i][1] - r.pts[i - 1][1], l = Math.hypot(dx, dy); if (!l) continue; cx += (dx * dx - dy * dy) / l; sy += 2 * dx * dy / l; len += l; }
  // rows of text: the tall strokes that overlap in height belong together
  const list = [...G.values()].sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0)), R = [];
  for (const q of list) { const h = q.y1 - q.y0, row = R.find((o) => Math.min(o.y1, q.y1) - Math.max(o.y0, q.y0) > 0.5 * Math.min(h, o.y1 - o.y0)); if (row) { row.y0 = Math.min(row.y0, q.y0); row.y1 = Math.max(row.y1, q.y1); row.q.push(q); } else R.push({ y0: q.y0, y1: q.y1, q: [q] }); }
  // a lonely row must be tall in the whole work too, a crowded one (a wall of small tags) need not
  const Y0 = Math.min(...list.map((q) => q.y0)), Y1 = Math.max(...list.map((q) => q.y1));
  for (const o of R) for (const q of o.q) { all += q.len; if (q.y1 - q.y0 >= 0.45 * Math.max(o.y1 - o.y0, o.q.length < 7 ? 0.4 * (Y1 - Y0) : 0) && o.y1 - o.y0 >= MIN_H) tall += q.len; }
  const main = R.sort((a, b) => b.q.reduce((s, q) => s + q.len, 0) - a.q.reduce((s, q) => s + q.len, 0));
  return { tall: all ? tall / all : 0, one: len ? Math.hypot(cx, sy) / len : 1, rows: main.length };
}
// G, P, groups: the grid, the painted cells and the colours of metrics.js. -> { marks, span, tall, one, rows }: the best view of the work
// (the outline of it all, the same with its holes filled, or one colour), and how the lines are laid out.
export function letterMetrics(G, P, groups, strokes, L = labelGrid(G, P, groups)) {
  const { w, h } = L, n = w * h, any = new Uint8Array(n);
  for (let k = 0; k < n; k++) any[k] = L.any[k] ? 1 : 0;
  const full = fillHoles(any, w, h), all = parts(any, w, h).list, top = Math.max(0, ...all.map((c) => c.y1 - c.y0 + 1));
  const see = [look(any, w, h, top), look(full, w, h, top, true)];
  const near = new Uint8Array(n); // a dotted line from an unshaken can still draws the letter
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (any[y * w + x]) for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) near[j * w + i] = 1;
  see.push(look(near, w, h, Math.max(0, ...parts(near, w, h).list.map((c) => c.y1 - c.y0 + 1))));
  // Nothing but boxes from afar: the letters must be inside them. A frame runs along the edge, and its corners alone would pass for an L or a V.
  const F = see[1], boxes = !F.marks && !F.dips && F.conv > 0.92 && F.square > 0.85, inside = boxes ? shrink(full, w, h, EDGE) : null;
  groups.forEach((g, j) => { const m = new Uint8Array(n); let c = 0; for (let k = 0; k < n; k++) if (L.L[k] === j + 1 && (!inside || inside[k])) { m[k] = 1; c++; } if (c > 40) see.push(look(m, w, h, top, false, boxes)); });
  const worth = (o) => (o.conv > 0.9 ? 0.4 : 1) * Math.min(o.marks, 4) * (0.5 + Math.min(0.5, o.span)); // a nearly full shape has only dents
  const best = see.reduce((a, b) => (worth(b) > worth(a) ? b : a)), R = rows(strokes);
  let a = 0, f = 0; for (let k = 0; k < n; k++) { a += any[k]; f += full[k]; } // hollow: how many times bigger the work is with its insides
  return { marks: best.marks, dips: see[1].dips, hollow: +(f / (a || 1)).toFixed(2), span: +best.span.toFixed(2), conv: +best.conv.toFixed(2), tall: +R.tall.toFixed(2), one: +R.one.toFixed(2), rows: R.rows };
}
// 3D and drop shadows: a colour that has another colour of the letters beside it in one direction much more often than in the opposite one.
// An outline or a background has it on every side. -> { v: 0–1, dir: degrees where the side falls }
export function sideBand(L, groups, reach = 13) {
  const { w, h } = L, k = groups.length, D = [[1, 0], [1, 1], [0, 1], [-1, 1]], n = new Float64Array(k + 1), hit = D.map(() => [new Float64Array((k + 1) ** 2), new Float64Array((k + 1) ** 2)]), seen = new Int32Array(k + 1); let id = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const j = L.L[y * w + x]; if (!j) continue; n[j]++;
    D.forEach(([dx, dy], di) => { for (const s of [0, 1]) { id++; const q = s ? -1 : 1; for (let t = 1; t <= reach; t++) { const X = x + dx * q * t, Y = y + dy * q * t; if (X < 0 || Y < 0 || X >= w || Y >= h) break; const f = L.L[Y * w + X]; if (f && f !== j && seen[f] !== id) { seen[f] = id; hit[di][s][j * (k + 1) + f]++; } } } });
  }
  let best = { v: 0, dir: 0 };
  for (let j = 1; j <= k; j++) for (let f = 1; f <= k; f++) if (j !== f && n[j] > 20 && n[f] > 20) D.forEach(([dx, dy], di) => { const a = hit[di][0][j * (k + 1) + f] / n[j], b = hit[di][1][j * (k + 1) + f] / n[j], v = Math.abs(a - b); if (v > best.v) { const q = a > b ? -1 : 1; best = { v, dir: Math.round(Math.atan2(dy * q, dx * q) * 180 / Math.PI) }; } });
  return best;
}
// 0 = no letters, 1 = clearly letters. word: what the work should say (only its length counts), lines: a tag or other line work
export function letterEvidence(L, word, lines) {
  if (!L) return 1;
  const n = Math.max(1, [...String(word || '')].length), need = n <= 2 ? 1 : n === 3 ? 2 : 2.7; // a two-letter throw-up of a longer tag will do
  const spread = need > 1 && L.span < 0.12 ? 0.5 : 1, solid = L.conv > 0.9 ? Math.max(0.4, 1 - (L.conv - 0.9) * 20) : 1;
  let e = Math.min(1, (L.marks * spread * solid + (L.dips || 0) * 0.6) / need);
  if (lines && L.one < 0.5 && L.tall < 0.6) e *= Math.max(0, (L.tall - 0.35) / 0.25); // marks here and there, not a row of letters
  return e;
}
