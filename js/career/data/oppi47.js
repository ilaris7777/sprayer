// Learning missions for chapters 4-7 (lane: 'oppi'), ids oq-<chapter>-<n>. See docs/ura2-sopimus.md.
// Each arc: somebody shows it, the player tries it, then proves it on a real wall, and the last mission turns.
// In this half the player stops copying and starts deciding: planning, colour, reading a wall, style, teaching.
// Arcs, ch 4: Vorna and Rautio (1-3), Samu's three browns (4-6), Ruusu counts (7-9), one can (10), Raami's big piece (11-13).
import { registerMissions, registerCheck } from '../missions.js';
import { registerNpc } from '../world.js';
import { CAN_ML } from '../economy.js';

registerNpc({ id: 'rautio', name: 'Rautio', role: 'Kilpailija', color: '#b8743f', writer: 'rautio', bio: 'Takoo viistekirjaimensa kuin raudasta. Ei ole koskaan omistanut viivainta.' });

// constraints.purkkiaMax: 3 = at most three cans of spray for the whole job (the emulsion of roller and brush is not counted)
const cans = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
registerCheck('purkkiaMax', {
  describe: (v) => `Spraytä enintään ${v === 1 ? 'yksi purkki' : `${cans(v)} purkkia`} (${Math.round(v * CAN_ML)} ml)`,
  check: (v, { run }) => ((run.ml || 0) > v * CAN_ML * 1.02 ? `Spraytä kului ${cans(run.ml / CAN_ML)} purkkia, raja oli ${cans(v)}.` : null),
});

const L = (list) => registerMissions(list.map((m) => ({ lane: 'oppi', optional: true, penalty: { money: 0, rep: 0 }, ...m })));

