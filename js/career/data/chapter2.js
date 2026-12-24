import { registerMissions } from '../missions.js';
import { registerSpot, registerNpc, SPOT_BY_ID } from '../world.js';

// Chapter 2: Seinän kieli (Ratavarsi). 15 story missions + 2 optional style-school exams.
// Format: see chapter1.js and js/career/missions.js. Line format [npcId, 'text'], '' = narrator.
// Arc: the tunnel is buffed every Monday, so a piece only speaks for a week. Halla and
// Kylmä Sivu own the tunnel's best spots. Utu (KSV's newest) tests the player, Kiisu wants
// the same jam slot, the museum and the builder pay for real work, and the chapter ends
// on the tunnel's long wall with Halla watching.

// new surfaces in Ratavarsi (the wall pack added ratapiha and kaappi)
if (!SPOT_BY_ID['rata-ratapiha']) registerSpot('ratavarsi', { id: 'rata-ratapiha', name: 'Ratapihan betoniaita', wall: 'ratapiha', dx: -50, dy: -38, blurb: 'Pitkä betoniaita ratapihan laidalla. Kylmä Sivu on maalannut sen melkein kokonaan.' });
if (!SPOT_BY_ID['rata-kaappi']) registerSpot('ratavarsi', { id: 'rata-kaappi', name: 'Asemanseudun sähkökaappi', wall: 'kaappi', dx: 55, dy: 22, blurb: 'Kaupunki antoi asemanseudun sähkökaapit writereille. Pieni pinta, iso yleisö.' });

// people of chapter 2 (fictional)
registerNpc({ id: 'leena', name: 'Leena Hiekkala', role: 'Rautatiemuseon kuraattori', color: '#c98a5a', bio: 'Tuntee jokaisen museovaunun ruuvin. Haluaa, että vanha rautatie näkyy taas kaupungissa.' });
registerNpc({ id: 'kannas', name: 'Pertti Kannas', role: 'Työnjohtaja, Ratavarren Asunnot', color: '#ff8a1e', bio: 'Rakennuttajan työnjohtaja. Kypärä vinossa, kahvi termarissa ja aikataulu aina myöhässä.' });

const G = { hanskat: 1 };

