// Rumours. Now and then somebody says one strange thing after a job. Most of them belong to a secret that has not been found,
// about a third are only people being people, and nothing on the screen tells which is which. A rumour never says what to do.
// At most every third result, by the sixth at the latest, never twice in a career, and a new career hears new ones first.
// Only people the player has met talk, and most often the one who gave the job. Kept in career.d.sx.rum = { n, said: [keys] }
// and over all careers in the meta flag 'sxSaid'.
import { onResultView, lineEl } from '../career/ui.js';
import { linesOf, speaker } from '../career/text.js';
import { met } from '../career/cond.js';
import { MISSIONS } from '../career/missions.js';
import { getMeta, metaFlag } from '../career/meta.js';
import { SECRETS, keepOf } from './registry.js';

export const JUST_PEOPLE = [
  ['raami', 'Keittimessä on nappi, jota en ole koskaan painanut. En aio nytkään. Kolmekymmentä vuotta, ja kahvia on silti tullut.'],
  ['raami', 'Joku oli pessyt mun mukin. En syytä ketään. Kahvi ei vain maistu enää miltään.'],
  ['sanni', 'Löytölaatikossa on kuusi vasemman käden hanskaa. Kaupungissa on siis joku, jolla on kuusi oikeaa.'],
  ['tero', 'Laskin renkaat. Yksi liikaa. Laskin uudestaan, ja nyt niitä on kaksi liikaa.'],
  ['nappi', 'En nukkunut viime yönä ollenkaan! Siis nukuin, mutta näin unta, etten nuku!'],
  ['rosti', 'Näin unta, että olin fat cap. Kaikki olivat ystävällisiä. Heräsin ihan litteänä.'],
  ['utu', 'Satoi.'],
  ['kiisu', 'Naapurin kissa istuu joka aamu samalla roskiksella! Se tietää jotain! Tai sitten se tykkää roskiksesta!'],
  ['vorna', 'Kahvilan pöytä ei ole suorassa. En sanonut mitään. Vaihdoin pöytää.'],
  ['halla', 'Hukkasin kynän. Löysin sen. Se ei ollut mun kynä.'],
  ['myrsky', 'Lounaasta on nousemassa rintama. Tai sitten naapuri grillaa. Molemmissa on pilvi.'],
  ['tahka', 'Tornilla tuulee aina vähän eri suunnasta kuin alhaalla. Sanoin sen kerran radiossa. Kukaan ei soittanut.'],
  ['jonna', 'Sama lokki oli kahdessa satamassa yhtä aikaa. Mulla on kuvat. Molemmissa se katsoo suoraan muhun.'],
  ['mirja', 'Kansiossa on välilehti, jota mä en ole tehnyt. Siinä lukee kevät. Jätin sen paikoilleen.'],
  ['aaro', 'Yksi lamppu vilkkuu eri tahdissa kuin muut! Me säädettiin kaikki muut sen mukaan!'],
  ['kallioportti', 'Etiketistä puuttui yksi piste. Siitä tuli kolme kiitosta ja yksi valitus. Valituksen lopusta puuttui piste.'],
  ['leena', 'Penkki numero neljä narahtaa torstaisin. Huoltomiehen mukaan torstaisin on vain hiljaisempaa.'],
  ['kannas', 'Nämä tikkaat olivat eilen pidemmät. Soitin vuokraamoon. Sielläkin naurettiin.'],
  ['kajo', 'Termarin pohjalla on jotain. Olen juonut siitä kolme vuotta. En aio katsoa.'],
  ['tilda', 'Ostin vihreän takin. Kotona se oli ruskea. Nyt en tiedä, kumpi meistä on väärässä.'],
  ['ruusu', 'Laskin askeleet kotoa töihin. Takaisin tuli seitsemän vähemmän. Tie on sama.'],
  ['ossi', 'Yksi tynnyreistä on saanut nimen. Kukaan ei myönnä antaneensa sitä. Se käy paremmin kuin muut.'],
  ['aho', 'Avainnippu painaa tänään enemmän. Avaimia on yhtä monta. Punnitsin.'],
  ['samu', 'Joku tilasi kahvin ilman kahvia. Tein sen. Hän otti toisen.'],
  ['pirkko', 'Joku palautti kirjan, jota en ole myynyt. Välissä oli kuitti ensi viikolta. Siitä tulee hyvä kirjanmerkki.'],
  ['kerttu', 'Vesimittari näytti eilen bussin numeroa. Katsoin uudestaan. Nyt se näyttää toista bussia.'],
  ['pilkku', 'Mun veli sanoo, että jos juoksee tarpeeksi lujaa, niin kengät jää jälkeen! Me testataan sitä lauantaina!'],
  ['loimu', 'Neonputki surisee eri nuottia, kun on pakkanen. Olen yrittänyt opetella sen. Se vaihtaa.'],
  ['sora', 'Kalenterissa on keskiviikko, joka ei ole kenenkään. Merkitsin sen varatuksi.'],
  ['tuisku', 'Kerroin bussissa vitsin. Kukaan ei nauranut, mutta bussi myöhästyi. Laskin sen hyväksi.'],
  ['varis', 'Projektorin polttimo kestää tuhat tuntia. Mulla on mennyt tuhat kaksi. Me ei puhuta siitä.'],
  ['hovi', 'Olen vaihtanut kättelykättä. Kukaan ei ole huomannut. Se on hyvä merkki.'],
  ['sillankorva', 'Sain kutsun kokoukseen, jota kukaan ei ollut kutsunut koolle. Menin. Se oli hyvä kokous.'],
];

