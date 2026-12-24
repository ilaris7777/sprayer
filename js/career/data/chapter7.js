import { registerMissions } from '../missions.js';
import { registerNpc, registerSpot, SPOT_BY_ID } from '../world.js';

// Chapter 7: Epilogi, King (the whole city). The King endgame: a toy student at
// Pajakoulu (the player in Raami's role), free commissions, three title defences
// and the city's biggest mural. No end: dailies and replays keep the career going.
// The title defences need the King rank (4500 rep); the other epilogue jobs help get there.

registerNpc({ id: 'pilkku', name: 'Pilkku', role: 'Toy-oppilas', color: '#ffb86b', bio: 'Neljätoista, liikaa energiaa ja yksi kulunut mustapurkki. Haluaa olla kuin sinä.' });
registerNpc({ id: 'loimu', name: 'Loimu', role: 'Haastaja', color: '#ff6a13', writer: 'loimu', bio: 'Neonputkia ja reunavaloja. Tuli pohjoisesta haastamaan uuden kuninkaan.' });
registerNpc({ id: 'kaamo', name: 'Kaamo', role: 'Haastaja', color: '#3b4a8c', writer: 'kaamo', bio: 'Hiljainen, tarkka ja pelottavan nopea. Maalaa vain öisin.' });
if (!SPOT_BY_ID['keskusta-kellohalli']) registerSpot('keskusta', { id: 'keskusta-kellohalli', name: 'Kellohallin tiiliseinä', wall: 'yotiili', dx: -50, dy: 40, blurb: 'Vanhan kellohallin seinä lyhtyjen valossa. Maalataan iltaisin.' });
if (!SPOT_BY_ID['rata-ratapiha']) registerSpot('ratavarsi', { id: 'rata-ratapiha', name: 'Ratapihan betoniaita', wall: 'ratapiha', dx: -10, dy: -45, blurb: 'Kaupungin pisin aita radan varressa. Junat ohittavat sen kahdensadan metrin matkalta.' });

