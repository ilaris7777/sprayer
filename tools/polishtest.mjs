// Viimeistely (presentation layer) test: menu with 12+ entries, hover, lesson phase result,
// lesson final celebration, jury reveal, reduced motion. Writes screenshots and prints checks.
// node polishtest.mjs <port|url> [outdir]
import { chromium } from 'playwright';
const arg = process.argv[2] || '8831';
const base = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html` : arg.replace(/\?.*$/, '');
const out = process.argv[3] || '/tmp/polish';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); };
const checks = {};

// ---- menu with the planned feature entries (registered here as stand-ins) ----
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
watch(page);
await page.goto(base);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.fx, null, { timeout: 180000 });
await page.evaluate(async () => {
  const { addMenuItem, MENU_EXT } = await import('./js/ui/menu-ext.js');
  // stand-ins only for entries that are not registered yet (by id or title: the real ones may use other ids)
  const have = new Set(MENU_EXT.flatMap((m) => [m.go, m.title]));
  const items = [
    { go: 'ura', title: 'Ura', sub: 'Urapolku: seinästä seinään, kadulta hall of fameen', badge: 'Luku 2', order: 1 },
    { go: 'jam', title: 'Jam', sub: 'Kolmesta viiteen writeriä samalla seinällä', order: 10 },
    { go: 'turnaus', title: 'Turnaus', sub: 'Kahdeksan writeriä, pudotuspelit', order: 11 },
    { go: 'paivan', title: 'Päivän battle', sub: 'Sama haaste kaikille tänään', order: 12 },
    { go: 'tyyli', title: 'Tyylibattle', sub: 'Yksi tyyli, tuomaristo ratkaisee', order: 13 },
    { go: 'luonnos', title: 'Luonnoskirja', sub: 'Piirrä ensin paperille', order: 20 },
    { go: 'saav', title: 'Saavutukset', sub: 'Merkit ja ennätykset', order: 21 },
    { go: 'writerit', title: 'Writerit', sub: 'Tutustu kilpakumppaneihin', order: 22 },
  ];
  for (const m of items) if (!have.has(m.go) && !have.has(m.title) && !(m.go === 'ura' && have.has('Urapolku'))) addMenuItem({ ...m, keepMenu: true, open: () => {} });
});
await page.waitForTimeout(2200);
await page.mouse.move(5, 5);
await page.screenshot({ path: `${out}/1-menu.png` });
checks.menu = await page.evaluate(() => {
  const g = (k) => document.querySelectorAll(`#menu .mgrp.${k} .throw`).length;
  const over = [...document.querySelectorAll('#menu .throw .tw')].filter((t) => t.scrollWidth > t.closest('.throw').clientWidth + 2).map((t) => t.textContent);
  const r = document.querySelector('#menu .hof').getBoundingClientRect();
  return { hero: g('hero'), main: g('main'), more: g('more'), overflow: over, fits: r.bottom <= innerHeight + 1 };
});
// hover: drips and mist on Opetus, pointer parallax
const op = await page.locator('#menu [data-go=learn]').boundingBox();
await page.mouse.move(op.x + op.width / 2, op.y + op.height / 2, { steps: 6 });
await page.waitForTimeout(1300);
await page.screenshot({ path: `${out}/2-menu-hover.png` });
checks.parallax = await page.evaluate(() => getComputedStyle(document.getElementById('menu')).getPropertyValue('--px'));

