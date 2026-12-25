// The menu background in its own thread: bakes the wall, paints and draws straight to the canvas of the page.
// in: { canvas, tuning, seed, fine } once, then { run, king }, { fine }, { free }   out: { hi }, { ready }, { fade }
import { createPainter } from './menu-painter.js';
import { SURFACE_BY_ID, bakeWall } from '../surfaces/index.js';
import { setFine } from '../render/compositor.js';

const raf = self.requestAnimationFrame ? (f) => self.requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 16);
let painter = null, run = false, last = 0, going = false, told = false;

function frame(now) {
  if (!run) { going = false; return; }
  raf(frame);
  const dt = Math.min(0.05, Math.max(0, now - (last || now)) / 1000); last = now;
  painter.step(dt);
  if (painter.ready !== told) { told = painter.ready; self.postMessage({ ready: told }); }
}
self.onmessage = ({ data: d }) => {
  if (d.fine != null) setFine(d.fine);
  if (d.canvas) painter = createPainter({ g: d.canvas.getContext('2d'), tuning: d.tuning, seed: d.seed, look: true, bake: (w) => bakeWall(SURFACE_BY_ID[w.id], w.W, w.H, w.ppc, w.seed), fade: (on) => self.postMessage({ fade: on }) });
  if (d.king != null && painter) painter.king = d.king;
  if (d.run != null && painter) { run = d.run; if (run && !going) { going = true; last = 0; raf(frame); } }
  if (d.free && painter) { painter.free(); if (told) self.postMessage({ ready: told = false }); }
};
self.postMessage({ hi: 1 });
