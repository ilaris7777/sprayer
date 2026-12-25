// Small measures of the stroke log that detect.js does not have: how far the hand stayed, what the line was made with, what ran on
// purpose. Pure functions, no DOM, tested in Node (tests/maalit.test.mjs). strokes: [{ kind, cap, color, pts: [[x cm, y cm, t s, dist cm]], d0, drips }]
import { COLOR_BY_ID } from '../data/palette.js';
import { strokeCm } from './detect.js';

const sprays = (strokes) => (strokes || []).filter((r) => r.kind === 'spray' && r.pts?.length);
// the engine's drips of one stroke: written when the next stroke begins, the last one from the running count
export const dripsOf = (r, i, all, count) => r.drips ?? (i === all.length - 1 && count != null ? Math.max(0, count - (r.d0 || 0)) : 0);
export const totalDrips = (strokes, count) => (strokes || []).reduce((a, r, i) => a + dripsOf(r, i, strokes, count), 0);
// drips that were meant: the can held still until the paint ran (the jury's own rule, without its ceiling)
export function plannedDrips(strokes, count) {
  return (strokes || []).reduce((a, r, i) => { const p = r.pts || []; return a + (r.kind === 'spray' && p.length && strokeCm(r) < 1.5 && p[p.length - 1][2] - p[0][2] > 0.3 && dripsOf(r, i, strokes, count) > 0 ? 1 : 0); }, 0);
}
// share of the sprayed line made from at least `cm` away, and the length it is a share of
export function farShare(strokes, cm = 40) {
  let far = 0, len = 0;
  for (const r of sprays(strokes)) for (let k = 1; k < r.pts.length; k++) { const a = r.pts[k - 1], b = r.pts[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]); len += d; if ((b[3] || 0) >= cm) far += d; }
  return { share: len ? far / len : 0, len };
}
// how much of the sprayed line is of each colour or each cap: { id: share }, and all = cm in total
export function lineShares(strokes, key = 'color') {
  const by = {}; let all = 0; for (const r of sprays(strokes)) { const L = strokeCm(r) + 0.5; by[r[key]] = (by[r[key]] || 0) + L; all += L; }
  for (const k of Object.keys(by)) by[k] /= all || 1;
  return { by, all };
}
// colour families in the order they were first used (greys and short tests are left out)
export function familyOrder(strokes, minCm = 25) {
  const by = new Map(), out = [], fam = (r) => { const f = COLOR_BY_ID[r.color]?.family; return f && f !== 'Harmaat' ? f : null; };
  for (const r of strokes || []) if (r.pts && fam(r)) by.set(fam(r), (by.get(fam(r)) || 0) + strokeCm(r));
  for (const r of strokes || []) { const f = r.pts && fam(r); if (f && !out.includes(f) && by.get(f) >= minCm) out.push(f); }
  return out;
}
