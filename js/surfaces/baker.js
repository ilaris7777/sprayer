import { SURFACE_BY_ID, bakeWall, padRows } from './index.js';

// Walls for the studio, baked off the main thread: the wall is cut into strips and a few workers make them side by
// side. The last walls are kept, so trying a lesson again, a rematch or the way back to an old wall is instant.

// ---- the walls worth keeping: a finished wall is never written to, paint lives in the engine ----
const KEEP = 3;
const GB = (typeof navigator !== 'undefined' && navigator.deviceMemory) || 4;
const LIMIT = GB >= 8 ? 420e6 : GB >= 4 ? 240e6 : 120e6; // bytes: three walls at Normaali (58 MB each), two at Korkea
const kept = new Map(); // key -> wall, the latest last
const sizeOf = (w) => Object.values(w).reduce((s, v) => s + (ArrayBuffer.isView(v) ? v.byteLength : 0), 0);
export const wallKey = (id, W, H, seed) => `${id}|${seed}|${W}x${H}`;

function keep(key, wall) {
  kept.delete(key); kept.set(key, wall);
  let sum = 0; for (const w of kept.values()) sum += sizeOf(w);
  for (const [k, w] of kept) { if (kept.size === 1 || (kept.size <= KEEP && sum <= LIMIT)) break; kept.delete(k); sum -= sizeOf(w); }
}
export const isKept = (s) => kept.has(wallKey(s.id, s.W, s.H, s.seed));
export const keptWalls = () => [...kept].map(([key, w]) => ({ key, mb: Math.round(sizeOf(w) / 1e6) }));

// ---- the crew: workers stay around for a while after the last job ----
const CORES = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
const STRIPS = CORES <= 2 ? 1 : Math.min(4, CORES - 1); // one core stays with the game
const MAX = STRIPS + 1; // one more for the quick look
const REST = 20000; // ms
const START = 10000; // ms: a worker says hi as soon as its code is loaded; without it the page bakes by itself
let crew = [], queue = [], reqN = 0, restT = 0, dead = typeof Worker === 'undefined';

function hire() {
  const m = { wk: new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'seina' }), job: null, ok: false };
  m.slow = setTimeout(() => { dead = true; fire(m, new Error('seinätyöläinen ei vastaa')); }, START);
  m.wk.onmessage = ({ data }) => {
    m.ok = true; clearTimeout(m.slow); if (data.hi) return;
    const job = m.job; m.job = null;
    if (job) { if (data.error) job.reject(new Error(data.error)); else job.resolve(data.wall); }
    pump();
  };
  // a worker that never starts (blocked by the page's rules, an old browser): the wall is baked on the page instead
  m.wk.onerror = (e) => { e.preventDefault?.(); if (!m.ok) dead = true; fire(m, new Error('seinätyöläinen ei käynnisty')); };
  crew.push(m); return m;
}
function fire(m, why) { clearTimeout(m.slow); m.wk.terminate(); crew = crew.filter((x) => x !== m); const job = m.job; m.job = null; if (job) job.reject(why); if (dead) { for (const j of queue.splice(0)) j.reject(why); } else pump(); }
function pump() {
  clearTimeout(restT);
  while (queue.length) {
    const m = crew.find((x) => !x.job) || (crew.length < MAX ? hire() : null);
    if (!m) return;
    m.job = queue.shift(); m.wk.postMessage(m.job.msg);
  }
  if (crew.length && crew.every((x) => !x.job)) restT = setTimeout(() => { for (const m of crew.splice(0)) { clearTimeout(m.slow); m.wk.terminate(); } }, REST);
}
// one job for one worker; tag: jobs of the same wall can be called off together
function send(msg, { tag = null, first = false } = {}) {
  if (dead) return Promise.reject(new Error('ei työläisiä'));
  return new Promise((resolve, reject) => {
    const job = { msg: { ...msg, req: ++reqN }, tag, resolve, reject };
    if (first) queue.unshift(job); else queue.push(job);
    try { pump(); } catch (e) { dead = true; queue = queue.filter((j) => j !== job); reject(e); }
  });
}
function callOff(tag) {
  queue = queue.filter((j) => j.tag !== tag);
  for (const m of crew.filter((x) => x.job && x.job.tag === tag)) { m.job = null; fire(m); }
}

// Strip borders. Every strip bakes `pad` extra rows at each cut, so the strips in the middle get fewer rows of their own.
export function stripCuts(H, n, pad) {
  const each = (H + pad * (2 * n - 2)) / n, out = [];
  for (let k = 0, y = 0; k < n; k++) { const y1 = k === n - 1 ? H : Math.min(H, Math.round(y + each - pad * (k ? 2 : 1))); out.push([y, y1]); y = y1; }
  return out.filter(([a, b]) => b > a);
}
// copy one strip into its place in the whole wall; the first strip also makes the empty wall
export function joinStrip(wall, part, W, H, y0) {
  const px = W * part.H;
  if (!wall) { wall = { ...part, H }; for (const [k, v] of Object.entries(part)) if (ArrayBuffer.isView(v)) wall[k] = new v.constructor(v.length / px * W * H); }
  for (const [k, v] of Object.entries(part)) if (ArrayBuffer.isView(v)) wall[k].set(v, v.length / px * W * y0);
  return wall;
}

// Bake the wall in strips; when the workers fail, on the page itself (one long pause, but the game goes on).
async function bakeSpec({ id, W, H, ppc, seed }, tag, wanted = () => true) {
  let wall = null;
  const cuts = stripCuts(H, W * H < 5e5 ? 1 : STRIPS, padRows(ppc));
  try { await Promise.all(cuts.map(([y0, y1]) => send({ id, W, H, ppc, seed, y0, y1 }, { tag }).then((p) => { wall = cuts.length === 1 ? p : joinStrip(wall, p, W, H, y0); }))); return wall; }
  catch { if (!wanted()) return null; }
  callOff(tag); await new Promise((r) => setTimeout(r, 0));
  return bakeWall(SURFACE_BY_ID[id], W, H, ppc, seed);
}

let running = null; // the studio wall being baked now: { key, promise, stop }

// The studio wall { id, W, H, ppc, seed }: from the shelf, or baked. Only the newest request is worth finishing:
// an older one that is still baking stops and gives null.
export function wallFor(spec) {
  const key = wallKey(spec.id, spec.W, spec.H, spec.seed), old = kept.get(key);
  if (running && running.key === key) return running.promise;
  if (running) running.stop();
  if (old) { keep(key, old); return Promise.resolve(old); }
  const job = running = { key }, wanted = () => running === job;
  job.promise = new Promise((resolve, reject) => {
    job.stop = () => { callOff(job); if (wanted()) running = null; resolve(null); };
    bakeSpec(spec, job, wanted).then((wall) => { if (!wanted()) return; running = null; keep(key, wall); resolve(wall); }, (e) => { if (wanted()) running = null; reject(e); });
  });
  return job.promise;
}

// Any other wall (menu background, lesson models, timelapse): from the shelf if it happens to be there, otherwise baked
// beside the studio's own work and not kept.
export function wallAside(spec) {
  const old = kept.get(wallKey(spec.id, spec.W, spec.H, spec.seed));
  return old ? Promise.resolve(old) : bakeSpec(spec, {});
}

// A small wall ahead of everything else, for a first look; null when there are no workers or another look was asked for.
export const quickWall = (id, W, H, ppc, seed) => { queue = queue.filter((j) => j.tag !== 'look' || j.resolve(null)); return send({ id, W, H, ppc, seed }, { first: true, tag: 'look' }).catch(() => null); };
