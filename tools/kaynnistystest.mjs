// How fast does the game start? Serves folders over HTTP/2 with gzip, like a real web host, and answers every request 60 ms late.
// Usage: node kaynnistystest.mjs [runs] folder [folder…]   (prints medians in ms from the start of the load)
import http2 from 'node:http2'; import { gzipSync } from 'node:zlib'; import { readFileSync, statSync, mkdtempSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { join, extname, normalize } from 'node:path'; import { tmpdir } from 'node:os';
import { chromium } from 'playwright';
const runs = +process.argv[2] || 5, dirs = process.argv.slice(3), key = mkdtempSync(`${tmpdir()}/kaynnistys-`), LAG = 60;
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-keyout', `${key}/k.pem`, '-out', `${key}/c.pem`], { stdio: 'ignore' });
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }, packed = new Map(), open = new Set();
const serve = (dir) => new Promise((res) => {
  const s = http2.createSecureServer({ key: readFileSync(`${key}/k.pem`), cert: readFileSync(`${key}/c.pem`), allowHTTP1: true }, (q, r) => setTimeout(() => { // the network's round trip
    open.add(q.url); r.on('finish', () => open.delete(q.url));
    const f = join(dir, normalize(decodeURIComponent(q.url.split('?')[0])));
    if (q.url === '/fontit.css') return void setTimeout(() => { r.writeHead(200, { 'content-type': 'text/css' }); r.end(''); }, 300); // stands for the font service
    try { let b = packed.get(f); if (!b) { if (!statSync(f).isFile()) throw 0; b = readFileSync(f); if (f.endsWith('index.html')) b = Buffer.from(b.toString().replace(/https:\/\/fonts\.googleapis\.com\/css2[^"]*/, '/fontit.css')); packed.set(f, b = gzipSync(b)); } r.writeHead(200, { 'content-type': TYPE[extname(f)] || 'application/octet-stream', 'content-encoding': 'gzip', 'cache-control': 'max-age=600' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  }, LAG)); s.on('sessionError', (e) => console.log('session', e.message)); s.listen(0, '127.0.0.1', () => res(s));
});
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), got = dirs.map(() => []);
const servers = await Promise.all(dirs.map(serve)), med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
for (let r = 0; r < runs; r++) for (let k = 0; k < servers.length; k++) {
  const i = (k + r) % servers.length, s = servers[i]; // every folder is first, in the middle and last equally often
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1366, height: 768 } }), page = await ctx.newPage();
  await page.addInitScript(() => { const T = window.__t = {}, look = () => { const m = document.getElementById('menu'); if (!T.menu && window.__app?.menu && m && !m.hidden) T.menu = performance.now(); if (!T.menu) requestAnimationFrame(look); }; requestAnimationFrame(look); });
  await page.goto(`https://localhost:${s.address().port}/index.html`, { waitUntil: 'commit', timeout: 180000 }); 
  const done = await page.waitForFunction(() => window.__t?.menu && performance.getEntriesByName('first-contentful-paint').length, null, { timeout: 60000, polling: 200 }).then(() => true, () => false);
  if (!done) { console.log('STUCK', dirs[i], 'unanswered:', [...open].join(' '), await page.evaluate(() => JSON.stringify({ t: window.__t, ready: document.readyState, app: !!window.__app, waiting: performance.getEntriesByType('resource').length, vis: document.visibilityState })).catch((e) => e.message)); await ctx.close(); continue; }
  got[i].push(await page.evaluate(() => ({ paint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? NaN, menu: window.__t.menu }))); if (process.env.VERBOSE) console.log(dirs[i], JSON.stringify(got[i].at(-1))); await ctx.close();
}
for (const [i, d] of dirs.entries()) console.log(`${d}: first paint ${Math.round(med(got[i].map((g) => g.paint)))}, menu usable ${Math.round(med(got[i].map((g) => g.menu)))} ms (${got[i].length}/${runs} runs), all menus ${got[i].map((g) => Math.round(g.menu)).join(' ')}`);
await browser.close(); process.exit(0);
