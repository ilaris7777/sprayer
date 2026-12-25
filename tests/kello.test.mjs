// The living city: calendar, Monday wash, the paper, rivals that remember, finds, streaks, people.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
const fakeEl = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, append() {}, getContext: () => null, dataset: {}, addEventListener() {} });
globalThis.document ??= { createElement: fakeEl, querySelector: () => null, querySelectorAll: () => [], body: { append() {}, classList: { add() {}, toggle() {} } }, documentElement: { style: {} }, head: { append() {} }, addEventListener() {} };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.addEventListener ??= () => {}; globalThis.requestAnimationFrame ??= () => 0;
await import('../js/career/data/index.js'); await import('../js/career/plugins.js');
const S = await import('../js/career/state.js'), M = await import('../js/career/missions.js'), { met, checkCond } = await import('../js/career/cond.js');
const A = await import('../js/career/kaupunki/apu.js'), K = await import('../js/career/clock.js'), { NEWS } = await import('../js/career/kaupunki/uutiset.js'), { EVENTS, WEEKLY, ROTATING } = await import('../js/career/kaupunki/kalenteri.js');
export const fresh = (over = {}) => { const c = S.newCareer(0, 'TESTI'); Object.assign(c.d, over); return c; };
// a result the way missions.js finish() reports it, without the studio
export function result(c, id, { ok = true, score = 6, unfinished = false, extra, verdict, worn = [] } = {}) {
  const m = M.MISSION_BY_ID[id], ms = c.ms(id), s = c.d.stats;
  if (ok) { c.setMs(id, { st: 'done', done: (ms.done || 0) + 1, best: Math.max(ms.best || 0, score), atN: s.done + 1 }); s.done++; } else if (unfinished) { c.setMs(id, { st: 'failed' }); s.aborted++; } else { c.setMs(id, { st: 'failed', fails: (ms.fails || 0) + 1 }); s.failed++; }
  c.d.clock.day += A.daysOf(m);
  const out = { m, ok, res: { score, unfinished, extra, verdict, lines: [] }, fails: [], use: { ml: 90, worn }, money: 10, rep: 5, items: [], unlocked: [], bonus: [], fx: [], opened: [], boardFrom: [], replay: false };
  c.emit('result', out); return out;
}

