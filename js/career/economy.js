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
export const CAN_PRICE = { matte: 5.9, gloss: 6.9, neon: 8.9, chrome: 9.9, candy: 10.9 };
export const BULK = { n: 6, off: 0.1 }; // a six-pack is 10 % cheaper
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

// Payout: the full reward at the minimum score scales up to +40 % at a perfect 10.
// A replay of a done mission pays REPLAY of that; daily events have their own numbers.
export const REPLAY = 0.35;
export function payout(reward = {}, { score = 0, min = 0, replay = false } = {}) {
  const q = Math.max(0, Math.min(1, (score - min) / Math.max(0.5, 10 - min)));
  const k = (1 + 0.4 * q) * (replay ? REPLAY : 1);
  return { money: Math.round((reward.money || 0) * k), rep: Math.round((reward.rep || 0) * k), q };
}
// Unfinished or aborted: penalty is given in the mission, default 25 % of the reward money and 30 % of its rep.
export function penaltyOf(m) {
  const p = m.penalty || {};
  return { money: p.money ?? Math.round((m.reward?.money || 0) * 0.25), rep: p.rep ?? Math.round((m.reward?.rep || 0) * 0.3) };
}
export const fmtMoney = (v) => `${(Math.round(v * 100) / 100).toFixed(2).replace('.', ',').replace(',00', '')} €`;
export const fmtMl = (ml) => (ml >= 1000 ? `${(ml / 1000).toFixed(1).replace('.', ',')} l` : `${Math.round(ml)} ml`);
export const fmtTime = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`);
export { CAN_ML };
