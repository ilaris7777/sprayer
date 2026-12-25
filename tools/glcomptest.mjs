// WebGL2 compositor test: paints a wall (real strokes, tape, plus patches of every finish and mask material),
// compares the GPU canvas with the CPU compositeRegion (mean and max per-channel difference), times both,
// then the same on the night wall (yotiili: warm/cool lamp tint on the paint, GPU forced on),
// then checks the Asetukset option and the fallback on a lost context.
// Usage: node glcomptest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
const arg = process.argv[2] || '8828';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/glcomp';
import { mkdirSync } from 'fs'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.viewer.comp, null, { timeout: 180000 });
await page.waitForTimeout(500);
// synthetic pictures, both looks: runs with beads, chrome, candy over chrome, neon on light and dark, wet paint,
// day and night, at the resolutions of matala (4), normaali (6) and ultra (10)
const synth = await page.evaluate(async () => {
  const { compositeRegion, setFine, isFine } = await import('./js/render/compositor.js');
  const { GLCompositor, testEngine, diffStats } = await import('./js/render/gl-compositor.js');
  const gc = new GLCompositor(), was = isFine(), rows = [], shots = {};
  for (const fine of [true, false]) for (const ppc of [4, 6, 10]) for (const night of [false, true]) {
    setFine(fine);
    const e = testEngine(224, 160, ppc, night), cpu = new Uint8ClampedArray(e.W * e.H * 4);
    compositeRegion(e, cpu, 0, 0, e.W, e.H); gc.composite(e, null);
    const g = gc.read(), d = diffStats(cpu, g);
    let w = null; for (let i = 0; i < cpu.length && !w; i += 4) for (let c = 0; c < 3; c++) if (Math.abs(cpu[i + c] - g[i + c]) === d.max) { const j = i >> 2; w = { x: j % e.W, y: (j / e.W) | 0, c, cpu: cpu[i + c], gpu: g[i + c], fin: e.fin[j] }; break; }
    // drying: redrawing two rectangles only must give the same picture as redrawing everything
    e.now += 3; for (let t = 0; t < e.tiles.length; t++) e.drying.tile(t);
    compositeRegion(e, cpu, 0, 0, e.W, e.H); gc.composite(e, [{ x: 0, y: 0, w: 128, h: 160 }, { x: 128, y: 0, w: 96, h: 160 }]);
    const g2 = gc.read(), key = ppc + '/' + night;
    // the comparison must not be empty: the looks differ from each other, and wet paint differs from drier paint
    const wetGain = diffStats(g, g2).mean, look = fine ? null : diffStats(g2, shots[key]).mean; shots[key] = g2;
    rows.push({ fine, ppc, night, mean: d.mean, max: d.max, big: d.big, dried: diffStats(cpu, g2).mean, wetGain, look, worst: w });
  }
  setFine(was); gc.destroy();
  return rows;
});
for (const r of synth) console.log(`synthetic ${r.fine ? 'hieno ' : 'vanha '} ppc ${String(r.ppc).padStart(2)} ${r.night ? 'night' : 'day  '}: mean ${r.mean.toFixed(3)}, max ${r.max}, >8: ${(r.big * 100).toFixed(3)} %, dried ${r.dried.toFixed(3)}, wet against dry ${r.wetGain.toFixed(2)}${r.look == null ? '' : `, against hieno ${r.look.toFixed(2)}`}`, r.max > 8 ? JSON.stringify(r.worst) : '');
const synthOk = synth.every((r) => r.mean < 1 && r.dried < 1 && r.big < 0.005 && (r.look == null || r.look > 1) && (r.fine && r.ppc > 4.5 ? r.wetGain > 0.2 : r.wetGain === 0));
console.log('synthetic', synthOk ? 'OK' : 'FAIL');
if (process.env.SYNTH) { await browser.close(); process.exit(synthOk ? 0 : 1); } // only this part
const st0 = await page.evaluate(() => ({ on: __app.gpu.on, status: __app.gpu.status(), test: __app.gpu.test, W: __app.eng.W, H: __app.eng.H, glCanvas: __app.viewer.comp === (__app.gpu.gc && __app.gpu.gc.canvas) }));
console.log('start (auto):', JSON.stringify(st0));
// SwiftShader here: auto keeps the CPU path, so switch to "Päällä" to test the GPU path
if (!st0.on) {
  await page.evaluate(() => document.getElementById('dlgSettings').showModal());
  await page.selectOption('#setGpu', 'on');
  await page.evaluate(() => document.getElementById('dlgSettings').close());
  await page.waitForTimeout(400);
  Object.assign(st0, await page.evaluate(() => ({ on: __app.gpu.on, status: __app.gpu.status(), test: __app.gpu.test, glCanvas: __app.viewer.comp === (__app.gpu.gc && __app.gpu.gc.canvas) })));
  console.log('päällä:', JSON.stringify(st0));
}

