import { registerChapter } from '../world.js';

// Chapter headers for the whole story. Missions live in chapterN.js files.
// intro: lines shown when the chapter opens: [npcId, 'text'] ('' = narrator).
[
  { n: 1, title: 'Toy', sub: 'Haarala', district: 'haarala', finale: 'c1-13',
    blurb: 'Ensimmäiset purkit, Raamin Pajakoulu ja nuorisotalon seinä. Kukaan ei tunne nimeäsi vielä.',
    intro: [['', 'Haarala, lokakuu. Nuorisotalon takaseinä on juuri buffattu valkoiseksi.'], ['raami', 'Sä olet se uusi. Hyvä. Täällä maalataan luvan kanssa ja omilla purkeilla.'], ['raami', 'Mitä ostat, sen maalaat. Mitä maalaat, se on poissa. Opettele laskemaan.']] },
  { n: 2, title: 'Seinän kieli', sub: 'Ratavarsi', district: 'ratavarsi', finale: 'c2-finale',
    blurb: 'Pyörätunnelin seinät vaihtuvat viikoittain. Halla ja Kylmä Sivu ovat jo siellä.',
    intro: [['raami', 'Haarala on sulle nyt liian pieni. Ratavarressa näet, mitä muut osaa.'], ['halla', 'Uusi toy tunnelissa. Katsotaan, kauanko sun purkit kestää.']] },
  { n: 3, title: 'Crew', sub: 'Satamalaituri', district: 'satama', finale: 'c3-finale',
    blurb: 'Satama Jam, kontit ja ensimmäiset crew-kutsut. Valitse kenen kanssa maalaat.',
    intro: [['jonna', 'Satama Jam on kerran kuussa. Jokainen crew saa kontin kyljen. Sä saat tänään yhden ruudun.']] },
  { n: 4, title: 'Tilaukset', sub: 'Tehdaskortteli', district: 'tehdas', finale: 'c4-finale',
    blurb: 'Tilaajat, briefit ja oikea raha. Ensimmäinen sponsori kysyy sinua.',
    intro: [['raami', 'Kun joku maksaa seinästä, se on työtä. Lue brief kahdesti.']] },
  { n: 5, title: 'Valofestivaali', sub: 'Torikatu', district: 'keskusta', finale: 'c5-finale',
    blurb: 'Keskustan muraalit ja syksyn suurin festivaali. Koko kaupunki katsoo.',
    intro: [['aaro', 'Tarvitsen pääseinälle nimen, joka kantaa. Haluan nähdä, kannatko sinä.']] },
  { n: 6, title: 'Kuninkaanseinä', sub: 'Vesitorninmäki', district: 'vesitorni', finale: 'c6-finale',
    blurb: 'Kuninkaanturnaus. Voittaja maalaa vesitornin kyljen.',
    intro: [['tahka', 'Mä olen maalannut tornin kolme kertaa. Neljättä ei tule, jos sä olet niin hyvä kuin sanotaan.']] },
  { n: 7, title: 'Epilogi: King', sub: 'Koko Kivisatama', district: null, finale: null,
    blurb: 'Kuningas pitää seinänsä. Puolusta titteliä, kouluta uusia ja maalaa mitä haluat.',
    intro: [['raami', 'No niin. Nyt sä olet se, jota toyt katsoo. Muista mistä tulit.']] },
].forEach(registerChapter);
