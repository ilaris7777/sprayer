// Rank content: the rank trials (arvokokeet) and the gigs of each rank. The steps, the rights and the rank page are in ../ranks.js.
// A trial appears when the rep is enough for the next rank (missions.js) and the rank rises when it is passed.
// The trial of King is the water tower itself (c6-finale, trial: 6).
//
// Each trial is a small scene with a place, a witness and a twist. A player who has failed twice gets a second way in: another
// wall, more time and a simpler theme (variants with the condition { fails: { 'arvo-2': 2 } }), never a different rank.
// Rank gigs: ar-<rank>-<n>, lane 'arvo', optional, opened by { step: [rank, step] }. One theme per rank:
//   0 Toy: kukaan ei tiedä nimeäsi     1 Aloittelija: joku tervehtii    2 Nouseva: sinut kutsutaan   3 Writer: nimi painaa
//   4 Kokenut: sinulta kysytään        5 Mestari: sinua verrataan       6 King: mitä sillä tekee (five Tuesdays)
// Two threads run through all seven: Sirkka, who copies your tag at Aloittelija and is better than you at one thing at Mestari
// (flag kopioija: 'opetettu' | 'oma' | 'viiva' | 'ohitettu'), and Tero, who believes your name is Toivo (flag toivo, ar-6-4).
import { registerMissions } from '../missions.js';
import { registerCond } from '../cond.js';
import { registerNpc, NPCS } from '../world.js';
import { getCareer } from '../state.js';

// { fails: { missionId: n } }: the mission has been painted and failed at least n times
registerCond('fails', (v, c) => Object.entries(v).every(([id, n]) => (c.ms(id).fails || 0) >= n), () => 'Ei vielä auki');

// people of the rank gigs (all fictional)
[
  { id: 'sirkka', name: 'Sirkka', role: 'Lainaaja', color: '#ff9f6e', writer: 'sirkka', bio: 'Ei nosta purkkia seinästä koko tagin aikana. Lainaa toisten kirjaimia, kunnes löytää omansa.' },
  { id: 'helvi', name: 'Helvi Korpi', role: 'Naapuri', color: '#c8b7e6', bio: 'Asuu nuorisotalon yläkerrassa. Tuntee kaikki pihan kissat nimeltä ja ihmisistä noin puolet.' },
  { id: 'irja', name: 'Irja Palo', role: 'Kioskin pitäjä', color: '#ffc06b', bio: 'Myy kahvia tunnelin suulla. Sanoo huomenta kaikille, jotka ovat hereillä.' },
  { id: 'poro', name: 'Poro', role: 'Kilpailija', color: '#b98a5e', writer: 'poro', bio: 'Vetää saman tagin kolmesti peräkkäin. Puhuu samalla tavalla.' },
  { id: 'hiisi', name: 'Hiisi', role: 'Haastaja', color: '#6f8f5a', writer: 'hiisi', bio: 'Rikkoo kirjaimet siivuiksi ja kasaa ne väärin päin. Ehjä seinä on siitä surullinen näky.' },
  { id: 'virta', name: 'Virta', role: 'Mestari', color: '#5fb7c9', writer: 'virta', bio: 'Maalaa joen rannassa ja kääntää kaiken peilikuvaksi. Ei ole koskaan kiirehtinyt.' },
  { id: 'polkky', name: 'Veli Pölkky', role: 'Kiinteistösijoittaja', color: '#a39a86', bio: 'Omistaa kolme taloa ja yhden idean. Maksaa mieluiten näkyvyydellä.' },
].forEach((n) => { if (!NPCS[n.id]) registerNpc(n); });

const G = { hanskat: 1 };
const free = { money: 0, rep: 0 }; // a trial can always be tried again

// ---------- rank trials ----------
registerMissions([
  {
    id: 'arvo-1', chapter: 1, trial: 1, type: 'jury', title: 'Arvokoe: Aloittelija', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami katsoo yhden tagin ja yhden täytön. Sitten sä et ole enää toy. Nappi istuu ämpärin päällä, koska se on tehnyt saman kokeen jo kahdesti.',
    intro: [
      ['raami', 'Yksi seinä, kaksi väriä. Mä en neuvo, mä vaan katson.'],
      ['', 'Sitten Raami kääntää tuolinsa ympäri ja istuu selkä seinään päin.'],
      ['raami', 'Tai en katsokaan. Mä kuuntelen. Kiireen kuulee ennen kuin sen näkee.'],
      ['nappi', 'Mun kokeessa se nukahti. Mä luulin, että se oli hyvä merkki.'],
    ],
    win: [
      ['raami', 'No niin. Aloittelija. Se on isompi hyppy kuin miltä se kuulostaa.'],
      ['', 'Raami kaivaa taskustaan ryppyisen lapun. Siinä on sun tagi ensimmäiseltä päivältä.'],
      ['raami', 'Mä säästän nämä kaikilta. Katso itse, kumpi käsi on varmempi.'],
    ],
    lose: [['raami', 'Ei vielä. Tuu huomenna.'], ['nappi', 'Tervetuloa kerhoon. Meillä on ämpäri.']],
    params: { wall: 'blocks', seed: 9001, minScore: 4.5, theme: 'Oma tagi ja yksi täytetty kirjain', prove: ['letters'] },
    constraints: { timeMin: 12, minColors: 2 }, estimateCans: [1, 2], reward: { money: 20, rep: 10 }, penalty: free, skills: { purkki: 1, taytto: 1 },
    variants: [{
      when: { fails: { 'arvo-1': 2 } },
      brief: 'Kaksi kertaa ohi. Raami siirtää kokeen nuorisotalon seinälle, jossa on enemmän tilaa, enemmän aikaa ja vähemmän katsojia. Nyt riittää pelkkä tagi, kunhan se on iso.',
      intro: [
        ['raami', 'Kahdesti ohi. Se ei ole vika, se on tieto. Vaihdetaan seinää.'],
        ['sanni', 'Mä suljin portin. Kukaan ei näe. No, mä näen, mutta mä en ymmärrä näistä mitään.'],
        ['raami', 'Iso, hidas ja sun oma. Täytä yksi kirjain, jos aikaa jää.'],
      ],
      win: [['raami', 'Aloittelija. Se tuli takaoven kautta, mutta ovi se on sekin.'], ['sanni', 'Mä näin ton. Mä ymmärsin ton!']],
      lose: [['raami', 'Tuo oli jo melkein. Mä kuulin sen selkä edellä. Vielä yksi ilta.']],
      params: { wall: 'buff', seed: 9011, minScore: 4.3, theme: 'Vain oma tagi, niin isona kuin käsi yltää', prove: [] }, constraints: { timeMin: 18, minColors: 1 },
    }],
  },
  {
    id: 'arvo-2', chapter: 1, trial: 2, type: 'jury', title: 'Arvokoe: Nouseva', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Throw-up, joka toimii kaukaa ja läheltä. On sunnuntai-ilta, ja maanantaina tunneli maalataan harmaaksi. Raami valitsi päivän tahallaan.',
    intro: [
      ['raami', 'Fill, outline ja highlight. Siinä järjestyksessä.'],
      ['mirja', 'Tela tulee aamulla kahdeksalta. Ihan vaan tiedoksi.'],
      ['raami', 'Kuka tahansa jaksaa maalata, jos se jää. Näytä, miten sä maalaat sellaisen, joka ei jää.'],
      ['', 'Utu istuu pyörätelineellä ja syö leipää. Se siirtyy vähän, että näkee paremmin.'],
    ],
    win: [
      ['raami', 'Nouseva. Seinät alkaa puhua susta.'],
      ['mirja', 'Hassu juttu. Telasta on varsi poikki. Korjaus kestää varmaan viikon.'],
      ['utu', 'Se varsi oli ehjä kymmenen minuuttia sitten.'],
    ],
    lose: [['raami', 'Lähellä. Outline ratkaisee.'], ['utu', 'Mä pidin siitä kaukaa. Vielä vähän kauempaa.']],
    params: { wall: 'underpass', seed: 9002, minScore: 5.5, theme: 'Kaksivärinen throw-up ja outline', prove: ['outline'] },
    constraints: { timeMin: 14, minColors: 3 }, estimateCans: [2, 3], reward: { money: 40, rep: 15 }, penalty: free, skills: { outline: 1, viiva: 1 },
    variants: [{
      when: { fails: { 'arvo-2': 2 } },
      brief: 'Tunneli on kaikunut kahdesti samaa. Utu tarjoaa omaa vuoroaan asemanseudun sähkökaapilla: pieni pinta, enemmän aikaa, eikä yhtään maanantaita.',
      intro: [
        ['utu', 'Sä maalaat tunnelissa niin kuin se olisi kilpailu. Tule kaapille.'],
        ['raami', 'Utu antoi vuoronsa. Utu ei anna ikinä mitään. Mä merkitsin sen kalenteriin.'],
        ['utu', 'Kolme kirjainta riittää. Outline viimeisenä ja yhdellä hengityksellä.'],
      ],
      win: [['raami', 'Nouseva. Pienempi seinä, sama käsi.'], ['utu', 'Mä en auttanut. Mä vaan seisoin.']],
      lose: [['utu', 'Huomenna on taas hiljaista. Tule silloin.']],
      params: { wall: 'kaappi', seed: 9012, minScore: 5.3, theme: 'Kaksivärinen throw-up sähkökaappiin', prove: [] }, constraints: { timeMin: 20, minColors: 2 },
    }],
  },
  {
    id: 'arvo-3', chapter: 1, trial: 3, type: 'jury', title: 'Arvokoe: Writer', giver: 'raami', district: 'satama', spot: 'satama-halli',
    brief: 'Kokonainen piece varjoineen. Tästä eteenpäin sua sanotaan writeriksi. Yksi ehto: omaa nimeä ei saa kirjoittaa minnekään, ja Kiisu saapuu vasta, kun maali on kuiva.',
    intro: [
      ['raami', 'Writer on se, jonka kirjaimet tunnistaa ilman nimeä.'],
      ['raami', 'Siksi seinään tulee sana SATAMA. Ei tagia, ei nimikirjaimia, ei pientä kruunua nurkkaan. Mä tiedän ne temput.'],
      ['kiisu', 'Mä odotan nurkan takana! Sit mä tuun ja sanon, kuka sen teki! Jos mä arvaan väärin, sä ostat munkit!'],
    ],
    win: [
      ['', 'Kiisu kävelee nurkan takaa silmät kiinni, avaa ne ja alkaa nauraa.'],
      ['kiisu', 'No {tag}! Kuka muu tekee ässälle tommosen mahan!'],
      ['raami', 'Writer. Mä en sano sitä kevyesti.'],
    ],
    lose: [['kiisu', 'Öö. Utu? Ei. Onks tää Vorna, mut kiireessä?'], ['raami', 'Kirjaimet on vielä lainassa jostain muualta.']],
    params: { wall: 'render', seed: 9003, minScore: 6, theme: 'Piece sanasta SATAMA: fill, outline ja 3D-varjo. Omaa tagia ei saa näkyä.', prove: ['outline', 'd3'] },
    constraints: { timeMin: 18, minColors: 4 }, estimateCans: [3, 5], reward: { money: 70, rep: 20 }, penalty: free, skills: { kirjain: 1, d3: 1 },
    variants: [{
      when: { fails: { 'arvo-3': 2 } },
      brief: 'Kiisu on saanut jo kahdet munkit ja huonon omantunnon. Se ehdottaa helpompaa: yksi ainoa kirjain, mutta koko kontin korkuisena.',
      intro: [
        ['kiisu', 'Mä en jaksa enää yhtään munkkia! Raami, anna sen tehdä yks kirjain!'],
        ['raami', 'Yksi kirjain. Koko kontti. Yhteen kirjaimeen ei voi piiloutua.'],
        ['kiisu', 'Ota se kirjain, josta sä tykkäät eniten! Mä tunnistan sen kyllä!'],
      ],
      win: [['kiisu', 'Toi on sun! Toi on ihan sun! Mä näen sen tosta kulmasta!'], ['raami', 'Writer. Yksi kirjain riitti. Osalla ei riitä koko aakkosto.']],
      lose: [['raami', 'Kirjain oli iso. Sä et ollut vielä siinä sisällä.'], ['kiisu', 'Mä arvasin väärin tahallani, mulla on nälkä. No en! Mut melkein!']],
      params: { wall: 'container', seed: 9013, minScore: 5.8, theme: 'Yksi oman tagisi kirjain, valtavana: fill, outline ja varjo', prove: [] }, constraints: { timeMin: 24, minColors: 3 },
    }],
  },
  {
    id: 'arvo-4', chapter: 1, trial: 4, type: 'jury', title: 'Arvokoe: Kokenut', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Häivytys, kolmiulotteisuus ja hallittu paletti samassa työssä. Käytävällä on kolme tuolia. Kahdessa istuu tuttu, kolmannessa joku harmaassa takissa.',
    intro: [
      ['raami', 'Kokenut tietää, mitä jättää pois.'],
      ['aho', 'Käytävä on teidän neljään asti. Sitten sinne tulee joogaa.'],
      ['raami', 'Kolmas tuoli on vieraalle. Älä kysy nimeä. Se ei pidä siitä, että sille maalataan.'],
      ['', 'Harmaatakkinen nostaa kahvikuppia. Sen kynsien alla on vanhaa kultamaalia.'],
    ],
    win: [
      ['raami', 'Kokenut. Nyt mä voin lopettaa neuvomisen. En mä lopeta.'],
      ['', 'Kolmas tuoli on jo tyhjä. Istuimella on kahvikuppi, ja kupin alla lappu: vielä vähän tärinää, ei paljon.'],
    ],
    lose: [['raami', 'Liikaa kaikkea. Valitse.'], ['aho', 'Kolmas tuoli lähti kesken. Ei se huono merkki ollut, sillä oli bussi.']],
    params: { wall: 'blocks', seed: 9004, minScore: 6.5, theme: 'Piece, jossa on häivytys ja 3D', prove: ['fade', 'd3'] },
    constraints: { timeMin: 22, minColors: 4, maxColors: 7 }, estimateCans: [4, 6], reward: { money: 110, rep: 25 }, penalty: free, skills: { fade: 2, d3: 2 },
    variants: [{
      when: { fails: { 'arvo-4': 2 } },
      brief: 'Kahdesti liikaa kaikkea. Raami auttaa omalla tavallaan: se ottaa purkkeja pois. Neljä väriä saa jäädä, ja aikaa on enemmän kuin tarpeeksi.',
      intro: [
        ['raami', 'Nyt mä autan. Mä otan sulta purkit pois.'],
        ['', 'Raami jättää pöydälle neljä ja istuu muiden päälle.'],
        ['raami', 'Jos se ei toimi neljällä, se ei toimi kymmenellä. Kymmenellä sitä ei vaan huomaa.'],
      ],
      win: [['raami', 'Kokenut. Katso, miten paljon siinä on, kun siinä ei ole mitään.'], ['aho', 'Joogaohjaaja kysyi, voiko tuon jättää. Sanoin, että kysykää tekijältä.']],
      lose: [['raami', 'Parempi. Mulla on vaan jo takapuoli kipeä näistä purkeista. Vielä kerran.']],
      params: { wall: 'render', seed: 9014, minScore: 6.3, theme: 'Kolme tai neljä väriä, yksi häivytys ja yksi varjo', prove: [] }, constraints: { timeMin: 30, minColors: 3, maxColors: 4 },
    }],
  },
  {
    id: 'arvo-5', chapter: 1, trial: 5, type: 'jury', title: 'Arvokoe: Mestari', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Koko seinä haltuun. Tausta, kirjaimet ja valo yhdessä. Tällä kertaa Raamilla on oma reppu mukana, ja se on pakattu täyteen.',
    intro: [
      ['raami', 'Mestari ei maalaa kirjaimia. Mestari maalaa seinän.'],
      ['', 'Raami avaa reppunsa. Siellä on kuusi purkkia, joiden etiketit on kuluneet pois vuosia sitten.'],
      ['raami', 'Mä en ole ikinä tehnyt tätä koetta. Silloin kun mä olin sun kohdalla, ei ollut ketään, joka olisi pitänyt sen.'],
      ['raami', 'Joten mä arvostelen sut ja sä arvostelet mut. Mä otan tuon nurkan. Älä katso ennen kuin se on kuiva.'],
    ],
    win: [
      ['raami', 'Mestari. Mulla ei ole enää mitään opetettavaa. Paitsi kahvinkeitto.'],
      ['', 'Sitten se jää seisomaan nurkkansa viereen. Kolme kirjainta ja yksi pitkä häivytys. Se odottaa.'],
      ['', 'Sanot sille saman sanan, jonka se juuri sanoi sulle. Raami niistää nenänsä ja syyttää maalisumua.'],
    ],
    lose: [['raami', 'Hyvä piece. Mutta seinä jäi sen ympärille yksin.'], ['raami', 'Mä hylkäsin itsenikin. Uusitaan molemmat.']],
    params: { wall: 'underpass', seed: 9005, minScore: 7, theme: 'Koko seinän kokonaisuus taustoineen', prove: ['layers', 'outline'] },
    constraints: { timeMin: 26, minColors: 5 }, estimateCans: [5, 8], reward: { money: 160, rep: 30 }, penalty: free, skills: { sommittelu: 2, erikois: 1 },
    variants: [{
      when: { fails: { 'arvo-5': 2 } },
      brief: 'Kolmas ilta alikulussa. Raamilla on termari, taittotuoli ja yksi neuvo: tee tausta ensin, reunasta reunaan. Kirjaimet saa tulla valmiiseen kotiin.',
      intro: [
        ['raami', 'Mä toin taittotuolin. Meillä on koko ilta, eikä kumpaakaan odoteta missään.'],
        ['raami', 'Koko seinä ensin. Jokainen reuna. Vasta sitten yksi sana.'],
        ['raami', 'Ja mun nurkasta tuli viimeksi parempi kuin sun. Mä vaan sanon.'],
      ],
      win: [['raami', 'Mestari. Meitä on nyt kaksi.'], ['', 'Termarissa on vielä yksi kupillinen. Raami kaataa sen sulle eikä itselleen. Se on uutta.']],
      lose: [['raami', 'Reunat on jo parempia kuin viimeksi. Termarissa on vielä.']],
      params: { wall: 'blocks', seed: 9015, minScore: 6.8, theme: 'Yksi sana ja tausta, joka koskee seinän jokaista reunaa', prove: [] }, constraints: { timeMin: 34, minColors: 4 },
    }],
  },
]);

