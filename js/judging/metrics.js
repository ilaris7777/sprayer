import { CAP_BY_ID } from '../data/caps.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { seenStrokes, labelGrid } from './seen.js';
import { letterMetrics, sideBand } from './letters.js';

// Measurements of a finished wall for the jury: the paint itself (sampled
// every 0.5 cm), the wall's hotspot features and the player's stroke log.
// Pure: no DOM, Node-testable. Numbers are raw; jury.js turns them into
// 1–10 scores.

const CELL_CM = 0.5;
const HOT_MAJOR = [1, 2, 3, 4, 5, 6, 7];
export const HOT_WORD = { 1: 'putken', 2: 'ikkunan', 3: 'ritilän', 4: 'oven', 5: 'kaapin', 6: 'halkeaman', 7: 'kyltin' };
const FAT = new Set(['nyfat', 'pinkfat', 'superfat', 'astrofat', 'soft']);
const THIN = new Set(['superskinny', 'skinny', 'needle', 'universal', 'pocket', 'calli']);
THIN.add('ss-proto').add('ss-sulka'); // the secret caps draw lines too (js/secrets/maalit-varit.js)

const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 1e-6) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, s, l];
}
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// square dilation of a 0/1 grid by r cells (separable running max)
function dilate(m, w, h, r) {
  const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let last = -1e9;
    for (let x = 0; x < w; x++) { if (m[y * w + x]) last = x; t[y * w + x] = x - last <= r ? 1 : 0; }
    last = 1e9;
    for (let x = w - 1; x >= 0; x--) { if (m[y * w + x]) last = x; if (last - x <= r) t[y * w + x] = 1; }
  }
  for (let x = 0; x < w; x++) {
    let last = -1e9;
    for (let y = 0; y < h; y++) { if (t[y * w + x]) last = y; o[y * w + x] = y - last <= r ? 1 : 0; }
    last = 1e9;
    for (let y = h - 1; y >= 0; y--) { if (t[y * w + x]) last = y; if (last - y <= r) o[y * w + x] = 1; }
  }
  return o;
}
function erode(m, w, h, r) {
  const inv = new Uint8Array(w * h); for (let i = 0; i < inv.length; i++) inv[i] = m[i] ? 0 : 1;
  const d = dilate(inv, w, h, r); for (let i = 0; i < d.length; i++) d[i] = d[i] ? 0 : 1;
  return d;
}

// ---------- image ----------
export function sampleGrid(eng) {
  const ppc = eng.ppc, st = Math.max(1, Math.round(ppc * CELL_CM));
  const gw = Math.floor(eng.W / st), gh = Math.floor(eng.H / st), n = gw * gh;
  const a = new Float32Array(n), rgb = new Uint8Array(n * 3), wl = new Float32Array(n), fin = new Uint8Array(n), hot = new Uint8Array(n);
  const lit = eng.wall.lit, hotSrc = eng.wall.hot;
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const x = gx * st + (st >> 1), y = gy * st + (st >> 1), i = y * eng.W + x, k = gy * gw + gx;
    a[k] = eng.rgba[i * 4 + 3] / 255;
    rgb[k * 3] = eng.rgba[i * 4]; rgb[k * 3 + 1] = eng.rgba[i * 4 + 1]; rgb[k * 3 + 2] = eng.rgba[i * 4 + 2];
    wl[k] = lum(lit[i * 3], lit[i * 3 + 1], lit[i * 3 + 2]);
    fin[k] = eng.fin[i]; hot[k] = hotSrc ? hotSrc[i] : 0;
  }
  return { gw, gh, cm: st / ppc, a, rgb, wl, fin, hot };
}

