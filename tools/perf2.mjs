// Composite cost per frame: painting on the right while runs flow on the left. node perf2.mjs [port]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng);
await p.waitForTimeout(1500);
const r = await p.evaluate(async () => {
  const app = window.__app, eng = app.eng, ppc = eng.ppc;
  const { PAINTS } = await import('./js/data/paints.js').catch(() => ({}));
  const paint = Object.values(PAINTS || {})[0] || { finish: 0, cover: 1, dotAlpha: 1, dryTau: 20, drip: 1 };
  const { CAPS } = await import('./js/data/caps.js');
  const cap = Object.values(CAPS).find((c) => c.id === 'nyfat') || Object.values(CAPS)[3];
  eng.setContext(paint, 'aito');
  const dt = 1 / 120, view = document.querySelector('#view');
  // make runs on the left: hold still a moment at several spots
  for (let s = 0; s < 6; s++) for (let i = 0; i < 90; i++) { eng.now += dt; eng.sprayTick({ x0: (30 + s * 8) * ppc, y0: 40 * ppc, x1: (30 + s * 8) * ppc, y1: 40 * ppc, dt, dist: 5, cap, flow: 1, rgb: [30, 90, 220], paint }); }
  const ctx = app.viewer.cctx, img = app.viewer.img; app.fullRedraw = true; app.compositeDirty(ctx, img);
  const runs = eng.drips.length;
  let t = 0, frames = 0, px = 0;
  for (let f = 0; f < 240; f++) {
    const x = (250 + (f % 120) * 0.8) * ppc, y = (60 + Math.floor(f / 120) * 20) * ppc;
    for (let k = 0; k < 2; k++) { eng.now += dt; eng.sprayTick({ x0: x, y0: y, x1: x + 0.4 * ppc, y1: y, dt, dist: 20, cap, flow: 1, rgb: [220, 40, 60], paint }); eng.stepDrips(dt); }
    const t0 = performance.now(); app.compositeDirty(ctx, img); t += performance.now() - t0; frames++;
  }
  return { runs, msPerFrame: t / frames, W: eng.W, H: eng.H };
});
console.log(JSON.stringify(r));
await b.close();
