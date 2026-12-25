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
const cutIn = (sel) => ev((sel) => [...document.querySelectorAll(sel)].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'auto').map((e) => `${e.className}: ${e.textContent.slice(0, 40)}`), sel);
if (run('result')) { // a find, the third win in a row and what else the city has to say, all at once
  await ev(() => { const c = window.__app.ura.career; c.d.coll.meta.find = -40; c.d.rivals.kiisu = { w: 2, l: 1, s: 2, last: 'w', weak: 'vari', mood: 0 }; window.__res('c2-09', { score: 7.9, show: true, extra: { rival: 'kiisu', res: 'win', me: 7.9, them: 6.1 } }); });
  await page.waitForSelector('.ura-result[open]'); await wait(1500); const t = await page.locator('.ura-result').innerText(); check(/Löytö:/.test(t) && !/undefined|NaN/.test(t), 'result: a find'); check(/vinkki/i.test(t), 'result: a friend');
  await page.locator('.urk-says').scrollIntoViewIfNeeded(); await wait(300); await shot('tulos'); check(await page.locator('.urk-says > *').count() <= 3, 'three lines at most'); await ev(() => document.querySelector('.ura-result[open]').close());
}
if (run('book')) {
  await ev(() => { // the collections of a career on its way
    const u = window.__app.ura, c = u.career, t = Date.now(), K = c.d.coll, put = (s, ids) => { for (const [i, id] of ids.entries()) (K[s] ||= {})[id] ||= t - 1e6 + i * 1000; };
    put('loydot', ['kinnas', 'ruutupaperi', 'avain', 'rannekello', 'matkalippu', 'sotilas', 'solmu', 'pulloposti', 'lusikka', 'kasetti']); put('kahvit', ['valkoinen', 'teatteri', 'toiseksi', 'maalimuki']); put('capit', ['skinny', 'nyfat', 'astrofat']);
    put('varit', ['g0', 'g1', 'g7', 'g3', 'c101', 'c102', 'c103', 'c104', 'c113', 'c114', 'c115', 'c116', 'c125', 'c126', 'c110', 'c111', 'c138', 'c105', 'n2', 'm0']);
    for (let i = 0; i < 12; i++) window.__res('c2-02', { score: 6 }); c.d.coll.meta.titles.push('kahvit', 'sarja'); c.save(); u.hub.render();
  });
  const open = async (tab) => { await page.click('#uraBookBtn'); await page.waitForSelector('.ura-book[open]'); await page.click(`.ura-tab[data-tab="${tab}"]`); await wait(500); };
  await open('kokoelmat'); await shot('kokoelmat'); const c1 = await cutIn('.urk-koko b, .urk-koko small, .urk-koko span, .urk-koko p'); check(!c1.length, `collections, cut texts: ${c1.join(' / ') || 'none'}`);
  await page.locator('.urk-chip.pick').nth(1).click(); check(/kahvikaveri|käsi/i.test(await page.locator('.urk-coverlab small').innerText()), `title: ${await page.locator('.urk-coverlab small').innerText()}`);
  await page.locator('.urk-set.seinat').scrollIntoViewIfNeeded(); await wait(250); await shot('kokoelmat-2'); await ev(() => document.querySelector('.ura-book[open]').close());
  await ev(() => { const c = window.__app.ura.career; c.addRel('raami', 5); c.addRel('sanni', 1); window.__res('c1-12', { score: 6.8, extra: { rival: 'rosti', res: 'win', me: 6.8, them: 5.1 } }); window.__res('c2-10', { score: 7.1 }); c.save(); });
  await open('ihmiset'); await shot('ihmiset'); const c2 = await cutIn('.urk-people b, .urk-people small, .urk-people p'); check(!c2.length, `people, cut texts: ${c2.join(' / ') || 'none'}`);
  await page.locator('.urk-person', { hasText: 'Kiisu' }).click(); const who = await page.locator('.urk-who').innerText(); check(/Kiisu/.test(who) && /Viimeksi sanoi/i.test(who) && /Keskinäiset/i.test(who) && !/undefined|null/.test(who), 'people: Kiisu, words and record'); await wait(300); await shot('ihmiset-kiisu');
  await ev(() => document.querySelector('.ura-book[open]').close());
}
if (run('back')) { // twelve days away
  await ev(() => { const u = window.__app.ura, c = u.career; for (const e of document.querySelectorAll('dialog[open]')) e.close(); c.d.streak.back = { days: 12 }; c.save(); u.hub.render(); });
  await page.waitForSelector('.urk-back[open]', { timeout: 15000 }); await wait(500); const t = await page.locator('.urk-back').innerText(); check(/12 päivää/i.test(t) && /Missä mennään/i.test(t) && !/undefined|null|\{/.test(t), `comeback: ${t.replace(/\n+/g, ' | ').slice(0, 420)}`); await shot('kuuluu');
  await page.locator('.urk-back .btn.accent').click(); await page.waitForSelector('.ura-brief[open]'); check(!(await ev(() => window.__app.ura.career.d.streak.back)), 'the next step opens and the card is gone'); await ev(() => document.querySelector('.ura-brief[open]').close());
}
//MORE
console.log(errors.length ? `console: ${errors.slice(0, 5).join('\n')}` : 'no console errors'); console.log(bad || errors.length ? `${bad} PROBLEMS` : 'ALL OK');
await browser.close(); process.exit(bad || errors.length ? 1 : 0);
