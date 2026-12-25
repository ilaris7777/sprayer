import { SURFACE_BY_ID, bakeWall } from './index.js';

// Bakes one wall for js/surfaces/baker.js.
// in: { id, W, H, ppc, seed, req }   out: { req, wall } or { req, error }. The arrays move, they are not copied.
self.onmessage = (e) => {
  const { id, W, H, ppc, seed, req } = e.data;
  try {
    const wall = bakeWall(SURFACE_BY_ID[id], W, H, ppc, seed);
    self.postMessage({ req, wall }, Object.values(wall).filter((v) => ArrayBuffer.isView(v)).map((v) => v.buffer));
  } catch (err) { self.postMessage({ req, error: String(err && err.message || err) }); }
};
if (self.name === 'seina') self.postMessage({ hi: 1 }); // baker.js waits for this