registerMissions([
  {
    id: 'c2-01', chapter: 2, type: 'exam', title: 'Tentti: hollow tunnelin tapaan', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Raami tuli katsomaan tunnelia kanssasi. Täällä hollow on perusta: puhdas fill, varma outline ja ei yhtään epäröintiä.',
    intro: [['raami', 'Tervetuloa Ratavarteen. Täällä kukaan ei kysy sun nimeä, ne lukee sen seinästä.'], ['raami', 'Ennen kuin saat vuoron, näytä että hollow on kunnossa. Tunneli ei anna anteeksi löysää outlinea.']],
    win: [['raami', 'Noin. Nyt sä puhut tunnelin kieltä. Vähän murtaen, mutta puhut.']],
    lose: [['raami', 'Outline vapisee. Täällä se näkyy sadan metrin päähän. Uudestaan.']],
    params: { lesson: 'p2-hollow', minScore: 65 },
    fee: 6, reward: { money: 18, rep: 16 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-02', chapter: 2, type: 'jury', title: 'Viikon seinä', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Pyörätunneli buffataan joka maanantai. Kulttuuritoimi jakaa ruudut, ja sinä sait ensimmäisen. Tunnelissa on huono ilmanvaihto, joten hengityssuojain on pakollinen.',
    intro: [['mirja', 'Tunneli on kaupungin virallinen seinä. Saat ruudun viikoksi. Maanantaina telat tulee ja kaikki on taas valkoista.'], ['raami', 'Suojain naamalle. Tunnelissa maalisumu jää ilmaan, ja sun keuhkot on ainoat mitä sulla on.'], ['', 'Tunnelin toisessa päässä joku nojaa seinään ja katsoo. Pitkä takki, kylmänsininen pipo.']],
    win: [['mirja', 'Tämä saa olla viikon. Ihmiset pyöräilee tästä ohi ja hidastaa. Se on hyvä merkki.'], ['halla', 'Ihan siisti. Katsotaan, mitä teet kun on kiire.']],
    lose: [['raami', 'Seinä ehti kuivua ennen kuin sä päätit, mitä teet. Suunnittele etukäteen.'], ['halla', 'Maanantaina tuo on poissa. Ehkä hyvä niin.']],
    requires: { missions: ['c2-01'], tools: ['suojain'] },
    params: { wall: 'underpass', seed: 1201, minScore: 5.0, criteria: { tekniikka: 4.5 }, theme: 'Hollow omalla tagillasi tunnelin ruutuun. Puhdas outline, ei valumia.' },
    constraints: { timeMin: 12, minColors: 2, maxColors: 3 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 50, rep: 32 }, penalty: { money: 12, rep: 10 },
  },
  {
    id: 'c2-03', chapter: 2, type: 'exam', title: 'Tentti: kuplakirjaimet', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Ratavarressa throw-upit menee kuplina. Pyöreät, pulleat ja päällekkäin. Raami vetää tentin tunnelin suulla.',
    intro: [['raami', 'Kupla on rytmiä. Jokainen kirjain nojaa seuraavaan, mutta kukaan ei kaadu.']],
    win: [['raami', 'Pulleat ja painavat. Tuolla tavalla nää on täällä aina tehty.']],
    lose: [['raami', 'Liian kulmikasta. Ajattele ilmapalloja, ei tiiliä.']],
    requires: { missions: ['c2-01'] },
    params: { lesson: 'p2-kuplat', minScore: 66 },
    fee: 6, reward: { money: 20, rep: 18 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-04', chapter: 2, type: 'battle', title: 'Utu ja sähkökaappi', giver: 'utu', district: 'ratavarsi', spot: 'rata-kaappi',
    brief: 'Utu on Kylmä Sivun uusin jäsen ja Hallan lähettämä. Asemanseudun sähkökaappi, kuusi minuuttia, kaappi jaetaan keskeltä.',
    intro: [['utu', '...'], ['utu', 'Halla sanoi, että mä katson sut. Mä en puhu paljon. Maalataan.'], ['raami', 'Utu on nopea throw-upeissa. Älä yritä olla nopeampi. Ole siistimpi.']],
    win: [['utu', 'Hm. Mä kerron sille.'], ['', 'Utu nyökkää kerran ja kävelee pois. Myöhemmin näet hänen tekstaavan jollekulle pitkään.']],
    lose: [['utu', 'Liian hidas. Halla ei tykkää hitaista.']],
    requires: { missions: ['c2-03'] },
    params: { rival: 'utu', limitMin: 6, mustWin: true, wall: 'kaappi', seed: 1204 },
    estimateCans: [1, 2], consumes: G,
    reward: { money: 65, rep: 40, lossRep: 6 }, penalty: { money: 10, rep: 12 },
  },
  {
    id: 'c2-05', chapter: 2, type: 'keikka', title: 'Maanantain buffaus', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Kulttuuritoimi maksaa pienen palkan, kun autat telaamaan tunnelin valkoiseksi. Ei omaa maalia, vain tela ja kaupungin emulsio.',
    requires: { missions: ['c2-02'] }, repeat: true, cooldown: 2,
    params: {
      goal: 'Telaa tunneli valkoiseksi uutta viikkoa varten',
      scene: [
        ['', 'Kello on seitsemän aamulla. Telaat viikon työt valkoiseksi yksi kerrallaan, myös omasi.'],
        ['mirja', 'Tämä on tunnelin hinta. Kaikki häviää, ja siksi kaikki maalaa parhaansa.'],
        ['', 'Yhden ruudun kohdalla huomaat, että joku on jo pessyt sen. Siinä oli Kylmä Sivun kappale. Halla buffaa omansa itse.'],
        ['mirja', 'Tässä palkka. Ensi maanantaina taas?'],
      ],
      after: 'Tunneli on taas valkoinen.',
    },
    reward: { money: 10, rep: 1 },
  },
  {
    id: 'c2-06', chapter: 2, type: 'tilaus', title: 'Museon vaunu', giver: 'leena', client: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Rautatiemuseon kuraattori haluaa vanhan Rannikkoradan nimen takaisin vaunun kylkeen. Museon värit ovat viininpunainen ja kerma. Museo maksaa hyvin, mutta vain siististä jäljestä.',
    intro: [['leena', 'Tämä vaunu ajoi Rannikkoradalla neljäkymmentä vuotta. Nyt se seisoo, mutta sen pitäisi näyttää siltä, että se voisi lähteä huomenna.'], ['leena', 'Viininpunainen ja kerma. Ne on radan värit, niistä en jousta.'], ['raami', 'Metalli on liukas. Ohuet kerrokset tai valumat vie koko palkkion.']],
    win: [['leena', 'Juuri tuollainen. Vanhat ratamiehet tulee itkemään tämän eteen, lupaan sen.'], ['raami', 'Sä teit työtä, josta maksetaan. Muista tämä tunne.']],
    lose: [['leena', 'Valumat näyttää ruosteelta. Se ei ole sitä, mitä haettiin.']],
    requires: { missions: ['c2-02'] },
    params: { wall: 'wagon', seed: 1206, minScore: 5.5, criteria: { tekniikka: 5.0 }, theme: 'Iso sana RANNIKKO tai oma nimesi radan tyylillä vaunun kylkeen.', client: { name: 'Ratavarren rautatiemuseo', wants: ['Viininpunainen ja kerma', 'Rauhallinen, vanhan radan henki', 'Ei valumia metallissa'] } },
    constraints: { timeMin: 18, requireColors: ['c111', 'g6'], maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 105, rep: 42, items: [{ can: 'c111', line: 'gloss', n: 1 }] }, penalty: { money: 26, rep: 12 },
  },
  {
    id: 'c2-07', chapter: 2, type: 'exam', title: 'Tentti: kaksivärinen throw-up', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Kaksi väriä fillissä ja terävä raja keskellä. Halla tekee näitä silmät kiinni, sinä teet ne silmät auki.',
    intro: [['raami', 'Kaksivärinen fill on se, mistä tunnelissa erottaa toyn ja writerin.'], ['raami', 'Raja tehdään yhdellä varmalla vedolla. Ei sahata.']],
    win: [['raami', 'Terävä raja. Halla näki tuon, usko pois.']],
    lose: [['raami', 'Raja on sumea. Lähemmäs seinää rajavedossa.']],
    requires: { missions: ['c2-04'] },
    params: { lesson: 'p2-throw2', minScore: 68 },
    fee: 8, reward: { money: 22, rep: 20 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-08', chapter: 2, type: 'jury', title: 'Kylmän Sivun aukko', giver: 'halla', district: 'ratavarsi', spot: 'rata-ratapiha',
    brief: 'Kylmä Sivu on maalannut ratapihan betoniaidan, paitsi yhden elementin. Se on jätetty tyhjäksi sinulle. Kukaan ei sano sitä ääneen, mutta kaikki tietää, että se on koe.',
    intro: [['halla', 'Me jätetään aina yksi elementti auki. Se on se, jonka joku ansaitsee.'], ['halla', 'Me ei mennä kenenkään päälle. Sä et mene meidän päälle. Elementin raja on raja.'], ['raami', 'Kolme väriä, kaksivärinen fill ja kunnon outline. Näytä niille sama kuin mulle tentissä.']],
    win: [['halla', 'Se kelpaa. Se saa jäädä.'], ['utu', 'Mä sanoin.']],
    lose: [['halla', 'Me buffataan tuo huomenna ja jätetään elementti taas auki. Ehkä jollekin toiselle.']],
    requires: { missions: ['c2-07'] },
    params: { wall: 'ratapiha', seed: 1208, minScore: 5.5, criteria: { muoto: 5.0 }, theme: 'Kaksivärinen throw-up yhteen aidan elementtiin. Pysy omassa ruudussasi.' },
    constraints: { timeMin: 14, minColors: 3, maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 65, rep: 38 }, penalty: { money: 16, rep: 11 },
  },
  {
    id: 'c2-09', chapter: 2, type: 'battle', title: 'Kiisun aita', giver: 'kiisu', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Kiisu haluaa saman Tunnelijamin paikan kuin sinä. Ratkaistaan se työmaa-aidalla. Kahdeksan minuuttia.',
    intro: [['kiisu', 'Tunnelijamiin otetaan neljä. Kolme on jo valittu. Arvaa kuka on neljäs?'], ['kiisu', 'Vihje: se en ole sinä.'], ['raami', 'Kiisulla on kalligrafiakäsi. Älä lähde kilpailemaan kiemuroilla. Pidä omasi.']],
    win: [['kiisu', 'No niin. Ota se paikka sitten. Mutta Satamassa mä tuun takaisin.']],
    lose: [['kiisu', 'Nähdään Tunnelijamissa. Tai siis, mä näen sut yleisössä.']],
    requires: { missions: ['c2-07'] },
    params: { rival: 'kiisu', limitMin: 8, mustWin: true, wall: 'wood', seed: 1209 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 75, rep: 48, lossRep: 6 }, penalty: { money: 12, rep: 14 },
  },
  {
    id: 'c2-10', chapter: 2, type: 'jam', title: 'Tunnelijam', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Kerran vuodessa tunnelia ei buffata maanantaina. Neljä writeriä, koko tunnelin pituus ja kymmenen minuuttia. Kahden parhaan työt jäävät seinään kuukaudeksi.',
    intro: [['mirja', 'Tämä on tunnelin juhla. Kaksi parasta saa pitää seinänsä kuukauden. Muut buffataan maanantaina.'], ['halla', 'Mä en maalaa tänään. Mä katson.'], ['raami', 'Pysy omassa slotissa. Jamissa naapurin puolelle meneminen on pahempaa kuin huono kirjain.']],
    win: [['mirja', 'Kuukausi! Sun nimi on tunnelissa kuukauden. Moni ei saa sitä koskaan.'], ['halla', 'Hm. Ei huono. Ei hyvä vielä, mutta ei huono.']],
    lose: [['mirja', 'Maanantaina telat. Ensi vuonna uusi yritys.'], ['halla', 'Jam on eri asia kuin vuoro. Siinä pitää kestää naapurit.']],
    requires: { missions: ['c2-09'], tools: ['suojain'] },
    params: { wall: 'underpass', seed: 1210, writers: ['kiisu', 'utu', 'poro'], limitMin: 10, theme: '', place: 2, level: 'rento' },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 80, rep: 50, lossRep: 8 }, penalty: { money: 20, rep: 15 },
  },
  {
    id: 'c2-11', chapter: 2, type: 'tilaus', title: 'Rakennuttajan aita', giver: 'kannas', client: 'kannas', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Ratavarren Asunnot rakentaa radan varteen ja haluaa työmaa-aitaan jotain parempaa kuin varoituskyltit. Firman värit ovat oranssi ja musta. Työnjohtaja Kannas maksaa, kun asukkaat tykkää.',
    intro: [['kannas', 'Tää aita seisoo täällä kaksi vuotta. Mä en jaksa katsoa harmaata vaneria kahta vuotta.'], ['kannas', 'Oranssia ja mustaa. Ja jotain, mikä sanoo, että tänne tulee koteja eikä vankilaa.'], ['raami', 'Puu imee maalia. Laske purkit tarkkaan ennen kuin lähdet.']],
    win: [['kannas', 'Kas. Naapurin mummo kävi kiittämässä. Mua ei ole koskaan kiitetty tällä työmaalla.']],
    lose: [['kannas', 'Hmm. Tämä näyttää vähän keskeneräiseltä. Ja keskeneräistä mulla on täällä jo tarpeeksi.']],
    requires: { missions: ['c2-08'] },
    params: { wall: 'wood', seed: 1211, minScore: 5.5, criteria: { sommittelu: 5.0 }, theme: 'Iso, iloinen kappale aitaan: oma nimesi tai sana KOTI.', client: { name: 'Ratavarren Asunnot', wants: ['Oranssi ja musta', 'Iloinen ja kaukaa luettava', 'Ei mitään synkkää'] } },
    constraints: { timeMin: 20, requireColors: ['c106', 'g0'], minColors: 3, maxColors: 5 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 115, rep: 45 }, penalty: { money: 28, rep: 13 },
  },
  {
    id: 'c2-12', chapter: 2, type: 'exam', title: 'Tentti: blockbuster', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Pitkä seinä tarvitsee kirjaimet, jotka näkyy junaan asti. Blockbuster: suorat, leveät ja tiiviit.',
    intro: [['raami', 'Tunnelin pitkälle seinälle ei mennä kuplilla. Sinne mennään blokeilla.'], ['raami', 'Teippi on sun kaveri. Suora reuna ei ole huijaamista.']],
    win: [['raami', 'Nyt sulla on kirjaimet pitkälle seinälle. Halla tietää sen jo.']],
    lose: [['raami', 'Blokit kallistuu. Tarkista pystyt ennen filliä.']],
    requires: { missions: ['c2-08'] },
    params: { lesson: 'p3-block', minScore: 70 },
    fee: 10, reward: { money: 26, rep: 24 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-13', chapter: 2, type: 'jury', title: 'Museon yövaunu', giver: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Museon yöaukiolo. Vaunun toinen kylki on vapaa, ja Leena antaa sen sinulle ilman briefiä. Yleisö kulkee ohi lyhdyt kädessä.',
    intro: [['leena', 'Tällä kertaa ei värejä minulta. Maalaa mitä haluat. Kunhan se näyttää hyvältä lyhdyn valossa.'], ['raami', 'Vapaa kylki on vaikeampi kuin brief. Kukaan ei kerro, milloin olet valmis.']],
    win: [['leena', 'Lapset istui vaunun edessä puoli tuntia. Se on museossa ennätys.'], ['raami', 'Sä teit tuon ilman, että kukaan käski. Se on writerin merkki.']],
    lose: [['leena', 'Tämä jäi vähän puolitiehen. Ehkä ensi aukiolossa.']],
    requires: { missions: ['c2-06', 'c2-12'] },
    params: { wall: 'wagon', seed: 1213, minScore: 5.8, criteria: { omap: 5.0 }, theme: 'Vapaa piece vaunun kylkeen. Blokit, kuplat tai kaksivärinen, kunhan se kantaa.' },
    constraints: { timeMin: 16, minColors: 3, maxColors: 5 },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 70, rep: 42 }, penalty: { money: 18, rep: 12 },
  },
  {
    id: 'c2-14', chapter: 2, type: 'battle', title: 'Halla', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Halla haastaa. Ei voittaakseen, vaan nähdäkseen, kestätkö. Kymmenen minuuttia tunnelissa. Riittää, että pisteesi ovat vähintään 5,5.',
    intro: [['halla', 'Mä en odota, että sä voitat. Mä haluan nähdä, mitä sä teet kun mä olen vieressä.'], ['halla', 'Puolikas tunnelia kummallekin. Kymmenen minuuttia.'], ['raami', 'Älä katso sen puolelle. Joka kerta kun katsot, menetät sekunnin.']],
    win: [['halla', 'Sä et lähtenyt paniikkiin. Harva ei lähde.'], ['halla', 'Pitkä seinä on sun, jos haluat sen. Mä tuun katsomaan.']],
    lose: [['halla', 'Sä katsoit mun puolelle koko ajan. Katso omaasi.']],
    requires: { missions: ['c2-09', 'c2-12'], tools: ['suojain'] },
    params: { rival: 'halla', limitMin: 10, mustWin: false, minScore: 5.5, wall: 'underpass', seed: 1214 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 95, rep: 65, lossRep: 10 }, penalty: { money: 15, rep: 18 },
  },
  {
    id: 'c2-finale', chapter: 2, type: 'jury', title: 'Tunnelin pitkä seinä', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli', finale: true,
    brief: 'Tunnelin pitkä seinä on Ratavarren suurin vapaa pinta, ja sen saa vain yhdeksi viikoksi kerrallaan. Tällä viikolla se on sinun. Halla seisoo tunnelin suulla.',
    intro: [['mirja', 'Pitkä seinä on sun tämän viikon. Koko kaupunki pyöräilee tästä töihin.'], ['halla', 'Mä en sano mitään ennen kuin olet valmis.'], ['raami', 'Blokit, kaksi väriä fillissä, kunnon outline. Laske purkit ja pidä suojain päässä loppuun asti.']],
    win: [['halla', 'Sä puhut nyt seinän kieltä. Satamassa nähdään.'], ['raami', 'Maanantaina se buffataan, mutta kaikki jotka näki sen, muistaa. Ja Satama Jamista soitettiin jo.']],
    lose: [['halla', 'Ei vielä. Seinä ei ollut sun.'], ['raami', 'Seinä tulee takaisin ensi viikolla. Sä myös.']],
    requires: { missions: ['c2-11', 'c2-13', 'c2-14'], rank: 1, tools: ['suojain'] },
    params: { wall: 'underpass', seed: 1215, minScore: 6.0, criteria: { muoto: 5.5, tekniikka: 5.5 }, theme: 'Blockbuster tai kaksivärinen piece omalla tagillasi koko pitkän seinän mitalta.' },
    constraints: { timeMin: 22, minColors: 3, maxColors: 5 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 140, rep: 85, items: [{ can: 'g0', line: 'gloss', n: 2 }, { cap: 'superfat', n: 1 }], flags: { tunneliSeina: true, hallaNakee: true } }, penalty: { money: 35, rep: 25 },
  },

  // optional style-school exams (lesson packs): extra rep for players who want more
  {
    id: 'c2-x1', chapter: 2, type: 'exam', title: 'Tyylikoulu: one-liner', giver: 'utu', district: 'ratavarsi', spot: 'rata-kaappi', optional: true,
    brief: 'Utu näyttää jotain, mitä hän ei näytä kenellekään: koko tagi ja throw-up yhdellä vedolla. Purkki ei nouse kertaakaan.',
    intro: [['utu', 'Yksi veto. Jos nostat, aloitat alusta.']],
    win: [['utu', 'Hyvä.'], ['', 'Se on Utulta pitkä puhe.']],
    lose: [['utu', 'Nostit.']],
    requires: { missions: ['c2-04'] },
    params: { lesson: 's-oneliner', minScore: 68 },
    fee: 5, reward: { money: 15, rep: 14 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-x2', chapter: 2, type: 'exam', title: 'Tyylikoulu: sadekirjaimet', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli', optional: true,
    brief: 'Tunnelin katosta tippuu vettä aina. Raami opettaa tekemään valumista tyylin: palkit fat capilla ja hallitut valumat alas.',
    intro: [['raami', 'Valuma on virhe vain silloin, kun et päättänyt sitä itse.']],
    win: [['raami', 'Sade, joka ei kastele. Tuo on tunnelin oma tyyli.']],
    lose: [['raami', 'Valumat karkasi. Pidä purkki paikallaan ja laske kolmeen.']],
    requires: { missions: ['c2-12'] },
    params: { lesson: 's-sade', minScore: 66 },
    fee: 6, reward: { money: 18, rep: 15 }, penalty: { money: 0, rep: 0 },
  },
]);
