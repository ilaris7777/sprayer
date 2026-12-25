// Kirppis: the flea table in the back room of Tero's bike workshop. Small wants that change with the city week (a painted job is a
// day): two shades of a small batch, one second-hand box with a surprise, and the cheap Halpis cans. Pure logic and texts, no DOM.
//   d.studio.flea = { sold: { 'week:shade': n }, got: { shade: time }, box: week of the last box, boxes: n, full: 1 }
import { COLOR_BY_ID, PALETTE } from '../data/palette.js';
import { CAP_BY_ID } from '../data/caps.js';
import { mulberry32 } from '../shared/random.js';
import { CAN_ML, HALPIS, BULK, modPrice, packPrice, TOOL_BY_ID } from './economy.js';
import { studio, weekOf } from './paja.js';

// ---------- the shades of the week ----------
// Real paints with ids of their own. They are found through COLOR_BY_ID (saves, belts, replays), but never listed in PALETTE,
// so the free studio and the shop shelves stay as they are. Matte, one price, four cans a week of each.
export const SHADES = [
  ['porot', 'Kahvinporo', 'Ruskea', '#4a3024'], ['ruoste', 'Laiturin ruoste', 'Oranssi', '#a9532b'], ['sade', 'Sateen jälkeen', 'Sininen', '#6e90a6'], ['kontti', 'Kontin kylki', 'Turkoosi', '#2f8a87'],
  ['bussi', 'Yöbussin penkki', 'Indigo', '#3d4190'], ['pulla', 'Voisilmä', 'Keltainen', '#f0cd78'], ['aamu', 'Haaralan aamu', 'Pinkki', '#f2a893'], ['tiili', 'Kutomon tiili', 'Punainen', '#96392b'],
  ['vene', 'Vadelmavene', 'Pinkki', '#cf2f68'], ['sammal', 'Muurin sammal', 'Lime', '#71892f'], ['lamppu', 'Tunnelin lamppu', 'Oranssi', '#f2ae3a'], ['kioski', 'Jäätelökioski', 'Petrooli', '#b9e0d0'],
  ['ukkonen', 'Ukkosen reuna', 'Indigo', '#4a4f68'], ['mustikka', 'Mustikkasuu', 'Violetti', '#5b3a80'], ['torni', 'Tornin kylki', 'Harmaat', '#cbc3b2'], ['kello', 'Kissankello', 'Sininen', '#7b8ede'],
].map(([k, name, family, hex], i) => ({ id: `vk-${k}`, code: `V-${String(i + 1).padStart(2, '0')}`, name, family, hex, type: 'std', weekly: true }));
for (const c of SHADES) if (!COLOR_BY_ID[c.id]) Object.defineProperty(COLOR_BY_ID, c.id, { value: c, enumerable: false });
export const SHADE = { price: 8.5, stock: 4, perWeek: 2, bonus: 25 };

const flea = (career) => (studio(career).flea ||= {});
const seedOf = (career, salt) => ((career.d.created || 1) ^ Math.imul(weekOf(career) + 1, 2654435761) ^ salt) >>> 0;
export const daysLeft = (career) => 7 - ((career.d.clock?.day || 0) % 7); // painted jobs until the table changes
// every career has its own order, and the table goes through all sixteen before it starts again
export function weekShades(career, week = weekOf(career)) {
  const R = mulberry32((career.d.created || 1) >>> 0), list = SHADES.slice();
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const k = (week * SHADE.perWeek) % list.length; return list.slice(k, k + SHADE.perWeek);
}
export const shadeLeft = (career, id) => Math.max(0, SHADE.stock - (career.d.studio?.flea?.sold?.[`${weekOf(career)}:${id}`] || 0));
export const shadePrice = (career) => modPrice(career, { kind: 'can', id: 'viikko', line: 'matte', n: 1, price: SHADE.price });
export const shadesFound = (career) => Object.keys(career.d.studio?.flea?.got || {}).length;
export function buyShade(career, id) {
  if (!weekShades(career).some((s) => s.id === id) || shadeLeft(career, id) < 1 || !career.spend(shadePrice(career), '1 purkkia, viikon sävy')) return false;
  const f = flea(career), k = `${weekOf(career)}:${id}`; f.sold = Object.fromEntries(Object.entries(f.sold || {}).filter(([x]) => x.startsWith(`${weekOf(career)}:`))); f.sold[k] = (f.sold[k] || 0) + 1;
  (f.got ||= {})[id] ||= Date.now(); career.addCan(id, 'matte', 1);
  if (!f.full && shadesFound(career) >= SHADES.length) { f.full = 1; career.addRep(SHADE.bonus, 'Bonus: sävykirja täynnä'); career.addNote({ id: 'kirppis-savyt', title: 'Sävykirja täynnä', text: 'Kuusitoista viikon sävyä, jokainen kirppispöydältä. Tero kysyi, mitä mä aion tehdä niillä. En ole vielä päättänyt.', npc: 'tero' }); }
  career.save(); return true;
}

// ---------- the cheap cans ----------
export const halpisPrice = (career, id, n = 1) => modPrice(career, { kind: 'can', id, line: 'halpis', n, price: packPrice(id, 'halpis', n) });
export function buyHalpis(career, id, n = 1) {
  if (!HALPIS.includes(id) || !career.spend(halpisPrice(career, id, n), `${n} purkkia, halpis`)) return false;
  career.addCan(id, 'halpis', n); career.save(); return true;
}
export const HALPIS_PACK = BULK.n;

