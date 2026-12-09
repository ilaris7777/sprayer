import { chromium } from 'playwright';
const [url, id, ph, out] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5]];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('dialog', (d) => d.accept());
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng);
await page.evaluate((id) => window.__app.learn.start(id), id);
await page.waitForFunction((id) => window.__app.lesson && window.__app.lesson.les.id === id, id);
for (let k = 0; k <= ph; k++) { await page.evaluate(() => window.__app.learn._auto()); if (k < ph) await page.evaluate(() => window.__app.learn._next()); }
await page.evaluate(() => { window.__app.lesson.guides = false; window.__app.fullRedraw = true; });
await page.waitForTimeout(600);
await page.screenshot({ path: out, clip: { x: 400, y: 120, width: 900, height: 560 } });
await browser.close();
