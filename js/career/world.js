// The career's fictional world: the city of Kivisatama, its districts and
// spots (legal walls and commissioned surfaces), the people and the chapters.
// Everything here is made up. Builders add to these registries from data files:
//   registerDistrict(d), registerSpot(districtId, s), registerNpc(n), registerChapter(c), registerSponsor(s), registerCrew(c)

export const CITY = { name: 'Kivisatama', sub: 'Rannikkokaupunki, jossa laillisia seiniä on enemmän kuin missään muualla.' , w: 1000, h: 640 };

// map space is 1000 x 640; r = rough radius of the district blob on the map
export const DISTRICTS = [];
export const DISTRICT_BY_ID = {};
export function registerDistrict(d) { if (DISTRICT_BY_ID[d.id]) return Object.assign(DISTRICT_BY_ID[d.id], d); d.spots ||= []; DISTRICTS.push(d); DISTRICT_BY_ID[d.id] = d; return d; }
export const SPOT_BY_ID = {};
export function registerSpot(districtId, s) { const d = DISTRICT_BY_ID[districtId]; if (!d) throw new Error(`no district ${districtId}`); s.district = districtId; d.spots.push(s); SPOT_BY_ID[s.id] = s; return s; }

[
  { id: 'haarala', name: 'Haarala', chapter: 1, x: 190, y: 170, r: 105, color: '#ff2d95', blurb: 'Lähiö kaupungin luoteiskulmassa. Nuorisotalon seinä on kaupungin vanhin laillinen seinä.' },
  { id: 'ratavarsi', name: 'Ratavarsi', chapter: 2, x: 420, y: 140, r: 95, color: '#7fd1ff', blurb: 'Pyörätunneleita ja betonia radan varrella. Täällä seinät vaihtuvat viikoittain.' },
  { id: 'tehdas', name: 'Tehdaskortteli', chapter: 4, x: 300, y: 400, r: 110, color: '#ff8a1e', blurb: 'Vanha punatiilinen kutomo, nyt studioita, panimo ja kaupungin kovimmat tilaustyöt.' },
  { id: 'satama', name: 'Satamalaituri', chapter: 3, x: 770, y: 470, r: 115, color: '#9be564', blurb: 'Kontit, nosturit ja meri. Satama Jam kokoaa crewit kerran kuussa.' },
  { id: 'keskusta', name: 'Torikatu', chapter: 5, x: 560, y: 300, r: 95, color: '#b06bff', blurb: 'Keskusta ja tori. Muraalit näkyvät tuhansille joka päivä, ja Valofestivaali valaisee ne.' },
  { id: 'vesitorni', name: 'Vesitorninmäki', chapter: 6, x: 830, y: 160, r: 90, color: '#f5c518', blurb: 'Kaupungin korkein kohta. Vesitornin kylkeen maalaa vain kuningas.' },
].forEach(registerDistrict);

