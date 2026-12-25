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

// { fails: { missionId: n } }: the mission has been painted and failed at least n times
registerCond('fails', (v, c) => Object.entries(v).every(([id, n]) => (c.ms(id).fails || 0) >= n), () => 'Ei vielä auki');

// people of the rank gigs (all fictional)
[
  { id: 'sirkka', name: 'Sirkka', role: 'Lainaaja', color: '#ff9f6e', writer: 'sirkka', bio: 'Ei nosta purkkia seinästä koko tagin aikana. Lainaa toisten kirjaimia, kunnes löytää omansa.' },
  { id: 'elvi', name: 'Elvi Korpi', role: 'Naapuri', color: '#c8b7e6', bio: 'Asuu nuorisotalon yläkerrassa. Tuntee kaikki pihan kissat nimeltä ja ihmisistä noin puolet.' },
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
    id: 'ar-0-3', chapter: 1, lane: 'arvo', optional: true, type: 'tilaus', title: 'Kadonnut Mirri', giver: 'elvi', district: 'haarala', spot: 'haarala-paja',
    brief: 'Elvin kissa on ollut poissa kolme päivää. Paperinen ilmoitus ei kestänyt sadetta, joten Raami antoi pajan seinästä palan isommalle.',
    intro: [
      ['elvi', 'Musta, valkoinen tassu. Tottelee nimeä Mirri. No, ei tottele, mutta kääntyy.'],
      ['raami', 'Viisi kirjainta ja kaksi ärrää vierekkäin. Tee niistä sisarukset. Ei kaksosia.'],
      ['elvi', 'Kuka sinä muuten olet? Et ole täältä.'],
    ],
    win: [
      ['elvi', 'Voi. Tuon näkee Mirrikin.'],
      ['', 'Kun pakkaat purkkeja, repun pohjalla nukkuu musta kissa. Se on ollut siellä ainakin tunnin.'],
      ['elvi', 'Hän taisi etsiä sinua.'],
    ],
    lose: [['elvi', 'Siinä lukee Mirkku. Mirkku on minun siskoni, ja hän on kotona.']],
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
