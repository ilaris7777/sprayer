// End-to-end test of Luonnoskirja (blackbook feature): menu entry, drawing tools,
// tasks and rating, undo/redo, saving a sketch to the gallery, the gallery filter
// and viewer, and the sketch as a reference overlay on the wall.
// Usage: node blackbooktest.mjs <port or url> [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const arg = process.argv[2] || '8826';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html` : arg;
const out = process.argv[3] || '/tmp/shots-blackbook';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [], fails = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };

await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.blackbook, null, { timeout: 180000 });
await page.evaluate(() => __app.setSetting('writer', 'KOLO'));
await page.waitForTimeout(300);

// menu entry
await page.click('#menu [data-go=luonnoskirja]');
await page.waitForTimeout(600);
check(await page.isVisible('#bbook'), 'menu entry opens Luonnoskirja');
const live = await page.locator('#bbLive').boundingBox();
const mm = (x, y) => [live.x + x / 420 * live.width, live.y + y / 297 * live.height];
async function line(pts, steps = 14) {
  let [x, y] = mm(...pts[0]);
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i < pts.length; i++) { [x, y] = mm(...pts[i]); await page.mouse.move(x, y, { steps }); }
  await page.mouse.up();
}
const st = () => page.evaluate(() => __app.blackbook.book.state);
async function pick(id) {
  await page.click(`.bb-task[data-task=${id}]`);
  await page.waitForTimeout(150);
  if (await page.isVisible('#dlgConfirm')) await page.click('#cfYes');
  await page.waitForTimeout(250);
}

// task: tag 10 times. A quick zigzag "tag" in every row.
await pick('tagi10');
check((await st()).task === 'tagi10', 'task tagi10 chosen');
const zones = await page.evaluate(() => __app.blackbook.book.zones());
check(zones.length === 10, `tagi10 has 10 zones (${zones.length})`);
await page.keyboard.press('Digit2');
check((await st()).tool === 'fine', 'key 2 picks the fineliner');
const t0 = Date.now();
for (const z of zones) {
  const x0 = z.x + 10, y0 = z.y + 10, h = z.h - 18, pts = [];
  for (let i = 0; i <= 12; i++) pts.push([x0 + i * 11, y0 + (i % 2 ? h : 0) + (i % 3) * 2]);
  await line(pts, 4);
  await line([[x0, y0 + h * 0.5], [x0 + 130, y0 + h * 0.45]], 6);
}
const drawMs = Date.now() - t0;
let s = await st();
console.log('tagi10 grade', JSON.stringify(s.grade), `${s.strokes} strokes in ${drawMs} ms`);
check(s.grade.score >= 80 && s.grade.done === 10, `tagi10 rated well (${s.grade.score}, ${s.grade.done}/10)`);
await page.waitForTimeout(400);
await page.screenshot({ path: out + '/1-tagi10.png' });

// undo / redo
await page.keyboard.press('Control+z'); await page.keyboard.press('Control+z');
s = await st(); check(s.strokes === 18 && s.redo === 2, `undo twice (${s.strokes} strokes, ${s.redo} redo)`);
await page.keyboard.press('Control+Shift+z');
s = await st(); check(s.strokes === 19 && s.redo === 1, 'redo once');
const undoMs = await page.evaluate(async () => { const t = performance.now(); for (let i = 0; i < 10; i++) { document.querySelector('.bb-rail [aria-label=Kumoa]').click(); document.querySelector('.bb-rail [aria-label="Tee uudelleen"]').click(); } return (performance.now() - t) / 20; });
console.log(`undo/redo avg ${undoMs.toFixed(1)} ms`);

// throw-up with pencil skeleton, marker fill and thick outline
await pick('throwup');
s = await st(); check(s.task === 'throwup' && s.strokes === 0, 'new task starts a fresh spread');
const tz = (await page.evaluate(() => __app.blackbook.book.zones()))[0];
await page.keyboard.press('Digit1');
await line([[tz.x + 20, tz.y + tz.h - 20], [tz.x + 60, tz.y + 20], [tz.x + 100, tz.y + tz.h - 20]], 10);
await page.click('.bb-sw[aria-label=Pinkki]');
check((await st()).tool === 'marker' && (await st()).color === 'pinkki', 'swatch picks the colour marker');
await page.keyboard.press('BracketRight'); await page.keyboard.press('BracketRight');
for (let y = tz.y + 4; y < tz.y + tz.h - 2; y += 6) await line([[tz.x + 3, y], [tz.x + tz.w - 3, y + 2]], 8);
await page.keyboard.press('Digit3');
await line([[tz.x + 2, tz.y + 2], [tz.x + tz.w - 2, tz.y + 2], [tz.x + tz.w - 2, tz.y + tz.h - 2], [tz.x + 2, tz.y + tz.h - 2], [tz.x + 2, tz.y + 2]], 10);
await page.keyboard.press('KeyE');
await line([[tz.x + 40, tz.y + 40], [tz.x + 90, tz.y + 60]], 6);
s = await st();
console.log('throwup grade', JSON.stringify(s.grade));
check(s.grade.score >= 80, `throw-up rated (${s.grade.score})`);
await page.waitForTimeout(300);
await page.mouse.move(...mm(300, 60));
await page.screenshot({ path: out + '/2-throwup.png' });

