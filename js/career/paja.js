// Oma paja: the player's own studio in the old pumping station of Haarala, in four stages. Data in d.studio:
//   { tier: 0-4, at: { n: time }, week: city week of the last emptied coffee tin, show: index of the work on the show wall,
//     wall: surface of the practice wall, refilled: empty cans used, fill: { day, n }, party: 1, flea: {...} (kirppis.js) }
// Every stage does something real: storage keeps opened cans ready, the practice wall, the mixing table and the filling machine,
// own scaffolds (no rent) and a show wall whose visitors leave coins. Pure logic and texts, no DOM: the screens are in talous.js.
import { COLOR_BY_ID, PALETTE } from '../data/palette.js';
import { CAN_ML, canPrice, lineOf, modPrice } from './economy.js';
import { Career } from './state.js';
import { met } from './cond.js';

export const TIERS = [null,
  { n: 1, name: 'Varastokoppi', price: 150, chapter: 2, blurb: 'Kaksi neliötä, hylly ja lamppu.',
    gives: ['Vajaat purkit pysyvät lämpiminä ja lähtevät hyllystä valmiiksi ravistettuina', 'Laatikkotilaus: 12 purkkia samaa sävyä, 18 % halvemmalla'] },
  { n: 2, name: 'Paja', price: 450, chapter: 3, blurb: 'Vanha pyykkitupa ja sen pitkä seinä.',
    gives: ['Oma harjoitusseinä, omilla tai koulun purkeilla', 'Paras työsi esillä ja kahvipurkki, johon vieraat jättävät kolikoita'] },
  { n: 3, name: 'Studio', price: 1200, chapter: 4, blurb: 'Laboratorio, jossa mitattiin veden väriä.',
    gives: ['Sekoituspöytä: kahdesta emulsiosta kolmas sävy', 'Täyttökone: tyhjästä purkista uusi matta'] },
  { n: 4, name: 'Halli', price: 2900, chapter: 5, blurb: 'Pumppusali, jossa ääni kiertää kolme kertaa.',
    gives: ['Omat telineet: isojen seinien vuokrat jäävät pois', 'Näyttelyseinä, enemmän vieraita ja omat avajaiset'] },
];
export const studio = (career) => { const s = (career.d.studio ||= {}); s.tier ||= 0; s.at ||= {}; return s; };
export const tierOf = (career) => career?.d.studio?.tier || 0;
export const nextTier = (career) => TIERS[tierOf(career) + 1] || null;
export function whyNotBuild(career) {
  const t = nextTier(career); if (!t) return 'Kaikki ovet ovat jo auki';
  if (career.d.chapter < t.chapter) return `Aukeaa luvussa ${t.chapter}`;
  return career.canAfford(t.price) ? '' : 'Raha ei vielä riitä';
}
export function build(career) {
  const t = nextTier(career); if (!t || whyNotBuild(career)) return null;
  if (!career.spend(t.price, `Paja: ${t.name}`)) return null;
  const s = studio(career); s.tier = t.n; s.at[t.n] = Date.now(); if (t.n === 2) s.week = weekOf(career);
  career.addNote({ id: `paja-${t.n}`, title: t.name, text: NOTES[t.n], npc: 'kerttu' });
  career.emit('studio', { tier: t.n }); career.save();
  return t;
}

// ---------- 1: storage ----------
export const CRATE = { n: 12, off: 0.18 };
export const cratePrice = (career, colorId, line = 'matte') => modPrice(career, { kind: 'can', id: colorId, line: lineOf(colorId, line), n: CRATE.n, price: canPrice(colorId, line) * CRATE.n * (1 - CRATE.off) });
export function buyCrate(career, colorId, line = 'matte') {
  if (tierOf(career) < 1 || !COLOR_BY_ID[colorId] || !career.spend(cratePrice(career, colorId, line), `${CRATE.n} purkkia, laatikko`)) return false;
  career.addCan(colorId, lineOf(colorId, line), CRATE.n); career.save(); return true;
}
// how well shaken a can is when it comes to the belt (belt.js asks): 0.3 cold from a bag, more from the storage or the warm backpack
Career.prototype.canShake = function canShake(ic) {
  const opened = ic && ic.ml < CAN_ML - 1;
  return Math.max(0.3, this.hasTool('lamporeppu') ? 0.75 : 0, opened && tierOf(this) >= 1 ? 0.8 : 0);
};

