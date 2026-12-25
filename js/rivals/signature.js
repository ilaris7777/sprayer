// Signature moves: what a writer always paints, so the wall tells who was there
// before anyone reads the name. planFor calls sign() after building the style and
// before the hand's noise. A move works in the style's own cm space: it may add
// strokes and cans, or set a rule for the hand (c.even, c.ruler, c.dripless, c.keepAway, c.still).
// c: { id, B, Z, D, phases, cans, R, pad } from plan.js (pad: free wall above and below the style's region, cm); writer.sign names the move.
import { Sh, rasterize, hatch, contours } from '../lessons/shapes.js';
import { COLOR_BY_ID } from '../data/palette.js';

const PPC = 3;
const FAT = new Set(['superfat', 'astrofat', 'soft']);
// strokes of a move keep a steady hand: the signature has to read at every skill
const st = (can, pts, o = {}) => ({ can, pts, dist: 12, speed: 26, ...o, sure: true });
const len = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
const closed = (p) => p.length > 3 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1.5;
const lum = (hex) => (parseInt(hex.slice(1, 3), 16) * 0.299 + parseInt(hex.slice(3, 5), 16) * 0.587 + parseInt(hex.slice(5, 7), 16) * 0.114) / 255;
const hexOf = (c) => COLOR_BY_ID[c.colorId]?.hex || '#888888';

// ---------- what the style painted ----------
const isLine = (s) => s.pts && !FAT.has(s.cap) && len(s.pts) > 5 && (Array.isArray(s.speed) ? s.speed[0] : s.speed ?? 25) > 3;
// raster of the letters; line styles have no zones, so their strokes stand in
export function letters(c) {
  if (c.letters) return c.letters;
  const Z = c.Z, z = Z.fill || Z.fillAll || Z.allS || Z.all || Z.tube || Z.body;
  if (z?.n) return (c.letters = z);
  const polys = c.phases.flat().filter(isLine).map((s) => s.pts);
  c.lineOnly = true;
  return (c.letters = rasterize(Sh.stroke(polys.length ? polys : [[[0, 0], [1, 1]]], 3), c.B.region, PPC));
}
const whole = (c) => c.Z.gAll2 || c.Z.gAll || c.Z.gOuter || letters(c);
export function boxOf(R) {
  let x0 = R.w, y0 = R.h, x1 = -1, y1 = -1;
  for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) if (R.m[y * R.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0: R.x + x0 / R.ppc, y0: R.y + y0 / R.ppc, x1: R.x + (x1 + 1) / R.ppc, y1: R.y + (y1 + 1) / R.ppc };
}
const inside = (R, x, y) => { const i = Math.floor((x - R.x) * R.ppc), j = Math.floor((y - R.y) * R.ppc); return i >= 0 && j >= 0 && i < R.w && j < R.h && R.m[j * R.w + i] === 1; };
const isTag = (c) => { letters(c); return !!c.lineOnly || !c.phases.some((ph) => ph.filter((s) => FAT.has(s.cap)).length > 4); };
// the can that draws the outline: the darkest one in use (a tag has only its own)
function inkOf(c) { let b = 0, bl = 9; const used = new Set(c.phases.flat().map((s) => s.can)); c.cans.forEach((k, i) => { const l = lum(hexOf(k)); if (used.has(i) && l < bl) { bl = l; b = i; } }); return b; }
function addCan(c, colorId, capId = 'nyfat') { c.cans.push({ colorId, capId, line: 'matte', shake: 1, fixed: true }); return c.cans.length - 1; }
// the phase that draws the outline: soft extras go under it
function outlineAt(c) {
  const i = c.B.phases.findIndex((ph) => (ph.show?.zones || []).some(([k]) => /^(outline|olN|olA|line|tube|d3line)$/.test(k)));
  return i < 0 ? c.phases.length : i + (c.B.prep ? 1 : 0);
}

// ---------- the moves ----------
// Rosti: planned drips from the bottoms of the letters, can held still
function drips(c) {
  const L = letters(c), b = boxOf(L), n = 5 + Math.floor(c.R() * 3), w = (b.x1 - b.x0) / n, ink = inkOf(c), out = [];
  for (let k = 0; k < n; k++) {
    let best = null;
    for (let u = 0.2; u <= 0.8; u += 0.1) { const x = b.x0 + w * (k + u); for (let y = b.y1; y > b.y0 + (b.y1 - b.y0) * 0.55; y -= 0.5) if (inside(L, x, y)) { if (!best || y > best[1]) best = [x, y]; break; } }
    if (best) out.push(st(ink, [[best[0], best[1] - 0.3], [best[0], best[1]]], { cap: 'nyfat', dist: 5, speed: 0.4, dwell: true, pause: 0.15 }));
  }
  c.phases.push(out);
}

