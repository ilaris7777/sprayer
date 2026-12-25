import { registerMissions } from '../missions.js';
import { registerSpot, registerNpc, SPOT_BY_ID } from '../world.js';
import { withBrief } from './brief.js';
import { registerCond } from '../cond.js';

// Chapter 4: Tilaukset (Tehdaskortteli). Rakentaja B, docs/ura.md kohta 7.
// 17 missions: 6 commissions (tilaus) with client briefs, 5 exams, 2 jury pieces,
// 2 battles against Myrsky, 1 sponsor deal (sopimus) and 1 repeat side gig.
// Optional extras: three style-school exams. Seeds 41xx. Balance: ~3 200 € and
// ~1 100 rep on first clears at the minimum score (docs/ura.md kohta 3).
//
// Arc: the player arrives as a Writer and learns that a wall someone pays for is
// work. Myrsky, the quarter's wildstyle master, calls commissions selling out;
// two battles later he paints the brewery's frame with you. Halla bids for the
// same brewery wall and loses it to you, and remembers.

// The road the player is on. Before the crossroads (c4-00) the first missions read where the hand leans.
const tie = (r) => ({ any: [{ route: r }, { route: false, lean: r }] });
// Lost work is remembered (chapters 4-7): { fails: { 'c4-06': 1 } } = failed at least once before.
registerCond('fails', (v, c) => Object.entries(v).every(([id, n]) => (c.ms(id).fails || 0) >= n));

// new people of the quarter (fictional)
[
  { id: 'ossi', name: 'Ossi Rantala', role: 'Kallioportin panimomestari', color: '#d8a24a', bio: 'Keittää olutta kutomon vanhassa värjäämössä. Puhuu humalista kuin muut puhuvat väreistä.' },
  { id: 'aho', name: 'Leena Aho', role: 'Kutomon studioiden isännöitsijä', color: '#7fe0c8', bio: 'Vuokraa kutomon studiot taiteilijoille ja pitää avaimet kaulassa narussa.' },
  { id: 'samu', name: 'Samu Kettunen', role: 'Kahvila Paahteen omistaja', color: '#c9a27e', bio: 'Paahtaa kahvit itse kutomon kellarissa. Ensimmäinen asiakas joka aamu on Raami.' },
  { id: 'pirkko', name: 'Pirkko Lind', role: 'Kirjakauppa Sivupinon omistaja', color: '#c7a0ff', bio: 'Myy käytettyjä kirjoja kutomon päädyssä. Lukee jokaisen tagin kuin runon.' },
].forEach(registerNpc);

// new surfaces in the quarter
[
  ['tehdas', { id: 'tehdas-ratapiha', name: 'Pistoraiteen aita', wall: 'ratapiha', dx: 60, dy: -40, blurb: 'Betonielementtiaita kutomon vanhan pistoraiteen varressa. Kaupungin kulttuuripolku kulkee tästä.' }],
  ['tehdas', { id: 'tehdas-kaappi', name: 'Paahteen kulman sähkökaappi', wall: 'kaappi', dx: 15, dy: -5, blurb: 'Harmaa sähkökaappi kahvilan terassin vieressä. Pieni pinta, paljon katsojia.' }],
].forEach(([d, s]) => { if (!SPOT_BY_ID[s.id]) registerSpot(d, s); });

