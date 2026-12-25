// Urapolku, rakentaja B: chapters 4 (Tehdaskortteli) and 5 (Torikatu) and the
// 'festari' mission type.
// 1. Static check in node: parses every mission of chapters 4 and 5, checks the
//    requires chain is reachable, lesson / writer / wall / spot / npc / colour /
//    item ids exist, briefs match the rules, rewards are sane and on the balance table.
// 2. Browser: plays one commission (c4-01) and one festival round (c5-06) through
//    the app.ura debug hooks with own cans, the jury and the festival table.
// usage: node uraBtest.mjs [port|url] [outdir] [--static]
const arg = process.argv[2] || '8841';
const url = /^\d+$/.test(arg) ? `http://127.0.0.1:${arg}/index.html?studio` : arg;
const out = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : '/tmp/shots-uraB';
const onlyStatic = process.argv.includes('--static');
const root = new URL('../', import.meta.url).pathname;
const fail = []; const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) fail.push(msg); };

// ---------------- 1. static ----------------
await import(`${root}js/career/data/index.js`);
const { MISSIONS, MISSION_BY_ID, MISSION_TYPES } = await import(`${root}js/career/missions.js`);
const { SPOT_BY_ID, NPCS, SPONSORS, DISTRICT_BY_ID } = await import(`${root}js/career/world.js`);
const { TOOL_BY_ID, CAP_SHOP, RANKS, rankFor, penaltyOf } = await import(`${root}js/career/economy.js`);
const { BY_ID: LESSONS } = await import(`${root}js/lessons/catalog.js`);
const { WRITER_BY_ID } = await import(`${root}js/rivals/writers.js`);
const { SURFACE_BY_ID } = await import(`${root}js/surfaces/index.js`);
const { COLOR_BY_ID } = await import(`${root}js/data/palette.js`);
const { CRITERIA } = await import(`${root}js/judging/jury.js`);
const { ROUNDS, rivalTable } = await import(`${root}js/career/types/festari.js`);

const SPEC = {
  4: { n: 17, types: { tilaus: 6, exam: 5, jury: 2, battle: 2, sopimus: 1, keikka: 1 }, band: [6, 6.5], money: 3200, rep: 1100, rank: 3, enterRep: 1730, lessons: ['p3-3d-palikka', 'p3-fade', 'p3-piece', 'p5-tela-pohja', 'p5-sivellin'], rivals: ['myrsky'] },
  5: { n: 16, types: { festari: 3, tilaus: 3, exam: 4, jury: 2, battle: 2, sopimus: 1, keikka: 1 }, band: [6.5, 7], money: 4500, rep: 1100, rank: 4, lessons: ['p4-neon', 'p4-kromi', 'p4-candy', 'p5-muraali'], rivals: ['halla'] },
};
// The trunk of the first version (c4-01 …). Routes, side stories and learning jobs are checked by uracheck.mjs.
const TRUNK = (m) => /^c\d-(?!v|00)/.test(m.id);
const PAINTING = ['jury', 'tilaus', 'festari', 'battle'];
const texts = (m) => [m.title, m.brief, ...[m.intro, m.win, m.lose, m.params?.scene].flatMap((ls) => (ls || []).map((l) => l[1])), ...(m.params?.client?.wants || []), m.params?.theme, m.params?.goal].filter(Boolean);
const seeds = new Set();
let enterRep = SPEC[4].enterRep;

