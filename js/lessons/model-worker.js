// Paints lesson models off the page (see models.js).
// in: { req, id, word, ppc, fine, phase? }   out: { hi } once, { req, images } or, with a phase, { req, widths }, or { req, error }
import { BY_ID } from './catalog.js';
import { planLesson, modelWall, paintModel, measureModel } from './model.js';
import { SURFACE_BY_ID, bakeWall } from '../surfaces/index.js';
import { setFine } from '../render/compositor.js';

let last = null; // the plan of the latest lesson: a phase is usually asked right after another
self.onmessage = async ({ data: d }) => {
  try {
    setFine(d.fine);
    const key = `${d.id}:${d.word}`;
    if (!last || last.key !== key) last = { key, p: planLesson(BY_ID[d.id], d.word) };
    const { p } = last, wall = await modelWall(p.B, d.ppc, (s) => bakeWall(SURFACE_BY_ID[s.id], s.W, s.H, s.ppc, s.seed));
    if (d.phase != null) return self.postMessage({ req: d.req, widths: measureModel(p, d.phase, wall) });
    const images = (await paintModel(p, d.ppc, wall)).map((c) => c.transferToImageBitmap());
    self.postMessage({ req: d.req, images }, images);
  } catch (e) { self.postMessage({ req: d.req, error: String(e && e.message || e) }); }
};
self.postMessage({ hi: 1 });
