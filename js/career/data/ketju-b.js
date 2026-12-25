// District side chains B: Pirkon runot, Telineiden takana, Kertun valokuvat. Ids sk-runot-*, sk-telineet-*, sk-valokuvat-*. See docs/ura2-sopimus.md.
import { registerMissions } from '../missions.js';
import { registerChain } from '../world.js';
import { withBrief } from './brief.js';

const SIVU = { optional: true, lane: 'sivu' };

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

registerMissions([
  {
    ...SIVU, chain: 'runot', id: 'sk-runot-1', chapter: 4, type: 'tilaus', title: 'Raskas sana', giver: 'pirkko', client: 'pirkko', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Pirkko Lind lukee tageja kuin runoja. Nyt hän haluaa kokeilla toisin päin: runon Sivupinon pihaseinään, yhden sanan kerrallaan, ja kirjainten pitää kuulostaa sanalta. Ensimmäinen on KIVI.',
    intro: [
      ['pirkko', 'Sun tagi mun seinässä on seitsemän vetoa. Mä oon lukenut paksuja romaaneja, joissa tapahtuu vähemmän.'],
      ['pirkko', 'Mä tahdon runon pihaan, sana kerrallaan. Ensimmäinen on KIVI. Kun mä luen sen, polvien pitää notkahtaa.'],
      ['raami', 'Raskas kirjain seisoo leveällä jalalla. Paino alas, reiät pieniksi, 3D maata kohti.'],
    ],
    win: [
      ['pirkko', 'Postinkantaja kiersi sen. Kaukaa.'],
      ['', 'Pirkko nostaa hyllystä kirjan, haistaa sitä ja laittaa hinnaksi kaksi euroa.'],
      ['pirkko', 'Mä haistan jokaisen ennen kuin ostan. Paperi ei osaa valehdella.'],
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
    brief: 'Toinen sana on LANKA, ja se maalataan kutomon käytävään, missä lankaa kelattiin sata vuotta. Ohut viiva, pitkät vedot, niin vähän katkoja kuin käsi antaa. Leena Aho pitää ovea auki.',
    intro: [
      ['aho', 'Täällä kävi sata konetta yhtä aikaa. Kun yksi lanka katkesi, koko sali hiljeni. Sitä pelättiin.'],
      ['pirkko', 'LANKA. Kuten kukaan ei ole vielä sanonut: ohut viiva on rohkeutta, jota ei ole täytetty.'],
      ['raami', 'Ohut cap, koko käsivarsi, ja katse siihen, mihin olet menossa. Jos katsot suutinta, viiva tärisee.'],
      ['pirkko', 'KIVI on muuten paikallaan. Mä pölytin sen aamulla.', { score: { 'sk-runot-1': 7.5 } }],
    ],
    win: [
      ['aho', 'Mun mummo oli täällä kelaaja. Se olisi seurannut tuota sormella alusta loppuun.'],
      ['pirkko', 'Kaksi sanaa. Nyt joku on jo kysynyt, mikä on kolmas. Mä sanoin, että sitä kysytään kolmannelta.'],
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
    brief: 'Sivupinon tiskillä on lasipurkki, johon asiakkaat jättävät sanoja. Pirkko nostaa niistä yhden, ja koko studiokäytävä maalaa saman sanan. Sama viisi kirjainta, neljä kättä.',
    intro: [
      ['pirkko', 'Mä laitoin tiskille purkin ja lapun: jätä sana. Kaksi viikkoa, kaksisataa sanaa ja kolme nappia.'],
      ['pirkko', 'Yhdessä luki pelkkä EI. Tikkukirjaimilla. Mulla on aavistus, ketä siitä pitää kiittää.', { rel: { halla: 0 } }],
      ['pirkko', 'Viidessä luki {crewShort}. Sama käsiala kaikissa. Kerro terveisiä.', { crew: true }],
      ['', 'Pirkko nostaa lapun. ODOTA. Lyijykynällä, vanhan bussilipun taakse, siistillä käsialalla.'],
    ],
    win: [
      ['kiisu', 'Neljä kertaa ODOTA ja mä en malttanut odottaa yhtäkään fillin kuivumista!'],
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
    lose: [['pirkko', 'Tämä on hereillä. Se kytee kulmista. Tehdään pehmeämpi.']],
    requires: { missions: ['sk-runot-3', 'c5-08'] },
    skills: { fade: 2 },
    params: { wall: 'render', seed: 8514, minScore: 6.5, criteria: { vari: 6.2 }, prove: ['fade'], theme: 'Sana UNI: pyöreät kirjaimet nojaavat toisiinsa, ja vähintään kaksi väriä häivyttyy toisiinsa.' },
    constraints: { timeMin: 20, minColors: 3, maxColors: 6 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 130, rep: 32, rel: { pirkko: 1, ossi: 1 } }, penalty: { money: 32, rep: 10 },
  },
].map(withBrief));
