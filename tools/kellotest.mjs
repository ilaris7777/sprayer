// The living city in the real game: calendar strip, newspaper, washed works, rivals on the brief, claimed walls, both notebook tabs, result lines, the comeback card.
//   node kellotest.mjs <port> [outdir] [--view 1366x768] [--only hub,wall,brief,result,book,back]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const [vw, vh] = opt('view', '1366x768').split('x').map(Number), only = opt('only', '').split(',').filter(Boolean), [port = '8916', out = '/tmp/kello-kuvat'] = args; mkdirSync(out, { recursive: true });
const run = (n) => !only.length || only.includes(n);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
const errors = []; page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
let bad = 0; const check = (ok, msg) => { if (!ok) bad++; console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); };
const shot = (n) => page.screenshot({ path: `${out}/${n}-${vw}.png` }), wait = (ms) => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
const scenes = async () => { for (let i = 0; i < 60 && await page.locator('.ura-scene[open]').count(); i++) { await page.locator('.ura-scene[open] .btn').last().click(); await wait(50); } };
await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
await page.waitForFunction(() => window.__app?.ura && window.__app.eng && window.__app.jamUI, null, { timeout: 180000 });
// a career in chapter 3 with twenty jobs behind it, reported the way the mission runner does
await ev(() => {
  localStorage.removeItem('sprayer6500:career'); const u = window.__app.ura; u.debug.newCareer('KIVI', 0); const c = u.career;
  window.__res = (id, { ok = true, score = 6.4, unfinished = false, extra, verdict, show = false } = {}) => {
    const m = u.missions.MISSION_BY_ID[id], h = u.missions.MISSION_TYPES[m.type], ms = c.ms(id), s = c.d.stats;
    if (ok) { c.setMs(id, { st: 'done', done: (ms.done || 0) + 1, best: Math.max(ms.best || 0, score), atN: s.done + 1 }); s.done++; } else { c.setMs(id, { st: 'failed', fails: (ms.fails || 0) + 1 }); s[unfinished ? 'aborted' : 'failed']++; }
    c.d.clock.day += h.days ?? (['tarina', 'valinta', 'kutsu', 'sopimus'].includes(m.type) ? 0 : 1);
    const o = { m, ok, res: { score, unfinished, extra, verdict, lines: [], story: [] }, fails: [], use: { ml: 90, emptied: 0, worn: [] }, money: 10, rep: 5, items: [], unlocked: [], bonus: [], fx: [], opened: [], boardFrom: [], rankFrom: c.rank, rankTo: c.rank, time: 60, replay: false };
    c.emit('result', o); if (show) u.hub.ui.result(o); return o;
  };
  c.d.crew = 'yovuoro'; u.debug.give(300, 1200); c.setChapter(3); for (const d of ['ratavarsi', 'satama']) c.unlock('districts', d); for (const n of [1, 2, 3]) c.d.seen[`ch${n}`] = 1;
  c.d.picks['c2-v1'] = 'kiisu'; c.addRel('halla', 3); c.addRel('sanni', 3); c.addRel('kiisu', 3);
  const list = ['c1-02', 'c1-05', 'c1-08', ['c1-09', { extra: { rival: 'nappi', res: 'win', me: 5.4, them: 4.1 } }], 'c1-10', ['c1-12', { ok: false, extra: { rival: 'rosti', res: 'loss', me: 4.2, them: 5 } }], 'c1-13', 'c2-01', 'c2-02', 'c2-v1', 'c2-04', 'c2-06', ['c2-09', { ok: false, extra: { rival: 'kiisu', res: 'loss', me: 5.2, them: 5.9 } }], 'c2-10', 'c2-11', 'c2-14', 'c2-finale', 'c3-01', 'c3-03'];
  for (const x of list) { const [id, o] = [x].flat(); window.__res(id, o); }
  c.save(); u.open();
});
await wait(6500); await scenes(); // the achievement toast leaves

if (run('hub')) {
  const s = await ev(() => { const q = (x) => document.querySelector(x), r = (e) => e && e.getBoundingClientRect(), a = r(q('.urk-strip')), w = r(q('.ura-mapwrap')); return { strip: q('.urk-strip')?.innerText.replace(/\n/g, ' | '), fits: a && a.left >= w.left && a.right <= w.right, cut: [...document.querySelectorAll('.urk-cell b, .urk-cell span')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent), paper: q('.urk-paper:not([hidden])')?.innerText.replace(/\n+/g, ' | '), fold: !!q('.urk-fold:not([hidden])') }; });
  check(s.fits && !s.cut.length, `strip: ${s.strip}${s.cut.length ? `  CUT: ${s.cut}` : ''}`); check(s.paper || s.fold, `paper: ${s.paper || 'folded'}`);
  if (!s.paper && s.fold) { await page.click('.urk-fold'); await wait(700); }
  await shot('hub'); await page.click('.urk-x'); await wait(200); check(await page.isVisible('.urk-fold'), 'the paper folds');
}
if (run('wall')) {
  await page.click('#uradWallBtn'); await page.waitForSelector('.urk-old'); await page.locator('.urk-old').scrollIntoViewIfNeeded(); await wait(500); await shot('omaseina');
  check(await page.locator('.urk-oldwork').count() >= 3, `washed works: ${await page.locator('.urk-oldwork').count()}`); await ev(() => document.querySelector('.urad-stats').close());
}
if (run('brief')) {
  // a rematch with Kiisu, a wall Vorna holds, a jam with people the player knows
  await ev(() => { const u = window.__app.ura, c = u.career, k = c.d.clock; for (const t of ['suojain', 'teippi']) c.addTool(t, 1); c.d.rivals.kiisu.due = 0; c.d.rivals.kiisu.weak = 'vari'; k.claim = { spot: 'rata-tunneli', w: 'vorna', score: 5.6, from: 14, to: 21 }; delete (k.turns || {})['rata-tunneli']; c.save(); u.hub.render(); });
  await wait(400); await ev(() => { document.querySelector('.urk-x')?.click(); }); await shot('lippu');
  for (const [id, want] of [['uu-kiisu', /johtaa/], ['uu-vuoro-tunneli', /Vuoro takaisin/], ['c3-10', /Keskin/i]]) {
    await ev((id) => { window.__app.ura.hub.openMission(id); }, id); await page.waitForSelector('.ura-brief[open]'); await wait(450); const t = await page.locator('.ura-brief').innerText(); check(want.test(t) && !/undefined|NaN|null/.test(t), `brief ${id}`);
    if (id !== 'c3-10') await page.locator('.urk-vs').scrollIntoViewIfNeeded().catch(() => {}); await shot(`ohje-${id}`); await ev(() => document.querySelector('.ura-brief[open]').close());
  }
}
//MORE
console.log(errors.length ? `console: ${errors.slice(0, 5).join('\n')}` : 'no console errors'); console.log(bad || errors.length ? `${bad} PROBLEMS` : 'ALL OK');
await browser.close(); process.exit(bad || errors.length ? 1 : 0);