for (const n of [4, 5]) {
  const S = SPEC[n], all = MISSIONS.filter((m) => m.chapter === n && TRUNK(m)), story = all.filter((m) => !m.optional);
  console.log(`-- luku ${n}: ${story.length} keikkaa + ${all.length - story.length} valinnaista`);
  check(story.length === S.n, `chapter ${n}: ${story.length} story missions (spec ${S.n})`);
  const byType = {}; story.forEach((m) => (byType[m.type] = (byType[m.type] || 0) + 1));
  check(Object.entries(S.types).every(([t, k]) => byType[t] === k), `chapter ${n} type mix ${JSON.stringify(byType)}`);
  check(!!MISSION_BY_ID[`c${n}-finale`]?.finale, `c${n}-finale exists and is the finale`);
  check(MISSION_BY_ID[`c${n}-finale`]?.requires?.rank === S.rank, `c${n}-finale needs rank ${RANKS[S.rank].name}`);
  check(S.lessons.every((l) => story.some((m) => m.type === 'exam' && m.params.lesson === l)), `chapter ${n} exams cover ${S.lessons.join(', ')}`);
  check(S.rivals.every((w) => story.filter((m) => m.type === 'battle' && m.params.rival === w).length === 2), `chapter ${n} battles: 2 x ${S.rivals[0]}`);
  for (const m of all) {
    const p = m.params || {}, c = m.constraints || {}, rw = m.reward || {}, errs = [];
    if (!MISSION_TYPES[m.type] && !['sopimus'].includes(m.type)) errs.push(`type ${m.type} has no handler`);
    if (!m.title || !m.brief) errs.push('title/brief missing');
    if (!NPCS[m.giver]) errs.push(`giver ${m.giver}`);
    if (m.client && !NPCS[m.client]) errs.push(`client npc ${m.client}`);
    if (!DISTRICT_BY_ID[m.district]) errs.push(`district ${m.district}`);
    const spot = SPOT_BY_ID[m.spot]; if (!spot || spot.district !== m.district) errs.push(`spot ${m.spot}`);
    for (const id of m.requires?.missions || []) if (!MISSION_BY_ID[id]) errs.push(`requires ${id}`);
    for (const t of m.requires?.tools || []) if (!TOOL_BY_ID[t]) errs.push(`tool ${t}`);
    for (const t of Object.keys(m.consumes || {})) if (!TOOL_BY_ID[t]) errs.push(`consumes ${t}`);
    for (const t of texts(m)) if (/—/.test(t)) errs.push(`em dash: ${t.slice(0, 40)}`);
    if (m.type === 'exam') {
      if (!LESSONS[p.lesson]) errs.push(`lesson ${p.lesson}`);
      if (!(p.minScore >= 60 && p.minScore <= 80)) errs.push(`exam bar ${p.minScore}`);
      if (!(m.fee >= 0 && m.fee <= 12)) errs.push(`fee ${m.fee}`);
    }
    if (['jury', 'tilaus', 'festari'].includes(m.type)) {
      if (!SURFACE_BY_ID[p.wall]) errs.push(`wall ${p.wall}`);
      if (spot && spot.wall !== p.wall) errs.push(`spot wall ${spot.wall} vs ${p.wall}`);
      if (!Number.isInteger(p.seed) || seeds.has(p.seed)) errs.push(`seed ${p.seed}`); seeds.add(p.seed);
      if (!(p.minScore >= S.band[0] && p.minScore <= S.band[1])) errs.push(`bar ${p.minScore} outside ${S.band}`);
      for (const [id, v] of Object.entries(p.criteria || {})) if (!CRITERIA.some((x) => x.id === id) || v > p.minScore || v < 4) errs.push(`criterion ${id} ${v}`);
      if (!c.timeMin) errs.push('timeMin');
    }
    if (m.type === 'battle' && !WRITER_BY_ID[p.rival]) errs.push(`rival ${p.rival}`);
    if (PAINTING.includes(m.type) && !(m.estimateCans?.length === 2 && m.estimateCans[0] <= m.estimateCans[1])) errs.push('estimateCans');
    for (const id of [...(c.requireColors || [])]) if (!COLOR_BY_ID[id]) errs.push(`colour ${id}`);
    if (c.maxColors && c.requireColors && c.requireColors.length > c.maxColors) errs.push('more required colours than allowed');
    if (m.type === 'tilaus') {
      const cl = p.client;
      if (!cl?.name || !(cl.wants?.length >= 3) || !cl.colors?.length || !cl.size || cl.minScore !== p.minScore) errs.push('client brief incomplete');
      if (!cl?.colors?.every((id) => c.requireColors?.includes(id))) errs.push('brief colours not enforced');
      for (const w of cl?.spec || []) if (Array.isArray(w) && p.criteria?.[w[1]] !== w[2]) errs.push(`brief criterion ${w[1]} not enforced`);
      if (!cl?.wants?.some((w) => /^Värit:/.test(w)) || !cl?.wants?.some((w) => /^Koko:/.test(w)) || !cl?.wants?.some((w) => /^Hyväksyntä:/.test(w))) errs.push('brief lines');
      if (c.useTools?.includes('roller') && !m.requires?.tools?.includes('tela')) errs.push('roller job without tela');
      if (c.useTools?.includes('brush') && !m.requires?.tools?.includes('sivellin')) errs.push('brush job without sivellin');
    }
    if (m.type === 'festari') {
      if (!ROUNDS[p.round]) errs.push(`round ${p.round}`);
      for (const w of p.writers || []) if (!WRITER_BY_ID[w]) errs.push(`writer ${w}`);
      if (!(p.writers?.length >= 3)) errs.push('festival needs writers');
    }
    if (m.type === 'sopimus') for (const s of p.sponsors || []) if (!SPONSORS[s]) errs.push(`sponsor ${s}`);
    // rewards
    if (!(rw.money >= 0 && rw.rep >= 0)) errs.push('reward');
    for (const it of rw.items || []) {
      if (it.can && !COLOR_BY_ID[it.can]) errs.push(`item can ${it.can}`);
      if (it.cap && !CAP_SHOP[it.cap]) errs.push(`item cap ${it.cap}`);
      if (it.tool && !TOOL_BY_ID[it.tool]) errs.push(`item tool ${it.tool}`);
      if (it.pot && !COLOR_BY_ID[it.pot]) errs.push(`item pot ${it.pot}`);
    }
    const pen = penaltyOf(m); if (pen.money > rw.money || pen.rep > rw.rep) errs.push('penalty above reward');
    if (m.type === 'exam' && rw.money > 120) errs.push('exam pays too much');
    if (m.finale && !(rw.money >= 2.5 * (S.money / S.n))) errs.push('finale should pay like a finale');
    check(!errs.length, `${m.id} ${m.type.padEnd(7)} ${m.title}${errs.length ? `: ${errs.join('; ')}` : ''}`);
  }
  // balance table
  const sum = (k) => story.filter((m) => !m.repeat).reduce((a, m) => a + (m.reward?.[k] || 0), 0);
  const money = sum('money'), rep = sum('rep');
  check(Math.abs(money / S.money - 1) <= 0.15, `chapter ${n} money ${money} € vs table ~${S.money} €`);
  check(Math.abs(rep / S.rep - 1) <= 0.15, `chapter ${n} rep ${rep} vs table ~${S.rep}`);
  const avg = money / story.filter((m) => !m.repeat).length, gig = story.find((m) => m.type === 'keikka');
  check(gig?.repeat && gig.reward.money >= avg * 0.1 && gig.reward.money <= avg * 0.15 + 1, `side gig ${gig?.reward.money} € is 10–15 % of avg ${avg.toFixed(0)} €`);
  // reachability: complete what opens, with min rep, rank gates on the way
  const done = new Set(MISSIONS.filter((m) => m.chapter < n).map((m) => m.id)), flags = new Set();
  MISSIONS.filter((m) => m.chapter < n).forEach((m) => Object.keys(m.reward?.flags || {}).forEach((f) => flags.add(f)));
  let repNow = enterRep, progress = true;
  while (progress) {
    progress = false;
    for (const m of all) {
      if (done.has(m.id)) continue;
      const r = m.requires || {};
      if ((r.missions || []).every((id) => done.has(id)) && (r.rank || 0) <= rankFor(repNow) && (r.rep || 0) <= repNow && (r.flags || []).every((f) => flags.has(f))) {
        done.add(m.id); repNow += m.repeat ? 0 : m.reward?.rep || 0; Object.keys(m.reward?.flags || {}).forEach((f) => flags.add(f)); progress = true;
      }
    }
  }
  const stuck = all.filter((m) => !done.has(m.id)).map((m) => m.id);
  check(!stuck.length, `chapter ${n} requires chain reachable from ${enterRep} rep${stuck.length ? `, stuck: ${stuck.join(', ')}` : ''}; leaves at ${repNow} rep (${RANKS[rankFor(repNow)].name})`);
  enterRep = repNow;
  const hiddenDeps = all.filter((m) => (m.requires?.missions || []).some((id) => !MISSION_TYPES[MISSION_BY_ID[id]?.type]));
  check(!hiddenDeps.length, `chapter ${n}: nothing waits on a mission whose type is not registered yet (sopimus)${hiddenDeps.length ? `: ${hiddenDeps.map((m) => m.id)}` : ''}`);
  // nothing in another chapter points into a future chapter of ours
  check(all.every((m) => (m.requires?.missions || []).every((id) => (MISSION_BY_ID[id]?.chapter || 0) <= n)), `chapter ${n} requires only earlier or same chapter`);
}
// festival tables: placing is possible at the bar
for (const m of MISSIONS.filter((x) => x.type === 'festari')) {
  const t = rivalTable(m.params).sort((a, b) => b.total - a.total);
  console.log(`   ${m.id} ${m.params.round}: ${t.map((r) => `${r.name} ${r.total.toFixed(1)}`).join(', ')}`);
  if (m.params.place) check(t[m.params.place - 1].total <= m.params.minScore + 0.8, `${m.id} place ${m.params.place} reachable near the bar (${t[m.params.place - 1].total} vs ${m.params.minScore})`);
}