// ---------- 0 Toy: kukaan ei tiedä nimeäsi. The lost-and-found wall behind the youth house ----------
registerMissions([
  {
    id: 'ar-0-1', chapter: 1, lane: 'arvo', optional: true, type: 'jury', title: 'Löytöseinä', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nuorisotalon takana on laatikko löytötavaraa ja sen vieressä tyhjä pätkä luvallista seinää. Kukaan ei hae mitään, koska kukaan ei löydä laatikkoa.',
    intro: [
      ['sanni', 'Laatikossa on neljätoista hanskaa, kaikki vasemman käden. Maalaa seinään LÖYTYI, niin joku ehkä tulee hakemaan.'],
      ['sanni', 'Mikä sun nimi olikaan? No, mä kirjoitan tähän jotain.'],
      ['', 'Vuorolistassa lukee: kello kuusitoista, joku uusi.'],
    ],
    win: [
      ['sanni', 'Nyt sen näkee pihan toiselta puolelta. Yksi pipo on jo haettu.'],
      ['sanni', 'Laatikon pohjalla oli kaksi purkkia, joita kukaan ei ole kysynyt. Ota lainaan, joku uusi.'],
    ],
    lose: [['sanni', 'Mä luen siitä LÖYLY. Olisihan se kiva, mutta ei meillä ole saunaa.']],
    requires: { missions: ['c1-05'], when: { step: [0, 1] } }, skills: { viiva: 1 },
    params: { wall: 'buff', seed: 9101, minScore: 4, theme: 'Sana LÖYTYI isosti ja selvästi. Sen pitää näkyä kadulle.' },
    constraints: { timeMin: 12, maxColors: 2 }, estimateCans: [1, 2],
    reward: { money: 14, rep: 7, items: [{ can: 'c106' }, { can: 'c130' }], rel: { sanni: 1 } }, penalty: { money: 3, rep: 2 },
  },
  {
    id: 'ar-0-2', chapter: 1, lane: 'arvo', optional: true, type: 'tilaus', title: 'Toivo tulee kuudelta', giver: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Pyöräpajan takaovessa on pahvikyltti, josta on pudonnut kirjain. Tero haluaa oveen sanan AUKI. Maalaat lainapurkeilla: oranssia ja turkoosia löytölaatikosta.',
    intro: [
      ['tero', 'Sä oot varmaan se Toivo. Sanni soitti, että tulee joku toi, toi... Toivo. Huono linja.'],
      ['', 'Sanni oli sanonut toy. Tero kirjoittaa kalenteriin: Toivo, kello kuusi.'],
      ['tero', 'Kyltissä lukee AUK. Ihmiset luulee, että täällä myydään äänitehosteita.'],
    ],
    win: [['tero', 'Kiitos, Toivo. Hyvää jälkeä, Toivo.'], ['', 'Yrität korjata nimen. Tero on jo polkupyörän alla.']],
    lose: [['tero', 'Kuule, Toivo. Nyt siinä lukee, että ehkä.']],
    requires: { missions: ['ar-0-1'], when: { step: [0, 1] } }, skills: { taytto: 1 },
    params: { wall: 'shutter', seed: 9102, minScore: 4.3, theme: 'Sana AUKI oranssilla ja turkoosilla', client: { name: 'Haaralan Pyöräpaja, takaovi', wants: ['Oranssi ja turkoosi, koska muuta ei ole', 'Neljä kirjainta, kaikki tallella', 'Tasainen täyttö rullaoven raitojen yli'] } },
    constraints: { timeMin: 12, requireColors: ['c106', 'c130'] }, estimateCans: [1, 2],
    reward: { money: 18, rep: 8, rel: { tero: 1 } }, penalty: { money: 5, rep: 3 },
  },
  {
    id: 'ar-0-3', chapter: 1, lane: 'arvo', optional: true, type: 'tilaus', title: 'Kadonnut Mirri', giver: 'helvi', district: 'haarala', spot: 'haarala-paja',
    brief: 'Helvin kissa on ollut poissa kolme päivää. Paperinen ilmoitus ei kestänyt sadetta, joten Raami antoi pajan seinästä palan isommalle.',
    intro: [
      ['helvi', 'Musta, valkoinen tassu. Tottelee nimeä Mirri. No, ei tottele, mutta kääntyy.'],
      ['raami', 'Viisi kirjainta ja kaksi ärrää vierekkäin. Tee niistä sisarukset. Ei kaksosia.'],
      ['helvi', 'Kuka sinä muuten olet? Et ole täältä.'],
    ],
    win: [
      ['helvi', 'Voi. Tuon näkee Mirrikin.'],
      ['', 'Kun pakkaat purkkeja, repun pohjalla nukkuu musta kissa. Se on ollut siellä ainakin tunnin.'],
      ['helvi', 'Hän taisi etsiä sinua.'],
    ],
    lose: [['helvi', 'Siinä lukee Mirkku. Mirkku on minun siskoni, ja hän on kotona.']],
    requires: { missions: ['c1-07'], when: { step: [0, 2] } }, skills: { viiva: 1, taytto: 1 },
    params: { wall: 'blocks', seed: 9103, minScore: 4.4, criteria: { muoto: 4 }, theme: 'Sana MIRRI. Kaksi ärrää samassa rytmissä.' },
    constraints: { timeMin: 13, minColors: 2 }, estimateCans: [1, 2],
    reward: { money: 16, rep: 9, items: [{ can: 'g0' }] }, penalty: { money: 4, rep: 3 },
  },
  {
    id: 'ar-0-4', chapter: 1, lane: 'arvo', optional: true, type: 'jury', title: 'Kenen tämä on', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Löytöseinään on ilmestynyt lappu: löytynyt yksi tagi, omistaja ilmoittautukoon. Kuvassa on sun oma tagi, se ihan ensimmäinen. Todista, että se on sun.',
    intro: [
      ['sanni', 'Tätä on kysytty koko viikko. Kukaan ei tiedä, kenen tämä on.'],
      ['nappi', 'Mä sanoin, että mun. Sanni pyysi tekemään sen uudestaan. En mä sit enää sanonut.'],
      ['sanni', 'Se on sen, joka osaa tehdä sen toisen kerran.'],
    ],
    win: [
      ['sanni', 'Sama käsi. {tag}. Nyt mä kirjoitan sen oikein.'],
      ['', 'Vuorolistassa lukee: kello kuusitoista, joku uusi. Sanni vetää viivan yli ja kirjoittaa viereen {tag}.'],
    ],
    lose: [['sanni', 'Melkein. Mutta melkein on jonkun toisen nimi.']],
    requires: { missions: ['ar-0-1', 'c1-07'], when: { step: [0, 3] } }, skills: { viiva: 1 },
    params: { wall: 'buff', seed: 9104, minScore: 4.6, criteria: { flow: 4 }, theme: 'Oma tagi uudestaan: sama liike, varmempi käsi' },
    constraints: { timeMin: 12, maxColors: 3 }, estimateCans: [1, 2],
    reward: { money: 20, rep: 10, items: [{ cap: 'skinny' }], rel: { sanni: 1 } }, penalty: { money: 5, rep: 3 },
  },
]);