const box = await page.locator('#view').boundingBox();
const X = (x) => box.x + box.width * x, Y = (y) => box.y + box.height * y;
async function stroke(pts, ms = 900) {
  await page.mouse.move(X(pts[0][0]), Y(pts[0][1])); await page.mouse.down();
  for (let i = 1; i <= 40; i++) {
    const u = i / 40 * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k;
    await page.mouse.move(X(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f), Y(pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f));
    await page.waitForTimeout(ms / 40);
  }
  await page.mouse.up();
}
await page.keyboard.press('KeyT');
await page.mouse.move(X(0.15), Y(0.6)); await page.mouse.down(); await page.mouse.move(X(0.5), Y(0.6), { steps: 8 }); await page.mouse.up();
await page.keyboard.press('KeyB'); await page.keyboard.press('Digit4');
await stroke([[0.12, 0.45], [0.55, 0.5], [0.15, 0.55], [0.5, 0.68]], 1500);
await page.keyboard.press('Digit6');
await stroke([[0.2, 0.25], [0.4, 0.25]], 2500);
// patches of every finish with film ridges, and cardboard / stencil-card masks (written straight into the engine)
await page.evaluate(() => {
  const e = __app.eng, W = e.W, H = e.H;
  const x0 = Math.round(W * 0.58), y0 = Math.round(H * 0.15), bw = Math.round(W * 0.05), bh = Math.round(H * 0.35);
  for (let f = 0; f < 7; f++) for (let y = y0; y < y0 + bh; y++) for (let x = x0 + f * bw; x < x0 + (f + 1) * bw; x++) {
    const i = y * W + x;
    e.rgba[i * 4] = 60 + f * 28; e.rgba[i * 4 + 1] = 220 - f * 20; e.rgba[i * 4 + 2] = 80 + ((y - y0) % 120); e.rgba[i * 4 + 3] = Math.min(255, 40 + (y - y0) * 2);
    e.fin[i] = f; e.th[i] = ((x >> 3) % 3 === 0 ? 4 : 0.8) + ((y >> 4) % 4 === 0 ? 2.5 : 0);
  }
  const my0 = Math.round(H * 0.6), mh = Math.round(H * 0.15);
  for (let y = my0; y < my0 + mh; y++) for (let x = x0; x < x0 + 7 * bw; x++) {
    const i = y * W + x, k = x - x0;
    e.mask[i] = k % 60 < 6 ? 0 : k % 60 < 10 ? 140 : 255; e.mat[i] = 2 + ((k / (3.5 * bw)) | 0) % 2;
    if ((x + y) % 3 === 0) { e.ov[i * 4] = 30; e.ov[i * 4 + 1] = 160; e.ov[i * 4 + 2] = 240; e.ov[i * 4 + 3] = 180; }
  }
  e.markDirty(x0, y0, x0 + 7 * bw, my0 + mh);
});
await page.waitForTimeout(600); // the frame loop composites the dirty rects on the GPU

