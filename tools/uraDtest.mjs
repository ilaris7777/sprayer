// Career builder D end to end: belt picker in the brief (cans, caps, reach per cap),
// the 'kutsu', 'sopimus' and 'luonnos' mission types, the rank-up ceremony and
// achievements, stats and ledger, Oma seinä, and the broke-player path (no soft-lock).
// usage: node uraDtest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const arg = process.argv[2] || '8843';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/shots-urad';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const fail = []; const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) fail.push(msg); };
const ev = (fn, a) => page.evaluate(fn, a);
const wait = (ms) => page.waitForTimeout(ms);
const closeScenes = async () => { for (let i = 0; i < 40 && await page.locator('.ura-scene[open]').count(); i++) { await page.locator('.ura-scene[open] .btn').click(); await wait(60); } };
const closeCeremony = async () => { if (await page.locator('.urad-cer').count()) { await page.locator('.urad-cer .btn').click(); await wait(450); } };
const closeResult = async (shot) => { await page.waitForSelector('.ura-result[open]', { timeout: 60000 }); await wait(1100); if (shot) await page.screenshot({ path: `${out}/${shot}.png` }); await page.locator('.ura-result .btn.accent').click(); await wait(400); };

await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.ura && window.__app.ura.sys, null, { timeout: 180000 });
await ev(() => { localStorage.removeItem('sprayer6500:career'); window.__app.ura.debug.newCareer('DTESTI', 0); window.__app.ura.open(); });
await wait(900); await closeScenes();
check(await page.isVisible('#uradStatsBtn') && await page.isVisible('#uradWallBtn'), 'hub has Tilastot and Oma seinä buttons');

// ---------- 1. belt picker ----------
await ev(() => { const u = window.__app.ura; u.debug.complete('c1-01', 'c1-02', 'c1-03', 'c1-04'); u.missions.MISSION_BY_ID['c1-05'].params.minScore = 1; u.hub.openMission('c1-05'); });
await page.waitForSelector('.ura-brief[open] .urad-belt');
const bp0 = await ev(() => ({ slots: document.querySelectorAll('.urad-slot:not(.empty)').length, rows: document.querySelectorAll('.urad-rtab tr').length, reach: [...document.querySelectorAll('.urad-slot .urad-r')].map((e) => e.textContent) }));
check(bp0.slots === 2 && bp0.rows > 8 && bp0.reach.every((t) => /\d+ m$/.test(t)), `picker: ${bp0.slots} cans on the belt (the job allows two colours), reach per cap table (${bp0.rows - 1} caps), slot reach ${bp0.reach[0]}`);
for (let i = 0; i < 2; i++) { await page.locator('.urad-bagchip:not([disabled])').first().click(); await wait(80); } // more may be carried, and the picker says so
const bpo = await ev(() => ({ slots: document.querySelectorAll('.urad-slot:not(.empty)').length, over: document.querySelectorAll('.urad-slot.over').length, warn: document.querySelector('.urad-belt .ura-warn')?.textContent || '' }));
check(bpo.slots === 4 && bpo.over === 2 && /2/.test(bpo.warn), `over the limit: ${bpo.slots} on belt, ${bpo.over} marked, "${bpo.warn}"`);
// take the first can off, put a skinny on the (new) first slot, click a reach row
await page.locator('.urad-slot:not(.empty) .urad-x').first().click(); await wait(100);
const firstKey = await ev(() => document.querySelector('.urad-slot:not(.empty)').dataset.key);
await page.locator('.urad-slot:not(.empty) .urad-cap').first().selectOption('skinny'); await wait(100);
const bp1 = await ev(() => ({ slots: document.querySelectorAll('.urad-slot:not(.empty)').length, bag: document.querySelectorAll('.urad-bagchip').length, cur: document.querySelector('.urad-rtab tr.cur td')?.textContent }));
check(bp1.slots === 3 && bp1.bag === 1 && bp1.cur === 'Skinny', `picker edits: ${bp1.slots} on belt, ${bp1.bag} back in the bag, focused cap ${bp1.cur}`);
await page.screenshot({ path: `${out}/1-brief-belt.png` });
await page.locator('.ura-brief[open] .ura-brief-btns .btn.accent').click();
await page.waitForFunction(() => window.__app.career && window.__app.ura.runner.active, null, { timeout: 60000 });
const belt = await ev((k) => ({ n: window.__app.cans.length, cap: window.__app.cans.find((c) => `${c.colorId}|${c.line}` === k)?.capId }), firstKey);
check(belt.n === 3 && belt.cap === 'skinny', `mission belt follows the picker: ${belt.n} cans, cap ${belt.cap}`);
await ev(() => { window.__app.ura.runner.abort(); });
await wait(300); if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click();
await closeResult();

