// The view draws only what changed: is anything ever left stale? node nakymatest.mjs [port] [outdir]
// The safety redraws are switched off, then after every action the picture on screen must be the same
// as a fresh full drawing. Also checks that an idle studio and a covered wall really draw nothing.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const port = process.argv[2] || 8765, out = process.argv[3] || '/tmp/nakymatest'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
let fails = 0, n = 0;
const ok = (c, name, extra = '') => { n++; if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', name, extra); };
const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms);
const fresh = async (name, ms = 350) => {
  await wait(ms);
  const r = await ev(() => {
    const V = window.__app.viewer, get = () => [V.ctx, V.octx, V.actx].map((c) => c.getImageData(0, 0, c.canvas.width, c.canvas.height).data), place = () => [V.aim.style.visibility, V.aim.style.transform, V.aim.width, V.aim.height, V.top.style.visibility].join(), A = get(), pa = place(), st = { ...V.stats };
    V.invalidate(); V.lastT = 0; V.draw(performance.now()); const B = get(), d = [0, 0, place() === pa ? 0 : 9999]; let blank = true;
    for (let l = 0; l < 3; l++) if (l === 2 && (A[l].length !== B[l].length || V.aim.style.visibility === 'hidden')) continue; else for (let i = 0; i < A[l].length; i += 4) { const a = A[l][i + 3], q = B[l][i + 3]; if (q) blank = false; if (Math.abs(a - q) > 10 || (a > 10 && (Math.abs(A[l][i] - B[l][i]) > 10 || Math.abs(A[l][i + 1] - B[l][i + 1]) > 10 || Math.abs(A[l][i + 2] - B[l][i + 2]) > 10))) d[l]++; }
    return { d, blank, drew: V.stats.wall > st.wall };
  });
  ok(r.d[0] < 6 && r.d[1] < 6 && r.d[2] < 6 && !r.blank && r.drew, name, r.d[0] + r.d[1] + r.d[2] ? `wall ${r.d[0]} px, top ${r.d[1]} px, reticle ${r.d[2]} px old` : '');
};
const quiet = async (name, ms = 1500, top = 0) => { await wait(900); const a = await ev(() => ({ ...window.__app.viewer.stats })); await wait(ms); const c = await ev(() => ({ ...window.__app.viewer.stats })); ok(c.wall === a.wall && c.part === a.part && c.over - a.over <= top, name, JSON.stringify({ wall: c.wall - a.wall, part: c.part - a.part, top: c.over - a.over })); };
await p.goto(`http://127.0.0.1:${port}/index.html?studio`);
await p.waitForFunction(() => window.__app?.eng && window.__app.viewer?._comp, null, { timeout: 180000 }); await wait(1200);
await ev(() => { const a = window.__app; a.viewer.beat = false; a.settings.realism = 'rento'; a.can.shake = 1; a.cans.forEach((c) => { c.shake = 1; }); });
const box = await p.locator('#view').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
const at = (x, y, o) => p.mouse.move(cx + x, cy + y, o), key = (k) => p.keyboard.press(k), tool = (t) => ev((t) => window.__app.setTool(t), t);
const drag = async (x0, y0, x1, y1, steps = 12) => { await at(x0, y0); await p.mouse.down(); await at(x1, y1, { steps }); await p.mouse.up(); };

