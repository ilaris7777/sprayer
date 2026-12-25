// Integration test: the seams between features after the big merge.
//  - battle + timelapse (aikakuvaus records app.js strokes, battle drives the wall)
//  - jam and daily both wrap view.drawBattle: both overlays draw
//  - achievements from jam, daily and tournament (EXT ids)
//  - battle result button says "Takaisin" when the mode has its own screen
//  - no tour or tool hints during jam, battles, career missions or the sketchbook (positive control at the end)
//  - a career mission's timelapse
// node integtest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const arg = process.argv[2] || '8844';
const base = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html` : arg.replace(/\?.*$/, '');
const out = process.argv[3] || '/tmp/integtest';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
let fails = 0;
const check = (c, msg) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${msg}`); if (!c) fails++; };

// ?opastus turns the tour and hints on for automated browsers
await page.goto(`${base}?studio&opastus`);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.opastus && window.__app.daily && window.__app.jamUI, null, { timeout: 180000 });
await page.evaluate(() => { const o = window.__app.opastus; o.reset(); o.tour.start(); o.tour.end(); });
await page.waitForTimeout(300);
const box = await page.locator('#view').boundingBox();
const X = (x) => box.x + box.width * x, Y = (y) => box.y + box.height * y;
async function stroke(pts, ms = 1200) {
  await page.mouse.move(X(pts[0][0]), Y(pts[0][1])); await page.mouse.down();
  for (let i = 1; i <= 30; i++) { const u = i / 30 * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; await page.mouse.move(X(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f), Y(pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f)); await page.waitForTimeout(ms / 30); }
  await page.mouse.up();
}
// a dirty wall asks before a mode changes it: start without awaiting, then answer
const confirmIfAsked = async () => { for (let k = 0; k < 10; k++) { await page.waitForTimeout(300); if (await page.locator('#dlgConfirm[open]').count()) { await page.locator('#dlgConfirm .accent').first().click(); return; } } };
const hint = () => page.evaluate(() => document.querySelector('.op-hint')?.dataset.hint || null);
// count overlay drawing: canvas images drawn inside view.drawBattle, and jam.draw calls
await page.evaluate(() => {
  const a = window.__app, v = a.viewer;
  window.__ov = { imgs: 0, jam: 0, inside: false };
  const db = v.drawBattle; v.drawBattle = function (ctx) { window.__ov.inside = true; try { return db.call(this, ctx); } finally { window.__ov.inside = false; } };
  const di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img, ...r) { if (window.__ov.inside && img instanceof HTMLCanvasElement) window.__ov.imgs++; return di.call(this, img, ...r); };
  const jd = a.jamUI.draw; a.jamUI.draw = (ctx) => { window.__ov.jam++; return jd(ctx); };
});
const ach = () => page.evaluate(() => { const A = window.__app.achievements; return Object.fromEntries(['jamikarpanen', 'jamin_kingi', 'turnausmestari', 'paivan_haaste', 'joka_paiva'].map((id) => [id, A.isUnlocked(id) ? 'got' : A.progressOf(id)])); });
async function timelapse(label) {
  const ok = await page.evaluate(() => window.__app.timelapse.openLive());
  if (!ok) { check(false, `${label}: timelapse opens`); return; }
  await page.waitForFunction(() => window.__app.timelapse.replay, null, { timeout: 60000 });
  await page.evaluate(() => window.__app.timelapse.setSpeed(64));
  await page.waitForFunction(() => window.__app.timelapse.replay?.done, null, { timeout: 120000 });
  const r = await page.evaluate(() => { const r = window.__app.timelapse.replay; return { strokes: r.tl.strokes.length, total: Math.round(r.total * 10) / 10 }; });
  await page.screenshot({ path: `${out}/tl-${label.replace(/\W+/g, '-')}.png` });
  await page.evaluate(() => window.__app.timelapse.dialog.close());
  await page.waitForTimeout(200);
  check(r.strokes > 0 && r.total > 0, `${label}: timelapse replays ${r.strokes} strokes (${r.total} s)`);
}
console.log('achievements at start', JSON.stringify(await ach()));

