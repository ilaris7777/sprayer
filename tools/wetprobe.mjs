import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage();
await page.goto('http://127.0.0.1:8765/index.html?studio');
await page.waitForFunction(() => window.__app && window.__app.eng);
console.log(await page.evaluate(async () => {
  const { SURFACE_BY_ID, bakeWall } = await import('./js/surfaces/index.js');
  const { PaintEngine } = await import('./js/paint/engine.js');
  const { wetBegin, wetSeg } = await import('./js/paint/wet.js');
  const { WET_BY_ID } = await import('./js/data/wettools.js');
  const out = {};
  for (const wid of ['brick', 'underpass', 'shutter']) {
    const ppc = 6, W = 100 * ppc, H = 60 * ppc;
    const wall = bakeWall(SURFACE_BY_ID[wid], W, H, ppc, 3);
    const eng = new PaintEngine(wall, { seed: 5 });
    const hs = [...wall.height].sort((a, b) => a - b);
    const st = { tool: WET_BY_ID.b25, rgb: [0, 0, 0], load: 1 };
    wetBegin(eng, st);
    for (let k = 0; k < 400; k++) wetSeg(eng, st, (10 + k * 0.1) * ppc, 30 * ppc, (10 + (k + 1) * 0.1) * ppc, 30 * ppc, 1 / 240);
    let sa = 0, n = 0; for (let x = 15 * ppc; x < 40 * ppc; x++) { const o = (30 * ppc * W + x) * 4; sa += eng.rgba[o + 3]; n++; }
    out[wid] = { h10: hs[hs.length * 0.1 | 0].toFixed(2), h50: hs[hs.length / 2 | 0].toFixed(2), alpha: (sa / n).toFixed(0), load: st.load.toFixed(2) };
  }
  return JSON.stringify(out);
}));
await browser.close();
