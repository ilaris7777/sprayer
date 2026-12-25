// A pencil: lines, shading and handwriting that look made by hand. Canvas 2D only, no images. The same seed draws the same picture.
//   const p = pencil('seed'); p.line(10, 10, 90, 12); p.text('Kaksi poikaa', 20, 40, 18);
//   p.draw(ctx, { scale, x, y, color, alpha })          the whole drawing at once
//   const ink = p.ink({ scale, x, y }); ink.put(ctx, from, to, color)   part of it, for a line that appears while it is written
// Every shape takes { w: thickness, a: darkness 0..1 } last. Letters come from js/lessons/font.js; small letters are small capitals.
import { FONT } from '../lessons/font.js';
import { dice } from './rumours.js';

const G = 128; let grainTile = null;
function grain() { // the tooth of the paper: soft noise that lifts the graphite here and there
  if (grainTile) return grainTile;
  const R = dice('paperi'), a = Float32Array.from({ length: G * G }, () => R()), b = new Float32Array(G * G);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const q = (i, j) => a[((y + j + G) % G) * G + ((x + i + G) % G)]; b[y * G + x] = q(0, 0) * 0.55 + (q(1, 0) + q(-1, 0) + q(0, 1) + q(0, -1)) * 0.1125; }
  return (grainTile = b);
}
const MARKS = { // signs the skeleton letters do not have, in the same 10 high box
  '.': [2, [[[0.6, 9.7], [0.9, 9.9]]]], ',': [2, [[[1, 9.3], [0.3, 11.6]]]], ':': [2, [[[0.6, 4.6], [0.9, 4.8]], [[0.6, 9.5], [0.9, 9.7]]]], '…': [6.4, [[[0.6, 9.7], [0.9, 9.9]], [[2.9, 9.7], [3.2, 9.9]], [[5.2, 9.7], [5.5, 9.9]]]],
  '!': [2, [[[1, 0], [0.8, 7]], [[0.7, 9.6], [0.9, 9.8]]]], '?': [5, [[[0, 2], [0.8, 0.5], [2.6, 0], [4.4, 0.8], [4.6, 2.6], [3, 4.6], [2.4, 6.8]], [[2.3, 9.6], [2.5, 9.8]]]], '-': [4, [[[0.4, 5.6], [3.6, 5.4]]]], "'": [1.4, [[[0.7, 0], [0.5, 2.4]]]], '+': [5, [[[0, 5.5], [5, 5.4]], [[2.5, 3], [2.5, 8]]]],
};
const BASE = { Ä: 'A', Ö: 'O', Å: 'A', É: 'E' };
const SPACE = 4.2, GAP = 2.1, LOW = 0.76;
const boxOf = (ch) => { const u = ch.toUpperCase(), b = BASE[u] || u, k = u === ch ? 1 : LOW; return ch === ' ' ? { w: SPACE, k: 1 } : MARKS[ch] ? { w: MARKS[ch][0], k: 1, s: MARKS[ch][1] } : FONT[b] ? { w: FONT[b].w * k, k, s: FONT[b].strokes, u } : { w: 0, k: 1 }; };
export const textWidth = (str, h) => { let n = 0; for (const ch of str) { const b = boxOf(ch); n += b.s ? b.w + GAP : b.w; } return Math.max(0, n - GAP) * h / 10; }; // the letter I has no width of its own, only the gap

