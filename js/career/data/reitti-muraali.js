// Route "Muralistin tie" (route: 'muraali'), ids rm-*, keys rm-4-k ... rm-7-k. See docs/ura2-sopimus.md.
//
// The question of the route: who drew it, and who is a big wall for?
// Threads that come back (keep them in step when you edit a line):
//   - Mirja's folder: one paper in rm-4-1, does not close in rm-7-1, a new empty one in rm-7-k.
//   - Raami's cup leaves a ring with one gap on your sketch (rm-4-4). Varis traces it and paints it as a moon (rm-4-6),
//     Vilja sees what it is (rm-5-6), you paint it yourself (rm-5-k), and it becomes the letter O of the city (rm-7-2).
//   - Pirkko writes the weather on every receipt (rm-4-1) and that proves the date (rm-5-3). She quotes people who do not exist
//     until rm-7-2, where the words are her own.
//   - Kannas says "tomorrow" about everything (rm-4-3, HUOMENNA in rm-4-10); the big wall says HUOMENTA (rm-6-k).
//   - Riina Varis looks at the clock in every scene until she draws a line of her own.
// Flags: kissanMaali 'halpa'|'kunnon'|'pohja', koulunNimet 'oma'|'kaikki'|'kissa', varisRatkaisu 'haastettu'|'opetettu',
//   lisapaiva 'ei'|'maksettu'|'talkoot', koulunSeina, kuittiLoytyi, arkistoLeima, kuuRatkesi, torinSeina, nelosenSeina, kaupunginKasiala.
import { registerMissions, registerPayMod } from '../missions.js';
import { registerNpc, registerSpot, SPOT_BY_ID, NPCS } from '../world.js';
import { withBrief } from './brief.js';

const R = 'muraali';
[
  { id: 'vilja', name: 'Vilja', role: 'Haaralan koulu, 3B', color: '#ffb84d', bio: 'Yhdeksän vuotta. Piirtää kissoille kypärät, koska kissat ajaa kovaa. Kysyy asioita, joihin aikuisilla ei ole lomaketta.' },
  { id: 'sumu', name: 'Sumu', role: 'Seinäpalvelu Variksen pilvimaalari', color: '#a9b8c6', writer: 'sumu', bio: 'On maalannut samat kaksi pilveä yhteentoista seinään. Haluaisi maalata jotain, millä on kulmia.' },
  { id: 'reino', name: 'Reino Halme', role: 'Eläkkeellä, linja 4', color: '#c9b27c', bio: 'Ajoi ratikkaa numero neljä niin kauan kuin sellainen oli. Luettelee pysäkit ääneen, kun jännittää.' },
].forEach((n) => { if (!NPCS[n.id]) registerNpc(n); });
[
  ['haarala', { id: 'haarala-koulu', name: 'Haaralan koulun piha', wall: 'blocks', dx: -55, dy: 38, blurb: 'Neljäkymmentä metriä harkkomuuria, pyöräkatos ja kaksi välituntia päivässä.' }],
  ['keskusta', { id: 'keskusta-pysakki', name: 'Nelosen pysäkki', wall: 'render', dx: -64, dy: -40, blurb: 'Ratikkakadun vanha pysäkki. Ratikka lopetti viisikymmentä vuotta sitten, penkki ei.' }],
].forEach(([d, s]) => { if (!SPOT_BY_ID[s.id]) registerSpot(d, s); });