// ---- 1. Päivän battle (ranked): overlays, result button, achievements, no hints ----
await page.evaluate(() => { window.__app.daily.startDaily(true); }); await confirmIfAsked();
await page.waitForFunction(() => window.__app.battle?.opts?.pv === 'daily', null, { timeout: 180000 });
await page.waitForTimeout(800);
await page.keyboard.press('KeyK'); await page.waitForTimeout(300);
check(!(await hint()), 'no tool hint during the daily battle');
await page.keyboard.press('KeyB');
await page.keyboard.down('KeyR'); await page.waitForTimeout(600); await page.keyboard.up('KeyR');
await stroke([[0.12, 0.35], [0.4, 0.4], [0.15, 0.6], [0.42, 0.65]], 1500);
await page.waitForTimeout(400);
check(await page.evaluate(() => !document.querySelector('.pvchip').hidden), 'daily stage chip shows');
await page.evaluate(() => window.__app.battleUI.finish(true));
await page.waitForSelector('#dlgBattleRes[open] .pvres', { timeout: 600000 });
const lab = await page.evaluate(() => document.querySelector('#brAgain').textContent);
check(lab === 'Takaisin', `daily result button says "${lab}"`);
const a1 = await ach();
check(a1.paivan_haaste === 'got' && a1.joka_paiva >= 1, `daily unlocks paivan_haaste, joka_paiva ${a1.joka_paiva}`);
await page.evaluate(() => document.querySelector('#dlgBattleRes').close());
await page.waitForTimeout(400);
await page.evaluate(() => document.querySelector('#dlgDaily')?.close());
await timelapse('daily battle');

// ---- 2. Tyylibattle: the template draws through both drawBattle wrappers ----
await page.evaluate(() => { window.__app.daily.startStyle({ style: 's-throw', word: 'KUPLA', limitMin: 5 }); }); await confirmIfAsked();
await page.waitForFunction(() => window.__app.battle?.opts?.pv === 'style', null, { timeout: 180000 });
await page.evaluate(() => { window.__ov.imgs = 0; });
await page.waitForTimeout(1200);
const tplDraws = await page.evaluate(() => window.__ov.imgs);
check(tplDraws > 0, `style template drawn in the battle overlay (${tplDraws} draws)`);
await page.keyboard.press('KeyT'); await page.waitForTimeout(300);
check(!(await hint()), 'no tool hint during the style battle');
await page.keyboard.press('KeyB');
await page.evaluate(() => window.__app.battleUI.finish(true));
await page.waitForSelector('#dlgBattleRes[open]', { timeout: 600000 });
const lab2 = await page.evaluate(() => document.querySelector('#brAgain').textContent);
check(lab2 === 'Takaisin', `style battle result button says "${lab2}"`);
await page.evaluate(() => document.querySelector('#dlgBattleRes').close());
await page.waitForTimeout(400);
await page.evaluate(() => document.querySelector('#dlgStyleBattle')?.close());

// ---- 3. plain battle: button label back to "Uusi battle", timelapse of the battle ----
await page.evaluate(async () => { const { WRITERS } = await import('./js/rivals/writers.js'); window.__app.battleUI.start({ rivalId: WRITERS[0].id }); }); await confirmIfAsked();
await page.waitForFunction(() => window.__app.battle && !window.__app.battle.opts?.pv, null, { timeout: 180000 });
await page.waitForTimeout(600);
await stroke([[0.1, 0.3], [0.4, 0.35]], 900);
await page.evaluate(() => window.__app.battleUI.finish(true));
await page.waitForSelector('#dlgBattleRes[open]', { timeout: 600000 });
const lab3 = await page.evaluate(() => document.querySelector('#brAgain').textContent);
check(lab3 === 'Uusi battle', `1v1 result button says "${lab3}"`);
await page.evaluate(() => document.querySelector('#dlgBattleRes').close());
await page.waitForTimeout(300);
await timelapse('1v1 battle');