if (onlyStatic) { console.log(fail.length ? `FAILED ${fail.length}` : 'ALL OK'); process.exit(fail.length ? 1 : 0); }

// ---------------- 2. browser ----------------
const { chromium } = await import('playwright');
const { mkdirSync } = await import('fs'); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
// rank-up ceremonies (tested in uraDtest) are dismissed so they do not cover the wall
await page.addInitScript(() => { setInterval(() => document.querySelector('.urad-cer button')?.click(), 200); });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng && window.__app.ura, null, { timeout: 180000 });
const snap = () => page.evaluate(() => window.__app.ura.debug.snapshot());
const confirmIfAsked = async () => { await page.waitForTimeout(300); if (await page.locator('#dlgConfirm[open]').count()) await page.locator('#dlgConfirm .accent').first().click(); };
const closeScenes = async () => { while (await page.locator('.ura-scene[open]').count()) { await page.locator('.ura-scene .btn').click(); await page.waitForTimeout(80); } };
const closeResult = async (name) => { await page.waitForSelector('.ura-result[open]', { timeout: 120000 }); await page.waitForTimeout(1300); await page.screenshot({ path: `${out}/${name}.png` }); const r = await page.evaluate(() => ({ stamp: document.querySelector('.ura-result .ura-stamp')?.textContent, lines: [...document.querySelectorAll('.ura-result .ura-res-line, .ura-result .ura-res-fail')].map((e) => e.textContent) })); await page.locator('.ura-result .btn.accent').click(); await page.waitForTimeout(400); return r; };
await page.evaluate(() => {
  localStorage.removeItem('sprayer6500:career');
  const u = window.__app.ura; u.debug.newCareer('TESTI', 0);
  const c = u.career; c.setChapter(4); c.setChapter(5); c.addRep(1800, 'testi'); c.addMoney(300, 'testi');
  for (const id of ['c146', 'c113', 'c126', 'n2', 'c102']) c.addCan(id, COLOR_BY_ID_LINE(id), 2);
  function COLOR_BY_ID_LINE(id) { return id.startsWith('n') ? 'neon' : 'matte'; }
  c.addTool('hanskat', 4); c.save(); u.open();
});
await page.waitForTimeout(900);
await closeScenes();
await page.screenshot({ path: `${out}/1-hub.png` });
const box = await page.locator('#view').boundingBox();
const W = (x) => box.x + box.width * x, H = (y) => box.y + box.height * y;
async function stroke(pts, ms) {
  await page.mouse.move(W(pts[0][0]), H(pts[0][1])); await page.mouse.down();
  const steps = 40;
  for (let i = 1; i <= steps; i++) { const u = i / steps * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; await page.mouse.move(W(x0 + (x1 - x0) * f), H(y0 + (y1 - y0) * f)); await page.waitForTimeout(ms / steps); }
  await page.mouse.up();
}
async function paintPiece(keys) {
  await page.waitForTimeout(600);
  await page.keyboard.down('KeyR'); await page.waitForTimeout(700); await page.keyboard.up('KeyR');
  const shapes = [
    [[[0.25, 0.35], [0.3, 0.65], [0.38, 0.35], [0.44, 0.65], [0.52, 0.35]], 2200],
    [[[0.55, 0.35], [0.58, 0.66], [0.66, 0.4], [0.72, 0.66]], 2000],
    [[[0.24, 0.3], [0.74, 0.3], [0.74, 0.7], [0.24, 0.7], [0.24, 0.3]], 2400],
  ];
  for (let i = 0; i < keys.length; i++) { await page.keyboard.press(keys[i]); await stroke(...shapes[i % shapes.length]); }
  await page.waitForTimeout(600);
}

