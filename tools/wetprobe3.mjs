import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage();
page.on('console', (m) => console.log('C', m.text()));
await page.goto('http://127.0.0.1:8765/index.html?studio');
await page.waitForFunction(() => window.__app && window.__app.eng);
console.log(await page.evaluate(async () => {
  const { SURFACE_BY_ID, bakeWall } = await import('./js/surfaces/index.js');
  const { PaintEngine } = await import('./js/paint/engine.js');
  const { paintNow } = await import('./js/lessons/painter.js');
  const ppc = 4, W = 400 * ppc, H = 200 * ppc;
  const wall = bakeWall(SURFACE_BY_ID.underpass, W, H, ppc, 7);
  const eng = new PaintEngine(wall, { seed: 5 });
  const mk = (x, a, b, dip) => ({ can: 0, pts: [[x, a], [x, b]], speed: 38, pause: 0.3, dip });
  paintNow(eng, [mk(70, 35, 165, true), mk(85, 165, 35, false), mk(100, 35, 165, true)], [{ colorId: 'c126', capId: 'r18', line: 'matte' }]);
  const row = []; for (let x = 50; x < 120; x += 2) { const o = ((100 * ppc) * W + x * ppc) * 4; row.push(eng.rgba[o + 3]); }
  return row.join(' ');
}));
await browser.close();
