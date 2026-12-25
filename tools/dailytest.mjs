// Päivän battle + Tyylibattle end to end.
// node dailytest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
const arg = process.argv[2] || '8823';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/dailytest';
import { mkdirSync } from 'fs';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${msg}`); if (!c) fails++; };

// a few past days so the calendar and the streak have something to show
await page.addInitScript(() => {
  if (sessionStorage.getItem('pvSeeded')) return; sessionStorage.setItem('pvSeeded', '1');
  const p = (n) => String(n).padStart(2, '0'), k = (o) => { const d = new Date(); d.setDate(d.getDate() - o); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const days = {};
  for (const [o, me, them, res] of [[1, 6.8, 5.9, 'win'], [2, 5.1, 6.2, 'loss'], [3, 7.2, 7.0, 'win'], [5, 4.4, 4.4, 'draw'], [6, 6.0, 5.2, 'win'], [9, 3.9, 6.6, 'loss'], [12, 5.5, 5.0, 'win']])
    days[k(o)] = { me, them, res, done: true, at: Date.now() - o * 864e5 };
  localStorage.setItem('sprayer6500:daily', JSON.stringify({ v: 1, data: { days, best: 3, practice: {} } }));
});
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.daily, null, { timeout: 180000 });

// ---- determinism and helpers ----
const det = await page.evaluate(async () => {
  const D = await import('./js/compete/daily.js');
  const a = D.dailyFor('2026-12-24'), b = D.dailyFor('2026-12-24'), c = D.dailyFor('2026-12-25');
  const same = JSON.stringify({ ...a, writer: a.writer.id }) === JSON.stringify({ ...b, writer: b.writer.id });
  const diff = ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'].some((k) => { const x = D.dailyFor(k); return x.word !== a.word || x.writer.id !== a.writer.id || x.wall !== a.wall; });
  const sunday = D.dailyFor('2026-12-27').writer.rank, monday = D.dailyFor('2026-12-28').writer.rank;
  const days = { '2026-12-22': {}, '2026-12-23': {} };
  return { same, diff, sunday, monday, c: `${c.writer.name} ${c.styleTitle} ${c.word} ${c.wallName} ${c.limitMin} min`, streakOpen: D.streakOf(days, '2026-12-24'), streakBroken: D.streakOf(days, '2026-12-25'), sub: window.__app.daily.subText(), streak: window.__app.daily.streak() };
});
console.log('  25.12.:', det.c, '| menu:', det.sub);
ok(det.same, 'same date gives the same matchup');
ok(det.diff, 'other dates give other matchups');
ok(det.sunday === 4 && det.monday === 0, `sunday king, monday toy (${det.sunday}, ${det.monday})`);
ok(det.streakOpen === 2 && det.streakBroken === 0, 'streak keeps over an unplayed today, breaks after a missed day');
ok(det.streak === 3, `seeded streak (three days in a row) = ${det.streak}`);
ok(await page.locator('.throws [data-go="paivan"]').count() === 1 && await page.locator('.throws [data-go="tyylibattle"]').count() === 1, 'menu entries exist');

// every style battle style is paintable live by the rival (no fallback to the tag)
const styles = await page.evaluate(async () => {
  const { STYLE_POOL } = await import('./js/compete/daily.js'); const { planFor } = await import('./js/rivals/plan.js'); const { WRITERS } = await import('./js/rivals/writers.js');
  const { BY_ID } = await import('./js/lessons/catalog.js');
  const bad = [];
  for (const id of STYLE_POOL) { if (!BY_ID[id]) { bad.push(id + ':missing'); continue; } const p = planFor({ ...WRITERS[3], styles: [id] }, { half: { x: 200, y: 0, w: 200, h: 200 }, limitS: 600, seed: 3, word: 'KAIKU' }); if (p.styleId !== id) bad.push(id); }
  return bad;
});
ok(!styles.length, `style pool paintable (${styles.join(',') || 'all'})`);

// ---- Päivän battle ----
await page.evaluate(() => { window.__app.menu.showMenu?.(); });
await page.waitForTimeout(300);
await page.locator('.throws [data-go="paivan"]').click();
await page.waitForSelector('#dlgDaily[open]');
await page.waitForTimeout(700);
await page.screenshot({ path: `${out}/daily-open.png` });
ok(await page.locator('#dlgDaily .pvc').count() >= 30, 'calendar shows 30 days');
await page.locator('#dlgDaily [data-pv="ranked"]').click();
await page.waitForFunction(() => window.__app.battle && window.__app.battle.opts?.pv === 'daily', null, { timeout: 120000 });
const live = await page.evaluate(() => { const a = window.__app, b = a.battle, m = a.daily.today(); return { wall: a.settings.wall, want: m.wall, style: b.plan.styleId, wantStyle: m.style, cans: a.cans.length, chip: !document.querySelector('.pvchip').hidden, started: !!a.daily.data().days[m.key] }; });
ok(live.style === live.wantStyle, `rival paints the style of the day (${live.style})`);
ok(live.chip && live.started, 'chip shown and the ranked attempt is recorded at start');
await page.waitForTimeout(5000);
await page.screenshot({ path: `${out}/daily-live.png` });
const paint = async () => page.evaluate(async () => {
  const a = window.__app; const { paintNow } = await import('./js/lessons/painter.js');
  const S = []; for (let y = 70; y < 120; y += 2.6) S.push({ can: 0, pts: [[40, y], [150, y]], dist: 20, speed: 38, cap: 'superfat' });
  S.push({ can: 1, pts: [[38, 68], [152, 68], [152, 122], [38, 122], [38, 68]], dist: 10, speed: 20, cap: 'nyfat' });
  paintNow(a.eng, S, [{ colorId: 'c110', capId: 'superfat', line: 'matte' }, { colorId: 'g0', capId: 'nyfat', line: 'matte' }], { settle: 100, log: a.slog });
});
await paint();
await page.evaluate(() => window.__app.battleUI.finish(true));
await page.waitForSelector('#dlgBattleRes[open] .pvres', { timeout: 600000 });
const r1 = await page.evaluate(() => { const a = window.__app, m = a.daily.today(), e = a.daily.data().days[m.key]; return { e, streak: a.daily.streak(), note: document.querySelector('.pvres').innerText, belt: a.beltLock }; });
console.log('  result:', JSON.stringify(r1.e), '|', r1.note.replace(/\n/g, ' '));
ok(r1.e?.done && typeof r1.e.me === 'number', 'ranked result saved');
ok(r1.streak === 4, `streak continues from yesterday (${r1.streak})`);
ok(!r1.belt, 'belt restored after the battle');
await page.screenshot({ path: `${out}/daily-result.png` });
await page.locator('#brAgain').click();
await page.waitForSelector('#dlgDaily[open]');
ok(await page.locator('#dlgDaily [data-pv="ranked"]').count() === 0 && await page.locator('#dlgDaily [data-pv="practice"]').count() === 1, 'second ranked attempt blocked, practice offered');
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/daily-done.png` });
await page.evaluate(() => window.__app.daily.startDaily(true)); // must not start a ranked battle
ok(!(await page.evaluate(() => !!window.__app.battle)), 'startDaily(true) refuses a second ranked try');
await page.locator('#dlgDaily [data-pv="practice"]').click();
await page.waitForFunction(() => window.__app.battle?.opts?.pv === 'practice', null, { timeout: 120000 });
const before = await page.evaluate(() => JSON.stringify(window.__app.daily.data().days[window.__app.daily.today().key]));
await page.evaluate(() => window.__app.battleUI.finish(true));
await page.waitForSelector('#dlgBattleRes[open] .pvres', { timeout: 600000 });
const after = await page.evaluate(() => JSON.stringify(window.__app.daily.data().days[window.__app.daily.today().key]));
ok(before === after, 'practice does not change the ranked result');
await page.evaluate(() => document.querySelector('#dlgBattleRes').close());

