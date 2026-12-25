// Learning missions for chapters 4-7 (lane: 'oppi'), ids oq-<chapter>-<n>. See docs/ura2-sopimus.md.
// Each arc: somebody shows it, the player tries it, then proves it on a real wall, and the last mission turns.
// In this half the player stops copying and starts deciding: planning, colour, reading a wall, style, teaching.
// Arcs, ch 4: Vorna and Rautio (1-3), Samu's three browns (4-6), Ruusu counts (7-9), one can (10), Raami's big piece (11-13).
// Arcs, ch 5: Aaro's dark room (1-3), the chrome king (4-6), Mirja's tape measure (7-8), two vanishing points (9-10), double exposure (11-13).
// Arcs, ch 6: Myrsky's storm school (1-4), three tones and a painted lamp (5-6), Kerttu's curve (7-8), the pipe that is a letter (9-10), less (11-12).
// Arcs, ch 7: Pilkku's questions (1-3, flag pilkunEka decides what shows on his wall), your own style (4-6), Raami's last exam (7-8, closes the light of oq-4-13).
import { registerMissions, registerCheck } from '../missions.js';
import { NPCS, registerNpc } from '../world.js';
import { CAN_ML } from '../economy.js';

// Rautio and Taiga also live on the crew route: whoever registers first wins, both descriptions fit
[
  { id: 'rautio', name: 'Rautio', role: 'Kilpailija', color: '#b08d6a', writer: 'rautio', bio: 'Vatupassi taskussa aina. Mittaa seinän ennen kuin siinä on mitään.' },
  { id: 'taiga', name: 'Taiga', role: 'Kilpailija', color: '#5fbf8f', writer: 'taiga', bio: 'Rakentaa kirjaimet kahdella pakopisteellä. Ei arvaa mitään, ei edes säätä.' },
  { id: 'kalevi', name: 'Lakka-Kalevi', role: 'Eläkkeellä oleva automaalari', color: '#c7ced6', bio: 'Maalasi ovia ja lokasuojia neljäkymmentä vuotta. Ei ole koskaan myöntänyt, että pinnassa olisi roska.' },
].forEach((n) => { if (!NPCS[n.id]) registerNpc(n); });

// constraints.purkkiaMax: 3 = at most three cans of spray for the whole job (the emulsion of roller and brush is not counted)
const cans = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
registerCheck('purkkiaMax', {
  describe: (v) => `Spraytä enintään ${v === 1 ? 'yksi purkki' : `${cans(v)} purkkia`} (${Math.round(v * CAN_ML)} ml)`,
  check: (v, { run }) => ((run.ml || 0) > v * CAN_ML * 1.02 ? `Spraytä kului ${cans(run.ml / CAN_ML)} purkkia, raja oli ${cans(v)}.` : null),
});

const L = (list) => registerMissions(list.map((m) => ({ lane: 'oppi', optional: true, penalty: { money: 0, rep: 0 }, ...m })));

