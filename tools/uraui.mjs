// Career through the real UI: every mission type must put its wall in front of the
// player, and leaving a mission must leave nothing running. node uraui.mjs [port] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const port = process.argv[2] || '8765', out = process.argv[3] || '/tmp/uraui'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
let fails = 0; const ok = (c, name, extra = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', name, extra); };
const wait = (ms) => page.waitForTimeout(ms);
await page.addInitScript(() => setInterval(() => document.querySelector('.urad-cer button')?.click(), 200)); // the rank-up ceremony is tested elsewhere
await page.goto(`http://127.0.0.1:${port}/index.html?opastus`); // ?opastus: the first-run tour is on, as for a real player
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.ura, null, { timeout: 180000 });
const scenes = async () => { for (let i = 0; i < 40 && await page.locator('.ura-scene[open]').count(); i++) { await page.locator('.ura-scene[open] .btn').last().click(); await wait(80); } };
const onWall = () => page.evaluate(() => { const r = document.querySelector('#stage').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width * 0.55, r.top + r.height * 0.45); return { id: e?.id || e?.className || e?.tagName, hub: !document.querySelector('#uraHub').hidden, menu: !document.querySelector('#menu').hidden }; });

await page.locator('#menu .throw', { hasText: 'Urapolku' }).first().click(); await wait(800);
await page.locator('.ura-slots input').first().fill('KIVI');
await page.locator('.ura-slots .btn.accent', { hasText: 'Aloita ura' }).first().click(); await wait(1500);
await scenes(); await wait(3000);
ok(!(await page.locator('#opTour').count()), 'the studio tour does not open over the career map');
await page.evaluate(() => window.__app.ura.debug.complete('c1-01')); await page.evaluate(() => window.__app.ura.hub.render());
// exam from its card and brief
await page.locator('.ura-mcard', { hasText: 'Tentti: ravista ja testaa' }).first().click(); await wait(500);
await page.locator('.ura-brief[open] .ura-brief-btns .btn.accent').click();
await page.waitForFunction(() => window.__app.lesson, null, { timeout: 120000 }); await wait(1500);
let w = await onWall(); ok(!w.hub && !w.menu && w.id === 'view', 'exam: the lesson wall is in front of the player', JSON.stringify(w));
const t0 = await page.evaluate(() => window.__app.ura.runner.active?.elapsed || 0); await wait(1500);
ok(await page.evaluate((t) => window.__app.ura.runner.active.elapsed > t, t0), 'exam: the mission clock runs');
const boxes = await page.evaluate(() => { const a = document.querySelector('.ura-hud').getBoundingClientRect(), c = document.querySelector('.lcard, #lessonCard, .lesson-card'); const b = c?.getBoundingClientRect(); return { cls: c?.className || c?.id, hit: !!b && !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top) }; });
ok(!boxes.hit, 'exam: the mission bar does not cover the lesson card', JSON.stringify(boxes));
await page.screenshot({ path: `${out}/exam.png` });
// other modes and wall changes wait
await page.evaluate(() => document.querySelector('#newWall').click()); await wait(300);
ok(!(await page.locator('#dlgConfirm[open]').count()) && await page.evaluate(() => !!window.__app.lesson), 'new wall is refused during a mission');
await page.evaluate(() => { window.__app.ura.runner.abort(); }); await wait(400); await page.locator('#dlgConfirm .accent').click(); await wait(600);
if (await page.locator('.ura-result[open]').count()) await page.locator('.ura-result .btn.accent').click();
await wait(500); ok(await page.evaluate(() => !window.__app.lesson && !window.__app.ura.runner.active), 'exam abort leaves no lesson running');
// career battle: abort stops it
const battleId = await page.evaluate(() => { const u = window.__app.ura; const m = [...u.missions.MISSIONS || []].find((x) => x.type === 'battle'); return m?.id || null; });
if (battleId) {
  await page.evaluate((id) => { const u = window.__app.ura; const c = u.state.getCareer(); const need = (i, seen = new Set()) => { const m = u.missions.MISSION_BY_ID[i]; for (const r of m.requires?.missions || []) if (!seen.has(r)) { seen.add(r); need(r, seen); } return seen; }; u.debug.complete(...need(id)); c.d.rep = Math.max(c.d.rep, 5000); u.debug.give(500, 0); u.open(); }, battleId);
  await wait(500); await scenes();
  await page.evaluate((id) => { window.__app.ura.hub.startMission(id, {}); }, battleId);
  await page.waitForFunction(() => window.__app.battle || document.querySelector('#dlgConfirm[open]'), null, { timeout: 60000 }).catch(() => {});
  if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').click();
  await page.waitForFunction(() => window.__app.battle, null, { timeout: 60000 }).catch(() => {});
  await wait(1200); w = await onWall(); ok(!w.hub && !w.menu && w.id === 'view', `battle ${battleId}: the wall is in front of the player`, JSON.stringify(w));
  await page.evaluate(() => { window.__app.ura.runner.abort(); }); await wait(400); await page.locator('#dlgConfirm .accent').click(); await wait(800);
  ok(await page.evaluate(() => !window.__app.battle && !window.__app.ura.runner.active), 'battle abort stops the battle');
} else ok(false, 'a battle mission exists');
// ---------- the career screens in both window sizes: board, brief, choice, result, shop, notebook ----------
const small = () => page.evaluate(() => { // text under 12 px, cut text and text outside the window
  const bad = []; for (const e of document.querySelectorAll('.ura-hub:not([hidden]) *, dialog[open] *')) {
    if (!e.offsetParent || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    if (parseFloat(cs.fontSize) < 12) bad.push(`small ${e.className}`); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) bad.push(`outside ${e.className} ${e.textContent.slice(0, 20)}`);
    if (e.scrollWidth > e.clientWidth + 1 && cs.display !== 'inline' && cs.textOverflow !== 'ellipsis' && cs.overflowX !== 'visible') bad.push(`cut ${e.className} ${e.textContent.slice(0, 20)}`);
  } return [...new Set(bad)].slice(0, 4).join(', ');
});
const shut = async () => { await scenes(); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await wait(200); await scenes(); };
const DUMMY = () => { // a full city: open jobs in every lane, as the finished career has
  const u = window.__app.ura, L = [], sp = [['haarala', 'haarala-paja'], ['ratavarsi', 'rata-tunneli'], ['satama', 'satama-kontti'], ['tehdas', 'tehdas-tiili']];
  for (let i = 0; i < 24; i++) { const [district, spot] = sp[i % 4], lane = ['oppi', 'sivu', 'arvo', 'toisto'][i % 4]; L.push({ id: `t-ui-${i}`, chapter: 3, type: ['jury', 'tilaus', 'jam', 'mentori'][i % 4], title: `Koekeikka numero ${i + 1}`, giver: 'raami', district, spot, lane, optional: true, brief: 'Koekeikka.', params: { minScore: 6, lesson: 'p1-viiva', wall: 'buff' }, reward: { money: 40, rep: 10 }, requires: i > 15 ? { missions: [`t-ui-${i - 1}`] } : {} }); }
  u.missions.registerMissions(L); u.debug.newCareer('KIVI', 0); const c = u.career; for (let i = 1; i < 8; i++) c.d.seen['ch' + i] = 1;
  for (const m of u.missions.MISSIONS) if (m.chapter < 4 && !m.repeat && !m.daily && !m.chain && !m.id.startsWith('t-ui')) c.setMs(m.id, { st: 'done', done: 1, best: 7.2, at: Date.now() - 1e6 });
  c.d.crew = 'yovuoro'; c.setChapter(4); for (const d of ['haarala', 'ratavarsi', 'satama', 'tehdas']) c.unlock('districts', d); u.debug.give(300, 2600); u.debug.route('crew'); Object.assign(c.d.picks, { 'c2-v1': 'kuva' }); c.addTool('suojain'); c.save();
};
await shut(); await page.evaluate(() => { window.__app.ura.debug.newCareer('KIVI', 0); window.__app.ura.open(); }); await wait(700); await scenes();
const fresh = await page.evaluate(() => ({ next: document.querySelectorAll('.ura-next').length, go: document.querySelector('.ura-next .btn')?.textContent || '', rows: document.querySelectorAll('.ura-mcard').length })); ok(fresh.next === 1 && fresh.go && fresh.rows < 12, 'fresh career: one next job on top and a short board', JSON.stringify(fresh));
await page.evaluate(DUMMY);
for (const [W0, H0] of [[1366, 768], [1920, 1080]]) {
  const at = `${W0}x${H0}`; await page.setViewportSize({ width: W0, height: H0 }); await page.evaluate(() => window.__app.ura.open()); await wait(600); await shut();
  const b0 = await page.evaluate(() => { const b = document.querySelector('.ura-board'), t0 = performance.now(); window.__app.ura.hub.render(); return { ms: Math.round(performance.now() - t0), rows: document.querySelectorAll('.ura-mcard').length, lanes: document.querySelectorAll('.ura-lane').length, wide: b.scrollWidth > b.clientWidth + 1, next: !!document.querySelector('.ura-next .btn') }; });
  ok(b0.lanes >= 5 && b0.rows >= 16 && b0.rows < 40 && !b0.wide && b0.next, `${at} board: lanes, open jobs in view, nothing wider than its place`, JSON.stringify(b0)); let bad = await small(); ok(!bad, `${at} board: no small or cut text`, bad);
  await page.screenshot({ path: `${out}/board-${W0}.png` });
  const f0 = await page.locator('.ura-foldb').count(); if (f0) { const n0 = await page.locator('.ura-mcard').count(); await page.locator('.ura-foldb').first().click(); await wait(150); ok(await page.locator('.ura-mcard').count() > n0, `${at} board: a fold opens the locked or done jobs`); await page.locator('.ura-foldb').first().click(); await wait(150); } else ok(false, `${at} board: folds exist`);
  const dist = await page.evaluate(() => { const D = window.__app.ura.world.DISTRICT_BY_ID, c = window.__app.ura.career; return window.__app.ura.missions.MISSIONS.filter((m) => m.daily && window.__app.ura.missions.missionStatus(m, c).st === 'open').every((m) => c.isUnlocked('districts', m.district) || D[m.district].chapter <= c.d.chapter); }); ok(dist, `${at} daily jobs stay in open districts`);
  // every kind of job: the start button is in the window at once
  const ids = await page.evaluate(() => { const seen = {}, u = window.__app.ura; for (const m of u.missions.MISSIONS) if (!m.id.startsWith('t-ui') && m.chapter <= 5 && !(m.route && m.route !== 'crew')) (seen[m.type] ||= []).push(m); return Object.values(seen).map((l) => l.sort((a, b) => (b.brief || '').length + JSON.stringify(b.lines || []).length - (a.brief || '').length - JSON.stringify(a.lines || []).length)[0].id); });
  const off = []; for (const id of ids) {
    await page.evaluate((id) => { const u = window.__app.ura; u.hub.openMission(id); }, id); if (!await page.waitForSelector('.ura-brief[open]', { timeout: 5000 }).catch(() => null)) { off.push(`${id} did not open`); continue; }
    await wait(120); const r = await page.evaluate(() => { const d = document.querySelector('.ura-brief[open]'), g = d.querySelectorAll('.ura-brief-btns .btn.accent'), x = g[0].getBoundingClientRect(), y = d.getBoundingClientRect(), t = document.elementFromPoint(x.x + x.width / 2, x.y + x.height / 2); return g.length === 1 && x.bottom <= innerHeight && x.top >= 0 && y.top >= 0 && y.bottom <= innerHeight + 1 && (t === g[0] || g[0].disabled); });
    const sm = await small(); if (!r || sm) off.push(`${id} ${r ? '' : 'button out of view'} ${sm}`); await page.evaluate(() => document.querySelector('.ura-brief[open]').close()); await wait(60);
  } ok(!off.length, `${at} brief: start button in view in ${ids.length} kinds of jobs`, off.join(' | '));
  // shop: one size, readable counts, one click buys
  await page.locator('.ura-topbtns .btn.accent').click(); await page.waitForSelector('.ura-shop[open]'); const sizes = [];
  for (const t of ['maalit', 'capit', 'valineet', 'reppu']) { await page.locator(`.ura-shop .ura-tab[data-tab="${t}"]`).click(); await wait(320); sizes.push(await page.evaluate(() => Math.round(document.querySelector('.ura-shop').getBoundingClientRect().height))); bad = await small(); ok(!bad, `${at} shop ${t}: no small or cut text`, bad); }
  ok(new Set(sizes).size === 1, `${at} shop: every tab has the same size`, sizes.join(',')); await page.locator('.ura-shop .ura-tab[data-tab="maalit"]').click(); await page.locator('.ura-sw[data-id="g0"]').click();
  const c0 = await page.evaluate(() => window.__app.ura.career.cansOf('g0').length); await page.locator('.ura-buys .btn').first().click(); await wait(350); const c1 = await page.evaluate(() => [window.__app.ura.career.cansOf('g0').length, Number(document.querySelector('.ura-sw[data-id="g0"] i').textContent)]); ok(c1[0] === c0 + 1 && c1[1] === c1[0], `${at} shop: one click buys one can and the swatch shows it`, `${c0} -> ${c1}`);
  await page.locator('.ura-shop .row.end .btn.accent').click(); await wait(250);
  // notebook: order, the Reitti page, a hidden tab, the page it was closed on
  await page.locator('#uraBookBtn').click(); await wait(1500); const bk = await page.evaluate(async () => { const N = await import('./js/career/notebook.js'), o = N.visibleTabs(window.__app.ura.career).map((t) => t.order ?? 50); return { sorted: o.every((x, i) => !i || o[i - 1] <= x), tabs: document.querySelectorAll('.ura-book .ura-tab').length, n: o.length }; }); ok(bk.sorted && bk.tabs === bk.n, `${at} notebook: tabs in order`, JSON.stringify(bk));
  await page.locator('.ura-book .ura-tab[data-tab="reitti"]').click(); await wait(600); const rt = await page.evaluate(() => ({ name: document.querySelector('.ura-road-n')?.textContent, forks: document.querySelectorAll('.ura-forks li').length })); bad = await small(); ok(rt.name === 'Crewin tie' && rt.forks >= 1 && !bad, `${at} notebook: Reitti shows the route and the answers given`, JSON.stringify(rt) + bad); await page.screenshot({ path: `${out}/reitti-${W0}.png` });
  await page.keyboard.press('Escape'); await wait(250); await page.locator('#uraBookBtn').click(); await wait(400); ok(await page.evaluate(() => document.querySelector('.ura-book .ura-tab.on').dataset.tab === 'reitti'), `${at} notebook: opens on the page it was closed on`); await page.keyboard.press('Escape'); await wait(250);
  // keyboard only: brief, scene, choice, result and the brief of the next job
  await page.evaluate(() => { const u = window.__app.ura; u.career.setMs('c3-05', { st: 'open', done: 0 }); delete u.career.d.picks['c3-05']; u.hub.openMission('c3-05'); }); await page.waitForSelector('.ura-brief[open]'); await wait(250); await page.keyboard.press('Enter'); await wait(500);
  for (let i = 0; i < 40 && await page.locator('.ura-scene[open]').count(); i++) { await page.keyboard.press('Enter'); await wait(60); }
  await page.waitForSelector('.urad-choice[open]', { timeout: 8000 }).catch(() => {}); await wait(300); await page.keyboard.press('Enter'); await wait(200); const held = await page.evaluate(() => !!document.querySelector('.urad-choice[open]') && !window.__app.ura.career.d.picks['c3-05']); bad = await small(); ok(held && !bad, `${at} choice: a hurried Enter decides nothing`, bad); await page.screenshot({ path: `${out}/choice-${W0}.png` });
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('2'); await wait(80); await page.keyboard.press('Enter'); await page.waitForSelector('.ura-result[open]', { timeout: 8000 }).catch(() => {}); await wait(1300); const picked = await page.evaluate(() => window.__app.ura.career.d.picks['c3-05']); bad = await small(); ok(!!picked && !bad, `${at} choice and result by keyboard`, `${picked} ${bad}`); await page.screenshot({ path: `${out}/result-${W0}.png` });
  const go = await page.evaluate(() => document.querySelector('.ura-result .ura-go')?.dataset.id || null); await page.keyboard.press('Enter'); await wait(500); await scenes(); await wait(500); const br = await page.evaluate(() => document.querySelector('.ura-brief[open] h2')?.textContent || ''); ok(!!go && !!br, `${at} the button after a result opens the next brief`, `${go} ${br}`); await shut();
}
ok(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
console.log(fails ? `${fails} FAILED` : 'ALL OK');
await browser.close(); process.exit(fails ? 1 : 0);