test('weekdays, weeks and Mondays', () => {
  const c = fresh(); assert.equal(K.weekdayName(c), 'maanantai'); assert.ok(met({ cityDay: [1], cityWeek: 1 }, c)); assert.ok(!met({ cityWeek: 2 }, c));
  c.d.clock.day = 6; assert.equal(K.weekdayName(c), 'sunnuntai'); assert.equal(A.nextMonday(6), 7); c.d.clock.day = 7; assert.equal(K.weekday(c), 1); assert.equal(K.cityWeek(c), 2); assert.equal(A.nextMonday(7), 14);
  assert.equal(A.inDays(1, 6), 'huomenna'); assert.equal(A.inDays(3, 0), 'torstaina'); assert.deepEqual(checkCond({ cityDay: [1], cityWeek: 3, buffed: 2 }), []);
});
test('Monday washes the rotating walls and keeps the works in the history', () => {
  const c = fresh(); let got = null; c.on('monday', (x) => { got = x; });
  c.d.clock.day = 3; result(c, 'c1-05'); assert.equal(K.clockOf(c).works['haarala-nuta'].length, 1); result(c, 'c1-10'); // the workshop door does not rotate
  assert.equal(got, null); result(c, 'c1-08'); assert.equal(c.d.clock.day, 6); result(c, 'c1-13'); // painted on Sunday, washed the next morning
  assert.equal(got.day, 7); assert.equal(got.works.length, 3); const k = K.clockOf(c); assert.deepEqual(k.works, {}); assert.equal(k.old.length, 3); assert.equal(k.buffed, 3); assert.ok(met({ buffed: 3 }, c));
  result(c, 'c1-05', { ok: false, score: 2 }); assert.deepEqual(k.works, {}); // a rejected work does not stay
});
test('an old save without any of the data works', () => {
  const d = { v: 1, tag: 'VANHA', rep: 1200, rank: 3, chapter: 4, money: 50, inv: { cans: [], caps: {}, tools: {}, pots: [], nextId: 1 }, unlocked: { districts: [], spots: [], chapters: [1] }, missions: { 'c1-05': { st: 'done', done: 1, best: 6 } }, flags: {}, crew: 'yovuoro', sponsors: [], ledger: [], stats: { done: 40, failed: 3, aborted: 1, ml: 9000, cansEmptied: 20, capsWorn: 4, earned: 0, spent: 0, battlesWon: 3 }, seen: {} };
  const c = new S.Career(d, 1); S.setCurrent(c); assert.equal(K.weekdayName(c), 'maanantai'); for (let i = 0; i < 9; i++) result(c, 'c2-02'); K.paperNow(c); assert.ok(K.programOf(c, 9).length > 0); assert.equal(K.clockOf(c).buffed, 7);
});
test('every week has one special day of its own and the bonus is paid on it', () => {
  const c = fresh({ chapter: 7 }), ids = []; for (let w = 1; w <= 9; w++) { const p = K.planOf(c, w); assert.ok([2, 4, 5, 0].includes(p.day)); assert.ok(EVENTS.some((e) => e.id === p.id)); if (w < 8) assert.ok(!ids.includes(p.id), `week ${w} repeats ${p.id}`); ids.push(p.id); }
  assert.ok(K.programOf(c, 0).some((p) => p.id === 'buffaus')); assert.ok(K.programOf(c, 2).some((p) => p.id === 'pajailta')); for (const e of [...EVENTS, ...WEEKLY]) assert.deepEqual(checkCond(e.when), []);
  for (const s of Object.keys(ROTATING)) assert.ok(A.KNOWN_SPOTS.includes(s));
});
test('the paper: enough items, known conditions, short texts, nothing twice', () => {
  assert.ok(NEWS.length >= 90); assert.equal(new Set(NEWS.map((n) => n.id)).size, NEWS.length);
  for (const n of NEWS) { assert.deepEqual(checkCond(n.when), [], n.id); assert.ok(n.text.length <= 170 && n.head.length <= 34, `${n.id} is long`); assert.ok(!/[—]|(^|\s)–\s|→/.test(n.text + n.head), n.id); if (n.near) assert.ok(M.MISSION_BY_ID[n.near], `${n.id}: ${n.near}`); }
  const c = fresh({ chapter: 3, crew: 'yovuoro' }), list = M.MISSIONS.filter((m) => /^c[123]-\d/.test(m.id)).map((m) => m.id); const seen = []; let papers = 0;
  for (let i = 0; i < 120; i++) { result(c, list[i % list.length], { ok: i % 6 !== 4, score: 5 + (i % 5) }); const p = K.paperNow(c); if (p?.open && p.n === c.d.clock.n) { papers++; assert.ok(p.items.length >= 1 && p.items.length <= 3); for (const it of p.items) { assert.ok(!/[{}]|undefined|null/.test(it.text + it.head), it.text); seen.push(it.id); } } }
  assert.equal(new Set(seen).size, seen.length); assert.ok(papers >= 20 && papers <= 60, `papers ${papers}`);
});

