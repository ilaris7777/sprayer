// Ranks as seven stages of a life: the theme of each rank, one reward per step, the rights of each rank. Pure data and logic,
// no DOM (tests/ranks.test.mjs reads it in Node); the hooks and the views are in ranks.js. See docs/ura2-sopimus.md, sections 7 and 8.
// State: career.d.steps holds the reached steps ('3.2': time, state.js). This file keeps its own part in career.d.steps.arvo:
//   { got: { '3.2': time }, used: { cap, aika, vieras, vakio, lahja, nimikko, hylly }, debt: euros, adv: { missionId: euros } }
import { onCareer } from './state.js';
import { RANKS, STEPS, KING_STEPS, ROMAN, canPrice, registerPriceMod } from './economy.js';
import { applyEffects } from './effects.js';
import { registerCond } from './cond.js';
import { PALETTE } from '../data/palette.js';

// ---------- the seven stages ----------
export const STAGES = [
  { theme: 'Kukaan ei tiedä nimeäsi', mood: 'Löytölaatikon purkkeja, väärin kirjoitettuja nimiä ja yksi seinä, jonka vuorolistassa lukee joku uusi.', expect: 'Kukaan ei odota sulta mitään. Se on paras aika harjoitella.' },
  { theme: 'Joku tervehtii', mood: 'Irja kioskilla muistaa sut eilisestä. Joku toinenkin on katsonut sun kirjaimia, vähän liian tarkkaan.', expect: 'Sulta odotetaan, että maksat tilisi ja sanot moi takaisin.' },
  { theme: 'Sinut kutsutaan', mood: 'Vaihtareita, nimiä pipossa ja oppilas päiväksi. Osa kutsuista on osoitettu Toivolle.', expect: 'Kutsuun vastataan. Myöhästyminen huomataan, mukin unohtaminen vielä enemmän.' },
  { theme: 'Nimi painaa', mood: 'Joku maalaa sun kädellä, lehti kirjoittaa nimen väärin ja paras jää seinälle.', expect: 'Nimi luetaan ennen kuin työ katsotaan. Kumpikaan ei saa pettää.' },
  { theme: 'Sinulta kysytään', mood: 'Kolmas tuoli on sun. Kahdeksasluokkalaiset, sijoittajat ja kuumeinen Raami haluavat kaikki tietää, mitä nyt tehdään.', expect: 'Sulta kysytään neuvoa myös silloin, kun sulla ei ole sitä.' },
  { theme: 'Sinua verrataan', mood: 'Kahden mestarin väliin, oppilaan viereen ja sitä vanhaa valokuvaa vastaan.', expect: 'Jokaista seinää verrataan edelliseen. Edellinen muistetaan aina parempana kuin se oli.' },
  { theme: 'Mitä sillä tekee', mood: 'Viisi tavallista tiistaita. Seinän voi pitää, sen voi antaa pois ja siihen voi jonottaa.', expect: 'Kaikki katsovat. Siksi kannattaa tehdä hyvää silloinkin, kun kukaan ei katso.' },
];

