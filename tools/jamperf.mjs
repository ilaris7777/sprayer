// Jam frame-cost probe: node jamperf.mjs [port] [mode: jam4|jam2|battle|idle] [seconds]
import { chromium } from 'playwright';
const port = process.argv[2] || '8821', mode = process.argv[3] || 'jam4', secs = +(process.argv[4] || 10);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.jamUI, null, { timeout: 180000 });
await page.evaluate(async (mode) => {
  const a = window.__app;
  if (mode.startsWith('jam')) { const n = +mode.slice(3); const J = a.jamUI; J.cfg.n = n; J.cfg.lineup = ['halla', 'myrsky', 'utu', 'kiisu'].slice(0, n); await J.start({ limit: 10 }); const j = a.jam; for (const r of j.rivals) r.late = 0; }
  else if (mode === 'battle') { a.battleUI._setRival('myrsky'); await a.battleUI.start(); }
}, mode);
await page.waitForTimeout(5000);
const r = await page.evaluate(async (secs) => {
  const a = window.__app, v = a.viewer;
  let comp = 0, draw = 0, tick = 0, nT = 0;
  const cd = a.compositeDirty.bind(a); a.compositeDirty = (...x) => { const t = performance.now(); const r = cd(...x); comp += performance.now() - t; return r; };
  const dr = v.draw.bind(v); v.draw = (...x) => { const t = performance.now(); dr(...x); draw += performance.now() - t; };
  const tk = a.tick; a.tick = (...x) => { const t = performance.now(); tk(...x); tick += performance.now() - t; nT++; };
  const fr = []; let last = 0; const t0 = performance.now();
  await new Promise((res) => { const f = (t) => { if (last) fr.push(t - last); last = t; if (t - t0 < secs * 1000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
  fr.sort((x, y) => x - y); const n = fr.length;
  return { frames: n, fps: +(n / secs).toFixed(1), med: +fr[n >> 1].toFixed(1), p95: +fr[Math.floor(n * 0.95)].toFixed(1), compPerFrame: +(comp / n).toFixed(2), drawPerFrame: +(draw / n).toFixed(2), simPerFrame: +(tick / n).toFixed(2), W: a.eng.W };
}, secs);
console.log(mode, JSON.stringify(r));
await browser.close();
