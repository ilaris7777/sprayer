// Career builder A: chapters 2 (Ratavarsi) and 3 (Satamalaituri).
// 1. Static checks in the loaded game: every c2-/c3- mission parses, its requires chain is
//    reachable from chapter 1, lesson / writer / wall / colour / cap / npc / spot / crew ids
//    exist, reward and penalty values are sane and the chapter totals follow docs/ura.md.
// 2. Plays missions through app.ura.debug: the c2-01 exam (lesson model as the player),
//    the c2-08 jury piece on the new ratapiha wall with own cans, and the c2-04 battle on
//    the kaappi wall (params.wall), ended early through the battle's own finish.
// usage: node uraAtest.mjs [port|url] [outdir]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const arg = process.argv[2] || '8840';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] || '/tmp/shots-uraA';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
// rank-up ceremonies (tested in uraDtest) are dismissed so they do not cover the wall
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const fail = []; const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) fail.push(msg); };
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.ura, null, { timeout: 180000 });

// ---------- 1. static data checks ----------
const st = await page.evaluate(async () => {
  const u = window.__app.ura;
  const { BY_ID } = await import('/js/lessons/catalog.js');
  const { WRITER_BY_ID } = await import('/js/rivals/writers.js');
  const { SURFACE_BY_ID } = await import('/js/surfaces/index.js');
  const { COLOR_BY_ID } = await import('/js/data/palette.js');
  const { CRITERIA } = await import('/js/judging/jury.js');
  const { MISSIONS, MISSION_BY_ID } = u.missions;
  const { NPCS, SPOT_BY_ID, DISTRICT_BY_ID, CREWS, chapterByN } = u.world;
  const { TOOL_BY_ID, CAP_SHOP, RANKS } = u.economy;
  const errs = [], info = {};
  const E = (m, s) => errs.push(`${m.id}: ${s}`);
  const mine = MISSIONS.filter((m) => /^c[23]-/.test(m.id));
  const PAINT = ['jury', 'tilaus', 'battle', 'jam', 'turnaus', 'festari', 'tyyli', 'paiva'];
  const LIM = { 2: [5, 6], 3: [5.5, 6.5] };
  const KNOWN = ['exam', 'jury', 'tilaus', 'battle', 'tarina', 'keikka', 'jam', 'turnaus', 'kutsu'];
  // career 2: a line may carry a condition as its third element, so the upper limit counts the lines that always show.
  // How many can show at once is checked with random careers in tests/luvut13.test.mjs. Limits: docs/ura2-sopimus.md, text rules.
  const lines = (arr, lo, hi, what, m) => {
    if (arr == null) return;
    if (!Array.isArray(arr) || arr.length < lo || arr.filter((l) => !l?.[2]).length > hi) return E(m, `${what} needs ${lo}-${hi} lines`);
    for (const l of arr) {
      if (!Array.isArray(l) || !(l.length === 2 || (l.length === 3 && l[2] && typeof l[2] === 'object')) || typeof l[1] !== 'string' || !l[1]) E(m, `${what}: bad line`);
      else if (l[0] && !NPCS[l[0]]) E(m, `${what}: unknown npc ${l[0]}`);
      else if (/\u2014/.test(l[1])) E(m, `${what}: em-dash`);
    }
  };
  const seen = new Set();
  for (const m of mine) {
    if (seen.has(m.id)) E(m, 'duplicate id'); seen.add(m.id);
    if (MISSION_BY_ID[m.id] !== m) E(m, 'not in MISSION_BY_ID');
    if (!KNOWN.includes(m.type) && !window.__app.ura.missions.MISSION_TYPES[m.type]) E(m, `unknown type ${m.type}`);
    if (!m.title || !m.brief) E(m, 'title or brief missing');
    if (/\u2014/.test(m.brief + m.title)) E(m, 'em-dash in brief');
    if (!NPCS[m.giver]) E(m, `giver ${m.giver}`);
    if (m.client && !NPCS[m.client]) E(m, `client ${m.client}`);
    if (!DISTRICT_BY_ID[m.district]) E(m, `district ${m.district}`);
    if (!SPOT_BY_ID[m.spot] || SPOT_BY_ID[m.spot].district !== m.district) E(m, `spot ${m.spot}`);
    if (m.chapter !== +m.id[1]) E(m, 'chapter does not match id');
    const p = m.params || {}, r = m.reward || {}, pen = m.penalty || {};
    const story = ['tarina', 'keikka', 'valinta', 'mentori', 'apurina', 'harjoitus'].includes(m.type);
    if (!story) { lines(m.intro, 2, 4, 'intro', m); lines(m.win, 1, 3, 'win', m); lines(m.lose, 1, 2, 'lose', m); if (!m.intro || !m.win || !m.lose) E(m, 'intro/win/lose missing'); }
    else lines(p.scene, 4, 9, 'scene', m);
    for (const id of m.requires?.missions || []) if (!MISSION_BY_ID[id]) E(m, `requires unknown ${id}`);
    for (const t of [...(m.requires?.tools || []), ...Object.keys(m.consumes || {})]) if (!TOOL_BY_ID[t]) E(m, `tool ${t}`);
    // type params
    if (m.type === 'exam') {
      if (!BY_ID[p.lesson]) E(m, `lesson ${p.lesson}`);
      if (!(p.minScore >= 60 && p.minScore <= 80)) E(m, `exam minScore ${p.minScore}`);
      if (!(m.fee >= 0 && m.fee <= 12)) E(m, `fee ${m.fee}`);
    }
    if (m.type === 'jury' || m.type === 'tilaus') {
      if (!SURFACE_BY_ID[p.wall]) E(m, `wall ${p.wall}`);
      if (!Number.isInteger(p.seed)) E(m, 'jury wall needs a seed');
      const [lo, hi] = LIM[m.chapter]; if (!(p.minScore >= lo && p.minScore <= hi)) E(m, `jury minScore ${p.minScore} outside ${lo}-${hi}`);
      for (const [id, v] of Object.entries(p.criteria || {})) { if (!CRITERIA.find((c) => c.id === id)) E(m, `criterion ${id}`); if (!(v > 0 && v <= p.minScore)) E(m, `criterion ${id} ${v}`); }
      if (!m.constraints?.timeMin) E(m, 'no time limit');
      if (m.type === 'tilaus' && !(p.client?.name && p.client.wants?.length)) E(m, 'tilaus needs params.client');
    }
    if (m.type === 'battle') {
      if (!WRITER_BY_ID[p.rival]) E(m, `rival ${p.rival}`);
      if (p.wall && !SURFACE_BY_ID[p.wall]) E(m, `wall ${p.wall}`);
      if (!(p.limitMin >= 5 && p.limitMin <= 30)) E(m, `limit ${p.limitMin}`);
      if (p.mustWin === false && !(p.minScore > 0)) E(m, 'minScore needed when mustWin is false');
    }
    if (m.type === 'jam') {
      if (!SURFACE_BY_ID[p.wall]) E(m, `wall ${p.wall}`);
      if (!p.writers?.length || p.writers.some((w) => !WRITER_BY_ID[w])) E(m, `writers ${p.writers}`);
      if (!(p.place >= 1 && p.place <= p.writers.length + 1)) E(m, `place ${p.place}`);
      if (!(p.limitMin >= 5 && p.limitMin <= 20)) E(m, `limit ${p.limitMin}`);
    }
    if (m.type === 'turnaus') { if (!(p.round >= 1 && p.round <= 3)) E(m, `round ${p.round}`); for (const w of p.walls || []) if (!SURFACE_BY_ID[w]) E(m, `wall ${w}`); }
    if (m.type === 'kutsu') { if (!p.crews?.length || p.crews.some((c) => !CREWS[c] || CREWS[c].rival)) E(m, `crews ${p.crews}`); }
    for (const id of m.constraints?.requireColors || []) if (!COLOR_BY_ID[id]) E(m, `colour ${id}`);
    if (PAINT.includes(m.type)) {
      const ec = m.estimateCans; if (!(Array.isArray(ec) && ec[0] >= 1 && ec[1] >= ec[0] && ec[1] <= 8)) E(m, 'estimateCans');
      if (!m.consumes?.hanskat) E(m, 'painting job should use gloves');
    }
    // economy sanity
    if (!(r.money >= 0 && r.money <= 400 && r.rep >= 0 && r.rep <= 200)) E(m, `reward ${r.money} € ${r.rep}`);
    if (pen.money != null && !(pen.money >= 0 && pen.money <= (r.money || 0) * 0.5)) E(m, `penalty money ${pen.money}`);
    if (pen.rep != null && !(pen.rep >= 0 && pen.rep <= Math.max(1, (r.rep || 0) * 0.5))) E(m, `penalty rep ${pen.rep}`);
    if (r.lossRep != null && !(r.lossRep >= 0 && r.lossRep < (r.rep || 0) * 0.3)) E(m, `lossRep ${r.lossRep}`);
    for (const it of r.items || []) {
      if (it.can && !COLOR_BY_ID[it.can]) E(m, `item can ${it.can}`);
      if (it.cap && !CAP_SHOP[it.cap]) E(m, `item cap ${it.cap}`);
      if (it.tool && !TOOL_BY_ID[it.tool]) E(m, `item tool ${it.tool}`);
    }
    if (m.repeat && !(m.cooldown >= 1 && r.money <= 20)) E(m, 'side gig: cooldown and a small fee');
  }
  // reachability from chapter 1: a mission is reachable once its chapter is open (previous
  // finale reachable) and every required mission is reachable. No cycles.
  const reach = new Set(), byId = MISSION_BY_ID;
  const chapterOpen = (n) => n <= 1 || (chapterByN(n - 1)?.finale && reach.has(chapterByN(n - 1).finale));
  for (let pass = 0, grew = true; grew && pass < 200; pass++) {
    grew = false;
    for (const m of MISSIONS) {
      if (reach.has(m.id) || m.daily || m.chapter > 3) continue;
      if (!chapterOpen(m.chapter)) continue;
      if ((m.requires?.missions || []).every((id) => reach.has(id))) { reach.add(m.id); grew = true; }
    }
  }
  for (const m of mine) if (!reach.has(m.id)) E(m, 'not reachable from chapter 1');
  // requires point backwards (same or earlier chapter)
  for (const m of mine) for (const id of m.requires?.missions || []) if (byId[id] && byId[id].chapter > m.chapter) E(m, `requires a later chapter ${id}`);
  // the core chain (built-in types only) must not hang on a builder type
  const core = ['exam', 'jury', 'tilaus', 'battle', 'tarina', 'keikka'];
  const coreReach = new Set();
  for (let pass = 0, grew = true; grew && pass < 200; pass++) {
    grew = false;
    for (const m of MISSIONS) {
      if (coreReach.has(m.id) || !core.includes(m.type) || m.chapter > 3 || m.daily) continue;
      const okCh = m.chapter <= 1 || coreReach.has(chapterByN(m.chapter - 1)?.finale);
      if (okCh && (m.requires?.missions || []).every((id) => coreReach.has(id))) { coreReach.add(m.id); grew = true; }
    }
  }
  info.c2finaleWithoutBuilderTypes = coreReach.has('c2-finale');
  // chapter totals (first plays at the minimum score) and the rank needed by each finale
  let repSoFar = 0;
  for (const n of [1, 2, 3]) {
    const list = MISSIONS.filter((m) => m.chapter === n && !m.daily && /^c\d-(?!v)/.test(m.id)); // the trunk, the rest is checked by uracheck.mjs
    const story = list.filter((m) => !m.optional);
    const sum = (l, k) => l.filter((m) => !m.repeat).reduce((a, m) => a + (m.reward?.[k] || 0), 0);
    const fin = list.find((m) => m.finale);
    const before = repSoFar + sum(story.filter((m) => m !== fin), 'rep');
    info[`c${n}`] = { story: story.length, optional: list.length - story.length, money: sum(story, 'money'), rep: sum(story, 'rep'), fees: list.reduce((a, m) => a + (m.fee || 0), 0), finaleRank: fin?.requires?.rank ?? 0, repBeforeFinale: before, rankRep: RANKS[fin?.requires?.rank ?? 0].rep };
    if (fin && before < RANKS[fin.requires?.rank ?? 0].rep) errs.push(`chapter ${n}: finale rank ${fin.requires.rank} not reachable (${before} rep)`);
    repSoFar += sum(story, 'rep');
  }
  info.types = Object.fromEntries(['c2', 'c3'].map((c) => [c, mine.filter((m) => m.id.startsWith(c) && !m.optional).reduce((a, m) => ((a[m.type] = (a[m.type] || 0) + 1), a), {})]));
  info.walls = [...new Set(mine.map((m) => m.params?.wall).filter(Boolean))].sort();
  info.lessons = mine.filter((m) => m.type === 'exam').map((m) => m.params.lesson);
  return { n: mine.length, errs, info };
});
console.log(JSON.stringify(st.info, null, 1));
check(st.n >= 35, `missions loaded: ${st.n} (15 + 16 story, 4 optional, more in later versions)`);
check(!st.errs.length, `data checks${st.errs.length ? ': ' + st.errs.join(' | ') : ''}`);
check(st.info.c2.story >= 15 && st.info.c3.story >= 16, `story counts ${st.info.c2.story} / ${st.info.c3.story}`);
// money after the pay curve of the longer career (PAY_CURVE in economy.js)
const near = (v, t) => v >= t * 0.85 && v <= t * 1.15;
check(near(st.info.c2.money, 470) && near(st.info.c2.rep, 550), `chapter 2 economy ${st.info.c2.money} € / ${st.info.c2.rep} rep (doc ~470 / ~550)`);
check(near(st.info.c3.money, 700) && near(st.info.c3.rep, 900), `chapter 3 economy ${st.info.c3.money} € / ${st.info.c3.rep} rep (doc ~700 / ~900)`);
check(['kaappi', 'ratapiha', 'yotiili', 'underpass', 'wood', 'wagon', 'container', 'render'].every((w) => st.info.walls.includes(w)), `walls used: ${st.info.walls.join(', ')}`);
check(st.info.c2finaleWithoutBuilderTypes, 'chapter 2 finale is reachable with built-in types only');

