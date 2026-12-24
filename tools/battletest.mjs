// Battle smoke test + AI writer calibration.
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8765/index.html?studio';
const who = (process.argv[3] || 'nappi').split(',');
const out = process.argv[4] || '/tmp/bt';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
for (const id of who) {
  await page.evaluate((id) => { const b = window.__app.battleUI; b._setRival(id); b._setLimit(10); return b.start(); }, id);
  await page.waitForFunction(() => window.__app.battle, null, { timeout: 180000 });
  const info = await page.evaluate(() => { const b = window.__app.battle; return `${b.w.name}: ${b.plan.style} est ${Math.round(b.plan.estS)} s rate ${b.plan.rate.toFixed(2)} scale ${b.plan.scale.toFixed(2)} strokes ${b.plan.strokes.length}`; });
  console.log(info);
  await page.waitForTimeout(+(process.env.WAIT || 9000));
  await page.screenshot({ path: `${out}/live-${id}.png` });
  // the player paints a simple throw-up-ish block on the left
  await page.evaluate(async () => {
    const a = window.__app; const { paintNow } = await import('./js/lessons/painter.js');
    const S = []; for (let y = 70; y < 120; y += 2.6) S.push({ can: 0, pts: [[40, y], [150, y]], dist: 20, speed: 38, cap: 'superfat' });
    S.push({ can: 1, pts: [[38, 68], [152, 68], [152, 122], [38, 122], [38, 68]], dist: 10, speed: 20, cap: 'nyfat' });
    paintNow(a.eng, S, [{ colorId: 'c110', capId: 'superfat', line: 'matte' }, { colorId: 'g0', capId: 'nyfat', line: 'matte' }], { settle: 100, log: a.slog });
  });
  const t0 = Date.now();
  await page.evaluate(() => window.__app.battleUI.finish(false));
  await page.waitForSelector('#dlgBattleRes[open]', { timeout: 1800000 });
  const r = await page.evaluate(() => document.querySelector('#brBody').innerText.split('\n').slice(0, 30).join(' | '));
  console.log(`  finish ${((Date.now() - t0) / 1000).toFixed(1)} s :: ${r.slice(0, 60)}`);
  await page.screenshot({ path: `${out}/res-${id}.png` });
  await page.evaluate(() => document.querySelector('#dlgBattleRes').close());
}
console.log('errors:', errors.slice(0, 10));
await browser.close();
