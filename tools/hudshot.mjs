import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/index.html?studio');
await p.waitForFunction(() => window.__app && window.__app.eng);
await p.mouse.move(800, 450); await p.keyboard.down('Control'); await p.keyboard.press('Digit1'); await p.keyboard.up('Control'); await p.waitForTimeout(300);
const cases = [['nyfat', 15, 0, 0], ['astrofat', 30, 0, 0], ['superfat', 20, 0, 0], ['skinny', 10, 0, 0], ['nyfat', 15, 40, 0], ['superfat', 25, 45, -1.57], ['soft', 30, 0, 0], ['calli', 12, 0, 0]];
let i = 0;
for (const [cap, d, deg, dir] of cases) {
  await p.evaluate(([cap, d, deg, dir]) => { const a = window.__app; a.setCap ? a.setCap(cap) : (a.can.capId = cap); a.setColor('c114'); if (!window.__z) { window.__z = 1; document.dispatchEvent(new KeyboardEvent('keydown', {})); } a.setDist(d); a.dist = d; a.tiltDeg = deg; a.tiltDir = dir; }, [cap, d, deg, dir]);
  await p.mouse.move(800, 450); await p.waitForTimeout(150); await p.mouse.move(801, 451); await p.waitForTimeout(900);
  await p.screenshot({ path: `/tmp/cap/hud${i++}.png`, clip: { x: 640, y: 330, width: 320, height: 240 } });
}
console.log(errs);
await b.close();
