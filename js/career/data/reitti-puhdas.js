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
//
// Key missions can carry a closing scene, params.loppu: [lines]. It plays line by line when the result of the first pass is closed.
import { registerMissions } from '../missions.js';
import { registerNpc } from '../world.js';
import { onResultView, playScene } from '../ui.js';

onResultView(({ out, m, dialog }) => {
  if (out.ok && !out.replay && m.params?.loppu) dialog.addEventListener('close', () => playScene(m.params.loppu, m), { once: true });
});

[
  { id: 'elvi', name: 'Elvi Harju', role: 'Tunnelin vakiokulkija', color: '#c8b6a0', bio: 'Kävelee tunnelin läpi joka aamu kymmenen yli kuusi. Sanoo huomenta seinälle, ei ihmisille.' },
  { id: 'iiro', name: 'Iiro Lampi', role: 'Valtuutetun avustaja', color: '#8fd0c4', bio: 'Lomake, liian ohuet kengät ja hyvät tavat. Mittaa kaiken, minkä ehtii.' },
  { id: 'aada', name: 'Aada', role: 'Päiväkotijonon toinen', color: '#ffd35c', bio: 'Viisi ja puoli vuotta, heijastinliivi. Kysyy sen, mitä muut miettivät.' },
].forEach(registerNpc);

const R = { route: 'puhdas' };
const TUNNELI = { district: 'ratavarsi', spot: 'rata-tunneli' };
const G = { hanskat: 1 };
const MASKI = ['suojain'];
// one line for one sponsor, also when the player has two of them
const sponsori = (id, ...ennen) => ({ sponsor: id, not: { sponsor: ennen } });
// the two tones after the midpoint
const KESA = { flag: { tunneliSopu: 'kesa' } }, EI = { flag: { tunneliSopu: 'ei' } };
const jompi = (a, b) => ({ any: [{ done: a }, { done: b }] });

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
      ['', 'Perjantaina yhdeksältä Halla lakaisee kolmannen kerran. Elvi on tullut katsomaan, vaikka kello on aivan väärä.'],
      ['elvi', 'Huomenta, juhla-asu.'],
    ],
    lose: [['halla', 'Perjantai on vielä edessä. Telaa ja tee uudestaan.'], ['mirja', 'Siirsin kokousta tunnilla. Sanoin, että maali kuivuu. Se on sentään totta.']],
    requires: { missions: ['rp-4-8', 'rp-4-4'] },
    params: { wall: 'underpass', seed: 8411, minScore: 6.5, criteria: { sommittelu: 6.0, tekniikka: 6.0 }, theme: 'Koko viikon seinä: oma tagi isona, tausta mukana ja reunat viimeisteltyinä. Sen pitää kestää kymmenen minuutin katse.',
      loppu: [
        ['', 'Suulla seisoo nuori mies, jolla on lomake ja liian ohuet kengät. Valtuutettua ei näy.'],
        ['iiro', 'Iiro Lampi, valtuutetun avustaja. Hän on estynyt. Hän lähetti minut.'],
        ['halla', 'Lamppu.'],
        ['iiro', 'Lampi. Kohta yksi: onko tila viihtyisä?'],
        ['elvi', 'Mikä tila? Tämä on tunneli.'],
        ['iiro', 'Palstalla luki: tulkaa katsomaan. Hän kysyi, kuka sen kirjoitti. Hän kysyi sitä kahdesti.', { flag: { lappuVastaus: 'kutsu' } }],
        ['iiro', 'Lapussa luki, että avoinna tiistaisin. Nyt on perjantai. Onko teillä poikkeusaukiolo?', { flag: { lappuVastaus: 'aika' } }],
        ['iiro', 'Mielipidepalsta oli tyhjä. Hän ei tiennyt, kumpaan pinoon se kuuluu. Se on yhä hänen pöydällään.', { flag: { lappuVastaus: 'tyhja' } }],
        ['', 'Iiro jää seinän eteen. Lomakkeessa ei ole kohtaa sille, mitä hän tekee.'],
        ['elvi', 'Esko ei ole ikinä kävellyt tästä. Kiertää sillan kautta, satoi tai paistoi.'],
        ['halla', 'Miksi?'],
        ['elvi', 'Sitä ei ole kukaan kysynyt.'],
      ] },
    constraints: { timeMin: 24, minColors: 4 },
    skills: { outline: 2, taytto: 2, sommittelu: 1 }, estimateCans: [5, 8], consumes: G,
    reward: { money: 130, rep: 35, rel: { halla: 1, mirja: 1, iiro: 1 }, items: [{ cap: 'skinny', n: 2 }], note: { id: 'rp-silta', title: 'Kiertää sillan kautta', text: 'Sillankorva ei tullut. Elvin mukaan hän ei ole koskaan kävellyt tunnelin läpi. Kukaan ei ole kysynyt, miksi.', npc: 'elvi' } },
    penalty: { money: 32, rep: 10 },
  },
]);

