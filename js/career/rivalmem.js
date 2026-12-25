// Rivals with a memory. Every battle, jam and tournament leaves a mark: career.d.rivals[writerId] =
//   { w, l (the player's wins and losses), d (draws), s: wins in a row (+) or losses in a row (-), last: 'w'|'l', weak: criterion id, mood: -2..2,
//     due: result count when a new meeting is offered, spot, pal: result count when they became a friend, at }
// uu-<writer>  a rematch or a first challenge, on the board when it is due (at most two at a time), kept until it is painted
// uu-vuoro-*   the player's weekly turn on a wall that Monday washes; now and then a rival holds it and a better score takes it back
// Nobody paints over anyone: a turn is the city's list. Conditions: { beat: 'kiisu' | { kiisu: 3 } }, { lostTo: { halla: 1 } }, { rivalPal: 'utu' }.
// Helpers: record, recordText, isPal, offers, claimNow, turnOpen.
import { registerMissions, registerStatus } from './missions.js';
import { onCareer, getCareer } from './state.js';
import { NPCS, registerNpc, SPOT_BY_ID, DISTRICT_BY_ID } from './world.js';
import { met, registerCond } from './cond.js';
import { giveItem } from './effects.js';
import { WRITER_BY_ID } from '../rivals/writers.js';
import { CRITERIA } from '../judging/jury.js';
import { matchFor } from './types/match.js';
import { el, portrait, lineEl, onBrief, onResultView } from './ui.js';
import { clockOf } from './clock.js';
import { ROTATING } from './kaupunki/kalenteri.js';
import { RIVALS, RIVAL_IDS, WRITER_COLORS } from './kaupunki/kilpailijat.js';
import { TURNS, WISHES, TURN_PAY, CLAIM_BAR, BATTLE_PAY, WEAK } from './kaupunki/vuorot.js';
import { say, learnCriteria, luck, pickBy, at, pts, dayOf, weekAt, jobDay, nextMonday, whereOf, districtOf, districtOpen, nameOf, genOf, cap1, doneList } from './kaupunki/apu.js';

for (const id of RIVAL_IDS) if (!NPCS[id]) registerNpc({ id, name: WRITER_BY_ID[id].name, role: 'Kilpailija', color: WRITER_COLORS[id] || '#8d8f93', writer: id, bio: WRITER_BY_ID[id].bio });

// ---------- the record ----------
const NONE = { w: 0, l: 0, d: 0, s: 0, last: null, weak: null, mood: 0 };
export const record = (career, id) => ({ ...NONE, ...(career?.d.rivals?.[id] || {}) });
export const metRival = (career, id) => { const r = record(career, id); return r.w + r.l + r.d > 0; };
export const isPal = (career, id) => !!career?.d.rivals?.[id]?.pal;
export function recordText(career, id) {
  const r = record(career, id); if (!metRival(career, id)) return 'Ette ole vielä kohdanneet';
  return r.w === r.l ? `Tasan ${r.w}–${r.l}` : r.w > r.l ? `Sä johdat ${r.w}–${r.l}` : `${nameOf(id)} johtaa ${r.l}–${r.w}`;
}
const atLeast = (v, get) => (typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).every(([id, n]) => get(id) >= n) : [v].flat().every((id) => get(id) >= 1));
registerCond('beat', (v, c) => atLeast(v, (id) => record(c, id).w), (v) => `Voita ensin ${genOf(typeof v === 'string' ? v : Object.keys(v)[0])}`);
registerCond('lostTo', (v, c) => atLeast(v, (id) => record(c, id).l));
registerCond('rivalPal', (v, c) => [v].flat().every((id) => isPal(c, id)));

