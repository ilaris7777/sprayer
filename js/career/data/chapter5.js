import { registerMissions } from '../missions.js';
import { registerSpot, SPOT_BY_ID } from '../world.js';
import { withBrief } from './brief.js';

// Chapter 5: Valofestivaali (Torikatu). Rakentaja B, docs/ura.md kohta 7.
// 16 missions: 3 festival rounds (festari: karsinta, välierä, pääseinä), 3 mural
// commissions from ladders with roller and brush, 4 exams, 2 jury pieces (neon
// night, chrome), 2 battles against Halla, 1 sponsor deal and 1 repeat side gig.
// Optional extras: three style-school exams. Seeds 51xx. Balance: ~4 500 € and
// ~1 100 rep on first clears at the minimum score.
//
// Arc: Aaro Kuusela wants a name for the festival's main wall. The city's
// murals are the audition. Halla is in every round, and the night before the
// final the two of you paint the same wall from opposite sides. She does not
// become a friend, but she tells you where the water tower is weakest.

[
  ['keskusta', { id: 'keskusta-kellohalli', name: 'Kellohallin kuja', wall: 'yotiili', dx: -50, dy: 30, blurb: 'Vanhan kauppahallin tiiliseinä. Festivaalin yöohjelma heijastetaan tähän.' }],
  ['keskusta', { id: 'keskusta-kaappi', name: 'Torin sähkökaapit', wall: 'kaappi', dx: 5, dy: -48, blurb: 'Kaupungin sähkökaappien rivi torin laidalla. Kulttuuritoimi antaa ne writereille kerran vuodessa.' }],
  ['keskusta', { id: 'keskusta-palomuuri', name: 'Kauppakujan palomuuri', wall: 'brick', dx: 55, dy: -20, blurb: 'Kuusikerroksinen tiilinen palomuuri kauppakujan päässä. Tikkaat pakolliset.', needs: ['tikkaat'] }],
  ['keskusta', { id: 'keskusta-kontit', name: 'Festarikontit', wall: 'container', dx: -15, dy: 45, blurb: 'Valofestivaalin karsintakontit torin reunassa. Yksi kylki per writer.' }],
].forEach(([d, s]) => { if (!SPOT_BY_ID[s.id]) registerSpot(d, s); });

const MURAL_TOOLS = ['tikkaat', 'tela', 'sivellin'];