// ---- 4. jam: overlay draws, no hints, achievements ----
await page.evaluate(() => { window.__app.jamUI.start({ limit: 5 }); }); await confirmIfAsked();
await page.waitForFunction(() => window.__app.jam, null, { timeout: 180000 });
await page.evaluate(() => { window.__ov.jam = 0; });
await page.waitForTimeout(1500);
const jamDraws = await page.evaluate(() => window.__ov.jam);
check(jamDraws > 0, `jam overlay drawn (${jamDraws} frames)`);
await page.keyboard.press('KeyC'); await page.waitForTimeout(300);
check(!(await hint()), 'no tool hint during the jam');
await page.keyboard.press('KeyB');
const jb = await page.locator('#view').boundingBox();
const me = await page.evaluate(() => { const a = window.__app, s = a.jam.me, v = a.view, k = a.eng.ppc * v.s; return { x: v.ox + (s.x + s.w * 0.3) * k, y: v.oy + (s.y + s.h * 0.4) * k, w: s.w * 0.4 * k }; });
await page.mouse.move(me.x, me.y); await page.mouse.down(); await page.mouse.move(me.x + me.w, me.y + 20, { steps: 25 }); await page.mouse.up();
await page.evaluate(() => { window.__app.jamUI.finish(false); });
await page.waitForTimeout(400);
await page.evaluate(() => document.querySelector('#jamSkip')?.click());
await page.waitForFunction(() => !window.__app.jam, null, { timeout: 300000 });
await page.waitForTimeout(600);
const a2 = await ach();
check(a2.jamikarpanen === 'got', `jam unlocks jamikarpanen (jamin_kingi: ${a2.jamin_kingi})`);
await page.screenshot({ path: `${out}/jam-result.png` });
await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
await page.waitForTimeout(300);

// ---- 5. tournament: a won tournament unlocks turnausmestari ----
await page.evaluate(() => { const t = window.__app.tournament; t._debug.reset(); t.open(); });
await page.locator('#dlgTourn button', { hasText: 'Aloita turnaus' }).click();
for (let r = 0; r < 3; r++) { await page.evaluate(() => window.__app.tournament._debug.resolve('win', 8.4, 6.1)); await page.waitForTimeout(300); }
const ts = await page.evaluate(() => window.__app.tournament._debug.state());
const a3 = await ach();
check(ts.champion === 'me' && a3.turnausmestari === 'got', `tournament champion unlocks turnausmestari (${ts.champion}, ${a3.turnausmestari})`);
await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
await page.waitForTimeout(300);

// ---- 6. sketchbook: no hints, no tour ----
await page.evaluate(() => window.__app.blackbook.book.open());
await page.waitForTimeout(400);
await page.evaluate(() => window.__app.opastus.hints.show('roller'));
check(!(await hint()), 'no tool hint over the sketchbook');
await page.evaluate(() => window.__app.blackbook.book.close(true));
await page.waitForTimeout(300);

// ---- 7. career mission: no hints, timelapse of the mission ----
await page.evaluate(() => { localStorage.removeItem('sprayer6500:career'); const u = window.__app.ura; u.debug.newCareer('TESTI', 0); u.debug.complete('c1-01', 'c1-02', 'c1-03', 'c1-04'); u.missions.MISSION_BY_ID['c1-05'].params.minScore = 1; u.debug.start('c1-05'); });
await page.waitForTimeout(500);
if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click();
await page.waitForFunction(() => window.__app.career && window.__app.ura.runner.active, null, { timeout: 180000 });
await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
await page.waitForTimeout(800);
await page.keyboard.press('KeyJ'); await page.waitForTimeout(300);
check(!(await hint()), 'no tool hint during a career mission');
await page.keyboard.press('KeyB');
await page.keyboard.down('KeyR'); await page.waitForTimeout(600); await page.keyboard.up('KeyR');
await stroke([[0.25, 0.35], [0.5, 0.6], [0.7, 0.35]], 1500);
await page.waitForTimeout(500);
await timelapse('career mission');
// one stroke counts as a nearly empty wall, so the game asks before the job goes in: do not await the answer
await page.evaluate(() => { window.__app.ura.runner.submit(); });
await page.waitForTimeout(600);
if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click();
await page.waitForTimeout(1500);
await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
await page.waitForTimeout(800);

// ---- positive control: back in the free studio the first brush pick shows its hint ----
// (reload: the career result and hub sit on top otherwise; seen hints and the tour state are stored)
await page.goto(`${base}?studio&opastus`);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.opastus, null, { timeout: 180000 });
await page.waitForTimeout(1500);
const free = await page.evaluate(() => ({ battle: !!window.__app.battle, jam: !!window.__app.jam, career: !!window.__app.career, overlay: window.__app.overlay, tour: window.__app.opastus.tour.active() }));
await page.keyboard.press('KeyK'); await page.waitForTimeout(400);
const h = await hint();
check(h === 'brush', `free studio shows the brush hint (${h}; ${JSON.stringify(free)})`);
await page.screenshot({ path: `${out}/end.png` });

console.log('achievements at end', JSON.stringify(await ach()));
console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
const pass = !fails && !errs.length;
console.log(pass ? 'ALL OK' : `${fails} FAILED`, '· shots in', out);
await browser.close();
process.exit(pass ? 0 : 1);
