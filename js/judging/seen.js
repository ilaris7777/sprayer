import { CAP_BY_ID, capWidth, dialCap } from '../data/caps.js';
import { WET_BY_ID } from '../data/wettools.js';
import { COLOR_BY_ID } from '../data/palette.js';

// What a viewer really sees of the work, for the jury: effects instead of tools.
// The strokes are replayed on the jury's half-centimetre grid (the last one on top), so a cap, a mask,
// a tilted can or a highlight counts only when it is still there in the finished picture.
// Pure: no DOM, Node-testable. Input: G and P of metrics.js (grid, painted cells) and the stroke log.

const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const RGB = new Map();
const rgbOf = (id) => { let c = RGB.get(id); if (!c) { const v = parseInt((COLOR_BY_ID[id]?.hex || '#808080').slice(1), 16); RGB.set(id, (c = [v >> 16, (v >> 8) & 255, v & 255])); } return c; };
const PAINTS = new Set(['spray', 'roller', 'brush']);

// line width in cm of a logged stroke at distance d
function widthOf(r, d) {
  if (r.kind !== 'spray') return WET_BY_ID[r.cap]?.w || (r.kind === 'roller' ? 18 : 3);
  const cap = r.dial ? dialCap(r.dial) : CAP_BY_ID[r.cap];
  return cap ? capWidth(cap, d || 12) : 2;
}

// Colour labels on a 1 cm grid: 0 = wall, 1… = colour group. Two cleaning passes, so spray grain does not count.
export function labelGrid(G, P, groups) {
  const { gw, gh } = G, n = P.length, L = new Uint8Array(n), k = groups.length;
  for (let i = 0; i < n; i++) if (P[i]) {
    let best = 0, bd = 1e9; const r = G.rgb[i * 3], g = G.rgb[i * 3 + 1], b = G.rgb[i * 3 + 2];
    for (let j = 0; j < k; j++) { const c = groups[j], d = (c.r - r) ** 2 + (c.g - g) ** 2 + (c.b - b) ** 2; if (d < bd) { bd = d; best = j; } }
    L[i] = best + 1;
  }
  const w = gw >> 1, h = gh >> 1, M = new Uint8Array(w * h), O = new Uint8Array(w * h), any = new Uint8Array(w * h), cnt = new Uint8Array(k + 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = 2 * y * gw + 2 * x, q = [L[a], L[a + 1], L[a + gw], L[a + gw + 1]];
    cnt.fill(0); let b = 0, bv = 0; for (const v of q) { const c = ++cnt[v]; if (c > bv || (c === bv && b === 0)) { bv = c; b = v; } }
    M[y * w + x] = b; any[y * w + x] = q[0] || q[1] || q[2] || q[3];
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    cnt.fill(0); cnt[M[y * w + x]] = 1;
    for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) cnt[M[j * w + i]]++;
    let b = M[y * w + x], bv = cnt[b]; for (let v = 0; v <= k; v++) if (cnt[v] > bv) { bv = cnt[v]; b = v; }
    O[y * w + x] = b;
  }
  return { w, h, L: O, any, fine: L };
}

