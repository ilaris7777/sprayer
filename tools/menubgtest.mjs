// Menu background painter + audio smoke test: open the menu, let the AI paint, open the sound dialog, spray in the studio.
import { chromium } from 'playwright';
const out = process.argv[2] || '/tmp/menubg';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/index.html');
await p.waitForFunction(() => window.__app && window.__app.eng);
await p.mouse.click(5, 5);
for (const s of [6, 20, 40, 60]) { await p.waitForTimeout(s === 6 ? 6000 : 14000); await p.screenshot({ path: `${out}-${s}.png` }); }
const st = await p.evaluate(() => ({ running: window.__app.audio.running, track: window.__app.audio.trackName, menuEng: !!window.__app.menuEng, sfx: window.__app.menuEng && window.__app.menuEng.sfxT }));
await p.click('#menu [data-go=audio]'); await p.waitForTimeout(400); await p.screenshot({ path: `${out}-dlg.png` });
console.log(JSON.stringify(st), errs.slice(0, 8));
await b.close();
