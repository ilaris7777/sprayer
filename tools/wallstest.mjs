// node wallstest.mjs [port] [outdir] [walls] [seed]
// Bakes each new wall in the real app (timing it against the brick wall), saves a bare and a
// painted export per wall, checks the hotspots, then screenshots the spot picker previews.
import { chromium } from 'playwright';
import fs from 'fs';
const port = process.argv[2] || 8825, out = process.argv[3] || '/tmp/wallstest';
const walls = (process.argv[4] || 'kaappi,ratapiha,yotiili').split(','), seed = +(process.argv[5] || 7);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
const png = async (name) => {
  const s = await p.evaluate(async () => {
    const app = window.__app; app.eng.markDirty(0, 0, app.eng.W - 1, app.eng.H - 1);
    const blob = await app.exportImage(), buf = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  });
  fs.writeFileSync(`${out}/${name}.png`, Buffer.from(s, 'base64'));
};
const report = [];
for (const w of ['brick', ...walls]) {
  const r = await p.evaluate(async ({ w, seed }) => {
    const app = window.__app, t = performance.now();
    await app.loadWall(w, seed);
    const ms = performance.now() - t, wall = app.eng.wall, hot = {};
    for (let i = 0; i < wall.hot.length; i += 7) if (wall.hot[i]) hot[wall.hot[i]] = (hot[wall.hot[i]] || 0) + 1;
    let s = 0; for (let i = 0; i < wall.lit.length; i += 97) s += wall.lit[i];
    return { w, ms: Math.round(ms), label: wall.label, hot, meanLit: Math.round(s / (wall.lit.length / 97)), glow: !!wall.glow, params: wall.params };
  }, { w, seed });
  report.push(r); console.log(JSON.stringify(r));
  if (w === 'brick') continue;
  await png(`${w}-bare`);
  // test strokes: a fill, an outline, close slow strokes that run, a dot that pools
  await p.evaluate(async () => {
    const app = window.__app;
    const { paintNow } = await import('./js/lessons/painter.js');
    const cans = [{ colorId: 'c110', capId: 'superfat', line: 'gloss', shake: 1 }, { colorId: 'g0', capId: 'nyfat', line: 'matte', shake: 1 }, { colorId: 'c126', capId: 'nyfat', line: 'gloss', shake: 1 }, { colorId: 'g7', capId: 'skinny', line: 'matte', shake: 1 }, { colorId: 'c102', capId: 'soft', line: 'matte', shake: 1 }];
    const S = [];
    for (let y = 60; y <= 110; y += 2.8) S.push({ can: 0, pts: [[60, y], [150, y]], dist: 20, speed: 38 });
    S.push({ can: 1, pts: [[58, 58], [152, 58], [152, 112], [58, 112], [58, 58]], dist: 12, speed: 20 });
    S.push({ can: 1, pts: [[180, 50], [240, 50]], dist: 8, speed: 30 }, { can: 1, pts: [[180, 62], [240, 62]], dist: 20, speed: 30 }, { can: 1, pts: [[180, 78], [240, 78]], dist: 35, speed: 30 });
    S.push({ can: 3, pts: [[180, 95], [240, 95]], dist: 6, speed: 30 }, { can: 4, pts: [[180, 110], [240, 110]], dist: 25, speed: 25 });
    S.push({ can: 2, pts: [[270, 55], [340, 55]], dist: 7, speed: 5 }, { can: 1, pts: [[270, 110], [330, 110]], dist: 6, speed: 4 });
    S.push({ can: 2, pts: [[300, 30], [300.3, 30]], dist: 5, speed: 0.1 });
    S.push({ can: 0, pts: [[30, 150], [370, 150]], dist: 15, speed: 30 }, { can: 3, pts: [[30, 165], [370, 165]], dist: 10, speed: 30 });
    paintNow(app.eng, S, cans, { wobble: 0.04, settle: 3000 });
  });
  const drips = await p.evaluate(() => window.__app.eng.dripCount);
  r.drips = drips; console.log(`${w} drips ${drips}`);
  await png(`${w}-paint`);
}
// spot picker: previews of every wall, including the new ones
await p.evaluate(() => window.__app.menu.openSpots());
await p.waitForTimeout(500);
// the previews bake one by one: wait until the last card's canvas has pixels
await p.waitForFunction(() => { const cv = [...document.querySelectorAll('#spGrid .spcard canvas')].pop(); return cv && cv.getContext('2d').getImageData(140, 70, 1, 1).data[3] > 0; }, null, { timeout: 120000 });
const last = p.locator('#spGrid .spcard').last();
await last.scrollIntoViewIfNeeded();
await p.waitForTimeout(300);
await p.screenshot({ path: `${out}/spots.png` });
for (const w of walls) {
  const k = await p.$$eval('#spGrid .spcard', (cs, w) => cs.findIndex((c) => c.querySelector('.pv').getAttribute('aria-label').includes(w)), (await p.evaluate(async (w) => (await import('./js/surfaces/index.js')).SURFACE_BY_ID[w].name, w)));
  if (k >= 0) await p.locator('#spGrid .spcard').nth(k).screenshot({ path: `${out}/spot-${w}.png` });
}
const names = await p.$$eval('#spGrid .spcard b', (bs) => bs.map((b) => b.textContent));
console.log('spot cards', names.length, names.slice(-3));
const brick = report[0].ms;
for (const r of report.slice(1)) console.log(`${r.w}: bake ${r.ms} ms (brick ${brick} ms, x${(r.ms / brick).toFixed(2)})`);
console.log('ERRORS:', errs.length ? errs : 'none');
await b.close();