// ---------- 1 Aloittelija: joku tervehtii. Irja's kiosk at the mouth of the tunnel, and the first copycat ----------
registerMissions([
  {
    id: 'ar-1-1', chapter: 2, lane: 'arvo', optional: true, type: 'tilaus', title: 'Moi', giver: 'irja', district: 'ratavarsi', spot: 'rata-kaappi',
    brief: 'Tunnelin suulla on kioski ja kioskin vieressä luvallinen sähkökaappi. Irja on ensimmäinen, joka muistaa sut eilisestä. Kaappiin pitäisi saada tervehdys.',
    intro: [
      ['irja', 'Huomenta! Sinähän se maalasit eilenkin. Maalareille kahvi on kaksikymmentä senttiä halvempi, älä kerro muille.'],
      ['irja', 'Kaapissa voisi lukea MOI. Puolet ohikulkijoista ei sano mitään. Sanoisi edes kaappi.'],
      ['', 'Se tervehti sua. Purkki kädessä, eikä se siltikään vaihtanut kadun puolta.'],
    ],
    win: [['irja', 'Kolme ihmistä sanoi sille moi takaisin. Yksi tarjosi sille karkin.'], ['irja', 'Huomenna taas, {tag}.']],
    lose: [['irja', 'Siinä lukee MOT. Niin kuin jotain olisi todistettu.']],
    requires: { missions: ['c2-01'], when: { step: [1, 1] } }, skills: { outline: 1 },
    params: { wall: 'kaappi', seed: 9111, minScore: 4.8, theme: 'Sana MOI throw-up-kirjaimin, puhdas outline', client: { name: 'Kioski Palo', wants: ['Sana MOI, iloinen eikä huutava', 'Ei valumia, kaappi on pyörätien vieressä', 'Lukko ja tarrat jäävät näkyviin'] } },
    constraints: { timeMin: 12, minColors: 2, maxColors: 3 }, estimateCans: [1, 2],
    reward: { money: 24, rep: 11, rel: { irja: 1 } }, penalty: { money: 6, rep: 3 },
  },
  {
    id: 'ar-1-2', chapter: 2, lane: 'arvo', optional: true, type: 'jury', title: 'Melkein sun nimi', giver: 'utu', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Työmaa-aidassa on sun tagi, etkä sä ole maalannut sitä. Yksi kirjain on väärin päin, mutta idea on sun. Maalaa viereen oikea.',
    intro: [
      ['utu', 'Sä olet käynyt aidalla.'],
      ['', 'Et ole. Silti aidassa lukee melkein {tag}, ja joku on tehnyt sen yhdellä vedolla, nostamatta purkkia kertaakaan.'],
      ['utu', 'Joko joku ihailee sua, tai sitten se ei keksinyt muuta sanaa.'],
      ['raami', 'Kopioon ei vastata huutamalla. Siihen vastataan vieressä.'],
    ],
    win: [
      ['utu', 'Nyt ne on vierekkäin. Toinen on lainassa, sen näkee.'],
      ['', 'Aidan takana rapisee. Oranssi huppu katoaa kulman taakse, ja maahan jää purkki: turkoosi, melkein tyhjä.'],
    ],
    lose: [['utu', 'Hankala tilanne. Kopio on parempi.']],
    requires: { missions: ['c2-02'], when: { step: [1, 1] } }, skills: { outline: 1, kirjain: 1 },
    params: { wall: 'wood', seed: 9112, minScore: 5, criteria: { omap: 4.5 }, theme: 'Oma tagi ja siinä yksi asia, jota ei voi kopioida' },
    constraints: { timeMin: 14, minColors: 2 }, estimateCans: [2, 3], consumes: G,
    reward: { money: 28, rep: 13 }, penalty: { money: 7, rep: 4 },
  },
  {
    id: 'ar-1-3', chapter: 2, lane: 'arvo', optional: true, type: 'valinta', title: 'Oranssi huppu', giver: 'sirkka', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Kopioija istuu aidan alla ja pesee käsiään hiekalla. Se on nähnyt sut jo kaukaa, eikä juokse karkuun.',
    params: {
      goal: 'Päätä, mitä sanot sille, joka lainasi sun nimen',
      ask: 'Mitä sanot kopioijalle?',
      lead: 'Se katsoo sun kenkiä. Niissä on samat maalit kuin sen hupussa.',
      scene: [
        ['sirkka', 'Okei joo. Se olin minä. Mä olen Sirkka. Mä en varastanut sitä, mä lainasin.'],
        ['sirkka', 'Ne löytölaatikon purkit oli mun. Sä teit niillä seinän, ja siitä tuli parempi kuin mun mistään.', { done: 'ar-0-1' }],
        ['sirkka', 'Mä näin sun seinän ja mä ajattelin, että ai noin se menee.', { notDone: 'ar-0-1' }],
        ['sirkka', 'Mulla ei ole omaa vielä. Mä kokeilen muiden, jos vaikka löytäisin.'],
        ['', 'Kirjaimet aidassa on sun. Mutta viiva ei ole. Se kulkee alusta loppuun kuin lanka, eikä katkea missään.'],
      ],
      options: [
        { id: 'opeta', name: 'Näytä, miten se tehdään', short: 'NÄYTÄ', color: '#9be564', body: ['Istutte aidan alle ja käytte sun tagin läpi kirjain kerrallaan.', 'Sirkka oppii sun tavan. Ehkä vähän liiankin hyvin.'],
          set: { flags: { kopioija: 'opetettu' }, rel: { sirkka: 2 }, lean: { muraali: 1 } }, line: 'Näytit Sirkalle, miten sun tagi syntyy.',
          after: [['sirkka', 'Ai siitä se kaari tulee! Mä vedin sen väärin päin. Mä vedin kaiken väärin päin!'], ['raami', 'Sä annoit sille reseptin. Nyt siellä on kaksi, jotka osaa tehdä sut.']] },
        { id: 'oma', name: 'Kysy, mikä sen oma nimi olisi', short: 'OMA', color: '#e2d09e', body: ['Et suutu. Kysyt, mitä aidassa lukisi, jos kukaan ei katsoisi.', 'Siihen vastaaminen voi kestää.'],
          set: { flags: { kopioija: 'oma' }, rel: { sirkka: 1, raami: 1 }, lean: { puhdas: 1 } }, line: 'Kysyit Sirkalta, mitä se maalaisi, jos kukaan ei katsoisi.',
          after: [['sirkka', 'Jos kukaan ei katsoisi? Mä en ole koskaan maalannut niin.'], ['raami', 'Hyvä kysymys. Mä olen esittänyt sen itselleni kolmekymmentä vuotta.']] },
        { id: 'viiva', name: 'Kehu viivaa, älä kirjaimia', short: 'VIIVA', color: '#7fd1ff', body: ['Kirjaimet on lainassa, mutta se katkeamaton veto on hänen omansa.', 'Sanot sen ääneen. Joku voisi sanoa sen sullekin.'],
          set: { flags: { kopioija: 'viiva' }, rel: { sirkka: 2 }, lean: { crew: 1 } }, line: 'Kerroit Sirkalle, että viiva on jo sen oma.',
          after: [['sirkka', 'Mikä viiva? Toi? Mä en vaan osaa nostaa kättä.'], ['', 'Se katsoo kättään niin kuin se olisi uusi.']] },
        { id: 'ohi', name: 'Kävele ohi', short: 'OHI', color: '#8d8f93', body: ['Et sano mitään. Sulla on omakin seinä kesken.', 'Sirkka jää aidan alle, eikä tiedä, oliko se lupa vai kielto.'],
          set: { flags: { kopioija: 'ohitettu' }, rel: { sirkka: -1 }, lean: { valo: 1 } }, line: 'Kävelit Sirkan ohi.',
          after: [['sirkka', 'Ai. Okei.'], ['', 'Huppu nousee takaisin päähän. Aitaan jää kaksi nimeä, sun ja melkein sun.']] },
      ],
    },
    requires: { missions: ['ar-1-2'] }, reward: { money: 0, rep: 12 },
  },
  {
    id: 'ar-1-4', chapter: 2, lane: 'arvo', optional: true, type: 'battle', title: 'Moi, moi, moi', giver: 'poro', district: 'ratavarsi', spot: 'rata-ratapiha',
    brief: 'Poro tervehtii aina kolmesti ja maalaa tagin aina kolmena kaikuna. Se haluaa kokeilla sua vastaan, ihan ystävällisesti. Ystävällisesti. Ystävällisesti.',
    intro: [
      ['poro', 'Moi. Moi. Moi.'],
      ['poro', 'Mä oon kuullut susta. Kuullut susta. Susta.'],
      ['raami', 'Kaiku on hyvä temppu, kun alkuperäinen on hyvä. Tee yksi kunnolla, niin sä voitat kolme.'],
    ],
    win: [['poro', 'Sä voitit. Voitit.'], ['', 'Kolmatta ei tule. Se on Porolta iso kunnianosoitus.']],
    lose: [['poro', 'Hyvä erä. Hyvä erä. Mun erä.']],
    requires: { missions: ['c2-04'], when: { step: [1, 2] } }, skills: { viiva: 2 },
    params: { rival: 'poro', limitMin: 8, mustWin: true, wall: 'ratapiha', seed: 9114 }, estimateCans: [1, 2],
    reward: { money: 32, rep: 15, items: [{ cap: 'soft' }], rel: { poro: 1 }, lossRep: 3 }, penalty: { money: 8, rep: 5 },
  },
  {
    id: 'ar-1-5', chapter: 2, lane: 'arvo', optional: true, type: 'tilaus', title: 'Aino täyttää seitsemän', giver: 'kannas', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Työnjohtaja Kannas haluaa aitaan tyttärentyttärensä nimen syntymäpäiväksi. Hän pyytää sitä selin, koska on kuulemma pölyä silmässä.',
    intro: [
      ['kannas', 'Se kulkee tästä kouluun. AINO, isolla. Keltaista ja pinkkiä, ne on kuulemma oikeat värit.'],
      ['kannas', 'Mä en osaa pyytää tätä nätimmin. Mä tilaan yleensä betonia.'],
      ['raami', 'Kun maalaat jonkun toisen nimeä, pidä omasi pienenä.'],
    ],
    win: [['kannas', 'Se seisoi tuossa kymmenen minuuttia ja myöhästyi koulusta. Mä kirjoitin lapun.'], ['kannas', 'Betonipölyä. Sitä on joka paikassa.']],
    lose: [['kannas', 'Se luki siitä ANNO. Se oli kohtelias, mutta kyllä mä näin.']],
    requires: { missions: ['c2-02'], when: { step: [1, 3] } }, skills: { taytto: 2, outline: 1 },
    params: { wall: 'wood', seed: 9115, minScore: 5.3, criteria: { muoto: 4.8 }, theme: 'Nimi AINO iloisin kirjaimin. Oma tagi saa olla korkeintaan peukalon kokoinen.', client: { name: 'Pertti Kannas, yksityisasia', wants: ['Keltainen ja pinkki', 'Neljä kirjainta, jotka seitsenvuotias tunnistaa', 'Valmis ennen kahdeksaa'] } },
    constraints: { timeMin: 15, minColors: 3, requireColors: ['c102', 'c114'] }, estimateCans: [2, 3], consumes: G,
    reward: { money: 42, rep: 17, rel: { kannas: 1 } }, penalty: { money: 10, rep: 5 },
  },
]);

