// Route "Tunnelin tie" (route: 'puhdas'), ids rp-*, keys rp-4-k ... rp-7-k. See docs/ura2-sopimus.md.
//
// The question of the route: what is a place worth where nothing stays? The city rolls the tunnel grey every Monday.
// Things that come back: the broom (first "Harja on mun", in the end it is yours), the coffee nobody drinks, the seventh lamp,
// Elvi's good morning to the wall, the guest book on a nail, the note at the mouth of the tunnel, the element left open,
// and the man who always goes round by the bridge.
//
// Own flags: lappuVastaus 'kutsu' | 'aika' | 'tyhja' (rp-4-v), tunneliSopu 'kesa' | 'ei' (rp-5-v),
// viidesMies 'itselle' | 'seinalle' | 'hiljaa' (rp-6-v), sillankorvaKaveli (rp-6-k), maanantaiTapa 'telaa' | 'jata' | 'anna' (rp-7-v).
// Counter: lakaisu (rp-4-h, how many times you have swept the tunnel).
// Branches of the midpoint: rp-5-4k, rp-5-7k, rp-6-3k only with 'kesa'; rp-5-4e, rp-5-7e, rp-6-3e only with 'ei'.
import { registerMissions } from '../missions.js';
import { registerNpc } from '../world.js';

[
  { id: 'elvi', name: 'Elvi Harju', role: 'Tunnelin vakiokulkija', color: '#c8b6a0', bio: 'Kävelee tunnelin läpi joka aamu kymmenen yli kuusi. Sanoo huomenta seinälle, ei ihmisille.' },
  { id: 'iiro', name: 'Iiro Lampi', role: 'Valtuutetun avustaja', color: '#8fd0c4', bio: 'Lomake, liian ohuet kengät ja hyvät tavat. Mittaa kaiken, minkä ehtii.' },
].forEach(registerNpc);

const R = { route: 'puhdas' };
const TUNNELI = { district: 'ratavarsi', spot: 'rata-tunneli' };
const G = { hanskat: 1 };
const MASKI = ['suojain'];
// one line for one sponsor, also when the player has two of them
const sponsori = (id, ...ennen) => ({ sponsor: id, not: { sponsor: ennen } });