// how a rival feels about the player: 2 friend, 1 warm, 0 even, -1 stung, -2 cold
const moodOf = (r, rel) => (r.pal ? 2 : Math.max(-2, Math.min(2, Math.round(rel / 3) + (r.s <= -3 ? 1 : r.last === 'w' ? -1 : 0))));
// who the player met in this result: [{ id, res: 'w'|'l'|'d', jam }]. An unfinished job is not a loss.
export function meetings(career, out) {
  const m = out.m, p = m.params || {}, x = out.res?.extra || {}; if (out.res?.unfinished) return [];
  const res = (r) => (r === 'win' ? 'w' : r === 'loss' ? 'l' : r === 'draw' ? 'd' : out.ok ? 'w' : 'l');
  if (['battle', 'paiva', 'tyyli'].includes(m.type)) { const id = x.rival || p.rival || (m.type === 'battle' ? null : matchFor(m, m.type === 'tyyli' ? 'style' : 'daily', career).writer.id); return WRITER_BY_ID[id] ? [{ id, res: x.dq ? 'l' : res(x.res) }] : []; }
  if (m.type === 'jam' && x.rank) { const me = x.rank.findIndex((e) => e.who === 'me'); return x.rank.map((e, i) => ({ id: e.who, res: i > me ? 'w' : 'l', jam: true })).filter((e) => WRITER_BY_ID[e.id]); }
  if (m.type === 'turnaus' && p.field?.length) return [{ id: p.field[0], res: (x.reached ?? (out.ok ? 1 : 0)) >= 1 ? 'w' : 'l', jam: true }];
  if (p.claimed && out.ok) return [{ id: p.claimed, res: 'w', jam: true }];
  return [];
}
const roomsFor = (career, id) => (RIVALS[id]?.spots || []).filter((s) => SPOT_BY_ID[s] && districtOpen(career, districtOf(s)));
const canMeet = (career, id) => { const R = RIVALS[id]; return !!R && R.ch <= career.d.chapter && met(R.when, career) && roomsFor(career, id).length > 0; };
function book(career, id, jobs) { const n = clockOf(career).n, r = (career.d.rivals[id] ||= { w: 0, l: 0, last: null, weak: null, mood: 0 }); r.due = n + jobs; r.spot = pickBy(roomsFor(career, id), luck(career, `paikka-${id}`, n)) || RIVALS[id].spots[0]; return r; }

function onResult(career, out) {
  const k = clockOf(career), n = k.n, list = meetings(career, out), weak = learnCriteria(career, out), own = out.m.rivalOf, spot = out.m.turnOf;
  if (own && !out.res?.unfinished) delete career.d.rivals[own]?.due; // this meeting is painted
  if (spot && out.ok) { (k.turns ||= {})[spot] = weekAt(jobDay(career, out)); const by = out.m.params?.claimed; if (by) { k.claimEnd = { how: 'won', w: by, spot }; if (k.claim?.spot === spot) k.claim.back = true; } }
  for (const e of list) {
    const r = (career.d.rivals[e.id] ||= { w: 0, l: 0, last: null, weak: null, mood: 0 });
    if (e.res === 'd') r.d = (r.d || 0) + 1; else { r[e.res]++; r.last = e.res; r.s = e.res === 'w' ? Math.max(0, r.s || 0) + 1 : Math.min(0, r.s || 0) - 1; }
    r.at = n; r.weak = weak || r.weak; r.mood = moodOf(r, career.rel(e.id));
    if (!e.jam && RIVALS[e.id]) { // a loss is answered soon, a win now and then
      const go = luck(career, `uusinta-${e.id}`, n), wait = Math.floor(luck(career, `väli-${e.id}`, n) * 3);
      if (e.res !== 'w') book(career, e.id, 2 + Math.min(1, wait)); else if (go < (r.pal ? 0.25 : 0.55)) book(career, e.id, (r.pal ? 8 : 4) + wait);
    }
    if (r.s >= 3 && !r.pal && RIVALS[e.id]) befriend(career, out, e.id, r);
  }
  const main = list.find((e) => !e.jam) || (list.length && list.reduce((a, b) => (record(career, b.id).at === n && Math.abs(record(career, b.id).s) > Math.abs(record(career, a.id).s) ? b : a)));
  if (main) k.riv = main.id;
  const one = list.length === 1 && !list[0].jam ? list[0].id : null;
  if (one && !out.pal) { const r = record(career, one); if (r.w + r.l > 1) say(out, { p: 4, cls: 'rival', text: r.s <= -3 ? `${nameOf(one)} on voittanut ${r.l} kertaa. Uusinta on jo listalla.` : `${recordText(career, one)}.` }); }
}
// three wins in a row: the rival gives a can or a cap and a real tip for the notebook, once
function befriend(career, out, id, r) {
  const R = RIVALS[id], name = nameOf(id); r.pal = clockOf(career).n; r.mood = 2;
  const text = giveItem(career, R.gift.can || R.gift.cap ? { ...R.gift } : R.gift); if (text) out.items.push(text);
  career.addNote({ id: `vinkki-${id}`, title: `${cap1(genOf(id))} vinkki`, text: R.vinkki, npc: id });
  if (career.rel(id) < 3) career.addRel(id, 1);
  out.pal = id; career.emit('pal', { id, name });
}
export function onMonday(career, { day, week }) {
  const k = clockOf(career), c = k.claim, ch = career.d.chapter;
  if (c) { if (!c.back) k.claimEnd = { how: 'kept', w: c.w, spot: c.spot }; k.claim = null; }
  // a new challenger now and then, so that every writer turns up some day
  if (offers(career).length < 2 && luck(career, 'haastaja', week) < 0.6) { const fresh = RIVAL_IDS.filter((id) => canMeet(career, id) && !metRival(career, id) && career.d.rivals[id]?.due == null); if (fresh.length) book(career, pickBy(fresh, luck(career, 'kuka', week)), 0); }
  if (week < 3 || ch < 2 || luck(career, 'varaus', week) > 0.45) return;
  const spots = Object.keys(TURNS).filter((s) => turnKnown(career, s)), who = RIVAL_IDS.filter((id) => canMeet(career, id) && !isPal(career, id) && id !== k.lastClaim); if (!spots.length || !who.length) return;
  const known = who.filter((id) => metRival(career, id)), w = pickBy(known.length && luck(career, 'tuttu', week) < 0.75 ? known : who, luck(career, 'varaaja', week));
  k.lastClaim = w; k.claim = { spot: pickBy(spots, luck(career, 'seinä', week)), w, score: Math.round((at(CLAIM_BAR, ch) + luck(career, 'pisteet', week) * 0.5) * 10) / 10, from: day, to: nextMonday(day) };
}
function backfill(career) { // an old save: the battles painted before the rivals had a memory
  const k = clockOf(career), R = (career.d.rivals ||= {}); if (k.riv0) return; k.riv0 = 1;
  for (const m of doneList(career)) { const id = m.type === 'battle' && !m.rivalOf ? m.params?.rival : null, ms = career.ms(m.id); if (id && WRITER_BY_ID[id] && !R[id]) R[id] = { w: 1, l: Math.min(3, ms.fails || 0), s: 1, last: 'w', weak: null, mood: 0, at: 0 }; }
}
onCareer((career) => { backfill(career); career.on('monday', (x) => onMonday(career, x)); career.on('result', (out) => onResult(career, out)); });

