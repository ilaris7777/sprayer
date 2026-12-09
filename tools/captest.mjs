// Cap test chart: every spray cap at 5/10/20/30 cm (20 cm/s) plus a speed row, on the buffed wall.
import { chromium } from 'playwright';
const out = process.argv[2] || '/tmp/cap/chart.png';
const wall = process.argv[3] || 'buff';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:8765/index.html?studio');
await p.waitForFunction(() => window.__app && window.__app.eng);
const data = await p.evaluate(async (wall) => {
  const app = window.__app;
  await app.loadWall(wall, 7);
  const { paintNow } = await import('./js/lessons/painter.js');
  const { CAPS } = await import('./js/data/caps.js');
  const caps = CAPS.filter((c) => c.id !== 'calli');
  const strokes = [], cans = [];
  const dists = [5, 10, 20, 30];
  caps.forEach((c, i) => {
    cans.push({ colorId: 'g0', capId: c.id, line: 'matte', shake: 1 });
    const y = 8 + i * 15.5;
    dists.forEach((d, j) => strokes.push({ can: i, pts: [[38 + j * 62, y], [88 + j * 62, y]], dist: d, speed: 20 }));
    // tapered stroke 30 -> 3 cm, then single short bursts (the cap's dot pattern) at 15 and 30 cm
    strokes.push({ can: i, pts: [[290, y], [332, y]], dist: [30, 3], speed: [14, 50] });
    strokes.push({ can: i, pts: [[352, y], [352.05, y]], dist: 15, speed: 1.2 });
    strokes.push({ can: i, pts: [[382, y], [382.05, y]], dist: 30, speed: 1.2 });
  });
  // tilt rows: NY Fat and Super Fat at 15 cm, tilted 0/20/40 degrees with the spray spreading upward
  const ti = cans.length;
  cans.push({ colorId: 'g0', capId: 'nyfat', line: 'matte', shake: 1 }, { colorId: 'g0', capId: 'superfat', line: 'matte', shake: 1 });
  [0, 20, 40].forEach((deg, j) => [0, 1].forEach((r) => strokes.push({ can: ti + r, pts: [[38 + j * 62, 172 + r * 16], [88 + j * 62, 172 + r * 16]], dist: 15, speed: 20, tilt: deg * Math.PI / 180, tiltDir: -Math.PI / 2 })));
  paintNow(app.eng, strokes, cans, { wobble: 0 });
  app.eng.markDirty(0, 0, app.eng.W - 1, app.eng.H - 1);
  const blob = await app.exportImage();
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { png: btoa(s), names: caps.map((c) => c.name) };
}, wall);
const fs = await import('fs');
fs.writeFileSync(out, Buffer.from(data.png, 'base64'));
console.log(data.names.join(', '), errs);
await b.close();
