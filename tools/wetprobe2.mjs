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
  const process_tool = 'b25'; const ppc = 6, W = 200 * ppc, H = 120 * ppc;
  const wall = bakeWall(SURFACE_BY_ID.brick, W, H, ppc, 3);
  const eng = new PaintEngine(wall, { seed: 5 });
  const st = { tool: WET_BY_ID[process_tool], rgb: [230, 60, 50], load: 1 };
  wetBegin(eng, st);
  for (let k = 0; k < 400; k++) wetSeg(eng, st, (150 + k * 0.1) * ppc, 15 * ppc, (150 + (k + 1) * 0.1) * ppc, 15 * ppc, 1 / 240);
  const row = []; for (let x = 155 * ppc; x < 185 * ppc; x += 6) { const o = (15 * ppc * W + x) * 4; row.push(eng.rgba[o + 3]); }
  const col = []; for (let y = 8 * ppc; y < 22 * ppc; y += 3) { const o = (y * W + 170 * ppc) * 4; col.push(eng.rgba[o + 3]); }
  return JSON.stringify({ row, col, face: wall.hFace, load: st.load, ax: st.ax2 });
}));
await browser.close();