const hash = (s) => { let h = 2166136261; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619); return h >>> 0; };
export const dice = (seed) => { let r = hash(String(seed)); return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const keyOf = (text) => `x${hash(text).toString(36)}`;

// can this secret still be found in this career? The clock and the calendar do not count, a rumour may come at any hour
export function reachable(s, career) {
  const { hour, weekday, date, ...rest } = s.when || {};
  return !career.d.secrets[s.id] && met(rest, career) && met(s.rumourWhen, career);
}
export function peopleMet(career) {
  const out = new Set(['raami', 'sanni']);
  for (const m of MISSIONS) {
    const ms = career.d.missions[m.id]; if (!ms || !(ms.tries || ms.done)) continue;
    for (const id of [m.giver, ...[...(m.intro || []), ...(m.win || []), ...(m.params?.scene || [])].map((l) => l?.[0])]) if (id) out.add(speaker(id, career));
  }
  return out;
}
const CHANCE = [0, 0, 0, 0.5, 0.6, 0.8]; // by the number of results since the last one
export function nextRumour(career, m) { // [npc, text] or null; called once for every finished job
  const r = (keepOf(career).rum ||= { n: 0, said: [] }), st = career.d.stats, R = dice(`${career.d.created}:${st.done}:${st.failed}`);
  r.n++; if (R() >= (CHANCE[r.n] ?? 1)) return null;
  const known = peopleMet(career), ever = getMeta().flags.sxSaid || [], open = (x) => known.has(x.line[0]) && !r.said.includes(x.key);
  const real = SECRETS.filter((s) => s.rumour && reachable(s, career)).map((s) => ({ key: s.id, line: s.rumour })).filter(open), idle = JUST_PEOPLE.map((line) => ({ key: keyOf(line[1]), line })).filter(open);
  let pool = idle.length && (!real.length || R() < 1 / 3) ? idle : real; if (!pool.length) return null;
  for (const f of [(x) => !ever.includes(x.key), (x) => x.line[0] === m.giver && R() < 0.8]) { const some = pool.filter(f); if (some.length) pool = some; }
  const x = pool[Math.floor(R() * pool.length)];
  r.n = 0; r.said.push(x.key); metaFlag('sxSaid', [...ever.filter((k) => k !== x.key), x.key].slice(-160));
  return linesOf([x.line], career)[0] || null;
}

export function init() {
  onResultView(({ out, m, career, left }) => {
    if (!career || !left || out.res?.unfinished || out.res?.aborted) return;
    if (Object.values(career.d.secrets).some((t) => Date.now() - t < 4000)) return; // one strange thing at a time
    const line = nextRumour(career, m); if (!line) return;
    const row = lineEl(line); row.classList.add('sx-ohi'); left.append(row); career.save();
  });
}
