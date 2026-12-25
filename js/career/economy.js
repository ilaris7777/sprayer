import { CAPS, CAP_BY_ID } from '../data/caps.js';
import { PAINTS, CAN_ML, ML_PER_SEC_AT_FLOW1 } from '../data/paints.js';
import { COLOR_BY_ID, paintTypeFor } from '../data/palette.js';

// Career economy: prices, cap wear, tools, ranks and payout math. All numbers
// live here so the shop, the hub and the builders' content read one table.
// Money is euros (whole cents avoided: prices are x.90 style floats, shown with fmtMoney).

// Price modifiers (sponsors, crew perks, sales): fn(career, { kind: 'can'|'cap'|'tool', id, line, price }) -> price
export const PRICE_MODS = [];
export function registerPriceMod(fn) { PRICE_MODS.push(fn); }
export function modPrice(career, q) { let p = q.price; for (const f of PRICE_MODS) { try { p = f(career, { ...q, price: p }) ?? p; } catch (e) { console.error(e); } } return Math.round(p * 100) / 100; }
export const CAN_PRICE = { matte: 5.9, gloss: 6.9, neon: 8.9, chrome: 9.9, candy: 10.9, halpis: 3.9 };
export const BULK = { n: 6, off: 0.1 }; // a six-pack is 10 % cheaper
// Halpis: the cheap can of the flea corner. A real paint line for the engine (less pressure, thinner cover), not enumerable
// so that the free studio's lists stay as they are. Sold in ten plain colours (see kirppis.js).
if (!PAINTS.halpis) Object.defineProperty(PAINTS, 'halpis', { value: { id: 'halpis', name: 'Halpis', finish: 0, pressure: 0.62, cover: 0.82, dotAlpha: 0.9, drip: 1.15, dryTau: 16, note: 'heikko paine ja ohut peitto, halpa hinta' } });
export const HALPIS = ['g0', 'g3', 'g7', 'c102', 'c106', 'c110', 'c126', 'c130', 'c138', 'c146'];
export function lineOf(colorId, line = 'matte') { const c = COLOR_BY_ID[colorId]; return c ? paintTypeFor(c, line) : line; }
export function canPrice(colorId, line = 'matte') { return CAN_PRICE[lineOf(colorId, line)] ?? 6.9; }
export function packPrice(colorId, line, n) { const p = canPrice(colorId, line) * n; return Math.round((n >= BULK.n ? p * (1 - BULK.off) : p) * 100) / 100; }

// Caps: price each and how much paint (ml) goes through one before it is worn out.
// The universal stock cap comes free with every can and never runs out.
export const CAP_SHOP = {
  universal: { price: 0, life: Infinity, stock: true },
  skinny: { price: 0.9, life: 1400 }, superskinny: { price: 1.2, life: 800 }, needle: { price: 1.5, life: 900 },
  pocket: { price: 1.0, life: 2200 }, soft: { price: 1.0, life: 1800 }, nyfat: { price: 1.2, life: 2200 },
  pinkfat: { price: 1.2, life: 2200 }, superfat: { price: 1.6, life: 2600 }, astrofat: { price: 2.0, life: 3000 },
  calli: { price: 2.5, life: 1800 }, saato: { price: 6.5, life: 5000 },
};
export const capPrice = (id) => CAP_SHOP[id]?.price ?? 1;
export const capLife = (id) => CAP_SHOP[id]?.life ?? 2000;