// ---------- rematches on the board ----------
export function offers(career) { // the due meetings, oldest first, two at most
  const n = clockOf(career).n; return Object.entries(career.d.rivals || {}).filter(([id, r]) => r.due != null && r.due <= n && canMeet(career, id)).sort((a, b) => a[1].due - b[1].due).slice(0, 2).map(([id]) => id);
}
const MIN = ['nolla', 'yksi', 'kaksi', 'kolme', 'neljä', 'viisi', 'kuusi', 'seitsemän', 'kahdeksan', 'yhdeksän', 'kymmenen', 'yksitoista', 'kaksitoista', 'kolmetoista', 'neljätoista', 'viisitoista'];
const say1 = (id, lines) => (lines || []).map((l) => (Array.isArray(l) ? l : [id, l])); // plain strings are said by the rival
function rematch(id) {
  const R = RIVALS[id], name = nameOf(id), rec = () => record(getCareer(), id), ch = () => Math.max(R.ch, getCareer()?.d.chapter || 1), spot = () => rec().spot || R.spots[0];
  const mode = () => { const c = getCareer(), r = rec(); return !metRival(c, id) ? 'eka' : r.s <= -3 ? 'kiltti' : r.last === 'l' ? 'uusinta' : 'revanssi'; };
  return {
    id: `uu-${id}`, rivalOf: id, chapter: R.ch, type: 'battle', lane: 'toisto', repeat: true, optional: true, title: R.title, giver: id, estimateCans: [1, 2],
    get spot() { return spot(); }, get district() { return districtOf(spot()); },
    get brief() {
      const where = whereOf(spot()), t = `${cap1(MIN[R.min])} minuuttia, puolikas seinää kummallekin.`;
      if (isPal(getCareer(), id)) return `${name} ei enää haasta. Hän vain ilmestyy paikalle purkit mukana. ${t}`;
      return { eka: `${name} haluaa nähdä, mistä muut puhuvat. Battle maalataan ${where}. ${t}`, uusinta: `Viimeksi voiton vei ${name}. Uusinta maalataan ${where}. ${t}`, revanssi: `Viimeksi voitit sinä, ja ${name} on miettinyt sitä siitä lähtien. Revanssi maalataan ${where}. ${t}`,
        kiltti: `${name} on voittanut monta kertaa peräkkäin ja muuttunut ystävälliseksi. Sille täytyy tehdä jotain. ${t}` }[mode()];
    },
    get intro() { return say1(id, R[mode()] || R.eka); }, get win() { return isPal(getCareer(), id) && rec().pal === clockOf(getCareer()).n ? [] : say1(id, R.win); }, get lose() { return say1(id, R.lose); },
    get params() { return { rival: id, limitMin: R.min, mustWin: true, wall: SPOT_BY_ID[spot()]?.wall || 'buff' }; },
    get reward() { return { money: at(BATTLE_PAY.money, ch()), rep: at(BATTLE_PAY.rep, ch()) }; }, penalty: { money: 0, rep: 2 },
  };
}
// ---------- the weekly turn ----------
const turnKnown = (career, spot) => districtOpen(career, districtOf(spot)) && met(ROTATING[spot].free, career);
export const claimNow = (career, spot = null) => { const c = career?.d.clock?.claim; return c && !c.back && (!spot || c.spot === spot) ? c : null; };
export const turnOpen = (career, spot) => turnKnown(career, spot) && clockOf(career).turns?.[spot] !== weekAt(dayOf(career));
function turn(spot) {
  const T = TURNS[spot], ch = () => Math.max(T.ch, getCareer()?.d.chapter || 1), week = () => weekAt(dayOf(getCareer())), held = () => claimNow(getCareer(), spot), nth = (list, salt = 0) => list[(week() + salt) % list.length];
  const pay = (k) => ({ money: Math.round(at(TURN_PAY.money, ch()) * k), rep: Math.round(at(TURN_PAY.rep, ch()) * k) });
  return {
    id: T.id, turnOf: spot, chapter: T.ch, type: 'jury', lane: 'toisto', repeat: true, optional: true, title: `Vapaa vuoro: ${T.name}`, giver: T.giver, district: districtOf(spot), spot, brief: T.brief, estimateCans: [1, 3], requires: T.tools ? { tools: T.tools } : {},
    get intro() { return [[T.giver, nth(T.intro)]]; }, get win() { return [[T.giver, nth(T.win)]]; }, get lose() { return [[T.giver, nth(T.lose)]]; },
    get params() { return { wall: SPOT_BY_ID[spot].wall, minScore: at(TURN_PAY.bar, ch()), theme: `Vapaa aihe. Viikon toive: ${nth(WISHES, spot.length)}` }; },
    constraints: { timeMin: T.time }, get reward() { return pay(held() ? 1.5 : 1); }, penalty: { money: 0, rep: 1 },
    get variants() {
      const c = held(); if (!c) return []; const R = RIVALS[c.w], name = nameOf(c.w);
      return [{ when: null, title: `Vuoro takaisin: ${T.name}`, giver: c.w, brief: `${name} varasi viikon vuoron ${whereOf(spot)}. Ruutu vieressä on vapaa, ja lista on reilu: parempi työ saa vuoron. ${cap1(genOf(c.w))} pisteet ovat ${pts(c.score)}.`,
        intro: say1(c.w, R.vuoro), win: say1(c.w, R.vpois), lose: say1(c.w, R.vjaa), params: { claimed: c.w, minScore: c.score, theme: `Maalaa parempi kuin ${name}: ${pts(c.score)} pistettä tai enemmän` } }];
    },
  };
}
registerMissions([...RIVAL_IDS.map(rematch), ...Object.keys(TURNS).map(turn)]);
registerStatus((m, career) => {
  if (m.rivalOf) return offers(career).includes(m.rivalOf) ? { st: 'open' } : { st: 'hidden', why: 'ei haastetta' };
  if (!m.turnOf) return null;
  if (!turnKnown(career, m.turnOf)) return { st: 'hidden', why: '' };
  if (!claimNow(career, m.turnOf) && !turnOpen(career, m.turnOf)) return { st: 'cooldown', why: 'Vuoro vapautuu maanantaina' };
  const missing = (m.requires?.tools || []).filter((t) => !career.hasTool(t)); return missing.length ? { st: 'needs', why: 'Tarvitset välineen', tools: missing } : { st: 'open' };
});