// ---------- 2. kutsu (crew invite) ----------
await ev(() => window.__app.ura.registerMissions([{ id: 't-kutsu', chapter: 1, type: 'kutsu', title: 'Testikutsu', giver: 'jonna', district: 'haarala', reward: { money: 5, rep: 10 } }]));
const neon0 = await ev(() => window.__app.ura.career.priceCans('n2', 'neon', 1));
await ev(() => { window.__app.ura.debug.start('t-kutsu'); });
await page.waitForSelector('.urad-kutsu[open]');
const kc = await ev(() => ({ cards: document.querySelectorAll('.urad-kutsu .urad-card').length, off: document.querySelectorAll('.urad-kutsu .urad-card.off').length }));
check(kc.cards === 4 && kc.off === 1, `crew invite shows ${kc.cards} crews, ${kc.off} rival greyed out`);
await page.screenshot({ path: `${out}/2-kutsu.png` });
await page.locator('.urad-kutsu .urad-card[data-id=savykartta] .btn').click();
await closeResult('3-kutsu-result');
const kr = await ev(() => { const c = window.__app.ura.career; return { crew: c.d.crew, flag: c.flag('crew_savykartta'), neon: c.priceCans('n2', 'neon', 1), cans: c.cansOf('n2').length }; });
check(kr.crew === 'savykartta' && kr.flag && kr.neon < neon0 && kr.cans === 1, `joined ${kr.crew}: neon ${neon0} -> ${kr.neon} €, welcome can ${kr.cans}`);
check(await ev(() => !!window.__app.ura.missions.MISSION_TYPES.kutsu.canStart({}, window.__app.ura.career)), 'a second invite is refused (choice is permanent)');

// ---------- 3. rank-up ceremony + achievements ----------
await ev(() => window.__app.ura.debug.give(0, 2300));
await page.waitForSelector('.urad-cer', { timeout: 5000 });
await wait(900);
await page.screenshot({ path: `${out}/4-rankup.png` });
const cer = await ev(() => document.querySelector('.urad-cer-name')?.textContent);
check(cer === 'Writer', `rank-up ceremony shows ${cer}`);
await closeCeremony();
const ach = await ev(async () => { const a = await import('/js/progress/achievements.js'); return { up: a.isUnlocked('nousukiito'), top: a.isUnlocked('legenda') }; });
check(ach.up && !ach.top, 'achievement nousukiito unlocked on rank-up (legenda not yet)');

// ---------- 4. sopimus (sponsor deal) ----------
await ev(() => window.__app.ura.registerMissions([{ id: 't-sopimus', chapter: 1, type: 'sopimus', title: 'Testisopimus', giver: 'raami', district: 'haarala', params: { sponsors: ['routa', 'hohka'] }, reward: { money: 0, rep: 5 } }]));
const cap0 = await ev(() => { const c = window.__app.ura.career; return { p: c.priceCap('skinny'), n: c.capCount('skinny'), mul: c.capLifeMul }; });
await ev(() => { window.__app.ura.debug.start('t-sopimus'); });
await page.waitForSelector('.urad-sopimus[open]');
await page.screenshot({ path: `${out}/5-sopimus.png` });
await page.locator('.urad-sopimus .urad-card[data-id=hohka] .btn').click();
await closeResult();
const sp = await ev(() => { const c = window.__app.ura.career; return { list: c.d.sponsors, p: c.priceCap('skinny'), n: c.capCount('skinny'), mul: c.capLifeMul }; });
check(sp.list.includes('hohka') && sp.p === Math.round(cap0.p * 50) / 100 && sp.mul === 1.25 && sp.n === cap0.n + 2, `signed hohka: cap ${cap0.p} -> ${sp.p} €, life x${sp.mul}, kit +${sp.n - cap0.n} skinny`);
const kit = await ev(() => { const c = window.__app.ura.career, n0 = c.capCount('skinny'); c.setChapter(2); return c.capCount('skinny') - n0; });
check(kit === 2, `chapter start sends the sponsor kit (+${kit} skinny)`);

