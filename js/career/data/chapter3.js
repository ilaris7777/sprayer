import { registerMissions } from '../missions.js';
import { registerSpot, registerNpc, SPOT_BY_ID, CREWS } from '../world.js';
import '../lastresult.js'; // conditions { last }, { fails }, { firstTry }

// Chapter 3: Crew (Satamalaituri). 16 story missions + 2 optional style-school exams.
// Format: see chapter1.js and js/career/missions.js. Line format [npcId, 'text', when?], '' = narrator.
// Arc: Jonna's Satama Jam is once a month and every crew paints a container. Yövuoro,
// Sävykartta and Betonikukat each test the player, Halla offers a place under Kylmä Sivu's
// name (c3-05, a real choice), an invite comes, Satama Cup, a rematch with Halla
// at the clock hall, and the finale is the main container of Satama Jam: top two or nothing.
// The answer to Halla comes back in c3-06, 09, 10, 15 and in the finale, the crew speaks from c3-08 on.
// The golden beanie of c1-13 sits on the jury of Satama Cup (c3-13) and walks away once more after the finale.
//
// Builder type params used here (handlers come from builders C and D):
//   jam:     { wall, seed, writers: [writer ids], limitMin, theme, place, level }  ok = place <= params.place
//   turnaus: { round, maxRank, walls, limits }  round as tournament.js counts reached rounds:
//            1 = välierä, 2 = finaali, 3 = voitto. ok = reached >= params.round
//   kutsu:   { crews: [crew ids] }  the player picks one (career.d.crew)

// new surfaces in the harbour (the wall pack added yotiili and kaappi)
if (!SPOT_BY_ID['satama-kellohalli']) registerSpot('satama', { id: 'satama-kellohalli', name: 'Kellohallin tiiliseinä', wall: 'yotiili', dx: 6, dy: -55, blurb: 'Vanhan kellohallin nokinen tiiliseinä. Yöllä sitä valaisee yksi katulamppu.' });
if (!SPOT_BY_ID['satama-kaappi']) registerSpot('satama', { id: 'satama-kaappi', name: 'Laiturin sähkökaappi', wall: 'kaappi', dx: -12, dy: 48, blurb: 'Laiturin sähkökaappi nosturin juurella. Kaikki, jotka tulee jamiin, kävelee siitä ohi.' });

// crew leaders, so the invite and the crews have faces (fictional)
registerNpc({ id: 'kajo', name: 'Kajo', role: 'Yövuoron vetäjä', color: '#7fd1ff', crew: 'yovuoro', bio: 'Maalaa vain öisin ja tuntee jokaisen jamin järjestäjän. Puhuu hiljaa, nauraa kovaa.' });
registerNpc({ id: 'tilda', name: 'Tilda', role: 'Sävykartan vetäjä', color: '#ff2d95', crew: 'savykartta', bio: 'Sekoittaa sävyjä kuin kokki. Kantaa aina mukana sataa värimallia.' });
registerNpc({ id: 'ruusu', name: 'Ruusu', role: 'Betonikukkien vetäjä', color: '#9be564', crew: 'betonikukat', bio: 'Entinen kirvesmies, nyt tilaustöiden kovin nimi. Laskee jokaisen purkin etukäteen.' });
for (const [id, leader] of [['yovuoro', 'kajo'], ['savykartta', 'tilda'], ['betonikukat', 'ruusu'], ['kylmasivu', 'halla']]) if (CREWS[id] && !CREWS[id].leader) CREWS[id].leader = leader;

const G = { hanskat: 1 };

