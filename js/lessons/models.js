// Lesson models for the page: painted in one worker, which goes home after a quiet while. Where workers are slow to
// start or missing, the page paints them itself, a phase at a time, on a wall baked elsewhere if possible.
import { paintModel, measureModel, regionWall } from './model.js';
import { wallAside } from '../surfaces/baker.js';
import { isFine } from '../render/compositor.js';

const START = 10000, REST = 30000; // ms
const breathe = () => new Promise((r) => setTimeout(r, 0));
let wk = null, dead = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined', reqN = 0, slow = 0, rest = 0;
const jobs = new Map();

function quit(why) { clearTimeout(slow); clearTimeout(rest); wk?.terminate(); wk = null; if (why) for (const j of [...jobs.values()]) j.reject(why); jobs.clear(); }
function hire() {
  let ok = false;
  wk = new Worker(new URL('./model-worker.js', import.meta.url), { type: 'module' });
  slow = setTimeout(() => { dead = true; quit(new Error('mallityöläinen ei vastaa')); }, START);
  wk.onerror = (e) => { e.preventDefault?.(); if (!ok) dead = true; quit(new Error('mallityöläinen ei käynnisty')); };
  wk.onmessage = ({ data: d }) => {
    ok = true; clearTimeout(slow);
    const j = jobs.get(d.req); if (!j) return;
    jobs.delete(d.req); if (d.error) j.reject(new Error(d.error)); else j.resolve(d);
    if (!jobs.size) rest = setTimeout(quit, REST);
  };
}
function ask(msg) {
  if (dead) return Promise.reject(new Error('ei työläisiä'));
  return new Promise((resolve, reject) => {
    clearTimeout(rest);
    const req = ++reqN; jobs.set(req, { resolve, reject });
    try { if (!wk) hire(); wk.postMessage({ ...msg, req, fine: isFine() }); } catch (e) { dead = true; jobs.delete(req); reject(e); }
  });
}

// plan: () => { B, Z, D } of planLesson, needed only on the page. Pictures after each phase (ImageBitmaps, or canvases from the page).
export const modelImages = (id, word, plan, ppc) => ask({ id, word, ppc }).then((d) => d.images, async () => { const p = plan(); return paintModel(p, ppc, await wallAside(regionWall(p.B, ppc)), breathe); });
export const modelWidths = (id, word, plan, phase, ppc) => ask({ id, word, ppc, phase }).then((d) => d.widths, async () => { const p = plan(), wall = await wallAside(regionWall(p.B, ppc)); await breathe(); return measureModel(p, phase, wall); });