// ---------- 5. luonnos (blackbook sketch) ----------
await ev(() => { const u = window.__app.ura, c = u.career; u.debug.complete('c1-07'); c.addTool('blackbook'); u.missions.MISSION_BY_ID['c1-14'].params.minScore = 0.3; u.debug.start('c1-14'); });
await wait(400); if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click();
await page.waitForSelector('#bbook:not([hidden]) #uradHandIn', { timeout: 20000 });
check(await ev(() => window.__app.blackbook.book.state.task === 'tagi10' && window.__app.blackbook.book.state.strokes === 0), 'luonnos opens blackbook task tagi10 on an empty spread');
const live = await page.locator('#bbLive').boundingBox();
const mm = (x, y) => [live.x + x / 420 * live.width, live.y + y / 297 * live.height];
const zones = await ev(() => window.__app.blackbook.book.zones());
for (const z of zones.slice(0, 6)) {
  const x0 = z.x + 10, y0 = z.y + 10, h = z.h - 18; let [x, y] = mm(x0, y0);
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 10; i++) { [x, y] = mm(x0 + i * 12, y0 + (i % 2 ? h : 0)); await page.mouse.move(x, y, { steps: 3 }); }
  await page.mouse.up();
}
await page.screenshot({ path: `${out}/6-luonnos.png` });
await page.locator('#uradHandIn').click();
await page.waitForSelector('.ura-result[open]', { timeout: 20000 });
const lr = await ev(() => ({ st: window.__app.ura.career.ms('c1-14').st, score: window.__app.ura.career.ms('c1-14').best, line: document.querySelector('.ura-result .ura-res-line')?.textContent }));
await closeResult('7-luonnos-result');
check(lr.st === 'done' && lr.score > 0, `sketch graded and accepted: ${lr.score} (${lr.line})`);

// ---------- 6. Oma seinä + stats and ledger ----------
await ev(() => { const u = window.__app.ura, c = u.career; c.emit('result', { ok: true, m: u.missions.MISSION_BY_ID['c1-05'], use: { ml: 120 }, res: { score: 7.4 }, money: 30, rep: 20, items: [], unlocked: [], fails: [] }); });
await wait(300); await closeScenes();
await page.locator('#uradStatsBtn').click();
await page.waitForSelector('.urad-stats[open]');
const st0 = await ev(() => ({ tiles: document.querySelectorAll('.urad-tile').length }));
await page.locator('.urad-stats .ura-tab[data-tab=kirjanpito]').click(); await wait(300);
const led = await ev(() => { const x = window.__app.ura.sys.dx(window.__app.ura.career); return { charts: document.querySelectorAll('.urad-chart canvas').length, rows: document.querySelectorAll('.urad-stats .urad-table tr').length, hist: x.hist.length, ranks: x.ranks.map((r) => r.rank), books: Object.keys(x.books) }; });
check(st0.tiles === 8 && led.charts === 2 && led.rows > 5, `stats: ${st0.tiles} tiles, ledger tables ${led.rows} rows, ${led.charts} charts`);
check(led.hist >= 5 && led.ranks.includes(3) && led.books.includes('Palkkiot') && led.books.includes('Sakot'), `ledger history ${led.hist} points, ranks ${led.ranks.join(',')}, categories ${led.books.join(', ')}`);
const cb = await page.locator('.urad-chart canvas').first().boundingBox();
await page.mouse.move(cb.x + cb.width * 0.6, cb.y + cb.height / 2); await wait(150);
check(await page.isVisible('.urad-tip'), 'chart hover shows a readout');
await page.screenshot({ path: `${out}/8-ledger.png` });
await page.locator('.urad-stats .ura-tab[data-tab=arvot]').click(); await wait(200);
check(await ev(() => document.querySelectorAll('.urad-ranks li.got').length) === 4, 'rank history lists 4 reached ranks');
await page.locator('.urad-stats .ura-tab[data-tab=seina]').click(); await wait(600);
const wl = await ev(() => ({ n: document.querySelectorAll('.urad-piece').length, img: document.querySelector('.urad-piece img')?.src.slice(0, 15) }));
check(wl.n === 1 && wl.img === 'data:image/jpeg', `Oma seinä shows ${wl.n} piece`);
await page.screenshot({ path: `${out}/9-oma-seina.png` });
await page.locator('.urad-stats .row.end .btn.accent').click(); await wait(300);

