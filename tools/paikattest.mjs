// Hidden places found the way a player finds them: mouse clicks on the map and mouse strokes on the wall, then the job is handed in.
//   node paikattest.mjs <port> [outdir]
// The clock of the page is moved to a Monday at 23.10 so that the night and Monday finds can be tried. Requirements of the jobs are lifted, the finds are not touched.
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const [port = '8765', out = '/tmp/paikat-loydot'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.addInitScript(() => {
  const Real = Date, d = new Real(); d.setHours(23, 10, 0, 0); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); const shift = d - Real.now();
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
  setInterval(() => document.querySelector('.urad-cer button')?.click(), 200);
});
page.setDefaultTimeout(60000);
const errors = []; let bad = 0;
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
const say = (ok, msg) => { if (!ok) bad++; console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); };
await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
await page.waitForFunction(() => window.__app?.ura && window.__app.eng && window.__app.jamUI, null, { timeout: 180000 });
await page.evaluate(async () => {
  localStorage.removeItem('sprayer6500:career'); const { metaEnding } = await import('./js/career/meta.js'); metaEnding('tunneli', null);
  const u = window.__app.ura; u.debug.newCareer('KIVI', 0); const c = u.career; u.debug.give(3000, 3000);
  for (const id of ['g7', 'g0', 'c110', 'c126', 'c102', 'c107', 'g4']) c.addCan(id, 'matte', 3);
  c.setChapter?.(5); for (const d of u.world.DISTRICTS) c.unlock('districts', d.id); c.save(); u.open();
});
const vis = (sel) => page.locator(sel).count();
const has = (id) => page.evaluate((id) => !!window.__app.ura.career.d.secrets[id], id);
const status = (id) => page.evaluate((id) => { const u = window.__app.ura, m = u.missions.MISSION_BY_ID[id], x = u.missions.missionStatus(m, u.career); return x?.st || x?.status || x; }, id);
const quiet = async () => { await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Selvä' && b.offsetParent).forEach((b) => b.click())); for (let k = 0; k < 40; k++) { if (await vis('.ura-scene[open]')) await page.locator('.ura-scene .btn').click(); else if (await vis('#dlgConfirm[open]')) await page.locator('#dlgConfirm .accent').first().click(); else return; await page.waitForTimeout(80); } };

// ---------- the map ----------
async function tap(prop, n) {
  const at = await page.evaluate(async (prop) => {
    const { PROPS } = await import('./js/career/map.js'), p = PROPS.find((x) => x.id === prop), cv = document.querySelector('canvas.ura-map'), r = cv.getBoundingClientRect(), [x, y] = window.__app.ura.hub.map.toPx(p.x, p.y - (p.cy || 0));
    return [r.left + x * r.width / cv.width, r.top + y * r.height / cv.height];
  }, prop);
  for (let k = 0; k < n; k++) {
    for (let w = 0; w < 100 && !(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.classList.contains('ura-map'), at)); w++) { await quiet(); await page.waitForTimeout(150); } // a card or a ceremony is over the map
    await page.mouse.click(at[0], at[1]); await page.waitForTimeout(180);
  }
  await page.waitForTimeout(500);
}
await page.waitForTimeout(900); await quiet();
for (const [prop, n, id, job] of [['majakka', 3, 'ss-majakka', 'ss-majakka-1'], ['kahvi', 3, 'ss-kahvi', 'ss-kahvi-1'], ['kompassi', 4, 'ss-kartta', 'ss-kartta-1']]) {
  await tap(prop, n - 1); const early = await has(id); await quiet(); await tap(prop, 1);
  if (id === 'ss-majakka') { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/1-majakka.png` }); }
  say(!early && await has(id), `${id}: ${n} clicks on the map`); say((await status(job)) === 'open', `${job} is ${await status(job)}`);
  await page.waitForTimeout(400); await quiet();
}

// ---------- the wall ----------
// lines in wall centimetres, drawn with the mouse
async function draw(pts, steps = 14) {
  const xy = await page.evaluate((pts) => { const v = window.__app.view, k = window.__app.eng.ppc * v.s, r = document.querySelector('#view').getBoundingClientRect(); return pts.map(([x, y]) => [r.left + x * k + v.ox, r.top + y * k + v.oy]); }, pts);
  await page.mouse.move(xy[0][0], xy[0][1]); await page.mouse.down();
  for (let k = 1; k < xy.length; k++) await page.mouse.move(xy[k][0], xy[k][1], { steps });
  await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(120);
  return xy;
}
async function job(id, paint, shot) {
  await page.evaluate((id) => { const u = window.__app.ura, m = u.missions.MISSION_BY_ID[id]; m.requires = {}; u.debug.start(id); }, id);
  for (let k = 0; k < 400; k++) { // the scene, the belt, the wall
    await page.waitForTimeout(250); await quiet();
    if (await vis('.beltpick[open], .ura-belt[open]')) await page.locator('.beltpick[open] .accent, .ura-belt[open] .accent').first().click();
    if (await page.evaluate(() => { const a = window.__app, l = document.querySelector('#loading'), b = document.querySelector('.ura-hud'); return !!a.ura.runner.active && (!l || l.hidden || l.offsetParent === null) && b && !b.hidden && !a.ura.hub.visible && !document.querySelector('dialog[open]'); })) break;
  }
  await page.waitForTimeout(700); const W = await page.evaluate(() => { const a = window.__app, e = a.eng; return { w: e.W / e.ppc, h: e.H / e.ppc, id: a.settings?.wall }; });
  await paint(W); if (shot) await page.screenshot({ path: `${out}/${shot}.png` });
  if (!(await page.locator('.ura-hud .btn.accent').isVisible())) return say(false, `${id} did not start`);
  await page.locator('.ura-hud .btn.accent').click();
  for (let k = 0; k < 480 && !(await vis('.ura-result[open]')); k++) { await page.waitForTimeout(250); if (await vis('#dlgConfirm[open]')) await page.locator('#dlgConfirm .accent').first().click(); if (await page.locator('#dlgJury[open] #jClose').isVisible().catch(() => false)) await page.locator('#jClose').click().catch(() => {}); }
  if (!(await vis('.ura-result[open]'))) await page.screenshot({ path: `${out}/x-${id}.png` });
  const text = await vis('.ura-result[open]') ? (await page.locator('.ura-result').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 90) : 'no result';
  console.log(`     ${id}: wall ${W.id} ${W.w}x${W.h} cm, ${text}`); await page.waitForTimeout(700);
}
const after = async () => { await page.evaluate(() => document.querySelector('.ura-result[open]')?.close()); await page.waitForTimeout(400); await quiet(); };

// the tunnel: one line from edge to edge. Every wall also gets a wide patch of paint, because the jury does not look at an almost empty wall
const zig = (x0, x1, y, a = 9) => Array.from({ length: 9 }, (_, k) => [x0 + (x1 - x0) * k / 8, y + (k % 2 ? a : -a)]);
const patch = async (x, y) => { for (let k = 0; k < 6; k++) await page.keyboard.press('KeyE'); for (let k = 0; k < 4; k++) await draw(zig(x, x + 60, y + k * 5, 3), 10); for (let k = 0; k < 6; k++) await page.keyboard.press('KeyQ'); };
await job('op-2-7', async ({ w, h }) => { await draw(zig(w * 0.03, w * 0.97, h * 0.5), 20); await patch(w * 0.4, h * 0.65); }, '2-tunneli');
say(await has('ss-kaiku'), 'ss-kaiku: one line from edge to edge'); say((await status('ss-kaiku-1')) === 'open', `ss-kaiku-1 is ${await status('ss-kaiku-1')}`); await page.screenshot({ path: `${out}/3-kaiku.png` }); await after();

// the school wall: a line that starts on a crack and goes down to the floor
await job('op-1-11', async ({ w, h }) => {
  const c = await crackOf(); console.log(`     a crack at ${c.map((v) => v.toFixed(0)).join(', ')}`);
  await patch(w * 0.3, h * 0.35); await draw([c, [c[0] + 4, (c[1] + h) / 2], [c[0], h - 3]]);
}, '4-kellari');
say(await has('ss-kellari'), 'ss-kellari: from the crack to the floor'); say((await status('ss-kellari-1')) === 'open', `ss-kellari-1 is ${await status('ss-kellari-1')}`); await after();
async function crackOf() { return page.evaluate(async () => { const { sampleGrid } = await import('./js/judging/metrics.js'), { cracks } = await import('./js/secrets/paikat-apu.js'), G = sampleGrid(window.__app.eng), C = cracks(G); let best = null; for (let v = 0; v < G.gh * 0.85; v++) for (let u = Math.round(G.gw * 0.1); u < G.gw * 0.9; u++) if (C[v * G.gw + u]) best = [u * G.cm, v * G.cm]; return best; }); }

// the square: a small line alone along the top
await job('c5-12', async ({ w, h }) => { await draw([[w * 0.4, h * 0.05], [w * 0.44, h * 0.07], [w * 0.48, h * 0.05]]); await patch(w * 0.4, h * 0.5); }, '5-tori');
say(await has('ss-katto'), 'ss-katto: a small line under the top edge'); say((await status('ss-katto-1')) === 'open', `ss-katto-1 is ${await status('ss-katto-1')}`); await after();

// the map afterwards: the new pins, and the flag of the map maker's last job
await page.evaluate(() => { const u = window.__app.ura; u.career.flag('uusiPaikka', true); u.open(); }); await page.waitForTimeout(1200); await quiet(); await page.waitForTimeout(600); await page.screenshot({ path: `${out}/6-kartta.png` });
if (errors.length) { bad++; console.log(`console errors: ${errors.slice(0, 5).join(' | ')}`); }
console.log(bad ? `${bad} FAILED` : 'ALL OK'); await browser.close(); process.exit(bad ? 1 : 0);
