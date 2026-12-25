import { registerMissions } from '../missions.js';
import { registerPriceMod } from '../economy.js';

// Daily events: 20 missions with daily: true in the pool 'paiva'. missions.js shows
// DAILY_PER_POOL (2) of them a day, picked by the date. They pay the full reward every
// day. 8 quick jobs (jury, 5 min, 1–2 colours), 6 day battles ('paiva': the rival grows
// with the player's rank), 4 style battles ('tyyli') and 2 shop days (a story that turns
// on a one-day discount through registerPriceMod).
// Early requires so that both picks of the day are visible from the start; an event outside
// Haarala joins the draw when its district opens (OPEN). The King's day is the endgame event (rank King).

const today = () => new Date().toISOString().slice(0, 10); // the same day key as missions.js
const D = { chapter: 1, daily: true, pool: 'paiva' };
const quick = { timeMin: 5 };
const OPEN = { ratavarsi: { show: { chapter: 2 } }, satama: { show: { chapter: 3 } }, tehdas: { show: { chapter: 4 } }, keskusta: { show: { chapter: 5 } }, vesitorni: { show: { chapter: 6 } } };

// ---------- shop days: the discount is on for the day the event was played ----------
const playedToday = (career, id) => { const ms = career?.ms?.(id); return !!(ms?.done && ms.day === today()); };
registerPriceMod((career, q) => {
  if (q.kind === 'can' && playedToday(career, 'd-kauppa-1')) return q.price * 0.8; // Purkkipiste: every can -20 %
  if (playedToday(career, 'd-kauppa-2')) {
    if (q.kind === 'cap') return q.price * 0.6; // capit -40 %
    if (q.kind === 'tool') return q.price * 0.85; // välineet -15 %
  }
  return q.price;
});

