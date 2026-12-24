// Headless smoke test: opens the studio, paints, uses masks, saves screenshots.
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8765/index.html?studio';
const out = process.argv[3] || '/tmp/shots';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
await page.waitForTimeout(400);
const box = await page.locator('#view').boundingBox();
const W = (x) => box.x + box.width * x, H = (y) => box.y + box.height * y;
async function stroke(pts, ms = 900) {
  await page.mouse.move(W(pts[0][0]), H(pts[0][1]));
  await page.mouse.down();
  const steps = 60;
  for (let i = 1; i <= steps; i++) {
    const u = i / steps * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k;
    const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
    await page.mouse.move(W(x0 + (x1 - x0) * f), H(y0 + (y1 - y0) * f));
    await page.waitForTimeout(ms / steps);
  }
  await page.mouse.up();
}
await page.keyboard.down('KeyR'); await page.waitForTimeout(1500); await page.keyboard.up('KeyR');
// tape line then spray across it
await page.keyboard.press('KeyT');
await page.mouse.move(W(0.15), H(0.6)); await page.mouse.down(); await page.mouse.move(W(0.5), H(0.6), { steps: 8 }); await page.mouse.up();
await page.keyboard.press('KeyB');
await page.keyboard.press('Digit4');
await stroke([[0.12, 0.45], [0.55, 0.5], [0.15, 0.55], [0.5, 0.68]], 2000);
await page.keyboard.press('Digit1');
await stroke([[0.6, 0.3], [0.7, 0.6], [0.8, 0.3], [0.88, 0.6]], 1200);
// slow stroke for drips
await page.keyboard.press('Digit6');
await stroke([[0.2, 0.25], [0.4, 0.25]], 4000);
await page.waitForTimeout(2500);
await page.screenshot({ path: out + '/1-painted.png' });
await page.keyboard.press('KeyP'); // peel selected tape
await page.waitForTimeout(600);
await page.screenshot({ path: out + '/2-peeled.png' });
// stencil
await page.keyboard.press('KeyV');
await page.mouse.click(W(0.75), H(0.75));
await page.keyboard.press('KeyB'); await page.keyboard.press('Digit9');
await stroke([[0.68, 0.68], [0.82, 0.7], [0.7, 0.8], [0.82, 0.83]], 1500);
await page.keyboard.press('KeyP');
await page.waitForTimeout(700);
// zoom in
await page.mouse.move(W(0.3), H(0.5));
await page.keyboard.down('Control'); await page.mouse.wheel(0, -500); await page.keyboard.up('Control');
await page.waitForTimeout(300);
await page.screenshot({ path: out + '/3-zoom.png' });
await page.keyboard.press('Control+0');
await page.keyboard.press('Control+z');
await page.waitForTimeout(300);
const info = await page.evaluate(() => ({ undo: __app.history.undoStack.length, redo: __app.history.redoStack.length, masks: __app.masks.length, fill: __app.cans.map(c => Math.round(c.fill)) }));
await page.click('[data-tab=hist]'); await page.waitForTimeout(1500);
await page.screenshot({ path: out + '/4-undo.png' });
await page.locator('.hitem').nth(3).click(); await page.waitForTimeout(500);
await page.screenshot({ path: out + '/5-jump.png' });
console.log(JSON.stringify(info));
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
await browser.close();
