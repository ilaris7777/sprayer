// Concept paintings for style ideas (research round 2 + own styles). Dev-only, not part of the game.
import { Sh, rasterize, contours, hatch } from '../js/lessons/shapes.js';
import { fitWord } from '../js/lessons/font.js';

const R = (shape, pad = 0) => rasterize(shape, { x: -pad, y: -pad, w: 400 + 2 * pad, h: 200 + 2 * pad }, 3);
const can = (colorId, capId = 'universal', line = 'matte') => ({ colorId, capId, line, shake: 1 });
const st = (c, pts, o = {}) => ({ can: c, pts, cap: o.cap, dist: o.dist ?? 15, speed: o.speed ?? 25, flow: o.flow, angle: o.angle, ...(o.tilt ? { tilt: o.tilt * Math.PI / 180, tiltDir: (o.tdir ?? 90) * Math.PI / 180 } : {}) });
const fillS = (Z, c, o = {}) => hatch(R(Z), o.step ?? 2.6, { fromTop: o.fromTop }).map((p) => st(c, p, { cap: 'superfat', dist: 20, speed: 38, ...o }));
const traceS = (Z, c, o = {}) => contours(R(Z)).map((p) => st(c, p, { cap: 'nyfat', dist: 12, speed: 18, ...o }));
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const inter = (a, b) => Sh.minus(a, Sh.minus(a, b));