// save to gallery, then to the wall
await page.click('#bbSave');
await page.waitForSelector('#dlgBbSave[open]');
await page.fill('#bbTitle', 'Testiluonnos');
await page.click('#bbSaveOk');
await page.waitForSelector('#bbToWall', { timeout: 10000 });
const saved = await page.evaluate(async () => { const { gallery } = await import('./js/data/gallery.js'); return (await gallery.list()).filter((w) => w.kind === 'luonnos').map((w) => ({ title: w.title, task: w.task, score: w.score, box: w.inkBox })); });
check(saved.length === 1 && saved[0].title === 'Testiluonnos' && saved[0].task === 'throwup', `saved as luonnos ${JSON.stringify(saved)}`);
await page.click('#bbToWall');
await page.waitForTimeout(900);
check(!(await page.isVisible('#bbook')), 'book closes for the wall');
check(await page.isVisible('#bbRef'), 'reference card shows on the stage');
let r = await page.evaluate(() => __app.blackbook.ref.ref);
check(r && r.on && r.wCm > 10, `reference on wall ${JSON.stringify(r)}`);
await page.fill('#bbRefAlpha', '60');
await page.dispatchEvent('#bbRefAlpha', 'input');
r = await page.evaluate(() => __app.blackbook.ref.ref);
check(Math.abs(r.alpha - 0.6) < 0.01, 'opacity slider');
await page.waitForTimeout(300);
await page.screenshot({ path: out + '/3-wall-ref.png' });
await page.click('.bbref-switch');
r = await page.evaluate(() => __app.blackbook.ref.ref);
check(r.on === false, 'toggle hides the reference');
await page.click('.bbref-switch');

// the reference must not end up in the painting
const exported = await page.evaluate(async () => { const b = await __app.exportImage(); return b && b.size > 0; });
check(exported, 'wall export still works');

// gallery: filter tab and the sketch viewer
await page.evaluate(() => __app.menu.openGallery());
await page.waitForTimeout(500);
await page.click('.bb-gfilter [data-kind=luonnos]');
await page.waitForTimeout(200);
const cards = await page.locator('#gGrid .gcard').count();
check(cards === 1, `gallery filter Luonnokset shows 1 card (${cards})`);
await page.click('.bb-gfilter [data-kind=teos]');
await page.waitForTimeout(150);
check(await page.locator('#gGrid .gcard').count() === 0, 'filter Teokset hides the sketch');
await page.click('.bb-gfilter [data-kind=luonnos]');
await page.click('#gGrid .gcard');
await page.waitForSelector('#dlgBbView[open]');
await page.waitForTimeout(300);
await page.screenshot({ path: out + '/4-viewer.png' });
await page.click('#bbViewWall');
await page.waitForTimeout(600);
check(!(await page.isVisible('#gallery')) && await page.isVisible('#bbRef'), 'viewer sends the sketch to the wall');

// Escape from the book returns to the menu
await page.evaluate(() => __app.blackbook.book.open());
await page.waitForTimeout(300);
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
await page.waitForSelector('#bbook', { state: 'hidden', timeout: 5000 }).catch(() => {}); // the book fades out, slowly on a loaded machine
const esc = { book: await page.isVisible('#bbook'), menu: await page.isVisible('#menu') };
if (esc.book || !esc.menu) console.log('state', JSON.stringify(await page.evaluate(() => ({ overlay: __app.overlay, busy: __app.isBusy?.(), focus: document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName, dialogs: [...document.querySelectorAll('dialog[open]')].map((d) => `${d.id} ${d.className}`) }))));
check(!esc.book && esc.menu, `Escape returns to the menu (book ${esc.book}, menu ${esc.menu})`);

console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
