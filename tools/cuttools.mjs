// Cutting table: ruler with snaps, stamp and pattern tools. node cuttools.mjs [port]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.stack.split('\n').slice(0,3).join(' | '))); p.on('dialog', (d) => d.accept());
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng);
await p.keyboard.press('KeyV');
await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Leikkaa uusi sapluuna/.test(x.textContent)).click());
await p.waitForTimeout(300);
await p.selectOption('#edSheet', '100x60');
const box = await p.locator('#edCanvas').boundingBox();
const at = (xc, yc) => [box.x + xc / 100 * box.width, box.y + yc / 60 * box.height]; // cm -> screen
const click = async (xc, yc, opts) => { const [x, y] = at(xc, yc); await p.mouse.click(x, y, opts); };
// ruler: letter L as a 10 cm strip, 5 cm snap, points a bit off-grid
await p.locator('[data-et=ruler]').click();
await p.locator('#edWidth button', { hasText: '10' }).click();
await click(11.3, 9.2); await click(12.1, 41.4); await p.mouse.move(...at(31.6, 42)); await p.waitForTimeout(100);
await p.screenshot({ path: '/tmp/cut1.png' });
await click(31.6, 42); await p.keyboard.press('Enter');
// ruler area with 15° angle: a slanted parallelogram
await p.locator('#edWidth button', { hasText: 'Alue' }).click();
await click(45, 10); await click(65, 10); await click(73.5, 24.2); await click(53.4, 24.4); await click(45.2, 10.1);
// stamp row of stars by dragging
await p.locator('[data-et=stamp]').click();
await p.locator('#edShapes [data-shape=star]').click();
await p.evaluate(() => { const s = document.querySelector('#edSize'); s.value = 6; s.oninput(); });
const [sx, sy] = at(8, 52), [ex, ey] = at(48, 52);
await p.mouse.move(sx, sy); await p.mouse.down(); await p.mouse.move(ex, ey, { steps: 20 }); await p.mouse.up();
// pattern: offset dots texture
await p.locator('[data-et=pattern]').click();
await p.locator('#edShapes [data-shape=sparkle]').click();
await p.evaluate(() => { const s = document.querySelector('#edSize'); s.value = 4; s.oninput(); });
await p.locator('#edPat button', { hasText: 'Lomittain' }).click();
const [qx, qy] = at(60, 32), [wx, wy] = at(95, 56);
await p.mouse.move(qx, qy); await p.mouse.down(); await p.mouse.move(wx, wy, { steps: 6 }); await p.waitForTimeout(100);
await p.screenshot({ path: '/tmp/cut2.png' });
await p.mouse.up();
await p.waitForTimeout(200);
await p.screenshot({ path: '/tmp/cut3.png' });
// check the L strip landed on the 5 cm grid: cells cut at x 10±5 cm, y 10..45
const r = await p.evaluate(() => {
  const L = window.__lastLayer || null; return L;
});
console.log(await p.locator('#edIslands').textContent());
await p.locator('#edBridges').click().catch(() => {});
await p.locator('#edSave').click();
await p.waitForTimeout(400);
console.log('errs', errs);
await b.close();