// spots: wall = surface id from js/surfaces; dx, dy = offset from the district centre on the map
[
  ['haarala', { id: 'haarala-nuta', name: 'Nuorisotalon seinä', wall: 'buff', dx: -30, dy: -20, blurb: 'Valkoiseksi buffattu harjoitusseinä. Tästä kaikki alkaa.' }],
  ['haarala', { id: 'haarala-paja', name: 'Pajakoulu', wall: 'blocks', dx: 40, dy: 25, blurb: 'Raamin työpaja. Tenttipöytä, harjoitusseinät ja kahvinkeitin.' }],
  ['haarala', { id: 'haarala-pyora', name: 'Pyöräpajan rullaovi', wall: 'shutter', dx: 10, dy: 55, blurb: 'Haaralan pyöräpajan ovi. Tero haluaa siihen jotain näyttävää.' }],
  ['ratavarsi', { id: 'rata-tunneli', name: 'Pyörätunneli', wall: 'underpass', dx: -35, dy: 10, blurb: 'Kaupungin virallinen tunneliseinä. Kaikki saavat maalata, kukaan ei omista.' }],
  ['ratavarsi', { id: 'rata-aita', name: 'Työmaa-aita', wall: 'wood', dx: 35, dy: -20, blurb: 'Rakennustyömaan aita, jonka rakennuttaja antoi writereille.' }],
  ['ratavarsi', { id: 'rata-museo', name: 'Museoraiteet', wall: 'wagon', dx: 20, dy: 40, blurb: 'Rautatiemuseon vanha vaunu. Maalataan vain museon luvalla.' }],
  ['satama', { id: 'satama-kontti', name: 'Konttirivi', wall: 'container', dx: -40, dy: -10, blurb: 'Jamien kontit. Jokainen crew saa oman kyljen.' }],
  ['satama', { id: 'satama-halli', name: 'Varastohalli', wall: 'render', dx: 40, dy: 30, blurb: 'Rapattu hallin pääty meren puolella.' }],
  ['tehdas', { id: 'tehdas-tiili', name: 'Kutomon pääty', wall: 'brick', dx: -30, dy: -25, blurb: 'Punatiiliä sadan vuoden takaa. Pinta syö maalia.' }],
  ['tehdas', { id: 'tehdas-panimo', name: 'Panimon piha', wall: 'render', dx: 40, dy: 15, blurb: 'Kallioportin panimon sisäpiha. Tilaustyöt maksavat hyvin.' }],
  ['tehdas', { id: 'tehdas-studio', name: 'Studiokäytävä', wall: 'blocks', dx: -10, dy: 50, blurb: 'Harkkokäytävä studioiden välissä, luonnosten testipaikka.' }],
  ['keskusta', { id: 'keskusta-tori', name: 'Torin pääty', wall: 'render', dx: -25, dy: -15, blurb: 'Viisikerroksisen talon pääty torin laidalla.', needs: ['tikkaat'] }],
  ['keskusta', { id: 'keskusta-kirjasto', name: 'Kirjaston alikulku', wall: 'underpass', dx: 35, dy: 30, blurb: 'Valofestivaalin päälava on tämän alikulun suulla.' }],
  ['vesitorni', { id: 'vesitorni-sailio', name: 'Vesitornin säiliö', wall: 'tower', dx: 0, dy: -10, blurb: 'Kaupungin maamerkki. Kuninkaanseinä.', needs: ['tikkaat', 'suojain'] }],
  ['vesitorni', { id: 'vesitorni-muuri', name: 'Mäen tukimuuri', wall: 'blocks', dx: -45, dy: 35, blurb: 'Muuri portaiden vieressä. Täällä haastetaan.' }],
].forEach(([d, s]) => registerSpot(d, s));

// People. role: mentori, kilpailija, järjestäjä, tilaaja, crew, sponsori. writer = id in js/rivals/writers.js for battles.
export const NPCS = {};
export function registerNpc(n) { NPCS[n.id] = n; return n; }
[
  { id: 'raami', name: 'Raami', role: 'Mentori', color: '#e2d09e', bio: 'Maalannut Haaralassa kolmekymmentä vuotta. Pitää Pajakoulua ja keittää liian vahvaa kahvia.' },
  { id: 'sanni', name: 'Sanni', role: 'Nuorisotalon ohjaaja', color: '#7fd1ff', bio: 'Hoitaa Haaralan laillisen seinän luvat ja vuorot.' },
  { id: 'tero', name: 'Tero', role: 'Pyöräpajan omistaja', color: '#9be564', bio: 'Korjaa pyöriä ja tilaa ovelleen uuden kuvan joka kevät.' },
  { id: 'nappi', name: 'Nappi', role: 'Kilpailija', color: '#ff8a1e', writer: 'nappi', bio: 'Haaralan toinen toy. Nopea suustaan, hidas purkillaan.' },
  { id: 'rosti', name: 'Rosti', role: 'Kilpailija', color: '#ff6b6b', writer: 'rosti', bio: 'Fat cap -tagien ystävä.' },
  { id: 'utu', name: 'Utu', role: 'Kilpailija', color: '#b4b5b8', writer: 'utu', bio: 'Throw-upien hiljainen ammattilainen.' },
  { id: 'kiisu', name: 'Kiisu', role: 'Kilpailija', color: '#ff2d95', writer: 'kiisu', bio: 'Kuplakirjaimia ja kalligrafiaa.' },
  { id: 'vorna', name: 'Vorna', role: 'Kilpailija', color: '#45464a', writer: 'vorna', bio: 'Blockbusterit ja dubit, suorat kuin viivoitin.' },
  { id: 'halla', name: 'Halla', role: 'Arkkikilpailija', color: '#7fd1ff', writer: 'halla', bio: 'Kylmä Sivu -crewin keulahahmo. Haluaa samat seinät kuin sinä.' },
  { id: 'myrsky', name: 'Myrsky', role: 'Kilpailija', color: '#9b7fff', writer: 'myrsky', bio: 'Wildstylen mestari Tehdaskorttelista.' },
  { id: 'tahka', name: 'Tähkä', role: 'Kivisataman kuningas', color: '#f5c518', writer: 'tahka', bio: 'Hallitseva king. Vesitornin edellinen maalaaja.' },
  { id: 'jonna', name: 'Jonna Lehtiö', role: 'Satama Jamin järjestäjä', color: '#9be564', bio: 'Järjestää jamit, hankkii luvat ja pitää kahvit kuumana.' },
  { id: 'mirja', name: 'Mirja Saarela', role: 'Kulttuuritoimen tuottaja', color: '#f7f6f2', bio: 'Kaupungin muraalitilausten vastuuhenkilö.' },
  { id: 'aaro', name: 'Aaro Kuusela', role: 'Valofestivaalin johtaja', color: '#ff2d95', bio: 'Rakentaa joka syksy keskustaan valofestivaalin.' },
  { id: 'kallioportti', name: 'Kallioportin panimo', role: 'Tilaaja', color: '#d8ac3a', bio: 'Pieni panimo Tehdaskorttelissa. Tilaa etiketit ja seinät paikallisilta.' },
].forEach(registerNpc);

