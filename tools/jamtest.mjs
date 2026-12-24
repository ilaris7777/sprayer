// Jam end to end: menu entry, setup, 4 AI writers live (frame cost measured), player paints, jury ranking, history.
// node jamtest.mjs [port|url] [outdir] [seconds live]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const arg = process.argv[2] || '8821';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/jam';
const liveS = +(process.argv[4] || 12);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const fail = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fail.push(msg); };

await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.jamUI, null, { timeout: 180000 });
await page.evaluate(() => localStorage.removeItem('sprayer6500:jams'));

// menu entry -> setup dialog
await page.evaluate(() => window.__app.actions.showMenu());
const btn = page.locator('#menu button[data-go="jam"]');
check(await btn.count() === 1, 'menu entry "Jam" exists');
await btn.click();
await page.waitForSelector('#dlgJam[open]', { timeout: 10000 });
await page.locator('#dlgJam .jseg button', { hasText: /^4$/ }).click();
await page.locator('#dlgJam .jseg button', { hasText: /^5 min$/ }).click();
await page.locator('#dlgJam .jwall[data-wall="brick"]').click();
await page.fill('#jamTheme', 'kesä');
await page.waitForTimeout(400);
check(await page.locator('#dlgJam .jcard').count() === 5, 'setup shows 5 slots (4 writers + you)');
await page.screenshot({ path: `${out}/setup.png` });
await page.click('#jamStart');
await page.waitForFunction(() => window.__app.jam && window.__app.jam.rivals.length === 4, null, { timeout: 180000 });
const info = await page.evaluate(() => {
  const a = window.__app, j = a.jam;
  return { W: a.eng.W, H: a.eng.H, ppc: a.eng.ppc, theme: j.theme, wall: a.settings.wall, me: j.geo.me, rivals: j.rivals.map((r) => `${r.w.name}@${r.i}: ${r.plan.style} rate ${r.plan.rate.toFixed(2)} scale ${r.plan.scale.toFixed(2)}`) };
});
console.log(JSON.stringify(info, null, 1));
check(info.W === 800 * info.ppc && info.H === 200 * info.ppc, `long wall 800x200 cm (${info.W}x${info.H} px)`);
check(info.theme === 'KESÄ' && info.wall === 'brick', 'theme and wall applied');

// guards: no undo, no wall change during a jam
const guards = await page.evaluate(async () => { const a = window.__app; const ok = await a.actions.changeWall('buff', true, true); a.undo(); return { ok, jam: !!a.jam }; });
check(guards.ok === false && guards.jam, 'wall change refused during jam');