// ---------- one small, real thing per step ----------
// line: [npc, text] who gives it, fx: effects.js, tarra: the sticker on the rank page, opens: what is new, in the player's words
const S = (line, tarra, fx, opens = '') => ({ line, tarra, fx, opens });
export const STEP_REWARDS = {
  '0.1': S(['raami', 'Toy ei ole haukkumasana. Se on lähtöviiva.'], { t: 'JOKU UUSI', c: '#d8d4c8' }, { items: [{ cap: 'soft' }] }, 'Päivän cap Raamin laatikosta'),
  '0.2': S(['nappi', 'Ai sä oot vieläkin täällä? Hyvä. Siis ihan sama mulle.'], { t: 'VASEN HANSKA', c: '#ff8a1e' }, { items: [{ tool: 'hanskat', n: 3, label: '3 paria hanskoja (enimmäkseen vasempia)' }] }),
  '0.3': S(['sanni', 'Tämä jäi nuorisotalon kaappiin viime kesältä. Ravista pitkään.'], { t: 'VIIME KESÄ', c: '#ff6b6b' }, { items: [{ can: 'c110', ml: 260, label: 'Vajaa purkki: Punainen perus' }] }),
  '1.1': S(['raami', 'Nyt sulla on tili Purkkipisteellä. Se on luottamusta, jota voi mitata euroissa.'], { t: 'MOI', c: '#ffc06b' }, { items: [{ cap: 'skinny', n: 2 }] }, 'Tili Purkkipisteellä'),
  '1.2': S(['tero', 'Pyörälaatikoiden kylkiä. Sanni sanoi, että te maalarit tarvitsette näitä johonkin. En kysynyt.'], { t: 'PAHVIA', c: '#c9a26a' }, { items: [{ tool: 'pahvi', n: 5, label: '5 pahvilevyä' }, { tool: 'teippi', n: 1 }] }),
  '1.3': S(['utu', 'Hopeaa. Yksi. Älä tuhlaa sitä taustaan.'], { t: 'HOPEAA', c: '#c9ccd2' }, { items: [{ can: 'm0', line: 'chrome' }] }),
  '2.1': S(['jonna', 'Kellohallin avain. Aamulla se palaa samaan koukkuun. Jos koukku on varattu, soita mulle.'], { t: 'YÖAVAIN', c: '#7fd1ff' }, {}, 'Yövuoro kellohallilla: oma seinä ilman teemaa'),
  '2.2': S(['kiisu', 'Nää on mun varacapit! Tai siis nyt sun! Yhtä on purtu, älä kysy!'], { t: 'PURTU CAP', c: '#ff2d95' }, { items: [{ cap: 'superfat' }, { cap: 'astrofat' }] }),
  '2.3': S(['raami', 'Takahyllylle ei päästetä kaikkia. Siellä on vajaat purkit ja parhaat juorut.'], { t: 'TAKAHYLLY', c: '#9be564' }, {}, 'Takahylly kaupassa: vajaat purkit puoleen hintaan'),
  '3.1': S(['raami', 'Writerillä on oma sävy. Valitse se itse, ennen kuin joku valitsee sen sulle.'], { t: 'OMA SÄVY', c: '#ff5fae' }, { items: [{ cap: 'calli' }] }, 'Nimikkosävy, kylkitasku ja jamipaikan valinta'),
  '3.2': S(['', 'Kirjekuori ilman lähettäjää. Kaksi ohutta capia ja kylmänsininen tarra. Käsiala nojaa vasemmalle.'], { t: 'EI LÄHETTÄJÄÄ', c: '#9cc7e6' }, { items: [{ cap: 'needle' }, { cap: 'superskinny' }] }),
  '3.3': S(['aho', 'Pihan seinälle on taas jono. Laitoin sinun nimesi puolustajien listaan.'], { t: 'PARAS JÄÄ', c: '#e2513b' }, {}, 'Puolustusvuoro Kutomon pihassa'),
  '4.1': S(['jonna', 'Sä saat nyt itse valita, ketä vastaan maalaat. Valitse joku, jolle on mukava hävitä.'], { t: 'KOLMAS TUOLI', c: '#b98a5e' }, { items: [{ tool: 'liuote', n: 5 }] }, 'Vastustajan valinta ja käsiraha tilauksista'),
  '4.2': S(['ruusu', 'Laskin väärin. Jäi kaksi kultaa yli. Mä en ikinä laske väärin, joten ota ne äläkä kysy.'], { t: 'LASKIN VÄÄRIN', c: '#f5c518' }, { items: [{ can: 'm1', line: 'chrome', n: 2 }] }),
  '4.3': S(['raami', 'Torstai-illat on sun. Mä istun takana, juon kahvia enkä sano mitään. Melkein mitään.'], { t: 'ILTAKOULU', c: '#e2d09e' }, {}, 'Iltakoulu pajalla: ohjaat tulokkaita'),
  '5.1': S(['raami', 'Nyt sä saat nostaa omaa rimaasi. Kukaan muu ei enää uskalla.'], { t: 'OMA RIMA', c: '#9b7fff' }, { items: [{ tool: 'hanskat', n: 10 }] }, 'Korotettu rima ja vierastuomari'),
  '5.2': S(['vorna', 'Säädettävä cap. Viisi asentoa. Mä käytän niistä yhtä.'], { t: 'VIISI ASENTOA', c: '#8d8f93' }, { items: [{ cap: 'saato' }] }),
  '5.3': S(['tilda', 'Takahyllyllä on nyt jälkiruokaosasto. Neonia, kromia, candya. Älä syö kaikkea kerralla.'], { t: 'JÄLKIRUOKA', c: '#ff5fae' }, {}, 'Takahyllylle neon, kromi ja candy'),
  '6.1': S(['tahka', 'Ensimmäinen päivä on hiljainen. Kukaan ei uskalla soittaa. Nauti siitä.'], { t: 'KING', c: '#f5c518' }, { items: [{ can: 'm1', line: 'chrome' }] }, 'Vakioseinä ja vuoron antaminen pois'),
  '6.2': S(['kerttu', 'Mäen portin avain, kopio. Jos kaupungista loppuu vesi, mä tiedän keneltä kysyä.'], { t: 'PORTIN AVAIN', c: '#7fb7a0' }, { items: [{ can: 'c126', n: 3 }] }),
  '6.3': S(['pilkku', 'Mä piirsin sut! Pää on noin pieni, koska mä aloitin kruunusta!'], { t: 'PIENI PÄÄ', c: '#ffb86b' }, { note: { id: 'arvo-piirustus', title: 'Pilkun piirustus', text: 'Kruunu täyttää koko sivun. Sen alla on pieni pää, ja päällä on sun ilme.', npc: 'pilkku' }, items: [{ cap: 'pinkfat', n: 2 }] }),
  '6.4': S(['raami', 'Pajalla on nyt kuppi, jossa lukee sun nimi. Se on vähän beige.'], { t: 'OMA KUPPI', c: '#d9c3a0' }, {}, 'Raamin laatikosta kaksi capia päivässä'),
  '6.5': S(['sanni', 'Listaan tuli tänään joku uusi. Mä ajattelin, että sä haluat tietää.'], { t: 'JOKU UUSI', c: '#ffe14d' }, { items: [{ can: 'g0', n: 2 }, { can: 'g7' }, { can: 'c102' }, { can: 'c126' }], note: { id: 'arvo-aloituspaketti', title: 'Aloituspaketti', text: 'Kaksi mustaa, valkoinen, keltainen ja sininen. Samat viisi purkkia kuin ensimmäisenä päivänä. Näitä ei ole tarkoitettu sulle.', npc: 'raami' } }, 'Aloituspaketti jollekin uudelle'),
};
export const stepsOf = (rank) => (rank >= RANKS.length - 1 ? KING_STEPS : STEPS);
export const stepName = (key) => { const [r, s] = key.split('.').map(Number); return `${RANKS[r].name} ${ROMAN[s]}`; };
export const nextKey = (career) => { const p = career.progress(); return p.step < stepsOf(p.rank) ? `${p.rank}.${p.step + 1}` : p.next ? `${p.rank + 1}.1` : null; };

