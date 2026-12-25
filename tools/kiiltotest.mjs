// "Hieno maali" in the game: the settings row switches the look, fresh paint is wet and dries, and when it is dry
// nothing on the wall is redrawn. Usage: node kiiltotest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const arg = process.argv[2] || '8901', out = process.argv[3] || '/tmp/kiiltotest'; mkdirSync(out, { recursive: true });
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [], bad = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const ok = (name, v, info = '') => { console.log(v ? 'ok  ' : 'FAIL', name, info); if (!v) bad.push(name); };
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer.comp, null, { timeout: 180000 });
await page.waitForTimeout(500);
// count composited pixels and the time they take
await page.evaluate(() => { const a = __app, e = a.eng; window.__px = { n: 0, ms: 0, calls: 0 }; const old = e.takeDirtyRects.bind(e); e.takeDirtyRects = () => { const r = old(); for (const q of r) __px.n += q.w * q.h; if (r.length) __px.calls++; return r; }; const cd = a.compositeDirty.bind(a); a.compositeDirty = (...q) => { const t = performance.now(), v = cd(...q); __px.ms += performance.now() - t; return v; }; });
const box = await page.locator('#view').boundingBox();
const X = (x) => box.x + box.width * x, Y = (y) => box.y + box.height * y;
const stroke = async (x0, y0, x1, y1, ms) => { await page.mouse.move(X(x0), Y(y0)); await page.mouse.down(); for (let i = 1; i <= 30; i++) { await page.mouse.move(X(x0 + (x1 - x0) * i / 30), Y(y0 + (y1 - y0) * i / 30)); await page.waitForTimeout(ms / 30); } await page.mouse.up(); };
const px = () => page.evaluate(async () => { const { compositeRegion } = await import('./js/render/compositor.js'); const e = __app.eng, b = new Uint8ClampedArray(e.W * e.H * 4); compositeRegion(e, b, 0, 0, e.W, e.H); let r = 0, g = 0, l = 0, n = 0; for (let i = 0; i < b.length; i += 4) if (e.rgba[i + 3] > 200) { r += b[i]; g += b[i + 1]; l += b[i + 2]; n++; } return { r: r / n, g: g / n, b: l / n, n, wet: e.drying ? e.drying.v.reduce((m, v) => Math.max(m, v), 0) : null }; });
async function drying(name) {
  await page.keyboard.press('KeyB'); await page.keyboard.press('Digit4');
  await stroke(0.25, 0.35, 0.6, 0.38, 1100);
  await page.waitForTimeout(120);
  const wet = await px(), rects = await page.evaluate(() => __app.dryingRects().length);
  await page.screenshot({ path: `${out}/${name}-1-wet.png` });
  ok(`${name}: fresh paint is wet`, rects > 0 && wet.wet > 0.2, JSON.stringify({ rects, wet: +wet.wet.toFixed(2), n: wet.n }));
  await page.evaluate(() => { __px.n = __px.ms = __px.calls = 0; });
  await page.waitForTimeout(1500);
  const c = await page.evaluate(() => ({ ...__px }));
  console.log(`     ${name}: 1,5 s of drying redrew ${(c.n / 1e6).toFixed(2)} Mpx in ${c.calls} frames, ${c.ms.toFixed(0)} ms in all`);
  ok(`${name}: tiles are redrawn while it dries`, c.n > 0);
  const t0 = Date.now();
  await page.waitForFunction(() => !__app.dryingRects().length && !(__app.eng.drying && __app.eng.drying.live.length), null, { timeout: 60000 });
  const secs = (Date.now() - t0) / 1000 + 1.6;
  await page.waitForTimeout(300); await page.evaluate(() => { __px.n = __px.ms = __px.calls = 0; }); await page.waitForTimeout(1500);
  const idle = await page.evaluate(() => __px.n), dry = await px();
  await page.screenshot({ path: `${out}/${name}-2-dry.png` });
  ok(`${name}: nothing is redrawn when all is dry`, idle === 0, `(dry after ${secs.toFixed(1)} s, wet mean ${wet.r.toFixed(1)},${wet.g.toFixed(1)},${wet.b.toFixed(1)} dry ${dry.r.toFixed(1)},${dry.g.toFixed(1)},${dry.b.toFixed(1)})`);
  // what is on the screen is the dry picture, on every tile
  const same = await page.evaluate(async () => {
    const { compositeRegion } = await import('./js/render/compositor.js'); const e = __app.eng, b = new Uint8ClampedArray(e.W * e.H * 4); compositeRegion(e, b, 0, 0, e.W, e.H);
    const c = document.createElement('canvas'); c.width = e.W; c.height = e.H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(__app.viewer.comp, 0, 0); const d = g.getImageData(0, 0, e.W, e.H).data;
    let m = 0, n = 0; for (let i = 0; i < b.length; i++) { const q = Math.abs(b[i] - d[i]); if (q > m) m = q; if (q > 3) n++; } return { max: m, over3: n };
  });
  ok(`${name}: the screen shows the dry picture`, same.over3 < 50, JSON.stringify(same));
}
await drying('cpu');
await page.evaluate(() => { __app.setSetting('gpu', 'on'); __app.gpu.apply(); }); await page.waitForTimeout(500);
ok('gpu path is on', await page.evaluate(() => __app.gpu.on));
await drying('gpu');
// the settings row
await page.evaluate(() => __app.actions.openSettings());
await page.waitForTimeout(400);
ok('settings: the row is there', await page.locator('#setFine').isVisible().catch(() => false));
const fit = await page.evaluate(() => { const d = document.getElementById('dlgSettings'); return { scroll: d.scrollHeight, client: d.clientHeight }; });
ok('settings: nothing is cut at 1366 x 768', fit.scroll <= fit.client + 1, JSON.stringify(fit));
await page.locator('#dlgSettings').screenshot({ path: `${out}/3-settings.png` }).catch(() => {});
await page.uncheck('#setFine'); await page.waitForTimeout(400);
const off = await page.evaluate(async () => { const { isFine } = await import('./js/render/compositor.js'); return { fine: isFine(), saved: __app.settings.fine, drying: !!__app.eng.drying }; });
ok('settings: off gives the original look', off.fine === false && off.saved === false && !off.drying, JSON.stringify(off));
await page.check('#setFine'); await page.waitForTimeout(400);
ok('settings: on again', await page.evaluate(async () => { const { isFine } = await import('./js/render/compositor.js'); return isFine() && __app.settings.fine === true && !!__app.eng.drying; }));
// quality matala: the light level, nothing dries
await page.evaluate(() => document.getElementById('dlgSettings').close());
const low = await page.evaluate(async () => { const { fineLevel } = await import('./js/render/compositor.js'); __app.setSetting('quality', 'matala'); await __app.actions.changeWall('brick', true, true, 7); await new Promise((r) => setTimeout(r, 500)); const l = { ppc: __app.eng.ppc ?? __app.eng.wall.ppc, level: fineLevel(__app.eng.wall.ppc), drying: !!__app.eng.drying }; __app.setSetting('quality', 'normaali'); return l; });
ok('quality matala uses the light level', low.ppc === 4 && low.level === 1 && !low.drying, JSON.stringify(low));
await page.reload(); await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer.comp, null, { timeout: 180000 });
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log(!bad.length && !errors.length ? 'PASS' : 'FAIL');
await browser.close();
process.exit(!bad.length && !errors.length ? 0 : 1);
