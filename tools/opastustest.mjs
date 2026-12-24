// End-to-end test for the opastus feature: first-run tour, searchable help and one-time hints.
// Usage: node opastustest.mjs [port] [outdir]   (serve the worktree on that port first)
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
const port = process.argv[2] || '8830';
const out = process.argv[3] || '/tmp/shots-opastus';
mkdirSync(out, { recursive: true });
const url = `http://127.0.0.1:${port}/index.html?studio&opastus`;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [], fails = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fails.push(msg); };
const step = () => page.evaluate(() => document.querySelector('#opTour .op-tcard')?.dataset.step || null);
const waitStep = async (id, ms = 4000) => { try { await page.waitForFunction((s) => document.querySelector('#opTour .op-tcard')?.dataset.step === s, id, { timeout: ms }); return true; } catch { return false; } };

await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });

// ---- key bindings in the help match input.js ----
const inputSrc = readFileSync(new URL('../js/ui/input.js', import.meta.url), 'utf8');
const toolKeys = Object.fromEntries([...inputSrc.match(/TOOL_KEYS = \{([^}]*)\}/)[1].matchAll(/Key(\w): '(\w+)'/g)].map((m) => [m[1], m[2]]));
const rows = await page.evaluate(async () => {
  const { helpSections } = await import('./js/help/content.js');
  return helpSections().flatMap((s) => s.groups.flatMap((g) => (g.rows || []).map((r) => ({ sec: s.id, g: g.t, k: r[0], d: r[1] }))));
});
const sel = rows.filter((r) => r.sec === 'tyokalut' && r.g === 'Valinta');
for (const [k, tool] of Object.entries(toolKeys)) ok(sel.some((r) => r.k.split(' / ').includes(k)), `help lists tool key ${k} (${tool})`);
ok(sel.find((r) => r.d === 'spray')?.k === 'B', 'spray key in help is B');
ok(!rows.some((r) => r.k === 'S' && /spray/i.test(r.d)), 'no row says S selects spray');
for (const k of ['Ctrl+Shift+S', 'Shift+C', 'Shift+Q / Shift+E', 'Esc', 'G', 'U', 'N', 'D', 'L', 'Tab', 'F1', 'F2']) ok(rows.some((r) => r.k === k), `help has ${k}`);

// ---- tour starts on the first studio entry ----
ok(await waitStep('hello', 8000), 'tour starts on first studio entry');
await page.waitForTimeout(400);
await page.screenshot({ path: out + '/1-tour-hello.png' });
await page.click('#opTour [data-op=next]');
ok(await waitStep('spray'), 'step spray');
const vb = await page.locator('#view').boundingBox();
await page.mouse.move(vb.x + vb.width * 0.3, vb.y + vb.height * 0.6); await page.mouse.down();
await page.mouse.move(vb.x + vb.width * 0.6, vb.y + vb.height * 0.62, { steps: 12 }); await page.mouse.up();
ok(await waitStep('dist'), 'stroke advances to dist');
for (let k = 0; k < 4; k++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(60); }
ok(await waitStep('shake'), 'wheel advances to shake');
await page.screenshot({ path: out + '/2-tour-shake.png' });
await page.keyboard.down('KeyR'); await page.waitForTimeout(900); await page.keyboard.up('KeyR');
ok(await waitStep('caps'), 'holding R advances to caps');
await page.keyboard.press('KeyE');
ok(await waitStep('color'), 'E advances to colours');
await page.click('#palette button >> nth=5');
ok(await waitStep('tools'), 'palette click advances to tools');
await page.keyboard.press('KeyJ');
ok(await waitStep('masks'), 'J advances to masks');
await page.keyboard.press('KeyT');
ok(await waitStep('undo'), 'T advances to undo');
await page.screenshot({ path: out + '/3-tour-undo.png' });
await page.keyboard.press('Control+KeyZ');
ok(await waitStep('clean'), 'Ctrl+Z advances to Tab step');
await page.keyboard.press('Tab'); await page.waitForTimeout(250);
ok(await page.evaluate(() => /Tab uudelleen/.test(document.querySelector('.op-ttext').textContent)), 'Tab step asks to press Tab again');
await page.keyboard.press('Tab');
ok(await waitStep('help'), 'second Tab advances to help step');
ok(await page.evaluate(() => !document.getElementById('app').classList.contains('clean')), 'panels are back');
const hintsDuringTour = await page.evaluate(() => window.__app.opastus.state().hints);
ok(!hintsDuringTour.roller && !hintsDuringTour.tape, 'no hints during the tour');
await page.keyboard.press('F1');
await page.waitForTimeout(700);
ok(await page.evaluate(() => document.getElementById('dlgOhje')?.open), 'F1 opens the new help');
ok(await page.evaluate(() => !window.__app.opastus.tour.active() && window.__app.opastus.state().tourDone), 'tour finished and remembered');

