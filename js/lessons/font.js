// Skeleton letters for lessons and the style school: centre lines on a grid
// 10 units tall. Tokens: "x,y" point, "E cx,cy,rx,ry,a0,a1" elliptic arc
// (degrees, y down, a0 -> a1 in either direction). Strokes split by "|".
const DEF = {
  A: '0,10 3,0 6,10|1.1,6.5 4.9,6.5',
  B: '0,10 0,0 3.4,0 E3.4,2.5,2.5,2.5,-90,90 0,5|0,5 3.6,5 E3.6,7.5,2.6,2.5,-90,90 0,10',
  C: 'E3.3,5,3.3,5,-40,-320',
  D: '0,0 0,10 2.4,10 E2.4,5,3.6,5,90,-90 0,0',
  E: '6,0 0,0 0,10 6,10|0,5 4.6,5',
  F: '6,0 0,0 0,10|0,5 4.6,5',
  G: 'E3.3,5,3.3,5,-40,-360 3.6,5',
  H: '0,0 0,10|6,0 6,10|0,5 6,5',
  I: '0,0 0,10',
  J: '6,0 6,7 E3,7,3,3,0,180',
  K: '0,0 0,10|6,0 0,6.2|2,4.6 6,10',
  L: '0,0 0,10 5.6,10',
  M: '0,10 0,0 4,6.5 8,0 8,10',
  N: '0,10 0,0 6,10 6,0',
  O: 'E3.3,5,3.3,5,-90,270',
  P: '0,10 0,0 3.4,0 E3.4,2.8,2.6,2.8,-90,90 0,5.6',
  Q: 'E3.3,5,3.3,5,-90,270|4,7.2 6.8,10.4',
  R: '0,10 0,0 3.4,0 E3.4,2.8,2.6,2.8,-90,90 0,5.6|2.6,5.6 6,10',
  S: 'E3,2.6,2.8,2.6,-25,-270 E3,7.5,3,2.5,-90,155',
  T: '0,0 6,0|3,0 3,10',
  U: '0,0 0,7 E3,7,3,3,180,0 6,0',
  V: '0,0 3,10 6,0',
  W: '0,0 2,10 4,3.5 6,10 8,0',
  X: '0,0 6,10|6,0 0,10',
  Y: '0,0 3,5 6,0|3,5 3,10',
  Z: '0,0 6,0 0,10 6,10',
  0: 'E3,5,3,5,-90,270',
  1: '0.6,2 2.6,0 2.6,10',
  2: 'E3,3,3,3,-160,0 0,10 6,10',
  3: 'E3,2.6,2.8,2.6,-160,90 E3,7.4,3,2.6,-90,160',
  4: '4.6,10 4.6,0 0,7 6.4,7',
  5: '5.6,0 0.6,0 0.2,4.4 E3,7,3,3,-120,150',
  6: 'E3,7,3,3,-90,270|0,7 E6,7,6,7,180,250',
  7: '0,0 6,0 2,10',
  8: 'E3,2.5,2.5,2.5,-90,270|E3,7.5,3,2.5,-90,270',
  9: 'E3,3,3,3,-90,270|6,3 E0,3,6,7,0,70',
};
const MAP = { Ä: 'A', Å: 'A', Ö: 'O', Ü: 'U', É: 'E' };

function arc(cx, cy, rx, ry, a0, a1) {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 9)), out = [];
  for (let k = 0; k <= n; k++) { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  return out;
}
function parse(src) {
  return src.split('|').map((s) => {
    const pts = [];
    const toks = s.trim().split(/\s+(?=E|-?\d)/);
    for (const t of toks) {
      if (t.startsWith('E')) pts.push(...arc(...t.slice(1).split(',').map(Number)));
      else { const [x, y] = t.split(',').map(Number); pts.push([x, y]); }
    }
    return pts;
  });
}
export const FONT = Object.fromEntries(Object.entries(DEF).map(([k, v]) => {
  const strokes = parse(v);
  let x0 = Infinity, x1 = -Infinity;
  for (const s of strokes) for (const [x] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return [k, { strokes: strokes.map((s) => s.map(([x, y]) => [x - x0, y])), w: x1 - x0 }];
}));

// Upper-case, map Nordic letters, keep only letters the font knows.
export function cleanWord(word, max = 6) {
  return [...String(word || '').toUpperCase()].map((c) => MAP[c] || c).filter((c) => FONT[c]).join('').slice(0, max);
}

// Lays a word out in cm. Returns { letters: [{ch, strokes, x0, x1}], strokes, w, h }.
// gap: space between letters in grid units; slant: x shift per unit of height.
export function layoutWord(word, { x = 0, y = 0, h = 40, gap = 2, slant = 0, overlap = 0, sx = 1 } = {}) {
  const k = h / 10;
  let cx = 0;
  const letters = [];
  for (const ch of word) {
    const L = FONT[ch]; if (!L) continue;
    const strokes = L.strokes.map((s) => s.map(([u, v]) => [x + (cx + u * sx + (10 - v) * slant) * k, y + v * k]));
    letters.push({ ch, strokes, x0: x + cx * k, x1: x + (cx + L.w * sx) * k });
    cx += L.w * sx + gap - overlap;
  }
  const w = (cx - gap + overlap) * k + 10 * slant * k;
  return { letters, strokes: letters.flatMap((l) => l.strokes), w, h };
}

// Fit a word into a box (cm): picks the letter height so the word fits.
export function fitWord(word, box, opts = {}) {
  const trial = layoutWord(word, { ...opts, h: 10 });
  const h = Math.min(box.h, box.w / Math.max(0.1, trial.w / 10));
  const L = layoutWord(word, { ...opts, h });
  const dx = box.x + (box.w - L.w) / 2, dy = box.y + (box.h - h) / 2;
  return layoutWord(word, { ...opts, h, x: dx, y: dy });
}
