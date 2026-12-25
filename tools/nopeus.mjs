// Loading speed: first paint and long tasks of the menu, wall loads, undo, lesson start.
// node nopeus.mjs [port] [menu,walls,undo,lesson] [lesson ids]     works on older versions of the game too
import { chromium } from 'playwright';
const port = process.argv[2] || 8765, what = (process.argv[3] || 'menu,walls,undo,lesson').split(','), ids = (process.argv[4] || 'p3-routa,p2-throwup').split(',');
const base = `http://127.0.0.1:${port}/index.html`;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
const errs = [];
async function open(url) {
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => {
    window.__lt = []; const mark = window.__mark = {};
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
    // when the first picture of the menu wall is on screen: old versions paint it on the main thread
    const iv = setInterval(() => { const a = window.__app; if (!a) return; if (!mark.app) mark.app = performance.now(); if (a.eng && !mark.eng) mark.eng = performance.now(); if ((a.menuEng || a.menuBg?.ready) && !mark.menuBg) mark.menuBg = performance.now(); if (mark.eng && (mark.menuBg || location.search)) clearInterval(iv); }, 5);
  });
  await p.goto(url);
  return { p, ctx };
}
const long = (list, from = 0, min = 50) => list.filter((x) => x[0] >= from && x[1] >= min).map((x) => x[1]);

if (what.includes('menu')) {
  for (let rep = 0; rep < 3; rep++) {
    const { p, ctx } = await open(base);
    await p.waitForFunction(() => window.__mark.eng && window.__mark.menuBg, null, { timeout: 180000 });
    await p.waitForTimeout(2500);
    const r = await p.evaluate(() => { const fcp = performance.getEntriesByName('first-contentful-paint')[0], m = window.__mark; return { fcp: fcp && Math.round(fcp.startTime), app: Math.round(m.app), menuBg: Math.round(m.menuBg), wall: Math.round(m.eng), lt: window.__lt }; });
    console.log(`menu   first paint ${r.fcp} ms, app ${r.app}, menu wall ${r.menuBg}, studio wall ${r.wall}, long tasks ${JSON.stringify(r.lt.map((x) => x.join('+')))}`);
    await ctx.close();
  }
}
if (what.some((w) => w !== 'menu')) {
  const { p } = await open(`${base}?studio`);
  p.on('dialog', (d) => d.accept());
  await p.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer && window.__app.viewer.comp, null, { timeout: 180000 });
  await p.waitForTimeout(1500);
  if (what.includes('walls')) for (const q of ['normaali', 'korkea']) for (const w of ['buff', 'brick', 'underpass']) {
    const r = await p.evaluate(async ({ q, w }) => {
      const a = window.__app; a.settings.quality = q; const out = { ms: [], back: [] };
      for (let k = 0; k < 2; k++) {
        const t0 = performance.now(); window.__lt.length = 0; await a.loadWall(w, 1000 + k); a.viewer.setupWall(); out.ms.push(Math.round(performance.now() - t0));
        await new Promise((r) => setTimeout(r, 400)); (out.lt ||= []).push(...window.__lt.map((x) => x[1]));
      }
      for (let k = 0; k < 2; k++) { const t1 = performance.now(); await a.loadWall(w, 1000 + k); a.viewer.setupWall(); out.back.push(Math.round(performance.now() - t1)); await new Promise((r) => setTimeout(r, 200)); }
      return out;
    }, { q, w });
    console.log(`wall   ${q} ${w}: new ${r.ms.join(' / ')} ms, back to it ${r.back.join(' / ')} ms, long tasks ${JSON.stringify(r.lt)}`);
  }
  if (what.includes('undo')) for (const q of ['normaali', 'korkea']) {
    const r = await p.evaluate(async (q) => {
      const a = window.__app; a.settings.quality = q; await a.loadWall('buff', 7); a.viewer.setupWall();
      const { paintNow } = await import('./js/lessons/painter.js');
      const cans = [{ colorId: 'c110', capId: 'superfat', line: 'gloss', shake: 1 }, { colorId: 'g0', capId: 'nyfat', line: 'matte', shake: 1 }];
      const S = []; for (let y = 40; y <= 160; y += 3) S.push({ can: 0, pts: [[40, y], [360, y]], dist: 22, speed: 160 });
      a.history.begin('Pohja', a.getState()); paintNow(a.eng, S, cans, { settle: 200 });
      const med = (t) => { t.sort((x, y) => x - y); return +t[t.length >> 1].toFixed(1); };
      const draw = () => { const V = a.viewer; if (V.invalidate) V.invalidate(); a.compositeDirty(V.cctx, V.img); V.cctx.getImageData(0, 0, 1, 1); };
      draw();
      a.history.begin('Veto', a.getState()); paintNow(a.eng, [{ can: 1, pts: [[100, 90], [220, 100]], dist: 12, speed: 40 }], cans, { settle: 100 }); draw();
      const un = [], re = [];
      for (let k = 0; k < 7; k++) { let t = performance.now(); a.undo(); draw(); un.push(performance.now() - t); await new Promise((r) => setTimeout(r, 30)); t = performance.now(); a.redo(); draw(); re.push(performance.now() - t); await new Promise((r) => setTimeout(r, 30)); }
      a.fullRedraw = true; const t = performance.now(); draw(); const full = performance.now() - t;
      return { undo: med(un), redo: med(re), full: Math.round(full) };
    }, q);
    console.log(`undo   ${q}: undo ${r.undo} ms, redo ${r.redo} ms (whole wall ${r.full} ms)`);
  }
  if (what.includes('lesson')) {
    await p.evaluate(async () => { const a = window.__app; a.settings.quality = 'normaali'; await a.loadWall('buff', 7); a.viewer.setupWall(); a.history.undoStack.length = 0; });
    for (const id of ids) for (const again of [false, true]) {
      const t = await p.evaluate(async ({ id, again }) => {
        const a = window.__app; window.__lt.length = 0; if (again) { a.learn.quit(false); await new Promise((r) => setTimeout(r, 300)); window.__lt.length = 0; }
        const t0 = performance.now(); let ready = 0, img = 0;
        const run = a.learn.start(id).then(() => { ready = performance.now() - t0; });
        await new Promise((r) => { const iv = setInterval(() => { const L = a.lesson; if (L && L.les.id === id && L.view && L.p.images && L.p.images.length) { img = performance.now() - t0; clearInterval(iv); r(); } }, 10); });
        await run; await new Promise((r) => setTimeout(r, 300));
        return { ready: Math.round(ready), img: Math.round(img), lt: window.__lt.map((x) => x[1]) };
      }, { id, again });
      console.log(`lesson ${id}${again ? ' (again)' : ''}: ready ${t.ready} ms, model picture ${t.img} ms, long tasks ${JSON.stringify(t.lt)}`);
    }
  }
}
console.log('ERRORS:', errs.length ? errs.slice(0, 8) : 'none');
await b.close();
