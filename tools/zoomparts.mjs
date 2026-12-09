import { chromium } from 'playwright';
const port = process.argv[2] || 8765;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer);
await p.waitForTimeout(1500);
await p.mouse.move(800, 450);
for (const z of [1, 8]) console.log(z, JSON.stringify(await p.evaluate(async (z) => {
  const app = window.__app, V = app.viewer, v = app.view;
  v.s = z; v.ox = -app.eng.W * z / 2 + V.cssW / 2; v.oy = -app.eng.H * z / 2 + V.cssH / 2;
  const names = ['drawLesson', 'drawBattle', 'drawMaskUI', 'drawPeels', 'drawHud', 'drawMini'], acc = {};
  for (const n of names) { const f = V[n].bind(V); acc[n] = 0; V[n] = (...a) => { const t = performance.now(); const r = f(...a); V.ctx.getImageData(0, 0, 1, 1); acc[n] += performance.now() - t; return r; }; }
  let tot = 0;
  for (let i = 0; i < 30; i++) { app.eng.markDirty(1100, 500, 1300, 700); const t0 = performance.now(); V.draw(performance.now()); V.ctx.getImageData(0, 0, 1, 1); tot += performance.now() - t0; await new Promise((r) => requestAnimationFrame(r)); }
  for (const n of names) acc[n] = +(acc[n] / 30).toFixed(2);
  return { tot: +(tot / 30).toFixed(2), ...acc, cursor: app.cursor };
}, z)));
await b.close();
