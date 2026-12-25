import { SURFACE_BY_ID, bakeRows } from './index.js';

// Bakes one wall, or rows y0..y1 of it when several workers share a wall (js/surfaces/baker.js).
// in: { id, W, H, ppc, seed, req, y0?, y1? }   out: { req, wall } or { req, error }. The arrays move, they are not copied.
self.onmessage = (e) => {
  const { id, W, H, ppc, seed, req, y0 = 0, y1 = H } = e.data;
  try {
    const wall = bakeRows(SURFACE_BY_ID[id], W, H, ppc, seed, y0, y1);
    self.postMessage({ req, wall }, Object.values(wall).filter((v) => ArrayBuffer.isView(v)).map((v) => v.buffer));
  } catch (err) { self.postMessage({ req, error: String(err && err.message || err) }); }
};
if (self.name === 'seina') self.postMessage({ hi: 1 }); // baker.js waits for this