// Crews that can invite the player (chapter 3). leader = npc id.
export const CREWS = {};
export function registerCrew(c) { CREWS[c.id] = c; return c; }
[
  { id: 'yovuoro', name: 'Yövuoro', short: 'YVR', color: '#7fd1ff', perk: 'Jamien järjestäjät tuntevat teidät: jamipalkinnot +15 %.', perkKey: { jamMoney: 0.15 } },
  { id: 'savykartta', name: 'Sävykartta', short: 'SVK', color: '#ff2d95', perk: 'Värimestarit: kauppa myy erikoismaalit 10 % halvemmalla.', perkKey: { specialOff: 0.1 } },
  { id: 'betonikukat', name: 'Betonikukat', short: 'BTK', color: '#9be564', perk: 'Tilaustyöporukka: tilaustöistä maine +15 %.', perkKey: { tilausRep: 0.15 } },
  { id: 'kylmasivu', name: 'Kylmä Sivu', short: 'KSV', color: '#45464a', rival: true, perk: 'Hallan crew. Ei kutsu sinua.' },
].forEach(registerCrew);

// Sponsors (fictional brands). Signed at a rep level; give a monthly kit and a shop discount.
export const SPONSORS = {};
export function registerSponsor(s) { SPONSORS[s.id] = s; return s; }
[
  { id: 'routa', name: 'Routa Maalit', color: '#7fd1ff', rank: 3, perk: 'Matta- ja kiiltolinja 15 % halvemmalla, kuuden purkin paketti jokaisen luvun alussa.' },
  { id: 'hohka', name: 'Hohka Caps', color: '#ff8a1e', rank: 3, perk: 'Kaikki capit puoleen hintaan, capit kestävät 25 % pidempään.' },
  { id: 'kide', name: 'Kide Colors', color: '#ff2d95', rank: 4, perk: 'Neon, kromi ja candy 20 % halvemmalla, festivaaleille omat purkit.' },
  { id: 'kaira', name: 'Kaira Tools', color: '#9be564', rank: 4, perk: 'Välineet 25 % halvemmalla ja emulsiomaali kaksinkertaisena.' },
].forEach(registerSponsor);

// Chapters: { n, title, sub, district, intro: [[npc, line]...], finale: missionId, rankHint }
export const CHAPTERS = [];
export function registerChapter(c) { const i = CHAPTERS.findIndex((x) => x.n === c.n); if (i >= 0) CHAPTERS[i] = { ...CHAPTERS[i], ...c }; else CHAPTERS.push(c); CHAPTERS.sort((a, b) => a.n - b.n); return c; }
export const chapterByN = (n) => CHAPTERS.find((c) => c.n === n) || null;

// Routes through the career (chosen once in c4-00 "Risteys"), endings and district side chains. Data only, see docs/ura2-sopimus.md.
//   route:  { id, name, short, color, npc, pitch, body: [..], perk, when: cond, why, keys: { 4: 'rc-4-k', 5: .., 6: .., 7: .. }, order }
//   ending: { id, name, route?, order, when: cond, color, kicker, scene: [lines], epilogue: [lines], line, secret?, reward: effects }  lowest order that holds wins
//   chain:  { id, name, npc, district, color, blurb, missions: [ids], when?: cond, reward: effects }
export const ROUTES = [], ROUTE_BY_ID = {}, ENDINGS = [], ENDING_BY_ID = {}, CHAINS = [], CHAIN_BY_ID = {};
const into = (list, map, o) => { if (map[o.id]) return Object.assign(map[o.id], o); list.push(o); map[o.id] = o; list.sort((a, b) => (a.order ?? 50) - (b.order ?? 50)); return o; };
export const registerRoute = (r) => into(ROUTES, ROUTE_BY_ID, r);
export const registerEnding = (e) => into(ENDINGS, ENDING_BY_ID, e);
export const registerChain = (c) => into(CHAINS, CHAIN_BY_ID, c);