// ---------- 2 Nouseva: sinut kutsutaan. Trades, a jam where names come out of a beanie, an apprentice for a day ----------
registerMissions([
  {
    id: 'ar-2-1', chapter: 3, lane: 'arvo', optional: true, type: 'jury', title: 'Vaihtarit', giver: 'utu', district: 'satama', spot: 'satama-kontti',
    brief: 'Utu kutsuu vaihtareihin: sinä maalaat sen nimen, se maalaa sun. Kaksi samaa kirjainta ja yksi niiden väliin. Helppoa, kunnes sen tekee.',
    intro: [
      ['utu', 'Sä maalaat mun nimen. Mä maalaan sun.'],
      ['raami', 'Se on kutsu, ei kilpailu. Toisen kirjaimista oppii sen, mitä omistaan ei enää näe.'],
      ['utu', 'Älä tee siitä parempaa kuin multa. Vitsi. Vähän vitsi.'],
    ],
    win: [
      ['utu', 'Se on mun nimi, mutta se kävelee niin kuin sä.'],
      ['', 'Viereisessä kontissa lukee {tag}. Kulmat on pehmeämmät kuin sulla on ikinä ollut. Se näyttää hyvältä.'],
    ],
    lose: [['utu', 'Mä osaan lukea sen. Mä en vaan tunne sitä.']],
    requires: { missions: ['c3-01'], when: { step: [2, 1] } }, skills: { kirjain: 1, outline: 2 },
    params: { wall: 'container', seed: 9121, minScore: 5.6, criteria: { muoto: 5.2 }, theme: 'Sana UTU omalla tyylilläsi: kaksi U-kirjainta, jotka eivät ole samat' },
    constraints: { timeMin: 16, minColors: 3 }, estimateCans: [2, 4], consumes: G,
    reward: { money: 50, rep: 20, rel: { utu: 1 } }, penalty: { money: 12, rep: 6 },
  },
  {
    id: 'ar-2-2', chapter: 3, lane: 'arvo', optional: true, type: 'exam', title: 'Oppilas päiväksi', giver: 'sirkka', district: 'satama', spot: 'satama-halli',
    brief: 'Jonna kutsui sut satamaan ohjaamaan yhtä tulokasta yhden päivän ajan. Tulokas on Sirkka. Näytä sille, miten viiva terävöityy, kun purkkia kallistaa.',
    intro: [
      ['sirkka', 'Mä toin eväät ja kolme vihkoa, ja mä en puhu ollenkaan. Paitsi nyt.'],
      ['sirkka', 'Sun tagin mä osaan jo unissani. Opeta jotain, mitä mä en osaa varastaa.', { flag: { kopioija: 'opetettu' } }],
      ['sirkka', 'Mä mietin sitä sun kysymystä. Mulla on yksitoista nimeä, ja ne on kaikki huonoja.', { flag: { kopioija: 'oma' } }],
      ['sirkka', 'Mä oon vetänyt sitä viivaa joka päivä. Mulla on ranne ihan hellänä!', { flag: { kopioija: 'viiva' } }],
      ['sirkka', 'Sä et varmaan muista mua. Se on ihan ok. Mä muistan sut.', { flag: { kopioija: 'ohitettu' } }],
      ['raami', 'Näytä ensin. Selitä vasta, kun kysytään. Ja osta sille lounas.'],
    ],
    win: [
      ['sirkka', 'Ai kallistamalla! Mä luulin, että mulla on rikkinäinen purkki! Kaksi vuotta!'],
      ['', 'Illalla vihossa on neljätoista sivua ja yksi rasvatahra. Viimeisellä sivulla lukee ensimmäisen kerran SIRK.'],
    ],
    lose: [['sirkka', 'Mä en ihan nähnyt, mikä siinä muuttui. Johtuuks se musta?'], ['raami', 'Ei johdu susta, Sirkka.']],
    requires: { missions: ['ar-1-3'], when: { step: [2, 1] } }, skills: { purkki: 2 },
    params: { lesson: 'p1-kallistus', minScore: 74 },
    reward: { money: 25, rep: 16, rel: { sirkka: 1 } }, penalty: free,
  },
  {
    id: 'ar-2-3', chapter: 3, lane: 'arvo', optional: true, type: 'jam', title: 'Nimet pipossa', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Vaihtojamissa kukaan ei maalaa omaa nimeään. Kaikki tekevät saman sanan, ja valmis ruutu kuuluu sille, jonka nimen vedit piposta.',
    intro: [
      ['jonna', 'Yksi: sana on KAVERI. Kaksi: vedät piposta nimen ja ruutusi on sen. Kolme: kahvimukit palautetaan.'],
      ['kiisu', 'Mä vedin itseni! Saanko mä pitää tän?'],
      ['jonna', 'Et.'],
      ['', 'Sun lapussa lukee Kuura. Se seisoo kauimpana ja katsoo kenkiään.'],
    ],
    win: [
      ['', 'Kuura seisoo sun ruudun edessä pitkään. Sitten se ottaa hanskan pois ja kättelee.'],
      ['jonna', 'Kukaan ei ole ennen saanut Kuuraa ottamaan hanskaa pois. Merkitsen sut ensi vuoden listaan.'],
    ],
    lose: [['kiisu', 'Kuura sanoi, että se on tosi kiva! Se sanoo noin aina, kun se ei keksi mitään!'], ['jonna', 'Mukit silti takaisin.']],
    requires: { missions: ['ar-2-1'], when: { step: [2, 2] } }, skills: { kirjain: 1, taytto: 2 },
    params: { wall: 'container', seed: 9123, writers: ['utu', 'kiisu', 'kuura'], limitMin: 12, theme: 'KAVERI', place: 2, minScore: 5.8 }, estimateCans: [2, 4], consumes: G,
    reward: { money: 62, rep: 23, items: [{ cap: 'pinkfat' }] }, penalty: { money: 15, rep: 7 },
  },
  {
    id: 'ar-2-4', chapter: 3, lane: 'arvo', optional: true, type: 'tilaus', title: 'Arvoisa Toivo', giver: 'tero', district: 'satama', spot: 'satama-halli',
    brief: 'Satamakonttorista tuli virallinen kutsu: arvoisa Toivo, tulkaa maalaamaan ruokalan pääty. Suosittelijaksi on merkitty Haaralan pyöräpaja.',
    intro: [
      ['tero', 'Mä suosittelin sua! Sanoin, että Toivo on varma mies. Eikö ollut hyvin sanottu?'],
      ['', 'Kirjeessä on leima ja kaksi allekirjoitusta. Ruokalan seinään toivotaan sanaa SOPPA.'],
      ['raami', 'Kutsu on kutsu. Mene sinne. Nimen ne ehtii korjata sitten, kun ne on nähneet seinän.'],
    ],
    win: [
      ['', 'Ruokalan jono kääntyy ikkunaan päin. Joku taputtaa kauhalla.'],
      ['tero', 'Ne soitti! Toivo on kuulemma nyt siellä nimi. Mähän sanoin.'],
    ],
    lose: [['', 'Kokki katsoo seinää ja sitten kattilaa. Näyttävät samalta, se sanoo. Se ei ole kehu.']],
    requires: { missions: ['ar-0-2', 'c3-04'], when: { step: [2, 3] } }, skills: { d3: 1, taytto: 2 },
    params: { wall: 'render', seed: 9124, minScore: 5.8, criteria: { vari: 5.4 }, theme: 'Sana SOPPA, hernekeiton vihreä ja sinapin keltainen', client: { name: 'Satamakonttorin ruokala', wants: ['Hernekeiton vihreä ja sinapin keltainen', 'Sana SOPPA näkyy laiturille asti', 'Näyttää kuumalta, vaikka tuulee'] } },
    constraints: { timeMin: 17, minColors: 4, requireColors: ['c138', 'c103'] }, estimateCans: [3, 4], consumes: G,
    reward: { money: 74, rep: 25, rel: { tero: 1 } }, penalty: { money: 18, rep: 7 },
  },
]);

