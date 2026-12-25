// Route "Crewin tie" (route: 'crew'), ids rc-<chapter>-<n>, keys rc-4-k, rc-5-k, rc-6-k, rc-7-k. See docs/ura2-sopimus.md.
//
// The question: is a wall yours if you only keep others off it, and who is a crew when one of you leaves?
// Harmaa Linja (HLN) books every permitted wall and leaves it blank. The calendar shows six people, but only Sora ever comes:
// she keeps a turn every week for the five who quit after an advert covered their best wall on its opening day.
// Tuisku paints the left edge so that nobody has to repaint much when Tuisku moves again.
//
// Motifs that must stay the same from start to end: the crew has one cup too many ("Se on seuraavalle"), the left edge,
// the word VARATTU (hostile in chapter 4, the kindest word in chapters 6 and 7), Tuisku never says goodbye ("Mä kävin kaupassa"),
// a cap left standing where Tuisku was, wet shoes, Sora's folding chair, Jonna's list and paper cup, Elli's one question too many.
//
// Choices and what reads them:
//   rc-4-5 soranVuoro: 'annettu' | 'otettu'            rc-5-5 (time and lines), rc-5-v, rc-6-1
//   rc-4-9 kalenteri: 'vartti' | 'avoin'               rc-4-10, rc-4-12, rc-5-1, rc-6-5, rc-7-1
//   rc-5-4 laatikot: 'kysytty' | 'teippi' | 'kerrottu' rc-5-9, rc-5-k, rc-6-4, rc-7-2
//   rc-5-v hlnPaikka: 'jaettu' | 'kielletty'           rc-5-8a or rc-5-8b, rc-6-3a or rc-6-3b, the place of rc-5-k and rc-6-1, every later mission
//   rc-6-2 soranSeina: 'maalattu' | 'oranssi'          rc-6-3a, rc-6-3b, rc-7-k
import { registerMissions } from '../missions.js';
import { registerNpc, registerSpot, NPCS, SPOT_BY_ID } from '../world.js';

// people of the route (all fictional). Taiga and Rautio are writers of js/rivals who get lines here.
[
  { id: 'piki', name: 'Piki', role: 'Crewikaveri, tekee reunat', color: '#8f939c', bio: 'Maalaa pelkkiä outlineja. Täytöt hoitaa Pöly. Yhdessä ne on yksi writer ja kaksi mielipidettä.' },
  { id: 'poly', name: 'Pöly', role: 'Crewikaveri, tekee täytöt', color: '#e8c9a0', bio: 'Maalaa pelkkiä täyttöjä. Pikin kaksonen, kuusi minuuttia vanhempi, ja muistaa mainita siitä.' },
  { id: 'elli', name: 'Elli', role: 'Jonnan tytär', color: '#ffd23f', bio: 'Kuusi vuotta, keltaiset saappaat ja aina yksi kysymys liikaa.' },
  { id: 'taiga', name: 'Taiga', role: 'Writer, Harmaan Linjan palkkalistoilla', color: '#5fbf8f', writer: 'taiga', bio: 'Piirtää apuviivat viivaimella. Ottaa tylsänkin työn tosissaan, ja se on ongelma.' },
  { id: 'rautio', name: 'Rautio', role: 'Writer, Harmaan Linjan palkkalistoilla', color: '#b08d6a', writer: 'rautio', bio: 'Vatupassi taskussa aina. Ei ole koskaan maalannut mitään, mitä ei voisi mitata.' },
].forEach((n) => { if (!NPCS[n.id]) registerNpc(n); });

// two new places with walls that exist
[
  ['keskusta', { id: 'keskusta-mainos', name: 'Vanha mainosseinä', wall: 'render', dx: 62, dy: -34, blurb: 'Rapattu pääty Torikadun takana. Mainoksen sopimus loppui kolme vuotta sitten, ja sen alla on jotain muuta.' }],
  ['vesitorni', { id: 'vesitorni-juuri', name: 'Tornin juuri', wall: 'blocks', dx: 34, dy: 26, blurb: 'Vesitornin harkkosokkeli portaiden päässä. Kerttu pitää sen valkoisena, jotta näkee, onko joku käynyt.' }],
].forEach(([d, s]) => { if (!SPOT_BY_ID[s.id]) registerSpot(d, s); });