// Tools: gear is bought once (n = 1), consumables are counted.
// gate: what owning it opens (missions list it in requires.tools).
export const TOOLS = [
  { id: 'suojain', name: 'Hengityssuojain', price: 29, kind: 'gear', desc: 'Suodattimet höyryille. Pakollinen sisätiloissa ja isoissa töissä.' },
  { id: 'hanskat', name: 'Nitriilihanskat (10 paria)', price: 4.5, kind: 'pack', qty: 10, desc: 'Puhtaat kädet, varma ote. Yksi pari kuluu per työ.' },
  { id: 'teippi', name: 'Maalarinteippi', price: 3.9, kind: 'pack', qty: 1, desc: 'Suorat reunat ja rajaukset.' },
  { id: 'pahvi', name: 'Pahvilevyt (5 kpl)', price: 2.5, kind: 'pack', qty: 5, desc: 'Pahvimaskit ja revityt reunat.' },
  { id: 'leikkuri', name: 'Sapluunaveitsi ja alusta', price: 12, kind: 'gear', desc: 'Omat sapluunat leikkuupöydällä.' },
  { id: 'blackbook', name: 'Blackbook', price: 8, kind: 'gear', desc: 'Luonnoskirja. Luonnostehtävät vaativat sen.' },
  { id: 'reppu8', name: 'Isompi reppu (8 purkkia)', price: 35, kind: 'gear', desc: 'Mahtuu kahdeksan purkkia seinälle mukaan.' },
  { id: 'reppu10', name: 'Pro-kassi (10 purkkia)', price: 79, kind: 'gear', desc: 'Kymmenen purkkia ja capit omiin taskuihinsa.', needs: 'reppu8' },
  { id: 'lamporeppu', name: 'Lämpöreppu', price: 129, kind: 'gear', desc: 'Purkit pysyvät lämpiminä ja lähtevät vyöltä valmiiksi ravistettuina.', needs: 'reppu10' },
  { id: 'tikkaat', name: 'Tikkaat', price: 69, kind: 'gear', desc: 'Korkeat seinät ja vesitornin kylki.' },
  { id: 'tela', name: 'Tela ja jatkovarsi', price: 24, kind: 'gear', desc: 'Pohjamaalaus ja isot pinnat muraaleissa.' },
  { id: 'sivellin', name: 'Sivellinsarja', price: 14, kind: 'gear', desc: 'Kirjaimet ja tarkat reunat muraaleissa.' },
  { id: 'emulsio', name: 'Emulsiomaali (1 l)', price: 11, kind: 'pot', qty: 1000, desc: 'Tela- ja sivellinmaali, valitse sävy.' },
  { id: 'liuote', name: 'Suutinliuote', price: 6, kind: 'pack', qty: 5, desc: 'Avaa tukkeutuneen capin heti. Yksi annos per käyttö.' },
];
export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));
export const beltSlots = (tools) => (tools.reppu10 ? 10 : tools.reppu8 ? 8 : 6);
// paint per dip for roller and brush, from an emulsion pot (ml)
export const DIP_ML = { roller: 70, brush: 12 };

// Shop estimate: how long one full can lasts with a cap, and about how many metres of line.
// Uses the engine's own flow numbers (cap.flow x paint pressure x ML_PER_SEC_AT_FLOW1) with the
// average sustain (0.86) and a shaken can; speed is a steady 30 cm/s pass.
export function canReach(colorId, line, capId, ml = CAN_ML) {
  const cap = CAP_BY_ID[capId] || CAP_BY_ID.universal, paint = PAINTS[lineOf(colorId, line)] || PAINTS.matte;
  const rate = cap.flow * paint.pressure * 0.86 * ML_PER_SEC_AT_FLOW1; // ml/s
  const s = ml / rate;
  const widthCm = (cap.minW + cap.maxW) / 2;
  return { seconds: s, metres: s * 0.3, areaM2: (s * 30 * widthCm) / 10000 / 1.6, mlPerSec: rate };
}
export function reachTable(colorId, line, ml = CAN_ML) {
  return CAPS.filter((c) => !c.dial).map((c) => ({ capId: c.id, name: c.name, ...canReach(colorId, line, c.id, ml) }));
}

// Ranks: toy to king by reputation. Each rank also has a rank trial (a mission with trial: n), see state.js checkRank.
// The curve is made for a career of about 60 hours; saves from before it are moved over once (state.js upgrade).
export const RANKS = [
  { id: 'toy', name: 'Toy', rep: 0, line: 'Kaikki aloittavat jostain. Purkki kädessä ja paljon opittavaa.' },
  { id: 'aloittelija', name: 'Aloittelija', rep: 350, line: 'Haaralassa tunnetaan jo nimesi.' },
  { id: 'nouseva', name: 'Nouseva', rep: 1000, line: 'Seinät alkavat puhua sinusta.' },
  { id: 'writer', name: 'Writer', rep: 2200, line: 'Oikea writer. Crewit katsovat töitäsi.' },
  { id: 'kokenut', name: 'Kokenut', rep: 3700, line: 'Tilaajat soittavat sinulle suoraan.' },
  { id: 'mestari', name: 'Mestari', rep: 5200, line: 'Festivaalit kysyvät sinua pääesiintyjäksi.' },
  { id: 'king', name: 'King', rep: 6600, line: 'Kivisataman kuningas. Seinät kuuluvat sinulle.' },
];
export const OLD_REP = [0, 120, 350, 800, 1600, 2800, 4500]; // thresholds before v34
export function remapRep(rep) { // old curve to the new one, piece by piece
  for (let i = OLD_REP.length - 1; i >= 0; i--) if (rep >= OLD_REP[i]) { const a = OLD_REP[i], b = OLD_REP[i + 1], A = RANKS[i].rep, B = RANKS[i + 1]?.rep; return Math.round(b == null ? A + rep - a : A + (rep - a) * (B - A) / (b - a)); }
  return Math.max(0, Math.round(rep || 0));
}
export function rankFor(rep) { let r = 0; RANKS.forEach((x, i) => { if (rep >= x.rep) r = i; }); return r; }
// steps inside a rank: I, II, III for every rank, King goes on to V (one step per KING_STEP rep)
export const STEPS = 3, KING_STEPS = 5, KING_STEP = 1500, ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export function rankProgress(rep, rank = rankFor(rep)) {
  const cur = RANKS[rank], nx = RANKS[rank + 1] || null, over = Math.max(0, rep - cur.rep);
  if (nx) {
    const frac = Math.min(1, over / (nx.rep - cur.rep)), step = Math.min(STEPS, 1 + Math.floor(frac * STEPS));
    return { rank, cur, next: nx, frac, step, steps: STEPS, roman: ROMAN[step], name: `${cur.name} ${ROMAN[step]}`, stepFrac: frac >= 1 ? 1 : (frac * STEPS) % 1, trialDue: rep >= nx.rep };
  }
  const step = Math.min(KING_STEPS, 1 + Math.floor(over / KING_STEP));
  return { rank, cur, next: null, frac: 1, step, steps: KING_STEPS, roman: ROMAN[step], name: `${cur.name} ${ROMAN[step]}`, stepFrac: step >= KING_STEPS ? 1 : (over / KING_STEP) % 1, trialDue: false };
}

