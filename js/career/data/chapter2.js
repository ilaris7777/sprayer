import { registerMissions } from '../missions.js';
import { registerSpot, registerNpc, SPOT_BY_ID } from '../world.js';
import { onCareer } from '../state.js';
import '../lastresult.js'; // conditions { last }, { fails }, { firstTry }

// Chapter 2: Seinän kieli (Ratavarsi). 15 story missions + 2 optional style-school exams.
// Format: see chapter1.js and js/career/missions.js. Line format [npcId, 'text', when?], '' = narrator.
// Arc: the tunnel is buffed every Monday, so a piece only speaks for a week. Halla and
// Kylmä Sivu own the tunnel's best spots. Utu (KSV's newest) tests the player, Kiisu wants
// the same jam slot, the museum and the builder pay for real work, and the chapter ends
// on the tunnel's long wall with Halla watching.
// What the player did with the first tunnel wall (c2-v1) comes back in c2-04, 06, 08, 09 and in the finale.
// The small old tag that nobody buffs is seen in c2-v1 and on the second Monday (the chain sk-tagi tells its story).

// new surfaces in Ratavarsi (the wall pack added ratapiha and kaappi)
if (!SPOT_BY_ID['rata-ratapiha']) registerSpot('ratavarsi', { id: 'rata-ratapiha', name: 'Ratapihan betoniaita', wall: 'ratapiha', dx: -50, dy: -38, blurb: 'Pitkä betoniaita ratapihan laidalla. Kylmä Sivu on maalannut sen melkein kokonaan.' });
if (!SPOT_BY_ID['rata-kaappi']) registerSpot('ratavarsi', { id: 'rata-kaappi', name: 'Asemanseudun sähkökaappi', wall: 'kaappi', dx: 55, dy: 22, blurb: 'Kaupunki antoi asemanseudun sähkökaapit writereille. Pieni pinta, iso yleisö.' });

// people of chapter 2 (fictional)
registerNpc({ id: 'leena', name: 'Leena Hiekkala', role: 'Rautatiemuseon kuraattori', color: '#c98a5a', bio: 'Tuntee jokaisen museovaunun ruuvin. Haluaa, että vanha rautatie näkyy taas kaupungissa.' });
registerNpc({ id: 'kannas', name: 'Pertti Kannas', role: 'Työnjohtaja, Ratavarren Asunnot', color: '#ff8a1e', bio: 'Rakennuttajan työnjohtaja. Kypärä vinossa, kahvi termarissa ja aikataulu aina myöhässä.' });

// Two things the runner does not remember: the third Monday shift brings Halla one step closer,
// and a real win over her in c2-14 (points alone are enough to pass) is remembered in c3-15.
onCareer((career) => {
  career.on('count', ({ id, value }) => { if (id === 'telaus' && value === 3) career.addRel('halla', 1); });
  career.on('result', (out) => { if (out.m.id === 'c2-14' && out.ok && out.res.extra?.res === 'win' && !career.flag('hallaVoitettu')) { career.flag('hallaVoitettu', true); career.save(); } });
});

const G = { hanskat: 1 };

