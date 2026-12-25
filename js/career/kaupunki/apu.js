// The living city: small shared helpers of clock.js, rivalmem.js, collections.js, streak.js and people.js.
// Calendar math, seeded luck, what counts as a painted job, word forms of places and writers, lines on the result.
import { MISSIONS, MISSION_BY_ID, MISSION_TYPES } from '../missions.js';
import { SPOT_BY_ID, DISTRICT_BY_ID, NPCS } from '../world.js';
import { hashStr, rngOf } from '../types/util.js';
import { onResultView, el } from '../ui.js';

// ---------- calendar: day 0 is a Monday, every painted job takes a day (missions.js counts it) ----------
export const WEEKDAY = ['sunnuntai', 'maanantai', 'tiistai', 'keskiviikko', 'torstai', 'perjantai', 'lauantai'];
export const WEEKDAY_SHORT = ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'];
export const WEEKDAY_ON = ['sunnuntaina', 'maanantaina', 'tiistaina', 'keskiviikkona', 'torstaina', 'perjantaina', 'lauantaina'];
export const WEEKDAY_EVERY = ['sunnuntaisin', 'maanantaisin', 'tiistaisin', 'keskiviikkoisin', 'torstaisin', 'perjantaisin', 'lauantaisin'];
export const dayOf = (career) => career?.d?.clock?.day || 0;
export const weekdayAt = (day) => (day + 1) % 7; // like Date.getDay(): 0 = Sunday, 1 = Monday
export const weekAt = (day) => Math.floor(day / 7) + 1;
export const nextMonday = (day) => weekAt(day) * 7;
export const inDays = (n, day) => (n <= 0 ? 'tänään' : n === 1 ? 'huomenna' : n === 2 ? 'ylihuomenna' : n < 7 ? WEEKDAY_ON[weekdayAt(day + n)] : n < 14 ? `ensi viikon ${WEEKDAY_ON[weekdayAt(day + n)]}` : `${n} päivän päästä`);

// ---------- luck: seeded by the career and a running number, so the same moment always gives the same result ----------
export const seqOf = (career) => { const s = career.d.stats; return (s.done || 0) + (s.failed || 0) + (s.aborted || 0); };
export const luck = (career, salt, n = seqOf(career)) => rngOf(hashStr(`${career.d.created || 0}|${salt}|${n}`))();
export const pickBy = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];

// ---------- jobs ----------
export const painted = (m) => !!m && !!MISSION_TYPES[m.type]?.usesBelt && !m.noPaint; // the player's own cans on a wall
export const QUIET_TYPES = ['tarina', 'valinta', 'kutsu', 'sopimus', 'keikka']; // always pass, never a sport
export const daysOf = (m) => MISSION_TYPES[m?.type]?.days ?? (['tarina', 'valinta', 'kutsu', 'sopimus'].includes(m?.type) ? 0 : 1); // the same rule as in missions.js finish()
export const jobDay = (career, out) => Math.max(0, dayOf(career) - daysOf(out.m)); // the day the work was painted, read after the result
export const titleOf = (id) => MISSION_BY_ID[id]?.title || id;
export const doneList = (career) => MISSIONS.filter((m) => career.isDone(m.id));
export const pts = (v) => String(Math.round((v || 0) * 10)); // scores are shown out of a hundred, like everywhere in the career
export const at = (table, n) => table[Math.max(0, Math.min(table.length - 1, n))]; // numbers by chapter
export const cap1 = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

// ---------- the player's own level: a running mean of every criterion the jury has judged (career.d.streak.crit) ----------
export const verdictOf = (out) => { const v = out.res?.verdict || out.res?.extra?.verdict; return v?.criteria?.length && !v.refused ? v : null; };
export function learnCriteria(career, out) { // takes in the latest judged work and returns the weakest criterion lately
  const s = (career.d.streak ||= { n: 0, best: 0 }), v = verdictOf(out), c = (s.crit ||= {});
  if (v) for (const x of v.criteria) if (Number.isFinite(x.score)) c[x.id] = Math.round((c[x.id] == null ? x.score : c[x.id] * 0.7 + x.score * 0.3) * 100) / 100;
  const list = Object.entries(c); return list.length ? list.reduce((a, b) => (b[1] < a[1] ? b : a))[0] : null;
}