const R = await import('../js/career/rivalmem.js'), { RIVALS, RIVAL_IDS } = await import('../js/career/kaupunki/kilpailijat.js'), { TURNS } = await import('../js/career/kaupunki/vuorot.js'), { resolve } = await import('../js/career/text.js');
const battle = (res, me = 5, them = 6) => ({ ok: res === 'win', score: me, extra: { rival: undefined, res, me, them } });
const st = (c, id) => M.missionStatus(M.MISSION_BY_ID[id], c).st;
test('a rival remembers the score, asks for a rematch and gives a present after three wins', () => {
  const c = fresh({ chapter: 2 }); for (const id of ['c2-01', 'c2-02', 'c2-04', 'c1-09', 'c1-12']) c.setMs(id, { st: 'done', done: 1 });
  assert.equal(R.recordText(c, 'kiisu'), 'Ette ole vielä kohdanneet'); assert.equal(st(c, 'uu-kiisu'), 'hidden');
  result(c, 'c2-09', battle('loss')); assert.equal(R.recordText(c, 'kiisu'), 'Kiisu johtaa 1–0'); assert.ok(met({ lostTo: 'kiisu' }, c)); c.setMs('c2-09', { done: 1 });
  for (let i = 0; i < 3; i++) result(c, 'c1-02'); assert.equal(st(c, 'uu-kiisu'), 'open'); const m = resolve(M.MISSION_BY_ID['uu-kiisu'], c); assert.match(m.brief, /Viimeksi voiton vei Kiisu/); assert.equal(m.params.rival, 'kiisu'); assert.ok(m.reward.money > 20); assert.ok(m.intro.every((l) => l.length >= 2 && l[1]));
  const cans = c.d.inv.cans.length; let out = null; for (let i = 0; i < 3; i++) out = result(c, 'uu-kiisu', battle('win', 7, 5));
  assert.equal(R.recordText(c, 'kiisu'), 'Sä johdat 3–1'); assert.equal(out.pal, 'kiisu'); assert.ok(R.isPal(c, 'kiisu')); assert.equal(c.d.inv.cans.length, cans + 1); assert.ok(c.d.notes.some((n) => n.id === 'vinkki-kiisu')); assert.ok(met({ beat: { kiisu: 3 }, rivalPal: 'kiisu' }, c));
  assert.equal(result(c, 'uu-kiisu', battle('win', 7, 5)).pal, undefined); // once
});
test('losing three in a row makes them kind, giving up is not a loss', () => {
  const c = fresh({ chapter: 3 }); for (let i = 0; i < 3; i++) result(c, 'c3-04', battle('loss')); assert.equal(R.record(c, 'vorna').s, -3); c.setMs('c3-04', { done: 1 }); assert.match(resolve(M.MISSION_BY_ID['uu-vorna'], c).brief, /ystävälliseksi/);
  result(c, 'c3-04', { ok: false, unfinished: true }); assert.equal(R.record(c, 'vorna').l, 3);
  result(c, 'c3-01', { extra: { place: 1, rank: [{ who: 'utu', score: 7 }, { who: 'me', score: 6 }, { who: 'kiisu', score: 5 }] } }); assert.equal(R.record(c, 'utu').l, 1); assert.equal(R.record(c, 'kiisu').w, 1);
});
test('the weekly turn closes when painted and opens on Monday; a claimed wall comes back with a better score', () => {
  const c = fresh({ chapter: 3 }); c.addTool('suojain'); for (const id of ['c1-08', 'c2-02', 'c2-09', 'c1-09']) c.setMs(id, { st: 'done', done: 1 });
  assert.equal(st(c, 'uu-vuoro-tunneli'), 'open'); result(c, 'uu-vuoro-tunneli'); assert.equal(st(c, 'uu-vuoro-tunneli'), 'cooldown'); while (K.cityWeek(c) < 2) result(c, 'c1-02'); assert.equal(st(c, 'uu-vuoro-tunneli'), 'open');
  K.clockOf(c).claim = { spot: 'rata-tunneli', w: 'kiisu', score: 5.7, from: 7, to: 14 }; const m = resolve(M.MISSION_BY_ID['uu-vuoro-tunneli'], c); assert.equal(m.giver, 'kiisu'); assert.equal(m.params.minScore, 5.7); assert.equal(m.params.wall, 'underpass');
  const ms = M.MISSION_BY_ID['uu-vuoro-tunneli'], out = { m: { ...ms, id: ms.id, type: 'jury', turnOf: 'rata-tunneli', spot: 'rata-tunneli', params: m.params }, ok: true, res: { score: 6.2 }, use: {}, items: [], fx: [] }; c.d.clock.day++; c.emit('result', out);
  assert.ok(K.clockOf(c).claim.back); assert.equal(R.claimNow(c), null); assert.equal(R.record(c, 'kiisu').w, 1); assert.equal(st(c, 'uu-vuoro-tunneli'), 'cooldown');
});
test('rivals claim a wall now and then and new challengers turn up', () => {
  let claims = 0, weeks = 0; const met2 = new Set();
  for (let k = 0; k < 12; k++) { const c = fresh({ chapter: 4, created: 1000 + k * 77 }); for (const id of ['c1-08', 'c1-09', 'c1-12', 'c2-02', 'c2-04', 'c2-09', 'c2-14', 'c3-01', 'c3-04', 'c4-06']) c.setMs(id, { st: 'done', done: 1 }); for (let i = 0; i < 70; i++) { const w = K.cityWeek(c), before = K.clockOf(c).claim; result(c, 'c1-02'); if (K.cityWeek(c) > w) { weeks++; const n = K.clockOf(c).claim; if (n && n !== before) { claims++; assert.ok(TURNS[n.spot] && RIVALS[n.w] && n.score > 4 && n.score < 8); } } R.offers(c).forEach((id) => met2.add(id)); assert.ok(R.offers(c).length <= 2); } }
  assert.ok(claims / weeks > 0.2 && claims / weeks < 0.6, `${claims}/${weeks}`); assert.ok(met2.size >= 6, [...met2].join());
});
test('every rival has all the lines and a mission of their own', () => {
  for (const id of RIVAL_IDS) { const r = RIVALS[id]; for (const k of ['uusinta', 'revanssi', 'kiltti', 'eka', 'win', 'lose', 'kaveri', 'vuoro', 'vpois', 'vjaa']) assert.ok(r[k]?.length, `${id}.${k}`); assert.ok(r.vinkki && r.gift && r.title); assert.deepEqual(checkCond(r.when), []); for (const s of r.spots) assert.ok(A.KNOWN_SPOTS.includes(s), `${id} ${s}`); assert.ok(M.MISSION_BY_ID[`uu-${id}`]); }
});

