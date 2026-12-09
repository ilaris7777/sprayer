// Plays the first phase of the roller lesson with the mouse and grades it.
import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://127.0.0.1:8765/index.html?studio');
await page.waitForFunction(() => window.__app && window.__app.eng);
await page.evaluate(() => window.__app.learn.start('p5-tela-pohja'));
await page.waitForFunction(() => window.__app.lesson);
await page.waitForTimeout(1500);
const info = await page.evaluate(() => { const a = window.__app; const r = a.lesson.p.B.region; return { tool: a.tool, v: a.view, ppc: a.eng.ppc, r }; });
console.log('tool', info.tool);
const box = await (await page.$('#view')).boundingBox();
const S = (xcm, ycm) => [box.x + info.v.ox + xcm * info.ppc * info.v.s, box.y + info.v.oy + ycm * info.ppc * info.v.s];
const r = info.r;
for (let x = r.x + 19; x < r.x + r.w - 10; x += 14) {
  await page.keyboard.press('KeyD');
  const [ax, ay] = S(x, r.y + 10.5), [bx, by] = S(x, r.y + r.h - 10.5);
  await page.mouse.move(ax, ay); await page.mouse.down();
  const n = 40; for (let j = 1; j <= n; j++) { await page.mouse.move(ax + (bx - ax) * j / n, ay + (by - ay) * j / n); await page.waitForTimeout(16); }
  await page.waitForTimeout(60); await page.mouse.up(); await page.waitForTimeout(80);
}
await page.keyboard.press('Enter');
await page.waitForTimeout(800);
await page.screenshot({ path: '/tmp/shots/wetlesson.png' });
const res = await page.evaluate(() => document.querySelector('#dlgResult[open]') ? document.querySelector('#dlgResult').innerText.slice(0, 400) : 'no dialog');
console.log(res.replace(/\n+/g, ' | '), errs);
await browser.close();
