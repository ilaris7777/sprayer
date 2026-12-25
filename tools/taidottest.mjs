// The learning missions in the real game: mentori, apurina and harjoitus with a win, a miss, giving up and a reload in the middle,
// then the skill levels, the proof on a wall, the notebook tab, the practice list and the chapter sum-up. Prints OK/FAIL lines.
//   node taidottest.mjs <port> [outdir] [part,part]   parts: tyypit, jako, malli, kirja, luku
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
  { id: 'zz-m2', chapter: 1, type: 'mentori', optional: true, lane: 'oppi', title: 'Hallan kylmä viiva', giver: 'halla', district: 'haarala', spot: 'haarala-paja', brief: 'Halla ei sano mitään turhaa.', intro: [['halla', 'Outline. Kerran.']], win: [['halla', 'Kelpaa.']], lose: [['halla', 'Ei.']], params: { lesson2: 'zz-ei-ole', lesson: 'p2-throwup', minScore: 70, note: 'Yksi veto, ei kahta.', skill: { outline: 1 } }, reward: { money: 5, rep: 8 } },
  { id: 'zz-a1', chapter: 1, type: 'apurina', optional: true, lane: 'oppi', title: 'Vornan kirjaimet', giver: 'vorna', district: 'haarala', spot: 'haarala-paja', brief: 'Vorna piirtää, sinä täytät.', intro: [['vorna', 'Mä vedän rajat. Sä pysyt niiden sisällä.']], win: [['vorna', 'Mittasin. Pysyit.']], lose: [['vorna', 'Kaksi senttiä yli.']], params: { lesson: 'p2-throwup', with: 'vorna', minScore: 65, note: 'Fill tehdään reunasta keskelle.', skill: { taytto: 1 } }, reward: { money: 5, rep: 8, rel: { vorna: 1 } } },
  { id: 'zz-a2', chapter: 1, type: 'apurina', optional: true, title: 'Kaksi vaihetta', giver: 'kiisu', district: 'haarala', spot: 'haarala-paja', brief: 'Liian lyhyt jaettavaksi.', params: { lesson: 'p2-tagi', with: 'kiisu', minScore: 60 }, reward: { rep: 5 } },
  { id: 'zz-h1', chapter: 1, type: 'harjoitus', optional: true, lane: 'oppi', title: 'Aamujumppa', giver: 'raami', district: 'haarala', spot: 'haarala-paja', brief: 'Kaksi toistoa ennen kahvia.', win: [['raami', 'Käsi heräsi. Mä en vielä.']], params: { lessons: ['t-vaaka', 't-olematon', 't-pysty'], min: 6 }, reward: { money: 2, rep: 3 } },
];
async function boot(fresh = true, more = '') {
  await page.goto(`http://127.0.0.1:${port}/index.html?studio${more}`);
  await page.waitForFunction(() => window.__app?.ura && window.__app.eng, null, { timeout: 180000 });
  await ev(([list, fresh]) => { const u = window.__app.ura; if (fresh) { localStorage.clear(); u.debug.newCareer('KIVI', 0); for (const id of ['c1-01']) u.debug.complete(id); } u.registerMissions(list); u.open(); }, [TEST, fresh]);
  await wait(500); await scenes();
}
async function scenes() { while (await vis('.ura-scene[open]')) { await page.locator('.ura-scene .btn').first().click(); await wait(60); } }
const lesson = () => page.waitForFunction(() => window.__app.lesson && window.__app.ura.runner.active, null, { timeout: 120000 });
const start = async (id) => { await ev((id) => { window.__app.ura.debug.start(id); }, id); await wait(300); if (await vis('#dlgConfirm[open]')) await page.locator('#dlgConfirm .accent').first().click(); await lesson(); await wait(300); };
const lessonIs = (id) => page.waitForFunction((id) => window.__app.lesson?.les.id === id, id, { timeout: 60000 }).then(() => true, () => false); // the next lesson bakes its wall first
const st = (id) => ev((id) => { const c = window.__app.ura.career, m = c.ms(id); return { st: m.st, done: m.done, best: m.best, money: c.money, rep: c.rep, aborted: c.d.stats.aborted, skills: { ...c.d.skills }, notes: c.d.notes.length, active: !!window.__app.ura.runner.active, lesson: !!window.__app.lesson, hub: window.__app.ura.hub.visible, learn: !document.querySelector('#learn').hidden, side: document.querySelectorAll('.taidot-vieressa').length }; }, id);
// paint a part of the open phase with the lesson's own model (as the player) and hand it in with Enter, like the player does
const phase = async ({ frac = 1, pick = 'next', name = '' } = {}) => {
  await ev(async (frac) => {
    const { paintNow } = await import('/js/lessons/painter.js'), a = window.__app, c = a.lesson; c.auto = true;
    if (frac >= 1) a.learn._auto(); else { const st = a.learn._phaseStrokes(c.p, c.phase); a.eng.now += 30; c.shakeAtFirst = 1; paintNow(a.eng, st.slice(0, Math.max(1, Math.round(st.length * frac))), c.p.B.cans, { settle: 300, log: a.slog }); a.rebuildMasks(false, true); a.fullRedraw = true; }
    a.learn.key('Enter');
  }, frac);
  await page.waitForSelector('#dlgResult[open]', { timeout: 60000 }); const score = await ev(() => window.__app.lesson?.last?.score); // the grade comes a moment later, behind a veil on a slow machine
  await wait(700); const said = await ev(() => document.querySelector('#dlgResult .taidot-sanoo p')?.textContent || ''); if (name) await shot(name);
  await ev((v) => document.querySelector('#dlgResult').close(v), pick); await wait(500); return { score, said };
};
const lessonAll = async (o = {}) => { const n = await ev(() => window.__app.lesson.p.B.phases.length); let r; for (let k = await ev(() => window.__app.lesson.phase); k < n; k++) { r = await phase(k === n - 1 ? o : { ...o, name: '' }); } return r; };
const closeResult = async (name) => { await page.waitForSelector('.ura-result[open]', { timeout: 60000 }); await wait(1300); if (name) await shot(name); const t = await page.locator('.ura-result').innerText(); await page.locator('.ura-result .btn.accent').click(); await wait(500); await scenes(); return t.replace(/\s+/g, ' '); };
const say = () => ev(() => document.querySelector('.taidot-vieressa.puhuu p')?.textContent || '');