// ---------------------------------------------------------------- chapter 4
L([
  // --- Vorna meets his better: brick as graph paper, light on the sides, and a mistake that became a style
  {
    id: 'oq-4-1', chapter: 4, type: 'mentori', title: 'Seinä on ruutupaperia', giver: 'vorna', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Vorna seisoo kutomon päädyn edessä viivain kainalossa, mutta ei mittaa mitään. Hänen mielestään joku ehti tehdä sen jo sata vuotta sitten.',
    intro: [
      ['vorna', 'Muurari vei mun työn. Katso nyt. Joka sauma suorassa ja joka tiili samaa mittaa.'],
      ['vorna', 'Muut tappelee tiilen kanssa. Mä lasken sen. Runko kaksi tiiltä, väli yksi, eikä kirjain enää vaella.'],
      ['vorna', 'Viimeksi aurinko antoi meille neljä minuuttia. Tiili antaa koko päivän.', { done: 'op-3-7' }],
      ['raami', 'Se puhuu tiilistä enemmän kuin ihmisistä. Kuuntele silti.'],
    ],
    win: [
      ['vorna', 'Suora. Mä kävin vatupassin kanssa, kun sä pesit käsiä. Anteeksi.'],
      ['vorna', 'Tule huomenna studiokäytävään. Siellä on yksi Rautio, joka mittaa enemmän kuin mä.'],
    ],
    lose: [['vorna', 'Veto meni sauman yli. Aloita ja lopeta tiilen sisällä, niin sauma tekee reunan sun puolesta.']],
    requires: { missions: ['c4-02'] },
    params: { lesson: 'p3-tiili', lesson2: 'p3-tiilisauma', minScore: 62, note: 'Tiiliseinä on valmiiksi viivoitettu. Laske kirjaimen leveys tiilinä ja lopeta veto ennen saumaa.', skill: { pinta: 2 } },
    reward: { money: 0, rep: 8, rel: { vorna: 1 }, items: [{ tool: 'teippi', n: 1 }] },
  },
  {
    id: 'oq-4-2', chapter: 4, type: 'apurina', title: 'Vornan vakooja', giver: 'vorna', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Rautio maalaa studiokäytävään kirjaimia, jotka näyttävät painavan sata kiloa, ja tarvitsee apurin. Vorna haluaa tietää, miten hän sen tekee, mutta ei kehtaa kysyä. Siksi hän lähettää sinut.',
    intro: [
      ['vorna', 'Mene sä. Sano, että sua kiinnostaa. Älä sano, että mua kiinnostaa.'],
      ['rautio', 'Kolme sävyä. Etupinta vaalein, sivu keskellä, pohja tummin. Mä mittaan valon ennen kuin avaan purkin.'],
      ['rautio', 'Kerro Vornalle terveisiä. Se seisoo tuon oven takana.'],
    ],
    win: [
      ['rautio', 'Sun pohjat on tummempia kuin sivut. Useimmat tekee ne melkein samoiksi ja ihmettelee sitten.'],
      ['', 'Rautio ottaa vatupassin taskusta ja mittaa vastapäisen seinän. Siinä on Vornan vanha piece.'],
      ['rautio', 'R on kaksi milliä vinossa.'],
      ['vorna', 'Ei ole. ...On.'],
    ],
    lose: [['rautio', 'Pohja ja sivu on samaa sävyä, joten kulma katoaa. Mä mittasin eron. Se on nolla.']],
    requires: { missions: ['oq-4-1'] }, skills: { d3: 1 },
    params: { lesson: 'p3-3d-valo', with: 'rautio', player: [0, 1], minScore: 64, note: 'Päätä yksi valo ennen ensimmäistä vetoa. Etupinta vaalein, sivu keskisävy, pohja tummin, eikä järjestys vaihdu kesken sanan.', skill: { d3: 2 } },
    reward: { money: 10, rep: 10, rel: { vorna: 1, rautio: 1 } },
  },
  {
    id: 'oq-4-3', chapter: 4, type: 'battle', title: 'Kaksi milliä', giver: 'vorna', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Rautio jäi kortteliin vatupasseineen. Vorna ei uskalla haastaa häntä, joten hän haastoi sinut hänen puolestaan. Voittaa ei tarvitse, mutta omien sivujen pitää kestää mittaus.',
    intro: [
      ['vorna', 'Mä sanoin sille, että sä haluat battlen. Voit kiittää mua myöhemmin.'],
      ['rautio', 'Kaksitoista minuuttia sopii. Mä mittaan seinän ensin.'],
      ['vorna', 'Se mittaa seinän ennen kuin siinä on mitään. Miksi mä en ole ikinä keksinyt tuota?'],
    ],
    win: [
      ['rautio', 'Sun valo pysyi paikallaan koko matkan. Mä mittasin.'],
      ['vorna', 'Katso sen R:ää! Kaksi milliä vinossa. Joka ikinen!'],
      ['rautio', 'Niin kuuluu ollakin, Vorna. Sä maalasit joskus muurin mun bussipysäkin viereen. Mä mittasin sen, kun mä olin kaksitoista.'],
      ['', 'Vorna avaa suunsa ja sulkee sen. Sitten hän työntää oman viivaimensa sinun reppuusi.'],
    ],
    lose: [['rautio', 'Valo vaihtoi puolta kesken sanan. Sitä ei tarvitse mitata, sen näkee.'], ['vorna', 'Uudestaan. Mä en ehtinyt nähdä, miten se pitää sitä vatupassia.']],
    requires: { missions: ['oq-4-2'] }, skills: { d3: 2, outline: 2 },
    params: { rival: 'rautio', limitMin: 12, mustWin: false, minScore: 6, wall: 'blocks', seed: 47403, prove: ['d3', 'outline'] },
    estimateCans: [1, 3],
    reward: { money: 65, rep: 25, rel: { vorna: 1 }, items: [{ cap: 'needle', n: 1 }], flags: { vornanViivain: true }, skill: { d3: 3 }, note: { id: 'oq-viivain', npc: 'vorna', title: 'Vornan viivain', text: 'Reunassa lukee "älä luota tähän, luota käteen". Vorna ei ole sanonut, milloin hän kirjoitti sen.' } },
    penalty: { money: 15, rep: 8 },
  },
  // --- Samu's three browns: a client who chooses fast, and why
  {
    id: 'oq-4-4', chapter: 4, type: 'luonnos', title: 'Kolme ruskeaa', giver: 'samu', district: 'tehdas', spot: 'tehdas-kaappi',
    brief: 'Samu haluaa kahvilan terassille aidan ja kolme ruskeaa. Piirrä blackbookiin neljä värisuunnitelmaa, niin hän valitsee niistä yhden. Hän valitsee kuulemma aina heti.',
    intro: [
      ['samu', 'Espresso, kahvi ja kahvi, johon joku on kaatanut liikaa maitoa. Siinä on mun koko elämä.'],
      ['samu', 'Tee neljä, mä valitsen. Mä olen nopea. Vaimo sanoo, että liian nopea.'],
      ['raami', 'Neljä suunnitelmaa maksaa vähän tussia. Väärä väri aidassa maksaa viikon.'],
    ],
    win: [['samu', 'Tuo kolmas. Muut on keskenään ihan samanlaisia.'], ['', 'Muissa oli punaista, vihreää ja oranssia. Kolmannessa vaalein ja tummin olivat vierekkäin.']],
    lose: [['samu', 'Näissä on jotain, mutta mä en saa siitä kiinni. Voisitko värittää ruudut loppuun asti?']],
    requires: { missions: ['c4-01'], tools: ['blackbook'] },
    params: { task: 'varit', minScore: 5 },
    reward: { money: 15, rep: 10, rel: { samu: 1 } },
  },
  {
    id: 'oq-4-5', chapter: 4, type: 'mentori', title: 'Suolaa ruskeaan', giver: 'tilda', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Tilda kuuli kolmesta ruskeasta ja tuli käymään sata värimallia laukussa. Hänen mielestään ruskea ilman oikeaa naapuria on perunaa ilman suolaa.',
    intro: [
      ['tilda', 'Kolme ruskeaa! Mä melkein itkin bussissa. Siitä tulee joko pataa tai mutaa.'],
      ['tilda', 'Vaalea, keskisävy ja tumma samasta padasta. Ja päälle ripaus jotain ihan muuta, muuten kukaan ei maista mitään.'],
      ['tilda', 'Omalle porukalle tää on ilmaista. Muilta mä pyytäisin pullan.', { crew: 'savykartta' }],
      ['tilda', 'Sä et tullut meidän pöytään, mutta reseptit ei ole salaisia. Pullan saat silti maksaa.', { not: { crew: 'savykartta' } }],
    ],
    win: [
      ['tilda', 'Maistuu! Vaalea ja tumma tekee työn, keskisävy pitää niitä kädestä ja ripaus saa kehut.'],
      ['tilda', 'Siristä silmiä ennen kuin ostat purkin. Jos kaksi väriä sulaa yhteen, sä tarvitset niistä vain toisen.'],
    ],
    lose: [['tilda', 'Nyt kaikki on yhtä suolaista. Yksi väri saa hallita, muut kumartaa.']],
    requires: { missions: ['oq-4-4'] },
    params: { lesson: 'p3-iltaraidat', lesson2: 'p3-varit', minScore: 62, note: 'Väri ei ole koskaan yksin. Siristä silmiä: jos kaksi väriä sulaa yhteen, ne on seinällä sama väri.', skill: { sommittelu: 1 } },
    reward: { money: 0, rep: 8, rel: { tilda: 1 } },
  },
  {
    id: 'oq-4-6', chapter: 4, type: 'tilaus', title: 'Silmät sirrissä', giver: 'samu', district: 'tehdas', spot: 'tehdas-kaappi',
    brief: 'Kahvila Paahteen terassiaita, kolme ruskeaa ja neljäs väri, jonka saat päättää itse. Samu on luvannut olla puuttumatta mihinkään. Hän on luvannut sen ennenkin.',
    intro: [
      ['samu', 'Vaalea, tumma ja se kaikkein tummin. Neljännen sä valitset. Mä luotan suhun.'],
      ['samu', 'Miksikö mä en valitse itse? No siksi, että mä en oikeastaan... valitse sä vaan.'],
      ['raami', 'Lauta imee syiden suuntaan. Ohut kerros ensin, sitten vasta se, jonka haluat näkyvän.'],
    ],
    win: [
      ['samu', 'Nyt mä näen sen. Siis oikeasti näen.'],
      ['samu', 'Mä en erota punaista vihreästä. Puolet maailmasta on mulle ruskeaa. Mutta vaalean ja tumman mä näen paremmin kuin sä.'],
      ['samu', 'Kerro yksi juttu. Se sähkökaappi kulmalla. Onko siinä oikeasti vaaleanpunaista?'],
    ],
    lose: [['samu', 'Mä en saa tästä selvää, ja mä olen yrittänyt jo kolme kuppia. Voiko se vaalein olla vielä vaaleampi?']],
    requires: { missions: ['oq-4-5'] }, skills: { sommittelu: 1 },
    params: {
      wall: 'wood', seed: 47406, minScore: 6, theme: 'Sana PAAHDE tai oma tagisi: kolme ruskeaa ja yksi väri, jonka valitset itse.', prove: ['outline', 'layers'],
      client: { name: 'Kahvila Paahde', colors: ['c145', 'c147', 'c148'], size: 'terassin lauta-aita, noin 4 x 2 m', wants: ['Vaalein ja tummin vierekkäin', 'Yksi oma väri, vain ripaus', 'Lukee vielä silmät sirrissä'] },
    },
    constraints: { timeMin: 18, minColors: 4, maxColors: 5, requireColors: ['c145', 'c147', 'c148'] }, estimateCans: [2, 4],
    reward: { money: 95, rep: 26, rel: { samu: 1 }, flags: { samuNakee: true }, note: { id: 'oq-samu', npc: 'samu', title: 'Samun silmät', text: 'Punaisen ja vihreän eron näkee moni, vaalean ja tumman eron melkein jokainen. Rakenna työ vaalean ja tumman varaan.' } },
    penalty: { money: 24, rep: 8 },
  },
  // --- Ruusu counts: roller, budget, the last can
  {
    id: 'oq-4-7', chapter: 4, type: 'mentori', title: 'Kirvesmiehen tela', giver: 'ruusu', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Ruusu on saanut pistoraiteen aidasta kolme elementtiä ja yhden apulaisen. Apulainen olet sinä. Purkkeja hän ei ole tuonut lainkaan, pelkän ämpärin.',
    intro: [
      ['ruusu', 'Kuusi neliötä pohjaa. Purkilla se on kolme purkkia, telalla yksi litra. Kumman sä haluat kantaa?'],
      ['ruusu', 'Kostuta tela ja purista se melkein kuivaksi. Kuiva nukka juo ensimmäisen desin eikä anna sitä takaisin.'],
      ['ruusu', 'Meidän porukassa kukaan ei avaa purkkia ennen kuin pohja on kuiva. Nyt sä näet miksi.', { crew: 'betonikukat' }],
      ['ruusu', 'Sä et tullut mun porukkaan, ja se on kunnossa. Tela ei kysy jäsenkorttia.', { not: { crew: 'betonikukat' } }],
    ],
    win: [
      ['ruusu', 'Ei raitoja. Viimeiset vedot kevyesti samaan suuntaan, niin kukaan ei näe, mistä sä aloitit.'],
      ['ruusu', 'Säästit just kolme purkkia. Mä kirjoitin sen ylös. Mä kirjoitan kaiken ylös.'],
    ],
    lose: [['ruusu', 'Sä painoit. Tela ei ole höylä. Kasta ennen kuin se kuivuu, niin maali tekee työn.']],
    requires: { missions: ['c4-04'] },
    params: { lesson: 'p5-tela-pohja', minScore: 60, note: 'Kostuta tela ennen ensimmäistä kastoa. Limitä vedot, kun reuna on vielä märkä, ja viimeistele kevyesti samaan suuntaan.', skill: { valine: 1 } },
    reward: { money: 0, rep: 8, rel: { ruusu: 1 }, items: [{ pot: 'g6', ml: 500, label: 'Puoli litraa emulsiota, Luunvalkoinen' }] },
  },
  {
    id: 'oq-4-8', chapter: 4, type: 'mentori', title: 'Laskettu purkki', giver: 'ruusu', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Ruusu nostaa pöydälle sen, mitä työhön saa käyttää, ja lukitsee loput kaappiin. Kirjaimet pitää täyttää sillä, mitä pöydällä on.',
    intro: [
      ['ruusu', 'Kirvesmies mittaa kahdesti ja sahaa kerran. Maalari laskee purkit ennen kuin lähtee kotoa.'],
      ['ruusu', 'Neliö täyttä peittoa syö puoli purkkia. Kevyt sumu kauempaa syö siitä puolet. Päätä, missä sä tarvitset peittoa.'],
    ],
    win: [['ruusu', 'Jäi vielä vajaa desi. Tuo ei ollut tuuria, tuo oli laskutaitoa.'], ['ruusu', 'Mulla on keikka Kannakselle. Siellä lasketaan ihan oikeasti.']],
    lose: [['ruusu', 'Loppui kesken. Sä pelkäsit, että pohja näkyy läpi, ja maalasit saman kohdan kolmesti.']],
    requires: { missions: ['oq-4-7'] },
    params: { lesson: 'p2-dusting', lesson2: 'p3-budjetti', minScore: 64, note: 'Neliö täyttä peittoa syö noin puoli purkkia. Peitä kunnolla sieltä, minne katsotaan, ja sumuta loput kevyesti.', skill: { taytto: 2 } },
    reward: { money: 0, rep: 8, items: [{ cap: 'superfat', n: 1 }] },
  },
  {
    id: 'oq-4-9', chapter: 4, type: 'tilaus', title: 'Viimeiseen purkkiin', giver: 'ruusu', district: 'satama', spot: 'satama-halli',
    brief: 'Kannaksella on satamassa varastohalli, eikä kukaan löydä sen oikealle ovelle. Ruusu otti urakan ja laski sen purkin tarkkuudella: pohja telalla, rajat siveltimellä ja spraytä enintään kolme purkkia.',
    intro: [
      ['kannas', 'Kyltti, mutta semmoinen, jota joku jaksaa katsoa. Ja sen piti olla valmis eilen.'],
      ['ruusu', 'Kolme purkkia. Mä laskin sen kahdesti päivällä ja kerran yöllä.'],
      ['kannas', 'Sulla on Routan tarra repussa. Saako sillä alennusta myös aikataulusta?', { sponsor: 'routa' }],
      ['kannas', 'Mun kypärä on muuten suorassa. Se on tää halli, joka on vinossa.'],
    ],
    win: [
      ['kannas', 'No tuo on siisti. Mä seisoin siinä koko kahvitunnin, ja meillä on pitkä kahvitunti.'],
      ['', 'Repun pohjalla on purkki, jota kukaan ei laskenut. Kyljessä lukee Ruusun käsialalla: "Ylimääräinen".'],
      ['ruusu', 'Kirvesmies ostaa aina yhden laudan liikaa. Se ei ole laskuvirhe. Se on sulle.'],
    ],
    lose: [['ruusu', 'Numerot ei valehtele. Tehdään tää uudestaan, ja nyt sä lasket ääneen.']],
    requires: { missions: ['oq-4-8', 'c4-12'], tools: ['tela', 'sivellin'] }, skills: { valine: 2, taytto: 2 },
    params: {
      wall: 'render', seed: 47409, minScore: 6.1, theme: 'Sana VARASTO tai oma tagisi telapohjan päällä, rajat siveltimellä.', prove: ['roller', 'brush', 'clean'],
      client: { name: 'Ratavarren Asunnot', colors: [], size: 'varastohallin pääty, noin 6 x 3 m', wants: ['Pohja telalla ja rajat siveltimellä', 'Lukee pihan toiselta puolelta', 'Ei purkkiakaan yli budjetin'] },
    },
    constraints: { timeMin: 22, maxColors: 5, useTools: ['roller', 'brush'], purkkiaMax: 3 }, estimateCans: [2, 3],
    reward: { money: 120, rep: 28, rel: { ruusu: 1, kannas: 1 }, items: [{ can: 'c104', line: 'matte', n: 1, label: 'Ruusun ylimääräinen purkki, Keltainen syvä' }], skill: { valine: 3 } },
    penalty: { money: 30, rep: 9 },
  },
  // --- one can
  {
    id: 'oq-4-10', chapter: 4, type: 'jam', title: 'Yksi purkki', giver: 'utu', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Studion ovella on tyhjä purkki ja lappu: TORSTAI, YKSI. Utun jamissa jokaisella on yksi väri ja yksi purkki. Kun se loppuu, työ on valmis.',
    intro: [
      ['utu', 'Yksi.'],
      ['', 'Utu ravistaa ensin täyttä purkkia korvasi vieressä ja sitten melkein tyhjää. Täydessä kuula kolahtaa, tyhjässä se kilisee.'],
      ['utu', 'Kuuntele sitä. Se sanoo, milloin sä lopetat.'],
    ],
    win: [
      ['', 'Utun purkki yskii kesken viimeisen kirjaimen. Hän laskee sen maahan seinän viereen ja astuu taakse.'],
      ['utu', 'Valmis.'],
      ['', 'Puolikas U on seinän paras kirjain. Kukaan ei osaa selittää, miksi.'],
    ],
    lose: [['utu', 'Kaikkea ei tarvitse täyttää.'], ['', 'Se on pisin lause, jonka olet kuullut Utulta tänään.']],
    requires: { missions: ['c4-06'] }, skills: { taytto: 1, viiva: 2 },
    params: { wall: 'ratapiha', seed: 47410, writers: ['utu', 'kuura', 'poro'], limitMin: 10, place: 2, minScore: 5 },
    constraints: { maxColors: 1, purkkiaMax: 1 }, estimateCans: [1, 1],
    reward: { money: 60, rep: 22, rel: { utu: 1 }, items: [{ can: 'm0', line: 'chrome', n: 1, ml: 200, label: 'Puolikas kromipurkki, Utulta' }], skill: { purkki: 2 }, note: { id: 'oq-utu', npc: 'utu', title: 'Utun purkki', text: 'Punnitse purkki kädessä ja kuuntele kuulaa. Ja tiedä, mikä kirjaimista saa jäädä vajaaksi.' } },
    penalty: { money: 15, rep: 7 },
  },
  // --- Raami's big piece: one long day from the pencil to the last light
  {
    id: 'oq-4-11', chapter: 4, type: 'luonnos', title: 'Iso piece, aamu', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami on varannut Pajakoulun takaseinän sinulle koko päiväksi. Kahvi on kiehunut kahdesti ja purkit ovat vielä kaapissa. Ensin kynä.',
    intro: [
      ['raami', 'Tänään sä teet yhden. Et kolmea, et puolikasta. Yhden kokonaisen.'],
      ['raami', 'Paperilla virhe maksaa pyyhekumin, seinällä purkin. Piirrä niin kauan, että sua alkaa kyllästyttää.'],
    ],
    win: [
      ['raami', 'Tuossa on jo kaikki. Nyt sun pitää enää tehdä se uudestaan kaksikymmentä kertaa isompana.'],
      ['raami', 'Ota kahvi. Se on pahaa, mutta se on lämmintä.'],
    ],
    lose: [['raami', 'Kolme kirjainta sä tiedät ja loput arvaat. Tiedä nekin ensin paperilla.']],
    requires: { missions: ['c4-04'], tools: ['blackbook'] },
    params: { task: 'piece3d', minScore: 5.5 },
    reward: { money: 10, rep: 10 },
  },
  {
    id: 'oq-4-12', chapter: 4, type: 'mentori', title: 'Iso piece, päivä', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Keskipäivä ja yhdeksän vaihetta. Raami istuu käännetyn ämpärin päällä ja sanoo jokaisen jälkeen saman sanan: odota.',
    intro: [
      ['raami', 'Järjestys on vanhempi kuin me kumpikaan. Pohja, luonnos, fill, tausta, outline, kolmedee, valot.'],
      ['raami', 'Joka kerros kuivuu ennen seuraavaa. Se on ainoa kohta tässä työssä, jossa saa istua.'],
      ['raami', 'Haaralan seinäpäivässä sulla oli melkein sama järjestys. Sä vaan et tiennyt sitä itse.', { score: { 'c1-13': 6.5 } }],
    ],
    win: [['raami', 'Kukaan ei näe enää sun pohjaa eikä luonnosta. Ne näkee vaan, että kaikki pitää.'], ['raami', 'Syö jotain. Illalla sama, mutta mä en ole avuksi.']],
    lose: [['raami', 'Sä menit outlineen, kun fill oli vielä märkä. Nyt musta on oranssia ja oranssi on mustaa. Odota.']],
    requires: { missions: ['oq-4-11'] },
    params: { lesson: 'p3-fullcolor', minScore: 62, note: 'Rakenna takaa eteen: pohja, fill, tausta, outline, kolmedee, valot. Seuraava kerros vasta, kun edellinen on kuiva sormelle.', skill: { outline: 2 } },
    reward: { money: 0, rep: 12 },
  },
  {
    id: 'oq-4-13', chapter: 4, type: 'jury', title: 'Iso piece, ilta', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Valoa on jäljellä puoli tuntia ja takaseinä on yhä tyhjä. Luonnos on taskussa ja järjestys päässä. Nyt omalla nimellä, omilla purkeilla ja ilman neuvoja.',
    intro: [
      ['raami', 'Mä en sano mitään. Mä olen sanonut jo kaiken kahdesti.'],
      ['sanni', 'Mä toin pullaa ja taskulampun. Raami lupasi, että täällä nähdään tänään jotain kokonaista.'],
      ['raami', 'Mä sanoin, että ehkä.'],
    ],
    win: [
      ['raami', 'Älä laita viimeistä valoa. Jätä tuo yksi kohta auki, tuolta ylhäältä.'],
      ['raami', 'Se kuuluu aina seuraavalle. Mullakin on yksi semmoinen jossain. Kukaan ei ole vielä huomannut.'],
      ['', 'Seinä on valmis, ja siitä puuttuu yksi valkoinen piste. Et saa siitä silmiäsi irti.'],
    ],
    lose: [['raami', 'Piece on kaikki sun kädet yhdellä seinällä. Yksi niistä väsyi. Tule huomenna, seinä ei mene mihinkään.']],
    requires: { missions: ['oq-4-12'] }, skills: { fade: 1, outline: 2, d3: 1 },
    params: { wall: 'blocks', seed: 47413, minScore: 6.2, theme: 'Kokonainen piece omalla tagillasi: häivytetty fill, outline ja 3D.', prove: ['fade', 'outline', 'd3'] },
    constraints: { timeMin: 24, minColors: 4 }, estimateCans: [3, 5],
    reward: { money: 80, rep: 30, rel: { raami: 1 }, flags: { viimeinenValo: true }, skill: { outline: 3 }, note: { id: 'oq-valo', npc: 'raami', title: 'Yksi valo auki', text: 'Pajakoulun takaseinässä on sinun piecesi, josta puuttuu yksi valkoinen piste. Raami sanoo, että se kuuluu seuraavalle.' } },
    penalty: { money: 20, rep: 9 },
  },
]);