// ---------- 3 Writer: nimi painaa. Someone paints with your hand, a wall that must be kept by painting better ----------
registerMissions([
  {
    id: 'ar-3-1', chapter: 4, lane: 'arvo', optional: true, type: 'jury', title: 'Joku muu, sama käsi', giver: 'myrsky', district: 'tehdas', spot: 'tehdas-ratapiha',
    brief: 'Pistoraiteella on seinä, josta kolme ihmistä on kiittänyt sua. Sä et ole käynyt siellä. Kirjaimet on sun, varjot on sun, jopa se yksi virhe on sun.',
    intro: [
      ['myrsky', 'Nuori ystäväni! Upea työ raiteella! Kuin ukkosrintama sinun omasta kädestäsi!'],
      ['', 'Kiität, koska et keksi muuta. Sitten menet katsomaan.'],
      ['sirkka', 'Se olin minä. Sä opetit mut vähän liian hyvin. Mä halusin nähdä, huomaako kukaan.', { flag: { kopioija: 'opetettu' } }],
      ['sirkka', 'Se en ollut minä! Mä teen nykyään omia. Se oli Poro. Se teki sen kolmesti.', { any: [{ flag: { kopioija: 'oma' } }, { flag: { kopioija: 'viiva' } }] }],
      ['sirkka', 'Se olin minä. Sä et silloin sanonut mitään, joten mä ajattelin, että se oli lupa.', { flag: { kopioija: 'ohitettu' } }],
      ['raami', 'Tyyliä ei voi lukita. Voi vaan mennä edelle.'],
    ],
    win: [
      ['myrsky', 'Aa! Tämä on eri sää! Tätä ei kukaan ennusta!'],
      ['', 'Joku pyyhkii vanhan kiitoksensa ja sanoo sen uudestaan. Tällä kertaa oikeasta seinästä.'],
    ],
    lose: [['myrsky', 'Hieno! Aivan kuin se toinen!'], ['raami', 'Se ei ollut kehu, vaikka se luulee niin.']],
    requires: { missions: ['c4-05'], when: { step: [3, 1] } }, skills: { kirjain: 2, d3: 2 },
    params: { wall: 'ratapiha', seed: 9131, minScore: 6.2, criteria: { omap: 5.8 }, theme: 'Piece, jota kukaan ei luule kenenkään muun tekemäksi' },
    constraints: { timeMin: 20, minColors: 4 }, estimateCans: [3, 5], consumes: G,
    reward: { money: 105, rep: 28, rel: { myrsky: 1 } }, penalty: { money: 26, rep: 8 },
  },
  {
    id: 'ar-3-2', chapter: 4, lane: 'arvo', optional: true, type: 'battle', title: 'Paras jää', giver: 'aho', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Kutomon pihassa on seinä, jonka sääntö on kirjoitettu oveen: paras jää. Sun työ on ollut siinä kaksi viikkoa, ja Hiisi on pyytänyt haastevuoron.',
    intro: [
      ['aho', 'Haastaja maalaa, puolustaja maalaa, piha äänestää. Kukaan ei koske toisen työhön ennen kuin on hävinnyt sille.'],
      ['hiisi', 'Sinun seinäsi on ehjä. Se on sen vika.'],
      ['raami', 'Seinää ei puolusteta seisomalla edessä. Sitä puolustetaan maalaamalla paremmin.'],
    ],
    win: [
      ['hiisi', 'Hyvä. Se meni rikki oikeasta kohdasta.'],
      ['aho', 'Sinun työsi jää. Kahden viikon päästä tulee taas joku. Näin tässä on aina ollut, siksi tämä on hyvä seinä.'],
    ],
    lose: [['hiisi', 'Älä sure. Minä pidän tätä seinää hetken. Tule hakemaan se pois.']],
    requires: { missions: ['c4-06'], when: { step: [3, 1] } }, skills: { kirjain: 2 },
    params: { rival: 'hiisi', limitMin: 13, mustWin: true, wall: 'brick', seed: 9132 }, estimateCans: [3, 4], consumes: G,
    reward: { money: 120, rep: 32, rel: { hiisi: 1 }, lossRep: 5 }, penalty: { money: 30, rep: 9 },
  },
  {
    id: 'ar-3-3', chapter: 4, lane: 'arvo', optional: true, type: 'valinta', title: 'Kuvateksti', giver: 'mirja', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Sun seinä on paikallislehden sivulla yhdeksän. Kuva on hyvä. Kuvatekstissä on väärä nimi.',
    params: {
      goal: 'Päätä, mitä teet väärälle nimelle',
      ask: 'Kenen nimi lehteen jää?',
      lead: 'Kuvan alla lukee: taiteilija Toivo, Haarala.',
      scene: [
        ['', 'Lehti on auki pöydällä. Sivu yhdeksän, puolikas sivu. Näytät siinä pidemmältä kuin oikeasti.'],
        ['mirja', 'Toimittaja tarkisti nimen soittamalla pyöräpajalle. Se oli hyvä ajatus ja väärä numero.'],
        ['tero', 'Mä leikkasin sen jo talteen! Se on nyt pajan seinällä, kompressorin vieressä!'],
        ['raami', 'Oman nimensä painon huomaa vasta, kun siinä lukee jonkun muun.'],
      ],
      options: [
        { id: 'oikaisu', name: 'Pyydä oikaisu', short: 'OIKEIN', color: '#9be564', body: ['Huomisen lehteen tulee pieni oikaisu ja sun oikea nimi.', 'Jonkun pitää kertoa Terolle.'],
          set: { flags: { toivo: 'oikaistu' }, rel: { mirja: 1 }, lean: { muraali: 1 } }, line: 'Lehti oikaisi nimen: {tag}.',
          after: [['mirja', 'Hoidettu. Huomenna sivulla kolmetoista lukee {tag}. Vieressä on risteilytarjous.'], ['tero', 'Ai sä et ole Toivo? Kauanko tämä on jatkunut?']] },
        { id: 'pida', name: 'Anna Toivon pitää kuva', short: 'TOIVO', color: '#ffc06b', body: ['Seinä on silti sun. Tero on niin ylpeä, että siihen on vaikea koskea.'],
          set: { flags: { toivo: 'pidetty' }, rel: { tero: 1, raami: 1 }, lean: { puhdas: 1 } }, line: 'Kuvatekstiin jäi Toivo.',
          after: [['tero', 'Mä kehystin sen. Toivo Haaralasta, sivu yhdeksän.'], ['raami', 'Seinä tietää, kuka sen teki. Ja mä tiedän. Siinä on jo kaksi.']] },
        { id: 'molemmat', name: 'Kirjoita seuraavaan molemmat', short: 'KAKSI', color: '#ff5fae', body: ['Seuraavan seinän nurkkaan tulee kaksi nimeä. Ihmiset saa päättää itse.'],
          set: { flags: { toivo: 'molemmat' }, rel: { kiisu: 1 }, lean: { crew: 1 } }, line: 'Lupasit kirjoittaa seuraavaan molemmat nimet.',
          after: [['kiisu', 'Kuka on Toivo? Onks se uus? Onks se sun crewissä? Onks se söpö?'], ['raami', 'Tämä menee nyt pitkälle.']] },
      ],
    },
    requires: { missions: ['ar-0-2'], when: { step: [3, 2] } }, reward: { money: 0, rep: 18 },
  },
  {
    id: 'ar-3-4', chapter: 4, lane: 'arvo', optional: true, type: 'luonnos', title: 'Nimikkopurkki', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Purkkipiste nimeää yhden sävyn sun mukaan. Sävy on päätetty valmiiksi. Se on beige. Etiketin saat piirtää itse blackbookiin.',
    intro: [
      ['', 'Purkkipisteen myyjä nostaa tiskille purkin. Kanteen on kirjoitettu tussilla: sävy {tag}.'],
      ['raami', 'Beige.'],
      ['', 'Se ei ole beige, myyjä sanoo. Se on lämmin hiekka.'],
      ['raami', 'Se on beige.'],
    ],
    win: [['', 'Etiketti menee painoon. Ensimmäisen purkin ostaa eläkeläinen, joka maalaa sillä terassin.'], ['raami', 'Sulla on nyt terassi Haaralassa. Kaikilla ei ole.']],
    lose: [['', 'Myyjä kääntää luonnosta ympäri ja takaisin. Kumpikaan suunta ei auta.']],
    requires: { tools: ['blackbook'], when: { step: [3, 2] } }, skills: { kirjain: 2 },
    params: { pages: 1, minScore: 6, style: 'piece' },
    reward: { money: 60, rep: 20, items: [{ can: 'c145', n: 3, label: '3 × sävy sinun nimelläsi (se on beige)' }] }, penalty: { money: 10, rep: 5 },
  },
  {
    id: 'ar-3-5', chapter: 4, lane: 'arvo', optional: true, type: 'tilaus', title: 'Pieni nimi, iso seinä', giver: 'samu', district: 'tehdas', spot: 'tehdas-panimo',
    brief: 'Samu haluaa Paahteen takapihalle sun nimen, koska naapurikahvilallakin on yhden writerin nimi. Mutta pienesti. Kaikki muu saa olla kahvia.',
    intro: [
      ['samu', 'Naapurilla on nimi, joka peittää koko seinän. Ihmiset lukee sen ja lähtee. Mun seinän eteen pitää jäädä istumaan.'],
      ['raami', 'Kun nimi painaa, sitä ei tarvitse kirjoittaa isolla.'],
      ['samu', 'Mä keitän sulle, mitä haluat. Raamille mä keitän sitä mustaa öljyä, mistä se tykkää.'],
    ],
    win: [['samu', 'Joku istui tuossa tunnin ja löysi nimen vasta lähtiessä. Tilasi toisen kupin.'], ['raami', 'Se kuppi oli sun ansiota. Pyydä siitä prosentit.']],
    lose: [['samu', 'Tästä mä näen nimen. Kahvia mä en näe.'], ['raami', 'Tausta ensin, nimi viimeisenä. Kuin allekirjoitus, ei kuin sopimus.']],
    requires: { missions: ['c4-01'], when: { step: [3, 3] } }, skills: { fade: 1, sommittelu: 1 },
    params: { wall: 'render', seed: 9135, minScore: 6.3, criteria: { sommittelu: 5.8 }, theme: 'Koko seinän tausta kahvin sävyissä ja pieni tagi yhteen nurkkaan', client: { name: 'Kahvila Paahde', wants: ['Kahvin sävyt vaaleasta tummaan', 'Tausta ulottuu reunoihin asti', 'Tagi korkeintaan kämmenen kokoinen'] } },
    constraints: { timeMin: 21, minColors: 4, requireColors: ['c147', 'c145'] }, estimateCans: [4, 6], consumes: G,
    reward: { money: 135, rep: 30, rel: { samu: 1 } }, penalty: { money: 34, rep: 9 },
  },
]);