// ---- lesson: phase result and final celebration ----
await page.evaluate(() => window.__app.actions.closeMenu());
await page.waitForTimeout(250);
checks.veil = await page.evaluate(() => !document.querySelector('.fx-veil').hidden);
await page.evaluate(() => window.__app.learn.start('p1-tayttö'));
await page.waitForTimeout(300);
if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click().catch(() => {});
await page.waitForFunction(() => window.__app.lesson, null, { timeout: 120000 });
await page.waitForTimeout(300);
await page.evaluate(() => { window.__app.learn._auto(); window.__app.actions.lessonKey('Enter'); });
await page.waitForTimeout(1050);
await page.screenshot({ path: `${out}/3-lesson-phase.png` });
await page.waitForTimeout(1400);
checks.phase = await page.evaluate(() => ({ open: document.getElementById('dlgResult').open, score: document.querySelector('#dlgResult .rscore')?.textContent, cel: document.getElementById('dlgResult').classList.contains('fx-cel') }));
await page.locator('#dlgResult button[value=next]').click();
await page.waitForFunction(() => document.getElementById('dlgFinal').open || document.getElementById('dlgResult').open, null, { timeout: 60000 });
// a multi-phase lesson would show the next phase; finish quickly if so
for (let k = 0; k < 6 && !(await page.evaluate(() => document.getElementById('dlgFinal').open)); k++) {
  await page.waitForTimeout(400);
  await page.evaluate(() => { window.__app.learn._auto(); window.__app.actions.lessonKey('Enter'); });
  await page.waitForTimeout(300);
  await page.locator('#dlgResult button[value=next]').click().catch(() => {});
}
await page.waitForTimeout(1250);
await page.screenshot({ path: `${out}/4-lesson-final.png` });
await page.waitForTimeout(1500);
checks.final = await page.evaluate(() => ({ open: document.getElementById('dlgFinal').open, score: document.querySelector('#dlgFinal .rscore')?.textContent, drops: !!document.querySelector('.fx-dropshost') }));
await page.locator('#dlgFinal button[value=list]').click();
await page.waitForTimeout(400);
await page.evaluate(() => { window.__app.learn.hide(); });

// ---- jury on a free wall ----
await page.evaluate(() => window.__app.actions.changeWall('buff', false, true, 11));
await page.evaluate(() => window.__app.actions.closeMenu?.());
await page.waitForTimeout(500);
const box = await page.locator('#view').boundingBox();
const drag = async (pts) => {
  await page.mouse.move(box.x + pts[0][0], box.y + pts[0][1]); await page.mouse.down();
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8);
    for (let j = 1; j <= n; j++) { await page.mouse.move(box.x + ax + (bx - ax) * j / n, box.y + ay + (by - ay) * j / n); await page.waitForTimeout(10); }
  }
  await page.mouse.up(); await page.waitForTimeout(80);
};
await page.keyboard.press('KeyB');
await page.click('#palette .sw[data-id="c106"]').catch(() => {});
for (let y = 300; y < 430; y += 16) await drag([[420, y], [700, y]]);
await page.click('#palette .sw[data-id="g0"]').catch(() => {});
await drag([[415, 292], [705, 292], [705, 436], [415, 436], [415, 292]]);
await page.click('#juryBtn');
await page.waitForTimeout(1700);
await page.screenshot({ path: `${out}/5-jury-flip.png` });
await page.waitForTimeout(3600);
await page.screenshot({ path: `${out}/6-jury-total.png` });
checks.jury = await page.evaluate(() => ({ cards: document.querySelectorAll('.jcard.on').length, total: document.querySelector('.jtotal b')?.textContent, final: window.__app.lastVerdict?.v?.total }));
await page.close();

// ---- reduced motion: menu shows instantly, no drops ----
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' });
const rp = await ctx.newPage(); watch(rp);
await rp.goto(base);
await rp.waitForFunction(() => window.__app && window.__app.fx, null, { timeout: 180000 });
await rp.waitForTimeout(300);
checks.reduced = await rp.evaluate(() => { const t = document.querySelector('#menu .throw'); const s = getComputedStyle(t); return { anim: s.animationName, op: s.opacity }; });
await rp.screenshot({ path: `${out}/7-menu-reduced.png` });
await ctx.close();

console.log(JSON.stringify(checks, null, 1));
console.log('ERRORS:', errs.length ? errs : 'none');
await browser.close();
