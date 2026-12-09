import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage();
page.on('console', (m) => console.log('C', m.text()));
await page.goto('http://127.0.0.1:8765/index.html?studio');
await page.waitForFunction(() => window.__app && window.__app.eng);
const b64 = await page.evaluate(async () => {
  const { SURFACE_BY_ID, bakeWall } = await import('./js/surfaces/index.js');
  const { PaintEngine } = await import('./js/paint/engine.js');
  const { paintNow } = await import('./js/lessons/painter.js');
  const { fitWord } = await import('./js/lessons/font.js');
  const { compositeRegion } = await import('./js/render/compositor.js');
  const ppc = 4, W = 400 * ppc, H = 200 * ppc;
  const wall = bakeWall(SURFACE_BY_ID.buff, W, H, ppc, 7);
  const eng = new PaintEngine(wall, { seed: 5 });
  const L = fitWord('SRP', { x: 40, y: 20, w: 320, h: 150 }, { gap: 4 });
  console.log(JSON.stringify(L.strokes.map((s) => s.length)));
  const chunk = (p, max) => { const out = []; let cur = [p[0]], len = 0; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); cur.push(p[i]); len += l; if (len > max && i < p.length - 1) { out.push(cur); cur = [p[i]]; len = 0; } } if (cur.length > 1) out.push(cur); return out; };
  paintNow(eng, L.strokes.flatMap((p) => chunk(p, 140)).map((p) => ({ can: 0, pts: p, speed: 36, dip: true, pause: 0.3 })), [{ colorId: 'c110', capId: 'r25', line: 'matte' }]);
  const g = eng.rgba; // draw skeleton in black on top
  const cv = new OffscreenCanvas(W, H), ctx = cv.getContext('2d');
  const img = ctx.createImageData(W, H); compositeRegion(eng, img.data, 0, 0, W, H, { masks: false }); ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = '#0f0'; ctx.lineWidth = 2;
  for (const s of L.strokes) { ctx.beginPath(); s.forEach(([x, y], i) => (i ? ctx.lineTo(x * ppc, y * ppc) : ctx.moveTo(x * ppc, y * ppc))); ctx.stroke(); }
  const blob = await cv.convertToBlob({ type: 'image/png' }); const buf = new Uint8Array(await blob.arrayBuffer());
  let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return btoa(s);
});
writeFileSync('/tmp/shots/wetS.png', Buffer.from(b64, 'base64'));
await browser.close();