// ---------- Chapter 5: Kesäsopu ----------
registerMissions([
  {
    ...R, ...TUNNELI, id: 'rp-5-1', chapter: 5, type: 'jury', title: 'Neljätoista ruutua', giver: 'iiro',
    brief: 'Iiro on mitannut mainosnäytöille paikat ja piirtänyt ne liidulla seinään. Neljätoista suorakaidetta, ja hän on pyytänyt jokaista anteeksi erikseen.',
    intro: [
      ['iiro', 'Anteeksi. Liitu lähtee vedellä. Kokeilin kotona.'],
      ['kiisu', 'Toisen työn päälle ei mennä! Onks liitu työ?!'],
      ['halla', 'Se käytti viivainta. Se on työ.'],
      ['halla', 'Mene ruuduista läpi. Älä päälle.'],
    ],
    win: [
      ['iiro', 'Laskin, monenko ruudun läpi nimesi kulkee. Neljäntoista. Kirjasin sen kohtaan muuta.'],
      ['elvi', 'Huomenta, ikkunat.'],
      ['', 'Illalla Iiro pesee liidut pois itse. Hän kiertää sinun maalisi joka ainoasta kohdasta.'],
    ],
    lose: [['halla', 'Ruudut voitti. Ne on suorempia kuin sä.'], ['iiro', 'Voin piirtää ne uudestaan. Olen nyt aika nopea.']],
    requires: { missions: ['rp-4-k'], tools: MASKI },
    params: { wall: 'underpass', seed: 8501, minScore: 6.5, criteria: { sommittelu: 6.2, flow: 6.0 }, theme: 'Pitkä tagi, joka kulkee koko seinän läpi pysähtymättä. Jaa seinä mielessäsi ruutuihin ja ylitä jokainen raja yhdellä liikkeellä.' },
    constraints: { timeMin: 22, minColors: 3, maxColors: 5 },
    skills: { sommittelu: 1, viiva: 2 }, estimateCans: [4, 6], consumes: G,
    reward: { money: 110, rep: 32, rel: { iiro: 1 } }, penalty: { money: 28, rep: 10 },
  },
  {
    ...R, id: 'rp-5-2', chapter: 5, type: 'mentori', title: 'Tuuliviiri', giver: 'myrsky', district: 'tehdas', spot: 'tehdas-studio', optional: true,
    brief: 'Myrsky suostuu opettamaan, mutta vasta keskipäivällä. Villi kirjain alkaa luurangosta, ja jokaisella nuolella on suunta.',
    intro: [
      ['myrsky', 'Nuoli ei ole koriste. Nuoli on tuuliviiri. Jos se osoittaa minne sattuu, kukaan ei tiedä säätä.'],
      ['myrsky', 'Luuranko ensin. Sitten liha. Salamat vasta lopuksi, ja vain jos on pakko.'],
    ],
    win: [['myrsky', 'Nyt siinä on ilmavirta. Pidä kiinni, ettei se vie kirjainta mennessään.']],
    lose: [['myrsky', 'Komea. Mutta missä päin on pohjoinen? Sun nuolet riitelee keskenään.']],
    requires: { missions: ['rp-5-1'] },
    params: { lesson: 'p4-wild', minScore: 62, note: 'Myrsky: jokainen nuoli on tuuliviiri. Se osoittaa sinne, minne kirjain on menossa.', skill: { kirjain: 2 } },
    reward: { money: 0, rep: 18, rel: { myrsky: 1 } },
  },
  {
    ...R, id: 'rp-5-3', chapter: 5, type: 'jury', title: 'Viisi ratamiestä', giver: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Leena Hiekkala on löytänyt arkistosta kuvan viidestä ratamiehestä. Hän haluaa nimet vanhan vaunun kylkeen käsialalla, jonka lukee ilman silmälaseja.',
    intro: [
      ['leena', 'Kuva on otettu vuotta ennen tunnelia. Silloin tästä mentiin radan yli. Juosten.'],
      ['leena', 'Kuvan taakse on kirjoitettu nimet: Toivo, Aarne, Urho ja Eino. Viides on tuhriintunut.'],
      ['halla', 'Jätä sille paikka.'],
    ],
    win: [
      ['leena', 'Neljä nimeä ja yksi aukko. Museolle on jo soitettu. Kaikki kysyvät, kuka puuttuu.'],
      ['leena', 'Arkistossa mikään ei katoa. Se on vain väärässä mapissa. Yleensä ruuvien alla.'],
    ],
    lose: [['leena', 'Kirjaimet ovat komeat, mutta onko tuo nyt Eino vai Aino?'], ['halla', 'Ne on jonkun nimiä. Hidasta.']],
    requires: { missions: ['rp-5-1'] },
    params: { wall: 'wagon', seed: 8503, minScore: 6.5, criteria: { muoto: 6.2 }, prove: ['letters'], theme: 'Neljä nimeä vaunun kylkeen omalla käsialallasi: TOIVO, AARNE, URHO ja EINO. Viidennelle jää tyhjä paikka.' },
    constraints: { timeMin: 22, maxColors: 4 },
    skills: { kirjain: 1, pinta: 1 }, estimateCans: [3, 5], consumes: G,
    reward: { money: 110, rep: 32, rel: { leena: 1 }, note: { id: 'rp-viides', title: 'Viides mies', text: 'Kuvassa on viisi ratamiestä ja neljä nimeä. Kuva on otettu vuotta ennen kuin tunneli rakennettiin. Viidennelle jätettiin paikka vaunun kylkeen.', npc: 'leena' } },
    penalty: { money: 28, rep: 10 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-5-v', chapter: 5, type: 'valinta', title: 'Kesäsopu', giver: 'mirja',
    brief: 'Mirja tulee tiistaina kello kuusi väärissä kengissä ja oikean kansion kanssa. Kansiossa on sopu, ja sopu on puolikas.',
    requires: { missions: ['rp-5-3'] },
    params: {
      goal: 'Päätä, riittääkö teille puoli vuotta',
      ask: 'Otatteko kesän?',
      lead: 'Kumpikaan ei ole väärä vastaus. Talvi vain näyttää erilaiselta.',
      scene: [
        ['', 'Mirja on tunnelissa ennen Elviä. Niin ei ole koskaan käynyt.'],
        ['mirja', 'Sain neuvoteltua tämän. Tunneli pysyy laillisena seinänä toukokuusta syyskuuhun. Talveksi tulee portti.'],
        ['mirja', 'Se on puoli vuotta. Viime viikolla se oli nolla.'],
        ['kiisu', 'Kesällä täällä ei oo huurua! Huuru on puolet koko tunnelista!'],
        ['mirja', 'Jos vastaatte ei, asia palaa kokonaan valtuutetun pöydälle. Silloin en voi luvata edes valoja.'],
        ['', 'Halla lakaisee. Harja pysähtyy kerran, sanan portti kohdalla.'],
        ['halla', 'Päätä sä. Mä en osaa jakaa vuotta kahtia.'],
      ],
      options: [
        { id: 'kesa', name: 'Otetaan kesä, talvi haetaan sitten', short: 'KESÄ', color: '#f5c518', body: ['Puoli vuotta on enemmän kuin ei mitään, ja se on varma.', 'Portti tulee marraskuun lopussa. Halla ei pidä tästä.'],
          set: { flags: { tunneliSopu: 'kesa' }, rel: { mirja: 1, halla: -1 }, note: { id: 'rp-sopu', title: 'Puolikas vuosi', text: 'Otit kesän. Tunneli on teidän toukokuusta syyskuuhun, ja talveksi tulee portti. Halla sanoi: selvä.', npc: 'mirja' } },
          line: 'Sopu on allekirjoitettu. Puoli vuotta on teidän.',
          after: [['mirja', 'Kiitos. Tiedän, miltä tämä tuntuu. Minulla on kansiossa yhdeksän puolikasta.'], ['halla', 'Selvä.'], ['', 'Halla nojaa harjan seinään ja lähtee. Kello on vasta puoli seitsemän.']] },
        { id: 'ei', name: 'Ei puolikkaita', short: 'EI', color: '#7fd1ff', body: ['Koko vuosi tai ei mitään. Jos häviätte, tunneli menee kokonaan.', 'Valtuusto päättää keväällä.'],
          set: { flags: { tunneliSopu: 'ei' }, rel: { halla: 1 }, note: { id: 'rp-sopu', title: 'Ei puolikkaita', text: 'Et ottanut puolikasta vuotta. Seuraavana iltana tunnelin lamput sammuivat huoltoa varten. Halla sanoi: hyvä.', npc: 'halla' } },
          line: 'Sopua ei tullut. Nyt kaikki on pelissä.',
          after: [['mirja', 'Arvasin. Toin kansion silti, koska niin kuuluu tehdä.'], ['halla', 'Hyvä.'], ['', 'Seuraavana iltana lamput sammuvat. Suulla on lappu: Huoltokatko. Päivämäärää siinä ei ole.']] },
      ],
    },
    reward: { money: 0, rep: 12 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-5-4k', chapter: 5, type: 'jury', title: 'Kaksi viikkoa hiljaa', giver: 'utu', show: KESA,
    brief: 'Tiistai, kello kuusi. Halla ei ole täällä. Harja nojaa seinään seitsemännen lampun alla, ja sinulla on ruutu, jota kukaan ei tule katsomaan.',
    intro: [
      ['elvi', 'Missä se toinen on?'],
      ['utu', 'Kotona.'],
      ['', 'Utu kirjoittaa vieraskirjaan ja sulkee vihon. Luet sen, kun hän on mennyt. Siinä lukee: Kylmä.'],
      ['', 'Lakaiset tunnelin. Harja tuntuu lainatulta.'],
    ],
    win: [['elvi', 'Huomenta, yksin.'], ['', 'Seuraavana tiistaina harja on eri lampun alla kuin mihin sen jätit. Joku on käynyt katsomassa.']],
    lose: [['utu', 'Uudestaan.'], ['elvi', 'Kyllä se tuon katsoo, vaikkei sano. Tee sellainen, jota kannattaa katsoa salaa.']],
    requires: { missions: ['rp-5-v', 'c5-05'], tools: MASKI },
    params: { wall: 'underpass', seed: 8504, minScore: 6.6, criteria: { tekniikka: 6.2 }, prove: ['fade', 'outline'], theme: 'Viileä piece hiljaisimpaan ruutuun: oma tagi sinisen sävyillä, häivytys ilman yhtään rajaa.' },
    constraints: { timeMin: 24, minColors: 3, requireColors: ['c126'] },
    skills: { fade: 2, outline: 2 }, estimateCans: [4, 6], consumes: G,
    reward: { money: 120, rep: 34, rel: { utu: 1, elvi: 1 } }, penalty: { money: 30, rep: 10 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-5-4e', chapter: 5, type: 'jury', title: 'Huoltokatko', giver: 'halla', show: EI,
    brief: 'Tunnelin lamput ovat sammuneet huoltoa varten. Kukaan ei ole nähnyt huoltomiestä. Halla on tuonut kaksi otsalamppua.',
    intro: [
      ['iiro', 'Soitin huoltoon. Huollon mukaan huoltoa ei ole. Kirjasin molemmat vastaukset.'],
      ['halla', 'Kromi ja musta. Muu ei näy täällä.'],
      ['elvi', 'Minä kuljin tästä pimeässä kokonaisen talven. Ei minua lamppu pidättele.'],
    ],
    win: [['elvi', 'Huomenta, kiiltävä.'], ['', 'Pyörän valo pyyhkäisee seinän yli, ja nimesi syttyy kirjain kerrallaan. Kuski kääntyy ympäri ja ajaa ohi uudestaan.']],
    lose: [['halla', 'Kromi näyttää jokaisen epäröinnin. Se on sen hyvä puoli.'], ['iiro', 'Kohtaan valaistus kirjoitin: vaihteleva.']],
    requires: { missions: ['rp-5-v', 'c5-05'], tools: MASKI },
    params: { wall: 'underpass', seed: 8504, minScore: 6.6, criteria: { tekniikka: 6.2 }, prove: ['chrome', 'outline'], theme: 'Kromia ja mustaa pimeään tunneliin: oma tagi, joka syttyy, kun pyörän valo osuu siihen.' },
    constraints: { timeMin: 24, requireColors: ['m0', 'g0'], maxColors: 4 },
    skills: { erikois: 1, outline: 2 }, estimateCans: [4, 6], consumes: G,
    reward: { money: 120, rep: 34, rel: { elvi: 1, iiro: 1 } }, penalty: { money: 30, rep: 10 },
  },
]);

registerMissions([
  {
    ...R, ...TUNNELI, id: 'rp-5-5', chapter: 5, type: 'apurina', title: 'Routaraja', giver: 'halla',
    brief: 'Yksi seinä, kaksi puolta. Hallan puoli on jäätä. Sinun puolesi saa olla, mitä se on. Keskellä on kohta, jossa ne koskevat.',
    intro: [
      ['', 'Kolmantena tiistaina Halla seisoo suulla. Hän ei selitä kahta viikkoa. Hän ojentaa purkin.', KESA],
      ['', 'Kaksi otsalamppua, yksi seinä. Valokiilat osuvat toisiinsa keskellä.', EI],
      ['halla', 'Vasen puoli on mun. Sä tiedät sen jo.', { picked: { 'c3-05': 'vierekkain' } }],
      ['halla', 'Satamassa sä maalasit meidän nimellä. Tänään sä kirjoitat omasi.', { picked: { 'c3-05': 'kylla' } }],
      ['halla', 'Satamassa sä sanoit: mun nimi tai ei mitään. Tänään se mahtuu tähän.', { picked: { 'c3-05': 'ei' } }],
      ['halla', 'Mun puoli on kylmä. Sun puoli on se toinen.'],
    ],
    win: [['halla', 'Keskeltä ei näe, kumpi teki mitä.'], ['', 'Hän katsoo sitä kohtaa pitkään. Se taitaa olla paras asia, minkä hän on tänä vuonna sanonut.']],
    lose: [['halla', 'Raja jäi näkyviin. Se näyttää riidalta.']],
    requires: { when: jompi('rp-5-4k', 'rp-5-4e'), why: 'Maalaa ensin yksi viikko ilman apua' },
    params: { lesson: 'p3-routa', with: 'halla', minScore: 65, note: 'Kylmä ja lämmin kohtaavat keskellä. Huurre tehdään purkkia kallistamalla, ei piirtämällä.', skill: { sommittelu: 1 } },
    reward: { money: 0, rep: 20, rel: { utu: 1 } },
  },
  {
    ...R, id: 'rp-5-6', chapter: 5, type: 'battle', title: 'Panoksena yksi aamu', giver: 'myrsky', district: 'tehdas', spot: 'tehdas-tiili', optional: true,
    brief: 'Myrsky ehdottaa vetoa. Jos sinä voitat, hän herää kerran kuudelta. Jos hän voittaa, sinä kannat hänen tikkaitaan kevääseen asti.',
    intro: [
      ['myrsky', 'Kutomon pääty, viisitoista minuuttia. Mun panos on yksi aamu. Mulla niitä ei oo montaa.'],
      ['kiisu', 'Se ei oo nähnyt aamua sitten rippileirin!'],
      ['myrsky', 'Se oli sumuinen. Mä en nähnyt sitä silloinkaan.'],
    ],
    win: [['myrsky', 'Yksi aamu siis. Mä en kerro, mikä niistä. Säätä ei tilata.'], ['kiisu', 'Mä haluan nähdä sen! Mä otan siitä kuvan! Mä kehystän sen!']],
    lose: [['myrsky', 'Aamu säilyy huhuna. Tuu uudestaan, kun tuuli on sun puolella.']],
    requires: { missions: ['rp-5-1'] },
    params: { rival: 'myrsky', limitMin: 15, mustWin: true, wall: 'brick', seed: 8506 },
    skills: { d3: 2, pinta: 1 }, estimateCans: [4, 6], consumes: G,
    reward: { money: 130, rep: 38, lossRep: 8, rel: { myrsky: 1 } }, penalty: { money: 32, rep: 11 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-5-7k', chapter: 5, type: 'jury', title: 'Viimeinen iltapäivä auki', giver: 'mirja', show: KESA,
    brief: 'Portti asennetaan tänään. Asentajat syövät pitkän lounaan, ja siihen asti tunneli on auki. Maalaa seinä, jonka näkee vielä kalterien läpi.',
    intro: [
      ['mirja', 'Asentajat aloittavat yhdeltä. Pyysin heitä syömään rauhassa. Tilasin heille jälkiruoan.'],
      ['halla', 'Tää on musta huono sopu.'],
      ['halla', 'Mutta sä oot ollut täällä joka tiistai. Mä laskin.'],
    ],
    win: [
      ['', 'Portti menee kiinni. Seinä näkyy sen läpi viipaleina, ja jokaisessa viipaleessa on pala nimeäsi.'],
      ['mirja', 'Tässä on huoltoavain. Virallisesti joku lakaisee täällä myös talvella. Tiistaisin. Kuudelta.'],
      ['', 'Halla pitää avainta kämmenellään. Se on vielä lämmin Mirjan taskusta.'],
    ],
    lose: [['mirja', 'Soitin asentajille. He ottavat vielä kahvin. Ja santsaavat.'], ['halla', 'Kalterit syö kaiken pienen. Isommin.']],
    requires: { missions: ['rp-5-4k'], tools: MASKI },
    params: { wall: 'underpass', seed: 8507, minScore: 6.8, criteria: { sommittelu: 6.4 }, prove: ['outline'], theme: 'Iso ja selkeä piece, joka pysyy luettavana portin läpi: leveät kirjaimet, vahva outline, ei pikkuroinaa.' },
    constraints: { timeMin: 26, minColors: 3 },
    skills: { outline: 2, sommittelu: 2 }, estimateCans: [5, 8], consumes: G,
    reward: { money: 140, rep: 38, rel: { halla: 1, mirja: 1 } }, penalty: { money: 35, rep: 11 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-5-7e', chapter: 5, type: 'jury', title: 'Neljäkymmentä pyörälamppua', giver: 'elvi', show: EI,
    brief: 'Huoltokatko jatkuu kolmatta viikkoa. Elvi on maininnut asiasta kirjastossa, kaupassa ja hammaslääkärissä. Kello kuusi tunnelin suulla on jono pyöriä.',
    intro: [
      ['elvi', 'Minä vain mainitsin. Jokaiselle.'],
      ['', 'Neljäkymmentä pyörää ajaa sisään ja kääntyy seinää kohti. Neljäkymmentä etuvaloa syttyy yhtä aikaa.'],
      ['halla', 'Noin paljon valoa täällä ei oo ollut ikinä.'],
    ],
    win: [
      ['', 'Kukaan ei lähde ennen kuin viimeinen viiva on kuiva. Joku soittaa töihin ja sanoo, että valoissa meni.'],
      ['elvi', 'Huomenta, koko porukka.'],
      ['', 'Halla nyökkää jokaiselle pyörälle erikseen. Neljäkymmentä nyökkäystä. Laskit ne.'],
    ],
    lose: [['elvi', 'He tulevat kyllä huomennakin. Minä mainitsen uudestaan.'], ['halla', 'Pieni hukkuu valoon. Isommin.']],
    requires: { missions: ['rp-5-4e'], tools: MASKI },
    params: { wall: 'underpass', seed: 8507, minScore: 6.8, criteria: { sommittelu: 6.4 }, prove: ['outline'], theme: 'Iso ja selkeä piece neljänkymmenen pyörälampun valossa: leveät kirjaimet, vahva outline, näkyy viimeiseenkin pyörään.' },
    constraints: { timeMin: 26, minColors: 3 },
    skills: { outline: 2, sommittelu: 2 }, estimateCans: [5, 8], consumes: G,
    reward: { money: 140, rep: 38, rel: { elvi: 1, iiro: 1 } }, penalty: { money: 35, rep: 11 },
  },
  {
    ...R, id: 'rp-5-8', chapter: 5, type: 'jury', title: 'Koska on lunta', giver: 'aada', district: 'ratavarsi', spot: 'rata-aita', optional: true,
    brief: 'Ensilumi. Päiväkodin heijastinliivijono pysähtyy työmaa-aidalle, eikä jatka matkaa ennen kuin saa vastauksen.',
    intro: [
      ['aada', 'Miks te maalaatte, jos se menee kuitenkin pois?'],
      ['', 'Kukaan ei vastaa. Jopa Kiisu on hiljaa.'],
      ['halla', 'Miks sä teet lumiukon?'],
      ['aada', 'No koska on lunta.'],
      ['halla', 'Niin.'],
    ],
    win: [
      ['aada', 'Sun nimi sulaa.'],
      ['halla', 'Niin sen pitää.'],
      ['', 'Iltapäivällä tunnelin suulla seisoo kaksi pientä lumiukkoa vierekkäin. Toisella on harja.'],
    ],
    lose: [['aada', 'Toi ei sula. Toi valuu.'], ['halla', 'Se oli hyvä arvostelu.']],
    requires: { missions: ['rp-5-v'] },
    params: { wall: 'wood', seed: 8508, minScore: 6.6, criteria: { vari: 6.0 }, prove: ['drips'], theme: 'Oma tagi, josta sulaa lunta: valkoinen päällä, sininen varjossa ja valumat, jotka lähtevät juuri sieltä, mistä sinä päätät.' },
    constraints: { timeMin: 20, requireColors: ['g7', 'c125'], maxColors: 5 },
    skills: { purkki: 2 }, estimateCans: [3, 5], consumes: G,
    reward: { money: 110, rep: 32, rel: { kiisu: 1 } }, penalty: { money: 28, rep: 10 },
  },
  {
    ...R, id: 'rp-5-9', chapter: 5, type: 'luonnos', title: 'Tila kaikille', giver: 'raami', district: 'haarala', spot: 'haarala-paja', optional: true,
    brief: 'Tunneliin tulee ilta, johon kutsutaan kaikki. Siitä pitää olla kuva ennen kuin on seinä. Raami antaa pöydän, kynän ja kaksi kuppia kahvia.',
    intro: [
      ['', 'Halla pitää kuppia molemmin käsin. Hän ei juo.'],
      ['raami', 'Kolmekymmentä vuotta mä oon keittänyt tätä, ja nyt joku käyttää sitä oikein.'],
      ['halla', 'Mä lämmitän käsiä.'],
    ],
    win: [['raami', 'Tossa on tilaa kaikille. Se on vaikein asia piirtää.'], ['', 'Halla laskee kupin pöydälle täytenä. Raami juo senkin, ettei mene hukkaan.']],
    lose: [['raami', 'Sä piirsit itsesi isoimmaksi. Mä ymmärrän sen hyvin. Tee uusi.']],
    requires: { missions: ['rp-5-v'], tools: ['blackbook'] },
    params: { task: 'piece3d', minScore: 5.8 },
    skills: { sommittelu: 1, d3: 2 },
    reward: { money: 0, rep: 16, rel: { raami: 1 } },
  },
  {
    ...R, ...TUNNELI, id: 'rp-5-k', chapter: 5, type: 'jam', title: 'Tunnelin puolustus', giver: 'halla',
    brief: 'Kutsussa lukee: tuo lamppu ja purkki. Kaikki, jotka ovat joskus maalanneet tunnelissa, on kutsuttu takaisin yhdeksi illaksi.',
    variants: [{ when: KESA, brief: 'Mirjan sopimuksessa on pieni kohta seitsemän: tapahtumat. Portti aukeaa yhdeksi illaksi, ja kaikki, jotka ovat joskus maalanneet tunnelissa, on kutsuttu takaisin.' }],
    intro: [
      ['mirja', 'Kohta seitsemän: tapahtumat. Kirjoitin sen itse. Pienellä.', KESA],
      ['', 'Tunnelin suulta lähtee valojen jono. Se yltää sillalle asti.', EI],
      ['kajo', 'Yövuoro tuli. Kaksitoista otsalamppua ja yksi termari. Termarin kaatajaa ei löydetä.', { crew: 'yovuoro' }],
      ['tilda', 'Mä toin harmaata neljätoista sävyä. Ihan vaan, että tiedätte, mitä vastustatte.', { crew: 'savykartta' }],
      ['ruusu', 'Kuusikymmentä purkkia, neljätoista ihmistä, yksi pulla. Mä laskin sen pullan kahdesti.', { crew: 'betonikukat' }],
      ['raami', 'Sulla ei muka oo crewiä. Katso taaksesi ja laske uudestaan.', { crew: false }],
      ['halla', 'Naapurin raja on raja. Muuten tehkää mitä osaatte.'],
    ],
    win: [
      ['kiisu', 'Kuuskytkolme nimeä! Mä laskin! Joku itki! Se olin mä!'],
      ['', 'Kymmeneltä portin pitäisi mennä kiinni. Iiro katsoo rannettaan ja sanoo kellonsa pysähtyneen. Se tikittää.', KESA],
      ['', 'Kymmeneltä tunnelin lamput syttyvät kaikki kerralla. Iiro seisoo sähkökaapin vieressä, kaapin ovi auki.', EI],
      ['iiro', 'Huolto päättyi kolme viikkoa sitten. Kukaan ei ollut kysynyt.', EI],
    ],
    lose: [['halla', 'Täällä on neljä seinää, jotka tuli valmiiksi. Ja yksi, joka jännitti.'], ['kiisu', 'Uusinta! Kaikilla on vielä paristoja!']],
    requires: { when: jompi('rp-5-7k', 'rp-5-7e'), why: 'Tunnelissa on ensin yksi seinä kesken' },
    params: { wall: 'underpass', seed: 8511, writers: ['halla', 'myrsky', 'kiisu', 'utu'], limitMin: 18, theme: '', place: 3, minScore: 6.5,
      loppu: [
        ['', 'Aamulla tunnelissa on hiljaista. Lattialla on yksi hansikas, kolme paristoa ja puolikas pulla.'],
        ['', 'Tunnelin perällä on tagi, jota kukaan ei nähnyt tehtävän. TÄHKÄ. Ilman kruunua.'],
        ['kiisu', 'Se kävi täällä! Se kävi täällä, eikä se sanonut mitään!'],
        ['utu', 'Sanoi.'],
        ['iiro', 'Minulla on kirje. Pyysin saada tuoda sen itse. Se ei tee siitä parempaa.'],
        ['sillankorva', 'Tunnelin käyttötarkoitus saatetaan valtuuston äänestettäväksi. Illan osallistujamäärä on merkitty tiedoksi.'],
        ['elvi', 'Äänestää paikasta, jossa ei ole käynyt.'],
        ['halla', 'Sitten sen pitää käydä.'],
      ] },
    skills: { outline: 2, taytto: 2 }, estimateCans: [4, 6], consumes: G,
    reward: { money: 190, rep: 42, lossRep: 8, rel: { kiisu: 1, utu: 1, myrsky: 1 }, note: { id: 'rp-aanestys', title: 'Kuusikymmentäkolme nimeä', text: 'Kaikki tulivat takaisin yhdeksi illaksi. Nyt valtuusto äänestää. Mies, joka esitti asian, ei ole käynyt täällä kertaakaan.', npc: 'halla' } },
    penalty: { money: 45, rep: 12 },
  },
]);

// ---------- Chapter 6: Kävely ----------
registerMissions([
  {
    ...R, ...TUNNELI, id: 'rp-6-1', chapter: 6, type: 'tarina', title: 'Vuosirenkaat', giver: 'elvi',
    brief: 'Kaksikymmentäkolme astetta pakkasta. Elvi seisoo tunnelissa ja pitää kädessään jotain, mitä hän ei suostu panemaan taskuun.',
    requires: { missions: ['rp-5-k'] },
    params: {
      goal: 'Katso, mitä seinästä putosi',
      scene: [
        ['', 'Portin avain kääntyy jäisessä lukossa vasta kolmannella yrityksellä.', KESA],
        ['', 'Lamput palavat taas. Joku on ruuvannut seinään kannakkeen jotain litteää varten.', EI],
        ['elvi', 'Tämä oli lattialla seitsemännen lampun alla. Onko se fossiili?'],
        ['', 'Se on kämmenen kokoinen pala seinää. Reunassa on raitoja niin kuin puussa: harmaa, valkoinen, harmaa, ja välissä ohuita värejä.'],
        ['leena', 'Laskin suurennuslasilla. Neljäkymmentä kerrosta kaupungin maalia. Alimpana on yksi musta viiva, ja se ei ole kaupungin.'],
        ['', 'Halla ei kysy, mistä kohdasta pala irtosi. Hän katsoo lamppua.'],
        ['iiro', 'Tulin kertomaan päivän. Valtuusto äänestää kuuden viikon päästä. Asia neljätoista, heti pysäköinnin jälkeen.'],
        ['iiro', 'He haluavat numeroita. Pahoittelen.'],
        ['elvi', 'Numeroita minulla on.'],
      ],
      after: 'Seinästä putosi pala, jossa on neljäkymmentä kerrosta. Äänestykseen on kuusi viikkoa.',
    },
    reward: { money: 0, rep: 14, rel: { leena: 1 }, note: { id: 'rp-pala', title: 'Neljäkymmentä kerrosta', text: 'Seitsemännen lampun alta irtosi pala seinää. Neljäkymmentä kerrosta kaupungin maalia, ja alimpana yksi musta viiva. Halla ei kysynyt mitään.', npc: 'leena' } },
  },
  {
    ...R, ...TUNNELI, id: 'rp-6-2', chapter: 6, type: 'jury', title: 'Elvin vihreä', giver: 'elvi',
    brief: 'Elvi käveli tunnelista kokonaisen talven ennen ensimmäistä maalia. Sitten eräänä aamuna seinä oli vihreä. Hän kertoo, miltä se näytti, ja sinä maalaat sen uudestaan.',
    intro: [
      ['elvi', 'Ensin täällä juostiin. Avaimet sormien välissä, katse lattiassa. Ei täällä ollut mitään vaarallista. Täällä ei ollut mitään.'],
      ['elvi', 'Sitten tuli vihreä. Siinä oli keltaista sisällä ja yksi valkoinen viiva, niin kuin joku olisi viheltänyt.'],
      ['elvi', 'Sinä aamuna kirjoitin vihkoon yhden sanan: pysähdyin.'],
    ],
    win: [
      ['', 'Elvi seisoo seinän edessä hattu kädessä. Kello on yli kymmenen yli, ensimmäisen kerran kolmeenkymmeneen vuoteen.'],
      ['elvi', 'Huomenta, sinä.'],
      ['iiro', 'Hänellä on yksitoistatuhatta aamua vihoissaan. Saanko laskea ne toiseen kertaan? Ihan vain omaksi ilokseni.'],
    ],
    lose: [['elvi', 'Vihreä se oli, mutta ei noin totinen. Se oli kuin joku olisi päässyt kesken kaiken kesälomalle.']],
    requires: { missions: ['rp-6-1'], tools: MASKI },
    params: { wall: 'underpass', seed: 8602, minScore: 7.0, criteria: { vari: 6.6 }, prove: ['fade', 'highlight'], theme: 'Tunnelin ensimmäinen seinä Elvin muistista: vihreää, jonka sisällä on keltaista, ja yksi valkoinen viiva kuin vihellys. Oma tagisi saa olla se vihreä.' },
    constraints: { timeMin: 28, minColors: 4, requireColors: ['c138', 'c102', 'g7'] },
    skills: { fade: 2, taytto: 2 }, estimateCans: [6, 8], consumes: G,
    reward: { money: 150, rep: 42, rel: { elvi: 2, iiro: 1 } }, penalty: { money: 38, rep: 12 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-6-3k', chapter: 6, type: 'jury', title: 'Ilman yleisöä', giver: 'halla', show: KESA,
    brief: 'Avain kääntyy, portti narahtaa, ja perässänne se lukitaan taas. Talvitunnelissa on valoa, kaikua ja puhdas seinä, jonka eteen kukaan ei pääse ennen toukokuuta.',
    intro: [
      ['halla', 'Täällä on hiljaista. Ei pyöriä. Ei Elviä.'],
      ['', 'Kello on kymmenen yli. Portin takaa kuuluu: huomenta, lukko.'],
      ['halla', 'Maalaa niin kuin joku katsoisi.'],
    ],
    win: [
      ['', 'Illalla portin takana seisoo ihmisiä. Ensin kaksi, sitten viisi. Kädet taskussa, nenä kalterien välissä.'],
      ['iiro', 'Laskin portilta viikon. Kaksisataakuusi pysähtyi, keskimäärin yhdeksitoista sekunniksi. Kahdenkymmenen asteen pakkasessa.'],
      ['halla', 'Joku siis katsoi.'],
    ],
    lose: [['halla', 'Sä maalasit niin kuin kukaan ei katsoisi. Sen kuulee täällä. Täällä kaikuu.']],
    requires: { missions: ['rp-6-1'], tools: MASKI },
    params: { wall: 'underpass', seed: 8603, minScore: 7.0, criteria: { tekniikka: 6.8 }, prove: ['outline', 'highlight'], theme: 'Paras seinäsi ei kenellekään: oma piece, jossa jokainen reuna ja valo on viimeistelty, vaikka kukaan ei tule tarkistamaan.' },
    constraints: { timeMin: 26, minColors: 4 },
    skills: { outline: 2, viiva: 2 }, estimateCans: [5, 8], consumes: G,
    reward: { money: 160, rep: 42, rel: { iiro: 1, utu: 1 } }, penalty: { money: 40, rep: 12 },
  },
  {
    ...R, ...TUNNELI, id: 'rp-6-3e', chapter: 6, type: 'jury', title: 'Koenäyttö', giver: 'iiro', show: EI,
    brief: 'Tunneliin on ruuvattu yksi mainosnäyttö kokeeksi. Se hurisee ja vaihtaa kuvaa kuuden sekunnin välein. Sinun ruutusi on sen vieressä.',
    intro: [
      ['iiro', 'Näyttö mittaa, kuinka kauan sitä katsotaan. Minä mittaan seinää. Kukaan ei pyytänyt mittaamaan seinää.'],
      ['halla', 'Se valaisee hyvin.'],
      ['kiisu', 'Siinä on sun sponsorin mainos! Ja sun käsi! Mä tunnistan sen peukalon!', { sponsor: true }],
      ['kiisu', 'Siinä mainostetaan etelänmatkaa! Mä haluan sinne! Tää on ärsyttävää!', { sponsor: false }],
    ],
    win: [
      ['iiro', 'Näyttöä katsottiin keskimäärin sekunti. Seinääsi yksitoista. Mittasin kolmesti, koska en uskonut.'],
      ['halla', 'Elvi nostaa keskiarvoa.'],
      ['', 'Yöllä näytössä lukee: Tähän mahtuisi sinun viestisi. Joku on jättänyt sen eteen kiven, johon on maalattu Moi.'],
    ],
    lose: [['halla', 'Näyttö voitti. Se liikkuu. Sunkin pitää.'], ['iiro', 'Sekunti ja yksi kymmenys. Pyöristin ylöspäin.']],
    requires: { missions: ['rp-6-1'], tools: MASKI },
    params: { wall: 'underpass', seed: 8603, minScore: 7.0, criteria: { flow: 6.8 }, prove: ['outline', 'highlight'], theme: 'Piece, joka voittaa liikkuvan kuvan: kirjaimet kovassa vauhdissa, vahva kontrasti ja yksi kohta, johon silmä jää.' },
    constraints: { timeMin: 26, minColors: 4 },
    skills: { outline: 2, kirjain: 2 }, estimateCans: [5, 8], consumes: G,
    reward: { money: 160, rep: 42, rel: { iiro: 1, utu: 1 } }, penalty: { money: 40, rep: 12 },
  },
]);
