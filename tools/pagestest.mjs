// Opens the game from a sub-path like GitHub Pages (/sprayer/) and checks it starts without errors.
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8790/sprayer/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [], bad = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
p.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
await p.goto(url);
await p.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
await p.waitForTimeout(3000);
await p.screenshot({ path: '/tmp/pages.png' });
console.log('ok, menu:', await p.evaluate(() => window.__app.overlay), 'bad:', bad, 'errs:', errs);
await b.close();
