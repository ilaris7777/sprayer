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
ok(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
console.log(fails ? `${fails} FAILED` : 'ALL OK');
await browser.close(); process.exit(fails ? 1 : 0);
