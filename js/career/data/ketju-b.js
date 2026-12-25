// District side chains B: Pirkon runot, Telineiden takana, Kertun valokuvat. Ids sk-runot-*, sk-telineet-*, sk-valokuvat-*. See docs/ura2-sopimus.md.
import { registerMissions } from '../missions.js';
import { registerChain } from '../world.js';
import { registerEffect } from '../effects.js';
import { withBrief } from './brief.js';

const SIVU = { optional: true, lane: 'sivu' };
// reward.muisto: 'text'. A keepsake that only the result shows ("Sait"). reward.items would print it on the brief and spoil the ending.
registerEffect('muisto', (v, career, out) => { out.items.push(v); });

// ---------------------------------------------------------------------------------------------------------------
// Pirkon runot (Tehdaskortteli, chapters 4–6). Pirkko has words painted on the yard wall, one at a time. They are the
// first words of a poem somebody pencilled in the margin of a bus timetable; the corner with the last line is torn off.
// Never told to the player: the poet is Ossi. The clues: the pencil and the bus ticket in sk-runot-3, "kengät jalassa" in
// sk-runot-4 before anyone has read the poem aloud, the Friday books in sk-runot-8, the smell of hops in sk-runot-7.
// The choice in sk-runot-6 (mina | sina | me) picks the last word, the slip in the jar and the final picture.
// ---------------------------------------------------------------------------------------------------------------
registerChain({
  id: 'runot', name: 'Pirkon runot', npc: 'pirkko', district: 'tehdas', color: '#9b7fff', order: 40,
  missions: ['sk-runot-1', 'sk-runot-2', 'sk-runot-3', 'sk-runot-4', 'sk-runot-5', 'sk-runot-8', 'sk-runot-6', 'sk-runot-7'],
  text: 'Kirjakaupan pihaan syntyy runo, yksi sana kerrallaan.', blurb: 'Kirjakaupan pihaan syntyy runo, yksi sana kerrallaan.',
});
const RUNO = ['Kivi ei kysy tietä.', 'Lanka ei muista solmujaan.', 'Uni tulee sisään kengät jalassa.', 'Ukkonen pyytää anteeksi vasta aamulla.'];
const runoNote = (last) => ({ id: 'pirkonRuno', npc: 'pirkko', title: 'Pihan runo', text: [...RUNO, last].join(' ') });
// the ending of the chain: who shows up for the booklet depends on the career, the slip and the last picture on the picked line
const loppu = (lappu, kuva) => [
  ['mirja', 'Kulttuuritoimi osti vihkoja kymmenen. Kirjanpidossa lukee: runo, yksi kappale.', { route: 'muraali' }],
  ['pirkko', 'Rasmus Hovi kysyi, mahtuuko takakanteen logo. Mä sanoin, että siinä on jo hiljaisuus.', { route: 'valo' }],
  ['halla', 'Mä ostin yhden. Tasarahalla.', { route: 'puhdas' }],
  ['@crew', 'Kontissa on yksi vihko. Siinä on jo kahvia.', { route: 'crew' }],
  ['', `Purkin pohjalla on enää yksi lappu. Bussilipun takana, lyijykynällä: ${lappu}`],
  ['pirkko', 'Mä haistoin sen. Paperi ei osaa valehdella.'],
  ['', kuva],
];

registerMissions([
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-1', chapter: 4, type: 'tilaus', title: 'Raskas sana', giver: 'pirkko', client: 'pirkko', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Pirkko Lind lukee tageja kuin runoja. Nyt hän haluaa kokeilla toisin päin: runon Sivupinon pihaseinään, yhden sanan kerrallaan, ja kirjainten pitää kuulostaa sanalta. Ensimmäinen on KIVI.',
    intro: [
      ['pirkko', 'Sun tagissa on muutama veto. Mä oon lukenut paksuja romaaneja, joissa tapahtuu vähemmän.'],
      ['pirkko', 'Mä haluan runon pihaan, sana kerrallaan. Ensimmäinen on KIVI. Kun mä luen sen, polvien pitää notkahtaa.'],
      ['raami', 'Raskas kirjain seisoo leveällä jalalla. Paino alas, reiät pieniksi, 3D maata kohti.'],
    ],
    win: [
      ['pirkko', 'Postinkantaja kiersi sen. Kaukaa.'],
      ['', 'Pirkko nostaa hyllystä kirjan, haistaa sitä ja laittaa hinnaksi kaksi euroa.'],
      ['pirkko', 'Mä haistan ne kaikki. Paperi ei osaa valehdella.'],
    ],
    lose: [['pirkko', 'Tämä on hohkakiveä. Kaunista, mutta se kelluu. Tehdään painavampi.']],
    requires: { missions: ['c4-10'] },
    skills: { d3: 1, kirjain: 1 },
    params: {
      wall: 'brick', seed: 8411, prove: ['d3'], theme: 'Sana KIVI: leveä jalka, pienet reiät, paksut rungot ja 3D alaspäin.',
      client: { name: 'Kirjakauppa Sivupino', colors: ['g3', 'g0'], size: 'pihan puoleinen tiiliseinä, noin 3 x 2 m', minScore: 6.0,
        wants: [['Kirjaimet näyttävät painavilta', 'muoto', 6.0], '3D painaa maata kohti', 'Ei koristeita. Kivi ei pukeudu.'] },
    },
    constraints: { timeMin: 18, maxColors: 4 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 90, rep: 24, rel: { pirkko: 1 } }, penalty: { money: 22, rep: 7 },
  },
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-2', chapter: 4, type: 'jury', title: 'Lanka ei katkea', giver: 'pirkko', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Toinen sana on LANKA, ja se maalataan kutomon käytävään, missä lankaa kelattiin sata vuotta. Ohut viiva, pitkät vedot, niin vähän katkoja kuin käsi sallii. Leena Aho pitää ovea auki.',
    intro: [
      ['aho', 'Täällä kävi sata konetta yhtä aikaa. Kun yksi lanka katkesi, koko sali hiljeni. Sitä pelättiin.'],
      ['pirkko', 'LANKA. Kuten kukaan ei ole vielä sanonut: ohut viiva on rohkeutta, jota ei ole täytetty.'],
      ['raami', 'Ohut cap, koko käsivarsi, ja katse siihen, mihin olet menossa. Jos katsot suutinta, viiva tärisee.'],
      ['pirkko', 'KIVI on muuten paikallaan. Mä pölytin sen aamulla.', { score: { 'sk-runot-1': 7.5 } }],
    ],
    win: [
      ['aho', 'Mun mummo oli täällä kelaajana. Se olisi seurannut tuota sormella alusta loppuun.'],
      ['pirkko', 'Kaksi sanaa, ja asiakkaat kysyy jo kolmatta. Kirjoja ne ei ole ikinä kysyneet noin.'],
    ],
    lose: [['aho', 'Katkesi. Koko sali hiljeni.'], ['raami', 'Yksi hengitys, yksi veto. Lepää kirjainten välissä, älä niiden sisällä.']],
    requires: { missions: ['sk-runot-1', 'c4-14'] },
    skills: { viiva: 2 },
    params: { wall: 'blocks', seed: 8412, minScore: 6.0, criteria: { flow: 5.8 }, prove: ['clean'], theme: 'Sana LANKA ohuella viivalla: ei filliä, pitkät vedot, mahdollisimman vähän katkoja.' },
    constraints: { timeMin: 16, maxColors: 2 },
    estimateCans: [1, 2],
    reward: { money: 70, rep: 22, rel: { pirkko: 1 }, items: [{ cap: 'superskinny', n: 2 }] }, penalty: { money: 18, rep: 7 },
  },
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-3', chapter: 5, type: 'jam', title: 'Purkki auki', giver: 'pirkko', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Sivupinon tiskillä on lasipurkki, johon asiakkaat jättävät sanoja. Pirkko nostaa niistä yhden, ja koko studiokäytävä maalaa saman sanan. Samat viisi kirjainta, neljä kättä.',
    intro: [
      ['pirkko', 'Mä laitoin tiskille purkin ja lapun: jätä sana. Kaksi viikkoa, kaksisataa sanaa ja kolme nappia.'],
      ['pirkko', 'Yhdessä luki pelkkä EI. Tikkukirjaimilla. Mulla on aavistus, ketä siitä pitää kiittää.', { rel: { halla: 0 } }],
      ['pirkko', 'Viidessä luki {crewShort}. Sama käsiala kaikissa. Kerro terveisiä.', { crew: true }],
      ['', 'Pirkko nostaa lapun. ODOTA. Lyijykynällä, vanhan bussilipun taakse, siistillä käsialalla.'],
    ],
    win: [
      ['kiisu', 'Neljä kertaa ODOTA, enkä mä malttanut odottaa edes oman fillin kuivumista!'],
      ['pirkko', 'Sama sana, ja jokainen teistä odottaa eri asiaa. Tuon mä painatan kirjanmerkkiin.'],
      ['', 'Pirkko ei laita bussilippua takaisin purkkiin. Hän laittaa sen taskuun.'],
    ],
    lose: [['pirkko', 'Sinä et odottanut. Sinä kiirehdit. Luetaan sana uudestaan ja hitaammin.']],
    requires: { missions: ['sk-runot-2', 'c5-03'] },
    params: { wall: 'blocks', writers: ['kiisu', 'utu', 'vorna'], limitMin: 12, theme: 'ODOTA', seed: 8513, place: 2, minScore: 6.5, winBonus: { money: 40, rep: 8 } },
    estimateCans: [2, 4],
    reward: { money: 110, rep: 28, rel: { pirkko: 1, kiisu: 1 } }, penalty: { money: 28, rep: 9 },
  },
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-4', chapter: 5, type: 'jury', title: 'Unen paikka', giver: 'pirkko', district: 'tehdas', spot: 'tehdas-panimo',
    brief: 'Kolmas sana on UNI. Kirjakaupan pihalla on liian valoisaa, joten Ossi lainaa panimon varjoisan seinän. Kirjainten pitää nojata toisiinsa niin kuin iltabussissa nojataan ikkunaan.',
    intro: [
      ['pirkko', 'UNI. Kolme kirjainta, joista yksikään ei jaksa seistä yksin. Pehmeät reunat, väri joka vajoaa toiseen.'],
      ['ossi', 'Tässä seinässä on aina kahdeksan astetta. Hyvä uni ja hyvä lager tarvitsee samat olot.'],
      ['raami', 'Häivytä kaukaa ja vie käsi reunan yli ennen kuin nostat sormen. Uni ei ala rajasta.'],
    ],
    win: [
      ['pirkko', 'Mä haukottelin. Siinä on arvostelu.'],
      ['ossi', 'Tuo on tullut sisään kengät jalassa. Juuri noin se menee.'],
      ['', 'Ossi katsoo seinää vielä, kun tynnyrit on jo viety sisään.'],
    ],
    lose: [['pirkko', 'Tämä on hereillä. Kulmat kuuntelee. Tehdään pehmeämpi.']],
    requires: { missions: ['sk-runot-3', 'c5-08'] },
    skills: { fade: 2 },
    params: { wall: 'render', seed: 8514, minScore: 6.5, criteria: { vari: 6.2 }, prove: ['fade'], theme: 'Sana UNI: pyöreät kirjaimet nojaavat toisiinsa, ja vähintään kaksi väriä häivyttyy toisiinsa.' },
    constraints: { timeMin: 20, minColors: 3, maxColors: 6 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 130, rep: 32, rel: { pirkko: 1, ossi: 1 } }, penalty: { money: 32, rep: 10 },
  },
].map(withBrief));

