// The unfinished wall as 128 px tiles: what changed is found by a checksum of the paint itself, so nothing has to
// follow the strokes while they are painted. No DOM: works in the page, in the worker and in Node.
export const TILE = 128;
export const BPP = 13; // paint 4, paint on masks 4, thickness 4, finish 1
export const tileCount = (eng) => Math.ceil(eng.W / TILE) * Math.ceil(eng.H / TILE);

const views = new WeakMap(); // eng → its paint as 32-bit words
function words(eng) {
  let v = views.get(eng); if (v && v.src === eng.rgba) return v;
  const u32 = (a) => new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2);
  views.set(eng, v = { src: eng.rgba, rgba: u32(eng.rgba), ov: u32(eng.ov), th: u32(eng.th) }); return v;
}
function box(eng, k) {
  const tw = Math.ceil(eng.W / TILE), x = (k % tw) * TILE, y = ((k / tw) | 0) * TILE;
  return { x, y, w: Math.min(TILE, eng.W - x), h: Math.min(TILE, eng.H - y) };
}
// 0 = no paint at all, otherwise a checksum that changes when the paint does
export function look(eng, k) {
  const { x, y, w, h } = box(eng, k), { rgba, ov, th } = words(eng), fin = eng.fin, W = eng.W;
  let a = 0x811c9dc5 | 0, any = 0;
  for (let r = y; r < y + h; r++) {
    const s = r * W + x, e = s + w;
    for (let i = s; i < e; i++) {
      const p = rgba[i], o = ov[i], t = th[i], f = fin[i]; if (!(p | o | t | f)) { a = Math.imul(a, 0x01000193) + 1 | 0; continue; }
      any = 1; a = Math.imul(a ^ p, 0x01000193); a = Math.imul(a ^ t, 0x01000193); a = Math.imul(a ^ o ^ (f << 7), 0x01000193);
    }
    a ^= a >>> 15;
  }
  return any ? (a >>> 0) || 1 : 0;
}
const parts = (eng, n) => { let at = 0; return [[eng.rgba, 4, 1], [eng.ov, 4, 1], [eng.th, 1, 4], [eng.fin, 1, 1]].map(([arr, per, size]) => { const p = { arr, per, at, size }; at += n * per * size; return p; }); };
export function copyTile(eng, k) {
  const { x, y, w, h } = box(eng, k), buf = new ArrayBuffer(w * h * BPP);
  for (const { arr, per, at } of parts(eng, w * h)) {
    const out = new arr.constructor(buf, at, w * h * per);
    for (let r = 0; r < h; r++) { const s = ((y + r) * eng.W + x) * per; out.set(arr.subarray(s, s + w * per), r * w * per); }
  }
  return buf;
}
export function pasteTile(eng, k, buf) {
  const { x, y, w, h } = box(eng, k); if (buf?.byteLength !== w * h * BPP) return false;
  for (const { arr, per, at } of parts(eng, w * h)) {
    const src = new arr.constructor(buf, at, w * h * per);
    for (let r = 0; r < h; r++) arr.set(src.subarray(r * w * per, (r + 1) * w * per), ((y + r) * eng.W + x) * per);
  }
  return true;
}

const through = (buf, stream) => new Response(new Blob([buf]).stream().pipeThrough(stream)).arrayBuffer();
export const canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
export const zip = (buf) => through(buf, new CompressionStream('deflate-raw'));
export const unzip = (buf) => through(buf, new DecompressionStream('deflate-raw'));

// One save of a wall inside a transaction. m: { id, meta, n: strokes kept, tiles: [{ k, b, z }] (b null = empty again), strokes: [{ k, v }] }
export function writeWall(s, m) {
  const T = s('tiles'), S = s('strokes');
  for (const t of m.tiles) { if (t.b) T.put({ z: !!t.z, b: t.b }, [m.id, t.k]); else T.delete([m.id, t.k]); }
  for (const x of m.strokes) S.put(x.v, [m.id, x.k]);
  S.delete(IDBKeyRange.bound([m.id, m.n], [m.id, []])); // undone and painted over
  s('walls').put(m.meta, m.id);
}
