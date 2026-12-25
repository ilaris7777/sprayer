// Walks through the game's screens on a small display and lists what is cut off, overlapping or outside the window.
//   node ahtaus.mjs [port] [outdir] [--view 1366x768] [--only menu,studio,ura]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const [vw, vh] = opt('view', '1366x768').split('x').map(Number), only = opt('only', 'menu,studio,ura').split(','), [port = '8765', out = '/tmp/ahtaus'] = args; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errs = []; let bad = 0, n = 0;
const open = async (q) => { const p = await browser.newPage({ viewport: { width: vw, height: vh } }); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); await p.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); }); await p.goto(`http://127.0.0.1:${port}/index.html${q}`); await p.waitForFunction(() => window.__app?.ura && window.__app.eng && window.__app.jamUI, null, { timeout: 120000 }); await p.waitForTimeout(900); return p; };
const scan = (p) => p.evaluate(() => {
  const top = [...document.querySelectorAll('dialog[open]')].pop() || [...document.querySelectorAll('.overlay')].filter((o) => !o.hidden && o.offsetParent !== null).pop() || document.body, out = [], T = (e) => (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50), name = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ').slice(0, 2).join('.')}`;
  const seen = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null; const s = getComputedStyle(e); return s.visibility === 'hidden' || +s.opacity < 0.05 ? null : { r, s }; };
  if (top !== document.body) { const r = top.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) out.push(`IKKUNAN ULKOPUOLELLA ${name(top)}`); }
  for (const e of top.querySelectorAll('*')) {
    if (e.closest('svg') || e.tagName === 'SELECT' || e.tagName === 'OPTION' || e.tagName === 'CANVAS') continue; const v = seen(e); if (!v) continue; const { s } = v, text = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    if (text && s.display !== 'inline' && e.scrollWidth > e.clientWidth + 2 && s.textOverflow !== 'ellipsis' && e.clientWidth) out.push(`TEKSTI EI MAHDU ${name(e)} "${T(e)}" ${e.scrollWidth}>${e.clientWidth}`);
    if (['hidden', 'clip'].includes(s.overflowY) && e.scrollHeight > e.clientHeight + 6 && e.clientHeight > 12 && T(e) && !/clamp/.test(s.cssText || '') && s.webkitLineClamp === 'none') out.push(`LEIKKAUTUU ${name(e)} "${T(e)}" ${e.scrollHeight}>${e.clientHeight}`);
  }
  for (const box of new Set([...top.querySelectorAll('button')].map((b) => b.parentElement))) { const B = [...box.children].filter((b) => b.tagName === 'BUTTON' && seen(b)); for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i].getBoundingClientRect(), b = B[j].getBoundingClientRect(), w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 6 && h > 6 && getComputedStyle(B[i]).position !== 'absolute') out.push(`PÄÄLLEKKÄIN "${T(B[i])}" ja "${T(B[j])}"`); } }
  return { where: name(top), out: [...new Set(out)].slice(0, 12) };
});
const see = async (p, id) => { await p.waitForTimeout(450); const r = await scan(p); n++; if (r.out.length) { bad++; console.log(`${id} (${r.where})`); for (const l of r.out) console.log(`   ${l}`); await p.screenshot({ path: `${out}/${id.replace(/[^\wåäö-]+/gi, '_')}.png` }); } };
const shut = async (p) => { await p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); }); await p.waitForTimeout(200); };
const tabs = async (p, id) => { const k = await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].pop()?.querySelectorAll('[role=tab]').length || 0); for (let i = 1; i < k; i++) { await p.evaluate((i) => [...document.querySelectorAll('dialog[open]')].pop()?.querySelectorAll('[role=tab]')[i]?.click(), i); await see(p, `${id}-välilehti-${i}`); } };
const jobs = {
  async menu() {
    let p = await open(''); await see(p, 'valikko'); const go = await p.evaluate(() => [...document.querySelectorAll('#menu [data-go]')].filter((b) => b.offsetParent).map((b) => b.dataset.go));
    for (const g of go) { await p.close(); p = await open(''); await p.evaluate((g) => document.querySelector(`#menu [data-go="${g}"]`).click(), g); await p.waitForTimeout(900); await see(p, `valikko-${g}`); await tabs(p, `valikko-${g}`); }
    await p.close();
  },
  async studio() {
    const p = await open('?studio'); await see(p, 'studio'); const ids = await p.evaluate(() => [...document.querySelectorAll('#top button')].map((b, i) => [i, b.textContent.trim() || b.title]).filter(([, t]) => !/Uusi seinä|Valikko|PNG|kumo|Tyhj/i.test(t)));
    for (const [i, t] of ids) { await p.evaluate((i) => document.querySelectorAll('#top button')[i].click(), i); await see(p, `studio-${t}`); await tabs(p, `studio-${t}`); await shut(p); await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
    for (const d of ['dlgHelp', 'dlgSettings', 'dlgAudio', 'dlgEditor', 'dlgSticker', 'dlgPaste']) { await p.evaluate((d) => { const x = document.getElementById(d); if (!x.open) x.showModal(); }, d); await see(p, `studio-${d}`); await tabs(p, `studio-${d}`); await shut(p); }
    await p.close();
  },
  async ura() {
    const p = await open('?studio'); await p.evaluate(() => { const u = window.__app.ura, M = u.missions.MISSIONS; u.debug.newCareer('KIVI', 0); const ids = M.filter((m) => m.chapter <= 4 && !m.daily && !m.repeat && !m.route && m.type !== 'valinta' && !/^(ss|lo|uu)-/.test(m.id)).map((m) => m.id); u.debug.give(420, 2300, { trials: true }); u.debug.complete(...ids); u.career.setChapter?.(5); for (const id of ['c110', 'c126', 'g0']) u.career.addCan(id, 'matte', 2); u.career.save(); u.open(); }); await p.waitForTimeout(1200);
    for (let i = 0; i < 40 && await p.locator('.ura-scene[open]').count(); i++) { if (i < 3) await see(p, `ura-tarina-${i}`); await p.locator('.ura-scene .btn').first().click(); await p.waitForTimeout(80); } await p.evaluate(() => document.querySelectorAll('.arvo-card button').forEach((b) => b.textContent === 'Selvä' && b.click()));
    await see(p, 'ura-kartta'); const names = await p.evaluate(() => [...document.querySelectorAll('.ura-topbtns .btn')].map((b) => b.textContent.trim()).filter((t) => !/valikko/i.test(t))); for (const t of names) { await p.evaluate((t) => [...document.querySelectorAll('.ura-topbtns .btn')].find((b) => b.textContent.trim() === t)?.click(), t); await p.waitForTimeout(300); await see(p, `ura-${t}`); await tabs(p, `ura-${t}`); await shut(p); }
    const list = await p.evaluate(() => { const u = window.__app.ura, k = {}, o = []; for (const m of u.missions.MISSIONS) if ((k[m.type] = (k[m.type] || 0) + 1) <= 3) o.push(m.id); return o; }); for (const id of list) { await p.evaluate((id) => { const m = window.__app.ura.missions.MISSION_BY_ID[id]; m.requires = {}; for (const k of ['show', 'route', 'trial', 'cooldown', 'rivalOf']) delete m[k]; window.__app.ura.hub.openMission(id); }, id); await see(p, `ura-lappu-${id}`); await shut(p); }
    await p.close();
  },
};
await Promise.all(only.map((k) => jobs[k]())); console.log(`${n} näkymää, ${bad} joissa huomautettavaa${errs.length ? `, virheet: ${[...new Set(errs)].slice(0, 4).join(' | ')}` : ', ei virheitä'}`); await browser.close();
