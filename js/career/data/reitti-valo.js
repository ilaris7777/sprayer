// Route "Valojen tie" (route: 'valo'), ids rv-*, keys rv-4-k ... rv-7-k. See docs/ura2-sopimus.md.
//
// The question: how many small requests does it take before the wall is no longer yours? Rasmus Hovi of Kide Colors never
// asks for much: the can two centimetres to the front, this pink and not that one, the tag a little smaller. His father Jalmari
// painted the shop signs of Kivisatama by hand and signed them with a red dot only, so Rasmus believes a logo is what keeps a
// name from vanishing. Aaro turns the lights off before he shows anything. Taisto drives the stage truck and is afraid of the dark.
//
// Things that come back later (flag: where it is chosen, where it is read):
//   kuvanPurkki 'purkki' | 'kasi' | 'seina'      rv-4-5 the poster: rv-4-10, rv-5-1, rv-5-9, rv-6-8, rv-7-k
//   viidesSivu  'kiireessa' | 'luettu' | 'aaro'  rv-4-11 the contract page: rv-6-2, rv-6-v, rv-6-9, rv-7-1
//   teronLamput true                              rv-4-9 forty yellow lamps: rv-6-7, rv-6-k
//   kiertuePuhelu 'vastasit' | 'myohemmin' | 'taisto'  rv-5-4 Raami calls: rv-5-k, rv-6-9, rv-7-k
//   hoviLogo    'kylla' | 'ei'                    rv-5-v the logo in the middle: rv-5-9 to rv-5-12, rv-5-k, chapters 6 and 7
//   hallalleKertoi 'mina' | 'hovi' | 'raami'      rv-6-2 who tells Halla: rv-6-3, rv-6-v, rv-6-k
//   paalleMaalattu | eiPaalle                     rv-6-v the firewall: everything after it, and the ending
//   tikkaidenPitaja 'raami' | 'crew' | 'taisto' | 'hovi'  rv-6-9 who you call: rv-6-k, rv-7-k
//   pilkunSopimus 'luettu' | 'seina' | 'nimi'     rv-7-1 the same contract, five pages, for Pilkku: rv-7-k
import { registerMissions, registerCheck } from '../missions.js';
import { registerNpc, registerSpot, SPOT_BY_ID } from '../world.js';
import { COLOR_BY_ID } from '../../data/palette.js';
import { ROUNDS } from '../types/festari.js';
import { withBrief } from './brief.js';

registerNpc({ id: 'taisto', name: 'Taisto Rekola', role: 'Rekkalavan kuski', color: '#ffb15c', bio: 'Ajaa Valofestivaalin lavarekkaa ja pelkää pimeää. Aloittaa aina taputuksen.' });

[
  ['satama', { id: 'satama-rekka', name: 'Rekkalavan paikka', wall: 'container', dx: 62, dy: -28, blurb: 'Valofestivaalin lavarekka seisoo talvet laiturin päässä. Kylki aukeaa lavaksi, hytissä palaa aina valo.' }],
  ['keskusta', { id: 'keskusta-ruoka', name: 'Ruokakojujen takapiha', wall: 'wood', dx: 12, dy: 8, blurb: 'Neljä kuormalavaa, lautaseinä ja sähkö lettukojusta. Kaupungin pienin lava.' }],
].forEach(([d, s]) => { if (!SPOT_BY_ID[s.id]) registerSpot(d, s); });

// the shows of the tour use the festival board (types/festari.js) with their own names and crowds
Object.assign(ROUNDS, {
  ensilava: { name: 'Ensimmäinen lava', crowd: 'Hallin yleisö', edge: -0.2 },
  lanseeraus: { name: 'Lanseeraus', crowd: 'Kutsuvieraat', edge: 0 },
  kiertue: { name: 'Kiertue', crowd: 'Rekkalavan yleisö', edge: 0 },
  paalava: { name: 'Päälava', crowd: 'Kaksituhatta puhelinta', edge: 0.05 },
  pikkulava: { name: 'Pikkulava', crowd: 'Lettujonon yleisö', edge: 0 },
  sade: { name: 'Viimeinen ilta', crowd: 'Viisitoista sadetakkia', edge: 0 },
  valoseina: { name: 'Aaron valoseinä', crowd: 'Ne, jotka jäivät', edge: 0 },
  paaseina: { name: 'Pääseinä', crowd: 'Koko Kivisatama', edge: 0.1 },
});

// "this pink, not that one": colours the client does not want to see (constraints.ilman: [colour ids])
const colorNames = (ids) => ids.map((id) => COLOR_BY_ID[id]?.name || id).join(', ');
registerCheck('ilman', {
  describe: (ids) => `Ei näitä: ${colorNames(ids)}`,
  check: (ids, { run }) => { const used = run.colors || [...(run.ctx?.app?.stats?.colors || [])], extra = ids.filter((id) => used.includes(id)); return extra.length ? `Tilaaja ei halunnut tätä: ${colorNames(extra)}.` : null; },
});

const V = 'valo';