registerMissions([
  // ---------- 8 quick jobs (jury, 5 min, 1–2 colours) ----------
  {
    ...D, id: 'd-pika-1', type: 'jury', title: 'Aamutagi', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nuorisotalon seinässä on aamun tyhjä ruutu. Yksi väri, viisi minuuttia, puhdas tagi ennen kuin kerho alkaa.',
    intro: [['sanni', 'Kerho alkaa kymmenen yli. Ehdit, jos et jää miettimään.']],
    win: [['sanni', 'Lapset kysyy jo, kuka sen teki.'], ['sanni', 'Mä sanoin, että muralisti. Ne kysyi, onko se eläin.', { route: 'muraali' }], ['nappi', 'Mä otin aikaa! Sulla jäi yli kaksikymmentä sekuntia! Mä huusin ne kaikki!', { flag: 'nappiPalasi' }]],
    lose: [['sanni', 'Vähän kiireen näköinen. Huomenna uusi ruutu.']],
    requires: { missions: ['c1-05'] },
    params: { wall: 'buff', seed: 9101, minScore: 4.5, theme: 'Tagi yhdellä värillä, varmalla kädellä.' },
    constraints: { ...quick, maxColors: 1 }, estimateCans: [1, 1],
    reward: { money: 14, rep: 8 }, penalty: { money: 3, rep: 2 },
  },
  {
    ...D, ...OPEN.vesitorni, id: 'd-pika-2', type: 'jury', title: 'Sähkökaapin piristys', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Vesilaitoksen harmaa sähkökaappi saa päivän värin. Kaksi väriä, ei valumia metallilla.',
    intro: [['kerttu', 'Harmaata on tarpeeksi. Pieni ja siisti, ritilät auki.'], ['kerttu', 'Eikä mitään vilkkuvaa. Aaron jäljiltä mulla on siitä jo yksi reklamaatio.', { route: 'valo' }], ['kerttu', 'Halla sanoo, että sä peset telasi kunnolla. Siitä mä ihmisen tunnen.', { route: 'puhdas' }]],
    win: [['kerttu', 'Kelpaa. Kaappi näyttää melkein iloiselta.']],
    lose: [['kerttu', 'Valumat metallilla näkyy kilometrin päähän.']],
    requires: { missions: ['c1-05'] },
    params: { wall: 'kaappi', seed: 9102, minScore: 4.5, theme: 'Pieni kahden värin throw-up tai tagi kaapin kylkeen.' },
    constraints: { ...quick, maxColors: 2 }, estimateCans: [1, 2],
    reward: { money: 18, rep: 10 }, penalty: { money: 4, rep: 3 },
  },
  {
    ...D, id: 'd-pika-3', type: 'jury', title: 'Rullaoven paikkaus', giver: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Joku naarmutti Teron rullaovea kuljetuskärryllä. Paikkaa kohta kahdella värillä, ennen kuin asiakkaat tulevat.',
    intro: [['tero', 'Kärry vei maalin ihan oven alakulmasta. Peitä se jollain hienolla.'], ['nappi', 'Se kärry karkasi mun käsistä. Sano Terolle, että se oli tuuli.', { flag: 'nappiPalasi' }]],
    win: [['tero', 'Parempi kuin uusi. Kahvi on talon puolesta.'], ['tero', 'Kahvia saa koko porukka. Mukeja on kolme, ratkaiskaa se keskenänne.', { route: 'crew' }]],
    lose: [['tero', 'Hmm. Naarmu näytti melkein paremmalta.']],
    requires: { missions: ['c1-05'] },
    params: { wall: 'shutter', seed: 9103, minScore: 5.0, theme: 'Nopea kahden värin pala ovelle.' },
    constraints: { ...quick, maxColors: 2 }, estimateCans: [1, 2],
    reward: { money: 20, rep: 10 }, penalty: { money: 5, rep: 3 },
  },
  {
    ...D, ...OPEN.satama, id: 'd-pika-4', type: 'jury', title: 'Konttikylki', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Satamaan tuli tyhjä kontti, joka lähtee iltapäivällä laivaan. Jonna haluaa, että Kivisatama näkyy maailmalla.',
    intro: [['jonna', 'Viisi minuuttia ennen kuin nosturi tulee. Kaksi väriä riittää.'], ['jonna', 'Tätä konttia ei ole varannut kukaan. Mä tarkistin kolmesta kalenterista.', { route: 'crew' }], ['jonna', 'Se menee sinne, missä Ulappa maalaa. Jätä nurkkaan jotain, se vastaa aina.', { flag: 'ulappaVastasi' }]],
    win: [['jonna', 'Se kontti käy kolmessa maanosassa. Sun tagi myös.']],
    lose: [['jonna', 'Nosturi tuli liian aikaisin. Tai sä olit liian hidas.']],
    requires: { missions: ['c1-05'] },
    params: { wall: 'container', seed: 9104, minScore: 5.0, theme: 'Nopea throw-up konttiin, joka lähtee merelle.' },
    constraints: { ...quick, maxColors: 2 }, estimateCans: [1, 2],
    reward: { money: 22, rep: 12 }, penalty: { money: 5, rep: 4 },
  },
  {
    ...D, ...OPEN.ratavarsi, id: 'd-pika-5', type: 'jury', title: 'Ratapihan tervehdys', giver: 'raami', district: 'ratavarsi', spot: 'rata-ratapiha',
    brief: 'Aamujuna ohittaa ratapihan aidan seitsemältä. Yksi väri, iso tagi, joka näkyy liikkuvasta junasta.',
    intro: [['raami', 'Junasta nähdään kaksi sekuntia. Tee jotain, mikä luetaan kahdessa sekunnissa.'], ['raami', 'Muraalia katsotaan kymmenen vuotta. Sama kirjain, eri kiire.', { route: 'muraali' }], ['raami', 'Halla on siinä junassa. Se istuu joka aamu samalla puolella. Tällä.', { route: 'puhdas' }]],
    win: [['raami', 'Luettava ja iso. Matkustajat näki sen.']],
    lose: [['raami', 'Liian pieni. Juna ei pysähdy sun takia.']],
    requires: { missions: ['c1-05'] },
    params: { wall: 'ratapiha', seed: 9105, minScore: 4.5, criteria: { muoto: 4.0 }, theme: 'Iso yhden värin tagi, joka näkyy junasta.' },
    constraints: { ...quick, maxColors: 1 }, estimateCans: [1, 1],
    reward: { money: 16, rep: 9 }, penalty: { money: 4, rep: 3 },
  },
  {
    ...D, ...OPEN.keskusta, id: 'd-pika-6', type: 'jury', title: 'Kellohallin iltavuoro', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Kellohallin tiiliseinä lyhtyjen valossa. Kaksi väriä, jotka näkyvät illassa.',
    intro: [['mirja', 'Lyhdyt muuttaa värit. Valitse ne, jotka kestää keltaisen valon.'], ['aaro', 'Mä käänsin yhtä lyhtyä. Vain yhtä! Mirja, älä kirjoita sitä ylös.', { route: 'valo' }], ['mirja', 'Tästä ei tule lomaketta. Nauti siitä, näitä ei ole monta.', { route: 'muraali' }]],
    win: [['mirja', 'Hyvä valinta. Värit hehkuu oikein.']],
    lose: [['mirja', 'Tummat värit katosi tiileen. Kokeile vaaleampia.']],
    requires: { missions: ['c1-05'] },
    params: { wall: 'yotiili', seed: 9106, minScore: 5.0, criteria: { vari: 4.5 }, theme: 'Kahden värin pala, joka näkyy illan valossa.' },
    constraints: { ...quick, maxColors: 2 }, estimateCans: [1, 2],
    reward: { money: 22, rep: 12 }, penalty: { money: 5, rep: 4 },
  },
  {
    ...D, ...OPEN.ratavarsi, id: 'd-pika-7', type: 'jury', title: 'Tunnelin hymy', giver: 'sanni', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Pyörätunnelin seinään saa tehdä päivän tervehdyksen koulumatkalaisille. Kaksi väriä, iloinen ja selkeä.',
    intro: [['sanni', 'Koululaiset ajaa tästä kahdeksalta. Jotain, mikä saa hymyilemään.'], ['halla', 'Hymyn voi maalata ilman hymynaamaa.', { route: 'puhdas' }]],
    win: [['sanni', 'Kolme lasta pysähtyi katsomaan. Se on hyvä merkki.']],
    lose: [['sanni', 'Vähän synkkä aamuun. Huomenna uusi yritys.']],
    requires: { missions: ['c1-05'] },
    params: { wall: 'underpass', seed: 9107, minScore: 5.0, theme: 'Iloinen kahden värin tervehdys tunneliin.' },
    constraints: { ...quick, maxColors: 2 }, estimateCans: [1, 2],
    reward: { money: 20, rep: 11 }, penalty: { money: 5, rep: 3 },
  },
  {
    ...D, ...OPEN.tehdas, id: 'd-pika-8', type: 'jury', title: 'Kutomon tiilet', giver: 'kallioportti', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Panimo haluaa päivän tarjouksen viereen pienen maalatun merkin kutomon tiileen. Tiili syö maalia, joten yksi väri riittää.',
    intro: [['kallioportti', 'Pieni ja tyylikäs. Tiili imee, älä hukuta sitä maaliin.'], ['kajo', 'Päivänvalossa taas. Viisi minuuttia mä vielä kestän.', { crew: 'yovuoro' }], ['tilda', 'Yksi väri on kuin keitetty peruna. Siitä näkee kaiken.', { crew: 'savykartta' }], ['ruusu', 'Yksi väri, yksi muuri, viisi minuuttia. Tätä mä kutsun lomaksi.', { crew: 'betonikukat' }]],
    win: [['kallioportti', 'Asiakkaat istuu nyt ulkona merkin vieressä. Kiitos.']],
    lose: [['kallioportti', 'Tiili joi kaiken. Kevyemmin ensi kerralla.']],
    requires: { missions: ['c1-05'] },
    params: { wall: 'brick', seed: 9108, minScore: 4.5, criteria: { pinta: 4.0 }, theme: 'Yhden värin merkki tiileen: tagi tai pieni kuvio.' },
    constraints: { ...quick, maxColors: 1 }, estimateCans: [1, 1],
    reward: { money: 16, rep: 9 }, penalty: { money: 4, rep: 3 },
  },

  // ---------- 6 day battles ('paiva') ----------
  {
    ...D, ...OPEN.satama, id: 'd-paiva-1', type: 'paiva', title: 'Kaupungin päivän battle', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Koko Kivisatama maalaa tänään saman battlen: sama seinä, sama vastustaja, sama sana. Urapolulla tämä ei vie vapaan pelin päivän yritystä.',
    intro: [['jonna', 'Kaikki puhuu tänään samasta battlesta. Näytä, miltä se näyttää sun kädestä.'], ['jonna', 'Sun crew löi vetoa sun puolesta. Panoksena on tiskivuoro.', { crew: true }]],
    win: [['jonna', 'Kaupungin paras tulos tänään voi hyvin olla sun.']],
    lose: [['jonna', 'Huomenna uusi battle. Koko kaupunki aloittaa taas nollasta.']],
    requires: { missions: ['c1-09'] },
    params: { matchOfDay: true, mustWin: true },
    estimateCans: [1, 3],
    reward: { money: 30, rep: 16, lossRep: 2 }, penalty: { money: 6, rep: 4 },
  },
  {
    ...D, id: 'd-paiva-2', type: 'paiva', title: 'Muurin haastaja', giver: 'raami', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Joku on jättänyt nuorisotalon seinään liidulla haasteen. Kymmenen minuuttia harkkomuurilla, vastustaja omalta tasoltasi.',
    intro: [['raami', 'Liitu tarkoittaa haastetta. Vastaa siihen tai pyyhi se pois. Mä tiedän, kumman sä teet.'], ['raami', 'Se on samaa liitua kuin mun laatikossa. Mä en tiedä siitä mitään.', { chapter: 4 }]],
    win: [['raami', 'Liitu on pyyhitty. Sun puoli seinää jäi.']],
    lose: [['raami', 'Haastaja jätti tagin. Huomenna voit vastata.']],
    requires: { missions: ['c1-09'] },
    params: { wall: 'blocks', limitMin: 10, mustWin: true },
    estimateCans: [1, 3],
    reward: { money: 32, rep: 16, lossRep: 2 }, penalty: { money: 7, rep: 4 },
  },
  {
    ...D, id: 'd-paiva-3', type: 'paiva', title: 'Viiden minuutin kaksintaistelu', giver: 'nappi', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nappi järjesti pikaturnauksen nuorisotalolla. Viisi minuuttia, ei aikaa miettiä.',
    intro: [['nappi', 'Mä keksin tän. Viisi minuuttia, nopein voittaa. Ei, en mä itse ole mukana tänään.'], ['nappi', 'Mä olen nykyään apuopettaja! Mulla on pilli! Mä saan puhaltaa siihen!', { flag: 'nappiPalasi' }]],
    win: [['nappi', 'Liian nopea. Mä otan aikaa ensi kerralla.']],
    lose: [['nappi', 'Haha. Viisi minuuttia on lyhyt aika.']],
    requires: { missions: ['c1-09'] },
    params: { limitMin: 5, mustWin: true, rivalShift: -1 },
    estimateCans: [1, 2],
    reward: { money: 24, rep: 12, lossRep: 2 }, penalty: { money: 5, rep: 3 },
  },
  {
    ...D, ...OPEN.satama, id: 'd-paiva-4', type: 'paiva', title: 'Konttibattle', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Kahden kontin välissä on yksi kylki, ja kaksi writeriä haluaa sen. Tuomaristo ratkaisee.',
    intro: [['jonna', 'Satamassa riidat ratkotaan seinällä. Puolet kummallekin.'], ['jonna', 'Harmaa Linja varasi tämänkin kyljen ja unohti tulla. Nyt se on sen, joka voittaa.', { route: 'crew' }]],
    win: [['jonna', 'Kylki on sun tämän viikon.']],
    lose: [['jonna', 'Kontti lähtee merelle toisen tagilla. Huomenna uusi.']],
    requires: { missions: ['c1-09'] },
    params: { wall: 'container', limitMin: 10, mustWin: true },
    estimateCans: [1, 3],
    reward: { money: 34, rep: 17, lossRep: 2 }, penalty: { money: 7, rep: 4 },
  },
  {
    ...D, ...OPEN.keskusta, id: 'd-paiva-5', type: 'paiva', title: 'Yöbattle kellohallilla', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Kellohallin pihalla maalataan lyhtyjen alla. Värit pettävät, vastustaja ei.',
    intro: [['mirja', 'Iltatapahtuma alkaa yhdeksältä. Yleisö tuo omat tuolit.'], ['mirja', 'Rasmus Hovi istuu eturivissä. Hänen tuolissaan lukee hänen nimensä. Molemmilla puolilla.', { route: 'valo' }], ['kajo', 'Vihdoin joku järjestää jotain oikeaan aikaan.', { crew: 'yovuoro' }]],
    win: [['mirja', 'Yleisö jäi istumaan vielä battlen jälkeen. Hyvä merkki.']],
    lose: [['mirja', 'Lyhdyt söi sun värit. Vastustaja tunsi valon paremmin.']],
    requires: { missions: ['c1-09'] },
    params: { wall: 'yotiili', limitMin: 10, minScore: 5.0, mustWin: false, winBonus: { money: 15, rep: 6 } },
    estimateCans: [1, 3],
    reward: { money: 30, rep: 15, lossRep: 2 }, penalty: { money: 6, rep: 4 },
  },
  {
    ...D, ...OPEN.vesitorni, chapter: 6, id: 'd-paiva-6', type: 'paiva', title: 'Kuninkaan päivä', giver: 'tahka', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Kerran päivässä tukimuurille saa tulla kuka tahansa haastamaan kuninkaan. Tänään joku tuli. Viisitoista minuuttia, vastustaja kaupungin kovimmasta päästä.',
    intro: [['tahka', 'Tästä tuli perinne. Kuningas ei kieltäydy haasteesta.'], ['halla', 'Jos sä häviät, seuraava vuoro on mun. Niin me sovittiin.', { flag: 'hallaKutsuttu' }], ['pilkku', 'Mä pidän sun purkkeja!']],
    win: [['tahka', 'Kruunu pysyy. Huomenna uusi haastaja.']],
    lose: [['tahka', 'Haastaja vei päivän. Kruunu on edelleen sun, mutta kaupunki muistaa tämän.']],
    requires: { rank: 6 },
    params: { wall: 'blocks', limitMin: 15, mustWin: true, rivalShift: 0 },
    estimateCans: [2, 5],
    reward: { money: 120, rep: 40, lossRep: 5 }, penalty: { money: 25, rep: 12 },
  },

  // ---------- 4 style battles ('tyyli') ----------
  {
    ...D, id: 'd-tyyli-1', type: 'tyyli', title: 'Tyylipäivä: kuplat', giver: 'kiisu', district: 'haarala', spot: 'haarala-paja',
    brief: 'Kuplakirjaimet ovat valmiina pohjana. Tuomarit katsovat värit, viimeistelyn ja ilmeen.',
    intro: [['kiisu', 'Kuplissa ei ole kulmia. Jos sulla on kulmia, sä teet jotain väärin.'], ['kiisu', 'Muistatko sen sunnuntain tunnelissa? Mulla on vieläkin sun pinkkiä hihassa!', { picked: { 'c2-v1': 'kiisu' } }], ['kiisu', 'Mä tunnistan sut muuten kuplista, vaikka siinä lukisi KSV. Mä vaan sanon!', { flag: 'nimeton' }]],
    win: [['kiisu', 'Pyöreää ja pehmeää. Mä tykkään.']],
    lose: [['kiisu', 'Muoto oli valmiina, mutta värit jäi kesken.']],
    requires: { missions: ['c1-09'] },
    params: { style: 's-kuplat', word: 'tag', limitMin: 10, minScore: 5.0, winBonus: { money: 10, rep: 5 } },
    estimateCans: [1, 3],
    reward: { money: 26, rep: 14, lossRep: 2 }, penalty: { money: 6, rep: 4 },
  },
  {
    ...D, ...OPEN.ratavarsi, id: 'd-tyyli-2', type: 'tyyli', title: 'Tyylipäivä: häivytys', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Häivytys valmiille kirjainpohjalle. Pehmeät siirtymät ratkaisevat, sana vaihtuu päivittäin.',
    intro: [['halla', 'Fade on kärsivällisyyttä. Kaukaa, kevyesti, monta kertaa.'], ['halla', 'Tunneli on tähän hyvä paikka. Betoni ei kehu.', { route: 'puhdas' }], ['halla', 'Mä annan tämän tehtävän kaikille. Myös sulle.', { flag: 'paalleMaalattu' }]],
    win: [['halla', 'Siisti siirtymä. Ei rajaa missään.'], ['halla', 'Parempi kuin viimeksi. Mä en sano, kuinka paljon.', { rel: { halla: 4 } }]],
    lose: [['halla', 'Raidat näkyy. Liian läheltä, liian nopeasti.']],
    requires: { missions: ['c1-09'] },
    params: { style: 's-fade', limitMin: 10, minScore: 5.5, winBonus: { money: 12, rep: 5 } },
    estimateCans: [2, 3],
    reward: { money: 30, rep: 16, lossRep: 2 }, penalty: { money: 7, rep: 4 },
  },
  {
    ...D, ...OPEN.satama, id: 'd-tyyli-3', type: 'tyyli', title: 'Tyylipäivä: valo ja varjo', giver: 'vorna', district: 'satama', spot: 'satama-halli',
    brief: 'Kolmiulotteiset kirjaimet valmiina pohjana. Valo yhdestä suunnasta, varjo toiseen. Tuomarit katsovat syvyyttä.',
    intro: [['vorna', 'Valitse valon suunta ennen kuin avaat purkin. Sitten pidä siitä kiinni.'], ['vorna', 'Muraalissa valo on oikea aurinko. Kysy siltä ensin.', { route: 'muraali' }], ['ruusu', 'Kysy Vornalta, montako astetta. Se ilahtuu.', { crew: 'betonikukat' }]],
    win: [['vorna', 'Kirjaimet nousi seinästä. Hyvä.']],
    lose: [['vorna', 'Valo tuli kahdesta suunnasta. Silmä hämääntyy.']],
    requires: { missions: ['c1-09'] },
    params: { style: 's-3d-valo', limitMin: 15, minScore: 5.5, winBonus: { money: 14, rep: 6 } },
    estimateCans: [2, 4],
    reward: { money: 34, rep: 18, lossRep: 2 }, penalty: { money: 8, rep: 5 },
  },
  {
    ...D, ...OPEN.tehdas, id: 'd-tyyli-4', type: 'tyyli', title: 'Tyylipäivä: villi päivä', giver: 'myrsky', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Wildstyle tai piece valmiilla pohjalla. Vaikein tyylipäivä: lukittuvat kirjaimet, nuolet ja oma tagisi.',
    intro: [['myrsky', 'Pohja on valmis. Sun työ on saada se elämään.'], ['myrsky', 'Sulle mä annan tänään myötätuulen. Vain tänään.', { flag: 'myrskyAlly' }]],
    win: [['myrsky', 'Nuolet lentää. Tuomarit huomasi.']],
    lose: [['myrsky', 'Pohja jäi näkyviin. Peitä se rohkeammin.']],
    requires: { missions: ['c1-09'] },
    params: { styles: ['s-wild', 's-piece'], word: 'tag', limitMin: 15, minScore: 5.5, winBonus: { money: 18, rep: 8 } },
    estimateCans: [2, 4],
    reward: { money: 38, rep: 20, lossRep: 3 }, penalty: { money: 9, rep: 6 },
  },

  // ---------- 2 shop days (story, discount for the day) ----------
  {
    ...D, id: 'd-kauppa-1', type: 'tarina', title: 'Purkkipisteen tyhjennysmyynti', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Haaralan maalikauppa Purkkipiste tyhjentää varastoa. Kun käyt paikalla, kaikki purkit ovat tänään 20 % halvemmalla.',
    params: {
      goal: 'Käy Purkkipisteessä: purkit -20 % tämän päivän',
      scene: [
        ['', 'Purkkipisteen ikkunassa lukee käsin kirjoitettuna: KAIKKI PURKIT -20 %. TÄNÄÄN.'],
        ['raami', 'Mä tunnen omistajan. Se tekee tän kerran kuussa ja sanoo joka kerta, että tää on viimeinen.'],
        ['raami', 'Sun porukka jonottaa jo ulkona. Niillä on reput ja yhdet lastenvaunut.', { route: 'crew' }],
        ['raami', 'Älä osta kaikkea neonia mitä näet. Osta mustaa ja valkoista. Niitä menee aina.'],
      ],
      after: 'Purkit ovat tänään 20 % halvemmalla kaupassa.',
    },
    requires: { missions: ['c1-05'] },
    reward: { money: 0, rep: 2 },
  },
  {
    ...D, id: 'd-kauppa-2', type: 'tarina', title: 'Capipäivä', giver: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Tero löysi pyöräpajan varastosta laatikollisen capeja ja välineitä edelliseltä omistajalta. Kun käyt hakemassa, capit ovat tänään 40 % ja välineet 15 % halvemmalla.',
    params: {
      goal: 'Käy pyöräpajalla: capit -40 % ja välineet -15 % tämän päivän',
      scene: [
        ['tero', 'Kato mitä löytyi. Mä en tiedä mitä nää on, mutta sä tiedät.'],
        ['', 'Laatikossa on capeja jokaiseen tarpeeseen, osa vielä alkuperäisissä pusseissa.'],
        ['tero', 'Joku Hohka lähetti mulle kilpailevan laatikon. Mä pidän siinä muttereita.', { sponsor: 'hohka' }],
        ['tero', 'Myyn ne kaupan kautta halvemmalla. Mulle riittää, että varasto tyhjenee.'],
      ],
      after: 'Capit -40 % ja välineet -15 % kaupassa tänään.',
    },
    requires: { missions: ['c1-05'] },
    reward: { money: 0, rep: 2 },
  },
]);