// ====================================================================================================================
// Chapter 4: Kansio
// ====================================================================================================================
registerMissions([
  {
    id: 'rm-4-1', chapter: 4, route: R, type: 'tarina', title: 'Kansio', giver: 'mirja', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Kulttuuritoimi on remontissa, ja Mirja Saarela pitää toimistoa kutomon studiokäytävällä. Lattialla seisoo pitkä rivi kansioita. Yhdessä lukee sun nimi.',
    params: {
      goal: 'Katso, mitä kaupunki tietää susta',
      scene: [
        ['', 'Mirjan toimisto on käytävä. Kansiot seisovat lattialla aakkosjärjestyksessä, ja kahvikuppi on Ö:n päällä.'],
        ['mirja', '{tag}. Tässä. Mä tein sulle kansion. Se on vähän kevyt.'],
        ['mirja', 'Siinä on se kuva, jonka mä otin tunnelista sunnuntaina. Maanantaina seinä oli harmaa, joten tämä on kaikki, mitä susta on virallisesti olemassa.', { picked: { 'c2-v1': 'kuva' } }],
        ['mirja', 'Siinä on huoltomiehen raportti tunnelista. "Seinä oli jo maalattu harmaaksi. Siististi." Se on ainoa kehu, jonka hän on ikinä kirjoittanut.', { picked: { 'c2-v1': 'buffaa' } }],
        ['mirja', 'Siinä on yksi valitus tunnelista. "Siellä naurettiin puoli kahteen yöllä." Mä en ole varma, onko se valitus vai kateutta.', { picked: { 'c2-v1': 'kiisu' } }],
        ['mirja', 'Siinä on tunnelin lupalappu, ja siinäkin sun puhelinnumero on väärin.', { not: { picked: { 'c2-v1': ['kuva', 'buffaa', 'kiisu'] } } }],
        ['mirja', 'Ja tässä on Seinäpalvelu Varis. Yksitoista seinää viidessä vuodessa. Halpoja, siistejä ja valmiita ajoissa.'],
        ['', 'Se kansio on niin paksu, että se seisoo yksin. Yhdessäkään kuvassa ei lue, kuka seinän on piirtänyt.'],
        ['mirja', 'Mä tarvitsen jonkun, joka piirtää itse. Haaralan koulun piha. Budjetti on pieni, ja tilaaja on yhdeksän vuotta vanha.'],
        ['mirja', 'Hae Pirkolta kunnon luonnoskirja ja pyydä kuitti. Kaupunki haluaa kaikesta kuitin.'],
        ['pirkko', 'Yksi luonnoskirja. Tiistai, kello kymmenen, räntää. Mä kirjoitan aina sään. Numerot unohtuu, mutta kukaan ei unohda räntää.'],
      ],
      after: 'Kansiossa on yksi paperi ja paljon tilaa.',
    },
    requires: { missions: ['c4-00'] },
    reward: { money: 0, rep: 8, rel: { mirja: 1, pirkko: 1 }, items: [{ tool: 'blackbook', n: 1, label: 'Luonnoskirja Sivupinosta' }], note: { id: 'rm-kansio', title: 'Kansio', text: 'Mirja teki mulle kansion. Siinä on yksi paperi. Seinäpalvelu Variksen kansio seisoo yksin, eikä siinä lue yhtäkään nimeä.', npc: 'mirja' } },
  },
  {
    id: 'rm-4-2', chapter: 4, route: R, type: 'tilaus', title: 'Kissa ja kypärä', giver: 'sanni', client: 'sanni', district: 'haarala', spot: 'haarala-koulu',
    brief: 'Haaralan koulun 3B on äänestänyt. Pihan muuriin tulee kissa, jolla on kypärä. Sanni on neuvotellut aikataulun alas: ensin tehdään koekissa pyöräkatoksen lautaseinään.',
    intro: [
      ['sanni', 'Kaksikymmentäkaksi, kaksikymmentäkolme, kaksikymmentäneljä. Hyvä, kaikki on tässä. Kertokaa itse, mitä te haluatte.'],
      ['vilja', 'Kissa. Sillä on kypärä. Se on neljäkymmentä metriä.'],
      ['sanni', 'Ja milloin sen pitää olla valmis?'],
      ['vilja', 'Tänään.'],
    ],
    win: [
      ['', 'Kaksikymmentäneljä lasta on hiljaa. Sannin mukaan se on kevään ennätys.'],
      ['vilja', 'Kypärä on vinossa. Se on hyvä. Se ajaa kovaa.'],
      ['vilja', 'Jos joku kysyy, kuka tän piirsi, saako sanoa että me?'],
    ],
    lose: [['vilja', 'Toi on koira.'], ['sanni', 'Ne sanoo sen suoraan. Mä olen yrittänyt opettaa pehmeämmin, mutta se ei tartu.']],
    requires: { missions: ['rm-4-1'] },
    skills: { outline: 2, taytto: 2 },
    params: {
      wall: 'wood', seed: 8402, theme: 'Kissa, jolla on kypärä vinossa. Jos kissa ei taivu, kirjoita MIU ja laita kypärä ensimmäisen kirjaimen päähän.',
      client: { name: 'Haaralan koulu, 3B', colors: ['c106', 'c110', 'g0'], size: 'pyöräkatoksen lautaseinä, noin 4 x 2 m', minScore: 6.0,
        wants: [['Tunnistaa keinusta asti', 'sommittelu', 5.6], 'Kypärä on punainen ja vinossa', 'Tänään'] },
    },
    constraints: { timeMin: 18, maxColors: 5 },
    estimateCans: [2, 4], consumes: { hanskat: 1 },
    reward: { money: 60, rep: 20, rel: { sanni: 1, vilja: 1 } }, penalty: { money: 15, rep: 6 },
  },
  {
    id: 'rm-4-3', chapter: 4, route: R, type: 'mentori', title: 'Lapio ja tela', giver: 'kannas', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Neljäkymmentä metriä purkilla maksaisi enemmän kuin luokkaretki. Sanni soitti työnjohtaja Kannakselle, jolla on teloja. Hän lupasi opettaa isot kirjaimet telalla ja reunat siveltimellä. Telineetkin hän lupasi, huomiseksi.',
    intro: [
      ['kannas', 'Purkilla koko muuri? Sä maalaisit vielä silloin, kun ne lapset käyttää kypärää työkseen.'],
      ['kannas', 'Tela on niin kuin lapio. Se tekee työn, jos sä annat sen tehdä. Leveä veto, kevyt käsi ja aina märkään reunaan.'],
      ['kannas', 'Sulla on Kairan telat? Hienoja on. Tämä on vanhempi kuin sä, eikä siinä ole mainosta.', { sponsor: 'kaira' }],
      ['', 'Kannaksen kypärä on vinossa. Se on ollut vinossa niin kauan, että tukka kasvaa sen mukaan.'],
    ],
    win: [['kannas', 'Noin. Vie tela mennessäs. Mulla oli niitä kolme. Kaksi on hukassa ja yksi on nyt sun.'], ['kannas', 'Ne telineet tulee huomenna.']],
    lose: [['kannas', 'Sä painat sitä kuin ovikelloa. Löysää otetta ja limitä vedot, niin raidat häviää.']],
    requires: { missions: ['rm-4-2'] },
    params: { lesson: 'p5-roller', minScore: 62, note: 'Kannas: aina märkään reunaan. Uusi veto alkaa siitä, missä edellinen on vielä märkä.', skill: { valine: 1 } },
    reward: { money: 0, rep: 12, rel: { kannas: 1 }, items: [{ tool: 'tela', n: 1, label: 'Kannaksen vanha tela' }, { pot: 'g7', ml: 1000 }] }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'rm-4-4', chapter: 4, route: R, type: 'luonnos', title: 'Viittä vaille neljä', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Satama tilaa seinän varastohallin päätyyn. Ensimmäinen oikea tarjouskilpailu: luonnos, hinta ja nimi, kello neljään mennessä. Aikaa on yksi iltapäivä ja Raamin pöydän kulma.',
    intro: [
      ['mirja', 'Luonnokset on viikon Pirkon ikkunassa kaikkien nähtävillä, koska kulttuuritoimella ei ole ikkunaa. Sitten saa vielä korjata, ja sitten avataan hinnat.'],
      ['raami', 'Hallin keskellä on luukku, joka aukeaa ylöspäin. Kukaan ei ikinä muista sitä. Muista sä.'],
      ['', 'Ajatus on valmis: aalto, joka kantaa kaupungin taloja ja nousee juuri luukun kohdalla.'],
    ],
    win: [
      ['', 'Raami laskee kuppinsa paperin yläkulmaan. Kun kuppi nousee, siihen jää ruskea rengas, jossa on yksi lovi.'],
      ['raami', 'Kupissa on särö. Se vuotaa aina joka puolelta paitsi yhdestä. ...Kello on viittä vaille neljä. Vie se noin.'],
      ['raami', 'Pidä sitä leimana. Siitä näkee, missä se on tehty.'],
    ],
    lose: [['raami', 'Paperista näkee, että sulla on kiire. Sulla onkin, mutta paperin ei tarvitse tietää sitä.']],
    requires: { missions: ['rm-4-2'] },
    params: { task: 'piece3d', minScore: 5.5 },
    reward: { money: 10, rep: 12, rel: { raami: 1 }, note: { id: 'rm-rengas', title: 'Viittä vaille neljä', text: 'Luonnos hallin päätyyn: aalto, joka kantaa taloja ja nousee luukun kohdalla. Yläkulmassa Raamin kahvirengas, jossa on yksi lovi. Ei ehditty piirtää uudestaan.', npc: 'raami' } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'rm-4-5', chapter: 4, route: R, type: 'jury', title: 'Koepala', giver: 'mirja', district: 'satama', spot: 'satama-halli',
    brief: 'Kolme tarjoajaa ja kolme koepalaa hallin päätyyn. Jokainen maalaa kaksi metriä omasta luonnoksestaan, ja lautakunta katsoo jäljen ennen kuin hinnat avataan.',
    intro: [
      ['mirja', 'Lautakunta seisoo tuossa ja yrittää näyttää siltä, ettei sillä ole kylmä. Näytä niille kaksi metriä sun aaltoa.'],
      ['mirja', 'Laatu painaa kolmasosan ja hinta loput. Mä en ole keksinyt sitä. Mä vain teen siitä kansion.'],
    ],
    win: [
      ['mirja', 'Laadusta täydet pisteet. Ensimmäistä kertaa kolmeen vuoteen.'],
      ['mirja', 'Hinta sitten. Seinäpalvelu Varis oli kaksisataa euroa halvempi. Mä olen pahoillani. Mulla on tästä lomake, mutta siinä ei ole kohtaa pahoittelulle.'],
      ['', 'Variksen korjattu luonnos on pöydällä ylösalaisin. Siinä on aalto.'],
    ],
    lose: [['mirja', 'Lautakunta sanoi "mielenkiintoinen". Se on niiden sana sille, että uudestaan.']],
    requires: { missions: ['rm-4-4', 'rm-4-3'] },
    skills: { fade: 2, taytto: 2 },
    params: { wall: 'render', seed: 8405, minScore: 6.2, criteria: { vari: 5.8, tekniikka: 5.8 }, prove: ['fade'], theme: 'Kaksi metriä aaltoa, joka kantaa kaupungin taloja. Tagisi tai sana SATAMA saa kulkea aallon mukana, ja väri vaihtuu häivyttämällä.' },
    constraints: { timeMin: 22, minColors: 3 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 70, rep: 28, rel: { mirja: 1 } }, penalty: { money: 18, rep: 8 },
  },
  {
    id: 'rm-4-6', chapter: 4, route: R, type: 'tarina', title: 'Projektori', giver: 'pirkko', district: 'satama', spot: 'satama-halli',
    brief: 'Kaksi viikkoa myöhemmin hallin päädyssä palaa valo. Se ei ole lamppu vaan projektori, ja se heittää seinään viivoja, jotka sun käsi tunnistaa.',
    params: {
      goal: 'Mene katsomaan, miten Seinäpalvelu Varis tekee seinän',
      scene: [
        ['', 'Pakettiauton katolla hurisee projektori. Kolme ihmistä seuraa valoviivoja telalla, eikä yhdelläkään ole paperia kädessä.'],
        ['varis', 'Riina Varis. Kuusi telaa, kolme ihmistä, kaksi iltaa. Sä seisot mun valossa.'],
        ['', 'Siirryt sivuun. Seinässä aalto nousee luukun kohdalla, täsmälleen oikeasta kohdasta.'],
        ['varis', 'Hieno idea tuo luukku. Mä en olisi itse keksinyt. Siis keksin kyllä. Paljonko kello on?'],
        ['sumu', 'Kumpupilvi vasemmalle, kumpupilvi oikealle. Samat kuin viime viikolla. Moi. Mä olen Sumu, mä teen täällä pilvet.'],
        ['varis', 'Ja tilaaja rakastaa tuota kuuta. "Kuu nostaa aallon", ne sanoi. Siitä tuli viisikymppiä lisää.'],
        ['', 'Yläkulmassa on keltainen kuu. Sun luonnoksessa ei ollut kuuta.'],
        ['pirkko', 'Se nainen seisoi mun ikkunan takana kolmena iltana. Ensin mä luulin, että se lukee. Sitten sillä oli paperi lasia vasten ja kynä.'],
        ['pirkko', 'Mä voin kertoa sen Mirjalle. Mutta kuka uskoo kirjakauppiasta, joka lainaa ihmisiä, joita ei ole?'],
      ],
      after: 'Sun aalto on hallin seinässä. Siinä lukee puhelinnumero.',
    },
    requires: { missions: ['rm-4-5'] },
    reward: { money: 0, rep: 10, rel: { pirkko: 1 }, note: { id: 'rm-projektori', title: 'Projektori', text: 'Hallin seinässä on mun aalto. Pirkko näki, miten Riina Varis veti sen ikkunaa vasten. Sinne on lisätty kuu, jota mä en piirtänyt.', npc: 'pirkko' } },
  },
  {
    id: 'rm-4-7', chapter: 4, route: R, type: 'battle', title: 'Ei yhtään pilveä', giver: 'sumu', district: 'satama', spot: 'satama-kontti', optional: true,
    brief: 'Sumu on maalannut Varikselle samat kaksi pilveä yhteentoista seinään. Vapaailtanaan hän haluaa maalata jotain, mikä ei ole pilvi, ja pyytää sua viereen. Tuomaristokin on kutsuttu, koska muuten hän ei uskaltaisi.',
    intro: [
      ['sumu', 'Mulla on vapaata kahdeksasta yhteentoista. Mä en halua voittaa. Mä haluan maalata jotain, millä on kulmia.'],
      ['raami', 'Se sanoo aina, ettei halua voittaa. Pidä silmällä sen varjoja.'],
    ],
    win: [['sumu', 'Kulmia! Kolme kappaletta! Riina ei saa nähdä tätä. ...Tai ehkä sen pitäisi.'], ['sumu', 'Se ei ole paha ihminen. Se on vain myöhässä. Se on ollut myöhässä yhdeksän vuotta.']],
    lose: [['sumu', 'Mä voitin. Ja mä tein pilven. Se tuli vahingossa, mä en hallitse sitä enää.']],
    requires: { missions: ['rm-4-6'] },
    skills: { d3: 2 },
    params: { rival: 'sumu', limitMin: 16, mustWin: true, wall: 'container', seed: 8407 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 80, rep: 30, rel: { sumu: 1 } }, penalty: { money: 20, rep: 9 },
  },
  {
    id: 'rm-4-v1', chapter: 4, route: R, type: 'valinta', title: 'Beige riippuu valosta', giver: 'kannas', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Koulun muuriin menee paljon maalia, ja Kannaksella on sitä yli. Kunnon keltainen maksaa enemmän kuin koululla on.',
    params: {
      goal: 'Päätä, millä maalilla koulun muuri tehdään',
      ask: 'Mitä maalia muuriin tulee?',
      lead: 'Muuri on pihalla monta talvea.',
      scene: [
        ['', 'Työmaan portilla Kannas nostaa kolme astiaa lavalta. Sanni on tuonut 3B:n hakemaan kypärää malliksi.'],
        ['kannas', 'Julkisivumaalia jäi yli. Ilmaiseksi, jos haet tänään. Kannessa lukee beige, mutta se riippuu valosta.'],
        ['sanni', 'Koululla on maaliin yhdeksänkymmentä euroa. Jos maali on ilmaista, raha jää sulle. Paperien mukaan se on ihan oikein.'],
        ['kannas', 'Mä sanon sitten suoraan. Tuo kestää yhden talven. Kunnon keltainen kestää kymmenen, mutta se ei lähde yhdeksälläkympillä.'],
        ['vilja', 'Miks sun kypärä on vinossa?'],
        ['kannas', 'Se on työasento.'],
        ['vilja', 'Kissan nimi on Pertti.'],
        ['', 'Pertti Kannas katsoo pitkään ratapihalle päin. Siellä ei tapahdu mitään.'],
      ],
      options: [
        { id: 'halpa', name: 'Ota ylijäämä ja säästä', short: 'BEIGE', color: '#d9c7a3', body: ['Yhdeksänkymppiä jää sulle.', 'Maali kestää yhden talven, ja kaikki tietää sen jo nyt.'], perk: '90 € heti',
          set: { money: 90, flags: { kissanMaali: 'halpa' } }, line: 'Otit ylijäämän. Lompakko kiittää heti, talvi vastaa myöhemmin.',
          after: [['kannas', 'Järkevä päätös. En mä sano, että hyvä, mutta järkevä.'], ['vilja', 'Kissa voi olla beige. Jos se on ollut hiekkalaatikossa.']] },
        { id: 'pohja', name: 'Ylijäämä pohjaksi, budjetti pintaan', short: 'KAKSI KERROSTA', color: '#e8b84a', when: { done: 'c4-11' }, why: 'Tämän keinon oppii telapohjan tentissä', body: ['Ilmainen maali jää alle, ja koulun rahalla ostetaan hyvä pinta.', 'Et tienaa etkä häviä.'], perk: 'Telapohjan tentissä opittu',
          set: { flags: { kissanMaali: 'pohja' }, rel: { kannas: 1 }, skill: { valine: 1 } }, line: 'Beige jää piiloon ja keltainen kantaa. Tätä varten pohja on keksitty.',
          after: [['kannas', 'No perhana. Kaksi kerrosta. Mä olen kantanut noita astioita vuoden, enkä mä ole kertaakaan ajatellut sitä.'], ['vilja', 'Eli kissalla on alushousut.'], ['sanni', '...Kyllä. Juuri niin.']] },
        { id: 'kunnon', name: 'Maksa erotus itse', short: 'KELTAINEN', color: '#f5c518', when: { money: 60 }, why: 'Lompakossa ei ole kuuttakymmentä euroa', body: ['Kuusikymmentä euroa omasta taskusta.', 'Keltainen on keltainen vielä silloin, kun 3B on lukiossa.'], perk: 'Maksat 60 €',
          set: { money: -60, flags: { kissanMaali: 'kunnon' }, rel: { sanni: 1, vilja: 1 }, items: [{ pot: 'c102', ml: 1000 }] }, line: 'Maksoit erotuksen itse. Kukaan ei pyytänyt.',
          after: [['sanni', 'Sun ei olisi tarvinnut. Mä sanon sen vain kerran, ettet sä ehdi muuttaa mieltäsi.'], ['vilja', 'Se on oikea keltainen.']] },
      ],
    },
    requires: { missions: ['rm-4-3'] },
    reward: { money: 0, rep: 10 },
  },
  {
    id: 'rm-4-9', chapter: 4, route: R, type: 'mentori', title: 'Kissan luut', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Kissa ei ole kirjain, mutta se rakennetaan samalla tavalla. Raami näyttää, miten hahmo syntyy muodoista ennen kuin sillä on yhtään viiksikarvaa.',
    intro: [
      ['raami', '3B piirsi kaksikymmentäneljä kissaa. Yhdelläkään ei ole selkärankaa, ja silti jokainen on kissa. Mieti sitä.'],
      ['raami', 'Isot muodot ensin. Sitten valo. Viiva viimeisenä. Jos aloitat silmistä, saat kasvot, joilla ei ole päätä.'],
      ['raami', 'Se koekissa katoksessa oli muuten hyvä. Mä kävin katsomassa. Koira halusi sinne.', { score: { 'rm-4-2': 8 } }],
    ],
    win: [['raami', 'Se katsoo takaisin. Silloin se on valmis.'], ['', 'Raami ojentaa siveltimen, jonka varressa on hampaanjälkiä. Kumpikaan ei puhu niistä.']],
    lose: [['raami', 'Se on kissa, jos mä siristän. Mä siristän jo muutenkin. Isot muodot uudestaan.']],
    requires: { missions: ['rm-4-2'] },
    params: { lesson: 'p4-hahmo', minScore: 60, note: 'Raami: muodot, valo, viiva. Silmät vasta sitten, kun päällä on paikka.', skill: { sommittelu: 1 } },
    reward: { money: 0, rep: 14, rel: { raami: 1 }, items: [{ tool: 'sivellin', n: 1, label: 'Raamin sivellin, jossa on hampaanjälkiä' }] }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'rm-4-10', chapter: 4, route: R, type: 'tilaus', title: 'Valmis huomenna', giver: 'kannas', client: 'kannas', district: 'ratavarsi', spot: 'rata-aita', optional: true,
    brief: 'Kannas tarvitsee työmaan aitaan kyltin, joka ei vanhene. Valmistumispäivä on muuttunut yhdeksän kertaa, ja joka kerta joku on joutunut maalaamaan numerot uudestaan.',
    intro: [
      ['kannas', 'Siihen pitää tulla HUOMENNA. Isoilla kirjaimilla. Silloin se pitää aina paikkansa.'],
      ['kannas', 'Turvakeltainen, musta ja punainen. Ja nurkkaan kypärä, suorassa. Mun omasta on tullut palautetta.'],
      ['ruusu', 'Mä laskin aidan. Kahdeksantoista lautaa per elementti, yksi vinossa. Kerro Kannakselle. Tai älä, se tietää kyllä.', { crew: 'betonikukat' }],
    ],
    win: [['kannas', 'Rakennuttaja kävi. Se luki kyltin ja sanoi, että vihdoinkin selkeä aikataulu.']],
    lose: [['kannas', 'Mä luen tuosta HUOMENTA. Se on kyllä ystävällistä, mutta se ei ole aikataulu.']],
    requires: { missions: ['rm-4-3'] },
    skills: { kirjain: 2, outline: 2 },
    params: {
      wall: 'wood', seed: 8410, theme: 'Sana HUOMENNA niin isona, että sen lukee junasta. Nurkkaan kypärä, tällä kertaa suorassa.', prove: ['letters', 'clean'],
      client: { name: 'Ratavarren Asunnot', colors: ['c102', 'g0', 'c110'], size: 'kolme aitaelementtiä, noin 6 x 2 m', minScore: 6.2,
        wants: [['Luetaan junan ikkunasta', 'muoto', 5.9], ['Ei valumia, rakennuttaja luulee niitä vuodoiksi', 'tekniikka', 5.8], 'Kypärä suorassa'] },
    },
    constraints: { timeMin: 22, maxColors: 4 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 125, rep: 26, rel: { kannas: 1 } }, penalty: { money: 30, rep: 8 },
  },
  {
    id: 'rm-4-v2', chapter: 4, route: R, type: 'valinta', title: 'Tyhjä kulma', giver: 'sanni', district: 'haarala', spot: 'haarala-koulu',
    brief: 'Koulun muuri on pohjamaalattu ja liidulla piirretty. Yksi kulma on vielä tyhjä. Siihen tulee nimi, ja kaikki odottaa, että sä sanot kenen.',
    params: {
      goal: 'Päätä, kenen nimi muuriin tulee',
      ask: 'Kenen nimi tyhjään kulmaan?',
      scene: [
        ['', 'Haaralan koulun piha, viimeinen tunti. Muurissa on liidulla piirretty kissa ja oikeassa alakulmassa tyhjä laatikko.'],
        ['sanni', 'Rehtori kysyi, kenen nimi siihen laitetaan. Mä sanoin, että otan selvää. Sitten mä kävelin pihaa ympäri puoli tuntia.'],
        ['vilja', 'Mä piirsin kypärän. Onni piirsi hännän. Sä teet loput. Eli aika paljon.'],
        ['mirja', 'Kaupungin puolesta siihen mahtuu yksi rivi. Tai jos ne on pieniä, niin kaikki.'],
        ['raami', 'Sä oot kerran maalannut seinän ilman nimeä. Sä tiedät, miltä se tuntuu seuraavana aamuna.', { flag: 'nimeton' }],
        ['raami', 'Seinä muistaa nimen kauemmin kuin ihmiset. Mieti, mitä haluat sen muistavan.', { noFlag: 'nimeton' }],
      ],
      options: [
        { id: 'oma', name: 'Oma tagi', short: '1', color: '#ff2d95', body: ['Sä teet seinän ja sä vastaat siitä.', 'Yksi selvä nimi, jolta voi kysyä.'],
          set: { flags: { koulunNimet: 'oma' }, rep: 10 }, line: 'Kulmaan tulee yksi nimi, ja se on sun.',
          after: [['sanni', 'Reilua. Työ on sun.'], ['vilja', 'Joo. Me vaan piirrettiin se.']] },
        { id: 'kaikki', name: 'Kaikki kaksikymmentäviisi', short: '25', color: '#9be564', body: ['Pienillä kirjaimilla ja aakkosjärjestyksessä.', 'Sun nimi on siinä missä muutkin.'],
          set: { flags: { koulunNimet: 'kaikki' }, rel: { sanni: 1, vilja: 1 } }, line: 'Kulmaan tulee kaksikymmentäviisi nimeä, ja yksi niistä on sun.',
          after: [['vilja', 'Mä olen viimeinen, koska mä olen V. Se on paras paikka. Siinä on tilaa.'], ['mirja', 'Kaksikymmentäviisi tekijää. Mun lomakkeessa on viisi riviä. Mä teen uuden lomakkeen.']] },
        { id: 'kissa', name: 'Vain kissan nimi', short: 'PERTTI', color: '#f5c518', body: ['Kulmaan tulee PERTTI ja vuosi.', 'Tekijät jää kertomuksen varaan.'],
          set: { flags: { koulunNimet: 'kissa' }, rel: { kannas: 1, vilja: 1 } }, line: 'Kulmassa lukee PERTTI. Kukaan muu ei halunnut tilaa.',
          after: [['kannas', 'Muurissa. Mun nimi. ...Täällä on pölyinen piha.'], ['sanni', 'Ja jos joku kysyy, kuka sen teki?'], ['vilja', 'Me kerrotaan.']] },
      ],
    },
    requires: { missions: ['rm-4-9', 'rm-4-v1', 'rm-4-5'] },
    reward: { money: 0, rep: 10 },
  },
  {
    id: 'rm-4-k', chapter: 4, route: R, type: 'tilaus', title: 'Neljäkymmentä metriä', giver: 'sanni', client: 'sanni', district: 'haarala', spot: 'haarala-koulu',
    brief: 'Koko muuri kerralla: luokan viivat, sun käsi. Pohja telalla, reunat siveltimellä ja yksityiskohdat purkilla. Tuuli käy läntisen nurkan takaa, ja yleisö on välitunnilla kaksi kertaa.',
    intro: [
      ['sanni', 'Luokka piirsi muuriin liidulla. Sä vedät niiden viivat isoksi. Älä korjaa mitään, varsinkaan häntää.'],
      ['vilja', 'Hännän pitää olla liian pitkä. Se on se juttu.'],
      ['kannas', 'Beige pohja on jo seinässä. Se näyttää tänään melkein keltaiselta. Mä sanoin, että se riippuu valosta.', { flag: { kissanMaali: 'halpa' } }],
      ['kannas', 'Mä toin tikkaat, kun ne telineet tulee vasta huomenna. Ja kolme litraa keltaista. Älä kysy kenen.', { not: { flag: { kissanMaali: 'halpa' } } }],
      ['mirja', 'Lautakunta tulee kello kolmelta. Ne haluaa nähdä, syntyykö tässä kaupungissa seinä ilman projektoria.'],
    ],
    win: [
      ['', 'Kissa alkaa portista ja loppuu roskakatokseen. Häntä on liian pitkä. Lautakunta kävelee sen päästä päähän kahdesti.'],
      ['vilja', 'Ne kysyi, kuka tän piirsi. Mä sanoin, että mä voin luetella. Se kesti.'],
      ['mirja', 'Mä avasin sun kansion laittaakseni tästä kuvan. Siellä oli sun vanha luonnos. Sama aalto, joka on nyt hallin seinässä.'],
      ['mirja', 'Siinä ei ole päivää. ...Kumpi teistä piirsi sen?'],
    ],
    lose: [['vilja', 'Se loppuu kesken. Kissalla pitää olla toinenkin pää.'], ['sanni', 'Muuri ei karkaa. Pohja ensin, sitten kissa, ja välitunnilla syödään.']],
    requires: { missions: ['rm-4-v2', 'rm-4-6'] },
    skills: { valine: 1, sommittelu: 1, outline: 2 },
    params: {
      wall: 'blocks', seed: 8499, theme: 'Pitkä kissa, jolla on kypärä, koko muurin mitalta. Lasten viiva saa näkyä. Sana PERTTI tai MIU mahtuu kissan kylkeen.', prove: ['roller', 'brush'],
      client: { name: 'Haaralan koulu, 3B', colors: ['c102', 'c110', 'g0'], size: 'koko pihan muuri, 40 x 2 m', minScore: 6.4,
        wants: [['Kissa kantaa koko muurin', 'sommittelu', 6.0], ['Näyttää käsin tehdyltä', 'omap', 5.5], 'Pohja telalla, reunat siveltimellä', 'Häntä on liian pitkä'] },
      startToast: 'Pohja telalla, reunat siveltimellä, yksityiskohdat purkilla. Häntää ei lyhennetä.',
    },
    constraints: { timeMin: 24, minColors: 3, maxColors: 7, useTools: ['roller', 'brush'] },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 150, rep: 35, rel: { sanni: 1, mirja: 1, vilja: 1 }, flags: { koulunSeina: true }, note: { id: 'rm-muuri', title: 'Neljäkymmentä metriä', text: 'Kissa nimeltä Pertti kulkee koulun muurissa portista roskakatokseen. Sama päivä, huonompi uutinen: Mirja löysi mun vanhan luonnoksen, eikä siinä ole päivää.', npc: 'vilja' } }, penalty: { money: 38, rep: 10 },
  },
].map(withBrief));