// ==================== chapter 4: Pikkujuttu ====================
registerMissions([
  {
    id: 'rv-4-1', chapter: 4, route: V, type: 'tarina', title: 'Aaron puolesta', giver: 'hovi', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Puhelin soi tuntemattomasta numerosta kesken aamukahvin. Se ei ole Aaro. Se on joku, joka tietää, millaista kahvia sä juot.',
    params: {
      goal: 'Vastaa puhelimeen ja mene kellohallille, kun on pimeää',
      scene: [
        ['hovi', 'Rasmus Hovi, Kide Colors. Sano Rasmus vaan. Mä soitan Aaron puolesta, koska Aaro soittaisi itse vasta jouluna.'],
        ['hovi', 'Sulla jäähtyy kahvi. Paljon maitoa, ei sokeria. Raami ei kertonut sitä, mutta se ei myöskään kieltänyt.'],
        ['hovi', 'Mä näin sun tunneliseinän kaupungin esitteessä. Sivu kaksitoista, alareuna. Mä käänsin sen heti pystyyn.', { picked: { 'c2-v1': 'kuva' } }],
        ['', 'Illalla kellohallin kulmalla joku sammuttaa lamppuja, yhden kerrallaan, kunnes et näe omia käsiäsi.'],
        ['aaro', 'Älä säikähdä! Mä sammutan aina ensin. Valoa ei maista, jos suu on jo täynnä valoa.'],
        ['', 'Naps. Tiiliseinän juurella syttyy yksi violetti putki. Tiilet katoavat, ja sun kengännauhat loistavat kuin kaksi pientä majakkaa.'],
        ['aaro', 'Näetkö? Tämä on ihan toinen seinä kuin päivällä. Mä tarvitsen jonkun, joka maalaa tälle toiselle.'],
        ['hovi', 'Kide maksaa, Aaro valaisee, sä maalaat. Ja tässä on kahvi. Paljon maitoa.'],
        ['aaro', 'Tuossa teidän hiutaleessa on muuten seitsemän sakaraa. Oikeassa on kuusi.'],
        ['hovi', 'Seitsemäs on brändi.'],
      ],
      after: 'Taskussa on käyntikortti, joka tuoksuu mansikalta, ja repussa kaksi purkkia neonia.',
    },
    reward: { money: 0, rep: 8, items: [{ can: 'n2', line: 'neon', n: 2 }], rel: { aaro: 1, hovi: 1 },
      note: { id: 'rv-alku', title: 'Valojen tie', text: 'Aaro sammuttaa aina valot ennen kuin näyttää mitään. Rasmus muistaa kahvin, nimen ja syntymäpäivän. En ole kertonut niistä kummallekaan.', npc: 'aaro' } },
  },
  {
    id: 'rv-4-2', chapter: 4, route: V, type: 'mentori', title: 'Valkoinen ensin', giver: 'aaro', district: 'satama', spot: 'satama-kellohalli', optional: true,
    brief: 'Aaro ei osaa maalata, mutta se osaa katsoa. Se seisoo sun takana taskulampun kanssa ja sanoo, milloin väri alkaa soida.',
    intro: [
      ['aaro', 'Neon on kuin sitruuna. Yksinään ihan liikaa, mutta oikeassa paikassa koko annos herää.'],
      ['aaro', 'Mä en osaa maalata. Mutta mä olen katsonut seiniä pimeässä yhdeksän vuotta, ja mä näen heti, mistä valkoinen puuttuu.'],
    ],
    win: [['aaro', 'Noin! Nyt se ei ole enää väri. Nyt se on lamppu.'], ['', 'Aaro sammuttaa taskulampun. Sen näkee nyt ilmankin.']],
    lose: [['aaro', 'Tuo kohta sammui. Valkoista alle, neon vähän kauempaa päälle. Mä pidän lamppua, ei meillä ole kiire.']],
    requires: { missions: ['rv-4-1'] },
    params: { lesson: 'p4-neon', minScore: 62, note: 'Neon tarvitsee valkoisen alleen. Ilman sitä se on vain kirkas väri.', skill: { erikois: 1 } },
    reward: { money: 0, rep: 10, rel: { aaro: 1 } },
  },
  {
    id: 'rv-4-3', chapter: 4, route: V, type: 'jury', title: 'Koeyö', giver: 'aaro', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Aaro haluaa nähdä, mitä sun neonille tapahtuu pimeässä. Kellohallin tiili, yksi violetti putki ja kahdeksantoista minuuttia. Yleisönä kaksi ihmistä ja yksi lokki.',
    intro: [
      ['aaro', 'Ei lavaa, ei musiikkia. Vain sä, tiili ja se hetki, kun mä painan katkaisijaa.'],
      ['aaro', 'Valkoinen sinne, minne haluat valon. Muualla saa olla ihan pimeää. Pimeä on puolet ateriasta.'],
      ['hovi', 'Mä seison tässä hiljaa. Mä olen siinä tosi hyvä. Jos lokki häiritsee, mä hoidan sen.'],
    ],
    win: [
      ['', 'Naps. Kirjaimet syttyvät, ja tiilet niiden ympäriltä katoavat. Lokki lähtee loukkaantuneena.'],
      ['aaro', 'Katso mun käsivartta! Kylmät väreet! Mä en saa näitä edes auringonnoususta!'],
      ['hovi', 'Kolmekymmentäkaksi sekuntia. Niin kauan mä olin hiljaa. Se on mun ennätys.'],
    ],
    lose: [['aaro', 'Päivällä tuo olisi hyvä. Yöllä siitä jää puolet. Valkoista alle ja uusi yö, niitä kyllä tulee.']],
    requires: { missions: ['rv-4-1'] },
    skills: { erikois: 1, outline: 1 },
    params: { wall: 'yotiili', seed: 8403, minScore: 6.0, prove: ['neon'], theme: 'Oma tagisi, joka syttyy pimeässä: valkoinen pohja, neon pinkki päälle ja tummaa tilaa ympärille.' },
    constraints: { timeMin: 18, requireColors: ['n2', 'g7'], maxColors: 5 },
    estimateCans: [2, 4],
    reward: { money: 90, rep: 24, rel: { aaro: 1 } }, penalty: { money: 20, rep: 7 },
  },
  {
    id: 'rv-4-4', chapter: 4, route: V, type: 'tilaus', title: 'Kuvausseinä', giver: 'hovi', client: 'hovi', sponsor: 'kide', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Kide Colors tarvitsee kuvan uudesta pinkistä, ja sä olet se, joka pitää purkkia. Ensin tarvitaan seinä. Studiokäytävässä odottavat kuvaaja, tuulikone ja voileipäkakku.',
    intro: [
      ['', 'Tuulikone käy, vaikka kuvaaja on kalju. Voileipäkakun päälle on tehty hiutale katkaravuista. Siinäkin on seitsemän sakaraa.'],
      ['', 'Rasmus näkee repussasi Routa Maalien purkin ja kääntää etiketin seinään päin. Hellästi, niin kuin peittelisi lasta.', { sponsor: 'routa' }],
      ['', 'Rasmus näkee Hohka Capsin tarran repussasi, hymyilee ja laskee sen päälle lautasliinan.', { sponsor: 'hohka' }],
      ['hovi', 'Ei sponsoria ollenkaan? Sehän on ihanaa. Tyhjä sivu.', { sponsor: false }],
      ['hovi', 'Maalaa juuri niin kuin maalaat. Pinkkiä, valkoista, mustaa. Mä en puutu mihinkään.'],
    ],
    win: [
      ['hovi', 'Täydellinen. Mä en muuttaisi mitään.'],
      ['', 'Rasmus katsoo seinää, sitten purkkia pöydällä, sitten taas seinää. Se siirtää purkkia kaksi senttiä.'],
    ],
    lose: [['hovi', 'Ei hätää, kuvaaja syö vielä kakkua. Otetaan uusiksi, ja nyt vähän puhtaammat reunat.']],
    requires: { missions: ['rv-4-3'] },
    skills: { outline: 2, erikois: 1 },
    params: {
      wall: 'blocks', seed: 8404, theme: 'Oma tagisi kuvan taustaksi: selvät kirjaimet, neon pinkki ja puhdas outline.',
      client: { name: 'Kide Colors, uusi pinkki', colors: ['n2', 'g7', 'g0'], size: 'noin kolme metriä, mahtuu yhteen kuvaan', minScore: 6.2,
        wants: [['Reunat puhtaat läheltäkin', 'tekniikka', 5.8], 'Näyttää siltä, että sulla oli hauskaa'] },
    },
    constraints: { timeMin: 20, maxColors: 6 },
    estimateCans: [3, 5],
    reward: { money: 130, rep: 26, rel: { hovi: 1 } }, penalty: { money: 30, rep: 8 },
  },
  {
    id: 'rv-4-5', chapter: 4, route: V, type: 'valinta', title: 'Kaksi senttiä', giver: 'hovi', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Seinä on valmis ja kuvaaja on syönyt. Rasmuksella on enää yksi pieni pyyntö. Se on ihan pikkujuttu.',
    params: {
      goal: 'Päätä, mitä kuvassa näkyy',
      ask: 'Missä purkki on?',
      scene: [
        ['', 'Studiokäytävä tuoksuu neonilta ja katkaravuilta. Kuvaaja laskee kolmesta alaspäin ja pysähtyy kahteen.'],
        ['hovi', 'Hei, ihan pikkujuttu. Voisko purkki olla kuvassa vähän edempänä? Kaksi senttiä. Kolme.'],
        ['', 'Sun takana on seinä, jossa on sun nimi. Edessä on purkki, jossa on hiutale. Etsimessä ne ovat melkein samankokoiset.'],
        ['hovi', 'Ei sitä kukaan ajattele. Se vain tuntuu oikealta.'],
        ['', 'Purkki se vain on. Ja hyvä purkki onkin.'],
      ],
      options: [
        { id: 'purkki', name: 'Siirrä vaan', short: '2 CM', color: '#ff5fae', body: ['Hyvä maali, mukava ihminen, kaksi senttiä. Purkki tulee eteen.'],
          set: { flags: { kuvanPurkki: 'purkki' }, money: 30, rel: { hovi: 2 } }, line: 'Purkki siirtyi kaksi senttiä. Kuvasta tuli hieno.',
          after: [['', 'Kuvasta tulee hieno. Sä näytät siltä, kuin olisit juuri keksinyt jotain.'], ['hovi', 'Tästä tulee juliste! Mä lähetän sulle rullan. Ja Raamille toisen.']] },
        { id: 'kasi', name: 'Pidän sitä kädessä', short: 'KÄSI', color: '#ffd23f', body: ['Purkki on työkalu. Sitä pidetään niin kuin sitä käytetään, etiketti kämmentä vasten.'],
          set: { flags: { kuvanPurkki: 'kasi' }, rel: { hovi: 1, raami: 1 } }, line: 'Etiketti jäi kämmenen alle. Kuvasta tuli hieno.',
          after: [['', 'Sun sormet peittävät hiutaleesta viisi sakaraa.'], ['hovi', 'Kaksi näkyy. Kaksi riittää! Tosi kauniisti pidetty.']] },
        { id: 'seina', name: 'Kuvataan vain seinä', short: 'SEINÄ', color: '#7fd1ff', body: ['Kuvaan tulee se, mitä tänään tehtiin. Purkki voi pitää kahvitauon.'],
          set: { flags: { kuvanPurkki: 'seina' }, rel: { aaro: 1 } }, line: 'Kuvassa on vain seinä. Se on hieno.',
          after: [['hovi', 'Rohkeaa! Ei yhtään purkkia. Mä myyn tämän talossa jotenkin. Mä myyn kaiken jotenkin.'], ['', 'Rasmus ottaa silti yhden kuvan omalla puhelimellaan. Siinä on purkki.']] },
      ],
    },
    requires: { missions: ['rv-4-4'] },
    reward: { money: 0, rep: 10 },
  },
  {
    id: 'rv-4-6', chapter: 4, route: V, type: 'battle', title: 'Korvakuulolta', giver: 'aaro', district: 'tehdas', spot: 'tehdas-panimo', optional: true,
    brief: 'Aaro testaa valopöytäänsä panimon pihalla ja tarvitsee kaksi writeriä, jotka maalaavat yhtä aikaa. Hiisi tulee, vaikka se inhoaa valoja. Kummankin puoli kirkastuu, kun ote on hyvä.',
    intro: [
      ['aaro', 'Kaksi spottia. Kun sä maalaat hyvin, sun puoli kirkastuu. Kun Hiisi maalaa hyvin, sen. Mä ohjaan korvakuulolta.'],
      ['', 'Hiisi on vetänyt hupun silmille ja aurinkolasit hupun päälle.'],
      ['ossi', 'Kunhan ette valaise tynnyreitä. Ne luulee, että on aamu.'],
    ],
    win: [['', 'Valo vaihtuu puolelta toiselle niin nopeasti, että panimon kissa juoksee seinän vieressä edestakaisin.'], ['aaro', 'Mä unohdin ohjata! Mä vaan katsoin!']],
    lose: [['aaro', 'Sun puoli jäi hämäräksi. Se on tunnelmallista, mutta ei voittavaa. Uudestaan?'], ['ossi', 'Kissa jäi sun puolelle nukkumaan. Se on kohteliaisuus.']],
    requires: { missions: ['rv-4-3'] },
    skills: { d3: 1, fade: 1 },
    params: { rival: 'hiisi', limitMin: 14, mustWin: false, minScore: 6.2, wall: 'render', seed: 8406 },
    estimateCans: [3, 5],
    reward: { money: 100, rep: 26, lossRep: 6, rel: { aaro: 1 } }, penalty: { money: 25, rep: 8 },
  },
  {
    id: 'rv-4-7', chapter: 4, route: V, type: 'festari', title: 'Ensimmäinen lava', giver: 'aaro', district: 'satama', spot: 'satama-halli',
    brief: 'Varastohallissa on sun ensimmäinen oikea lava: kolmesataa ihmistä, savukone ja kuuluttaja, joka ei osaa sanoa sun nimeä. Valot syttyvät, kun astut seinän eteen.',
    intro: [
      ['', 'Verhon takana tuoksuu pöly ja pulla. Toisella puolella huojuu kolmesataa ihmistä.'],
      ['aaro', 'Ne ei ole tulleet katsomaan sua. Ne on tulleet katsomaan valoa. Sun tehtävä on olla se, mihin valo osuu.'],
      ['raami', 'Mä lähetin sulle eväät. Syö ne. Katkaravuilla ei elä.'],
      ['hovi', 'Hengitä. Hymyile. Ja jos unohdat kaiken, käännä vaan purkki yleisöön päin.'],
    ],
    win: [
      ['', 'Kuuluttaja sanoo sun nimen taas väärin. Kolmesataa ihmistä korjaa sen yhteen ääneen: {tag}!'],
      ['aaro', 'Kuulitko? Ne sanoi sun nimen. Mä olen tehnyt tätä yhdeksän vuotta, eikä kukaan ole koskaan huutanut Aaro.'],
      ['hovi', 'Siitä äänestä ei parannu. Mä sanon sen ihan hyvällä.'],
    ],
    lose: [['aaro', 'Ne taputti kohteliaasti. Se on pahinta, mitä yleisö osaa tehdä. Huomenna on uusi ilta.']],
    requires: { missions: ['rv-4-5'] },
    skills: { fade: 1, d3: 1, sommittelu: 1 },
    params: { wall: 'render', seed: 8407, minScore: 6.3, round: 'ensilava', writers: ['kuura', 'utu', 'hiisi'], theme: 'Oma tagisi niin isona, että takarivikin lukee sen ilman kuuluttajaa.' },
    constraints: { timeMin: 22, minColors: 3 },
    estimateCans: [3, 6], consumes: { hanskat: 1 },
    reward: { money: 140, rep: 32, rel: { aaro: 1, hovi: 1 },
      note: { id: 'rv-lava', title: 'Kolmesataa ihmistä', text: 'Kuuluttaja sanoi nimeni väärin. Kolmesataa ihmistä korjasi sen. En saanut nukuttua, enkä haluaisikaan.', npc: 'aaro' } },
    penalty: { money: 35, rep: 10 },
  },
  {
    id: 'rv-4-8', chapter: 4, route: V, type: 'luonnos', title: 'Kolme keltaista lappua', giver: 'hovi', district: 'tehdas', spot: 'tehdas-studio', optional: true,
    brief: 'Luonnos lanseerausseinästä. Rasmus rakastaa sitä. Se rakastaa sitä niin paljon, että palauttaa sen kolme kertaa, aina yksi keltainen lappu enemmän.',
    intro: [
      ['hovi', 'Ihan mahtava! Lappu yksi: lisää ilmaa. Lappu kaksi: lisää tunnetta. Lappu kolme: unohda lappu yksi.'],
      ['aaro', 'Mä sain viime vuonna samat laput auringonlaskusta.'],
    ],
    win: [['hovi', 'Nyt! Tämä on se! Melkein sama kuin ensimmäinen, mutta nyt mä ymmärrän sen.'], ['', 'Alimman lapun takana lukee pienellä: hyvä jo valmiiksi. Rasmus on kirjoittanut sen ennen muita.']],
    lose: [['hovi', 'Me ollaan ihan lähellä. Kirjaimet kaipaa vielä selkärankaa. Se on lappu neljä.']],
    requires: { missions: ['rv-4-5'] },
    skills: { kirjain: 2, d3: 1 },
    params: { task: 'piece3d', minScore: 6.0, pages: 2 },
    reward: { money: 30, rep: 18, rel: { hovi: 1 } }, penalty: { money: 0, rep: 4 },
  },
  {
    id: 'rv-4-9', chapter: 4, route: V, type: 'tilaus', title: 'Teron lamput', giver: 'tero', client: 'tero', district: 'haarala', spot: 'haarala-pyora', optional: true,
    brief: 'Teron rullaovi kaipaa uutta kuvaa. Aihe on pyörän valo pimeällä tiellä. Tero ei välitä festivaaleista, mutta varastossa on neljäkymmentä lamppua, joita kukaan ei ostanut.',
    intro: [
      ['tero', 'Kaikki puhuu sun valoista. Mulla on niitä laatikollinen. Keltaisia. Kaikki haluaa nykyään sinistä.'],
      ['', 'Oven yllä on vanha käsin maalattu kyltti: POLKUPYÖRIÄ. Viimeisen kirjaimen perässä on pieni punainen piste.'],
      ['tero', 'Se oli siinä jo, kun mä ostin tämän. Ovi on sun. Kylttiin et koske.'],
    ],
    win: [['tero', 'Nyt tänne löytää pimeälläkin.'], ['tero', 'Ota lamput. En mä niillä mitään tee. Ja jos joku joskus kysyy keltaista valoa, sano, että Terolta.']],
    lose: [['tero', 'Kaunis on, mutta tuo pyörä ei liiku mihinkään. Lamppu osoittaa taivaalle. Kokeile vielä.']],
    requires: { missions: ['rv-4-4'] },
    skills: { pinta: 1, fade: 1 },
    params: {
      wall: 'shutter', seed: 8409, theme: 'Pyörän valokeila pimeällä tiellä, ja tagisi keilan keskelle.',
      client: { name: 'Teron pyöräpaja', colors: ['c102', 'g0'], size: 'koko rullaovi', minScore: 6.0,
        wants: [['Valo näkyy kadun toiselta puolelta', 'vari', 5.8], 'Rullaoven raidat saa näkyä', 'Vanhaan kylttiin ei kosketa'] },
    },
    constraints: { timeMin: 18, maxColors: 5 },
    estimateCans: [2, 4],
    reward: { money: 85, rep: 24, rel: { tero: 1 }, items: [{ label: 'Neljäkymmentä pyöränlamppua' }], flags: { teronLamput: true } }, penalty: { money: 20, rep: 7 },
  },
  {
    id: 'rv-4-10', chapter: 4, route: V, type: 'jury', title: 'Lauantaiaamu', giver: 'raami', district: 'haarala', spot: 'haarala-nuta', optional: true,
    brief: 'Haarala, lauantai, kello kahdeksan. Raami haluaa nähdä yhden seinän ilman lavaa. Kolme väriä, ei musiikkia, eikä kukaan taputa.',
    intro: [
      ['raami', 'Se juliste tuli. Mä laitoin sen kahvinkeittimen taakse. Hieno purkki.', { flag: { kuvanPurkki: 'purkki' } }],
      ['raami', 'Se juliste tuli. Sä pidät purkkia niin kuin mä opetin. Mä laitoin sen kahvinkeittimen taakse.', { flag: { kuvanPurkki: 'kasi' } }],
      ['raami', 'Se juliste tuli. Pelkkä seinä. Mä laitoin sen kahvinkeittimen taakse, siihen missä on lämmin.', { flag: { kuvanPurkki: 'seina' } }],
      ['raami', 'Kolme väriä. Valona on tuo tuolla ylhäällä, ja sekin on pilvessä. Maalaa niin kuin kukaan ei katsoisi.'],
      ['', 'Raami katsoo koko ajan ja esittää, että lukee lehteä.'],
    ],
    win: [['', 'Raami kääntää sivua. Lehti on ylösalaisin.'], ['raami', 'Hyvä. Nyt mä tiedän, että sä osaat vielä hiljaakin.']],
    lose: [['raami', 'Sä odotit taputusta. Sen näkee hartioista. Uudestaan, kahvi on vielä lämmintä.']],
    requires: { missions: ['rv-4-7'] },
    skills: { outline: 2, sommittelu: 1 },
    params: { wall: 'buff', seed: 8410, minScore: 6.2, criteria: { tekniikka: 6.0 }, theme: 'Oma piecesi kolmella värillä. Ei tehosteita, vain kirjaimet ja viiva.' },
    constraints: { timeMin: 16, maxColors: 3 },
    estimateCans: [2, 3],
    reward: { money: 60, rep: 24, rel: { raami: 1 } }, penalty: { money: 15, rep: 7 },
  },
  {
    id: 'rv-4-11', chapter: 4, route: V, type: 'valinta', title: 'Viides sivu', giver: 'hovi', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Kutsuvieraat ovat jo pihalla. Rasmus tuo kiertueen sopimuksen ja kynän. Muistelet, että sivuja oli neljä.',
    params: {
      goal: 'Päätä, mitä teet sopimukselle ennen kuin verho putoaa',
      ask: 'Neljä minuuttia. Mitä teet?',
      scene: [
        ['', 'Kutomon porraskäytävä. Oven takana viritetään kitaraa ja nauretaan jollekin, mitä Rasmus on juuri sanonut.'],
        ['hovi', 'Kiertue! Kuusi kaupunginosaa, rekka, lava ja sun nimi. Nimi alle, ja mennään. Meillä on neljä minuuttia.'],
        ['', 'Paperi on vielä lämmin. Sivu yksi, kaksi, kolme, neljä. Viisi.'],
        ['hovi', 'Ai se? Se on se yleinen sivu. Siinä ei ole mitään, mitä ei olisi kaikilla muillakin.'],
        ['', 'Sivulla on kahdeksan riviä pientä tekstiä. Oven takana aletaan taputtaa tahdissa.'],
      ],
      options: [
        { id: 'kiireessa', name: 'Nimi alle, lava odottaa', short: 'NIMI', color: '#ff5fae', body: ['Neljä minuuttia. Kaikki hyvät asiat alkavat kiireessä.'],
          set: { flags: { viidesSivu: 'kiireessa' }, money: 40, rel: { hovi: 2 } }, line: 'Allekirjoitit. Kynä jäi sulle.',
          after: [['hovi', 'Pidä kynä! Siinä on hiutale.'], ['', 'Menet seinälle kynä korvan takana.']] },
        { id: 'luettu', name: 'Lue viides sivu', short: 'LUE', color: '#e2d09e', body: ['Kahdeksan riviä. Yleisö voi taputtaa vielä hetken.'],
          set: { flags: { viidesSivu: 'luettu' }, rel: { raami: 1 } }, line: 'Luit sivun ja vedit yhden rivin yli.',
          after: [['', 'Kohta seitsemän: tekijän kuva voidaan maalata kaikille pinnoille, joille Kiteellä on lupa. Vedät siitä viivan yli.'], ['hovi', 'Sä luit sen. Tiedätkö, että sä olet ensimmäinen? ...Nimikirjaimet viivan viereen, niin se on virallista.']] },
        { id: 'aaro', name: 'Näytä se Aarolle', short: 'AARO', color: '#ff2d95', body: ['Aaro on tehnyt näitä yhdeksän vuotta. Se tietää varmaan, mikä se viides sivu on.'],
          set: { flags: { viidesSivu: 'aaro' }, rel: { aaro: 1 } }, line: 'Allekirjoitit. Aaro jäi lukemaan omaansa.',
          after: [['aaro', 'Mulla on samanlainen kotona. Mä luulin, että se viides sivu on tulostimen vika.'], ['', 'Aaro kaivaa oman sopimuksensa taskusta. Se lukee sitä vielä, kun valot sammuvat.']] },
      ],
    },
    requires: { missions: ['rv-4-7'] },
    reward: { money: 0, rep: 10 },
  },
  {
    id: 'rv-4-k', chapter: 4, route: V, type: 'festari', title: 'Verho on liian lyhyt', giver: 'hovi', sponsor: 'kide', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Uuden pinkin julkistus Kutomon päädyssä. Neljäsataa kutsuvierasta, kameroita ja seinä, jonka edestä vedetään verho. Verho on puoli metriä liian lyhyt. Kukaan ei sano siitä mitään.',
    intro: [
      ['hovi', 'Neljäsataa vierasta. Mä tiedän niistä jokaisen nimen, ja kohta ne tietää sun.'],
      ['aaro', 'Mä sammutan koko päädyn. Kolme sekuntia ihan pimeää. Sitten sä.'],
      ['raami', 'Mä olen täällä takana. Mulla on puku. Älä naura.'],
      ['@crew', 'Me ollaan katolla. Luvan kanssa! Täältä näkyy verhon takaakin.', { crew: true }],
    ],
    win: [
      ['', 'Kolme sekuntia pimeää. Neljäsataa ihmistä vetää henkeä yhtä aikaa, ja sitten sun nimi syttyy kolmen kerroksen korkuisena.'],
      ['hovi', 'Tunnetko tuon? Nyt ne tietää sut. Ja mä lupaan, etteivät ne unohda.'],
      ['raami', 'Hieno oli. Kukaan ei vaan katsonut seinää sen jälkeen, kun kuvat alkoi. Ne katsoi kuvia seinästä.'],
      ['aaro', 'Rekka lähtee, kun jäät lähtee. Mutta kerro yksi asia. Mitä sä tekisit, jos saisit koko kaupungin pimeäksi ja yhden lampun?'],
    ],
    lose: [['hovi', 'Verho kiinni, lisää kahvia ja uusi yritys. Vieraat ei huomanneet mitään, mä kerroin niille jutun ankasta.']],
    requires: { missions: ['rv-4-11', 'rv-4-7'] },
    skills: { erikois: 1, d3: 2, sommittelu: 1 },
    params: { wall: 'brick', seed: 8499, minScore: 6.5, round: 'lanseeraus', writers: ['kuura', 'hiisi', 'sumu'], prove: ['neon'], theme: 'Oma tagisi ja uusi pinkki niin isona, että se näkyy takariviin asti. Valkoinen pohja neonin alle, tiili syö muuten hehkun.' },
    constraints: { timeMin: 24, minColors: 3, requireColors: ['n2', 'g7'] },
    estimateCans: [4, 7], consumes: { hanskat: 1 },
    reward: { money: 150, rep: 35, rel: { hovi: 1, aaro: 1 }, items: [{ can: 'n2', line: 'neon', n: 1 }, { can: 'n0', line: 'neon', n: 1 }], flags: { valoLanseeraus: true },
      note: { id: 'rv-kysymys', title: 'Aaron kysymys', text: 'Mitä sä tekisit, jos saisit koko kaupungin pimeäksi ja yhden lampun? En osannut vastata. Aaro sanoi, ettei kiirettä.', npc: 'aaro' } },
    penalty: { money: 35, rep: 10 },
  },
].map(withBrief));

