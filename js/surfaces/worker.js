import { SURFACE_BY_ID, bakeWall } from './index.js';
self.onmessage = (e) => {
  const { id, W, H, ppc, seed, req } = e.data;
  const w = bakeWall(SURFACE_BY_ID[id], W, H, ppc, seed);
  self.postMessage({ req, wall: w }, [w.height.buffer, w.shade.buffer, w.spec.buffer, w.lit.buffer, w.grain.buffer, w.hot.buffer]);
};
