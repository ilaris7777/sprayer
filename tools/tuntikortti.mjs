// The lesson card: every button must be in sight, readable and clickable on small and large screens, also when the text is long.
//   node tuntikortti.mjs [port] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const port = process.argv[2] || '8765', out = process.argv[3] || '/tmp/tuntikortti'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0; const check = (ok, msg) => { if (!ok) bad++; console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); };
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(`http://127.0.0.1:${port}/index.html?studio`); await page.waitForFunction(() => window.__app?.eng && window.__app.learn, null, { timeout: 120000 });
const look = () => page.evaluate(() => {
  const card = document.querySelector('#lessonCard'), R = card.getBoundingClientRect(), S = document.querySelector('#stage').getBoundingClientRect(), out = [];
  if (R.bottom > S.bottom + 1 || R.right > S.right) out.push('card leaves the stage');
  for (const b of card.querySelectorAll('.lfootr .btn, .lchead .btn')) { const r = b.getBoundingClientRect(); if (b.scrollWidth > b.clientWidth + 1) out.push(`text does not fit: ${b.textContent}`); if (r.bottom > R.bottom || r.right > R.right) out.push(`outside the card: ${b.textContent}`); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (t !== b) out.push(`covered: ${b.textContent}`); }
  const m = card.querySelector('.lcbody'); if (m && m.clientHeight < 90) out.push(`only ${m.clientHeight} px for the text`);
  return { out, names: [...card.querySelectorAll('.lfootr .btn')].map((b) => b.textContent) };
});
for (const [w, h] of [[1280, 720], [1366, 768], [1920, 1080]]) {
  await page.setViewportSize({ width: w, height: h });
  for (const id of ['p5-muraali', 's-raw', 't-pysty']) {
    await page.evaluate((id) => window.__app.learn.start(id), id); await page.waitForTimeout(300); if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click();
    await page.waitForFunction((id) => window.__app.lesson?.les.id === id, id, { timeout: 60000 }); await page.waitForTimeout(700);
    let r = await look(); check(!r.out.length && r.names.includes('Arvioi (Enter)') && r.names.includes('Lopeta'), `${w}×${h} ${id}: ${r.out.join('; ') || r.names.join(' | ')}`); await page.screenshot({ path: `${out}/${id}-${w}.png` });
    if (id !== 's-raw') continue;
    await page.locator('#lessonCard .lcbody .lmore summary').click(); await page.waitForTimeout(200); check(await page.locator('#lessonCard .lopts .btn').count() === 2, 'more: guide lines and the automatic model');
    await page.locator('#lessonCard .lfootr .btn', { hasText: 'Katso malli' }).click(); await page.waitForFunction(() => window.__app.demo, null, { timeout: 20000 }); await page.waitForTimeout(400); r = await look(); check(!r.out.length && r.names.includes('Pysäytä malli'), `the model paints: ${r.out.join('; ') || r.names.join(' | ')}`); await page.screenshot({ path: `${out}/malli-${w}.png` });
    await page.locator('#lessonCard .btn', { hasText: 'Pysäytä malli' }).click(); await page.waitForTimeout(400); r = await look(); check(!r.out.length, `after the model: ${r.out.join('; ') || r.names.join(' | ')}`);
    await page.locator('#lessonCard .lcmin').click(); await page.waitForTimeout(200); r = await look(); check(!r.out.length && !await page.locator('#lessonCard .lcbody').count(), `small card: ${r.out.join('; ') || r.names.join(' | ')}`); await page.locator('#lessonCard .lcmin').click();
  }
}
check(!errs.length, `no errors ${errs.slice(0, 3).join(' | ')}`); await browser.close(); process.exit(bad ? 1 : 0);
