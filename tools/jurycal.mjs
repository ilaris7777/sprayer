// Calibration: lesson models (good work) and synthetic bad work through the jury.
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8765/index.html?studio';
const only = process.argv[3] ? process.argv[3].split(',') : ['p2-throwup', 's-throw', 'p3-fullcolor', 's-full', 'p4-wild', 'p2-tagi', 's-tagi', 's-hollow', 'p5-muraali', 's-roller', 'p3-sapluuna', 'p3-fade', 's-fade', 'p1-kallistus', 'p4-rullalauta', 's-ikoni-hymy', 'p3-3d-valo', 'p4-wildfull'];
const synth = (process.argv[4] || 'scribble,drippy,tiny,blob,rainbow,muddy,tiltall,farfill').split(',');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('dialog', (d) => d.accept());
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
const judge = () => page.evaluate(async () => {
  const { measure } = await import('./js/judging/metrics.js'); const { verdict } = await import('./js/judging/jury.js');
  const a = window.__app, M = measure(a.eng, a.slog.active); const v = verdict(M);
  const im = M.img, st = M.st;
  return { v, raw: v.refused ? null : { area: Math.round(im.areaCm2), holes: +im.holes.toFixed(2), inA: +im.innerAlpha.toFixed(2), h6: +im.h6.toFixed(2), h7: +im.h7.toFixed(2), grain: +im.grain.toFixed(3), soft: +im.softEdge.toFixed(2), ovs: +im.overspray.toFixed(3), nC: im.nColors, lum: +im.lumRange.toFixed(2), wallC: +im.wallContrast.toFixed(2), hues: im.hues.length, outl: +im.outline.toFixed(2), size: +im.sizeUse.toFixed(3), bal: +im.balanceX.toFixed(2), stray: +im.stray.toFixed(3), fob: +im.fillOfBox.toFixed(2), n: st.n, jit: +st.jitter.toFixed(3), cv: +st.speedCV.toFixed(2), len: Math.round(st.meanLen), slSD: st.slantSD && Math.round(st.slantSD), iso: st.isolation && +st.isolation.toFixed(1), solid: +im.solid.toFixed(2), lineness: +im.lineness.toFixed(1), ll: +(st.lineLenCm / Math.sqrt(im.areaCm2)).toFixed(1), still: +st.stillShare.toFixed(2), drips: st.drips, dI: st.dripsIntended, dg: +st.distGood.toFixed(2), far: +st.distFar.toFixed(2), blend: +(im.blend || 0).toFixed(3), mud: +(im.mud || 0).toFixed(2), tilt: +st.tiltShare.toFixed(2), feats: im.features.map((f) => `${f.id}:${f.ring.toFixed(2)}/${f.over.toFixed(2)}`).join(' ') } };
});
const show = (name, r) => {
  if (r.v.refused) return console.log(`${name}: HYLÄTTY – ${r.v.reason}`);
  console.log(`${name}: ${r.v.total} ${r.v.title} | ${r.v.criteria.map((c) => `${c.id} ${c.score}`).join(', ')} | Q ${Object.entries(r.v.q).map(([k, v]) => k + ' ' + v.toFixed(2)).join(' ')}`);
  console.log('   ' + JSON.stringify(r.raw));
  for (const j of r.v.judges) console.log(`   ${j.name} ${j.score}: ${j.comment}`);
};
for (const id of only) {
  if (id === 'x') continue;
  await page.evaluate((id) => window.__app.learn.start(id), id);
  await page.waitForTimeout(300);
  if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm button[value=yes], #dlgConfirm .accent').first().click().catch(() => {});
  await page.waitForFunction((id) => window.__app.lesson && window.__app.lesson.les.id === id, id, { timeout: 180000 });
  await page.evaluate(() => window.__app.slog.reset());
  for (;;) { await page.evaluate(() => window.__app.learn._auto()); if (!(await page.evaluate(() => window.__app.learn._next()))) break; }
  show(id, await judge());
  await page.evaluate(() => window.__app.learn.quit?.(false));
}
// synthetic bad work on a fresh buffed wall
for (const kind of synth) {
  await page.evaluate(async (kind) => {
    const a = window.__app; a.learn.quit?.(); a.settings.wall = 'buff'; await a.loadWall?.('buff', 5);
    a.slog.reset();
    const { paintNow } = await import('./js/lessons/painter.js');
    let r = 12345; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const S = [], cans = [{ colorId: 'c106', capId: 'nyfat', line: 'matte' }, { colorId: 'c126', capId: 'skinny', line: 'matte' }, { colorId: 'c138', capId: 'superfat', line: 'matte' }, { colorId: 'c118', capId: 'nyfat', line: 'matte' }, { colorId: 'c102', capId: 'nyfat', line: 'matte' }, { colorId: 'c111', capId: 'nyfat', line: 'matte' }];
    const wig = (x0, y0, n, step, wob) => { const p = [[x0, y0]]; let ang = R() * 6.28; for (let i = 0; i < n; i++) { ang += (R() - 0.5) * wob; const l = p[p.length - 1]; p.push([l[0] + Math.cos(ang) * step, l[1] + Math.sin(ang) * step]); } return p; };
    if (kind === 'scribble') for (let i = 0; i < 25; i++) S.push({ can: i % 2, pts: wig(120 + R() * 160, 60 + R() * 80, 12, 3 + R() * 4, 2.5), dist: 10 + R() * 25, speed: 8 + R() * 50 });
    if (kind === 'drippy') for (let i = 0; i < 10; i++) S.push({ can: 0, pts: [[150 + i * 8, 70], [152 + i * 8, 120]], dist: 4, speed: 4 });
    if (kind === 'tiny') S.push({ can: 1, pts: [[200, 100], [212, 103]], dist: 8, speed: 20 }, { can: 1, pts: [[205, 96], [206, 108]], dist: 8, speed: 20 });
    if (kind === 'blob') for (let y = 60; y < 140; y += 3) S.push({ can: 2, pts: [[140, y], [260, y]], dist: 20, speed: 35 });
    if (kind === 'rainbow') for (let i = 0; i < 40; i++) S.push({ can: i % 6, pts: wig(40 + R() * 320, 20 + R() * 160, 6, 4, 1.2), dist: 18, speed: 25 });
    if (kind === 'muddy') for (let k = 0; k < 5; k++) for (let y = 70; y < 130; y += 4) S.push({ can: [0, 1, 3, 4, 5][k], pts: [[150 + k * 6, y], [250 - k * 6, y + 3]], dist: 30, speed: 28, cap: 'superfat' });
    if (kind === 'tiltall') for (let i = 0; i < 12; i++) S.push({ can: 1, pts: [[140 + i * 10, 80], [146 + i * 10, 130]], dist: 12, speed: 24, tilt: 0.75, tiltDir: 0 });
    if (kind === 'farfill') for (let y = 70; y < 130; y += 3) S.push({ can: 2, pts: [[140, y], [260, y]], dist: 40, speed: 30 });
    paintNow(a.eng, S, cans, { settle: 600, log: a.slog, wobble: kind === 'scribble' ? 0.6 : 0.05 });
    a.fullRedraw = true;
  }, kind);
  show('synth-' + kind, await judge());
}
console.log('errors:', errors.slice(0, 10));
await browser.close();