registerMissions([
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-5', chapter: 5, type: 'battle', title: 'Kahden metrin riita', giver: 'pirkko', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Ossi haluaa UNEN oluensa etikettiin, ja Pirkko sanoi ei. Nyt he seisovat pihalla ja puhuvat toisilleen sinun kauttasi. Seuraava sana on UKKONEN, ja Myrsky on kuullut siitä.',
    intro: [
      ['pirkko', 'Sano Ossille, että runosta ei oteta yhtä riviä irti. Siitä on jo kerran otettu.'],
      ['ossi', 'Sano Pirkolle, että mä seison kahden metrin päässä.'],
      ['pirkko', 'Mä en ole eläissäni riidellyt, enkä siksi tiennyt, miltä UKKONEN kuulostaa. Nyt mä tiedän. Maalaa heti, ennen kuin mä lepyn.'],
      ['myrsky', 'Ukkonen tässä korttelissa, eikä kukaan kysynyt multa? Purkki käteen. Katsotaan, kumman taivas repeää.', { noFlag: 'myrskyAlly' }],
      ['myrsky', 'Me ollaan samaa säärintamaa, sinä ja minä. Siksi mä en anna tätä sulle ilmaiseksi.', { flag: 'myrskyAlly' }],
    ],
    win: [
      ['myrsky', 'Se jyrisi. Mä jäin sateeseen omassa korttelissani. Hattu päästä.'],
      ['ossi', 'Sano Pirkolle, että se on hieno.'],
      ['pirkko', 'Sano Ossille, että mä kuulin. Ja että sen ovi on auki ja mallas kastuu.'],
    ],
    lose: [['myrsky', 'Tihkua. Kaunista tihkua. Tule takaisin, kun taivas on musta.'], ['pirkko', 'Mä ehdin leppyä. Onneksi Ossi on yhä pihalla.']],
    requires: { missions: ['sk-runot-4', 'c5-12'] },
    params: { rival: 'myrsky', wall: 'brick', seed: 8515, limitMin: 12, mustWin: true },
    estimateCans: [3, 5],
    reward: { money: 120, rep: 34, lossRep: 6, rel: { pirkko: 1, myrsky: 1 } }, penalty: { money: 30, rep: 10 },
  },
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-8', chapter: 5, type: 'luonnos', title: 'Kämmenen kokoinen seinä', giver: 'ossi', district: 'tehdas', spot: 'tehdas-panimo',
    brief: 'Etiketti tarvitsee yhden kirjaimen, eikä Ossi enää kysy riviä keneltäkään. Hän pyytää tagisi ensimmäisen kirjaimen kuudella eri tavalla ja kertoo samalla enemmän kuin aikoi.',
    intro: [
      ['ossi', 'Sun tagin eka kirjain. Se on sun, joten kenenkään ei tarvitse suuttua. Piirrä kuusi, mä valitsen yhden.'],
      ['ossi', 'Mä oon ostanut Pirkolta kirjan joka perjantai seitsemäntoista vuotta. Niitä on kohta yhdeksänsataa.'],
      ['ossi', 'Mä oon lukenut niistä neljä. Älä kerro sille.'],
    ],
    win: [
      ['ossi', 'Tuo kolmas. Se on kuin humalan käpy, joka on juuri päättänyt aueta.'],
      ['ossi', 'Mulla on tuolla etikettikone, joka seisoo puolet viikosta. Kai sillä voisi painaa muutakin. Paperia. Jos joku pyytäisi.'],
    ],
    lose: [['ossi', 'Nämä on kaikki sama kirjain eri päivänä. Mulla on kuusi tynnyriä, ja jokainen niistä on eri mieltä asioista.']],
    requires: { missions: ['sk-runot-5'], tools: ['blackbook'] },
    skills: { kirjain: 2 },
    params: { task: 'kirjain6', pages: 2, minScore: 6.5 },
    reward: { money: 30, rep: 16, rel: { ossi: 2 }, items: [{ can: 'm1', line: 'chrome', n: 1 }] }, penalty: { money: 0, rep: 4 },
  },
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-6', chapter: 6, type: 'valinta', title: 'Revitty kulma', giver: 'pirkko', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Pirkko on sulkenut kaupan keskellä päivää ja laittanut kaksi kuppia tiskille. Kuppien välissä on linja-auton talviaikataulu, jonka reuna on täynnä lyijykynää.',
    params: {
      goal: 'Kuule, mistä sanat ovat tulleet, ja sano viimeinen rivi',
      ask: 'Miten runo loppuu?',
      lead: 'Pirkko maalauttaa pihaan sen sanan, jolla rivi alkaa.',
      scene: [
        ['pirkko', 'Tämä tuli kirjalaatikon pohjalla seitsemäntoista vuotta sitten. Joku on odottanut bussia ja kirjoittanut reunaan.'],
        ['', 'Kivi ei kysy tietä. Lanka ei muista solmujaan. Uni tulee sisään kengät jalassa. Ukkonen pyytää anteeksi vasta aamulla.'],
        ['', 'Viides rivi puuttuu. Kulma on revitty pois.'],
        ['pirkko', 'Mä ostan jokaisen laatikon avaamatta. Kaikki luulee, että mä rakastan kirjoja. Mä etsin tuota kulmaa.'],
        ['pirkko', 'Viime viikolla mä katsoin reunaa kunnolla. Se on siisti. Sitä ei revitty vahingossa, vaan joku tuli toisiin ajatuksiin.'],
        ['pirkko', 'Mä oon kokeillut siihen neljääkymmentä loppua, ja ne kuulostaa kaikki multa. Miten se sun mielestä menee?'],
      ],
      options: [
        { id: 'mina', name: 'Minä jäin vielä hetkeksi.', short: 'M', color: '#f5c518', body: ['Bussi tuli ja meni. Joku istui yhä penkillä.'], perk: 'Pihaan maalataan MINÄ',
          set: { note: runoNote('Minä jäin vielä hetkeksi.') }, line: 'Viides rivi: Minä jäin vielä hetkeksi.',
          after: [['pirkko', 'Niin. Koko runon ajan mä oon ajatellut, että se nousi bussiin.'], ['pirkko', 'Entä jos ei noussut.']] },
        { id: 'sina', name: 'Sinä tulit kävellen.', short: 'S', color: '#ff2d95', body: ['Neljä riviä odotusta, ja sitten joku, joka ei tarvinnut bussia.'], perk: 'Pihaan maalataan SINÄ',
          set: { note: runoNote('Sinä tulit kävellen.') }, line: 'Viides rivi: Sinä tulit kävellen.',
          after: [['', 'Pirkko lukee rivin ääneen kahdesti. Toisella kerralla hän katsoo ulos.'], ['pirkko', 'Siihen ei saa lisätä mitään. Mä yritin jo.']] },
        { id: 'me', name: 'Me myöhästyttiin yhdessä.', short: 'ME', color: '#9be564', body: ['Kaksi ihmistä, yksi pysäkki eikä mitään kiirettä.'], perk: 'Pihaan maalataan ME',
          set: { note: runoNote('Me myöhästyttiin yhdessä.') }, line: 'Viides rivi: Me myöhästyttiin yhdessä.',
          after: [['', 'Pirkko nauraa, eikä oikein pääse siitä irti.'], ['pirkko', 'Seitsemäntoista vuotta mä oon lukenut tätä surullisena.']] },
      ],
    },
    requires: { missions: ['sk-runot-5', 'c6-05'] },
    reward: { money: 0, rep: 14, rel: { pirkko: 1 } },
  },
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-7', chapter: 6, type: 'tilaus', title: 'Viides sana', giver: 'pirkko', client: 'pirkko', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Runon viimeinen sana tulee pihaseinän keskelle, isoimmaksi kaikista. Seinistä tehdään vihko, ja sen neljä ensimmäistä sivua on jo painettu panimon etikettikoneella. Viides sivu odottaa sinua.',
    intro: [
      ['pirkko', 'Neljä sanaa mä osasin neuvoa. Painava, ohut, uninen, vihainen. Tästä mä en tiedä, miltä se kuulostaa.'],
      ['pirkko', 'Joten tee se omalla käsialallasi. Niin kuin tagisi, mutta niin isona, että sen lukee pihan toiselta puolelta.'],
      ['ossi', 'Mä painan ne etikettipaperille. Kestää kosteutta. Haisee tietysti humalalta, sille mä en voi mitään.'],
      ['raami', 'Nyt kukaan ei kerro, mitä kirjainten pitää tehdä. Se on vaikein tilaus, mitä on.'],
    ],
    win: loppu('Ei se noin mennyt. Jätä se silti.', 'Seuraavana aamuna kirjakaupan tiskillä on kaksi kuppia.'),
    lose: [['pirkko', 'Tämä on hieno, mutta se on jonkun toisen käsialaa. Mä kysyin sulta.']],
    requires: { missions: ['sk-runot-6', 'c6-09'] },
    skills: { kirjain: 3, sommittelu: 2 },
    params: {
      wall: 'brick', seed: 8617, prove: ['outline', 'letters'], theme: 'Runon viimeinen sana omalla tyylilläsi, pihaseinän suurimpana.',
      client: { name: 'Kirjakauppa Sivupino', size: 'pihaseinän keskikohta, noin 5 x 3 m', minScore: 7.0,
        wants: [['Sana luetaan pihan toiselta puolelta', 'muoto', 6.8], ['Oma käsiala, ei kenenkään toisen', 'omap', 6.0], 'Tila ympärillä jää rauhaan'] },
    },
    variants: [
      { when: { picked: { 'sk-runot-6': 'mina' } }, params: { theme: 'Sana MINÄ omalla tyylilläsi, pihaseinän suurimpana.' },
        win: loppu('Ei se noin mennyt. Mutta mä jäin kyllä.', 'Perjantaina Ossi tulee ostamaan kirjan. Kauppa menee kiinni kuudelta. Valo palaa vielä yhdeksältä.') },
      { when: { picked: { 'sk-runot-6': 'sina' } }, params: { theme: 'Sana SINÄ omalla tyylilläsi, pihaseinän suurimpana.' },
        win: loppu('Ei se noin mennyt. Mutta noin sen olisi pitänyt.', 'Panimon ovi aukeaa. Ossi tulee pihan yli. Kävellen.') },
      { when: { picked: { 'sk-runot-6': 'me' } }, params: { theme: 'Sana ME omalla tyylilläsi: kaksi kirjainta, koko seinän korkeus.' },
        win: loppu('Ei se noin mennyt. Olisipa mennyt.', 'Maanantaina kirjakauppa aukeaa vartin myöhässä. Panimo myös.') },
    ],
    constraints: { timeMin: 24, minColors: 3, maxColors: 7 },
    estimateCans: [5, 8], consumes: { hanskat: 1 },
    reward: { money: 190, rep: 42, rel: { pirkko: 2, ossi: 1 }, flags: { pirkonKirja: true }, muisto: 'Vihko: Pihan runo, numero yksi' }, penalty: { money: 48, rep: 13 },
  },
].map(withBrief));

