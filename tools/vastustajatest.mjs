// The opponents as a player meets them: the battle picker on small screens, Escape in the jam and tournament set-ups,
// a career battle against Halla (level, target, her remark), a painted career battle to the end, a jam in the career.
//   node vastustajatest.mjs <port> [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const port = process.argv[2] || '8939', out = process.argv[3] || '/tmp/vastustajat'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }); page.setDefaultTimeout(180000);
const errors = [], fails = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
const ok = (c, msg) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${msg}`); if (!c) fails.push(msg); };
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
await page.waitForFunction(() => window.__app?.ura && window.__app.eng && window.__app.jamUI);

// ---- the picker ----
for (const [w, h] of [[1366, 768], [1600, 900]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(() => window.__app.battleUI.open()); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const d = document.querySelector('#dlgBattle'), b = document.querySelector('#btStart').getBoundingClientRect(); return { fits: d.scrollHeight <= d.clientHeight + 2, low: b.bottom <= innerHeight, cards: d.querySelectorAll('.btcard').length, cut: [...d.querySelectorAll('.btcard b, .btinfo p')].filter((e) => e.scrollWidth > e.clientWidth + 1).length }; });
  ok(r.fits && r.low && !r.cut && r.cards === 18, `${w}x${h}: every writer and the start button without scrolling ${JSON.stringify(r)}`);
  await page.screenshot({ path: `${out}/valinta-${w}.png` });
  await page.keyboard.press('Escape');
}
await page.setViewportSize({ width: 1366, height: 768 });
// ---- Escape in the set-ups ----
for (const go of ['jam', 'turnaus']) {
  await page.evaluate(() => window.__app.menu.showMenu()); await page.waitForTimeout(300);
  await page.evaluate((go) => { const b = document.querySelector(`.throws [data-go="${go}"]`) || document.querySelector(`[data-go="${go}"]`); b.click(); }, go); await page.waitForSelector(go === 'jam' ? '#dlgJam[open]' : '#dlgTourn[open]');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__app.menu.isOpen() && !document.querySelector('dialog[open]')), `Escape from the ${go} set-up returns to the main menu`);
}
await page.evaluate(() => window.__app.menu.closeMenu?.() ?? 0);

// ---- a career battle ----
await page.evaluate(() => {
  localStorage.removeItem('sprayer6500:career'); const u = window.__app.ura; u.debug.newCareer('KIVI', 0); const c = u.career; u.debug.give(8000, 6000);
  for (const t of u.economy.TOOLS) c.addTool(t.id, 20); for (const id of ['g7', 'g0', 'c110', 'c126', 'c102']) c.addCan(id, 'matte', 3);
  c.setChapter?.(5); (c.d.rivals ||= {}).halla = { w: 1, l: 2, last: 'l', weak: 'muoto', mood: 0 }; c.save(); u.open();
});
const scenes = async () => { for (let i = 0; i < 40; i++) { if (await page.locator('.ura-scene[open]').count()) await page.locator('.ura-scene .btn').first().click().catch(() => {}); else if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click().catch(() => {}); await page.waitForTimeout(100); if (await page.evaluate(() => !!(window.__app.battle || window.__app.jam))) return true; } return false; };
const start = async (id) => { await page.evaluate((id) => { const u = window.__app.ura, m = u.missions.MISSION_BY_ID[id]; m.requires = {}; for (const k of ['show', 'route', 'trial']) delete m[k]; u.debug.start(id); }, id); for (let i = 0; i < 6 && !(await scenes()); i++); };
await start('c5-07');
await page.waitForTimeout(1200);
const b = await page.evaluate(() => { const b = window.__app.battle; return b && { rival: b.w.id, skill: b.w.skill, ch: b.w.ch, target: b.target, hand: b.plan.skill, style: b.plan.styleId, line: b.line, shout: document.querySelector('.btshout.on')?.innerText }; });
console.log('    ', JSON.stringify(b));
ok(b?.rival === 'halla' && b.ch === 5 && b.skill > 0.75 && b.target > 7 && b.target < 7.9, 'Halla has grown to chapter 5 and aims near its bar');
ok(!!b?.line && b.shout?.includes(b.line), 'Halla has noticed the weak side and says so');
await page.screenshot({ path: `${out}/halla-alku.png` });
// the player paints an honest piece with the same engine (another writer's plan on the left half), then the jury
const r = await page.evaluate(async () => {
  const app = window.__app, { planFor } = await import('./js/rivals/plan.js'), { WRITER_BY_ID } = await import('./js/rivals/writers.js'), { paintNow } = await import('./js/lessons/painter.js'), { HALF_P } = await import('./js/compete/battle.js');
  const p = planFor({ ...WRITER_BY_ID.vorna, sign: null, styles: ['s-blockc'], skill: 0.95 }, { half: HALF_P, limitS: 600, seed: 4, word: 'KIVI' });
  paintNow(app.eng, p.strokes, p.cans, { settle: 300, log: app.slog, wobble: 0.05, seed: 4 });
  let got = null; const off = app.on((w) => { if (w?.battleDone) got = w.battleDone; }); app.battleUI.finish(false);
  for (let i = 0; i < 1500 && !got; i++) await new Promise((r) => setTimeout(r, 100)); off?.();
  return got && { res: got.res, me: got.me, them: got.them, letters: got.verdict?.tech?.letters, ceiling: got.verdict?.ceiling, style: got.style };
});
console.log('    ', JSON.stringify(r));
ok(r?.res === 'win' && r.me > r.them, `an honest clean piece beats Halla ${r?.me}–${r?.them}`);
ok(r && r.them >= 6.3 && r.them <= 8.2, `Halla paints near her target (${r?.them})`);
await page.waitForSelector('#dlgBattleRes[open]'); await page.waitForTimeout(600); await page.screenshot({ path: `${out}/halla-tulos.png` });
await page.click('#brClose'); await page.waitForTimeout(1500);
for (let i = 0; i < 20 && await page.locator('dialog[open]').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }

// ---- a career jam: the mission card must not cover the first slot's name ----
await start('sk-runot-3'); await page.waitForTimeout(1500);
const j = await page.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), j = window.__app.jam, h = document.querySelector('.ura-hud:not([hidden])')?.getBoundingClientRect(); return j && { theme: j.theme, hud: j.hud, seen: !!h, low: !!h && h.left - st.left < 40 && h.top - st.top > st.height / 2, rivals: j.rivals.map((x) => [x.w.id, x.w.ch, x.plan.styleId, x.plan.skill]), toast: document.querySelector('#toast.on')?.getBoundingClientRect().toJSON(), bar: document.querySelector('#jamBar').getBoundingClientRect().toJSON() }; });
console.log('    ', JSON.stringify(j));
ok(j && j.rivals.every((x) => x[1] === 5), 'the jam writers have grown with the chapter'); ok(j?.seen && j.low === !!j.hud, `the mission card does not cover a slot's name (card ${j?.low ? 'bottom left, name lifted' : 'away from the names'})`);
ok(j && (!j.toast || j.toast.top >= j.bar.bottom), 'the start message is below the jam bar');
await page.evaluate(() => window.__app.jamUI.focusAll()); await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/jam.png` });
await page.evaluate(() => { window.__app.jamUI.quit?.(); }); await page.waitForTimeout(400);
ok(!errors.length, `no page errors ${errors.slice(0, 3).join(' | ')}`);
console.log(fails.length ? `FAIL ${fails.length}: ${fails.join('; ')}` : 'ALL OK'); await browser.close(); process.exit(fails.length ? 1 : 0);