// ---------- 7. broke player: no soft-lock ----------
const sweep = await ev(() => {
  const u = window.__app.ura, c = u.career, sys = u.sys, apu = u.missions.MISSION_BY_ID['d-apu'], bad = [];
  const keep = { money: c.d.money, cans: c.d.inv.cans, ch: c.d.chapter };
  for (const ch of [1, 2, 3, 4, 5, 6, 7]) for (const money of [0, 2.5, 5.8]) for (const ml of [0, 150, 500]) {
    c.d.chapter = ch; c.d.money = money; c.d.inv.cans = ml ? [{ id: 'kx', colorId: 'g0', line: 'matte', ml }] : [];
    const broke = sys.isBroke(c), st = u.missions.missionStatus(apu, c).st;
    const anyPaying = u.missions.MISSIONS.some((m) => sys.startable(c, m));
    if (broke && !['open', 'done'].includes(st)) bad.push(`ch${ch} ${money}€ ${ml}ml: gig ${st}`);
    if (!broke && !(money >= c.priceCans('g0', 'matte', 1) || (ml >= 200 && anyPaying))) bad.push(`ch${ch} ${money}€ ${ml}ml: stuck`);
    if (!broke && ['open', 'done'].includes(st)) bad.push(`ch${ch} ${money}€ ${ml}ml: gig shown when not broke`);
  }
  c.d.money = keep.money; c.d.inv.cans = keep.cans; c.d.chapter = keep.ch;
  return bad;
});
check(!sweep.length, `soft-lock sweep over chapters 1-7, money and paint: ${sweep.length ? sweep.slice(0, 4).join('; ') : 'gig always reachable when broke'}`);
await ev(() => { const u = window.__app.ura, c = u.career; c.d.money = 1.5; c.d.inv.cans = []; c.save(); u.open(); });
await wait(600); await closeScenes();
check(await page.isVisible('.urad-broke.hard #uradApu'), 'broke banner with the quick gig shows on the hub');
await page.screenshot({ path: `${out}/10-broke.png` });
await page.locator('#uradApu').click();
await page.waitForSelector('.ura-brief[open]');
await page.locator('.ura-brief[open] .ura-brief-btns .btn.accent').click();
await page.waitForSelector('.ura-scene[open]'); await closeScenes();
await closeResult();
const after = await ev(() => { const u = window.__app.ura, c = u.career; return { money: c.money, broke: u.sys.isBroke(c), bought: c.buyCans('g0', 'matte', 1), ml: c.totalMl() }; });
check(after.money >= 9 && !after.broke && after.bought && after.ml >= 400, `quick gig pays (${after.money} €), player can buy a can again`);
check(await ev(() => document.querySelector('.urad-broke')?.hidden !== false || !document.querySelector('.urad-broke.hard')), 'banner gone when no longer broke');

console.log('errors:', errors.slice(0, 10));
console.log(fail.length ? `FAILED ${fail.length}` : 'ALL OK');
await browser.close();
process.exit(fail.length || errors.length ? 1 : 0);
