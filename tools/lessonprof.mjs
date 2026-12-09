// CPU profile while spraying inside a lesson region, big window with DPR 1.5. node lessonprof.mjs [port] [lesson]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765, id = process.argv[3] || 'p3-routa';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1.5 });
const p = await ctx.newPage();
p.on('dialog', (d) => d.accept());
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer);
await p.evaluate((id) => window.__app.learn.start(id), id);
await p.waitForTimeout(400);
if (await p.locator('#dlgConfirm[open]').count()) await p.locator('#dlgConfirm .accent').first().click().catch(() => {});
await p.waitForFunction((id) => window.__app.lesson && window.__app.lesson.les.id === id, id);
await p.evaluate(() => { window.__app.demo = null; });
await p.waitForTimeout(500);
const reg = await p.evaluate(() => { const a = window.__app, g = a.lesson.view.region, v = a.view, k = a.eng.ppc * v.s, r = document.querySelector('#view').getBoundingClientRect(); return { x: r.left + v.ox + g.x * k, y: r.top + v.oy + g.y * k, w: g.w * k, h: g.h * k }; });
const cdp = await ctx.newCDPSession(p);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
await p.evaluate(() => { window.__ft = []; let l = performance.now(); const f = (t) => { window.__ft.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
for (let k = 0; k < 4; k++) {
  const y = reg.y + reg.h * (0.3 + k * 0.12);
  await p.mouse.move(reg.x + reg.w * 0.2, y); await p.mouse.down();
  for (let i = 0; i < 40; i++) { await p.mouse.move(reg.x + reg.w * (0.2 + i * 0.015), y); await p.waitForTimeout(16); }
  await p.mouse.up();
}
const { profile } = await cdp.send('Profiler.stop');
const ft = await p.evaluate(() => { const f = window.__ft.slice(2).sort((a, b) => a - b); return { med: f[f.length >> 1], p95: f[Math.floor(f.length * 0.95)] }; });
const self = new Map(); const byId = new Map(profile.nodes.map((n) => [n.id, n]));
const dt = profile.timeDeltas; let tot = 0;
profile.samples.forEach((sid, i) => { const n = byId.get(sid); const key = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').slice(-2).join('/')}:${n.callFrame.lineNumber}`; self.set(key, (self.get(key) || 0) + dt[i]); tot += dt[i]; });
console.log('frames', JSON.stringify(ft));
[...self].sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log((v / tot * 100).toFixed(1) + '%', k));
await b.close();