// ---------- 4 Kokenut: sinulta kysytään. Judging others, saving a wall, a client who pays with visibility, a day as Raami ----------
registerMissions([
  {
    id: 'ar-4-1', chapter: 5, lane: 'arvo', optional: true, type: 'valinta', title: 'Kolmannella tuolilla', giver: 'jonna', district: 'keskusta', spot: 'keskusta-kontit',
    brief: 'Jonnan tulokaspäivässä on kolme ruutua ja kolme tuomaria. Kolmas tuomari lähti bussiin, ja tuoli on nyt sun.',
    params: {
      goal: 'Istu tuomariksi ja päätä, kuka voittaa',
      ask: 'Kenelle annat voiton?',
      lead: 'Kolme tulokasta seisoo ruutujensa vieressä. Kukaan niistä ei hengitä.',
      scene: [
        ['jonna', 'Muut kaksi on eri mieltä, kuten aina. Sun pitää ratkaista. Kahvi on tuossa, päätös viidessä minuutissa.'],
        ['', 'Ensimmäinen ruutu on virheetön. Se on myös suoraan kirjasta, sivulta neljäkymmentäkaksi.'],
        ['', 'Toinen on valunut joka suuntaan, mutta siitä ei saa silmiä irti.'],
        ['', 'Kolmas on yksi ainoa viiva, joka alkaa hyvin ja loppuu kesken. Sen vieressä seisoo oranssi huppu.'],
        ['sirkka', 'Mä en tunne sua. Siis mä en saa tuntea. Moi.', { rel: { sirkka: 1 } }],
        ['sirkka', '...', { relBelow: { sirkka: 1 } }],
      ],
      options: [
        { id: 'kirja', name: 'Virheetön', short: 'SIISTI', color: '#9be564', body: ['Se osasi kaiken, mitä pyydettiin. Kukaan ei voi valittaa.'],
          set: { flags: { tuomari: 'kirja' }, rel: { jonna: 1 } }, line: 'Annoit voiton siistille työlle.',
          after: [['', 'Voittaja itkee ilosta ja pyytää sitten kuitin.'], ['jonna', 'Selkeä päätös. Mä pidän selkeistä päätöksistä.']] },
        { id: 'valuma', name: 'Se, joka valui', short: 'ROHKEA', color: '#ff8a1e', body: ['Tekniikan voi opettaa. Tuota ei.'],
          set: { flags: { tuomari: 'valuma' }, rel: { raami: 1 } }, line: 'Annoit voiton rohkealle työlle.',
          after: [['', 'Voittaja katsoo taakseen, koska luulee, että joku muu voitti.'], ['raami', 'Kerran joku teki noin mullekin. Mä olen vieläkin sille velkaa.']] },
        { id: 'viiva', name: 'Kesken jäänyt viiva', short: 'VIIVA', color: '#ffd1e8', body: ['Se on Sirkan. Sä tiedät, miten pitkä matka siihen viivaan on ollut.', 'Muut eivät tiedä, että sä tiedät.'],
          set: { flags: { tuomari: 'viiva' }, rel: { sirkka: 2, jonna: -1 } }, line: 'Annoit voiton Sirkan viivalle.',
          after: [['sirkka', 'Mitä? Siis mitä? Mä jätin sen kesken, koska mua alkoi jännittää!'], ['jonna', 'Mä kuulin just, että te tunnette. Olisin halunnut kuulla sen ennen.']] },
        { id: 'jaavi', name: 'Sano, että tunnet kolmannen', short: 'SANO', color: '#7fd1ff', body: ['Yksi ruuduista on tutun tekemä, joten sä et voi päättää.', 'Tuoli jää tyhjäksi ja Jonna joutuu heittämään kolikkoa.'],
          set: { flags: { tuomari: 'jaavi' }, rel: { jonna: 1, sirkka: 1 } }, line: 'Kerroit tuntevasi yhden tekijöistä ja nousit tuolilta.',
          after: [['jonna', 'Kiitos, että sanoit ennen eikä jälkeen. Se on harvinaisempaa kuin hyvä outline.'], ['sirkka', 'Mä hävisin kolikolle. Mut sä sanoit ääneen, että sä tunnet mut.']] },
      ],
    },
    requires: { missions: ['ar-1-3', 'c5-04'], when: { step: [4, 1] } }, reward: { money: 40, rep: 18 },
  },
  {
    id: 'ar-4-2', chapter: 5, lane: 'arvo', optional: true, type: 'tilaus', title: 'Eetun ruskea', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Kahdeksas luokka maalasi alikulun iltapäivässä, eikä kukaan ole tyytyväinen. Avajaiset on illalla. Värit on jo ostettu: pinkki, lime ja ruskea. Paljon ruskeaa.',
    intro: [
      ['mirja', 'Oppilaat pyysivät apua itse. Se on tärkeää. Muuten me ei koskettaisi siihen.'],
      ['', 'Kaksikymmentäkolme kahdeksasluokkalaista katsoo sua. Yksi sanoo, että ruskea oli Eetun idea. Eetu katsoo kattoa.'],
      ['raami', 'Ruma väri on väri, jolla ei ole vielä kaveria. Etsi se sille.'],
    ],
    win: [
      ['', 'Kahdeksas luokka on hiljaa neljä sekuntia. Se on luokan ennätys.'],
      ['mirja', 'Rehtori kysyi, kenen idea ruskea oli. Eetu nosti käden.'],
    ],
    lose: [['', 'Eetu katsoo seinää pitkään. Nyt siinä on enemmän ruskeaa, se sanoo.'], ['raami', 'Yksi väri johtaa ja muut seuraa. Nyt ne kaikki puhuu yhtä aikaa.']],
    requires: { missions: ['c5-03'], when: { step: [4, 1] } }, skills: { sommittelu: 2, taytto: 2 },
    params: { wall: 'underpass', seed: 9142, minScore: 6.6, criteria: { vari: 6.2 }, theme: 'Kokonaisuus väreistä, joita kukaan ei valitsisi yhdessä', client: { name: 'Torikadun koulu, luokka 8B', wants: ['Pinkki, lime ja ruskea, koska ne on ostettu', 'Näyttää siltä, että näin oli tarkoitus', 'Kukaan ei saa arvata, mikä meni pieleen'] } },
    constraints: { timeMin: 23, minColors: 4, requireColors: ['c114', 'c142', 'c146'] }, estimateCans: [4, 6], consumes: G,
    reward: { money: 150, rep: 35, rel: { mirja: 1 } }, penalty: { money: 38, rep: 10 },
  },
  {
    id: 'ar-4-3', chapter: 5, lane: 'arvo', optional: true, type: 'valinta', title: 'Näkyvyyspalkka', giver: 'polkky', district: 'keskusta', spot: 'keskusta-tori',
    brief: 'Kiinteistösijoittaja Pölkky on kuullut sun nimen kahdelta eri ihmiseltä. Hänellä on pääty, visio ja erittäin pieni budjetti.',
    params: {
      goal: 'Vastaa tarjoukseen, jossa palkka on näkyvyyttä',
      ask: 'Mitä vastaat Pölkylle?',
      lead: 'Hän on jo kaivanut puhelimen esiin ja kuvaa tyhjää seinää.',
      scene: [
        ['polkky', 'Mulla on sulle semmoinen visio, että molemmat voittaa. Sä saat seinän, mä saan maalauksen.'],
        ['polkky', 'Rahaahan tässä ei varsinaisesti ole. Mutta näkyvyyttä! Tästä kävelee päivässä tuhat silmäparia ohi.'],
        ['raami', 'Kysy siltä, ottaako maalikauppa silmäpareja.'],
      ],
      options: [
        { id: 'lasku', name: 'Kirjoita tarjous', short: 'LASKU', color: '#9be564', body: ['Yksi sivu, yksi hinta, kolme riviä siitä, mitä se sisältää.', 'Pölkky ei ole ennen nähnyt tarjousta, jossa on numeroita.'],
          set: { flags: { polkky: 'lasku' }, lean: { muraali: 1 } }, line: 'Lähetit Pölkylle kirjallisen tarjouksen.',
          after: [['polkky', 'Jaa että ihan euroissa. No. Onhan se selkeä.'], ['raami', 'Kehystä se. Osa meistä tekee ensimmäisen laskunsa viisikymppisenä.']] },
        { id: 'nakyvyys', name: 'Ota näkyvyys', short: 'NÄKYY', color: '#ff8a1e', body: ['Et saa rahaa etkä maaleja. Pääty on silti hyvällä paikalla.', 'Mainetta tästä tulee. Vuokraa sillä ei makseta.'],
          set: { flags: { polkky: 'nakyvyys' }, lean: { valo: 1 }, rel: { raami: -1 } }, line: 'Suostuit maalaamaan näkyvyydellä.',
          after: [['polkky', 'Hieno asenne! Tätä tarvitaan nuorissa!'], ['raami', 'Mä en sano mitään. Mä laitan sulle eväät mukaan, kun kerran palkkaa ei tule.']] },
        { id: 'ei', name: 'Sano ei', short: 'EI', color: '#8d8f93', body: ['Ei on kokonainen lause.', 'Pääty jää odottamaan. Niin kuin yleensä käy, kun halvin mahdollinen voittaa.'],
          set: { flags: { polkky: 'ei' }, lean: { puhdas: 1 }, rel: { raami: 1 } }, line: 'Kieltäydyit.',
          after: [['polkky', 'No, onhan näitä tekijöitä. Mä tunnen yhden, jolla on projektori.'], ['raami', 'Se oli paras seinäsi tällä viikolla. Eikä kulunut purkkiakaan.']] },
      ],
    },
    requires: { when: { step: [4, 2] } }, reward: { money: 0, rep: 15 },
  },
  {
    id: 'ar-4-4', chapter: 5, lane: 'arvo', optional: true, type: 'tilaus', title: 'Pölkyn pääty', giver: 'polkky', district: 'keskusta', spot: 'keskusta-palomuuri',
    brief: 'Tarjous on hyväksytty. Nyt Pölkyllä on toiveita. Ne on tulleet kolmessa viestissä, ja jokainen kumoaa edellisen.',
    intro: [
      ['polkky', 'Enemmän sinistä. Mutta vähemmän väriä. Ja voiko siitä tehdä semmoisen, että se on vähän niin kuin meri, mutta kiinteistö?'],
      ['raami', 'Kuuntele, mitä se pelkää. Se pelkää, että siitä tulee iso ja ruma. Tee iso ja hyvä.'],
      ['', 'Puhelin värisee. Neljäs viesti. Siinä on pelkkä peukku ylös ja peukku alas.'],
    ],
    win: [['polkky', 'Tätä mä just hain. Mä sanoin tämän alusta asti.'], ['raami', 'Lasku lähti samalla sekunnilla. Mä opin sen Ruusulta.']],
    lose: [['polkky', 'Joo. Se on hyvä. Mutta se ei ole meri. Eikä kiinteistö.'], ['raami', 'Valitse yksi sen viesteistä ja tee se kunnolla. Muut se unohtaa.']],
    variants: [
      { when: { picked: { 'ar-4-3': 'nakyvyys' } }, brief: 'Maalaat Pölkyn päädyn näkyvyydellä. Palkkaa ei tule, mutta toiveita tulee kyllä. Niitä on jo kolme, ja jokainen kumoaa edellisen.',
        win: [['polkky', 'Upea! Mä laitan tästä kuvan. Mä en tosin muista, mikä sun nimi oli.'], ['raami', 'Tuhat silmäparia. Osta niillä purkki.'], ['', 'Viikon päästä joku soittaa ja kysyy, kuka teki sen päädyn. Joskus se menee niinkin.']] },
      { when: { picked: { 'ar-4-3': 'ei' } }, brief: 'Kaksi viikkoa myöhemmin Pölkky soittaa uudestaan. Halvempi tekijä kävi, ja sade kävi perässä. Nyt budjetti on yhtäkkiä löytynyt.',
        intro: [
          ['polkky', 'Se edellinen, no. Se valui pois tiistaina. Mulla olisi nyt semmoinen visio, että mä maksan.'],
          ['raami', 'Kuuletko? Se ei sanonut kertaakaan näkyvyys.'],
          ['polkky', 'Merta, mutta kiinteistö. Ja sinistä. Mä luotan suhun, kun sä sanoit ei.'],
        ] },
    ],
    requires: { missions: ['ar-4-3'], when: { step: [4, 2] } }, skills: { sommittelu: 2, fade: 2 },
    params: { wall: 'brick', seed: 9144, minScore: 6.7, criteria: { sommittelu: 6.2 }, theme: 'Meri, joka on myös kiinteistö: sininen häivytys ja yksi selvä muoto', client: { name: 'Pölkky Kiinteistöt', wants: ['Enemmän sinistä', 'Vähemmän väriä', 'Meri, mutta kiinteistö'] } },
    constraints: { timeMin: 24, minColors: 3, maxColors: 5, requireColors: ['c126', 'c128'] }, estimateCans: [4, 6], consumes: G,
    get reward() { return getCareer()?.d.picks['ar-4-3'] === 'nakyvyys' ? { money: 0, rep: 48 } : { money: 210, rep: 34 }; }, // paid in visibility, as agreed
    penalty: { money: 50, rep: 10 },
  },
  {
    id: 'ar-4-5', chapter: 5, lane: 'arvo', optional: true, type: 'exam', title: 'Raami on kipeä', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raamilla on kolmekymmentäyhdeksän kuumetta, ja pajalla istuu kuusi tulokasta. Avain on kukkaruukun alla. Tänään ne kysyy kaiken sulta.',
    intro: [
      ['raami', 'Avain on ruukun alla. Ruukussa ei ole kukkaa, siitä sen tunnistaa.'],
      ['raami', 'Kahvia kahdeksan mitallista. Älä säästä. Ne luulee tulevansa sinne maalaamaan, mutta ne tulee sen takia, että joku keittää.'],
      ['', 'Kuusi tulokasta istuu rivissä. Jokaisella on vihko auki ja kynä valmiina. Ne odottaa, että sä sanot jotain.'],
    ],
    win: [
      ['', 'Kukaan ei lähtenyt kotiin. Yksi pyysi lisää kahvia ja katui heti.'],
      ['raami', 'Mä kuulin jo. Sanni soitti. Pidä avainta vielä yön yli.'],
    ],
    lose: [['', 'Tulokkaat katsoo toisiaan. Raami tekee tuon eri tavalla, yksi sanoo varovasti.'], ['raami', 'Mä kuulin. Yritä huomenna. Mulla on vielä kuumetta. Vähän.']],
    requires: { missions: ['c4-04'], when: { step: [4, 3] } }, skills: { d3: 2 },
    params: { lesson: 'p3-3d-valo', minScore: 78 },
    reward: { money: 60, rep: 26, rel: { raami: 1 } }, penalty: free,
  },
]);