// Payout: the full reward at the minimum score scales up to +40 % at a perfect 10. Daily events have their own numbers.
// A replay of a done mission pays falling money (REPLAY_STEPS by times done) and reputation only for beating your own best:
// half of the mission's reputation times the climb. Replayed exams and sketches pay no money (the school gives the cans),
// and a replayed story scene pays nothing: there is nothing to beat in it.
export const REPLAY = 0.35, REPLAY_STEPS = [REPLAY, 0.2, 0.12];
export const replayFactor = (done = 1) => REPLAY_STEPS[Math.min(REPLAY_STEPS.length, Math.max(1, done)) - 1];
const SCHOOL = ['exam', 'mentori', 'apurina', 'harjoitus', 'luonnos'], STORY = ['tarina', 'keikka', 'valinta', 'kutsu', 'sopimus'];
const quality = (score, min) => Math.max(0, Math.min(1, ((score ?? 0) - min) / Math.max(0.5, 10 - min)));
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
export function payout(reward = {}, { score = 0, min = 0, replay = false, done = 1, best = null, type = '' } = {}) {
  const q = quality(score, min), k = 1 + 0.4 * q;
  if (!replay) return { money: Math.round((reward.money || 0) * k), rep: Math.round((reward.rep || 0) * k), q };
  if (STORY.includes(type)) return { money: 0, rep: 0, q };
  const up = best == null ? 0 : Math.round((score - best) * 10) / 10; // the climb over the old best, as the player sees it
  const rep = up > 0 ? Math.max(1, Math.round((reward.rep || 0) * 0.5 * (q - quality(best, min)))) : 0;
  const money = SCHOOL.includes(type) ? 0 : Math.round((reward.money || 0) * k * replayFactor(done));
  const why = up > 0 ? `Oma ennätys parani ${f1(up)}. Siitä tulee mainetta.`
    : best == null ? '' : up === 0 ? `Tasan oma ennätyksesi, ${f1(best)}. Mainetta tulee, kun ylität sen.` : `Oma ennätyksesi ${f1(best)} jäi voimaan. Mainetta tulee, kun ylität sen.`;
  return { money, rep: reward.rep ? rep : 0, q, up, why };
}
// what a replay offers, for the cards and the brief: [[chip kind, text], ...]
export function replayOffer(m, ms = {}) {
  const rw = m.reward || {}, k = replayFactor(ms.done), out = [];
  if (STORY.includes(m.type)) return [['replay', 'Uusinta']];
  const school = SCHOOL.includes(m.type);
  if (!school && rw.money) out.push(['money', `${Math.round(rw.money * k)}–${Math.round(rw.money * 1.4 * k)} €`]);
  if (rw.rep) out.push(['rep', 'Mainetta uudesta ennätyksestä']);
  out.push(['replay', school ? 'Uusinta ilman rahaa' : `Uusinta ${Math.round(k * 100)} %`]);
  return out;
}
// what the player can count on from a mission right now (the minimum), for the broke check and the tests
export function sureMoney(m, ms = {}) {
  const v = m.reward?.money || 0;
  return !ms.done || m.repeat || m.daily ? v : SCHOOL.includes(m.type) || STORY.includes(m.type) ? 0 : Math.round(v * replayFactor(ms.done));
}