// ---- help ----
ok(await page.evaluate(() => document.querySelectorAll('#dlgOhje .op-tab').length === 6), 'help has 6 sections');
await page.screenshot({ path: out + '/4-help.png' });
await page.keyboard.type('teippi');
await page.waitForTimeout(250);
const hits = await page.evaluate(() => ({ n: document.querySelectorAll('#dlgOhje .op-body mark').length, c: document.querySelector('#dlgOhje .op-count').textContent }));
ok(hits.n > 2 && /osumaa/.test(hits.c), `search "teippi" finds matches (${hits.c})`);
await page.screenshot({ path: out + '/5-help-search.png' });
await page.fill('#dlgOhje .op-search', 'qqqzz'); await page.waitForTimeout(100);
ok(await page.evaluate(() => !!document.querySelector('#dlgOhje .op-empty')), 'no-hit search shows the empty state');
await page.fill('#dlgOhje .op-search', 'ctrl+z'); await page.waitForTimeout(100);
ok(await page.evaluate(() => document.querySelectorAll('#dlgOhje .op-rows dt.hit').length > 0), 'key search highlights key chips');
await page.click('#dlgOhje .op-search');
await page.keyboard.press('Escape'); await page.waitForTimeout(100);
ok(await page.evaluate(() => document.getElementById('dlgOhje').open && document.querySelector('#dlgOhje .op-search').value === ''), 'first Esc clears the search');
await page.click('#dlgOhje .op-tab[data-sec=maalit]'); await page.waitForTimeout(150);
ok(await page.evaluate(() => /Astro Fat/.test(document.querySelector('#dlgOhje .op-body').textContent)), 'caps section lists caps from data');
await page.click('#dlgOhje .op-tab[data-sec=muodot]'); await page.waitForTimeout(150);
ok(await page.evaluate(() => /Battle/.test(document.querySelector('#dlgOhje .op-body').textContent)), 'modes section lists modes');
await page.keyboard.press('Escape'); await page.waitForTimeout(250);
ok(await page.evaluate(() => !document.getElementById('dlgOhje').open), 'Esc closes help');
await page.click('#helpBtn'); await page.waitForTimeout(200);
ok(await page.evaluate(() => document.getElementById('dlgOhje').open && !document.getElementById('dlgHelp').open), 'Ohjeet button opens the new help');
await page.keyboard.press('Escape'); await page.waitForTimeout(200);

// ---- one-time hints ----
await page.keyboard.press('KeyB'); await page.waitForTimeout(100);
await page.keyboard.press('KeyK'); await page.waitForTimeout(500);
ok(await page.evaluate(() => document.querySelector('.op-hint.on')?.dataset.hint === 'brush'), 'first brush pick shows a hint');
await page.screenshot({ path: out + '/6-hint-brush.png' });
await page.keyboard.press('KeyC'); await page.waitForTimeout(500);
ok(await page.evaluate(() => document.querySelector('.op-hint.on')?.dataset.hint === 'card'), 'card hint replaces it');
await page.keyboard.press('KeyB'); await page.keyboard.press('KeyK'); await page.waitForTimeout(500);
ok(await page.evaluate(() => document.querySelector('.op-hint.on')?.dataset.hint !== 'brush'), 'brush hint is not shown twice');
await page.click('.tabs [data-tab=stencils]'); await page.click('#newStencil'); await page.waitForTimeout(600);
ok(await page.evaluate(() => !!document.querySelector('#dlgEditor .op-hint.on[data-hint=editor]')), 'stencil editor hint shows inside the cutting table');
await page.screenshot({ path: out + '/7-hint-editor.png' });
await page.keyboard.press('Escape'); await page.waitForTimeout(300);

// ---- persistence and replay ----
await page.reload();
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.opastus, null, { timeout: 180000 });
await page.waitForTimeout(2500);
ok(!(await step()) || !(await page.evaluate(() => window.__app.opastus.tour.active())), 'tour does not start again after reload');
await page.keyboard.press('F1'); await page.waitForTimeout(300);
await page.click('#dlgOhje [data-op=tour]');
ok(await waitStep('hello'), 'tour replays from Ohjeet');
await page.click('#opTour [data-op=skip]'); await page.waitForTimeout(500);
ok(await page.evaluate(() => !window.__app.opastus.tour.active()), 'skip ends the tour');

console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log(fails.length ? `FAILED ${fails.length}` : 'ALL OK', '· shots in', out);
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