// live: frame and tick cost once all 4 writers are painting
await page.waitForFunction(() => { const j = window.__app.jam; return j.rivals.every((r) => j.t > j.delay + r.late + 0.5); }, null, { timeout: 120000 });
await page.evaluate(() => { window.__fr = []; let last = 0; const f = (t) => { if (last) window.__fr.push(t - last); last = t; if (window.__fr.length < 100000) requestAnimationFrame(f); }; requestAnimationFrame(f); const p = window.__app.jamUI.perf; p.ticks = 0; p.ms = 0; p.worst = 0; });
await page.waitForTimeout(liveS * 1000);
const perf = await page.evaluate(() => {
  const fr = window.__fr.slice(30).sort((a, b) => a - b), p = window.__app.jamUI.perf, j = window.__app.jam;
  return { frames: fr.length, med: fr[fr.length >> 1], p95: fr[Math.floor(fr.length * 0.95)], tickMs: p.ms / Math.max(1, p.ticks), tickWorst: p.worst, ticks: p.ticks, prog: j.rivals.map((r) => Math.round(r.player.progress * 100)), active: j.rivals.filter((r) => r.player.pos || r.player.wait > 0).length };
});
console.log(`perf: frame median ${perf.med?.toFixed(1)} ms, p95 ${perf.p95?.toFixed(1)} ms over ${perf.frames} frames; jam tick ${perf.tickMs.toFixed(3)} ms avg (${(perf.tickMs * 240).toFixed(1)} ms per second of sim), worst ${perf.tickWorst.toFixed(1)} ms; progress ${perf.prog.join('/')} %, ${perf.active} writers active at the end`);
check(perf.prog.some((v) => v > 0), 'writers are painting');
await page.screenshot({ path: `${out}/live-slot.png` });
await page.click('#jamView');
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/live-wall.png` });

// the player paints a throw-up-ish block in their own slot (slot 3: 320..480 cm)
await page.evaluate(async () => {
  const a = window.__app; const { paintNow } = await import('./js/lessons/painter.js');
  const S = []; for (let y = 80; y < 125; y += 2.6) S.push({ can: 0, pts: [[345, y], [455, y]], dist: 20, speed: 38, cap: 'superfat' });
  S.push({ can: 1, pts: [[343, 78], [457, 78], [457, 127], [343, 127], [343, 78]], dist: 10, speed: 20, cap: 'nyfat' });
  paintNow(a.eng, S, [{ colorId: 'c110', capId: 'superfat', line: 'matte' }, { colorId: 'g0', capId: 'nyfat', line: 'matte' }], { settle: 100, log: a.slog });
});
const t0 = Date.now();
// early finish: the others keep painting fast, then the skip button sends everyone to the jury
page.evaluate(() => window.__app.jamUI.finish(false));
await page.waitForSelector('#jamSkip', { timeout: 30000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: `${out}/finishing.png` });
await page.click('#jamSkip');
await page.waitForSelector('#dlgJamRes[open]', { timeout: 600000 });
console.log(`finish + jury ${((Date.now() - t0) / 1000).toFixed(1)} s`);
await page.waitForTimeout(1600);
const resTxt = await page.evaluate(() => document.querySelector('#dlgJamRes').innerText.replace(/\s+/g, ' ').slice(0, 400));
console.log('result:', resTxt);
const rows = await page.locator('#dlgJamRes .jre').count();
check(rows === 5, 'ranking lists all 5 slots');
const comments = await page.locator('#dlgJamRes .jre.me .jcomms p').count();
check(comments === 5, `player's row shows 5 judge comments (${comments})`);
const hist = await page.evaluate(() => JSON.parse(localStorage.getItem('sprayer6500:jams') || 'null'));
check(hist && hist.v === 1 && hist.data.length === 1 && hist.data[0].field.length === 5, 'history saved to localStorage jams');
console.log('history:', JSON.stringify(hist).slice(0, 300));
await page.screenshot({ path: `${out}/result.png` });

// street code: strokes outside the slot disqualify (pure check of the rule)
const dq = await page.evaluate(async () => { const { trespass } = await import('./js/compete/jam.js'); const slot = { x: 320, w: 160 }; const pts = (x0, x1) => Array.from({ length: 40 }, (_, i) => [x0 + (x1 - x0) * i / 39, 100]); return [trespass([{ pts: pts(330, 470) }], slot).dq, trespass([{ pts: pts(400, 560) }], slot).dq]; });
check(dq[0] === false && dq[1] === true, 'painting into a neighbour slot disqualifies');
await page.click('#jamResClose');
// the studio wall is back to normal size afterwards
const back = await page.evaluate(async () => { const a = window.__app; await a.actions.changeWall('buff', true, true); return [a.eng.W / a.eng.ppc, a.eng.H / a.eng.ppc]; });
check(back[0] === 400 && back[1] === 200, `next wall is the normal 400x200 cm (${back})`);
console.log('errors:', errors.length ? errors.slice(0, 10) : 'none');
check(!errors.length, 'no console errors');
console.log(fail.length ? `FAILED: ${fail.length}` : 'ALL OK', `screenshots in ${out}`);
await browser.close();
process.exit(fail.length ? 1 : 0);