// ---------- 5 Mestari: sinua verrataan. To two masters, to a student, to the paper's other half, and to yourself ----------
registerMissions([
  {
    id: 'ar-5-1', chapter: 6, lane: 'arvo', optional: true, type: 'jury', title: 'Kahden mestarin väli', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Mäen tukimuurissa on kolme ruutua. Vasen on Tähkän, oikea Myrskyn. Keskimmäinen on ollut tyhjä yhdeksän vuotta, koska kukaan ei ole halunnut siihen väliin.',
    intro: [
      ['kerttu', 'Lupa on ollut koko ajan. Ottaja puuttui. Mä pesin sen joka kevät, ihan toiveikkaana.'],
      ['myrsky', 'Se on myrskyn silmä! Siellä on tyyntä! Ja hirveää!'],
      ['tahka', 'Mä en katso, mitä sä maalaat. Mä katson, mitä se tekee mun seinälle.'],
    ],
    win: [
      ['tahka', 'Mun piti oikaista yksi reuna. En ole koskenut siihen yhdeksään vuoteen.'],
      ['kerttu', 'Mä vaihdan kyltin. Siinä on lukenut kaksi mestaria ja paikka.'],
    ],
    lose: [['kerttu', 'Hyvähän tuo on. Mutta silmä hyppää yli, vasemmalta oikealle, niin kuin lätäkön yli.'], ['tahka', 'Väli on vaikein ruutu. Siksi se on tyhjä.']],
    requires: { missions: ['c6-05'], when: { step: [5, 1] } }, skills: { sommittelu: 2, d3: 3 },
    params: { wall: 'blocks', seed: 9151, minScore: 7.2, criteria: { tekniikka: 6.8, sommittelu: 6.5 }, theme: 'Piece, joka kestää mestarin kummallakin puolellaan' },
    constraints: { timeMin: 27, minColors: 5 }, estimateCans: [5, 8], consumes: G,
    reward: { money: 220, rep: 42, rel: { tahka: 1, kerttu: 1 } }, penalty: { money: 55, rep: 12 },
  },
  {
    id: 'ar-5-2', chapter: 6, lane: 'arvo', optional: true, type: 'exam', title: 'Parempi kuin sä', giver: 'sirkka', district: 'haarala', spot: 'haarala-paja',
    brief: 'Kaikki sanovat, että Sirkka on sun oppilas. Yhdessä asiassa se on ohittanut sut jo kauan sitten, ja nyt se haluaa opettaa sen sulle.',
    intro: [
      ['sirkka', 'Okei. Yksi veto, koko nimi. Purkki ei nouse. Sä nostat sitä aina toisen kirjaimen jälkeen, tiesitkö?'],
      ['', 'Et tiennyt.'],
      ['sirkka', 'Mä olen tehnyt sun tagin varmaan tuhat kertaa. Mä tiedän siitä juttuja.', { any: [{ flag: { kopioija: 'opetettu' } }, { flag: { kopioija: 'ohitettu' } }] }],
      ['sirkka', 'Sä sanoit kerran, että viiva on mun. Mä laitoin sen vihkoon. Nyt mä lainaan sen sulle.', { flag: { kopioija: 'viiva' } }],
      ['sirkka', 'Mä löysin sen nimen, muuten. Se oli koko ajan Sirkka. Hölmöä.', { flag: { kopioija: 'oma' } }],
      ['raami', 'Istu alas, mestari. Nyt sä kuuntelet.'],
    ],
    win: [
      ['sirkka', 'Toi oli hyvä! Ei niin hyvä kuin mun. Mut hyvä!'],
      ['raami', 'Tuota hetkeä varten mä pidän koulua. Oppilas sanoo noin, eikä edes huomaa sanoneensa mitään.'],
      ['sirkka', 'Ja se kerta, kun sä nousit siitä tuolista. Mä hävisin kolikolle ja olin iloinen. Outoa.', { flag: { tuomari: 'jaavi' } }],
      ['sirkka', 'Ja se voitto silloin. Mä tiesin, että sä tunsit mut. Mä olen maalannut sen viivan loppuun joka viikko sen jälkeen.', { flag: { tuomari: 'viiva' } }],
      ['sirkka', 'Ja silloin sä annoit voiton jollekin muulle. Oikein teit. Mun viiva oli kesken.', { any: [{ flag: { tuomari: 'kirja' } }, { flag: { tuomari: 'valuma' } }] }],
    ],
    lose: [['sirkka', 'Sä nostit sen taas. Ei se mitään. Mullakin meni kaksi vuotta.'], ['raami', 'Kerrankin joku muu kuin minä sanoo sen.']],
    requires: { missions: ['ar-2-2'], when: { step: [5, 1] } }, skills: { viiva: 3 },
    params: { lesson: 'p2-oneliner', minScore: 82 },
    reward: { money: 40, rep: 30, rel: { sirkka: 2 }, flags: { sirkkaOpetti: true }, items: [{ cap: 'calli' }] }, penalty: free,
  },
  {
    id: 'ar-5-3', chapter: 6, lane: 'arvo', optional: true, type: 'battle', title: 'Peilikuva', giver: 'virta', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Virta maalaa joen rannassa ja kääntää kaiken ylösalaisin. Lehdessä kirjoitettiin, että se on sun peilikuva. Kumpikaan teistä ei pitänyt siitä.',
    intro: [
      ['virta', 'Minusta sanotaan, että olen hitaampi sinä.'],
      ['virta', 'Sinusta sanotaan, että olet kiireisempi minä. Katsotaan, kumpi on vesi ja kumpi ranta.'],
      ['raami', 'Vertaaminen on toisten työ. Sun työ on tämä seinä.'],
    ],
    win: [['virta', 'Sinä olit tänään ranta. Minä virtasin ohi.'], ['', 'Se kumartaa seinälle, ei sulle. Raamin mielestä se on kohteliaampaa.']],
    lose: [['virta', 'Vesi voitti. Se ei tarkoita, että ranta olisi huono.']],
    requires: { missions: ['c6-02'], when: { step: [5, 2] } }, skills: { sommittelu: 2, fade: 3 },
    params: { rival: 'virta', limitMin: 15, mustWin: true, wall: 'ratapiha', seed: 9153 }, estimateCans: [4, 6], consumes: G,
    reward: { money: 230, rep: 44, rel: { virta: 1 }, lossRep: 8 }, penalty: { money: 58, rep: 13 },
  },
  {
    id: 'ar-5-4', chapter: 6, lane: 'arvo', optional: true, type: 'jam', title: 'Kumpi on parempi', giver: 'jonna', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Paikallislehti haluaa selvittää, kuka kaupungin mestareista on paras. Jonna suostui järjestämään jamin yhdellä ehdolla: kaikki maalaavat sanan KUMPI.',
    intro: [
      ['jonna', 'Yleisö täyttää lomakkeen. Mä painoin niitä neljäkymmentä. Yhdessä on kahviläiskä, se on lehden kappale.'],
      ['virta', 'Kysymys on väärin asetettu. Siksi se on hyvä sana.'],
      ['', 'Rautio mittaa ruutuaan silmällä. Sumu repii pahvia. Kukaan ei katso ketään, ja kaikki huomaavat sen.'],
    ],
    win: [
      ['jonna', 'Lomakkeita palautui kolmekymmentäyhdeksän. Kolmessakymmenessä lukee, että molemmat.'],
      ['', 'Yhdessä lukee sun nimi. Käsiala on Raamin.'],
    ],
    lose: [['jonna', 'Lehti kirjoitti, että ilta oli kaunis. Se on niiden tapa sanoa, että kukaan ei voittanut.']],
    requires: { missions: ['ar-5-1'], when: { step: [5, 2] } }, skills: { kirjain: 3, d3: 2 },
    params: { wall: 'blocks', seed: 9154, writers: ['virta', 'sumu', 'rautio'], limitMin: 18, theme: 'KUMPI', place: 2, minScore: 7.2, winBonus: { money: 60, rep: 10 } }, estimateCans: [4, 7], consumes: G,
    reward: { money: 210, rep: 42, rel: { jonna: 1 } }, penalty: { money: 52, rep: 12 },
  },
  {
    id: 'ar-5-5', chapter: 6, lane: 'arvo', optional: true, type: 'jury', title: 'Sä ennen, sä nyt', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Sanni löysi löytölaatikosta valokuvan sun ihan ensimmäisestä vuorosta. Seinä on sama, tagi on sama. Maalaa se uudestaan ja katso, kumpi voittaa.',
    intro: [
      ['sanni', 'Tässä sä pidät purkkia niin kuin se voisi purra.'],
      ['tero', 'Toivo on kasvanut.', { done: 'ar-0-2', noFlag: 'toivo' }],
      ['tero', 'Toivo on kasvanut. Siis {tag}. Anteeksi. Tapa.', { flag: { toivo: 'oikaistu' } }],
      ['tero', 'Toivo on kasvanut. Mulla on siitä kuva kehyksissä.', { any: [{ flag: { toivo: 'pidetty' } }, { flag: { toivo: 'molemmat' } }] }],
      ['sanni', 'Nuoret kysyy koko ajan, oletko sä parempi kuin Tähkä. Mä sanoin, että kysykää, oletko sä parempi kuin tuo.'],
    ],
    win: [
      ['', 'Kuva ja seinä on vierekkäin. Kirjaimet on samat. Mikään muu ei ole.'],
      ['sanni', 'Ja silti sen tunnistaa. Se tässä on outoa.'],
    ],
    lose: [['sanni', 'Hieno. Mutta tuossa kuvassa on jotain, mitä tässä ei ole. Pieni pelko ehkä.'], ['raami', 'Sä teit sen niin kuin et muistaisi, miltä se tuntui.']],
    requires: { missions: ['c1-05'], when: { step: [5, 3] } }, skills: { kirjain: 3, viiva: 3 },
    params: { wall: 'buff', seed: 1101, minScore: 7.3, criteria: { flow: 6.8, muoto: 6.8 }, theme: 'Oma tagi pieceksi samalle seinälle, jolta kaikki alkoi' },
    constraints: { timeMin: 25, minColors: 4 }, estimateCans: [4, 7], consumes: G,
    reward: { money: 180, rep: 46, rel: { sanni: 1 } }, penalty: { money: 45, rep: 13 },
  },
]);