// ---------- the rights ----------
// until: the last rank that still has it. Reputation does not make people nicer, so Toy loses one right on the way up.
export const PRIVILEGES = [
  { id: 'mokavara', rank: 0, until: 0, name: 'Toy saa mokata', text: 'Kesken jääneestä keikasta menee vain puolet sakosta. Tämä oikeus loppuu, kun nouset Aloittelijaksi.' },
  { id: 'cap', rank: 0, name: 'Päivän cap', text: 'Raamin laatikosta saa yhden capin joka maalauspäivän jälkeen. Laatikossa on sitä, mitä siellä on.' },
  { id: 'tili', rank: 1, name: 'Tili Purkkipisteellä', text: 'Voit ottaa maalirahaa tilille. Velka lyhenee itsestään: kolmannes jokaisesta palkkiosta, kunnes se on maksettu.' },
  { id: 'tuttu', rank: 1, name: 'Tuttu tekijä', text: 'Kun sama tilaaja pyytää sua toisen kerran, palkkio on viisi prosenttia isompi.' },
  { id: 'aika', rank: 2, name: 'Lisäaika', text: 'Kerran luvussa voit pyytää ajastettuun keikkaan viisi minuuttia lisää. Valitaan keikan ohjeessa.' },
  { id: 'yoavain', rank: 2, name: 'Yöavain', text: 'Kellohallin luvallinen seinä on sun, kun muut nukkuu. Avaa keikan Yövuoro.' },
  { id: 'tasku', rank: 3, name: 'Kylkitasku', text: 'Isoille seinille vyölle mahtuu yksi purkki enemmän.' },
  { id: 'nimikko', rank: 3, name: 'Nimikkosävy', text: 'Valitse yksi sävy. Se on sulle neljänneksen halvempi, ja sen voi vaihtaa kerran luvussa.' },
  { id: 'paikka', rank: 3, name: 'Jamipaikan valinta', text: 'Jameissa saat valita paikkasi ensimmäisenä: vasen reuna, keskikohta tai oikea reuna.' },
  { id: 'vastustaja', rank: 4, name: 'Vastustajan valinta', text: 'Päivän battleissa ja tyylipäivissä valitset vastustajasi kolmesta.' },
  { id: 'kasiraha', rank: 4, name: 'Käsiraha', text: 'Uudesta tilauksesta saat kolmanneksen etukäteen maaleja varten. Kesken jätetystä se peritään takaisin.' },
  { id: 'rima', rank: 5, name: 'Korotettu rima', text: 'Voit nostaa keikan rajaa puolella pisteellä. Läpäistynä palkkio ja maine on kolmanneksen isompia.' },
  { id: 'vieras', rank: 5, name: 'Vierastuomari', text: 'Kerran luvussa voit kutsua tuomaristoon tutun. Hän katsoo yhtä asiaa, ja jos se on kunnossa, siitä maksetaan.' },
  { id: 'vakio', rank: 6, name: 'Vakioseinä', text: 'Kerran viikossa yksi vanha keikka maksaa uudelleen maalattuna täyden palkkion.' },
  { id: 'lahja', rank: 6, name: 'Vuoro pois', text: 'Voit antaa vuorosi jollekin toiselle. Siitä ei saa mitään, paitsi sen.' },
];
export const PRIV_BY_ID = Object.fromEntries(PRIVILEGES.map((p) => [p.id, p]));
export const hasPrivilege = (career, id) => { const p = PRIV_BY_ID[id]; return !!(career && p && career.rank >= p.rank && (p.until == null || career.rank <= p.until)); };
export const privilegesOf = (rank) => PRIVILEGES.filter((p) => p.rank === rank);
registerCond('privilege', (v, c) => (Array.isArray(v) ? v : [v]).every((id) => hasPrivilege(c, id)), (v) => { const p = PRIV_BY_ID[Array.isArray(v) ? v[0] : v]; return p ? `Vaatii arvon ${RANKS[p.rank].name}` : 'Ei vielä auki'; });

