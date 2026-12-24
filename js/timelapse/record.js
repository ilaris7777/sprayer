// Timelapse data: a snapshot of the stroke log for the replay, and a compact,
// gzip-packed copy that is stored with gallery works.
import { SURFACE_BY_ID, bakeWall } from '../surfaces/index.js';
import { encodeLayer, decodeLayer } from '../tools/stencil-grid.js';
import { WALL_CM } from '../shared/settings.js';

const MAX_PTS = 400000; // about 10 MB packed worst case; longer sessions keep their first part

// The current studio wall as a replay timeline (shares the log arrays; read only).
export function fromApp(app) {
  const log = app.slog;
  return {
    strokes: log.active, mstates: log.mstates || [], final: JSON.parse(JSON.stringify(app.visibleMasks ? app.visibleMasks() : app.masks)),
    realism: app.settings.realism, wall: app.settings.wall, seed: app.settings.wallSeed, W: app.eng.W, H: app.eng.H, ppc: app.eng.ppc,
    tag: app.settings.writer || '', wallLabel: app.wall?.label || SURFACE_BY_ID[app.settings.wall]?.name || '', created: Date.now(),
  };
}

const META_SKIP = new Set(['pts', 'def', 'po', 'd0', 'drips', 'spit']);
// Serialise: points as delta-coded integers (0.01 cm, ms, 0.1 cm, 0.001 flow).
export function serialize(tl, stencils) {
  let budget = MAX_PTS;
  const strokes = [];
  for (const s of tl.strokes) {
    if (budget <= 0) break;
    const m = {};
    for (const k in s) if (!META_SKIP.has(k) && s[k] != null) m[k] = s[k];
    if (s.def) m.def = { stock: s.def.stock, strokes: s.def.strokes, wCm: s.def.wCm, hCm: s.def.hCm };
    const p = (s.pts || []).slice(0, budget); budget -= p.length;
    const q = new Array(p.length * 6);
    let px = 0, py = 0, pt = p.length ? p[0][2] : 0;
    m.t0 = Math.round(pt * 1000) / 1000;
    p.forEach((a, i) => {
      const x = Math.round(a[0] * 100), y = Math.round(a[1] * 100), t = Math.round((a[2] - pt) * 1000);
      q[i * 6] = x - px; q[i * 6 + 1] = y - py; q[i * 6 + 2] = t; q[i * 6 + 3] = Math.round((a[3] || 0) * 10);
      q[i * 6 + 4] = a[4] == null ? -1 : Math.round(a[4] * 1000); q[i * 6 + 5] = a[5] || 0;
      px = x; py = y; pt += t / 1000;
    });
    m.q = q;
    strokes.push(m);
  }
  // user stencils that the masks use (the presets are rebuilt from code)
  const sids = new Set();
  for (const list of [...(tl.mstates || []), tl.final || []]) for (const mk of list) if (mk.sid) sids.add(mk.sid);
  const st = [];
  for (const id of sids) { const s = stencils?.get(id); if (s && !s.preset) st.push({ id: s.id, name: s.name, wCm: s.wCm, hCm: s.hCm, layers: s.layers.map(encodeLayer) }); }
  const { wall, seed, W, H, ppc, tag, wallLabel, created, realism } = tl;
  return { v: 1, wall, seed, W, H, ppc, tag, wallLabel, created, realism, mstates: tl.mstates || [], final: tl.final || [], stencils: st, strokes };
}
export function deserialize(o) {
  const strokes = o.strokes.map(({ q, t0, ...m }) => {
    const pts = []; let x = 0, y = 0, t = t0 || 0;
    for (let i = 0; i < q.length; i += 6) {
      x += q[i]; y += q[i + 1]; t += q[i + 2] / 1000;
      const a = [x / 100, y / 100, t, q[i + 3] / 10];
      if (q[i + 4] >= 0) { a.push(q[i + 4] / 1000); if (q[i + 5]) a.push(q[i + 5]); }
      pts.push(a);
    }
    return { ...m, pts };
  });
  const stencils = (o.stencils || []).map((s) => ({ ...s, layers: s.layers.map(decodeLayer) }));
  return { ...o, strokes, stencilList: stencils };
}

// gzip when the browser can (all current desktop browsers); plain JSON otherwise
export async function pack(tl, stencils) {
  const json = JSON.stringify(serialize(tl, stencils));
  if (typeof CompressionStream === 'function') {
    try {
      const s = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
      return new Blob([await new Response(s).arrayBuffer()], { type: 'application/x-sprayer-timelapse+gzip' });
    } catch { /* fall through */ }
  }
  return new Blob([json], { type: 'application/json' });
}
export async function unpack(blob) {
  if (!blob) return null;
  let text;
  if (blob.type === 'application/json') text = await blob.text();
  else text = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return deserialize(JSON.parse(text));
}

// The wall a gallery work was painted on, baked off the main thread when possible.
export function bakeWallFor(tl) {
  const id = SURFACE_BY_ID[tl.wall] ? tl.wall : 'buff';
  const ppc = tl.ppc || (tl.W ? tl.W / WALL_CM.w : 6), W = tl.W || WALL_CM.w * ppc, H = tl.H || WALL_CM.h * ppc, seed = tl.seed ?? 7;
  return new Promise((resolve) => {
    let done = false;
    const fallback = () => { if (!done) { done = true; resolve(bakeWall(SURFACE_BY_ID[id], W, H, ppc, seed)); } };
    try {
      const wk = new Worker(new URL('../surfaces/worker.js', import.meta.url), { type: 'module' });
      wk.onmessage = (e) => { if (!done) { done = true; wk.terminate(); resolve(e.data.wall); } };
      wk.onerror = () => { wk.terminate(); fallback(); };
      wk.postMessage({ id, W, H, ppc, seed, req: 1 });
    } catch { setTimeout(fallback, 0); }
  });
}