// ---------------------------------------------------------------------------------------------------------------
// Telineiden takana (Torikatu, chapters 5–6). Five autumns ago Halla sent the festival its best sketch and forgot to sign it.
// The main wall went to the next one. She has built the scaffolds ever since and painted a main wall of her own every autumn
// behind the canvas, over her own previous one. No pity: she checks your bolts twice, and that is what changes in the end.
// The borrowed wrench of sk-telineet-1 comes back in sk-telineet-7. Choice sk-telineet-6 (kerro | pida), flag hallaLuonnos.
// Halla's lines read the relationship, c3-05, the route and paalleMaalattu, so it works with a friend and with a rival.
// ---------------------------------------------------------------------------------------------------------------
registerChain({
  id: 'telineet', name: 'Telineiden takana', npc: 'halla', district: 'keskusta', color: '#7fd1ff', order: 50,
  missions: ['sk-telineet-1', 'sk-telineet-2', 'sk-telineet-8', 'sk-telineet-3', 'sk-telineet-4', 'sk-telineet-5', 'sk-telineet-6', 'sk-telineet-7'],
  text: 'Yövuoroja festivaalin nurjalla puolella, kiintoavain kädessä.', blurb: 'Yövuoroja festivaalin nurjalla puolella, kiintoavain kädessä.',
});