const cmp = () => page.evaluate(async () => {
  const { compositeRegion } = await import('./js/render/compositor.js');
  const { diffStats } = await import('./js/render/gl-compositor.js');
  const e = __app.eng, cpu = new Uint8ClampedArray(e.W * e.H * 4);
  compositeRegion(e, cpu, 0, 0, e.W, e.H);
  const g = __app.gpu.gc.read();
  const d = diffStats(cpu, g);
  // painted pixels only, so the bare wall does not water the mean down
  let s = 0, n = 0; for (let i = 0; i < cpu.length; i += 4) if (e.rgba[i + 3] || e.mask[i >> 2]) for (let c = 0; c < 3; c++) { s += Math.abs(cpu[i + c] - g[i + c]); n++; }
  const worst = []; for (let i = 0; i < cpu.length && worst.length < 6; i += 4) for (let c = 0; c < 3; c++) if (Math.abs(cpu[i + c] - g[i + c]) > 8) { const j = i >> 2; worst.push({ x: j % e.W, y: (j / e.W) | 0, c, cpu: cpu[i + c], gpu: g[i + c], fin: e.fin[j], mask: e.mask[j] }); break; }
  return { ...d, paintedMean: s / Math.max(1, n), paintedPx: n / 3, worst };
});
if (!st0.on) { console.log('GPU path is off here, nothing to compare'); }
let inc = null, full = null;
if (st0.on) {
  inc = await cmp();
  console.log(`incremental (dirty rects): mean ${inc.mean.toFixed(3)} (painted ${inc.paintedMean.toFixed(3)}, ${inc.paintedPx} px), max ${inc.max}, >8: ${(inc.big * 100).toFixed(3)} %`);
  await page.evaluate(() => { __app.fullRedraw = true; }); await page.waitForTimeout(300);
  full = await cmp();
  if (process.env.WORST) console.log(JSON.stringify(inc.worst));
  console.log(`full redraw:               mean ${full.mean.toFixed(3)} (painted ${full.paintedMean.toFixed(3)}), max ${full.max}, >8: ${(full.big * 100).toFixed(3)} %`);
  await page.screenshot({ path: out + '/1-gpu-wall.png' });

  const t = await page.evaluate(async () => {
    const { compositeRegion } = await import('./js/render/compositor.js');
    const e = __app.eng, gc = __app.gpu.gc, buf = new Uint8ClampedArray(e.W * e.H * 4);
    const time = (fn, n) => { fn(); const t0 = performance.now(); for (let k = 0; k < n; k++) fn(); return (performance.now() - t0) / n; };
    const r = { x: Math.round(e.W * 0.3), y: Math.round(e.H * 0.3), w: 256, h: 256 };
    return {
      cpuFull: time(() => compositeRegion(e, buf, 0, 0, e.W, e.H), 3),
      gpuFull: time(() => { gc.composite(e, null); gc.finish(); }, 3),
      cpuRect: time(() => compositeRegion(e, buf, r.x, r.y, r.w, r.h), 20),
      gpuRect: time(() => { gc.composite(e, [r]); gc.finish(); }, 20),
      cores: navigator.hardwareConcurrency, renderer: (() => { const g = gc.gl, x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); })(),
    };
  });
  console.log(`timing (${t.renderer}): full wall CPU ${t.cpuFull.toFixed(1)} ms, GPU ${t.gpuFull.toFixed(1)} ms; 256x256 rect CPU ${t.cpuRect.toFixed(2)} ms, GPU ${t.gpuRect.toFixed(2)} ms (GPU incl. upload + sync)`);
}

// night wall (yotiili): the warm/cool lamp tint must match on the GPU too
let night = null;
if (st0.on) {
  const nw = await page.evaluate(async () => { const ok = await __app.actions.changeWall('yotiili', true, true, 4242); return { ok, wall: __app.eng.wall.id, glow: !!__app.eng.wall.glow, night: !!(__app.eng.wall.params && __app.eng.wall.params.night), on: __app.gpu.on }; });
  console.log('night wall:', JSON.stringify(nw));
  await page.waitForTimeout(400);
  await page.keyboard.press('KeyB'); await page.keyboard.press('Digit3');
  await stroke([[0.1, 0.3], [0.9, 0.35], [0.1, 0.5], [0.9, 0.6]], 1600);
  // every finish across the lamp pool (warm) and the dark edge (cool)
  await page.evaluate(() => {
    const e = __app.eng, W = e.W, H = e.H, bw = Math.round(W / 14), y0 = Math.round(H * 0.1), bh = Math.round(H * 0.8);
    for (let f = 0; f < 7; f++) for (let y = y0; y < y0 + bh; y++) for (let x = f * 2 * bw; x < (f * 2 + 1) * bw; x++) {
      const i = y * W + x;
      e.rgba[i * 4] = 200 - f * 20; e.rgba[i * 4 + 1] = 90 + f * 20; e.rgba[i * 4 + 2] = 120 + ((y - y0) % 100); e.rgba[i * 4 + 3] = 255;
      e.fin[i] = f; e.th[i] = (x >> 3) % 3 === 0 ? 4 : 0.8;
    }
    e.markDirty(0, y0, W, y0 + bh);
  });
  await page.waitForTimeout(600);
  const ninc = await cmp();
  await page.evaluate(() => { __app.fullRedraw = true; }); await page.waitForTimeout(300);
  const nfull = await cmp();
  // the tint really applies: paint under the lamp is warmer than paint in the dark
  const tint = await page.evaluate(() => {
    const e = __app.eng, g = e.wall.glow; let hw = 0, hc = 0, rw = 0, rc = 0, bw = 0, bc = 0;
    const px = __app.gpu.gc.read();
    for (let i = 0; i < e.W * e.H; i++) if (e.rgba[i * 4 + 3] === 255 && e.fin[i] === 0) { if (g[i] > 200) { hw++; rw += px[i * 4]; bw += px[i * 4 + 2]; } else if (g[i] < 30) { hc++; rc += px[i * 4]; bc += px[i * 4 + 2]; } }
    return { warmRB: hw ? rw / Math.max(1, bw) : null, coolRB: hc ? rc / Math.max(1, bc) : null, warmPx: hw, coolPx: hc };
  });
  console.log(`night incremental: mean ${ninc.mean.toFixed(3)} (painted ${ninc.paintedMean.toFixed(3)}), max ${ninc.max}; full: mean ${nfull.mean.toFixed(3)} (painted ${nfull.paintedMean.toFixed(3)}), max ${nfull.max}, >8: ${(nfull.big * 100).toFixed(3)} %`);
  console.log('night tint (R/B of matte paint, warm pool vs dark):', JSON.stringify(tint));
  await page.screenshot({ path: out + '/1b-gpu-night.png' });
  night = nw.ok && nw.glow && nw.night && nw.on && ninc.mean < 2 && nfull.mean < 2 && nfull.paintedMean < 2 && (tint.warmRB == null || tint.coolRB == null || tint.warmRB > tint.coolRB);
  console.log('night wall', night ? 'OK' : 'FAIL');
}

