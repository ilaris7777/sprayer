// The model of a lesson, painted without the screen: pictures after each phase and the line widths the grading aims at.
// Runs in a worker (model-worker.js); models.js does the asking and falls back to the page when workers are missing.
import { rasterize } from './shapes.js';
import { paintNow, StrokePlayer } from './painter.js';
import { classify, measureLines } from './grade.js';
import { PaintEngine } from '../paint/engine.js';
import { compositeRegion } from '../render/compositor.js';
import { cutWall } from './cutwall.js';

const PLAN_PPC = 3;

// shapes, zones and data of a lesson for a word: { B, Z, D }, in steps of some tens of milliseconds
function* planSteps(les, word) {
  const B = les.build({ word }); yield;
  const Z = {};
  for (const [k, sh] of Object.entries(B.shapes)) { Z[k] = rasterize(sh, B.region, PLAN_PPC); yield; }
  const D = {};
  for (const [k, v] of Object.entries(B.data || {})) { D[k] = typeof v === 'function' ? v(Z) : v; yield; }
  return { B, Z, D };
}
export function planLesson(les, word) { const g = planSteps(les, word); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export async function planSoftly(les, word) { const g = planSteps(les, word), rest = breather(); for (;;) { const r = g.next(); if (r.done) return r.value; await rest(); } }
// awaited inside a long loop on the page: lets frames and clicks through every now and then
export function breather(every = 24) { let t = performance.now(); return () => (performance.now() - t < every ? null : new Promise((r) => setTimeout(() => { t = performance.now(); r(); }, 0))); }
// paintNow (painter.js) in slices: the same paint, but the page stays awake. Nothing else may touch the engine meanwhile (app.hold).
export async function paintSoftly(eng, strokes, cans, opts = {}) {
  const P = new StrokePlayer(eng, strokes, cans, opts), dt = opts.dt || 1 / 240, rest = breather();
  let guard = 0, k = 0;
  while (P.step(dt) && guard++ < 2e6) { eng.now += dt; eng.stepDrips(dt); if (!(guard & 15)) await rest(); }
  for (; k < (opts.settle ?? 600); k++) { eng.now += dt; eng.stepDrips(dt); if (!(k & 15)) await rest(); }
}
export const phaseStrokes = (p, k) => p.B.phases[k].model(p.Z, p.D);

// the wall a model is painted on: just the lesson's own region
export const regionWall = (B, ppc) => ({ id: B.wall || 'buff', W: Math.round(B.region.w * ppc), H: Math.round(B.region.h * ppc), ppc, seed: (B.seed ?? 7) + 101 });

// bake(spec) gives a wall or a promise of one. A lesson about the wall itself (wallFor, packs/taitavat.js) gets its own
// pipe, lamp or ribs: the whole wall is baked and the lesson's region cut out of it.
export async function modelWall(B, ppc, bake) {
  const whole = () => bake({ id: B.wall, W: Math.round(400 * ppc), H: Math.round(200 * ppc), ppc, seed: B.seed ?? 7 });
  if (B.wallFor) return B.wallFor(ppc, await whole());
  if (B.wall === 'render' || B.wall === 'underpass') return cutWall(await whole(), B.region, ppc); // a facade or an underpass squeezed into the region would put a window or a lamp behind the letters
  return bake(regionWall(B, ppc));
}

function snap(eng) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(eng.W, eng.H) : Object.assign(document.createElement('canvas'), { width: eng.W, height: eng.H });
  const g = c.getContext('2d'), img = g.createImageData(eng.W, eng.H);
  compositeRegion(eng, img.data, 0, 0, eng.W, eng.H, { masks: false });
  g.putImageData(img, 0, 0);
  return c;
}
// one canvas per phase; pause() is awaited between phases, so a page can breathe
export async function paintModel(p, ppc, wall, pause) {
  const { B } = p, eng = new PaintEngine(wall, { seed: 5 }), off = { offX: -B.region.x, offY: -B.region.y, dt: 1 / 120 };
  if (B.prep) paintNow(eng, B.prep(p.Z, p.D), B.cans, { ...off, settle: 200 });
  const images = [];
  for (let k = 0; k < B.phases.length; k++) {
    await pause?.();
    paintNow(eng, phaseStrokes(p, k), B.cans, { ...off, settle: 300 });
    eng.now += 30;
    images.push(snap(eng));
  }
  return images;
}

// width targets: the model's own line widths at the player's resolution. { check id: cm }
export const widthChecks = (p, k) => p.B.phases[k].checks.filter((c) => c.type === 'width' && c.cal);
export function measureModel(p, k, wall) {
  const { B } = p, eng = new PaintEngine(wall, { seed: 5 });
  paintNow(eng, phaseStrokes(p, k), B.cans, { offX: -B.region.x, offY: -B.region.y });
  const Lr = { region: { x: 0, y: 0, w: B.region.w, h: B.region.h }, cans: B.cans };
  const C = classify(eng, Lr);
  const out = {};
  for (const ck of widthChecks(p, k)) {
    const guide = ck.guide.map((poly) => poly.map(([x, y]) => [x - B.region.x, y - B.region.y]));
    const r = measureLines(C, Lr, guide, ck.color, 1.5);
    out[ck.id] = r.n ? r.mean : 1;
  }
  return out;
}