// ---------- on the brief and the result ----------
const critName = (id) => CRITERIA.find((c) => c.id === id)?.name || '';
function recordBox(career, id, m) {
  const r = record(career, id), known = metRival(career, id), box = el('div', `urk-vs${r.w > r.l ? ' up' : r.l > r.w ? ' down' : ''}`), tx = el('div');
  box.append(portrait(id, 44), tx); tx.append(el('b', '', recordText(career, id)));
  if (known) { const dots = el('span', 'urk-dots'); for (let i = 0; i < Math.min(9, r.w); i++) dots.append(el('i', 'w')); for (let i = 0; i < Math.min(9, r.l); i++) dots.append(el('i', 'l')); tx.append(dots); }
  if (r.pal) tx.append(el('p', '', `${nameOf(id)} on nykyään sun puolella, myös silloin kun häviää.`));
  else if (known && r.weak && WEAK[r.weak]) tx.append(el('p', '', `”${pickBy(WEAK[r.weak], luck(career, `heikko-${m.id}`))}”`), el('small', '', `Huomannut töissäsi: ${critName(r.weak).toLowerCase()}`));
  return box;
}
onBrief(({ m, career, right }) => {
  const p = m.params || {}; let ids = [];
  if (['battle', 'paiva', 'tyyli'].includes(m.type)) { try { ids = [p.rival || matchFor(m, m.type === 'tyyli' ? 'style' : 'daily', career).writer.id]; } catch { ids = []; } } else if (p.claimed) ids = [p.claimed]; else if (m.type === 'jam') ids = p.writers || []; else if (m.type === 'turnaus') ids = (p.field || []).slice(0, 7);
  ids = ids.filter((id) => WRITER_BY_ID[id]); if (!ids.length) return;
  if (ids.length === 1) { right.append(el('h4', '', 'Keskinäiset'), recordBox(career, ids[0], m)); return; }
  const known = ids.filter((id) => metRival(career, id)); if (!known.length) return;
  const row = el('div', 'urk-vsrow'); for (const id of known) { const r = record(career, id), c = el('span', `urk-vschip${r.w > r.l ? ' up' : r.l > r.w ? ' down' : ''}`); c.append(portrait(id, 22), el('span', '', `${nameOf(id)} ${r.w}–${r.l}`)); c.title = recordText(career, id); row.append(c); }
  right.append(el('h4', '', 'Keskinäiset, sinä ensin'), row);
});
onResultView(({ out, left }) => {
  if (!out.pal) return; const R = RIVALS[out.pal], box = el('div', 'urk-pal'), tip = el('p', 'urk-tip', R.vinkki);
  box.append(el('small', '', 'Kolmas voitto peräkkäin')); for (const l of say1(out.pal, R.kaveri)) box.append(lineEl(l)); box.append(tip, el('small', 'muted', 'Vinkki on tallessa muistikirjassa.')); left.append(box);
});

