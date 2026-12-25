// District side chains A: Napin paluu, Buffaamaton tagi, Kontin vastaus. Ids sk-nappi-*, sk-tagi-*, sk-kontti-*. See docs/ura2-sopimus.md.
// Each chain: seven missions in order (1–7, the seventh ends the story and sets the flag) and one extra (x) that nothing waits for.
// The small choice of a chain is a 'valinta' whose pick the last mission reads with { picked: … }.
import { registerMissions } from '../missions.js';
import { registerChain } from '../world.js';

const S = { optional: true, lane: 'sivu' };
const G = { hanskat: 1 };

// ---------- Napin paluu (Haarala, chapters 2–4) ----------
// Nappi stopped after losing c1-09. One letter, one terrible wall, one good one, and then he turns out to be the better teacher.
// Seeds that come back: the twelve spanners ("avain"), the N that leans back, the photo of the terrible wall, the player's own trick in sk-nappi-2.
const lostToNappi = (c) => (c.ms('c1-09').fails || 0) > 0; // Nappi won at least once in chapter 1
const beatNappi = (c) => !lostToNappi(c);
registerChain({
  id: 'nappi', name: 'Napin paluu', district: 'haarala', npc: 'nappi', color: '#ff8a1e', order: 10,
  text: 'Nappi korjaa pyöriä Teron pajalla ja sanoo, ettei mökötä. Sen kuulee kadulle asti.',
  blurb: 'Nappi korjaa pyöriä Teron pajalla ja sanoo, ettei mökötä. Sen kuulee kadulle asti.',
  missions: ['sk-nappi-1', 'sk-nappi-2', 'sk-nappi-3', 'sk-nappi-4', 'sk-nappi-5', 'sk-nappi-6', 'sk-nappi-7'],
});
registerMissions([
  {
    id: 'sk-nappi-1', chapter: 2, type: 'tilaus', chain: 'nappi', ...S, title: 'Ilmaista ilmaa', giver: 'tero', client: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Tero on pultannut pajan seinään ilmaisen pumpun, eikä kukaan huomaa sitä. Rullaoveen tarvitaan sana ILMAA. Pajan perältä kuuluu vasaran ääni, vaikka polkupyörässä ei ole juuri mitään vasaroitavaa.',
    intro: [
      ['tero', 'Nappi on ollut mulla töissä kolme viikkoa. Se korjaa hyvin. Se korjaa kovaa.'],
      ['nappi', 'Kas! Sut mä tunnen! Sä hävisit mulle nuorisotalon seinällä! Mä kerron siitä jokaiselle asiakkaalle, myös niille, jotka tuli hakemaan ketjua!', lostToNappi],
      ['tero', 'Kerro samalla, miten se toinen kerta meni.', lostToNappi],
      ['nappi', '...Mulla on tässä venttiili kesken.', lostToNappi],
      ['nappi', 'Mä en mökötä! Mä vaan kasvoin ulos maalaamisesta. Viisi minuuttia sen meidän battlen jälkeen.', beatNappi],
      ['tero', 'Se sanoo tuon joka aamu. Mä en ole vielä kertaakaan kysynyt.', beatNappi],
    ],
    win: [
      ['tero', 'Kolme ihmistä on jo kysynyt, maksaako ilma.'],
      ['', 'Nappi katsoo ovea pää kallellaan. Sitten se katsoo viimeistä A:ta vielä pidempään.'],
      ['nappi', 'Toi viimeinen A kaatuu. Ei sillä, että mua kiinnostaisi.'],
    ],
    lose: [['tero', 'Joku kävi juuri kysymässä, myydäänkö täällä limaa. Kokeillaan vielä kerran.'], ['nappi', 'Mä en sano mitään. Mä vaan hymyilen. Kovaa.']],
    requires: { missions: ['c2-02'] },
    skills: { kirjain: 1 },
    params: { wall: 'shutter', seed: 8101, minScore: 5.0, criteria: { muoto: 4.8 }, theme: 'Sana ILMAA niin isosti, että sen lukee liikkuvan pyörän selästä.', client: { name: 'Haaralan Pyöräpaja', wants: ['Sana ILMAA', 'Keltaista, joka näkyy risteykseen asti', 'Siistit reunat, ei valumia pumpun päälle'] } },
    constraints: { timeMin: 14, requireColors: ['c102'], maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 40, rep: 14, rel: { tero: 1 } }, penalty: { money: 10, rep: 4 },
  },
  {
    id: 'sk-nappi-2', chapter: 2, type: 'valinta', chain: 'nappi', ...S, title: 'Yksi kirjain', giver: 'nappi', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Tero lähti pankkiin ja jätti Napin vahtimaan pajaa. Sä jäit vahtimaan Nappia. Pajan nurkassa on tyhjä pahvilaatikko, ja sun repussa on musta purkki.',
    params: {
      goal: 'Saa Nappi maalaamaan yksi kirjain',
      ask: 'Miten saat Napin maalaamaan yhden kirjaimen?',
      lead: 'Yksi riittää. Kahta se ei vielä kestäisi.',
      scene: [
        ['', 'Nappi lakaisee lattiaa, joka on jo puhdas.'],
        ['nappi', 'Mulla on täällä ihan oikea ammatti! Kato! Kaksitoista avainta, ja jokaisessa on numero!'],
        ['', 'Ne on kiintoavaimia. Yksikään niistä ei avaa ovea.'],
        ['', 'Työpöytää vasten nojaa uuden pyörän laatikko. Kaksi neliötä tyhjää, ruskeaa pahvia.'],
        ['nappi', 'Älä edes ajattele sitä. Mä näen, että sä ajattelet sitä!'],
      ],
      options: [
        { id: 'apu', name: 'Pyydä apua', short: 'APU', color: '#7fd1ff', body: ['Maalaa pahviin N, joka näyttää H:lta, ja kysy, mikä siinä on vikana.'],
          set: { rel: { nappi: 1 } }, line: 'Nappi maalasi kirjaimen, koska sun oli niin huono.',
          after: [['nappi', 'Toi on H! Toi on ihan selvä H! Anna tänne se purkki!'], ['', 'Kirjain on pahvissa, ennen kuin se ehtii muistaa lopettaneensa. Sitten se on hiljaa. Melkein minuutin.']] },
        { id: 'veto', name: 'Lyö vetoa', short: 'VETO', color: '#ff8a1e', body: ['Huonomman kirjaimen tekijä lakaisee pajan viikon. Nappi ei ole ikinä sanonut vedolle ei.'],
          set: { rel: { nappi: 1 } }, line: 'Nappi voitti vedon. Tai ainakin Tero sanoi niin.',
          after: [['nappi', 'Viikon? KAKSI viikkoa! Ja pihan!'], ['tero', 'Mä en ymmärrä kirjaimista mitään. Mutta tuo vasemmanpuoleinen on iloisempi.'], ['', 'Vasemmanpuoleinen on Napin. Tero näki ikkunasta, kumpi on kumman, mutta sitä se ei kerro kenellekään.']] },
        { id: 'purkki', name: 'Jätä purkki pöydälle', short: 'HILJAA', color: '#e2d09e', body: ['Musta purkki laatikon viereen ja kotiin. Ei sanaakaan.'],
          set: { rel: { nappi: 1 } }, line: 'Purkki jäi pöydälle.',
          after: [['', 'Aamulla purkki on täsmälleen samassa paikassa. Laatikossa on yksi N. Sen vieressä on toinen, jonka joku on yrittänyt raaputtaa pois.'], ['tero', 'En mä mitään nähnyt. Mutta valot oli päällä yhteentoista.']] },
      ],
    },
    requires: { missions: ['sk-nappi-1', 'c2-03'] },
    reward: { money: 0, rep: 8 },
  },
  {
    id: 'sk-nappi-3', chapter: 2, type: 'luonnos', chain: 'nappi', ...S, title: 'Kuusi ännää', giver: 'nappi', district: 'haarala', spot: 'haarala-paja',
    brief: 'Yksi kirjain voi olla vahinko. Nappi haluaa tietää, onko se vahinko kuusi kertaa. Pajakoulun pöydällä on kaksi arkkia: sille N, sulle oman nimesi ensimmäinen kirjain, kuusi eri tyyliä kummallekin.',
    intro: [['nappi', 'Sovitaan, että tämä ei ole maalaamista! Tämä on piirtämistä. Pankkivirkailijatkin piirtää!'], ['raami', 'Pöytä on vapaa ja kynät on terässä. Kahvia on. Jättäkää se rauhaan.']],
    win: [
      ['', 'Napin arkilla on kuusi ännää. Viisi niistä on sama kirjain eri hatulla. Kuudes nojaa taaksepäin, niin kuin se nauraisi.'],
      ['nappi', 'Mistä toi yks tuli? Mä en tehnyt tota! Siis tein, mutta en tarkoittanut!'],
      ['raami', 'Ne viisi on jonkun toisen. Tuo on sun.'],
    ],
    lose: [['raami', 'Kuusi kertaa sama kirjain on yksi kirjain. Käännä sivu.'], ['nappi', 'Mulla meni viisi sivua! Älä kerro Terolle, ne oli sen tilauslomakkeita!']],
    requires: { missions: ['sk-nappi-2', 'c2-09'], tools: ['blackbook'] },
    params: { pages: 2, task: 'kirjain6', style: 'kirjain', minScore: 5 },
    reward: { money: 20, rep: 12, rel: { nappi: 1 } },
  },
  {
    id: 'sk-nappi-4', chapter: 3, type: 'battle', chain: 'nappi', ...S, title: 'Huonoin seinä ikinä', giver: 'nappi', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nappi haluaa maalata ensimmäisen kokonaisen seinänsä silloin, kun kukaan ei näe. Kello on kuusi aamulla, ja nuorisotalon pihassa on kaksi ihmistä ja yksi lokki. Kumpikin maalaa oman puolikkaansa. Voittajaa ei lasketa.',
    intro: [
      ['nappi', 'Säännöt! Kukaan ei naura! Joka nauraa, ostaa pullat! Koskee myös tota lokkia!'],
      ['', 'Lokki katsoo seinää. Se ei lupaa mitään.'],
      ['nappi', 'Kello pitää olla. Jos ei ole kelloa, mä ehdin miettiä, ja sitten mä lähden kotiin.'],
    ],
    win: [
      ['', 'Nappi astuu taakse. Kirjaimia on neljä ja kokoja viisi, ja outline loppuu ennen viimeistä.'],
      ['nappi', 'Tää on kauhea. Tää on huonoin seinä, minkä mä oon ikinä nähnyt! Kato tota P:tä! Se on luovuttanut!'],
      ['', 'Sitten se nauraa niin, että lokki lähtee. Pullat menee Napin piikkiin. Seinästä se ottaa kuvan.'],
    ],
    lose: [['nappi', 'Siis sun puoli on huonompi kuin tämä? TÄMÄ?'], ['nappi', 'Uudestaan. Mä en halua olla paras näin.']],
    requires: { missions: ['sk-nappi-3', 'c3-01'] },
    params: { rival: 'nappi', limitMin: 10, mustWin: false, minScore: 5.5, wall: 'buff', seed: 8104 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 40, rep: 18, rel: { nappi: 1 } }, penalty: { money: 10, rep: 5 },
  },
]);
