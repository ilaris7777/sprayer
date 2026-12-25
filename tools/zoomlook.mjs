// How the wall looks at fit, 2x, 4x and 8x: a small painted sheet. node zoomlook.mjs [port] [outdir] [zooms] [wall] [path]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const port = process.argv[2] || 8765, out = process.argv[3] || '/tmp/zoomlook', zs = (process.argv[4] || 'fit,2,4,8').split(','), wall = process.argv[5] || 'buff', path = process.argv[6] || '';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1366, height: 768 } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.goto(`http://127.0.0.1:${port}/${path}index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer.comp, null, { timeout: 180000 }); await p.waitForTimeout(800);
await p.evaluate(async (wall) => {
  const a = window.__app; if (a.settings.wall !== wall) { await a.loadWall(wall, 7); a.viewer.setupWall(); }
  const { paintNow } = await import(new URL('./js/lessons/painter.js', location.href).href), S = [];
  const cans = [{ colorId: 'c110', capId: 'nyfat', line: 'matte', shake: 1 }, { colorId: 'g0', capId: 'skinny', line: 'gloss', shake: 1 }, { colorId: 'g7', capId: 'universal', line: 'matte', shake: 1 }];
  for (let y = 84; y < 112; y += 3) S.push({ can: 0, cap: 'nyfat', pts: [[150, y], [200, y]], dist: 14, speed: 40 });
  S.push({ can: 1, cap: 'skinny', pts: [[148, 82], [204, 82], [204, 114], [148, 114], [148, 82]], dist: 6, speed: 35 });
  S.push({ can: 2, cap: 'universal', pts: [[190, 90], [215, 104]], dist: 16, speed: 60 }); S.push({ can: 1, cap: 'nyfat', pts: [[212, 88], [212.3, 88]], dist: 5, speed: 0.5 });
  paintNow(a.eng, S, cans, { settle: 300 }); a.fullRedraw = true;
}, wall);
for (const z of zs) {
  await p.evaluate((z) => { const a = window.__app, V = a.viewer, v = a.view; if (z === 'fit') V.fit(); else { v.s = +z; v.ox = V.cssW / 2 - 203 * a.eng.ppc * v.s; v.oy = V.cssH / 2 - 92 * a.eng.ppc * v.s; } }, z);
  await p.waitForTimeout(900); await p.locator('#view').screenshot({ path: `${out}/zoom-${wall}-${z}.png` });
}
await b.close();
