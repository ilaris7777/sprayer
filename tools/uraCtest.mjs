// Career builder C: chapter 6, the epilogue (chapter 7), the 20 daily events and the
// mode adapters (jam, turnaus, paiva, tyyli). Static checks parse every mission and
// walk the requires chains; then one career jam, one career tournament round and
// one daily battle run through the real modes with the hardcore belt (debug hooks).
// usage: node uraCtest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const arg = process.argv[2] || '8842';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/shots-ura-c';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
// rank-up ceremonies (tested in uraDtest) are dismissed so they do not cover the wall
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
page.setDefaultTimeout(60000);
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const fail = []; const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) fail.push(msg); };
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.ura && window.__app.jamUI && window.__app.tournament && window.__app.daily, null, { timeout: 180000 });

// ---------- 1. static: parse every mission, ids, references and requires chains ----------
const st = await page.evaluate(async () => {
  const u = window.__app.ura, M = u.missions, W = u.world, E = u.economy;
  const { SURFACE_BY_ID } = await import('./js/surfaces/index.js');
  const { WRITER_BY_ID } = await import('./js/rivals/writers.js');
  const { COLOR_BY_ID } = await import('./js/data/palette.js');
  const { BY_ID } = await import('./js/lessons/catalog.js');
  const { CRITERIA } = await import('./js/judging/jury.js');
  const mine = M.MISSIONS.filter((m) => /^c6-|^c7-|^d-/.test(m.id));
  const errs = [];
  const bad = (m, what) => errs.push(`${m.id}: ${what}`);
  const strs = [];
  const walk = (v) => { if (typeof v === 'string') strs.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  for (const m of mine) {
    walk(m);
    if (!M.MISSION_TYPES[m.type] && m.type !== 'luonnos') bad(m, `type ${m.type} not registered`);
    if (m.type === 'luonnos' && !m.optional) bad(m, 'luonnos must be optional (handler from another builder)');
    for (const who of [m.giver, m.client].filter(Boolean)) if (!W.NPCS[who]) bad(m, `npc ${who}`);
    if (!W.DISTRICT_BY_ID[m.district]) bad(m, `district ${m.district}`);
    if (m.spot && !W.SPOT_BY_ID[m.spot]) bad(m, `spot ${m.spot}`);
    if (m.spot && W.SPOT_BY_ID[m.spot] && W.SPOT_BY_ID[m.spot].district !== m.district) bad(m, `spot ${m.spot} is not in ${m.district}`);
    const p = m.params || {}, c = m.constraints || {}, r = m.requires || {}, rw = m.reward || {};
    for (const w of [p.wall, ...(p.walls || [])].filter(Boolean)) if (!SURFACE_BY_ID[w]) bad(m, `wall ${w}`);
    for (const w of [p.rival, ...(p.writers || []), ...(p.field || [])].filter(Boolean)) if (!WRITER_BY_ID[w]) bad(m, `writer ${w}`);
    if (m.type === 'exam' && !BY_ID[p.lesson]) bad(m, `lesson ${p.lesson}`);
    if (m.type === 'paiva' || m.type === 'tyyli') for (const s of [p.style, ...(p.styles || [])].filter(Boolean)) if (!BY_ID[s]) bad(m, `style ${s}`);
    for (const id of Object.keys(p.criteria || {})) if (!CRITERIA.find((x) => x.id === id)) bad(m, `criterion ${id}`);
    for (const id of c.requireColors || []) if (!COLOR_BY_ID[id]) bad(m, `colour ${id}`);
    for (const t of [...(r.tools || []), ...Object.keys(m.consumes || {})]) if (!E.TOOL_BY_ID[t]) bad(m, `tool ${t}`);
    for (const id of r.missions || []) { const q = M.MISSION_BY_ID[id]; if (!q) bad(m, `requires unknown ${id}`); else if (q.chapter > m.chapter) bad(m, `requires later chapter ${id}`); }
    for (const it of rw.items || []) { if (it.can && !COLOR_BY_ID[it.can]) bad(m, `item can ${it.can}`); if (it.cap && !E.CAP_SHOP[it.cap]) bad(m, `item cap ${it.cap}`); }
    if (['jury', 'tilaus', 'battle', 'jam', 'turnaus', 'paiva', 'tyyli'].includes(m.type) && !m.estimateCans) bad(m, 'estimateCans missing');
    if ((m.type === 'jury' || m.type === 'tilaus') && p.seed == null) bad(m, 'jury without seed');
    if (m.type === 'exam' && (p.minScore < 60 || p.minScore > 80)) bad(m, `exam limit ${p.minScore}`);
    if (m.chapter === 6 && (m.type === 'jury') && (p.minScore < 7 || p.minScore > 7.5)) bad(m, `chapter 6 limit ${p.minScore}`);
    if (!m.title || !(m.brief || p.goal)) bad(m, 'title or brief missing');
    if (!m.daily && ['jury', 'tilaus', 'battle', 'exam'].includes(m.type) && (!m.intro?.length || !m.win?.length || !m.lose?.length)) bad(m, 'intro / win / lose lines missing');
  }
  const dash = strs.filter((s) => s.includes('—'));
  // requires chains: reachable from the chapter start when every earlier mission can be done
  const reach = new Set(), deps = (m) => (m.requires?.missions || []);
  let grow = true;
  while (grow) { grow = false; for (const m of M.MISSIONS) if (!reach.has(m.id) && (M.MISSION_TYPES[m.type] || m.optional) && deps(m).every((id) => reach.has(id))) { reach.add(m.id); grow = true; } }
  const unreachable = mine.filter((m) => !reach.has(m.id)).map((m) => m.id);
  // cycles
  const cyc = [];
  const seen = new Map();
  const dfs = (id, path) => { if (path.includes(id)) { cyc.push([...path, id].join('>')); return; } if (seen.get(id)) return; seen.set(id, true); for (const d of deps(M.MISSION_BY_ID[id] || {})) dfs(d, [...path, id]); };
  for (const m of mine) dfs(m.id, []);
  const by = (f) => mine.filter(f);
  const count = (list) => list.reduce((a, m) => ((a[m.type] = (a[m.type] || 0) + 1), a), {});
  const sum = (list, k) => list.reduce((a, m) => a + (m.reward?.[k] || 0), 0);
  const fin = M.MISSION_BY_ID['c6-finale'];
  return {
    errs, dash, unreachable, cyc,
    c6: count(by((m) => m.chapter === 6 && !m.daily && /^c\d-(?!v)/.test(m.id))), c7: count(by((m) => m.chapter === 7 && !m.daily && /^c\d-(?!v)/.test(m.id))), daily: count(by((m) => m.daily)),
    n6: by((m) => m.chapter === 6 && !m.daily && /^c\d-(?!v)/.test(m.id)).length, n7: by((m) => m.chapter === 7 && !m.daily && /^c\d-(?!v)/.test(m.id)).length, nd: by((m) => m.daily && m.pool === 'paiva').length,
    money6: sum(by((m) => m.chapter === 6 && !m.daily && /^c\d-(?!v)/.test(m.id)), 'money'), rep6: sum(by((m) => m.chapter === 6 && !m.daily && /^c\d-(?!v)/.test(m.id)), 'rep'),
    money7: sum(by((m) => m.chapter === 7 && !m.daily && /^c\d-(?!v)/.test(m.id)), 'money'), rep7: sum(by((m) => m.chapter === 7 && !m.daily && /^c\d-(?!v)/.test(m.id)), 'rep'),
    finale: fin && { finale: fin.finale, rank: fin.requires.rank, tools: fin.requires.tools, wall: fin.params.wall, min: fin.params.minScore },
    tahka: M.MISSION_BY_ID['c6-11']?.params, picks: M.dailyPicks('paiva'),
    types: ['jam', 'turnaus', 'paiva', 'tyyli'].filter((t) => M.MISSION_TYPES[t]),
  };
});
console.log('chapter 6:', JSON.stringify(st.c6), `${st.money6} € / ${st.rep6} rep`);
console.log('chapter 7:', JSON.stringify(st.c7), `${st.money7} € / ${st.rep7} rep`);
console.log('daily:', JSON.stringify(st.daily), 'today:', st.picks.join(', '));
check(st.types.length === 4, `mode types registered: ${st.types.join(', ')}`);
check(!st.errs.length, `references valid${st.errs.length ? ': ' + st.errs.slice(0, 8).join(' | ') : ''}`);
check(!st.dash.length, `no em-dashes in text${st.dash.length ? ': ' + st.dash[0] : ''}`);
check(!st.unreachable.length, `requires chains reachable${st.unreachable.length ? ': ' + st.unreachable.join(', ') : ''}`);
check(!st.cyc.length, 'no requires cycles');
check(st.n6 === 12 && st.n7 === 8 && st.nd === 20, `counts: ch6 ${st.n6}, ch7 ${st.n7}, daily ${st.nd}`);
check(st.c6.battle === 4 && st.c6.turnaus === 1 && st.c6.exam === 2 && st.c6.tarina === 2 && st.c6.jury === 2 && st.c6.luonnos === 1, 'chapter 6 mix as in the doc');
check(st.c7.battle === 3 && st.c7.exam === 2 && st.c7.tilaus === 3, 'epilogue mix: 3 defences, 2 toy lessons, 2 commissions + the biggest mural');
check(st.daily.jury === 8 && st.daily.paiva === 6 && st.daily.tyyli === 4 && st.daily.tarina === 2, 'daily mix 8/6/4/2');
check(st.finale && st.finale.finale && st.finale.rank === 5 && st.finale.wall === 'tower' && st.finale.min === 7.5 && st.finale.tools.join() === 'tikkaat,suojain', 'c6-finale: tower 7,5, tikkaat + suojain, Mestari');
check(st.tahka?.rival === 'tahka' && st.tahka.limitMin === 30, 'final battle vs Tähkä, 30 min');
check(st.money6 >= 830 && st.money6 <= 1200 && st.rep6 >= 800 && st.rep6 <= 1100, `chapter 6 economy near the doc (~1000 € after the pay curve, ~900 rep): ${st.money6} € ${st.rep6}`);
check(st.money7 >= 600 && st.money7 <= 870 && st.rep7 >= 500 && st.rep7 <= 700, `epilogue economy near the doc (~740 € after the pay curve, ~600 rep): ${st.money7} € ${st.rep7}`);

// ---------- helpers ----------
const snap = () => page.evaluate(() => window.__app.ura.debug.snapshot());
const confirmIfAsked = async () => { await page.waitForTimeout(300); if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click(); };
const closeResult = async (name) => { await page.waitForSelector('.ura-result[open]', { timeout: 240000 }).catch(async (e) => { await page.screenshot({ path: `${out}/stuck-${name}.png` }); console.log('stuck at', name, await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.className + ' ' + d.id).join(' | '))); throw e; }); await page.waitForTimeout(1300); await page.screenshot({ path: `${out}/${name}.png` }); await page.locator('.ura-result .btn.accent').click(); await page.waitForTimeout(400); await dismissScenes(); };
// chapter intro scenes pop up when the hub opens after a result: click through them
const dismissScenes = async () => { await page.waitForTimeout(500); for (let k = 0; k < 60 && await page.locator('.ura-scene[open]').count(); k++) { await page.locator('.ura-scene[open] .btn').last().click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(80); } };
const box = await page.locator('#view').boundingBox();
const W = (x) => box.x + box.width * x, H = (y) => box.y + box.height * y;
async function stroke(pts, ms) {
  await page.mouse.move(W(pts[0][0]), H(pts[0][1])); await page.mouse.down();
  const steps = 40;
  for (let i = 1; i <= steps; i++) { const u = i / steps * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; await page.mouse.move(W(x0 + (x1 - x0) * f), H(y0 + (y1 - y0) * f)); await page.waitForTimeout(ms / steps); }
  await page.mouse.up();
}
const freeSave = () => page.evaluate(() => ({ tour: localStorage.getItem('sprayer6500:tournament'), jamCfg: JSON.stringify(window.__app.jamUI.cfg), daily: JSON.stringify(window.__app.daily.data().days) }));