registerMissions([
  {
    ...SIVU, chain: 'telineet', id: 'sk-telineet-1', chapter: 5, type: 'tarina', title: 'Kaksi kierrosta', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kontit',
    brief: 'Valofestivaalin yövuorosta puuttuu yksi pari käsiä. Aaro lupaa palkan, kahvin ja syksyn kauneimman näkymän. Hän unohtaa mainita, että näkymä on toisella puolella.',
    params: {
      goal: 'Tee yövuoro telineen takana',
      scene: [
        ['', 'Kello kaksi yöllä. Torin puolella palaa sata lamppua, telineen takana yksi. Halla on kääntänyt sen niin, että se osuu pulttiin.'],
        ['halla', 'Mä varasin sulle avaimen, jonka varsi on ehjä. Se on lainassa.', { rel: { halla: 3 } }],
        ['halla', 'Mä pyysin Aarolta jonkun, jolla on kädet. Se lähetti sut. Avain on lainassa.', { relBelow: { halla: 3 } }],
        ['halla', 'Kaksi kierrosta yli sormitiukan. Ei kolmea. Kolmas syö kierteen, ja sen huomaa vasta, kun joku on ylhäällä.'],
        ['', 'Kiristät kaksitoista pulttia. Halla tarkistaa ne. Sitten hän tarkistaa ne uudestaan.'],
        ['halla', 'Yhdeksäs oli löysä. Mä tarkistan kaikkien pultit kahdesti. Se ei ole epäluottamusta, se on painovoima.'],
        ['', 'Tauolla hän kaataa termoksesta kahvia ja pitää kuppia kaksin käsin, kunnes se on jäähtynyt. Sitten hän kaataa sen viemäriin.'],
        ['vorna', 'Viides syksy sillä. Se on pystyttänyt pääseinän joka kerta ja saanut maalata sen ei kertaakaan. Kysy siltä joskus, miksi.'],
        ['halla', 'Mä kuulin. Sun kymmenes on löysä, Vorna.'],
      ],
      after: 'Yövuoro tehty. Kiintoavain jäi sinulle lainaan.',
    },
    requires: { missions: ['c5-04'] },
    reward: { money: 30, rep: 8, items: [{ tool: 'hanskat', n: 2 }] },
  },
  {
    ...SIVU, chain: 'telineet', id: 'sk-telineet-2', chapter: 5, type: 'tilaus', title: 'Nosturi lukee', giver: 'halla', client: 'halla', district: 'keskusta', spot: 'keskusta-kontit',
    brief: 'Festivaalin kontit nostetaan yöllä. Nosturin kuljettaja lukee merkit ylhäältä, pimeässä ja sateessa. Halla tarvitsee kontin kylkeen merkinnän, jota ei voi lukea väärin: TORI 5.',
    intro: [
      ['halla', 'Kaksi vuotta sitten joku maalasi vitosen, joka näytti ässältä. Neljäsataa kiloa lamppuja lähti satamaan. Ne löytyi laivasta.'],
      ['halla', 'Sana TORI ja numero viisi. Tummaa vasten vaaleaa, reunat puhtaat, tilaa ympärille. Ei koristeita.'],
      ['vorna', 'Mä mittaan ne. Mä en epäile sua, mä mittaan kaiken. Mä mittasin aamulla puuron.'],
    ],
    win: [
      ['', 'Nosturi pysähtyy hetkeksi kontin yläpuolelle. Radio rahisee: tori, viisi, selvä.'],
      ['halla', 'Se ei kysynyt mitään. Parempaa palautetta täällä ei saa.'],
    ],
    lose: [['halla', 'Nosturi kysyi, onko tuo viisi. Se riittää. Uudestaan.']],
    requires: { missions: ['sk-telineet-1', 'c5-06'] },
    skills: { outline: 2, kirjain: 2 },
    params: {
      wall: 'container', seed: 8522, prove: ['outline', 'clean'], theme: 'Merkintä TORI 5: iso, suora ja luettava ylhäältä pimeässä.',
      client: { name: 'Festivaalin telineporukka', colors: ['g7', 'g0'], size: 'kontin pitkä kylki, noin 6 x 2 m', minScore: 6.5,
        wants: [['Luetaan kolmenkymmenen metrin päästä', 'muoto', 6.5], ['Keskellä ja suorassa, ilmaa ympärillä', 'sommittelu', 6.0], 'Ei koristeita'] },
    },
    constraints: { timeMin: 18, maxColors: 3 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 130, rep: 30 }, penalty: { money: 32, rep: 9 },
  },
  {
    ...SIVU, chain: 'telineet', id: 'sk-telineet-8', chapter: 5, type: 'battle', title: 'Vatupassi', giver: 'vorna', district: 'keskusta', spot: 'keskusta-kaappi',
    brief: 'Yövuoron tauko on lyhyt, ja Vorna haluaa tietää, kumpi vetää suoremman viivan ilman viivainta. Hänellä on vatupassi mukana. Hänellä on se aina mukana.',
    intro: [
      ['vorna', 'Festivaalin kaappi, kumpikin yhden kyljen. Häviäjä hakee koko vuorolle lihapiirakat.'],
      ['halla', 'Mulle ilman kurkkua.'],
      ['', 'Utu ei sano mitään, mutta nostaa kaksi sormea.'],
    ],
    win: [['vorna', 'Kupla on keskellä. Mä tarkistin sen molemmin päin.'], ['vorna', 'Kaksi, yksi ilman kurkkua. Mitä sulle?']],
    lose: [['vorna', 'Puoli astetta vinossa. Grilli on kulman takana. Ota kuitti.']],
    requires: { missions: ['sk-telineet-2', 'c5-07'] },
    params: { rival: 'vorna', wall: 'kaappi', seed: 8528, limitMin: 10, mustWin: true },
    estimateCans: [2, 4],
    reward: { money: 95, rep: 27, lossRep: 5, rel: { vorna: 1 } }, penalty: { money: 24, rep: 8 },
  },
  {
    ...SIVU, chain: 'telineet', id: 'sk-telineet-3', chapter: 5, type: 'apurina', title: 'Kylmät kädet', giver: 'halla', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Valokangas on pingotettu kellohallin päädyn eteen, ja kaupunki katsoo sitä edestä. Halla nostaa kankaan reunaa. Takana on seinä, jota telineporukka on maalannut viisi syksyä, luvalla ja ilman yhtäkään nimeä.',
    intro: [
      ['halla', 'Lupa on kiinteistöltä, kirjallisena. Ehtoja on kaksi. Ei nimiä, eikä kukaan kysy, kuka teki.'],
      ['halla', 'Pidä kuppia. Älä juo, se on pahaa. Se on käsiä varten.'],
      ['halla', 'Purkki takin sisään siksi aikaa. Kylmä maali sylkee. Mä teen luonnoksen ja hopean. Sä teet loput.'],
    ],
    win: [
      ['halla', 'Varjo on tasainen. Sä odotit, että sormet lämpenee. Useimmat ei odota.'],
      ['', 'Utu näyttää peukkua. Vornan mukaan se on Utun pisin puheenvuoro tänä syksynä.'],
    ],
    lose: [['halla', 'Viiva tärisi. Se ei ole taito, se on lämpötila. Kuppi käteen ja uudestaan.']],
    requires: { missions: ['sk-telineet-2', 'c5-08'] },
    params: { lesson: 'p3-dub', minScore: 68, with: 'halla', player: [2, 3], skill: { outline: 2 }, note: 'Kylmä purkki sylkee ja kylmä käsi painaa liikaa. Lämmitä molemmat ennen outlinea.' },
    reward: { money: 25, rep: 16, rel: { halla: 1 } },
  },
].map(withBrief));