function colorClusters(G, P) {
  // coarse bins, then greedy merge of close bins
  const bins = new Map();
  for (let k = 0; k < P.length; k++) {
    if (!P[k]) continue;
    const r = G.rgb[k * 3], g = G.rgb[k * 3 + 1], b = G.rgb[k * 3 + 2];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    let e = bins.get(key); if (!e) bins.set(key, (e = { n: 0, r: 0, g: 0, b: 0 }));
    e.n++; e.r += r; e.g += g; e.b += b;
  }
  const list = [...bins.values()].map((e) => ({ n: e.n, r: e.r / e.n, g: e.g / e.n, b: e.b / e.n })).sort((p, q) => q.n - p.n);
  const cl = [];
  for (const e of list) {
    const c = cl.find((c) => Math.hypot(c.r - e.r, c.g - e.g, c.b - e.b) < 62);
    if (c) { const t = c.n + e.n; c.r = (c.r * c.n + e.r * e.n) / t; c.g = (c.g * c.n + e.g * e.n) / t; c.b = (c.b * c.n + e.b * e.n) / t; c.n = t; }
    else cl.push({ ...e });
  }
  const tot = cl.reduce((s, c) => s + c.n, 0) || 1;
  return cl.map((c) => { const [h, s, l] = hsl(c.r, c.g, c.b); return { ...c, share: c.n / tot, h, s, l, L: lum(c.r, c.g, c.b) }; }).sort((p, q) => q.n - p.n);
}

function components(P, w, h) {
  const lab = new Int32Array(w * h).fill(-1), comps = [], stack = [];
  for (let s = 0; s < P.length; s++) {
    if (!P[s] || lab[s] >= 0) continue;
    const c = { n: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1, sx: 0, sy: 0 }, id = comps.length;
    lab[s] = id; stack.push(s);
    while (stack.length) {
      const k = stack.pop(), x = k % w, y = (k / w) | 0;
      c.n++; c.sx += x; c.sy += y;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (x > 0 && P[k - 1] && lab[k - 1] < 0) { lab[k - 1] = id; stack.push(k - 1); }
      if (x < w - 1 && P[k + 1] && lab[k + 1] < 0) { lab[k + 1] = id; stack.push(k + 1); }
      if (y > 0 && P[k - w] && lab[k - w] < 0) { lab[k - w] = id; stack.push(k - w); }
      if (y < h - 1 && P[k + w] && lab[k + w] < 0) { lab[k + w] = id; stack.push(k + w); }
    }
    comps.push(c);
  }
  return comps.sort((p, q) => q.n - p.n);
}

// small luminance/colour signature for spotting repeats (16 x 8 cells over the paint bbox)
function signature(G, P, bb) {
  const out = [];
  for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 16; sx++) {
    const x0 = bb.x0 + Math.floor((bb.x1 - bb.x0 + 1) * sx / 16), x1 = bb.x0 + Math.floor((bb.x1 - bb.x0 + 1) * (sx + 1) / 16);
    const y0 = bb.y0 + Math.floor((bb.y1 - bb.y0 + 1) * sy / 8), y1 = bb.y0 + Math.floor((bb.y1 - bb.y0 + 1) * (sy + 1) / 8);
    let n = 0, p = 0, L = 0;
    for (let y = y0; y < Math.max(y1, y0 + 1); y++) for (let x = x0; x < Math.max(x1, x0 + 1); x++) {
      const k = y * G.gw + x; n++; if (P[k]) { p++; L += lum(G.rgb[k * 3], G.rgb[k * 3 + 1], G.rgb[k * 3 + 2]); }
    }
    out.push(Math.round(p / (n || 1) * 15), p ? Math.round(L / p * 15) : 0);
  }
  return out;
}
// 0 = the same picture. A tag covers so little that any two tags look alike cell by cell, so the difference is also weighed against the paint there is.
export function sigDistance(a, b) {
  if (!a || !b || a.length !== b.length) return 1;
  let d = 0, sum = 0; for (let i = 0; i < a.length; i++) { d += Math.abs(a[i] - b[i]); sum += a[i] + b[i]; }
  return Math.max(d / (a.length * 15), sum ? 0.4 * d / sum : 0);
}

