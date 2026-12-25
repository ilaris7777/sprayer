// Nothing gets lost, in the real game: old saves, a full localStorage, a broken career, the career file,
// and the unfinished wall over a reload, a killed browser, another wall and a lesson.
// Usage: node tallennustest.mjs [port] [folder for pictures]
import { chromium } from 'playwright';
import { mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execSync } from 'node:child_process';
const port = process.argv[2] || 8765, out = process.argv[3] || '/tmp/tallennus-kuvat', url = `http://127.0.0.1:${port}/index.html`;
mkdirSync(out, { recursive: true });
const opts = { executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'], viewport: { width: 1366, height: 768 }, acceptDownloads: true };
setTimeout(() => { console.log('FAIL the test took over 9 minutes'); process.exit(1); }, 560e3).unref();
let bad = 0; const check = (ok, text) => { console.log(`${ok ? 'OK ' : 'FAIL'} ${text}`); if (!ok) bad++; };
const errors = [];
const up = async (page, q = '?studio') => {
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errors.push(m.text()); });
  await page.goto(url + q); await ready(page);
};
const ready = (page) => page.waitForFunction(() => window.__app?.eng && window.__app.turva && document.getElementById('loading').hidden, null, { timeout: 180000 });
const dir = mkdtempSync(`${tmpdir()}/tallennus-`);
let ctx = await chromium.launchPersistentContext(dir, opts), page = ctx.pages()[0];
const counted = (p) => p.evaluate(async () => { const s = (await import('./js/progress/achievements.js')).stats(); return `${s.strokes}/${Math.round(s.ml)}/${s.drips}/${s.walls}`; });
const print = (p) => p.evaluate(async () => { const { look, tileCount } = await import('./js/tallennus/laatat.js'), e = window.__app.eng; const h = []; for (let k = 0; k < tileCount(e); k++) h.push(look(e, k)); return { n: h.filter(Boolean).length, h: h.join(), strokes: window.__app.stats.strokes, log: window.__app.slog.n, masks: window.__app.masks.length, wall: window.__app.settings.wall, seed: window.__app.settings.wallSeed, belt: window.__app.cans.map((c) => c.colorId + Math.round(c.fill)).join() }; });
const stroke = async (p, x0, y0, x1, y1) => { const b = await p.locator('#view').boundingBox(); await p.mouse.move(b.x + b.width * x0, b.y + b.height * y0); await p.mouse.down(); await p.mouse.move(b.x + b.width * x1, b.y + b.height * y1, { steps: 25 }); await p.mouse.up(); };
const back = (p) => p.waitForFunction(() => window.__app.stats.strokes > 0 && document.getElementById('loading').hidden, null, { timeout: 60000 }).catch(() => {}); // the saved wall is up again
const kept = (p) => p.waitForFunction(() => { const w = window.__app.turva.wall; return w.current && !w.unsaved && w.list.some((x) => x.id === w.current); }, null, { timeout: 60000 });