registerMissions([
  {
    id: 'c2-01', chapter: 2, type: 'exam', title: 'Tentti: hollow tunnelin tapaan', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Raami tuli katsomaan tunnelia kanssasi. Täällä hollow on perusta: puhdas fill, varma outline ja ei yhtään epäröintiä.',
    intro: [
      ['raami', 'Tervetuloa Ratavarteen. Täällä kukaan ei kysy sun nimeä, ne lukee sen seinästä.'],
      ['raami', 'Se sun Haaralan seinä on muuten vieläkin puhtaana. Kukaan ei ole koskenut siihen. Se on kehu.', { score: { 'c1-13': 6.8 } }],
      ['raami', 'Haaralassa sulla meni monta lauantaita. Hyvä. Nyt sä tiedät, miltä jatkaminen tuntuu.', { fails: { 'c1-13': 2 }, not: { score: { 'c1-13': 6.8 } } }],
      ['raami', 'Ennen kuin saat vuoron, näytä että hollow on kunnossa. Tunneli ei anna anteeksi löysää outlinea.'],
    ],
    win: [['raami', 'Noin. Nyt sä puhut tunnelin kieltä. Vähän murtaen, mutta puhut.']],
    lose: [
      ['raami', 'Outline vapisee. Täällä se näkyy sadan metrin päähän. Uudestaan.', { last: ['close', 'miss'] }],
      ['raami', 'Nyt sä huusit tunneliin, ja tunneli kysyi, mitä sä sanoit. Rauhassa uudestaan.', { last: 'far' }],
      ['raami', 'Tunneli on satakaksikymmentä metriä pitkä. Sä kävelit siitä kymmenen.', { last: ['quit', 'time'] }],
    ],
    params: { lesson: 'p2-hollow', minScore: 65 },
    fee: 6, reward: { money: 18, rep: 16 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-02', chapter: 2, type: 'jury', title: 'Viikon seinä', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Pyörätunneli buffataan joka maanantai. Kulttuuritoimi jakaa ruudut, ja sinä sait ensimmäisen. Tunnelissa on huono ilmanvaihto, joten hengityssuojain on pakollinen.',
    intro: [
      ['mirja', 'Tunneli on kaupungin virallinen seinä. Saat ruudun viikoksi. Maanantaina telat tulee ja kaikki on taas valkoista.'],
      ['mirja', 'Sannin suosituskirjeessä oli kolme lausetta ja makkaran kuva. Mä menin lauseiden mukaan.', { not: { any: [{ fails: { 'c2-02': 1 } }, { score: { 'c1-10': 7 } }] } }],
      ['mirja', 'Mä ajan joka aamu Haaralassa yhden sinisen oven ohi. Eilen mä pysähdyin katsomaan, kenen nimi siinä on.', { score: { 'c1-10': 7 }, not: { fails: { 'c2-02': 1 } } }],
      ['raami', 'Suojain naamalle. Tunnelissa maalisumu jää ilmaan, ja sun keuhkot on ainoat mitä sulla on.'],
      ['', 'Tunnelin toisessa päässä joku nojaa seinään ja katsoo. Pitkä takki, kylmänsininen pipo.'],
    ],
    win: [
      ['mirja', 'Tämä saa olla viikon. Ihmiset pyöräilee tästä ohi ja hidastaa. Se on hyvä merkki.'],
      ['mirja', 'Yksi pysähtyi keskelle tunnelia. Multa kysyttiin, onko se liikennevahinko.', { last: { min: 6.8 } }],
      ['halla', 'Ihan siisti. Katsotaan, mitä teet kun on kiire.'],
    ],
    lose: [
      ['raami', 'Seinä ehti kuivua ennen kuin sä päätit, mitä teet. Suunnittele etukäteen.', { last: ['miss', 'far'] }],
      ['raami', 'Muuten hyvä, mutta tunneli on tarkka. Kaksi tai kolme väriä ja outline, joka pysyy pystyssä.', { last: 'rule' }],
      ['halla', 'Maanantaina tuo on poissa. Ehkä hyvä niin.', { last: ['miss', 'far'] }],
      ['halla', 'Melkein. Täällä se on sama kuin ei.', { last: ['close', 'rule'] }],
      ['mirja', 'Ruutu jäi auki. Joku lapsi piirsi siihen liidulla kissan. Se on ihan hyvä kissa.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-01'], tools: ['suojain'] },
    params: { wall: 'underpass', seed: 1201, minScore: 5.0, criteria: { tekniikka: 4.5 }, theme: 'Hollow omalla tagillasi tunnelin ruutuun. Puhdas outline, ei valumia.' },
    constraints: { timeMin: 12, minColors: 2, maxColors: 3 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 50, rep: 32 }, penalty: { money: 12, rep: 10 },
  },
  {
    id: 'c2-v1', chapter: 2, type: 'valinta', title: 'Maanantain valinta', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Maanantaina tunneli telataan taas valkoiseksi. Sinun seinäsi on siinä vielä yhden yön.',
    params: {
      goal: 'Päätä, mitä teet ensimmäiselle tunneliseinällesi',
      ask: 'Mitä teet seinälle ennen maanantaita?',
      scene: [
        ['', 'Sunnuntai-ilta. Tunnelissa haisee kostea betoni ja vähän sinun maalisi.'],
        ['', 'Suulla on pieni messinkilaatta. Nimi on kulunut pois, mutta alta erottaa: piti tämän auki.', { meta: { ending: 'tunneli' } }],
        ['mirja', 'Huomenna tulee tela. Se ei ole henkilökohtaista, se on maanantai.'],
        ['', 'Nurkassa on yksi pieni vanha tagi. Valkoinen maali kiertää sen joka puolelta, kerros kerroksen päällä.'],
        ['mirja', 'Tuota ei buffata. Mä kysyin kerran miksi. Ohjeessa lukee: älä kysy.'],
        ['mirja', 'Sun seinä sen sijaan. Mä voin ottaa siitä kuvan kaupungin esitteeseen. Tai sitten sä et halua mitään jälkeä.'],
      ],
      options: [
        { id: 'kuva', name: 'Anna Mirjan kuvata se', short: 'KUVA', color: '#9be564', body: ['Seinä katoaa, mutta kuva jää kaupungille.'],
          set: { lean: { muraali: 1, valo: 1 }, rel: { mirja: 2 } }, line: 'Kuva menee kaupungin esitteeseen.',
          after: [['mirja', 'Hieno. Mä laitan sun nimen alle. Pienellä, mutta kuitenkin.'], ['raami', 'Ensimmäinen kuva lehdessä. Leikkaa se talteen.']] },
        { id: 'buffaa', name: 'Buffaa se itse', short: 'ITSE', color: '#e2d09e', body: ['Sun seinä, sun tela. Kukaan muu ei koske siihen.'],
          set: { lean: { puhdas: 1 }, rel: { halla: 2 } }, line: 'Telasit seinäsi valkoiseksi omin käsin.',
          after: [['', 'Kun valkoinen kuivuu, joku seisoo tunnelin suulla. Huppu päässä, kädet taskussa.'], ['halla', 'Sä buffasit sen itse? ...Okei. Nyt mä tiedän susta jotain.']] },
        { id: 'kiisu', name: 'Maalaa vielä kerran Kiisun kanssa', short: 'YHDESSÄ', color: '#ff2d95', body: ['Yksi ilta aikaa, kaksi purkkia ja joku, joka nauraa koko ajan.'],
          set: { lean: { crew: 1 }, rel: { kiisu: 2, crew: 1 } }, line: 'Maalasitte seinän vielä kerran täyteen.',
          after: [['kiisu', 'Paras seinä, jota kukaan ei ikinä näe!'], ['raami', 'Mä näin sen. Mä kävin koiran kanssa.'], ['kiisu', 'Ei sulla ole koiraa!'], ['raami', 'Mä kävin silti.']] },
      ],
    },
    requires: { missions: ['c2-02'] },
    reward: { money: 0, rep: 15 },
  },
  {
    id: 'c2-03', chapter: 2, type: 'exam', title: 'Tentti: kuplakirjaimet', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Ratavarressa throw-upit menee kuplina. Pyöreät, pulleat ja päällekkäin. Raami vetää tentin tunnelin suulla.',
    intro: [
      ['raami', 'Haaralassa nää meni heti ekalla. Täällä on kaiku. Virhe kuuluu kahdesti.', { firstTry: 'c1-11' }],
      ['raami', 'Haaralassa sä teit aluksi perunoita. Ei se haittaa. Nyt tehdään ilmapalloja.', { fails: { 'c1-11': 1 } }],
      ['raami', 'Kupla on rytmiä. Jokainen kirjain nojaa seuraavaan, mutta kukaan ei kaadu.'],
    ],
    win: [['raami', 'Pulleat ja painavat. Tuolla tavalla nää on täällä aina tehty.']],
    lose: [
      ['raami', 'Liian kulmikasta. Ajattele ilmapalloja, ei tiiliä.', { last: ['close', 'miss'] }],
      ['raami', 'Toi oli laatikko, joka on pahoillaan. Pyöristä, ja anna niiden nojata.', { last: 'far' }],
      ['raami', 'Puoli kuplaa ei pysy ilmassa. Tuu puhaltamaan se loppuun.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-01'] },
    params: { lesson: 'p2-kuplat', minScore: 66 },
    fee: 6, reward: { money: 20, rep: 18 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-04', chapter: 2, type: 'battle', title: 'Utu ja sähkökaappi', giver: 'utu', district: 'ratavarsi', spot: 'rata-kaappi',
    brief: 'Utu on Kylmä Sivun uusin jäsen ja Hallan lähettämä. Asemanseudun sähkökaappi, kuusi minuuttia, kaappi jaetaan keskeltä.',
    intro: [
      ['utu', '...', { not: { fails: { 'c2-04': 1 } } }],
      ['utu', 'Taas.', { fails: { 'c2-04': 1 } }],
      ['utu', 'Halla sanoi, että mä katson sut. Mä en puhu paljon. Maalataan.', { not: { fails: { 'c2-04': 1 } } }],
      ['utu', 'Sä telasit sun oman pois. Halla kertoi. Kahdesti.', { picked: { 'c2-v1': 'buffaa' } }],
      ['utu', 'Sä olit esitteessä. Halla käänsi sen sivun.', { picked: { 'c2-v1': 'kuva' } }],
      ['utu', 'Kiisu nauroi teidän seinällä. Se kuului asemalle asti.', { picked: { 'c2-v1': 'kiisu' } }],
      ['raami', 'Utu on nopea throw-upeissa. Älä yritä olla nopeampi. Ole siistimpi.'],
    ],
    win: [
      ['utu', 'Hm. Mä kerron sille.'],
      ['', 'Utu nyökkää kerran ja kävelee pois. Myöhemmin näet hänen tekstaavan jollekulle pitkään.'],
    ],
    lose: [
      ['utu', 'Liian hidas. Halla ei tykkää hitaista.', { last: ['miss', 'draw'] }],
      ['utu', 'Melkein. Älä kerro Hallalle, että mä sanoin niin.', { last: 'close' }],
      ['', 'Utu katsoo sinun puoltasi. Sitten kelloa. Sitten kenkiään.', { last: 'far' }],
      ['utu', 'Toi on mun puoli.', { last: 'out' }],
      ['utu', 'Sä lähdit. Mä maalasin loppuun. Vain omani.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-03'] },
    params: { rival: 'utu', limitMin: 6, mustWin: true, wall: 'kaappi', seed: 1204 },
    estimateCans: [1, 2], consumes: G,
    reward: { money: 65, rep: 40, lossRep: 6, rel: { utu: 1 } }, penalty: { money: 10, rep: 12 },
  },
  {
    // shifts have scenes of their own (count: telaus): the first Monday, the tag nobody buffs, Halla beside you
    id: 'c2-05', chapter: 2, type: 'keikka', title: 'Maanantain buffaus', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Kulttuuritoimi maksaa pienen palkan, kun autat telaamaan tunnelin valkoiseksi. Ei omaa maalia, vain tela ja kaupungin emulsio.',
    requires: { missions: ['c2-02'] }, repeat: true, cooldown: 2,
    params: {
      goal: 'Telaa tunneli valkoiseksi uutta viikkoa varten',
      scene: [
        ['', 'Kello on seitsemän aamulla. Telaat viikon työt yksi kerrallaan. Kädet tietävät jo, paljonko tela imee.', { not: { hour: [22, 4] } }],
        ['', 'Aamuksi on luvattu sadetta, joten tela tuli jo yöllä. Tunnelissa palaa yksi lamppu, ja askelia kuuluu enemmän kuin jalkoja.', { hour: [22, 4] }],
        ['', 'Yhden ruudun telat kiertävät. Siinä on sinun työsi ja lappu, jossa lukee: kuukausi.', { done: 'c2-10', notDone: 'c2-finale' }],
        ['', 'Pienen vanhan tagin kohdalla nostat telan itse, ennen kuin kukaan ehtii sanoa. Nyt tiedät miksi.', { flag: 'tagiRatkesi' }],
        ['', 'Pienen vanhan tagin kohdalla nostat telan jo itsekin. Et vieläkään tiedä miksi.', { noFlag: 'tagiRatkesi' }],
        ['mirja', 'Mä pidän näistä aamuista. Kukaan ei halua multa lomaketta.'],
        ['mirja', 'Tässä palkka. Ensi maanantaina taas?'],
      ],
      after: 'Tunneli on taas valkoinen.',
    },
    variants: [
      { when: { not: { count: { telaus: 1 } } }, scene: [
        ['', 'Kello on seitsemän aamulla. Telaat viikon työt valkoiseksi yksi kerrallaan, myös omasi.', { not: { picked: { 'c2-v1': 'buffaa' } } }],
        ['', 'Kello on seitsemän aamulla. Telaat viikon työt valkoiseksi yksi kerrallaan. Oman paikkasi osaat jo.', { picked: { 'c2-v1': 'buffaa' } }],
        ['mirja', 'Tämä on tunnelin hinta. Kaikki häviää, ja siksi kaikki maalaa parhaansa.'],
        ['', 'Yhden ruudun kohdalla huomaat, että joku on jo pessyt sen. Siinä oli Kylmä Sivun kappale. Halla buffaa omansa itse.'],
        ['mirja', 'Tässä palkka. Ensi maanantaina taas?'],
      ] },
      { when: { not: { count: { telaus: 2 } } }, scene: [
        ['', 'Toinen maanantai on helpompi kuin ensimmäinen. Sen huomaa siitä, että muistat syödä ennen eikä jälkeen.'],
        ['', 'Vanhin telamiehistä pysähtyy pienen mustan tagin kohdalle. Hän vaihtaa pensseliin ja kiertää sen reunat.'],
        ['mirja', 'Sillä on oma rivi listassa. Rivillä lukee: ei.'],
        ['mirja', 'Tässä palkka. Ensi maanantaina taas?'],
      ] },
      { when: { not: { count: { telaus: 3 } } }, scene: [
        ['', 'Tulet vartin etuajassa. Halla on silti ennen sinua, tela kädessä, oman ruutunsa edessä.'],
        ['halla', 'Kolmas maanantai. Moni käy kerran ja ottaa siitä kuvan.'],
        ['', 'Telaatte tunnelin päästä päähän. Kumpikaan ei puhu. Se ei haittaa.'],
        ['mirja', 'Te olitte nopeampia kuin koko mun porukka. Älkää kertoko niille. Tässä palkka.'],
      ] },
    ],
    reward: { money: 10, rep: 1, each: { count: { telaus: 1 } } },
  },
  {
    id: 'c2-06', chapter: 2, type: 'tilaus', title: 'Museon vaunu', giver: 'leena', client: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Rautatiemuseon kuraattori haluaa vanhan Rannikkoradan nimen takaisin vaunun kylkeen. Museon värit ovat viininpunainen ja kerma. Museo maksaa hyvin, mutta vain siististä jäljestä.',
    intro: [
      ['leena', 'Mä näin sun kuvan kaupungin esitteessä. Pienellä, mutta mulla on suurennuslasi.', { picked: { 'c2-v1': 'kuva' } }],
      ['leena', 'Mirja kertoi, että sä telasit oman työsi itse. Sellaiselle uskaltaa antaa museon vaunun.', { picked: { 'c2-v1': 'buffaa' } }],
      ['leena', 'Mä kuulin teidät tunnelista sunnuntaina. Museossa saa myös nauraa, mutta vaunuun ei saa nojata.', { picked: { 'c2-v1': 'kiisu' } }],
      ['leena', 'Tämä vaunu ajoi Rannikkoradalla neljäkymmentä vuotta. Nyt se seisoo, mutta sen pitäisi näyttää siltä, että se voisi lähteä huomenna.'],
      ['leena', 'Viininpunainen ja kerma. Ne on radan värit, niistä en jousta.'],
      ['raami', 'Metalli on liukas. Ohuet kerrokset tai valumat vie koko palkkion.'],
    ],
    win: [
      ['leena', 'Juuri tuollainen. Vanhat ratamiehet tulee itkemään tämän eteen, lupaan sen.'],
      ['leena', 'Joku kysyi jo kassalta, milloin juna lähtee. Mä sanoin, että huomenna.', { last: { min: 7 } }],
      ['raami', 'Sä teit työtä, josta maksetaan. Muista tämä tunne.'],
    ],
    lose: [
      ['leena', 'Valumat näyttää ruosteelta. Se ei ole sitä, mitä haettiin.', { last: { how: ['close', 'miss'], weak: ['tekniikka', 'pinta'] } }],
      ['leena', 'Siisti jälki, väärä juna. Rannikkorata oli rauhallisempi. Kokeile vielä.', { last: ['close', 'miss'], not: { last: { weak: ['tekniikka', 'pinta'] } } }],
      ['leena', 'Mä sanoin, etten jousta. Enkä jousta, vaikka tämä onkin kaunis.', { last: 'rule' }],
      ['leena', 'Odotetaan sadetta. Se on museossa hoitomuoto.', { last: 'far' }],
      ['leena', 'Vaunu on odottanut lähtöä jo pitkään. Se odottaa sua vielä hetken.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-02'] },
    params: { wall: 'wagon', seed: 1206, minScore: 5.5, criteria: { tekniikka: 5.0 }, theme: 'Iso sana RANNIKKO tai oma nimesi radan tyylillä vaunun kylkeen.', client: { name: 'Ratavarren rautatiemuseo', wants: ['Viininpunainen ja kerma', 'Rauhallinen, vanhan radan henki', 'Ei valumia metallissa'] } },
    constraints: { timeMin: 18, requireColors: ['c111', 'g6'], maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 105, rep: 42, items: [{ can: 'c111', line: 'gloss', n: 1 }], rel: { leena: 1 }, lean: { muraali: 1 } }, penalty: { money: 26, rep: 12 },
  },
  {
    id: 'c2-07', chapter: 2, type: 'exam', title: 'Tentti: kaksivärinen throw-up', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Kaksi väriä fillissä ja terävä raja keskellä. Halla tekee näitä silmät kiinni, sinä teet ne silmät auki.',
    intro: [
      ['raami', 'Utu hävisi sulle kerralla. Se ei ole puhunut siitä mitään. No, ei se muutenkaan.', { firstTry: 'c2-04' }],
      ['raami', 'Utu sanoi, että sä tulit sen eteen yhä uudestaan. Se käytti siihen kokonaisen lauseen.', { fails: { 'c2-04': 2 } }],
      ['raami', 'Kaksivärinen fill on se, mistä tunnelissa erottaa toyn ja writerin.'],
      ['raami', 'Raja tehdään yhdellä varmalla vedolla. Ei sahata.'],
    ],
    win: [['raami', 'Terävä raja. Halla näki tuon, usko pois.']],
    lose: [
      ['raami', 'Raja on sumea. Lähemmäs seinää rajavedossa.', { last: ['close', 'miss'] }],
      ['raami', 'Tossa ei ole kahta väriä, tossa on kaksi väriä ja neuvottelu. Yksi veto, yksi raja.', { last: 'far' }],
      ['raami', 'Sä lähdit rajan kohdalla. Se on se kohta, jossa kaikki haluaisi lähteä.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-04'] },
    params: { lesson: 'p2-throw2', minScore: 68 },
    fee: 8, reward: { money: 22, rep: 20 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-08', chapter: 2, type: 'jury', title: 'Kylmän Sivun aukko', giver: 'halla', district: 'ratavarsi', spot: 'rata-ratapiha',
    brief: 'Kylmä Sivu on maalannut ratapihan betoniaidan, paitsi yhden elementin. Se on jätetty tyhjäksi sinulle. Kukaan ei sano sitä ääneen, mutta kaikki tietää, että se on koe.',
    intro: [
      ['halla', 'Me jätetään aina yksi elementti auki. Se on se, jonka joku ansaitsee.'],
      ['halla', 'Sä telasit omasi itse. Siksi mä puhun sulle. En sano tätä toista kertaa.', { picked: { 'c2-v1': 'buffaa' } }],
      ['halla', 'Esitteessä sun nimi oli pienellä. Täällä ei ole kuvatekstejä.', { picked: { 'c2-v1': 'kuva' } }],
      ['halla', 'Te maalasitte seinän, joka katosi aamulla. Turhaa. Mä kävin katsomassa sen kahdesti.', { picked: { 'c2-v1': 'kiisu' } }],
      ['halla', 'Me ei mennä kenenkään päälle. Sä et mene meidän päälle. Elementin raja on raja.'],
      ['raami', 'Kolme väriä, kaksivärinen fill ja kunnon outline. Näytä niille sama kuin mulle tentissä.'],
    ],
    win: [
      ['halla', 'Se kelpaa. Se saa jäädä.', { firstTry: 'c2-08' }],
      ['halla', 'Se kelpaa. Se saa jäädä. Me kaikki ollaan tässä aidassa toisella yrityksellä.', { fails: { 'c2-08': 1 } }],
      ['utu', 'Mä sanoin.'],
    ],
    lose: [
      ['halla', 'Me buffataan tuo huomenna ja jätetään elementti taas auki. Ehkä jollekin toiselle.', { last: ['miss', 'far'] }],
      ['halla', 'Se saa olla yön yli. Tule aamulla katsomaan sitä valossa. Näet saman kuin mä.', { last: 'close' }],
      ['halla', 'Me sovittiin kolmesta asiasta. Sä teit kaksi hyvin.', { last: 'rule' }],
      ['halla', 'Tyhjä on myös vastaus.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-07'] },
    params: { wall: 'ratapiha', seed: 1208, minScore: 5.5, criteria: { muoto: 5.0 }, theme: 'Kaksivärinen throw-up yhteen aidan elementtiin. Pysy omassa ruudussasi.' },
    constraints: { timeMin: 14, minColors: 3, maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 65, rep: 38, rel: { halla: 1 }, lean: { puhdas: 1 } }, penalty: { money: 16, rep: 11 },
  },
  {
    id: 'c2-09', chapter: 2, type: 'battle', title: 'Kiisun aita', giver: 'kiisu', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Kiisu haluaa saman Tunnelijamin paikan kuin sinä. Ratkaistaan se työmaa-aidalla. Kahdeksan minuuttia.',
    intro: [
      ['kiisu', 'Tunnelijamiin otetaan neljä. Kolme on jo valittu. Arvaa kuka on neljäs?', { not: { fails: { 'c2-09': 1 } } }],
      ['kiisu', 'Vihje: se et ole sinä.', { not: { fails: { 'c2-09': 1 } } }],
      ['kiisu', 'Me maalattiin yksi sunnuntai yhdessä, ja nyt mun pitää voittaa sut. Kamalaa! Aloitetaan!', { picked: { 'c2-v1': 'kiisu' }, not: { fails: { 'c2-09': 1 } } }],
      ['kiisu', 'Sä tulit takaisin! Mä ehdin jo ikävöidä. Vaneri myös!', { fails: { 'c2-09': 1 } }],
      ['raami', 'Kiisulla on kalligrafiakäsi. Älä lähde kilpailemaan kiemuroilla. Pidä omasi.'],
    ],
    win: [
      ['kiisu', 'No niin. Ota se paikka sitten. Mutta Satamassa mä tuun takaisin.'],
      ['kiisu', 'Se meidän sunnuntain seinä on silti mun paras. Kerro kaikille! Ai niin, siitä ei ole kuvaa!', { picked: { 'c2-v1': 'kiisu' }, last: { fresh: true } }],
    ],
    lose: [
      ['kiisu', 'Nähdään Tunnelijamissa. Tai siis, mä näen sut yleisössä.', { last: 'miss' }],
      ['kiisu', 'Noin vähästä kiinni! Mä en nuku ensi yönä. Etkä sä!', { last: ['close', 'draw'] }],
      ['kiisu', 'Hei, ei se mitään! Mun ekassa battlessa mä maalasin kenkäni. Molemmat!', { last: 'far' }],
      ['kiisu', 'Sä tulit mun puolelle! Olisit vaan sanonut, että sulla on ikävä!', { last: 'out' }],
      ['kiisu', 'Hei! Takaisin! Mä en voi voittaa pelkkää aitaa!', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-07'] },
    params: { rival: 'kiisu', limitMin: 8, mustWin: true, wall: 'wood', seed: 1209 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 75, rep: 48, lossRep: 6, rel: { kiisu: 1 } }, penalty: { money: 12, rep: 14 },
  },
  {
    id: 'c2-10', chapter: 2, type: 'jam', title: 'Tunnelijam', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Kerran vuodessa tunnelia ei buffata maanantaina. Neljä writeriä, koko tunnelin pituus ja kymmenen minuuttia. Kahden parhaan työt jäävät seinään kuukaudeksi.',
    intro: [
      ['mirja', 'Tämä on tunnelin juhla. Kaksi parasta saa pitää seinänsä kuukauden. Muut buffataan maanantaina.'],
      ['kiisu', 'Yksi perui! Mä istuin puhelimen vieressä neljä päivää. Moi!', { not: { fails: { 'c2-10': 1 } } }],
      ['halla', 'Mä en maalaa tänään. Mä katson.', { relBelow: { halla: 1 } }],
      ['halla', 'Mä en maalaa tänään. Mä katson. Lähinnä sua.', { rel: { halla: 1 } }],
      ['raami', 'Pysy omassa ruudussa. Jamissa naapurin puolelle meneminen on pahempaa kuin huono kirjain.'],
    ],
    win: [
      ['mirja', 'Kuukausi! Sun nimi on tunnelissa kuukauden. Moni ei saa sitä koskaan.'],
      ['kiisu', 'Ykkönen! Mä huusin niin kovaa, että tunneli huusi takaisin!', { last: { place: 1 } }],
      ['halla', 'Hm. Ei huono. Ei hyvä vielä, mutta ei huono.'],
    ],
    lose: [
      ['mirja', 'Kolmas. Mä laskin pisteet kahteen kertaan, kun en halunnut uskoa.', { last: 'close' }],
      ['mirja', 'Maanantaina telat. Ensi vuonna uusi yritys. Tai jos mä en kirjaa tätä vielä mihinkään.', { last: ['miss', 'far'] }],
      ['mirja', 'Sä maalasit naapurin ruutuun. Mun pitäisi kirjata se, mutta siihen ei ole edes lomaketta.', { last: 'out' }],
      ['mirja', 'Sun ruutu jäi kesken, ja sen eteen jäi silti ihmisiä. Ne odotti.', { last: ['quit', 'time'] }],
      ['halla', 'Jam on eri asia kuin vuoro. Siinä pitää kestää naapurit.', { last: ['close', 'miss', 'far', 'out'] }],
    ],
    requires: { missions: ['c2-09'], tools: ['suojain'] },
    params: { wall: 'underpass', seed: 1210, writers: ['kiisu', 'utu', 'poro'], limitMin: 10, theme: '', place: 2, level: 'rento' },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 80, rep: 50, lossRep: 8, rel: { mirja: 1 }, lean: { crew: 1 } }, penalty: { money: 20, rep: 15 },
  },
  {
    id: 'c2-11', chapter: 2, type: 'tilaus', title: 'Rakennuttajan aita', giver: 'kannas', client: 'kannas', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Ratavarren Asunnot rakentaa radan varteen ja haluaa työmaa-aitaan jotain parempaa kuin varoituskyltit. Firman värit ovat oranssi ja musta. Työnjohtaja Kannas maksaa, kun asukkaat tykkää.',
    intro: [
      ['kannas', 'Tää aita seisoo täällä kaksi vuotta. Mä en jaksa katsoa harmaata vaneria kahta vuotta.'],
      ['kannas', 'Te kisasitte tossa aidassa viime viikolla. Nelosen mummo piti teistä molemmista. Sua se kutsui siksi reippaaksi.', { firstTry: 'c2-09' }],
      ['kannas', 'Te kisasitte tossa aidassa. Nelosen mummo katsoi kaikki kerrat. Se sanoi, että sä et ainakaan luovuta.', { done: 'c2-09', fails: { 'c2-09': 1 } }],
      ['kannas', 'Oranssia ja mustaa. Ja jotain, mikä sanoo, että tänne tulee koteja eikä vankilaa.'],
      ['raami', 'Puu imee maalia. Laske purkit tarkkaan ennen kuin lähdet.'],
    ],
    win: [
      ['kannas', 'Kas. Naapurin mummo kävi kiittämässä. Mua ei ole koskaan kiitetty tällä työmaalla.'],
      ['kannas', 'Mä siirsin työmaakopin pöydän ikkunan eteen. Nyt mä näen tän kahvilta.', { last: { min: 7 } }],
    ],
    lose: [
      ['kannas', 'Hmm. Tämä näyttää vähän keskeneräiseltä. Ja keskeneräistä mulla on täällä jo tarpeeksi.', { last: ['close', 'miss'] }],
      ['kannas', 'Firman väri on oranssi. Kato mun kypärää. Kato mun liiviä. Kato mun termaria.', { last: 'rule' }],
      ['kannas', 'Mä laitan ton varoituskyltin takaisin. Älä ota sitä henkilökohtaisesti. Ota se varoituksena.', { last: 'far' }],
      ['kannas', 'Jäi kesken ja aika loppui. No, tervetuloa rakennusalalle.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-08'] },
    params: { wall: 'wood', seed: 1211, minScore: 5.5, criteria: { sommittelu: 5.0 }, theme: 'Iso, iloinen kappale aitaan: oma nimesi tai sana KOTI.', client: { name: 'Ratavarren Asunnot', wants: ['Oranssi ja musta', 'Iloinen ja kaukaa luettava', 'Ei mitään synkkää'] } },
    constraints: { timeMin: 20, requireColors: ['c106', 'g0'], minColors: 3, maxColors: 5 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 115, rep: 45, rel: { kannas: 1 }, lean: { muraali: 1 } }, penalty: { money: 28, rep: 13 },
  },
  {
    id: 'c2-12', chapter: 2, type: 'exam', title: 'Tentti: blockbuster', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Pitkä seinä tarvitsee kirjaimet, jotka näkyy junaan asti. Blockbuster: suorat, leveät ja tiiviit.',
    intro: [['raami', 'Tunnelin pitkälle seinälle ei mennä kuplilla. Sinne mennään blokeilla.'], ['raami', 'Teippi on sun kaveri. Suora reuna ei ole huijaamista.']],
    win: [['raami', 'Nyt sulla on kirjaimet pitkälle seinälle. Halla tietää sen jo.']],
    lose: [
      ['raami', 'Blokit kallistuu. Tarkista pystyt ennen filliä.', { last: ['close', 'miss'] }],
      ['raami', 'Mä laitoin vatupassin sun kirjainten viereen. Se pyysi anteeksi. Teipillä uudestaan.', { last: 'far' }],
      ['raami', 'Puoli blokkia on porras. Tuu tekemään loput, ennen kuin joku istuu siihen.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-08'] },
    params: { lesson: 'p3-block', minScore: 70 },
    fee: 10, reward: { money: 26, rep: 24 }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-13', chapter: 2, type: 'jury', title: 'Museon yövaunu', giver: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Museon yöaukiolo. Vaunun toinen kylki on vapaa, ja Leena antaa sen sinulle ilman briefiä. Yleisö kulkee ohi lyhdyt kädessä.',
    intro: [
      ['leena', 'Tällä kertaa ei värejä minulta. Maalaa mitä haluat. Kunhan se näyttää hyvältä lyhdyn valossa.'],
      ['leena', 'Sun ensimmäisen kyljen eteen on tuotu penkki. Ihmiset istuu siinä ja odottaa lähtöä.', { score: { 'c2-06': 6.5 } }],
      ['rosti', 'Mä en ole ikinä käynyt museossa. Täällä saa koskea junaan! Ai ei saa.', { done: 'c1-12' }],
      ['leena', 'Ja sä tulit tähän aikaan illasta. Mä en ole ennen nähnyt writeria, joka on ajoissa.', { hour: [18, 24], not: { score: { 'c2-06': 6.5 } } }],
      ['raami', 'Vapaa kylki on vaikeampi kuin brief. Kukaan ei kerro, milloin olet valmis.'],
    ],
    win: [
      ['leena', 'Lapset istui vaunun edessä puoli tuntia. Se on museossa ennätys.'],
      ['raami', 'Sä teit tuon ilman, että kukaan käski. Se on writerin merkki.'],
    ],
    lose: [
      ['leena', 'Tämä jäi vähän puolitiehen. Ehkä ensi aukiolossa.', { last: ['close', 'miss'] }],
      ['leena', 'Hyvin tehty. Mutta tämän olisi voinut tehdä kuka tahansa, joka osaa. Mä pyysin sua.', { last: 'rule' }],
      ['leena', 'Me sammutettiin tänään lyhdyt vähän aikaisemmin. Säästösyistä.', { last: 'far' }],
      ['leena', 'Vieraat kysyi, missä taiteilija on. Mä sanoin, että se kuuluu teokseen.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-06', 'c2-12'] },
    params: { wall: 'wagon', seed: 1213, minScore: 5.8, criteria: { omap: 5.0 }, theme: 'Vapaa piece vaunun kylkeen. Blokit, kuplat tai kaksivärinen, kunhan se kantaa.' },
    constraints: { timeMin: 16, minColors: 3, maxColors: 5 },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 70, rep: 42, rel: { leena: 1 }, lean: { puhdas: 1 } }, penalty: { money: 18, rep: 12 },
  },
  {
    id: 'c2-14', chapter: 2, type: 'battle', title: 'Halla', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Halla haastaa. Ei voittaakseen, vaan nähdäkseen, kestätkö. Kymmenen minuuttia tunnelissa. Riittää, että pisteesi ovat vähintään 5,5.',
    intro: [
      ['halla', 'Mä en odota, että sä voitat. Mä haluan nähdä, mitä sä teet kun mä olen vieressä.', { not: { any: [{ fails: { 'c2-14': 1 } }, { meta: { endings: 1 } }] } }],
      ['halla', 'Mä en odota, että sä voitat. Vaikka mulla on tunne, että mä olen seissyt tässä ennenkin ja ollut väärässä.', { meta: { endings: 1 }, not: { fails: { 'c2-14': 1 } } }],
      ['halla', 'Uudestaan. Tällä kertaa katso omaasi.', { fails: { 'c2-14': 1 } }],
      ['halla', 'Sä käyt maanantaisin telaamassa. Kukaan ei pyytänyt. Mä huomasin.', { count: { telaus: 2 } }],
      ['halla', 'Puolikas tunnelia kummallekin. Kymmenen minuuttia.'],
      ['raami', 'Älä katso sen puolelle. Joka kerta kun katsot, menetät sekunnin.'],
    ],
    win: [
      ['halla', 'Sulla oli enemmän pisteitä kuin mulla. Mä huomasin. Älä sano mitään.', { last: { won: true } }],
      ['halla', 'Sä et lähtenyt paniikkiin. Harva ei lähde.'],
      ['halla', 'Pitkä seinä on sun, jos haluat sen. Mä tuun katsomaan.'],
    ],
    lose: [
      ['halla', 'Sä katsoit mun puolelle koko ajan. Katso omaasi.', { last: ['miss', 'draw'] }],
      ['halla', 'Kymmenesosia. Mä en odottanut niitäkään.', { last: 'close' }],
      ['halla', 'Sä maalasit mua vastaan. Mä olin vaan vieressä.', { last: 'far' }],
      ['halla', 'Raja on raja. Sä tiedät sen, joten mä en sano muuta.', { last: 'out' }],
      ['halla', 'Sä lähdit. Tunneli on silti täällä huomenna.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-09', 'c2-12'], tools: ['suojain'] },
    params: { rival: 'halla', limitMin: 10, mustWin: false, minScore: 5.5, wall: 'underpass', seed: 1214 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 95, rep: 65, lossRep: 10, lean: { puhdas: 1 } }, penalty: { money: 15, rep: 18 },
  },
  {
    id: 'c2-finale', chapter: 2, type: 'jury', title: 'Tunnelin pitkä seinä', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli', finale: true,
    brief: 'Tunnelin pitkä seinä on Ratavarren suurin vapaa pinta, ja sen saa vain yhdeksi viikoksi kerrallaan. Tällä viikolla se on sinun. Halla seisoo tunnelin suulla.',
    intro: [
      ['mirja', 'Pitkä seinä on sun tämän viikon. Koko kaupunki pyöräilee tästä töihin.'],
      ['mirja', 'Esite tuli muuten painosta. Raami tilasi niitä kaksikymmentä ja pyysi, etten kerro sulle.', { picked: { 'c2-v1': 'kuva' } }],
      ['kiisu', 'Mä varasin paikan tunnelin suulta! Mulla on termari ja kaksi serkkua!', { picked: { 'c2-v1': 'kiisu' } }],
      ['halla', 'Mä en sano mitään ennen kuin olet valmis.'],
      ['raami', 'Blokit, kaksi väriä fillissä, kunnon outline. Laske purkit ja pidä suojain päässä loppuun asti.'],
    ],
    win: [
      ['halla', 'Sä puhut nyt seinän kieltä. Satamassa nähdään.', { not: { picked: { 'c2-v1': 'buffaa' }, last: { fresh: true } } }],
      ['halla', 'Sä puhut nyt seinän kieltä. Maanantaina mä tuon kaksi telaa, ja sitten satamassa nähdään.', { picked: { 'c2-v1': 'buffaa' }, last: { fresh: true } }],
      ['raami', 'Maanantaina se buffataan, mutta kaikki jotka näki sen, muistaa. Ja Satama Jamista soitettiin jo.'],
      ['', 'Seuraavana maanantaina telat kulkevat koko seinän. Sitten ne kiertävät yhden pienen vanhan tagin, niin kuin aina.', { last: { fresh: true } }],
    ],
    lose: [
      ['halla', 'Ei vielä. Seinä ei ollut sun.', { last: ['miss', 'far'] }],
      ['halla', 'Mä jäin seisomaan pidempään kuin piti. Puuttui vähän.', { last: 'close' }],
      ['raami', 'Seinä oli hyvä ja kirjaimet kiireisiä. Pitkä seinä luetaan pyörän päältä. Tee niistä rauhalliset.', { last: { how: 'rule', weak: ['muoto', 'flow'] } }],
      ['raami', 'Kaikki oli kohdallaan paitsi jälki. Puolta hitaammin, ja suutin puhtaaksi välillä.', { last: { how: 'rule', weak: ['tekniikka', 'pinta'] } }],
      ['raami', 'Pisteet riitti, sovittu ei. Lue brief ja laske värit. Mä odotan tässä.', { last: 'rule', not: { last: { weak: ['muoto', 'flow', 'tekniikka', 'pinta'] } } }],
      ['raami', 'Seinä tulee takaisin ensi viikolla. Sä myös.', { last: ['close', 'miss', 'far'] }],
      ['mirja', 'Pitkä seinä jäi puoliksi valkoiseksi. Mä merkitsin sen kunnossapidoksi, niin kukaan ei kysy.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-11', 'c2-13', 'c2-14'], rank: 1, tools: ['suojain'] },
    params: { wall: 'underpass', seed: 1215, minScore: 6.0, criteria: { muoto: 5.5, tekniikka: 5.5 }, theme: 'Blockbuster tai kaksivärinen piece omalla tagillasi koko pitkän seinän mitalta.' },
    constraints: { timeMin: 22, minColors: 3, maxColors: 5 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 140, rep: 85, items: [{ can: 'g0', line: 'gloss', n: 2 }, { cap: 'superfat', n: 1 }], flags: { tunneliSeina: true, hallaNakee: true }, rel: { raami: 1, mirja: 1 }, lean: { valo: 1 } }, penalty: { money: 35, rep: 25 },
  },

  // optional style-school exams (lesson packs): extra rep for players who want more
  {
    id: 'c2-x1', chapter: 2, type: 'exam', title: 'Tyylikoulu: yhdellä vedolla', giver: 'utu', district: 'ratavarsi', spot: 'rata-kaappi', optional: true,
    brief: 'Utu näyttää jotain, mitä hän ei näytä kenellekään: koko tagi ja throw-up yhdellä vedolla. Purkki ei nouse kertaakaan.',
    intro: [
      ['utu', 'Yksi veto. Jos nostat, aloitat alusta.'],
      ['', 'Utu piirtää mallin ilmaan yhdellä sormella. Siihen menee neljä sekuntia, ja sen jälkeen ilma näyttää valmiilta.'],
    ],
    win: [['utu', 'Hyvä.'], ['', 'Se on Utulta pitkä puhe.']],
    lose: [
      ['utu', 'Nostit.', { last: ['close', 'miss'] }],
      ['utu', 'Nostit. Aika monta kertaa.', { last: 'far' }],
      ['utu', 'Nostit ja lähdit.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-04'] },
    params: { lesson: 's-oneliner', minScore: 68 },
    fee: 5, reward: { money: 15, rep: 14, rel: { utu: 1 } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'c2-x2', chapter: 2, type: 'exam', title: 'Tyylikoulu: sadekirjaimet', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli', optional: true,
    brief: 'Tunnelin katosta tippuu vettä aina. Raami opettaa tekemään valumista tyylin: palkit fat capilla ja hallitut valumat alas.',
    intro: [
      ['raami', 'Valuma on virhe vain silloin, kun et päättänyt sitä itse.'],
      ['raami', 'Toi katto on harjoitellut valumista kolmekymmentä vuotta. Katso ensin sitä.'],
    ],
    win: [['raami', 'Sade, joka ei kastele. Tuo on tunnelin oma tyyli.']],
    lose: [
      ['raami', 'Valumat karkasi. Pidä purkki paikallaan ja laske kolmeen.', { last: ['close', 'miss'] }],
      ['raami', 'Tossa ei satanut, tossa tulvi. Laske kolmeen, älä kolmeentoista.', { last: 'far' }],
      ['raami', 'Sä lähdit sateesta sisälle. Ymmärrän. Mutta tentti on ulkona.', { last: ['quit', 'time'] }],
    ],
    requires: { missions: ['c2-12'] },
    params: { lesson: 's-sade', minScore: 66 },
    fee: 6, reward: { money: 18, rep: 15 }, penalty: { money: 0, rep: 0 },
  },
]);