// ---------------------------------------------------------------- chapter 5
L([
  // --- Aaro's dark room: what glows, and what only thinks it does
  {
    id: 'oq-5-1', chapter: 5, type: 'mentori', title: 'Aaron pimiö', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Aaro on pimentänyt alikulun huoltokopin mustalla kankaalla. Sisällä on lamppu, jonka hän osti suljetusta tanssipaikasta. Sen valossa maalit kertovat, mitä ne oikeasti ovat.',
    intro: [
      ['aaro', 'Ovi kiinni! Hyvä. Tää on ultraviolettia. Tää on ainoa lamppu, joka ei imartele ketään.'],
      ['aaro', 'Katso! Neon hehkuu ja sun kengännauhat hehkuu, mutta valkoinen maali sammuu. Se vain luuli hehkuvansa.'],
      ['aaro', 'Tavallisessa valossa hehku pitää rakentaa itse. Tumma ympärille, pehmeä kajo, vaalea ydin. Tee mulle putki, joka surisee.'],
    ],
    win: [
      ['aaro', 'Se surisi! Mä melkein hain sähkömiehen.'],
      ['', 'Kun lamppu kääntyy, seinästä nousee esiin vanha pinkki kirjain. Joku on harjoitellut täällä ennen sinua.'],
      ['aaro', 'Toi on Hallan, viime syksyltä. Se kävi täällä yhden kerran. Se ei sanonut mitään, se nyökkäsi lampulle.'],
    ],
    lose: [['aaro', 'Hehku ja putki on yhtä kirkkaita, joten kumpikaan ei loista. Hehku kauempaa ja kevyemmin!']],
    requires: { missions: ['c5-01'] },
    params: { lesson: 'p4-neonputki', minScore: 64, note: 'Hehku on kolme kerrosta: tumma ympärille, pehmeä kajo kaukaa ja vaalea ydin viimeisenä. Ilman tummaa mikään ei hehku.', skill: { erikois: 2 } },
    reward: { money: 0, rep: 12, rel: { aaro: 1 } },
  },
  {
    id: 'oq-5-2', chapter: 5, type: 'mentori', title: 'Lyhdyn alla', giver: 'kajo', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Kellohallin kujalla palaa yksi lyhty ja Kajon termari höyryää. Hän on maalannut tässä satoja öitä ja tietää, millä tavalla värit valehtelevat lyhdyn alla.',
    intro: [
      ['kajo', 'Tän lyhdyn alla keltainen ja valkoinen on sama väri. Sininen on musta. Vihreästä ei tiedä kukaan.'],
      ['kajo', 'Mä kirjoitan purkin kylkeen teipille värin nimen ennen kuin aurinko laskee. Ekana yönä mä en kirjoittanut.'],
      ['kajo', 'Mä toin sun kupin kontista. Se kulkee nyt mukana.', { crew: 'yovuoro' }],
      ['kajo', 'Kahvia riittää, vaikka sä nukut öisin.', { not: { crew: 'yovuoro' } }],
    ],
    win: [['kajo', 'Valo tulee vain tuolta, ja sä uskoit sitä. Moni maalaa yöllä niin kuin olisi päivä.']],
    lose: [['kajo', 'Sä laitoit valoa joka puolelle. Lyhtyjä on yksi. Kaikki muu on yötä.']],
    requires: { missions: ['oq-5-1'] },
    params: { lesson: 'p4-reunavalo', lesson2: 'p4-yovalo', minScore: 64, note: 'Lyhdyn valo syö värejä: keltainen ja valkoinen näyttää samalta, sininen mustalta. Merkitse purkit, kun on vielä valoisaa.', skill: { fade: 2 } },
    reward: { money: 0, rep: 12, rel: { kajo: 1 } },
  },
  {
    id: 'oq-5-3', chapter: 5, type: 'jury', title: 'Yksi sulake', giver: 'aaro', district: 'keskusta', spot: 'keskusta-kellohalli',
    brief: 'Aaro pitää kellohallin kujalla valoharjoituksen ennen välierää. Kolmekymmentä lamppua, yleisöä ja vanha sulaketaulu. Maalaa työ, joka hehkuu, kun kaikki palaa.',
    intro: [
      ['aaro', 'Kolmekymmentä lamppua ja yksi sulake. Se on kestänyt jo kymmenen vuotta!'],
      ['kajo', 'Kymmenen vuotta on sulakkeelle pitkä aika.'],
      ['aaro', 'Kide lähetti sulle terveisiä. Ne haluaa, että hehkuu niin kuin mainoksessa.', { sponsor: 'kide' }],
    ],
    win: [
      ['', 'Kesken aplodien napsahtaa. Kuja pimenee, neon sammuu seinään ja yleisö kaivaa puhelimet esiin.'],
      ['aaro', 'Mä näen sen silti! Vaalea ja tumma kantaa, vaikka hehku meni. Sä rakensit siihen varavirran!'],
      ['kajo', 'Nyt sä osaat maalata yöllä.'],
    ],
    lose: [['aaro', 'Lamput palaa, mutta siristä silmiä. Pelkkää pinkkiä sumua. Muoto ensin, hehku vasta sitten!']],
    requires: { missions: ['oq-5-2', 'c5-04'] }, skills: { erikois: 2, fade: 2 },
    params: { wall: 'yotiili', seed: 47503, minScore: 6.5, theme: 'Hehkuva piece omalla tagillasi. Sen pitää pysyä luettavana, vaikka lamput sammuisivat.', prove: ['neon', 'highlight'] },
    constraints: { timeMin: 22, minColors: 4, maxColors: 7 }, estimateCans: [2, 4],
    reward: { money: 110, rep: 30, rel: { aaro: 1 }, items: [{ can: 'n3', line: 'neon', n: 1 }], flags: { sulake: true }, note: { id: 'oq-varavirta', npc: 'aaro', title: 'Varavirta', text: 'Neon tarvitsee lampun, vaalea ja tumma eivät tarvitse mitään. Rakenna ensin työ, joka kestää sähkökatkon.' } },
    penalty: { money: 28, rep: 9 },
  },
  // --- the chrome king: an old car painter, three thin coats and a name nobody asked for
  {
    id: 'oq-5-4', chapter: 5, type: 'mentori', title: 'Pakoputki', giver: 'kalevi', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Teron pyöräpajan naapurissa on autotalli, jonka ovi on ollut kiinni kymmenen vuotta. Nyt se on raollaan. Sisällä on eläkkeellä oleva automaalari ja pakoputki, joka kiiltää kuin uusi.',
    intro: [
      ['kalevi', 'Sinäkö se maalaat purkeilla? Pudista takki ulkona, ennen kuin tulet sisään.'],
      ['kalevi', 'Katso tätä putkea. Siinä ei ole yhtään harmaata. Siinä on taivas, räystäs ja mun vanha naama.'],
      ['kalevi', 'Pyöreä pinta on neljä raitaa. Valo, väri, tumma, ja ihan reunassa vielä vähän valoa takaisin. Sen viimeisen kaikki unohtaa.'],
    ],
    win: [['kalevi', 'No niin. Se on pyöreä. Mä luulin, että purkilla saa vain sotkua.'], ['kalevi', 'Älä kerro Terolle, että mä kehuin.']],
    lose: [['kalevi', 'Tummin on sulla ihan reunassa. Siirrä sitä vähän sisemmäs. Reunaan kimpoaa valo takaisin.']],
    requires: { chapter: 5 },
    params: { lesson: 'p3-sylinteri', minScore: 64, note: 'Pyöreässä pinnassa tummin kohta ei ole reunassa vaan vähän sen sisäpuolella. Reunaan palaa valo, joka kimpoaa ympäristöstä.', skill: { fade: 2 } },
    reward: { money: 0, rep: 12, rel: { kalevi: 1 } },
  },
  {
    id: 'oq-5-5', chapter: 5, type: 'harjoitus', title: 'Kolme ohutta', giver: 'kalevi', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Kalevi on kastellut autotallin lattian, ettei pöly nouse. Kromi, candy ja kymmenen minuuttia kerrosten välissä. Hänellä on munakello, eikä hän myönnä sen olevan munakello.',
    intro: [
      ['kalevi', 'Pöly on ainoa vihollinen, jota mä olen ikinä kunnioittanut. Siksi lattia on märkä.'],
      ['kalevi', 'Lakka on kolme ohutta kerrosta. Yksi paksu on valuma, joka ei vielä tiedä sitä.'],
      ['kalevi', 'Kun kello soi, saat jatkaa. Mä olen istunut tässä tuolissa kaksi vuotta, kymmenen minuuttia kerrallaan.'],
    ],
    win: [['kalevi', 'Syvä. Tuohon voisi pudota. Tuollaisia ovia mä tein, kun sua ei vielä ollut.'], ['kalevi', 'Tunnetko sä museon Leenan? Siellä on yksi vaunu, jota mä en ole käynyt katsomassa.']],
    lose: [['kalevi', 'Kiire näkyy. Kello ei soinut, ja sä koskit siihen silti.']],
    requires: { missions: ['oq-5-4', 'c5-10'] },
    params: { lessons: ['p4-kromi', 'p4-candy'], min: 8 },
    reward: { money: 5, rep: 8, note: { id: 'oq-kello', npc: 'kalevi', title: 'Munakello', text: 'Kolme ohutta kerrosta, kymmenen minuuttia välissä. Candy tummuu joka kerroksella, joten pidä käsi tasaisena.' } },
  },
  {
    id: 'oq-5-6', chapter: 5, type: 'tilaus', title: 'Nimetön kromi', giver: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Museovaunun kyljessä on ollut kromikirjaimet ja punainen lakka. Vanhassa valokuvassa niistä näkyy puolet. Leena haluaa ne takaisin, ja Kalevi tuli kantamaan purkkeja.',
    intro: [
      ['leena', 'Puolet näkyy kuvassa. Loput on valitettavasti arvailua.'],
      ['kalevi', 'Ei ole.'],
      ['leena', 'Anteeksi, kuka te olettekaan?'],
      ['kalevi', 'Mä vain kannan purkkeja.'],
    ],
    win: [
      ['leena', 'Arkistossa on joka ruuvin hinta. Maalarin kohdalla lukee vain "maalari".'],
      ['kalevi', 'Kesätyö. Mä olin kuudentoista. Ei kukaan kysynyt.'],
      ['', 'Leena ojentaa sinulle tussin ja vaunun kulman. Annat tussin eteenpäin. Kalevin käsi tärisee vähän, mutta teksti on suora.'],
    ],
    lose: [['kalevi', 'Kromi on harmaata, jos se ei saa mustaa viereensä. Ja lakka meni kerralla. Kello, muistatko.']],
    requires: { missions: ['oq-5-5', 'c2-06'] }, skills: { erikois: 2 },
    params: {
      wall: 'wagon', seed: 47506, minScore: 6.6, theme: 'Sana RATA tai oma tagisi: kromikirjaimet, candy punainen lakka ja yksi valkoinen välähdys.', prove: ['chrome', 'candy', 'highlight'],
      client: { name: 'Rautatiemuseo', colors: ['m0', 'k0'], size: 'museovaunun kylki, noin 5 x 2 m', wants: ['Kromi, musta raja ja välähdys', 'Lakka ohuina kerroksina', 'Ei valumia pellillä'] },
    },
    constraints: { timeMin: 22, minColors: 3, maxColors: 6, requireColors: ['m0', 'k0'] }, estimateCans: [2, 4],
    reward: { money: 150, rep: 34, rel: { leena: 1, kalevi: 2 }, items: [{ can: 'k0', line: 'candy', n: 1 }, { can: 'm0', line: 'chrome', n: 1 }], flags: { kalevinNimi: true }, skill: { erikois: 3 }, note: { id: 'oq-kalevi', npc: 'kalevi', title: 'Vaunun kulma', text: 'Kulmassa lukee nyt pienellä: K., kesätyö. Se odotti yli viisikymmentä vuotta, että joku ojentaa tussin.' } },
    penalty: { money: 38, rep: 10 },
  },
  // --- Mirja's tape measure: grid, scale, ten steps back
  {
    id: 'oq-5-7', chapter: 5, type: 'mentori', title: 'Mirjan mittanauha', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Mirjalla on kansiossa pieni luonnos ja laukussa mittanauha, jota hän ei lainaa kenellekään. Tänään hän näyttää, miten arkin kokoisesta kuvasta tulee kymmenen metriä.',
    intro: [
      ['mirja', 'Paperi on arkin kokoinen ja seinä kymmenen metriä. Siinä välissä on ruudukko ja aika paljon kävelyä.'],
      ['mirja', 'Yhtä monta ruutua molempiin. Sitten sä siirrät yhden ruudun kerrallaan etkä mieti koko kuvaa ollenkaan.'],
      ['mirja', 'Ja joka rivin jälkeen kymmenen askelta taakse. Mä lasken ne ääneen. Se kuuluu virkaan.'],
    ],
    win: [
      ['mirja', 'Se on sama kuva. Lautakunnassa on kolme ihmistä, jotka ei uskoisi tätä, ja yksi niistä on insinööri.'],
      ['', 'Mittanauhan kotelossa on kulunut nimilappu: M. Saarela, kuvataidelinja.'],
    ],
    lose: [['mirja', 'Kolmas rivi lähti vaeltamaan. Tarkista ensin ruudun kulmat, sitten vasta viiva.']],
    requires: { missions: ['c5-01'] },
    params: { lesson: 'p5-muraali', lesson2: 'p4-luonnoksesta', minScore: 62, note: 'Piirrä luonnokseen ja seinään sama ruudukko ja siirrä yksi ruutu kerrallaan. Joka rivin jälkeen kymmenen askelta taakse.', skill: { sommittelu: 2 } },
    reward: { money: 0, rep: 12, rel: { mirja: 1 } },
  },
  {
    id: 'oq-5-8', chapter: 5, type: 'tilaus', title: 'Hakemus neljätoista', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Kulttuuritoimen kaapista löytyi vanha hakemus: luonnos ilman nimeä, yksi sana, kaksi sinistä ja paljon tyhjää. Se hylättiin aikanaan. Mirja haluaa nähdä sen vihdoin seinällä.',
    intro: [
      ['mirja', 'Perustelu oli, että se ei kanna kauas. Mä haluaisin nyt vain tarkistaa asian.'],
      ['raami', 'Kuka sen piirsi?'],
      ['mirja', 'Hakija oli unohtanut nimensä. Semmoista sattuu.'],
      ['mirja', 'Sulla on muutenkin kansio täynnä mun papereita. Tää on niistä vanhin.', { route: 'muraali' }],
    ],
    win: [
      ['', 'Kymmenen askelta taakse. Tällä kertaa Mirja ei laske ääneen.'],
      ['mirja', 'Se kantaa. Se olisi kantanut silloinkin.'],
      ['', 'Luonnoksen reunassa on sama käsiala kuin mittanauhan kotelossa. Et sano siitä mitään. Mirja huomaa, ettet sano.'],
    ],
    lose: [['mirja', 'Läheltä kaunis, mutta kymmenen askeleen päässä se hajoaa. Isommat muodot ja enemmän tyhjää. Niin siinä luonnoksessakin on.']],
    requires: { missions: ['oq-5-7'], tools: ['tela'] }, skills: { sommittelu: 2, valine: 2 },
    params: {
      wall: 'underpass', seed: 47508, minScore: 6.6, criteria: { sommittelu: 6 }, theme: 'Sana MERI tai oma tagisi isona: telapohja, kaksi sinistä ja reilusti tyhjää ympärille.', prove: ['roller', 'layers'],
      client: { name: 'Kivisataman kulttuuritoimi', colors: ['c128', 'c125'], size: 'alikulun toinen seinä, noin 10 x 3 m', wants: ['Luettava kymmenen askeleen päästä', 'Pohja telalla', 'Tyhjä tila on osa kuvaa'] },
    },
    constraints: { timeMin: 24, maxColors: 5, useTools: ['roller'], requireColors: ['c128', 'c125'] }, estimateCans: [2, 4],
    reward: { money: 150, rep: 34, rel: { mirja: 1 }, items: [{ pot: 'c128', ml: 1000 }], flags: { mirjanLuonnos: true }, skill: { sommittelu: 3 }, note: { id: 'oq-mirja', npc: 'mirja', title: 'Hakemus neljätoista', text: 'Hylätty kerran, maalattu nyt. Mirja sanoo, että kaapissa on vielä kolmetoista muuta.' } },
    penalty: { money: 38, rep: 10 },
  },
  // --- two vanishing points: Taiga does not guess
  {
    id: 'oq-5-9', chapter: 5, type: 'mentori', title: 'Kaksi pakopistettä', giver: 'taiga', district: 'keskusta', spot: 'keskusta-kaappi',
    brief: 'Taiga on vetänyt sähkökaapista narun kadun yli lyhtypylvääseen ja toisen kukkakaupan ovelle. Ohikulkijat hyppivät yli. Taigan mielestä he voisivat myös kiertää.',
    intro: [
      ['taiga', 'Pakopiste ei ole tässä. Se on tuolla pylväässä. Toinen on kukkakaupan oven yläkulmassa.'],
      ['taiga', 'Muut arvaa kulman ja korjaa sitä sitten tunnin. Mä en arvaa. Mä laitan narun.'],
      ['taiga', 'Sulla on Vornan viivain. Mä tunnen ton naarmun. Se ei anna sitä kenellekään.', { flag: 'vornanViivain' }],
    ],
    win: [['taiga', 'Joka särmä osuu pylvääseen. Mä tarkistin kahdesti, koska eka kerta olisi voinut olla tuuria.']],
    lose: [['taiga', 'Vasen puoli menee pisteeseen ja oikea sinne, minne sattuu. Naru on tuossa. Käytä sitä.']],
    requires: { missions: ['c5-06'] },
    params: { lesson: 'p3-3d-2pp', minScore: 64, note: 'Vie pakopisteet kauas toisistaan, vaikka seinän ulkopuolelle. Pystyviivat pysyy pystyssä, kaikki muu menee kohti pistettä.', skill: { d3: 2 } },
    reward: { money: 0, rep: 12, rel: { taiga: 1 } },
  },
  {
    id: 'oq-5-10', chapter: 5, type: 'battle', title: 'Kolme astetta', giver: 'taiga', district: 'keskusta', spot: 'keskusta-kaappi',
    brief: 'Taiga haluaa battlen sähkökaapilla, jossa on oikea kulma valmiina. Kaksitoista minuuttia ja ensimmäistä kertaa ilman narua. Se ei ollut hänen ideansa.',
    intro: [
      ['taiga', 'Kaupunki vei narun. Joku oli kompastunut siihen kesken puhelun.'],
      ['taiga', 'Mä tiedän, missä pisteet on. Mä en vain näe niitä. Se on eri asia, ja mä inhoan sitä.'],
      ['taiga', 'Harmaa Linja maksoi mulle siitä, ettei mikään näytä miltään. Tästä ei maksa kukaan. Tää on mukavampaa.', { route: 'crew' }],
    ],
    win: [
      ['taiga', 'Mä arvasin oikean laidan. Ekaa kertaa elämässä. Se meni kolme astetta pieleen.'],
      ['', 'Se vino kirjain on koko kaapin paras. Se näyttää siltä kuin se olisi juuri lähdössä jonnekin.'],
      ['taiga', 'Älä kerro Vornalle.'],
    ],
    lose: [['taiga', 'Sun pisteet liikkui kesken battlen. Päätä ne ennen ensimmäistä vetoa ja luota niihin.']],
    requires: { missions: ['oq-5-9'] }, skills: { d3: 2 },
    params: { rival: 'taiga', limitMin: 12, mustWin: true, wall: 'kaappi', seed: 47510, prove: ['d3'] }, estimateCans: [1, 3],
    reward: { money: 100, rep: 30, lossRep: 6, rel: { taiga: 1 }, items: [{ cap: 'needle', n: 1 }, { cap: 'pocket', n: 1 }], flags: { taigaArvasi: true }, skill: { d3: 3 } },
    penalty: { money: 25, rep: 9 },
  },
  // --- double exposure: two names on one wall, and whose the other one is
  {
    id: 'oq-5-11', chapter: 5, type: 'mentori', title: 'Rikkinäinen kamera', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami etsi suodatinpusseja ja löysi kenkälaatikon. Siinä on valokuva, jossa on kaksi seinää päällekkäin, koska kamera ei kelannut. Se on hänestä ainoa hyvä kuva, jonka hän on ottanut.',
    intro: [
      ['raami', 'Filmi jäi jumiin. Kaksi kuvaa samassa ruudussa. Mä luulin, että mä pilasin molemmat.'],
      ['raami', 'Sullakin on yksi seinä, joka on olemassa enää kuvassa. Sä tiedät siis, mistä mä puhun.', { picked: { 'c2-v1': 'kuva' } }],
      ['raami', 'Sä buffasit kerran oman seinäsi itse. Mulla ei ole ikinä ollut pokkaa siihen.', { picked: { 'c2-v1': 'buffaa' } }],
      ['', 'Kuvassa on kaksi nimeä. Toinen on Raamin. Toisen päällä on Raamin peukalo.'],
    ],
    win: [['raami', 'Kumpikaan ei peitä toista. Se on vaikeampaa kuin miltä se kuulostaa, enkä mä nyt puhu maalista.']],
    lose: [['raami', 'Toinen meni liian paksuksi ja söi ensimmäisen. Ohuemmin. Kummankin pitää saada hengittää.']],
    requires: { missions: ['c5-10'] },
    params: { lesson: 'p4-kaksoisvalotus', minScore: 64, note: 'Kaksi nimeä mahtuu samaan kohtaan, jos pohja on kirkas ja kerrokset ohuita. Kumpikaan ei peitä toista, ne sekoittuu.', skill: { kirjain: 2 } },
    reward: { money: 0, rep: 12 },
  },
  {
    id: 'oq-5-12', chapter: 5, type: 'valinta', title: 'Toinen nimi', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Alikulun vapaa seinä on sinun yhden illan. Luonnoksessa on sinun tagisi ja sen alla kohta, johon mahtuu toinen nimi.',
    params: {
      goal: 'Päätä, kenen nimi tulee sinun nimesi alle', ask: 'Kenen nimi tulee sun nimen alle?', lead: 'Kaksi nimeä samassa kohdassa. Molemmat voi lukea, jos niin haluaa.',
      scene: [
        ['', 'Raami katsoo luonnosta pitkään ja kääntää sen toisin päin. Se ei auta.'],
        ['raami', 'Oma nimi on helppo. Sen osaa jokainen toy.'],
        ['raami', 'Toisen nimi pitää tarkoittaa.'],
      ],
      options: [
        { id: 'raami', name: 'Raami', short: 'R', color: '#e2d09e', body: ['Hän antoi sulle ensimmäisen purkin.', 'Hän tulee sanomaan, että se on liikaa.'], perk: 'Raami muistaa tämän', set: { flags: { kaksoisnimi: 'raami' }, rel: { raami: 1 } }, line: 'Alle tulee Raami.', after: [['raami', 'Älä nyt. Laita joku nuorempi.'], ['', 'Hän ei kuitenkaan lähde pois.']] },
        { id: 'halla', name: 'Halla', short: 'H', color: '#9fd3e6', body: ['Samat seinät, eri puolet.', 'Hänen nimeään ei ole kukaan muu maalannut.'], perk: 'Halla muistaa tämän', when: { rel: { halla: 1 } }, why: 'Halla ei vielä luota sinuun', set: { flags: { kaksoisnimi: 'halla' }, rel: { halla: 1 } }, line: 'Alle tulee Halla.', after: [['halla', 'Satamassa mä pyysin sua maalaamaan mun crewin nimen. Sä sanoit ei. Nyt sä maalaat mun.', { flag: { hallaTarjous: 'ei' } }], ['halla', 'Kontissa sä maalasit meidän nimellä, eikä kukaan saanut tietää. Tän saa lukea kuka vaan.', { flag: { hallaTarjous: 'kylla' } }], ['halla', 'Kontissa oltiin vierekkäin. Nyt päällekkäin. Kylmällä Sivulla ei ole tälle sanaa.', { flag: { hallaTarjous: 'vierekkain' } }], ['halla', 'Kaksi ällää. Tarkista ne.']] },
        { id: 'crew', name: '{crew}', short: 'CR', color: '#7fd1ff', body: ['Yksi sana, monta kättä.', 'Siitä tulee ahdas, ja niin kuuluukin.'], perk: 'Crew muistaa tämän', when: { crew: true }, why: 'Vaatii crewin', set: { flags: { kaksoisnimi: 'crew' }, rel: { crew: 1 } }, line: 'Alle tulee {crew}.', after: [['@crew', 'Meidän kaikkien nimi sun alla? Ahdasta. Tee se silti.']] },
        { id: 'tyhja', name: 'Jätä se tyhjäksi', short: '?', color: '#b4b5b8', body: ['Joku puuttuu vielä.', 'Sä et tiedä, kuka se on. Seinä voi odottaa.'], perk: 'Kohta pysyy auki', set: { flags: { kaksoisnimi: 'tyhja' } }, line: 'Alle jää tyhjä kohta.', after: [['raami', 'Tyhjäkin on nimi. Se vain odottaa kantajaansa.']] },
      ],
    },
    requires: { missions: ['oq-5-11'] },
    reward: { money: 0, rep: 8 },
  },
  {
    id: 'oq-5-13', chapter: 5, type: 'jury', title: 'Kaksi nimeä päällekkäin', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Yksi ilta, yksi seinä ja kaksi nimeä samassa kohdassa. Kirkas pohja, ohuet kerrokset ja hermot, jotka kestävät sen, että kumpikaan ei ole päällimmäisenä.',
    intro: [
      ['raami', 'Kromi tai valkoinen alle ja läpikuultava päälle. Aloita siitä, jonka haluat nähdä toisena.'],
      ['raami', 'Mä menen tohon portaille. En mä katso. Mä juon kahvia siihen suuntaan.'],
    ],
    win: [
      ['', 'Alikulkuun tulija lukee ensin sinun nimesi. Kolmen askeleen päässä siitä tulee toinen.'],
      ['raami', 'Sä laitoit mut alle. Sieltä mä olen aina katsonutkin.', { flag: { kaksoisnimi: 'raami' } }],
      ['halla', 'Molemmat voi lukea. Se on harvinaista.', { flag: { kaksoisnimi: 'halla' } }],
      ['@crew', 'Mä luin sen bussista. Ensin sä, sitten me. Juuri niin päin.', { flag: { kaksoisnimi: 'crew' } }],
      ['raami', 'Siinä on kolo yhdelle nimelle. Joku kasvaa siihen vielä. Ne kasvaa aina.', { flag: { kaksoisnimi: 'tyhja' } }],
    ],
    lose: [['raami', 'Toinen nimi hukkui. Se on aina se toinen, joka hukkuu, ellei siitä pidä kiinni.']],
    requires: { missions: ['oq-5-12'] }, skills: { erikois: 2, kirjain: 2 },
    params: { wall: 'underpass', seed: 47513, minScore: 6.6, theme: 'Kaksi nimeä päällekkäin: oma tagisi ja se, jonka valitsit. Molempien pitää näkyä.', prove: ['special', 'layers'] },
    constraints: { timeMin: 22, minColors: 3 }, estimateCans: [2, 4],
    reward: { money: 100, rep: 32, items: [{ can: 'k1', line: 'candy', n: 1 }], flags: { kaksiNimea: true }, skill: { erikois: 3 } },
    penalty: { money: 25, rep: 10 },
  },
]);