await page.evaluate(() => { localStorage.removeItem('sprayer6500:career'); const u = window.__app.ura; u.debug.newCareer('KOLMOS', 0); const c = u.career; for (const id of ['c110', 'c126', 'g0', 'g7', 'c102']) c.addCan(id, 'matte', 2); u.debug.complete('c1-05', 'c1-09'); c.save(); });
const free0 = await freeSave();

// ---------- 2. career jam (a test mission on the real jam mode) ----------
await page.evaluate(() => {
  window.__app.ura.registerMissions([{ id: 'test-jam', chapter: 1, type: 'jam', title: 'Testijam', giver: 'jonna', district: 'haarala', spot: 'haarala-nuta', brief: 'Testi.', params: { wall: 'container', writers: ['nappi', 'sirkka'], limitMin: 5, theme: 'MERI', seed: 4242, place: 3 }, estimateCans: [1, 2], reward: { money: 50, rep: 20 } }]);
});
const j0 = await snap();
page.evaluate(() => window.__app.ura.debug.start('test-jam'));
await confirmIfAsked();
await page.waitForFunction(() => window.__app.jam && window.__app.career, null, { timeout: 120000 });
const jam = await page.evaluate(() => { const a = window.__app; return { n: a.jam.rivals.length, ids: a.jam.rivals.map((r) => r.w.id), theme: a.jam.theme, wall: a.jam.wall, ext: !!a.jam.ext, belt: a.cans.every((c) => c.invId), realism: a.settings.realism, W: a.eng.W / a.eng.ppc }; });
check(jam.n === 2 && jam.ids.join() === 'nappi,sirkka' && jam.theme === 'MERI' && jam.wall === 'container' && jam.ext && jam.W === 480, `jam started with mission params: ${jam.ids} on ${jam.wall} (${jam.W} cm), theme ${jam.theme}`);
check(jam.belt && jam.realism === 'hardcore', 'jam uses the hardcore belt');
await page.waitForTimeout(3500);
await dismissScenes();
await stroke([[0.42, 0.4], [0.46, 0.6], [0.5, 0.4], [0.54, 0.6], [0.58, 0.4]], 1800);
await stroke([[0.42, 0.65], [0.58, 0.65]], 900);
await page.screenshot({ path: `${out}/1-jam-live.png` });
const jamMl = await page.evaluate(() => Math.round(window.__app.ura.runner.active?.ml || 0));
check(jamMl > 3, `jam used backpack paint: ${jamMl} ml`);
page.evaluate(() => window.__app.jamUI.finish(false));
await page.waitForSelector('#jamSkip', { timeout: 30000 });
await page.click('#jamSkip');
await page.waitForSelector('#dlgJamRes[open]', { timeout: 300000 });
await page.waitForTimeout(1200);
check(await page.locator('#dlgJamRes .jfoot .btn.accent').count() === 0, 'career jam result has no "Uusi jam" button');
await page.screenshot({ path: `${out}/2-jam-result.png` });
await page.click('#jamResClose');
await closeResult('3-jam-career-result');
const j1 = await snap();
check(j1.missions['test-jam']?.st === 'done' && j1.money > j0.money && j1.ml < j0.ml, `career jam result: ${j1.missions['test-jam']?.st}, ${j0.money} -> ${j1.money} €, ${Math.round(j0.ml)} -> ${Math.round(j1.ml)} ml`);