// ---------- state ----------
export function box(career) {
  const s = (career.d.steps ||= {}), b = (s.arvo ||= {});
  b.got ||= {}; b.used ||= {}; b.adv ||= {}; b.debt ||= 0;
  return b;
}
export function reached(career) { // step keys the career has reached so far; a brand new career has none before its first rep
  const p = career.progress(), out = [];
  if (!career.rep && !career.rank) return out;
  for (let r = 0; r <= p.rank; r++) for (let s = 1; s <= (r < p.rank ? stepsOf(r) : p.step); s++) out.push(`${r}.${s}`);
  return out;
}
// hand out every reached step once: [{ key, items: [text] }]. An old save gets the whole list at once, and the view shows one card for it.
export function giveSteps(career) {
  const b = box(career), out = [];
  for (const key of reached(career)) {
    if (b.got[key]) continue;
    b.got[key] = Date.now(); // before the effects, so that a reward can never come twice
    const o = applyEffects(career, STEP_REWARDS[key]?.fx, { source: `Arvo: ${stepName(key)}` });
    out.push({ key, items: o.items });
  }
  return out;
}

// ---------- the drawer: one cap for each day of painting ----------
export const cityDay = (career) => career.d.clock?.day || 0;
export const cityWeek = (career) => Math.floor(cityDay(career) / 7);
const DRAWER = [['skinny', 'nyfat', 'soft', 'pocket'], ['skinny', 'nyfat', 'soft', 'pocket', 'superskinny'], ['pinkfat', 'soft', 'needle', 'nyfat', 'superskinny'], ['superfat', 'needle', 'pinkfat', 'soft'], ['astrofat', 'needle', 'superfat', 'superskinny'], ['calli', 'astrofat', 'needle', 'superfat'], ['calli', 'astrofat', 'needle', 'superfat', 'superskinny']];
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
export const capReady = (career) => hasPrivilege(career, 'cap') && career.d.stats.done > 0 && box(career).used.cap !== cityDay(career);
export function claimCap(career) { // returns the cap ids, or null when today's is already taken
  if (!capReady(career)) return null;
  const day = cityDay(career), list = DRAWER[Math.min(career.rank, DRAWER.length - 1)], n = box(career).got['6.4'] ? 2 : 1, out = [];
  for (let k = 0; k < n; k++) { const id = list[(hash(`cap${career.d.created}:${day}`) + k) % list.length]; career.addCap(id); out.push(id); }
  box(career).used.cap = day;
  return out;
}

