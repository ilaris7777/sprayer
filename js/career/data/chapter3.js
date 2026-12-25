import { registerMissions } from '../missions.js';
import { registerSpot, registerNpc, SPOT_BY_ID, CREWS } from '../world.js';

// Chapter 3: Crew (Satamalaituri). 16 story missions + 2 optional style-school exams.
// Format: see chapter1.js and js/career/missions.js. Line format [npcId, 'text'], '' = narrator.
// Arc: Jonna's Satama Jam is once a month and every crew paints a container. Yövuoro,
// Sävykartta and Betonikukat each test the player, Halla offers a place under Kylmä Sivu's
// name (no own name), the player says no, an invite comes, Satama Cup, a rematch with Halla
// at the clock hall, and the finale is the main container of Satama Jam: top two or nothing.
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
    intro: [['jonna', 'Tervetuloa satamaan. Täällä maalataan kontteihin, ja kontit lähtee joskus merelle. Sun nimi voi päätyä toiselle puolelle merta.'], ['jonna', 'Kolmen parhaan joukkoon ja saat ensi kuussa uuden ruudun.'], ['kajo', 'Katsotaan, mitä Ratavarresta tuli.']],
    win: [['jonna', 'Ensi kuussa uudestaan. Mä merkitsin sun nimen listaan kynällä, en lyijykynällä.'], ['kajo', 'Ei huono. Me pidetään silmällä.']],
    lose: [['jonna', 'Satama on kova paikka ensimmäisellä kerralla. Tule ensi kuussa.']],
    params: { wall: 'container', seed: 1301, writers: ['utu', 'kiisu', 'sirkka'], limitMin: 10, theme: '', place: 3, level: 'rento' },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 110, rep: 60, lossRep: 8 }, penalty: { money: 25, rep: 18 },
  },
  {
    id: 'c3-02', chapter: 3, type: 'exam', title: 'Tentti: dubit', giver: 'raami', district: 'satama', spot: 'satama-halli',
    brief: 'Jamissa ei ehdi tehdä kaikkea. Dub on nopea, hopeinen ja tiivis. Raami tuli satamaan asti vetämään tentin.',
    intro: [['raami', 'Mä tulin bussilla tänne asti. Se kertoo, kuinka tärkeä tämä on.'], ['raami', 'Dub on jamin pelastus. Kun aika loppuu, dub on silti valmis.']],
    win: [['raami', 'Nopea ja hopea. Nyt sä et jää jamissa kesken.']],
    lose: [['raami', 'Liian monta vetoa. Dub tehdään vähillä ja varmoilla.']],
    params: { lesson: 'p3-dub', minScore: 70 },
    fee: 10, reward: { money: 30, rep: 25 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c3-03', chapter: 3, type: 'jury', title: 'Yövuoron koekontti', giver: 'kajo', district: 'satama', spot: 'satama-kontti',
    brief: 'Yövuoro antaa tyhjän kontin kyljen ja katsoo, miten maalaat ilman jamin hälinää. Kaksi väriä fillissä ja kunnon outline.',
    intro: [['kajo', 'Me ei kutsuta ketään jamin perusteella. Jamissa kaikki on hyviä viisi minuuttia.'], ['kajo', 'Tässä on kylki ja koko ilta. Näytä, mitä teet kun kukaan ei kiirehdi.'], ['raami', 'Aallotettu pelti varjostaa. Käytä sitä, älä taistele sitä vastaan.']],
    win: [['kajo', 'Hyvä. Sä et kiirehtinyt, vaikka olisit voinut. Me muistetaan tämä.']],
    lose: [['kajo', 'Liian hätäinen. Yövuoro maalaa hitaasti ja kerralla oikein.']],
    params: { wall: 'container', seed: 1303, minScore: 5.5, criteria: { tekniikka: 5.0 }, theme: 'Kaksivärinen piece kontin kylkeen. Hyödynnä aaltopellin varjot.' },
    constraints: { timeMin: 16, minColors: 3, maxColors: 4 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 100, rep: 55 }, penalty: { money: 25, rep: 16 },
  },
  {
    id: 'c3-04', chapter: 3, type: 'battle', title: 'Vorna ja varastohalli', giver: 'vorna', district: 'satama', spot: 'satama-halli',
    brief: 'Vorna on maalannut varastohallin päätyyn joka kesä kymmenen vuotta. Hän ei tykkää uusista. Kymmenen minuuttia rapatulla päädyllä.',
    intro: [['vorna', 'Mä olen nähnyt sata sun kaltaista. Kahdeksankymmentä lopetti ensimmäisenä talvena.'], ['vorna', 'Blokit suoraan, kulmat terävinä. Jos sun viiva heiluu, mä näen sen.'], ['raami', 'Vorna on viivoitin. Sä et voita sitä suoruudessa. Voita värillä.']],
    win: [['vorna', 'Hm. Sä olet niistä kahdestakymmenestä. Ehkä.'], ['tilda', 'Tuo värivalinta. Kuka sulle opetti tuon?']],
    lose: [['vorna', 'Kahdeksankymmentä yksi. Tule talven jälkeen.']],
    requires: { missions: ['c3-02'] },
    params: { rival: 'vorna', limitMin: 10, mustWin: true, wall: 'render', seed: 1304 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 120, rep: 65, lossRep: 8 }, penalty: { money: 18, rep: 20 },
  },
  {
    id: 'c3-05', chapter: 3, type: 'valinta', title: 'Hallan tarjous', giver: 'halla', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Halla odottaa kellohallin lampun alla. Hänellä on tarjous, eikä hän ole koskaan ennen tarjonnut mitään kenellekään.',
    params: {
      goal: 'Kuuntele, mitä Halla haluaa',
      ask: 'Mitä vastaat Hallalle?',
      scene: [
        ['', 'Kellohallin lamppu surisee. Halla nojaa tiiliseinään, ja sen takana on Kylmä Sivun vanha piece, puoliksi noessa.'],
        ['halla', 'Kylmä Sivu ei kutsu ketään. Se on sääntö. Mutta mä voin antaa sulle paikan meidän kontissa Satama Jamissa.'],
        ['halla', 'Yksi ehto. Sä maalaat KSV, et omaa nimeä. Ei kukaan tiedä, että se oli sä. Paitsi me.'],
        ['raami', 'Älä vastaa heti. Tai vastaa. Sä tiedät jo vastauksen.'],
        ['', 'Mietit Haaralan seinää, jossa sun nimi on. Mietit tunnelin pitkää seinää.'],
      ],
      options: [
        { id: 'ei', name: 'En. Mun nimi tai ei mitään', short: 'EI', color: '#ff2d95', body: ['Sun nimi on tehty Haaralassa. Se ei ole vaihdettavissa.'],
          set: { flags: { hallaTarjous: 'ei' }, lean: { crew: 1 }, rel: { halla: 1 } }, line: 'Kieltäydyit. Halla kunnioittaa sitä, mutta kilpailu on nyt henkilökohtaista.',
          after: [['halla', '...Niin arvelinkin. Hyvä. Jos olisit sanonut kyllä, mä olisin pettynyt.'], ['halla', 'Satama Cupissa nähdään. Ja kellohallilla, kun olet valmis.']] },
        { id: 'kylla', name: 'Maalaan KSV', short: 'KSV', color: '#7fd1ff', body: ['Yksi seinä ilman nimeä. Vain kirjaimet ja se, miten ne on tehty.'],
          set: { flags: { hallaTarjous: 'kylla', nimeton: true }, lean: { puhdas: 2 }, rel: { halla: 2, kiisu: -1 } }, line: 'Maalaat jamissa Kylmän Sivun nimellä. Kukaan ei tiedä.',
          after: [['halla', 'Mä en odottanut tuota.'], ['halla', 'Sä et saa siitä mitään. Se on koko idea.'], ['', 'Viikkoa myöhemmin Kiisu katsoo KSV:n konttia vähän liian pitkään ja sitten sua.']] },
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
    intro: [['kajo', 'Yövuoro maalaa jamit ja festarit. Me tunnetaan järjestäjät.'], ['tilda', 'Sävykartalla on parhaat värit ja parempi hinta kaupassa.'], ['ruusu', 'Betonikukat tekee tilaustöitä. Meidän nimi tuo maksavia asiakkaita.']],
    win: [['jonna', 'No niin. Nyt sulla on porukka. Kontissa on aina tilaa crewille.']],
    lose: [['jonna', 'Ei kiirettä. Kutsut ei vanhene viikossa.']],
    requires: { missions: ['c3-05'], rank: 2 },
    params: { crews: ['yovuoro', 'savykartta', 'betonikukat'] },
    reward: { money: 0, rep: 20 },
  },
  {
    id: 'c3-07', chapter: 3, type: 'exam', title: 'Tentti: 3D-pudotus', giver: 'raami', district: 'satama', spot: 'satama-halli',
    brief: 'Kontin kyljessä kirjaimet tarvitsee syvyyttä, muuten ne hukkuu aaltopeltiin. Pudotusvarjo yhteen suuntaan, tasainen ja terävä.',
    intro: [['raami', 'Valo tulee aina samasta suunnasta. Päätä se ennen ensimmäistä vetoa.']],
    win: [['raami', 'Kirjaimet nousee seinästä. Nyt kontti näyttää sun nimen myös sivusta.']],
    lose: [['raami', 'Varjot menee eri suuntiin. Yksi valo, yksi suunta.']],
    requires: { missions: ['c3-02'] },
    params: { lesson: 'p3-3d-pudotus', minScore: 70 },
    fee: 12, reward: { money: 35, rep: 28 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c3-08', chapter: 3, type: 'jury', title: 'Sävykartan värikoe', giver: 'tilda', district: 'satama', spot: 'satama-kontti',
    brief: 'Tilda haluaa nähdä, osaatko valita värit. Kontin kylki, vähintään neljä sävyä ja 3D-varjo. Väri on tämän työn tärkein kriteeri.',
    intro: [['tilda', 'Kuka tahansa osaa ostaa kymmenen purkkia. Harva osaa valita neljä, jotka sopii yhteen.'], ['tilda', 'Mä katson pelkkää väriä. Kirjaimet saa olla vaikka kuplat.'], ['raami', 'Neljä sävyä maksaa. Laske, montako purkkia oikeasti tarvitset.']],
    win: [['tilda', 'Tuo sävy tuon vieressä. Mä varastan sen. Se on kohteliaisuus.']],
    lose: [['tilda', 'Värit riitelee. Kokeile lähisävyjä ja yhtä kontrastia.']],
    requires: { missions: ['c3-07'] },
    params: { wall: 'container', seed: 1308, minScore: 6.0, criteria: { vari: 5.8 }, theme: 'Piece 3D-pudotusvarjolla. Värit sointuen, yksi kontrasti.' },
    constraints: { timeMin: 18, minColors: 4, maxColors: 6 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 130, rep: 65 }, penalty: { money: 32, rep: 20 },
  },
  {
    id: 'c3-09', chapter: 3, type: 'battle', title: 'Kiisun paluu', giver: 'kiisu', district: 'satama', spot: 'satama-kaappi',
    brief: 'Kiisu lupasi tulla takaisin ja tuli. Laiturin sähkökaappi, kahdeksan minuuttia, ja tällä kertaa hänellä on uudet capit.',
    intro: [['kiisu', 'Mä treenasin koko kuukauden. Pelkkää kalligrafiaa, kahdeksan tuntia päivässä.'], ['kiisu', 'Ratavarsi oli vahinko. Tämä ei ole.'], ['raami', 'Kaapin pelti on liukas ja valuu helposti. Pidä vedot kevyinä.']],
    win: [['kiisu', 'Kaksi kertaa. Okei. Mä alan uskoa.'], ['kiisu', 'Tarvitsetko kaveria Satama Cupiin? Mä tunnen tuomarit. En siis huijaa, tunnen vaan.']],
    lose: [['kiisu', 'Yks yks. Nyt tää on kiinnostavaa.']],
    requires: { missions: ['c3-07'] },
    params: { rival: 'kiisu', limitMin: 8, mustWin: true, wall: 'kaappi', seed: 1309 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 110, rep: 55, lossRep: 6, items: [{ cap: 'calli', n: 1 }] }, penalty: { money: 18, rep: 16 },
  },
  {
    id: 'c3-10', chapter: 3, type: 'jam', title: 'Satama Jam 2: yöjam kellohallilla', giver: 'jonna', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Toinen Satama Jam on yöllä kellohallin tiiliseinällä. Yksi katulamppu, viisi writeriä ja kaksitoista minuuttia. Kahden parhaan joukkoon.',
    intro: [['jonna', 'Yöjam on Satama Jamin vanhin perinne. Valo on huono, joten värit pitää valita lampun alla.'], ['halla', 'Mä maalaan tänään. Mun slotti on sun vieressä.'], ['raami', 'Lampun alla kaikki näyttää lämpimältä. Kauempana siniseltä. Mieti värit sen mukaan.']],
    win: [['jonna', 'Kakkonen yöjamissa! Kellohallin vanha väki puhuu tästä vielä jouluna.'], ['halla', 'Sä et katsonut mun slottiin kertaakaan. Hyvä.']],
    lose: [['jonna', 'Yö on vaikea. Ensi kuussa taas päivällä.'], ['halla', 'Valo petti sut. Tai sä petit itsesi.']],
    requires: { missions: ['c3-08'] },
    params: { wall: 'yotiili', seed: 1310, writers: ['halla', 'kiisu', 'utu', 'kuura'], limitMin: 12, theme: 'YÖ', place: 2, level: 'kova' },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 150, rep: 80, lossRep: 10 }, penalty: { money: 35, rep: 24 },
  },
  {
    id: 'c3-11', chapter: 3, type: 'keikka', title: 'Jamikamojen kantaja', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Jonna tarvitsee apua ennen jamia: tikkaat, pressut, valot ja termarit paikalleen. Ei maalia, mutta palkka ja hyvä paikka nähdä, kuka tulee.',
    requires: { missions: ['c3-02'] }, repeat: true, cooldown: 2,
    params: {
      goal: 'Rakenna jamipaikka Jonnan kanssa',
      scene: [
        ['', 'Kannat pressuja konttien väliin ja vedät jatkojohdon nosturin juurelta. Meri haisee suolalta ja dieseliltä.'],
        ['jonna', 'Jamin tärkein ihminen on se, joka muistaa jatkojohdon. Tänään se olit sinä.'],
        ['', 'Ruusu Betonikukista kulkee ohi ja laskee ääneen pressujen määrää. Hän nyökkää sinulle.'],
        ['jonna', 'Tässä palkka. Ja kahvi. Kahvi on ilmainen.'],
      ],
      after: 'Jamipaikka on valmis.',
    },
    reward: { money: 14, rep: 1 },
  },
  {
    id: 'c3-12', chapter: 3, type: 'exam', title: 'Tentti: cutback', giver: 'raami', district: 'satama', spot: 'satama-halli',
    brief: 'Kun fill menee yli, cutback siivoaa. Pohjaväri leikkaa kirjaimen terävämmäksi kuin outline koskaan. Satama Cupissa ei ole aikaa uudelle yritykselle.',
    intro: [['raami', 'Cutback on writerin pyyhekumi. Mutta se on myös tyyli.'], ['raami', 'Satama Cupin tuomarit katsoo reunoja. Tee reunoista veitsenteräviä.']],
    win: [['raami', 'Terävä. Nyt Cupissa sun reunat on parempia kuin puolella kentästä.']],
    lose: [['raami', 'Cutback osui kirjaimeen. Kauempaa ja kevyesti.']],
    requires: { missions: ['c3-07'] },
    params: { lesson: 'p2-cutback', minScore: 72 },
    fee: 10, reward: { money: 32, rep: 26 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c3-13', chapter: 3, type: 'turnaus', title: 'Satama Cup', giver: 'jonna', district: 'satama', spot: 'satama-halli',
    brief: 'Kahdeksan writeriä, pudotuspelit ja joka kierroksella eri seinä. Satama Cupin finaali maalataan varastohallin edessä koko sataman nähden. Pääse finaaliin.',
    intro: [['jonna', 'Satama Cup! Kahdeksan writeriä, kolme kierrosta, jokainen kierros lyhyempi kuin edellinen.'], ['kiisu', 'Mä en ole tänään vastassa. Mä olen yleisössä ja huudan sun nimeä. Väärin, varmaan.'], ['raami', 'Jokainen kierros on eri seinä. Lue pinta ennen ensimmäistä vetoa.']],
    win: [['jonna', 'Finaalissa! Sun nimi on Cupin taululla, ja taulu on ruuvattu seinään.'], ['halla', 'Finaali. Hyvä. Nyt sä olet niiden listalla, joita mä katson.']],
    lose: [['jonna', 'Cup on julma. Ensi vuonna, tai uusinnassa.'], ['raami', 'Pudotuspeleissä yksi huono päivä riittää. Opi siitä ja mene uudestaan.']],
    requires: { missions: ['c3-10', 'c3-12'] },
    params: { round: 2, maxRank: 2, walls: ['container', 'render', 'kaappi'], limits: [8, 7, 6] },
    estimateCans: [3, 5], consumes: { hanskat: 2 },
    reward: { money: 200, rep: 100, lossRep: 12, items: [{ can: 'n2', n: 1 }] }, penalty: { money: 40, rep: 30 },
  },
  {
    id: 'c3-14', chapter: 3, type: 'jury', title: 'Kontti merelle', giver: 'ruusu', district: 'satama', spot: 'satama-kontti',
    brief: 'Satamayhtiö lähettää maalatun kontin rahtilaivalla kiertämään maailman satamia. Betonikukat suositteli sinua. Isoin kontti, kunnon piece ja kaupungin nimi mukaan.',
    intro: [['ruusu', 'Tämä kontti näkee enemmän satamia kuin me kaikki yhteensä. Sen kyljessä on sun käsiala.'], ['ruusu', 'Mä laskin, että tähän menee neljä purkkia. Jos sä käytät kuusi, sä teit jotain väärin. Tai jotain hienoa.'], ['raami', 'Tuo on isoin pinta, jonka olet maalannut. Aloita ylhäältä ja pidä tauko puolivälissä.']],
    win: [['ruusu', 'Laiva lähtee torstaina. Sun nimi lähtee sen mukana.'], ['', 'Viikkoa myöhemmin Jonna näyttää puhelimesta kuvan: kontti on jossain kaukaisessa satamassa, ja joku on ottanut siitä kuvan.']],
    lose: [['ruusu', 'Tämä ei lähde laivaan. Maalataan päälle ja yritetään uudestaan.']],
    requires: { missions: ['c3-08', 'c3-09'] },
    params: { wall: 'container', seed: 1314, minScore: 6.5, criteria: { muoto: 6.0, pinta: 5.5 }, theme: 'Iso piece ja sana KIVISATAMA tai oma nimesi. 3D ja cutback-reunat.' },
    constraints: { timeMin: 22, minColors: 4, maxColors: 6 },
    estimateCans: [4, 5], consumes: G,
    reward: { money: 160, rep: 80, items: [{ can: 'g7', line: 'gloss', n: 2 }] }, penalty: { money: 40, rep: 24 },
  },
  {
    id: 'c3-15', chapter: 3, type: 'battle', title: 'Kellohallin yö', giver: 'halla', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Halla sanoi, että kellohallilla kun olet valmis. Nyt olet. Kaksitoista minuuttia yhden lampun alla, ja tällä kertaa pitää voittaa.',
    intro: [['halla', 'Ratavarressa riitti, että kestit. Täällä ei riitä.'], ['halla', 'Jos voitat, mä kerron sulle joskus jotain Tähkästä. Jotain, mitä kukaan muu ei tiedä.'], ['raami', 'Halla tekee fadet kuin unessa. Älä kilpaile fadeilla. Tee se, missä sä olet parempi.']],
    win: [['halla', '...Okei.'], ['halla', 'Mä lupasin. Kun on Tähkän aika, mä kerron mitä tiedän. Ei ennen.']],
    lose: [['halla', 'Ei vielä. Mä odotan. Mä olen hyvä odottamaan.']],
    requires: { missions: ['c3-10'] },
    params: { rival: 'halla', limitMin: 12, mustWin: true, wall: 'yotiili', seed: 1315 },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 170, rep: 100, lossRep: 15, flags: { tahkanSalaisuus: true } }, penalty: { money: 25, rep: 30 },
  },
  {
    id: 'c3-finale', chapter: 3, type: 'jam', title: 'Satama Jam 3: pääkontti', giver: 'jonna', district: 'satama', spot: 'satama-kontti', finale: true,
    brief: 'Satama Jamin pääkontti on se, jonka kaikki kuvaa. Viisi writeriä, viisitoista minuuttia ja koko laituri katsomassa. Kahden parhaan joukkoon, muuten pääkontti menee seuraavalle.',
    intro: [['jonna', 'Pääkontti. Tämä on se, jonka takia ihmiset tulee satamaan. Mä en ole koskaan antanut sitä kenellekään näin nopeasti.'], ['halla', 'Mä olen viereisessä slotissa. Tietysti.'], ['raami', 'Kaikki mitä opit tässä luvussa. Dub kun aika loppuu, 3D, cutback. Laske purkit, ja tänään ostat yhden ylimääräisen.']],
    win: [['jonna', 'Kahden parhaan joukossa pääkontissa! Tehdaskorttelin studioilta soitettiin jo. Ne haluaa puhua sun kanssa tilaustöistä.'], ['halla', 'Mä en katsonut tulostaulua. Valehtelen. Katsoin kolme kertaa.']],
    lose: [['jonna', 'Ei tällä kertaa. Mutta jamit jatkuu, ja pääkontti odottaa.'], ['halla', 'Ensi kuussa. Mä en lähde mihinkään.']],
    requires: { missions: ['c3-14', 'c3-15'], rank: 2 },
    params: { wall: 'container', seed: 1316, writers: ['halla', 'vorna', 'kiisu', 'taiga'], limitMin: 15, theme: '', place: 2, level: 'kova' },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 250, rep: 130, lossRep: 15, items: [{ can: 'n0', n: 1 }, { cap: 'superfat', n: 2 }], flags: { satamaPaakontti: true } }, penalty: { money: 60, rep: 40 },
  },

  // optional style-school exams (lesson packs)
  {
    id: 'c3-x1', chapter: 3, type: 'exam', title: 'Tyylikoulu: vesiheijastus', giver: 'jonna', district: 'satama', spot: 'satama-halli', optional: true,
    brief: 'Varastohallin pääty heijastuu laiturin vedestä. Jonna haluaa jamin julisteeseen nimen ja sen peilikuvan aaltoina.',
    intro: [['jonna', 'Joka jamin juliste on maalattu. Tänä kuussa se olet sinä.'], ['raami', 'Heijastus on himmeämpi ja sinisempi. Ja se rikkoutuu aalloiksi.']],
    win: [['jonna', 'Juliste on painossa. Sun nimi on joka bussipysäkillä.']],
    lose: [['raami', 'Peilikuva on liian terävä. Vesi ei ole peili, se on vettä.']],
    requires: { missions: ['c3-03'] },
    params: { lesson: 's-heijastus', minScore: 68 },
    fee: 8, reward: { money: 28, rep: 20 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c3-x2', chapter: 3, type: 'exam', title: 'Tyylikoulu: kuutio-3D', giver: 'vorna', district: 'satama', spot: 'satama-halli', optional: true,
    brief: 'Vorna myöntää, että sinusta voi tulla jotain. Hän näyttää oman tekniikkansa: nimi isoon kuutioon, kirjain per lohko.',
    intro: [['vorna', 'Mä näytän tämän kerran. Jos et opi, mä en näytä toista kertaa.']],
    win: [['vorna', 'Suora. Melkein yhtä suora kuin mun.']],
    lose: [['vorna', 'Lohkot vinossa. Kuutio ei ole pehmeä.']],
    requires: { missions: ['c3-04', 'c3-07'] },
    params: { lesson: 's-kuutio', minScore: 66 },
    fee: 10, reward: { money: 30, rep: 22 }, penalty: { money: 0, rep: 0 },
  },
]);