// ---------- a flag on the map where somebody holds the wall ----------
export function init(app, hub) {
  const map = hub.map, cv = hub.root.querySelector('.ura-map'), draw = map.draw; if (!cv) return;
  map.draw = (now) => { draw(now); try { flags(cv.getContext('2d'), map.toPx, now); } catch (e) { console.error('vuorot', e); } };
}
function flags(g, toPx, now = 0) {
  const career = getCareer(), c = career?.d.clock?.claim; if (!c) return;
  const s = SPOT_BY_ID[c.spot], d = s && DISTRICT_BY_ID[s.district]; if (!d) return;
  const [x, y] = toPx(d.x + s.dx, d.y + s.dy), text = c.back ? career.tag : nameOf(c.w), col = c.back ? '#ff2d95' : NPCS[c.w]?.color || '#8d8f93', still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, sway = still ? 0 : Math.sin((now || 0) / 520) * 1.6;
  g.save(); g.translate(x + 10, y + 2); g.lineCap = 'round'; g.strokeStyle = '#2b2520'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.stroke();
  g.font = '700 13px "Barlow Condensed", sans-serif'; const w = Math.max(34, g.measureText(text).width + 14);
  g.beginPath(); g.moveTo(1, -40); g.quadraticCurveTo(w * 0.5, -43 + sway, w, -39 + sway); g.lineTo(w - 5, -30.5 + sway); g.lineTo(w, -22 + sway); g.quadraticCurveTo(w * 0.5, -26 + sway, 1, -23); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 1.4; g.stroke();
  g.fillStyle = dark(col) ? '#fff' : '#2b2520'; g.textAlign = 'left'; g.fillText(text, 6, -26.5 + sway * 0.5); g.restore();
}
const dark = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 130; };