// ---- the unfinished wall ----
await up(page);
await page.keyboard.down('KeyR'); await page.waitForTimeout(900); await page.keyboard.up('KeyR');
await stroke(page, 0.2, 0.3, 0.7, 0.5); await stroke(page, 0.7, 0.3, 0.3, 0.7);
await page.keyboard.press('KeyT'); await stroke(page, 0.2, 0.8, 0.6, 0.8); await page.keyboard.press('KeyB');
await page.evaluate(() => window.__app.setTool('spray')); await stroke(page, 0.3, 0.75, 0.5, 0.85);
await page.waitForFunction(() => !window.__app.eng.drips.length && window.__app.press == null, null, { timeout: 60000 }).catch(() => {});
await kept(page); await page.waitForTimeout(900); const a = await print(page), ca = await counted(page); await page.screenshot({ path: `${out}/seina-ennen.png` });
check(a.n > 5 && a.strokes >= 3, `painted: ${a.n} tiles, ${a.strokes} strokes, ${a.masks} masks`);
await page.reload(); await ready(page); await page.waitForFunction(() => window.__app.stats.strokes > 0, null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(900); let b = await print(page); await page.screenshot({ path: `${out}/seina-jalkeen.png` });
check(b.h === a.h && b.strokes === a.strokes && b.log === a.log && b.masks === a.masks && b.belt === a.belt, `reload: the same wall (${b.n} tiles, ${b.log} strokes, ${b.masks} masks, belt ${b.belt === a.belt ? 'same' : 'changed'})`);
const cb = await counted(page); check(ca === cb, `achievements count the wall once: ${ca} and ${cb} (strokes/ml/runs/walls)`);
// a stroke right before the tab closes
await stroke(page, 0.6, 0.2, 0.8, 0.35); await page.waitForTimeout(300); const cut = await print(page);
await page.close({ runBeforeUnload: false }); page = await ctx.newPage(); await up(page); await back(page); await page.waitForTimeout(400); b = await print(page);
check(b.strokes === cut.strokes && b.n >= cut.n, `closed 0.3 s after a stroke: ${b.strokes}/${cut.strokes} strokes, ${b.n}/${cut.n} tiles`);
// the browser is killed in the middle
await stroke(page, 0.15, 0.2, 0.3, 0.6); await kept(page); await page.waitForTimeout(3500); await kept(page); const k0 = await print(page);
try { execSync(`pkill -9 -f 'user-data-dir=${dir}'`); } catch { /* pkill saw its own shell go */ } await new Promise((r) => setTimeout(r, 1500));
ctx = await chromium.launchPersistentContext(dir, opts); page = ctx.pages()[0]; await up(page, ''); await back(page); await page.waitForTimeout(400); b = await print(page);
check(b.h === k0.h, `after a crash the wall is the same (${b.n}/${k0.n} tiles)`);
check((await page.textContent('#menu [data-go=free] small')).startsWith('Jatka maalausta'), 'the menu says Jatka maalausta');
await page.evaluate(() => window.__app.menu.openSpots()); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}/spotit.png` });
check(await page.locator('#spGrid .kesken').count() === 1, 'the unfinished wall is the first card');
// another wall, then back
await page.locator('#spGrid .spcard:not(.kesken) .pv').first().click(); await page.waitForTimeout(400);
const ask = await page.evaluate(() => (document.getElementById('dlgConfirm').open ? document.getElementById('cfText').textContent : '')); check(/keskeneräisiin/.test(ask), `a fresh wall asks: ${ask.slice(0, 50)}`);
await page.click('#cfYes'); await page.waitForFunction(() => window.__app.stats.strokes === 0 && document.getElementById('spots').hidden && document.getElementById('loading').hidden, null, { timeout: 60000 }); await page.waitForTimeout(500);
check((await print(page)).n === 0, 'the fresh wall is empty');
await page.evaluate(() => window.__app.menu.openSpots()); await page.waitForTimeout(600); await page.locator('#spGrid .kesken .pv').first().click();
await page.waitForFunction(() => window.__app.stats.strokes > 0 && document.getElementById('spots').hidden, null, { timeout: 60000 }); await page.waitForTimeout(400); b = await print(page);
check(b.h === k0.h && b.wall === k0.wall, 'the unfinished wall opens from its card, the same as it was');
// a lesson never goes in
const before = await page.evaluate(() => JSON.stringify(window.__app.turva.wall.list.map((w) => [w.id, w.rev])));
await page.evaluate(async (LESSON) => { const a = window.__app; const p = a.learn.start(LESSON); await new Promise((r) => setTimeout(r, 1200)); document.getElementById('dlgConfirm').open && document.getElementById('cfYes').click(); await p; a.learn._auto?.(); }, 'p3-routa').catch((e) => console.log('lesson', e.message));
await page.waitForTimeout(3500); const inLesson = await page.evaluate(() => ({ on: !!window.__app.lesson, list: window.__app.turva.wall.list.length, cur: window.__app.turva.wall.current }));
check(inLesson.on && !inLesson.cur && inLesson.list === JSON.parse(before).length, `lesson ${inLesson.on ? 'runs' : 'did not start'}: nothing of it is kept`);
await page.evaluate(() => { window.__app.learn.quit(false); window.__app.menu.openSpots(); }); await page.waitForTimeout(500); await page.locator('#spGrid .kesken .pv').first().click();
await page.waitForFunction(() => window.__app.stats.strokes > 0 && document.getElementById('spots').hidden && window.__app.turva.wall.current, null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(400); b = await print(page);
check(b.h === k0.h, 'after the lesson the unfinished wall is still there');
await ctx.close();

// ---- the career: full localStorage ----
const browser = await chromium.launch(opts); let c2 = await browser.newContext(opts); page = await c2.newPage(); await up(page);
await page.evaluate(() => { window.__app.ura.debug.newCareer('KIVI', 0); window.__app.ura.debug.give(500, 0); });
await page.evaluate(() => { let s = 'x'.repeat(1 << 20); for (let i = 0; s.length; i++) { try { localStorage.setItem(`muu${i}`, s); } catch { s = s.slice(0, s.length >> 1); } } });
const money = await page.evaluate(() => { const c = window.__app.ura.career; c.addMoney(1234, 'testi'); for (let i = 0; i < 40; i++) c.addNote(`muisto ${i}`); return [c.save(), c.money]; });
await page.waitForTimeout(700); const toast = await page.textContent('#toast'); check(money[0] === 'varalla' && /täynnä/.test(toast), `full: save() says ${money[0]}, the player reads "${toast}"`);
await page.evaluate(() => window.__app.ura.open()); await page.waitForTimeout(700); await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); window.__app.ura.hub.showSlots(); }); await page.waitForTimeout(700); await page.screenshot({ path: `${out}/paikat.png` });
await page.reload(); await ready(page); let m = await page.evaluate(() => window.__app.ura.state.loadCareer(0)?.money); check(m === money[1], `full, next start: ${m} / ${money[1]}`);
await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('muu')) localStorage.removeItem(k); }); await page.reload(); await ready(page);
m = await page.evaluate(() => [window.__app.ura.state.loadCareer(0)?.money, JSON.parse(localStorage.getItem('sprayer6500:career')).data.slots[0].money]); check(m[0] === money[1] && m[1] === money[1], `room again: back in localStorage (${m})`);
// ---- many unfinished walls: the game never throws one away by itself ----
await page.evaluate(async () => { const { put } = await import('./js/shared/idb.js'); for (let i = 0; i < 6; i++) await put('walls', `vanha${i}`, { id: `vanha${i}`, v: 1, rev: 1, created: 1, saved: 1e12 + i, wall: 'buff', seed: 500 + i, label: `Vanha ${i}`, W: 1, H: 1, ppc: 6, stats: { strokes: 1 } }); });
await page.reload(); await ready(page); await stroke(page, 0.3, 0.3, 0.5, 0.5); await kept(page);
const rows = await page.evaluate(async () => { const { tx } = await import('./js/shared/idb.js'); return tx(['walls'], 'readonly', (s) => s('walls').count()); });
await page.evaluate(() => window.__app.menu.openSpots()); await page.waitForTimeout(600); const few = await page.locator('#spGrid .kesken').count(); await page.screenshot({ path: `${out}/monta.png` });
await page.click('#spGrid >> text=Näytä vanhemmat'); check(rows === 7 && few === 3 && await page.locator('#spGrid .kesken').count() === 7, `seven unfinished walls: ${rows} kept, ${few} shown first, the rest behind a button`);
await page.evaluate(() => window.__app.menu.closeMenu?.()); await page.reload(); await ready(page);
// ---- broken ----
await page.evaluate(() => window.__app.ura.state.loadCareer(0).save()); await page.waitForTimeout(2200);
await page.evaluate(() => { const t = localStorage.getItem('sprayer6500:career'); localStorage.setItem('sprayer6500:career', t.slice(0, t.length / 2)); });
await page.reload(); await ready(page); await page.waitForTimeout(1700); m = await page.evaluate(() => [window.__app.ura.state.loadCareer(0)?.money, document.getElementById('toast').textContent]);
check(m[0] === money[1] && /varmuuskopio/.test(m[1]), `broken save: money ${m[0]}, "${m[1]}"`);
// ---- file: out, and into another browser ----
const slots = async (p) => { await p.evaluate(() => { window.__app.ura.open(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); window.__app.ura.hub.showSlots(); }); await p.waitForTimeout(500); };
await slots(page); const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.ura-slot >> text=Vie tiedostoon')]); const file = await dl.path(), name = dl.suggestedFilename(), text = readFileSync(file, 'utf8');
check(/^sprayer6500-ura-kivi-/.test(name) && JSON.parse(text).ura.tag === 'KIVI', `out: ${name}, ${text.length} characters`);
const c3 = await browser.newContext(opts), p3 = await c3.newPage(); await up(p3); await p3.evaluate(() => window.__app.ura.debug.newCareer('MURU', 1)); await slots(p3);
const give = async (slot, body) => { const [fc] = await Promise.all([p3.waitForEvent('filechooser'), p3.locator('.ura-slot').nth(slot).locator('text=Tuo tiedostosta').click()]); await fc.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(body) }); await p3.waitForTimeout(500); };
const tags = () => p3.evaluate(() => window.__app.ura.state.slotSummaries().map((s) => s.tag || '-').join());
await give(0, text); check(await tags() === 'KIVI,MURU,-', `in: ${await tags()}`);
const same = await p3.evaluate((t) => JSON.stringify(window.__app.ura.state.loadAll().slots[0]) === JSON.stringify(JSON.parse(t).ura), text); check(same, 'the career is the same after the trip');
await give(1, text); const q = await p3.evaluate(() => document.getElementById('dlgConfirm').open && document.getElementById('cfText').textContent); check(/MURU/.test(q), `asks before replacing: ${q}`); await p3.screenshot({ path: `${out}/korvaa.png` });
await p3.click('#dlgConfirm button[value=no]'); await p3.waitForTimeout(300); check(await tags() === 'KIVI,MURU,-', 'no: nothing changed');
await give(2, text.slice(0, -30)); check(await tags() === 'KIVI,MURU,-', `a broken file: "${await p3.textContent('#toast')}"`);
await give(1, text); await p3.click('#cfYes'); await p3.waitForTimeout(400); check(await tags() === 'KIVI,KIVI,-', 'yes: replaced');
// ---- old saves ----
const old = JSON.parse(readFileSync(new URL('../tests/fixtures/vanhat-tallennukset.json', import.meta.url), 'utf8'));
for (const [ver, store] of Object.entries(old)) {
  const c = await browser.newContext(opts), p = await c.newPage(); await p.addInitScript((s) => { if (!localStorage.length) for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, store); await up(p, '');
  const d = JSON.parse(store['sprayer6500:career']).data, r = await p.evaluate(() => { const c = window.__app.ura.state.loadCareer(0); return { money: c.money, cans: c.d.inv.cans.length, rank: c.d.rank, tag: c.tag, n: Object.keys(c.d.missions).length, belt: window.__app.cans.length, writer: window.__app.settings.writer, saved: c.save() }; });
  const o = d.slots[0]; check(r.money === o.money && r.cans === o.inv.cans.length && r.rank === o.rank && r.tag === o.tag && r.n === Object.keys(o.missions).length && r.writer === 'KIVI' && r.saved === true, `old save ${ver}: ${JSON.stringify(r)}`); await c.close();
}
check(!errors.length, `no errors ${errors.slice(0, 4).join(' | ')}`);
await browser.close(); console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
