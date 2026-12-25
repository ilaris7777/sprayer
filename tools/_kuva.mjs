import { chromium } from 'playwright';
const port = process.argv[2], out = process.argv[3];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [w, h] of [[1600, 900], [1366, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.waitForFunction(() => window.__app?.eng && window.__app.jamUI, null, { timeout: 180000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/menu-${w}.png` });
  await page.evaluate(() => { window.__app.stats.strokes = 3; window.__app.menu.openSpots(); });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${out}/spots-${w}.png` });
  await page.evaluate(() => { document.getElementById('spots').hidden = true; window.__app.ura.debug.newCareer('KIVI', 1); window.__app.ura.open(); });
  await page.waitForTimeout(900);
  await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); [...document.querySelectorAll('.ura-topbtns .btn')].find((b) => b.textContent === 'Tallennukset').click(); });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/slots-${w}.png` });
  await page.close();
}
await browser.close();