// ---------- places in words: "missä" ----------
const WHERE = {
  'haarala-nuta': 'nuorisotalon seinällä', 'haarala-paja': 'Pajakoululla', 'haarala-pyora': 'pyöräpajan ovessa',
  'rata-tunneli': 'pyörätunnelissa', 'rata-aita': 'työmaa-aidassa', 'rata-museo': 'museoraiteilla', 'rata-ratapiha': 'ratapihan aidassa', 'rata-kaappi': 'asemanseudun kaapissa',
  'tehdas-tiili': 'kutomon päädyssä', 'tehdas-panimo': 'panimon pihalla', 'tehdas-studio': 'studiokäytävällä', 'tehdas-ratapiha': 'pistoraiteen aidassa', 'tehdas-kaappi': 'Paahteen kulmalla',
  'satama-kontti': 'konttirivissä', 'satama-halli': 'varastohallin päädyssä', 'satama-kellohalli': 'kellohallin seinällä', 'satama-kaappi': 'laiturin kaapissa',
  'keskusta-tori': 'torin päädyssä', 'keskusta-kirjasto': 'kirjaston alikulussa', 'keskusta-kellohalli': 'kellohallin kujalla', 'keskusta-kaappi': 'torin sähkökaapissa', 'keskusta-palomuuri': 'kauppakujan palomuurissa', 'keskusta-kontit': 'festarikonteissa',
  'vesitorni-sailio': 'vesitornissa', 'vesitorni-muuri': 'mäen tukimuurissa', 'vesitorni-pumppaamo': 'pumppaamon kaapeissa',
};
const DISTRICT_WHERE = { haarala: 'Haaralassa', ratavarsi: 'Ratavarressa', tehdas: 'Tehdaskorttelissa', satama: 'Satamalaiturilla', keskusta: 'Torikadulla', vesitorni: 'Vesitorninmäellä' };
export const KNOWN_SPOTS = Object.keys(WHERE); // the walls on the map from the start; hidden places never appear in the collections
export const whereOf = (spot, district) => WHERE[spot] || DISTRICT_WHERE[district || SPOT_BY_ID[spot]?.district] || 'kaupungilla';
export const spotName = (id) => SPOT_BY_ID[id]?.name || id;
export const districtOf = (spot) => SPOT_BY_ID[spot]?.district || null;
export const districtOpen = (career, id) => { const d = DISTRICT_BY_ID[id]; return !!d && (d.chapter <= career.d.chapter || career.isUnlocked('districts', id)); };

// ---------- names in words: genitive, partitive, ablative of the writers ----------
const FORMS = {
  nappi: ['Napin', 'Nappia', 'Napilta'], sirkka: ['Sirkan', 'Sirkkaa', 'Sirkalta'], rosti: ['Rostin', 'Rostia', 'Rostilta'], poro: ['Poron', 'Poroa', 'Porolta'],
  utu: ['Utun', 'Utua', 'Utulta'], kuura: ['Kuuran', 'Kuuraa', 'Kuuralta'], kiisu: ['Kiisun', 'Kiisua', 'Kiisulta'], vorna: ['Vornan', 'Vornaa', 'Vornalta'],
  taiga: ['Taigan', 'Taigaa', 'Taigalta'], halla: ['Hallan', 'Hallaa', 'Hallalta'], rautio: ['Raution', 'Rautiota', 'Rautiolta'], hiisi: ['Hiiden', 'Hiittä', 'Hiideltä'],
  sumu: ['Sumun', 'Sumua', 'Sumulta'], myrsky: ['Myrskyn', 'Myrskyä', 'Myrskyltä'], virta: ['Virran', 'Virtaa', 'Virralta'], loimu: ['Loimun', 'Loimua', 'Loimulta'],
  tahka: ['Tähkän', 'Tähkää', 'Tähkältä'], kaamo: ['Kaamon', 'Kaamoa', 'Kaamolta'],
};
export const nameOf = (id) => NPCS[id]?.name || id;
export const genOf = (id) => FORMS[id]?.[0] || `${nameOf(id)}n`;
export const partOf = (id) => FORMS[id]?.[1] || nameOf(id);
export const fromOf = (id) => FORMS[id]?.[2] || nameOf(id);
export const onOf = (id) => fromOf(id).replace(/lt([aä])$/, 'll$1'); // "Kiisulla"
export const toOf = (id) => fromOf(id).replace(/lt[aä]$/, 'lle'); // "Kiisulle"

// ---------- small hand-drawn icons (stroke, 24 x 24) ----------
const ICONS = {
  tela: 'M4 5h13v5H4zM17 7.5h3v5h-8v3M12 15.5v5', kuppi: 'M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h2a2 2 0 0 1 0 5h-2M8 6c0-1 1-1 1-2M12 6c0-1 1-1 1-2', tori: 'M4 10l2-5h12l2 5M4 10v10h16V10M4 10c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0',
  tahti: 'M12 3l2.6 5.8 6.4.6-4.8 4.3 1.4 6.3L12 16.7 6.4 20l1.4-6.3L3 9.4l6.4-.6z', lehti: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 8h7M7 11.5h7M7 15h4', lippu: 'M6 21V4M6 5h11l-2.5 3.5L17 12H6', risti: 'M5 5l14 14M19 5L5 19', kello: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
};
export function ico(name, cls = '') { const s = document.createElementNS?.('http://www.w3.org/2000/svg', 'svg'); if (!s) return el('i'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `urk-ico ${cls}`); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICONS[name] || ICONS.tahti); s.append(p); return s; }

// ---------- small lines on the result ----------
// Every system says at most a line or two; the result shows the most important ones. say(out, { p: weight, cls, text } | { p, node })
export function say(out, line) { (out.city ||= []).push(line); return line; }
const MAX_LINES = 3;
onResultView(({ out, right }) => {
  const list = (out.city || []).slice().sort((a, b) => (b.p || 0) - (a.p || 0)).slice(0, MAX_LINES);
  if (!list.length) return;
  const box = el('div', 'urk-says');
  for (const l of list) box.append(l.node || el('p', `urk-say ${l.cls || ''}`, l.text));
  right.append(box);
});
