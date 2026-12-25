// The new round (career/uusikierros.js): five missions where the city remembers the king before this one. They show only from the second
// round on ({ kierros: 2 }). {lastKing} is the tag of the last king when this career began (ending-rules.js); many players keep their old tag, so the lines
// that compare the two have a version for the same name ({ samaTagi: true }). muisto: the keepsake that came along.
import { registerMissions } from '../missions.js';
import '../ending-rules.js';

const UUSI = { optional: true, lane: 'sivu', show: { kierros: 2 } };

// shown once, before the first chapter's own opening
export const ALKU = [
  ['', 'Linja neljätoista kääntyy varikolla. Pysäkin kyltissä lukee {lastKing}. Kuljettaja katsoo kylttiä ja sitten sinua.', { meta: { flag: 'nimiPysakki' } }],
  ['', 'Haarala on siinä, missä se on aina ollut. Pajakoulun ikkunassa on valo, ja jossain ravistetaan purkkia.'],
  ['', 'Kukaan ei tunne sinua. Silti naulassa roikkuu yksi ylimääräinen esiliina, ja se on sinun kokoasi.'],
  ['', 'Repun pohjalla on musta purkki. Etiketti on kulunut pois, ja kyljessä on peukalon kokoinen lommo. Peukalosi sopii siihen.', { muisto: 'purkki' }],
  ['', 'Repun pohjalla on kahvikuppi. Siinä on halkeama, jota kukaan ei ole korjannut, ja se haisee edelleen Raamin kahville.', { muisto: 'kuppi' }],
  ['', 'Taskussa on cap, joka on säädetty asentoon, jota kukaan muu ei käyttäisi. Se on sinulle juuri oikea.', { muisto: 'cap' }],
  ['', 'Vihkon välissä on valokuva seinästä, jota ei enää ole. Kulmassa seisoo joku selin. Takki on tuttu.', { muisto: 'kuva' }],
  ['', 'Purkki kylmään käteen. Ravista ensin. Sen sinä ainakin muistat.'],
];

