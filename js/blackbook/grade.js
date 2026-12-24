// Simple blackbook rating, no AI: how much of each task zone has ink
// (on a 2 mm grid), how many strokes and how many different tools.
// occ: { w, h, mm, data } where data[i] = 1 when the 2 mm cell has ink.
export const CELL_MM = 2;

export function zoneCover(occ, z) {
  const k = 1 / occ.mm;
  const x0 = Math.max(0, Math.floor(z.x * k)), y0 = Math.max(0, Math.floor(z.y * k));
  const x1 = Math.min(occ.w, Math.ceil((z.x + z.w) * k)), y1 = Math.min(occ.h, Math.ceil((z.y + z.h) * k));
  let n = 0, on = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { n++; on += occ.data[y * occ.w + x]; }
  return n ? on / n : 0;
}

export function totalCover(occ) { let on = 0; for (let i = 0; i < occ.data.length; i++) on += occ.data[i]; return on / occ.data.length; }

// -> { score 0..100, stars 0..3, comp, zones: [{cov, ok}], done, strokes, tools, cover }
export function gradeSketch(occ, G, task, st) {
  const zones = G.zones.map((z) => { const cov = zoneCover(occ, z); return { cov, ok: cov >= z.min, f: Math.min(1, cov / z.min) }; });
  const comp = zones.length ? zones.reduce((a, z) => a + z.f, 0) / zones.length : 0;
  const strokeF = task.minStrokes ? Math.min(1, st.strokes / task.minStrokes) : 1;
  const toolF = task.minTools ? Math.min(1, st.tools / task.minTools) : 1;
  const score = task.free ? 0 : Math.round(100 * (0.7 * comp + 0.2 * strokeF + 0.1 * toolF));
  return { score, stars: starsOf(score), comp, zones, done: zones.filter((z) => z.ok).length, strokes: st.strokes, tools: st.tools, cover: totalCover(occ) };
}
export function starsOf(score) { return score >= 95 ? 3 : score >= 80 ? 2 : score >= 60 ? 1 : 0; }

// Occupancy from RGBA pixels of the ink downscaled to the 2 mm grid.
export function occFromAlpha(rgba, w, h, thr = 12) {
  const data = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) data[i] = rgba[i * 4 + 3] > thr ? 1 : 0;
  return { w, h, mm: CELL_MM, data };
}