// ---------------------------------------------------------------- chapter 6
L([
  // --- Myrsky's storm school: wind, rain, thunder, calm. Every arrow is a promise.
  {
    id: 'oq-6-1', chapter: 6, type: 'harjoitus', title: 'Myrskykoulu: tuuli', giver: 'myrsky', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Myrsky pitää kerran vuodessa koulua, jota kukaan ei ole pyytänyt. Oppitunteja on neljä, ja ne ovat säätiloja. Ensimmäinen on tuuli, ja sen kaikki haluaisivat hypätä yli.',
    intro: [
      ['myrsky', 'Kaikki tulee mun luo nuolten takia. Kukaan ei kysy, mistä tuulee.'],
      ['myrsky', 'Tuuli kaataa koko sanan samaan suuntaan. Jos yksi kirjain nojaa vastaan, se ei ole tyyli. Se on vahinko.'],
      ['myrsky', 'Kaaria ja kallistusta. Kyllä, kuninkaanseinän alla. Älä huokaile, mä kuulen sen.'],
    ],
    win: [['myrsky', 'Nyt ne nojaa yhteen. Siitä voi rakentaa sään.']],
    lose: [['myrsky', 'Kolme kirjainta länteen ja yksi itään. Se on puuska, ei tuuli.']],
    requires: { chapter: 6 },
    params: { lessons: ['p2-kallistus', 't-skaari'], min: 7 },
    reward: { money: 5, rep: 8 },
  },
  {
    id: 'oq-6-2', chapter: 6, type: 'apurina', title: 'Myrskykoulu: sade', giver: 'myrsky', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Myrsky piirtää luurangon, vetää outlinen ja sytyttää kipinät. Kaikki muu on sinun: paksuus, nuolet ja syvyys. Hän vannoo, ettei neuvo. Hän neuvoo.',
    intro: [
      ['myrsky', 'Toinen myrsky on sade. Pisarat osuu toisiinsa ja niistä tulee joki. Niin käy kirjaimillekin.'],
      ['myrsky', 'Mä piirrän luut, sä kasvatat lihan. Kirjaimet saa mennä päällekkäin, mutta joka luun pitää löytyä.'],
      ['myrsky', 'Mä sanoin sua kerran kaappityöläiseksi. Mä olen siitä puoliksi pahoillani.', { done: 'c4-06' }],
    ],
    win: [['myrsky', 'Mä löydän joka luun. Pimeässä, vesisateessa ja väsyneenä. Se on wildstyle.']],
    lose: [['myrsky', 'Tämä on lätäkkö. Kaunis lätäkkö. Missä luut on?']],
    requires: { missions: ['oq-6-1', 'c6-01'] }, skills: { kirjain: 1, d3: 2 },
    params: { lesson: 'p4-wildfull', with: 'myrsky', player: [1, 2, 4], minScore: 64, note: 'Wildstylen alla on aina luettava luuranko. Kirjaimet saa mennä päällekkäin, kunhan jokaisen rungon löytää.', skill: { kirjain: 2 } },
    reward: { money: 10, rep: 12, rel: { myrsky: 1 } },
  },
  {
    id: 'oq-6-3', chapter: 6, type: 'mentori', title: 'Myrskykoulu: ukkonen', giver: 'myrsky', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Mäen takana jyrisee oikeasti. Myrsky katsoo kelloa, pilveä ja sinua, tässä järjestyksessä. Pilvi sanoo kahdeksan minuuttia.',
    intro: [
      ['myrsky', 'Kolmas on ukkonen. Se ei odota, että sä päätät. Sä päätät ennen sitä.'],
      ['myrsky', 'Salama on kaunis vain siksi, että se tietää, mihin se iskee. Sano mulle järjestys ennen ensimmäistä vetoa.'],
    ],
    win: [
      ['', 'Viimeinen viiva ja ensimmäinen pisara osuvat muuriin melkein yhtä aikaa.'],
      ['myrsky', 'Tuo ukkonen oli tilattu. Ei ollut. Mutta kerro kaikille, että oli.'],
    ],
    lose: [['myrsky', 'Sä mietit väriä, kun olisi pitänyt vetää. Mieti kuivana, maalaa märkänä.']],
    requires: { missions: ['oq-6-2'] },
    params: { lesson: 'p2-freestyle', lesson2: 'p4-kello', minScore: 66, note: 'Päätä järjestys ennen kuin kello käy. Ensin se, mikä vie eniten aikaa, viimeiseksi se, minkä voi jättää pois.', skill: { viiva: 2 } },
    reward: { money: 0, rep: 12, items: [{ cap: 'nyfat', n: 2 }] },
  },
  {
    id: 'oq-6-4', chapter: 6, type: 'jury', title: 'Myrskykoulu: tyyni', giver: 'myrsky', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Neljättä myrskyä kukaan ei osaa pelätä, koska se on tyyni. Pistoraiteen aidalla ei saa olla yhtään nuolta, joka ei vie mihinkään. Myrsky aikoo kysyä jokaisesta erikseen.',
    intro: [
      ['myrsky', 'Nuoli on lupaus. Jos se ei vie mihinkään, sä olet valehdellut seinälle.'],
      ['myrsky', 'Mä osoitan ja kysyn: minne? Sä vastaat. Ääneen.'],
    ],
    win: [
      ['', 'Vastaat jokaisen nuolen kohdalla. Sitten kysyt, minne Myrskyn omat nuolet vievät.'],
      ['', 'Kutomo, tunneli, nuorisotalo. Nuolet kulkevat seinältä seinälle läpi koko kaupungin. Viimeinen osoittaa Pajakoulun oveen.'],
      ['myrsky', 'Raami opetti mulle viivan, kun mä olin neljätoista. Mä en ole ikinä sanonut kiitos. Mä olen vain maalannut sitä.'],
    ],
    lose: [['myrsky', 'Tuo nuoli osoittaa roskikseen. Oliko se tarkoitus? No niin.']],
    requires: { missions: ['oq-6-3', 'c6-02'] }, skills: { kirjain: 2, outline: 2 },
    params: { wall: 'ratapiha', seed: 47604, minScore: 7, criteria: { flow: 6.5 }, theme: 'Wildstyle omalla tagillasi. Jokainen nuoli jatkaa jotain runkoa ja vie katseen jonnekin.', prove: ['letters', 'outline', 'd3'] },
    constraints: { timeMin: 26, minColors: 4 }, estimateCans: [3, 5],
    reward: { money: 130, rep: 38, rel: { myrsky: 1 }, items: [{ can: 'c121', line: 'matte', n: 1 }, { cap: 'calli', n: 1 }], flags: { myrskynNuolet: true }, skill: { kirjain: 3 }, note: { id: 'oq-nuolet', npc: 'myrsky', title: 'Nuolten reitti', text: 'Kutomo, tunneli, nuorisotalo, Pajakoulu. Myrsky on kirjoittanut saman kiitoksen kahdenkymmenen vuoden ajan.' } },
    penalty: { money: 32, rep: 11 },
  },
  // --- three tones, one light: a lamp the city could not afford, and nobody can switch it off
  {
    id: 'oq-6-5', chapter: 6, type: 'mentori', title: 'Kerma, keitto, ruisleipä', giver: 'tilda', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Tilda on istunut tukimuurin portailla aamusta asti ja katsonut, miten valo kulkee seinän yli. Eväitä on kolmea lajia. Hän sanoo, että ne ovat mittalaite.',
    intro: [
      ['tilda', 'Katso mun lounasta. Kerma on valossa, keitto keskellä ja ruisleipä varjossa. Kolme sävyä, yksi lamppu.'],
      ['tilda', 'Kun aurinko siirtyy, kaikki kolme siirtyy. Kukaan ei saa jäädä väärälle puolelle.'],
      ['tilda', 'Samu lähetti mulle ruskean kupin. Siinä luki: silmät sirrissä. Mä nauroin koko matkan.', { flag: 'samuNakee' }],
    ],
    win: [['tilda', 'Tuotahan voisi melkein syödä! Valo tulee yhdestä paikasta ja kaikki tietää paikkansa.']],
    lose: [['tilda', 'Sulla on ruisleipää kerman puolella. Valitse yksi aurinko ja pysy siinä.']],
    requires: { chapter: 6 }, skills: { fade: 1 },
    params: { lesson: 'p3-varjokirjaimet', lesson2: 'p4-kolmivari', minScore: 66, note: 'Kolme sävyä riittää valoon: vaalea valon puolelle, perusväri keskelle, tumma taakse. Väriä saa vaihtaa, järjestystä ei.', skill: { fade: 2 } },
    reward: { money: 0, rep: 12, rel: { tilda: 1 } },
  },
  {
    id: 'oq-6-6', chapter: 6, type: 'jury', title: 'Lamppu jäi päälle', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Tukimuurin portailla ei ole valoa, eikä kaupungilla ole rahaa lamppuun. Kerttu kysyy varovasti, voisiko sellaisen maalata. Kolme sävyä, yksi lamppu, ja kaiken valon pitää tulla siitä.',
    intro: [
      ['kerttu', 'Mä olen hakenut tähän lamppua neljä vuotta. Viimeinen hakemus palautui, koska päiväys oli väärin päin.'],
      ['kerttu', 'Maali ei tarvitse sähköpuolen lupaa. Mä luin sen säännön kahdesti.'],
      ['tilda', 'Lamppu on keittiö. Mitä kauempana pöytä on, sitä kylmempää ruoka.'],
    ],
    win: [
      ['kerttu', 'Mulle soitettiin illalla kolme kertaa, että tukimuurin lamppu on jäänyt päälle.'],
      ['kerttu', 'Mä kävin katsomassa ja kirjasin sen: ei voida sammuttaa.'],
      ['tilda', 'Se on vielä lämmin!'],
    ],
    lose: [['kerttu', 'Lamppu on tuossa ja varjot on samalla puolella. Semmoista sähköä meillä ei ole.']],
    requires: { missions: ['oq-6-5'] }, skills: { fade: 2, d3: 2 },
    params: { wall: 'blocks', seed: 47606, minScore: 7, criteria: { vari: 6.5 }, theme: 'Piece omalla tagillasi ja maalattu lamppu: kolme sävyä, ja kaikki valo tulee siitä.', prove: ['fade', 'highlight', 'd3'] },
    constraints: { timeMin: 24, minColors: 4 }, estimateCans: [3, 5],
    reward: { money: 130, rep: 36, rel: { kerttu: 1, tilda: 1 }, items: [{ can: 'c103', line: 'matte', n: 1 }, { cap: 'soft', n: 2 }], flags: { maalattuLamppu: true }, skill: { fade: 3 }, note: { id: 'oq-lamppu', npc: 'kerttu', title: 'Lamppu jäi päälle', text: 'Huoltokirjassa lukee: tukimuurin lamppu palaa, ei voida sammuttaa. Kolme sävyä ja yksi suunta riittää siihen.' } },
    penalty: { money: 32, rep: 11 },
  },
  // --- Kerttu's curve: a spare tank, a plumb line and a key
  {
    id: 'oq-6-7', chapter: 6, type: 'mentori', title: 'Tornin pikkuveli', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Pumppaamon pihalla makaa vanha varasäiliö kyljellään kuin sukellusvene. Kertun mielestä kukaan ei ole valmis torniin ennen kuin pärjää sen kanssa. Avainnipussa on kolmekymmentäyksi avainta, ja yksi niistä sopii porttiin.',
    intro: [
      ['kerttu', 'Sama kaari ja sama pelti kuin tornissa, mutta tästä ei putoa kuin kenkä.'],
      ['kerttu', 'Kaareva pinta huijaa silmää. Tikkailta kaikki on suorassa, maasta mikään.'],
      ['kerttu', 'Tuossa on luotinaru. Se on ainoa meistä, joka ei arvaa. Ennen sua se roikkui mun kahvihuoneessa.'],
    ],
    win: [
      ['kerttu', 'Suorassa. Mä kävelin sen ympäri kahdesti, toisen kerran väärään suuntaan.'],
      ['kerttu', 'Ota avain tähän porttiin. Niitä on kaksi, ja toinen on järvessä.'],
    ],
    lose: [['kerttu', 'Vasen reuna nojaa. Se ei näy tikkailta, se näkyy tieltä. Käy katsomassa ja tule takaisin.']],
    requires: { missions: ['c6-05'] },
    params: { lesson: 'p4-anamorfinen', lesson2: 'p4-kaari', minScore: 64, note: 'Kaarevalla pinnalla pystyviivat vedetään luotinarulla, ei silmällä. Tarkista työ maasta, koska sieltä kaikki muutkin katsoo.', skill: { pinta: 2 } },
    reward: { money: 0, rep: 14, rel: { kerttu: 1 }, items: [{ tool: 'suojain', n: 1 }], flags: { kertunAvain: true } },
  },
  {
    id: 'oq-6-8', chapter: 6, type: 'tilaus', title: 'Sukellusvene pihalla', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Varasäiliö menee romuksi, ellei sille keksitä parempaa virkaa. Kerttu lupasi johtoryhmälle, että siitä tulee jotain hienoa. Sitten joku kysyi, mitä.',
    intro: [
      ['kerttu', 'Mä sanoin, että sukellusvene. Se tuli ensimmäisenä mieleen. Nyt sun pitää tehdä siitä vähintään sinnepäin.'],
      ['kerttu', 'Avain on sulla. Mä en ole antanut sitä kenellekään yli yön ennen.'],
    ],
    win: [
      ['kerttu', 'Romuauto tuli aamulla. Kuski katsoi sitä hetken ja kysyi, kuuluuko se laivastolle.'],
      ['', 'Säiliön päässä on kyltti: TAIDETTA, EI ROMUA. Se on kirjoitettu huoltokirjan takakanteen.'],
      ['kerttu', 'Nyt mä tiedän, miltä torni voisi näyttää. Älä kerro Tähkälle, että mä sanoin noin.', { notDone: 'c6-11' }],
    ],
    lose: [['kerttu', 'Se on vieläkin säiliö, jossa on maalia. Mutta romuauto tulee vasta torstaina.']],
    requires: { missions: ['oq-6-7'] }, skills: { pinta: 2 },
    params: {
      wall: 'tower', seed: 47608, minScore: 7, criteria: { pinta: 6 }, theme: 'Sana SUKELLUS tai oma tagisi kaarevaan kylkeen: veden siniset ja yksi lämmin väri.', prove: ['clean', 'highlight'],
      client: { name: 'Kivisataman vesilaitos', colors: ['c127', 'c130'], size: 'vanhan varasäiliön kylki, noin 5 x 3 m', wants: ['Veden siniset ja yksi lämmin väri', 'Kirjaimet pysyvät pystyssä kaarella', 'Ei valumia pellillä'] },
    },
    constraints: { timeMin: 24, minColors: 4, requireColors: ['c127', 'c130'] }, estimateCans: [3, 5],
    reward: { money: 145, rep: 36, rel: { kerttu: 1 }, items: [{ can: 'c129', line: 'matte', n: 1 }, { cap: 'astrofat', n: 1 }], flags: { sukellusvene: true }, skill: { pinta: 3 } },
    penalty: { money: 36, rep: 11 },
  },
  // --- the pipe that is a letter: LAITURI, and what is left when the plumbers have been there
  {
    id: 'oq-6-9', chapter: 6, type: 'mentori', title: 'Putki on kirjain', giver: 'kannas', district: 'satama', spot: 'satama-halli',
    brief: 'Kannas seisoo varastohallin edessä ja luettelee, mitä seinässä jo on: syöksytorvi, ikkuna, ritilä, kaappi. Hänestä siihen ei mahdu enää mitään. Hän on väärässä.',
    intro: [
      ['kannas', 'Ritilän päälle ei maalata, tai mä saan puhelun. Ja mä en halua puhelua.'],
      ['kannas', 'Siihen pitäisi saada sana LAITURI, mutta putki on suoraan edessä. Mä mittasin sen kahdesti, eikä se siirtynyt.'],
      ['raami', 'Kysy putkelta, mikä kirjain se on.'],
    ],
    win: [
      ['kannas', 'Hetkinen. Toihan on I. Se on ollut I koko ajan!'],
      ['kannas', 'Mä olen katsonut tota putkea yksitoista vuotta. Mitä muuta täällä lukee?'],
    ],
    lose: [['kannas', 'Nyt siinä on kirjain ja putki vierekkäin, eikä ne tunne toisiaan.']],
    requires: { missions: ['c6-01'] },
    params: { lesson: 'p4-halkeamat', lesson2: 'p4-osat', minScore: 64, note: 'Katso seinä ennen luonnosta. Putki, sauma ja halkeama on jo viivoja, joten anna niille tehtävä ja jätä ritilät auki.', skill: { pinta: 2 } },
    reward: { money: 0, rep: 12, rel: { kannas: 1 } },
  },
  {
    id: 'oq-6-10', chapter: 6, type: 'tilaus', title: 'Laituri ja laturi', giver: 'kannas', district: 'satama', spot: 'satama-halli',
    brief: 'Viikon ajan varastohallissa luki LAITURI, ja syöksytorvi oli sen ensimmäinen I. Sitten tuli putkiremontti. Nyt seinässä lukee LATURI ja sen alla on kolme sähköpotkulautaa.',
    intro: [
      ['kannas', 'Eka remontti ikinä, joka pysyi aikataulussa. Kukaan ei sanonut niille, että putki on kirjain.'],
      ['jonna', 'Mun jamivieraat tuo siihen puhelimia lataukseen. Mulla on niistä jo lista.'],
      ['kannas', 'Seinä on taas puhdas. Käytä mitä löydät. Mä en koske enää mihinkään.'],
    ],
    win: [
      ['', 'Illalla Kannas kiipeää tikkaille vanha syöksytorvi kainalossa ja ruuvaa sen takaisin seinään.'],
      ['jonna', 'Eikö vesi kulje nyt siitä uudesta?'],
      ['kannas', 'Kulkee. Ei tämä ole putki. Tämä on I.'],
    ],
    lose: [['kannas', 'Mä luen sitä vieläkin laturina. Ja mä tiedän, mitä siinä pitäisi lukea.']],
    requires: { missions: ['oq-6-9'] }, skills: { pinta: 2, sommittelu: 2 },
    params: {
      wall: 'render', seed: 47613, minScore: 7, criteria: { pinta: 6 }, theme: 'Sana LAITURI tai oma tagisi niin, että putki, ikkuna tai ritilä on osa työtä.', prove: ['feature', 'outline'],
      client: { name: 'Ratavarren Asunnot', colors: [], size: 'varastohallin pääty, noin 6 x 3 m', wants: ['Vähintään yksi seinän osa mukana työssä', 'Ritilät ja luukut jäävät auki', 'Luetaan laituriksi, ei laturiksi'] },
    },
    constraints: { timeMin: 24, minColors: 3 }, estimateCans: [2, 4],
    reward: { money: 140, rep: 34, rel: { kannas: 1, jonna: 1 }, items: [{ can: 'c105', line: 'matte', n: 1 }], flags: { kannaksenPutki: true }, skill: { pinta: 3 }, note: { id: 'oq-putki', npc: 'kannas', title: 'Putki, joka on I', text: 'Varastohallin seinässä on syöksytorvi, josta ei tule vettä. Kannas pesee sen kerran kuussa.' } },
    penalty: { money: 35, rep: 10 },
  },
  // --- less: the old king teaches by taking cans away
  {
    id: 'oq-6-11', chapter: 6, type: 'harjoitus', title: 'Seitsemän purkkia pois', giver: 'tahka', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Tähkä levittää portaalle kahdeksan purkkia ja pakkaa seitsemän niistä takaisin reppuunsa. Hänestä kuninkaan tunnistaa siitä, mitä hän jättää tekemättä.',
    intro: [
      ['tahka', 'Nyt mä voin opettaa sua. Ennen mä en voinut, sä olisit käyttänyt sitä mua vastaan.'],
      ['tahka', 'Kahdeksan purkkia. Mä otan yhden pois. Ja toisen. Sano, kun sattuu.'],
      ['tahka', 'Yksi viiva ja ontto kirjain. Täyttöön ei pääse piiloon, kun täyttöä ei ole.'],
    ],
    win: [['tahka', 'Sä et sanonut mitään, kun jäljellä oli yksi. Hyvä. Useimmat pyytää valkoisen takaisin.']],
    lose: [['tahka', 'Sun käsi hakee toista purkkia. Sitä ei ole. Ei ole ollut vähään aikaan.']],
    requires: { missions: ['c6-11'] },
    params: { lessons: ['p2-oneliner', 'p2-hollow'], min: 8 },
    reward: { money: 5, rep: 10 },
  },
  {
    id: 'oq-6-12', chapter: 6, type: 'jury', title: 'Vähemmän', giver: 'tahka', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Kaksi väriä, kaksikymmentä minuuttia ja vanha kuningas portailla ristikon kanssa. Hän ei aio sanoa mitään ennen kuin olet valmis. Ehkä ei silloinkaan.',
    intro: [
      ['tahka', 'Kaksi. Sä saat valita ne itse. Se on se vaikea osa.'],
      ['tahka', 'Kun susta tuntuu, että jotain puuttuu, astu taakse ja laske kymmeneen. Yleensä jotain on liikaa.'],
      ['tahka', 'Torniin sä saat neljä. Kerttu kirjoitti sen sääntöihin, mä en.', { notDone: 'c6-finale' }],
    ],
    win: [
      ['tahka', 'Viidentoista minuutin kohdalla sä melkein lisäsit jotain. Sä et lisännyt.'],
      ['', 'Hän kaivaa taskusta mustan purkin. Etiketti on kulunut pois, ja pohjalla on vielä vähän jäljellä.'],
      ['tahka', 'Tällä mä vedin tornin viimeisen viivan. Ota se pois multa. Mä opettelen samaa kuin sä.'],
    ],
    lose: [['tahka', 'Sä täytit tyhjän kohdan, koska se pelotti sua. Jätä se pelottamaan.']],
    requires: { missions: ['oq-6-11'] }, skills: { outline: 2, sommittelu: 2 },
    params: { wall: 'blocks', seed: 47612, minScore: 6.8, criteria: { muoto: 6.5 }, theme: 'Oma tagisi kahdella värillä. Kaikki, mikä jää pois, jää pois tarkoituksella.', prove: ['outline', 'clean'] },
    constraints: { timeMin: 20, maxColors: 2 }, estimateCans: [1, 3],
    reward: { money: 120, rep: 36, rel: { tahka: 1 }, items: [{ can: 'g0', line: 'matte', n: 1, ml: 90, label: 'Tähkän musta, melkein tyhjä' }], flags: { tahkanMusta: true }, skill: { sommittelu: 3 }, note: { id: 'oq-vahemman', npc: 'tahka', title: 'Vähemmän', text: 'Kun tuntuu, että jotain puuttuu, astu taakse ja laske kymmeneen. Yleensä jotain on liikaa.' } },
    penalty: { money: 30, rep: 11 },
  },
]);