// ==================== chapter 5: Kiertue ====================
const PINKS = ['c113', 'c114', 'c115', 'c116'];
const YES = { flag: { hoviLogo: 'kylla' } }, NO = { flag: { hoviLogo: 'ei' } };
registerMissions([
  {
    id: 'rv-5-1', chapter: 5, route: V, type: 'tarina', title: 'Kaksitoista pyörää', giver: 'taisto', district: 'satama', spot: 'satama-rekka',
    brief: 'Jäät ovat lähteneet, ja laiturin päässä seisoo rekka, jonka kylki aukeaa lavaksi. Kyljessä on juliste. Julisteessa olet sä, suunnilleen.',
    params: {
      goal: 'Mene katsomaan rekkaa',
      scene: [
        ['', 'Julisteessa purkki on yhtä iso kuin sä. Kun kuva otettiin, se mahtui taskuun.', { flag: { kuvanPurkki: 'purkki' } }],
        ['', 'Julisteessa sun käsi on kaksi metriä korkea. Joku on piirtänyt sormien päälle hiutaleen puuttuvat sakarat.', { flag: { kuvanPurkki: 'kasi' } }],
        ['', 'Julisteessa on sun seinä. Alakulmaan on ilmestynyt purkki, jota siinä ei silloin ollut.', { flag: { kuvanPurkki: 'seina' } }],
        ['taisto', 'Taisto. Mä ajan, nostan ja lasken. Ja taputan. Mä aloitan aina taputuksen, se kuuluu mun hommiin.'],
        ['taisto', 'Kaksi sääntöä. Puskuriin ei nojata. Ja hytin valoa ei sammuteta.'],
        ['aaro', 'Taisto pelkää pimeää.'],
        ['taisto', 'En pelkää. En vaan tykkää. Se on eri asia.'],
        ['aaro', 'Kuusi pysäkkiä, kuusi iltaa! Karsinta sun pitää silti voittaa itse, sitä mä en voi antaa. Mutta mä voin antaa sulle yleisön.'],
        ['hovi', 'Ja mä annan kaiken muun. Vesi on vasemmalla, kahvi oikealla, ja sun syntymäpäivä on mun kalenterissa.'],
        ['', 'Rekka hyrähtää käyntiin. Taisto taputtaa kaksi kertaa rattiin.'],
      ],
      after: 'Ensimmäinen pysäkki on tämä sama laituri. Taisto ehti jo kytkeä johdot.',
    },
    requires: { missions: ['rv-4-k'] },
    reward: { money: 0, rep: 10, rel: { taisto: 1 } },
  },
  {
    id: 'rv-5-2', chapter: 5, route: V, type: 'mentori', title: 'Puskurikoulu', giver: 'taisto', district: 'satama', spot: 'satama-rekka', optional: true,
    brief: 'Taisto on kiillottanut samaa puskuria kaksikymmentä vuotta. Se ei ole koskaan maalannut mitään, mutta se tietää kromista kaiken, minkä rätillä voi oppia.',
    intro: [
      ['taisto', 'Kromi näyttää kaiken. Sormenjäljet, pölyn ja sen, että sulla oli kiire.'],
      ['taisto', 'Ohuesti ja aina samaan suuntaan. Jos se valuu, se on peltiä eikä kromia.'],
    ],
    win: [['taisto', 'Tuosta näkee naamansa. Mä en kehu usein. Mä taputan, mutta se on eri asia.']],
    lose: [['taisto', 'Tuossa on raita. Mun puskurissa ei ole ollut raitaa kahteentoista vuoteen. Annetaan kuivua ja otetaan uusiksi.']],
    requires: { missions: ['rv-5-1'] },
    params: { lesson: 'p4-kromi', minScore: 64, note: 'Kromi ohuesti ja samaan suuntaan. Musta outline vasta kun pinta on kuiva.', skill: { erikois: 2 } },
    reward: { money: 0, rep: 12, rel: { taisto: 1 } },
  },
  {
    id: 'rv-5-3', chapter: 5, route: V, type: 'festari', title: 'Kromi vilahtaa', giver: 'aaro', district: 'satama', spot: 'satama-rekka',
    brief: 'Kiertueen ensimmäinen ilta. Lavan seinä on kontin kylki, valot tulevat sivusta ja yleisö laiturilta. Aaro on huomannut, että yksi maali saa ihmiset taputtamaan joka kerta.',
    intro: [
      ['aaro', 'Kun kromi kääntyy valoon, yleisö taputtaa. Joka ikinen kerta! Se on niin kuin heittäisi leipää sorsille.'],
      ['taisto', 'Mä aloitan, ne jatkaa. Jos ne ei jatka, mä jatkan yksin. Ne on pitkiä iltoja.'],
      ['jonna', 'Te syötte sähköä kuin kolme jamia. Mutta ei tämä laituri ole ikinä näyttänyt näin hyvältä.'],
    ],
    win: [
      ['', 'Aina kun kromi vilahtaa, sata ihmistä huokaa. Viidennellä kerralla huomaat kääntäväsi rannetta vähän enemmän kuin olisi tarpeen.'],
      ['taisto', 'Mä aloitin, ne jatkoi. Hyvä ilta.'],
    ],
    lose: [['taisto', 'Mä taputin yksin. Ei se mitään, mulla on kintaat. Mutta tehdään tämä uudestaan.']],
    requires: { missions: ['rv-5-1'] },
    skills: { erikois: 2, pinta: 2 },
    params: { wall: 'container', seed: 8503, minScore: 6.6, round: 'kiertue', writers: ['kuura', 'utu', 'vorna'], prove: ['chrome'], theme: 'Oma tagisi kromilla kontin kylkeen. Musta outline, ja kontin aallot saavat näkyä.' },
    constraints: { timeMin: 22, minColors: 3, requireColors: ['m0'] },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 170, rep: 36, rel: { aaro: 1, taisto: 1 } }, penalty: { money: 40, rep: 11 },
  },
  {
    id: 'rv-5-4', chapter: 5, route: V, type: 'valinta', title: 'Kaksi minuuttia', giver: 'raami', district: 'tehdas', spot: 'tehdas-panimo',
    brief: 'Savukone sihisee, ja kuuluttaja harjoittelee sun nimeä peilin edessä. Taskussa soi puhelin. Näytöllä lukee Raami. Raami ei soita kenellekään.',
    params: {
      goal: 'Päätä, mitä teet puhelimelle ennen lavaa',
      ask: 'Puhelin soi. Mitä teet?',
      scene: [
        ['', 'Rekkalavan portaat Tehdaskorttelissa. Rasmus korjaa sun kaulusta. Sulla ei ole kaulusta.'],
        ['hovi', 'Kaksi minuuttia. Näytät hyvältä. Muista hengittää ja muista purkki.'],
        ['', 'Taskussa soi. Raami on soittanut sulle kerran aikaisemmin, ja silloin kahvinkeitin oli tulessa.'],
        ['hovi', 'Mitä ikinä se on, se on olemassa vielä illallakin. Niin asiat yleensä on.'],
        ['taisto', 'Mä voin vastata. Mulla on kädet vapaana siihen asti, kun pitää taputtaa.'],
      ],
      options: [
        { id: 'vastasit', name: 'Vastaa nyt', short: 'NYT', color: '#e2d09e', body: ['Lava saa odottaa minuutin. Raami ei ole koskaan odottanut ketään puhelimessa.'],
          set: { flags: { kiertuePuhelu: 'vastasit' }, rel: { raami: 2 } }, line: 'Vastasit. Olit lavalla minuutin myöhässä.',
          after: [['raami', 'Ei mulla mitään. Nutan seinää buffataan tänään. Siinä reunassa oli vielä se sun ihan ensimmäinen.'], ['raami', 'Kuuntele.'], ['', 'Puhelimesta kuuluu tela. Pitkä veto, lyhyt veto. Menet lavalle minuutin myöhässä, eikä kukaan huomaa.']] },
        { id: 'myohemmin', name: 'Soitan takaisin', short: 'ILLALLA', color: '#ff5fae', body: ['Savu, valot ja täysi piha. Illalla ehtii puhua rauhassa.'],
          set: { flags: { kiertuePuhelu: 'myohemmin' }, rel: { hovi: 1, raami: -1 } }, line: 'Puhelin lakkasi soimasta. Ilta oli mahtava.',
          after: [['', 'Puhelin lakkaa soimasta juuri, kun valot syttyvät. Ilta on mahtava.'], ['', 'Soitat takaisin yhdeltätoista. Raami ei vastaa. Aamulla tulee viesti, jossa on kaksi sanaa: ei mitään.']] },
        { id: 'taisto', name: 'Anna puhelin Taistolle', short: 'TAISTO', color: '#ffb15c', body: ['Taisto kuivaa kätensä housuihin ennen kuin ottaa puhelimen. Se suhtautuu tähän vakavasti.'],
          set: { flags: { kiertuePuhelu: 'taisto' }, rel: { taisto: 1 } }, line: 'Taisto ja Raami puhuivat neljäkymmentä minuuttia.',
          after: [['taisto', 'Taisto puhelimessa. Se on lavalla. En, mä olen kuski. ...No mustana tietenkin.'], ['', 'Kun tulet lavalta, Taisto puhuu vieläkin. Ne ovat päässeet puskureihin asti.'], ['taisto', 'Se sanoi, että nutan seinä buffattiin tänään. Siinä oli sun ensimmäinen. Se pyysi sanomaan sen nätisti. Mä en osaa nätisti.']] },
      ],
    },
    requires: { missions: ['rv-5-3'] },
    reward: { money: 0, rep: 10 },
  },
  {
    id: 'rv-5-5', chapter: 5, route: V, type: 'tilaus', title: 'Tämä pinkki, ei tuo', giver: 'hovi', client: 'hovi', sponsor: 'kide', district: 'tehdas', spot: 'tehdas-kaappi',
    brief: 'Toinen pysäkki, Tehdaskortteli. Rekan viereen maalataan sähkökaappi päivänvalossa, ja Rasmuksella on toive. Se koskee pinkkiä. Niitä on kaksi, ja vain toinen niistä on oikea.',
    intro: [
      ['hovi', 'Ihan pikkujuttu: tämä pinkki, ei tuo. Kuvissa ne näyttää samalta, mutta mä heräsin siihen yöllä.'],
      ['samu', 'Mä myyn viittä eri maitoa. Mä ymmärrän miestä täysin.'],
      ['', 'Pidät purkkeja vierekkäin auringossa. Ne ovat melkein samat. Käännät etiketit esiin, ja yhtäkkiä ne eivät ole ollenkaan samat.'],
    ],
    win: [
      ['hovi', 'Juuri tuo! Kukaan muu ei huomaa sitä, mutta me huomataan.'],
      ['samu', 'Tein kahviin hiutaleen. Siihen tuli vahingossa kuusi sakaraa. Älä kerro Rasmukselle.'],
    ],
    lose: [['hovi', 'Lähellä! Se on vielä se toinen pinkki, henkisesti. Kokeillaan uudestaan, mulla on aikaa ja rusinapullaa.']],
    requires: { missions: ['rv-5-4'] },
    skills: { erikois: 2, pinta: 1 },
    params: {
      wall: 'kaappi', seed: 8505, theme: 'Oma tagisi sähkökaapin oviin. Tämä pinkki, ei tuo.',
      client: { name: 'Kide Colors, kiertue', colors: ['n2', 'g7'], size: 'yksi sähkökaappi', minScore: 6.5,
        wants: [['Pinkki on tasainen kauttaaltaan', 'tekniikka', 6.0], 'Tämä pinkki, ei tuo', 'Purkin voi jättää kaapin päälle'] },
    },
    constraints: { timeMin: 18, maxColors: 5, ilman: PINKS },
    estimateCans: [2, 4],
    reward: { money: 150, rep: 30, rel: { hovi: 1 } }, penalty: { money: 35, rep: 9 },
  },
  {
    id: 'rv-5-6', chapter: 5, route: V, type: 'jam', title: 'Savukoneen nappi', giver: 'aaro', district: 'tehdas', spot: 'tehdas-studio', optional: true,
    brief: 'Savukone on jäänyt päälle, eikä kukaan löydä nappia. Aaro tekee siitä jamin: neljä writeriä, yksi sana ja näkyvyys kaksi metriä. Yhden heistä pitäisi olla Sumu, mutta kukaan ei ole varma, onko se jo paikalla.',
    intro: [
      ['aaro', 'Mä en saa tätä kiinni! Se on kaunis! Mutta mä en saa tätä kiinni!'],
      ['taisto', 'Mä taputan sitten, kun mä näen jotain.'],
      ['', 'Savun seasta kuuluu ravistelua. Se on joko Sumu tai joku, joka kantaa purkillista ruuveja.'],
    ],
    win: [['', 'Kun savu hälvenee, yleisö on siirtynyt kolme metriä lähemmäs. Ne seisovat sun ruudun edessä.'], ['aaro', 'Nappi oli koko ajan mun taskussa.']],
    lose: [['aaro', 'Voitto meni Sumulle, vaikka kukaan ei nähnyt sitä. Vähän epäreilua, mutta aika tyylikästä.'], ['taisto', 'Mä taputin varmaan väärään suuntaan.']],
    requires: { missions: ['rv-5-4'] },
    skills: { fade: 2, outline: 2 },
    params: { wall: 'blocks', writers: ['sumu', 'kuura', 'hiisi'], limitMin: 14, theme: 'SAVU', seed: 8506, place: 2, minScore: 6.8 },
    estimateCans: [2, 4],
    reward: { money: 130, rep: 34, lossRep: 7, rel: { aaro: 1 } }, penalty: { money: 30, rep: 10 },
  },
  {
    id: 'rv-5-7', chapter: 5, route: V, type: 'tilaus', title: 'Vähän pienempi', giver: 'hovi', client: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Kolmas pysäkki, Ratavarsi. Museovaunun kylki, luvat kunnossa ja Leena vieressä vahtimassa ruuveja. Vaunuun tulee sana VALO, ja sun tagille on varattu oma paikka. Se on pienempi kuin viimeksi.',
    intro: [
      ['leena', 'Vaunu neljätoista on seissyt tässä yli kuusikymmentä vuotta. Se on nähnyt pahempaakin. Mutta ruuveihin ette koske.'],
      ['hovi', 'Hei, voisko tagi olla vähän pienempi? Ihan vähän. Muuten ne lukee sun nimen ennen kuin kiertueen.'],
      ['', 'Siinä on järkeä. Se on Rasmuksessa ärsyttävintä. Siinä on aina järkeä.'],
    ],
    win: [
      ['', 'Eturivissä lapsi, ehkä kuusi, lukee vaunun ääneen kirjain kerrallaan. Sitten se jää katsomaan alakulmaa.'],
      ['', '"Miksi sun nimi on noin pieni?" Rasmus avaa suunsa. Ensimmäistä kertaa sieltä ei tule mitään.'],
      ['leena', 'Hyvä kysymys. Museossa tekijän nimi on aina pienellä. Mutta museossa tekijä on yleensä kuollut.'],
    ],
    lose: [['leena', 'Maalia meni ruuviin. Mä putsaan sen hammasharjalla, ja te kokeilette ensi viikolla uudestaan.']],
    requires: { missions: ['rv-5-5'] },
    skills: { kirjain: 2, sommittelu: 2, pinta: 2 },
    params: {
      wall: 'wagon', seed: 8507, word: 'VALO', theme: 'Sana VALO koko vaunun mitalta, ja oma tagisi pienenä oikeaan alakulmaan.',
      client: { name: 'Kiertue ja Rautatiemuseo', colors: ['c102', 'g0'], size: 'museovaunun kylki', minScore: 6.6,
        wants: [['VALO kantaa koko vaunun', 'sommittelu', 6.2], 'Tagi alakulmaan, vähän pienempänä kuin viimeksi', 'Ruuveihin ei kosketa'] },
    },
    constraints: { timeMin: 22, maxColors: 6 },
    estimateCans: [4, 6], consumes: { hanskat: 1 },
    reward: { money: 170, rep: 36, rel: { leena: 1, hovi: 1 }, items: [{ pot: 'c128', ml: 1000, label: 'Litra sinistä kylttimaalia' }] }, penalty: { money: 40, rep: 11 },
  },
  {
    id: 'rv-5-8', chapter: 5, route: V, type: 'tilaus', title: 'Piste perässä', giver: 'jonna', client: 'jonna', district: 'satama', spot: 'satama-halli',
    brief: 'Varastohallin kulmassa on vanha käsin maalattu kyltti, KETJUJA, ja rappaus irtoaa sen alta. Jonna haluaa saman sanan viereen uuteen rappaukseen, siveltimellä ja samalla käsialalla. Piste mukaan.',
    intro: [
      ['jonna', 'Rappari tulee torstaina ja ottaa vanhan alas. Mä en kestä ajatusta, että siinä ei sen jälkeen lue mitään.'],
      ['taisto', 'Hovin Jalmarin kyltti. Se maalasi koko rannan. Yhdellä vedolla ja aina piste perään.'],
      ['', 'Hovin. Taisto sanoo sen niin kuin sanotaan nimi, jonka kaikki joskus tiesivät.'],
      ['', 'Teron oven yllä oli samanlainen piste.', { done: 'rv-4-9' }],
    ],
    win: [
      ['', 'Rasmus seisoo kyltin edessä kädet taskuissa. Se ei siirrä mitään.'],
      ['hovi', 'Isä maalasi tähän kaupunkiin kolmesataa kylttiä. Niitä on jäljellä kolme. Mä olen laskenut.'],
      ['hovi', 'Ei koskaan nimeä, vain piste. Kukaan ei ikinä kysynyt, mikä piste se on. Siksi mä laitan logon, {tag}. Logoa ei kukaan maalaa yli.'],
      ['', 'Sitten se kysyy, saako tästä ottaa kuvan. Purkkia se ei siirrä kuvaan.'],
    ],
    lose: [['jonna', 'Jalmari teki tämän tuolilla seisten ja tupakka suussa. Hengitä ja vedä hitaammin. Torstaihin on aikaa.']],
    requires: { missions: ['rv-5-7'], tools: ['sivellin'] },
    skills: { valine: 1, kirjain: 2 },
    params: {
      wall: 'render', seed: 8508, word: 'KETJUJA', theme: 'KETJUJA siveltimellä: suorat kylttikirjaimet, ja viimeisen kirjaimen perään punainen piste.',
      client: { name: 'Satama, Jonna Lehtiö', colors: ['c128', 'g7', 'c110'], size: 'kolme metriä uutta rappausta', minScore: 6.6,
        wants: [['Kirjaimet lukee laiturilta asti', 'muoto', 6.0], 'Rajat siveltimellä', 'Loppuun punainen piste'] },
    },
    constraints: { timeMin: 22, maxColors: 5, useTools: ['brush'] },
    estimateCans: [2, 4],
    reward: { money: 120, rep: 36, rel: { hovi: 1, jonna: 1 },
      note: { id: 'rv-piste', title: 'Piste perässä', text: 'Jalmari Hovi maalasi Kivisataman kyltit käsin. Kolmesataa kappaletta, ei yhtään nimeä, aina punainen piste. Niitä on jäljellä kolme.', npc: 'hovi' } },
    penalty: { money: 30, rep: 11 },
  },
  {
    id: 'rv-5-v', chapter: 5, route: V, type: 'valinta', title: 'Logon paikka', giver: 'hovi', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Neljäs pysäkki, Torikatu. Huomenna on kiertueen isoin ilta. Rasmuksella on ehdotus, ja ensimmäistä kertaa se ei sano, että se on pikkujuttu.',
    params: {
      goal: 'Päätä, mitä sun piecen keskellä on',
      ask: 'Mitä sun piecen keskellä on?',
      lead: 'Loppukiertue menee sen mukaan, mitä sanot nyt.',
      scene: [
        ['', 'Rekka mahtuu Torikadulle kahden sentin varalla. Taisto hymyilee ensimmäistä kertaa koko kesänä.'],
        ['hovi', 'Mä sanon tämän suoraan, koska mä kunnioitan sua. Mä haluan hiutaleen sun piecen keskelle.'],
        ['hovi', 'Ei alakulmaan. Keskelle. Silloin se ei ole mainos, silloin se on osa työtä. Ja palkkio tuplaantuu.'],
        ['aaro', 'Se on sun piece. Mä en sano mitään. Mä sammutan vaan tuon lampun, se särisee.'],
        ['', 'Ajattelet Jalmarin kylttejä. Kolmesataa, eikä yhtään nimeä.'],
        ['', 'Ja sitten sitä lasta vaunun edessä.'],
      ],
      options: [
        { id: 'kylla', name: 'Hiutale keskelle', short: 'KYLLÄ', color: '#ff5fae', body: ['Hyvä maali, hyvä mies ja tuplasti rahaa. Sun nimi on siinä silti, molemmin puolin.'], perk: 'Kiertueen päälava ja tuplapalkkiot',
          set: { flags: { hoviLogo: 'kylla' }, money: 150, rel: { hovi: 2, raami: -1 } }, line: 'Hiutale tulee piecen keskelle. Palkkio tuplaantui.',
          after: [
            ['hovi', 'Kiitos. Mä en unohda tätä. Mä en unohda mitään, mutta tätä varsinkaan.'],
            ['', 'Lähetät luonnoksen crewin ryhmään. Kaikki näkevät sen. Kukaan ei vastaa.', { crew: true }],
            ['', 'Lähetät luonnoksen Raamille. Raami ei vastaa viesteihin. Ei se ole ennenkään vastannut, mutta nyt sä huomaat sen.', { crew: false }],
          ] },
        { id: 'ei', name: 'Keskellä on mun nimi', short: 'EI', color: '#7fd1ff', body: ['Alakulmaan mahtuu hiutale. Keskelle ei mahdu kukaan muu.'], perk: 'Pikkulava ja vapaat kädet',
          set: { flags: { hoviLogo: 'ei' }, rel: { hovi: -1, raami: 1, aaro: 1 } }, line: 'Keskellä lukee sun nimi. Päälavan saa joku toinen.',
          after: [
            ['hovi', 'Mä ymmärrän. Ihan oikeasti ymmärrän. Isä olisi sanonut samoin, ja sillä ei ollut ikinä rahaa.'],
            ['hovi', 'Päälava on sitten varattu. Mutta ruokakojujen takana on se pikkulava. Siellä on... tunnelmaa.'],
            ['taisto', 'Siellä on lettuja.'],
          ] },
      ],
    },
    requires: { missions: ['rv-5-8'] },
    reward: { money: 0, rep: 15 },
  },
  // ---- yes: the main stage ----
  {
    id: 'rv-5-9', chapter: 5, route: V, show: YES, type: 'festari', title: 'Päälava', giver: 'hovi', sponsor: 'kide', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Kirjaston alikulun suulla on kiertueen päälava: kaksituhatta ihmistä, kolmekymmentä valonheitintä ja sun piece. Keskellä on hiutale. Siinä on seitsemän sakaraa, ja ne lasketaan.',
    intro: [
      ['hovi', 'Kaksituhatta! Ja katso, kaikki pitää puhelinta vaakatasossa. Se on luottamusta.'],
      ['', 'Juliste on painettu uudestaan. Purkki on nyt isompi kuin sä.', { flag: { kuvanPurkki: 'purkki' } }],
      ['', 'Juliste on painettu uudestaan. Sun kädestä näkyy enää peukalo.', { flag: { kuvanPurkki: 'kasi' } }],
      ['', 'Juliste on painettu uudestaan. Sun seinä on nyt purkin takana, vähän epäterävänä.', { flag: { kuvanPurkki: 'seina' } }],
      ['aaro', 'Kide toi uudet valot. Ne on niin hienot, etten mä tiedä, mistä ne sammuu.'],
    ],
    win: [
      ['', 'Kaksituhatta ihmistä huutaa yhteen ääneen. Kestää hetken, ennen kuin kuulet, mitä ne huutavat. Kide. Kide. Kide.'],
      ['hovi', 'Kuuletko? Ne rakastaa sua!'],
      ['taisto', 'Mun ei tarvinnut edes aloittaa.'],
    ],
    lose: [['hovi', 'Ei mitään hätää. Kaksituhatta ihmistä ehtii käydä vessassa. Otetaan toinen kierros.']],
    requires: { missions: ['rv-5-v'] },
    skills: { erikois: 2, sommittelu: 2 },
    params: { wall: 'underpass', seed: 8509, minScore: 6.8, round: 'paalava', writers: ['kuura', 'hiisi', 'virta'], theme: 'Oma piecesi päälavalle ja sen keskelle hiutale, jossa on seitsemän sakaraa.' },
    constraints: { timeMin: 24, minColors: 3, requireColors: ['n2', 'm0'] },
    estimateCans: [5, 8], consumes: { hanskat: 1 },
    reward: { money: 220, rep: 38, rel: { hovi: 1 },
      note: { id: 'rv-huuto', title: 'Mitä ne huusivat', text: 'Kaksituhatta ihmistä huusi yhteen ääneen. Luulin hetken, että ne huusivat mun nimeä.', npc: 'hovi' } },
    penalty: { money: 50, rep: 11 },
  },
  {
    id: 'rv-5-11', chapter: 5, route: V, show: YES, type: 'tilaus', title: 'Sun oma purkki', giver: 'hovi', client: 'hovi', sponsor: 'kide', district: 'keskusta', spot: 'keskusta-kaappi', optional: true,
    brief: 'Kide tekee pinkin, jossa on sun nimi. Etiketti maalataan ensin isona torin sähkökaappiin, että kaikki näkevät sen. Toivelista on vähän pidempi kuin ennen.',
    intro: [
      ['hovi', 'Oma purkki! Oma pinkki! Monellako tässä maassa on oma pinkki? Mä tarkistin. Ei kenelläkään.'],
      ['', 'Mallissa on hiutale, pinkki juova, viivakoodi ja varoitus. Sun nimi löytyy varoituksen alta.'],
      ['hovi', 'Ja koska sä olet meidän, sä saat näitä kolme. Ihan ilmaiseksi.', { sponsor: 'kide' }],
      ['hovi', 'Sun toinen sponsori soitti ja kysyi sua. Mä vastasin sun puolesta, toivottavasti se oli ok.', { sponsor: ['routa', 'hohka', 'kaira'], not: { sponsor: 'kide' } }],
      ['hovi', 'Eikä sulla ole sopimusta kenenkään muun kanssa. Ihan kuin tämä olisi kohtalo.', { sponsor: false }],
    ],
    win: [
      ['', 'Pidät kädessäsi purkkia, jossa on sun nimi. Se on oikeasti hieno tunne. Luet etiketin kolme kertaa. Säilytettävä lasten ulottumattomissa.'],
      ['hovi', 'Neljäkymmentätuhatta purkkia. Isä teki kolmesataa kylttiä. Mieti sitä hetki.'],
    ],
    lose: [['hovi', 'Viivakoodi jäi vinoon. Kassa lukee sen nyt hernekeitoksi. Uudestaan vaan!']],
    requires: { missions: ['rv-5-9'] },
    skills: { erikois: 2, outline: 2 },
    params: {
      wall: 'kaappi', seed: 8511, theme: 'Purkin etiketti jättikokoisena: hiutale, pinkki juova, viivakoodi ja sun nimi.',
      client: { name: 'Kide Colors, nimikkopurkki', colors: ['n2', 'g7', 'm0'], size: 'kaapin ovi, etiketti moninkertaisena', minScore: 6.6,
        wants: ['Hiutale ylös, seitsemän sakaraa', 'Pinkki juova. Tämä pinkki, ei tuo', 'Viivakoodi alas', 'Varoitus, luettavasti', 'Sun nimi varoituksen alle', 'Nimi vähän pienempänä', ['Kaikki suorassa', 'tekniikka', 6.2]] },
    },
    constraints: { timeMin: 20, maxColors: 5, ilman: PINKS },
    estimateCans: [2, 4],
    reward: { money: 200, rep: 32, rel: { hovi: 1 }, items: [{ can: 'n2', line: 'neon', n: 3, label: 'Kolme purkkia sun omaa pinkkiä' }] }, penalty: { money: 50, rep: 10 },
  },
  // ---- no: the small stage ----
  {
    id: 'rv-5-10', chapter: 5, route: V, show: NO, type: 'festari', title: 'Pikkulava', giver: 'taisto', district: 'keskusta', spot: 'keskusta-ruoka',
    brief: 'Ruokakojujen takana on pikkulava: neljä kuormalavaa vierekkäin ja yksi lautaseinä. Yleisö on lettujono, joka tuli tänne syömään. Kukaan ei ole pyytänyt sulta mitään.',
    intro: [
      ['', 'Sähkö tulee lettukojusta. Aina kun joku tilaa kaksi lettua, valot himmenevät.'],
      ['taisto', 'Mä en ole nyt töissä. Mä tulin syömään. Joten mä en taputa.'],
      ['aaro', 'Mun pitäisi olla päälavalla. Siellä on niin monta lamppua, ettei siellä näe mitään.'],
    ],
    win: [
      ['', 'Hiljaista. Lettupannu sihisee. Sitten yksi mummo takarivissä alkaa taputtaa, ja siitä se lähtee.'],
      ['taisto', 'Kuulitko? Kukaan ei aloittanut sitä. Siis joku aloitti, mutta kukaan ei maksanut.'],
      ['aaro', 'Mä olen etsinyt tuota ääntä yhdeksän vuotta. Se oli täällä, lettujen takana.'],
    ],
    lose: [['taisto', 'Jono kääntyi takaisin lettuihin päin. Mäkin käännyin, sori. Mutta ilta on pitkä.']],
    requires: { missions: ['rv-5-v'] },
    skills: { fade: 2, sommittelu: 2 },
    params: { wall: 'wood', seed: 8510, minScore: 6.8, round: 'pikkulava', writers: ['kuura', 'utu', 'sirkka'], theme: 'Oma piecesi. Ei toiveita, ei värilistaa, ei hiutaletta. Se, mitä olet koko kesän halunnut maalata.' },
    constraints: { timeMin: 24, minColors: 3 },
    estimateCans: [4, 7], consumes: { hanskat: 1 },
    reward: { money: 110, rep: 42, rel: { aaro: 1, taisto: 1 },
      note: { id: 'rv-huuto', title: 'Kukaan ei aloittanut', text: 'Neljäkymmentä ihmistä, lettupannu ja mummo takarivissä. Paras ilta koko kiertueella.', npc: 'taisto' } },
    penalty: { money: 25, rep: 12 },
  },
  {
    id: 'rv-5-12', chapter: 5, route: V, show: NO, type: 'tilaus', title: 'Lettukojun luukku', giver: 'samu', client: 'samu', district: 'keskusta', spot: 'keskusta-ruoka', optional: true,
    brief: 'Samu pitää torilla kahvikojua, ja naapurissa paistetaan lettuja. Luukkuun pitäisi saada jotain, mikä näkyy jonon yli. Puolet palkasta on kirjekuoressa, puolet lautasella.',
    intro: [
      ['samu', 'Meillä on tasan yksi toive. Siinä pitää lukea LETTUJA, koska muuten ihmiset jonottaa mun kahvia ja pettyy.'],
      ['samu', 'Muuten tee mitä haluat. Mä olen kahvinpaahtaja, en mä tiedä, mitä mä haluan.'],
      ['', 'Laitat luonnoksen loppuun pisteen. Se tuntuu kuuluvan siihen.'],
    ],
    win: [
      ['samu', 'Tässä kuori. Lettuja tulee lisää, kunnes sä sanot jotain.'],
      ['', 'Rasmus kävelee ohi kahvi kädessä. Se pysähtyy pisteen kohdalla ja lähtee sitten hitaammin kuin tuli.'],
    ],
    lose: [['samu', 'Joku luki siitä juuri LAUTTOJA ja kysyi aikataulua. Kirjaimet vielä vähän selvemmiksi.']],
    requires: { missions: ['rv-5-10'] },
    skills: { kirjain: 2, pinta: 2 },
    params: {
      wall: 'shutter', seed: 8512, word: 'LETTUJA', theme: 'LETTUJA kojun luukkuun, just sen näköisenä kuin haluat, ja punainen piste perään.',
      client: { name: 'Ruokakojujen väki', colors: ['c110'], size: 'luukku kiinni ollessaan', minScore: 6.6,
        wants: [['LETTUJA näkyy jonon päästä', 'muoto', 6.2], 'Punainen piste perään', 'Muuten mitä vaan'] },
    },
    constraints: { timeMin: 20, maxColors: 5 },
    estimateCans: [2, 4],
    reward: { money: 100, rep: 36, rel: { samu: 1, taisto: 1 }, items: [{ label: 'Yksitoista lettua' }] }, penalty: { money: 25, rep: 11 },
  },
  {
    id: 'rv-5-k', chapter: 5, route: V, type: 'festari', title: 'Viimeinen ilta', giver: 'aaro', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Viimeinen pysäkki, Haarala. Sataa vaakasuoraan, ja puolet valoista on pimeänä. Lavan takana on nuorisotalon seinä, se sama, josta sä aloitit. Se on vastabuffattu.',
    intro: [
      ['aaro', 'Puolet valoista sammui. Puolet jäi! Tiedätkö, miten hyvää pimeää siitä saa?'],
      ['raami', 'Tuossa reunassa se oli. Sä kuulit telan.', { flag: { kiertuePuhelu: 'vastasit' } }],
      ['raami', 'Tuossa reunassa oli sun ihan ensimmäinen. Se buffattiin silloin, kun mä soitin. Ei se mitään.', { flag: { kiertuePuhelu: 'myohemmin' } }],
      ['taisto', 'Tässä se oli, se sun ensimmäinen. Mä sanoin sen silloin huonosti. Mä olen harjoitellut.', { flag: { kiertuePuhelu: 'taisto' } }],
      ['@crew', 'Me ei osattu vastata siihen sun viestiin, joten me tultiin. Aika iso hiutale.', { crew: true, flag: { hoviLogo: 'kylla' } }],
      ['@crew', 'Me tultiin. Joku sanoi, että täällä on märkää ja ilmaista.', { crew: true, flag: { hoviLogo: 'ei' } }],
      ['hovi', 'Mä pidän sateenvarjoa. En mun päällä. Seinän.'],
    ],
    win: [
      ['', 'Viisitoista sadetakkia seisoo loppuun asti. Rasmuksen puku on pilalla. Sateenvarjon logo on koko ajan ollut yleisöön päin.'],
      ['taisto', 'Mulle maksetaan ensimmäisestä taputuksesta. Se oli Rasmuksen idea. Tänään mä tein sen ilmaiseksi.'],
      ['raami', 'Hyvä seinä. Mikä se lumihiutale siinä keskellä on? Onko se joku tuttu?', YES],
      ['raami', 'Hyvä seinä. Märkä, mutta sun näköinen.', NO],
      ['aaro', 'Rasmus kysyi multa äsken, kuinka korkea kauppakujan palomuuri on. Miksi se kysyy sellaista?'],
    ],
    lose: [['aaro', 'Sade vei tämän erän. Puolikkaassa valossa kontrastin pitää olla kaksinkertainen. Mä odotan, mulla on kumisaappaat.']],
    requires: { missions: ['rv-5-v'], when: { any: [{ done: 'rv-5-9' }, { done: 'rv-5-10' }] }, why: 'Tee ensin kiertueen iso ilta Torikadulla' },
    skills: { outline: 2, fade: 2, sommittelu: 2 },
    params: { wall: 'buff', seed: 8599, minScore: 6.9, round: 'sade', writers: ['kuura', 'utu', 'sumu'], theme: 'Oma piecesi sateeseen ja puolikkaaseen valoon: iso, selvä ja kontrasti niin kova, että se näkyy hämärässäkin.' },
    constraints: { timeMin: 24, minColors: 3 },
    estimateCans: [4, 7], consumes: { hanskat: 1 },
    reward: { money: 220, rep: 42, rel: { aaro: 1, taisto: 1, raami: 1 }, items: [{ can: 'n1', line: 'neon', n: 1 }, { cap: 'soft', n: 2 }], flags: { kiertueTehty: true },
      note: { id: 'rv-sade', title: 'Viisitoista sadetakkia', text: 'Rasmus piti sateenvarjoa seinän päällä kaksi tuntia. Taistolle maksetaan ensimmäisestä taputuksesta. Molemmat ovat totta.', npc: 'taisto' } },
    penalty: { money: 50, rep: 12 },
  },
].map(withBrief));
