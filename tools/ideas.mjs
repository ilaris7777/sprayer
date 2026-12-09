// node tools/ideas.mjs outdir id1,id2,...  -> outdir/<id>.png painted with the real engine
import { chromium } from 'playwright';
import fs from 'fs';
const out = process.argv[2], ids = process.argv[3].split(',');
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:8765/index.html?studio');
await p.waitForFunction(() => window.__app && window.__app.eng);
for (const id of ids) {
  const t0 = Date.now();
  const png = await p.evaluate(async (id) => {
    const app = window.__app;
    await app.loadWall('buff', 7);
    const { paintNow } = await import('./js/lessons/painter.js');
    const { IDEAS } = await import('./tools/ideas-build.js');
    const { cans, strokes } = IDEAS[id]();
    paintNow(app.eng, strokes, cans, { wobble: 0.04 });
    app.eng.markDirty(0, 0, app.eng.W - 1, app.eng.H - 1);
    const blob = await app.exportImage();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, id);
  fs.writeFileSync(`${out}/${id}.png`, Buffer.from(png, 'base64'));
  console.log(id, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
console.log('errs', errs);
await b.close();
