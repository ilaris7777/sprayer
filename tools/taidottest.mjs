// The learning missions in the real game: mentori, apurina and harjoitus with a win, a miss, giving up and a reload in the middle,
// then the skill levels, the proof on a wall, the notebook tab, the practice list and the chapter sum-up. Prints OK/FAIL lines.
//   node taidottest.mjs <port> [outdir] [part,part]   parts: tyypit, jako, taidot, kirja, luku
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const [port = '8915', out = '/tmp/taidot-kuvat', only = ''] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const want = (p) => !only || only.split(',').includes(p);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
const errors = []; let bad = 0;
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
const check = (ok, msg) => { if (!ok) bad++; console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); };
const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), shot = (n) => page.screenshot({ path: `${out}/${n}.png` }), vis = (s) => page.locator(s).count();
const TEST = [
  { id: 'zz-m1', chapter: 1, type: 'mentori', optional: true, lane: 'oppi', title: 'Raamin suora viiva', giver: 'raami', district: 'haarala', spot: 'haarala-paja', brief: 'Raami nojaa oveen ja osoittaa seinää.', intro: [['raami', 'Suora viiva on kuin suora puhe. Harvinainen.']], win: [['raami', 'Noin. Mä en olisi vetänyt sitä paremmin. Olisin, mutta en tänään.']], lose: [['raami', 'Tuo on enemmän aalto kuin viiva.']], fee: 5, params: { lesson: 'p1-vaaka', minScore: 65, note: 'Katso viivan loppuun, älä purkkiin.', skill: { viiva: 1 } }, reward: { money: 5, rep: 8, rel: { raami: 1 } } },
  { id: 'zz-m2', chapter: 1, type: 'mentori', optional: true, lane: 'oppi', title: 'Hallan kylmä viiva', giver: 'halla', district: 'haarala', spot: 'haarala-paja', brief: 'Halla ei sano mitään turhaa.', intro: [['halla', 'Outline. Kerran.']], win: [['halla', 'Kelpaa.']], lose: [['halla', 'Ei.']], params: { lesson2: 't-outline', lesson: 'p2-throwup', minScore: 70, note: 'Yksi veto, ei kahta.', skill: { outline: 1 } }, reward: { money: 5, rep: 8 } },
  { id: 'zz-a1', chapter: 1, type: 'apurina', optional: true, lane: 'oppi', title: 'Vornan kirjaimet', giver: 'vorna', district: 'haarala', spot: 'haarala-paja', brief: 'Vorna piirtää, sinä täytät.', intro: [['vorna', 'Mä vedän rajat. Sä pysyt niiden sisällä.']], win: [['vorna', 'Mittasin. Pysyit.']], lose: [['vorna', 'Kaksi senttiä yli.']], params: { lesson: 'p2-throwup', with: 'vorna', minScore: 65, note: 'Fill tehdään reunasta keskelle.', skill: { taytto: 1 } }, reward: { money: 5, rep: 8, rel: { vorna: 1 } } },
  { id: 'zz-a2', chapter: 1, type: 'apurina', optional: true, title: 'Kaksi vaihetta', giver: 'kiisu', district: 'haarala', spot: 'haarala-paja', brief: 'Liian lyhyt jaettavaksi.', params: { lesson: 'p2-tagi', with: 'kiisu', minScore: 60 }, reward: { rep: 5 } },
  { id: 'zz-h1', chapter: 1, type: 'harjoitus', optional: true, lane: 'oppi', title: 'Aamujumppa', giver: 'raami', district: 'haarala', spot: 'haarala-paja', brief: 'Kaksi toistoa ennen kahvia.', win: [['raami', 'Käsi heräsi. Mä en vielä.']], params: { lessons: ['t-vaaka', 't-olematon', 't-pysty'], min: 6 }, reward: { money: 2, rep: 3 } },
];
async function boot(fresh = true) {
  await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
  await page.waitForFunction(() => window.__app?.ura && window.__app.eng, null, { timeout: 180000 });
  await ev(([list, fresh]) => { const u = window.__app.ura; if (fresh) { localStorage.clear(); u.debug.newCareer('KIVI', 0); for (const id of ['c1-01']) u.debug.complete(id); } u.registerMissions(list); u.open(); }, [TEST, fresh]);
  await wait(500); await scenes();
}
async function scenes() { while (await vis('.ura-scene[open]')) { await page.locator('.ura-scene .btn').first().click(); await wait(60); } }
const lesson = () => page.waitForFunction(() => window.__app.lesson && window.__app.ura.runner.active, null, { timeout: 120000 });
const start = async (id) => { await ev((id) => { window.__app.ura.debug.start(id); }, id); await wait(300); if (await vis('#dlgConfirm[open]')) await page.locator('#dlgConfirm .accent').first().click(); await lesson(); await wait(300); };
const st = (id) => ev((id) => { const c = window.__app.ura.career, m = c.ms(id); return { st: m.st, done: m.done, best: m.best, money: c.money, rep: c.rep, aborted: c.d.stats.aborted, skills: { ...c.d.skills }, notes: c.d.notes.length, active: !!window.__app.ura.runner.active, lesson: !!window.__app.lesson, hub: window.__app.ura.hub.visible, learn: !document.querySelector('#learn').hidden, side: document.querySelectorAll('.taidot-vieressa').length }; }, id);
// paint the open phase with the lesson's own model (as the player) and hand it in through the real dialog; score: force a result
const phase = async (score = null, pick = 'next', name = '') => {
  await ev((score) => { const a = window.__app, r = a.learn._auto(); if (score != null) { r.score = score; r.stars = score >= 50 ? 1 : 0; for (const x of r.rows) x.s = score / 100; } a.lesson.last = r; a.lesson._fake = r; }, score);
  await ev(() => { const a = window.__app, r = a.lesson._fake, d = document.querySelector('#dlgResult'); a.lesson.auto = false; d.innerHTML = `<form method="dialog"><h2>Vaihe</h2><div class="rbig"><b class="rscore">${r.score}</b></div><div class="row end"><button class="btn accent" value="next">Seuraava</button></div></form>`; d.returnValue = ''; d.showModal(); a.emit({ celebrate: { kind: 'phase', dlg: d, stars: r.stars, score: r.score } }); });
  await wait(250); const said = await ev(() => document.querySelector('#dlgResult .taidot-sanoo p')?.textContent || ''); if (name) await shot(name);
  await ev((v) => document.querySelector('#dlgResult').close(v), pick); await wait(400); return said;
};
const closeResult = async (name) => { await page.waitForSelector('.ura-result[open]', { timeout: 60000 }); await wait(1300); if (name) await shot(name); const t = await page.locator('.ura-result').innerText(); await page.locator('.ura-result .btn.accent').click(); await wait(500); await scenes(); return t; };