// ---------- Chapter 4: Tiistai kello kuusi ----------
registerMissions([
  {
    ...R, ...TUNNELI, id: 'rp-4-1', chapter: 4, type: 'tarina', title: 'Tiistai kello kuusi', giver: 'halla',
    brief: 'Halla sanoi kuudelta. Hän ei sanonut, mitä varten, eikä sitä, kuinka monta tiistaita.',
    requires: { missions: ['c4-00'] },
    params: {
      goal: 'Ole tunnelilla ennen kuutta',
      scene: [
        ['', 'Kahta vaille kuusi. Hengitys huuruaa. Kaupungin valkoinen on kuivunut yön aikana harmaaksi, niin kuin joka tiistai.'],
        ['', 'Halla lakaisee tunnelia päästä päähän. Ojennat kätesi harjaa kohti.'],
        ['halla', 'Harja on mun.'],
        ['', 'Repussa on Raamin lähettämä termari. Päätät, että se pysyy repussa.'],
        ['elvi', 'Huomenta, harmaa.'],
        ['', 'Nainen sanoo sen seinälle, ei teille, ja kävelee ohi. Kello on tasan kymmenen yli.'],
        ['', 'Seitsemännen lampun alla Halla lakaisee saman kohdan kahdesti. Siinä ei ole yhtään roskaa.'],
        ['halla', 'Yksi seinä viikossa. Joka viikko parempi kuin edellinen.'],
        ['halla', 'Tän pitää olla niin hyvä, ettei kukaan kehtaa sulkea sitä.'],
      ],
      after: 'Sait tunnelista seinän. Viikoksi kerrallaan.',
    },
    reward: { money: 0, rep: 8, rel: { elvi: 1 }, note: { id: 'rp-tiistai', title: 'Tiistai kello kuusi', text: 'Yksi seinä viikossa, joka viikko parempi kuin edellinen. Halla ei kertonut, kuinka monta viikkoa.', npc: 'halla' } },
  },
  {
    ...R, ...TUNNELI, id: 'rp-4-2', chapter: 4, type: 'jury', title: 'Ensimmäinen viikko', giver: 'halla',
    brief: 'Tunnelin ruudut jaetaan maanantain telauksen jälkeen, ja sinun ruutusi on keskellä. Mirja maksaa maalirahan. Muuta palkkaa tästä ei saa.',
    intro: [
      ['halla', 'Mä kysyin Raamilta, kuka telasi oman seinänsä itse. Se sanoi sun nimen.', { picked: { 'c2-v1': 'buffaa' } }],
      ['halla', 'Sun eka tunneliseinä päätyi kaupungin esitteeseen. Mä luin sen. Kuva oli leikattu väärin.', { picked: { 'c2-v1': 'kuva' } }],
      ['halla', 'Kiisu puhuu vieläkin siitä illasta, kun te maalasitte tämän täyteen. Se laulaa siitä.', { picked: { 'c2-v1': 'kiisu' } }],
      ['halla', 'Ei vastausta Sillankorvalle. Ei julistetta. Sun nimi, kunnolla.'],
      ['halla', 'Ihmiset menee ohi pyörällä. Niillä on neljä sekuntia.'],
      ['elvi', 'Minulla on enemmän. Minä kävelen.'],
    ],
    win: [
      ['elvi', 'Huomenta, uusi.'],
      ['', 'Hän hidastaa. Puoli askelta vain, mutta Halla laskee senkin.'],
      ['halla', 'Ensi tiistaina parempi.', { not: { score: { 'rp-4-2': 8 } } }],
      ['halla', 'Tän yli on vaikea päästä. Se on sun ongelma.', { score: { 'rp-4-2': 8 } }],
    ],
    lose: [['elvi', 'Huomenta, melkein.'], ['halla', 'Se on seinä. Se ei oo vielä sun.']],
    requires: { missions: ['rp-4-1'], tools: MASKI },
    params: { wall: 'underpass', seed: 8402, minScore: 6.0, criteria: { tekniikka: 5.5 }, theme: 'Oma tagi piecenä, luettavissa pyörän selästä neljässä sekunnissa. Puhdas outline, ei muuta tekstiä.' },
    constraints: { timeMin: 20, minColors: 3 },
    skills: { outline: 2 }, estimateCans: [4, 6], consumes: G,
    reward: { money: 80, rep: 24, rel: { elvi: 1 } }, penalty: { money: 20, rep: 7 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-4-v', chapter: 4, type: 'valinta', title: 'Lappu tunnelin suulla', giver: 'utu',
    brief: 'Tunnelin suulle on teipattu laminoitu ilmoitus. Alareunassa on kuusi tyhjää riviä ja otsikko: Mielipiteenne.',
    requires: { missions: ['rp-4-2'] },
    params: {
      goal: 'Päätä, mitä tyhjälle palstalle kirjoitetaan',
      ask: 'Mitä teet tyhjälle palstalle?',
      scene: [
        ['', 'Lappu on kiinnitetty vatupassin kanssa. Kolme teippiä, kaikki suorassa.'],
        ['sillankorva', 'Kulkuväylän viihtyisyyttä on päätetty edistää. Neljätoista mainosnäyttöä korvaa nykyisen seinäkäytön. Mielipiteitä on mahdollista esittää.'],
        ['kiisu', 'Viihtyisä! Täällähän on viihtyisää! Mä syön täällä joskus eväät!'],
        ['utu', 'Palsta.'],
        ['', 'Utu osoittaa alareunaa. Kuusi riviä, eikä kukaan ole kirjoittanut mitään.'],
        ['halla', 'Mä en kirjoita siihen. Kirjoita sä, jos sulla on asiaa.'],
      ],
      options: [
        { id: 'kutsu', name: 'Kirjoita: Tulkaa katsomaan', short: 'KUTSU', color: '#e2d09e', body: ['Kaksi sanaa ja piste. Ei haukkumista, ei perusteluja.'],
          set: { flags: { lappuVastaus: 'kutsu' }, rel: { sillankorva: 1 } }, line: 'Palstalla lukee nyt: Tulkaa katsomaan.',
          after: [['halla', 'Kaksi sanaa. Hyvä pituus.'], ['kiisu', 'Entä jos se tulee?! Pitääkö meillä olla pullaa?!']] },
        { id: 'aika', name: 'Kirjoita: Avoinna tiistaisin kello kuusi', short: '6.00', color: '#7fd1ff', body: ['Se ei ole mielipide. Se on tieto.'],
          set: { flags: { lappuVastaus: 'aika' }, rel: { elvi: 1 } }, line: 'Palstalla lukee nyt aukioloaika.',
          after: [['elvi', 'Kolmekymmentä vuotta olen odottanut, että joku ilmoittaa aukioloajan.'], ['halla', 'Nyt sitä pitää noudattaa.']] },
        { id: 'tyhja', name: 'Jätä palsta tyhjäksi', short: 'TYHJÄ', color: '#b4b5b8', body: ['Seinä vastaa. Tai sitten ei vastaa kukaan.'],
          set: { flags: { lappuVastaus: 'tyhja' }, rel: { utu: 1 } }, line: 'Palsta jäi tyhjäksi.',
          after: [['utu', 'Sama.'], ['halla', 'Tyhjäkin luetaan.']] },
      ],
    },
    reward: { money: 0, rep: 8 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-4-3', chapter: 4, type: 'mentori', title: 'Vihko naulassa', giver: 'kiisu', optional: true,
    brief: 'Tunnelin seinässä on naula ja naulassa vieraskirja. Kiisun mielestä sun käsiala ei ole vielä sen arvoinen.',
    intro: [
      ['kiisu', 'Tää on vieraskirja! Tänne ei laiteta tagia, tänne laitetaan nimi! Siinä on ero!'],
      ['', 'Edellisellä sivulla on Elvin käsialaa: 6.10, viileää, harmaa. Sitä edellisellä sama. Ja sitä edellisellä.'],
      ['kiisu', 'Kulma pysyy samana koko ajan! Vaikka sua naurattaisi! Mua naurattaa aina!'],
    ],
    win: [['kiisu', 'Noin! Nyt se näyttää siltä, että sulla on ollut mummo!'], ['', 'Kirjoitat nimesi vihkoon. Alla on Utun merkintä. Siinä lukee: Moi.']],
    lose: [['kiisu', 'Kulma karkasi! Se tekee sitä! Pidä purkki samassa asennossa ja liikuta koko kättä!']],
    requires: { missions: ['rp-4-2'] },
    params: { lesson: 'p2-calli', minScore: 62, note: 'Kiisu vihon ääressä: kulma pysyy, koko käsi liikkuu.', skill: { kirjain: 1 } },
    reward: { money: 0, rep: 12, rel: { kiisu: 1 } },
  },
  {
    ...R, id: 'rp-4-4', chapter: 4, type: 'tyyli', title: 'Päivän sana', giver: 'utu', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Utu sanoo keskimäärin yhden sanan päivässä. Tänään se on TAUKO, ja hän haluaa nähdä, kumpi teistä sanoo sen paremmin.',
    intro: [
      ['utu', 'Tauko.'],
      ['kiisu', 'Se haastaa sut! Tai sitten se lähtee syömään! Molemmat on mahdollisia!'],
      ['', 'Utu vetää aitaan pystyviivan ja jää sen toiselle puolelle. Haaste siis.'],
    ],
    win: [['utu', 'Hyvä tauko.'], ['kiisu', 'Kaksi sanaa! Se tykkää susta!']],
    lose: [['utu', 'Uudestaan.'], ['kiisu', 'Se tarkoittaa, että se ei oo vihainen!']],
    requires: { missions: ['rp-4-v'] },
    params: { rival: 'utu', style: 's-throw', word: 'TAUKO', wall: 'wood', seed: 8404, limitMin: 12, minScore: 6.0, winBonus: { money: 20, rep: 6 } },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 65, rep: 22, lossRep: 4, rel: { utu: 1 } }, penalty: { money: 16, rep: 7 },
  },
  {
    ...R, id: 'rp-4-5', chapter: 4, type: 'jury', title: 'Kaksi purkkia', giver: 'halla', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Halla vie sinut Pistoraiteelle, koska tunnelissa ei harjoitella. Matkalla hän ottaa vyöltäsi kaikki purkit paitsi kaksi.',
    intro: [
      ['halla', 'Routa. Ihan hyvää maalia. Tarra painaa enemmän kuin purkki.', sponsori('routa')],
      ['halla', 'Hohka antaa sulle capit. Kuka antaa käden?', sponsori('hohka', 'routa')],
      ['halla', 'Kide. Sun vyö kimaltaa. Tunneli ei.', sponsori('kide', 'routa', 'hohka')],
      ['halla', 'Kairan vyö. Se narisee aina, kun sä epäröit.', sponsori('kaira', 'routa', 'hohka', 'kide')],
      ['halla', 'Ei yhtään tarraa. Sä maksat itse. Sen näkee siitä, ettet tuhlaa.', { sponsor: false }],
      ['halla', 'Kaksi väriä. Loput on kiirettä.'],
      ['halla', 'Jos se ei toimi kahdella, se ei toimi kymmenellä.'],
    ],
    win: [['halla', 'Kaksi riitti.'], ['', 'Hän antaa muut purkit takaisin yksi kerrallaan, niin kuin olisi laskenut ne.']],
    lose: [['halla', 'Sä haikailit kolmatta koko ajan. Se näkyy.']],
    requires: { missions: ['rp-4-v'] },
    params: { wall: 'ratapiha', seed: 8405, minScore: 6.2, criteria: { muoto: 5.8, tekniikka: 5.8 }, prove: ['outline'], theme: 'Oma tagi kahdella värillä. Kontrasti tekee työn, ei paletti.' },
    constraints: { timeMin: 20, maxColors: 2 },
    skills: { outline: 2, viiva: 2 }, estimateCans: [2, 3], consumes: G,
    reward: { money: 70, rep: 26, rel: { utu: 1 } }, penalty: { money: 18, rep: 8 },
  },
]);

registerMissions([
  {
    ...R, ...TUNNELI, id: 'rp-4-6', chapter: 4, type: 'luonnos', title: 'Yhdeksän on matkaa', giver: 'halla', optional: true,
    brief: 'Halla antaa sivun, ei neuvoa. Sama tagi kymmenen kertaa. Lopuksi hän valitsee yhden, eikä perustele.',
    intro: [
      ['halla', 'Kirjoita se kymmenen kertaa. Yhdeksän on matkaa.'],
      ['kiisu', 'Mulla kymmenes on aina huonoin! Siihen mennessä mä oon henkisesti lounaalla!'],
    ],
    win: [['halla', 'Neljäs.'], ['', 'Muuta hän ei sano. Katsot neljättä koko bussimatkan ja näet sen vasta omalla pysäkillä.']],
    lose: [['halla', 'Sä kirjoitit kymmenen eri nimeä.']],
    requires: { missions: ['rp-4-3'], tools: ['blackbook'] },
    params: { task: 'tagi10', minScore: 5.5 },
    skills: { kirjain: 1 },
    reward: { money: 0, rep: 12, rel: { kiisu: 1 } },
  },
  {
    ...R, ...TUNNELI, id: 'rp-4-7', chapter: 4, type: 'battle', title: 'Sama ruutu kahdesti', giver: 'mirja',
    brief: 'Mirjan vuorolistassa on samalla ruudulla kaksi nimeä, sinun ja Kiisun. Lista on virallinen, joten virhe pitää ratkaista virallisesti.',
    intro: [
      ['mirja', 'Olen pahoillani. Kansiossa oli kaksi sivua päällekkäin. Voisitteko sopia asian keskenänne?'],
      ['kiisu', 'Me voidaan taistella siitä! Se on sopimista!'],
      ['halla', 'Kaksitoista minuuttia. Häviäjä pitää toiselle lamppua koko viikon.'],
    ],
    win: [['kiisu', 'Hyvä on! Mä pidän lamppua! Mä pidän sitä niin hyvin, että sua hävettää!'], ['mirja', 'Merkitsen kansioon: osapuolet sopivat.']],
    lose: [['kiisu', 'Mun ruutu! Saat tulla kylään! Tuo keksejä!'], ['mirja', 'Voin varata teille uusinnan. Lomake on kaksipuolinen.']],
    requires: { missions: ['rp-4-5'], tools: MASKI },
    params: { rival: 'kiisu', limitMin: 12, mustWin: true, wall: 'underpass', seed: 8407 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 80, rep: 28, lossRep: 5, rel: { kiisu: 1, mirja: 1 } }, penalty: { money: 20, rep: 8 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-4-8', chapter: 4, type: 'jury', title: 'Sateenpitäjät', giver: 'kiisu',
    brief: 'Taivas repeää kesken aamun. Neljäkymmentä ihmistä juoksee tunneliin, eikä kukaan lähde ennen kuin sade loppuu. Sinulla on purkki kädessä ja yleisö, jota et pyytänyt.',
    intro: [
      ['', 'Sataa vaakasuoraan. Joku pitää salkkua päänsä päällä vielä katon alla.'],
      ['kiisu', 'Niillä ei oo mitään muuta katsottavaa! Mä pidän lamppua, niin kuin lupasin!'],
      ['halla', 'Älä esiinny. Maalaa.'],
    ],
    win: [
      ['', 'Sade lakkaa. Kukaan ei lähde.'],
      ['', 'Salkkumies kysyy, saako seinään koskea. Hänen kätensä on jo puolimatkassa.'],
      ['halla', 'Huomenna. Se on tossa maanantaihin.'],
    ],
    lose: [['', 'Sade lakkaa, ja ihmiset lähtevät yksi kerrallaan. Kukaan ei sano mitään, ja sekin kuuluu.'], ['halla', 'Sä maalasit niille. Maalaa seinälle.']],
    requires: { missions: ['rp-4-7', 'c4-04'], tools: MASKI },
    params: { wall: 'underpass', seed: 8408, minScore: 6.2, criteria: { vari: 5.8 }, prove: ['fade'], theme: 'Lämmin piece keskelle sadetta: oma tagi, jonka fill häipyy viileästä lämpimään.' },
    constraints: { timeMin: 18, minColors: 3 },
    skills: { fade: 2 }, estimateCans: [4, 5], consumes: G,
    reward: { money: 80, rep: 28, rel: { kiisu: 1 } }, penalty: { money: 20, rep: 8 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-4-9', chapter: 4, type: 'apurina', title: 'Mitä jää väliin', giver: 'halla', optional: true,
    brief: 'Halla luonnostelee ja vetää reunat. Sinä täytät. Hän ei selitä, mitä tekee, koska sen näkee.',
    intro: [
      ['halla', 'Mä teen reunat. Sä teet sen, mitä jää väliin.'],
      ['', 'Hän aloittaa, eikä katso sinuun kertaakaan. Hän katsoo sun varjoa seinässä.'],
    ],
    win: [['halla', 'Sä odotit, että pohja kuivui. Moni ei odota.'], ['', 'Vasta kotona tajuat, että hän sanoi kaksi lausetta peräkkäin.']],
    lose: [['halla', 'Raja näkyy. Kauempaa. Kevyemmin. Monta kertaa.']],
    requires: { missions: ['rp-4-5', 'c4-04'], tools: MASKI },
    params: { lesson: 'p3-fade', with: 'halla', minScore: 65, note: 'Hallan häivytys: kaukaa, kevyesti, monta kertaa. Pohja saa kuivua ensin.', skill: { fade: 2 } },
    reward: { money: 0, rep: 16, rel: { utu: 1 } },
  },
  {
    ...R, id: 'rp-4-10', chapter: 4, type: 'jam', title: 'Harmaa ilman harmaata', giver: 'myrsky', district: 'satama', spot: 'satama-kontti', optional: true,
    brief: 'Myrsky on lainannut Jonnalta yhden kontin ja saapuu itse kahdeltatoista. Sana on HARMAA, eikä harmaata maalia saa käyttää kukaan.',
    intro: [
      ['myrsky', 'Aamu on huhu, jota mä en levitä. Nyt on keskipäivä, ja tuuli kääntyi.'],
      ['myrsky', 'Sana on HARMAA. Harmaata ei käytä kukaan. Siihen on kaupungilla yksinoikeus.'],
      ['utu', 'Vihreä.'],
    ],
    win: [['myrsky', 'Tuo on taivas viisi minuuttia ennen ukkosta. Ja sä olit se ukkonen.'], ['kiisu', 'Se tarkoittaa hyvää! Mä oon opetellut sen puhetta!']],
    lose: [['myrsky', 'Sulla oli pilvet. Salama jäi tulematta.'], ['utu', 'Vihreä.']],
    requires: { missions: ['rp-4-7'] },
    params: { wall: 'container', seed: 8410, writers: ['kiisu', 'utu', 'myrsky'], limitMin: 14, theme: 'HARMAA', place: 2, minScore: 6.2 },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 95, rep: 28, lossRep: 6, rel: { myrsky: 1, kiisu: 1 } }, penalty: { money: 24, rep: 8 },
  },
  {
    // a small repeating job: the more you sweep, the more Halla lets you see. Counter: lakaisu
    ...R, ...TUNNELI, id: 'rp-4-h', chapter: 4, type: 'keikka', title: 'Lakaisuvuoro', giver: 'halla', repeat: true, cooldown: 3,
    brief: 'Kello on varttia vaille kuusi. Halla ei ole vielä täällä. Harja on.',
    requires: { missions: ['rp-4-5'] },
    params: {
      goal: 'Lakaise tunneli ennen kuin kukaan ehtii pyytää',
      scene: [
        ['', 'Lakaiset oikealta vasemmalle. Pulloja kaksi, bussilippuja yhdeksän, yksi lapsen hanska.'],
        ['', 'Panet hanskan naulaan vieraskirjan viereen. Joku kaipaa sitä jo.'],
        ['halla', 'Sä lakaiset väärinpäin.'],
        ['', 'Hän ei kuitenkaan ota harjaa pois.'],
      ],
      after: 'Tunneli on puhdas. Hetken.',
    },
    variants: [
      { when: { count: { lakaisu: 5 } }, scene: [
        ['', 'Harja on nojallaan sillä puolella, jolta sä aloitat. Joku on siirtänyt sen siihen valmiiksi.'],
        ['halla', 'Sä lakaiset oikealta. Mä lakaisen vasemmalta.'],
        ['', 'Harjoja on nyt kaksi. Toinen on uusi ja huono, ja se on Hallalla.'],
        ['elvi', 'Huomenta, kaksi.'],
      ] },
      { when: { count: { lakaisu: 3 } }, scene: [
        ['', 'Seitsemännen lampun alla ei ole koskaan roskia. Lakaiset sen silti kahdesti, koska niin tässä tehdään.'],
        ['', 'Halla näkee sen tunnelin suulta. Hän ei sano mitään, mutta kävelee loppumatkan hitaammin.'],
      ] },
      { when: { count: { lakaisu: 1 } }, scene: [
        ['', 'Hanska on haettu. Naulassa on sen tilalla karamelli paperissa.'],
        ['', 'Annat karamellin Hallalle. Hän katsoo sitä niin kuin se olisi kuitti.'],
        ['halla', 'Mä en syö karkkia.'],
        ['', 'Karamelli menee taskuun.'],
      ] },
    ],
    reward: { money: 8, rep: 1, each: { count: { lakaisu: 1 } } },
  },
  {
    ...R, ...TUNNELI, id: 'rp-4-k', chapter: 4, type: 'jury', title: 'Katselmus', giver: 'halla',
    brief: 'Valtuutettu Sillankorva tulee perjantaina katsomaan tunnelia. Halla antaa sinulle koko viikon ja pisimmän seinän. Itse hän lupaa lakaista kahdesti.',
    intro: [
      ['mirja', 'Kalenterissa on kaksitoista minuuttia. Kävelyyn menee kaksi. Loput kymmenen ovat seinän.'],
      ['halla', 'Ensimmäinen viikko oli hyvä. Älä toista sitä.', { score: { 'rp-4-2': 7.5 } }],
      ['halla', 'Ensimmäinen viikko oli lämmittelyä. Nyt ei lämmitellä.', { not: { score: { 'rp-4-2': 7.5 } } }],
      ['halla', 'Kymmenen minuuttia yhdelle seinälle. Niin pitkään ei oo katsonut kukaan.'],
    ],
    win: [
      ['', 'Perjantaina yhdeksältä suulla seisoo nuori mies, jolla on lomake ja liian ohuet kengät.'],
      ['iiro', 'Iiro Lampi, valtuutetun avustaja. Hän on estynyt. Hän lähetti minut.'],
      ['halla', 'Lamppu.'],
      ['iiro', 'Lampi. Kohta yksi: onko tila viihtyisä?'],
      ['elvi', 'Mikä tila? Tämä on tunneli.'],
      ['iiro', 'Palstalla luki: tulkaa katsomaan. Hän kysyi, kuka sen kirjoitti. Hän kysyi sitä kahdesti.', { flag: { lappuVastaus: 'kutsu' } }],
      ['iiro', 'Lapussa luki, että avoinna tiistaisin. Nyt on perjantai. Onko teillä poikkeusaukiolo?', { flag: { lappuVastaus: 'aika' } }],
      ['iiro', 'Mielipidepalsta oli tyhjä. Hän ei tiennyt, kumpaan pinoon se kuuluu. Se on nyt hänen pöydällään.', { flag: { lappuVastaus: 'tyhja' } }],
      ['', 'Iiro jää seinän eteen. Lomakkeessa ei ole kohtaa sille, mitä hän tekee.'],
      ['elvi', 'Esko ei ole ikinä kävellyt tästä. Kiertää sillan kautta, satoi tai paistoi.'],
    ],
    lose: [['halla', 'Perjantai on vielä edessä. Telaa ja tee uudestaan.'], ['mirja', 'Siirsin kokousta tunnilla. Sanoin, että maali kuivuu. Se on sentään totta.']],
    requires: { missions: ['rp-4-8', 'rp-4-4'] },
    params: { wall: 'underpass', seed: 8411, minScore: 6.5, criteria: { sommittelu: 6.0, tekniikka: 6.0 }, theme: 'Koko viikon seinä: oma tagi isona, tausta mukana ja reunat viimeisteltyinä. Sen pitää kestää kymmenen minuutin katse.' },
    constraints: { timeMin: 24, minColors: 4 },
    skills: { outline: 2, taytto: 2, sommittelu: 1 }, estimateCans: [5, 8], consumes: G,
    reward: { money: 130, rep: 35, rel: { halla: 1, mirja: 1, iiro: 1 }, items: [{ cap: 'skinny', n: 2 }], note: { id: 'rp-silta', title: 'Kiertää sillan kautta', text: 'Sillankorva ei tullut. Elvin mukaan hän ei ole koskaan kävellyt tunnelin läpi. Kukaan ei ole kysynyt, miksi.', npc: 'elvi' } },
    penalty: { money: 32, rep: 10 },
  },
]);