// keep (optional object) gets the sampled grid G and the painted cells P
export function imageMetrics(eng, keep) {
  const G = sampleGrid(eng), { gw, gh, cm } = G, n = gw * gh, A = cm * cm;
  const P = new Uint8Array(n), mist = new Uint8Array(n);
  let painted = 0;
  for (let k = 0; k < n; k++) { if (G.a[k] > 0.35) { P[k] = 1; painted++; } else if (G.a[k] > 0.04) mist[k] = 1; }
  const m = { areaCm2: painted * A, wallCm2: n * A, empty: painted * A < 60 };
  if (m.empty) return m;
  if (keep) { keep.G = G; keep.P = P; }

  // main mass: the biggest pieces until 92 % of paint; everything else is clutter
  const comps = components(P, gw, gh);
  let acc = 0; const main = [];
  for (const c of comps) { if (acc >= painted * 0.92 && main.length) break; main.push(c); acc += c.n; }
  const bb = main.reduce((b, c) => ({ x0: Math.min(b.x0, c.x0), y0: Math.min(b.y0, c.y0), x1: Math.max(b.x1, c.x1), y1: Math.max(b.y1, c.y1) }), { x0: 1e9, y0: 1e9, x1: -1, y1: -1 });
  const pad = Math.round(12 / cm);
  let stray = 0, strayBits = 0;
  for (const c of comps) {
    const far = c.x1 < bb.x0 - pad || c.x0 > bb.x1 + pad || c.y1 < bb.y0 - pad || c.y0 > bb.y1 + pad;
    if (far) { stray += c.n; strayBits++; }
  }
  m.pieces = main.length; m.bits = comps.length; m.stray = stray / painted; m.strayBits = strayBits;
  m.bbox = { x: bb.x0 * cm, y: bb.y0 * cm, w: (bb.x1 - bb.x0 + 1) * cm, h: (bb.y1 - bb.y0 + 1) * cm };
  m.sizeUse = m.bbox.w * m.bbox.h / m.wallCm2;
  m.fillOfBox = main.reduce((s, c) => s + c.n, 0) * A / (m.bbox.w * m.bbox.h);
  m.margin = Math.min(m.bbox.x, m.bbox.y, gw * cm - (m.bbox.x + m.bbox.w), gh * cm - (m.bbox.y + m.bbox.h));
  let sx = 0, sy = 0, sw = 0;
  for (let k = 0; k < n; k++) if (P[k]) { const w = G.a[k]; sx += (k % gw) * w; sy += ((k / gw) | 0) * w; sw += w; }
  m.balanceX = ((sx / sw) * cm - (m.bbox.x + m.bbox.w / 2)) / m.bbox.w;
  m.balanceY = ((sy / sw) * cm - (m.bbox.y + m.bbox.h / 2)) / m.bbox.h;
  m.centerX = (m.bbox.x + m.bbox.w / 2) / (gw * cm) - 0.5;
  m.centerY = (m.bbox.y + m.bbox.h / 2) / (gh * cm) - 0.5;

  // solidity of fills: interior cells (1.5 cm inside) that are not fully covered
  const inner = erode(P, gw, gh, 3);
  let nIn = 0, holes = 0, sumA = 0;
  for (let k = 0; k < n; k++) if (inner[k]) { nIn++; sumA += G.a[k]; if (G.a[k] < 0.8) holes++; }
  let h6 = 0, h7 = 0, gr = 0, grN = 0;
  for (let k = 0; k < n; k++) if (inner[k]) { if (G.a[k] < 0.6) h6++; if (G.a[k] < 0.7) h7++; if (inner[k + 1]) { gr += Math.abs(G.a[k] - G.a[k + 1]); grN++; } }
  m.h6 = nIn ? h6 / nIn : 0; m.h7 = nIn ? h7 / nIn : 0; m.grain = grN ? gr / grN : 0;
  // a hole = clearly see-through (< 0.6): sprayed fills sit around 0.8–0.95 with grain
  m.interior = nIn * A; m.holes = nIn ? h6 / nIn : 0; m.holesLight = nIn ? holes / nIn : 0; m.innerAlpha = nIn ? sumA / nIn : 0;
  m.solid = nIn / painted; // share of paint that is fill rather than line

  // edges: boundary cells vs partly covered transition cells near them
  const ring = dilate(P, gw, gh, 2);
  let edge = 0, soft = 0;
  for (let k = 0; k < n; k++) {
    if (P[k]) { const x = k % gw; if ((x > 0 && !P[k - 1]) || (x < gw - 1 && !P[k + 1]) || (k >= gw && !P[k - gw]) || (k < n - gw && !P[k + gw])) edge++; }
    else if (ring[k] && G.a[k] > 0.08) soft++;
  }
  m.edgeLenCm = edge * cm; m.softEdge = soft / (edge + soft || 1);
  // overspray: mist farther than 3 cm from paint
  const near = dilate(P, gw, gh, Math.round(3 / cm));
  let farMist = 0; for (let k = 0; k < n; k++) if (mist[k] && !near[k]) farMist++;
  m.overspray = farMist / painted;
  // shape complexity on the closed silhouette (streaks and pinholes don't count)
  const Cl = erode(dilate(P, gw, gh, 4), gw, gh, 4);
  let ce = 0, ca = 0;
  for (let k = 0; k < n; k++) { if (!Cl[k]) continue; ca++; const x = k % gw; if ((x > 0 && !Cl[k - 1]) || (x < gw - 1 && !Cl[k + 1]) || (k >= gw && !Cl[k - gw]) || (k < n - gw && !Cl[k + gw])) ce++; }
  m.lineness = ca ? ce * cm / Math.sqrt(ca * A) : 0;

  // colour
  const cl = colorClusters(G, P);
  const sig = cl.filter((c) => c.share >= 0.03);
  m.colors = sig.map((c) => ({ r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b), share: +c.share.toFixed(3), h: Math.round(c.h), s: +c.s.toFixed(2), L: +c.L.toFixed(2) }));
  m.nColors = sig.length;
  m.lumRange = sig.length ? Math.max(...sig.map((c) => c.L)) - Math.min(...sig.map((c) => c.L)) : 0;
  const hues = []; for (const c of sig) if (c.s > 0.28 && c.l > 0.12 && c.l < 0.9 && !hues.some((h) => hueDist(h, c.h) < 28)) hues.push(c.h);
  m.hues = hues;
  let maxHd = 0; for (const a of hues) for (const b of hues) maxHd = Math.max(maxHd, hueDist(a, b));
  m.hueSpread = maxHd;
  m.neutrals = sig.filter((c) => c.s <= 0.28 || c.l <= 0.12 || c.l >= 0.9).length;
  // readability against the wall
  let wc = 0, wn = 0;
  for (let k = 0; k < n; k++) if (P[k]) { wc += Math.abs(lum(G.rgb[k * 3], G.rgb[k * 3 + 1], G.rgb[k * 3 + 2]) - G.wl[k]); wn++; }
  m.wallContrast = wn ? wc / wn : 0;
  // fades: interior cells whose colour sits between clearly different
  // neighbours 2 cm away on both sides (a soft gradient, not a hard edge)
  {
    const inn = erode(P, gw, gh, 2), D = 4, col = (k) => [G.rgb[k * 3], G.rgb[k * 3 + 1], G.rgb[k * 3 + 2]];
    let nb = 0, ni = 0;
    for (let y = D; y < gh - D; y++) for (let x = D; x < gw - D; x++) {
      const k = y * gw + x; if (!inn[k]) continue; ni++;
      const c = col(k);
      for (const [a, b] of [[k - D * gw, k + D * gw], [k - D, k + D]]) {
        if (!P[a] || !P[b]) continue;
        const A = col(a), B = col(b), ab = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
        if (ab < 45) continue;
        const mid = Math.hypot(c[0] - (A[0] + B[0]) / 2, c[1] - (A[1] + B[1]) / 2, c[2] - (A[2] + B[2]) / 2);
        const da = Math.hypot(c[0] - A[0], c[1] - A[1], c[2] - A[2]), db = Math.hypot(c[0] - B[0], c[1] - B[1], c[2] - B[2]);
        // the halfway point must hold: a soft step, not one side of a hard edge
        const h1 = col(k - (a === k - D ? 2 : 2 * gw)), h2 = col(k + (a === k - D ? 2 : 2 * gw));
        const step1 = Math.hypot(h1[0] - c[0], h1[1] - c[1], h1[2] - c[2]), step2 = Math.hypot(h2[0] - c[0], h2[1] - c[1], h2[2] - c[2]);
        if (mid < ab * 0.28 && da > ab * 0.22 && db > ab * 0.22 && Math.max(step1, step2) < ab * 0.6) { nb++; break; }
      }
    }
    m.blend = ni ? nb / ni : 0;
    // muddy mix: grey-brown low-saturation paint where saturated cans were sprayed
    let mud = 0; for (const c of sig) if (c.s < 0.25 && c.l > 0.15 && c.l < 0.75) mud += c.share;
    m.mud = mud;
    m.mudDark = sig.reduce((a, c) => a + (c.s < 0.25 && c.l > 0.15 && c.l < 0.28 ? c.share : 0), 0); // writerit: a black outline with a breath of colour on it, see jury.js
  }
  // outline: is the colour at the edges different from the colour inside?
  if (sig.length >= 2) {
    const nearest = (k) => { let bi = 0, bd = 1e9; for (let i = 0; i < sig.length; i++) { const c = sig[i]; const d = Math.hypot(c.r - G.rgb[k * 3], c.g - G.rgb[k * 3 + 1], c.b - G.rgb[k * 3 + 2]); if (d < bd) { bd = d; bi = i; } } return bi; };
    const edgeHist = new Array(sig.length).fill(0), inHist = new Array(sig.length).fill(0);
    const deep = erode(P, gw, gh, 5);
    for (let k = 0; k < n; k++) {
      if (!P[k]) continue;
      const x = k % gw;
      const isEdge = (x > 0 && !P[k - 1]) || (x < gw - 1 && !P[k + 1]) || (k >= gw && !P[k - gw]) || (k < n - gw && !P[k + gw]);
      if (isEdge) edgeHist[nearest(k)]++; else if (deep[k]) inHist[nearest(k)]++;
    }
    const eTop = edgeHist.indexOf(Math.max(...edgeHist)), iTop = inHist.indexOf(Math.max(...inHist));
    const eTot = edgeHist.reduce((s, v) => s + v, 0) || 1;
    m.outline = inHist[iTop] > 0 && eTop !== iTop ? edgeHist[eTop] / eTot : 0;
    m.outlineContrast = eTop !== iTop ? Math.abs(sig[eTop].L - sig[iTop].L) : 0;
  } else { m.outline = 0; m.outlineContrast = 0; }
  // finishes present (share of paint)
  const fins = new Array(8).fill(0);
  for (let k = 0; k < n; k++) if (P[k]) fins[G.fin[k]]++;
  m.finish = { gloss: fins[1] / painted, chrome: fins[2] / painted, neon: fins[3] / painted, candy: fins[4] / painted, emulsion: fins[5] / painted, paper: fins[6] / painted };

  // wall features: paint around a feature = using it; paint over windows / grilles = sloppy
  const feats = [];
  for (const id of HOT_MAJOR) {
    const F = new Uint8Array(n); let fn = 0;
    for (let k = 0; k < n; k++) if (G.hot[k] === id) { F[k] = 1; fn++; }
    if (fn * A < 30) continue;
    const R = dilate(F, gw, gh, Math.round(7 / cm));
    let rn = 0, rp = 0, fp = 0;
    for (let k = 0; k < n; k++) { if (F[k]) { if (P[k]) fp++; } else if (R[k]) { rn++; if (P[k]) rp++; } }
    feats.push({ id, areaCm2: fn * A, ring: rn ? rp / rn : 0, over: fp / fn });
  }
  m.features = feats;
  m.sig = signature(G, P, bb);
  return m;
}

