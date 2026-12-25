// Writerit test: writer data, planFor for every writer style (masks/tape moved
// onto the battle half), old-ladder unlocks, the Writerit gallery UI and a
// live battle start against a tape-using writer.
// node writerstest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const arg = process.argv[2] || '8824';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/writerit'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
const errors = [], fails = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) fails.push(msg); };
await page.addInitScript(() => localStorage.setItem('sprayer6500:battles', JSON.stringify({ v: 1, data: [
  { rival: 'nappi', res: 'win', me: 6.2, them: 4.1, style: 'Tagi', at: 1 },
  { rival: 'sirkka', res: 'loss', me: 4.0, them: 4.6, style: 'One-liner', at: 2 },
  { rival: 'sirkka', res: 'win', me: 5.5, them: 4.4, style: 'One-liner', at: 3 },
] })));
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.battleUI, null, { timeout: 180000 });

// 1. data + plans
const data = await page.evaluate(async () => {
  const { WRITERS, isUnlocked } = await import('./js/rivals/writers.js');
  const { planFor, PLAN_EXCLUDED } = await import('./js/rivals/plan.js');
  const { HALF_R } = await import('./js/compete/battle.js');
  const res = { n: WRITERS.length, ids: new Set(WRITERS.map((w) => w.id)).size, tags: new Set(WRITERS.map((w) => w.tag)).size, bad: [], plans: [], ranks: [] };
  for (let i = 0; i < WRITERS.length; i++) {
    const w = WRITERS[i];
    if (!w.bio || !w.sig || !w.styles.length || w.skill <= 0 || w.skill > 1) res.bad.push(w.id + ' fields');
    if (i && w.rank < WRITERS[i - 1].rank) res.ranks.push(w.id);
    for (const s of w.styles) {
      if (PLAN_EXCLUDED[s]) { res.bad.push(`${w.id} uses excluded ${s}`); continue; }
      const p = planFor({ ...w, styles: [s] }, { half: HALF_R, limitS: 600, seed: 3 });
      const inHalf = p.strokes.filter((st) => st.pts).every((st) => st.pts.every(([x, y]) => x > HALF_R.x - 6 && x < HALF_R.x + HALF_R.w + 6 && y > -6 && y < HALF_R.h + 6));
      const masks = p.strokes.filter((st) => st.mask).length, unmasks = p.strokes.filter((st) => st.unmask).length;
      res.plans.push(`${w.id}/${s}: ${p.styleId === s ? 'ok' : 'FELL BACK to ' + p.styleId} strokes ${p.strokes.length} masks ${masks}/${unmasks}${inHalf ? '' : ' OUTSIDE HALF'}`);
      if (p.styleId !== s || !inHalf || (masks && !unmasks)) res.bad.push(`${w.id}/${s}`);
    }
  }
  // old 8-writer ladder: beating the old predecessor still opens each old writer
  const old = ['nappi', 'rosti', 'utu', 'kiisu', 'vorna', 'halla', 'myrsky', 'tahka'];
  for (let k = 1; k < old.length; k++) {
    const i = WRITERS.findIndex((w) => w.id === old[k]);
    if (!isUnlocked(i, (id) => id === old[k - 1])) res.bad.push('ladder ' + old[k]);
  }
  res.lockedFresh = WRITERS.filter((_, i) => isUnlocked(i, () => false)).length;
  // tape moves with the piece: iltaraidat mask raster lands on the right half
  const { rasterize } = await import('./js/lessons/shapes.js');
  const p = planFor({ id: 'virta', tag: 'VIRTA', skill: 0.9, shift: 0, styles: ['s-iltaraidat'] }, { half: HALF_R, limitS: 600, seed: 1 });
  const m = p.strokes.find((s) => s.mask); const R = rasterize(m.mask, { x: 0, y: 0, w: 400, h: 200 }, 1);
  let minX = 999, maxX = -1; for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) if (R.m[y * R.w + x]) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
  res.tapeX = [minX, maxX];
  return res;
});
data.plans.forEach((l) => console.log('   ' + l));
ok(data.n >= 18 && data.ids === data.n && data.tags === data.n, `${data.n} writers, unique ids and tags`);
ok(!data.ranks.length, 'writers ordered by rank');
ok(!data.bad.length, 'every style plans, stays on its half, masks paired: ' + data.bad.join(', '));
ok(data.lockedFresh === 1, 'fresh save: only the first writer open');
ok(data.tapeX[0] >= 195 && data.tapeX[1] <= 405, `tape moved onto the right half x ${data.tapeX}`);

