// Career (Urapolku) end to end: new career, a story scene, a lesson exam run with
// the lesson's own model, a jury piece painted with the mouse using own cans.
// Checks that money, reputation and paint in the backpack change.
// usage: node uratest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
const arg = process.argv[2] || '8832';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/shots-ura';
import { mkdirSync } from 'fs'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const fail = []; const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) fail.push(msg); };
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.ura, null, { timeout: 180000 });
await page.evaluate(() => { localStorage.removeItem('sprayer6500:career'); window.__app.ura.debug.newCareer('TESTI', 0); window.__app.ura.open(); });
const snap = () => page.evaluate(() => window.__app.ura.debug.snapshot());
const confirmIfAsked = async () => { await page.waitForTimeout(300); if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click(); };
const closeResult = async () => { await page.waitForSelector('.ura-result[open]', { timeout: 120000 }); await page.waitForTimeout(1300); await page.screenshot({ path: `${out}/result-${Date.now() % 100000}.png` }); await page.locator('.ura-result .btn.accent').click(); await page.waitForTimeout(400); };
await page.waitForTimeout(1200);
// chapter intro scene on first open
while (await page.locator('.ura-scene[open]').count()) { await page.locator('.ura-scene .btn').click(); await page.waitForTimeout(80); }
await page.screenshot({ path: `${out}/1-hub.png` });
const s0 = await snap();
check(s0 && s0.money === 40 && s0.cans === 5, `new career: ${s0.money} € and ${s0.cans} cans`);

// 1. story scene
await page.evaluate(() => { window.__app.ura.debug.start('c1-01'); });
await page.waitForSelector('.ura-scene[open]');
while (await page.locator('.ura-scene[open]').count()) { await page.locator('.ura-scene .btn').click(); await page.waitForTimeout(60); }
await closeResult();
const s1 = await snap();
check(s1.rep === s0.rep + 5, `story mission gives rep: ${s0.rep} -> ${s1.rep}`);

// 2. lesson exam through the lesson's auto model
await page.evaluate(() => { window.__app.ura.debug.start('c1-02'); });
await confirmIfAsked();
await page.waitForFunction(() => window.__app.lesson, null, { timeout: 120000 });
await page.waitForTimeout(500);
await page.evaluate(() => window.__app.ura.debug.examAuto());
await closeResult();
const s2 = await snap();
check(s2.money > s1.money && s2.rep > s1.rep, `exam pays: ${s1.money} € -> ${s2.money} €, rep ${s1.rep} -> ${s2.rep}`);
check(s2.missions['c1-02']?.done === 1, 'exam mission marked done');