if (want('tyypit')) {
  await boot(); let s, t; const m0 = await st('zz-m1');
  await start('zz-m1'); await page.waitForSelector('.taidot-vieressa.puhuu p', { timeout: 30000 }).catch(() => {}); const hello = await say(); await shot('m1-1-vieressa'); s = await st('zz-m1');
  check(s.active && s.lesson && !s.hub && s.side === 1 && hello.length > 5 && s.money === m0.money, `mentori: lesson open, the person beside says "${hello}", no fee`);
  t = await phase({ name: 'm1-2-vaihe' }); check(t.score >= 65 && t.said, `mentori: ${t.score} points, coach says "${t.said}"`);
  t = await closeResult('m1-3-tulos'); s = await st('zz-m1');
  check(s.st === 'done' && s.skills.viiva === 1 && s.notes === 1 && s.money > m0.money && !s.side && !s.lesson && s.hub, `mentori win: ${JSON.stringify(s)}`); console.log(`     ${t.slice(0, 420)}`);

  await start('zz-m2'); const m1 = await st('zz-m2'); await lessonAll({ frac: 0.3 });
  await page.waitForSelector('.taidot-puhe[open]', { timeout: 60000 }); await wait(900); await shot('m2-1-puhe'); t = await page.locator('.taidot-puhe').innerText(); console.log(`     ${t.replace(/\s+/g, ' ')}`);
  check((await vis('.taidot-puhe button')) === 3, 'under the bar: talk with leave, drill and again');
  await page.locator('.taidot-puhe [data-id="drill"]').click(); await page.waitForFunction(() => window.__app.lesson && window.__app.lesson.les.id !== 'p2-throwup', null, { timeout: 60000 }).catch(() => {}); await wait(300); const dr = await ev(() => window.__app.lesson.les.id); check(dr !== 'p2-throwup', `the drill opens: ${dr}`);
  await lessonAll(); await page.waitForFunction(() => window.__app.lesson?.les.id === 'p2-throwup', null, { timeout: 60000 }).catch(() => {}); check((await ev(() => window.__app.lesson?.les.id)) === 'p2-throwup', 'after the drill back to the lesson');
  await page.locator('.ura-hud .btn, .ura-hud button').last().click(); await wait(300); const q = await page.locator('#dlgConfirm').innerText(); await page.locator('#dlgConfirm .accent').click(); await wait(700); s = await st('zz-m2');
  check(s.st === 'open' && s.money === m1.money && s.rep === m1.rep && s.aborted === 0 && s.hub && !s.lesson && !s.learn && !s.active && !s.side, `giving up costs nothing: ${q.replace(/\s+/g, ' ').slice(0, 90)} ${JSON.stringify(s)}`);
  await start('zz-m2'); await lessonAll({ frac: 0.3 }); await page.waitForSelector('.taidot-puhe[open]'); await page.locator('.taidot-puhe [data-id="leave"]').click(); await wait(700); s = await st('zz-m2');
  check(s.st === 'open' && s.hub && !s.lesson && !s.side && s.best > 0, `leaving from the talk keeps it open and remembers the best: ${s.best}`);
  await start('zz-m2'); await ev(() => document.querySelector('#lessonCard .btn[data-quit], #lessonCard .lquit')?.click() ?? window.__app.learn.quit(true)); await wait(800); s = await st('zz-m2');
  check(s.st === 'open' && s.hub && !s.learn && !s.active, 'the lesson card\'s own quit returns to the career');

  const h0 = await st('zz-h1'); await start('zz-h1'); await wait(300); check((await ev(() => window.__app.lesson.les.id)) === 't-vaaka', 'harjoitus: first drill'); await phase({ frac: 0.2 });
  check(await lessonIs('t-pysty'), 'harjoitus: the unknown id is skipped, second drill'); await phase(); await wait(600);
  if (await vis('.taidot-puhe[open]')) { await shot('h1-1-puhe'); await page.locator('.taidot-puhe [data-id="again"]').click(); await wait(700); check(await lessonIs('t-vaaka'), 'only the weakest drill again'); await phase(); }
  t = await closeResult('h1-2-tulos'); s = await st('zz-h1'); check(s.st === 'done' && s.best > 0 && s.money > h0.money, `harjoitus win ${s.best}`); console.log(`     ${t.slice(0, 420)}`);
  await start('zz-h1'); await phase(); await lessonIs('t-pysty'); await wait(300); await phase(); t = await closeResult(); s = await st('zz-h1'); check(s.done === 2 && /ennäty/i.test(t), `repeat: ${t.slice(0, 260)}`);
}
if (want('jako')) {
  await boot(); let s, t; const m0 = await st('zz-a1');
  await start('zz-a1'); await wait(2600); s = await ev(() => { const a = window.__app; return { help: a.lesson.helping, demo: !!a.demo, card: document.querySelector('#lessonCard').innerText.replace(/\s+/g, ' ').slice(0, 260) }; }); await shot('a1-1-apuri-maalaa');
  check(s.help && s.demo, `apurina: the helper paints live. ${s.card}`);
  await page.locator('#lessonCard .btn', { hasText: 'Pikakelaa' }).click(); await page.waitForFunction(() => window.__app.lesson && !window.__app.lesson.helping, null, { timeout: 120000 }); await wait(700); await shot('a1-2-oma-vuoro');
  const line = await say(); check((await ev(() => window.__app.lesson.phase)) === 1, `own turn: phase 2, says "${line}"`);
  for (let g = 0; g < 6 && !(await vis('.ura-result[open]')); g++) { await page.waitForFunction(() => document.querySelector('.ura-result[open]') || (window.__app.lesson && !window.__app.lesson.helping && !document.querySelector('#dlgResult[open]')), null, { timeout: 180000 }); if (await vis('.ura-result[open]')) break; if (await ev(() => !!window.__app.lesson && !window.__app.lesson.over)) await phase(); else await wait(600); await wait(500); }
  t = await closeResult('a1-3-tulos'); s = await st('zz-a1'); check(s.st === 'done' && s.skills.taytto === 1 && s.notes === 1 && s.money > m0.money && !s.side, `apurina win: ${t.slice(0, 380)}`);
  await start('zz-a2'); s = await ev(() => ({ id: window.__app.lesson.les.id, helper: !!window.__app.lesson.helper })); check(s.id === 'p2-tagi' && !s.helper, 'apurina under three phases: a mentor lesson'); await lessonAll(); t = await closeResult(); s = await st('zz-a2'); check(s.st === 'done', `win ${t.slice(0, 160)}`);
}
if (want('malli')) { // the way a player meets it: the model plays by itself, the helper paints live, leaving in the middle of both
  await boot(true, '&demo'); let s; await start('zz-m1'); await page.waitForFunction(() => !!window.__app.demo, null, { timeout: 60000 }).catch(() => {}); s = await ev(() => ({ demo: !!window.__app.demo, auto: !!window.__app.lesson.demoAuto })); check(s.demo, `the model plays first: ${JSON.stringify(s)}`);
  await page.waitForFunction(() => window.__app.lesson && !window.__app.demo && !window.__app.lesson.demoDone, null, { timeout: 240000 }); const line = await page.waitForFunction(() => document.querySelector('.taidot-vieressa.puhuu p')?.textContent, null, { timeout: 8000 }).then((h) => h.jsonValue()).catch(() => ''); check(!!line, `after the model: "${line}"`); await shot('d1-vuoro');
  await phase(); await closeResult(); await start('zz-a1'); await page.waitForFunction(() => window.__app.lesson?.helping && window.__app.demo, null, { timeout: 60000 }); await wait(700);
  await page.locator('.ura-hud button', { hasText: 'Keskeytä' }).click(); await page.locator('#dlgConfirm .accent').click(); await wait(900); s = await st('zz-a1'); const d = await ev(() => ({ demo: !!window.__app.demo, ff: !!window.__app.demoFF, writer: window.__app.settings.writer })); check(s.st === 'open' && s.hub && !s.lesson && !d.demo && !d.ff, `leaving while the helper paints: ${JSON.stringify(d)}`);
  await start('zz-a1'); await page.waitForFunction(() => window.__app.lesson?.helping && window.__app.demo, null, { timeout: 60000 }); await page.locator('#lessonCard .btn', { hasText: 'Lopeta' }).click(); await wait(900); s = await st('zz-a1'); check(s.st === 'open' && s.hub && !s.learn && !s.lesson, 'the helper card\'s own quit');
  await ev(() => { localStorage.setItem('x', '1'); const c = window.__app.ura.career; delete c.d.taidot; c.d.skills = {}; c.setMs('c1-01', { st: 'done', done: 1 }); c.save(); }); await boot(false); s = await ev(() => ({ skills: window.__app.ura.career.d.skills, hello: window.__app.ura.career.d.taidot.hello, toast: document.querySelector('#toast, .toast')?.textContent || '' })); check(s.skills.viiva >= 1 && s.hello === 2, `an old save finds its levels: ${JSON.stringify(s)}`);
}
if (want('kirja')) {
  await boot(); let s;
  await ev(() => { // a career that has been to some lessons and walls
    const u = window.__app.ura, c = u.career, res = (m, r, ok = true) => c.emit('result', { m, res: r, ok, fails: [], fx: [], opened: [], boardFrom: [] }), tech = (...ids) => ({ total: 7.2, title: '', line: '', tech: Object.fromEntries(ids.map((t) => [t, { ok: true, v: 1 }])), criteria: [], parts: { tekniikka: [{ k: 'edges', s: 4, w: 1.5 }], vari: [{ k: 'mud', s: 3, w: 1.5 }] } });
    const m = (id, type, title, params = {}, giver = 'raami', spot = 'haarala-paja') => ({ id, type, title, chapter: 1, giver, district: 'haarala', spot, params });
    res(m('a', 'mentori', 'Raamin suora viiva', { lesson: 'p1-vaaka' }), { score: 7, extra: { lesson: { id: 'p1-vaaka', total: 74 } } }); c.addNote({ id: 'taito-a', title: 'Raami: Vaakaviivat', text: 'Katso viivan loppuun, älä purkkiin.', npc: 'raami', skill: 'viiva' });
    c.d.clock.day = 3; window.__app.emit({ drillDone: { id: 't-vaaka', total: 81 } }); c.d.clock.day = 5; res(m('b', 'jury', 'Kolmen värin seinä'), { score: 7.2, verdict: tech('clean', 'outline', 'fade') });
    res(m('d', 'exam', 'Pajakoulun pääsykoe', { lesson: 'p1-tayttö' }), { score: 6.6 }); u.registerMissions([{ id: 'zz-w', chapter: 1, type: 'jury', optional: true, title: 'Näytä viivasi', giver: 'raami', district: 'haarala', brief: 'x', params: { minScore: 4, prove: ['clean'] }, reward: { rep: 5 } }]); c.save(); u.hub.render();
  });
  await ev(() => [...document.querySelectorAll('.ura button, #ura button, button')].find((b) => b.textContent.startsWith('Muistikirja')).click()); await wait(700); await shot('k1-taidot-viiva');
  s = await ev(() => { const b = document.querySelector('.taidot-kirja'), d = b.closest('dialog'); return { rows: b.querySelectorAll('.taidot-hakemisto').length, on: b.querySelector('.taidot-hakemisto.on b').textContent, stamps: b.querySelectorAll('.taidot-leimat .taidot-leima.on').length, cards: b.querySelectorAll('.taidot-kortti').length, h: b.offsetHeight, w: b.offsetWidth, over: d.scrollHeight - d.clientHeight, step: b.querySelector('.taidot-askel').innerText.replace(/\s+/g, ' ') }; });
  check(s.rows === 11 && s.stamps > 0, `the Taidot pages: ${JSON.stringify(s)}`);
  await page.locator('.taidot-hakemisto', { hasText: 'Täyttö' }).click(); await wait(300); await shot('k2-taidot-taytto');
  await page.locator('.taidot-askel .taidot-nappi').last().click(); await page.waitForFunction(() => window.__app.lesson, null, { timeout: 60000 }); await wait(300); s = await ev(() => ({ id: window.__app.lesson.les.id, hub: window.__app.ura.hub.visible, run: !!window.__app.ura.runner.active })); check(!s.hub && !s.run, `practice opens the lesson ${s.id}`);
  await lessonAll(); await page.waitForSelector('.taidot-puhe[open]', { timeout: 60000 }); await wait(1300); await shot('k3-harjoitus-valmis'); const txt = (await page.locator('.taidot-puhe').innerText()).replace(/\s+/g, ' '); await page.locator('.taidot-puhe [data-id="back"]').click(); await wait(900);
  s = await ev(() => ({ hub: window.__app.ura.hub.visible, book: !!document.querySelector('.taidot-kirja'), sk: window.__app.ura.career.skill('taytto'), lesson: !!window.__app.lesson, learn: !document.querySelector('#learn').hidden })); check(s.hub && s.book && s.sk === 2 && !s.lesson && !s.learn, `back in the notebook, skill 2: ${JSON.stringify(s)} ${txt.slice(0, 200)}`);
  await ev(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await wait(200);
  await ev(() => { const u = window.__app.ura; u.registerMissions([{ id: 'zz-b', chapter: 1, type: 'jury', optional: true, title: 'Iltavalon seinä', giver: 'raami', district: 'haarala', spot: 'haarala-paja', brief: 'Yksi seinä, kaksi väriä ja aurinko, joka ei odota.', intro: [['raami', 'Tee väristä toiseen niin, ettei kukaan löydä rajaa.']], win: [['raami', 'Raja katosi. Hyvä.']], lose: [['raami', 'Raja jäi. Mä näen sen tästä asti.']], skills: { fade: 2, viiva: 1, outline: 1 }, params: { wall: 'buff', minScore: 5, prove: ['fade', 'outline'] }, reward: { money: 30, rep: 12 }, estimateCans: [1, 2] }]); u.hub.openMission('zz-b'); }); await wait(500); await shot('k4-brief');
  s = await ev(() => document.querySelector('.taidot-tarve').innerText.replace(/\s+/g, ' ')); check(/Harjoittele ensin/.test(s) && /Häivytys/.test(s), `brief: ${s}`);
  await page.locator('.taidot-ensin .btn').click(); await page.waitForFunction(() => window.__app.lesson, null, { timeout: 60000 }); await ev(() => window.__app.learn.quit(true)); await wait(900); s = await ev(() => ({ brief: !!document.querySelector('.ura-brief[open]'), learn: !document.querySelector('#learn').hidden, hub: window.__app.ura.hub.visible })); check(s.brief && s.hub && !s.learn, `leaving the drill returns to the brief: ${JSON.stringify(s)}`);
}
if (want('luku')) {
  await boot(); let s, t; const v = (tech, total = 6.4) => ({ total, title: 'Hyvä', line: 'Raati nyökkää', refused: false, tech: Object.fromEntries(Object.entries(tech).map(([k, ok]) => [k, { ok, v: 1 }])), criteria: [], parts: { vari: [{ k: 'mud', s: 3, w: 1.5 }] } });
  await ev(() => { const u = window.__app.ura, base = { giver: 'raami', district: 'haarala', spot: 'haarala-paja', chapter: 1, win: [['raami', 'Raja katosi. Hyvä.']], lose: [['raami', 'Raja jäi. Mä näen sen tästä asti.']] }; u.registerMissionType('zz-testi', { label: 'Testi', icon: 'T', describe: () => ['Testiseinä'], start() {}, abort() {} });
    u.registerMissions([{ ...base, id: 'zz-p', type: 'zz-testi', optional: true, title: 'Näytön paikka', brief: 'x', params: { prove: ['fade', 'outline'] }, reward: { money: 20, rep: 10 } }, { ...base, id: 'zz-f', type: 'zz-testi', finale: true, title: 'Luvun loppu', brief: 'x', params: { prove: ['fade'] }, reward: { money: 40, rep: 20 } }]);
    const c = u.career; for (const [id, n] of [['p1-hayvytys', 70], ['p3-fade', 72], ['p1-vaaka', 66], ['p2-hollow', 64]]) window.__app.emit({ lessonDone: { id, total: n, stars: 2, scores: [n] } }); u.hub.render(); });
  s = await st('zz-p'); check(s.skills.fade === 2 && s.skills.viiva === 1, `free lessons count: ${JSON.stringify(s.skills)}`);
  const run = async (id, verdict, ok) => { await ev((id) => { window.__app.ura.debug.start(id); }, id); await wait(400); await ev(([verdict, ok]) => window.__app.ura.runner.finish({ ok, score: verdict.total, lines: ['Raadin keskiarvo 6,4.'], verdict }), [verdict, ok]); };
  await run('zz-p', v({ fade: true, outline: false }), true); await page.waitForSelector('.ura-result[open]'); await wait(1600); await shot('l1-prove-puuttuu'); t = (await page.locator('.ura-result').innerText()).replace(/\s+/g, ' '); s = await st('zz-p'); check(s.st === 'failed' && s.skills.fade === 2 && /Outline jäi puuttumaan/.test(t), `prove fails without the outline: ${t.slice(0, 260)}`);
  check((await vis('.ura-result .btn.accent')) === 1, 'one accent button on the result'); await page.locator('.ura-result .taidot-ensin .btn').click(); await page.waitForFunction(() => window.__app.lesson, null, { timeout: 60000 }); s = await ev(() => window.__app.lesson.les.id); check(!!s, `the result offers the drill: ${s}`); await ev(() => window.__app.learn.quit(true)); await page.waitForSelector('.ura-brief[open]', { timeout: 6000 }).catch(() => {}); await wait(300); /* back from the drill the brief opens again */ await ev(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await wait(300);
  await run('zz-p', { total: 6.4, title: '', line: '', criteria: [] }, true); t = await closeResult(); s = await st('zz-p'); check(s.st === 'done' && s.skills.fade === 2, 'a verdict without tech never fails anyone');
  await run('zz-f', v({ fade: true, outline: true, clean: true, letters: true }), true); await page.waitForSelector('.ura-result[open]'); await wait(1900); await shot('l2-luvun-loppu'); t = (await page.locator('.ura-result').innerText()).replace(/\s+/g, ' '); s = await st('zz-f'); check(s.skills.fade === 3 && /Tässä luvussa opit/i.test(t) && /Näytit seinällä/i.test(t), `finale: ${t.slice(0, 420)}`);
  await page.locator('.ura-result .btn.accent').click(); await wait(500); await scenes();
  // a reload in the middle of a learning mission costs nothing
  const m0 = await st('zz-m1'); await start('zz-m1'); await ev(() => window.__app.ura.career.save()); await boot(false); s = await st('zz-m1'); check(s.st === 'open' && s.money === m0.money && s.rep === m0.rep && s.aborted === m0.aborted && s.hub, `reload in the middle: ${JSON.stringify(s)}`);
}
if (errors.length) { bad++; console.log('ERRORS', errors.slice(0, 8)); }
console.log(bad ? `${bad} FAILED` : 'ALL OK'); await browser.close(); process.exit(bad ? 1 : 0);