// ---------- 3. career tournament: a fresh bracket, one real round ----------
await page.evaluate(() => { const u = window.__app.ura, c = u.career; c.setChapter(6); u.debug.complete('c6-05', 'c6-06'); u.missions.MISSION_BY_ID['c6-09'].params.round = 0; c.save(); });
const t0 = await snap();
await page.evaluate(() => window.__app.ura.debug.start('c6-09'));
await page.waitForSelector('#dlgTourn[open]', { timeout: 30000 });
await page.waitForTimeout(900);
const tb = await page.evaluate(() => { const s = window.__app.tournament._debug.state(); return { h: document.querySelector('#dlgTourn h2')?.textContent, ext: window.__app.tournament.external, opp: s.rounds[0][0].b, walls: s.cfg.map((c) => c.wall), lim: s.cfg.map((c) => c.limitS / 60), belt: !!window.__app.career, tag: document.querySelector('#dlgTourn .tslot.me .tt')?.textContent }; });
check(tb.tag === 'KOLMOS', `bracket shows the career tag: ${tb.tag}`);
check(tb.h === 'Kuninkaanturnaus' && tb.ext && tb.opp === 'sumu' && tb.walls.join() === 'blocks,ratapiha,kaappi' && tb.lim.join() === '8,7,6' && tb.belt, `career bracket: ${tb.h}, vs ${tb.opp}, walls ${tb.walls}, ${tb.lim} min, belt ${tb.belt}`);
await page.screenshot({ path: `${out}/4-bracket.png` });
await page.locator('#dlgTourn .tbtns .btn.accent').click();
await confirmIfAsked();
await page.waitForFunction(() => window.__app.battle && window.__app.battle.opts.mode === 'tournament', null, { timeout: 120000 });
const tbat = await page.evaluate(() => ({ rival: window.__app.battle.w.id, wall: window.__app.settings.wall, belt: window.__app.cans.every((c) => c.invId), realism: window.__app.settings.realism }));
check(tbat.rival === 'sumu' && tbat.belt && tbat.realism === 'hardcore', `tournament round 1 vs ${tbat.rival} with the hardcore belt`);
await page.waitForTimeout(3500);
await dismissScenes();
await stroke([[0.12, 0.4], [0.2, 0.6], [0.28, 0.4], [0.36, 0.6]], 1600);
await page.evaluate(() => window.__app.battleUI.finish(false)); // the rival paints to the end: cut off after five seconds both halves can be empty, a draw that is played again
await page.waitForSelector('#dlgBattleRes[open]', { timeout: 180000 });
await page.waitForTimeout(500);
await page.locator('#brClose').click();
await page.waitForSelector('#dlgTourn[open]', { timeout: 10000 });
await page.waitForTimeout(600);
const after1 = await page.evaluate(() => window.__app.tournament._debug.state());
check(after1.rounds[0][0].w != null, `round 1 played: winner ${after1.rounds[0][0].w}`);
// fast-forward the rest of the bracket
for (let k = 0; k < 3; k++) { const s = await page.evaluate(() => window.__app.tournament._debug.state()); if (!s || s.done || s.out) break; await page.evaluate(() => window.__app.tournament._debug.resolve('loss')); }
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/5-bracket-done.png` });
await page.locator('#dlgTourn .tbtns .btn.accent').click();
await closeResult('6-tournament-career-result');
const t1 = await snap();
const free1 = await freeSave();
check(t1.missions['c6-09']?.st === 'done' && t1.ml < t0.ml, `career tournament result: ${t1.missions['c6-09']?.st}, paint ${Math.round(t0.ml)} -> ${Math.round(t1.ml)} ml`);
check(free1.tour === free0.tour && !(await page.evaluate(() => window.__app.tournament.external)), 'free-mode tournament save untouched');
check(free1.jamCfg === free0.jamCfg, 'free-mode jam setup untouched');

// ---------- 4. daily event: a day battle through Päivän battle ----------
await page.evaluate(() => { const M = window.__app.ura.missions; for (const m of M.MISSIONS) if (m.daily && !['d-paiva-2', 'd-kauppa-1'].includes(m.id)) m.pool = 'testi-pois'; });
const picks = await page.evaluate(() => window.__app.ura.missions.dailyPicks('paiva'));
check(picks.includes('d-paiva-2'), `daily pool picks: ${picks}`);
const d0 = await snap();
page.evaluate(() => window.__app.ura.debug.start('d-paiva-2'));
await confirmIfAsked();
await page.waitForFunction(() => window.__app.battle && window.__app.career, null, { timeout: 120000 });
const db = await page.evaluate(() => ({ mode: window.__app.battle.opts.mode, wall: window.__app.settings.wall, chip: document.querySelector('.pvchip')?.innerText || '', belt: window.__app.cans.every((c) => c.invId), limit: window.__app.battle.limitS / 60 }));
check(db.mode === 'career-daily' && db.wall === 'blocks' && db.limit === 10 && db.belt && /Urapolku/.test(db.chip), `daily battle: ${db.mode} on ${db.wall}, ${db.limit} min, chip "${db.chip.replace(/\s+/g, ' ')}"`);
await page.waitForTimeout(3500);
await dismissScenes();
await stroke([[0.12, 0.4], [0.2, 0.6], [0.28, 0.4], [0.36, 0.6]], 1600);
await page.screenshot({ path: `${out}/7-daily-live.png` });
await page.evaluate(() => window.__app.battleUI.finish(true));
await page.waitForSelector('#dlgBattleRes[open]', { timeout: 180000 });
await page.waitForTimeout(500);
await page.locator('#brClose').click();
await closeResult('8-daily-career-result');
const d1 = await snap();
const free2 = await freeSave();
check(d1.missions['d-paiva-2']?.tries === 1 && d1.ml < d0.ml, `daily battle recorded (${d1.missions['d-paiva-2']?.st}), paint ${Math.round(d0.ml)} -> ${Math.round(d1.ml)} ml`);
check(free2.daily === free0.daily, 'free-mode daily attempt not used');
// shop day: the discount is on after the event
const p0 = await page.evaluate(() => window.__app.ura.career.priceCans('g0', 'matte', 1));
page.evaluate(() => window.__app.ura.debug.start('d-kauppa-1'));
await page.waitForSelector('.ura-scene[open]');
await dismissScenes();
await closeResult('9-shopday');
const p1 = await page.evaluate(() => window.__app.ura.career.priceCans('g0', 'matte', 1));
check(Math.abs(p1 - p0 * 0.8) < 0.02, `shop day discount: ${p0} € -> ${p1} €`);

// ---------- 5. style battle starts with the template, abort gives the penalty and restores ----------
await page.evaluate(() => { const M = window.__app.ura.missions; M.MISSION_BY_ID['d-tyyli-1'].pool = 'paiva'; M.MISSION_BY_ID['d-paiva-2'].pool = 'testi-pois'; M.MISSION_BY_ID['d-kauppa-1'].pool = 'testi-pois'; });
page.evaluate(() => window.__app.ura.debug.start('d-tyyli-1'));
await confirmIfAsked();
await page.waitForFunction(() => window.__app.battle && window.__app.career, null, { timeout: 120000 });
const sb = await page.evaluate(() => ({ jury: window.__app.battle.opts.jury?.mode, tpl: !!window.__app.battle.opts.tpl, style: window.__app.battle.opts.styleTitle }));
check(sb.jury === 'style' && sb.tpl, `style battle: ${sb.style}, template ${sb.tpl}, jury ${sb.jury}`);
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/10-style-live.png` });
page.evaluate(() => window.__app.ura.runner.abort());
await confirmIfAsked();
await closeResult('11-style-abort');
const ab = await page.evaluate(() => ({ battle: !!window.__app.battle, career: !!window.__app.career, realism: window.__app.settings.realism, st: window.__app.ura.career.ms('d-tyyli-1').st }));
check(!ab.battle && !ab.career && ab.realism !== 'hardcore' && ab.st === 'failed', `abort: battle down, belt restored (${ab.realism}), status ${ab.st}`);

console.log('screenshots:', out);
console.log('errors:', errors.length ? errors.slice(0, 10) : 'none');
check(!errors.length, 'no console errors');
console.log(fail.length ? `FAILED ${fail.length}` : 'ALL OK');
await browser.close();
process.exit(fail.length ? 1 : 0);
