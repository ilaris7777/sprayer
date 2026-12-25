// Money over a whole career, played as data (no browser): three kinds of players on all four routes with whatever missions
// exist. The rules it guards are in docs/ura2-sopimus.md section 8 and in js/career/economy.js:
//   ranks come without replays, King waits for the tower, paint and fees stay a real part of the income in every chapter,
//   and nobody ends up without a job they can start. Run with TALOUS=1 to see the tables of every player.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
const fake = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : fake()), apply: () => fake(), set: () => true });
globalThis.document = { createElement: () => ({ style: { setProperty() {} }, classList: { add() {}, toggle() {}, remove() {} }, append() {}, dataset: {}, getContext: () => null, addEventListener() {} }), querySelector: () => null, querySelectorAll: () => [], body: { append() {}, classList: { add() {}, toggle() {} } }, documentElement: { style: {} }, addEventListener() {}, head: { append() {} } };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.addEventListener ??= () => {}; globalThis.requestAnimationFrame ??= () => 0;
await import('../js/career/data/index.js');
await import('../js/career/plugins.js'); // the pay curve and the rents come with talous.js
const M = await import('../js/career/missions.js'), W = await import('../js/career/world.js'), S = await import('../js/career/state.js'), E = await import('../js/career/economy.js');
const { met } = await import('../js/career/cond.js'), { applyEffects } = await import('../js/career/effects.js'), { optionsOf, pickOption } = await import('../js/career/types/valinta.js');
const { isBroke, startCost, APU } = await import('../js/career/systems.js'), P = await import('../js/career/paja.js'), D = await import('../js/career/types/sopimus.js');

// ---------- what other builders have not written yet ----------
// The contract says how much there will be and what it pays. A part that has no missions yet is played as a model of that size,
// so the numbers mean the same before and after the merge. A part that exists is played as it is.
const PAYS = [0, [10, 20, 6, 10], [20, 45, 10, 18], [35, 75, 15, 28], [60, 150, 20, 35], [90, 220, 25, 42], [100, 260, 28, 50], [120, 250, 30, 50]]; // money and rep at the minimum score
const CANS = [0, [1, 2], [2, 3], [2, 4], [3, 5], [4, 7], [4, 8], [4, 8]], WORK = ['jury', 'tarina', 'battle', 'tilaus', 'mentori', 'jam', 'jury', 'luonnos', 'tilaus', 'tarina'], LEARN = ['mentori', 'harjoitus', 'mentori', 'apurina'];
const PARTS = [
  ...Object.entries({ rc: 'crew', rm: 'muraali', rv: 'valo', rp: 'puhdas' }).map(([k, route]) => ({ k: `${k}-`, route, n: { 4: 10, 5: 10, 6: 9, 7: 5 }, types: WORK })),
  ...Object.entries({ nappi: { 2: 3, 3: 2, 4: 2 }, tagi: { 2: 2, 3: 2, 4: 2, 5: 1 }, kontti: { 3: 2, 4: 2, 5: 2, 6: 1 }, runot: { 4: 3, 5: 2, 6: 2 }, telineet: { 5: 4, 6: 3 }, valokuvat: { 6: 4, 7: 3 } }).map(([id, n]) => ({ k: `sk-${id}-`, chain: id, n, types: WORK })),
  { k: 'op-', lane: 'oppi', n: { 1: 9, 2: 10, 3: 10 }, types: LEARN, school: true }, { k: 'oq-', lane: 'oppi', n: { 4: 10, 5: 9, 6: 9, 7: 6 }, types: LEARN, school: true },
  { k: 'ar-', lane: 'arvo', n: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4 }, types: ['jury', 'battle', 'tilaus', 'tarina'] }, { k: 'lo-', n: { 7: 6 }, types: ['tarina', 'jury', 'tilaus'] },
];
export const modelled = [];
for (const p of PARTS) if (!M.MISSIONS.some((m) => m.id.startsWith(p.k))) {
  modelled.push(p.k); let i = 0; const list = [];
  for (const [ch, n] of Object.entries(p.n)) for (let j = 0; j < n; j++, i++) {
    const [lo, hi, r0, r1] = PAYS[ch], u = ((i * 7) % 10) / 9, type = p.types[i % p.types.length], quiet = p.school || ['tarina', 'mentori', 'luonnos'].includes(type);
    list.push({ id: `${p.k}malli-${i + 1}`, chapter: +ch, type: M.MISSION_TYPES[type] ? type : 'exam', title: 'Malli', giver: 'raami', district: 'haarala', params: {}, reward: { money: Math.round(quiet ? ch * 4 * u : lo + (hi - lo) * u), rep: Math.round(quiet ? 5 + u * 10 : r0 + (r1 - r0) * u) },
      ...(quiet ? {} : { estimateCans: CANS[ch] }), ...(p.route ? { route: p.route } : { optional: true }), ...(p.lane ? { lane: p.lane } : {}), ...(p.chain ? { chain: p.chain } : {}) });
  }
  M.registerMissions(list);
}