// ---------- the pay curve ----------
// Missions made before the routes update paid 7 to 26 times their paint. This one table sets them right: the money of every
// old mission (chapter1-7.js and daily.js) is multiplied by its chapter's number, once, in memory, when talous.js loads.
// The data files keep their own numbers. New missions follow docs/ura2-sopimus.md section 8 and are never touched.
export const PAY_CURVE = { 1: 0.65, 2: 0.52, 3: 0.44, 4: 0.34, 5: 0.34, 6: 0.32, 7: 0.36 };
export const PAY_ONLY = { 'c4-08': 0, 'c5-09': 0, 'c5-finale': 0.26, 'c6-11': 0.26 }; // a deal pays with its perk; one finale and one battle were far over the rest
export const DAILY_PAY = { base: 0.8, step: 0.12 }; // dailies: 80 % of the listed price, and 12 % more for every chapter the player has gone past them
export const isOldPay = (m) => /^(c\d-(?!v)|d-)/.test(m.id) && m.id !== 'd-apu';
export function payFactor(m, chapter = 1) {
  if (!isOldPay(m)) return 1;
  if (PAY_ONLY[m.id] != null) return PAY_ONLY[m.id];
  return m.daily ? DAILY_PAY.base * (1 + DAILY_PAY.step * Math.max(0, chapter - m.chapter)) : PAY_CURVE[m.chapter] ?? 1;
}
const scaled = (v, k) => (v > 0 && k > 0 ? Math.max(1, Math.round(v * k)) : 0);
const priced = new WeakSet(); // reward objects can be shared, each is scaled once
export function applyPayCurve(list, chapterNow = () => 1) {
  let n = 0;
  for (const m of list) {
    if (m.listPay != null || !isOldPay(m) || Object.getOwnPropertyDescriptor(m, 'reward')?.get) continue;
    m.listPay = m.reward?.money || 0; n++; // the price in the data file
    for (const o of [m.reward, m.penalty, m.params?.winBonus, m.params?.champBonus]) {
      if (!o || !(o.money > 0) || priced.has(o)) continue;
      priced.add(o); const v = o.money;
      if (m.daily) Object.defineProperty(o, 'money', { enumerable: true, configurable: true, get: () => scaled(v, payFactor(m, chapterNow())) }); // grows with the player
      else o.money = scaled(v, payFactor(m));
    }
  }
  return n;
}

// Lifts and scaffolds of big walls: params.rent = { name: 'Telineet', money: 30 }, or false for none. Paid from the pay after the
// first try, never more than the wallet holds. Paid once per job: a new try and a replay use the same ones. With the hall of the
// studio the player has an own set. Old walls get theirs from this table, new big ones (ladders needed) by chapter.
export const RENTS = {
  'c4-finale': { name: 'Telineet', money: 20 }, 'c5-03': { name: 'Telineet', money: 25 }, 'c5-12': { name: 'Telineet', money: 25 }, 'c5-14': { name: 'Telineet', money: 25 },
  'c5-finale': { name: 'Saksinostin', money: 35 }, 'c6-finale': { name: 'Korinostin', money: 45 }, 'c7-08': { name: 'Telineet', money: 25 },
};
export function applyRents(list) {
  for (const m of list) {
    if (Object.getOwnPropertyDescriptor(m, 'params')?.get || m.params?.rent != null) continue;
    const big = !isOldPay(m) && !m.repeat && !m.daily && m.chapter >= 5 && (m.reward?.money || 0) >= 120 && (m.requires?.tools || []).includes('tikkaat'), rent = RENTS[m.id] || (big ? { name: 'Telineet', money: m.chapter > 5 ? 35 : 25 } : null);
    if (rent) (m.params ||= {}).rent = rent;
  }
}
// Unfinished or aborted: penalty is given in the mission, default 25 % of the reward money and 30 % of its rep. On top of the money
// comes the clean-up of the wall, which grows with it (WALL_FEE). A mission with a zero penalty stays free, and so does an empty wall.
export const WALL_FEE = { kaappi: 2, buff: 3, shutter: 3, wood: 4, blocks: 4, brick: 7, container: 7, wagon: 8, underpass: 9, ratapiha: 9, yotiili: 10, render: 12, tower: 30 };
export function penaltyOf(m) {
  const p = m.penalty || {}, pay = m.reward?.money || 0, money = p.money ?? Math.round(pay * 0.25);
  const wall = money > 0 ? WALL_FEE[m.params?.wall] || 0 : 0;
  return { money: Math.max(money, Math.min(money + wall, Math.round(pay * 0.6))), rep: p.rep ?? Math.round((m.reward?.rep || 0) * 0.3) };
}
export const fmtMoney = (v) => `${(Math.round(v * 100) / 100).toFixed(2).replace('.', ',').replace(',00', '')} €`;
export const fmtMl = (ml) => (ml >= 1000 ? `${(ml / 1000).toFixed(1).replace('.', ',')} l` : `${Math.round(ml)} ml`);
export const fmtTime = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`);
export { CAN_ML };
