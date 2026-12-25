// Runs any career missions in the real game: opens the brief, starts the mission, takes a picture, ends it and reads the result.
//   node keikkatesti.mjs <port> id,id,id [outdir] [--abort] [--setup "js expression run in the page"] [--view 1366x768]
// Gates (requires, show, route, trial) are lifted first, so any mission can be tried; the data rules are checked by uracheck.mjs.
// By default the mission is ended as a pass with 8/10 (rewards, variants and the result view run). --abort gives up instead.
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(`--${n}`); if (i < 0) return false; args.splice(i, 1); return true; }, opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const abort = flag('abort'), setup = opt('setup', ''), [vw, vh] = opt('view', '1600x900').split('x').map(Number);
const [port = '8765', list = '', out = '/tmp/keikat'] = args; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
const errors = []; let bad = 0;
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
const say = (ok, id, msg) => { if (!ok) bad++; console.log(`${ok ? 'OK  ' : 'FAIL'} ${id} ${msg}`); };
await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
await page.waitForFunction(() => window.__app?.ura && window.__app.eng && window.__app.jamUI, null, { timeout: 180000 });
await page.evaluate(async (setup) => {
  localStorage.removeItem('sprayer6500:career'); const u = window.__app.ura; u.debug.newCareer('KIVI', 0); const c = u.career;
  c.d.crew = 'yovuoro'; c.flag('crew_yovuoro', true); u.debug.give(8000, 6000); for (const t of u.economy.TOOLS) c.addTool(t.id, 20);
  for (const id of ['g7', 'g0', 'c110', 'c126', 'c102', 'c107', 'g4']) c.addCan(id, 'matte', 3);
  c.setChapter?.(7); for (const ch of u.world.DISTRICTS || []) c.unlock('districts', ch.id); c.save();
  if (setup) await (0, eval)(`(async (app, u, c) => { ${setup} })`)(window.__app, u, c);
  window.__app.ura.open();
}, setup);
await page.waitForTimeout(700);
const vis = (sel) => page.locator(sel).count();
const odd = (t) => (t.match(/.{0,25}\b(undefined|NaN|null|\[object).{0,25}/) || [])[0];
async function scenes() { while (await vis('.ura-scene[open]')) { await page.locator('.ura-scene .btn').click(); await page.waitForTimeout(50); } }
await scenes();
for (const id of list.split(',').filter(Boolean)) {
  const e0 = errors.length;
  const type = await page.evaluate((id) => { const u = window.__app.ura, m = u.missions.MISSION_BY_ID[id]; if (!m) return null; const r = [m.route].flat()[0]; if (r) u.debug.route(r); m.requires = {}; for (const k of ['show', 'route', 'trial', 'cooldown', 'rivalOf']) delete m[k]; u.career.d.missions[id] = undefined; delete u.career.d.missions[id]; u.career.d.picks[id] = undefined; if (!window.__app.ura.hub.visible) window.__app.ura.open(); return m.type; }, id);
  if (!type) { say(false, id, 'no such mission'); continue; }
  await page.waitForTimeout(250); await scenes();
  await page.evaluate((id) => { window.__app.ura.hub.openMission(id); }, id);
  try { await page.waitForSelector('.ura-brief[open]', { timeout: 15000 }); } catch { say(false, id, `${type}: the brief did not open`); continue; }
  await page.waitForTimeout(350);
  const b = await page.evaluate(() => { const d = document.querySelector('.ura-brief[open]'), g = d.querySelector('.ura-brief-btns .btn.accent') || d.querySelector('.btn.accent'), r = g?.getBoundingClientRect(); return { text: d.innerText, cta: !!r && r.bottom <= innerHeight && r.top >= 0, wide: d.scrollWidth > d.clientWidth + 2 }; });
  await page.screenshot({ path: `${out}/${id}-1-ohje.png` });
  say(!odd(b.text) && !b.wide, id, `${type}: brief${odd(b.text) ? ` has "${odd(b.text)}"` : ''}${b.cta ? '' : ' (start button below the fold)'}${b.wide ? ' (too wide)' : ''}`);
  await page.evaluate(() => document.querySelector('.ura-brief[open]')?.close());
  await page.evaluate((id) => { window.__app.ura.debug.start(id); }, id);
  const t0 = Date.now(); let result = null, live = false, shot = false;
  while (Date.now() - t0 < 120000) {
    await page.waitForTimeout(250);
    if (await vis('#dlgConfirm[open]')) { await page.locator('#dlgConfirm .accent').first().click(); continue; }
    if (await vis('.ura-scene[open]')) { if (!shot) { shot = true; await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${id}-2-tarina.png` }); } await scenes(); continue; }
    if (await vis('.urad-choice[open]')) { await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${id}-2-valinta.png` }); await page.locator('.urad-choice .urad-card button:not([disabled])').first().click(); await page.waitForTimeout(700); continue; }
    if (await vis('.ura-result[open]')) { await page.waitForTimeout(1300); result = await page.locator('.ura-result').innerText(); await page.screenshot({ path: `${out}/${id}-4-tulos.png` }); await page.evaluate(() => document.querySelector('.ura-result[open]')?.querySelector('.btn.accent')?.click()); await page.waitForTimeout(300); break; }
    if (live && abort && !(await page.evaluate(() => !!window.__app.ura.runner.active))) { await page.waitForTimeout(300); if (!(await vis('.ura-result[open]'))) { result = 'left without a fine, the mission stays open'; await page.screenshot({ path: `${out}/${id}-4-lahto.png` }); break; } continue; } // taidot: lesson types cost nothing to leave
    if (live) continue;
    const s = await page.evaluate(() => { const a = window.__app, r = a.ura.runner.active, l = document.querySelector('#loading'); return { run: !!r, load: !!l && !l.hidden && l.offsetParent !== null, on: !!(a.lesson || a.battle || a.jam || a.career || a.blackbook?.book?.isOpen?.()) }; });
    if (s.run && s.on && !s.load) {
      await page.waitForTimeout(900); await page.screenshot({ path: `${out}/${id}-3-kaynnissa.png` }); live = true;
      const hub = await page.evaluate(() => window.__app.ura.hub.visible); if (hub) say(false, id, 'the map covers the running mission');
      if (abort) page.evaluate(() => window.__app.ura.runner.abort()).catch(() => {});
      else await page.evaluate(() => { const r = window.__app.ura.runner, x = r.active; if (!x) return; try { x.h.abort?.(x.ctx); } catch (e) { console.error(e); } if (!r.active) return; const k = x.m.constraints || {}, pal = ['g0', 'g7', 'c110', 'c126', 'c102', 'c107', 'g4', 'c118']; x.colors = [...new Set([...(k.requireColors || []), ...pal])].slice(0, Math.min(k.maxColors ?? 8, Math.max(k.minColors ?? 2, (k.requireColors || []).length, 2))); delete k.useTools; r.finish({ ok: true, score: 8, lines: [] }); });
    }
  }
  await page.waitForTimeout(200); await scenes();
  if (await vis('.ura-result[open]')) await page.evaluate(() => document.querySelector('.ura-result[open]')?.close());
  const left = await page.evaluate(() => { const a = window.__app; return ['lesson', 'battle', 'jam', 'career'].filter((k) => a[k]).concat(a.ura.runner.active ? ['runner'] : []); });
  say(!!result && !odd(result) && !left.length, id, result ? `result: ${result.split('\n').filter(Boolean).slice(0, 7).join(' | ').slice(0, 170)}${odd(result) ? `  HAS "${odd(result)}"` : ''}${left.length ? `  LEFT RUNNING: ${left}` : ''}` : `never reached the result${left.length ? ` (still on: ${left})` : ''}`);
  if (errors.length > e0) say(false, id, `console: ${errors.slice(e0, e0 + 3).join(' // ').slice(0, 300)}`);
}
console.log(`pictures: ${out}`); console.log(bad ? `${bad} PROBLEMS` : 'ALL OK');
await browser.close(); process.exit(bad ? 1 : 0);