export function pencil(seed = 'kynä') {
  const R = dice(seed), out = []; // [{ pts, w, a }]
  const add = (pts, { w = 1, a = 0.85 } = {}, shake = 1) => { // a slow tremble along the line
    const f = [R() * 6, R() * 6, 0.05 + R() * 0.05, 0.6 * shake]; let d = 0;
    out.push({ w, a, pts: pts.map(([x, y], i) => { if (i) d += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); return [x + Math.sin(d * f[2] + f[0]) * f[3], y + Math.sin(d * f[2] * 1.3 + f[1]) * f[3]]; }) }); return p;
  };
  const cut = (pts, step = 6) => { const q = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step)); for (let k = 1; k <= n; k++) q.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]); } return q; };
  const p = {
    R, strokes: out,
    path: (pts, o) => add(cut(pts), o),
    line(x0, y0, x1, y1, o) { const e = () => (R() - 0.5) * 2.4; return add(cut([[x0 + e(), y0 + e()], [(x0 + x1) / 2 + e(), (y0 + y1) / 2 + e()], [x1 + e(), y1 + e()]]), o); },
    curve(pts, o) { // through all the points, smooth
      const q = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] || c, n = Math.max(3, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5));
        for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, u = [0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t)); q.push(u); } }
      return add(q, o);
    },
    arc(cx, cy, rx, ry, a0, a1, o) { const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 5)); return add(Array.from({ length: n + 1 }, (_, k) => { const t = a0 + (a1 - a0) * k / n; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; }), o); },
    oval(cx, cy, rx, ry = rx, o) { const a = R() * 6; return p.arc(cx, cy, rx, ry, a, a + Math.PI * 2 + 0.25, o); },
    box(x, y, w, h, o) { p.line(x - 1, y, x + w + 1, y, o); p.line(x + w, y - 1, x + w, y + h + 1, o); p.line(x + w + 1, y + h, x - 1, y + h, o); return p.line(x, y + h + 1, x, y - 1, o); },
    hatch(x, y, w, h, { gap = 5, inside = () => true, back = false, ...o } = {}) { // slanted shading, only where inside(x, y) says so
      for (let s = -h; s < w; s += gap * (0.8 + R() * 0.4)) { let run = []; for (let t = 0; t <= h; t += 3) { const px = x + s + (back ? h - t : t) * 1, py = y + h - t; if (px >= x && px <= x + w && inside(px, py)) run.push([px, py]); else { if (run.length > 1) add(run, { w: 0.8, a: 0.4, ...o }); run = []; } } if (run.length > 1) add(run, { w: 0.8, a: 0.4, ...o }); }
      return p;
    },
    dot(x, y, r = 1.4, o) { return add(Array.from({ length: 9 }, (_, k) => [x + Math.cos(k * 1.7) * r * k / 9, y + Math.sin(k * 1.7) * r * k / 9]), { w: 1.4, a: 0.9, ...o }, 0.1); },
    scribble(x, y, w, h, o) { const n = Math.max(4, Math.round(w / 7)); return p.curve(Array.from({ length: n + 1 }, (_, k) => [x + w * k / n + (R() - 0.5) * 4, y + (k % 2 ? 0.1 : 0.9) * h + (R() - 0.5) * h * 0.3]), o); },
    text(str, x, y, h, { slant = 0.1, loose = 1, ...o } = {}) { // y = top of the capital letters, h = their height
      const k = h / 10; let cx = 0;
      for (const ch of str) {
        const b = boxOf(ch); if (!b.s) { cx += b.w; continue; }
        const rot = (R() - 0.5) * 0.07 * loose, sc = 1 + (R() - 0.5) * 0.09 * loose, dy = (R() - 0.5) * 0.5 * loose, foot = 10;
        const put = ([u, v]) => { const px = u * b.k * sc, py = foot - (foot - v) * b.k * sc; return [x + (cx + px + (foot - py) * slant - (py - 5) * rot) * k, y + (py + dy + px * rot) * k]; };
        for (const s of b.s) add(s.map(put), { w: Math.max(0.9, h / 17), a: 0.9, ...o }, Math.min(1, h / 40));
        const top = -2.1, mid = FONT[BASE[b.u] || '']?.w / 2; // the dots of Ä and Ö, the ring of Å
        if (b.u === 'Ä' || b.u === 'Ö') for (const d of [-1.5, 1.5]) add([[mid + d, top], [mid + d + 0.3, top + 0.4]].map(put), { w: Math.max(1.1, h / 13), a: 0.95, ...o }, 0.1);
        if (b.u === 'Å') add(Array.from({ length: 9 }, (_, i) => put([mid + Math.cos(i * 0.8) * 0.9, top - 0.3 + Math.sin(i * 0.8) * 0.9])), { w: 0.9, ...o }, 0.1);
        cx += b.w + GAP;
      }
      return p;
    },
    // the marks of the pencil as small grains: [x, y, size, darkness], stroke by stroke
    ink({ scale = 1, x = 0, y = 0 } = {}) {
      const tooth = grain(), Q = dice(`${seed}:hiili`), dabs = [], ends = [];
      for (const s of out) {
        const wide = Math.max(0.8, s.w * scale * 1.05), len = s.pts.reduce((n, q, i) => n + (i ? Math.hypot(q[0] - s.pts[i - 1][0], q[1] - s.pts[i - 1][1]) : 0), 0) * scale; let d = 0, next = 0;
        const breath = [Q() * 6, 0.02 + Q() * 0.02];
        for (let i = 1; i < s.pts.length || (i === 1 && s.pts.length === 1); i++) {
          const [ax, ay] = s.pts[i - 1], [bx, by] = s.pts[i] || s.pts[i - 1], l = Math.hypot(bx - ax, by - ay) * scale;
          while (next <= d + l) {
            const t = l ? (next - d) / l : 0, px = x + (ax + (bx - ax) * t) * scale, py = y + (ay + (by - ay) * t) * scale, press = Math.min(1, 0.55 + Math.min(next, len - next) / (4 * scale + 3)) * (0.86 + 0.14 * Math.sin(next * breath[1] + breath[0]));
            for (let k = 0, n = Math.ceil(wide * 1.7); k < n; k++) {
              const qx = px + (Q() - 0.5) * wide, qy = py + (Q() - 0.5) * wide, g = tooth[(Math.floor(qy) & 127) * G + (Math.floor(qx) & 127)], a = s.a * press * (g - 0.18) * 1.45;
              if (a > 0.04) dabs.push(qx, qy, 0.8 + Q() * 0.5, Math.min(1, a));
            }
            next += 0.7;
          }
          d += l;
        }
        ends.push(dabs.length / 4);
      }
      return { n: dabs.length / 4, ends, put(ctx, from, to, color) { ctx.fillStyle = color; for (let i = Math.floor(from) * 4, e = Math.min(this.n, Math.ceil(to)) * 4; i < e; i += 4) { ctx.globalAlpha = dabs[i + 3]; ctx.fillRect(dabs[i] - dabs[i + 2] / 2, dabs[i + 1] - dabs[i + 2] / 2, dabs[i + 2], dabs[i + 2]); } ctx.globalAlpha = 1; } };
    },
    draw(ctx, { scale = 1, x = 0, y = 0, color = '#2b2520' } = {}) { const i = p.ink({ scale, x, y }); i.put(ctx, 0, i.n, color); return p; },
  };
  return p;
}