registerMissions([
  {
    ...SIVU, chain: 'telineet', id: 'sk-telineet-4', chapter: 5, type: 'jury', title: 'Kaksi metriä nimetöntä', giver: 'halla', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Kankaan takana on kaksi metriä tiiltä, ja se on sinun. Sääntö on sama kaikille: ei tagia, ei crewin nimeä, ei mitään, mistä tekijän tunnistaa. Sana on YÖ.',
    intro: [
      ['vorna', 'Uusin maalaa oikeaan reunaan, vanhin vasempaan. Mä en sano, kuka se on. Sitä ei saa kysyä, ja sä meinasit juuri.'],
      ['halla', 'Jos joku tunnistaa sut tästä, sä hävisit.'],
      ['halla', 'Sä oot maalannut ilman nimeä ennenkin. Silloin mä pyysin sitä väärästä syystä.', { flag: 'nimeton' }],
      ['halla', 'Sun nimi on nyt joka lavalla. Katsotaan, mitä jää, kun sen ottaa pois.', { route: 'valo' }],
      ['raami', 'Tumma tiili syö värin. Valkoinen pohja ensin, hehku vasta sen päälle.'],
    ],
    win: [
      ['', 'Vasemmassa reunassa maali on paksua kuin kaarna. Halla painaa siihen kynnen. Viisi väriä päällekkäin, yksi joka syksyltä.'],
      ['', 'Sama käsi, sama kohta, aina oman edellisen päälle. Viereen on liidulla merkitty mitat: kaksitoista kertaa viisi. Torin pääty.'],
      ['halla', 'Ne on harjoituksia.'],
    ],
    lose: [['vorna', 'Tuosta tunnistaa sut nosturiin asti. Uudestaan, ja vähemmän sinua.']],
    requires: { missions: ['sk-telineet-3', 'c5-13'] },
    skills: { fade: 2, erikois: 1 },
    params: { wall: 'yotiili', seed: 8524, minScore: 6.8, criteria: { vari: 6.5 }, prove: ['layers'], theme: 'Sana YÖ ilman tagia ja allekirjoitusta: vaalea pohja ja hehkuvat kirjaimet tummalle tiilelle.' },
    constraints: { timeMin: 22, minColors: 3 },
    estimateCans: [5, 8], consumes: { hanskat: 1 },
    reward: { money: 140, rep: 36 }, penalty: { money: 35, rep: 11 },
  },
  {
    ...SIVU, chain: 'telineet', id: 'sk-telineet-5', chapter: 6, type: 'jam', title: 'Purkuyö', giver: 'vorna', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Festivaali on ohi, ja yhdessä yössä kaikki puretaan. Ennen kuin kangas lasketaan, telineporukka maalaa sen taakse vielä kerran. Nimet on kielletty, joten kaikki maalaavat saman sanan.',
    intro: [
      ['aaro', 'Kaksikymmentätuhatta ihmistä! Missä Halla on? Mä haluaisin kiittää sitä, mutta se on aina jonkin takana!'],
      ['', 'Halla irrottaa pultteja samassa järjestyksessä kuin hän ne laittoi.'],
      ['vorna', 'Purkuyön sana on aina PULTTI. Häviäjä kantaa painot. Neljäkymmentä kappaletta, kaksikymmentäviisi kiloa kappale.'],
      ['kajo', 'Täällä on yövuoro, eikä Yövuorolle sanottu mitään. Mä toin oman termoksen. Mä juon sen.', { crew: 'yovuoro' }],
    ],
    win: [
      ['utu', 'Hyvä pultti.'],
      ['vorna', 'Utu puhui. Merkitkää päivä muistiin.'],
      ['', 'Halla alkaa kantaa painoja, vaikka ei hävinnyt. Kannat hänen vieressään. Siitä ei puhuta.'],
    ],
    lose: [['halla', 'Painot on tuolla. Nosta jaloilla, älä selällä.']],
    requires: { missions: ['sk-telineet-4', 'c6-01'] },
    params: { wall: 'yotiili', writers: ['halla', 'vorna', 'utu'], limitMin: 12, theme: 'PULTTI', seed: 8625, place: 2, minScore: 7.0, winBonus: { money: 50, rep: 10 } },
    estimateCans: [3, 5],
    reward: { money: 150, rep: 34, rel: { utu: 1, vorna: 1 } }, penalty: { money: 38, rep: 10 },
  },
  {
    ...SIVU, chain: 'telineet', id: 'sk-telineet-6', chapter: 6, type: 'valinta', title: 'Paras luonnos', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kontit',
    brief: 'Aaro maksaa purkuyön palkat toimistokontissaan. Tuolin yläpuolella on kehystetty luonnos, eikä sen kulmassa ole nimeä. Olet nähnyt sen käden ennenkin.',
    params: {
      goal: 'Käy hakemassa palkka ja katso, mitä Aaron seinällä on',
      ask: 'Aaro kysyy: tunnetko sä tän käden?',
      lead: 'Halla pyysi, ettet kerro. Aaro on kysynyt samaa viisi syksyä.',
      scene: [
        ['', 'Katsot kehystä vähän liian pitkään.'],
        ['aaro', 'Ai se! Se tuli ensimmäisenä syksynä! Paras luonnos, jonka mä oon ikinä saanut, eikä kukaan ollut allekirjoittanut sitä!'],
        ['aaro', 'Mä huusin koko torille, että kenen tämä on. Kukaan ei vastannut. Pääseinä meni seuraavalle, ja mä ostin kehykset.'],
        ['', 'Luonnoksen reunassa on mitat: kaksitoista kertaa viisi. Samat numerot, sama käsiala kuin liidulla kankaan takana.'],
        ['', 'Halla istuu telinevarastolla ja lajittelee pultteja purkkeihin. Hän ei nosta katsetta.'],
        ['halla', 'Mä kuulin, kun se huusi. Mulla oli pultti kesken. Kun mä sain sen kiinni, se oli jo kysynyt seuraavalta.'],
        ['halla', 'Mä olin yhdeksäntoista. Mä luulin, että käsiala riittää nimeksi.'],
        ['halla', 'Sä oot kerran maalannut mun työn päälle. Ole tämän kanssa varovaisempi.', { flag: 'paalleMaalattu' }],
        ['halla', 'Älä kerro sille. Mä en ota seinää, joka annetaan anteeksipyyntönä.'],
      ],
      options: [
        { id: 'kerro', name: 'Kerro Aarolle', short: '!', color: '#ff2d95', body: ['Viisi syksyä kankaan takana riittää. Aaro etsii tekijää yhä.', 'Halla saa tietää, kuka kertoi.'],
          set: { flags: { hallaLuonnos: 'kerrottu' }, rel: { aaro: 2, halla: -1 } }, line: 'Kerroit Aarolle, kenen luonnos se on.',
          after: [['aaro', 'Halla? Se on ollut koko ajan kymmenen metrin päässä musta!'], ['', 'Aaro soittaa saman tien. Telinevarastolla soi puhelin. Kukaan ei vastaa.']] },
        { id: 'pida', name: 'Sano, että se on kaunis', short: '…', color: '#7fd1ff', body: ['Hän pyysi. Salaisuus on hänen, ja niin on nimikin.', 'Aaro kysyy taas ensi syksynä.'],
          set: { flags: { hallaLuonnos: 'pidetty' }, rel: { halla: 1 } }, line: 'Pidit asian omana tietonasi.',
          after: [['aaro', 'Niinhän se on! No, mä kysyn taas ensi syksynä.'], ['halla', 'Kiitos.'], ['', 'Hän sanoo sen pulttipurkille, mutta sanoo kuitenkin.']] },
      ],
    },
    requires: { missions: ['sk-telineet-5', 'c6-06'] },
    reward: { money: 30, rep: 14 },
  },
  {
    ...SIVU, chain: 'telineet', id: 'sk-telineet-7', chapter: 6, type: 'jury', title: 'Kuudes syksy', giver: 'halla', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Telineporukka äänesti: kankaan taakse saa tästä lähtien kirjoittaa nimensä. Kaksi ruutua on vapaana, vierekkäin. Vasemman Halla on jo mitannut.',
    intro: [
      ['vorna', 'Kolme puolesta, nolla vastaan. Utu äänesti tyhjää, mutta se äänesti sen hyvin selvästi.'],
      ['halla', 'Sä kerroit. Mä olin kaksi päivää vihainen. Kolmantena mä huomasin, että olin alkanut luonnostella.', { picked: { 'sk-telineet-6': 'kerro' } }],
      ['halla', 'Aaro kysyi sulta uudestaan. Mä seisoin telineellä. Sä vaihdoit puheenaiheen lamppuihin.', { picked: { 'sk-telineet-6': 'pida' } }],
      ['halla', 'Vierekkäin, omilla nimillä. Sä ehdotit sitä jo satamassa. Multa meni hetki.', { picked: { 'c3-05': 'vierekkain' } }],
      ['halla', 'Satamassa sä sanoit, että oma nimi tai ei mitään. Mä oon ajatellut sitä lausetta enemmän kuin haluaisin.', { picked: { 'c3-05': 'ei' } }],
      ['halla', 'Satamassa mä pyysin sua jättämään nimen pois. Nyt mä pyydän toisin päin.', { picked: { 'c3-05': 'kylla' } }],
      ['halla', 'Vasen on mun. Oikea on sun. Keskelle jää yksi tiili.', { noFlag: 'paalleMaalattu' }],
      ['halla', 'Vasen on mun. Oikea on sun. Tällä kertaa viereen, ei päälle.', { flag: 'paalleMaalattu' }],
    ],
    win: [
      ['', 'Kaksi nimeä vierekkäin seinällä, jota kukaan ei näe.'],
      ['halla', 'Se avain. Ei tarvitse palauttaa.'],
    ],
    lose: [['halla', 'Sun oikea reuna on kiireinen. Seinä odotti viisi syksyä. Se odottaa huomiseen.']],
    variants: [
      { when: { picked: { 'sk-telineet-6': 'kerro' } }, win: [
        ['', 'Aaro nostaa kankaan itse. Hän seisoo kahden nimen edessä kauan, eikä sano valosta mitään.'],
        ['aaro', 'Ensi syksynä pääseinä. Mä kysyn sitä nyt sulta, enkä huuda.'],
        ['halla', 'Mä lähetän luonnoksen. Nimellä.'],
        ['halla', 'Se avain. Ei tarvitse palauttaa.'],
        ['', 'Yövuorossa Halla tarkistaa sinun pulttisi kahdesti, kuten aina. Sitten hän osoittaa omiaan ja jää odottamaan.'],
      ] },
      { when: { picked: { 'sk-telineet-6': 'pida' } }, win: [
        ['', 'Viikkoa myöhemmin Aaron kehyksissä on jotain uutta. Luonnoksen kulmassa, lyijykynällä, neljä pientä kirjainta.'],
        ['halla', 'Se huomaa joskus.'],
        ['halla', 'Se avain. Ei tarvitse palauttaa.'],
        ['', 'Yövuorossa Halla tarkistaa sinun pulttisi. Kerran.'],
      ] },
    ],
    requires: { missions: ['sk-telineet-6', 'c6-09'] },
    skills: { outline: 3, d3: 2 },
    params: { wall: 'yotiili', seed: 8627, minScore: 7.2, criteria: { muoto: 6.8, sommittelu: 6.5 }, prove: ['outline', 'highlight'], theme: 'Oma tagisi tai nimesi Hallan viereen: vaalea reuna, terävä outline ja tilaa vasemmalle.' },
    constraints: { timeMin: 26, minColors: 4 },
    estimateCans: [6, 9], consumes: { hanskat: 1 },
    reward: { money: 220, rep: 46, rel: { halla: 1 }, flags: { hallaTelineet: true }, items: [{ can: 'm0', line: 'chrome', n: 2 }], muisto: 'Hallan kiintoavain',
      note: { id: 'hallanAvain', npc: 'halla', title: 'Kiintoavain', text: 'Kaksi kierrosta yli sormitiukan. Ei kolmea. Varressa on teippiä ja teipissä numero viisi, yliviivattuna. Sen vieressä on kuusi.' } },
    penalty: { money: 55, rep: 14 },
  },
].map(withBrief));