// Real fades: the share of paint where the colour slides all the way over 12 cm or more. The narrow mix at the seam of two flat colours does not count
// (img.blend counts it too). Works on 1 cm means, so spray grain does not matter.
export function wideFade(G, P) {
  const w = G.gw >> 1, h = G.gh >> 1, C = new Float32Array(w * h * 3), on = new Uint8Array(w * h); let n = 0, f = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = 2 * y * G.gw + 2 * x, o = y * w + x; let c = 0; for (const k of [a, a + 1, a + G.gw, a + G.gw + 1]) if (P[k]) { c++; C[o * 3] += G.rgb[k * 3]; C[o * 3 + 1] += G.rgb[k * 3 + 1]; C[o * 3 + 2] += G.rgb[k * 3 + 2]; } if (c > 2) { on[o] = 1; n++; C[o * 3] /= c; C[o * 3 + 1] /= c; C[o * 3 + 2] /= c; } }
  const d = (a, b) => Math.hypot(C[a * 3] - C[b * 3], C[a * 3 + 1] - C[b * 3 + 1], C[a * 3 + 2] - C[b * 3 + 2]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x; if (!on[k]) continue;
    for (const s of [1, w]) {
      const q = s === 1 ? x : y, m = s === 1 ? w : h; if (q < 6 || q > m - 7) continue;
      const p = [k - 6 * s, k - 3 * s, k, k + 3 * s, k + 6 * s]; if (!p.every((i) => on[i])) continue;
      const ab = d(p[0], p[4]); if (ab < 40) continue;
      const st = [d(p[0], p[1]), d(p[1], p[2]), d(p[2], p[3]), d(p[3], p[4])];
      if (Math.max(...st) < ab * 0.5 && st[0] + st[1] + st[2] + st[3] < ab * 1.35 && st.filter((v) => v > ab * 0.12).length >= 3) { f++; break; }
    }
  }
  return n ? f / n : 0;
}

