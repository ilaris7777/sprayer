// Card: draw corner to corner, stretch by corner and edge, snap to another card. node cardtest.mjs [port]
import { chromium } from 'playwright';
const port = process.argv[2] || 8765;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer);
await p.waitForTimeout(800);
await p.keyboard.press('KeyC');
const r0 = await p.locator('#view').boundingBox();
const S = async (xc, yc) => p.evaluate(([xc, yc]) => { const a = window.__app, v = a.view, k = a.eng.ppc * v.s; return [v.ox + xc * k, v.oy + yc * k]; }, [xc, yc]).then(([x, y]) => [r0.x + x, r0.y + y]);
const drag = async (a, b) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...b, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(100); };
const cards = () => p.evaluate(() => window.__app.masks.filter((m) => m.type === 'card').map((m) => ({ x: +(m.x / window.__app.eng.ppc).toFixed(1), y: +(m.y / window.__app.eng.ppc).toFixed(1), w: +m.wCm.toFixed(1), h: +m.hCm.toFixed(1) })));
await drag(await S(50, 40), await S(130, 90));
console.log('drawn', JSON.stringify(await cards()));
await p.mouse.click(...(await S(250, 60)));
console.log('click', JSON.stringify(await cards()));
// select first card, stretch bottom-right corner to (160,110)
await p.mouse.click(...(await S(90, 65)));
await drag(await S(130, 90), await S(160, 110));
console.log('corner', JSON.stringify(await cards()));
// right edge (x=160, y mid 75) to x=180
await drag(await S(160, 75), await S(180, 75));
console.log('edge', JSON.stringify(await cards()));
// snap: second card's left edge is at x=215 -> drag right edge near 213
await drag(await S(180, 75), await S(213.5, 76));
console.log('snap', JSON.stringify(await cards()));
await p.screenshot({ path: '/tmp/cards.png' });
console.log('errs', errs);
await b.close();
