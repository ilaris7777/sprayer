// Mask drag cost: rebuildMasks + following composite. node maskperf.mjs [port]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer);
await p.waitForTimeout(800);
const r = await p.evaluate(async () => {
  const a = window.__app, e = a.eng, ppc = e.ppc;
  for (let i = 0; i < 4; i++) a.addMask({ type: 'card', x: (60 + i * 80) * ppc, y: 60 * ppc, rot: 0.1, wCm: 70, hCm: 50, liftCm: 0.6 });
  const sid = [...a.stencils.keys()][0];
  a.addMask({ type: 'stencil', sid, layer: 0, x: 200 * ppc, y: 140 * ppc, rot: 0, scale: 1, liftCm: 0.3 });
  a.addMask({ type: 'tape', wCm: 5, pts: [[20 * ppc, 180 * ppc], [380 * ppc, 170 * ppc]] });
  const m = a.masks[0];
  const tR = [], tC = [];
  const cv = new OffscreenCanvas(e.W, e.H), ctx = cv.getContext('2d'); const img = ctx.createImageData(e.W, e.H);
  for (let k = 0; k < 20; k++) {
    m.x += ppc; let t = performance.now(); a.rebuildMasks(); tR.push(performance.now() - t);
    t = performance.now(); a.compositeDirty(ctx, img); tC.push(performance.now() - t);
  }
  m.wCm = 90; a.rebuildMasks(); a.masks[1].rot = 0.5; a.rebuildMasks(); a.hidden.add(a.masks[2].id); a.rebuildMasks();
  const inc = e.mask.slice(), incM = e.mat.slice();
  a.rebuildMasks(false, true);
  let diff = 0; for (let i = 0; i < inc.length; i++) if (inc[i] !== e.mask[i] || incM[i] !== e.mat[i]) diff++;
  const avg = (v) => (v.reduce((s, x) => s + x, 0) / v.length).toFixed(1);
  return { W: e.W, H: e.H, rebuild: avg(tR), composite: avg(tC), diffPx: diff };
});
console.log(JSON.stringify(r));
await b.close();