// a) commission c4-01 (Paahteen sähkökaappi): client colours from the backpack
const brief = await page.evaluate(() => { const m = window.__app.ura.missions.MISSION_BY_ID['c4-01']; m.params.minScore = 1; m.params.criteria = {}; m.params.client.minScore = 1; return { colors: m.constraints.requireColors, wants: m.params.client.wants }; });
check(brief.colors.join() === 'c146,c113' && brief.wants.length >= 5, `c4-01 brief: ${brief.wants.join(' | ')}`);
const s0 = await snap();
await page.evaluate(() => { window.__app.ura.debug.start('c4-01'); });
await confirmIfAsked();
await page.waitForFunction(() => window.__app.career && window.__app.ura.runner.active, null, { timeout: 120000 });
const belt = await page.evaluate(() => ({ wall: window.__app.settings.wall, ids: window.__app.cans.map((c) => c.colorId) }));
check(['c146', 'c113'].every((id) => belt.ids.slice(0, 2).includes(id)), `belt starts with the client colours: ${belt.ids.join(', ')} on ${belt.wall}`);
await paintPiece(['Digit1', 'Digit2', 'Digit1']);
console.log('   painted the commission');
await page.screenshot({ path: `${out}/2-tilaus.png` });
await page.evaluate(() => window.__app.ura.runner.submit());
await page.waitForSelector('#dlgJury[open]');
await page.waitForTimeout(4600);
await page.locator('#jClose').click();
const r1 = await closeResult('3-tilaus-result');
const s1 = await snap();
check(r1.stamp === 'HYVÄKSYTTY' && s1.missions['c4-01']?.done === 1, `commission accepted: ${r1.stamp}, ${r1.lines.join(' / ')}`);
check(s1.money > s0.money && s1.rep > s0.rep && s1.ml < s0.ml, `commission paid ${s0.money} -> ${s1.money} €, rep ${s0.rep} -> ${s1.rep}, paint ${Math.round(s0.ml)} -> ${Math.round(s1.ml)} ml`);

