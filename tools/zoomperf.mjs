// View draw time at high zoom while painting. node zoomperf.mjs [port]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer);
await p.waitForTimeout(1500);
const out = {};
for (const z of [0.5, 2, 4, 8]) {
  out[z] = await p.evaluate(async (z) => {
    const app = window.__app, V = app.viewer, v = app.view;
    v.s = z; v.ox = -app.eng.W * z / 2 + V.cssW / 2; v.oy = -app.eng.H * z / 2 + V.cssH / 2;
    const ts = [];
    for (let i = 0; i < 40; i++) { app.eng.markDirty(1100, 500, 1300, 700); const t0 = performance.now(); V.draw(performance.now()); V.ctx.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); await new Promise((r) => requestAnimationFrame(r)); }
    ts.sort((a, b) => a - b); return +ts[20].toFixed(2);
  }, z);
}
console.log(JSON.stringify(out));
await b.close();