// Sirkka: every line of a phase becomes one, the can stays on the wall between the letters
function oneLine(c) {
  c.phases = c.phases.map((ph) => {
    const lines = ph.filter(isLine), hatchy = lines.length > 6 && lines.every((s) => s.pts.length === 2);
    if (lines.length < 2 || hatchy) return ph;
    const loops = lines.every((s) => closed(s.pts)); // outlines come in scan order: walk them from left to right
    const list = loops ? lines.slice().sort((a, b) => Math.min(...a.pts.map((p) => p[0])) - Math.min(...b.pts.map((p) => p[0]))) : lines;
    const out = [], rest = ph.filter((s) => !isLine(s)); let cur = null;
    for (const s of list) {
      let p = s.pts;
      if (!cur || cur.can !== s.can || cur.cap !== s.cap) { cur = { ...s, pts: p.slice() }; out.push(cur); continue; }
      const a = cur.pts[cur.pts.length - 1];
      if (closed(p)) { let k = 0, bd = 1e9; p.forEach((q, i) => { const d = Math.hypot(q[0] - a[0], q[1] - a[1]); if (d < bd) { bd = d; k = i; } }); const core = p.slice(0, -1); p = [...core.slice(k), ...core.slice(0, k + 1)]; }
      const z = p[0], d = Math.hypot(z[0] - a[0], z[1] - a[1]), sag = Math.min(6, d * 0.18);
      for (let i = 1; i < 6; i++) { const u = i / 6; cur.pts.push([a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u + Math.sin(u * Math.PI) * sag]); }
      cur.pts.push(...p);
    }
    return [...out, ...rest];
  });
  // a hollow in one line is a single stroke, and the jury refuses a single stroke as unfinished: she signs it off with a short underline
  const all = c.phases.flat().filter((s) => s.pts);
  if (all.length === 1) { const xs = all[0].pts.map((p) => p[0]), ys = all[0].pts.map((p) => p[1]), a = Math.min(...xs), b = Math.max(...xs), y = Math.min(c.B.region.y + c.B.region.h - 3, Math.max(...ys) + 7); c.phases.push([st(all[0].can, [[a + (b - a) * 0.12, y + 1.5], [a + (b - a) * 0.5, y], [a + (b - a) * 0.9, y - 1.5]], { cap: all[0].cap, dist: all[0].dist, speed: 30 })]); }
}

// Halla: a cold mist rises from the feet of the letters, and she never comes near the line between two pieces
function cold(c) {
  c.keepAway = 10;
  if (isTag(c) || c.id === 's-fade') return;
  const L = letters(c), b = boxOf(L), h = b.y1 - b.y0, low = { ...L, m: L.m.slice() };
  low.m.fill(0, 0, Math.max(0, Math.round((b.y0 + h * 0.56 - L.y) * L.ppc)) * L.w);
  const k = addCan(c, 'c127', 'soft');
  c.phases.splice(outlineAt(c), 0, hatch(low, 3.4).map((p) => { const u = (p[0][1] - b.y0) / h; return st(k, p, { cap: 'soft', dist: 20 + (1 - u) * 24, speed: 62 - u * 26 }); }));
}

