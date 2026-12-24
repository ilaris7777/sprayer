// Career showcase: screenshots of how the career plays, for Ilari. node urashow.mjs [port] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const port = process.argv[2] || '8765', out = process.argv[3] || '/tmp/urashow'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const wait = (ms) => page.waitForTimeout(ms);
let n = 0; const shot = async (name) => { n++; const p = `${out}/${String(n).padStart(2, '0')}-${name}.png`; await page.screenshot({ path: p }); console.log('shot', p); };
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log('STEP FAIL', name, e.message.split('\n')[0]); } };
const closeScenes = async (shotFirst) => { let first = true; for (let i = 0; i < 40 && await page.locator('.ura-scene[open]').count(); i++) { if (first && shotFirst) { await wait(700); await shot(shotFirst); } first = false; await page.locator('.ura-scene[open] .btn').last().click(); await wait(120); } };
const confirmIfAsked = async () => { await wait(400); if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click(); };
const ceremony = async (name) => { await wait(500); if (await page.locator('.urad-cer').count()) { await wait(900); if (name) await shot(name); await page.locator('.urad-cer .btn').click(); await wait(450); } };
const box = async () => page.locator('#view').boundingBox();
async function stroke(pts, ms) {
  const b = await box(); const W = (x) => b.x + b.width * x, H = (y) => b.y + b.height * y;
  await page.mouse.move(W(pts[0][0]), H(pts[0][1])); await page.mouse.down();
  const steps = 60;
  for (let i = 1; i <= steps; i++) { const u = i / steps * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; await page.mouse.move(W(x0 + (x1 - x0) * f), H(y0 + (y1 - y0) * f)); await wait(ms / steps); }
  await page.mouse.up(); await wait(150);
}

await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.ura, null, { timeout: 180000 });
await page.evaluate(() => { for (let s = 0; s < 3; s++) localStorage.removeItem('sprayer6500:career'); });
await wait(6000);
await step('menu', async () => shot('paavalikko'));
await step('open career', async () => {
  await page.locator('#menu .throw', { hasText: 'Urapolku' }).first().click(); await wait(1500);
  await shot('uusi-ura');
  const inp = page.locator('.ura-slots input').first(); await inp.fill('KIVI'); await wait(200);
  await page.locator('.ura-slots .btn.accent', { hasText: 'Aloita ura' }).first().click(); await wait(1500);
  await closeScenes('luvun-alku');
  await wait(1200); await shot('kaupungin-kartta');
});
await step('brief', async () => {
  await page.locator('.ura-mcard.st-open').first().click(); await wait(1200); await shot('keikan-ohje');
  // story missions run as scenes, then the result
  const b = page.locator('.ura-brief[open] .ura-brief-btns .btn.accent'); if (await b.count()) await b.click();
  await wait(900); await closeScenes('tarinakohtaus');
  if (await page.locator('.ura-result[open]').count()) { await wait(1200); await shot('keikan-tulos'); await page.locator('.ura-result .btn.accent').click(); await wait(500); }
  await ceremony();
});
await step('shop', async () => {
  await page.locator('.btn', { hasText: 'Kauppa' }).first().click(); await wait(1200); await shot('kauppa');
  await page.keyboard.press('Escape'); await wait(500);
  if (await page.locator('.ura-shop[open]').count()) await page.evaluate(() => document.querySelector('.ura-shop[open]')?.close());
});
await step('exam', async () => {
  await page.evaluate(() => window.__app.ura.open()); await wait(800);
  await page.evaluate(() => window.__app.ura.debug.start('c1-02')); await confirmIfAsked();
  await page.waitForFunction(() => window.__app.lesson, null, { timeout: 120000 }); await wait(2500);
  await shot('koe-opetusstudiossa');
  await page.evaluate(() => window.__app.ura.debug.examAuto());
  await page.waitForSelector('.ura-result[open]', { timeout: 240000 }); await wait(1500); await shot('kokeen-tulos');
  await page.locator('.ura-result .btn.accent').click(); await wait(600); await ceremony();
});
await step('jury piece', async () => {
  await page.evaluate(() => { const u = window.__app.ura; u.debug.complete('c1-03', 'c1-04'); u.open(); }); await wait(900);
  await page.evaluate(() => window.__app.ura.hub.openMission('c1-05'));
  await wait(1200);
  if (await page.locator('.ura-brief[open]').count()) { await shot('vyon-valinta'); await page.locator('.ura-brief[open] .ura-brief-btns .btn.accent').click(); }
  else await page.evaluate(() => window.__app.ura.debug.start('c1-05'));
  await confirmIfAsked();
  await page.waitForFunction(() => window.__app.career && window.__app.ura.runner.active, null, { timeout: 120000 }); await wait(1500);
  await shot('keikka-alkaa-omat-purkit');
  await page.keyboard.press('Digit3'); await page.keyboard.down('KeyR'); await wait(1500); await page.keyboard.up('KeyR');
  // a simple block fill with the fat cap, then a black outline
  for (let i = 0; i < 10; i++) await stroke([[0.3, 0.37 + i * 0.03], [0.66, 0.37 + i * 0.03]], 1300);
  await page.keyboard.press('Digit1'); await page.keyboard.down('KeyR'); await wait(1200); await page.keyboard.up('KeyR');
  await stroke([[0.29, 0.34], [0.67, 0.34], [0.67, 0.68], [0.29, 0.68], [0.29, 0.34]], 3200);
  await stroke([[0.48, 0.34], [0.48, 0.68]], 1200);
  await wait(1500); await shot('maalaus-kesken-keikan');
  await page.evaluate(() => window.__app.ura.runner.submit());
  await page.waitForSelector('#dlgJury[open]'); await wait(5200); await shot('tuomaristo');
  await page.locator('#jClose').click();
  await page.waitForSelector('.ura-result[open]', { timeout: 60000 }); await wait(1500); await shot('keikan-palkkio');
  await page.locator('.ura-result .btn.accent').click(); await wait(600); await ceremony('arvon-nousu');
});
await step('later chapter', async () => {
  await page.evaluate(() => {
    const u = window.__app.ura, c = u.career, M = u.missions.MISSION_BY_ID;
    const ids = Object.values(M).filter((m) => m.chapter <= 2).map((m) => m.id);
    u.debug.complete(...ids); u.debug.give(900, 1100); c.setChapter?.(3); c.save(); u.open();
  });
  await wait(1500); await closeScenes('luku-3-alkaa'); await ceremony(); await wait(800);
  await shot('kartta-luvussa-3');
  const jam = await page.evaluate(() => { const M = window.__app.ura.missions.MISSION_BY_ID; const m = Object.values(M).find((x) => x.type === 'jam' && x.chapter === 3); if (m) window.__app.ura.hub.openMission(m.id); return !!m; });
  if (jam) { await wait(1200); await shot('jam-keikan-ohje'); await page.keyboard.press('Escape'); await wait(400); await page.evaluate(() => document.querySelector('.ura-brief[open]')?.close()); }
});
await step('stats', async () => {
  await page.locator('#uradStatsBtn').click(); await wait(1200);
  await page.locator('.urad-stats .ura-tab[data-tab=kirjanpito]').click(); await wait(900); await shot('kirjanpito');
});
console.log('errors', errors.slice(0, 5));
await browser.close();