registerMissions([
  // ---------- avaus ----------
  {
    id: 'c4-01', chapter: 4, type: 'tilaus', title: 'Paahteen sähkökaappi', giver: 'samu', client: 'samu', district: 'tehdas', spot: 'tehdas-kaappi',
    brief: 'Ensimmäinen oikea tilaus Tehdaskorttelissa. Samu haluaa kahvilansa kulman sähkökaapin näyttävän siltä, että sen takana keitetään hyvää kahvia. Pieni pinta, tarkka työ.',
    intro: [
      ['raami', 'Tervetuloa Tehdaskortteliin. Täällä seinillä on hinta. Lue tilaus kahdesti ja kysy kerran.'],
      ['samu', 'Mä en tiedä graffitista mitään, mutta mä tiedän mitä mun asiakkaat tykkää. Lämmintä ruskeaa ja vähän vaaleanpunaista. Ja niin siistiä, että kaupungin sähkömiehetkin hymyilee.'],
      ['raami', 'Metallikaappi valuu herkästi. Ohuet kerrokset ja kauempaa.'],
      ['kajo', 'Kaappi. Päivänvalossa. Okei. Mä katson kadun toiselta puolelta, varjosta.', { crew: 'yovuoro' }],
      ['tilda', 'Kahvinruskea ja vaaleanpunainen. Sehän on mokkakakku. Älä nuole kaappia.', { crew: 'savykartta' }],
      ['ruusu', 'Metri kertaa metri neljäkymmentä. Kaksi purkkia ja yksi tippa ohi. Mä lasken sen tipan.', { crew: 'betonikukat' }],
    ],
    win: [
      ['samu', 'Asiakkaat ottaa siitä kuvia ennen kuin tulee sisään. Kahvit on sulle ilmaiset tästä eteenpäin.'],
      ['samu', 'Sun porukka istui terassilla koko ajan. Ne tilasi yhden kahvin. Yhden. Ja kuusi lusikkaa.', tie('crew')],
      ['samu', 'Yksi kaupungin nainen kuvasi kaapin ja kirjoitti jotain kansioon. Onko se hyvä vai huono asia?', tie('muraali')],
      ['samu', 'Yksi mies seisoi kaapin edessä ja puhui valosta vartin. Kahvi jäi juomatta. Aaro jotain.', tie('valo')],
      ['samu', 'Joku huppupäinen katsoi sitä kauan. Ei tilannut mitään. Suoristi yhden tuolin ja lähti.', tie('puhdas')],
      ['raami', 'Ensimmäinen lasku maksettu. Tervetuloa töihin.'],
    ],
    lose: [['samu', 'Hmm. Valuu vähän. Voisitko tulla vielä kerran, kun kaappi on kuivunut?'], ['samu', 'Mä en ole vihainen. Mä poltin ensimmäisen vuoden jokaisen kahvierän.', { fails: { 'c4-01': 2 } }]],
    params: {
      wall: 'kaappi', seed: 4101, theme: 'Kahvilan nimi tai oma tagisi kaapin kokoisena, lämpimin värein.',
      client: { name: 'Kahvila Paahde', colors: ['c146', 'c113'], size: 'sähkökaapin etuovet, noin 1 x 1,4 m', minScore: 6.0,
        wants: ['Lämmin ja kutsuva tunnelma', ['Siisti jälki, ei valumia metallilla', 'tekniikka', 5.5], 'Kaapin lukko ja tarrat jätetään näkyviin'] },
    },
    constraints: { timeMin: 12, maxColors: 4 },
    estimateCans: [2, 4], consumes: { hanskat: 1 },
    reward: { money: 180, rep: 50, rel: { samu: 1 } }, penalty: { money: 45, rep: 15 },
  },
  {
    id: 'c4-02', chapter: 4, type: 'exam', title: 'Tentti: 3D-palikka', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Raami pitää Pajakoulun iltakurssia Leenan studiolla. Tilaajat haluavat syvyyttä: kirjaimet, jotka nousevat seinästä.',
    intro: [['raami', 'Tilaaja ei osaa sanoa 3D, se sanoo "että se pomppaa". Tänään opit, miten se tehdään.'], ['aho', 'Studion kahvinkeitin on teidän. Kunhan kukaan ei maalaa sitä.'], ['aho', 'Leena Aho. Museon Leena on se toinen. Me saadaan toistemme posti, ja kyllä me luetaan se.', { done: 'c2-06' }]],
    win: [
      ['raami', 'Yksi valosuunta, kaikki varjot samaan suuntaan. Noin se pomppaa.'],
      ['raami', 'Sun kirjaimet nojaa toisiinsa. Ne on kuin porukka bussipysäkillä.', tie('crew')],
      ['raami', 'Sä astuit kolme kertaa taakse katsomaan. Niin tekee ihminen, jolle seinä on liian pieni.', tie('muraali')],
      ['raami', 'Sä päätit valon ensin ja kirjaimen vasta sitten. Kyllä mä näin.', tie('valo')],
      ['raami', 'Et vilkaissut kertaakaan, katsooko joku. Mä tunnen yhden toisen samanlaisen.', tie('puhdas')],
    ],
    lose: [['raami', 'Varjot katsoo eri suuntiin. Päätä mistä valo tulee ennen kuin painat suutinta.']],
    params: { lesson: 'p3-3d-palikka', minScore: 68 },
    fee: 8, reward: { money: 45, rep: 30 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c4-03', chapter: 4, type: 'keikka', title: 'Panimon tynnyrivuoro', giver: 'ossi', district: 'tehdas', spot: 'tehdas-panimo',
    brief: 'Ossi tarvitsee kädet, kun tynnyrit pestään ja etiketit liimataan. Ei maalia, mutta palkka on reilu ja sauna lämpiää.',
    repeat: true, cooldown: 2,
    params: {
      goal: 'Auta panimolla ja kuuntele mitä korttelissa puhutaan',
      scene: [
        ['', 'Höyry nousee värjäämön katosta. Ossi pesee tynnyreitä ja kertoo, kuka korttelissa maalaa mitäkin.'],
        ['ossi', 'Myrsky kävi eilen. Sanoi, että tilaustöitä tekevät writerit on mainostoimistoja purkeilla.', { noFlag: 'myrskyAlly' }],
        ['ossi', 'Mä sanoin sille, että mun olut on myös tilaustyö. Se ei nauranut.', { noFlag: 'myrskyAlly' }],
        ['ossi', 'Myrsky kävi eilen. Kantoi tynnyrin yksin portille ja kysyi sitten ohimennen, missä sä maalaat ensi viikolla.', { flag: 'myrskyAlly' }],
        ['ossi', 'Satamassa on kuulemma kuusi tyhjää seinää ja kuusi varausta. Mäkin varaan joskus saunan ja jätän menemättä.', { route: 'crew' }],
        ['ossi', 'Se Varis teki naapurille seinän yhdessä päivässä. Ihan hyvä seinä. Mä en vaan muista, mitä siinä oli.', { route: 'muraali' }],
        ['ossi', 'Täällä kävi yksi Rasmus. Muisti mun nimen, koiran nimen ja oluen nimen. Koira tykkäsi siitä kovasti.', { route: 'valo' }],
        ['ossi', 'Se tunnelijuttu oli lehdessä. Mä kuljen siitä töihin. Mainosta mä en ole ikinä katsonut, mutta seinää mä katson.', { route: 'puhdas' }],
        ['ossi', 'Sun seinän edessä kuvattiin eilen häät. Kolmannet tässä kuussa. Mä olen taustalla kaikissa.', { flag: 'panimoSeina' }],
        ['ossi', 'Tässä palkka. Ja pullo panimon omenalimsaa, työvuorossa ei maistella muuta.'],
      ],
      after: 'Tynnyrivuoro tehty.',
    },
    reward: { money: 24, rep: 2 },
  },
  {
    id: 'c4-04', chapter: 4, type: 'exam', title: 'Tentti: fade', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Liukuva värivaihto ilman rajaa. Studioiden tilaus pyytää sitä, joten opettele se ensin koulun purkeilla.',
    intro: [
      ['raami', 'Fade on kärsivällisyyttä. Kaksi väriä sulaa toisiinsa vain, jos sä et pelkää sumua.'],
      ['kajo', 'Ajattele aamua. Ei siinäkään ole rajaa. Mä olen katsonut niitä aika monta.', { crew: 'yovuoro' }],
      ['tilda', 'Fade on kastike. Jos se juoksettuu, ota uusi kattila äläkä selitä.', { crew: 'savykartta' }],
      ['ruusu', 'Kaksi väriä, kymmenen ohutta kerrosta, nolla rajaa. Mä lasken ääneen, jos haluat.', { crew: 'betonikukat' }],
    ],
    win: [
      ['raami', 'Ei rajaa missään. Leena Aho tulee tykkäämään.'],
      ['raami', 'Lähetit siitä kuvan porukalle ennen kuin se oli kuiva. Kyllä mä näin.', tie('crew')],
      ['raami', 'Sun naamasta näkee, että sä mietit jo samaa viidessä metrissä.', tie('muraali')],
      ['raami', 'Valokin on fade. Älä kerro Aarolle, että mä sanoin niin. Se muuttaa tänne.', tie('valo')],
      ['raami', 'Halla opetteli tämän samassa nurkassa. Se ei kysynyt mitään. Sä saat kysyä.', tie('puhdas')],
    ],
    lose: [['raami', 'Raja näkyy. Kauempaa, nopeammin ja useammalla kerroksella.']],
    requires: { missions: ['c4-02'] },
    params: { lesson: 'p3-fade', minScore: 70 },
    fee: 9, reward: { money: 50, rep: 30 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c4-05', chapter: 4, type: 'jury', title: 'Kutomon pääty', giver: 'aho', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Kutomon päädyn vuoro on vapaa ensimmäistä kertaa kahteen vuoteen. Sata vuotta vanha punatiili syö maalia. Tuomaristo katsoo, osaatko käyttää pintaa etkä vain peittää sitä.',
    intro: [
      ['aho', 'Edellinen maalari käytti kaksitoista purkkia ja tiili näkyi silti läpi. Sä saat kokeilla.'],
      ['raami', 'Tiilen saumat on varjoja valmiina. Käytä niitä, älä taistele niitä vastaan.'],
    ],
    win: [
      ['aho', 'Sauma ja kirjain yhdessä. Tuo jää päätyyn pitkäksi aikaa.'],
      ['', 'Joku on teipannut kuvan työstäsi studioiden ilmoitustaululle.'],
      ['', 'Kuvan reunaan on kirjoitettu yksi sana: MEIDÄN. Käsiala on tuttu satamasta.', tie('crew')],
      ['', 'Kuvan alla on käyntikortti. Mirja Saarela, kulttuuritoimi. Kortin takana lukee: SOITA.', tie('muraali')],
      ['', 'Kuva on otettu yöllä. Alla lukee: ILLALLA VIELÄ PAREMPI. T: AARO', tie('valo')],
      ['', 'Seuraavana aamuna kuva on poissa. Leena sanoo, että sen otti nainen, jolla oli huppu.', tie('puhdas')],
    ],
    lose: [['raami', 'Tiili voitti tällä kertaa. Paksumpi cap ja lähempää täyttöön.']],
    requires: { missions: ['c4-02'] },
    params: { wall: 'brick', seed: 4105, minScore: 6.0, criteria: { pinta: 5.5 }, theme: '3D-kirjaimet omalla tagillasi tiilen saumoja hyödyntäen.' },
    constraints: { timeMin: 18, minColors: 3, maxColors: 6 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 200, rep: 70 }, penalty: { money: 50, rep: 20 },
  },
  {
    id: 'c4-06', chapter: 4, type: 'battle', title: 'Myrsky haastaa', giver: 'myrsky', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Myrsky on maalannut Tehdaskorttelissa pidempään kuin studiot ovat olleet studioita. Hän ei pidä siitä, että uusi writer maalaa kahvilan kaappeja rahasta.',
    intro: [
      ['myrsky', 'Sä olet se tilaustyöläinen. Kaappeja ja kylttejä. Kivaa.'],
      ['myrsky', 'Porukkakin tuli mukaan. Hyvä. Tuuli kulkee yksin, ja se kaataa metsiä.', tie('crew')],
      ['myrsky', 'Ja kohta kaupungin kansio kainalossa. Virastossa ei tuule koskaan.', tie('muraali')],
      ['myrsky', 'Mä kuulin, että sä tykkäät valoista. Salamakin on valo. Se ei jää poseeraamaan.', tie('valo')],
      ['myrsky', 'Halla sanoi susta yhden hyvän sanan. Yhden. Katsotaan, kestääkö se tuulta.', tie('puhdas')],
      ['myrsky', 'Täällä kirjaimet ei ole logoja. Kaksitoista minuuttia, harkkoseinä, sä vasemmalla. Näytä onko sulla omaa käsialaa.'],
      ['raami', 'Älä yritä voittaa sitä wildstylessa. Voita omalla tyylillä.'],
    ],
    win: [['myrsky', 'Hm. Sulla on oma kallistus. Se on enemmän kuin useimmilla.'], ['myrsky', 'Mut se ei vielä tarkoita, että mä tykkään susta.']],
    lose: [['myrsky', 'Kyltit ja kaapit tekee kädestä varovaisen. Tuu takaisin kun uskallat.'], ['myrsky', 'Taas sä. Hyvä. Ei myrskykään tule vain kerran.', { fails: { 'c4-06': 2 } }]],
    requires: { missions: ['c4-05'] },
    params: { rival: 'myrsky', limitMin: 12, mustWin: true },
    estimateCans: [2, 4],
    reward: { money: 180, rep: 100, lossRep: 10, rel: { myrsky: 1 } }, penalty: { money: 25, rep: 20 },
  },

  // ---------- keskivaihe ----------
  {
    id: 'c4-07', chapter: 4, type: 'tilaus', title: 'Kutomon studiot', giver: 'aho', client: 'aho', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Leena haluaa studiokäytävän alkuun opasteen, joka kertoo heti, että täällä tehdään taidetta. Petroolista valkoiseen liukuva fade on hänen ainoa ehdoton toiveensa.',
    intro: [
      ['aho', 'Kolmekymmentä studiota ja kukaan ei löydä oikeaa ovea. Mä haluan, että käytävän alku sanoo "tervetuloa", mutta ei mainostoimiston fontilla.'],
      ['aho', 'Petrooli ja valkoinen, toinen liukuu toiseen. Sun fade-tentti oli hieno.'],
    ],
    win: [
      ['aho', 'Vierailijat pysähtyy käytävän alkuun ja ottaa kuvan. Sitä mä tilasin.'],
      ['raami', 'Tilaaja tiesi mitä halusi ja sä teit sen. Harvinaista molemmilta.'],
      ['aho', 'Ja studion puhelimeen on soitettu sulle neljä kertaa. Neljä eri ihmistä, sama kysymys. Mä en ole vastaanottovirkailija.', { route: false }],
      ['aho', 'Nyt kaikki löytää oikean oven. Mä kaipaan jo sitä aikaa, kun ei löytänyt.', { route: true }],
    ],
    lose: [['aho', 'Fade katkeaa keskeltä. Mä odotan, maalataan se uudestaan.']],
    requires: { missions: ['c4-04'] },
    params: {
      wall: 'blocks', seed: 4107, theme: 'Sana STUDIOT tai oma tagisi petroolista valkoiseen liukuvana.',
      client: { name: 'Kutomon studiot', colors: ['c134', 'g7'], size: 'käytävän alun harkkoseinä, noin 3 x 2 m', minScore: 6.2,
        wants: [['Petroolista valkoiseen liukuva fade', 'vari', 6.0], ['Luettava kaukaa', 'muoto', 5.5], 'Ei mainostoimiston fonttia'] },
    },
    constraints: { timeMin: 18, maxColors: 5 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 260, rep: 65 }, penalty: { money: 65, rep: 20 },
  },
  {
    id: 'c4-08', chapter: 4, type: 'sopimus', title: 'Ensimmäinen sponsori', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Kaksi merkkiä on huomannut tilaustyösi. Routa Maalit tarjoaa purkkeja, Hohka Caps capeja. Sopimukseen kuuluu kaksi sponsorin keikkaa per luku.',
    intro: [
      ['raami', 'Kun merkit soittaa, sä olet ammattilainen. Lue sopimus. Kaksi keikkaa per luku on oikeaa työtä.'],
      ['raami', 'Älä allekirjoita sitä, jonka logo on hienompi. Allekirjoita se, josta on sulle hyötyä.'],
    ],
    win: [['raami', 'Nimi paperissa. Muista, että sponsori maksaa purkit, mutta seinä on silti sun.']],
    requires: { missions: ['c4-07'], rank: 3 },
    params: { sponsors: ['routa', 'hohka'], pick: 1, goal: 'Valitse sponsori: Routa Maalit tai Hohka Caps' },
    reward: { money: 50, rep: 30 },
  },
  {
    id: 'c4-09', chapter: 4, type: 'exam', title: 'Tentti: piece', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Koko piece alusta loppuun: luonnos, fill, fade, outline ja highlightit. Raami katsoo kellosta, kauanko sulla menee.',
    intro: [['raami', 'Piece on kaikki mitä sä osaat yhdellä seinällä. Jos joku osa on heikko, se näkyy.'], ['myrsky', 'Mä tulin vaan katsomaan. Älä välitä musta.']],
    win: [['raami', 'Kokonainen piece. Tuosta tilaajat maksaa.'], ['myrsky', 'Outline oli rohkea. Ei paha.']],
    lose: [['raami', 'Liian monta vaihetta kerralla. Yksi kerros kerrallaan, kuivumisaika on osa työtä.']],
    requires: { missions: ['c4-04', 'c4-06'] },
    params: { lesson: 'p3-piece', minScore: 72 },
    fee: 10, reward: { money: 60, rep: 35 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c4-10', chapter: 4, type: 'tilaus', title: 'Sivupinon päätyikkuna', giver: 'pirkko', client: 'pirkko', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Kirjakauppa Sivupino on kutomon päädyssä, eikä kukaan löydä sitä. Pirkko haluaa ikkunan viereen tiiliseinään kirjaimet, jotka luetaan kadun toiselta puolelta.',
    intro: [
      ['pirkko', 'Mä myyn kirjoja, joten kirjainten pitää olla luettavia. Mutta ei tylsiä. Ajattele vanhaa kirjan kantta, jossa on kultareunat.'],
      ['pirkko', 'Violetti, vaalea keltainen ja musta. Niin kuin iltapäivän valo kirjahyllyssä.'],
      ['raami', 'Tiili taas. Nyt tiedät miten se syö maalia, joten laske purkit sen mukaan.'],
    ],
    win: [['pirkko', 'Eilen kolme uutta asiakasta sanoi tulleensa sun kirjainten takia. Yksi osti koko runohyllyn.']],
    lose: [['pirkko', 'Kaunis, mutta mä en saa siitä selvää kadun toiselta puolelta. Kirjaimet ensin, koristeet sitten.']],
    requires: { missions: ['c4-09'] },
    params: {
      wall: 'brick', seed: 4110, theme: 'Sana SIVUPINO tai KIRJAT selkein kirjaimin, koristeltuna kuin kirjan kansi.',
      client: { name: 'Kirjakauppa Sivupino', colors: ['c118', 'c101', 'g0'], size: 'ikkunan viereinen tiilipinta, noin 4 x 2 m', minScore: 6.3,
        wants: [['Kirjaimet luetaan kadun toiselta puolelta', 'muoto', 6.0], 'Vanhan kirjan kannen tunnelma', ['Tiilen pinta mukana työssä', 'pinta', 5.5]] },
    },
    constraints: { timeMin: 20, maxColors: 5 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 260, rep: 70 }, penalty: { money: 65, rep: 20 },
  },
  {
    id: 'c4-11', chapter: 4, type: 'exam', title: 'Tentti: telapohja', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Isot työt alkavat telalla. Emulsiopohja säästää purkkeja ja antaa sprayille tasaisen alustan. Koulun tela, sinun kätesi.',
    intro: [['raami', 'Purkilla neliömetri maksaa euroja. Telalla senttejä. Tilaustyöstä jää voittoa vain, jos pohja tehdään telalla.']],
    win: [['raami', 'Tasainen pohja. Tässä litra valkoista emulsiota, ensimmäinen on talon puolesta. Tela ostetaan itse.']],
    lose: [['raami', 'Raidat näkyy. Kevyt paine ja limitä vedot.']],
    requires: { missions: ['c4-07'] },
    params: { lesson: 'p5-tela-pohja', minScore: 68 },
    fee: 8, reward: { money: 55, rep: 30, items: [{ pot: 'g7', ml: 1000 }] }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c4-12', chapter: 4, type: 'exam', title: 'Tentti: sivellin', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Siveltimellä tehdään se, mihin purkki ei pysty: terävät kirjaimet muraalissa ja rajat telapohjaan.',
    intro: [['raami', 'Sivellin on hidas, mutta se ei valu eikä sumuta. Panimon iso seinä tarvitsee molemmat.']],
    win: [['raami', 'Varma käsi. Ossi lähetti sulle tämän, syvän vihreän emulsion. Se on panimon väri.']],
    lose: [['raami', 'Liikaa maalia siveltimessä. Kasta puoliksi ja pyyhi reunaan.']],
    requires: { missions: ['c4-11'] },
    params: { lesson: 'p5-sivellin', minScore: 68 },
    fee: 8, reward: { money: 55, rep: 30, items: [{ pot: 'c140', ml: 1000 }] }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c4-13', chapter: 4, type: 'tilaus', title: 'Kulttuuripolun aita', giver: 'mirja', client: 'mirja', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Kaupungin kulttuuripolku kulkee pistoraiteen aidan ohi. Mirja Saarela tilaa aitaan kaupungin väreissä työn, joka ohjaa kävelijät kutomolle. Pohja telalla, se on budjetissa.',
    intro: [
      ['mirja', 'Kulttuuritoimi maksaa hyvin, mutta me luetaan briefit tarkasti. Sininen, valkoinen ja keltainen. Ne on Kivisataman värit.'],
      ['mirja', 'Aita on pitkä ja betoni karkeaa. Pohja telalla, kirjaimet purkilla. Me halutaan nähdä, että raha on käytetty viisaasti.'],
      ['raami', 'Ensimmäinen kaupungin tilaus. Tästä se lähtee.'],
    ],
    win: [['mirja', 'Kävelijät kääntyy aidan kohdalla kohti kutomoa. Juuri niin kuin piti. Mä soitan sulle ensi syksynä.']],
    lose: [['mirja', 'Valitettavasti tämä ei vielä täytä kaupungin kriteerejä. Sommittelu hajoaa aidan elementteihin.']],
    requires: { missions: ['c4-10', 'c4-11'], tools: ['tela'] },
    params: {
      wall: 'ratapiha', seed: 4113, theme: 'Nuoli tai sana KUTOMO kaupungin väreissä, telapohjan päällä.',
      client: { name: 'Kivisataman kulttuuritoimi', colors: ['c126', 'g7', 'c102'], size: 'kolme aidan elementtiä, noin 6 x 2 m', minScore: 6.3,
        wants: [['Sommittelu ohjaa katseen kohti kutomoa', 'sommittelu', 6.0], 'Pohja telalla emulsiosta', 'Kaupungin värit selvästi esillä'] },
    },
    constraints: { timeMin: 22, maxColors: 6, useTools: ['roller'] },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 320, rep: 80 }, penalty: { money: 80, rep: 25 },
  },
  {
    id: 'c4-14', chapter: 4, type: 'jury', title: 'Pistoraiteen hall of fame', giver: 'myrsky', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Aidan toinen pää on Tehdaskorttelin hall of fame. Myrsky päättää, kuka sinne pääsee, mutta tällä kertaa tuomaristo arvioi. Flow ratkaisee.',
    intro: [
      ['myrsky', 'Kulttuuripolun aita, ok. Mutta tämä pää on meidän. Tänne ei maalata tilauksesta.'],
      ['myrsky', 'Tee jotain, mitä kukaan ei pyytänyt. Kirjaimet liikkeessä.'],
    ],
    win: [['myrsky', 'Tuo liikkuu. Ei tilaustyötä, ei kylttiä. Sun oma.'], ['', 'Myrsky kirjoittaa tussilla nimesi aidan kulmaan hall of fame -listaan.']],
    lose: [['myrsky', 'Jäykkä. Kirjaimet seisoo kuin ne odottaisi laskua.']],
    requires: { missions: ['c4-09'] },
    params: { wall: 'ratapiha', seed: 4114, minScore: 6.3, criteria: { flow: 6.0 }, theme: 'Vapaa piece omalla tagillasi. Kirjaimet liikkeessä, ei tilaajaa.' },
    constraints: { timeMin: 20, minColors: 3 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 240, rep: 80 }, penalty: { money: 60, rep: 25 },
  },
  {
    id: 'c4-15', chapter: 4, type: 'battle', title: 'Myrsky, toinen erä', giver: 'myrsky', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Myrsky haluaa uusintaottelun kutomon päädyssä. Viisitoista minuuttia. Tällä kertaa hän ei pidättele.',
    intro: [
      ['myrsky', 'Mä kuulin, että Ossi antaa sulle panimon ison seinän. Halla halusi sen myös.'],
      ['myrsky', 'Jos sä voitat mut täällä, mä tuun auttamaan sua sen kanssa. Jos häviät, mä kerron Ossille, että Halla on parempi.'],
    ],
    win: [['myrsky', 'Okei. Mä olin väärässä. Tilaustyö ei tee kädestä varovaista, jos pää on oma.'], ['myrsky', 'Ota tää calli-cap. Mä tuun panimolle maanantaina.']],
    lose: [['myrsky', 'Lähellä. Mutta lähellä ei maalaa panimon seinää.']],
    requires: { missions: ['c4-14', 'c4-12'] },
    params: { rival: 'myrsky', limitMin: 15, mustWin: true },
    estimateCans: [3, 5],
    reward: { money: 240, rep: 120, lossRep: 10, items: [{ cap: 'calli', n: 2 }], flags: { myrskyAlly: true } }, penalty: { money: 30, rep: 25 },
  },
  {
    id: 'c4-16', chapter: 4, type: 'tilaus', title: 'Ruostekuun julkaisu', giver: 'ossi', client: 'kallioportti', district: 'tehdas', spot: 'tehdas-panimo',
    brief: 'Kallioportin syysolut Ruostekuu julkaistaan perjantaina. Ossi haluaa panimon pihaan opasteen ja nimen oluen väreissä. Halla jätti myös tarjouksen.',
    intro: [
      ['ossi', 'Halla kävi täällä eilen. Tarkka luonnos, hyvä hinta. Mutta mä haluan nähdä mitä sä teet ensin.'],
      ['ossi', 'Ruostekuu on tumma oranssi ja vanha valkoinen. Nimen pitää näkyä portille asti. Ei mitään muuta tarvita.'],
      ['halla', 'Onnea. Mä tulen katsomaan kun valmis.'],
    ],
    win: [['ossi', 'Siinä se on. Iso seinä on sun, jos haluat sen.'], ['halla', 'Hyvä. Mä en sano sitä usein.']],
    lose: [['ossi', 'Nimi hukkuu. Mä annan sulle vielä yhden mahdollisuuden ennen kuin soitan Hallalle.']],
    requires: { missions: ['c4-07'] },
    params: {
      wall: 'render', seed: 4116, theme: 'Sana RUOSTEKUU isosti ja selkeästi pihan rapattuun seinään.',
      client: { name: 'Kallioportin panimo', colors: ['c107', 'g6'], size: 'pihan pääty portilta katsottuna, noin 4 x 2,5 m', minScore: 6.3,
        wants: [['Nimi näkyy portille asti', 'muoto', 6.0], 'Ruosteen ja syksyn tunnelma', 'Ei muuta tekstiä kuin oluen nimi'] },
    },
    constraints: { timeMin: 18, maxColors: 5 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 280, rep: 70 }, penalty: { money: 70, rep: 20 },
  },

  // ---------- finaali ----------
  {
    id: 'c4-finale', chapter: 4, type: 'tilaus', title: 'Panimon iso seinä', giver: 'ossi', client: 'kallioportti', district: 'tehdas', spot: 'tehdas-panimo', finale: true,
    brief: 'Kallioportin panimon koko sisäpihan seinä. Telapohja, siveltimellä tehdyt rajat ja kultaiset kirjaimet. Kymmenen vuoden työ, josta koko kortteli puhuu. Myrsky lupasi tulla.',
    intro: [
      ['ossi', 'Panimo täyttää kymmenen vuotta. Mä haluan seinän, joka on täällä vielä kun me täytetään kaksikymmentä.'],
      ['ossi', 'Syvä vihreä pohja, kultaiset kirjaimet, valkoiset valot. Mä maksan kullan, sä laitat sen oikeisiin paikkoihin.'],
      ['myrsky', 'Mä tein kehyksen luonnoksen. Sä teet kirjaimet. Älä katso mua, katso seinää.'],
      ['raami', 'Pohja telalla, rajat siveltimellä, kirjaimet purkilla. Laske emulsio ja kulta ennen kuin aloitat. Kulta on kallista.'],
    ],
    win: [
      ['ossi', 'Kymmenen vuotta ja nyt meillä on seinä, joka näyttää siltä kuin me oltais oltu täällä aina.'],
      ['myrsky', 'Hyvä kehys, parempi sisältö. Tehdaskortteli on nyt vähän sunkin.'],
      ['raami', 'Tehdaskortteli on nähty. Seuraavaksi Torikatu. Siellä sua katsoo koko kaupunki.'],
    ],
    lose: [['ossi', 'Ei vielä. Seinä odottaa, ja niin mäkin.'], ['raami', 'Iso seinä armahtaa vähemmän. Suunnittele, hengitä, laske.']],
    requires: { routeKey: true, missions: ['c4-16', 'c4-13', 'c4-15', 'c4-12'], rank: 3, tools: ['tela', 'sivellin'] },
    params: {
      wall: 'render', seed: 4199, theme: 'KALLIOPORTTI tai oma tagisi koko sisäpihan seinään: telapohja, siveltimen rajat, kultaiset kirjaimet.',
      client: { name: 'Kallioportin panimo, 10 vuotta', colors: ['m1', 'c140', 'g7'], size: 'koko sisäpihan seinä, noin 8 x 4 m', minScore: 6.5,
        wants: [['Kokonaisuus kantaa koko seinän', 'sommittelu', 6.0], ['Siistit rajat ja puhtaat kultareunat', 'tekniikka', 6.0], 'Syvä vihreä pohja telalla', 'Rajat ja kehys siveltimellä'] },
    },
    constraints: { timeMin: 28, minColors: 3, maxColors: 7, useTools: ['roller', 'brush'] },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 650, rep: 180, items: [{ can: 'm1', line: 'chrome', n: 2 }, { cap: 'superfat', n: 2 }], flags: { panimoSeina: true } }, penalty: { money: 160, rep: 50 },
  },

  // ---------- tyylikoulun lisätentit (valinnaiset) ----------
  {
    id: 'c4-s1', chapter: 4, type: 'exam', title: 'Tyylikoulu: bevel', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio', optional: true,
    brief: 'Viistetyt reunat, kuin kirjaimet olisi hiottu metallista. Tyylikoulun koe omalla tagillasi.',
    intro: [['raami', 'Bevel näyttää kalliilta. Siksi panimot ja kirjakaupat tykkää siitä.']],
    win: [['raami', 'Kaksi valoa, kaksi varjoa. Siistiä.']],
    lose: [['raami', 'Viisteet eri levyisiä. Mittaa silmällä ennen kuin vedät.']],
    requires: { missions: ['c4-02'] },
    params: { lesson: 's-bevel', minScore: 70 },
    fee: 6, reward: { money: 35, rep: 18 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c4-s2', chapter: 4, type: 'exam', title: 'Tyylikoulu: kuutio', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio', optional: true,
    brief: 'Kirjaimet kuution pinnoilla. Tyylikoulun koe, jota Myrsky kutsuu "arkkitehtien tagiksi".',
    intro: [['myrsky', 'Kuutio on sääntöjä. Kun osaat säännöt, voit rikkoa ne.']],
    win: [['myrsky', 'Kolme pintaa, yksi valo. Okei, arkkitehti.']],
    lose: [['raami', 'Perspektiivi karkaa. Katoamispiste ensin, kirjaimet sitten.']],
    requires: { missions: ['c4-02', 'c4-06'] },
    params: { lesson: 's-kuutio', minScore: 70 },
    fee: 6, reward: { money: 35, rep: 18 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c4-s3', chapter: 4, type: 'exam', title: 'Tyylikoulu: glitch', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio', optional: true,
    brief: 'Kirjaimet kuin rikkinäisellä näytöllä. Leenan studioiden mediataiteilijat haluavat nähdä, osaatko sen.',
    intro: [['aho', 'Kakkoskerroksen porukka tekee videoteoksia. Ne sanoo, että glitch on tämän vuoden kieli.']],
    win: [['aho', 'Ne halusi tietää, milloin sä teet sen heidän oveensa.']],
    lose: [['raami', 'Glitch on tarkkaa kaaosta. Siirrä palat yhtä paljon.']],
    requires: { missions: ['c4-09'] },
    params: { lesson: 's-glitch', minScore: 70 },
    fee: 6, reward: { money: 35, rep: 18 }, penalty: { money: 0, rep: 0 },
  },
].map(withBrief));