// ====================================================================================================================
// Chapter 5: Kenen luonnos
// ====================================================================================================================
const H = { flag: { varisRatkaisu: 'haastettu' } }, O = { flag: { varisRatkaisu: 'opetettu' } }; // the two tones after rm-5-v
// the honest yellow of chapter 4 pays back here: the board went to look at the school wall
registerPayMod((career, m, out) => {
  if (m.id !== 'rm-5-k' || out.replay) return null;
  const v = career.d.flags.kissanMaali;
  return v === 'kunnon' ? { label: 'Koulun keltainen piti, lautakunta lisäsi', money: 90 } : v === 'pohja' ? { label: 'Koulun keltainen piti, lautakunta lisäsi', money: 40 } : null;
});
registerMissions([
  {
    id: 'rm-5-1', chapter: 5, route: R, type: 'tarina', title: 'Kaksi samaa kuvaa', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Mirja on varannut kirjastosta pöydän, lampun ja tunnin. Pöydällä on kaksi paperia, ja ne ovat sama paperi.',
    params: {
      goal: 'Selvitä, miksi sun kansio on kiinni',
      scene: [
        ['', 'Kirjaston alakerta. Kaksi luonnosta vierekkäin lampun alla. Sama aalto, samat talot, sama luukku.'],
        ['mirja', 'Toisessa on keltainen kuu. Toisessa on samassa kohdassa tahra. Muuten mä en erota näitä.'],
        ['mirja', 'Mä uskon sua. Mutta mun uskolla ei ole leimaa.'],
        ['mirja', 'Koulun muurissa on kaksikymmentäviisi nimeä ja vuosi. Jos tässä olisi ollut edes yksi, me ei istuttaisi täällä.', { flag: { koulunNimet: 'kaikki' } }],
        ['mirja', 'Koulun muurissa on sun nimi isolla. Tässä paperissa sitä ei ole ollenkaan. Olisi voinut olla toisin päin.', { flag: { koulunNimet: 'oma' } }],
        ['mirja', 'Koulun muurissa lukee PERTTI. Mä yritin kirjata hänet tekijäksi. Järjestelmä pyysi henkilötunnusta.', { flag: { koulunNimet: 'kissa' } }],
        ['varis', 'Varis. Mulla on seitsemän minuuttia. Meidän luonnos on tehty meidän toimistossa, ja siitä on päivätty tiedosto.'],
        ['varis', 'Ei tässä ole mitään henkilökohtaista. Mulla on kolme seinää viikossa ja perjantaina palkkapäivä.'],
        ['', 'Varis katsoo kelloa. Sitten hän katsoo sun paperia, vähän liian pitkään.'],
        ['mirja', 'Torin vastapäinen seinä on vuoden isoin yksittäinen tilaus. Sun nimi on siinä jo, lyijykynällä. Mutta kansio on kiinni, kunnes mä tiedän, kenen aalto tämä on.'],
        ['mirja', 'Kuitti, leima ja päivätyt sivut. Kolme asiaa, joissa on päivä. Tuo ne.'],
      ],
      after: 'Kansio on kiinni. Avaimia on kolme.',
    },
    requires: { missions: ['rm-4-k'] },
    reward: { money: 0, rep: 10, note: { id: 'rm-kolme', title: 'Kolme paperia', text: 'Mirja tarvitsee kuitin, leiman ja päivätyt sivut. Riina Varis sanoo, että aalto on tehty heidän toimistossaan.', npc: 'mirja' } },
  },
  {
    id: 'rm-5-2', chapter: 5, route: R, type: 'luonnos', title: 'Sama viiva uudestaan', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Se, joka on piirtänyt kuvan, osaa piirtää sen uudestaan. Se, joka on kopioinut, ei muista, miksi viiva kääntyy. Raami haluaa nähdä saman aallon tyhjältä sivulta, neljällä väriparilla ja päivän kanssa.',
    intro: [
      ['raami', 'Älä katso vanhaa. Piirrä se muistista. Jos se on sun, se on kädessä.'],
      ['raami', 'Ja päivä kulmaan. Mä en ole ikinä kirjoittanut päivää mihinkään, ja katso, missä mä olen. ...No, on huonompiakin paikkoja.'],
    ],
    win: [
      ['raami', 'Aalto nousee samassa kohdassa. Ei siksi, että sä muistit, vaan siksi, että siinä on luukku.'],
      ['', 'Raami on laskemassa kupin sivun kulmaan. Hän näkee päiväyksen, pysähtyy ja laskee kupin polvelleen.'],
    ],
    lose: [['raami', 'Sä piirsit sen paperin. Piirrä se seinä.']],
    requires: { missions: ['rm-5-1'] },
    params: { task: 'varit', minScore: 6.0 },
    reward: { money: 10, rep: 16, rel: { raami: 1 }, flags: { paivatytSivut: true } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'rm-5-3', chapter: 5, route: R, type: 'tilaus', title: 'Räntää', giver: 'pirkko', client: 'pirkko', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Pirkko käyttää kuitteja kirjanmerkkeinä. Kirjoja on neljätuhatta. Hän lupaa etsiä sun kuitin, jos sä sillä aikaa maalaat kaupan päätyyn hyllyn, joka ei ole koskaan täynnä.',
    intro: [
      ['pirkko', '"Kuitti on maailman lyhyin päiväkirja." Niin sanoi joku, joka maksoi aina käteisellä.'],
      ['pirkko', 'Mä etsin hyllystä, sä maalaat hyllyn. Selät pystyyn tiilien tahdissa ja yksi kirja vinoon. Aina on yksi vinossa.'],
      ['tilda', 'Älä tee pelkkää ruskeaa. Yksi selkä mustikkakeittoa ja yksi sellaista juustoa, jota ei enää uskalla syödä.', { crew: 'savykartta' }],
      ['kajo', 'Mä voin pitää lamppua, jos menee iltaan. Kirjat näyttää paremmilta hämärässä. Niin kuin useimmat.', { crew: 'yovuoro' }],
    ],
    win: [
      ['pirkko', 'Täällä! Rikosromaanin välissä, sillä sivulla, jolla syyllinen paljastuu. Yksi luonnoskirja, tiistai, kello kymmenen, räntää.'],
      ['kerttu', 'Vesilaitos pitää sadepäiväkirjaa. Räntää on tullut tänä vuonna yhtenä päivänä, ja se oli tiistai. Mulla oli silloin uudet kengät.'],
    ],
    lose: [['pirkko', 'Kaunis, mutta mä luulin sitä aidaksi. Anna yhdelle kirjalle nimi, niin loputkin muuttuu kirjoiksi.']],
    requires: { missions: ['rm-5-1'] },
    skills: { kirjain: 2, pinta: 2 },
    params: {
      wall: 'brick', seed: 8503, theme: 'Kirjahylly tiiliseinään: värikkäitä selkiä tiilien tahdissa ja yksi kirja vinossa. Yhdessä selässä lukee jotain, vaikka tagisi.', prove: ['letters'],
      client: { name: 'Kirjakauppa Sivupino', colors: ['c112', 'c130', 'g0'], size: 'kutomon pääty kaupan oven vieressä, noin 5 x 3 m', minScore: 6.6,
        wants: [['Selät kulkee tiilien tahdissa', 'pinta', 6.2], ['Yhden kirjan nimi luetaan kadulta', 'muoto', 6.0], 'Yksi kirja vinossa'] },
    },
    constraints: { timeMin: 26, minColors: 4, maxColors: 8 },
    estimateCans: [4, 7], consumes: { hanskat: 1 },
    reward: { money: 120, rep: 32, rel: { pirkko: 1, kerttu: 1 }, flags: { kuittiLoytyi: true } }, penalty: { money: 30, rep: 10 },
  },
  {
    id: 'rm-5-4', chapter: 5, route: R, type: 'tilaus', title: 'Kello 15.58', giver: 'leena', client: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Kaupungin tarjousliitteet arkistoidaan rautatiemuseoon, koska kaupungintalon kellari kastui kerran. Leena Hiekkala päästää arkistoon vain sen, joka saa museon ratikkaan suoran raidan.',
    intro: [
      ['leena', 'Tämä on nelonen. Viimeinen ratikka, joka tässä kaupungissa kulki. Numero, raita ja vaakuna, alkuperäisellä leveydellä.'],
      ['leena', 'Se vaunu, jonka sä maalasit keväällä, on nyt sisällä vitriinissä. Mä en ole sanonut sitä kenellekään, joten älä säkään.', { score: { 'c2-06': 7.5 } }],
      ['leena', 'Mä leimaan kaiken, mikä tulee ovesta sisään. Kerran mä leimasin pizzan. Kun raita on suora, mä etsin sun paperin.'],
    ],
    win: [
      ['leena', 'Saapunut tiistaina kello 15.58. Se on asemakello, sillä lähetettiin junat. Se ei pyöristä.'],
      ['leena', 'Variksen liite tuli kahdeksan päivää myöhemmin. Ja sun paperissa on tahra. Yleensä mä hylkään tahraiset, mutta tuo oli niin tasaisen pyöreä.'],
    ],
    lose: [['leena', 'Raita elää kolme milliä. Ratikka ei elänyt kolmea milliä. Hengitä ulos ja vedä uudestaan.']],
    requires: { missions: ['rm-5-1'] },
    skills: { viiva: 2, valine: 1 },
    params: {
      wall: 'wagon', seed: 8504, theme: 'Ratikan kylki: iso numero 4, suora raita koko matkalla ja kaupungin vaakuna omalla tavallasi. Viimeistely siveltimellä.', prove: ['clean'],
      client: { name: 'Kivisataman rautatiemuseo', colors: ['c111', 'c101', 'g1'], size: 'ratikan kylki, noin 8 x 2 m', minScore: 6.7,
        wants: [['Raita on suora alusta loppuun', 'tekniikka', 6.3], ['Numero luetaan laiturilta', 'muoto', 6.0], 'Viimeistely siveltimellä', 'Ruuvit jää näkyviin, niitä on 312'] },
    },
    constraints: { timeMin: 26, maxColors: 5, useTools: ['brush'] },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 130, rep: 34, rel: { leena: 1 }, flags: { arkistoLeima: true } }, penalty: { money: 32, rep: 10 },
  },
  {
    id: 'rm-5-5', chapter: 5, route: R, type: 'apurina', title: 'Samat pilvet', giver: 'sumu', district: 'satama', spot: 'satama-halli',
    brief: 'Sumu soittaa aamukuudelta. Yksi Variksen maalareista on kuumeessa, seinä on luvattu tänään ja taivaalta puuttuu kaksikymmentä pilveä. Sä voisit jättää vastaamatta.',
    intro: [
      ['sumu', 'Mä tiedän, miltä tämä näyttää. Mutta jos tämä jää kesken, Riina maksaa sakon ja me ei saada perjantaina palkkaa.'],
      ['sumu', 'Sä voitit mut kerran. Ota se nyt niin, että mä pyydän parempaa apua kuin mä itse olen.', { done: 'rm-4-7' }],
      ['sumu', 'Pilvi tehdään revityllä pahvilla. Mä teen isot, sä teet pienet ja varjot. Eikä kahta samanlaista, jooko. Edes kerran.'],
    ],
    win: [
      ['sumu', 'Kaksikymmentä pilveä, eikä yksikään ole sama. Mä en tiennyt, että mä osaan vielä.'],
      ['varis', 'Valmis kahdeltatoista. Hyvä. Kuka sä... Ai. Sinä.'],
      ['', 'Varis avaa lompakon, sulkee sen ja avaa uudestaan. Sitten hän maksaa sulle saman kuin muillekin. Sentilleen.'],
    ],
    lose: [['sumu', 'Pahvi liikahti ja pilvistä tuli perunoita. Ne on hyviä perunoita, mutta meiltä tilattiin pilviä.']],
    requires: { missions: ['rm-5-1'] },
    params: { lesson: 'p3-pilvet', with: 'sumu', minScore: 64, note: 'Sumu: revi pahvi, älä leikkaa. Siirrä sitä joka suihkauksella, niin kahta samaa pilveä ei synny.', skill: { valine: 2 } },
    reward: { money: 40, rep: 16, rel: { sumu: 1, varis: 1 } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'rm-5-6', chapter: 5, route: R, type: 'tarina', title: 'Kuussa on lovi', giver: 'sanni', district: 'satama', spot: 'satama-halli',
    brief: 'Haaralan koulun 3B on retkellä satamassa. Sanni laskee lapsia, lapset laskee lokkeja, ja Vilja katsoo hallin päätyä.',
    params: {
      goal: 'Lähde luokan mukaan satamaan',
      scene: [
        ['sanni', 'Kaksikymmentäkaksi, kaksikymmentäkolme. ...Kaksikymmentäkolme. Missä Vilja on?'],
        ['', 'Vilja seisoo hallin päädyn edessä ja katsoo ylös. Raami seisoo vieressä, kuppi kädessä.'],
        ['vilja', 'Toi ei oo kuu.'],
        ['raami', 'Se on pyöreä ja se on taivaalla.'],
        ['vilja', 'Siinä on lovi. Samassa kohdassa kuin sun kupissa.'],
        ['', 'Raami katsoo kuuta. Sitten kuppia. Sitten taas kuuta. Lokki huutaa.'],
        ['raami', 'Se on mun kahvirengas. Ne on heittäneet mun kahvirenkaan seinään neljän metrin korkuisena ja maalanneet sen keltaiseksi.'],
        ['raami', 'Kolmekymmentä vuotta mä oon maalannut. Ensimmäinen työ, jota lautakunta kehuu, on kuppi.'],
        ['sanni', 'Kaksikymmentäneljä. Hyvä. ...Miksi kaikki on hiljaa?'],
      ],
      after: 'Kuu nostaa aallon. Kuun teki Raamin kuppi.',
    },
    requires: { missions: ['rm-5-2', 'rm-5-3', 'rm-5-4'] },
    reward: { money: 0, rep: 14, rel: { vilja: 1, raami: 1 }, flags: { kuuRatkesi: true }, note: { id: 'rm-kuu', title: 'Kuussa on lovi', text: 'Hallin kuu on Raamin kahvirengas. Sama lovi, sama kohta. Koko lautakunta on katsonut sitä, mutta sen näki Vilja.', npc: 'vilja' } },
  },
  {
    id: 'rm-5-v', chapter: 5, route: R, type: 'valinta', title: 'Kenen luonnos', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Kuitti, leima, päivätyt sivut ja yksi kuppi. Mirja on kutsunut Riina Variksen kirjastoon, ja lautakunta haluaa tietää, mitä sä haluat.',
    params: {
      goal: 'Päätä, mitä Riina Varikselle tapahtuu',
      ask: 'Mitä sanot Riina Varikselle?',
      lead: 'Luonnos on nyt todistetusti sun. Tämä ei enää koske paperia.',
      scene: [
        ['', 'Kirjaston pöydällä on kuitti, leima, päivätyt sivut ja tyhjä kahvikuppi. Riina Varis on tullut kolme minuuttia etuajassa.'],
        ['varis', 'Mä luulin sitä kuuksi. Kun mä vedin sen ikkunaa vasten. Mä ajattelin vielä, että hieno kuu.'],
        ['varis', 'Sinä iltana mä avasin ensin tyhjän paperin. Mä istuin sen edessä kaksi tuntia. Siihen ei tullut mitään.'],
        ['varis', 'Yhdeksän vuotta sitten mä piirsin kaikki itse. Sitten yksi tilaaja sanoi, että seinässä on eri hymy kuin paperissa, eikä maksanut. Projektorissa hymy on aina sama.'],
        ['varis', 'Ja se aamu, kun sä tulit tekemään pilviä. Mä en nukkunut sen jälkeen. Mä laskin, että se maksoi mulle kolme työpäivää.', { done: 'rm-5-5' }],
        ['mirja', 'Paperit riittää. Aalto on sun, {tag}. Mutta lautakunta kysyy multa, mitä Varikselle tehdään, ja mä kysyn sulta.'],
        ['raami', 'Toisen työn päälle ei mennä. Se koskee kyllä molempia suuntia.'],
      ],
      options: [
        { id: 'haastettu', name: 'Avoin vertailu torilla', short: 'VERTAILU', color: '#c0563b', body: ['Yksi seinä, kaksi puolikasta, ei projektoria.', 'Kaupunki katsoo itse, kumpi osaa. Oikeutta kaikkien nähden.'],
          set: { flags: { varisRatkaisu: 'haastettu' }, rep: 10, rel: { mirja: 1, varis: -1 } }, line: 'Haastoit Seinäpalvelu Variksen. Koko tori on kutsuttu.',
          after: [['varis', 'Lauantai, kello kaksitoista. Mulla on silloin tunti.'], ['mirja', 'Mä varaan seinän, lakimiehen ja pullaa. Siinä järjestyksessä.']] },
        { id: 'opetettu', name: 'Näytä, miten viiva vedetään', short: 'TYHJÄ PAPERI', color: '#9be564', body: ['Viikko samalla telineellä, ilman valoa.', 'Kukaan ei maksa siitä eikä kukaan taputa.'],
          set: { flags: { varisRatkaisu: 'opetettu' }, rel: { varis: 2, sumu: 1 } }, line: 'Lupasit opettaa. Sääennuste lupaa sadetta koko viikoksi.',
          after: [['varis', 'Viikko? Kuka sen maksaa? ...Miksi sä tekisit niin?'], ['raami', 'Se ei osaa ottaa vastaan mitään, missä ei ole hintalappua. Aloittakaa siitä.']] },
      ],
    },
    requires: { missions: ['rm-5-5', 'rm-5-6'] },
    reward: { money: 0, rep: 15 },
  },
  // ---------- challenged: right in front of everyone, and a little cold afterwards ----------
  {
    id: 'rm-5-7h', chapter: 5, route: R, show: H, type: 'battle', title: 'Kaksi puolikasta', giver: 'varis', district: 'keskusta', spot: 'keskusta-tori',
    brief: 'Torilla on yksi seinä ja sen keskellä teipistä vedetty viiva. Vasen puoli on sun, oikea Seinäpalvelu Variksen. Projektori on autossa, ja auton avaimet on Mirjan taskussa.',
    intro: [
      ['varis', 'Mun puolen maalaa Vorna. Hän on meillä töissä perjantaisin.'],
      ['vorna', 'Tänään on lauantai.'],
      ['varis', 'Hän saa lauantailisän.'],
    ],
    win: [
      ['vorna', 'Hyvä puolikas. Mä tein suoria viivoja, koska kukaan ei ole piirtänyt mulle mitään muuta.'],
      ['varis', 'Viisitoista ihmistä kysyi mun puolen hintaa. Sun puolesta ne kysyi, kuka sen on tehnyt.'],
      ['', 'Riina Varis katsoo kelloa, mutta ei näytä näkevän sitä.'],
    ],
    lose: [['mirja', 'Paperit on sun puolella, mutta yleisö ei lue liitteitä. Mä varasin seinän myös ensi lauantaiksi. Varmuuden vuoksi.']],
    requires: { missions: ['rm-5-v'] },
    skills: { outline: 2, d3: 2 },
    params: { rival: 'vorna', limitMin: 14, mustWin: false, minScore: 6.4, wall: 'render', seed: 8557 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 110, rep: 28, rel: { vorna: 1 } }, penalty: { money: 28, rep: 9 },
  },
  {
    id: 'rm-5-8h', chapter: 5, route: R, show: H, type: 'tilaus', title: 'Perjantai', giver: 'sumu', client: 'samu', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Satama perui Varikselta kaksi seinää heti vertailun jälkeen. Perjantaina pakettiauto seisoo tyhjänä kellohallin kujan suulla, ja Sumu istuu sen astinlaudalla pahvinpala sylissä.',
    intro: [
      ['sumu', 'Sä olit oikeassa. Kaikki sanoo niin. Mulla ei silti ole tänään palkkapäivä.'],
      ['samu', 'Mä avaan kujalle iltakahvilan. Lämmin valo, kiitos. Täällä on niin pimeää, että mä olen kahdesti avannut naapurin oven.'],
      ['sumu', 'Jos sä otat tämän seinän, otatko sä mut mukaan? Mä osaan muutakin kuin pilviä.'],
    ],
    win: [
      ['sumu', 'Kaksi nimeä. Toinen on mun. Mä en ole kirjoittanut sitä seinään kertaakaan. Onko siinä oikea määrä U-kirjaimia?'],
      ['', 'Variksen pakettiauto ajaa kujan ohi. Se hidastaa, mutta ei pysähdy.'],
    ],
    lose: [['samu', 'Nyt mä avasin naapurin oven kolmannen kerran. Enemmän valoa.']],
    requires: { missions: ['rm-5-7h'] },
    skills: { fade: 2, d3: 2 },
    params: {
      wall: 'yotiili', seed: 8558, theme: 'Ikkuna, josta tulee lämmin valo pimeälle kujalle. Sumu tekee varjot, sä valon. Sana AUKI käy ikkunan alle.', prove: ['fade'],
      client: { name: 'Kahvila Paahteen iltapiste', colors: ['c103', 'c105', 'c124'], size: 'kujan tiiliseinä, noin 5 x 3 m, illalla', minScore: 6.8,
        wants: [['Valo tuntuu lämpimältä', 'vari', 6.4], ['Varjot putoaa samaan suuntaan', 'tekniikka', 6.0], 'Näkyy kujan päähän asti'] },
    },
    constraints: { timeMin: 18, maxColors: 7 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 120, rep: 32, rel: { sumu: 2 }, flags: { sumuMukana: true }, note: { id: 'rm-perjantai', title: 'Perjantai', text: 'Mä voitin vertailun, ja kolme ihmistä jäi ilman palkkapäivää. Sumu maalaa nyt mun kanssa. Riinan auto hidasti kujan kohdalla.', npc: 'sumu' } }, penalty: { money: 30, rep: 10 },
  },
  // ---------- taught: nobody claps, and it rains all week ----------
  {
    id: 'rm-5-7o', chapter: 5, route: R, show: O, type: 'mentori', title: 'Yksi viiva', giver: 'varis', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Maanantai, sataa. Riina Varis seisoo telineellä purkki kädessä ja etsii aidasta viivaa, jota siinä ei ole. Näytä hänelle ensin itse: yksi viiva alusta loppuun, eikä nappi nouse välissä.',
    intro: [
      ['varis', 'Mistä mä aloitan? Siinä ei ole mitään.'],
      ['raami', 'Niin. Siitä.'],
      ['varis', 'Mä varasin tähän neljäkymmentä minuuttia.'],
    ],
    win: [
      ['varis', 'Se ei ole suora.'],
      ['', 'Riina katsoo omaa viivaansa pitkään. Sade rummuttaa telineen kattoon, eikä kukaan kysy kelloa.'],
      ['varis', 'Se on mun.'],
    ],
    lose: [['varis', 'Nappi nousi kolme kertaa. Mä laskin. Se on ainoa asia, jonka mä tällä telineellä osaan.']],
    requires: { missions: ['rm-5-v'] },
    params: { lesson: 'p2-oneliner', minScore: 68, note: 'Mä opetin Riinalle yhden viivan. Päätä loppupiste ensin, sitten ei tarvitse kuin mennä sinne.', skill: { viiva: 2 } },
    reward: { money: 20, rep: 20, rel: { varis: 1 } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'rm-5-8o', chapter: 5, route: R, show: O, type: 'tilaus', title: 'Sadeviikko', giver: 'varis', client: 'varis', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Perjantai. Viisi päivää sadetta, yksi teline ja yksi aita, johon ei ole osunut projektorin valoa. Riina piirtää, sä täytät, ja Sumu odottaa lupaa tehdä jotain muuta kuin pilven.',
    intro: [
      ['varis', 'Nainen, joka odottaa bussia. Sillä on eri hymy kuin paperissa. Mä seisoin sen edessä tunnin ja päätin, että se saa olla.'],
      ['sumu', 'Se vähän itki. Tai sitten se oli sade. Mä en kysynyt, mä tein taustaa.'],
    ],
    win: [
      ['varis', 'Joku pysähtyi ja kysyi, kuka tämän on piirtänyt. Mä olin jo antamassa puhelinnumeroa.'],
      ['', 'Aidan kulmaan tulee kaksi nimeä. Riinan nimi on vähän vinossa, ja hän jättää sen niin.'],
    ],
    lose: [['varis', 'Täyttö jäi jälkeen viivasta. Otetaan uudestaan, mulla on aikaa. ...Kuulitko sä, mitä mä sanoin?']],
    requires: { missions: ['rm-5-7o'] },
    skills: { fade: 2, taytto: 2 },
    params: {
      wall: 'ratapiha', seed: 8568, theme: 'Nainen odottaa bussia sateessa, ja iso väri täyttää taustan. Riinan viiva, sun täyttö. Jos hahmo ei taivu, kirjoita SADE ja anna sen sataa.', prove: ['fade'],
      client: { name: 'Riina Varis, ensimmäinen oma', colors: ['c127', 'c129', 'c110'], size: 'kaksi aidan elementtiä, noin 5 x 2 m', minScore: 6.8,
        wants: [['Täyttö elää viivan mukana', 'flow', 6.2], ['Yksi lämmin väri, muut kylmiä', 'vari', 6.2], 'Hymyä ei korjata'] },
    },
    constraints: { timeMin: 28, minColors: 4, maxColors: 7 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 210, rep: 40, rel: { varis: 2, sumu: 1 }, note: { id: 'rm-sadeviikko', title: 'Sadeviikko', text: 'Riina piirsi viikon ilman projektoria. Ensimmäinen viiva kesti neljäkymmentä minuuttia, viimeisen kohdalla hän unohti kellon kotiin.', npc: 'varis' } }, penalty: { money: 50, rep: 12 },
  },
  {
    id: 'rm-5-9', chapter: 5, route: R, type: 'festari', title: 'Tunti ilman projektoria', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kontit', optional: true,
    brief: 'Valofestivaalilla on neljäkymmentä projektoria, ja Aaro on kyllästynyt niihin. Hän sammuttaa ne tunniksi ja antaa sulle torin laidalta kontin. Yksi seinä, joka syntyy käsin yleisön edessä.',
    intro: [
      ['aaro', 'Valo on ihanaa, mutta aamulla se on poissa! Mä haluan edes yhden asian, joka on aamulla vielä siinä!'],
      ['aaro', 'Pääkytkin on tässä. Kukaan ei ole ikinä pyytänyt mua sammuttamaan mitään. Mä vähän tärisen.'],
      ['aaro', 'Ja Kiden neonit saa jäädä reppuun, jos sulla on niitä. Tai saa tulla mukaan. Mä en osaa sanoa ei neonille.', { sponsor: 'kide' }],
    ],
    win: [
      ['aaro', 'Kolmesataa ihmistä! Ja ne kuiskasi! Ne sanoi toisilleen, että hiljaa, se piirtää!'],
      ['vilja', 'Mä en räpäyttänyt silmiä kertaakaan. Paitsi kun mulla oli leipä.'],
      ['', 'Takarivissä seisoo Riina Varis. Hänellä on kello kädessä, mutta hän katsoo seinää.'],
    ],
    lose: [['aaro', 'Yleisö alkoi katsoa puhelimiaan. Isompaa, kirkkaampaa ja reunat mukaan!']],
    requires: { missions: ['rm-5-3'] },
    skills: { sommittelu: 2 },
    params: { wall: 'container', seed: 8509, round: 'valiera', minScore: 7.2, writers: ['kuura', 'hiisi', 'virta'], theme: 'Iso, kirkas kuva, jonka synty näkyy eturiviin asti: tagisi tai sana KÄSIN.' },
    constraints: { timeMin: 24, minColors: 4 },
    estimateCans: [4, 7], consumes: { hanskat: 1 },
    reward: { money: 160, rep: 38, rel: { aaro: 1, vilja: 1 } }, penalty: { money: 40, rep: 12 },
  },
  {
    id: 'rm-5-k', chapter: 5, route: R, type: 'tilaus', title: 'Toria vastapäätä', giver: 'mirja', client: 'mirja', district: 'keskusta', spot: 'keskusta-palomuuri',
    brief: 'Palomuurin torin puoli, vuoden isoin yksittäinen tilaus. Kansio on taas auki. Kaupunki haluaa oman aaltonsa, ja tällä kertaa kuu on luvallinen.',
    intro: [
      ['mirja', 'Aihe on vapaa. Mä taistelin siitä sanasta kaksi kokousta.'],
      ['mirja', 'Varis oli jättänyt tarjouksen tästäkin. Hän veti sen pois. Kirjeessä oli yksi lause: "Tämä ei ole mun."', H],
      ['sumu', 'Mä tulin. Mulla on pahvit mukana. Ja yksi mielipide, jos sellaisia saa täällä olla.', H],
      ['varis', 'Mä toin nosturin. Se on maksettu perjantaihin. Älä kysy paljonko, mä yritän olla sanomatta.', O],
      ['raami', 'Laita siihen jotain, mikä on susta. Vaikka tahra.'],
    ],
    win: [
      ['', 'Aamulla torikauppiaat kääntävät kojunsa niin, että näkevät seinän. Kukaan ei ollut pyytänyt.'],
      ['raami', 'Hyvä kuu. ...Siis hyvä kuppi.'],
      ['mirja', 'Lautakunta kävi välillä koululla. Pertti on yhä keltainen. Ne kirjasi sen ylös ja lisäsi sulle siitä vähän.', { not: { flag: { kissanMaali: 'halpa' } } }],
      ['mirja', 'Mulla on yksi vielä isompi seinä. Niin iso, ettei siihen riitä yksi tekijä. Kenen kanssa sä maalaisit, jos saisit valita kenet tahansa?'],
    ],
    lose: [['mirja', 'Torin toiselta laidalta se on kaunis viltti. Mä haluaisin nähdä siinä aallon.'], ['raami', 'Kävele torin yli ja katso taakse. Sieltä se maalataan.']],
    requires: { missions: ['rm-5-v'], when: { any: [{ done: 'rm-5-8h' }, { done: 'rm-5-8o' }] }, why: 'Asia Riina Variksen kanssa on vielä kesken' },
    skills: { fade: 2, sommittelu: 2, valine: 2 },
    params: {
      wall: 'brick', seed: 8599, theme: 'Aalto, joka kantaa taloja torin yli. Yläkulmaan kuu, jossa on lovi. Tagisi saa olla osa kuvaa, ja tällä kertaa se on siinä.', prove: ['roller', 'brush', 'fade'],
      client: { name: 'Kivisataman kulttuuritoimi', colors: ['c126', 'c133', 'c102'], size: 'palomuurin torin puoli, noin 10 x 6 m', minScore: 6.8,
        wants: [['Kantaa torin toiselle laidalle', 'sommittelu', 6.4], ['Näyttää yhdeltä ihmiseltä, ei yritykseltä', 'omap', 6.0], 'Pohja telalla, reunat siveltimellä', 'Kuu, jossa on lovi'] },
      startToast: 'Pohja telalla, aalto purkilla, reunat siveltimellä. Muista kuu.',
    },
    constraints: { timeMin: 28, minColors: 4, maxColors: 8, useTools: ['roller', 'brush'] },
    estimateCans: [5, 8], consumes: { hanskat: 1 },
    reward: { money: 220, rep: 42, rel: { mirja: 1, raami: 1 }, flags: { torinSeina: true }, note: { id: 'rm-tori', title: 'Toria vastapäätä', text: 'Aalto on nyt torin seinässä ja kuu on luvallinen. Siinä on lovi. Kukaan muu ei tiedä, että se on kuppi, paitsi koko 3B.', npc: 'raami' } }, penalty: { money: 55, rep: 13 },
  },
].map(withBrief));
