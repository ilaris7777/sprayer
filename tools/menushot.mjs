// Main menu with the real feature entries at common desktop sizes: screenshots and fit checks.
// node menushot.mjs <port|url> [outdir]
import { chromium } from 'playwright';
const arg = process.argv[2] || '8844';
const base = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html` : arg.replace(/\?.*$/, '');
const out = process.argv[3] || '/tmp/menushot';
import { mkdirSync } from 'fs'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
let ok = true;
for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.goto(base);
  await page.waitForFunction(() => window.__app && window.__app.eng && document.querySelector('#menu .mgrp'), null, { timeout: 180000 });
  await page.waitForTimeout(2200);
  await page.mouse.move(5, 5);
  await page.screenshot({ path: `${out}/menu-${w}x${h}.png` });
  const r = await page.evaluate(() => {
    const items = [...document.querySelectorAll('#menu .throw')].map((t) => {
      const tw = t.querySelector('.tw'), sub = t.querySelector('.sub, small, .ts'), b = t.getBoundingClientRect();
      return { go: t.dataset.go, group: t.closest('.mgrp')?.dataset.group, title: tw?.textContent,
        cut: !!tw && (tw.scrollWidth > tw.clientWidth + 1 || tw.scrollWidth > t.clientWidth + 2),
        subCut: !!sub && sub.scrollWidth > sub.clientWidth + 1 && getComputedStyle(sub).textOverflow !== 'ellipsis',
        off: b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.left < -1 || b.top < -1, w: Math.round(b.width), h: Math.round(b.height) };
    });
    const titles = items.map((i) => i.title);
    return { items, dup: titles.filter((t, k) => titles.indexOf(t) !== k), scroll: document.querySelector('#menu').scrollHeight > innerHeight + 1 };
  });
  const bad = r.items.filter((i) => i.cut || i.off || i.subCut);
  console.log(`${w}x${h}:`, r.items.map((i) => `${i.group}:${i.title}${i.cut ? '(CUT)' : ''}${i.off ? '(OFF)' : ''}${i.subCut ? '(SUBCUT)' : ''}`).join(' | '), r.dup.length ? `DUP ${r.dup}` : '', r.scroll ? 'SCROLLS' : '');
  if (bad.length || r.dup.length) ok = false;
  await page.close();
}
console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
console.log(ok && !errs.length ? 'PASS' : 'FAIL', 'screenshots in', out);
await browser.close();
process.exit(ok && !errs.length ? 0 : 1);