// The strokes on top of each other. Returns shares of the visible paint and the effects that can be seen.
export function seenStrokes(G, P, strokes, { ox = 0 } = {}) {
  const { gw, gh, cm } = G, n = P.length, own = new Int32Array(n), foot = new Int32Array(n);
  const list = strokes.filter((r) => PAINTS.has(r.kind) && r.pts.length >= 1);
  const info = list.map((r) => ({ r, w: widthOf(r, r.pts[r.pts.length >> 1][3]), cells: 0, seen: 0, over: 0, cut: 0, core: 0 }));
  const path = (r, step, fn) => {
    const p = r.pts; let rem = 0;
    if (p.length === 1) return fn(p[0][0] - ox, p[0][1], 1, 0, p[0][3]);
    for (let i = 1; i < p.length; i++) {
      const ax = p[i - 1][0] - ox, ay = p[i - 1][1], dx = p[i][0] - ox - ax, dy = p[i][1] - ay, s = Math.hypot(dx, dy); if (!s) continue;
      let pos = rem; for (; pos <= s; pos += step) { const t = pos / s; fn(ax + dx * t, ay + dy * t, dx / s, dy / s, p[i][3]); }
      rem = pos - s;
    }
  };
  // 1. who owns each painted cell, and what a mask kept away
  const key = info.map((o) => `${o.r.color}|${o.w > 3.6 ? 'f' : 'l'}`), layers = new Map();
  info.forEach((o, si) => {
    const id = si + 1, r = o.r, wet = r.kind === 'roller', col = rgbOf(r.color), masked = !!r.masks?.length;
    const ly = layers.get(key[si]) || { n: 0, over: 0, seen: 0, at: si }; layers.set(key[si], ly);
    const hit = (k, core) => {
      if (foot[k] === id) return; foot[k] = id;
      if (masked && core) { o.core++; const off = !P[k] || Math.abs(G.rgb[k * 3] - col[0]) + Math.abs(G.rgb[k * 3 + 1] - col[1]) + Math.abs(G.rgb[k * 3 + 2] - col[2]) > 130; if (off) o.cut++; }
      if (!P[k]) return;
      ly.n++; if (own[k] && key[own[k] - 1] !== key[si]) ly.over++;
      own[k] = id; o.cells++;
    };
    const rad = Math.max(0.3, o.w * (r.kind === 'spray' ? 0.42 : 0.5));
    if (wet) path(r, 0.5, (x, y, ux, uy) => { for (let q = -rad; q <= rad; q += 0.45) { const gx = Math.floor((x - uy * q) / cm), gy = Math.floor((y + ux * q) / cm); if (gx >= 0 && gy >= 0 && gx < gw && gy < gh) hit(gy * gw + gx, false); } });
    else path(r, Math.max(0.5, rad * 0.5), (x, y) => {
      const R = rad / cm + 0.35, cx = x / cm - 0.5, cy = y / cm - 0.5;
      for (let gy = Math.max(0, Math.ceil(cy - R)); gy <= Math.min(gh - 1, Math.floor(cy + R)); gy++) for (let gx = Math.max(0, Math.ceil(cx - R)); gx <= Math.min(gw - 1, Math.floor(cx + R)); gx++) { const d = (gx - cx) ** 2 + (gy - cy) ** 2; if (d <= R * R) hit(gy * gw + gx, d <= R * R * 0.4); }
    });
  });
  let tot = 0; for (let k = 0; k < n; k++) if (own[k]) { info[own[k] - 1].seen++; layers.get(key[own[k] - 1]).seen++; tot++; }
  // a mask only did something where nothing later covers the edge: cells the stroke lost, but not to a later stroke
  const share = (f) => { let a = 0; for (const o of info) if (f(o.r, o)) a += o.seen; return tot ? a / tot : 0; };
  const caps = {}, kinds = {}, A = cm * cm;
  for (const o of info) { if (o.r.kind === 'spray') caps[o.r.cap] = (caps[o.r.cap] || 0) + o.seen; kinds[o.r.kind] = (kinds[o.r.kind] || 0) + o.seen; }
  for (const q of [caps, kinds]) for (const k of Object.keys(q)) q[k] = tot ? q[k] / tot : 0;
  // 2. lines: did the line leave unbroken paint, does it run along an edge, is it a light on top of the letters
  let len = 0, there = 0, thinLen = 0, thinThere = 0, edgeLen = 0, lightN = 0, lightLen = 0;
  const at = (x, y) => { const gx = Math.floor(x / cm), gy = Math.floor(y / cm); return gx < 0 || gy < 0 || gx >= gw || gy >= gh ? -1 : gy * gw + gx; };
  const near = (a, b) => Math.abs(G.rgb[a * 3] - G.rgb[b * 3]) + Math.abs(G.rgb[a * 3 + 1] - G.rgb[b * 3 + 1]) + Math.abs(G.rgb[a * 3 + 2] - G.rgb[b * 3 + 2]) < 90;
  info.forEach((o, si) => {
    const r = o.r, thin = o.w <= 4.6; let L = 0, on = 0, edge = 0, light = 0, ring = 0;
    const c = rgbOf(r.color), bright = lum(...c) > 0.72;
    path(r, 1, (x, y, ux, uy) => {
      const k = at(x, y); if (k < 0) return;
      L++; const p = P[k] || (k + 1 < n && P[k + 1]) || (k > 0 && P[k - 1]) || (k + gw < n && P[k + gw]) || (k >= gw && P[k - gw]); if (p) on++;
      if (!thin || !p || !P[k]) return;
      const e = o.w / 2 + 1.4, a = at(x - uy * e, y + ux * e), b = at(x + uy * e, y - ux * e);
      if (a < 0 || b < 0) return;
      const pa = P[a], pb = P[b], sa = pa && near(a, k), sb = pb && near(b, k);
      // an edge: paint of another colour on one side, and on the other side the wall or something else
      if ((pa && !sa && (!pb || sb || !near(a, b))) || (pb && !sb && (!pa || sa || !near(a, b)))) edge++;
      if (bright && own[k] === si + 1) { light++; const l0 = lum(G.rgb[k * 3], G.rgb[k * 3 + 1], G.rgb[k * 3 + 2]); if (pa && l0 - lum(G.rgb[a * 3], G.rgb[a * 3 + 1], G.rgb[a * 3 + 2]) > 0.1) ring += 0.5; if (pb && l0 - lum(G.rgb[b * 3], G.rgb[b * 3 + 1], G.rgb[b * 3 + 2]) > 0.1) ring += 0.5; }
    });
    len += L; there += on; if (thin) { thinLen += L; thinThere += on; if (L >= 12) edgeLen += edge; }
    if (bright && thin && L && light >= Math.max(1, L * 0.5) && ring >= light * 0.6) { lightN++; lightLen += light; }
  });
  const seenLayers = [...layers.values()].filter((l) => l.seen * A >= Math.max(25, tot * A * 0.012)).sort((a, b) => a.at - b.at);
  return {
    caps, kinds, tilt: share((r) => (r.tilt || 0) >= 10), tiltN: info.filter((o) => (o.r.tilt || 0) >= 10 && o.seen >= Math.max(4, o.cells * 0.3)).length,
    masked: info.reduce((s, o) => s + o.cut, 0) * A, maskCore: info.reduce((s, o) => s + o.core, 0) * A, maskKinds: [...new Set(info.filter((o) => o.cut * A > 6).flatMap((o) => o.r.masks || []))],
    lenCm: len, cont: len ? there / len : 1, thinCont: thinLen > 20 ? thinThere / thinLen : null, edgeLen, lightN, lightLen,
    layers: seenLayers.filter((l, i) => !i || l.over >= l.n * 0.15).length, known: tot * A,
  };
}