registerMissions([
  {
    ...UUSI, id: 'lo-u-1', chapter: 1, type: 'tarina', title: 'Tuttu ote', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami pyytää jäämään tunnin jälkeen. Hän sanoo, ettei kyse ole mistään vakavasta. Hän sulkee silti oven.',
    params: {
      goal: 'Selitä Raamille, mistä sä osaat jo',
      scene: [
        ['raami', 'Sä ravistat niin kuin joku, joka on ravistanut ennenkin.'],
        ['', 'Sanot, että tämä on ensimmäinen purkkisi. Raami katsoo sinua yhtä epäluuloisesti kuin kahvinkeitintään.'],
        ['raami', 'Edellinen kuningas oli {lastKing}. Lähti, kun tuli valmiiksi. Sillä oli sama tapa pitää tauko ennen viimeistä viivaa.', { samaTagi: false }],
        ['raami', 'Täällä oli ennen sua toinen samanniminen. Siitä tuli kuningas. Ei mitään paineita.', { samaTagi: true }],
        ['raami', 'Tuo purkki. Mä tunnen tuon lommon. Mä en kysy, mistä sä sait sen. Mä kysyn vain, onko se vielä täynnä.', { muisto: 'purkki' }],
        ['raami', 'Tuo on mun kuppi. Sen piti olla kateissa. Pidä se. Siitä juominen on jo rangaistus.', { muisto: 'kuppi' }],
        ['raami', 'Noin säädettyä cappia mä olen nähnyt vain yhdellä. Se ei koskaan selittänyt, miksi. Mä en kehdannut kysyä.', { muisto: 'cap' }],
        ['raami', 'Kuka tuossa kuvassa seisoo? Ei, älä vastaa. Mä tunnen sen seinän. Siinä on nyt parkkipaikka.', { muisto: 'kuva' }],
        ['nappi', 'Miksi se osaa jo? Mä oon treenannut kolme viikkoa! Onko tää piilokamera?'],
        ['raami', 'Mä pidän sulle rajat vähän korkeammalla kuin muille. En kiusaksi. Muuten sun aika käy pitkäksi.'],
        ['raami', 'Eikä kerrota Napille. Se luulee, että mä arvon ne.'],
        ['', 'Nimesi on listassa alimpana, niin kuin kaikkien. Paperissa on yksi kahvirengas enemmän kuin luulit muistavasi.'],
      ],
    },
    requires: { missions: ['c1-02'] },
    reward: { money: 0, rep: 8, rel: { raami: 1 } },
  },
  {
    ...UUSI, id: 'lo-u-2', chapter: 2, type: 'jury', title: 'Telattu ympäriltä', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nuorisotalon seinässä on vanha tagi. Vuorot vaihtuvat ja pohjia telataan, mutta se yksi kohta kierretään aina. Sanni antaa sinulle seinän sen vierestä.',
    intro: [
      ['sanni', 'Siinä lukee {lastKing}. Mä olen yrittänyt telata sen kolme kertaa. Aina joku on lainannut telan.'],
      ['pilkku', 'Siitä ei mennä yli! Kukaan ei oo kieltänyt, mutta kukaan ei oo mennytkään, niin se on sama asia!'],
      ['', 'Tagi on juuri sinun kätesi korkeudella. Viimeinen viiva kääntyy vähän liian aikaisin. Tiedät kyllä, miksi.'],
      ['sanni', 'Sulla on sama nimi. Mä kysyin siitä Raamilta, ja Raami alkoi heti keittää kahvia.', { samaTagi: true }],
    ],
    win: [
      ['sanni', 'Kun kävelee kauemmas, ei näe enää, kumpi oli tässä ensin.'],
      ['pilkku', 'Mä mittasin! Väliin mahtuu mun käsi! Just mun käsi!'],
      ['', 'Maanantaina seinä telataan niin kuin aina. Nyt tela kiertää kaksi kohtaa.'],
    ],
    lose: [['sanni', 'Vanha jäi vähän yksin. Anna kuivua ja kokeile viereen uudestaan.']],
    requires: { missions: ['c2-04'] },
    params: { wall: 'buff', seed: 7821, minScore: 5.4, criteria: { sommittelu: 5 }, theme: 'Throw up tai piece vanhan tagin viereen. Yhteen reunaan jää kämmenen verran tyhjää.' },
    constraints: { timeMin: 14, minColors: 2 },
    skills: { outline: 1 },
    estimateCans: [2, 3],
    reward: { money: 45, rep: 16, rel: { sanni: 1 } }, penalty: { money: 11, rep: 5 },
  },
  {
    ...UUSI, id: 'lo-u-3', chapter: 4, type: 'battle', title: 'Nimi vai käsi', giver: 'halla', district: 'satama', spot: 'satama-kontti',
    brief: 'Halla on katsonut sinua kaksi lukua ja vertaa sinua johonkuhun. Hän ei sano keneen. Kontit ovat vapaina puoli tuntia.',
    intro: [
      ['halla', 'Sä nostat käden seinästä ennen kuin viiva on loppu. Niin teki yks toinenkin.'],
      ['halla', '{lastKing}. Mä hävisin sille tässä samassa paikassa. Se ei sanonut mitään. Sekin ärsytti.', { samaTagi: false }],
      ['halla', 'Sillä oli sama nimi. Mä hävisin sille tässä samassa paikassa. Mä haluan tietää, oliko se nimi vai käsi.', { samaTagi: true }],
      ['', 'Halla ravistaa purkkia. Se kuulostaa siltä kuin hän laskisi.'],
    ],
    win: [
      ['halla', 'Se oli käsi.'],
      ['halla', 'Tää ei ollut revanssi. Revanssiin tarvitaan kaksi, jotka muistaa.'],
      ['', 'Et sano mitään. Halla huomaa sen.'],
    ],
    lose: [['halla', 'Se toinen olis voittanut. Sano sille terveisiä, jos näet.']],
    requires: { missions: ['c4-04'] },
    params: { rival: 'halla', limitMin: 12, mustWin: false, minScore: 6, wall: 'container', seed: 7822 },
    skills: { taytto: 2 },
    estimateCans: [3, 5],
    reward: { money: 90, rep: 28, rel: { halla: 1 } }, penalty: { money: 25, rep: 10 },
  },
  {
    ...UUSI, id: 'lo-u-4', chapter: 6, type: 'jury', title: 'Kaapin keltainen lappu', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Vesitornin avainkaapissa on keltainen lappu edellisen kuninkaan ajalta. Kerttu ei ole heittänyt sitä pois, koska hän haluaa ensin tarkistaa, pitääkö se paikkansa.',
    intro: [
      ['kerttu', '{lastKing} palautti avaimet päivän myöhässä ja antoi kaupan päälle maton. Mä en ollut pyytänyt mattoa. Se on hyvä matto.'],
      ['kerttu', 'Lapussa lukee: seuraava osaa jo. Mä kysyin, mistä se sen tietää. Se sanoi, ettei tiedäkään, mutta niin on tapana kirjoittaa.'],
      ['', 'Käsiala on sinun. Kerttu katsoo lappua, sitten sinua, ja päättää, että putket ovat helpompia.', { samaTagi: true }],
      ['kerttu', 'Näytä muurilla, ettei se valehdellut. Sitten mä voin heittää lapun pois.'],
    ],
    win: [
      ['kerttu', 'Ei valehdellut.'],
      ['', 'Hän taittaa lapun neljään osaan ja laittaa sen takaisin kaappiin.'],
      ['kerttu', 'Mä heitän sen pois ensi kerralla.'],
    ],
    lose: [['kerttu', 'Lappu jää toistaiseksi. Se jaksaa odottaa. Siinä on liimaa.']],
    requires: { missions: ['c6-05'] },
    params: { wall: 'blocks', seed: 7823, minScore: 7, criteria: { muoto: 6.6 }, theme: 'Oma piece koko muurin mitalla. Näytä se, minkä osaat parhaiten.' },
    constraints: { timeMin: 24, minColors: 4 },
    skills: { outline: 3, fade: 2 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 170, rep: 40, rel: { kerttu: 1 } }, penalty: { money: 42, rep: 12 },
  },
  {
    ...UUSI, id: 'lo-u-5', chapter: 7, type: 'jury', title: 'Neljäkymmentä metriä', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-sailio',
    brief: 'Tornin kyljessä lukee edelleen {lastKing}. Tavan mukaan uusi kuningas maalaa vanhan päälle. Kerttu on tuonut paikalle mittanauhan.',
    intro: [
      ['tahka', 'Mä menin aikanaan edellisen päälle. Kolme kertaa. Se meni joka kerta helpommin, ja se oli huono merkki.'],
      ['kerttu', 'Tornin ympärys on neljäkymmentä metriä. Jokainen kuningas on maalannut siitä samat kahdeksan. Mä olen ihmetellyt, mutta kukaan ei ole kysynyt.'],
      ['tahka', 'Neljäkymmentä.'],
      ['', 'Tähkä istuu portaalle ja laskee jotain pitkään.'],
    ],
    win: [
      ['', 'Tornissa on kaksi nimeä vierekkäin. Kumpikaan ei ole toisen alla.'],
      ['tahka', 'Kolmekymmentä vuotta. Ja seinää olis riittänyt.'],
      ['kerttu', 'Se lukee kyltissä. Ihan tuossa portaiden vieressä.'],
    ],
    lose: [['kerttu', 'Tuo menee vanhan reunan päälle. Vasemmalla on vielä kolmekymmentäkaksi metriä.']],
    requires: { missions: ['c7-03'], tools: ['tikkaat', 'suojain'] },
    params: { wall: 'tower', seed: 7824, minScore: 7.4, criteria: { sommittelu: 7 }, theme: 'Oma piece vanhan kuninkaan viereen. Se saa olla yhtä iso, mutta se ei saa olla päällä.' },
    constraints: { timeMin: 26, minColors: 4 },
    skills: { sommittelu: 2, pinta: 2 },
    estimateCans: [4, 7], consumes: { hanskat: 1 },
    reward: { money: 200, rep: 46, rel: { kerttu: 1, tahka: 1 } }, penalty: { money: 50, rep: 14 },
  },
]);
