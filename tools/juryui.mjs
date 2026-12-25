// Real mouse: spray a small throw-up-ish shape, ask the jury, undo checks the log, save to gallery.
import { chromium } from 'playwright';
const out = process.argv[3] || '/tmp/shots'; // node juryui.mjs [port] [outdir]
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
await page.goto(`http://127.0.0.1:${/^\d+$/.test(process.argv[2] || '') ? process.argv[2] : 8765}/index.html?studio`);
await page.waitForFunction(() => window.__app && window.__app.eng);
const box = await (await page.$('#view')).boundingBox();
const drag = async (pts, ms = 14) => {
  await page.mouse.move(box.x + pts[0][0], box.y + pts[0][1]); await page.mouse.down();
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6);
    for (let j = 1; j <= n; j++) { await page.mouse.move(box.x + ax + (bx - ax) * j / n, box.y + ay + (by - ay) * j / n); await page.waitForTimeout(ms); }
  }
  await page.waitForTimeout(60); await page.mouse.up(); await page.waitForTimeout(150);
};
await page.keyboard.press('KeyB');
await page.click('#palette .sw[data-id="c106"]').catch(() => {});
for (let y = 300; y < 420; y += 14) await drag([[420, y], [640, y]]);
await page.click('#palette .sw[data-id="g0"]').catch(() => {});
await drag([[415, 295], [645, 295], [645, 425], [415, 425], [415, 295]], 18);
const n1 = await page.evaluate(() => window.__app.slog.n);
await page.click('#juryBtn');
await page.waitForTimeout(4600);
await page.screenshot({ path: `${out}/juryui.png` });
const shown = await page.evaluate(() => ({ q: window.__app.lastVerdict.v.q, crit: window.__app.lastVerdict.v.criteria.map((c) => c.score).join(' '), total: document.querySelector('.jtotal b')?.textContent, title: document.querySelector('.jtitle')?.textContent, cards: document.querySelectorAll('.jcard.on').length }));
await page.click('#jClose');
await page.keyboard.press('Control+KeyZ'); await page.waitForTimeout(200);
const n2 = await page.evaluate(() => window.__app.slog.n);
await page.keyboard.press('Control+KeyY'); await page.waitForTimeout(200);
const n3 = await page.evaluate(() => window.__app.slog.n);
console.log(JSON.stringify(shown), 'log', n1, n2, n3, 'errors', errs);
await browser.close();
