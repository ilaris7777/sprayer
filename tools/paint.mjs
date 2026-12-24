// Realistic-speed painting test: zooms in, paints a fill, outline and highlights.
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8765/index.html?studio';
const out = process.argv[3] || '/tmp/shots';
const wall = process.argv[4] || 'buff';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
if (wall !== 'buff') {
  await page.selectOption('#wallSel', wall);
  await page.waitForTimeout(300);
  const dlg = page.locator('dialog[open] button.primary, dialog[open] [data-ok]');
  if (await dlg.count()) await dlg.first().click();
  await page.waitForFunction((w) => __app.eng && __app.wallId === w || true, wall);
  await page.waitForTimeout(2500);
}
const box = await page.locator('#view').boundingBox();
// zoom in on wall centre
await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
await page.keyboard.down('Control'); await page.mouse.wheel(0, -300); await page.keyboard.up('Control');
await page.waitForTimeout(300);
const V = await page.evaluate(() => ({ ox: __app.view.ox, oy: __app.view.oy, s: __app.view.s, ppc: __app.eng.ppc }));
const S = (cx, cy) => [box.x + V.ox + cx * V.ppc * V.s, box.y + V.oy + cy * V.ppc * V.s];
async function stroke(pts, speed = 40) {
  let [x, y] = S(...pts[0]);
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1], [c, d] = pts[i];
    const len = Math.hypot(c - a, d - b), n = Math.max(1, Math.ceil(len / speed / 0.016));
    for (let k = 1; k <= n; k++) { [x, y] = S(a + (c - a) * k / n, b + (d - b) * k / n); await page.mouse.move(x, y); await page.waitForTimeout(16); }
  }
  await page.mouse.up();
}
const cx = await page.evaluate(() => 0); // placeholder
await page.keyboard.down('KeyR'); await page.waitForTimeout(1200); await page.keyboard.up('KeyR');
// bubble letter fill: zigzag inside a 60x50 cm blob at x 100..160, y 60..110
await page.keyboard.press('Digit9'); // neon pink? use 8 pink
await page.keyboard.press('Digit8');
for (let i = 0; i < 4; i++) await page.keyboard.press('KeyE'); // towards fat caps
const fill = [];
for (let y = 62; y <= 108; y += 3) { fill.push([100 + (y % 6 ? 0 : 3), y], [160 - (y % 6 ? 3 : 0), y]); }
await stroke(fill, 45);
// fade with yellow at bottom
await page.keyboard.press('Digit5');
await stroke([[102, 100], [158, 100], [158, 106], [102, 106]], 35);
// outline black
await page.keyboard.press('Digit1');
for (let i = 0; i < 2; i++) await page.keyboard.press('KeyQ');
await stroke([[98, 60], [162, 60], [162, 110], [98, 110], [98, 60]], 30);
// white highlights skinny
await page.keyboard.press('Digit2');
for (let i = 0; i < 6; i++) await page.keyboard.press('KeyQ');
await stroke([[104, 66], [130, 66]], 25);
await stroke([[104, 66], [104, 85]], 25);
// slow close stroke for drip
await page.keyboard.press('Digit4');
for (let i = 0; i < 4; i++) await page.keyboard.press('KeyE');
await page.mouse.move(...S(175, 70));
for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(20); }
await stroke([[175, 70], [200, 70]], 8);
await page.waitForTimeout(3000);
const st = await page.evaluate(() => ({ undo: __app.history.undoStack.length, drips: __app.eng.drips.length }));
await page.screenshot({ path: `${out}/p-${wall}.png` });
console.log(JSON.stringify(st), 'ERRORS:', errors.join('\n') || 'none');
await browser.close();
