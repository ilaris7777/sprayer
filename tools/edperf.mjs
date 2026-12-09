// Cutting table: time per pointermove on the biggest sheet with 2 layers. node edperf.mjs [port]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
p.on('dialog', (d) => d.accept());
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng);
await p.keyboard.press('KeyV');
await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Leikkaa uusi sapluuna/.test(x.textContent)).click());
await p.waitForTimeout(300);
const big = await p.evaluate(() => [...document.querySelectorAll('#edSheet option')].pop().value);
await p.selectOption('#edSheet', big);
await p.click('#edAddLayer');
await p.locator('[data-et=ruler]').click();
const box = await p.locator('#edCanvas').boundingBox();
const t = await p.evaluate(async ([x0, y0, w, h]) => {
  const cv = document.querySelector('#edCanvas'); const ts = [];
  for (let i = 0; i < 40; i++) { const t0 = performance.now(); cv.dispatchEvent(new PointerEvent('pointermove', { clientX: x0 + w * (0.2 + i / 80), clientY: y0 + h / 2, bubbles: true })); ts.push(performance.now() - t0); }
  return (ts.reduce((s, x) => s + x, 0) / ts.length).toFixed(2);
}, [box.x, box.y, box.width, box.height]);
console.log(JSON.stringify({ sheet: big, msPerMove: t, errs }));
await b.close();