// ---------------------------------------------------------------------------------------------------------------
// Kertun valokuvat (Vesitorninmäki, chapters 6–7). One picture of the tower a year for thirty years, always from the same stone,
// and the first one (1996) is missing. The negative has been the wedge of a fuse cabinet door all along.
// NEVER say who the two hands are. The game only shows how they paint (the left one starts from the lower corner and fills without
// a sketch, compare c6-07; the right one is fast and bold, compare c6-10) and that both still come by, never together.
// The piece itself is HÖYRY of the secret ending (loput.js): halves leaning apart, a middle letter that holds both. The word is not told.
// Choice sk-valokuvat-6 (kuva | tyhja), flag ensimmainenKehys. The last mission sets kertunKuva (the secret ending needs it).
// ---------------------------------------------------------------------------------------------------------------
registerChain({
  id: 'valokuvat', name: 'Kertun valokuvat', npc: 'kerttu', district: 'vesitorni', color: '#f5c518', order: 60,
  missions: ['sk-valokuvat-1', 'sk-valokuvat-2', 'sk-valokuvat-8', 'sk-valokuvat-3', 'sk-valokuvat-4', 'sk-valokuvat-5', 'sk-valokuvat-6', 'sk-valokuvat-7'],
  text: 'Kolmekymmentä vuotta, yksi kivi ja yksi puuttuva kuva.', blurb: 'Kolmekymmentä vuotta, yksi kivi ja yksi puuttuva kuva.',
});
// the last picture: what happened at the opening, then the photographer steps into her own series
const kuvanLoppu = (avajaiset) => [
  ...avajaiset,
  ['', 'Kerttu laittaa kameran sinun käsiisi, neuvoo sinut kivelle ja kävelee itse muurin eteen.'],
  ['kerttu', 'Kolmekymmentä vuotta, enkä mä ole yhdessäkään. Paina, ennen kuin mä muutan mieleni.'],
];