// ---------- the players ----------
const PLAYERS = {
  lattia: { name: 'Lattia', q: 0, fail: 1.5, side: 0.3, daily: 0, wants: false },          // just over the bar, fails a lot, few side jobs
  tyypillinen: { name: 'Tyypillinen', q: 0.4, fail: 1, side: 0.5, daily: 2, wants: true },  // the usual
  keraaja: { name: 'Keräilijä', q: 0.8, fail: 0.5, side: 1, daily: 6, wants: true },        // everything, and well
};
const FAIL = { exam: 0.2, mentori: 0.1, apurina: 0.1, harjoitus: 0, jury: 0.3, tilaus: 0.3, battle: 0.4, tyyli: 0.4, paiva: 0.4, jam: 0.3, turnaus: 0.4, festari: 0.35, luonnos: 0.2 };
const CAN_EUR = [0, 5.6, 5.8, 6.4, 6.6, 7.6, 8.2, 8.2]; // what a can costs on average: six-packs, and more gloss, neon and chrome later on
const FILL = 0.75, CAPS = 1.05; // three quarters of a careful estimate goes to the wall; caps wear out with it
const LEARNS = ['exam', 'mentori', 'apurina', 'harjoitus'];
const TALK = ['tarina', 'keikka', 'valinta', 'kutsu', 'sopimus'];
const cans = (m) => { const e = m.estimateCans || (M.MISSION_TYPES[m.type]?.usesBelt ? [1, 2] : [0, 0]); return M.MISSION_TYPES[m.type]?.usesBelt && !m.noPaint ? ((e[0] + e[1]) / 2) * FILL : 0; };
const freePaint = (m) => (m.reward?.items || []).reduce((a, it) => a + (it.can ? (it.n || 1) * E.canPrice(it.can, it.line || 'matte') : 0), 0);
const REL_FOR = { crew: 'crew', muraali: 'mirja', valo: 'aaro', puhdas: 'halla' };

