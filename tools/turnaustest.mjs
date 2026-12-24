// Tournament (turnaus) end-to-end test.
// node turnaustest.mjs [port|url] [outdir]
// Opens Turnaus from the main menu, starts a tournament, plays the quarterfinal as a real
// battle (the player paints a block, the rival paints live), then fast-forwards the rest
// via app.tournament._debug.resolve, reloads to check the saved bracket and checks titles.
import { chromium } from 'playwright';
const arg = process.argv[2] || '8822';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/turnaus';
import { mkdirSync } from 'fs';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const fail = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) fail.push(msg); };
const ready = () => page.waitForFunction(() => window.__app && window.__app.eng && window.__app.tournament, null, { timeout: 180000 });

await page.goto(url);
await ready();
await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (/tournament/.test(k)) localStorage.removeItem(k); window.__app.tournament._debug.reset(); });

// main menu entry
await page.evaluate(() => window.__app.actions.showMenu());
const item = page.locator('.throws [data-go="turnaus"]');
check(await item.count() === 1, 'menu entry Turnaus exists');
await item.click();
await page.waitForSelector('#dlgTourn[open]');
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/1-intro.png` });
await page.locator('#dlgTourn button', { hasText: 'Aloita turnaus' }).click();
await page.waitForTimeout(1300);
await page.screenshot({ path: `${out}/2-bracket.png` });
let st = await page.evaluate(() => window.__app.tournament._debug.state());
check(st && st.rounds[0].length === 4 && st.rounds[0][0].a === 'me', 'bracket of 8 with the player in QF');
check(st.cfg.map((c) => c.limitS).join() === '360,300,240', 'time limits shrink 6/5/4 min');
const n = await page.locator('#dlgTourn .tm').count();
check(n === 7, `bracket shows 7 matches (${n})`);

// quarterfinal as a real battle
await page.locator('#dlgTourn button', { hasText: 'Battleen' }).click();
await page.waitForFunction(() => window.__app.battle, null, { timeout: 180000 });
const info = await page.evaluate(() => { const a = window.__app, b = a.battle; return { mode: b.mode, wall: a.settings.wall, lim: b.limitS, rival: b.w.id, styleId: b.plan.styleId, bar: document.querySelector('#btStyle').textContent }; });
console.log('  battle', JSON.stringify(info));
check(info.mode === 'tournament' && info.wall === st.cfg[0].wall && info.lim === 360 && info.rival === st.rounds[0][0].b, 'QF battle uses round wall, limit and rival');
check(info.styleId === st.cfg[0].styleId, 'rival paints the round style');
await page.waitForTimeout(5000);
await page.screenshot({ path: `${out}/3-battle.png` });
await page.evaluate(async () => {
  const a = window.__app; const { paintNow } = await import('./js/lessons/painter.js');
  const S = []; for (let y = 70; y < 120; y += 2.6) S.push({ can: 0, pts: [[40, y], [150, y]], dist: 20, speed: 38, cap: 'superfat' });
  S.push({ can: 1, pts: [[38, 68], [152, 68], [152, 122], [38, 122], [38, 68]], dist: 10, speed: 20, cap: 'nyfat' });
  paintNow(a.eng, S, [{ colorId: 'c110', capId: 'superfat', line: 'matte' }, { colorId: 'g0', capId: 'nyfat', line: 'matte' }], { settle: 100, log: a.slog });
});
await page.evaluate(() => window.__app.battleUI.finish(false));
await page.waitForSelector('#dlgBattleRes[open]', { timeout: 1800000 });
check(await page.evaluate(() => document.querySelector('#brAgain').hidden), 'battle result hides "Uusi battle" during a tournament');
await page.screenshot({ path: `${out}/4-result.png` });
await page.locator('#brClose').click();
await page.waitForSelector('#dlgTourn[open]', { timeout: 5000 });
await page.waitForTimeout(1400);
await page.screenshot({ path: `${out}/5-after-qf.png` });
st = await page.evaluate(() => window.__app.tournament._debug.state());
const qf = st.rounds[0][0];
console.log(`  QF: ${qf.w ? `${qf.w} won ${qf.sa}-${qf.sb}` : 'draw, rematch'}`);
check(!!qf.w || st.rematch > 0, 'QF result recorded');
check(await page.evaluate(() => !document.querySelector('#brAgain').hidden), '"Uusi battle" restored after close');
if (qf.w) check(st.rounds[0].every((m) => m.w), 'other QF matches simulated');

// fast-forward: make sure the player is still in, then win the rest
if (st.out || st.rematch) {
  await page.evaluate(() => { const t = window.__app.tournament; t._debug.reset(); t.open(); });
  await page.locator('#dlgTourn button', { hasText: 'Aloita turnaus' }).click();
  await page.evaluate(() => window.__app.tournament._debug.resolve('win'));
}
await page.evaluate(() => window.__app.tournament._debug.resolve('win'));
st = await page.evaluate(() => window.__app.tournament._debug.state());
check(st.round === 2 && st.rounds[2].length === 1 && (st.rounds[2][0].a === 'me' || st.rounds[2][0].b === 'me'), 'player in the final');

// saved: reload and continue
await page.reload();
await ready();
const st2 = await page.evaluate(() => { window.__app.tournament.open(); return window.__app.tournament._debug.state(); });
check(st2 && st2.round === 2 && !st2.done, 'bracket restored after reload');
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/6-final-next.png` });
await page.evaluate(() => window.__app.tournament._debug.resolve('win', 8.4, 8.1));
await page.waitForTimeout(1600);
await page.screenshot({ path: `${out}/7-champion.png` });
st = await page.evaluate(() => window.__app.tournament._debug.state());
check(st.done && st.champion === 'me', 'player is champion');
const titles = await page.evaluate(async () => (await import('./js/compete/tournament.js')).getTitles().map((t) => t.id));
check(['tour-semi', 'tour-final', 'tour-champ'].every((id) => titles.includes(id)), `titles via getTitles(): ${titles}`);
const trophies = await page.evaluate(async () => (await import('./js/compete/tournament.js')).getTrophies().length);
check(trophies === 1, 'one trophy');

// a lost tournament: out in QF, rest simulated to a champion
await page.evaluate(() => { const t = window.__app.tournament; t._debug.reset(); t.open(); });
await page.locator('#dlgTourn button', { hasText: 'Aloita turnaus' }).click();
await page.evaluate(() => window.__app.tournament._debug.resolve('loss'));
st = await page.evaluate(() => window.__app.tournament._debug.state());
check(st.out && st.done && st.champion && st.champion !== 'me' && st.rounds[2][0].w, 'loss: out, rest of bracket simulated');
await page.waitForTimeout(1400);
await page.screenshot({ path: `${out}/8-out.png` });

console.log('errors:', errors.length ? errors.slice(0, 10) : 'none');
console.log(fail.length ? `FAILED ${fail.length}` : 'ALL OK');
await browser.close();
process.exit(fail.length || errors.length ? 1 : 0);