// Asetukset: the option exists and switches the path live
await page.evaluate(() => document.getElementById('dlgSettings').showModal());
await page.waitForTimeout(200);
await page.locator('#dlgSettings').screenshot({ path: out + '/2-settings.png' });
const ui = await page.evaluate(() => ({ val: document.getElementById('setGpu')?.value, info: document.getElementById('setGpuInfo')?.textContent }));
console.log('settings:', JSON.stringify(ui));
await page.selectOption('#setGpu', 'off'); await page.waitForTimeout(300);
const offS = await page.evaluate(() => ({ on: __app.gpu.on, info: document.getElementById('setGpuInfo').textContent, cpuCanvas: __app.viewer.comp instanceof HTMLCanvasElement && __app.viewer.comp !== __app.gpu.gc?.canvas }));
console.log('pois:', JSON.stringify(offS));
await page.selectOption('#setGpu', 'auto'); await page.waitForTimeout(300);
console.log('auto:', JSON.stringify(await page.evaluate(() => ({ on: __app.gpu.on, info: document.getElementById('setGpuInfo').textContent }))));
await page.selectOption('#setGpu', 'on'); await page.waitForTimeout(300);
const autoS = await page.evaluate(() => ({ on: __app.gpu.on, info: document.getElementById('setGpuInfo').textContent }));
console.log('päällä:', JSON.stringify(autoS));
await page.evaluate(() => document.getElementById('dlgSettings').close());

// lost context: falls back to the CPU and keeps drawing; comes back when restored
let lost = null;
if (autoS.on) {
  lost = await page.evaluate(async () => {
    const ext = __app.gpu.gc.gl.getExtension('WEBGL_lose_context');
    ext.loseContext(); await new Promise((r) => setTimeout(r, 300));
    const a = { on: __app.gpu.on, reason: __app.gpu.reason, cpuCanvas: __app.viewer.comp !== __app.gpu.gc.canvas };
    ext.restoreContext(); await new Promise((r) => setTimeout(r, 600));
    return { ...a, backOn: __app.gpu.on };
  });
  console.log('context lost:', JSON.stringify(lost));
  await stroke([[0.3, 0.8], [0.45, 0.82]], 800); await page.waitForTimeout(300);
  const after = await cmp();
  console.log(`after restore: mean ${after.mean.toFixed(3)}, max ${after.max}`);
}
await page.screenshot({ path: out + '/3-end.png' });
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
const pass = st0.on && synthOk && night && full.mean < 2 && inc.mean < 2 && !offS.on && autoS.on && lost && !lost.on && lost.backOn && !errors.length;
console.log(pass ? 'PASS' : 'FAIL', 'screenshots in', out);
await browser.close();
process.exit(pass ? 0 : 1);