registerMissions([
  {
    id: 'c3-01', chapter: 3, type: 'jam', title: 'Satama Jam 1: yksi ruutu', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Ensimmäinen Satama Jam. Neljä writeriä samassa kontissa, kymmenen minuuttia. Crewit seisoo laiturilla kahvikupit kädessä ja katsoo, kuka uusi on.',
    intro: [
      ['jonna', 'Tervetuloa satamaan. Täällä maalataan kontteihin, ja kontit lähtee joskus merelle. Sun nimi voi päätyä toiselle puolelle merta.'],
      ['jonna', 'Kolmen parhaan joukkoon ja saat ensi kuussa uuden ruudun.'],
      ['jonna', 'Tuossa päädyssä on yksi vanha crewin merkki. Kukaan ei muista keiden. Kukaan ei myöskään maalaa sen yli.', { meta: { ending: 'crew' } }],
      ['kajo', 'Katsotaan, mitä Ratavarresta tuli.', { not: { picked: { 'c2-v1': ['kuva', 'buffaa', 'kiisu'] } } }],
      ['kajo', 'Ratavarresta tuli siis se, joka telasi oman seinänsä itse. Sellaisesta puhutaan öisin.', { picked: { 'c2-v1': 'buffaa' } }],
      ['kajo', 'Ratavarresta tuli siis se, jonka kuva on esitteessä. Hyvä kuva. Sä tarvitset unta.', { picked: { 'c2-v1': 'kuva' } }],
      ['kiisu', 'Täällä! Mä varasin sulle kahvin! Mä join siitä vähän! Mä join sen!', { picked: { 'c2-v1': 'kiisu' } }],
    ],
    win: [
      ['jonna', 'Ensi kuussa uudestaan. Mä merkitsin sun nimen listaan kynällä, en lyijykynällä.'],
      ['kiisu', 'Se voitti meidät kaikki ja näyttää siltä kuin se pyytäisi anteeksi!', { last: { place: 1 } }],
      ['kajo', 'Ei huono. Me pidetään silmällä.'],
    ],
    lose: [
      ['jonna', 'Satama on kova paikka ensimmäisellä kerralla. Tule ensi kuussa.', { last: ['close', 'miss', 'far', 'rule'] }],
      ['jonna', 'Sä eksyit naapurin ruutuun. Merellä siitä soitetaan torvea.', { last: 'out' }],
      ['jonna', 'Sun ruutu jäi auki, ja lokki meni siihen istumaan. Se sai yhden äänen.', { last: ['quit', 'time'] }],
    ],
    params: { wall: 'container', seed: 1301, writers: ['utu', 'kiisu', 'sirkka'], limitMin: 10, theme: '', place: 3, level: 'rento' },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 110, rep: 60, lossRep: 8, rel: { jonna: 1 }, lean: { crew: 1 } }, penalty: { money: 25, rep: 18 },
  },
  {
    id: 'c3-02', chapter: 3, type: 'exam', title: 'Tentti: dubit', giver: 'raami', district: 'satama', spot: 'satama-halli',
    brief: 'Jamissa ei ehdi tehdä kaikkea. Dub on nopea, hopeinen ja tiivis. Raami tuli satamaan asti vetämään tentin.',
    intro: [
      ['raami', 'Mä tulin bussilla tänne asti. Se kertoo, kuinka tärkeä tämä on.'],
      ['jonna', 'Raami! Sä et ole käynyt täällä sitten sen tornin.'],
      ['raami', 'Bussi oli myöhässä.'],
      ['raami', 'Dub on jamin pelastus. Kun aika loppuu, dub on silti valmis.'],
    ],
    win: [['raami', 'Nopea ja hopea. Nyt sä et jää jamissa kesken.']],
    lose: [
      ['raami', 'Liian monta vetoa. Dub tehdään vähillä ja varmoilla.', { last: ['close', 'miss'] }],
      ['raami', 'Hopeaa meni, kirjaimia ei tullut. Isommat kirjaimet, puolet vähemmän vetoja.', { last: 'far' }],
      ['raami', 'Mä matkustin tänne tunnin ja sä lähdit kymmenessä minuutissa. Mä menen nyt kahville. Tule sinne.', { last: ['quit', 'time'] }],
    ],
    params: { lesson: 'p3-dub', minScore: 70 },
    fee: 10, reward: { money: 30, rep: 25 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c3-03', chapter: 3, type: 'jury', title: 'Yövuoron koekontti', giver: 'kajo', district: 'satama', spot: 'satama-kontti',
    brief: 'Yövuoro antaa tyhjän kontin kyljen ja katsoo, miten maalaat ilman jamin hälinää. Kaksi väriä fillissä ja kunnon outline.',
    intro: [
      ['kajo', 'Me ei kutsuta ketään jamin perusteella. Jamissa kaikki on hyviä viisi minuuttia.'],
      ['kajo', 'Tässä on kylki ja koko ilta. Näytä, mitä teet kun kukaan ei kiirehdi.'],
      ['kajo', 'Ja kello on jo noin paljon, ja sä olet hereillä. Tästä voi tulla jotain.', { hour: [22, 5] }],
      ['kajo', 'Me käytiin katsomassa sun tunneliseinää. Yöllä, taskulampuilla. Se kesti senkin.', { score: { 'c2-finale': 6.8 }, not: { hour: [22, 5] } }],
      ['raami', 'Aallotettu pelti varjostaa. Käytä sitä, älä taistele sitä vastaan.'],
    ],
    win: [
      ['kajo', 'Hyvä. Sä et kiirehtinyt, vaikka olisit voinut. Me muistetaan tämä.', { not: { last: { spare: 0.55 } } }],
      ['kajo', 'Sä olit nopea, mutta et hätäinen. Mä seisoin tässä hetken miettimässä, mikä niiden ero on.', { last: { spare: 0.55 } }],
    ],
    lose: [
      ['kajo', 'Liian hätäinen. Yövuoro maalaa hitaasti ja kerralla oikein.', { last: { how: ['close', 'miss', 'far'], spare: 0.3 } }],
      ['kajo', 'Aika riitti. Rauha ei. Pohja ensin, yksityiskohdat vasta kun se on kuiva.', { last: ['close', 'miss'], not: { last: { spare: 0.3 } } }],
      ['kajo', 'Me käännetään kontti yöksi toisin päin. Ei sun takia. Vähän sun takia.', { last: 'far', not: { last: { spare: 0.3 } } }],
      ['kajo', 'Kaunis. Mutta yöllä pidetään se, mitä sovitaan. Kolmesta neljään väriä ja puhdas jälki.', { last: 'rule' }],
      ['kajo', 'Termarissa oli sulle kahvia. Mä jätin sen kontin päälle. Se on siinä vielä.', { last: ['quit', 'time'] }],
    ],
    params: { wall: 'container', seed: 1303, minScore: 5.5, criteria: { tekniikka: 5.0 }, theme: 'Kaksivärinen piece kontin kylkeen. Hyödynnä aaltopellin varjot.' },
    constraints: { timeMin: 16, minColors: 3, maxColors: 4 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 100, rep: 55, rel: { kajo: 1 }, lean: { crew: 1 } }, penalty: { money: 25, rep: 16 },
  },
  {
    id: 'c3-04', chapter: 3, type: 'battle', title: 'Vorna ja varastohalli', giver: 'vorna', district: 'satama', spot: 'satama-halli',
    brief: 'Vorna on maalannut varastohallin päätyyn joka kesä kymmenen vuotta. Hän ei tykkää uusista. Kymmenen minuuttia rapatulla päädyllä.',
    intro: [
      ['vorna', 'Mä olen nähnyt sata sun kaltaista. Kahdeksankymmentä lopetti ensimmäisenä talvena.', { not: { fails: { 'c3-04': 1 } } }],
      ['vorna', 'Sä olit jo numero kahdeksankymmentäyksi. Ja siinä sä taas seisot. Mun lista menee sekaisin.', { fails: { 'c3-04': 1 } }],
      ['vorna', 'Blokit suoraan, kulmat terävinä. Jos sun viiva heiluu, mä näen sen.'],
      ['raami', 'Vorna on viivoitin. Sä et voita sitä suoruudessa. Voita värillä.'],
    ],
    win: [
      ['vorna', 'Hm. Sä olet niistä kahdestakymmenestä. Ehkä.'],
      ['tilda', 'Tuo värivalinta. Kuka sulle opetti tuon?'],
    ],
    lose: [
      ['vorna', 'Kahdeksankymmentä yksi. Tule talven jälkeen.', { last: ['miss', 'far'], not: { fails: { 'c3-04': 2 } } }],
      ['vorna', 'Kahdeksankymmentä yksi. Edelleen. Mä en laske samaa ihmistä kahdesti.', { last: ['miss', 'far'], fails: { 'c3-04': 2 } }],
      ['vorna', 'Puolikas viivan leveys. Mä mittasin. Mä mittaan aina.', { last: ['close', 'draw'] }],
      ['vorna', 'Keskellä on viiva. Mä vedin sen itse. Se on suora. Sun olisi pitänyt huomata.', { last: 'out' }],
      ['vorna', 'Sulla tuli talvi aikaisin.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-02'] },
    params: { rival: 'vorna', limitMin: 10, mustWin: true, wall: 'render', seed: 1304 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 120, rep: 65, lossRep: 8, rel: { vorna: 1 } }, penalty: { money: 18, rep: 20 },
  },
  {
    id: 'c3-05', chapter: 3, type: 'valinta', title: 'Hallan tarjous', giver: 'halla', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Halla odottaa kellohallin lampun alla. Hänellä on tarjous, eikä hän ole koskaan ennen tarjonnut mitään kenellekään.',
    params: {
      goal: 'Kuuntele, mitä Halla haluaa',
      ask: 'Mitä vastaat Hallalle?',
      scene: [
        ['', 'Kellohallin lamppu surisee. Halla nojaa tiiliseinään, ja sen takana on Kylmä Sivun vanha piece, puoliksi noessa.'],
        ['', 'Nurkassa on kaksi vanhaa nimeä vierekkäin. Niistä ei saa enää selvää. Halla seisoo niiden vasemmalla puolella.', { meta: { ending: 'kaksi' } }],
        ['halla', 'Sä telasit oman seinäsi itse. Siksi mä kysyn sulta enkä keneltäkään paremmalta.', { picked: { 'c2-v1': 'buffaa' } }],
        ['halla', 'Sun kuva on esitteessä. Mä tarjoan sulle seinän, josta kukaan ei ota kuvaa.', { picked: { 'c2-v1': 'kuva' } }],
        ['halla', 'Kiisu sanoo, että sun kanssa on hauskaa. Mun kanssa ei ole. Mulla on seinä.', { picked: { 'c2-v1': 'kiisu' } }],
        ['halla', 'Kylmä Sivu ei kutsu ketään. Se on sääntö. Mutta mä voin antaa sulle paikan meidän kontissa Satama Jamissa.'],
        ['halla', 'Yksi ehto. Sä maalaat KSV, et omaa nimeä. Ei kukaan tiedä, että se oli sä. Paitsi me.'],
        ['raami', 'Älä vastaa heti. Tai vastaa. Sä tiedät jo vastauksen.'],
        ['', 'Mietit Haaralan seinää, jossa sinun nimesi on. Mietit tunnelin pitkää seinää.'],
      ],
      options: [
        { id: 'ei', name: 'En. Mun nimi tai ei mitään', short: 'EI', color: '#ff2d95', body: ['Sun nimi on tehty Haaralassa. Se ei ole vaihdettavissa.'],
          set: { flags: { hallaTarjous: 'ei' }, lean: { crew: 1 }, rel: { halla: 1 } }, line: 'Kieltäydyit. Halla kunnioittaa sitä, mutta kilpailu on nyt henkilökohtaista.',
          after: [['halla', '...Niin arvelinkin. Hyvä. Jos olisit sanonut kyllä, mä olisin pettynyt.'], ['halla', 'Satama Cupissa nähdään. Ja kellohallilla, kun olet valmis.']] },
        { id: 'kylla', name: 'Maalaan KSV', short: 'KSV', color: '#7fd1ff', body: ['Yksi seinä ilman nimeä. Vain kirjaimet ja se, miten ne on tehty.'],
          set: { flags: { hallaTarjous: 'kylla', nimeton: true }, lean: { puhdas: 2 }, rel: { halla: 2, kiisu: -1 } }, line: 'Maalaat jamissa Kylmän Sivun nimellä. Kukaan ei tiedä.',
          after: [['halla', 'Mä en odottanut tuota.'], ['halla', 'Sä et saa siitä mitään. Se on koko idea.'], ['', 'Viikkoa myöhemmin Kiisu katsoo KSV:n konttia vähän liian pitkään ja sitten sinua.']] },
        { id: 'vierekkain', name: 'Vierekkäin, omilla nimillä', short: 'KAKSI', color: '#f5c518', when: { rel: { halla: 0 } }, why: 'Halla ei vielä kuuntelisi tätä', body: ['Sama kontti, kaksi nimeä. Kylmä Sivu ei ole koskaan tehnyt niin.'],
          set: { flags: { hallaTarjous: 'vierekkain' }, lean: { puhdas: 1, crew: 1 }, rel: { halla: 3 } }, line: 'Kontissa on kaksi nimeä vierekkäin.',
          after: [['halla', 'Omilla nimillä. Kukaan ei oo sanonut mulle noin.'], ['', 'Halla ojentaa skinny capin. Se on lämmin, se on ollut taskussa koko ajan.'], ['halla', 'Vasen puoli on mun.']] },
      ],
    },
    requires: { missions: ['c3-03', 'c3-04'] },
    reward: { money: 0, rep: 15 },
  },
  {
    id: 'c3-06', chapter: 3, type: 'kutsu', title: 'Kolme kutsua', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Sana Hallan tarjouksesta kiersi satamassa yhdessä illassa. Nyt kolme crewiä haluaa sinut. Yövuoro, Sävykartta ja Betonikukat. Jonna ei ole nähnyt tätä ennen. Valitse yksi. Valinta on pysyvä.',
    intro: [
      ['jonna', 'Sä sanoit Hallalle ei. Kahvijonossa ei muusta puhuta. Kupit loppui.', { picked: { 'c3-05': 'ei' } }],
      ['kajo', 'Yövuoro maalaa jamit ja festarit. Me tunnetaan järjestäjät.'],
      ['tilda', 'Sävykartalla on parhaat värit ja parempi hinta kaupassa.'],
      ['ruusu', 'Betonikukat tekee tilaustöitä. Meidän nimi tuo maksavia asiakkaita.'],
    ],
    variants: [
      { when: { picked: { 'c3-05': 'kylla' } },
        brief: 'Satamassa arvuutellaan, kuka maalasi Kylmän Sivun uuden kontin. Sinä et sano mitään. Samalla viikolla kolme crewiä haluaa sinut: Yövuoro, Sävykartta ja Betonikukat. Valitse yksi. Valinta on pysyvä.',
        intro: [
          ['kajo', 'Yövuoro maalaa jamit ja festarit. Me osataan myös pitää suu kiinni, jos joku joskus tarvitsee sitä.'],
          ['tilda', 'KSV:n kontissa on yksi sävy, jota Halla ei ole ikinä käyttänyt. Mä en kysy. Sävykartalla on niitä lisää ja halvemmalla.'],
          ['ruusu', 'Betonikukat tekee tilaustöitä. Meillä jokainen nimi tulee näkyviin. Mä lasken ne.'],
        ] },
      { when: { picked: { 'c3-05': 'vierekkain' } },
        brief: 'Hallan nimi ja sinun nimesi samassa kontissa. Koko satama on käynyt katsomassa sitä kahdesti. Nyt kolme crewiä haluaa sinut: Yövuoro, Sävykartta ja Betonikukat. Valitse yksi. Valinta on pysyvä.',
        intro: [
          ['kajo', 'Yövuoro maalaa jamit ja festarit. Mutta kaksi nimeä Hallan kontissa, sitä mekään ei olla saatu aikaan.'],
          ['tilda', 'Sun ja Hallan värit samassa kyljessä maistui salmiakilta ja mansikalta. Sävykartassa saisit koko laatikon.'],
          ['ruusu', 'Mä mittasin sen teidän kontin. Kumpikin nimi on yhtä leveä. Tuollainen ihminen kuuluu Betonikukkiin.'],
        ] },
    ],
    win: [
      ['jonna', 'No niin. Nyt sulla on porukka. Kontissa on aina tilaa crewille.'],
      ['kajo', 'Tervetuloa Yövuoroon. Nuku päivällä.', { crew: 'yovuoro' }],
      ['tilda', 'Tervetuloa Sävykarttaan! Sulla on lempiväri, mutta sä et ole vielä maistanut sitä.', { crew: 'savykartta' }],
      ['ruusu', 'Tervetuloa Betonikukkiin. Meitä on nyt seitsemän ja kuppeja kuusi. Mä hoidan sen huomenna.', { crew: 'betonikukat' }],
    ],
    lose: [['jonna', 'Ei kiirettä. Kutsut ei vanhene viikossa.']],
    requires: { missions: ['c3-05'], rank: 2 },
    params: { crews: ['yovuoro', 'savykartta', 'betonikukat'] },
    reward: { money: 0, rep: 20, rel: { crew: 2 } },
  },
  {
    id: 'c3-07', chapter: 3, type: 'exam', title: 'Tentti: 3D-pudotus', giver: 'raami', district: 'satama', spot: 'satama-halli',
    brief: 'Kontin kyljessä kirjaimet tarvitsee syvyyttä, muuten ne hukkuu aaltopeltiin. Pudotusvarjo yhteen suuntaan, tasainen ja terävä.',
    intro: [
      ['raami', 'Vorna mittasi sun varastohallin kirjaimet jälkikäteen. Se ei kertonut tulosta. Vornalta se on taputus.', { firstTry: 'c3-04' }],
      ['raami', 'Vorna voitti sut, ja sä menit takaisin. Siitä puhutaan täällä enemmän kuin siitä, että sä lopulta voitit.', { done: 'c3-04', fails: { 'c3-04': 1 } }],
      ['raami', 'Katso kontteja aamulla. Jokaisella on varjo, ja kaikki varjot on samaa mieltä.', { notDone: 'c3-04' }],
      ['raami', 'Valo tulee aina samasta suunnasta. Päätä se ennen ensimmäistä vetoa.'],
    ],
    win: [['raami', 'Kirjaimet nousee seinästä. Nyt kontti näyttää sun nimen myös sivusta.']],
    lose: [
      ['raami', 'Varjot menee eri suuntiin. Yksi valo, yksi suunta.', { last: ['close', 'miss'] }],
      ['raami', 'Tossa paistaa neljä aurinkoa. Meille riittää yksi, ja sekin on syksyisin myöhässä.', { last: 'far' }],
      ['raami', 'Kirjain ilman varjoa leijuu. Tuu laskemaan se alas.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-02'] },
    params: { lesson: 'p3-3d-pudotus', minScore: 70 },
    fee: 12, reward: { money: 35, rep: 28 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c3-08', chapter: 3, type: 'jury', title: 'Sävykartan värikoe', giver: 'tilda', district: 'satama', spot: 'satama-kontti',
    brief: 'Tilda haluaa nähdä, osaatko valita värit. Kontin kylki, vähintään neljä sävyä ja 3D-varjo. Väri on tämän työn tärkein kriteeri.',
    intro: [
      ['tilda', 'Kuka tahansa osaa ostaa kymmenen purkkia. Harva osaa valita neljä, jotka sopii yhteen.'],
      ['tilda', 'Sä olet jo meidän. Koe tulee silti. Omalle väelle keitetään aina tarkemmin.', { crew: 'savykartta' }],
      ['tilda', 'Sä valitsit toisen porukan. Mä murjotin yhden illan ja sekoitin siitä tosi hyvän sinisen.', { crew: ['yovuoro', 'betonikukat'] }],
      ['tilda', 'Mä katson pelkkää väriä. Kirjaimet saa olla vaikka kuplat.'],
      ['raami', 'Neljä sävyä maksaa. Laske, montako purkkia oikeasti tarvitset.'],
    ],
    win: [
      ['tilda', 'Tuo sävy tuon vieressä. Mä varastan sen. Se on kohteliaisuus.'],
      ['tilda', 'Mä annoin tälle jo nimen: {tag}. Se on siinä karviaisen ja ukkosen välissä.', { last: { min: 7.2 } }],
    ],
    lose: [
      ['tilda', 'Värit riitelee. Kokeile lähisävyjä ja yhtä kontrastia.', { last: { how: ['close', 'miss', 'rule'], weak: 'vari' } }],
      ['tilda', 'Ainekset oli hyvät. Lautanen vaan putosi. Rauhoita kirjaimet, niin värit ehtii maistua.', { last: ['close', 'miss', 'rule'], not: { last: { weak: 'vari' } } }],
      ['tilda', 'Mulla on tähän yksi sana ja se on ruskea. Mistä se tuli? Sulla ei ollut ruskeaa.', { last: 'far' }],
      ['tilda', 'Sä lähdit alkuruoan aikana!', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-07'] },
    params: { wall: 'container', seed: 1308, minScore: 6.0, criteria: { vari: 5.8 }, theme: 'Piece 3D-pudotusvarjolla. Värit sointuen, yksi kontrasti.' },
    constraints: { timeMin: 18, minColors: 4, maxColors: 6 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 130, rep: 65, rel: { tilda: 1 }, lean: { valo: 1 } }, penalty: { money: 32, rep: 20 },
  },
  {
    id: 'c3-09', chapter: 3, type: 'battle', title: 'Kiisun paluu', giver: 'kiisu', district: 'satama', spot: 'satama-kaappi',
    brief: 'Kiisu lupasi tulla takaisin ja tuli. Laiturin sähkökaappi, kahdeksan minuuttia, ja tällä kertaa hänellä on uudet capit.',
    intro: [
      ['kiisu', 'Mä treenasin koko kuukauden. Pelkkää kalligrafiaa, kahdeksan tuntia päivässä.'],
      ['kiisu', 'Ratavarsi oli vahinko. Tämä ei ole.', { not: { picked: { 'c3-05': ['ei', 'kylla', 'vierekkain'] } } }],
      ['kiisu', 'Sä sanoit Hallalle ei! Mä sanoin sille kerran ehkä, ja se katsoi mua kaksi vuotta!', { picked: { 'c3-05': 'ei' } }],
      ['kiisu', 'KSV:n uudessa kontissa on yksi kaari, jonka mä tunnen. Mä en kerro kenellekään! Mutta mä tunnen sen!', { picked: { 'c3-05': 'kylla' } }],
      ['kiisu', 'Sä ja Halla samassa kontissa! Mä otin siitä neljäkymmentä kuvaa! Se ei hymyile yhdessäkään!', { picked: { 'c3-05': 'vierekkain' } }],
      ['kiisu', 'Häviäjä tarjoaa kaakaot! Mulla on kaksi euroa, joten mun on ihan pakko voittaa!', { rel: { kiisu: 1 } }],
      ['raami', 'Kaapin pelti on liukas ja valuu helposti. Pidä vedot kevyinä.'],
    ],
    win: [
      ['kiisu', 'Kaksi kertaa. Okei. Mä alan uskoa.'],
      ['kiisu', 'Tarvitsetko kaveria Satama Cupiin? Mä tunnen tuomarit. En siis huijaa, tunnen vaan.'],
    ],
    lose: [
      ['kiisu', 'Yks yks. Nyt tää on kiinnostavaa.', { last: ['close', 'miss', 'far', 'draw'], not: { fails: { 'c3-09': 2 } } }],
      ['kiisu', 'Taas mä! Mä voisin tottua tähän! Älä anna mun tottua tähän!', { last: ['close', 'miss', 'far', 'draw'], fails: { 'c3-09': 2 } }],
      ['kiisu', 'Kaappi on kapea, mutta ei niin kapea! Mun puoli oli toi, missä mä seisoin!', { last: 'out' }],
      ['kiisu', 'Hei, mä harjoittelin kuukauden! Sun pitää hävitä kunnolla!', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-07'] },
    params: { rival: 'kiisu', limitMin: 8, mustWin: true, wall: 'kaappi', seed: 1309 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 110, rep: 55, lossRep: 6, items: [{ cap: 'calli', n: 1 }], rel: { kiisu: 1 } }, penalty: { money: 18, rep: 16 },
  },
  {
    id: 'c3-10', chapter: 3, type: 'jam', title: 'Satama Jam 2: yöjam kellohallilla', giver: 'jonna', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Toinen Satama Jam on yöllä kellohallin tiiliseinällä. Yksi katulamppu, viisi writeriä ja kaksitoista minuuttia. Kahden parhaan joukkoon.',
    intro: [
      ['jonna', 'Yöjam on Satama Jamin vanhin perinne. Valo on huono, joten värit pitää valita lampun alla.'],
      ['halla', 'Mä maalaan tänään. Mun ruutu on sun vieressä.', { not: { picked: { 'c3-05': ['ei', 'kylla', 'vierekkain'] } } }],
      ['halla', 'Sä sanoit ei. Joten nyt sä seisot vieressä ja mä maalaan.', { picked: { 'c3-05': 'ei' } }],
      ['halla', 'Tänään sä maalaat omaa nimeä. Mä haluan nähdä, onko se yhtä hyvä kuin meidän.', { picked: { 'c3-05': 'kylla' } }],
      ['halla', 'Mä otan vasemman. Tottumuksesta.', { picked: { 'c3-05': 'vierekkain' } }],
      ['kajo', 'Yö on meidän olohuone. Termari on sun takana. Älä potkaise sitä, siinä on kaikki.', { crew: 'yovuoro' }],
      ['tilda', 'Lampun alla keltainen valehtelee ja sininen nauraa sille. Jos epäilet, kysy multa.', { crew: 'savykartta' }],
      ['ruusu', 'Kaksitoista minuuttia, neljä kirjainta. Kolme minuuttia kappale. Mä lasken ääneen, jos se auttaa.', { crew: 'betonikukat' }],
      ['raami', 'Lampun alla kaikki näyttää lämpimältä. Kauempana siniseltä. Mieti värit sen mukaan.'],
    ],
    win: [
      ['jonna', 'Kakkonen yöjamissa! Kellohallin vanha väki puhuu tästä vielä jouluna.', { not: { last: { place: 1 } } }],
      ['jonna', 'Sä voitit yöjamin! Kellohallin vanha väki puhuu tästä vielä jouluna. Eikä ne puhu mistään.', { last: { place: 1 } }],
      ['halla', 'Sä et katsonut mun ruutuun kertaakaan. Hyvä.'],
      ['kiisu', 'Se sama kaari! Mä sanoin, etten sano mitään, ja nyt mä joudun menemään kauemmas huutamaan!', { picked: { 'c3-05': 'kylla' }, last: { fresh: true } }],
    ],
    lose: [
      ['jonna', 'Yö on vaikea. Ensi kuussa taas päivällä.', { last: ['miss', 'far'] }],
      ['jonna', 'Kolmas. Mä käänsin tulostaulun hetkeksi nurin, kun en halunnut nähdä sitä.', { last: 'close' }],
      ['jonna', 'Yksi lamppu, viisi ruutua, ja sä löysit naapurin. Mä laitan ensi kerralla teipin lattiaan.', { last: 'out' }],
      ['jonna', 'Sun ruutu jäi pimeään. Mä jätin lampun päälle, jos sä vielä tuut.', { last: ['quit', 'time'] }],
      ['halla', 'Valo petti sut. Tai sä petit itsesi.', { last: ['close', 'miss', 'far'] }],
    ],
    requires: { missions: ['c3-08'] },
    params: { wall: 'yotiili', seed: 1310, writers: ['halla', 'kiisu', 'utu', 'kuura'], limitMin: 12, theme: 'YÖ', place: 2, level: 'kova' },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 150, rep: 80, lossRep: 10, rel: { jonna: 1 }, lean: { valo: 1 } }, penalty: { money: 35, rep: 24 },
  },
  {
    // shifts have scenes of their own (count: kanto)
    id: 'c3-11', chapter: 3, type: 'keikka', title: 'Jamikamojen kantaja', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Jonna tarvitsee apua ennen jamia: tikkaat, pressut, valot ja termarit paikalleen. Ei maalia, mutta palkka ja hyvä paikka nähdä, kuka tulee.',
    requires: { missions: ['c3-02'] }, repeat: true, cooldown: 2,
    params: {
      goal: 'Rakenna jamipaikka Jonnan kanssa',
      scene: [
        ['', 'Tikkaat, pressut, valot, termarit. Jonnan listassa on neljätoista kohtaa, ja viides kohta on lista.'],
        ['kajo', 'Päivänvaloa. Mä kannan, mutta mä en katso.', { crew: 'yovuoro' }],
        ['tilda', 'Mä lajittelin pressut värin mukaan. Älä sano Jonnalle, se piti niitä kaikkia vihreinä.', { crew: 'savykartta' }],
        ['ruusu', 'Kaksikymmentäkaksi askelta autolta kontille. Kahdeksantoista, jos ei kierrä lokkia.', { crew: 'betonikukat' }],
        ['', 'Kiisu kantaa yhtä termaria kahdella kädellä ja kertoo koko matkan, miten painava se on.', { crew: false }],
        ['jonna', 'Sä toit jatkojohdon ennen kuin mä ehdin pyytää. Mä vedin sen kohdan yli kaksi kertaa.'],
        ['jonna', 'Tässä palkka. Ja kahvi. Kahvi on ilmainen.'],
      ],
      after: 'Jamipaikka on valmis.',
    },
    variants: [
      { when: { not: { count: { kanto: 1 } } }, scene: [
        ['', 'Kannat pressuja konttien väliin ja vedät jatkojohdon nosturin juurelta. Meri haisee suolalta ja dieseliltä.'],
        ['', 'Yksi lampuista on vanha festivaalilamppu. Sen jalassa on teippi ja teipissä nimi, josta näkyy enää viimeinen kirjain.', { any: [{ meta: { ending: 'valo' } }, { meta: { ending: 'kultainen' } }] }],
        ['jonna', 'Jamin tärkein ihminen on se, joka muistaa jatkojohdon. Tänään se olit sinä.'],
        ['', 'Ruusu Betonikukista kulkee ohi ja laskee ääneen pressujen määrää. Hän nyökkää sinulle.'],
        ['jonna', 'Tässä palkka. Ja kahvi. Kahvi on ilmainen.'],
      ] },
      { when: { not: { count: { kanto: 2 } } }, scene: [
        ['', 'Varaston perältä löytyy kaksi samanlaista ämpäriä. Kummankin kyljessä lukee maalilla: TORNI.'],
        ['jonna', 'Ne on olleet täällä kauemmin kuin mä. Raami lainasi kerran toisen ja palautti sen samana päivänä tyhjänä.'],
        ['', 'Kysyt Raamilta illalla. Raami sanoo, että bussi oli myöhässä.'],
        ['jonna', 'Tässä palkka. Ja kahvi. Kahvi on ilmainen.'],
      ] },
    ],
    reward: { money: 14, rep: 1, each: { count: { kanto: 1 } } },
  },
  {
    id: 'c3-12', chapter: 3, type: 'exam', title: 'Tentti: cutback', giver: 'raami', district: 'satama', spot: 'satama-halli',
    brief: 'Kun fill menee yli, cutback siivoaa. Pohjaväri leikkaa kirjaimen terävämmäksi kuin outline koskaan. Satama Cupissa ei ole aikaa uudelle yritykselle.',
    intro: [
      ['raami', 'Toin kahvia termarissa. Kukaan ei ole vielä ehtinyt kieltäytyä ajoissa.', { rel: { raami: 5 } }],
      ['raami', 'Cutback on writerin pyyhekumi. Mutta se on myös tyyli.'],
      ['raami', 'Satama Cupin tuomarit katsoo reunoja. Tee reunoista veitsenteräviä.'],
    ],
    win: [['raami', 'Terävä. Nyt Cupissa sun reunat on parempia kuin puolella kentästä.']],
    lose: [
      ['raami', 'Cutback osui kirjaimeen. Kauempaa ja kevyesti.', { last: ['close', 'miss'] }],
      ['raami', 'Sä leikkasit reunan ja vähän kirjainta ja vähän naapurin kirjainta. Pienempi suutin, isompi rauha.', { last: 'far' }],
      ['raami', 'Pyyhekumi jäi pöydälle ja virhe seinään. Tuu hakemaan molemmat.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-07'] },
    params: { lesson: 'p2-cutback', minScore: 72 },
    fee: 10, reward: { money: 32, rep: 26 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c3-13', chapter: 3, type: 'turnaus', title: 'Satama Cup', giver: 'jonna', district: 'satama', spot: 'satama-halli',
    brief: 'Kahdeksan writeriä, pudotuspelit ja joka kierroksella eri seinä. Satama Cupin finaali maalataan varastohallin edessä koko sataman nähden. Pääse finaaliin.',
    intro: [
      ['jonna', 'Satama Cup! Kahdeksan writeriä, kolme kierrosta, jokainen kierros lyhyempi kuin edellinen.'],
      ['', 'Tuomaripöydän keskimmäisellä tuolilla on kultainen pipo. Vähän myöhemmin sen alla istuu mies, jonka kyltissä lukee Tähkä.', { not: { fails: { 'c3-13': 1 } } }],
      ['tahka', 'Taas sä. Hyvä. Ensimmäisellä kerralla mä en ehtinyt edes juoda kahviani.', { fails: { 'c3-13': 1 } }],
      ['kiisu', 'Mä en ole tänään vastassa. Mä olen yleisössä ja huudan sun nimeä. Väärin, varmaan.'],
      ['raami', 'Jokainen kierros on eri seinä. Lue pinta ennen ensimmäistä vetoa. Tuomareita ei tarvitse lukea.'],
    ],
    win: [
      ['jonna', 'Finaalissa! Sun nimi on Cupin taululla, ja taulu on ruuvattu seinään.', { not: { last: { won: true } } }],
      ['jonna', 'Sä voitit koko Cupin! Taulu on ruuvattu seinään, ja mä vaihdoin sun kohdalle pidemmän ruuvin.', { last: { won: true } }],
      ['tahka', 'Hyvä viiva. Kuka sua opettaa?', { last: { fresh: true }, not: { meta: { endings: 1 } } }],
      ['tahka', 'Hyvä viiva. Mä luulen, että olen nähnyt sen ennenkin. Kuka sua opettaa?', { last: { fresh: true }, meta: { endings: 1 } }],
      ['', 'Vastaat. Tähkä katsoo hallin ovelle, jossa Raami äsken seisoi. Siinä ei ole enää ketään.', { last: { fresh: true } }],
      ['halla', 'Taas finaali. Hyvä. Sä olet sillä listalla, jota mä katson. Se on lyhyt lista.', { last: { fresh: false } }],
    ],
    lose: [
      ['jonna', 'Cup on julma. Ensi vuonna, tai uusinnassa.', { last: ['miss', 'far'] }],
      ['jonna', 'Yksi battle finaalista! Mä en pyyhi sun nimeä taulusta. Mä vaan siirrän sitä vähän.', { last: 'close' }],
      ['raami', 'Pudotuspeleissä yksi huono päivä riittää. Opi siitä ja mene uudestaan.', { last: ['close', 'miss'] }],
      ['raami', 'Ensimmäinen kierros on pahin. Siinä ei ehdi edes hermostua kunnolla. Uudestaan.', { last: 'far' }],
      ['jonna', 'Sun nimi on taulussa ja sun paikka tyhjä. Mä en tykkää kummastakaan. Tule takaisin.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-10', 'c3-12'] },
    params: { round: 2, maxRank: 2, walls: ['container', 'render', 'kaappi'], limits: [8, 7, 6] },
    estimateCans: [3, 5], consumes: { hanskat: 2 },
    reward: { money: 200, rep: 100, lossRep: 12, items: [{ can: 'n2', n: 1 }], rel: { tahka: 1 }, lean: { valo: 1 } }, penalty: { money: 40, rep: 30 },
  },
  {
    id: 'c3-14', chapter: 3, type: 'jury', title: 'Kontti merelle', giver: 'ruusu', district: 'satama', spot: 'satama-kontti',
    brief: 'Satamayhtiö lähettää maalatun kontin rahtilaivalla kiertämään maailman satamia. Betonikukat suositteli sinua. Isoin kontti, kunnon piece ja kaupungin nimi mukaan.',
    intro: [
      ['ruusu', 'Tämä kontti näkee enemmän satamia kuin me kaikki yhteensä. Sen kyljessä on sun käsiala.'],
      ['ruusu', 'Betonikukat suositteli sua. Eli minä. Kahdesti, eri äänellä.', { crew: 'betonikukat' }],
      ['kajo', 'Laiva lähtee yöllä. Me tullaan heiluttamaan. Me oltaisiin siellä kyllä muutenkin.', { crew: 'yovuoro' }],
      ['tilda', 'Laivassa kaikki on ruosteen ja suolan väristä. Valitse sävy, joka on sen vieressä herkullinen.', { crew: 'savykartta' }],
      ['ruusu', 'Mä laskin, että tähän menee neljä purkkia. Jos sä käytät kuusi, sä teit jotain väärin. Tai jotain hienoa.'],
      ['raami', 'Tuo on isoin pinta, jonka olet maalannut. Aloita ylhäältä ja pidä tauko puolivälissä.'],
    ],
    win: [
      ['ruusu', 'Laiva lähtee torstaina. Sun nimi lähtee sen mukana.'],
      // Ruusu counted four cans before the job: the paint that was really used decides what she says
      ['ruusu', 'Mä laskin neljä purkkia ja sä käytit vähemmän. Mä en ole koskaan laskenut väärin. Ennen tätä.', { last: { fresh: true }, not: { last: { ml: 1400 } } }],
      ['ruusu', 'Neljä purkkia, niin kuin mä laskin. Mä hymyilin äsken. Se meni jo ohi.', { last: { fresh: true, ml: 1400 }, not: { last: { ml: 2100 } } }],
      ['ruusu', 'Yli viisi purkkia. Siis joko väärin tai hienoa. Mä kävelin sen ympäri kolmesti. Se on hienoa.', { last: { fresh: true, ml: 2100 } }],
      ['', 'Viikkoa myöhemmin Jonna näyttää puhelimesta kuvan: kontti on jossain kaukaisessa satamassa, ja joku on ottanut siitä kuvan.'],
    ],
    lose: [
      ['ruusu', 'Tämä ei lähde laivaan. Maalataan päälle ja yritetään uudestaan.', { last: ['miss', 'far'] }],
      ['ruusu', 'Tästä puuttuu enää yksi naula. Etsi se. Mä pidän laivan laiturissa.', { last: 'close' }],
      ['ruusu', 'Kokonaisuus riitti, yksi mitta ei. Lue brief niin kuin piirustus. Joka luku tarkoittaa jotain.', { last: 'rule' }],
      ['ruusu', 'Puolikas kontti on kuin puolikas katto. Sen huomaa vasta sateella.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-08', 'c3-09'] },
    params: { wall: 'container', seed: 1314, minScore: 6.5, criteria: { muoto: 6.0, pinta: 5.5 }, theme: 'Iso piece ja sana KIVISATAMA tai oma nimesi. 3D ja cutback-reunat.' },
    constraints: { timeMin: 22, minColors: 4, maxColors: 6 },
    estimateCans: [4, 5], consumes: G,
    reward: { money: 160, rep: 80, items: [{ can: 'g7', line: 'gloss', n: 2 }], rel: { ruusu: 1 }, lean: { muraali: 1 } }, penalty: { money: 40, rep: 24 },
  },
  {
    id: 'c3-15', chapter: 3, type: 'battle', title: 'Kellohallin yö', giver: 'halla', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Halla sanoi, että kellohallilla kun olet valmis. Nyt olet. Kaksitoista minuuttia yhden lampun alla, ja tällä kertaa pitää voittaa.',
    intro: [
      ['halla', 'Ratavarressa riitti, että kestit. Täällä ei riitä.', { noFlag: 'hallaVoitettu', not: { fails: { 'c3-15': 1 } } }],
      ['halla', 'Ratavarressa sä voitit, vaikka ei olisi tarvinnut. Mä en ole nukkunut siitä hyvin.', { flag: 'hallaVoitettu', not: { fails: { 'c3-15': 1 } } }],
      ['halla', 'Sä tulit uudestaan. Hyvä. Lamppu on sama.', { fails: { 'c3-15': 1 } }],
      ['halla', 'Sä sanoit mulle ei. Se oli oikein. Tästä ei silti tule kohteliasta iltaa.', { picked: { 'c3-05': 'ei' } }],
      ['halla', 'Yhden seinän sä maalasit meidän nimellä. Kukaan ei ole arvannut. Tänään maalaa omalla.', { picked: { 'c3-05': 'kylla' } }],
      ['halla', 'Kontissa me oltiin vierekkäin. Tänään vastakkain. Se on melkein sama asia.', { picked: { 'c3-05': 'vierekkain' } }],
      ['halla', 'Jos voitat, mä kerron sulle joskus jotain Tähkästä. Jotain, mitä kukaan muu ei tiedä.'],
      ['raami', 'Halla tekee fadet kuin unessa. Älä kilpaile fadeilla. Tee se, missä sä olet parempi.'],
    ],
    win: [
      ['halla', '...Okei.', { firstTry: 'c3-15' }],
      ['halla', '...Okei. Sä hävisit mulle ja tulit takaisin. Sitä ei ole tehnyt vielä kukaan.', { fails: { 'c3-15': 1 } }],
      ['halla', 'Oikea puoli oli tänään parempi.', { picked: { 'c3-05': 'vierekkain' }, last: { fresh: true } }],
      ['halla', 'Mä lupasin. Kun on Tähkän aika, mä kerron mitä tiedän. Ei ennen.'],
    ],
    lose: [
      ['halla', 'Ei vielä. Mä odotan. Mä olen hyvä odottamaan.', { last: ['miss', 'draw'] }],
      ['halla', 'Noin vähästä. Mä laskin pisteet itsekin. Kahdesti.', { last: 'close' }],
      ['halla', 'Sä maalasit tämän valmiiksi päässäsi ennen kuin tulit. Se seinä oli varmasti hyvä.', { last: 'far' }],
      ['halla', 'Raja on raja. Myös pimeässä.', { last: 'out' }],
      ['halla', 'Lamppu palaa vielä. Mä en sammuta sitä.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-10'] },
    params: { rival: 'halla', limitMin: 12, mustWin: true, wall: 'yotiili', seed: 1315 },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 170, rep: 100, lossRep: 15, flags: { tahkanSalaisuus: true, hallaRespect: true }, rel: { halla: 1 }, lean: { puhdas: 1 } }, penalty: { money: 25, rep: 30 },
  },
  {
    id: 'c3-finale', chapter: 3, type: 'jam', title: 'Satama Jam 3: pääkontti', giver: 'jonna', district: 'satama', spot: 'satama-kontti', finale: true,
    brief: 'Satama Jamin pääkontti on se, jonka kaikki kuvaa. Viisi writeriä, viisitoista minuuttia ja koko laituri katsomassa. Kahden parhaan joukkoon, muuten pääkontti menee seuraavalle.',
    intro: [
      ['jonna', 'Pääkontti. Tämä on se, jonka takia ihmiset tulee satamaan. Mä en ole koskaan antanut sitä kenellekään näin nopeasti.', { not: { fails: { 'c3-finale': 1 } } }],
      ['jonna', 'Pääkontti, uudestaan. Kukaan ei kysynyt, miksi sä saat sen toisen kerran. Mulla oli vastaus valmiina.', { fails: { 'c3-finale': 1 } }],
      ['halla', 'Mä olen viereisessä ruudussa. Tietysti.', { relBelow: { halla: 3 }, not: { picked: { 'c3-05': 'vierekkain' } } }],
      ['halla', 'Mä olen viereisessä ruudussa. Tietysti. Jos sun cap tukkeutuu, sano. Siitä ei tarvitse kertoa kenellekään.', { rel: { halla: 3 }, not: { picked: { 'c3-05': 'vierekkain' } } }],
      ['halla', 'Mä olen viereisessä ruudussa. Vasemmalla. Tietysti.', { picked: { 'c3-05': 'vierekkain' } }],
      ['kajo', 'Me ollaan laiturilla. Hereillä. Päivällä. Ymmärrätkö sä, mitä tämä meille maksaa?', { crew: 'yovuoro' }],
      ['tilda', 'Mä sekoitin koko porukalle samanväriset mehut. Ne on sun lempiväriä. Sä huomaat, kun maistat.', { crew: 'savykartta' }],
      ['ruusu', 'Laiturilla on satakaksi ihmistä. Kahdeksankymmentä niistä seisoo sun ruudun edessä. Mä en sano tätä paineeksi.', { crew: 'betonikukat' }],
      ['raami', 'Kaikki, mitä opit satamassa. Dub kun aika loppuu, 3D, cutback. Laske purkit, ja tänään ostat yhden ylimääräisen.'],
    ],
    win: [
      ['jonna', 'Kahden parhaan joukossa pääkontissa! Tehdaskorttelin studioilta soitettiin jo. Ne haluaa puhua sun kanssa tilaustöistä.', { not: { last: { place: 1 } } }],
      ['jonna', 'Sä voitit pääkontin! Tehdaskorttelin studioilta soitettiin jo. Ne haluaa puhua tilaustöistä. Mä sanoin, että jonoon.', { last: { place: 1 } }],
      ['halla', 'Mä en katsonut tulostaulua. Valehtelen. Katsoin kolme kertaa.'],
      ['kajo', 'Tänään kukaan ei mene nukkumaan. Joku mies laittoi äsken kultaisen pipon taskuun ja lähti vesitornille päin. Me huomataan sellaiset.', { crew: 'yovuoro', last: { fresh: true } }],
      ['tilda', 'Mä keitin juhlakeiton sun kontin väreissä. Se maistuu kamalalta. Yksi mies kultaisessa pipossa otti silti kaksi lautasta ja lähti vesitornille päin.', { crew: 'savykartta', last: { fresh: true } }],
      ['ruusu', 'Satakaksi ihmistä taputti. Siis satayksi. Yksi laittoi kultaisen pipon taskuun ja lähti vesitornille päin.', { crew: 'betonikukat', last: { fresh: true } }],
      ['', 'Laiturin päässä joku laittaa kultaisen pipon taskuunsa ja lähtee kävelemään kohti vesitornia.', { crew: false, last: { fresh: true } }],
    ],
    lose: [
      ['jonna', 'Ei tällä kertaa. Mutta jamit jatkuu, ja pääkontti odottaa.', { last: ['miss', 'far', 'rule'] }],
      ['jonna', 'Kolmas! Kaksi mahtuu. Mä mittasin jo, voisiko pääkonttia jatkaa. Ei voi.', { last: 'close' }],
      ['jonna', 'Sä menit naapurin ruutuun ja koko laituri näki sen. Pyydä anteeksi ja tule takaisin. Tässä järjestyksessä.', { last: 'out' }],
      ['jonna', 'Sun ruutu jäi tyhjäksi ja laituri hiljaiseksi. Tule takaisin. Mä pidän paikan.', { last: ['quit', 'time'] }],
      ['halla', 'Ensi kuussa. Mä en lähde mihinkään.'],
    ],
    requires: { missions: ['c3-14', 'c3-15'], rank: 2 },
    params: { wall: 'container', seed: 1316, writers: ['halla', 'vorna', 'kiisu', 'taiga'], limitMin: 15, theme: '', place: 2, level: 'kova' },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 250, rep: 130, lossRep: 15, items: [{ can: 'n0', n: 1 }, { cap: 'superfat', n: 2 }], flags: { satamaPaakontti: true }, rel: { jonna: 1 }, lean: { crew: 1 } }, penalty: { money: 60, rep: 40 },
  },

  // optional style-school exams (lesson packs)
  {
    id: 'c3-x1', chapter: 3, type: 'exam', title: 'Tyylikoulu: vesiheijastus', giver: 'jonna', district: 'satama', spot: 'satama-halli', optional: true,
    brief: 'Varastohallin pääty heijastuu laiturin vedestä. Jonna haluaa jamin julisteeseen nimen ja sen peilikuvan aaltoina.',
    intro: [['jonna', 'Joka jamin juliste on maalattu. Tänä kuussa se olet sinä.'], ['raami', 'Heijastus on himmeämpi ja sinisempi. Ja se rikkoutuu aalloiksi.']],
    win: [['jonna', 'Juliste on painossa. Sun nimi on joka bussipysäkillä.']],
    lose: [
      ['raami', 'Peilikuva on liian terävä. Vesi ei ole peili, se on vettä.', { last: ['close', 'miss'] }],
      ['raami', 'Nyt vesi näyttää kuivemmalta kuin seinä. Himmennä sitä ja anna sen vähän heilua.', { last: 'far' }],
      ['jonna', 'Painotalo kysyi, tuleeko juliste. Mä sanoin, että se on vielä märkä. Se on melkein totta.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-03'] },
    params: { lesson: 's-heijastus', minScore: 68 },
    fee: 8, reward: { money: 28, rep: 20, lean: { valo: 1 } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c3-x2', chapter: 3, type: 'exam', title: 'Tyylikoulu: kuutio-3D', giver: 'vorna', district: 'satama', spot: 'satama-halli', optional: true,
    brief: 'Vorna myöntää, että sinusta voi tulla jotain. Hän näyttää oman tekniikkansa: nimi isoon kuutioon, kirjain per lohko.',
    intro: [
      ['vorna', 'Mä näytän tämän kerran. Jos et opi, mä en näytä toista kertaa.', { not: { fails: { 'c3-x2': 1 } } }],
      ['vorna', 'Mä näytän tämän toisen kerran. Se, mitä mä sanoin, oli kielikuva.', { fails: { 'c3-x2': 1 } }],
      ['', 'Vorna ottaa taskustaan viivaimen. Viivaimella on oma kotelo.'],
    ],
    win: [['vorna', 'Suora. Melkein yhtä suora kuin mun.']],
    lose: [
      ['vorna', 'Lohkot vinossa. Kuutio ei ole pehmeä.', { last: ['close', 'miss'] }],
      ['vorna', 'Tossa on kuusi sivua ja ne on kaikki eri talosta.', { last: 'far' }],
      ['vorna', 'Kulma jäi auki. Mä suljen sen. En sun takia. Mä en vaan pysty katsomaan sitä.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c3-04', 'c3-07'] },
    params: { lesson: 's-kuutio', minScore: 66 },
    fee: 10, reward: { money: 30, rep: 22, rel: { vorna: 1 } }, penalty: { money: 0, rep: 0 },
  },
]);