// ---------- 6 King: mitä sillä tekee. Five ordinary Tuesdays of a king; the last ones open by step or after the ending ----------
const kingStep = (n) => ({ any: [{ step: [6, n] }, { ending: true, step: [6, 1] }] });
registerMissions([
  {
    id: 'ar-6-1', chapter: 7, lane: 'arvo', optional: true, type: 'valinta', title: 'Tiistai: oma seinä', giver: 'mirja', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Kaupungin seinäkartassa on yksi ruutu, jonka kohdalla lukee sun nimi. Se on paras ruutu koko mäellä. Mirja kysyy, pidetäänkö se siinä.',
    params: {
      goal: 'Päätä, kenen nimi seinäkarttaan tulee',
      ask: 'Kenen vuoro on?',
      lead: 'Kuninkaalla on vakiovuoro. Se on sun, kunnes toisin sanot.',
      scene: [
        ['', 'Tiistai. Mirjan pöydällä on kartta, ja sun nimen päällä kahvikuppi.'],
        ['mirja', 'Siihen osuu aamuaurinko. Tähkällä se oli yhdeksän vuotta, eikä se ikinä sanonut toisin.'],
        ['tahka', 'Ei kukaan kysynyt. Mä olisin sanonut.'],
        ['raami', 'Kun saa kaupungin parhaan seinän, sillä voi tehdä kaksi asiaa. Toinen on maalata se.'],
      ],
      options: [
        { id: 'sirkka', name: 'Sirkan', short: 'SIRKKA', color: '#ff9f6e', when: { done: 'ar-1-3' }, why: 'Et ole vielä puhunut Sirkan kanssa', body: ['Se oli ensin melkein sun nimi. Nyt siinä lukisi sen oma.'],
          set: { flags: { seinanPerija: 'sirkka' }, rel: { sirkka: 2 } }, line: 'Seinäkartassa lukee nyt SIRK.',
          after: [['sirkka', 'Mun? Siis mun mun? Siihen missä on aurinko?'], ['', 'Se tekee koko nimen yhdellä vedolla. Purkki nousee vasta, kun nimi on valmis.']] },
        { id: 'nappi', name: 'Napin', short: 'NAPPI', color: '#ff8a1e', body: ['Haaralan toinen toy. Se puhuu paljon, koska se pelkää, ettei kukaan kysy.'],
          set: { flags: { seinanPerija: 'nappi' }, rel: { nappi: 2 } }, line: 'Seinäkartassa lukee nyt Nappi.',
          after: [['nappi', 'Tää on joku pila. Onks tää pila? Missä kamera?'], ['', 'Se on hiljaa kokonaisen minuutin. Raami katsoo kelloa ja merkitsee ajan ylös.']] },
        { id: 'jono', name: 'Sen, joka on jonossa ensimmäisenä', short: 'JONO', color: '#7fd1ff', body: ['Et tiedä, kuka se on. Se on koko ajatus.'],
          set: { flags: { seinanPerija: 'jono' }, rel: { mirja: 1, raami: 1 } }, line: 'Seinäkartassa lukee nyt: seuraava.',
          after: [['mirja', 'Mä kirjoitan tähän, että seuraava. Mun esimies tulee kysymään, onko se etunimi.'], ['raami', 'Tuo on ainoa nimi, joka ei vanhene.']] },
        { id: 'pida', name: 'Sun', short: 'SUN', color: '#f5c518', body: ['Sä teit sen eteen töitä vuosia. Siinä ei ole mitään hävettävää.'],
          set: { flags: { seinanPerija: 'itse' }, rel: { tahka: 1 } }, line: 'Seinäkarttaan jäi sun nimi.',
          after: [['tahka', 'Mäkin pidin sen. Kerron sulle joskus, miltä se tuntui kahdeksantena vuonna.'], ['mirja', 'Selvä. Kysyn uudestaan ensi tiistaina. Se on mun työ.']] },
      ],
    },
    requires: { when: { step: [6, 1] } }, reward: { money: 0, rep: 30 },
  },
  {
    id: 'ar-6-2', chapter: 7, lane: 'arvo', optional: true, type: 'jury', title: 'Tiistai: jonossa', giver: 'sanni', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Isoilla seinillä on koululaisten viikko, ja kaapeille jonotetaan. Kuningas ottaa vuoronumeron niin kuin muutkin. Numero on neljäkymmentäseitsemän.',
    intro: [
      ['sanni', 'Sun edessä on yksitoista. Haluatko, että mä vähän...'],
      ['', 'Et halua. Otat lapun.'],
      ['', 'Mäen parhaassa ruudussa paistaa aurinko. Siinä lukee SIRK, yhdellä vedolla.', { flag: { seinanPerija: 'sirkka' } }],
      ['', 'Mäen parhaassa ruudussa paistaa aurinko. Nappi selittää jollekin, että se on nyt sen.', { flag: { seinanPerija: 'nappi' } }],
      ['', 'Mäen parhaaseen ruutuun on toinen jono. Se on pidempi kuin tämä.', { flag: { seinanPerija: 'jono' } }],
      ['', 'Edessä seisoo kahdeksanvuotias, jolla on oma purkki ja isän hanskat. Se katsoo sua ja siirtyy lähemmäs seinää, varmuuden vuoksi.'],
    ],
    win: [['', 'Kahdeksanvuotias katsoo sun kaappia pitkään. Ihan hyvä, se sanoo. Mun on isompi.'], ['sanni', 'Se ei tiennyt, kuka sä oot. Musta sun ilme oli paras, mitä mä oon nähnyt koko vuonna.']],
    lose: [['', 'Kahdeksanvuotias taputtaa sua kyynärpäähän. Mullakin meni eka pilalle, se sanoo.']],
    requires: { when: { step: [6, 1] } }, skills: { kirjain: 2, outline: 3 },
    params: { wall: 'kaappi', seed: 9162, minScore: 7.3, criteria: { tekniikka: 7 }, theme: 'Pieni kaappi, kaksi väriä, ei yhtään turhaa vetoa' },
    constraints: { timeMin: 18, minColors: 2, maxColors: 2 }, estimateCans: [2, 3],
    reward: { money: 120, rep: 36, rel: { sanni: 1 } }, penalty: { money: 30, rep: 10 },
  },
  {
    id: 'ar-6-3', chapter: 7, lane: 'arvo', optional: true, type: 'exam', title: 'Tiistai: kahdeksan mittaa', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami opettaa sulle vihdoin sen ainoan asian, jota ei vielä ole opettanut. Sen jälkeen paja on sun iltaan asti, ja oppilaat haluaa nähdä kaikkein ensimmäisen jutun.',
    intro: [
      ['raami', 'Kahdeksan mittaa ja vähän liian kuumaa vettä. Nyt sä tiedät kaiken, mitä mä tiedän.'],
      ['pilkku', 'Näytä se ihan eka juttu! Se, mistä sä alotit!', { done: 'c7-01' }],
      ['nappi', 'Näytä se ihan eka. Mä sanoin niille, että mä olin paikalla.', { notDone: 'c7-01' }],
      ['raami', 'Se on kaikista vaikein. Mestarit on unohtaneet, miten tasainen pinta tehdään.'],
    ],
    win: [
      ['pilkku', 'Eli siinä ei ollutkaan mitään temppua? Ei mitään?', { done: 'c7-01' }],
      ['raami', 'Ei mitään. Mulla meni sen tajuamiseen kolmekymmentä vuotta.'],
      ['', 'Kahvi on kamalaa. Kaikki hakee lisää.'],
    ],
    lose: [['raami', 'Kiire kuuluu. Mä istuin selkä päin ja kuulin sen silti.']],
    requires: { when: kingStep(2) }, skills: { taytto: 3 },
    params: { lesson: 'p1-tayttö', minScore: 86 },
    reward: { money: 50, rep: 34, rel: { raami: 1 }, items: [{ tool: 'liuote', n: 5, label: 'Raamin kahviohje ja viisi annosta liuotetta (älä sekoita)' }] }, penalty: free,
  },
  {
    id: 'ar-6-4', chapter: 7, lane: 'arvo', optional: true, type: 'tilaus', title: 'Tiistai: Toivo', giver: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Tero jää perjantaina eläkkeelle ja paja menee nuorille. Hän haluaa oveen sen nimen, jolla hän sua ensimmäisenä päivänä kutsui.',
    intro: [
      ['tero', 'Kuule. Mä olen miettinyt sitä nimiasiaa. Sähän et ole Toivo.'],
      ['tero', 'Lehtikin oikaisi sen. Mä luin sen kyllä. Mä en vaan uskonut lehteä.', { flag: { toivo: 'oikaistu' } }],
      ['tero', 'Sanni kertoi mulle jo vuosia sitten. Mä en kehdannut vaihtaa. Se sopi sulle.', { not: { flag: { toivo: 'oikaistu' } } }],
      ['tero', 'Kirjoita oveen TOIVO. Ne nuoret luulee, että se on sana.'],
      ['raami', 'Se on sana.'],
    ],
    win: [
      ['', 'Tero nostaa ja laskee ovea kaksi kertaa. Se haluaa nähdä, miten nimi liikkuu.'],
      ['tero', 'Kiitos, {tag}.'],
      ['', 'Se on ensimmäinen kerta, kun se sanoo sen oikein. Kumpikaan ei tee siitä numeroa.'],
    ],
    lose: [['tero', 'Hyvä se on. Mutta sä teit sen kuninkaana. Tee se niin kuin silloin, kun sulla oli lainapurkit.']],
    requires: { missions: ['ar-0-2'], when: kingStep(3) }, skills: { kirjain: 3, d3: 3, fade: 3 },
    params: { wall: 'shutter', seed: 9164, minScore: 7.4, criteria: { muoto: 7 }, theme: 'Sana TOIVO: oranssia ja turkoosia, niin kuin ensimmäisellä kerralla', client: { name: 'Haaralan Pyöräpaja, etuovi', wants: ['Oranssi ja turkoosi, koska niin se alkoi', 'Viisi kirjainta, jotka kestävät oven liikkeen', 'Ei mitään kuninkaallista'] } },
    constraints: { timeMin: 28, minColors: 4, requireColors: ['c106', 'c130'] }, estimateCans: [4, 7], consumes: G,
    reward: { money: 160, rep: 46, rel: { tero: 2 }, flags: { toivoOvessa: true } }, penalty: { money: 40, rep: 13 },
  },
  {
    id: 'ar-6-5', chapter: 7, lane: 'arvo', optional: true, type: 'jury', title: 'Tiistai: vasen puoli', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Tiistai, tunneli, koko seinä. Maalaat siitä vain oikean puolen. Vasen jää sille, joka tulee sun jälkeen eikä vielä tiedä tulevansa.',
    intro: [
      ['mirja', 'Koko tunneli on sun. Miksi sä varasit siitä puolet?'],
      ['raami', 'Se oppi.'],
      ['tuisku', 'Vasen reuna on hyvä reuna. Mä voin suositella sitä kenelle vaan.', { route: 'crew' }],
      ['halla', 'Vasen on tyhjä. Hyvä.', { rel: { halla: 2 } }],
    ],
    win: [
      ['', 'Keskiviikkoaamuna vasemmassa reunassa on tagi. Se vapisee, ja yksi kirjain on väärin päin. Siitä ei saa silmiä irti.'],
      ['raami', 'Kukas se on?'],
      ['sanni', 'Joku uusi.'],
    ],
    lose: [['mirja', 'Se on hieno, mutta se nojaa. Tuntuu kuin siitä puuttuisi puolet.'], ['raami', 'Siitä puuttuukin. Sen pitää näyttää siltä, että se kestää odottaa.']],
    requires: { missions: ['ar-0-1'], when: kingStep(4) }, skills: { sommittelu: 3 },
    params: { wall: 'underpass', seed: 9165, minScore: 7.5, criteria: { sommittelu: 7 }, theme: 'Puolikas seinä: työ oikealle, vasen reuna tyhjäksi seuraavalle' },
    constraints: { timeMin: 30, minColors: 4 }, estimateCans: [5, 8], consumes: G,
    reward: { money: 200, rep: 50, rel: { raami: 1 }, flags: { vasenPuoli: true } }, penalty: { money: 50, rep: 15 },
  },
]);

// ---------- the new kinds of gigs that the steps open (repeating, STEP_REWARDS in ../ranksteps.js) ----------
registerMissions([
  {
    id: 'ar-2-5', chapter: 3, lane: 'toisto', optional: true, repeat: true, cooldown: 4, type: 'jury', title: 'Yövuoro', giver: 'jonna', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Kellohallin luvallinen seinä on yöllä tyhjä, ja sulla on avain. Ei teemaa, ei tilaajaa, ei kelloa. Avain palaa aamulla samaan koukkuun.',
    intro: [['jonna', 'Sä et ole siellä luvatta, sä olet siellä yksin. Niillä on iso ero, ja mulla on siitä paperi.'], ['', 'Lyhty naksahtaa päälle. Tiilet on vielä lämpimät päivän jäljiltä.']],
    win: [['', 'Avain kilahtaa koukkuun kymmentä vaille kuusi. Kukaan ei nähnyt mitään, ja seinä on täynnä.']],
    lose: [['', 'Aamuvalo näyttää sen, minkä yö antoi anteeksi. Avain jää silti sulle.']],
    requires: { when: { step: [2, 1] } },
    params: { wall: 'yotiili', minScore: 5.5, theme: 'Mitä itse haluat. Kukaan ei kysy.' }, estimateCans: [2, 4],
    reward: { money: 20, rep: 9 }, penalty: { money: 0, rep: 2 },
  },
  {
    id: 'ar-3-6', chapter: 4, lane: 'toisto', optional: true, repeat: true, cooldown: 5, type: 'paiva', title: 'Puolustusvuoro', giver: 'aho', district: 'tehdas', spot: 'tehdas-tiili',
    brief: 'Kutomon pihan seinällä paras jää, ja haastajia riittää. Sun työ on siinä, kunnes joku maalaa paremman. Tänään joku aikoo yrittää.',
    intro: [['aho', 'Haastaja odottaa portilla. Hänellä on omat eväät, eli hän aikoo viipyä.']],
    win: [['aho', 'Jää. Vedän viivan ovenkarmiin. Niitä on siinä jo aika monta.']],
    lose: [['aho', 'Haastaja jää tällä kertaa. Hän oli hyvä. Niin olit sinäkin, siksi soitan sinulle taas.']],
    requires: { missions: ['ar-3-2'], when: { step: [3, 3] } },
    params: { wall: 'brick', limitMin: 9, mustWin: true }, estimateCans: [2, 3],
    reward: { money: 45, rep: 14, lossRep: 2 }, penalty: { money: 11, rep: 4 },
  },
  {
    id: 'ar-4-6', chapter: 5, lane: 'toisto', optional: true, repeat: true, cooldown: 5, type: 'exam', title: 'Iltakoulu', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Torstai-ilta pajalla. Kuusi tulokasta, yksi häivytys ja Raami takarivissä kahvikupin kanssa. Sä näytät, ne katsoo.',
    intro: [['raami', 'Mä en sano mitään.'], ['raami', 'Paitsi että tuolla vasemmalla on cap väärin päin.']],
    win: [['', 'Joku onnistuu ensimmäisen kerran ja huutaa. Kaikki muut säikähtää, ja Raamilta kaatuu kuppi.'], ['raami', 'Se oli kylmää jo. Hyvä ilta.']],
    lose: [['raami', 'Mä en sano mitään.']],
    requires: { missions: ['c4-04'], when: { step: [4, 3] } },
    params: { lesson: 'p3-fade', minScore: 76 },
    reward: { money: 35, rep: 10 }, penalty: free,
  },
]);
