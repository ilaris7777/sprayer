import { chromium } from 'playwright';
const [url, id, ph] = [process.argv[2], process.argv[3], +(process.argv[4] || 0)];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('dialog', (d) => d.accept());
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng);
await page.evaluate((id) => window.__app.learn.start(id), id);
await page.waitForFunction((id) => window.__app.lesson && window.__app.lesson.les.id === id, id);
for (let k = 0; k < ph; k++) await page.evaluate(() => window.__app.learn._next());
for (const mode of (process.argv[5] || 'notilt').split(',')) {
  const r = await page.evaluate((mode) => {
    const c = window.__app.learn._cur(), P = c.p.B.phases[c.phase], m0 = P._m0 || (P._m0 = P.model);
    P.model = (...a) => m0(...a).map((s) => mode === 'notilt' ? { ...s, tilt: 0 } : mode === 'wrongdir' ? { ...s, tiltDir: (s.tiltDir ?? 0) + Math.PI } : { ...s, tilt: s.tilt ? 15 * Math.PI / 180 : 0 });
    window.__app.jumpHistory(0);
    const r = window.__app.learn._auto(); return r.score + ' ' + r.rows.map((x) => `${x.name} ${Math.round(x.s * 100)} (${x.msg})`).join(' | ');
  }, mode);
  console.log(mode, r);
}
await browser.close();
