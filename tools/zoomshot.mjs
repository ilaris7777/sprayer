import { chromium } from 'playwright';
const port = process.argv[2] || 8765, out = process.argv[3] || '/tmp/z.png';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer);
await p.waitForTimeout(1500);
await p.evaluate(async () => {
  const app = window.__app, V = app.viewer, v = app.view;
  const { paintNow } = await import('./js/lessons/painter.js');
  paintNow(app.eng, [{ can: 0, pts: [[180, 95], [220, 105]], dist: 12, speed: 15 }], [{ colorId: 'c110', capId: 'nyfat', line: 'matte', shake: 1 }], { settle: 300 });
  app.fullRedraw = true;
  v.s = 5.3; v.ox = -200 * 6 * 5.3 + 800; v.oy = -100 * 6 * 5.3 + 400;
});
await p.waitForTimeout(500);
await p.mouse.move(5, 5);
await p.locator('#view').screenshot({ path: out });
await b.close();
