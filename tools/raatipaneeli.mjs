// The jury panel as a player meets it: reveal, Enter, Escape, "Raati sanoo" in free mode and during a job, both sizes, reduced motion.
//   node raatipaneeli.mjs PORT [folder for pictures]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const port = process.argv[2] || '8765', out = process.argv[3] || '/tmp/raatipaneeli';
mkdirSync(out, { recursive: true });
let bad = 0; const check = (ok, what, more = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'VIRHE', what, more); };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
async function open(view, more = {}) {
  const page = await browser.newPage({ viewport: view, ...more });
  page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
  await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.jury, null, { timeout: 180000 });
  return page;
}
const paint = (page, lesson, mod = {}) => page.evaluate(async ([id, m]) => {
  const a = window.__app, { paintNow } = await import('./js/lessons/painter.js'), { BY_ID } = await import('./js/lessons/catalog.js');
  const p = a.learn._plan(BY_ID[id]), B = p.B; if (B.prep) paintNow(a.eng, B.prep(p.Z, p.D), B.cans, { settle: 200, log: a.slog });
  for (let k = 0; k < Math.min(m.phases || 99, B.phases.length); k++) { paintNow(a.eng, a.learn._phaseStrokes(p, k).map((s) => (s.speed && !Array.isArray(s.speed) ? { ...s, speed: s.speed * (m.speed || 1) } : s)), B.cans, { settle: 400, log: a.slog, wobble: m.wobble ?? 0.1 }); a.eng.now += 30; }
  a.fullRedraw = true;
}, [lesson, mod]);
const state = (page) => page.evaluate(() => { const d = document.querySelector('#dlgJury'), t = [...d.querySelectorAll('.jcomm, .jsay p, .jnote, .jc span, .btn')]; return { on: d.querySelectorAll('.jcard.on').length, total: d.querySelector('.jtotal b')?.textContent, over: d.scrollHeight - d.clientHeight, h: d.offsetHeight, wide: t.filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).length, says: [...d.querySelectorAll('.jsay')].map((e) => e.textContent), focus: document.activeElement?.id, open: d.open }; });

const only = process.argv[4] || '';
if (!only || only.includes('1')) { // free mode at the small size
  const page = await open({ width: 1366, height: 768 });
  await paint(page, 'p2-throwup', { wobble: 0.35 });
  await page.evaluate(() => document.querySelector('#juryBtn').click()); await page.waitForSelector('.jcard.on', { timeout: 60000 });
  let s = await state(page); check(s.on < 5 && s.open, 'arviot tulevat yksitellen', `${s.on} näkyvissä`);
  await page.keyboard.press('Enter'); await page.waitForTimeout(1900); s = await state(page);
  check(s.open && s.on === 5 && /\d,\d/.test(s.total), 'Enter näyttää kaikki heti', s.total); check(s.over <= 0, 'mahtuu 1366 x 768 ilman vieritystä', `yli ${s.over}, korkeus ${s.h}`); check(!s.wide, 'mikään teksti ei leikkaudu'); check(s.says.length === 2, 'Raati sanoo kaksi asiaa', s.says.join(' / ')); check(s.focus === 'jClose', 'kohdistus on Jatka-napissa');
  await page.screenshot({ path: `${out}/vapaa-1366.png` });
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); check(!(await state(page)).open, 'Escape sulkee');
  await page.evaluate(() => document.querySelector('#juryBtn').click()); await page.waitForSelector('.jcard.on'); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  const want = await page.evaluate(() => window.__app.lastVerdict.v.advice.find((a) => a.lesson)?.lesson);
  await page.click('.jsay .btn'); await page.waitForTimeout(500);
  const ask = page.locator('dialog[open] .btn.accent, dialog[open] button[value=ok]').first(); if (await ask.count() && await ask.isVisible()) await ask.click();
  await page.waitForFunction(() => window.__app.lesson, null, { timeout: 60000 }).catch(() => {});
  check(await page.evaluate(() => !!window.__app.lesson), 'Harjoittele avaa tunnin', want); check(!(await state(page)).open, 'paneeli sulkeutui tunnin tieltä');
  await page.close();
}
if (!only || only.includes('2')) { // a career job at the big size, techniques, bar and a record
  const page = await open({ width: 1920, height: 1080 });
  await page.evaluate(async () => { const d = window.__app.ura.debug; d.newCareer(); d.complete('c1-01', 'c1-02', 'c1-03', 'c1-04'); await d.start('c1-05'); });
  await page.waitForFunction(() => window.__app.ura.runner.active, null, { timeout: 60000 }); await page.waitForTimeout(1500);
  await paint(page, 's-tagi', { wobble: 0.35 });
  await page.evaluate(() => window.__app.jury.open()); await page.waitForSelector('.jcard.on', { timeout: 60000 }); await page.waitForTimeout(4600);
  let s = await state(page); check(s.on === 5 && /\d,\d/.test(s.total), 'viisi arviota ja summa ilman nappeja', s.total); check(s.over <= 0 && !s.wide, 'mahtuu 1920 x 1080', `yli ${s.over}`);
  check(await page.evaluate(() => !!document.querySelector('.jgoal')), 'keikan raja näkyy', await page.evaluate(() => document.querySelector('.jgoal')?.textContent));
  await page.click('.jsay .btn'); await page.waitForTimeout(200);
  const todo = await page.evaluate(() => ({ b: document.querySelector('.jsay .btn').textContent, l: window.__app.lastVerdict.v.advice.find((a) => a.lesson).lesson, t: (window.__app.ura.debug.snapshot?.().taidot || {}).todo }));
  check(todo.b === 'Lisättiin harjoituslistaan', 'keikalla tunti menee harjoituslistalle', JSON.stringify(todo));
  await page.screenshot({ path: `${out}/keikka-1920.png` });
  await page.evaluate(() => { const a = window.__app, v = a.lastVerdict.v; a.jury._render({ ...v, record: true, bar: 6.5, tech: { d3: { ok: true, v: 1 }, fade: { ok: true, v: 1 }, outline: { ok: true, v: 1 }, highlight: { ok: true }, clean: { ok: false } } }); });
  await page.waitForTimeout(5200); await page.screenshot({ path: `${out}/tarrat-1920.png` });
  await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(400); s = await state(page); check(s.over <= 0 && !s.wide, 'kaikki mukana 1366 x 768', `yli ${s.over}, korkeus ${s.h}`); await page.screenshot({ path: `${out}/tarrat-1366.png` });
  await page.close();
}
if (!only || only.includes('3')) { // reduced motion: everything at once
  const page = await open({ width: 1366, height: 768 }, { reducedMotion: 'reduce' });
  await paint(page, 'p2-throwup', { phases: 2, wobble: 0.3 });
  await page.evaluate(() => document.querySelector('#juryBtn').click()); await page.waitForSelector('.jcard.on', { timeout: 60000 }); await page.waitForTimeout(60);
  const s = await state(page); check(s.on === 5 && /\d,\d/.test(s.total), 'vähennetty liike: kaikki kerralla', s.total); check(s.over <= 0, 'mahtuu', `yli ${s.over}`); await page.close();
}
console.log('konsolivirheet', errs.length, errs.slice(0, 4)); if (errs.length) bad++;
await browser.close(); process.exit(bad ? 1 : 0);