// 2. gallery UI from the battle setup
await page.evaluate(() => window.__app.battleUI.open());
await page.waitForSelector('#dlgBattle[open] #btWriters');
await page.click('#btWriters');
await page.waitForSelector('#dlgWriterit[open] .wrcard');
await page.waitForTimeout(700);
const g = await page.evaluate(() => {
  const d = document.querySelector('#dlgWriterit');
  const card = (id) => d.querySelector(`.wrcard[data-writer="${id}"]`);
  return { cards: d.querySelectorAll('.wrcard').length, sirkka: card('sirkka').querySelector('.wrrec').innerText, beaten: [...d.querySelectorAll('.wrcard.beaten')].map((c) => c.dataset.writer),
    tag: card('loimu').querySelector('.wrtag').textContent, sum: d.querySelector('.wrsum').innerText };
});
ok(g.cards >= 18, `gallery shows ${g.cards} cards`);
ok(/1 V/.test(g.sirkka) && /1 T/.test(g.sirkka) && /5,5/.test(g.sirkka), `record vs Sirkka: ${g.sirkka.replace(/\n/g, ' ')}`);
ok(g.beaten.join() === 'nappi,sirkka', 'beaten badges ' + g.beaten.join());
ok(g.tag === 'LOIMU', 'throw-up tag rendered');
await page.screenshot({ path: `${out}/gallery.png` });
await page.click('.wrfilter button:nth-child(8)');
const kings = await page.$$eval('#dlgWriterit .wrcard', (c) => c.map((x) => x.dataset.writer));
ok(kings.join() === 'loimu,tahka,kaamo', 'King filter: ' + kings.join());
await page.screenshot({ path: `${out}/gallery-king.png` });
await page.click('#dlgWriterit .wrcard[data-writer="loimu"] .wrgo');
await page.waitForTimeout(400);
const picked = await page.evaluate(() => ({ gal: document.querySelector('#dlgWriterit').open, bt: document.querySelector('#dlgBattle').open, on: document.querySelector('#btBody .btcard.on b')?.textContent }));
ok(!picked.gal && picked.bt && picked.on === 'Loimu', `Haasta picks Loimu in battle setup (${picked.on})`);

// 3. live battle vs a tape writer (Virta paints iltaraidat with tape)
await page.evaluate(async () => {
  const { WRITER_BY_ID } = await import('./js/rivals/writers.js'); const v = WRITER_BY_ID.virta, keep = v.styles; v.styles = ['s-iltaraidat'];
  const b = window.__app.battleUI; document.querySelector('#dlgBattle').close(); b._setRival('virta'); b._setLimit(10);
  try { await b.start(); } finally { v.styles = keep; }
});
await page.waitForFunction(() => window.__app.battle, null, { timeout: 120000 });
await page.waitForTimeout(+(process.env.WAIT || 8000));
const live = await page.evaluate(() => {
  const a = window.__app, b = a.battle, P = b.player, L = P.list;
  const mi = L.findIndex((s) => s.mask), ui = L.findIndex((s) => s.unmask);
  // fast-forward the writer's hand to a few strokes after the tape goes on
  let g = 0; while (P.i < mi + 12 && g++ < 400000) { P.step(1 / 60); a.eng.now += 1 / 60; }
  const box = P.maskBox, eng = a.eng; let n = 0, left = 0;
  if (box) for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) if (eng.mask[y * eng.W + x]) { n++; if (x < 200 * eng.ppc) left++; }
  a.fullRedraw = true;
  return { s: `${b.w.name}: ${b.plan.style} strokes ${b.plan.strokes.length} at ${P.i} (tape at ${mi}, off at ${ui})`, n, left, ui };
});
console.log('   live ' + live.s);
ok(live.n > 500 && live.left === 0, `live battle: tape on the writer's half (${live.n} px, ${live.left} on player side)`);
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/battle-virta-tape.png` });
const peeled = await page.evaluate((ui) => {
  const a = window.__app, P = a.battle.player; let g = 0;
  while (P.i <= ui && g++ < 900000) { P.step(1 / 60); a.eng.now += 1 / 60; }
  a.fullRedraw = true; return { off: !P.maskBox, i: P.i };
}, live.ui);
ok(peeled.off, 'tape peeled after the stripes');
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/battle-virta.png` });
await page.evaluate(() => { const a = window.__app; a.battle = null; document.querySelector('#battleBar').hidden = true; });

console.log('errors:', errors.slice(0, 10));
ok(!errors.length, 'no page errors');
console.log(fails.length ? `FAILED ${fails.length}` : 'ALL OK', '· shots in', out);
await browser.close();
process.exit(fails.length ? 1 : 0);