const R = 'crew', G = { hanskat: 1 };
const YVR = { crew: 'yovuoro' }, SVK = { crew: 'savykartta' }, BTK = { crew: 'betonikukat' };

// ---------- chapter 4: Varattu ----------
registerMissions([
  {
    id: 'rc-4-1', chapter: 4, route: R, type: 'tarina', title: 'Kuppi liikaa', giver: '@crew', district: 'satama', spot: 'satama-kontti',
    brief: 'Crewin kontti seisoo laiturin päässä, siinä missä satama loppuu ja lokit alkavat. Sisällä on lämmitin, sohva ja rivi kuppeja. Yksi niistä on sun.',
    params: {
      goal: 'Käy crewin kontilla ja katso, mitä kalenterissa lukee',
      scene: [
        ['', 'Kontin seinässä on kuusi naulaa ja kuusi kuppia. Ihmisiä on viisi, sä mukaan lukien.'],
        ['piki', 'Sä oot {tag}. Mä oon Piki, mä teen reunat.'],
        ['poly', 'Pöly, täytöt. Mä oon kuusi minuuttia vanhempi, joten mun mielipide tulee aina ensin.'],
        ['@crew', 'Kuudennen kupin mä täytän joka ilta ja kaadan aamulla pois. Yksi on aina liikaa. Se on seuraavalle.', YVR],
        ['@crew', 'Kuppeja on aina yksi liikaa. Keittiössä katetaan paikka myös sille, joka ei osannut ilmoittaa tulevansa. Se on seuraavalle.', SVK],
        ['@crew', 'Kuppeja kuusi, meitä viisi. Mä olen laskenut ne joka aamu neljä vuotta. Yksi on aina liikaa. Se on seuraavalle.', BTK],
        ['tuisku', 'Moi. Tuisku. Mut löytää aina vasemmasta reunasta. Se säästää etsimistä.'],
        ['tuisku', 'Sä teit sen tunnelin seinän Kiisun kanssa. Mä kävelin siitä ohi kolme kertaa. Kahdesti väärään suuntaan.', { picked: { 'c2-v1': 'kiisu' } }],
        ['tuisku', 'Sä oot se, joka telasi oman seinänsä tunnelissa. Mä olisin jättänyt vasemman reunan. Mutta niin mä aina.', { picked: { 'c2-v1': 'buffaa' } }],
        ['tuisku', 'Sun tunneliseinä on kaupungin esitteessä. Mä leikkasin sen irti. Siis anteeksi, mä leikkasin sen talteen.', { picked: { 'c2-v1': 'kuva' } }],
        ['', 'Sitten avataan kalenteri. Kaupungissa on yksitoista luvallista seinää, ja joka rivillä lukee sama: varattu, Harmaa Linja. Koko kuukausi.'],
        ['piki', 'Ne varaa kaiken eikä maalaa mitään. Mä kävin katsomassa yhtä. Se oli tosi huolellisesti maalaamatta.'],
      ],
      after: 'Sulla on nyt naula, kuppi ja ongelma. Kalenteri on täynnä, ja seinät on tyhjiä.',
    },
    requires: { missions: ['c4-00'] },
    reward: { money: 0, rep: 10, rel: { crew: 1 }, items: [{ tool: 'blackbook', n: 1, label: 'Crewin blackbook' }],
      note: { id: 'rc-kuppi', title: 'Kuppi liikaa', text: 'Crewillä on aina yksi kuppi enemmän kuin ihmisiä. Se on seuraavalle.', npc: 'tuisku' } },
  },
  {
    id: 'rc-4-2', chapter: 4, route: R, type: 'jury', title: 'Oma kylki', giver: '@crew', district: 'satama', spot: 'satama-kontti',
    brief: 'Kaikki kaupungin luvalliset seinät on varattu. Yksi ei ole: crewin oma kontti. Sen kyljessä lukee vieläkin edellisen omistajan puhelinnumero, ja joku soittaa siihen joka tiistai.',
    intro: [
      ['piki', 'Mä sanoin, että maalataan kontti heti. Se oli kolme vuotta sitten.'],
      ['poly', 'Sä sanoit sen sohvalta.'],
      ['@crew', 'Aallot heittää varjon. Kun aurinko on tuolla, puolet kirjaimista tulee ilmaiseksi. Mä suosin sitä, että odotetaan kuuta.', YVR],
      ['@crew', 'Pellin pohjaväri on mennyt kuin vanha sinappi. Laita jotain raikasta päälle ennen kuin mulla tulee nälkä.', SVK],
      ['@crew', 'Kylki on kuusi metriä. Kolme kirjainta, kaksi väliä. Metri jää yli, ja se on Tuiskun.', BTK],
      ['tuisku', 'Mä otan vasemman reunan, sä saat kaiken muun. Mun mielestä se on reilu jako.'],
    ],
    win: [['tuisku', 'Mun osa on noin leveä. Jos kävelee ohi ja aivastaa, se jää näkemättä.'], ['@crew', 'Kylki on meidän. Enää puuttuu kaupunki.']],
    lose: [['@crew', 'Kontti on kuunnellut meidän jutut kolme vuotta. Se on ansainnut paremman.']],
    requires: { missions: ['rc-4-1'] }, skills: { outline: 1, d3: 1 },
    params: { wall: 'container', seed: 8402, minScore: 6.0, criteria: { tekniikka: 5.5 }, prove: ['outline', 'd3'], theme: 'Crewin kirjaimet lohkoina kontin kylkeen: tasainen täyttö, outline ja 3D. Vasen reuna jää Tuiskulle.' },
    variants: [
      { when: YVR, params: { theme: 'Kirjaimet YVR lohkoina kontin kylkeen: tasainen täyttö, outline ja 3D. Vasen reuna jää Tuiskulle.' }, constraints: { requireColors: ['c125'] } },
      { when: SVK, params: { theme: 'Kirjaimet SVK lohkoina kontin kylkeen: tasainen täyttö, outline ja 3D. Vasen reuna jää Tuiskulle.' }, constraints: { requireColors: ['c114'] } },
      { when: BTK, params: { theme: 'Kirjaimet BTK lohkoina kontin kylkeen: tasainen täyttö, outline ja 3D. Vasen reuna jää Tuiskulle.' }, constraints: { requireColors: ['c142'] } },
    ],
    constraints: { timeMin: 20, minColors: 3, maxColors: 5 },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 90, rep: 28, rel: { crew: 1, tuisku: 1 } }, penalty: { money: 22, rep: 8 },
  },
  {
    id: 'rc-4-3', chapter: 4, route: R, type: 'luonnos', title: 'Kaunis kirje', giver: 'tuisku', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Harmaalla Linjalla ei ole puhelinta, vain postilokero. Crew kysyy vuoroa kauniisti: aukeama luonnoksia siitä, mitä tyhjälle seinälle voisi tehdä.',
    intro: [
      ['@crew', 'Ennen kuin riidellään, kysytään. Se on halvempaa.'],
      ['piki', 'Kirjoitetaan uhkaavasti.'],
      ['poly', 'Kirjoitetaan kohteliaasti ja uhkaavasti.'],
      ['tuisku', 'Tai piirretään. Kukaan ei oo koskaan suuttunut piirustukselle.'],
    ],
    win: [
      ['', 'Vastaus tulee kahdessa päivässä. Sun aukeama palaa siistissä kuoressa, kulmassa leima: vastaanotettu.'],
      ['sora', 'Kiitos luonnoksesta. Se on huolellinen. Vastaus on ei. Ystävällisin terveisin, Harmaa Linja.'],
      ['tuisku', 'Se sanoi huolellinen. Mä laittaisin ton jääkaapin oveen.'],
    ],
    lose: [['tuisku', 'Tossa alhaalla on tosi hyvä kohta. Tehdään koko aukeama siitä.']],
    requires: { missions: ['rc-4-2'] }, skills: { kirjain: 1 },
    params: { pages: 2, minScore: 5.5, style: 'kirjain' },
    reward: { money: 20, rep: 14, rel: { tuisku: 1, sora: 1 } },
  },
  {
    id: 'rc-4-4', chapter: 4, route: R, type: 'jury', title: 'Vartin sääntö', giver: 'jonna', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Jonna löysi kalenterista reiän lukemalla ohjeen loppuun: jos varaaja ei tule viidessätoista minuutissa, vuoro on sen, joka seisoo seinällä. Crew istuu tunnelissa aamuseitsemältä termarin ja sekuntikellon kanssa.',
    intro: [
      ['jonna', 'Sivu neljätoista, pienellä. Mä luin sen kahdesti, koska bussi oli myöhässä.'],
      ['', 'Kello seitsemän. Kalenterin mukaan vuoro on jollakin, jonka nimi on Vanamo. Tunneli on tyhjä.'],
      ['@crew', 'Mä en ole ollut hereillä tähän aikaan sitten koulun. Tai olen, mutta toisesta suunnasta.', YVR],
      ['@crew', 'Mä toin pullaa. Odottaminen on ruokalaji siinä missä muutkin.', SVK],
      ['@crew', 'Yhdeksänsataa sekuntia. Mä lasken ne ääneen, jos kukaan ei keksi parempaa puheenaihetta.', BTK],
      ['poly', 'Neljätoista minuuttia. Kukaan ei hengitä.'],
      ['tuisku', 'Viisitoista. Nyt se on meidän. Seuraava varaus alkaa puolelta, joten mä en sitten kerro sitä vitsiä.'],
    ],
    win: [
      ['', 'Tasan puolelta tunnelin suulla seisoo nainen harmaassa takissa, klaffituoli kainalossa.'],
      ['sora', 'Maanantai, seitsemän kolmekymmentä. Varattu. Huomenta.'],
      ['tuisku', 'Huomenta. Varo, se on märkä. Siis seinä. Me ollaan kuivia.'],
      ['', 'Sora avaa tuolin, istuu ja katsoo teidän seinää puoli tuntia. Se ei sano siitä mitään. Se ei myöskään katso muualle.'],
    ],
    lose: [['jonna', 'Vartti meni, ja seinä jäi kesken. Onneksi ne ei tule huomennakaan.']],
    requires: { missions: ['rc-4-2'] }, skills: { viiva: 1, taytto: 1 },
    params: { wall: 'underpass', seed: 8404, minScore: 6.0, prove: ['outline'], theme: 'Throw-up tai dub yhdessä vartissa: iso koko, reilu täyttö ja outline. Ei aikaa epäröidä.', startToast: 'Vartti on kulunut. Seinä on teidän, kunnes seuraava varaus alkaa.' },
    constraints: { timeMin: 14, maxColors: 3 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 80, rep: 26, rel: { jonna: 1, crew: 1 } }, penalty: { money: 20, rep: 8 },
  },
  {
    id: 'rc-4-5', chapter: 4, route: R, type: 'valinta', title: 'Kuusitoista minuuttia', giver: 'sora', district: 'ratavarsi', spot: 'rata-ratapiha',
    brief: 'Toinen aamu, toinen seinä, sama termari. Sora ei ole koskaan myöhästynyt mistään. Tänään kello on varttia yli, ja ratapihan aita on tyhjä.',
    params: {
      goal: 'Päätä, kenen vuoro on',
      ask: 'Kenen aita?',
      scene: [
        ['', 'Seitsemän viisitoista. Säännön mukaan aita on teidän. Piki on jo ravistanut purkin.'],
        ['', 'Seitsemän kuusitoista. Joku juoksee sillan yli, ja klaffituoli kolisee lonkkaa vasten.'],
        ['sora', 'Bussi. Kaistalla istui joutsen. Mä en ole koskaan myöhässä.'],
        ['piki', 'Kuusitoista minuuttia. Sääntö on sääntö.'],
        ['', 'Sora katsoo kelloaan, sitten aitaa. Se ei väitä vastaan. Se seisoo siinä hengästyneenä ja odottaa, mitä sä sanot.'],
        ['tuisku', 'Mä en sano mitään. Mutta se juoksi.'],
      ],
      options: [
        { id: 'anna', name: 'Anna vuoro takaisin', short: '16', color: '#8d8f93', body: ['Minuutti on minuutti. Se juoksi silti.'],
          set: { flags: { soranVuoro: 'annettu' }, rel: { sora: 2, tuisku: 1 } }, line: 'Sora sai vuoronsa. Aita jäi tyhjäksi.',
          after: [['sora', 'Kirjaan tämän. Yksi minuutti, lainattu.'], ['poly', 'Mitä me tehdään minuutilla?'], ['tuisku', 'Se oli kyllä kiva minuutti.']] },
        { id: 'pida', name: 'Sääntö on sääntö', short: '15', color: '#7fd1ff', body: ['Crew on istunut täällä kuudesta asti. Vuoro on teidän.'],
          set: { flags: { soranVuoro: 'otettu' }, rel: { sora: -1, crew: 1 } }, line: 'Maalasitte aidan. Sora katsoi loppuun asti.',
          after: [['sora', 'Seitsemän kuusitoista. Selvä.'], ['', 'Se ei lähde. Se avaa tuolin tien toiselle puolelle ja istuu, kunnes viimeinen outline on kuiva.'], ['@crew', 'Me oltiin oikeassa. Miksi se ei tunnu siltä?']] },
      ],
    },
    requires: { missions: ['rc-4-4'] },
    reward: { money: 0, rep: 12 },
  },
  {
    id: 'rc-4-6', chapter: 4, route: R, type: 'jam', title: 'Joka toinen ruutu', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Satama Jamissa on kahdeksan konttia. Neljä niistä on Harmaan Linjan varaamia, ja ne telattiin harmaiksi ennen kuin kukaan ehti juoda aamukahvia. Loput neljä jaetaan niille, jotka maalaavat.',
    intro: [
      ['jonna', 'Kahdeksan paikkaa, kahdeksan maksettua varausta. Harmaata ei ole kielletty. Mä tarkistin, ja sitten mä tarkistin uudestaan vihaisena.'],
      ['elli', 'Äiti, miksi toi kontti on surullinen?'],
      ['jonna', 'Se ei ole surullinen, kulta. Se on varattu.'],
      ['kiisu', 'Mä oon kahden harmaan välissä! Mä oon kuin voileivän täyte!'],
      ['tuisku', 'Meidän vasemmalla puolella on harmaa. Mä voin nojata siihen, jos jännittää.'],
    ],
    win: [
      ['jonna', 'Paikallislehti kirjoitti, että jamin rytmi oli rohkea. Ne luulee, että mä suunnittelin sen.'],
      ['kiisu', 'Musta otettiin sata kuvaa! Harmaan vieressä mä näytän aivan hirveän hyvältä!'],
      ['sora', 'Lauantai. Neljä konttia. Kiitos, ettette koskeneet niihin.'],
    ],
    lose: [['jonna', 'Tänään eniten kuvia sai harmaa. Mä en keksi tätä.'], ['kiisu', 'Uusiksi! Mä tuun kanssa!']],
    requires: { missions: ['rc-4-5'] }, skills: { kirjain: 2, taytto: 2 },
    params: { wall: 'container', seed: 8406, writers: ['kiisu', 'vorna', 'utu'], limitMin: 14, theme: 'RAKO', place: 2, minScore: 6.4 },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 120, rep: 32, lossRep: 5, rel: { jonna: 1, kiisu: 1 } }, penalty: { money: 30, rep: 10 },
  },
  {
    id: 'rc-4-7', chapter: 4, route: R, type: 'mentori', title: 'Kirjain, jota ei ole', giver: 'tuisku', district: 'satama', spot: 'satama-halli', optional: true,
    brief: 'Tuisku maalaa kirjaimia, joita ei ole: varjo, valoreuna ja ohut viiva. Silmä tekee loput. Harvinaista on se, että Tuisku suostuu näyttämään, miten.',
    intro: [
      ['tuisku', 'Mä en oikeastaan maalaa kirjainta. Mä maalaan sen varjon, ja kirjain tulee itse paikalle. Se on vähän ujo.'],
      ['tuisku', 'Mä teen samaa juhlissa.'],
      ['piki', 'Siinä ei ole kunnon reunaa.'],
      ['poly', 'Eikä täyttöä. Mitä meille jää?'],
    ],
    win: [
      ['tuisku', 'Noin. Nyt siinä on jotain, mitä siinä ei oo. Mä en osaa selittää sitä paremmin, ja mä oon harjoitellut.'],
      ['', 'Kun käännyt kiittämään, Tuiskun paikka on tyhjä. Lattialla on yksi purkin tulppa, siististi pystyssä.'],
    ],
    lose: [['tuisku', 'Varjo menee vähän kahteen suuntaan. Niin mäkin. Kokeile yhdellä valolla.']],
    requires: { missions: ['rc-4-3'] },
    params: { lesson: 'p3-varjokirjaimet', minScore: 62, note: 'Kun varjo on oikein, kirjainta ei tarvitse piirtää. Silmä pitää sille paikkaa.', skill: { d3: 1 } },
    reward: { money: 10, rep: 14, rel: { tuisku: 1 } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'rc-4-8', chapter: 4, route: R, type: 'jury', title: 'Harmaa Linna', giver: 'kiisu', district: 'ratavarsi', spot: 'rata-aita', optional: true,
    brief: 'Kiisu rekisteröi kaupungille uuden crewin, jonka nimi on Harmaa Linna. Virkailija luki sen nopeasti ja merkitsi vuoron hyväksytyksi. Nyt aitaan pitää maalata linna, koska Kiisu ei valehtele viranomaisille.',
    intro: [
      ['kiisu', 'Linna! Ei Linja! Linna! Ne hyväksyi sen! Mä oon laillinen linna!'],
      ['@crew', 'Ketä siihen crewiin kuuluu?'],
      ['kiisu', 'Minä ja kissa! Ja nyt sä! Kissa on hiljainen jäsen!'],
      ['kiisu', 'Muistatko tunnelin seinän, jota kukaan ei ikinä nähnyt? Tän näkee kaikki! Se on melkein epäreilua!', { picked: { 'c2-v1': 'kiisu' } }],
      ['tuisku', 'Laitetaan yhteen ikkunaan valo. Ettei se oo niin yksin.'],
    ],
    win: [
      ['sora', 'Keskiviikko. Harmaa Linna. Se ei ole meidän.'],
      ['kiisu', 'Se seisoi siinä vartin! Se melkein hymyili! Tai sillä oli hammassärky!'],
    ],
    lose: [['kiisu', 'Nyt se on Harmaa Mökki! Linna tarvitsee tornit!']],
    requires: { missions: ['rc-4-4'] }, skills: { sommittelu: 1 },
    params: { wall: 'wood', seed: 8408, minScore: 6.1, criteria: { sommittelu: 5.8 }, prove: ['highlight'], theme: 'Sana LINNA tai kokonainen linna harmaan sävyillä. Yhdessä ikkunassa palaa valo, ja se on ainoa lämmin väri.' },
    constraints: { timeMin: 22, minColors: 4, maxColors: 6, requireColors: ['g4', 'c102'] },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 80, rep: 26, rel: { kiisu: 1, sora: 1 } }, penalty: { money: 20, rep: 8 },
  },
  {
    id: 'rc-4-9', chapter: 4, route: R, type: 'valinta', title: 'Kohta seitsemän', giver: 'mirja', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Kaupungin seinäkokous. Esityslistalla on yksitoista kohtaa, ja graffiti on niistä seitsemäs, heti roskakorien jälkeen. Kaupungintalolla on remontti, joten kokous pidetään Kutomon käytävässä seisaaltaan.',
    params: {
      goal: 'Ehdota kalenteriin yhtä uutta sääntöä',
      ask: 'Mitä ehdotat?',
      lead: 'Mirjan kansiossa on tilaa yhdelle paperille.',
      scene: [
        ['sillankorva', 'Siirrytään kohtaan seitsemän. Seinä. Keskustelu merkitään käydyksi, kun se on käyty.'],
        ['mirja', 'Harmaalla Linjalla on kuusi varaajaa: Sora, Vanamo, Kuisma, Aava, Vilja ja Otso. Kaikki varaukset on tehty oikein. Mä olisin melkein toivonut, että ei.'],
        ['sora', 'Harmaa Linja käyttää varaamansa ajat. Käyttötarkoitus on tyhjä.'],
        ['sillankorva', 'Merkitään. Tyhjä on käyttötarkoitus.'],
        ['@crew', 'Mä en osaa pitää puheita. Mulla on kuva tunnelista. Siinä yksitoista ihmistä odottaa vuoroa ja yksi istuu tuolilla.', YVR],
        ['@crew', 'Teillä on yksitoista seinää, ja te tarjoatte niistä pelkkää puuroa. Ilman suolaa. Ilman voisilmää.', SVK],
        ['@crew', 'Yksitoista seinää, kolmekymmentä päivää. Maalattuja nolla. Mä laskin sen kahdesti, koska toivoin virhettä.', BTK],
        ['tuisku', 'Ne muut viisi. Onko kukaan nähnyt niitä?'],
        ['', 'Sora taittaa esityslistan kahtia, hyvin tarkasti. Kukaan ei vastaa.'],
      ],
      options: [
        { id: 'vartti', name: 'Jos purkki ei sihise vartissa, vuoro aukeaa', short: '15', color: '#7fd1ff', body: ['Varaus velvoittaa. Se, joka vain istuu, menettää paikkansa sille, joka maalaa.'],
          set: { flags: { kalenteri: 'vartti' }, rel: { crew: 1, sora: -1 } }, line: 'Kalenteriin tuli vartin sääntö.',
          after: [['sillankorva', 'Hyväksytään kokeiluna. Sihinä kirjataan mittayksiköksi.'], ['sora', 'Viisitoista minuuttia. Selvä. Silloin me maalataan.'], ['tuisku', 'Mä en tykännyt siitä, miten se sanoi ton.']] },
        { id: 'avoin', name: 'Joka kolmas vuoro on avoin kaikille', short: '1/3', color: '#9be564', body: ['Kalenteriin jää rivejä, joita kukaan ei voi varata etukäteen. Toykin saa tulla.'],
          set: { flags: { kalenteri: 'avoin' }, rel: { mirja: 1, sanni: 1 } }, line: 'Joka kolmas vuoro kuuluu sille, joka ehtii ensin.',
          after: [['sillankorva', 'Hyväksytään kokeiluna. Kokeilu päättyy, kun se loppuu.'], ['sora', 'Avoin vuoro on sen, joka ehtii ensin. Selvä. Silloin me ehditään.'], ['tuisku', 'Mä en tykännyt siitä, miten se sanoi ton.']] },
      ],
    },
    requires: { missions: ['rc-4-6'] },
    reward: { money: 0, rep: 14, rel: { mirja: 1 } },
  },
  {
    id: 'rc-4-10', chapter: 4, route: R, type: 'battle', title: 'Kahdeksan harmaata', giver: 'taiga', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Harmaa Linja ei maalaa itse, se palkkaa. Taigan työ on pitää pistoraiteen aita mahdollisimman tylsänä. Taiga on ammattilainen, joten siitä on tullut todella, todella tylsä.',
    intro: [
      ['taiga', 'Sora palkkasi mut, kun purkin pitää nyt sihistä. Se sihisee. Kahdeksan sävyä harmaata.', { flag: { kalenteri: 'vartti' } }],
      ['taiga', 'Sora palkkasi mut ehtimään avoimille vuoroille ensin. Mä ehdin. Kahdeksan sävyä harmaata.', { flag: { kalenteri: 'avoin' } }],
      ['taiga', 'Mulle maksetaan siitä, ettei tää seinä herätä tunteita. Mä oon siinä tosi hyvä, ja se pelottaa mua.'],
      ['piki', 'Toi on kyllä suora reuna.'],
      ['taiga', 'Haasta mut. Sopimuksessa ei lue mitään siitä, jos joku haastaa. Pyydän.'],
    ],
    win: [
      ['taiga', 'Kiitos. Mä maalasin just kaksi pakopistettä ja yhden tunteen.'],
      ['sora', 'Torstai. Pistoraide. Kirjataan luovutetuksi.'],
    ],
    lose: [['taiga', 'Voi ei. Mä voitin. Nyt mun pitää maalata tää takaisin harmaaksi.']],
    requires: { missions: ['rc-4-9'] }, skills: { outline: 2, d3: 2 },
    params: { rival: 'taiga', limitMin: 14, mustWin: true, wall: 'ratapiha', seed: 8410 },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 110, rep: 32, lossRep: 6, rel: { taiga: 1, crew: 1 } }, penalty: { money: 27, rep: 10 },
  },
  {
    id: 'rc-4-11', chapter: 4, route: R, type: 'tyyli', title: 'Kaksi samassa jonossa', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli', optional: true,
    brief: 'Vuoro on sen, joka seisoo seinällä. Kukaan ei kirjoittanut ohjeeseen, mitä tehdään, jos seinällä seisoo kaksi.',
    intro: [
      ['halla', 'Mä olen ollut tässä kuudesta.'],
      ['halla', 'Tämä on munkin kaupunki. Mä en varaa sitä. Mä vaan tulen.'],
      ['halla', 'Sä sanoit mulle ei ja niille kyllä. Hyvä. Nyt mä tiedän, keneltä en kysy toista kertaa.', { picked: { 'c3-05': 'ei' } }],
      ['halla', 'Kerran sä maalasit meidän nimellä. Nyt niiden. Muistatko vielä omasi?', { picked: { 'c3-05': 'kylla' } }],
      ['halla', 'Vasen puoli on mun. Sä tiedät sen jo.', { picked: { 'c3-05': 'vierekkain' } }],
      ['tuisku', 'Mulla ja Hallalla on sama puoli. Me ei olla vielä puhuttu siitä.'],
    ],
    win: [
      ['halla', 'Puolet sulle, puolet mulle. Harmaa ei saanut mitään. Se riittää.'],
      ['halla', 'Se nainen istuu täällä joka aamu. Yksin. Oletteko te laskeneet, montako niitä oikeasti on?'],
    ],
    lose: [['halla', 'Huomenna kello kuusi. Tai viisi, jos haluat ehtiä.']],
    requires: { missions: ['rc-4-5'] }, skills: { outline: 2 },
    params: { rival: 'halla', style: 's-dub', word: 'tag', wall: 'underpass', seed: 8411, limitMin: 13, mustWin: false, minScore: 6.2, winBonus: { money: 25, rep: 6 } },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 90, rep: 26, lossRep: 5, rel: { halla: 1 } }, penalty: { money: 22, rep: 8 },
  },
  {
    id: 'rc-4-k', chapter: 4, route: R, type: 'battle', title: 'Varattu seinä', giver: 'sora', district: 'satama', spot: 'satama-halli',
    brief: 'Kaupunki antaa haastaa yhden varauksen. Harmaa Linja valitsi seinän, te valitsitte ajan. Varastohallin päätyä pitelee Rautio, joka on hionut harmaansa vatupassilla. Koko crew tulee mukaan, ja sä seisot keskellä.',
    intro: [
      ['sora', 'Lauantai, kaksitoista. Varastohalli. Varattu kahdelle.'],
      ['rautio', 'Yhdeksän kerrosta harmaata. Ei yhtään virhettä, mä mittasin. Se on ihan kuollut, mutta sitä ei kysytty.'],
      ['@crew', 'Mä toin kaksi termaria. Toisessa on kahvia ja toisessa hiljaisuutta. Ota kumpaa tarvitset.', YVR],
      ['@crew', 'Tuo seinä on nälkäinen. Ruoki se, älä maustele. Iso annos kerralla.', SVK],
      ['@crew', 'Rautiolla on yhdeksän kerrosta. Sulla on kahdeksantoista minuuttia ja neljä kaveria. Mun laskuilla sä johdat.', BTK],
      ['tuisku', 'Mä otan vasemman. Jos käy huonosti, mä oon lähimpänä ovea.'],
    ],
    win: [
      ['', 'Kun aika loppuu, laiturilla on hetken aivan hiljaista. Sitten joku painaa laivan torvea.'],
      ['mirja', 'Kokeilusta tulee sääntö. Kaikki inhoaa sitä vähän, joten se on luultavasti reilu. Nimet tähän.'],
      ['sora', 'Mä allekirjoitan. Yksi kysymys. Te piditte mut pois tältä seinältä koko päivän. Onko se nyt teidän?'],
    ],
    lose: [['rautio', 'Vatupassi ei valehtele. Seinä on varattu vielä viikon. Tulkaa huomenna uudestaan, täällä on tylsää.']],
    requires: { missions: ['rc-4-9', 'rc-4-10'] }, skills: { outline: 2, d3: 2, taytto: 2 },
    params: { rival: 'rautio', limitMin: 18, mustWin: true, wall: 'render', seed: 8412 },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 150, rep: 35, lossRep: 8, rel: { crew: 2, sora: 1 },
      note: { id: 'rc-kysymys', title: 'Soran kysymys', text: 'Te piditte mut pois tältä seinältä koko päivän. Onko se nyt teidän?', npc: 'sora' } }, penalty: { money: 37, rep: 11 },
  },
]);
