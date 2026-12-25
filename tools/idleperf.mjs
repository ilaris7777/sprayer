// Main-thread load when nothing happens, and frame times while painting. node idleperf.mjs [port] [parts]
// parts: comma list of studio,lesson,menu,hub,paint (default all). Prints one JSON line per part.
import { chromium } from 'playwright';
const port = process.argv[2] || 8765, parts = (process.argv[3] || 'studio,lesson,menu,hub,paint').split(',');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
const open = async (q) => {
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('dialog', (d) => d.accept());
  await p.goto(`http://127.0.0.1:${port}/index.html${q}`);
  await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer && window.__app.viewer.comp, null, { timeout: 180000 });
  const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
  await p.evaluate(() => { const V = window.__app.viewer, d = V.draw.bind(V); window.__c = { calls: 0 }; V.draw = (n) => { window.__c.calls++; return d(n); }; });
  return { p, cdp };
};
const M = async (cdp) => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
async function measure({ p, cdp }, label, secs = 4, act = null) {
  await p.evaluate(() => { const T = window.__T = []; let l = 0; window.__stop = 0; const f = (n) => { if (l) T.push(n - l); l = n; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); window.__w0 = window.__app.viewer.stats ? { ...window.__app.viewer.stats } : null; });
  const a = await M(cdp), t0 = Date.now(); if (act) await act(p, secs); else await p.waitForTimeout(secs * 1000); const c = await M(cdp), s = (Date.now() - t0) / 1000;
  const r = await p.evaluate(() => { window.__stop = 1; const T = window.__T.slice().sort((a, b) => a - b), st = window.__app.viewer.stats, w = window.__w0; return { n: T.length, med: +T[T.length >> 1].toFixed(1), p95: +T[(T.length * 0.95) | 0].toFixed(1), max: +T[T.length - 1].toFixed(0), wall: st ? st.wall - w.wall : null, over: st ? st.over - w.over : null }; });
  console.log(JSON.stringify({ part: label, fps: +(r.n / s).toFixed(1), busyPct: Math.round((c.TaskDuration - a.TaskDuration) / s * 100), scriptPct: +((c.ScriptDuration - a.ScriptDuration) / s * 100).toFixed(1), ...r }));
}
const load = async () => (await import('node:fs')).readFileSync('/proc/loadavg', 'utf8').slice(0, 5);
console.log('load', await load());
if (parts.some((x) => ['studio', 'lesson', 'paint'].includes(x))) {
  const S = await open('?studio'), { p } = S; await p.waitForTimeout(2500);
  if (parts.includes('studio')) await measure(S, 'studio, idle');
  if (parts.includes('paint')) {
    const box = await p.locator('#view').boundingBox();
    const stroke = async (p, secs) => { const cx = box.x + box.width / 2, cy = box.y + box.height / 2, t0 = Date.now(); await p.mouse.move(cx - 300, cy); await p.mouse.down(); let i = 0; while (Date.now() - t0 < secs * 1000) { i++; await p.mouse.move(cx + Math.sin(i / 14) * 320, cy + Math.sin(i / 5) * 120); await p.waitForTimeout(8); } await p.mouse.up(); };
    await p.evaluate(() => { const a = window.__app; a.setTool('spray'); a.setCap('superfat'); a.can.fill = 400; a.settings.realism = 'rento'; });
    await measure(S, 'superfat, fit', 4, stroke);
    await p.evaluate(() => { const a = window.__app; a.viewer.zoomTo(4, undefined, undefined, true); }); await p.waitForTimeout(500);
    await measure(S, 'superfat, 4x', 4, stroke);
    await p.evaluate(() => window.__app.viewer.fit());
  }
  if (parts.includes('lesson')) {
    await p.evaluate(() => { window.__app.learn.start('p3-routa'); }); await p.waitForTimeout(400);
    if (await p.locator('#dlgConfirm[open]').count()) await p.locator('#dlgConfirm .accent').first().click().catch(() => {});
    await p.waitForFunction(() => window.__app.lesson?.les.id === 'p3-routa', null, { timeout: 120000 }); await p.waitForTimeout(3000);
    await measure(S, 'lesson, idle');
  }
  await p.close();
}
if (parts.some((x) => ['menu', 'hub'].includes(x))) {
  const S = await open(''), { p } = S; await p.waitForFunction(() => window.__app.menuEng, null, { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(3000);
  if (parts.includes('menu')) await measure(S, 'main menu');
  if (parts.includes('hub')) {
    await p.evaluate(() => { const u = window.__app.ura; u.open(); u.debug.newCareer('TESTI'); }); await p.waitForTimeout(1500); for (let i = 0; i < 30 && await p.locator('.ura-scene[open]').count(); i++) { await p.locator('.ura-scene[open] .btn').last().click().catch(() => {}); await p.waitForTimeout(80); } await p.waitForTimeout(3000);
    if (!await p.evaluate(() => window.__app.ura.hub.visible)) console.log('hub not visible');
    await measure(S, 'career hub');
  }
}
console.log('load', await load());
await b.close();