function blockSet(word, bx, o = {}) {
  const L = fitWord(word, bx, { gap: o.gap ?? 2.9, slant: o.slant ?? 0 });
  const h = L.h, t = h * (o.t ?? 0.22), ow = Math.max(2.4, h * 0.045);
  const S = Sh.stroke(L.strokes, t, o.round ? 'round' : 'square', o.round ? 'round' : 'miter');
  const O = Sh.grow(S, ow);
  const d3 = Sh.minus(Sh.extrude(O, h * 0.11, h * 0.09), O);
  return { L, h, t, ow, S, O, d3, olc: Sh.grow(S, ow / 2) };
}
function blend(Z, cTop, cBot, o = {}) {
  const rows = hatch(R(Z), 2); if (!rows.length) return [];
  const ys = rows.map((p) => p[0][1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return rows.flatMap((p) => { const u = (p[0][1] - y0) / Math.max(1, y1 - y0); return [st(cBot, p, { cap: 'soft', dist: 24, speed: 30, flow: 0.15 + 0.85 * u }), st(cTop, p.slice().reverse(), { cap: 'soft', dist: 24, speed: 30, flow: 0.15 + 0.85 * (1 - u) })]; });
}
function fadeFill(Z, top, bot, yA, yB) {
  const hi = Sh.minus(Z, Sh.rect(0, yA + (yB - yA) * 0.55, 400, 200));
  const lo = Sh.minus(Z, Sh.rect(0, 0, 400, yA + (yB - yA) * 0.45));
  const mid = Sh.minus(Z, Sh.union(Sh.rect(0, 0, 400, yA + (yB - yA) * 0.3), Sh.rect(0, yA + (yB - yA) * 0.7, 400, 200)));
  return [...fillS(hi, top, { fromTop: true }), ...fillS(lo, bot), ...blend(mid, top, bot)];
}
// split a closed polyline into broken segments with gaps (crusty outline)
function broken(p, segMin, segMax, gap) {
  const out = []; let cur = [p[0]], acc = 0, want = segMin + rnd() * (segMax - segMin), skip = 0;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (skip > 0) { skip -= d; if (skip <= 0) cur = [p[i]]; continue; }
    cur.push(p[i]); acc += d;
    if (acc >= want) { out.push(cur); cur = []; acc = 0; want = segMin + rnd() * (segMax - segMin); skip = gap * (0.4 + rnd()); }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

export const IDEAS = {
  // 1. Old English / cholo placa: black calligraphy capitals, roll call below, grey drop shadow
  oldenglish() {
    const A = -Math.PI / 4, cans = [can('g0', 'calli'), can('g4', 'calli')];
    const T = fitWord('BARRIO', { x: 80, y: 40, w: 240, h: 44 }, { gap: 1.3, sx: 0.8 });
    const lines = ['UTU', 'KIISU', 'HALLA', 'VORNA'].map((w, i) => fitWord(w, { x: 105 + (i % 2) * 105, y: 106 + Math.floor(i / 2) * 26, w: 85, h: 17 }, { gap: 1.3, sx: 0.8 }));
    const all = [T, ...lines];
    const s = (c, p, sp, d = 26) => st(c, p, { cap: 'calli', dist: d, speed: sp, angle: A });
    const serif = (L) => L.strokes.flatMap((p) => [p[0], p[p.length - 1]]).map(([x, y]) => s(0, [[x - 1.6, y], [x + 1.6, y]], 18));
    return { cans, strokes: [
      ...all.flatMap((L, i) => L.strokes.map((p) => s(1, p.map(([x, y]) => [x + 2.6, y + 2.6]), 34, i ? 12 : 22))),
      ...all.flatMap((L, i) => L.strokes.map((p) => s(0, p, 30, i ? 12 : 22))),
      ...serif(T),
      st(0, [[90, 96], [310, 96]], { cap: 'skinny', dist: 8, speed: 40 }),
    ] };
  },
  // 2. One-liner: a bubble throw-up outline drawn as one unbroken line
  oneliner() {
    const L = fitWord('UTU', { x: 70, y: 40, w: 260, h: 110 }, { gap: 0.6, slant: 0.08 });
    const O = Sh.stroke(L.strokes, L.h * 0.36);
    const loops = contours(R(O)).sort((a, b) => a[0][0] - b[0][0]);
    const path = loops.flat();
    return { cans: [can('g0', 'nyfat')], strokes: [st(0, path, { cap: 'nyfat', dist: 10, speed: 30 })] };
  },
  // 3. Crusty outline: broken outline strokes with chunks, sharpened with needle
  crusty() {
    const b = blockSet('KAJ', { x: 50, y: 35, w: 300, h: 120 });
    const out = contours(R(b.olc));
    const segs = out.flatMap((p) => broken(p, 5, 16, 2.2));
    const strokes = [...fillS(b.S, 0)];
    segs.forEach((p) => strokes.push(st(1, p, { cap: 'nyfat', dist: 10 + rnd() * 8, speed: 16 + rnd() * 10 })));
    for (let k = 0; k < 26; k++) { const p = out[k % out.length]; const q = p[Math.floor(rnd() * p.length)]; strokes.push(st(1, [[q[0] - 0.4, q[1]], [q[0] + 0.4, q[1]]], { cap: 'nyfat', dist: 9, speed: 4 })); }
    out.forEach((p) => strokes.push(st(1, p, { cap: 'needle', dist: 4, speed: 34 })));
    return { cans: [can('c106', 'superfat'), can('g0', 'pocket')], strokes };
  },
  // 4. Flame background + tap dots and speckles
  flames() {
    const b = blockSet('ROK', { x: 95, y: 55, w: 210, h: 90 });
    const all = Sh.union(b.O, b.d3);
    const tongues = (g, len) => { const out = []; for (let x = 70; x <= 330; x += 9) { const top = 55 - g * 0.6 + Math.sin(x * 0.7) * 4; const L = len * (0.6 + 0.4 * Math.abs(Math.sin(x * 0.37))); out.push(Sh.poly([[x - 7, top + 12], [x + 7, top + 12], [x + 3 + Math.sin(x) * 4, top - L]])); } return out; };
    const ring = (g) => Sh.minus(Sh.union(Sh.grow(all, g * 0.6), ...tongues(g, g * 1.1)), Sh.grow(all, 1));
    const strokes = [...fillS(ring(34), 0, { cap: 'astrofat', step: 4, dist: 26 }), ...fillS(ring(20), 1, { cap: 'superfat', dist: 30, speed: 50, flow: 0.7 }), ...fillS(ring(9), 2, { cap: 'soft', dist: 30, speed: 45, flow: 0.6 })];
    strokes.push(...fillS(b.S, 3), ...fillS(b.d3, 4), ...traceS(b.olc, 5));
    const BG = R(ring(34));
    for (let k = 0; k < 70; k++) { const i = Math.floor(rnd() * BG.m.length); if (!BG.m[i]) continue; const x = BG.x + (i % BG.w) / BG.ppc, y = BG.y + Math.floor(i / BG.w) / BG.ppc; strokes.push(st(2 + (k % 2) * 4, [[x, y], [x + 0.1, y]], { cap: 'nyfat', dist: 5, speed: 1.6 })); }
    for (let k = 0; k < 40; k++) { const x = 60 + rnd() * 280, y = 20 + rnd() * 160; strokes.push(st(6, [[x, y], [x + 4, y + 1]], { cap: 'needle', dist: 45, speed: 30 })); }
    return { cans: [can('c140', 'astrofat'), can('c138'), can('c137'), can('c106', 'superfat'), can('c108', 'superfat'), can('g0', 'nyfat'), can('g7', 'needle')], strokes };
  },
  // 5. Adjustable cap: one colour, thin line -> mid -> wide soft fade (simulated with three caps)
  adjust() {
    const strokes = [];
    for (let i = 0; i < 3; i++) { const y = 45 + i * 55; const cap = ['skinny', 'nyfat', 'soft'][i]; const dist = [6, 14, 34][i];
      const p = Array.from({ length: 30 }, (_, k) => [40 + k * 11, y + Math.sin(k / 3.2) * 9]);
      strokes.push(st(0, p, { cap, dist, speed: 26 })); }
    return { cans: [can('c114', 'nyfat')], strokes };
  },
  // 6. Abstract / futuristic: letters broken into displaced geometric shards, orbits and dots
  abstract() {
    const L = fitWord('NOVA', { x: 60, y: 40, w: 280, h: 110 }, { gap: 2.4 });
    const segs = L.strokes.flatMap((p) => p.slice(1).map((q, i) => [p[i], q])).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 4);
    const cols = [0, 1, 2, 3];
    const strokes = [];
    segs.forEach(([a, b], i) => { const dx = (rnd() - 0.5) * 16, dy = (rnd() - 0.5) * 12; const Z = Sh.stroke([[[a[0] + dx, a[1] + dy], [b[0] + dx, b[1] + dy]]], L.h * 0.13, 'butt'); strokes.push(...fillS(Z, cols[i % 4], { cap: 'nyfat', step: 2.2, dist: 16, speed: 30 })); });
    for (let k = 0; k < 3; k++) { const r = 30 + k * 26; const p = Array.from({ length: 61 }, (_, j) => [200 + Math.cos(j / 60 * 6.283) * r * 1.6, 95 + Math.sin(j / 60 * 6.283) * r * 0.6]); strokes.push(st(4, p, { cap: 'skinny', dist: 7, speed: 45 })); }
    for (let k = 0; k < 14; k++) { const x = 60 + rnd() * 280, y = 30 + rnd() * 130; strokes.push(st(5, [[x, y], [x + 0.1, y]], { cap: 'nyfat', dist: 10, speed: 2 })); }
    return { cans: [can('c118', 'nyfat'), can('c130', 'nyfat'), can('c102', 'nyfat'), can('g1', 'nyfat'), can('g0', 'skinny'), can('c110', 'nyfat')], strokes };
  },
  // 7. Freestyle: loose bubble letters painted straight with a wobbly hand, no sketch
  freestyle() {
    const L = fitWord('VAPA', { x: 50, y: 40, w: 300, h: 110 }, { gap: 0.9, slant: 0.14 });
    const wob = (p) => p.map(([x, y]) => [x + (rnd() - 0.5) * 3, y + (rnd() - 0.5) * 3]);
    const S = Sh.stroke(L.strokes.map(wob), L.h * 0.3);
    const O = Sh.grow(S, 3);
    return { cans: [can('c142', 'superfat'), can('g0', 'nyfat'), can('g7', 'skinny')], strokes: [...fillS(S, 0, { step: 3.2, speed: 44 }), ...traceS(Sh.grow(S, 1.5), 1, { speed: 24, dist: 13 }), ...contours(R(Sh.rim(S, 4))).slice(0, 6).map((p) => st(2, p.slice(0, 8), { cap: 'skinny', dist: 7, speed: 30 }))] };
  },
  // 8. Repetition wall: same tag row after row
  repeat() {
    const strokes = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
      const L = fitWord('UTU', { x: 22 + c * 60, y: 18 + r * 34, w: 50, h: 24 }, { gap: 0.8, slant: 0.25, sx: 0.8 });
      L.strokes.forEach((p) => strokes.push(st(0, p, { cap: 'universal', dist: 9, speed: 40 })));
      strokes.push(st(0, [[22 + c * 60, 44 + r * 34], [70 + c * 60, 41 + r * 34]], { cap: 'universal', dist: 9, speed: 60 }));
    }
    return { cans: [can('g0', 'universal')], strokes };
  },
  // 9. Rain letters (own): top bars with fat cap, stems made of controlled drips
  rain() {
    const strokes = [], word = [[60, 4], [130, 3], [200, 4], [270, 3]];
    word.forEach(([x0, n], li) => {
      strokes.push(st(0, [[x0, 46], [x0 + 55, 46]], { cap: 'superfat', dist: 12, speed: 10 }), st(0, [[x0 + 55, 50], [x0, 50]], { cap: 'superfat', dist: 12, speed: 10 }));
      for (let k = 0; k < n; k++) { const x = x0 + 4 + k * (47 / (n - 1)); strokes.push(st(0, [[x, 52], [x, 52.4]], { cap: 'nyfat', dist: 4, speed: 0.03 + li * 0.003 })); }
    });
    strokes.push(st(1, [[50, 150], [345, 150]], { cap: 'skinny', dist: 6, speed: 30 }));
    return { cans: [can('c126', 'superfat'), can('g0', 'skinny')], strokes };
  },
  // 10. Frost (own): cold fade, bevel highlights, cracked outline, tilted frost rim
  frost() {
    const b = blockSet('ROUTA', { x: 40, y: 45, w: 320, h: 105 });
    const ys = b.L.strokes.flat().map((p) => p[1]); const y0 = Math.min(...ys) - b.t / 2, y1 = Math.max(...ys) + b.t / 2;
    const strokes = [...fadeFill(b.S, 0, 1, y0, y1)];
    b.L.strokes.forEach((p) => strokes.push(st(2, p, { cap: 'needle', dist: 5, speed: 40 })));
    contours(R(b.olc)).flatMap((p) => broken(p, 8, 22, 1.6)).forEach((p) => strokes.push(st(3, p, { cap: 'nyfat', dist: 11, speed: 20 })));
    const OR = R(b.O); const inside = (x, y) => { const i = Math.round((x - OR.x) * OR.ppc), j = Math.round((y - OR.y) * OR.ppc); return i >= 0 && j >= 0 && i < OR.w && j < OR.h && OR.m[j * OR.w + i]; };
    contours(R(Sh.grow(b.O, 0.5))).forEach((p) => { let run = []; for (const q of p) { if (!inside(q[0], q[1] - 2.5) && inside(q[0], q[1] + 2.5)) run.push(q); else { if (run.length > 3) strokes.push(st(2, run, { cap: 'nyfat', dist: 16, speed: 22, tilt: 45, tdir: -90 })); run = []; } } if (run.length > 3) strokes.push(st(2, run, { cap: 'nyfat', dist: 16, speed: 22, tilt: 45, tdir: -90 })); });
    return { cans: [can('c125', 'superfat'), can('c127', 'superfat'), can('g7', 'needle'), can('c128', 'nyfat')], strokes: strokes.filter((s) => s.pts.length > 1) };
  },
  // 11. Shard (own): tape-cut diagonal bands, each band its own fade, one outline
  shard() {
    const b = blockSet('SIRU', { x: 45, y: 40, w: 310, h: 115 });
    const strokes = [], cols = [[0, 1], [2, 3], [1, 2], [3, 0]];
    for (let i = 0; i < 12; i++) {
      const x = 20 + i * 32, band = Sh.poly([[x, 30], [x + 31, 30], [x + 1 + 60, 170], [x + 30, 170]]);
      const Z = inter(b.S, band); const [t, u] = cols[i % 4];
      strokes.push(...fadeFill(Z, t, u, 40, 155));
    }
    for (let i = 0; i < 13; i++) { const x = 20 + i * 32; strokes.push(st(4, [[x + 0.5, 30], [x + 30.5, 170]], { cap: 'skinny', dist: 5, speed: 60 })); }
    strokes.push(...traceS(b.olc, 5, { dist: 13 }));
    return { cans: [can('c113', 'superfat'), can('c118', 'superfat'), can('c129', 'superfat'), can('c102', 'superfat'), can('g6', 'skinny'), can('g0', 'nyfat')], strokes };
  },
  // 12. Shadow letters (own): only the 3D sides and a dusted drop shadow
  shadow() {
    const b = blockSet('VARJO', { x: 40, y: 40, w: 310, h: 105 }, { t: 0.24 });
    const drop = Sh.minus(Sh.move(Sh.union(b.O, b.d3), b.h * 0.12, b.h * 0.1), Sh.union(b.O, b.d3));
    return { cans: [can('c123', 'superfat'), can('c121', 'superfat'), can('g3', 'superfat'), can('g0', 'skinny')], strokes: [
      ...fillS(drop, 2, { dist: 32, speed: 60, flow: 0.5 }),
      ...fillS(b.d3, 0),
      ...fillS(Sh.minus(b.d3, Sh.move(b.d3, 0, 3)), 1, { cap: 'nyfat', step: 1.6, dist: 14 }),
      ...traceS(Sh.grow(b.d3, 0.6), 3, { cap: 'skinny', dist: 6, speed: 26 }),
    ] };
  },
  // 13. Aurora (own): dark base, tilted vertical streaks, hollow letters
  aurora() {
    const strokes = fillS(Sh.rect(20, 15, 360, 170), 0, { cap: 'astrofat', step: 5, dist: 22, speed: 40 });
    for (let k = 0; k < 95; k++) { const x = 30 + k * 3.7, y = 72 + Math.sin(k / 9) * 24 + Math.sin(k / 3.1) * 4; const c = Math.sin(k / 7) > 0.35 ? 2 : 1; const L = 26 + 20 * Math.abs(Math.sin(k / 4.3));
      strokes.push(st(c, [[x, y + 16], [x + 1.5, y - L]], { cap: 'soft', dist: 30, speed: 34, flow: 0.85, tilt: 35, tdir: -90 })); }
    const L = fitWord('UTU', { x: 110, y: 95, w: 180, h: 70 }, { gap: 0.8, slant: 0.06 });
    const S = Sh.stroke(L.strokes, L.h * 0.34);
    strokes.push(...traceS(Sh.grow(S, 1.2), 3, { dist: 11, speed: 20 }));
    return { cans: [can('c124', 'astrofat'), can('c137', 'soft'), can('c117', 'soft'), can('g7', 'nyfat')], strokes };
  },
};
