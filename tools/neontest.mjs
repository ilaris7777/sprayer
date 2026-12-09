import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:8765/index.html?studio');
await p.waitForFunction(() => window.__app && window.__app.eng);
const r = await p.evaluate(async () => {
  const app = window.__app; await app.loadWall('buff', 7);
  const { paintNow } = await import('./js/lessons/painter.js');
  const cans = ['n0','n1','n2','n3','c110'].map((c) => ({ colorId: c, capId: 'nyfat', line: 'neon', shake: 0.35 }));
  cans[4].line = 'matte';
  const S = [];
  for (let k = 0; k < 4; k++) S.push({ can: k, pts: [[60 + k * 60, 60], [100 + k * 60, 60]], dist: 6, speed: 3 }, { can: k, pts: [[60 + k * 60, 80], [100 + k * 60, 80]], dist: 12, speed: 8 }, { can: k, pts: [[60 + k * 60, 80], [100 + k * 60, 80]], dist: 12, speed: 8 }, { can: k, pts: [[60 + k * 60, 80], [100 + k * 60, 80]], dist: 12, speed: 8 });
  paintNow(app.eng, S, cans, { wobble: 0.02, settle: 600 });
  const e = app.eng, ppc = e.ppc, out = [];
  for (let k = 0; k < 4; k++) { const x = Math.round((80 + k * 60) * ppc), y = Math.round(60 * ppc), i = y * e.W + x; out.push([...e.rgba.slice(i * 4, i * 4 + 4)].join(',') + ' fin' + e.fin[i] + ' th' + e.th[i].toFixed(2)); }
  e.markDirty(0, 0, e.W - 1, e.H - 1);
  const blob = await app.exportImage(); const buf = new Uint8Array(await blob.arrayBuffer());
  let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { out, png: btoa(s) };
});
(await import('fs')).writeFileSync('/tmp/neon.png', Buffer.from(r.png, 'base64'));
console.log(r.out.join('\n'), errs);
await b.close();