// ---------------------------------------------------------------- chapter 7
const EKA = (id) => ({ flag: { pilkunEka: id } }); // what the player taught Pilkku first
L([
  // --- Pilkku's questions: what you teach first shows on his first wall
  {
    id: 'oq-7-1', chapter: 7, type: 'valinta', title: 'Neljäkymmentäyksi kysymystä', giver: 'pilkku', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pilkulla on vihko, jossa on neljäkymmentäyksi kysymystä. Sinulla on yksi iltapäivä ja yksi purkki. Jostain on aloitettava.',
    params: {
      goal: 'Päätä, mitä opetat Pilkulle ensin', ask: 'Mitä sä opetat Pilkulle ensin?', lead: 'Väärää vastausta ei ole. Mutta se näkyy vielä.',
      scene: [
        ['pilkku', 'Eka: miks se tihkuu? Toka: saako maalata koiran? Kolmas: mistä sä tiesit, että sä oot hyvä? Neljäs: onks toi kahvia?'],
        ['raami', 'On se. Tavallaan.'],
        ['raami', 'Valitse yksi. Loput se oppii siitä yhdestä.'],
        ['', 'Muistat oman ensimmäisen iltapäiväsi tässä samassa huoneessa. Purkki oli kylmä ja kaikki muut tuntuivat osaavan.'],
      ],
      options: [
        { id: 'kasi', name: 'Käsi', short: '1', color: '#7fd1ff', body: ['Etäisyys, vauhti ja kulma.', 'Kun käsi osaa, pää saa haaveilla.'], perk: 'Näkyy Pilkun ensimmäisessä seinässä', set: { flags: { pilkunEka: 'kasi' }, rel: { pilkku: 1 } }, line: 'Pilkku oppii ensin käden.', after: [['pilkku', 'Kymmenen samanlaista viivaa? Vaan kymmenen? Mä teen sata!'], ['raami', 'Noin mäkin aloitin sun kanssa.']] },
        { id: 'nimi', name: 'Oma nimi', short: '2', color: '#ff5fae', body: ['Ensin se, mitä hän haluaa sanoa.', 'Tekniikka tulee kyllä perässä.'], perk: 'Näkyy Pilkun ensimmäisessä seinässä', set: { flags: { pilkunEka: 'nimi' }, rel: { pilkku: 1 } }, line: 'Pilkku oppii ensin oman nimensä.', after: [['pilkku', 'Eli mä SAAN pitää sen salaman? Sä et sanonut mitään, mut sä näytit siltä!'], ['raami', 'Rohkeaa. Mä en ole ikinä uskaltanut aloittaa tuosta.']] },
        { id: 'katse', name: 'Katsominen', short: '3', color: '#9be564', body: ['Seinä luetaan ennen kuin siihen kosketaan.', 'Purkki pysyy repussa koko päivän.'], perk: 'Näkyy Pilkun ensimmäisessä seinässä', set: { flags: { pilkunEka: 'katse' }, rel: { pilkku: 1 } }, line: 'Pilkku oppii ensin katsomaan.', after: [['pilkku', 'Me siis vaan istutaan ja katsotaan? ...Hei. Toi putki on ihan selvä I.'], ['raami', 'Tuohon multa meni kymmenen vuotta.']] },
      ],
    },
    requires: { missions: ['c7-02'] },
    reward: { money: 0, rep: 12 },
  },
  {
    id: 'oq-7-2', chapter: 7, type: 'mentori', title: 'Miks se tihkuu?', giver: 'pilkku', district: 'haarala', spot: 'haarala-paja',
    brief: 'Opettaminen on helppoa siihen asti, kunnes oppilas kysyy miksi. Tee Pilkulle mallisuoritus ja selitä samalla, mitä kätesi tekee. Hän kirjoittaa kaiken ylös, myös yskäisyt.',
    intro: [
      ['pilkku', 'Mulla tihkuu aina ja sulla ei ikinä. Onks sulla joku eri purkki? Onks se salaisuus? Mä en kerro!'],
      ['raami', 'Älä sano, että niin se vain on. Mä sanoin sulle kerran niin, ja sä uskoit.'],
    ],
    win: [['pilkku', 'Eli se tihkuu, kun mä mietin! Kun käsi pysähtyy ja sormi ei!'], ['raami', 'Se selitti sen paremmin kuin sä. Niin sen kuuluukin mennä.']],
    lose: [['pilkku', 'Mä kirjoitin nyt kaks eri vastausta. Kumpi on oikea?'], ['raami', 'Se, jonka käsi tekee. Näytä uudestaan.']],
    requires: { missions: ['oq-7-1'] },
    params: { lesson: 'p1-valumat', minScore: 70, note: 'Valuma syntyy, kun käsi pysähtyy ja sormi ei. Näytä oppilaalle ensin ja selitä vasta sitten.', skill: { purkki: 2 } },
    reward: { money: 0, rep: 14, rel: { pilkku: 1 } },
    variants: [
      {
        when: EKA('nimi'), title: 'Kirjaimet eri perheestä',
        intro: [
          ['pilkku', 'Mun kirjaimet näyttää siltä kuin ne olis eri perheistä. Yks on iso, yks on kipee ja yks on lähdössä kotiin.'],
          ['raami', 'Älä sano, että se on tyyli. Mä sanoin sulle kerran niin, ja sä uskoit.'],
        ],
        win: [['pilkku', 'Eli niillä pitää olla samat luut! Sit ne on sisaruksia, vaikka ne riitelis!'], ['raami', 'Se selitti sen paremmin kuin sä. Niin sen kuuluukin mennä.']],
        params: { lesson: 'p2-anatomia', note: 'Saman sanan kirjaimet on sisaruksia: sama rungon paksuus, sama kallistus, sama rytmi. Koristeet vasta sitten.', skill: { kirjain: 2 } },
      },
      {
        when: EKA('katse'), title: 'Ovi oli auki',
        intro: [
          ['pilkku', 'Mä piirsin tagin ja se ei mahtunut. Se meni oven päälle. Ja se ovi oli auki. Nyt siellä lukee PIL ja sisällä KKU.'],
          ['raami', 'Älä naura. Sun eka viiva meni pahvin yli mun lattialle. Se on siellä vieläkin.'],
        ],
        win: [['pilkku', 'Eli seinä päättää ensin ja mä vasta sitten. Epistä. Mut okei.'], ['raami', 'Se selitti sen paremmin kuin sä. Niin sen kuuluukin mennä.']],
        params: { lesson: 'p1-vaaka', lesson2: 'p1-seina', note: 'Katso seinä ennen purkkia: missä ovat reunat, mihin jää tyhjää ja mahtuuko viimeinenkin kirjain.', skill: { sommittelu: 2 } },
      },
    ],
  },
  {
    id: 'oq-7-3', chapter: 7, type: 'jam', title: 'Pilkku, eka', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nuorisotalon seinäpäivä, samalla seinällä, josta sinä aloitit. Sanni on merkinnyt paikat teipillä, ja yhdessä lukee: PILKKU, EKA. Maalaa oma paikkasi niin, että viereinen uskaltaa aloittaa.',
    intro: [
      ['sanni', 'Sä seisoit tossa samassa kohdassa. Sulla oli yksi musta purkki ja ilme, jonka mä muistan vieläkin.'],
      ['pilkku', 'Mä alan. Siis mä en ala. Mä alan kohta. Voiks joku muu alkaa eka?'],
      ['nappi', 'Kukaan ei naura! Mä olen sanonut sen jokaiselle erikseen!', { flag: 'nappiPalasi', not: { route: 'crew' } }],
      ['pilkku', 'Miks kukaan ei ota tota vasenta reunaa?', { route: 'crew' }],
      ['@crew', 'Se on varattu. Ota siitä vierestä.', { route: 'crew' }],
    ],
    win: [
      ['', 'Pilkun viivat ovat tasaisia kuin raiteet. Sana on vähän tylsä. Kukaan ei saa sanoa sitä hänelle vielä kahteen vuoteen.', EKA('kasi')],
      ['', 'Pilkun seinä tihkuu ja vaappuu, mutta jokainen näkee heti, kenen se on. Salama on mukana, ja se on hyvä salama.', EKA('nimi')],
      ['', 'Pilkku katsoo seinää kaksikymmentä minuuttia ja maalaa kolme. Tagi istuu siihen kuin se olisi aina ollut siinä.', EKA('katse')],
      ['pilkku', 'Se on siinä! Mä tein sen! Se on siinä vielä huomennakin!'],
      ['raami', 'Se kolo siellä alikulussa, sun nimen alla. Nyt sä tiedät, kuka siihen mahtuu.', { flag: { kaksoisnimi: 'tyhja' } }],
    ],
    lose: [['sanni', 'Sä autoit kaikkia ja oma paikka jäi kesken. Mulle käy niin joka päivä. Maalaa se loppuun, ne katsoo sua.']],
    requires: { missions: ['oq-7-2'] },
    params: { wall: 'buff', seed: 47703, writers: ['sirkka', 'poro', 'rosti'], limitMin: 12, theme: 'EKA', minScore: 6.8 }, estimateCans: [1, 3],
    reward: { money: 40, rep: 34, rel: { sanni: 1, pilkku: 1 }, flags: { pilkunSeina: true }, note: { id: 'oq-pilkku', npc: 'pilkku', title: 'Pilkun vihko', text: 'Kysymys neljäkymmentäkaksi, eri kynällä: "Milloin mä saan opettaa jonkun?"' } },
    penalty: { money: 10, rep: 10 },
  },
  // --- your own style: what is borrowed, what is yours, and who sees it
  {
    id: 'oq-7-4', chapter: 7, type: 'jury', title: 'Pirkko lukee ääneen', giver: 'pirkko', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Pirkko on lukenut seiniäsi kirjakaupan ikkunasta vuosia. Nyt hän pyytää yhtä työtä, joka on pelkkää sinua. Hän aikoo lukea sen ääneen ja sanoa, missä kohdassa puhuu joku toinen.',
    intro: [
      ['pirkko', 'Käsiala on ihmisen ainoa tatuointi, jota hän ei ole itse valinnut. Sanoi joku. Minä, juuri nyt.'],
      ['pirkko', 'Maalaa nimesi. Minä luen ja kerron, keitä siinä on paikalla.'],
    ],
    win: [
      ['pirkko', 'Tässä varjossa seisoo Vorna viivaimen kanssa.', { done: 'oq-4-3' }],
      ['pirkko', 'Tämä nuoli on Myrskyn. Kuulen ukkosen.', { done: 'oq-6-4' }],
      ['pirkko', 'Ja tuo tyhjä kohta on vanhan kuninkaan. Kaunis lainaus.', { done: 'oq-6-12' }],
      ['pirkko', 'Mutta tässä on yksi mutka, jota en tunne keneltäkään. Siinä kohdassa puhut sinä. Vielä kovin hiljaa.'],
    ],
    lose: [['pirkko', 'Luin kolme muuta ihmistä, ja sinut löysin vasta allekirjoituksesta. Kirjoita niin, ettei allekirjoitusta tarvita.']],
    requires: { missions: ['c7-01'] }, skills: { kirjain: 2, outline: 2 },
    params: { wall: 'brick', seed: 47704, minScore: 7.2, criteria: { omap: 6.5 }, theme: 'Oma tagisi omalla tavallasi. Ei mallia, ei tilaajaa, ei kenenkään muun temppuja päällimmäisenä.', prove: ['letters', 'outline'] },
    constraints: { timeMin: 26, minColors: 3 }, estimateCans: [3, 5],
    reward: { money: 120, rep: 36, rel: { pirkko: 1 }, items: [{ cap: 'calli', n: 2 }], note: { id: 'oq-mutka', npc: 'pirkko', title: 'Yksi mutka', text: 'Pirkko ympyröi valokuvasta yhden kohdan. Se on sama kohta, jota olet yrittänyt korjata koko urasi ajan.' } },
    penalty: { money: 30, rep: 11 },
  },
  {
    id: 'oq-7-5', chapter: 7, type: 'battle', title: 'Lainattu käsiala', giver: 'halla', district: 'ratavarsi', spot: 'rata-ratapiha',
    brief: 'Halla on katsonut käsiäsi vuosia ja ilmoittaa maalaavansa tänään sinun tyylilläsi. Viisitoista minuuttia, kaksi samaa käsialaa. Voittaja on se, joka on oikea.',
    intro: [
      ['halla', 'Mä maalaan sun tyylillä. Mä osaan sen. Katso itse.'],
      ['halla', 'Yhtä kohtaa mä en saa oikein. Mä en kerro, mitä.', { noFlag: 'paalleMaalattu' }],
      ['halla', 'Sä maalasit mun työn yli. Nyt mä maalaan sun tyylin. Mun mielestä se on tasan.', { flag: 'paalleMaalattu' }],
      ['halla', 'Tunnelissa meitä on kaksi. Mun piti oppia erottamaan.', { route: 'puhdas' }],
    ],
    win: [
      ['halla', 'Se mutka. Sä teet sen joka kerta ja luulet, että se on virhe.'],
      ['halla', 'Mä harjoittelin sitä kolme viikkoa. Sitä ei voi harjoitella.'],
      ['halla', 'Tornista sä annoit mulle toisen kyljen. Nyt ollaan melkein tasan.', { flag: 'hallaKutsuttu', noFlag: 'paalleMaalattu' }],
    ],
    lose: [['halla', 'Mä olin tänään enemmän sinä kuin sinä. Älä korjaa sitä kohtaa. Mä näin, että sä korjasit sen.']],
    requires: { missions: ['oq-7-4'] },
    params: { rival: 'halla', limitMin: 15, mustWin: true, wall: 'ratapiha', seed: 47705 }, estimateCans: [2, 4],
    reward: { money: 130, rep: 38, lossRep: 8, rel: { halla: 1 }, items: [{ can: 'c125', line: 'matte', n: 1 }, { cap: 'saato', n: 1 }], flags: { omaMutka: true } },
    penalty: { money: 32, rep: 11 },
  },
  {
    id: 'oq-7-6', chapter: 7, type: 'jury', title: 'Ilman nimeä', giver: 'pirkko', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Kolmas seinä ilman tagia, kruunua ja allekirjoitusta. Alikulkuun tulee yksi sana, joka ei ole sinun nimesi. Jos tyyli on oikeasti sinun, sen pitäisi riittää.',
    intro: [
      ['pirkko', 'Nimen osaa varastaa kuka tahansa. Nyt katsotaan, mitä jää, kun se otetaan pois.'],
      ['mirja', 'Lupa on kunnossa, mutta lomakkeessa on kohta "tekijä". Mitä mä kirjoitan siihen?'],
      ['pirkko', 'Jättäkää se auki. Alikulku täyttää sen itse.'],
    ],
    win: [
      ['mirja', 'Buffausauton kuski soitti alikulusta. Se kysyi, saako sun työn päälle maalata.'],
      ['mirja', 'Mä sanoin, että siinä ei ole nimeä. Että mistä sä tiedät, kenen se on.'],
      ['', 'Puhelimessa oli ollut hetken hiljaista. Sitten kuski oli sanonut: "No kyllähän sen nyt näkee."'],
    ],
    lose: [['pirkko', 'Kaunis sana, mutta sen olisi voinut kirjoittaa kuka tahansa. Etsi se mutka ja anna sen olla.']],
    requires: { missions: ['oq-7-5'] }, skills: { kirjain: 3 },
    params: { wall: 'underpass', seed: 47706, minScore: 7.3, criteria: { omap: 6.8 }, theme: 'Sana KOTI sinun tyylilläsi. Ei tagia, ei kruunua, ei allekirjoitusta.', prove: ['letters', 'outline'] },
    constraints: { timeMin: 28, minColors: 3 }, estimateCans: [3, 6],
    reward: { money: 150, rep: 44, rel: { pirkko: 1, mirja: 1 }, items: [{ can: 'c113', line: 'matte', n: 1 }, { can: 'm1', line: 'chrome', n: 1 }], flags: { nimetonSeina: true }, skill: { kirjain: 3, viiva: 3 }, note: { id: 'oq-koti', npc: 'mirja', title: 'Tekijä', text: 'Lomakkeen kohta "tekijä" on yhä tyhjä. Mirja sanoo, ettei kukaan ole kysynyt.' } },
    penalty: { money: 38, rep: 13 },
  },
  // --- Raami's last exam: the questions went into the coffee, and one light is still open
  {
    id: 'oq-7-7', chapter: 7, type: 'mentori', title: 'Viimeinen tentti', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami on kutsunut sinut viimeiseen tenttiin. Kaksi tuolia, yksi purkki ja kahvinsuodatin, johon hän kirjoitti kysymykset. Sitten hän keitti kahvia.',
    intro: [
      ['raami', 'Kolmekymmentä vuotta mä olen kysynyt ihmisiltä asioita. Nyt mä join ne kysymykset.'],
      ['raami', 'Se on muuten parempaa kuin yleensä.'],
      ['raami', 'Yhden mä muistan. Purkki on kädessä ja seinä edessä. Mitä sä teet ensin?'],
    ],
    win: [
      ['raami', 'Ravistat. Se oli sun ensimmäinen tentti, ja tää on viimeinen. Kaikki siltä väliltä on ollut vain maalia.'],
      ['raami', 'Loput kysymykset on nyt sun. Kysy ne joltain.'],
    ],
    lose: [['raami', 'Sä painoit ennen kuin ravistit. Kuninkaille käy niin. Sitten ne ihmettelee, miksi väri on vetistä.']],
    requires: { missions: ['oq-7-3'] },
    params: { lesson: 'p1-ravistus', minScore: 70, note: 'Ravista kaksi minuuttia siitä, kun kuula lähtee liikkeelle, ja testaa reunaan. Se on ensimmäinen neuvo ja viimeinen.', skill: { purkki: 2 } },
    reward: { money: 0, rep: 15 },
  },
  {
    id: 'oq-7-8', chapter: 7, type: 'jury', title: 'Viimeinen valo', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pajakoulun takaseinä odottaa. Raami haluaa nähdä kaiken kerralla: häivytyksen, outlinen, syvyyden, järjestyksen ja valon. Hän on luvannut olla kerrankin yleisöä eikä opettaja.',
    intro: [
      ['raami', 'Häivytys, outline, kolmedee, järjestys, valo. Viisi kysymystä ja yksi seinä. Mä muistin ne sittenkin.'],
      ['raami', 'Myrsky kävi eilen ovella. Sanoi kiitos ja lähti. Mä olen lukenut ne sen nuolet joka kevät, mutta mä en kertonut.', { flag: 'myrskynNuolet' }],
      ['pilkku', 'Mä en puhu mitään! Mä vaan katson. Okei, mä puhuin nyt.'],
    ],
    win: [
      ['', 'Raami kaivaa esiin valkoisen purkin. Hän ei ojenna sitä sinulle. Pilkku katsoo purkkia kuin se olisi avain.'],
      ['raami', 'Yksi piste, tuohon ylös. Se kuuluu aina seuraavalle.'],
      ['pilkku', 'Entä jos mä pilaan sen?'],
      ['raami', 'Sitten siinä on sun piste. Niin kävi mullekin.'],
    ],
    lose: [['raami', 'Neljä viidestä. Yksi jäi piiloon, ja sä tiedät itse, mikä. Tule huomenna. Mulla on aikaa.']],
    requires: { missions: ['oq-7-7'] }, skills: { fade: 2, outline: 2, d3: 2 },
    params: { wall: 'blocks', seed: 47708, minScore: 7.4, theme: 'Kaikki, mitä osaat, omalla tagillasi: häivytetty fill, outline, 3D ja valot oikeassa järjestyksessä.', prove: ['fade', 'outline', 'd3', 'highlight', 'layers'] },
    constraints: { timeMin: 30, minColors: 4 }, estimateCans: [4, 6],
    reward: { money: 120, rep: 46, rel: { raami: 1, pilkku: 1 }, items: [{ can: 'g7', line: 'matte', n: 2 }, { cap: 'superskinny', n: 2 }], flags: { raaminTentti: true }, skill: { purkki: 3 }, note: { id: 'oq-piste', npc: 'raami', title: 'Pilkun piste', text: 'Valkoinen piste Pajakoulun takaseinässä on vähän liian iso ja vähän väärässä kohdassa. Kukaan ei aio korjata sitä.' } },
    penalty: { money: 30, rep: 13 },
    variants: [{
      when: { flag: 'viimeinenValo' },
      brief: 'Pajakoulun takaseinällä on yhä sinun vanha piecesi, josta puuttuu yksi piste. Sen vieressä on tyhjää. Raami haluaa nähdä siinä kaiken kerralla ja on luvannut olla kerrankin yleisöä eikä opettaja.',
      intro: [
        ['raami', 'Mä muistin ne kysymykset, kun mä katsoin tuota sun vanhaa pieceä. Häivytys, outline, kolmedee, järjestys, valo. Ne on kaikki siinä.'],
        ['raami', 'Myrsky kävi eilen ovella. Sanoi kiitos ja lähti. Mä olen lukenut ne sen nuolet joka kevät, mutta mä en kertonut.', { flag: 'myrskynNuolet' }],
        ['pilkku', 'Miks tosta puuttuu yks valo? Onks se vahinko? Saanko mä korjata sen?'],
        ['raami', 'Ei ole. Et vielä.'],
      ],
    }],
  },
]);