registerMissions([
  // ---------- avaus ----------
  {
    id: 'c5-01', chapter: 5, type: 'exam', title: 'Tentti: neon', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Valofestivaalilla kaikki hehkuu. Neonmaali on ohutta ja kallista, eikä se peitä tummaa. Opettele se koulun purkeilla ennen kuin ostat omia.',
    intro: [
      ['raami', 'Neon ei peitä. Se loistaa vain valkoisen päällä. Pohja ensin, hehku sitten.'],
      ['kajo', 'Päivällä neon näyttää hermostuneelta. Odota iltaan, niin se rauhoittuu.', { crew: 'yovuoro' }],
      ['tilda', 'Neon on sitruunamehua. Tippa herättää koko annoksen, lasillinen pilaa sen.', { crew: 'savykartta' }],
      ['ruusu', 'Neon peittää puolet siitä, mitä se maksaa. Valkoinen alle, niin lasku pienenee.', { crew: 'betonikukat' }],
      ['aaro', 'Mä kuulin, että sä tulet. Hyvä. Katson tentin takarivistä.'],
    ],
    win: [
      ['raami', 'Valkoinen alle, neon päälle, ei mustaa liian lähelle. Nyt se hehkuu.'], ['aaro', 'Juuri tuota mä tarkoitin valolla.'],
      ['tuisku', 'Maalataanko kontin numero tuolla? Mä kävelen aina pimeässä ohi. Kerran istuin väärässä kontissa tunnin.', { route: 'crew' }],
      ['mirja', 'Neon haalistuu auringossa kahdessa kesässä. Kaupunki pyysi kertomaan. Mä pyysin, että saan kertoa kauniisti.', { route: 'muraali' }],
      ['hovi', 'Neon pukee sinua, {tag}! Se on muuten meidän. Ihan pikkujuttu, mainitsin vain.', { route: 'valo' }],
      ['halla', 'Tunnelissa neon näkyy yhdestä lampusta viiden metrin päähän. Mä mittasin.', { route: 'puhdas' }],
    ],
    lose: [['raami', 'Neon hukkui. Liian ohut pohja tai liian tumma alusta.']],
    params: { lesson: 'p4-neon', minScore: 72 },
    fee: 10, reward: { money: 60, rep: 30 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c5-02', chapter: 5, type: 'keikka', title: 'Valoteline-vuoro', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Festivaali tarvitsee käsiä, kun valotelineitä nostetaan ja kaapeleita vedetään. Ei maalia, mutta palkka on hyvä ja kuulet, mitä tuotannossa puhutaan.',
    repeat: true, cooldown: 2,
    params: {
      goal: 'Rakenna festivaalia ja kuuntele tuotannon juoruja',
      scene: [
        ['', 'Torilla kolisee. Nosturi kantaa valoputkia, ja joku testaa projektoria kirjaston seinään.'],
        ['aaro', 'Pidä tuota kaapelia. Ei, toista. Kiitos.'],
        ['aaro', 'Halla rakensi viime vuonna puolet näistä telineistä. Se tuntee tämän festivaalin paremmin kuin mä.'],
        ['', 'Kankaan takana on seinä, jota kukaan ei näe torilta. Sinä tiedät, kuka sitä on maalannut.', { flag: 'hallaTelineet' }],
        ['aaro', 'Harmaa Linja kysyi, voiko valoputken varata ja jättää sen pimeäksi. Mä mietin sitä vieläkin.', { route: 'crew' }],
        ['aaro', 'Se Riina Varis pyysi projektoria lainaan yöksi. Mä luulin, että se tekee valotaidetta.', { route: 'muraali' }],
        ['aaro', 'Rasmus halusi lavan reunaan yhden pienen logon. Nyt siinä on kolme pientä. Mä en muista sanoneeni joo.', { route: 'valo' }],
        ['aaro', 'Joku valtuutettu kysyi, mitä valotaulu maksaa tunneliin. Mä sanoin, että tunnelissa on jo valo. Siellä päässä.', { route: 'puhdas' }],
        ['aaro', 'Tässä palkka. Ja lippu iltaan, jos sulla on aikaa katsoa muiden töitä.'],
      ],
      after: 'Telinevuoro tehty.',
    },
    reward: { money: 35, rep: 3 },
  },
  {
    id: 'c5-03', chapter: 5, type: 'tilaus', title: 'Kirjaston alikulun muraali', giver: 'mirja', client: 'mirja', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Ensimmäinen muraali tikkailta. Kaupunginkirjasto haluaa alikulkuunsa työn, joka kertoo, että lukeminen avaa kaupungin. Telapohja, siveltimen rajat, sprayn yksityiskohdat.',
    intro: [
      ['mirja', 'Tämä on kaupungin tilaus, joten se on julkinen. Lapset kulkee tästä joka aamu kouluun.'],
      ['mirja', 'Vaalea turkoosi, keltainen ja grafiitti. Kirjaston värit. Iso pinta, joten pohja telalla ja rajat siveltimellä.'],
      ['mirja', 'Seinäpalvelu Varis tarjosi tätä puoleen hintaan. Mä kysyin, kuka sen piirtää. Vastaus oli, että laite.', { route: 'muraali' }],
      ['mirja', 'Tämä alikulku saa olla rauhassa. Siitä toisesta mä joudun puhumaan sulle pian.', { route: 'puhdas' }],
      ['tuisku', 'Lapset tulee vasemmalta. Ne näkee ensin vasemman reunan. Mä seisoin täällä aamulla ja katsoin.', { route: 'crew' }],
      ['aaro', 'Alikulussa ei ole päivää eikä yötä. Täydellinen lava! Vähän kostea, mutta täydellinen.', { route: 'valo' }],
      ['raami', 'Tikkailla et voi astua taaksepäin katsomaan. Luonnostele ennen kuin kiipeät.'],
    ],
    win: [
      ['mirja', 'Kirjasto lähetti kiitoskortin. Lasten piirtämän.'],
      ['', 'Kortissa on seinä, tikkaat ja tikku-ukko. Tikku-ukon yllä lukee {tag}, melkein oikein.'],
      ['raami', 'Ensimmäinen muraali. Tunne se jaloissa huomenna.'],
    ],
    lose: [['mirja', 'Läheltä hieno, kaukaa sekava. Muraali luetaan kymmenen metrin päästä.']],
    requires: { missions: ['c5-01'], tools: MURAL_TOOLS },
    params: {
      wall: 'underpass', seed: 5103, theme: 'Avoin kirja, josta kirjaimet lentävät kaupungille. Tagisi tai sana LUE keskellä.',
      client: { name: 'Kivisataman kaupunginkirjasto', colors: ['c129', 'c102', 'g1'], size: 'alikulun koko seinä, noin 10 x 3 m tikkailta', minScore: 6.5,
        wants: [['Luettava kymmenen metrin päästä', 'sommittelu', 6.0], ['Siistit rajat siveltimellä', 'tekniikka', 6.0], 'Pohja telalla emulsiosta', 'Lapsiystävällinen ja valoisa'] },
    },
    constraints: { timeMin: 28, minColors: 3, maxColors: 7, useTools: ['roller', 'brush'] },
    estimateCans: [5, 8], consumes: { hanskat: 1 },
    reward: { money: 520, rep: 100 }, penalty: { money: 130, rep: 30 },
  },
  {
    id: 'c5-04', chapter: 5, type: 'jury', title: 'Neon-ilta', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Kellohallin kujalla maalataan pimeässä festivaalin ennakkoillassa. Lämpimät lyhdyt ja kylmät valot sekoittuvat. Neon pinkki on pakollinen, festivaalin väri.',
    intro: [
      ['aaro', 'Ennakkoilta. Yleisö tulee kahdeksalta. Tiili on tumma ja valot keltaiset, joten neonin pitää taistella.'],
      ['kajo', 'Kahdeksalta mä olen vasta herännyt. Mä tuon termoksen ja kaksi kuppia.', { crew: 'yovuoro' }],
      ['tilda', 'Lyhty on hunajaa ja pinkki on vadelmaa. Vadelma päälle, ei koskaan alle.', { crew: 'savykartta' }],
      ['ruusu', 'Tiili imee kolmanneksen. Kun lasket kolme purkkia, ota neljä. Mä otin varalta viisi.', { crew: 'betonikukat' }],
      ['halla', 'Mä maalasin tähän viime vuonna. Neon pinkki ja valkoinen pohja. Sä tiedät sen jo, eikö?'],
    ],
    win: [
      ['aaro', 'Kuja hehkuu. Ihmiset seisoo siinä puhelimet ylhäällä.'],
      ['halla', 'Ihan ok.', { relBelow: { halla: 4 } }],
      ['halla', 'Ihan ok. ...Siis hyvä. Älä kerro muille, että mä sanoin sen.', { rel: { halla: 4 } }],
      ['tuisku', 'Mä katsoin puhelinten takaa. Siellä on hyvin tilaa ja seinä, johon voi nojata.', { route: 'crew' }],
      ['mirja', 'Mä tulin iltaan ilman kansiota. Kädet ei oikein tiennyt, missä niiden pitäisi olla.', { route: 'muraali' }],
      ['hovi', 'Joka kuvassa sä ja meidän pinkki, {tag}! Mä en edes pyytänyt. Vielä.', { route: 'valo' }],
      ['utu', '...Kirkas.', { route: 'puhdas' }],
    ],
    lose: [['aaro', 'Väri hukkuu tiileen. Tarvitset valkoisen pohjan neonin alle.']],
    requires: { missions: ['c5-01'] },
    params: { wall: 'yotiili', seed: 5104, minScore: 6.5, criteria: { vari: 6.5 }, theme: 'Hehkuva piece omalla tagillasi pimeälle tiilelle.' },
    constraints: { timeMin: 20, minColors: 3, requireColors: ['n2'] },
    estimateCans: [5, 8], consumes: { hanskat: 1 },
    reward: { money: 280, rep: 80 }, penalty: { money: 70, rep: 25 },
  },
  {
    id: 'c5-05', chapter: 5, type: 'exam', title: 'Tentti: kromi', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Kromi on kallein purkki repussa. Väärin käytettynä se on harmaata, oikein käytettynä peili.',
    intro: [['raami', 'Kromi tarvitsee mustan rajan ja yhden valkoisen välähdyksen. Ei enempää.']],
    win: [
      ['raami', 'Peili. Kymmenen euroa purkki, ja nyt tiedät miksi.'],
      ['raami', 'Kromista näkee, kuka seisoo vieressä. Siksi se sopii porukalle.', { route: 'crew' }],
      ['raami', 'Isossa kromissa lokit tappelee oman kuvansa kanssa. Kerro Mirjalle ennen kuin lokit kertoo.', { route: 'muraali' }],
      ['raami', 'Rahamiehet rakastaa kromia. Ne näkee siitä itsensä.', { route: 'valo' }],
      ['raami', 'Tunnelissa hopea on halvin lamppu. Halla käyttää sitä säästellen, niin kuin sanojakin.', { route: 'puhdas' }],
    ],
    lose: [['raami', 'Harmaata. Ohuempi kerros ja terävämpi outline.']],
    requires: { missions: ['c5-01'] },
    params: { lesson: 'p4-kromi', minScore: 72 },
    fee: 10, reward: { money: 70, rep: 30 }, penalty: { money: 0, rep: 0 },
  },

  // ---------- karsinta ----------
  {
    id: 'c5-06', chapter: 5, type: 'festari', title: 'Valofestivaali: karsinta', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kontit',
    brief: 'Karsinta festarikonteilla. Viisi writeriä, viisi kontin kylkeä, kaksikymmentä minuuttia. Tuomaristo arvioi ja yleisö äänestää: värit, koko ja pinnan käyttö.',
    intro: [
      ['aaro', 'Iltapäivän yleisö on armoton, mutta reilu. Ne tykkää isosta ja värikkäästä.'],
      ['raami', 'Kontti on metallia ja aallotettu. Käytä aaltoja, älä peitä niitä.'],
      ['', 'Viereisissä konteissa ravistellaan purkkeja. Kuura, Poro, Taiga ja Vorna.'],
      ['@crew', 'Kontit on meidän kotikenttä. Nämä on vaan epäilyttävän puhtaita.', { route: 'crew' }],
      ['raami', 'Sä olet tottunut seiniin, jotka jää. Tämä kestää viikon. Maalaa silti niin kuin se jäisi.', { route: 'muraali' }],
      ['hovi', 'Karsinta on pelkkä muodollisuus. Mä sanon niin kaikille, {tag}, mutta sulle mä tarkoitan sen.', { route: 'valo' }],
      ['halla', 'Sun kengissä on tunnelin harmaata. Älä pyyhi.', { route: 'puhdas' }],
    ],
    win: [['aaro', 'Pääsit jatkoon. Välierä on yöllä kellohallilla.'], ['halla', 'Mä näin sun kontin. Mä olen jo välierässä.']],
    lose: [['aaro', 'Ei tällä kertaa. Karsinta pyörii vielä huomenna, tule uudestaan.']],
    requires: { missions: ['c5-04'] },
    params: { wall: 'container', seed: 5106, minScore: 6.5, round: 'karsinta', writers: ['kuura', 'poro', 'taiga', 'vorna'], criteria: { pinta: 5.5 }, theme: 'Vapaa piece omalla tagillasi kontin kyljen kokoisena.' },
    constraints: { timeMin: 20, minColors: 3 },
    estimateCans: [5, 8], consumes: { hanskat: 1 },
    reward: { money: 350, rep: 90, rel: { aaro: 1 } }, penalty: { money: 90, rep: 25 },
  },
  {
    id: 'c5-07', chapter: 5, type: 'battle', title: 'Halla, kontin takana', giver: 'halla', district: 'keskusta', spot: 'keskusta-kontit',
    brief: 'Karsinnan jälkeen Halla odottaa konttien takana. Ei yleisöä, ei tuomaristoa festivaalilta. Vain kaksi writeriä ja kaksitoista minuuttia.',
    intro: [
      ['halla', 'Sä veit Kallioportin seinän. Mä en ole unohtanut.'],
      ['halla', 'Kellohallilla mä voitin sut ensin. Sitten en. Mä muistan molemmat.', { fails: { 'c3-15': 1 } }],
      ['halla', 'Kellohallilla sä voitit heti. Mä olen harjoitellut siitä asti.', { not: { fails: { 'c3-15': 1 } } }],
      ['halla', 'Täällä ei ole tilaajia. Vain sä ja mä ja yksi kontti. Sä vasemmalla, kuten aina.'],
      ['raami', 'Halla ei koskaan maalaa toisen päälle. Älä sinäkään. Voita puhtaasti.'],
    ],
    win: [
      ['halla', 'Kylmä Sivu ei häviä usein. Mä muistan tämän.'],
      ['halla', 'Satamassa sä sanoit, että sun nimi tai ei mitään. Tuossa se nyt lukee.', { flag: { hallaTarjous: 'ei' } }],
      ['halla', 'Kerran sä maalasit mun kirjaimet. Nyt mä tiedän, miten sä maalaat omasi.', { flag: { hallaTarjous: 'kylla' } }],
      ['halla', 'Vasen puoli on mun. Mä sanoin sen jo satamassa. Tänään sä olit vasemmalla. Ehkä se johtui siitä.', { flag: { hallaTarjous: 'vierekkain' } }],
      ['halla', 'Sun porukka odotti kulman takana. Ne kuiskasi niin kovaa, että mä melkein nauroin.', { route: 'crew' }],
      ['halla', 'Muraalissa ei ole vastustajaa. Sä tulit silti tänne. Hyvä.', { route: 'muraali' }],
      ['halla', 'Täällä ei ollut yhtään lamppua sua varten. Sä voitit silti.', { route: 'valo' }],
      ['halla', 'Tiistaina kuudelta. Niin kuin aina.', { route: 'puhdas' }],
      ['', 'Halla ottaa kuvan sun puolesta ennen kuin lähtee.'],
    ],
    lose: [
      ['halla', 'Tilaustyöt tekee sut hitaaksi. Sä mietit liikaa mitä joku muu haluaa.'],
      ['halla', 'Kahdesti. Kolmannella kerralla mä alan epäillä, että sä annat mun voittaa.', { fails: { 'c5-07': 2 } }],
    ],
    requires: { missions: ['c5-06'] },
    params: { rival: 'halla', limitMin: 12, mustWin: true },
    estimateCans: [3, 5],
    reward: { money: 180, rep: 70, lossRep: 10 }, penalty: { money: 25, rep: 20 },
  },
  {
    id: 'c5-08', chapter: 5, type: 'jury', title: 'Kromiset kaapit', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kaappi',
    brief: 'Kulttuuritoimi avaa torin sähkökaapit writereille kerran vuodessa. Tänä vuonna teema on kromi. Metallipinta ja metallimaali: kaikki näkyy.',
    intro: [
      ['mirja', 'Kaapit on kaupungin näkyvimmät neliöt. Tuomaristo arvioi tekniikan tarkasti.'],
      ['raami', 'Kromi metallille valuu herkästi. Ohut kerros, kauempaa, ja anna kuivua.'],
    ],
    win: [['mirja', 'Sähkölaitos kysyi, voiko kaapit jättää tällaisiksi pysyvästi. Mä sanoin, että voi.']],
    lose: [['raami', 'Valumat syö kromin. Tiedät jo miksi. Kokeile uudestaan.']],
    requires: { missions: ['c5-05'] },
    params: { wall: 'kaappi', seed: 5108, minScore: 6.6, criteria: { tekniikka: 6.5 }, theme: 'Kromikirjaimet sähkökaapin oviin, musta outline ja valon välähdys.' },
    constraints: { timeMin: 16, minColors: 2, maxColors: 5, requireColors: ['m0'] },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 300, rep: 80 }, penalty: { money: 75, rep: 25 },
  },
  {
    id: 'c5-09', chapter: 5, type: 'sopimus', title: 'Toinen sponsori', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Festivaalin yhteistyökumppanit ovat katsoneet karsinnan. Kide Colors tarjoaa erikoismaaleja, Kaira Tools välineitä ja emulsiota. Kaksi keikkaa per luku kuuluu sopimukseen.',
    intro: [
      ['aaro', 'Kide ja Kaira kysyi musta sun numeroa. Mä annoin sen. Toivottavasti se oli ok.'],
      ['raami', 'Muraalit syö emulsiota, festivaali syö neonia. Mieti kumpaa sä ostat enemmän.'],
    ],
    win: [['raami', 'Kaksi sponsoria. Sä olet nyt ammattilainen paperilla ja seinällä.']],
    requires: { missions: ['c5-06'], rank: 4 },
    params: { sponsors: ['kide', 'kaira'], pick: 1, goal: 'Valitse sponsori: Kide Colors tai Kaira Tools' },
    reward: { money: 50, rep: 30 },
  },
  {
    id: 'c5-10', chapter: 5, type: 'exam', title: 'Tentti: candy', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Candy on läpikuultava lakka hopean päällä. Kallein ja vaikein linja. Kauppakujan muraali tarvitsee sitä.',
    intro: [['raami', 'Candy näyttää vain sen, mitä sen alla on. Hopea ensin, candy ohuena päälle.']],
    win: [['raami', 'Syvä kuin karamelli. Kauppakujan yrittäjät tulee tykkäämään.']],
    lose: [['raami', 'Liian paksu candy muuttuu mustaksi. Kevyesti.']],
    requires: { missions: ['c5-05'] },
    params: { lesson: 'p4-candy', minScore: 74 },
    fee: 12, reward: { money: 80, rep: 35 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c5-11', chapter: 5, type: 'exam', title: 'Tentti: muraali', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Koko muraalin työjärjestys: luonnos ruudukkona, telapohja, siveltimen rajat ja sprayn yksityiskohdat. Torin pääty odottaa.',
    intro: [['raami', 'Muraali on suunnitelma, jota toteutetaan. Jos suunnitelma on huono, viisi kerrosta ei pelasta sitä.']],
    win: [['raami', 'Järjestys oli oikea. Nyt sä voit kiivetä torin päätyyn.']],
    lose: [['raami', 'Yksityiskohdat ennen pohjaa. Väärä järjestys maksaa maalia.']],
    requires: { missions: ['c5-10', 'c5-03'] },
    params: { lesson: 'p5-muraali', minScore: 74 },
    fee: 12, reward: { money: 90, rep: 40 }, penalty: { money: 0, rep: 0 },
  },

  // ---------- välierä ja isot muraalit ----------
  {
    id: 'c5-12', chapter: 5, type: 'tilaus', title: 'Torin pääty', giver: 'mirja', client: 'mirja', district: 'keskusta', spot: 'keskusta-tori',
    brief: 'Viisikerroksisen talon pääty torin laidalla. Kaupungin suurin muraalitilaus tänä vuonna: satamakaupunki, joka katsoo merelle. Tuhannet ihmiset ohittavat sen joka päivä.',
    intro: [
      ['mirja', 'Tämä on se tilaus, josta lautakunta väitteli kolme kokousta. Mä puolustin sua jokaisessa.'],
      ['mirja', 'Syvä sininen meri, oranssi ilta, valkoiset valot. Koko pääty. Pohja telalla, rajat siveltimellä.'],
      ['raami', 'Tikkaat, tela, sivellin ja kymmenen purkkia. Laske emulsio. Älä laske onnen varaan.'],
    ],
    win: [['mirja', 'Lautakunta kävi katsomassa. Kukaan ei väitellyt.'], ['aaro', 'Pääseinän valinta helpottui juuri.']],
    lose: [['mirja', 'Sommittelu ei kanna viittä kerrosta. Me odotetaan, mutta ei loputtomiin.']],
    requires: { missions: ['c5-11'], tools: MURAL_TOOLS },
    params: {
      wall: 'render', seed: 5112, theme: 'Satamakaupunki ja meri päädyn kokoisena, tagisi tai KIVISATAMA osana kuvaa.',
      client: { name: 'Kivisataman kulttuuritoimi', colors: ['c128', 'c106', 'g7'], size: 'viisikerroksisen talon pääty, noin 12 x 5 m tikkailta', minScore: 6.8,
        wants: [['Kokonaisuus kantaa koko päädyn', 'sommittelu', 6.5], ['Rapatun pinnan käyttö', 'pinta', 6.0], 'Pohja telalla, rajat siveltimellä', 'Meri ja ilta, ei mainoksia'] },
    },
    constraints: { timeMin: 32, minColors: 3, maxColors: 8, useTools: ['roller', 'brush'] },
    estimateCans: [6, 10], consumes: { hanskat: 1 },
    reward: { money: 480, rep: 100 }, penalty: { money: 120, rep: 30 },
  },
  {
    id: 'c5-13', chapter: 5, type: 'festari', title: 'Valofestivaali: välierä', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Välierä yöllä kellohallin kujalla. Projektorit ja lyhdyt, tumma tiili. Kolme parasta pääsee pääseinälle. Halla on samassa erässä.',
    intro: [
      ['aaro', 'Yöyleisö on toista. Ne on tullut katsomaan, ei ohikulkemaan. Ne tykkää rohkeasta.'],
      ['halla', 'Sumu, Hiisi, Taiga ja minä. Ja sinä. Joku jää kotiin.'],
      ['raami', 'Pimeä tiili syö kontrastin. Valkoinen pohja hehkuville väreille.'],
    ],
    win: [['aaro', 'Pääseinä. Sä ja kolme muuta. Mä odotin tätä.'], ['halla', 'Me nähdään torilla. Eri puolilla seinää.']],
    lose: [['aaro', 'Yö oli tänään muiden. Välierä pyörii vielä huomenna.']],
    requires: { missions: ['c5-06', 'c5-07', 'c5-08'] },
    params: { wall: 'yotiili', seed: 5113, minScore: 6.8, round: 'valiera', place: 3, writers: ['sumu', 'hiisi', 'taiga', 'halla'], criteria: { vari: 6.0 }, theme: 'Yön piece omalla tagillasi: hehku, kontrasti ja koko.' },
    constraints: { timeMin: 22, minColors: 3 },
    estimateCans: [6, 10], consumes: { hanskat: 1 },
    reward: { money: 500, rep: 120 }, penalty: { money: 125, rep: 35 },
  },
  {
    id: 'c5-14', chapter: 5, type: 'tilaus', title: 'Kauppakujan palomuuri', giver: 'aaro', client: 'aaro', district: 'keskusta', spot: 'keskusta-palomuuri',
    brief: 'Valofestivaali tilaa kauppakujan päähän pysyvän muraalin festivaalin muistoksi. Candy punainen hehkuu tiilen päällä, kun lyhdyt syttyvät. Tikkaat, tela ja sivellin.',
    intro: [
      ['aaro', 'Joka vuosi festivaali jättää kaupunkiin yhden pysyvän työn. Tänä vuonna se on sun.'],
      ['aaro', 'Candy punainen, musta ja vaalea keltainen. Ne on festivaalin julisteen värit. Candy on kallista, tiedän. Siksi palkkio on mitä on.'],
      ['raami', 'Candy tiilelle vaatii tasaisen pohjan. Tela ensin, muuten candy imeytyy saumoihin.'],
    ],
    win: [['aaro', 'Kun lyhdyt syttyy, koko kuja hehkuu punaisena. Täydellistä.'], ['', 'Kauppakujan yrittäjät tuovat sinulle kahvia, pullaa ja yhden kukkakimpun.']],
    lose: [['aaro', 'Candy on tummunut liian paksuna. Pohja ensin ja kevyempi käsi.']],
    requires: { missions: ['c5-12', 'c5-10'], tools: MURAL_TOOLS },
    params: {
      wall: 'brick', seed: 5114, theme: 'Lyhty, valo ja tagisi tai sana VALO palomuurin kokoisena.',
      client: { name: 'Valofestivaali', colors: ['k0', 'g0', 'c101'], size: 'palomuurin alaosa, noin 8 x 4 m tikkailta', minScore: 6.8,
        wants: [['Candy punainen hehkuu', 'vari', 6.5], 'Pohja telalla saumojen yli', 'Festivaalin julisteen henki', 'Rajat siveltimellä'] },
    },
    constraints: { timeMin: 30, minColors: 3, maxColors: 7, useTools: ['roller', 'brush'] },
    estimateCans: [5, 9], consumes: { hanskat: 1 },
    reward: { money: 450, rep: 90 }, penalty: { money: 110, rep: 30 },
  },
  {
    id: 'c5-15', chapter: 5, type: 'battle', title: 'Saman seinän kaksi puolta', giver: 'halla', district: 'keskusta', spot: 'keskusta-tori',
    brief: 'Pääseinän edellisenä yönä Aaro antaa sinulle ja Hallalle saman harjoitusseinän eri puolilta. Ei yleisöä. Viisitoista minuuttia, ja huomenna sama asetelma koko torin edessä.',
    intro: [
      ['aaro', 'Huomenna te maalaatte saman seinän eri päistä. Harjoitelkaa tänään. Mä en katso.'],
      ['halla', 'Mä olen maalannut tämän seinän neljä kertaa. Kertaakaan en ole ollut pääseinällä.'],
      ['halla', 'Sä olet ollut Kivisatamassa vuoden. Kerro, miten se on reilua.'],
    ],
    win: [
      ['halla', 'Ei se ole reilua. Mutta se on oikein.'],
      ['halla', 'Tähkä maalaa vesitornin aina samalla tavalla. Ylhäältä alas, kromi viimeisenä. Muista se.'],
    ],
    lose: [['halla', 'Huomenna on eri päivä. Mutta tänään mä olin parempi.']],
    requires: { missions: ['c5-13'] },
    params: { rival: 'halla', limitMin: 15, mustWin: true },
    estimateCans: [3, 6],
    reward: { money: 220, rep: 90, lossRep: 10, flags: { hallaRespect: true } }, penalty: { money: 30, rep: 25 },
  },

  // ---------- finaali ----------
  {
    id: 'c5-finale', chapter: 5, type: 'festari', title: 'Valofestivaali: pääseinä', giver: 'aaro', district: 'keskusta', spot: 'keskusta-tori', finale: true,
    brief: 'Valofestivaalin pääseinä torin päädyssä. Neljä finalistia, koko tori yleisönä, projektorit ja lyhdyt. Tikkaat ovat pakolliset. Halla maalaa seinän toisesta päästä.',
    intro: [
      ['', 'Torilla on enemmän ihmisiä kuin koskaan. Lyhdyt syttyvät yksi kerrallaan.'],
      ['aaro', 'Tarvitsin pääseinälle nimen, joka kantaa. Nyt näytä, että valitsin oikein.'],
      ['halla', 'Mä olen vasemmalla. Sä oikealla. Älä tule keskelle.'],
      ['raami', 'Sä olet maalannut tätä varten koko vuoden. Laske purkit, kiipeä ja unohda yleisö.'],
    ],
    win: [
      ['aaro', 'Koko tori taputti. Kymmenen vuotta festivaalia, ja tämä on se seinä, josta puhutaan.'],
      ['halla', 'Me nähdään vesitornilla. Mä en tule sinne kilpailemaan sun kanssa. Mä tulen katsomaan, kun sä kaadat Tähkän.'],
      ['raami', 'Festivaalin pääseinä. Mulla ei ole enää paljon opetettavaa. Paitsi kahvin keitto. Sitä sä et opi koskaan.'],
    ],
    lose: [['aaro', 'Ei tänä iltana. Mutta seinä on pystyssä vielä viikon. Yritä uudelleen.'], ['halla', 'Sä katsoit yleisöä. Älä katso yleisöä.']],
    requires: { routeKey: true, missions: ['c5-13', 'c5-14', 'c5-15'], rank: 4, tools: ['tikkaat'] },
    params: { wall: 'render', seed: 5199, minScore: 7.0, round: 'finaali', writers: ['halla', 'virta', 'rautio', 'sumu'], criteria: { sommittelu: 6.5, pinta: 6.0 }, theme: 'Elämäsi piece pääseinälle: oma tagisi, valo ja koko torin kokoinen tunnelma.' },
    constraints: { timeMin: 30, minColors: 4 },
    estimateCans: [6, 12], consumes: { hanskat: 1 },
    reward: { money: 1000, rep: 180, items: [{ can: 'n2', line: 'neon', n: 3 }, { cap: 'astrofat', n: 1 }], flags: { valofestivaali: true } }, penalty: { money: 250, rep: 55 },
  },

  // ---------- tyylikoulun lisätentit (valinnaiset) ----------
  {
    id: 'c5-s1', chapter: 5, type: 'exam', title: 'Tyylikoulu: neonputki', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto', optional: true,
    brief: 'Kirjaimet kuin taivutetusta lasiputkesta. Festivaalin tunnusmerkki tyylikoulun kokeena.',
    intro: [['aaro', 'Jos osaat tämän, valot ei tarvitse sähköä.']],
    win: [['aaro', 'Mä melkein kuulin surinan.']],
    lose: [['raami', 'Putki katkeaa. Yksi viiva, tasainen paksuus, hehku sen ympärille.']],
    requires: { missions: ['c5-01'] },
    params: { lesson: 's-neonputki', minScore: 72 },
    fee: 8, reward: { money: 45, rep: 20 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c5-s2', chapter: 5, type: 'exam', title: 'Tyylikoulu: revontulet', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto', optional: true,
    brief: 'Telalla vedetyt revontulet taustaksi. Muraalimaalarin tyylikoe.',
    intro: [['raami', 'Tela ei ole vain pohjaa varten. Kevyt käsi ja se maalaa taivaan.']],
    win: [['raami', 'Taivas liikkuu. Mirja haluaa tuollaisen jonnekin.']],
    lose: [['raami', 'Liikaa maalia telassa. Kuivempi tela, pidemmät vedot.']],
    requires: { missions: ['c5-03'] },
    params: { lesson: 's-revontulet', minScore: 72 },
    fee: 8, reward: { money: 45, rep: 20 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c5-s3', chapter: 5, type: 'exam', title: 'Tyylikoulu: telakirjaimet', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto', optional: true,
    brief: 'Blockkirjaimet suoraan telalla. Iso ja nopea, kuin julisteen otsikko.',
    intro: [['raami', 'Kun kirjain on metrin korkuinen, tela on nopeampi kuin purkki.']],
    win: [['raami', 'Suorat reunat telalla. Harva osaa.']],
    lose: [['raami', 'Kulmat pyöristyy. Pysähdy kulmassa ja nosta tela suoraan ylös.']],
    requires: { missions: ['c5-11'] },
    params: { lesson: 's-rollerblock', minScore: 72 },
    fee: 8, reward: { money: 45, rep: 20 }, penalty: { money: 0, rep: 0 },
  },
].map(withBrief));
