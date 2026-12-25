// Content check for the career, runs in Node in a second (no browser):
//   node tools/uracheck.mjs [--only prefix,prefix] [--routes] [--list]
// Checks every mission: ids, people, places, lessons, walls, writers, conditions, effects, text rules (Finnish, no long dashes),
// choices, chains, endings. Then plays every route through as data (greedy: all open story missions, best results) and reports
// dead ends, hours, money and rep per lane. Exit code 1 when something is broken.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2), only = (args[args.indexOf('--only') + 1] || '').split(',').filter(() => args.includes('--only'));
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
const fake = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : fake()), apply: () => fake(), set: () => true });
globalThis.document = { createElement: () => ({ style: { setProperty() {} }, classList: { add() {}, toggle() {}, remove() {} }, append() {}, dataset: {}, getContext: () => null, addEventListener() {} }), querySelector: () => null, querySelectorAll: () => [], body: { append() {}, classList: { add() {}, toggle() {} } }, documentElement: { style: {} }, addEventListener() {}, head: { append() {} } };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.addEventListener ??= () => {}; globalThis.requestAnimationFrame ??= () => 0;
const imp = (p) => import(pathToFileURL(path.join(root, p)).href);
await imp('js/career/data/index.js');
for (const p of ['js/career/plugins.js', 'js/secrets/registry.js']) { try { await imp(p); } catch (e) { console.error('import', p, e); process.exitCode = 1; } }
const M = await imp('js/career/missions.js'), W = await imp('js/career/world.js'), S = await imp('js/career/state.js'), E = await imp('js/career/economy.js');
const { checkCond, met, whyNot } = await imp('js/career/cond.js'), { effectKeys, applyEffects } = await imp('js/career/effects.js'), { optionsOf, pickOption } = await imp('js/career/types/valinta.js');
const { resolve } = await imp('js/career/text.js'), { SKILL_BY_ID } = await imp('js/career/skills.js'), { SECRETS } = await imp('js/secrets/registry.js');
const { BY_ID } = await imp('js/lessons/catalog.js'), { WRITER_BY_ID } = await imp('js/rivals/writers.js'), { SURFACE_BY_ID } = await imp('js/surfaces/index.js');
const { COLOR_BY_ID } = await imp('js/data/palette.js'), { CAP_BY_ID } = await imp('js/data/caps.js');
const bad = [], warn = [];
const seen = new Set();
const FX = new Set(['money', 'rep', 'lossRep', 'each', ...effectKeys()]);
const textOk = (id, t, where) => {
  if (typeof t !== 'string') return bad.push(`${id}: ${where} is not text`);
  if (/[—]|(^|\s)–\s/.test(t)) bad.push(`${id}: long dash in ${where}: "${t.slice(0, 60)}"`);
  if (/→|=>/.test(t)) bad.push(`${id}: arrow in ${where}: "${t.slice(0, 60)}"`);
  if (/\b(legal wall|wheat ?paste|the|and|with|you)\b/i.test(t)) warn.push(`${id}: English in ${where}: "${t.slice(0, 70)}"`);
  if (t.length > 330) warn.push(`${id}: long text (${t.length}) in ${where}`);
  for (const k of t.match(/\{(\w+)\}/g) || []) if (!['{tag}', '{crew}', '{crewShort}', '{crewLeader}', '{route}', '{rank}', '{lastKing}'].includes(k)) bad.push(`${id}: unknown token ${k}`);
};
const linesOk = (id, lines, where) => { if (!Array.isArray(lines)) return; lines.forEach((l, i) => { if (!Array.isArray(l)) return bad.push(`${id}: ${where}[${i}] is not a line`); const [npc, t, w] = l; if (npc && npc !== '@crew' && !W.NPCS[npc]) bad.push(`${id}: unknown person '${npc}' in ${where}`); textOk(id, t, where); if (w != null) for (const k of checkCond(w)) bad.push(`${id}: unknown condition ${k} in ${where}`); }); };
const fxOk = (id, fx, where) => { for (const [k, v] of Object.entries(fx || {})) { if (!FX.has(k)) bad.push(`${id}: unknown effect ${k} in ${where}`); if (k === 'rel') for (const n of Object.keys(v)) if (n !== 'crew' && !W.NPCS[n]) bad.push(`${id}: unknown person '${n}' in ${where}.rel`); if (k === 'lean') for (const r of Object.keys(v)) if (!W.ROUTE_BY_ID[r]) bad.push(`${id}: unknown route '${r}' in ${where}.lean`); if (k === 'skill') for (const r of Object.keys(v)) if (!SKILL_BY_ID[r]) bad.push(`${id}: unknown skill '${r}'`); if (k === 'items') for (const it of v) { if (it.can && !COLOR_BY_ID[it.can]) bad.push(`${id}: unknown colour ${it.can}`); if (it.cap && !CAP_BY_ID[it.cap]) bad.push(`${id}: unknown cap ${it.cap}`); if (it.tool && !E.TOOL_BY_ID[it.tool]) bad.push(`${id}: unknown tool ${it.tool}`); } if (k === 'each') fxOk(id, v, 'reward.each'); } };
const condOk = (id, c, where) => { for (const k of checkCond(c)) bad.push(`${id}: unknown condition ${k} in ${where}`); };
const c0 = S.newCareer(0, 'TESTI');
for (const m of M.MISSIONS) {
  const id = m.id;
  if (only.length && !only.some((p) => id.startsWith(p))) continue;
  if (seen.has(id)) bad.push(`${id}: twice`); seen.add(id);
  if (!M.MISSION_TYPES[m.type]) { bad.push(`${id}: unknown type ${m.type}`); continue; }
  textOk(id, m.title, 'title'); if (m.title.length > 40) warn.push(`${id}: long title "${m.title}"`);
  if (m.brief) textOk(id, m.brief, 'brief'); else if (id !== 'd-apu') warn.push(`${id}: no brief`);
  if (m.giver !== '@crew' && !W.NPCS[m.giver]) bad.push(`${id}: unknown giver ${m.giver}`);
  if (!W.DISTRICT_BY_ID[m.district]) bad.push(`${id}: unknown district ${m.district}`);
  if (m.spot && !W.SPOT_BY_ID[m.spot]) bad.push(`${id}: unknown spot ${m.spot}`); else if (m.spot && W.SPOT_BY_ID[m.spot].district !== m.district) bad.push(`${id}: spot ${m.spot} is in ${W.SPOT_BY_ID[m.spot].district}`);
  for (const k of ['intro', 'win', 'lose']) linesOk(id, m[k], k);
  const p = m.params || {};
  linesOk(id, p.scene, 'scene'); if (p.after && typeof p.after === 'string') textOk(id, p.after, 'after');
  if (p.lesson && !BY_ID[p.lesson]) bad.push(`${id}: unknown lesson ${p.lesson}`);
  if (p.wall && !SURFACE_BY_ID[p.wall]) bad.push(`${id}: unknown wall ${p.wall}`);
  for (const w of [p.rival, ...(p.writers || []), ...(p.field || [])]) if (w && !WRITER_BY_ID[w]) bad.push(`${id}: unknown writer ${w}`);
  for (const q of [...(m.requires?.missions || [])]) if (!M.MISSION_BY_ID[q]) bad.push(`${id}: requires unknown mission ${q}`);
  for (const t of m.requires?.tools || []) if (!E.TOOL_BY_ID[t]) bad.push(`${id}: requires unknown tool ${t}`);
  condOk(id, m.requires?.when, 'requires.when'); condOk(id, m.show, 'show'); fxOk(id, m.reward, 'reward'); fxOk(id, m.onFail, 'onFail');
  for (const r of [m.route].flat().filter(Boolean)) if (!W.ROUTE_BY_ID[r]) bad.push(`${id}: unknown route ${r}`);
  if (m.chain && !W.CHAIN_BY_ID[m.chain]) bad.push(`${id}: unknown chain ${m.chain}`);
  for (const s of Object.keys(m.skills || {})) if (!SKILL_BY_ID[s]) bad.push(`${id}: unknown skill ${s}`);
  if (m.requires?.skills && !m.optional && !m.chain && M.laneOf(m) !== 'oppi') bad.push(`${id}: a skill gate on a story mission`);
  for (const [i, v] of (m.variants || []).entries()) { condOk(id, v.when, `variants[${i}]`); for (const k of ['intro', 'win', 'lose', 'scene']) linesOk(id, v[k], `variants[${i}].${k}`); for (const k of ['title', 'brief', 'after']) if (v[k]) textOk(id, v[k], `variants[${i}].${k}`); }
  for (const c of [...(m.constraints?.requireColors || [])]) if (!COLOR_BY_ID[c]) bad.push(`${id}: unknown colour ${c}`);
  if (m.constraints?.maxColors && m.constraints?.minColors > m.constraints.maxColors) bad.push(`${id}: minColors > maxColors`);
  if (m.type === 'valinta') { const os = optionsOf(m, c0); if (os.length < 2) bad.push(`${id}: a choice needs two options`); for (const o of os) { textOk(id, o.name, 'option'); (o.body || []).forEach((t) => textOk(id, t, 'option body')); condOk(id, o.when, `option ${o.id}`); fxOk(id, o.set, `option ${o.id}`); linesOk(id, o.after, `option ${o.id} after`); } }
  if (['jury', 'tilaus'].includes(m.type) && !(p.minScore > 0)) bad.push(`${id}: no minScore`);
}
for (const e of W.ENDINGS) { condOk(e.id, e.when, 'ending'); linesOk(e.id, e.scene, 'ending scene'); linesOk(e.id, e.epilogue, 'ending epilogue'); }
for (const c of W.CHAINS) for (const id of c.missions) if (!M.MISSION_BY_ID[id]) bad.push(`chain ${c.id}: unknown mission ${id}`);
for (const s of SECRETS) { condOk(s.id, s.when, 'secret'); fxOk(s.id, s.reward, 'secret reward'); if (s.text) textOk(s.id, s.text, 'secret text'); if (s.rumour) linesOk(s.id, [s.rumour], 'rumour'); }

