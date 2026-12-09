// Drives the studio: roller and brush with the mouse, dip, undo; screenshot.
import { chromium } from 'playwright';
const out = process.argv[2] || '/tmp/shots';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
await page.goto('http://127.0.0.1:8765/index.html?studio');
await page.waitForFunction(() => window.__app && window.__app.eng);
await page.evaluate(() => localStorage.removeItem('wet'));
const box = await (await page.$('#view')).boundingBox();
const drag = async (pts, ms = 12) => {
  await page.mouse.move(box.x + pts[0][0], box.y + pts[0][1]); await page.mouse.down();
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6);
    for (let j = 1; j <= n; j++) { await page.mouse.move(box.x + ax + (bx - ax) * j / n, box.y + ay + (by - ay) * j / n); await page.waitForTimeout(ms); }
  }
  await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(120);
};
await page.keyboard.press('KeyJ');
await page.click('#palette .sw[data-id="c126"]').catch(() => {});
for (let x = 120; x < 520; x += 55) await drag([[x, 80], [x, 460], [x + 4, 90]]);
await page.keyboard.press('KeyD');
await page.click('#palette .sw[data-id="c110"]').catch(() => {});
await page.keyboard.press('KeyE');
await drag([[600, 100], [600, 420]]); await drag([[600, 420], [800, 420]]);
await page.keyboard.press('KeyK');
await page.click('#palette .sw[data-id="g0"]').catch(() => {});
await drag([[140, 520], [330, 510], [420, 580], [330, 650], [140, 640], [140, 520]], 14);
const st = await page.evaluate(() => ({ tool: window.__app.tool, wet: window.__app.wet, hist: window.__app.history.undoStack.length }));
await page.mouse.move(box.x + 900, box.y + 300);
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/wetui.png` });
await page.keyboard.press('Control+KeyZ'); await page.waitForTimeout(200);
const after = await page.evaluate(() => window.__app.history.undoStack.length);
console.log(JSON.stringify(st), 'after undo', after, 'errors', errs);
await browser.close();
