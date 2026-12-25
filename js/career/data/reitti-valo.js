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
