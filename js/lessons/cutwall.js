// A lesson's own region cut out of a whole baked wall (400 × 200 cm): the model picture then has the same pipe, window and
// joints behind it as the wall the player gets. ppc = pixels per cm.
export function cutWall(w, region, ppc) {
  const x0 = Math.round(region.x * ppc), y0 = Math.round(region.y * ppc), W = Math.round(region.w * ppc), H = Math.round(region.h * ppc), N = w.W * w.H, out = { ...w, W, H };
  for (const [k, a] of Object.entries(w)) {
    if (!ArrayBuffer.isView(a) || a.length % N) continue; // per-pixel layers: height, light, grain, hotspots
    const n = a.length / N, b = new a.constructor(W * H * n);
    for (let y = 0; y < H; y++) { const s = ((y0 + y) * w.W + x0) * n; b.set(a.subarray(s, s + W * n), y * W * n); }
    out[k] = b;
  }
  return out;
}