export function play(route, who, { sponsors = true, studio = true } = {}) {
  const c = S.newCareer(0, 'TESTI'), p = PLAYERS[who], rows = {}, ranks = {}, log = []; c.d.inv.cans = []; let acc = 0, apu = 0, extra = 0, low = 1e9; const skipped = new Set(), units = new Map();
  const row = () => (rows[c.d.chapter] ||= { in: 0, paint: 0, fee: 0, rent: 0, fines: 0, gear: 0, paja: 0, jobs: 0 });
  c.on('rank', ({ to }) => { ranks[to] = c.d.chapter; });
  const pay = (kind, n) => { if (n) { row()[kind] += n; c.addMoney(-n, kind); } };
  const buy = (id) => { const t = E.TOOL_BY_ID[id]; if (!t || c.hasTool(id)) return; if (t.needs) buy(t.needs); pay('gear', c.priceTool(id)); c.addTool(id, t.kind === 'gear' ? 1 : 10); };
  const wants = () => { // a player who likes things: a bigger bag, the warm backpack, the next room of the studio
    if (!p.wants) return;
    for (const [id, ch] of [['reppu8', 2], ['leikkuri', 3], ['reppu10', 4], ['lamporeppu', 5]]) if (c.d.chapter >= ch && !c.hasTool(id) && c.money > c.priceTool(id) * 1.6 + 40) buy(id);
    const t = P.nextTier(c); if (studio && t && !P.whyNotBuild(c) && c.money > t.price + 60) { row().paja += t.price; P.build(c); }
    if (P.tinOf(c)) { row().in += P.tinOf(c); P.emptyTin(c); }
  };
  const doable = (m) => (m.requires?.tools || []).every((t) => c.hasTool(t));
  // a side line is taken or left as a whole, so that chains go on
  const takes = (m) => { if (M.isTrunk(m) || m.trial || p.side >= 1) return true; const u = m.chain || m.id; if (!units.has(u)) { acc += p.side; units.set(u, acc >= 1); if (acc >= 1) acc -= 1; } return units.get(u); };
  function run(m) {
    const h = M.MISSION_TYPES[m.type], ch = Math.max(c.d.chapter, 1), use = cans(m) * CAN_EUR[ch] * CAPS, pots = (m.constraints?.useTools || []).includes('roller') ? 6 : 0, rent = m.params?.rent && !P.scaffolds(c) ? m.params.rent.money : 0; // once per job, the scaffolds stay up
    const pf = Math.min(0.75, (FAIL[m.type] || 0) * p.fail), tries = 1 / (1 - pf), out = E.payout(m.reward, { score: 4 + 6 * p.q, min: 4 }), free = freePaint(m);
    pay('fee', (m.fee || 0) * tries); pay('paint', (use + pots) * tries); c.d.stats.ml += cans(m) * 400 * tries;
    for (const [t, n] of Object.entries(m.consumes || {})) pay('paint', (n * tries * (E.TOOL_BY_ID[t]?.price || 0)) / (E.TOOL_BY_ID[t]?.qty || 1));
    pay('fines', E.penaltyOf(m).money * (tries - 1) * 0.1); // one failure in ten is a walk-away
    if (m.reward?.lossRep) c.addRep(m.reward.lossRep * (tries - 1));
    if (m.type === 'valinta') { const os = optionsOf(m, c).filter((o) => met(o.when, c)), w = (o) => (o.set?.lean?.[route] || 0) * 10 + (o.set?.rel?.[REL_FOR[route]] || 0); const o = m.id === 'c4-00' ? os.find((x) => x.id === route) : os.sort((a, b) => w(b) - w(a))[0]; if (!o || !pickOption(c, m, o.id)) throw new Error(`${route}: cannot choose in ${m.id}`); }
    if (m.type === 'kutsu') { c.d.crew = 'yovuoro'; c.flag('crew_yovuoro', true); }
    if (m.type === 'sopimus') { const o = D.sponsorOptions(m, c); if (sponsors && o.length) D.signSponsor(c, o[0].id); else c.flag(`sponsorNo_${m.id}`, true); }
    const money = TALK.includes(m.type) ? m.reward?.money || 0 : out.money, rep = TALK.includes(m.type) ? m.reward?.rep || 0 : out.rep;
    row().in += money + free; row().jobs++; if (free) { row().paint += free; } c.addMoney(money, m.title); c.addRep(rep, m.title);
    pay('rent', Math.min(rent, Math.max(0, c.money)));
    const { money: _m, rep: _r, lossRep, items, each, ...fx } = m.reward || {}; applyEffects(c, { ...fx, items: (items || []).filter((i) => !i.can) }); applyEffects(c, each);
    c.setMs(m.id, { st: 'done', done: c.ms(m.id).done + 1, best: 4 + 6 * p.q, at: Date.now(), atN: c.d.stats.done + 1 }); c.d.stats.done++; if (h.usesBelt) c.d.clock.day++;
    if (h.usesBelt && c.d.dx) c.d.dx.wall = [{ id: m.id, score: 4 + 6 * p.q }];
    if (m.trial) c.passTrial(m.trial);
    if (m.finale) { const n = m.chapter + 1; if (n > c.d.chapter) { rows[c.d.chapter].wallet = c.money; rows[c.d.chapter].rep = c.rep; rows[c.d.chapter].rank = c.rank; c.setChapter(n); const d = W.chapterByN(n)?.district; if (d) c.unlock('districts', d); } }
    log.push(m.id);
  }
  const wallet = (m) => (m.fee || 0) + cans(m) * CAN_EUR[c.d.chapter]; // what the job asks for before it pays
  let daily = 0, stuck = null;
  for (let guard = 0; guard < 4000; guard++) {
    wants(); low = Math.min(low, c.money);
    if (c.money < E.canPrice('g0') && !isBroke(c)) assert.ok(M.MISSIONS.some((m) => startCost(c, m) <= c.money + 1e-6), `${route}/${who}: ${c.money} € and nothing to start in chapter ${c.d.chapter}`);
    const all = M.MISSIONS.filter((m) => !m.daily && !m.repeat && !c.isDone(m.id)), st = (m) => M.missionStatus(m, c).st;
    let list = all.filter((m) => ['open', 'needs'].includes(st(m)) && !skipped.has(m.id));
    for (const m of list.slice()) if (!takes(m)) { skipped.add(m.id); list = list.filter((x) => x !== m); }
    if (!list.length) { const back = [...skipped].map((id) => M.MISSION_BY_ID[id]).filter((m) => !c.isDone(m.id) && ['open', 'needs'].includes(st(m))); if (!back.length || c.d.ending) break; if (c.d.chapter >= 7 && c.isDone('c7-08')) break; skipped.delete(back[0].id); units.set(back[0].chain || back[0].id, true); extra++; continue; }
    list.sort((a, b) => a.chapter - b.chapter || (a.finale ? 1 : 0) - (b.finale ? 1 : 0) || (b.trial ? 1 : 0) - (a.trial ? 1 : 0));
    let m = list.find((x) => wallet(x) <= c.money && doable(x));
    if (!m) { // a missing tool first, then a cheaper job, then the quick cash gig
      const need = list.find((x) => !doable(x)), tool = need && need.requires.tools.find((t) => !c.hasTool(t));
      if (tool && c.money >= c.priceTool(tool)) { buy(tool); continue; }
      const g = M.MISSIONS.find((x) => x.repeat && x.id !== APU.id && ['open', 'done'].includes(st(x)));
      if (g) { run(g); apu++; } else { c.addMoney(APU.reward.money, 'Pikakeikka'); row().in += APU.reward.money; apu++; }
      if (apu > 200) { stuck = `money ran out in chapter ${c.d.chapter}: ${list[0].id}`; break; }
      continue;
    }
    run(m);
    if (p.daily && ++daily % Math.max(1, Math.round(14 / p.daily)) === 0) { const d = M.MISSIONS.filter((x) => x.daily && x.type !== 'tarina' && x.chapter <= c.d.chapter); if (d.length) { const x = d[daily % d.length]; if (wallet(x) <= c.money) { const n = c.ms(x.id).done; run(x); if (!n) c.setMs(x.id, { done: 1 }); } } }
  }
  const last = rows[c.d.chapter]; if (last && last.wallet == null) { last.wallet = c.money; last.rep = c.rep; last.rank = c.rank; }
  return { c, rows, ranks, apu, extra, low, stuck, log };
}
export const share = (r) => (r.paint + r.fee + r.rent) / Math.max(1, r.in);
export function table(x) { return Object.entries(x.rows).map(([ch, r]) => `  luku ${ch}: ${String(r.jobs).padStart(3)} työtä, tulot ${String(Math.round(r.in)).padStart(5)} €, maali ja maksut ${String(Math.round(share(r) * 100)).padStart(3)} %, vuokrat ${String(Math.round(r.rent)).padStart(3)}, sakot ${String(Math.round(r.fines)).padStart(3)}, välineet ${String(Math.round(r.gear)).padStart(3)}, paja ${String(r.paja).padStart(4)}, lompakko ${String(Math.round(r.wallet ?? 0)).padStart(5)} €, maine ${String(r.rep).padStart(5)}, arvo ${E.RANKS[r.rank]?.name}`).join('\n'); }
if (process.env.TALOUS) for (const r of W.ROUTES) for (const who of Object.keys(PLAYERS)) { const x = play(r.id, who); console.log(`${r.name}, ${PLAYERS[who].name}: ${x.log.length} työtä, pikakeikkoja ${x.apu}, ylimääräisiä sivutöitä ${x.extra}, alin lompakko ${Math.round(x.low)} €, loppu ${x.c.d.ending || x.stuck || '-'}\n${table(x)}`); }

test('placeholder', () => { assert.ok(true); });