// ---------- collections ----------
const C = await import('../js/career/collections.js'), L = await import('../js/career/kaupunki/loydot.js');
const { CAP_BY_ID } = await import('../js/data/caps.js'), { COLOR_BY_ID, PALETTE } = await import('../js/data/palette.js');
test('the lost things, cups, presents and stickers are complete', () => {
  assert.equal(L.FINDS.length, 24); assert.equal(new Set(L.FINDS.map((f) => f.id)).size, 24); for (const d of ['haarala', 'ratavarsi', 'satama', 'tehdas', 'keskusta', 'vesitorni']) { assert.equal(L.FINDS.filter((f) => f.d === d).length, 4); assert.ok(L.STICKERS[d]); }
  for (const x of [...L.FINDS, ...L.CUPS]) { assert.ok(x.name && x.text.length > 30 && x.text.length <= 150, x.id); assert.equal(x.pic.length, 3); assert.match(x.pic[1], /^#[0-9a-f]{6}$/); }
  for (const s of L.SETS) { assert.ok(s.steps.every((q, i) => !i || q.n > s.steps[i - 1].n)); for (const q of s.steps) { assert.ok(q.sticker || q.gift || q.title); if (q.sticker) assert.ok(L.STICKERS[q.sticker]); if (q.title) assert.ok(L.TITLES[q.title]); if (q.gift) assert.ok(COLOR_BY_ID[q.gift.can] || CAP_BY_ID[q.gift.cap]); } }
  assert.deepEqual(checkCond({ coll: { loydot: 3 } }), []);
});
test('finds: about one result in ten, never close together, never a long dry spell', () => {
  let finds = 0, n = 0; const gaps = [];
  for (let seed = 1; seed <= 12; seed++) { const c = fresh({ chapter: 6, created: seed * 7919 }); let last = 0; for (let i = 1; i <= 60; i++) { const id = ['c1-05', 'c2-02', 'c3-01', 'c4-05', 'c5-12', 'c6-02'][i % 6], out = result(c, id, { ok: i % 4 > 0, score: 6 }); n++; if (out.city?.some((l) => l.find && L.FIND_BY_ID[l.find])) { finds++; gaps.push(i - last); last = i; } } }
  const share = finds / n; assert.ok(share > 0.075 && share < 0.125, `share ${share.toFixed(3)}`); assert.ok(Math.min(...gaps) >= 4); assert.ok(Math.max(...gaps) <= 13);
});
test('a finished step gives one present per result, a colour family gives a can', () => {
  const c = fresh({ chapter: 6 }); let stickers = 0;
  for (const id of ['c1-05', 'c1-10', 'c2-02', 'c2-09', 'c2-06', 'c2-08']) { const out = result(c, id); stickers += (out.city || []).filter((l) => l.cls === 'set').length; assert.ok((out.city || []).filter((l) => l.cls === 'set').length <= 1); }
  assert.equal(C.collCount(c, 'seinat'), 6); assert.ok(c.d.coll.meta.stickers.includes('tiili')); assert.equal(stickers, 1);
  const cans = c.cansOf('c102').length, out = result(c, 'c1-05', { extra: { colors: ['c101', 'c102', 'c103', 'c104'] } }); assert.equal(C.collCount(c, 'varit'), 1);
  const later = out.city?.some((l) => /Väriperhe Keltainen/.test(l.text)) ? out : result(c, 'c1-05'); assert.ok(later.city.some((l) => /Väriperhe Keltainen/.test(l.text))); assert.equal(c.cansOf('c102').length, cans + 1); assert.ok(met({ coll: { varit: 1 } }, c));
  result(c, 'c1-05', { worn: ['skinny', 'nyfat', 'universal'] }); assert.equal(C.collCount(c, 'capit'), 2);
});
test('a full set gives a title, and an old save finds its walls in the collection', () => {
  const c = fresh({ chapter: 7 }); for (const p of PALETTE) C.collect(c, 'varit', p.id); const texts = []; for (let i = 0; i < 22; i++) texts.push(...(result(c, 'c1-05').city || []).map((l) => l.text)); assert.equal(C.titleNow(c), 'Värien vartija'); assert.ok(texts.some((t) => /Lisänimesi on nyt/.test(t)));
  const old = new S.Career({ v: 1, tag: 'VANHA', rep: 900, rank: 2, chapter: 3, money: 5, inv: { cans: [], caps: {}, tools: {}, pots: [], nextId: 1 }, unlocked: { districts: [], spots: [], chapters: [1] }, missions: { 'c1-05': { st: 'done', done: 1 }, 'c2-02': { st: 'done', done: 2 }, 'c1-12': { st: 'done', done: 1, fails: 2 } }, flags: {}, notes: [], stats: { done: 4, failed: 2, aborted: 0 } }, 1); S.setCurrent(old);
  assert.deepEqual(C.collItems(old, 'seinat').sort(), ['haarala-nuta', 'rata-tunneli']); result(old, 'c1-05');
});

// ---------- people ----------
const P = await import('../js/career/people.js');
test('people: words for a relationship, last words, jobs, one line when the word changes', () => {
  const c = fresh({ chapter: 3 }); assert.ok(P.isMet(c, 'raami')); assert.equal(P.relWord(c, 'halla').id, 'kylma'); assert.equal(P.relWord(c, 'raami').id, 'kunnioittaa'); assert.equal(P.relWord(c, 'mirja').text, 'Tuntee sinut');
  result(c, 'c1-05'); const g = M.MISSION_BY_ID['c1-05'].giver; assert.ok(P.isMet(c, g)); assert.ok(P.lastSaid(c, g).length > 5); assert.deepEqual(c.d.contacts[g].jobs.includes('c1-05'), true); assert.ok(C.has(c, 'ihmiset', g));
  c.addRel(g, 4); const out = result(c, 'c1-05'); assert.equal((out.city || []).filter((l) => /kunnioittaa|luottaa/.test(l.text)).length, 1); assert.equal((result(c, 'c1-05').city || []).filter((l) => /kunnioittaa|luottaa/.test(l.text)).length, 0);
  c.addRel('raami', -6); assert.ok((result(c, 'c1-05').city || []).some((l) => /kylmä/.test(l.text))); assert.equal(P.mood(c, 'raami'), -1); assert.equal(P.mood(c, 'mirja'), 0);
});
test('people: an old save knows the givers of its finished missions', () => {
  const ms = Object.fromEntries(['c1-05', 'c1-09', 'c2-06', 'c2-10'].map((id) => [id, { st: 'done', done: 1, best: 6 }])), c = new S.Career({ v: 1, tag: 'VANHA', rep: 900, rank: 2, chapter: 3, money: 5, inv: { cans: [], caps: {}, tools: {}, pots: [], nextId: 1 }, unlocked: { districts: [], spots: [], chapters: [1] }, missions: ms, flags: {}, notes: [], stats: { done: 4, failed: 0, aborted: 0 } }, 1); S.setCurrent(c);
  for (const id of Object.keys(ms)) { const g = M.MISSION_BY_ID[id].giver; assert.ok(P.isMet(c, g), g); assert.ok(c.d.contacts[g].jobs.includes(id)); }
  const out = result(c, 'c1-05'); assert.ok(!(out.city || []).some((l) => l.cls?.startsWith('rel') && /nyt/.test(l.text))); assert.ok(R.metRival(c, 'nappi'));
});

// ---------- streaks and the comeback ----------
const T = await import('../js/career/streak.js'), { setClock } = await import('../js/career/cond.js'), { GREET, BEATS } = await import('../js/career/kaupunki/kertaus.js');
const judged = (score) => ({ total: score, criteria: ['muoto', 'flow', 'tekniikka', 'vari', 'sommittelu', 'omap', 'pinta'].map((id, i) => ({ id, name: id, score: score + (i - 3) * 0.2 })) });
test('streaks: passes in a row, giving up is neutral, losing is silent, a personal best is remembered', () => {
  const c = fresh(); for (let i = 0; i < 4; i++) result(c, 'c1-05'); assert.equal(T.streakNow(c), 4); result(c, 'c1-05', { ok: false, unfinished: true, score: 0 }); assert.equal(T.streakNow(c), 4);
  const out = result(c, 'c1-05', { ok: false, score: 3 }); assert.equal(T.streakNow(c), 0); assert.equal(c.d.streak.best, 4); assert.ok(!(out.city || []).some((l) => /putk/i.test(l.text)));
  assert.deepEqual([1, 2, 3, 4, 5, 8, 12, 13, 17, 22].filter(T.isMilestone), [4, 8, 12, 17, 22]);
  let best = 0; c.on('best', () => best++); for (const s of [5, 5.5, 5.2]) result(c, 'c1-05', { score: s, verdict: judged(s) }); assert.equal(best, 0); result(c, 'c1-05', { score: 6.4, verdict: judged(6.4) }); assert.equal(best, 1); assert.ok(K.clockOf(c).last.pb); assert.equal(T.bestScore(c), 6.4); result(c, 'c1-05', { score: 6.4, verdict: judged(6.4) }); assert.equal(best, 1);
  for (let i = 0; i < 12; i++) result(c, 'c1-05'); assert.ok(c.d.coll.meta.titles.includes('sarja'));
});
test('after days away: a warm card with three lines and a next step, nothing after a short break', () => {
  const save = (days, over = {}) => ({ v: 1, tag: 'VANHA', rep: 900, rank: 2, chapter: 3, crew: 'yovuoro', money: 5, saved: Date.now() - days * 864e5, inv: { cans: [], caps: {}, tools: {}, pots: [], nextId: 1 }, unlocked: { districts: ['ratavarsi', 'satama'], spots: [], chapters: [1, 2, 3] }, missions: { 'c1-13': { st: 'done', done: 1 }, 'c2-finale': { st: 'done', done: 1 } }, flags: {}, picks: {}, notes: [], stats: { done: 14, failed: 2, aborted: 0 }, ...over });
  const load = (d) => { const c = new S.Career(d, 1); S.setCurrent(c); return c; };
  assert.equal(load(save(1)).d.streak.back, undefined); assert.equal(load(save(9, { stats: { done: 1, failed: 0, aborted: 0 } })).d.streak.back, undefined);
  const c = load(save(9)); assert.deepEqual(c.d.streak.back, { days: 9 }); const r = T.recap(c); assert.equal(r.length, 3); for (const [k, t] of r) { assert.ok(k && t.length > 10 && !/undefined|\{/.test(t), t); } assert.match(r[0][1], /Yövuoro/); assert.ok(T.nextStep(c));
  for (const days of [3, 7, 40]) { const [who, line] = T.greeting(c, days); assert.equal(who, 'raami'); assert.ok(line.length > 10); } c.addRel('raami', -8); assert.equal(T.greeting(c, 5)[0], 'sanni');
  for (const b of BEATS) assert.deepEqual(checkCond(b.when), []); assert.ok(Object.keys(GREET).length === 2); assert.equal(load({ ...save(9), saved: undefined }).d.streak.back, undefined);
});
