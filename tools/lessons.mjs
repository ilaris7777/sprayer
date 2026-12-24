// Runs every lesson's model as if it were the player and prints the grades.
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8765/index.html?studio';
const out = process.argv[3] || '/tmp/shots';
const only = process.argv[4] ? process.argv[4].split(',') : null;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('dialog', (d) => d.accept());
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
const ids = await page.evaluate(async () => (await import('./js/lessons/catalog.js')).ALL.map((l) => l.id));
for (const id of ids) {
  if (only && !only.includes(id)) continue;
  const t0 = Date.now();
  await page.evaluate((id) => window.__app.learn.start(id), id);
  // start may wait on a confirm dialog; accept it
  await page.waitForTimeout(300);
  const ok = await page.locator('#dlgConfirm[open]').count();
  if (ok) await page.locator('#dlgConfirm button[value=yes], #dlgConfirm .accent').first().click().catch(() => {});
  await page.waitForFunction((id) => window.__app.lesson && window.__app.lesson.les.id === id, id, { timeout: 180000 });
  await page.waitForTimeout(200);
  const res = [];
  for (;;) {
    const r = await page.evaluate(() => { const r = window.__app.learn._auto(); return { s: r.score, rows: r.rows.map((x) => `${x.name} ${Math.round(x.s * 100)} (${x.msg})`) }; });
    res.push(r);
    const more = await page.evaluate(() => window.__app.learn._next());
    if (!more) break;
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/L-${id}.png` });
  console.log(`${id}  [${res.map((r) => r.s).join(', ')}]  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  for (const [i, r] of res.entries()) if (r.s < 88) console.log(`   phase ${i + 1}: ${r.rows.join(' | ')}`);
}
console.log('errors:', errors.slice(0, 10));
await browser.close();