// ---------- 2. play missions through the debug hooks ----------
const snap = () => page.evaluate(() => window.__app.ura.debug.snapshot());
const confirmIfAsked = async () => { await page.waitForTimeout(300); if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click(); };
const closeResult = async (name) => { await page.waitForSelector('.ura-result[open]', { timeout: 120000 }); await page.waitForTimeout(1300); await page.screenshot({ path: `${out}/${name}.png` }); await page.locator('.ura-result .btn.accent').click(); await page.waitForTimeout(400); };
await page.evaluate(() => {
  localStorage.removeItem('sprayer6500:career');
  const u = window.__app.ura; u.debug.newCareer('RATA', 0);
  const c = u.career;
  u.debug.complete(...u.missions.MISSIONS.filter((m) => m.chapter === 1).map((m) => m.id));
  c.setChapter(2); c.unlock('districts', 'ratavarsi'); c.addTool('suojain', 1); c.addTool('hanskat', 6);
  u.debug.give(200, 300); u.open();
});
await page.waitForTimeout(1200);
while (await page.locator('.ura-scene[open]').count()) { await page.locator('.ura-scene .btn').click(); await page.waitForTimeout(80); }
await page.screenshot({ path: `${out}/1-hub-ch2.png` });
const board = await page.evaluate(() => { const u = window.__app.ura; return u.missions.boardFor(u.career, { district: 'ratavarsi' }).map((x) => `${x.m.id}:${x.s.st}`); });
check(board.includes('c2-01:open'), `chapter 2 board: ${board.join(' ')}`);