// 3. jury piece with own cans (min score lowered so random strokes can pass)
await page.evaluate(async () => { const u = window.__app.ura; u.debug.complete('c1-03', 'c1-04'); u.missions.MISSION_BY_ID['c1-05'].params.minScore = 1; });
const g0 = await page.evaluate(() => window.__app.ura.career.toolCount('hanskat'));
await page.evaluate(() => { window.__app.ura.debug.start('c1-05'); });
await confirmIfAsked();
await page.waitForFunction(() => window.__app.career && window.__app.ura.runner.active, null, { timeout: 120000 });
const belt = await page.evaluate(() => ({ n: window.__app.cans.length, fills: window.__app.cans.map((c) => Math.round(c.fill)), realism: window.__app.settings.realism, ids: window.__app.cans.map((c) => c.invId) }));
check(belt.n === 4 && belt.realism === 'hardcore' && belt.ids.every(Boolean), `belt from backpack: ${belt.n} cans ${belt.fills.join('/')} ml, ${belt.realism}`);
await page.waitForTimeout(600);
const box = await page.locator('#view').boundingBox();
const W = (x) => box.x + box.width * x, H = (y) => box.y + box.height * y;
await page.keyboard.down('KeyR'); await page.waitForTimeout(900); await page.keyboard.up('KeyR');
async function stroke(pts, ms) {
  await page.mouse.move(W(pts[0][0]), H(pts[0][1])); await page.mouse.down();
  const steps = 50;
  for (let i = 1; i <= steps; i++) { const u = i / steps * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; await page.mouse.move(W(x0 + (x1 - x0) * f), H(y0 + (y1 - y0) * f)); await page.waitForTimeout(ms / steps); }
  await page.mouse.up();
}
await stroke([[0.25, 0.35], [0.3, 0.65], [0.38, 0.35], [0.44, 0.65], [0.52, 0.35]], 5200);
await stroke([[0.55, 0.35], [0.58, 0.66], [0.66, 0.4], [0.72, 0.66]], 4600);
await page.keyboard.press('Digit2');
await stroke([[0.24, 0.3], [0.74, 0.3], [0.74, 0.7], [0.24, 0.7], [0.24, 0.3]], 6000);
await page.waitForTimeout(800);
const used = await page.evaluate(() => Math.round(window.__app.ura.runner.active?.ml || 0));
check(used > 5, `paint used during the piece: ${used} ml`);
await page.screenshot({ path: `${out}/2-studio-mission.png` });
// N swaps the can: with one black can on the belt and another in the bag it takes the second
await page.evaluate(() => window.__app.ura.runner.submit());
await page.waitForSelector('#dlgJury[open]');
await page.waitForTimeout(4600);
await page.screenshot({ path: `${out}/3-jury.png` });
await page.locator('#jClose').click();
await closeResult();
const s3 = await snap();
const g1 = await page.evaluate(() => window.__app.ura.career.toolCount('hanskat'));
check(s3.ml < s2.ml - 5, `backpack paint went down: ${Math.round(s2.ml)} -> ${Math.round(s3.ml)} ml`);
check(s3.money !== s2.money || s3.rep !== s2.rep, `jury piece changed wallet: ${s2.money} € -> ${s3.money} €, rep ${s2.rep} -> ${s3.rep}`);
check(g1 === g0 - 1, `gloves used: ${g0} -> ${g1}`);
const after = await page.evaluate(() => ({ realism: window.__app.settings.realism, career: !!window.__app.career, n: window.__app.cans.length }));
check(!after.career && after.realism !== 'hardcore' && after.n === 10, `free-mode belt and realism restored (${after.realism}, ${after.n} cans)`);
// save and load
const saved = await page.evaluate(() => { const s = window.__app.ura.state; const c = s.loadCareer(0); return { money: c.money, ml: Math.round(c.totalMl()) }; });
check(saved.money === s3.money && saved.ml === Math.round(s3.ml), `save slot round trip: ${saved.money} €, ${saved.ml} ml`);
// battle: starts the 1v1 with own cans, ends early through the battle's own finish
await page.evaluate(() => { const u = window.__app.ura; u.debug.complete('c1-07', 'c1-08'); window.__app.ura.debug.start('c1-09'); });
await confirmIfAsked();
await page.waitForFunction(() => window.__app.battle && window.__app.career, null, { timeout: 120000 });
const bt = await page.evaluate(() => ({ rival: window.__app.battle.w.id, belt: window.__app.cans.every((c) => c.invId) }));
check(bt.rival === 'nappi' && bt.belt, `battle vs ${bt.rival} with backpack cans`);
await page.waitForTimeout(3500);
await stroke([[0.12, 0.4], [0.2, 0.6], [0.28, 0.4], [0.36, 0.6]], 2000);
await stroke([[0.12, 0.65], [0.36, 0.65]], 1200);
await page.evaluate(() => window.__app.battleUI.finish(false));
await page.waitForSelector('#dlgBattleRes[open]', { timeout: 180000 });
await page.waitForTimeout(500);
await page.locator('#brClose').click();
await closeResult();
const s3b = await snap();
check(s3b.missions['c1-09']?.tries === 1 && s3b.ml < s3.ml, `battle result recorded (${s3b.missions['c1-09']?.st}), paint ${Math.round(s3.ml)} -> ${Math.round(s3b.ml)} ml`);
// shop
await page.evaluate(() => window.__app.ura.open());
await page.waitForTimeout(500);
await page.locator('.ura-topbtns .btn.accent').click();
await page.waitForSelector('.ura-shop[open]');
await page.locator('.ura-buys .btn').first().click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/4-shop.png` });
const s4 = await snap();
check(s4.cans === s3b.cans + 1 && s4.money < s3b.money, `shop: bought a can (${s3b.cans} -> ${s4.cans}), ${s3b.money} € -> ${s4.money} €`);
await page.locator('.ura-shop .row.end .btn.accent').click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/5-hub-after.png` });
console.log('errors:', errors.slice(0, 10));
console.log(fail.length ? `FAILED ${fail.length}` : 'ALL OK');
await browser.close();
process.exit(fail.length || errors.length ? 1 : 0);
