// Pictures of the career screens in a chosen state, to be looked at by a person.
//   node urakierros.mjs <port> [outdir] [--view 1366x768] [--state uusi|luku2|luku4|luku6] [--only hub,muistikirja,kauppa,vyo,lappu]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const [vw, vh] = opt('view', '1366x768').split('x').map(Number), state = opt('state', 'luku4'), only = opt('only', 'hub,muistikirja,kauppa,vyo,lappu').split(',');
const [port = '8765', out = '/tmp/kierros'] = args; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh } }), errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
await page.waitForFunction(() => window.__app?.ura && window.__app.eng && window.__app.jamUI, null, { timeout: 180000 });
await page.evaluate((state) => {
  const u = window.__app.ura; localStorage.removeItem('sprayer6500:career'); u.debug.newCareer('KIVI', 0); const c = u.career, M = u.missions.MISSIONS;
  const upto = { uusi: 0, luku2: 1, luku4: 3, luku6: 5 }[state] ?? 3;
  if (upto) {
    const ids = M.filter((m) => m.chapter <= upto && !m.daily && !m.repeat && !m.route && m.type !== 'valinta' && !/^(ss|lo|uu)-/.test(m.id)).map((m) => m.id);
    if (upto >= 5) u.debug.route('muraali'); u.debug.give(420, [0, 700, 1300, 2300, 3900, 5300][upto], { trials: true }); u.debug.complete(...ids);
    for (const id of ['c110', 'c126', 'g0']) c.addCan(id, 'matte', 2); c.setChapter?.(upto + 1); c.save();
  }
  u.open();
}, state);
const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${state}-${vw}-${name}.png` }); };
const scenes = async () => { for (let i = 0; i < 40 && await page.locator('.ura-scene[open]').count(); i++) { await page.locator('.ura-scene .btn').first().click(); await page.waitForTimeout(60); } };
const top = (t) => page.evaluate((t) => [...document.querySelectorAll('.ura-topbtns .btn')].find((b) => b.textContent.trim().startsWith(t))?.click(), t);
await page.waitForTimeout(1200);
if (only.includes('hub')) { await shot('0-avaus'); }
await scenes(); await page.waitForTimeout(500);
if (only.includes('hub')) await shot('1-hub');
if (only.includes('muistikirja')) {
  await top('Muistikirja'); await page.waitForTimeout(600);
  const tabs = await page.evaluate(() => [...document.querySelectorAll('dialog[open] [role=tab]')].map((b) => b.textContent.trim())); console.log('tabs', tabs.join(' | '));
  for (let i = 0; i < tabs.length; i++) { await page.evaluate((i) => document.querySelectorAll('dialog[open] [role=tab]')[i]?.click(), i); await page.waitForTimeout(500); await shot(`2-kirja-${i}-${tabs[i].replace(/[^a-zåäö0-9]/gi, '')}`); }
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
}
if (only.includes('kauppa')) {
  await top('Kauppa'); await page.waitForTimeout(600); await shot('3-kauppa');
  const tabs = await page.evaluate(() => [...document.querySelectorAll('dialog[open] [role=tab]')].map((b) => b.textContent.trim())); console.log('shop', tabs.join(' | '));
  for (let i = 1; i < tabs.length; i++) { await page.evaluate((i) => document.querySelectorAll('dialog[open] [role=tab]')[i]?.click(), i); await shot(`3-kauppa-${i}`); }
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
}
if (only.includes('lappu')) {
  const list = await page.evaluate(() => { const u = window.__app.ura, seen = new Set(), o = []; for (const m of u.missions.MISSIONS) if (!seen.has(m.type) && u.missions.missionStatus(m, u.career).st === 'open') { seen.add(m.type); o.push([m.id, m.type]); } return o; });
  await page.evaluate(() => document.querySelectorAll('.arvo-card button').forEach((b) => b.textContent === 'Selvä' && b.click()));
  console.log('briefs', list.map((x) => x.join(':')).join(' '));
  for (const [id, type] of list) { await page.evaluate((id) => window.__app.ura.hub.openMission(id), id); await shot(`4-lappu-${type}`); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); }
}
console.log(errors.length ? `ERRORS: ${errors.slice(0, 5).join(' | ')}` : 'ERRORS: none'); await browser.close();