// ---- Tyylibattle ----
await page.evaluate(() => window.__app.daily.openStyle());
await page.waitForSelector('#dlgStyleBattle[open]');
await page.locator('#dlgStyleBattle [data-style="s-throw"]').click();
await page.fill('#pvWord', 'kupla');
await page.waitForFunction(() => document.querySelector('#dlgStyleBattle .pvstyles')?.dataset.word === 'KUPLA', null, { timeout: 60000 }).catch(() => {});
ok(await page.locator('#dlgStyleBattle .pvthumb.ready').count() >= 10, 'style previews rendered');
await page.screenshot({ path: `${out}/style-open.png` });
await page.locator('#dlgStyleBattle [data-pv="style"]').click();
await page.waitForFunction(() => window.__app.battle?.opts?.pv === 'style', null, { timeout: 120000 });
const sl = await page.evaluate(() => { const a = window.__app, b = a.battle; return { style: b.plan.styleId, word: b.opts.word, tpl: !!b.opts.tpl, jury: b.opts.jury?.mode, cans: a.cans.map((c) => c.colorId).join(',') }; });
ok(sl.style === 's-throw' && sl.word === 'KUPLA' && sl.tpl && sl.jury === 'style', `style battle set up (${JSON.stringify(sl)})`);
await page.waitForTimeout(6000);
await page.screenshot({ path: `${out}/style-live.png` });
await paint();
await page.evaluate(() => window.__app.battleUI.finish(true));
await page.waitForSelector('#dlgBattleRes[open] .pvres', { timeout: 600000 });
await page.screenshot({ path: `${out}/style-result.png` });
const sh = await page.evaluate(async () => {
  const { load } = await import('./js/shared/storage.js');
  return { hist: load('styleBattles', 1, []).length, battles: load('battles', 1, []).length };
});
ok(sh.hist === 1, 'style battle history saved');
ok(sh.battles === 0, 'daily and style battles stay out of the 1v1 record');
// the style jury looks at the ready letters: the same work, judged with a template it fills and with one it left empty
const jw = await page.evaluate(async () => {
  const { judgeHalf, HALF_P } = await import('./js/compete/battle.js');
  const e = window.__app.eng, L = window.__app.slog.active, k = Math.round(e.ppc / 2), w = Math.floor(200 * e.ppc / k), h = Math.floor(e.H / k), full = new Uint8Array(w * h), bare = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) (e.rgba[(y * k * e.W + x * k) * 4 + 3] > 120 ? full : bare)[y * w + x] = 1;
  const T = (m) => ({ mode: 'style', template: { m, w, h, x: 0, y: 0, ppc: e.ppc / k } });
  const a = judgeHalf(e, HALF_P, L, 0, 0, { mode: 'style' }), b = judgeHalf(e, HALF_P, L, 0, 0, T(full)), c = judgeHalf(e, HALF_P, L, 0, 0, T(bare));
  const part = (v) => v.parts?.muoto.find((p) => p.k === 'template')?.v;
  return { free: a.total, filled: b.total, empty: c.total, refused: !!a.refused, cover: [part(b), part(c)] };
});
console.log('  style jury (no template, filled, empty):', JSON.stringify(jw));
ok(jw.refused || (jw.cover[0] >= 85 && jw.cover[1] <= 30 && jw.empty <= jw.filled && jw.empty <= 5), 'the style jury checks the letter template');

console.log('errors:', errors.slice(0, 10));
ok(!errors.length, 'no console errors');
console.log(fails ? `${fails} FAILED` : 'ALL OK', '| shots in', out);
await browser.close();
process.exit(fails ? 1 : 0);