// ---------- credit at the shop ----------
export const CREDIT = [0, 20, 40, 60, 90, 120, 150];
export const creditLimit = (career) => (hasPrivilege(career, 'tili') ? CREDIT[career.rank] || 0 : 0);
export const debtOf = (career) => box(career).debt;
export const creditLeft = (career) => Math.max(0, creditLimit(career) - debtOf(career));
export function takeCredit(career, n) { n = Math.min(Math.round(n), creditLeft(career)); if (n <= 0) return 0; box(career).debt += n; career.addMoney(n, 'Tili Purkkipisteellä'); return n; }
export function payCredit(career, n = debtOf(career)) { n = Math.min(n, debtOf(career), Math.floor(career.money)); if (n <= 0 || !career.spend(n, 'Velka maksettu')) return 0; box(career).debt = Math.max(0, debtOf(career) - n); return n; }
export const creditDue = (career, money) => Math.min(debtOf(career), Math.max(0, Math.ceil(money / 3))); // from one reward

// one deposit at a time: the id of another commission whose advance has not been worked off yet
export const openAdvance = (career, but = null) => Object.keys(box(career).adv).find((id) => id !== but && !career.isDone(id)) || null;

// ---------- own colour ----------
export const NIMIKKO_OFF = 0.25;
export const ownColour = (career) => (hasPrivilege(career, 'nimikko') ? box(career).used.nimikko?.id || null : null);
export const canChangeColour = (career) => hasPrivilege(career, 'nimikko') && box(career).used.nimikko?.ch !== career.d.chapter;
export function setOwnColour(career, id) { if (!canChangeColour(career) || !PALETTE.some((c) => c.id === id)) return false; box(career).used.nimikko = { id, ch: career.d.chapter }; return true; }
registerPriceMod((career, q) => (q.kind === 'can' && q.id && q.id === ownColour(career) ? q.price * (1 - NIMIKKO_OFF) : q.price));

// ---------- the back shelf of the shop: half-empty cans, new ones every city week ----------
export const shelfOpen = (career) => !!box(career).got['2.3'];
export function shelfOf(career) {
  const w = cityWeek(career), std = PALETTE.filter((c) => c.type === 'std' && c.id.startsWith('c')), sp = PALETTE.filter((c) => c.type !== 'std');
  const sold = box(career).used.hylly?.w === w ? box(career).used.hylly.sold : [], out = [];
  const add = (list, k) => { const h = hash(`hylly${career.d.created}:${w}:${k}`), c = list[h % list.length], line = c.type === 'std' ? 'matte' : c.type, ml = 140 + (h >>> 9) % 180; out.push({ k, colorId: c.id, line, ml, price: Math.max(0.5, Math.round(canPrice(c.id, line) * (ml / 400) * 5) / 10), sold: sold.includes(k) }); };
  for (let k = 0; k < 6; k++) add(std, k);
  if (box(career).got['5.3'] && sp.length) for (let k = 6; k < 8; k++) add(sp, k);
  return out;
}
export function buyShelf(career, k) {
  const it = shelfOf(career).find((x) => x.k === k); if (!it || it.sold || !shelfOpen(career) || !career.spend(it.price, 'Takahylly')) return false;
  const u = box(career).used, w = cityWeek(career); if (u.hylly?.w !== w) u.hylly = { w, sold: [] };
  u.hylly.sold.push(k); career.addCan(it.colorId, it.line, 1, it.ml); return true;
}

// ---------- rights that are used once per chapter, week or gift ----------
export const usedThisChapter = (career, id) => box(career).used[id] === career.d.chapter;
export const canReserve = (career) => hasPrivilege(career, 'vakio') && box(career).used.vakio !== cityWeek(career);
export const GIFT_EVERY = 4; // days of painting between two gifts
export const canGift = (career) => hasPrivilege(career, 'lahja') && (box(career).used.lahja == null || cityDay(career) - box(career).used.lahja >= GIFT_EVERY);

// ---------- a big wall gives the hip pocket ----------
export const BIG_WALLS = new Set(['underpass', 'render', 'tower', 'ratapiha', 'brick', 'wagon']);
export const isBig = (m) => BIG_WALLS.has(m?.params?.wall) || !!m?.finale;

// steps and rewards are kept in order whenever the career moves
export function attachSteps(onGiven) {
  onCareer((career) => {
    const give = (why) => { const got = giveSteps(career); if (got.length) onGiven(career, got, why); };
    career.on('step', () => give('step')); career.on('rank', () => give('rank'));
    queueMicrotask(() => give('load')); // an old save: everything reached before this system
  });
}