// ---------- 2 and 4: the show wall, visitors and the coffee tin ----------
export const weekOf = (career) => Math.floor((career.d.clock?.day || 0) / 7); // a painted job is a day in the city
const TIN = [0, 0, 5, 11, 24], TIN_WEEKS = 4; // euros a week at a best work of 5; the tin holds four weeks
export const works = (career) => career.d.dx?.wall || [];
export const shown = (career) => { const w = works(career); return w.length ? w[(career.d.studio?.show || 0) % w.length] : null; };
export function weekly(career) { const t = tierOf(career); return t < 2 ? 0 : Math.round(TIN[t] * (0.5 + (works(career)[0]?.score || 0) / 10)); }
export function tinOf(career) { const s = career.d.studio; return tierOf(career) < 2 ? 0 : Math.min(TIN_WEEKS, Math.max(0, weekOf(career) - (s.week ?? weekOf(career)))) * weekly(career); }
export function emptyTin(career) { const n = tinOf(career); if (!n) return 0; studio(career).week = weekOf(career); career.addMoney(n, 'Bonus: pajan kahvipurkki'); career.save(); return n; }
export const VISITORS = [
  ['raami', 'Mä kävin. Join kahvin, jonka toin itse. Seinä on suorassa, ja se on jo jotain.'],
  ['kerttu', 'Kävin katsomassa lämpömittaria. Katsoin sitten seinääkin. Kumpikin oli plussan puolella.'],
  ['sanni', 'Toin kerholaiset käymään. Yksi kysyi, saako täällä asua.'],
  ['tero', 'Mä tulin kysymään yhdestä ovesta ja jäin tunniksi. Ovi aukeaa muuten sisäänpäin.'],
  ['nappi', 'Mä vaan kävelin ohi. Neljä kertaa. Onko se ton lampun ansiota vai onko se oikeasti noin hyvä?'],
  ['utu', 'Kävin. Hiljaista. Hyvä.'],
  ['kiisu', 'Mä laitoin kolikon ja otin sen takaisin ja laitoin kaksi! Kerro kaikille, että se olin mä!'],
  ['rosti', 'Mä jätin purkkiin napin. Siis paidannapin. Se oli kallis paita.'],
  ['leena', 'Meillä museossa on keskiviikkoisin vähemmän väkeä kuin sulla täällä. Mä en kerro tätä johtokunnalle.', { chapter: 2 }],
  ['kannas', 'Seinä on suorempi kuin mikään, minkä mä olen valvonut. Älä kysy, montako mä olen valvonut.', { chapter: 2 }],
  ['jonna', 'Kolme kuppia, yksi lista, nolla valitusta. Seuraavalla kerralla mä tuon porukkaa.', { chapter: 3 }],
  ['vorna', 'Mittasin kuvan reunan. Kaksi astetta. Sä tiedät kyllä, missä kohdassa.', { chapter: 3 }],
  ['halla', 'Valo tulee väärältä puolelta. Kuva kestää sen.', { chapter: 3, rel: { halla: 2 } }],
  ['', 'Joku on käynyt. Kolikoiden vieressä on lappu: "Vasen reuna vuotaa." Käsiala on Hallan.', { chapter: 3, relBelow: { halla: 2 } }],
  ['kajo', 'Kävin yöllä. Jätin termarin hyllylle. Se on täynnä.', { crew: 'yovuoro' }],
  ['tilda', 'Sun seinä on niin kuin sitruunakiisseli, jossa on yksi oliivi. Siis hyvällä.', { crew: 'savykartta' }],
  ['ruusu', 'Laskin hyllyn purkit. Laskin uudestaan. Eri luku. Mä tulen huomenna takaisin.', { crew: 'betonikukat' }],
  ['tuisku', 'Mä istuin vasemmassa reunassa. Ihan tottumuksesta. Ei mulla ollut asiaa.', { chapter: 4, crew: true }],
  ['myrsky', 'Mä seisoin kuvan edessä niin kuin meren edessä. Sitten mulle tuli nälkä.', { chapter: 4 }],
  ['mirja', 'Kirjasin käynnin tutustumiseksi. Kahvi meni edustukseen.', { chapter: 4 }],
  ['pirkko', '"Seinä on kirja, jota ei voi lainata." En muista, kuka sen sanoi. Ehkä minä, juuri äsken.', { chapter: 4 }],
  ['aaro', 'Yksi valo vielä! Vasemmalta, ylhäältä, kolmekymmentä astetta. Mulla on sellaisia autossa neljä.', { chapter: 5 }],
  ['hovi', 'Kuule, jos tuohon alakulmaan tulisi ihan pieni logo. Ei? Ei. Kunhan kysyin.', { chapter: 5 }],
  ['tahka', 'Mä ostin joskus tuolin, jotta voisin istua omien kuvieni edessä. En istunut siinä kertaakaan.', { done: 'c6-07' }],
  ['pilkku', 'Mä toin kolme kaveria ja ne kaikki sanoi vau ja sitten yksi niistä sanoi sen uudestaan!', { flag: 'oppilas' }],
];
export function visitor(career) { // one a week, the same one until the week turns
  const list = VISITORS.filter((v) => v[2] == null || met(v[2], career));
  return list[(weekOf(career) * 7 + (career.d.created || 0) % 97) % list.length];
}
export const PARTY = { need: 3, money: 80, rep: 20 };
export const canParty = (career) => tierOf(career) >= 4 && !career.d.studio.party && works(career).length >= PARTY.need;
export function party(career) { if (!canParty(career)) return false; career.d.studio.party = 1; career.addMoney(PARTY.money, 'Bonus: hallin avajaiset'); career.addRep(PARTY.rep, 'Hallin avajaiset'); career.addNote({ id: 'paja-avajaiset', title: 'Avajaiset', text: 'Halli oli täynnä. Raami sanoi, että kahvi loppui. Se on häneltä pitkä puhe.', npc: 'raami' }); career.save(); return true; }
export const scaffolds = (career) => tierOf(career) >= 4;

