// Aikakuvaus (timelapse) end to end: paint a few strokes (tape + spray), replay at 64×,
// export a short 720p WebM, pack the log like the gallery does and replay that too.
// Usage: node timelapsetest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
const arg = process.argv[2] || '8827';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/shots-aikakuvaus';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.timelapse, null, { timeout: 180000 });
await page.waitForTimeout(400);
const box = await page.locator('#view').boundingBox();
const X = (x) => box.x + box.width * x, Y = (y) => box.y + box.height * y;
async function stroke(pts, ms = 900) {
  await page.mouse.move(X(pts[0][0]), Y(pts[0][1])); await page.mouse.down();
  const steps = 40;
  for (let i = 1; i <= steps; i++) {
    const u = i / steps * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k;
    await page.mouse.move(X(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f), Y(pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f));
    await page.waitForTimeout(ms / steps);
  }
  await page.mouse.up();
}
await page.keyboard.down('KeyR'); await page.waitForTimeout(1000); await page.keyboard.up('KeyR');
await page.keyboard.press('KeyT');
await page.mouse.move(X(0.15), Y(0.6)); await page.mouse.down(); await page.mouse.move(X(0.5), Y(0.6), { steps: 8 }); await page.mouse.up();
await page.keyboard.press('KeyB'); await page.keyboard.press('Digit4');
await stroke([[0.12, 0.45], [0.5, 0.5], [0.15, 0.55], [0.48, 0.68]], 1600);
await page.keyboard.press('Digit1');
await stroke([[0.6, 0.3], [0.7, 0.6], [0.8, 0.3], [0.88, 0.6]], 1000);
await page.keyboard.press('Shift+KeyP'); // peel the tape
await page.keyboard.press('Digit6');
await stroke([[0.2, 0.25], [0.4, 0.25]], 1400);
await page.waitForTimeout(600);
const before = await page.evaluate(() => {
  const a = window.__app; let h = 0; const r = a.eng.rgba; for (let i = 0; i < r.length; i += 97) h = (h * 31 + r[i]) >>> 0;
  return { hash: h, hist: a.history.undoStack.length, n: a.slog.n, flowPts: a.slog.active.filter((s) => s.pts.some((p) => p.length >= 5)).length, mk: a.slog.active.map((s) => s.mk) };
});
console.log('log', JSON.stringify(before));
await page.screenshot({ path: out + '/0-live.png' });
// studio top bar button
await page.click('#tlBtn');
await page.waitForFunction(() => window.__app.timelapse.replay, null, { timeout: 20000 });
await page.click('.tlsp:has-text("64×")');
const t0 = Date.now();
await page.waitForFunction(() => window.__app.timelapse.replay.done, null, { timeout: 120000 });
const rp = await page.evaluate(() => { const r = window.__app.timelapse.replay; let a = 0; const d = r.eng.rgba; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) a++; return { total: +r.total.toFixed(2), strokes: r.tl.strokes.length, paintedPx: a }; });
console.log('replay 64x', JSON.stringify(rp), 'wall ms', Date.now() - t0);
await page.screenshot({ path: out + '/1-replay.png' });
// export a short WebM
await page.selectOption('.tl select', '720');
await page.click('.tl .btn.accent:has-text("Tallenna video")');
await page.waitForTimeout(1500);
await page.screenshot({ path: out + '/2-export.png' });
await page.waitForFunction(() => window.__app.lastTimelapseVideo, null, { timeout: 180000 });
const vid = await page.evaluate(async () => { const b = window.__app.lastTimelapseVideo; const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return { size: b.size, type: b.type, b64: btoa(s) }; });
writeFileSync(out + '/timelapse.webm', Buffer.from(vid.b64, 'base64')); delete vid.b64;
console.log('video', JSON.stringify(vid));
// gallery path: pack the log, replay from the packed copy
const g = await page.evaluate(async () => {
  const a = window.__app; const blob = await a.timelapsePack();
  a.timelapse.dialog.close();
  const ok = await a.timelapse.openWork({ id: 'test', title: 'Testi', tag: 'TESTI', wall: a.settings.wall, wallLabel: a.wall.label, created: Date.now(), tl: blob });
  a.timelapse.setSpeed(64);
  return { ok, packed: blob.size, type: blob.type };
});
await page.waitForFunction(() => window.__app.timelapse.replay?.done, null, { timeout: 120000 });
await page.screenshot({ path: out + '/3-gallery-replay.png' });
const after = await page.evaluate(() => {
  const a = window.__app; let h = 0; const r = a.eng.rgba; for (let i = 0; i < r.length; i += 97) h = (h * 31 + r[i]) >>> 0;
  a.timelapse.dialog.close();
  return { hash: h, hist: a.history.undoStack.length, n: a.slog.n, overlay: a.overlay };
});
console.log('gallery', JSON.stringify(g));
// real gallery flow: save the work, open it from the blackbook, press Aikakuvaus
await page.evaluate(() => window.__app.menu.openSave());
await page.click('#dlgSaveWork button[value=yes]');
let saved = false;
for (let k = 0; k < 120 && !saved; k++) { await page.waitForTimeout(500); saved = await page.evaluate(async () => { const { gallery } = await import('./js/data/gallery.js'); return (await gallery.list()).some((w) => w.tl); }); }
console.log('saved with log:', saved);
await page.evaluate(() => window.__app.menu.openGallery());
await page.waitForTimeout(800); await page.screenshot({ path: out + '/4a-gallery.png' });
await page.click('#gGrid .gcard');
await page.waitForSelector('#wkTl:not([hidden])', { timeout: 15000 });
await page.screenshot({ path: out + '/4-work.png' });
await page.click('#wkTl');
await page.waitForFunction(() => window.__app.timelapse.replay?.done, null, { timeout: 120000 });
const gal = await page.evaluate(() => { const a = window.__app; const r = a.timelapse.replay; a.timelapse.dialog.close(); document.getElementById('dlgWork').close(); return { strokes: r.tl.strokes.length }; });
console.log('blackbook replay', JSON.stringify(gal));

const untouched = after.hash === before.hash && after.hist === before.hist && after.n === before.n;
console.log('player wall untouched:', untouched, 'overlay after close:', after.overlay);
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
const pass = vid.size > 0 && rp.paintedPx > 1000 && g.ok && gal.strokes === before.n && untouched && !errors.length;
console.log(pass ? 'PASS' : 'FAIL');
await browser.close();
process.exit(pass ? 0 : 1);