// ---------------------------------------------------------------- chapter 4
L([
  // --- Vorna meets his better: brick as graph paper, light on the sides, a writer without a ruler
  {
    id: 'oq-4-1', chapter: 4, type: 'mentori', title: 'Seinä on ruutupaperia', giver: 'vorna', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Vorna seisoo kutomon päädyn edessä viivain kainalossa, mutta ei mittaa mitään. Hänen mielestään joku ehti tehdä sen jo sata vuotta sitten.',
    intro: [
      ['vorna', 'Muurari vei mun työn. Katso nyt. Joka sauma suorassa ja joka tiili samaa mittaa.'],
      ['vorna', 'Muut tappelee tiilen kanssa. Mä lasken sen. Runko kaksi tiiltä, väli yksi, eikä kirjain enää vaella.'],
      ['raami', 'Se puhuu tiilistä enemmän kuin ihmisistä. Kuuntele silti.'],
    ],
    win: [
      ['vorna', 'Suora. Mä kävin vatupassin kanssa, kun sä pesit käsiä. Anteeksi.'],
      ['vorna', 'Huomenna studiokäytävään. Mä tarvitsen sivuihin jonkun, joka ei hosu.'],
    ],
    lose: [['vorna', 'Veto meni sauman yli. Aloita ja lopeta tiilen sisällä, niin sauma tekee reunan sun puolesta.']],
    requires: { missions: ['c4-02'] },
    params: { lesson: 'p3-tiili', lesson2: 'p3-tiilisauma', minScore: 62, note: 'Tiiliseinä on valmiiksi viivoitettu. Laske kirjaimen leveys tiilinä ja lopeta veto ennen saumaa.', skill: { pinta: 2 } },
    reward: { money: 0, rep: 8, rel: { vorna: 1 }, items: [{ tool: 'teippi', n: 1 }] },
  },
  {
    id: 'oq-4-2', chapter: 4, type: 'apurina', title: 'Vornan sivut', giver: 'vorna', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Vornalla on studiokäytävässä seinän mittainen nimi ja yksi päivä aikaa. Sinä saat varjopinnat, hän pitää reunaviivan. Reunaviivaa hän ei ole koskaan antanut kenellekään.',
    intro: [
      ['vorna', 'Valo tulee vasemmalta ylhäältä. Mä teippasin kattoon merkin, ettei se unohdu.'],
      ['vorna', 'Sivut keskisävyllä, pohjat tummimmalla. Reunaviiva on mun. Siitä ei neuvotella.'],
      ['vorna', 'Eilen tässä kävi joku Rautio. Katsoi mun kirjaimia kymmenen minuuttia ja sanoi "hieno". Kuka sanoo vain "hieno"?'],
    ],
    win: [
      ['vorna', 'Sun sivut kääntyy samaan suuntaan kuin mun reunat. Tää näyttää yhdeltä ihmiseltä.'],
      ['', 'Käytävän päähän on ilmestynyt uusi piece. Viisteet kuin hiottua terästä, eikä yhtään teipinjälkeä.'],
      ['vorna', 'Mä mittasin sen. Se on suora. Ja se on vedetty vapaalla kädellä.'],
    ],
    lose: [['vorna', 'Pohja ja sivu on samaa sävyä, niin kulma katoaa. Pohja tummemmaksi ja sivuun ei kosketa enää.']],
    requires: { missions: ['oq-4-1'] }, skills: { d3: 1 },
    params: { lesson: 'p3-3d-valo', with: 'vorna', minScore: 64, note: 'Päätä yksi valo ennen ensimmäistä vetoa. Etupinta vaalein, sivu keskisävy, pohja tummin, eikä järjestys vaihdu kesken sanan.', skill: { d3: 2 } },
    reward: { money: 10, rep: 10, rel: { vorna: 1 } },
  },
  {
    id: 'oq-4-3', chapter: 4, type: 'battle', title: 'Rautio ei mittaa', giver: 'vorna', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Rautio jäi kortteliin. Vorna ei uskalla haastaa häntä, joten hän haastoi sinut hänen puolestaan. Voittaa ei tarvitse, mutta omien sivujen pitää kestää katse.',
    intro: [
      ['vorna', 'Mä sanoin sille, että sä haluat battlen. Voit kiittää mua myöhemmin.'],
      ['rautio', 'Kaksitoista minuuttia sopii. Mä en tarvitse valmisteluaikaa.'],
      ['vorna', 'Mä katson sen kättä koko ajan. Jos sillä on jossain viivain, mä löydän sen.'],
    ],
    win: [
      ['rautio', 'Sun valo pysyi paikallaan. Keneltä sä opit?'],
      ['vorna', 'Multa. Missä sun viivain on?'],
      ['rautio', 'Sä maalasit joskus muurin mun bussipysäkin viereen. Mä katsoin sitä joka aamu seitsemän vuotta. Se on mun viivain.'],
      ['', 'Vorna avaa suunsa ja sulkee sen. Sitten hän työntää oman viivaimensa sinun reppuusi.'],
    ],
    lose: [['rautio', 'Valo vaihtoi puolta kesken sanan. Sä huomasit sen itsekin.'], ['vorna', 'Uudestaan. Mä en ehtinyt nähdä sen kättä.']],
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
      ['tilda', 'Yksi väri on pääruoka, toinen lisuke ja kolmatta vain ripaus. Jos kaikki on pääruokaa, kukaan ei maista mitään.'],
      ['tilda', 'Omalle porukalle tää on ilmaista. Muilta mä pyytäisin pullan.', { crew: 'savykartta' }],
      ['tilda', 'Sä et tullut meidän pöytään, mutta reseptit ei ole salaisia. Pullan saat silti maksaa.', { not: { crew: 'savykartta' } }],
    ],
    win: [
      ['tilda', 'Maistuu! Vaalea ja tumma tekee työn, keskisävy vain pitää niitä kädestä.'],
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
    reward: { money: 95, rep: 26, rel: { samu: 1 }, flags: { samuNakee: true }, note: { id: 'oq-samu', npc: 'samu', title: 'Samun silmät', text: 'Punaisen ja vihreän eron näkee moni, vaalean ja tumman eron jokainen. Rakenna työ vaalean ja tumman varaan.' } },
    penalty: { money: 24, rep: 8 },
  },
  // --- Ruusu counts: roller, budget, the last can
  {
    id: 'oq-4-7', chapter: 4, type: 'mentori', title: 'Kirvesmiehen tela', giver: 'ruusu', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Ruusu on saanut pistoraiteen aidasta kolme elementtiä ja yhden apulaisen. Apulainen olet sinä. Purkkeja hän ei ole tuonut lainkaan, pelkän ämpärin.',
    intro: [
      ['ruusu', 'Kuusi neliötä pohjaa. Purkilla se on neljä purkkia, telalla yksi litra. Kumman sä haluat kantaa?'],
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
    brief: 'Kannas on vuokrannut varastohallin, eikä kukaan löydä oikealle ovelle. Ruusu otti urakan ja laski sen purkin tarkkuudella: pohja telalla, rajat siveltimellä ja spraytä enintään kolme purkkia.',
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
    lose: [['raami', 'Kolme kirjainta sä tiedät ja kahta arvaat. Tiedä nekin ensin paperilla.']],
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
    lose: [['raami', 'Sä menit outlineen, kun fill oli vielä märkä. Nyt musta on vihreää ja vihreä on mustaa. Odota.']],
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