await at(0, 0); await fresh('reticle after the cursor moved');
await quiet('an idle studio draws nothing');
{ // nothing of the reticle is cut by its small canvas: the same drawing on a full-size canvas has the same pixels
  const cut = await ev(async () => {
    const a = window.__app, V = a.viewer, bad = [], c = document.createElement('canvas'), keep = { s: a.view.s, d: a.dist, sx: a.cursor.sx, sy: a.cursor.sy };
    for (const cap of ['skinny', 'superfat', 'astrofat', 'calli']) for (const z of [0.5, 4, 8]) for (const dist of [4, 22, 58]) for (const tilt of [0, 55]) for (const [ux, uy] of [[0.5, 0.5], [0.02, 0.03], [0.98, 0.97]]) {
      a.can.capId = cap; a.view.s = z; a.dist = a.distTarget = dist; a.tiltDeg = tilt; a.tiltDir = 2; a.distLocked = true; a.can.clogged = true; a.cursor.sx = V.cssW * ux; a.cursor.sy = V.cssH * uy; const now = performance.now(); a.ghostT = now - 100;
      V.drawAim(now); c.width = V.cv.width; c.height = V.cv.height; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(V.k, 0, 0, V.k, 0, 0); V.drawHud(g, now);
      const A = V.actx.getImageData(0, 0, V.aim.width, V.aim.height).data; g.setTransform(1, 0, 0, 1, 0, 0);
      let sa = 0, sb = 0; const B = g.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < A.length; i += 4) sa += A[i]; for (let i = 3; i < B.length; i += 4) sb += B[i];
      if (Math.abs(sa - sb) > sb * 0.002 + 400) bad.push(`${cap} ${z}x ${dist} cm ${tilt}° ${Math.round(sa / sb * 1000) / 10} %`);
    }
    a.can.clogged = false; a.distLocked = false; a.tiltDeg = 0; a.view.s = keep.s; a.dist = a.distTarget = keep.d; a.cursor.sx = keep.sx; a.cursor.sy = keep.sy; V.invalidate();
    return bad;
  });
  ok(!cut.length, 'the reticle fits its small canvas at every cap, zoom, distance and tilt', cut.slice(0, 4).join(' | '));
}
await at(120, 40); await fresh('reticle follows');
await key('e'); await fresh('next cap', 900);
await p.mouse.wheel(0, 400); await fresh('distance by wheel', 1200);
await p.keyboard.down('Shift'); await p.mouse.wheel(0, 100); await p.keyboard.up('Shift'); await fresh('angle', 900);
await ev(() => { window.__app.selectCan(3); }); await fresh('other can');
await ev(() => { window.__app.setColor('c110'); }); await fresh('other colour');
await ev(() => { window.__app.can.clogged = true; }); await fresh('blocked cap warning');
await ev(() => { window.__app.can.clogged = false; }); await fresh('warning gone');
await key('l'); await fresh('distance locked'); await key('l');
await ev(() => { window.__app.tiltDeg = 30; }); await fresh('tilt'); await ev(() => { window.__app.tiltDeg = 0; });
await ev(() => { window.__app.setCap('superfat'); }); await drag(-300, -80, 200, 60, 40); await fresh('painted stroke, parts only', 900);
await wait(1500); await fresh('drying paint');
await key('Control+z'); await fresh('undo'); await key('Control+Shift+z'); await fresh('redo');
// masks
await tool('card'); await at(60, 60); await fresh('card preview'); await drag(-200, -120, -40, 0); await fresh('new card with handles');
await drag(-120, -60, 40, 20); await fresh('card moved'); await at(41, 21); await p.mouse.down(); await at(90, 60, { steps: 6 }); await fresh('card in the middle of a move'); await p.mouse.up(); await fresh('card let go');
await tool('tape'); await at(-250, 150); await p.mouse.down(); await at(200, 158, { steps: 8 }); await fresh('tape being laid, with the angle mark'); await p.mouse.up(); await fresh('tape on the wall');
await tool('stencil'); await at(200, -80); await fresh('stencil preview'); await p.mouse.down(); await p.mouse.up(); await fresh('stencil placed');
await ev(() => { const a = window.__app; a.hidden.add(a.masks[0].id); a.rebuildMasks(); }); await fresh('mask hidden');
await ev(() => { const a = window.__app; a.hidden.clear(); a.rebuildMasks(); }); await fresh('mask shown');
await key('p'); await wait(60); ok(await ev(() => window.__app.peels.length > 0), 'peel animation runs'); await fresh('peel is gone', 800);
await key('Shift+P'); await fresh('all peeled', 800);
await key('Escape'); await fresh('selection dropped');
// brushes, sticker
await tool('roller'); await fresh('roller'); await drag(-200, 100, 100, 100); await fresh('rolled', 700); await key('d'); await fresh('dipped'); await tool('brush'); await fresh('brush'); await tool('spray');
// zoom and pan
await p.keyboard.down('Control'); await at(50, 20); await p.mouse.wheel(0, -500); await p.keyboard.up('Control'); await fresh('wheel zoom', 700);
{ // five quick notches: nothing lost, and the wall under the cursor stays there; a stroke started on the way lands first
  const T = () => ev(() => { const a = window.__app, v = a.view, c = a.cursor; return { s: v.s, x: (c.sx - v.ox) / v.s, y: (c.sy - v.oy) / v.s, on: a.viewer.goal.on }; });
  await key('Control+1'); await wait(500); await at(140, -60); await wait(50); const a = await T();
  await ev(() => { const cv = document.querySelector('#view'), r = cv.getBoundingClientRect(), c = window.__app.cursor; for (let i = 0; i < 5; i++) cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, clientX: r.left + c.sx, clientY: r.top + c.sy, cancelable: true })); });
  const m = await T(); await wait(600); const z = await T();
  ok(m.on && !z.on && Math.abs(z.s - a.s * Math.exp(0.9)) < 0.01, 'quick wheel turns add up', `${a.s.toFixed(2)} -> ${z.s.toFixed(3)}`);
  ok(Math.hypot(z.x - a.x, z.y - a.y) < 1, 'the wall under the cursor stays there', `${Math.hypot(z.x - a.x, z.y - a.y).toFixed(3)} px`);
  await ev(() => { window.__app.viewer.zoomBy(0.5); }); await p.mouse.down(); const d = await T(); await p.mouse.up(); ok(!d.on && Math.abs(d.s - z.s / 2) < 0.01, 'a stroke starts on a wall that stands still');
  await p.emulateMedia({ reducedMotion: 'reduce' }); const r = await ev(() => { const V = window.__app.viewer, v = window.__app.view, s = v.s; V.zoomBy(1.5); return v.s / s; }); ok(Math.abs(r - 1.5) < 1e-6, 'no glide when less motion is wanted'); await p.emulateMedia({ reducedMotion: 'no-preference' });
}
await ev(() => document.querySelector('#zoomIn').click()); await fresh('zoom button', 700);
await p.keyboard.down('Space'); await drag(0, 0, -150, 60); await p.keyboard.up('Space'); await fresh('panned');
await p.mouse.click(cx + 10, cy + 10); await fresh('dot at close range', 900);
await p.locator('#mini canvas').click({ position: { x: 60, y: 40 } }); await fresh('minimap jump', 700);
await key('Control+1'); await fresh('100 %', 700); await key('Control+0'); await fresh('whole wall', 700);
// window, sharpness, tidy view
await p.setViewportSize({ width: 1600, height: 900 }); await fresh('bigger window', 500); await p.setViewportSize({ width: 1366, height: 768 }); await fresh('smaller window', 500);
await key('Tab'); await fresh('panels hidden', 500); await key('Tab'); await fresh('panels back', 500);
await ev(() => { const a = window.__app; a.setSetting('renderScale', 1.5); a.viewer.resize(); }); await fresh('sharper drawing', 500); await ev(() => { const a = window.__app; a.setSetting('renderScale', 1); a.viewer.resize(); }); await fresh('normal sharpness', 500);
// dialogs and screens
await ev(() => window.__app.actions.openSettings()); await fresh('settings open'); await ev(() => document.querySelector('#setFine')?.click()); await fresh('fine paint switched', 500); await ev(() => document.querySelector('#setFine')?.click()); await key('Escape'); await fresh('settings closed');
await ev(() => window.__app.actions.showMenu()); await wait(500);
await quiet('nothing is drawn under the main menu');
await ev(() => { const a = window.__app; a.eng.markDirty(0, 0, 900, 900); for (let i = 0; i < 900 * 4 * 600; i += 4) { a.eng.rgba[i] = 200; a.eng.rgba[i + 3] = 255; } });
ok(await ev(() => { const V = window.__app.viewer, c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.drawImage(V.comp, 0, 0, 40, 40, 0, 0, 4, 4); return window.__app.eng.dx1 < 0 && g.getImageData(1, 1, 1, 1).data[0] > 90; }), 'a thumbnail taken under the menu is up to date');
await ev(() => window.__app.actions.closeMenu()); await fresh('menu closed, changed wall shows');
await ev(() => { window.__app.ura.open(); }); await wait(900); await quiet('nothing is drawn under the career map'); await ev(() => window.__app.ura.hub.hide()); await fresh('career map closed');
// graphics card compositor
await ev(() => { const a = window.__app; a.setSetting('gpu', 'on'); a.gpu.apply(); }); await wait(1500);
if (await ev(() => window.__app.gpu.on)) { await fresh('graphics card on', 900); await tool('spray'); await drag(-100, 100, 200, 140, 20); await fresh('stroke on the graphics card', 1200); await ev(() => { const a = window.__app; a.setSetting('gpu', 'off'); a.gpu.disable('testi'); }); await fresh('back on the processor', 900); } else console.log('skip graphics card');
// lesson
await ev(() => { window.__app.learn.start('p3-routa'); }); await p.waitForFunction(() => window.__app.lesson || document.querySelector('#dlgConfirm[open]'), null, { timeout: 60000 }); // painted wall: it asks first
if (await p.locator('#dlgConfirm[open]').count()) await p.locator('#dlgConfirm .accent').first().click().catch(() => {});
await p.waitForFunction(() => window.__app.lesson?.les.id === 'p3-routa', null, { timeout: 120000 }); await wait(2500); await fresh('lesson guides', 800); await p.screenshot({ path: `${out}/tehtava.png` });
await ev(() => { window.__app.lesson.guides = false; }); await fresh('guides off'); await ev(() => { window.__app.lesson.guides = true; }); await fresh('guides on');
await ev(() => { window.__app.lesson.ghost = !window.__app.lesson.ghost; }); await fresh('model picture switched', 900);
await quiet('an idle lesson draws nothing', 1500, 0);
await p.keyboard.down('Control'); await at(50, 20); await p.mouse.wheel(0, -700); await p.keyboard.up('Control'); await fresh('guides after a zoom', 900); await drag(0, 0, 160, 30, 20); await fresh('stroke over the guides', 900);
// the lesson's virtual hand: it moves by itself on every frame, and is gone when the model ends
const live = async (name, ms = 1200) => { const a = await ev(() => ({ ...window.__app.viewer.stats, t: performance.now() })); await wait(ms); const c = await ev(() => ({ ...window.__app.viewer.stats, t: performance.now() })); ok(c.over - a.over > (c.t - a.t) / 1000 * 8 && c.part + c.wall > a.part + a.wall, name, JSON.stringify({ top: c.over - a.over, part: c.part - a.part, wall: c.wall - a.wall })); };
await key('Control+0'); await ev(() => [...document.querySelectorAll('#lessonCard button')].find((b) => /^Katso malli/.test(b.textContent))?.click()); await wait(400);
if (await ev(() => !!window.__app.demo)) { await live('the model paints'); await ev(() => [...document.querySelectorAll('#lessonCard button')].find((b) => /^Pysäytä malli/.test(b.textContent))?.click()); await fresh('model over, hand gone', 900); } else ok(false, 'the model starts');
await ev(() => window.__app.learn.quit(false)); await fresh('lesson left', 1200);
// a sketch as a faint picture on the wall
await ev(async () => { const c = document.createElement('canvas'); c.width = 400; c.height = 200; const g = c.getContext('2d'); g.lineWidth = 14; g.strokeRect(20, 20, 360, 160); const ink = await new Promise((r) => c.toBlob(r)); await window.__app.blackbook.ref.use({ id: 'nt', title: 'Testi', ink, thumb: null }); });
await fresh('sketch on the wall'); await ev(() => { const e = document.querySelector('#bbRefAlpha'); e.value = 90; e.dispatchEvent(new Event('input', { bubbles: true })); }); await fresh('sketch stronger');
await ev(() => document.querySelector('#bbRefOn').click()); await fresh('sketch off'); await ev(() => document.querySelector('#bbRefOn').click()); await fresh('sketch on'); await ev(() => window.__app.blackbook.ref.remove()); await fresh('sketch removed');
// viewpoint preview reads the wall picture; battle and jam draw their marks on the top layer
await ev(() => window.__app.viewpoint.open()); await fresh('viewpoint open'); await ev(() => window.__app.viewpoint.close()); ok(!await p.locator('#viewpoint').isVisible(), 'viewpoint window closes');
await ev(() => { const a = window.__app, U = a.battleUI; U._setRival('nappi'); U._setLimit(10); U.start(); }); await wait(500); if (await p.locator('#dlgConfirm[open]').count()) await p.locator('#dlgConfirm .accent').first().click();
await p.waitForFunction(() => window.__app.battle, null, { timeout: 120000 }); await wait(5000); await live('battle: centre line and rival hand', 2000); await p.screenshot({ path: `${out}/battle.png` });
await ev(() => { document.querySelector('#btQuit').click(); }); await wait(500); if (await p.locator('#dlgConfirm[open]').count()) await p.locator('#dlgConfirm .accent').first().click(); await wait(600); await ev(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await fresh('battle over, marks gone', 1500);
await ev(() => { const J = window.__app.jamUI; J.cfg.n = 2; J.cfg.lineup = ['halla', 'utu']; J.start({ limit: 10 }); }); await wait(500); if (await p.locator('#dlgConfirm[open]').count()) await p.locator('#dlgConfirm .accent').first().click();
await p.waitForFunction(() => window.__app.jam, null, { timeout: 120000 }); await wait(6000); await live('jam: slots, names and hands', 2000); await p.screenshot({ path: `${out}/jam.png` });
await ev(() => { window.__app.jamUI.quit(true); }); await wait(500); if (await p.locator('#dlgConfirm[open]').count()) await p.locator('#dlgConfirm .accent').first().click(); await wait(800); await ev(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await fresh('jam over', 1500);
// quality: a new wall in another size
await ev(async () => { const a = window.__app; a.setSetting('quality', 'matala'); await a.loadWall(a.settings.wall, 5); a.viewer.setupWall(); }); await fresh('lower quality', 1500);
await p.screenshot({ path: `${out}/lopuksi.png` });
ok(!errs.length, 'no errors on the page', errs.slice(0, 3).join(' | '));
console.log(`${n - fails}/${n} ok`); await b.close(); process.exit(fails ? 1 : 0);
