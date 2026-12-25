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
import { registerMissions } from '../missions.js';
import { registerNpc, registerSpot, SPOT_BY_ID, NPCS } from '../world.js';

const R = 'muraali';
[
  { id: 'vilja', name: 'Vilja', role: 'Haaralan koulu, 3B', color: '#ffb84d', bio: 'Yhdeksän vuotta. Piirtää kissoille kypärät, koska kissat ajaa kovaa. Kysyy asioita, joihin aikuisilla ei ole lomaketta.' },
  { id: 'sumu', name: 'Sumu', role: 'Seinäpalvelu Variksen pilvimaalari', color: '#a9b8c6', writer: 'sumu', bio: 'On maalannut samat kaksi pilveä yhteentoista seinään. Haluaisi maalata jotain, millä on kulmia.' },
  { id: 'reino', name: 'Reino Halme', role: 'Eläkkeellä, linja 4', color: '#c9b27c', bio: 'Ajoi ratikkaa numero neljä niin kauan kuin sellainen oli. Luettelee pysäkit ääneen, kun jännittää.' },
].forEach((n) => { if (!NPCS[n.id]) registerNpc(n); });
[
  ['haarala', { id: 'haarala-koulu', name: 'Haaralan koulun piha', wall: 'blocks', dx: -55, dy: 38, blurb: 'Neljäkymmentä metriä harkkomuuria, pyöräkatos ja kaksi välituntia päivässä.' }],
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
]);