// b) festival qualifying round c5-06
await page.evaluate(() => { const u = window.__app.ura; u.debug.complete('c5-01', 'c5-04'); const m = u.missions.MISSION_BY_ID['c5-06']; m.params.minScore = 1; m.params.criteria = {}; });
await page.evaluate(() => { window.__app.ura.debug.start('c5-06'); });
await confirmIfAsked();
await page.waitForFunction(() => window.__app.career && window.__app.ura.runner.active, null, { timeout: 120000 });
const hud = await page.evaluate(() => document.querySelector('.ura-hud-s')?.textContent);
check(/Festivaali/.test(hud || ''), `festival HUD: ${hud}`);
await paintPiece(['Digit1', 'Digit2', 'Digit3', 'Digit4']);
console.log('   painted the festival piece');
await page.evaluate(() => window.__app.ura.runner.submit());
await page.waitForSelector('#dlgJury[open]');
await page.waitForTimeout(4600);
await page.locator('#jClose').click();
await page.waitForSelector('.fest-board[open]', { timeout: 20000 });
await page.waitForTimeout(1800);
await page.screenshot({ path: `${out}/4-festari-board.png` });
const board = await page.evaluate(() => ({ rows: document.querySelectorAll('.fest-board .fest-table .fest-row').length, me: !!document.querySelector('.fest-row.me'), crowd: document.querySelector('.fest-crowd-l b')?.textContent, place: document.querySelector('.fest-place b')?.textContent }));
check(board.rows === 5 && board.me, `festival table: ${board.rows} writers, place ${board.place}, crowd ${board.crowd}`);
await page.locator('.fest-board .btn.accent').click();
const r2 = await closeResult('5-festari-result');
const s2 = await snap();
check(r2.stamp === 'HYVÄKSYTTY' && r2.lines.some((l) => /yleisö/.test(l)) && s2.missions['c5-06']?.done === 1, `festival round accepted: ${r2.lines.join(' / ')}`);
check(s2.money > s1.money, `festival paid ${s1.money} -> ${s2.money} €`);
const after = await page.evaluate(() => ({ career: !!window.__app.career, realism: window.__app.settings.realism }));
check(!after.career && after.realism !== 'hardcore', `free mode restored (${after.realism})`);
console.log('errors:', errors.slice(0, 10));
console.log(fail.length ? `FAILED ${fail.length}` : 'ALL OK');
await browser.close();
process.exit(fail.length || errors.length ? 1 : 0);
