// Draw time per frame inside a lesson (guides visible). node lessonperf.mjs [port] [lessonId]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765, id = process.argv[3] || 'p3-routa';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
p.on('dialog', (d) => d.accept());
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer);
await p.evaluate((id) => window.__app.learn.start(id), id);
await p.waitForTimeout(400);
if (await p.locator('#dlgConfirm[open]').count()) await p.locator('#dlgConfirm .accent').first().click().catch(() => {});
await p.waitForFunction((id) => window.__app.lesson && window.__app.lesson.les.id === id, id);
await p.waitForTimeout(800);
const r = await p.evaluate(async () => {
  const app = window.__app, V = app.viewer; app.demo = null; let rb = 0; const og = V.drawLessonGuides.bind(V); V.drawLessonGuides = (...a) => { rb++; return og(...a); }; window.__rb = () => rb;
  const out = {};
  for (const z of [1, 4]) {
    const v = app.view; if (z !== 1) { v.s *= z; }
    const ts = [];
    for (let i = 0; i < 30; i++) { app.eng.markDirty(1100, 500, 1160, 560); const t0 = performance.now(); V.draw(performance.now()); V.ctx.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); await new Promise((r) => requestAnimationFrame(r)); }
    ts.sort((a, b) => a - b); out[z] = +ts[15].toFixed(2);
  }
  return { rebuilds: rb, ...out, guides: !!app.lesson.guides, lines: app.lesson.view.lines.length, pts: app.lesson.view.lines.reduce((s, l) => s + l.polys.reduce((t, q) => t + q.length, 0), 0) };
});
console.log(JSON.stringify(r));
await b.close();
