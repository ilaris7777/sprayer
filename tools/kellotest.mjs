// The living city in the real game: calendar strip, newspaper, rivals on the brief, both notebook tabs, result lines, the comeback card.
//   node kellotest.mjs <port> [outdir] [--view 1366x768] [--only strip,paper,...]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const [vw, vh] = opt('view', '1366x768').split('x').map(Number), [port = '8916', out = '/tmp/kello-kuvat'] = args; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
const errors = []; page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
await page.waitForFunction(() => window.__app?.ura && window.__app.eng && window.__app.jamUI, null, { timeout: 180000 });
await page.evaluate(() => { localStorage.removeItem('sprayer6500:career'); const u = window.__app.ura; u.debug.newCareer('KIVI', 0); const c = u.career; c.d.crew = 'yovuoro'; u.debug.give(300, 1200); c.setChapter(3); for (const d of ['ratavarsi', 'satama']) c.unlock('districts', d); c.d.seen.ch3 = 1; c.save(); u.open(); });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/hub-${vw}.png` });
console.log(errors.slice(0, 5).join('\n') || 'no errors');
await browser.close();