registerMissions([
  {
    id: 'c7-01', chapter: 7, type: 'exam', title: 'Toy-oppilas: ensimmäinen flare', giver: 'pilkku', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pajakoulun ovelle on ilmestynyt toy, joka kysyy sinua nimeltä. Raami istuu sivussa ja antaa sinun opettaa. Näytä mallisuoritus: kymmenen flarea.',
    intro: [['pilkku', 'Sä oot se, joka maalas vesitornin! Mä näin sen bussista. Opeta mulle kaikki.'], ['raami', 'Mä en sano mitään. Mä vaan juon kahvia ja katson, miten sä pärjäät mun hommissa.'], ['', 'Pilkku pitelee purkkia kuin se voisi räjähtää. Muistat, miltä se tuntui.']],
    win: [['pilkku', 'Toi oli niin siisti. Kaukaa leveä ja sit ihan terävä. Mä yritän!'], ['raami', 'Hyvä opettaja näyttää ensin ja selittää vasta sitten. Sä teit sen oikein päin.']],
    lose: [['pilkku', 'Eiks sen pitänyt olla terävä lopussa?'], ['raami', 'Lapset näkee kaiken. Tee se uudestaan, nyt rauhassa.']],
    params: { lesson: 't-flare', minScore: 75 },
    fee: 0, reward: { money: 40, rep: 30 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c7-02', chapter: 7, type: 'exam', title: 'Toy-oppilas: tagin perusliike', giver: 'pilkku', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pilkku haluaa oman tagin heti. Näytä ensin, miten sama kirjain vedetään kahdeksan kertaa samalla kallistuksella.',
    intro: [['pilkku', 'Mä keksin mun tagin! Siinä on salama ja kruunu ja kolme tähteä.'], ['raami', 'Sano sille se, mitä mä sanoin sulle.'], ['', 'Muistat. Yksi liike, sama kallistus, ei pysähdyksiä.']],
    win: [['pilkku', 'Ok, ehkä se salama voi odottaa. Mä harjoittelen tota ensin.'], ['raami', 'Kas. Nyt sulla on oppilas. Se on pahempaa kuin kilpailija, koska se uskoo kaiken mitä sanot.']],
    lose: [['pilkku', 'Sun kirjaimet näyttää vähän erilaisilta joka kerta.'], ['raami', 'Toy on oikeassa. Koko käsi liikkuu, ei pelkkä ranne.']],
    requires: { missions: ['c7-01'] },
    params: { lesson: 't-kirjain', minScore: 75 },
    fee: 0, reward: { money: 50, rep: 35, flags: { oppilas: true } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c7-03', chapter: 7, type: 'tilaus', title: 'Pumppaamon kaapit', giver: 'mirja', client: 'mirja', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Kulttuuritoimi ja vesilaitos tilaavat tornin juurelle sarjan maalattuja sähkökaappeja. Veden värit, kaupungin nimi tai oma tagi. Metalli on liukas, valumat näkyvät heti.',
    intro: [['mirja', 'Nyt kun torni on sun, kaikki haluaa jotain samaa tyyliä. Aloitetaan pienestä.'], ['kerttu', 'Kaapeissa on sähköt päällä. Älä maalaa tuuletusritilöitä umpeen.']],
    win: [['mirja', 'Turistit kuvaa nyt kaappeja yhtä paljon kuin tornia. En tiedä, onko se hyvä vai huono asia.'], ['kerttu', 'Ritilät on auki. Sä olet ensimmäinen, joka muisti.']],
    lose: [['mirja', 'Kauniit värit, mutta valumat. Metallipinta ei anna anteeksi.']],
    params: { wall: 'kaappi', seed: 7703, minScore: 7.0, theme: 'Veden värit: sininen ja turkoosi. Kaupungin nimi tai oma tagisi.', client: { name: 'Kivisataman vesilaitos', wants: ['Sininen ja turkoosi', 'Ei valumia metallilla', 'Siisti, rauhallinen kokonaisuus'] } },
    constraints: { timeMin: 20, requireColors: ['c126', 'c130'], maxColors: 5 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 320, rep: 70 }, penalty: { money: 80, rep: 21 },
  },
  {
    id: 'c7-04', chapter: 7, type: 'tilaus', title: 'Kellohallin yö', giver: 'kallioportti', client: 'kallioportti', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Kallioportin panimo täyttää kymmenen vuotta ja juhlii vanhassa kellohallissa. Seinä maalataan illalla lyhtyjen valossa: kulta ja musta, panimon värit.',
    intro: [['kallioportti', 'Me tilattiin ensimmäinen seinä sulta, kun sä olit vielä writer. Nyt me tilataan kuninkaalta.'], ['', 'Lyhdyt sävyttävät tiilet lämpimiksi. Värit näyttävät täällä erilaisilta kuin päivällä.']],
    win: [['kallioportti', 'Kymmenen vuoden juhlat ja kaikki puhuu seinästä eikä oluesta. Me otetaan se kohteliaisuutena.']],
    lose: [['kallioportti', 'Kulta hukkui lyhtyjen valoon. Kokeillaan uudestaan, kun sulla on parempi suunnitelma.']],
    params: { wall: 'yotiili', seed: 7704, minScore: 7.0, criteria: { vari: 6.5 }, theme: 'Panimon juhlaseinä: kulta ja musta, omalla tyylilläsi.', client: { name: 'Kallioportin panimo', wants: ['Kulta ja musta', 'Näkyy lyhtyjen valossa', 'Juhlava, ei liian tumma'] } },
    constraints: { timeMin: 25, requireColors: ['m1', 'g0'], minColors: 3 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 360, rep: 75 }, penalty: { money: 90, rep: 22 },
  },
  {
    id: 'c7-05', chapter: 7, type: 'battle', title: 'Tittelin puolustus: Loimu', giver: 'loimu', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Ensimmäinen haastaja on tullut junalla pohjoisesta. Kuningas ei valitse vastustajiaan: haaste otetaan vastaan tukimuurilla.',
    intro: [['loimu', 'Mä kuulin, että Kivisatamassa on uusi kuningas. Mä tulin katsomaan, onko se totta.'], ['halla', 'Se maalaa reunavaloja. Kaunista, mutta hidasta. Älä lähde sen tahtiin.']],
    win: [['loimu', 'Ok. Se on totta. Mä tuun takaisin ensi vuonna, paremmalla valolla.']],
    lose: [['loimu', 'Kruunu on vähän vino tänään.'], ['tahka', 'Jokainen kuningas häviää joskus. Kysymys on, tuleeko se takaisin.']],
    requires: { rank: 6 },
    params: { rival: 'loimu', limitMin: 15, mustWin: true },
    estimateCans: [3, 5],
    reward: { money: 260, rep: 80, lossRep: 10 }, penalty: { money: 50, rep: 24 },
  },
  {
    id: 'c7-06', chapter: 7, type: 'battle', title: 'Tittelin puolustus: Kaamo', giver: 'kaamo', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Kaamo ei lähetä viestejä. Tukimuurilla odottaa aamulla vain yksi sana liidulla: HUOMENNA.',
    intro: [['kaamo', 'Kaksikymmentä minuuttia.'], ['', 'Siinä kaikki, mitä Kaamo sanoo. Se ravistaa purkkia ja odottaa.'], ['raami', 'Hiljaiset on vaarallisimpia. Ne ei tuhlaa energiaa puhumiseen.']],
    win: [['kaamo', 'Hyvä.'], ['', 'Kaamo nyökkää kerran ja lähtee. Seuraavana aamuna muurissa lukee liidulla: KIITOS.']],
    lose: [['kaamo', 'Ensi kerralla.'], ['raami', 'Kukaan ei voita kaikkia. Mutta kuningas yrittää uudestaan.']],
    requires: { missions: ['c7-05'], rank: 6 },
    params: { rival: 'kaamo', limitMin: 20, mustWin: true },
    estimateCans: [3, 6],
    reward: { money: 300, rep: 90, lossRep: 10 }, penalty: { money: 55, rep: 27 },
  },
  {
    id: 'c7-07', chapter: 7, type: 'battle', title: 'Tähkän revanssi', giver: 'tahka', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Tähkä on harjoitellut. Hän pyytää revanssia samoilla säännöillä kuin kuninkaan haasteessa: kolmekymmentä minuuttia, koko mäki katsomassa.',
    intro: [['tahka', 'Mä en tullut ottamaan kruunua takaisin. Mä tulin katsomaan, olitko sä onnekas.'], ['halla', 'Se aloittaa nyt oikeasta yläkulmasta. Se on lukenut mun muistiinpanot.'], ['pilkku', 'Mä toin eväät! Ja kyltin. Siinä lukee sun tagi.']],
    win: [['tahka', 'Et ollut onnekas.'], ['tahka', 'Mä luulin, että tämä sattuisi enemmän. Se tuntuu vähän niin kuin olis itse opettanut sut.'], ['raami', 'Kaikki me opetettiin. Siksi se tuntuu siltä.']],
    lose: [['tahka', 'Nyt ollaan tasoissa. Kruunu on edelleen sun, mutta mä olen täällä.']],
    requires: { missions: ['c7-06'], rank: 6 },
    params: { rival: 'tahka', limitMin: 30, mustWin: true },
    estimateCans: [5, 8],
    reward: { money: 320, rep: 100, lossRep: 15 }, penalty: { money: 60, rep: 30 },
  },
  {
    id: 'c7-08', chapter: 7, type: 'tilaus', title: 'Kaupungin pisin seinä', giver: 'mirja', client: 'mirja', district: 'ratavarsi', spot: 'rata-ratapiha',
    brief: 'Kivisataman suurin muraali: ratapihan koko betoniaita, jonka jokainen junamatkustaja näkee. Kaupungin sininen ja keltainen, telapohja, siveltimellä viimeistellyt kirjaimet ja tikkaat aidan yläreunaan.',
    intro: [
      ['mirja', 'Kaupunginvaltuusto hyväksyi tämän yksimielisesti. Ensimmäistä kertaa historiassa.'],
      ['mirja', 'Seinä on sun. Mitä sä maalaat, se kertoo Kivisatamasta seuraavat kymmenen vuotta.'],
      ['raami', 'Muistatko, kun sä laskit Haaralassa, riittääkö yksi mustapurkki? Laske nyt sama juttu, mutta isommilla numeroilla.'],
      ['pilkku', 'Saanko mä pitää tikkaita?'],
    ],
    win: [
      ['', 'Iltajuna hidastaa aidan kohdalla. Matkustajat nousevat ikkunoihin.'],
      ['mirja', 'Tästä tulee kaupungin uusi postikortti.'],
      ['halla', 'Kylmä Sivu maalaa ensi viikolla tunnelin. Tuu katsomaan. Tai tuu maalaamaan.'],
      ['tahka', 'Mä maalasin tornia kolme kertaa ja luulin, että se oli kaikki mitä voi saavuttaa. Tää on enemmän.'],
      ['raami', 'Ei tähän lopu mitään. Maanantaina Pajakoulussa on kolme uutta toyta. Kahvi on keitetty.'],
    ],
    lose: [['mirja', 'Hyvä alku, mutta tämä seinä näkyy junasta kahdensadan metrin matkalta. Sen pitää kantaa kauas.'], ['raami', 'Iso seinä syö maalia ja kärsivällisyyttä. Pohja ensin, kirjaimet vasta kun pohja on kuiva.']],
    requires: { missions: ['c7-07', 'c7-03', 'c7-04'], rank: 6, tools: ['tela', 'sivellin', 'tikkaat'] },
    params: { wall: 'ratapiha', seed: 7708, minScore: 7.5, criteria: { sommittelu: 7.0, vari: 6.5 }, theme: 'Kivisataman muraali: telapohja, siveltimellä viimeistellyt kirjaimet ja kaupungin värit.', client: { name: 'Kivisataman kaupunki', wants: ['Kaupungin sininen ja keltainen', 'Telapohja ja siveltimellä viimeistellyt kirjaimet', 'Näkyy junasta kauas'] }, startToast: 'Kaupungin pisin seinä. Pohja telalla, kirjaimet sprayllä ja siveltimellä. Aikaa 40 minuuttia.' },
    constraints: { timeMin: 40, requireColors: ['c126', 'c102'], minColors: 5 },
    estimateCans: [8, 12], consumes: { hanskat: 1 },
    reward: { money: 420, rep: 120, items: [{ cap: 'saato', n: 1 }], flags: { kaupunginMuraali: true } }, penalty: { money: 105, rep: 36 },
  },
]);