registerMissions([
  {
    ...SIVU, chain: 'valokuvat', id: 'sk-valokuvat-1', chapter: 6, type: 'tilaus', title: 'Sama kivi', giver: 'kerttu', client: 'kerttu', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Kerran vuodessa Kerttu lukee mittarit ja ottaa samalla kuvan vesitornista, aina samalta kiveltä. Nyt kuvista tulee näyttely pumppuhuoneeseen. Oven viereiseen kaappiin tarvitaan sana TORNI, jotta joku löytää perille.',
    intro: [
      ['kerttu', 'Kolmekymmentä vuotta, yksi kuva vuodessa. Muut kerää postimerkkejä, mutta ne ei kestä sadetta.'],
      ['kerttu', 'Näyttely on pumppuhuoneessa. Viisitoista astetta ja kova ääni. Kukaan ei jää turhaan seisomaan.'],
      ['kerttu', 'Sininen ja valkoinen. Muuta väriä mä en saa kuitattua.'],
      ['kerttu', 'Mä kysyn sulta enkä painotalolta, koska mä oon käynyt katsomassa sitä sun muuria. Kolme kertaa. Omalla ajalla.', { score: { 'c6-05': 8 } }],
    ],
    win: [
      ['kerttu', 'Nyt sen löytää. Harmi, mä ehdin jo piirtää kartan.'],
      ['', 'Pumppuhuoneen seinässä on kolmekymmentä naulaa ja kaksikymmentäyhdeksän kehystä. Ensimmäinen naula on tyhjä.'],
      ['kerttu', 'Yksi vuosi puuttuu, se ensimmäinen. Mä otin sen kuvan, sen mä tiedän. Mä en vaan tiedä, minne mä panin sen.'],
    ],
    lose: [['kerttu', 'Mä luin tuosta TORVI. Meillä on niitäkin, mutta ne ei ole näyttelyssä.']],
    requires: { missions: ['c6-05'] },
    skills: { outline: 2 },
    params: {
      wall: 'kaappi', seed: 8631, prove: ['outline', 'clean'], theme: 'Sana TORNI kaapin kylkeen niin, että sen lukee portaiden alapäästä.',
      client: { name: 'Kivisataman vesilaitos', colors: ['c126', 'g7'], size: 'pumppuhuoneen oven kaappi, noin 1,5 x 1,5 m', minScore: 7.0,
        wants: [['Luetaan portaiden alapäästä', 'muoto', 6.8], 'Vesilaitoksen sininen ja valkoinen', 'Ei valumia: ne tulkitaan vuodoksi'] },
    },
    constraints: { timeMin: 18, maxColors: 4 },
    estimateCans: [3, 4], consumes: { hanskat: 1 },
    reward: { money: 140, rep: 32, rel: { kerttu: 1 } }, penalty: { money: 35, rep: 10 },
  },
  {
    ...SIVU, chain: 'valokuvat', id: 'sk-valokuvat-2', chapter: 6, type: 'mentori', title: 'Tulvakevät', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Yhtenä keväänä vesi nousi portaille asti, ja torni näkyy kuvassa kahdesti. Kuva on haalistunut juuri vesirajan kohdalta. Kerttu neuvoo, miten vesi toistaa kirjaimen, koska vedestä hän tietää kaiken.',
    intro: [
      ['kerttu', 'Se kevät, kun vesilaitos jäi veden alle. Meille naurettiin kaksi vuotta. Sitten tuli viemäriremontti ja nauru loppui.'],
      ['kerttu', 'Maalista mä en tiedä mitään. Mutta vesi ei kopioi. Se tummentaa, venyttää ja katkoo kaiken vaakaan.'],
    ],
    win: [
      ['kerttu', 'Noin se seisoi. Mulla kastui juuri sukat.'],
      ['', 'Kerttu ripustaa kuvan takaisin naulaan ja sinun seinäsi kuvan sen viereen. Niitä katsotaan nyt pareittain.'],
    ],
    lose: [['kerttu', 'Tuo on peili. Vesi ei ole peili, vesi on laiska. Tummemmaksi ja vaakaan.']],
    requires: { missions: ['sk-valokuvat-1', 'c6-06'] },
    params: { lesson: 'p4-heijastus', minScore: 68, skill: { erikois: 2 }, note: 'Vesi ei kopioi. Heijastus on tummempi, vähän venynyt ja vaakaan katkottu.' },
    reward: { money: 25, rep: 18, rel: { kerttu: 1 } },
  },
  {
    ...SIVU, chain: 'valokuvat', id: 'sk-valokuvat-8', chapter: 6, type: 'luonnos', title: 'Jano ja muut kuvatekstit', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Kuvat tarvitsevat tekstit, ja Kertun käsialaa lukee vain Kerttu. Hän pyytää kokonaiset aakkoset, joilla kaksikymmentäyhdeksän lausetta näyttää samalta kädeltä ja joista mummot saavat selvää ilman laseja.',
    intro: [
      ['kerttu', 'Tässä jonotetaan vettä. Putki hajosi, ja koko mäki seisoi viikon ämpärien kanssa tornin juurella.'],
      ['kerttu', 'Sillä viikolla kukaan ei valittanut maalauksista. Mä kirjoitin alle: jano tekee suvaitsevaiseksi.'],
      ['kerttu', 'Tarvitaan joka kirjain. Mulla on yhdessä tekstissä sana zeppeliini. Älä kysy.'],
    ],
    win: [['kerttu', 'Nyt niistä saa selvän. Nyt mun pitää enää muistaa, mitä mä olin kirjoittanut.']],
    lose: [['kerttu', 'Kirjaimet on kuin meidän vuorolista. Kaikki paikalla, mutta kukaan ei samassa asennossa.']],
    requires: { missions: ['sk-valokuvat-2'], tools: ['blackbook'] },
    skills: { kirjain: 2 },
    params: { task: 'aakkoset', pages: 2, minScore: 6.8 },
    reward: { money: 30, rep: 18, rel: { kerttu: 1 } }, penalty: { money: 0, rep: 5 },
  },
  {
    ...SIVU, chain: 'valokuvat', id: 'sk-valokuvat-3', chapter: 6, type: 'jury', title: 'Morsiamen helma', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Yhdessä kuvassa on häät. Morsian nojasi tukimuuriin ennen kuin maali oli kuivunut, ja puolet piecestä lähti kirkkoon hänen helmassaan. Muuriin jäi kaksi kirjainta. Maalaa sana kokonaisena: HÄÄT.',
    intro: [
      ['kerttu', 'Kuvassa lukee HÄ. Johtoryhmä luuli sitä pitkään asiakaspalautteeksi.'],
      ['kerttu', 'Loput on hameessa, pinkillä ja valkoisella. Kaupungin paras piece, ja se on jonkun vaatekaapissa.'],
      ['raami', 'Vaalein sävy keskelle, tummin reunaan. Ja anna kerrosten kuivua. Siitähän tämä juttu alkoi.'],
      ['tilda', 'Mansikkaa ja kermaa. Jos sä laitat siihen ruskeaa, mä en puhu sulle viikkoon.', { crew: 'savykartta' }],
    ],
    win: [
      ['kerttu', 'Ne kävi katsomassa, molemmat. Riitelivät puoli tuntia siitä, kumpi nojasi.'],
      ['', 'Lähtiessään nainen laittaa kämmenensä muuriin, reiden korkeudelle. Kohta löytyy heti.'],
    ],
    lose: [['kerttu', 'Tuohon ei kukaan nojaisi. Ja se on tässä se mittari.']],
    requires: { missions: ['sk-valokuvat-2', 'c6-07'] },
    skills: { fade: 3, outline: 2 },
    params: { wall: 'blocks', seed: 8633, minScore: 7.0, criteria: { vari: 6.8 }, prove: ['fade', 'highlight'], theme: 'Sana HÄÄT pinkin ja valkoisen sävyillä: vaalea keskeltä, tumma reunoista.' },
    constraints: { timeMin: 22, minColors: 4, maxColors: 7, requireColors: ['c114', 'g7'] },
    estimateCans: [5, 7], consumes: { hanskat: 1 },
    reward: { money: 170, rep: 38 }, penalty: { money: 42, rep: 11 },
  },
].map(withBrief));