// Myrsky: one big arrow under the name
function arrow(c) {
  const b = boxOf(whole(c)), rg = c.B.region, w = b.x1 - b.x0, tag = isTag(c), ink = inkOf(c);
  const t = Math.max(4.5, Math.min(8, (b.y1 - b.y0) * 0.08)), hd = t * 2.6, xe = Math.min(rg.x + rg.w - 3, b.x1 + 9), xs = b.x0 + w * 0.06;
  const y = Math.min(rg.y + rg.h - t - 3, b.y1 + t * 1.9);
  const at = (u) => [xs + (xe - hd - xs) * u, y + Math.sin(u * Math.PI) * t * 0.5 - u * t * 0.9];
  const top = [], bot = []; for (let i = 0; i <= 14; i++) { const [x, v] = at(i / 14), k = t * (0.3 + 0.2 * i / 14); top.push([x, v - k]); bot.unshift([x, v + k]); }
  const [ex, ey] = at(1), A = rasterize(Sh.poly([...top, [ex - t * 0.4, ey - hd * 0.62], [xe, ey - t * 0.5], [ex + t * 0.2, ey + hd * 0.62], ...bot]), rg, PPC);
  // the accent: the strongest colour in use that is not the outline
  const sat = (hx) => { const v = [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };
  const used = [...new Set(c.phases.flat().filter((s) => s.pts).map((s) => s.can))], k = used.filter((i) => i !== ink).sort((p, q) => sat(hexOf(c.cans[q])) - sat(hexOf(c.cans[p])))[0] ?? ink;
  c.phases.push([...(tag && k === ink ? hatch(A, 1.8) : hatch(A, 2)).map((p) => st(k, p, { cap: 'nyfat', dist: 12, speed: 30 })), ...contours(A).map((p) => st(ink, p, { cap: 'nyfat', dist: 6, speed: 26 }))]);
}

// Kiisu: bubbles float around the letters, a glint in each
function bubbles(c) {
  const L = letters(c), W = whole(c), b = boxOf(W), r0 = c.B.region, pad = c.pad || 0, rg = { x: r0.x, y: r0.y - pad, w: r0.w, h: r0.h + pad * 2 }, tag = isTag(c), ink = inkOf(c), out = [], got = [];
  const near = (x, y, r) => { for (let a = 0; a < 16; a++) if (inside(W, x + Math.cos(a / 8 * Math.PI) * r, y + Math.sin(a / 8 * Math.PI) * r)) return true; return inside(W, x, y); };
  const white = tag ? ink : addCan(c, 'g7', 'superskinny'), body = tag ? ink : addCan(c, 'c125', 'nyfat');
  const w = b.x1 - b.x0, h = b.y1 - b.y0, side = c.R() < 0.5 ? 0 : 1; // most of them rise above the name, two by one side
  for (const [i, r] of [11, 8, 9.5, 6, 7, 4.6, 5].entries()) for (let k = 0; k < 90; k++) {
    const up = i < 4 || i === 6, x = up ? b.x0 + w * ((i % 4) * 0.25 + c.R() * 0.3) : (side ? b.x1 : b.x0) + (c.R() - 0.5) * 30, y = up ? b.y0 - r - 2 - c.R() * (k > 45 ? 8 : 22) : b.y0 + c.R() * h * 0.6;
    if (x - r < rg.x + 1 || x + r > rg.x + rg.w - 1 || y - r < rg.y + 1 || near(x, y, r + 1.6) || !near(x, y, r + (k > 45 ? 30 : 16)) || got.some((g) => Math.hypot(g[0] - x, g[1] - y) < g[2] + r + 3)) continue;
    got.push([x, y, r]); break;
  }
  for (const [x, y, r] of got) {
    const ring = (q, a0 = 0, a1 = Math.PI * 2, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
    if (!tag) out.push(...hatch(rasterize(Sh.circle(x, y, r), rg, PPC), 2).map((p) => st(body, p, { cap: 'nyfat', dist: 11, speed: 34 })));
    out.push(st(ink, ring(r), { cap: 'skinny', dist: 8, speed: 24 }));
    if (!tag) out.push(st(white, ring(r * 0.58, Math.PI * 1.02, Math.PI * 1.5, 8), { cap: 'superskinny', dist: 5, speed: 12 }));
  }
  if (L && out.length) c.phases.push(out);
}

// Utu: mist around the letters and an outline from further away, no hard edge anywhere
function soft(c) {
  c.softLine = 1.45;
  if (isTag(c)) return;
  const at = Math.min(1, c.phases.length), fill = c.phases.flat().find((s) => FAT.has(s.cap)), m = /^c(\d+)$/.exec(c.cans[fill?.can]?.colorId || ''), pale = m ? `c${101 + Math.floor((+m[1] - 101) / 4) * 4}` : 'c125';
  const k = addCan(c, pale, 'soft');
  c.cans[k].fixed = false; // follows the writer's own colours like the fill
  c.phases.splice(at, 0, contours(whole(c)).filter((p) => len(p) > 60).map((p) => st(k, p, { cap: 'soft', dist: 27, speed: 34 })));
}

// Tähkä: a small crown on the first letter, and not a single run
function crown(c) {
  c.dripless = true;
  const L = letters(c), b = boxOf(L), n = Math.max(2, Math.min(8, c.n || 4)), lw = (b.x1 - b.x0) / n, rg = c.B.region;
  let ty = b.y1; for (let x = b.x0 + lw * 0.15; x < b.x0 + lw * 0.95; x += 0.7) for (let y = b.y0; y < ty; y += 0.7) if (inside(L, x, y)) { ty = y; break; }
  const w = Math.min(24, Math.max(14, lw * 0.62)), h = w * 0.56, cx = b.x0 + lw * 0.55, by = Math.max(rg.y + h + 1.5, ty - 5);
  const a = -0.12, P = ([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), by + x * Math.sin(a) + y * Math.cos(a)];
  const poly = [[-w / 2, 0], [-w * 0.56, -h * 0.82], [-w * 0.25, -h * 0.36], [0, -h], [w * 0.25, -h * 0.36], [w * 0.56, -h * 0.82], [w / 2, 0]].map(P);
  const tag = isTag(c), ink = inkOf(c), gold = tag ? ink : addCan(c, 'c102', 'nyfat');
  c.phases.push([...(tag ? [] : hatch(rasterize(Sh.poly(poly), rg, PPC), 1.9).map((p) => st(gold, p, { cap: 'nyfat', dist: 9, speed: 32 }))), st(ink, [...poly, poly[0]], { cap: 'skinny', dist: 9, speed: 24 })]);
}

// Taiga: ruler lines along the top and the foot of the letters, left visible past both ends
function ruler(c) {
  const b = boxOf(letters(c)), rg = c.B.region, x0 = Math.max(rg.x + 2, b.x0 - 24), x1 = Math.min(rg.x + rg.w - 2, b.x1 + 24), k = isTag(c) ? inkOf(c) : addCan(c, 'g2', 'skinny');
  c.ruler = true; // his other thin straight lines are drawn along the same ruler
  const line = (y) => st(k, [[x0, y], [x1, y]], { cap: 'skinny', dist: 7, speed: 42, ruler: true }), tick = (x, y) => st(k, [[x, y - 3.4], [x, y + 3.4]], { cap: 'skinny', dist: 7, speed: 30, ruler: true });
  c.phases.push([line(b.y0 - 5.5), line(b.y1 + 5.5), tick(x0 + 5, b.y0 - 5.5), tick(x1 - 5, b.y0 - 5.5), tick(x0 + 5, b.y1 + 5.5), tick(x1 - 5, b.y1 + 5.5)]);
}

// Rautio: a bevel cut into every letter, light above and dark below
function bevel(c) {
  if (/^s-bevel/.test(c.id) || isTag(c) || !c.B.shapes.fill) return;
  const L = letters(c), In = rasterize(Sh.grow(c.B.shapes.fill, -2.6), c.B.region, PPC), lite = addCan(c, 'g7', 'skinny'), dark = addCan(c, 'g1', 'skinny'), out = [];
  for (const p of contours(In)) {
    let run = [], side = 0;
    const flush = () => { if (run.length > 3 && len(run) > 5) out.push(st(side > 0 ? lite : dark, run, { cap: 'skinny', dist: 8, speed: 26 })); run = []; };
    for (const q of p) { const s = !inside(L, q[0] - 3.4, q[1] - 3.4) ? 1 : !inside(L, q[0] + 3.4, q[1] + 3.4) ? -1 : 0; if (s !== side) { flush(); side = s; } if (s) run.push(q); }
    flush();
  }
  c.phases.push(out);
}

// Loimu: a warm glow behind the letters
function glow(c) {
  if (c.id === 's-neonputki' || isTag(c)) return; // tubes glow by themselves
  const far = contours(whole(c)).filter((p) => len(p) > 60), a = addCan(c, 'c106', 'soft'), b = addCan(c, 'c101', 'soft');
  c.phases.splice(outlineAt(c), 0, [...far.map((p) => st(a, p, { cap: 'soft', dist: 34, speed: 30 })), ...far.map((p) => st(b, p, { cap: 'soft', dist: 20, speed: 40 }))]);
}

const MOVES = { drips, oneline: oneLine, cold, arrows: arrow, bubbles, even: (c) => { c.even = true; }, soft, crown, ruler, bevel, glow, still: (c) => { c.still = true; } };
export const SIGNS = Object.keys(MOVES);
export function sign(writer, c) {
  const f = MOVES[writer.sign]; if (!f) return c;
  try { f(c); } catch (e) { console.warn('signature', writer.id, c.id, e); }
  return c;
}
