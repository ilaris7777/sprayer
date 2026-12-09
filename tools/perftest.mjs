// Frame-time test: real mouse strokes while drips run elsewhere on the wall. node perftest.mjs [port]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng);
await p.waitForTimeout(1500);
await p.evaluate(() => {
  window.__ft = []; let last = performance.now();
  const f = (t) => { window.__ft.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  window.__ct = 0; const app = window.__app, orig = app.compositeDirty.bind(app);
  app.compositeDirty = (...a) => { const t0 = performance.now(); const r = orig(...a); window.__ct += performance.now() - t0; return r; };
});
const box = await p.locator('#view').boundingBox();
// slow heavy stroke on the left to start drips, then quick strokes on the right
const L = [box.x + box.width * 0.15, box.y + box.height * 0.3], R = [box.x + box.width * 0.85, box.y + box.height * 0.3];
await p.evaluate(() => { window.__app.setDist(5); }); await p.mouse.move(...L); await p.mouse.down();
for (let i = 0; i < 40; i++) { await p.mouse.move(L[0] + i * 4, L[1]); await p.waitForTimeout(60); }
await p.mouse.up();
console.log('after slow', await p.evaluate(() => { const a = window.__app; let n = 0; for (let i = 3; i < a.eng.rgba.length; i += 4) if (a.eng.rgba[i]) n++; return { drips: a.eng.drips.length, painted: n, tool: a.tool, dist: a.dist, canvases: [...document.querySelectorAll('canvas')].map(c => c.id + ':' + c.width) }; }));
await p.evaluate(() => { window.__ft.length = 0; window.__ct = 0; });
const t0 = Date.now();
await p.evaluate(() => { window.__app.setDist(20); });
for (let k = 0; k < 6; k++) {
  await p.mouse.move(R[0] - 150, R[1] + k * 25); await p.mouse.down();
  await p.mouse.move(R[0], R[1] + k * 25, { steps: 25 }); await p.mouse.up();
}
const wall = (Date.now() - t0) / 1000;
const r = await p.evaluate(() => { const f = window.__ft.slice().sort((a, b) => a - b); return { n: f.length, med: f[f.length >> 1], p95: f[Math.floor(f.length * 0.95)], comp: window.__ct, drips: window.__app.eng.drips.length }; });
console.log(JSON.stringify({ ...r, wallS: wall, compPerSec: r.comp / wall }), errs);
await b.close();
