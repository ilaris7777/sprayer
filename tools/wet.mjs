// Renders roller and brush test strokes on a few walls to PNG files.
import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
const out = process.argv[2] || '/tmp/shots';
const walls = (process.argv[3] || 'underpass,brick,shutter').split(',');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
await page.goto('http://127.0.0.1:8765/index.html?studio');
await page.waitForFunction(() => window.__app && window.__app.eng);
for (const w of walls) {
  const url = await page.evaluate(async (wid) => {
    const { SURFACE_BY_ID, bakeWall } = await import('./js/surfaces/index.js');
    const { PaintEngine } = await import('./js/paint/engine.js');
    const { wetBegin, wetSeg } = await import('./js/paint/wet.js');
    const { WET_BY_ID } = await import('./js/data/wettools.js');
    const { compositeRegion } = await import('./js/render/compositor.js');
    const ppc = 6, W = 200 * ppc, H = 120 * ppc;
    const wall = bakeWall(SURFACE_BY_ID[wid], W, H, ppc, 3);
    const eng = new PaintEngine(wall, { seed: 5 });
    const run = (tid, rgb, pts, speed, load = 1, dtt = 1 / 120) => {
      const st = { tool: WET_BY_ID[tid], rgb, load };
      wetBegin(eng, st);
      for (let k = 1; k < pts.length; k++) {
        const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
        const l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l / (speed * dtt)));
        for (let j = 0; j < n; j++) {
          const u0 = j / n, u1 = (j + 1) / n;
          wetSeg(eng, st, (ax + (bx - ax) * u0) * ppc, (ay + (by - ay) * u0) * ppc, (ax + (bx - ax) * u1) * ppc, (ay + (by - ay) * u1) * ppc, dtt);
        }
      }
      return st.load;
    };
    // blue background: vertical passes, then a dry pass
    for (let x = 12; x < 100; x += 16) run('r18', [40, 90, 200], [[x, 8], [x, 70], [x + 2, 10]], 45);
    run('r18', [40, 90, 200], [[110, 10], [110, 110], [112, 10], [112, 110]], 45, 0.45);
    // roller letter strokes (yellow) and a 10 cm one
    run('r25', [245, 200, 30], [[130, 20], [130, 100]], 40);
    run('r10', [230, 60, 50], [[150, 15], [190, 15]], 35);
    run('r10', [230, 60, 50], [[150, 30], [195, 60]], 35);
    // brush outline and text
    run('b25', [20, 20, 20], [[10, 80], [60, 78], [90, 95], [60, 112], [10, 110]], 25);
    run('b1', [250, 250, 250], [[20, 40], [30, 25], [40, 40], [50, 25], [60, 40]], 18);
    run('b5', [230, 60, 50], [[140, 85], [195, 85]], 30, 0.3);
    const cv = new OffscreenCanvas(W, H), ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H);
    compositeRegion(eng, img.data, 0, 0, W, H, { masks: false });
    ctx.putImageData(img, 0, 0);
    const blob = await cv.convertToBlob({ type: 'image/png' });
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, w);
  writeFileSync(`${out}/wet-${w}.png`, Buffer.from(url, 'base64'));
  console.log('ok', w);
}
await browser.close();