// ---------- strokes ----------
function resample(pts, step) {
  const out = [[pts[0][0], pts[0][1]]]; let rem = step;
  for (let i = 1; i < pts.length; i++) {
    const ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1], seg = Math.hypot(bx - ax, by - ay);
    let pos = 0;
    while (seg - pos >= rem) { pos += rem; const t = pos / seg; out.push([ax + (bx - ax) * t, ay + (by - ay) * t]); rem = step; }
    rem -= seg - pos;
  }
  return out;
}

export function strokeMetrics(strokes, dripCount = 0) {
  const s = { n: strokes.length, kinds: {}, caps: new Set(), colors: new Set(), masks: new Set() };
  for (const r of strokes) {
    s.kinds[r.kind] = (s.kinds[r.kind] || 0) + 1;
    if (r.cap) s.caps.add(r.cap); if (r.color) s.colors.add(r.color);
    if (r.masks) for (const k of r.masks) s.masks.add(k);
  }
  const lines = strokes.filter((r) => ['spray', 'roller', 'brush'].includes(r.kind) && r.pts.length >= 2);
  let len = 0, time = 0, tiny = 0, still = 0, jitSum = 0, jitN = 0, cvSum = 0, cvW = 0, distIn = 0, distClose = 0, distFar = 0, distT = 0, spit = 0, tiltLen = 0, sprayLen = 0, tiltN = 0;
  const slants = [];
  for (const r of lines) {
    const p = r.pts; let L = 0;
    const speeds = [];
    for (let i = 1; i < p.length; i++) {
      const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), dt = p[i][2] - p[i - 1][2];
      L += d;
      if (dt > 0) {
        speeds.push([d / dt, dt]);
        if (d / dt < 1.5) still += dt;
        if (r.kind === 'spray') {
          const dd = p[i][3]; distT += dt;
          const cap = CAP_BY_ID[r.cap]; const thin = cap && THIN.has(cap.id);
          if (dd >= (thin ? 4 : 8) && dd <= 32) distIn += dt;
          if (dd < (thin ? 3 : 6)) distClose += dt;
          if (dd > 30) distFar += dt;
        }
      }
    }
    const T = p[p.length - 1][2] - p[0][2];
    len += L; time += T; spit += r.spit || 0;
    if (L < 2.5) { tiny++; continue; }
    // speed steadiness (time-weighted coefficient of variation)
    const tw = speeds.reduce((a, [, dt]) => a + dt, 0) || 1, mean = speeds.reduce((a, [v, dt]) => a + v * dt, 0) / tw;
    const sd = Math.sqrt(speeds.reduce((a, [v, dt]) => a + (v - mean) ** 2 * dt, 0) / tw);
    if (mean > 0) { cvSum += Math.min(2, sd / mean) * L; cvW += L; }
    // smoothness: wiggle of the turning angle around its local average (1 cm samples)
    const q = resample(p, 1);
    const ang = [];
    for (let i = 1; i < q.length; i++) ang.push(Math.atan2(q[i][1] - q[i - 1][1], q[i][0] - q[i - 1][0]));
    const turn = [];
    for (let i = 1; i < ang.length; i++) { let d = ang[i] - ang[i - 1]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn.push(d); }
    for (let i = 1; i < turn.length - 1; i++) { jitSum += Math.abs(turn[i] - (turn[i - 1] + turn[i + 1]) / 2); jitN++; }
    // slant: straight near-vertical runs (letter stems), at least 5 cm long
    const c = resample(p, 1.5);
    let run = [];
    const flush = () => {
      if (run.length >= 4) {
        const a0 = c[run[0]], a1 = c[run[run.length - 1]];
        let dx = a1[0] - a0[0], dy = a1[1] - a0[1]; const L = Math.hypot(dx, dy);
        if (dy < 0) { dx = -dx; dy = -dy; }
        const ang = Math.atan2(dx, dy);
        if (L >= 5 && Math.abs(ang) < Math.PI * 0.16) slants.push([ang, L]);
      }
      run = [];
    };
    for (let i = 1; i < c.length; i++) {
      const d0 = Math.atan2(c[i][1] - c[i - 1][1], c[i][0] - c[i - 1][0]);
      if (run.length >= 2) {
        const j = run[0], dr = Math.atan2(c[i][1] - c[j][1], c[i][0] - c[j][0]);
        let dd = Math.abs(d0 - dr); if (dd > Math.PI) dd = 2 * Math.PI - dd;
        if (dd > 0.17) { flush(); run = [i - 1]; }
      }
      if (!run.length) run.push(i - 1);
      run.push(i);
    }
    flush();
  }
  s.lines = lines.length; s.lenCm = len; s.timeS = time; s.tinyShare = lines.length ? tiny / lines.length : 0;
  s.meanLen = lines.length ? len / lines.length : 0;
  s.speed = time > 0 ? len / time : 0;
  s.speedCV = cvW ? cvSum / cvW : 0.5;
  s.jitter = jitN ? jitSum / jitN : 0.1;
  s.stillShare = time > 0 ? still / time : 0;
  s.distGood = distT ? distIn / distT : 1;
  s.distClose = distT ? distClose / distT : 0;
  s.distFar = distT ? distFar / distT : 0;
  // tilted can: how much of the spray work, and in how many strokes
  for (const r of lines) { if (r.kind !== 'spray') continue; let L = 0; for (let i = 1; i < r.pts.length; i++) L += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); sprayLen += L; if ((r.tilt || 0) >= 10) { tiltLen += L; tiltN++; } }
  s.tiltShare = sprayLen ? tiltLen / sprayLen : 0; s.tiltN = tiltN;
  s.spitS = spit;
  if (slants.length >= 3) {
    const tw = slants.reduce((t, [, w]) => t + w, 0);
    const sorted = slants.slice().sort((p, q) => p[0] - q[0]);
    let acc = 0, med = sorted[0][0];
    for (const [v, w] of sorted) { acc += w; if (acc >= tw / 2) { med = v; break; } }
    const dev = slants.map(([v, w]) => [Math.abs(v - med), w]).sort((p, q) => p[0] - q[0]);
    acc = 0; let mad = dev[0][0];
    for (const [v, w] of dev) { acc += w; if (acc >= tw / 2) { mad = v; break; } }
    s.slant = med * 180 / Math.PI; s.slantSD = mad * 1.48 * 180 / Math.PI; s.slantRuns = slants.length;
  } else { s.slant = 0; s.slantSD = null; s.slantRuns = slants.length; }
  // isolation: how far each line stroke is from its nearest neighbour (scattered marks vs. one piece)
  if (lines.length >= 2 && lines.length <= 160) {
    const rs = lines.map((r) => resample(r.pts, 2));
    const gaps = rs.map((A, i) => {
      let best = 1e9;
      for (let j = 0; j < rs.length; j++) { if (j === i) continue; for (const a of A) for (const b of rs[j]) { const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; if (d < best) best = d; } }
      return Math.sqrt(best);
    }).sort((p, q) => p - q);
    s.isolation = gaps[gaps.length >> 1];
  } else s.isolation = lines.length >= 2 ? 0 : 30;
  // layering / piece order
  const sprays = strokes.filter((r) => r.kind === 'spray' || r.kind === 'roller' || r.kind === 'brush');
  const isFill = (r) => r.kind === 'roller' || FAT.has(r.cap);
  const isLine = (r) => r.kind === 'brush' || THIN.has(r.cap) || r.cap === 'nyfat';
  let firstFill = -1, lastLine = -1;
  sprays.forEach((r, i) => { if (isFill(r) && firstFill < 0) firstFill = i; if (isLine(r)) lastLine = i; });
  s.fillThenLine = firstFill >= 0 && lastLine > firstFill;
  // line work in other colours than the main one (outlines, details) shows how much is drawn
  const plen = (r) => { let L = 0; for (let i = 1; i < r.pts.length; i++) L += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); return L; };
  const byColor = new Map(); for (const r of sprays) byColor.set(r.color, (byColor.get(r.color) || 0) + plen(r));
  const mainColor = [...byColor.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  s.lineLenCm = 0;
  for (const r of sprays) if (isLine(r) && r.color !== mainColor) s.lineLenCm += plen(r);
  let changes = 0; for (let i = 1; i < sprays.length; i++) if (sprays[i].color !== sprays[i - 1].color) changes++;
  s.colorChanges = changes;
  // light finishing touches: light thin strokes in the last fifth
  const tail = sprays.slice(Math.floor(sprays.length * 0.8));
  s.highlights = tail.filter((r) => { const c = COLOR_BY_ID[r.color]; if (!c) return false; const h = c.hex; const v = parseInt(h.slice(1), 16); return lum(v >> 16, (v >> 8) & 255, v & 255) > 0.78 && (THIN.has(r.cap) || r.cap === 'needle'); }).length;
  s.softUse = sprays.filter((r) => r.cap === 'soft').length;
  s.drips = strokes.length ? strokes.reduce((a, r, i) => a + (r.drips ?? (i === strokes.length - 1 ? Math.max(0, dripCount - r.d0) : 0)), 0) : 0;
  // intentional drips: a deliberate dwell (short stroke held still) meant to run
  const dr = (r, i) => r.drips ?? (i === strokes.length - 1 ? Math.max(0, dripCount - r.d0) : 0);
  s.dripsIntended = strokes.reduce((a, r, i) => { if (r.kind !== 'spray' || r.pts.length < 1) return a; let L = 0; for (let k = 1; k < r.pts.length; k++) L += Math.hypot(r.pts[k][0] - r.pts[k - 1][0], r.pts[k][1] - r.pts[k - 1][1]); const T = r.pts[r.pts.length - 1][2] - r.pts[0][2]; return L < 1.5 && T > 0.3 ? a + Math.min(1, dr(r, i)) : a; }, 0);
  s.dripsIntended = Math.min(s.dripsIntended, 12, s.drips);
  s.special = new Set(strokes.map((r) => COLOR_BY_ID[r.color]?.type).filter((t) => t && t !== 'std'));
  s.caps = [...s.caps]; s.colors = [...s.colors]; s.masks = [...s.masks]; s.special = [...s.special];
  return s;
}

// ox: where the judged part begins on the wall (cm). A battle half on the right is found by itself: its strokes are outside the picture.
export function measure(eng, strokes, { surfaceParams, ox } = {}) {
  const keep = {}, img = imageMetrics(eng, keep);
  const st = strokeMetrics(strokes, eng.dripCount), surface = surfaceParams || eng.wall.params || {};
  if (img.empty) return { img, st, surface };
  if (ox == null) { const w = keep.G.gw * keep.G.cm, xs = strokes.filter((r) => r.pts.length).map((r) => r.pts[0][0]).sort((a, b) => a - b); ox = xs.length && xs[xs.length >> 1] > w ? w : 0; }
  Object.defineProperty(img, 'paint', { value: { P: keep.P, gw: keep.G.gw, gh: keep.G.gh, cm: keep.G.cm }, enumerable: false }); // for the template of a style battle
  img.fadeWide = wideFade(keep.G, keep.P);
  const labels = labelGrid(keep.G, keep.P, img.colors);
  img.letters = letterMetrics(keep.G, keep.P, img.colors, strokes, labels);
  img.side = sideBand(labels, img.colors);
  return { img, st, surface, seen: seenStrokes(keep.G, keep.P, strokes, { ox }) };
}
