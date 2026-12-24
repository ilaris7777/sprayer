// Saavutukset end to end: natural unlocks from painting, battle records and the jury,
// the public API, the unlock toast, the Saavutukset screen and the statistics page.
// Usage: node achievementstest.mjs [port|url] [outDir]
import { chromium } from 'playwright';
import fs from 'node:fs';
const arg = process.argv[2] || '8829';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/achv';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${msg}`); if (!c) fails++; };

await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.achievements, null, { timeout: 180000 });
await page.evaluate(() => { localStorage.removeItem('sprayer6500:achievements'); window.__app.achievements.resetAll(); });
await page.waitForTimeout(300);
const box = await page.locator('#view').boundingBox();
const W = (x) => box.x + box.width * x, H = (y) => box.y + box.height * y;
async function stroke(x0, y0, x1, y1, ms = 500) {
  await page.mouse.move(W(x0), H(y0)); await page.mouse.down();
  for (let i = 1; i <= 20; i++) { await page.mouse.move(W(x0 + (x1 - x0) * i / 20), H(y0 + (y1 - y0) * i / 20)); await page.waitForTimeout(ms / 20); }
  await page.mouse.up();
}
// paint ten strokes and one held dwell for a drip
await page.keyboard.down('KeyR'); await page.waitForTimeout(1300); await page.keyboard.up('KeyR');
for (let k = 0; k < 10; k++) await stroke(0.15, 0.2 + k * 0.05, 0.6, 0.22 + k * 0.05, 300);
await page.keyboard.press('Digit6');
await page.mouse.move(W(0.75), H(0.3)); await page.mouse.down(); await page.waitForTimeout(2600); await page.mouse.up();
await page.waitForTimeout(5000);
let st = await page.evaluate(() => { const a = window.__app.achievements; const S = a.stats(); return { longest: S.longest, strokes: S.strokes, ml: S.ml, walls: S.walls, drips: S.drips, dripsInt: S.dripsInt, shakeS: S.shakeS, got: a.IDS.filter(a.isUnlocked) }; });
console.log('stats', JSON.stringify(st));
ok(st.strokes >= 11, 'strokes counted');
ok(st.ml > 0, 'paint counted');
ok(st.got.includes('eka_seina'), 'eka_seina unlocked by painting');
ok(st.shakeS > 0.5, 'shaking counted');
ok(st.drips > 0 ? st.got.includes('eka_valuma') : true, 'drip achievement follows drips');
ok(await page.locator('.achToast').count() > 0, 'unlock toast shown');
await page.waitForTimeout(700);
await page.screenshot({ path: out + '/1-toast.png' });

// battle record written by battle.js -> battle achievements
await page.evaluate(() => {
  const h = [{ rival: 'nappi', res: 'win', me: 6.8, them: 5.1, at: Date.now() }, { rival: 'rosti', res: 'draw', me: 5, them: 5, at: Date.now() }];
  localStorage.setItem('sprayer6500:battles', JSON.stringify({ v: 1, data: h }));
});
await page.waitForTimeout(1200);
st = await page.evaluate(() => ['eka_battle', 'toy_kaatui', 'pattitilanne', 'vahva_piece'].map((id) => window.__app.achievements.isUnlocked(id)));
ok(st.every(Boolean), 'battle history unlocks eka_battle, toy_kaatui, pattitilanne, vahva_piece');

// jury verdict event
await page.evaluate(() => window.__app.emit({ verdict: { total: 8.3, refused: false } }));
await page.waitForTimeout(200);
st = await page.evaluate(() => [window.__app.achievements.isUnlocked('burner'), window.__app.achievements.stats().juryHist.length]);
ok(st[0] && st[1] === 1, 'jury verdict unlocks burner');

// public API used by other modules
st = await page.evaluate(() => { const a = window.__app.achievements; const r1 = a.unlock('jamikarpanen'), r2 = a.unlock('jamikarpanen'); a.progress('joka_paiva', 3); const p = a.progressOf('joka_paiva'); a.progress('joka_paiva', 7); return [r1, r2, p, a.isUnlocked('joka_paiva'), a.EXT_IDS.length]; });
ok(st[0] === true && st[1] === false && st[2] === 3 && st[3] === true && st[4] >= 5, 'unlock/progress API');
await page.waitForTimeout(400);
await page.screenshot({ path: out + '/2-toasts.png' });

// persistence
st = await page.evaluate(() => { window.__app.achievements.flush(); const o = JSON.parse(localStorage.getItem('sprayer6500:achievements')); return o && o.v === 1 && !!o.data.got.jamikarpanen; });
ok(st, 'saved to localStorage achievements');

// screen from the main menu
await page.waitForTimeout(6000);
await page.evaluate(() => window.__app.actions.showMenu());
await page.waitForTimeout(400);
const item = page.locator('#menu .throw.ext[data-go=saavutukset]');
ok(await item.count() === 1, 'menu entry present');
await item.click();
await page.waitForTimeout(900);
ok(await page.locator('#achv').isVisible(), 'Saavutukset screen open');
const cards = await page.locator('.achCard').count(), onCards = await page.locator('.achCard.on').count();
ok(cards >= 50 && onCards >= 8, `cards ${cards}, unlocked ${onCards}`);
await page.screenshot({ path: out + '/3-screen.png' });
await page.locator('.achTabs button[data-t=stats]').click();
await page.waitForTimeout(700);
ok(await page.locator('#achv canvas.achChart').count() >= 3, 'statistics charts drawn');
const c = page.locator('#achv canvas.achChart').first(); const cb = await c.boundingBox();
await page.mouse.move(cb.x + cb.width - 30, cb.y + cb.height / 2); await page.waitForTimeout(200);
ok(await page.locator('.achTip').isVisible(), 'chart tooltip on hover');
await page.screenshot({ path: out + '/4-stats.png' });
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
ok(!(await page.locator('#achv').isVisible()) && await page.locator('#menu').isVisible(), 'Escape returns to the menu');
ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(fails ? `FAILED ${fails}` : 'ALL OK', '·', out);
process.exit(fails ? 1 : 0);