// a. exam c2-01 with the lesson's own model as the player
const s0 = await snap();
await page.evaluate(() => window.__app.ura.debug.start('c2-01'));
await confirmIfAsked();
await page.waitForFunction(() => window.__app.lesson, null, { timeout: 120000 });
await page.waitForTimeout(500);
await page.evaluate(() => window.__app.ura.debug.examAuto());
await closeResult('2-exam-result');
const s1 = await snap();
check(s1.missions['c2-01']?.done === 1, `c2-01 exam passed: ${s0.money} € -> ${s1.money} €, rep ${s0.rep} -> ${s1.rep}`);

// b. jury piece c2-08 on the ratapiha wall with own cans (limits eased so test strokes pass)
await page.evaluate(() => {
  const u = window.__app.ura; u.debug.complete('c2-02', 'c2-03', 'c2-04', 'c2-07');
  const m = u.missions.MISSION_BY_ID['c2-08']; m.params.minScore = 1; m.params.criteria = {}; m.constraints = { timeMin: 14 };
  u.debug.start('c2-08');
});
await confirmIfAsked();
await page.waitForFunction(() => window.__app.career && window.__app.ura.runner.active, null, { timeout: 120000 });
await page.waitForTimeout(800);
const wall1 = await page.evaluate(() => window.__app.eng.wall?.id || window.__app.settings.wall);
check(wall1 === 'ratapiha', `c2-08 painted on ${wall1}`);
const box = await page.locator('#view').boundingBox();
const W = (x) => box.x + box.width * x, H = (y) => box.y + box.height * y;
async function stroke(pts, ms) {
  await page.mouse.move(W(pts[0][0]), H(pts[0][1])); await page.mouse.down();
  const steps = 50;
  for (let i = 1; i <= steps; i++) { const u = i / steps * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; await page.mouse.move(W(x0 + (x1 - x0) * f), H(y0 + (y1 - y0) * f)); await page.waitForTimeout(ms / steps); }
  await page.mouse.up();
}
const shake = async () => { await page.keyboard.down('KeyR'); await page.waitForTimeout(1600); await page.keyboard.up('KeyR'); await page.waitForTimeout(200); };
await shake();
for (let i = 0; i < 4; i++) await stroke([[0.25, 0.33 + i * 0.09], [0.72, 0.33 + i * 0.09]], 2200);
await page.keyboard.press('Digit2'); await shake();
await stroke([[0.25, 0.35], [0.3, 0.65], [0.38, 0.35], [0.44, 0.65], [0.52, 0.35]], 2500);
await stroke([[0.24, 0.3], [0.74, 0.3], [0.74, 0.7], [0.24, 0.7], [0.24, 0.3]], 2600);
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/3-ratapiha-piece.png` });
await page.evaluate(() => window.__app.ura.runner.submit());
await page.waitForSelector('#dlgJury[open]');
await page.waitForTimeout(4600);
await page.locator('#jClose').click();
await closeResult('4-jury-result');
const s2 = await snap();
check(s2.missions['c2-08']?.done === 1 && s2.money > s1.money && s2.ml < s1.ml, `c2-08 jury done: ${s1.money} € -> ${s2.money} €, paint ${Math.round(s1.ml)} -> ${Math.round(s2.ml)} ml`);

// c. battle c2-04 on the kaappi wall (params.wall), ended early
await page.evaluate(() => { const u = window.__app.ura; u.career.setMs('c2-04', { st: 'open', done: 0 }); u.debug.start('c2-04'); });
await confirmIfAsked();
await page.waitForFunction(() => window.__app.battle && window.__app.career, null, { timeout: 120000 });
const bt = await page.evaluate(() => ({ rival: window.__app.battle.w.id, wall: window.__app.eng.wall?.id || window.__app.settings.wall }));
check(bt.rival === 'utu' && bt.wall === 'kaappi', `battle vs ${bt.rival} on ${bt.wall}`);
await page.waitForTimeout(3500);
await stroke([[0.12, 0.4], [0.2, 0.6], [0.28, 0.4], [0.36, 0.6]], 2000);
await page.screenshot({ path: `${out}/5-kaappi-battle.png` });
await page.evaluate(() => window.__app.battleUI.finish(false));
await page.waitForSelector('#dlgBattleRes[open]', { timeout: 180000 });
await page.waitForTimeout(500);
await page.locator('#brClose').click();
await closeResult('6-battle-result');
const s3 = await snap();
check(s3.missions['c2-04']?.tries >= 1, `battle recorded (${s3.missions['c2-04']?.st})`);

// d. chapter 3 board shows the built-in missions, builder types stay hidden until their handler exists
const b3 = await page.evaluate(() => {
  const u = window.__app.ura, c = u.career; u.debug.complete(...u.missions.MISSIONS.filter((m) => m.chapter === 2).map((m) => m.id)); c.setChapter(3); c.unlock('districts', 'satama');
  const T = u.missions.MISSION_TYPES;
  return { board: u.missions.boardFor(c, { district: 'satama' }).map((x) => `${x.m.id}:${x.s.st}`), jam: !!T.jam, turnaus: !!T.turnaus, kutsu: !!T.kutsu };
});
console.log('chapter 3 board:', b3.board.join(' '), '| handlers jam/turnaus/kutsu:', b3.jam, b3.turnaus, b3.kutsu);
check(b3.board.length > 0 && (b3.jam ? b3.board.includes('c3-01:open') : !b3.board.some((s) => s.startsWith('c3-01'))), 'chapter 3 board matches the registered handlers');
await page.evaluate(() => window.__app.ura.open());
await page.waitForTimeout(800);
while (await page.locator('.ura-scene[open]').count()) { await page.locator('.ura-scene .btn').click(); await page.waitForTimeout(80); }
await page.screenshot({ path: `${out}/7-hub-ch3.png` });

console.log('errors:', errors.slice(0, 10));
console.log(fail.length ? `FAILED ${fail.length}` : 'ALL OK');
await browser.close();
process.exit(fail.length || errors.length ? 1 : 0);