// ---------- 3: the mixing table and the filling machine ----------
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const ks = (r) => { const x = Math.min(0.985, Math.max(0.012, r)); return (1 - x) ** 2 / (2 * x); }, back = (k) => 1 + k - Math.sqrt(k * k + 2 * k);
const lab = (l) => { // from linear rgb
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * l[0] + 0.3576 * l[1] + 0.1805 * l[2]) / 0.95047), y = f(0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]), z = f((0.0193 * l[0] + 0.1192 * l[1] + 0.9505 * l[2]) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const STD = PALETTE.filter((c) => c.type === 'std').map((c) => ({ id: c.id, lab: lab(rgbOf(c.hex).map(lin)) }));
// paints mix like paints, not like light: blue and yellow give green (absorption and scatter per channel), then the nearest shade on the shelf
export function mixOf(aId, bId, a = 1, b = 1) {
  const A = COLOR_BY_ID[aId], B = COLOR_BY_ID[bId]; if (A?.type !== 'std' || B?.type !== 'std') return null;
  const x = rgbOf(A.hex).map(lin), y = rgbOf(B.hex).map(lin), m = x.map((v, i) => back((ks(v) * a + ks(y[i]) * b) / (a + b))), l = lab(m);
  let best = null, d = 1e9; for (const c of STD) { const e = Math.hypot(c.lab[0] - l[0], c.lab[1] - l[1], c.lab[2] - l[2]); if (e < d) { d = e; best = c.id; } }
  return best;
}
export const potColors = (career) => [...new Set(career.d.inv.pots.map((p) => p.colorId))].map((id) => ({ id, ml: career.potMl(id) })).filter((p) => p.ml >= 1);
export const mixMl = (career, aId, bId, a, b) => (aId === bId ? 0 : Math.min(1000, Math.floor(Math.min(career.potMl(aId) / a, career.potMl(bId) / b) * (a + b) / 10) * 10));
export function mix(career, aId, bId, a = 1, b = 1) {
  const ml = mixMl(career, aId, bId, a, b), to = mixOf(aId, bId, a, b);
  if (tierOf(career) < 3 || ml < 50 || !to) return null;
  career.usePot(aId, (ml * a) / (a + b)); career.usePot(bId, (ml * b) / (a + b)); career.addPot(to, ml); career.save();
  return { id: to, ml };
}
export const FILL = { ml: 500, perDay: 3 };
export const empties = (career) => Math.max(0, (career.d.stats.cansEmptied || 0) - (career.d.studio?.refilled || 0));
export const fillsLeft = (career) => { const f = career.d.studio?.fill, day = career.d.clock?.day || 0; return FILL.perDay - (f && f.day === day ? f.n : 0); };
export function whyNotFill(career, colorId) {
  return !empties(career) ? 'Tyhjiä purkkeja ei ole' : fillsLeft(career) <= 0 ? 'Kone jäähtyy huomiseen' : career.potMl(colorId) < FILL.ml ? `Tarvitset ${FILL.ml} ml samaa sävyä` : '';
}
export function fillCan(career, colorId) {
  if (tierOf(career) < 3 || whyNotFill(career, colorId)) return false;
  const s = studio(career), day = career.d.clock?.day || 0;
  career.usePot(colorId, FILL.ml); s.refilled = (s.refilled || 0) + 1; s.fill = s.fill?.day === day ? { day, n: s.fill.n + 1 } : { day, n: 1 };
  career.addCan(colorId, 'matte', 1); career.save(); return true;
}

// ---------- texts ----------
const NOTES = [null,
  'Kerttu antoi avaimen vanhan pumppaamon takaoveen. Se on nipun pienin. Muut pitää kuulemma ansaita.',
  'Vanha pyykkitupa on nyt mun paja. Pitkä seinä, viemäri lattiassa ja kahvipurkki oven vieressä.',
  'Laboratoriossa mitattiin ennen veden väriä. Nyt siellä sekoitetaan maalia. Vaaleaan lisätään tummaa, ei toisin päin.',
  'Pumppusali. Kertun viimeinen avain. Telineet on merkitty sinisellä teipillä, ja ne palautetaan sinisellä teipillä.',
];
export const SCENES = [null,
  [
    ['', 'Haaralan vanhan pumppaamon takaovi. Lukko on isompi kuin koko koppi.'],
    ['kerttu', 'Kaksi neliötä, hylly ja lamppu. Vesi ei tule sisään, koska täältä sitä ennen pumpattiin ulos.'],
    ['raami', 'Mä sanoin Kertulle, että sä palautat avaimet. Älä tee musta valehtelijaa.'],
    ['kerttu', 'Mulla on näitä nipussa kaksikymmentäkuusi. Tämä on niistä pienin. Muut pitää ansaita.'],
    ['', 'Nostat vajaat purkit hyllylle pystyyn. Ensimmäistä kertaa ne eivät kolise repussa.'],
    ['raami', 'Lämmin purkki on hyvä purkki. Kylmästä repusta vedetty sylkee päin naamaa, ja ihan syystä.'],
    ['kerttu', 'Yksi sääntö. Jos täällä haisee kahvi, mä tiedän, kuka täällä on ollut.'],
  ],
  [
    ['kerttu', 'Toinen avain. Tämän takana oli vesilaitoksen pyykkitupa, kunnes kaikki ostivat koneen.'],
    ['', 'Huone on niin pitkä, että seinälle mahtuu kokonainen piece. Lattiassa on yhä viemäri.'],
    ['raami', 'Harjoitusseinä on ainoa seinä, jolla saa mokata ilmaiseksi. No, melkein. Purkit sä maksat itse.'],
    ['kajo', 'Ei tilaajaa, ei kelloa, ei tuomaristoa. Täällä kuulee, miten cap hengittää.', { crew: 'yovuoro' }],
    ['tilda', 'Tänne tulee niin hyvä sotku! Siis semmoinen, josta tulee myöhemmin jälkiruoka.', { crew: 'savykartta' }],
    ['ruusu', 'Seinä on kuusi metriä neljäkymmentä. Mä mittasin sen, kun sä avasit ovea.', { crew: 'betonikukat' }],
    ['raami', 'Mä toin sulle kahvipurkin. Se on tyhjä. Laita se oven viereen, niin vieraat pudottaa siihen kolikon.'],
    ['kerttu', 'Viemäri vetää. Maalia sinne ei kaadeta. Mä tiedän, minne se putki menee.'],
  ],
  [
    ['kerttu', 'Kolmas avain. Vanha laboratorio. Täällä mitattiin veden väriä neljäkymmentä vuotta. Se oli aina sama.'],
    ['', 'Pitkä pöytä, iso ikkuna ja hyllyllinen lasipurkkeja. Valo tulee pohjoisesta ja pysyy samana koko päivän.'],
    ['raami', 'Pohjoisvalo. Siinä väri ei valehtele. Taidemaalarit maksaa tästä itsensä kipeäksi.'],
    ['tilda', 'Muista, että väri on niin kuin keitto. Suolaa voi lisätä, mutta sitä ei saa pois.', { crew: 'savykartta' }],
    ['ruusu', 'Kaksi osaa vaaleaa, yksi tummaa. Kirjoita ylös. Muuten sä et saa samaa sävyä ikinä uudestaan.', { crew: 'betonikukat' }],
    ['kajo', 'Tämä ikkuna on yölläkin sininen. Mä voisin olla tässä hetken. Tai kolme tuntia.', { crew: 'yovuoro' }],
    ['raami', 'Vaaleaan lisätään tummaa, ei toisin päin. Muuten sulla on ämpärillinen ruskeaa ja huono mieli.'],
    ['kerttu', 'Täyttökoneessa on käsikirja. Joku on kirjoittanut sen kanteen: älä.'],
  ],
  [
    ['kerttu', 'Viimeinen avain, jonka mä täältä annan. Pumppusali. Pumput on sammutettu, mutta katto kestää.'],
    ['', 'Ääni kiertää salin kolme kertaa ennen kuin se löytää oven. Perällä on seinä, jota varten kaikki muut olivat harjoitusta.'],
    ['raami', 'Tänne mahtuu ihmisiä.'],
    ['raami', 'Mä en sanonut, että mä tulen. Mä sanoin, että mahtuu.'],
    ['pilkku', 'Onko tää kaikki sun? Mihin mä saan laittaa mun purkin? Se on tyhjä mutta se on mun!', { flag: 'oppilas' }],
    ['', 'Oven raosta kurkistaa lapsi, jolla on kädessään kulunut musta purkki. Ennen kuin ehdit sanoa mitään, se on poissa.', { noFlag: 'oppilas' }],
    ['@crew', 'Tuohon mahtuu koko porukka. Ja sen porukan sukulaiset. Ja niiden mielipiteet.', { crew: true }],
    ['kerttu', 'Telineet saat vesilaitokselta lainaksi. Ne on merkitty sinisellä teipillä. Palauta ne sinisellä teipillä.'],
  ],
];
export const PARTY_SCENE = [
  ['', 'Ovet auki kello kuusi. Viittä vaille ensimmäinen vieras on jo sisällä, ja se on Raami.'],
  ['raami', 'Mä tulin katsomaan, onko kahvia. On. Se on laihaa. Kaikki on siis kunnossa.'],
  ['kiisu', 'Täällä kaikuu! Halloo! Kuulitteko? Halloo!'],
  ['mirja', 'Olen tilannut kaupungille yhden seinän vuodessa. Täällä niitä on viisi. Pitääkö minun hävetä?', { chapter: 4 }],
  ['halla', 'Tuo keskimmäinen. Se on se, josta mä puhuin itselleni kotimatkalla.', { rel: { halla: 3 } }],
  ['', 'Takaseinän vieressä seisoo Halla. Se katsoo yhtä kuvaa pitkään ja lähtee ennen puheita.', { relBelow: { halla: 3 } }],
  ['@crew', 'Puhe. Puhe. Me sovittiin, että joku sanoo tämän.', { crew: true }],
  ['kerttu', 'Neljäkymmentä vuotta täällä oli melua, eikä kukaan tullut kuuntelemaan. Katso nyt.'],
  ['raami', 'Kahvi loppui. Se on hyvä merkki.'],
];