// ---------- playthrough as data ----------
export function minutes(m) {
  if (m.minutes) return m.minutes; const p = m.params || {}, t = m.constraints?.timeMin;
  switch (m.type) {
    case 'exam': case 'mentori': return 9; case 'harjoitus': return p.min || 8; case 'apurina': return 9;
    case 'jury': case 'tilaus': return (t || 15) * 0.8 + 4; case 'battle': case 'tyyli': case 'paiva': return (p.limitMin || 10) + 4;
    case 'jam': return (p.limitMin || 10) + 5; case 'turnaus': return (p.limitsMin || p.limits || [8, 8, 8]).reduce((a, b) => a + b, 0) + 10; case 'festari': return (t || p.limitMin || 15) + 6;
    case 'luonnos': return (p.pages || 1) * 6; default: return 2.5;
  }
}
// in a playthrough every choice takes the option that leans most towards the route (then: the best for its people)
const REL_FOR = { crew: 'crew', muraali: 'mirja', valo: 'aaro', puhdas: 'halla' };
const bestOption = (os, c, route) => { const w = (o) => (o.set?.lean?.[route] || 0) * 10 + (o.set?.rel?.[REL_FOR[route]] || 0); return os.filter((o) => met(o.when, c)).sort((a, b) => w(b) - w(a))[0]; };
function play(route, { side = true } = {}) {
  const c = S.newCareer(0, 'TESTI'); let h = 0; const lanes = {}, order = [], ranks = []; c.on('rank', ({ to }) => ranks.push([order.length, order.at(-1), E.RANKS[to].name, Math.round(h / 60)]));
  for (const t of E.TOOLS) c.addTool(t.id, 99); c.d.money = 1e5; // tools and money are the economy test's job
  const win = (m) => {
    const lane = M.laneOf(m), q = 0.35, pay = E.payout(m.reward, { score: 4 + 6 * q, min: 4 });
    if (m.type === 'valinta') { const os = optionsOf(m, c); const o = m.id === 'c4-00' ? os.find((x) => x.id === route) : bestOption(os, c, route); if (!o || !pickOption(c, m, o.id)) { bad.push(`${route}: cannot pick ${o?.id} in ${m.id} (${whyNot(o?.when, c)})`); return false; } }
    if (m.type === 'kutsu') { c.d.crew = 'yovuoro'; c.flag('crew_yovuoro', true); }
    if (m.type === 'sopimus' && c.d.sponsors.length < 2) c.d.sponsors.push(['routa', 'hohka', 'kide', 'kaira'].find((s) => !c.d.sponsors.includes(s)));
    c.addRep(pay.rep, m.title); const { money, rep, lossRep, each, ...fx } = m.reward || {}; applyEffects(c, fx); applyEffects(c, each);
    c.setMs(m.id, { st: 'done', done: 1, best: 7.5, at: Date.now() }); c.d.stats.done++;
    if (m.trial) c.passTrial(m.trial); if (m.finale) { const n = m.chapter + 1; if (n > c.d.chapter) { c.setChapter(n); const ch = W.chapterByN(n); if (ch?.district) c.unlock('districts', ch.district); } }
    const min = minutes(m); h += min; const l = (lanes[lane] ||= { n: 0, h: 0, money: 0, rep: 0 }); l.n++; l.h += min / 60; l.money += pay.money; l.rep += pay.rep; order.push(m.id); return true;
  };
  for (let guard = 0; guard < 3000; guard++) {
    const open = M.MISSIONS.filter((m) => !m.daily && !m.repeat && !c.isDone(m.id) && (side || M.isTrunk(m) || m.trial) && M.missionStatus(m, c).st === 'open').sort((a, b) => a.chapter - b.chapter || (a.finale ? 1 : 0) - (b.finale ? 1 : 0));
    if (!open.length) break; if (!win(open[0])) break;
  }
  const left = M.MISSIONS.filter((m) => !m.daily && !m.repeat && !c.isDone(m.id) && M.missionStatus(m, c).st !== 'hidden');
  return { c, h: h / 60, lanes, order, ranks, left };
}
if (!only.length || args.includes('--routes')) for (const r of W.ROUTES) {
  const x = play(r.id);
  console.log(`\n${r.name}: ${x.h.toFixed(1)} h, chapter ${x.c.d.chapter}, rank ${x.c.rankName}, rep ${x.c.rep}, route ${x.c.d.route}, ending ${x.c.d.ending}`);
  console.log('  ' + Object.entries(x.lanes).map(([k, l]) => `${k} ${l.n} kpl ${l.h.toFixed(1)} h ${l.money} € ${l.rep} rep`).join(' | '));
  console.log('  ranks: ' + x.ranks.map(([, id, name, hh]) => `${name} at ${id} (${hh} h)`).join(', '));
  if (x.c.d.chapter < 7) bad.push(`${r.id}: stuck in chapter ${x.c.d.chapter}: ${x.left.map((m) => `${m.id} (${M.missionStatus(m, x.c).why})`).slice(0, 8).join('; ')}`);
  else if (!x.c.d.ending) warn.push(`${r.id}: no ending reached; left: ${x.left.map((m) => `${m.id} (${M.missionStatus(m, x.c).why})`).slice(0, 6).join('; ')}`);
  const t = play(r.id, { side: false }); console.log(`  story only: ${t.h.toFixed(1)} h, chapter ${t.c.d.chapter}, rank ${t.c.rankName}, rep ${t.c.rep}, ending ${t.c.d.ending}${t.c.d.chapter < 7 ? `, stuck: ${t.left.map((m) => `${m.id} (${M.missionStatus(m, t.c).why})`).slice(0, 5).join('; ')}` : ''}`);
}
if (args.includes('--list')) for (const m of M.MISSIONS) if (!only.length || only.some((p) => m.id.startsWith(p))) console.log(m.id.padEnd(12), M.laneOf(m).padEnd(8), m.type.padEnd(9), String(m.chapter), resolve(m, c0).title);
console.log(`\n${seen.size} missions checked, ${bad.length} errors, ${warn.length} notes`);
for (const w of warn.slice(0, 60)) console.log('  note', w);
for (const b of bad.slice(0, 80)) console.log('  ERROR', b);
if (bad.length) process.exitCode = 1;