registerMissions([
  {
    ...SIVU, chain: 'valokuvat', id: 'sk-valokuvat-4', chapter: 6, type: 'jam', title: 'Buffaajien lakko', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Yhtenä kesänä buffaajat olivat lakossa kolme viikkoa, ja kaupunki täyttyi nurkkia myöten. Kuvassa tukimuurista ei näy yhtään harkkoa. Kerttu haluaa nähdä sen vielä kerran ja on kutsunut katsomaan myös lakkolaisia.',
    intro: [
      ['kerttu', 'Muurissa luki LAKKO neljätoista kertaa. Joka tekijän mielestä muut oli tehneet sen väärin.'],
      ['myrsky', 'Kolme viikkoa hellettä, taivas täynnä nimiä. Mä olin silloin pilven kokoinen poika.'],
      ['mirja', 'Virallisesti kaupunki ei muista koko asiaa. Epävirallisesti mulla on siitä kuva jääkaapin ovessa.'],
      ['@crew', 'Me ei lakkoilla. Me ollaan vaan hitaita.', { crew: true }],
    ],
    win: [
      ['', 'Eturivissä istuu mies haalareissa, retkituolilla. Hän on buffannut tätä muuria kaksikymmentä vuotta.'],
      ['kerttu', 'Se sanoi, että sun se olisi jättänyt. Ainakin tiistaihin.'],
    ],
    lose: [['kerttu', 'Hyvä meno, mutta lakonmurtajan jälki. Uudestaan, ja isommin.']],
    requires: { missions: ['sk-valokuvat-3', 'c6-09'] },
    params: { wall: 'blocks', writers: ['myrsky', 'sumu', 'hiisi'], limitMin: 14, theme: 'LAKKO', seed: 8634, place: 2, minScore: 7.0, winBonus: { money: 60, rep: 10 } },
    estimateCans: [4, 6],
    reward: { money: 180, rep: 38, rel: { kerttu: 1 } }, penalty: { money: 45, rep: 11 },
  },
  {
    ...SIVU, chain: 'valokuvat', id: 'sk-valokuvat-5', chapter: 6, type: 'tilaus', title: 'Sulakekaapin luukku', giver: 'kerttu', client: 'kerttu', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Näyttelyn sähköt tulevat kaapista, jonka luukku ei ole koskaan pysynyt kiinni ilman kiilaa. Kerttu haluaa sen maalatuksi ennen avajaisia, etteivät vieraat luule sitä taiteeksi. Tai että luulevat.',
    intro: [
      ['kerttu', 'Jos kiilan ottaa pois, luukku aukeaa ja valot sammuu. Se kiila on ollut siinä yhtä kauan kuin mä.'],
      ['kerttu', 'Maalaa siihen JÄNNITE. Se on totta, ja se kuulostaa hyvältä näyttelyssä.'],
      ['raami', 'Pelti on liukas. Ohut kerros, kaksi hengitystä, ohut kerros. Paksu maali lähtee kävelemään.'],
    ],
    win: [
      ['', 'Avaat luukun maalataksesi reunan. Kiila putoaa ja valot sammuvat. Kiila ei ole puuta, se on taiteltu pahvitasku, ja taskussa on yksi negatiivi.'],
      ['kerttu', 'Mä oon painanut sen kiilan paikalleen joka maanantai kolmekymmentä vuotta.'],
      ['kerttu', 'Älä nosta sitä valoa vasten. Mulla on pimiö. Se on siivouskomero, mutta ovi menee kiinni.'],
    ],
    lose: [['kerttu', 'Valuu. Sähkökaapista ei saa valua mitään. Se on ensimmäinen asia, minkä meille opetetaan.']],
    requires: { missions: ['sk-valokuvat-4', 'c6-11'] },
    skills: { outline: 3, taytto: 2 },
    params: {
      wall: 'kaappi', seed: 8635, prove: ['clean', 'outline'], theme: 'Sana JÄNNITE keltaisella ja mustalla: ohuet kerrokset, terävät reunat, ei valumia.',
      client: { name: 'Kivisataman vesilaitos', colors: ['c102', 'g0'], size: 'sulakekaapin luukku ja kyljet, noin 1,5 x 1,5 m', minScore: 7.1,
        wants: [['Terävät reunat, ei valumia', 'tekniikka', 6.8], ['Pelti näkyy ja toimii mukana', 'pinta', 6.2], 'Varoittaa ja houkuttelee yhtä aikaa'] },
    },
    constraints: { timeMin: 20, minColors: 3, maxColors: 5 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 190, rep: 42, rel: { kerttu: 1 } }, penalty: { money: 48, rep: 12 },
  },
  {
    ...SIVU, chain: 'valokuvat', id: 'sk-valokuvat-6', chapter: 7, type: 'valinta', title: 'Ensimmäinen naula', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Kerttu on odottanut sinua negatiivin kanssa. Siivouskomerossa on punainen lamppu, kolme vatia ja luuttu, ja oven päällä lukee vesilaitoksen kirjaimilla: ei saa häiritä.',
    params: {
      goal: 'Katso, kun vuosi 1996 nousee paperille',
      ask: 'Mitä ensimmäiselle naulalle?',
      lead: 'Avajaiset ovat perjantaina. Kerttu ei kysy tätä keneltäkään muulta.',
      scene: [
        ['kerttu', 'Älä heiluta vatia. Se tulee, kun se tulee. Niin kuin vesi viidenteen kerrokseen.'],
        ['', 'Kuva nousee reunoista. Ensin portaat, sitten säiliö, sitten piece, joka kiertää koko kyljen. Torni kaartuu, eikä sanan alkua ja loppua näe.'],
        ['', 'Siinä on kaksi kättä. Vasen on aloittanut alakulmasta ja täyttänyt suoraan, ilman luonnosta. Oikea on vetänyt nopeammin kuin kukaan uskaltaisi.'],
        ['', 'Vasen puoli kallistuu vasempaan, oikea oikeaan, ja keskimmäinen kirjain pitää molemmista kiinni. Kulmassa on kaksi pientä kirjainta: HH.'],
        ['kerttu', 'Samalta vuodelta kuin se lupapaperi, jota Leena museolla säilyttää. Ensimmäinen luvallinen vuosi.', { flag: 'tagiRatkesi' }],
        ['kerttu', 'Mä muistan sen päivän. Ne nauroi niin, että tikkaat heilui.'],
        ['kerttu', 'Molemmat käy täällä vieläkin. Istuu samalla portaalla ja katsoo ylös. Ei koskaan yhtä aikaa.'],
        ['kerttu', 'Mä en ole kysynyt. Se ei ole mun putki. Mutta naula on tyhjä.'],
      ],
      options: [
        { id: 'kuva', name: 'Ripusta kuva', short: '1996', color: '#f5c518', body: ['Kuva, vuosiluku ja kaksi kirjainta. Jokainen saa nähdä, mistä torni alkoi.'],
          set: { flags: { ensimmainenKehys: 'kuva' } }, line: 'Vuosi 1996 on ensimmäisellä naulalla.',
          after: [['kerttu', 'Selvä. Alle mä kirjoitan: kaksi kättä. Enempää mä en tiedä virallisesti.'], ['', 'Hän suoristaa kehystä kolme kertaa. Muut kehykset ovat vähän vinossa.']] },
        { id: 'tyhja', name: 'Jätä kehys tyhjäksi', short: '?', color: '#7fd1ff', body: ['Kehys ja vuosiluku, ei kuvaa. Kuva odottaa Kertun laatikossa niitä, jotka tietävät, mitä siitä puuttuu.'],
          set: { flags: { ensimmainenKehys: 'tyhja' } }, line: 'Ensimmäisellä naulalla on tyhjä kehys ja vuosi 1996.',
          after: [['kerttu', 'Tyhjä kehys. Johtoryhmä kysyy, mitä se maksoi. Mä sanon, että kaksi euroa.'], ['', 'Hän pyyhkii lasin molemmilta puolilta.']] },
      ],
    },
    requires: { missions: ['sk-valokuvat-5', 'c7-03'] },
    reward: { money: 0, rep: 16, rel: { kerttu: 1 } },
  },
  {
    ...SIVU, chain: 'valokuvat', id: 'sk-valokuvat-7', chapter: 7, type: 'jury', title: 'Tämän vuoden kulma', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Mittarit on luettu, ja on tämän vuoden kuvan aika. Jokaisen kuvan alakulmassa näkyy palanen kaupunkia: jono, tulva, häät, lakko. Tämän vuoden kulmassa on tukimuuri, ja se on tyhjä.',
    intro: [
      ['kerttu', 'Kolmekymmentä kertaa mä oon ottanut kulmaan sen, mitä siinä sattui olemaan. Nyt mä pyydän.'],
      ['kerttu', 'Maalaa muuriin se, mikä tästä vuodesta pitää muistaa. Yksi sana tai yksi kuva. Mä en neuvo, mä vaan tarkennan.'],
      ['kerttu', 'Tornissa on nyt sun nimi ja Hallan nimi. Johtoryhmän mielestä kaksi nimeä on ennätys. Mä en korjannut.', { flag: 'hallaKutsuttu' }],
      ['kerttu', 'Raami on muuten yhä meille velkaa yhdeksänkymmentäkuusi askelmaa. Se väittää, että nousi ne vain kerran.', { flag: 'raamiKutsuttu' }],
      ['kerttu', 'Toinen kylki on yhä valkoinen. Kuvaan se on hyvä. Siihen mahtuu taivas.', { flag: 'torniYksin' }],
    ],
    win: kuvanLoppu([['kerttu', 'Avajaiset meni hyvin. Kukaan ei koskenut venttiileihin.']]),
    lose: [['kerttu', 'Mä en ota tästä vielä kuvaa. Kamera on kärsivällinen, ja mulla on eläkkeeseen neljä vuotta.']],
    variants: [
      { when: { picked: { 'sk-valokuvat-6': 'kuva' } }, win: kuvanLoppu([
        ['kerttu', 'Kaksi ihmistä kysyi, mitä ensimmäinen kuva maksaa. Toinen tiistaina, toinen keskiviikkona.'],
        ['kerttu', 'Mä sanoin kummallekin, että se on jo myyty. Sille toiselle.'],
      ]) },
      { when: { picked: { 'sk-valokuvat-6': 'tyhja' } }, win: kuvanLoppu([
        ['kerttu', 'Kaksi ihmistä pysähtyi tyhjän kehyksen eteen. Toinen tiistaina, toinen keskiviikkona.'],
        ['kerttu', 'Kumpikin laittoi sormen lasiin, samaan kohtaan, ja sanoi: tuossa oli se keskimmäinen. Siinä lasissa ei ole mitään.'],
      ]) },
    ],
    requires: { missions: ['sk-valokuvat-6', 'c7-05'] },
    skills: { sommittelu: 3 },
    params: { wall: 'blocks', seed: 8737, minScore: 7.4, criteria: { sommittelu: 7.0, omap: 6.0 }, theme: 'Vapaa aihe: yksi sana tai yksi kuva siitä, mikä tästä vuodesta jää. Täytä muuri, se näkyy kuvassa pienenä.' },
    constraints: { timeMin: 28, minColors: 4 },
    estimateCans: [6, 10], consumes: { hanskat: 1 },
    reward: { money: 230, rep: 48, rel: { kerttu: 2 }, flags: { kertunKuva: true }, muisto: 'Kuva numero kolmekymmentäyksi',
      note: { id: 'kertunKuva', npc: 'kerttu', title: 'Kuva numero kolmekymmentäyksi', text: 'Torni, muuri ja sinun kulmasi. Muurin edessä seisoo nainen, jolla on avaimet kädessä ja silmät kiinni. Taakse on kirjoitettu: ensimmäinen, jossa on kuvaaja.' } },
    penalty: { money: 58, rep: 14 },
  },
].map(withBrief));
