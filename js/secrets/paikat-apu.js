// Small helpers for the hidden places and people (paikat-*.js): counters, what a wall shows, clicks on the drawings of the map.
import { keepOf, registerSecret, find, SECRET_BY_ID } from './registry.js';
import { getCareer } from '../career/state.js';
import { met } from '../career/cond.js';
import { registerMissions } from '../career/missions.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { hexToRgb } from '../shared/color.js';

// counters of this file family: career.d.sx.pk = { siivous, yo, kanto, kahvi, majakka, kompassi }
export const own = (career) => (keepOf(career).pk ||= {});
export const bump = (career, key) => (own(career)[key] = (own(career)[key] || 0) + 1);

// a mission behind a secret: hidden until it is found, always optional, on the side lane
export const hidden = (secret, list) => registerMissions(list.map((m) => ({ optional: true, lane: 'sivu', ...m, show: m.show ? { secret, ...m.show } : { secret } })));
export const place = (id, s) => registerSecret({ id, kind: 'spot', tier: 2, on: 'result', ...s });
export const person = (id, s) => registerSecret({ id, kind: 'hahmo', tier: 2, on: 'result', ...s });

// ---------- what the wall shows ----------
const boxOf = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; };
// a line that touches a crack of the wall and goes on down to the floor; a wide sweep of fill is not one
export function crackToFloor(M, { near = 6, floor = 10, wide = 45 } = {}) {
  const G = M?.grid; if (!G?.hot) return false;
  const cracked = (x, y) => { const r = Math.round(near / G.cm), cx = Math.round(x / G.cm), cy = Math.round(y / G.cm); for (let v = Math.max(0, cy - r); v <= Math.min(G.gh - 1, cy + r); v++) for (let u = Math.max(0, cx - r); u <= Math.min(G.gw - 1, cx + r); u++) if (G.hot[v * G.gw + u] === 6) return true; return false; };
  for (const s of M.strokes || []) {
    if (!s.color || (s.pts?.length || 0) < 2) continue;
    const b = boxOf(s.pts); if (b.y1 < M.wall.h - floor || b.y1 - b.y0 < 12 || b.x1 - b.x0 > wide) continue;
    if (s.pts.some(([x, y]) => y < b.y1 - 8 && cracked(x, y))) return true;
  }
  return false;
}
// a small thing painted alone along the top edge, where nobody looks
export function alongTheTop(M, { band = 0.13, min = 15 } = {}) {
  const h = M.wall.h * band; let cm = 0, all = 0;
  for (const s of M.strokes || []) if (s.color && s.pts?.length > 1) { const b = boxOf(s.pts); if (b.y1 <= h) { for (let k = 1; k < s.pts.length; k++) cm += Math.hypot(s.pts[k][0] - s.pts[k - 1][0], s.pts[k][1] - s.pts[k - 1][1]); } else if (b.y0 <= h) all++; }
  return cm >= min && all <= 2; // a background that runs through the band is not a small thing up there
}
// 'sininen', 'harmaa', 'keltainen' … for a paint id
export function family(id) {
  const c = COLOR_BY_ID[id]; if (!c) return ''; const [r, g, b] = hexToRgb(c.hex), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo;
  if (hi < 60) return 'musta'; if (d < 26) return lo > 212 ? 'valkoinen' : 'harmaa';
  const t = (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return t < 16 || t >= 340 ? 'punainen' : t < 42 ? 'oranssi' : t < 72 ? 'keltainen' : t < 165 ? 'vihreä' : t < 262 ? 'sininen' : t < 300 ? 'violetti' : 'pinkki';
}
export const inOrder = (list, want) => { let k = -1; return want.every((w) => { k = list.indexOf(w, k + 1); return k >= 0; }); };

// ---------- the map ----------
// Some drawings on the map answer when they are touched n times in one sitting. The map gives no hint of it (map.js).
export function knock(map, prop, n, id, when = () => true) {
  let count = 0, last = 0;
  map?.hit?.(prop, () => {
    const c = getCareer(); if (!c || c.d.secrets[id] || !met(SECRET_BY_ID[id]?.when, c) || !when(c)) return false;
    const t = Date.now(); count = t - last < 60000 ? count + 1 : 1; last = t;
    if (count < n) return true;
    count = 0; return find(id, c, { prop });
  });
}