// ---------- the second-hand box ----------
export const BOX = { price: 9 };
export const boxHere = (career) => flea(career).box !== weekOf(career);
const pick = (R, list) => list[Math.floor(R() * list.length)];
// what is in this week's box: decided by the career and the week, so looking twice does not change it
export function boxOf(career) {
  const R = mulberry32(seedOf(career, 0x5eca)), std = PALETTE.filter((c) => c.type === 'std'), odd = PALETTE.filter((c) => c.type !== 'std'), out = [];
  const n = 3 + (R() < 0.45 ? 1 : 0);
  for (let i = 0; i < n; i++) { const c = R() < 0.12 ? pick(R, odd) : pick(R, std); out.push({ can: c.id, line: c.type === 'std' ? (R() < 0.3 ? 'gloss' : 'matte') : c.type, ml: Math.round((90 + R() * 270) / 10) * 10 }); }
  const u = R();
  out.push(u < 0.26 ? { cap: pick(R, ['skinny', 'superskinny', 'nyfat', 'pinkfat', 'soft', 'needle']), n: 2 } : u < 0.42 ? { money: 4 + Math.floor(R() * 11) } : u < 0.56 ? { tool: 'hanskat', n: 6 }
    : u < 0.7 ? { can: weekShades(career, weekOf(career) + 1 + Math.floor(R() * 6))[0].id, line: 'matte', ml: CAN_ML } : u < 0.8 ? { pot: pick(R, std).id, ml: 500 } : u < 0.88 ? { tool: 'pahvi', n: 5 } : { find: Math.floor(R() * FINDS.length) });
  return out;
}
export const FINDS = [
  { id: 'lista', title: 'Kauppalista', text: 'Kirppislaatikon pohjalla oli kauppalista: maitoa, leipää, musta, musta, musta. Käsiala oli tuttu. En sano, kenen.' },
  { id: 'kuitti', title: 'Kuitti vuodelta 1998', text: 'Yksi purkki, yksi pulla. Kuitin taakse on piirretty nuoli, joka osoittaa kuitin ulkopuolelle.' },
  { id: 'nappi', title: 'Paidannappi', text: 'Laatikosta löytyi paidannappi. Rosti sanoo, että se on hänen. Rosti sanoo niin kaikista napeista.' },
  { id: 'kasetti', title: 'Kasetti', text: 'C-kasetti, jossa lukee "seinämusaa 2". Kenelläkään ei ole soitinta. Kaikilla on mielipide ykkösestä.' },
  { id: 'avain', title: 'Pyöränlukon avain', text: 'Avain ilman lukkoa. Tero katsoi sitä pitkään ja kävi sitten katsomassa yhtä tiettyä pyörää.' },
  { id: 'kortti', title: 'Postikortti', text: 'Kortissa on majakka ja teksti: "Täällä tuulee. Seinät on hyviä." Allekirjoitus on levinnyt.' },
];
export function buyBox(career) { // -> [{ kind, text, hex, frac }] for the reveal, or null
  if (!boxHere(career) || !career.canAfford(BOX.price)) return null;
  const items = boxOf(career), f = flea(career); career.spend(BOX.price, 'Kirppislaatikko'); f.box = weekOf(career); f.boxes = (f.boxes || 0) + 1;
  const out = items.map((it) => {
    if (it.can) { career.addCan(it.can, it.line, 1, it.ml); const c = COLOR_BY_ID[it.can]; return { kind: 'can', text: c.name, note: it.ml >= CAN_ML - 1 ? 'täysi' : `${it.ml} ml`, hex: c.hex, frac: it.ml / CAN_ML, rare: !!c.weekly || c.type !== 'std' }; }
    if (it.cap) { career.addCap(it.cap, it.n); return { kind: 'cap', text: `${it.n} × ${CAP_BY_ID[it.cap]?.name || it.cap}`, note: 'capeja' }; }
    if (it.tool) { career.addTool(it.tool, it.n); return { kind: 'tool', text: (TOOL_BY_ID[it.tool]?.name || it.tool).replace(/ \(.*\)$/, ''), note: `${it.n} kpl` }; }
    if (it.pot) { career.addPot(it.pot, it.ml); const c = COLOR_BY_ID[it.pot]; return { kind: 'pot', text: `Emulsio ${c.name.toLowerCase()}`, note: `${it.ml} ml`, hex: c.hex }; }
    if (it.money) { career.addMoney(it.money, 'Bonus: kolikoita kirppislaatikossa'); return { kind: 'money', text: `${it.money} €`, note: 'kolikoita purkin pohjalla' }; }
    const x = FINDS[it.find], fresh = career.addNote({ id: `kirppis-${x.id}`, title: x.title, text: x.text, npc: 'tero' }); if (!fresh) { career.addMoney(5, 'Bonus: löytöpalkkio'); return { kind: 'money', text: '5 €', note: 'löytöpalkkio' }; }
    return { kind: 'find', text: x.title, note: 'muistikirjaan', rare: true };
  });
  career.save(); return out;
}
export const TERO = { // one line for the table, by how the week looks
  open: ['Mä en tiedä, mitä laatikossa on. Mä tiedän, mitä se maksaa.', 'Laatikko on siivouspäivästä. Siis jonkun toisen siivouspäivästä.', 'Kolisee oikein. Se on hyvä merkki tai sitten se on ruuvi.', 'Mä avasin sen kerran ja suljin sen. Osta sinä.'],
  gone: ['Seuraava laatikko tulee, kun joku muu siivoaa.', 'Pöytä on tyhjä. Tulin itsekin katsomaan.', 'Tänään on enää rullaovi, ja se on sun maalaama.'],
};
export const teroSays = (career) => { const l = boxHere(career) ? TERO.open : TERO.gone; return l[weekOf(career) % l.length]; };
