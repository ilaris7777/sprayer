// node wallshot.mjs outdir wall1,wall2  -> bare wall PNGs + a test painting on each
import { chromium } from 'playwright';
import fs from 'fs';
const out = process.argv[2], walls = process.argv[3].split(','), paint = process.argv[4] !== 'bare';
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${process.env.PORT || 8766}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng);
for (const w of walls) {
  const png = await p.evaluate(async ({ w, paint }) => {
    const app = window.__app;
    await app.loadWall(w, 7);
    if (paint) {
      const { paintNow } = await import('./js/lessons/painter.js');
      const cans = [{ colorId: 'c110', capId: 'superfat', line: 'gloss', shake: 1 }, { colorId: 'g0', capId: 'nyfat', line: 'matte', shake: 1 }, { colorId: 'c126', capId: 'nyfat', line: 'gloss', shake: 1 }, { colorId: 'g7', capId: 'skinny', line: 'matte', shake: 1 }, { colorId: 'c102', capId: 'soft', line: 'matte', shake: 1 }];
      const S = [];
      for (let y = 60; y <= 110; y += 2.8) S.push({ can: 0, pts: [[60, y], [150, y]], dist: 20, speed: 38 });
      S.push({ can: 1, pts: [[58, 58], [152, 58], [152, 112], [58, 112], [58, 58]], dist: 12, speed: 20 });
      S.push({ can: 1, pts: [[180, 50], [240, 50]], dist: 8, speed: 30 }, { can: 1, pts: [[180, 62], [240, 62]], dist: 20, speed: 30 }, { can: 1, pts: [[180, 78], [240, 78]], dist: 35, speed: 30 });
      S.push({ can: 3, pts: [[180, 95], [240, 95]], dist: 6, speed: 30 }, { can: 4, pts: [[180, 110], [240, 110]], dist: 25, speed: 25 });
      // slow, close strokes that run
      S.push({ can: 2, pts: [[270, 55], [340, 55]], dist: 7, speed: 5 }, { can: 1, pts: [[270, 110], [330, 110]], dist: 6, speed: 4 });
      S.push({ can: 2, pts: [[300, 30], [300.3, 30]], dist: 5, speed: 0.1 });
      paintNow(app.eng, S, cans, { wobble: 0.04, settle: 3000 });
    }
    app.eng.markDirty(0, 0, app.eng.W - 1, app.eng.H - 1);
    const blob = await app.exportImage();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, { w, paint });
  fs.writeFileSync(`${out}/${w}.png`, Buffer.from(png, 'base64'));
  console.log(w);
}
console.log('errs', errs);
await b.close();
