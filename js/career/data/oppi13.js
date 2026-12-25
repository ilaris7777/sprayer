// Learning missions for chapters 1-3 (lane: 'oppi'), ids op-*. See docs/ura2-sopimus.md.
// Short arcs of two to four missions: somebody shows something (mentori, apurina), the hand repeats it (harjoitus, luonnos),
// then it is used on a real wall in front of people (jury, tilaus, jam, battle with params.prove). Everything here is optional
// and opens before the exam or the wall job of the trunk that asks for the same thing.
//   ch 1  Kolmas sääntö (vauhti) · Pisin suora (viiva) · Teron sivuovi (fill, reuna) · Nimi listassa (kirjaimet)
//   ch 2  Yksitoista sanaa (flare) · Kylmä viiva (outline) · Peruna (kuplat) · Lupa valua (cutback, valumat) · Tunnelin lamppu (kallistus)
//   ch 3  Koputa ensin (pelti) · Vornan mittanauha (3D ja valo) · Kahvi laiturin päässä (sommittelu) · Sumu tulee kuudelta (häivytys) · Vaihtokauppa (kirjaimet)
// lesson2 = the new drill or lesson of another pack, used when it exists; lesson = the old one with the same idea.
import { registerMissions } from '../missions.js';

const G = { hanskat: 1 };
const FREE = { money: 0, rep: 0 }; // mentors and drills cost nothing when they are left unfinished
const oppi = (chapter, list) => registerMissions(list.map((m) => ({ chapter, lane: 'oppi', optional: true, ...m })));

// ---------- chapter 1: Toy (Haarala) ----------
oppi(1, [
  // Kolmas sääntö: shake and distance are the trunk's exams, speed is the rule under the coffee stain
  {
    id: 'op-1-1', type: 'mentori', title: 'Kahvitahran alla', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pajan seinällä on pahvi, johon Raami on joskus kirjoittanut purkin kolme sääntöä. Kolmannen päällä on kahvitahra.',
    intro: [
      ['raami', 'Yksi: ravista. Kaksi: tule lähelle. Kolme on kahvin alla, enkä mä muista sitä.'],
      ['raami', 'Selvitä se kädellä. Yksi hidas viiva, yksi sopiva ja yksi hätäinen. Ne kertoo loput.'],
      ['raami', 'Etäisyys sulla on jo hallussa. Tämä on se toinen puoli.', { score: { 'c1-03': 8.5 } }],
    ],
    win: [['raami', 'Vauhti. Se voi hyvinkin olla se.'], ['', 'Raami katsoo pahvia pitkään. Sitten hän laskee kupin tasan vanhan tahran päälle.']],
    lose: [['raami', 'Hidas valui ja nopea katkesi. Se on jo puoli vastausta. Etsi se väli.']],
    requires: { missions: ['c1-03'] },
    params: { lesson: 'p1-nopeus', minScore: 60, note: 'Viivan leveys on käden vauhti. Hidas valuu, hätäinen katkeaa.', skill: { purkki: 1 } },
    reward: { money: 0, rep: 5, items: [{ cap: 'skinny', n: 1 }] }, penalty: FREE,
  },
  {
    id: 'op-1-2', type: 'jury', title: 'Märkä', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nuorisotalon penkit on juuri maalattu, ja joku ehti jo istua. Sanni tarvitsee seinään sanan, jonka näkee portilta asti: MÄRKÄ.',
    intro: [
      ['sanni', 'Penkit maalattiin aamulla. Yhdeksään mennessä niissä oli kaksi housun kuvaa.'],
      ['sanni', 'Kirjoita seinään MÄRKÄ, isosti. Paperilapun ne luulee roskaksi.'],
      ['raami', 'Muista ne kolme. Ravista, tule lähelle ja se, mikä kahvin alla oli.'],
    ],
    win: [
      ['sanni', 'Nyt ne kiertää penkit. Mutta kolme on jo koskenut seinään. Ne halusi tarkistaa, onko se totta.'],
      ['', 'Raami nostaa pahvin valoa vasten. Tahran alla lukee: 3. Osta kahvia. Se oli kauppalista.'],
      ['raami', 'Sun kolmonen on parempi. Kirjoita se siihen.'],
    ],
    lose: [['sanni', 'Portilta siinä lukee MARJA. Kaksi ihmistä kysyi jo, missä niitä myydään.'], ['raami', 'Suorat vedot ja sama vauhti. Kirjain kerrallaan.']],
    requires: { missions: ['op-1-1', 'c1-05'] },
    skills: { purkki: 1 },
    params: { wall: 'buff', seed: 2101, minScore: 4.2, prove: ['letters'], theme: 'Sana MÄRKÄ isoilla, selvillä kirjaimilla. Portilta asti luettava.' },
    constraints: { timeMin: 10, maxColors: 2 },
    estimateCans: [1, 2], consumes: G,
    reward: { money: 14, rep: 8, rel: { sanni: 1 }, skill: { purkki: 2 }, note: { id: 'op-kolmas', title: 'Purkin kolme sääntöä', text: 'Ravista. Tule lähelle. Älä pysähdy. Kolmas on sun käsialaa.', npc: 'raami' } }, penalty: { money: 3, rep: 2 },
  },

  // Pisin suora: a straight line, and what stands in front of Nappi's
  {
    id: 'op-1-3', type: 'mentori', title: 'Silmät kiinni', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Nappi kertoo kaikille vetävänsä suoran viivan nuorisotalon ovelta kulmalle asti, silmät kiinni. Raami on nähnyt sen viivan.',
    intro: [
      ['nappi', 'Ovelta kulmalle, yhdellä vedolla, silmät kiinni! Kysy keneltä vaan. Älä kysy Raamilta.'],
      ['raami', 'Se viiva käy matkalla kolmessa kerroksessa.'],
      ['raami', 'Sä katsot purkkia. Kaikki katsoo. Katso sinne, minne viiva on menossa, ja kävele mukana.'],
    ],
    win: [['raami', 'Noin. Tuon viivan päälle voisi laskea kupin.'], ['nappi', 'Viikon päästä nuokkarin seinällä. Pisin suora voittaa. Mä voitan.']],
    lose: [['raami', 'Se lähti laskeutumaan puolivälissä. Kiinnitä silmä loppupisteeseen ja anna käden tulla perässä.']],
    requires: { missions: ['c1-05'] },
    params: { lesson: 'p1-vaaka', lesson2: 't-pitka', minScore: 60, note: 'Katso viivan loppupäähän, älä purkkiin. Käsi menee sinne, minne silmä katsoo.', skill: { viiva: 1 } },
    reward: { money: 0, rep: 5 }, penalty: FREE,
  },
  {
    id: 'op-1-4', type: 'jury', title: 'Pisin suora', giver: 'nappi', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nappi ja sinä, sama seinä, kumpikin vetää pisimmän suoransa. Sanni mittaa. Seinän edessä on roskis, jonka paikkaa kukaan ei muista.',
    intro: [
      ['nappi', 'Mun viiva on jo valmis. Seitsemän metriä yhtä putkea! Tuo roskis on ollut siinä aina.'],
      ['nappi', 'Battlen sä voitit. Viivaa sä et voita.', { done: 'c1-09' }],
      ['sanni', 'Mä mittaan. Raitoja laidasta laitaan ja oma nimi väliin, niin nähdään, kenen käsi pitää.'],
    ],
    win: [
      ['', 'Sanni siirtää roskiksen. Sen takana Napin viiva loppuu ja alkaa uudestaan kymmenen senttiä ylempänä.'],
      ['nappi', 'Seinä on liikkunut. Ota tää teippi, mä en tarvitse sitä mihinkään. Enkä ole ikinä tarvinnut.'],
      ['sanni', 'Suorin voittaa. Nappi, vie roskis takaisin sinne, mistä sä sen otit.'],
    ],
    lose: [['nappi', 'Mun on pidempi! Älkää siirtäkö roskista.'], ['sanni', 'Sun raidat lähti kiipeämään. Ota uusi rivi ja kävele viivan mukana.']],
    requires: { missions: ['op-1-3'] },
    skills: { viiva: 1 },
    params: { wall: 'buff', seed: 2102, minScore: 4.4, prove: ['clean'], theme: 'Suoria vaakaviivoja seinän laidasta laitaan ja oma tagisi niiden väliin.' },
    constraints: { timeMin: 10, maxColors: 3 },
    estimateCans: [1, 2], consumes: G,
    reward: { money: 12, rep: 9, rel: { nappi: 1 }, skill: { viiva: 2 }, items: [{ tool: 'teippi', n: 1, label: 'Napin teippi' }] }, penalty: { money: 3, rep: 3 },
  },

  // Teron sivuovi: even fill, an edge, and a customer who hovers. Before the roll-down door of the trunk (c1-10)
  {
    id: 'op-1-5', type: 'mentori', title: 'Mies selän takana', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami opettaa pohjan: kaksi ohutta kerrosta ja malttia niiden väliin. Tero pyöräpajalta poikkesi vain katsomaan ja seisoo nyt sun selän takana.',
    intro: [
      ['tero', 'Mä vaan katson. Älä välitä musta. Onko tuo kuiva?'],
      ['raami', 'Ensimmäinen kerros saa näyttää huonolta. Se on pohja, ei kuva.'],
      ['raami', 'Tero, ota kello. Sano, kun on mennyt kolme minuuttia. Ei ennen.'],
    ],
    win: [['tero', 'Kolme minuuttia ja neljä sekuntia! Mä laskin samalla ohi menneet pyörät.'], ['raami', 'Asiakkaalle annetaan aina jotain käteen. Muuten se antaa neuvoja.']],
    lose: [['tero', 'Tuohon jäi. Ja tuohon. Mä en sano mitään.'], ['raami', 'Se on ärsyttävä, mutta se on oikeassa. Vedot puoliksi päällekkäin.']],
    requires: { missions: ['c1-05'] },
    params: { lesson: 't-fill', lesson2: 't-sekoitus', minScore: 62, note: 'Kaksi ohutta kerrosta peittää paremmin kuin yksi paksu, kunhan maltat odottaa niiden välissä.', skill: { taytto: 1 } },
    reward: { money: 0, rep: 5, items: [{ can: 'c102', n: 1 }] }, penalty: FREE,
  },
  {
    id: 'op-1-6', type: 'mentori', title: 'Lukulasit', giver: 'raami', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Tero ei saa kirjaimista selvää ilman laseja. Raamin mielestä vika ei ole laseissa vaan reunassa.',
    intro: [
      ['tero', 'Tuossa lukee joko POLKU tai PULKKA. Mulla ei ole lasit mukana.'],
      ['raami', 'Väri ei tee kirjainta, reuna tekee. Luonnos ensin ohuesti, sitten yksi viiva, jota ei kaduta.'],
      ['raami', 'Ja Tero, sun lasit on otsalla.'],
    ],
    win: [['tero', 'Nyt mä näen sen! Siinä lukee {tag}. Miksei kukaan ole ennen kirjoittanut näin?'], ['raami', 'Reuna. Halvin tapa saada ihminen näkemään.']],
    lose: [['raami', 'Viiva epäröi kulmissa. Päätä suunta ennen kuin painat.']],
    requires: { missions: ['op-1-5'] },
    params: { lesson: 'p2-hollow-luonnos', minScore: 62, note: 'Väri täyttää kirjaimen, mutta reuna tekee sen. Vedä reuna viimeisenä ja yhdellä päätöksellä.', skill: { outline: 1 } },
    reward: { money: 0, rep: 6, items: [{ cap: 'skinny', n: 2 }] }, penalty: FREE,
  },
  {
    id: 'op-1-7', type: 'tilaus', title: 'Sivuovi', giver: 'tero', client: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Tero ei uskalla vielä antaa pääovea. Harjoituskappaleeksi käy pajan sivuovi, jonka pitää kertoa koko Haaralalle, että paja on auki.',
    intro: [
      ['tero', 'Keltaista ja mustaa. Siihen sana AUKI niin isona, että se näkyy bussista.'],
      ['tero', 'Mä seison tässä vieressä. Mulla on kello.'],
      ['raami', 'Pohja, fill, reuna viimeisenä. Samassa järjestyksessä kuin treenattiin.'],
    ],
    win: [
      ['', 'Aamulla kuudelta sivuovella on neljä ihmistä jonossa. Kun paja aukeaa, ovi rullataan ylös ja sana katoaa.'],
      ['tero', 'Se sanoo AUKI vain silloin, kun on kiinni.'],
      ['tero', '...Se pääovi. Siihen laitetaan pajan nimi.', { notDone: 'c1-10' }],
      ['tero', 'Onneksi pääovessa lukee nimi eikä aikataulu.', { done: 'c1-10' }],
    ],
    lose: [['tero', 'Kaukaa siinä lukee AU. Kolme ihmistä on kysynyt, sattuiko mulle.'], ['raami', 'Reuna kiertää koko kirjaimen, myös viimeisen.']],
    variants: [{ when: { done: 'c1-10' }, brief: 'Pääovi keräsi niin paljon kehuja, että Tero haluaa maalia myös sivuoveen. Sen pitää kertoa koko Haaralalle, että paja on auki.' }],
    requires: { missions: ['op-1-6'] },
    skills: { taytto: 1, outline: 1 },
    params: { wall: 'shutter', seed: 2103, minScore: 4.6, prove: ['outline'], theme: 'Sana AUKI: tasainen fill ja musta reuna jokaisen kirjaimen ympärillä.', client: { name: 'Haaralan Pyöräpaja, sivuovi', wants: ['Keltainen ja musta', 'Luettava bussin ikkunasta', 'Tasainen pinta, ei raitoja'] } },
    constraints: { timeMin: 12, requireColors: ['c102', 'g0'], maxColors: 3 },
    estimateCans: [1, 2], consumes: G,
    reward: { money: 20, rep: 10, rel: { tero: 1 }, skill: { taytto: 2 } }, penalty: { money: 5, rep: 3 },
  },

  // Nimi listassa: from Raami's handwriting to your own. The first two open before the tag exam (c1-07)
  {
    id: 'op-1-8', type: 'mentori', title: 'Kirjaimella on luut', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pajakoulun listassa sun nimi on Raamin käsialaa. Raami haluaa siitä eroon, mutta aloittaa kaukaa: kirjainten luista.',
    intro: [
      ['raami', 'Mä kirjoitin sun nimen listaan ensimmäisenä päivänä. Se on mun käsialaa. Se ei voi jäädä siihen.'],
      ['raami', 'Riisu kirjain ensin. Pysty, poikki, kaari. Jos se seisoo ilman vaatteita, se seisoo niiden kanssa.'],
    ],
    win: [['raami', 'Ne seisoo. Nyt niille voi ruveta miettimään ryhtiä.']],
    lose: [['raami', 'Runko horjuu. Kirjain on kuin tuoli. Jalat lattiaan ennen kuin siihen istutaan.']],
    requires: { missions: ['c1-04'] },
    params: { lesson: 'p2-anatomia', minScore: 60, note: 'Kirjain on ensin luuranko: rungot, poikkiviivat, kaaret. Tyyli puetaan sen päälle vasta, kun se seisoo.', skill: { kirjain: 1 } },
    reward: { money: 0, rep: 5 }, penalty: FREE,
  },
  {
    id: 'op-1-9', type: 'harjoitus', title: 'Sama tuuli', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Kahdeksan samanlaista kirjainta on vaikeampi kuin yksi hieno. Raami jättää sut seinän eteen ja lähtee keittämään kahvia.',
    intro: [
      ['raami', 'Kaikki nojaa samaan suuntaan. Kuin porukka bussipysäkillä, kun tuulee mereltä.'],
      ['raami', 'Mä keitän kahvin. Siinä ajassa se tulee käteen, tai sitten kahvista tulee vahvempaa.'],
    ],
    win: [
      ['', 'Kahvi on kiehunut kuiviin. Raami ei huomannut, koska hän katsoi koko ajan sun kättä.'],
      ['raami', 'Ota tuo vihko. Alussa on mun vanhoja luonnoksia. Älä naura sivulle kolme.'],
    ],
    lose: [['raami', 'Yksi nojaa eri suuntaan kuin muut. Se on aina se, jonka ihmiset muistaa.']],
    requires: { missions: ['op-1-8', 'c1-05'] },
    params: { lessons: ['p2-kallistus', 't-kirjain'], min: 8, minScore: 60 },
    reward: { money: 2, rep: 5, skill: { kirjain: 2 }, items: [{ tool: 'blackbook', n: 1, label: 'Raamin vanha blackbook' }] }, penalty: FREE,
  },
  {
    id: 'op-1-10', type: 'luonnos', title: 'Sivu kolme', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raamin vihkon sivulla kolme on sama kirjain kuudella tavalla. Seuraava aukeama on tyhjä, ja se on sun.',
    intro: [
      ['', 'Sivulla kolme on kuusi H-kirjainta. Viidennellä on viikset, ja alla lukee: ei näin.'],
      ['raami', 'Vanha juttu. Tee sun oma kirjain. Muuta joka ruudussa vain yhtä asiaa.'],
    ],
    win: [['raami', 'Neljäs ruutu. Siinä kohtaa sä lakkasit piirtämästä niin kuin mä.']],
    lose: [['raami', 'Sä piirsit saman kirjaimen kuudesti. Anna yhden mennä pieleen, niin näet, mihin se haluaa.']],
    requires: { missions: ['op-1-9'], tools: ['blackbook'] },
    params: { task: 'kirjain6', pages: 1, minScore: 5 },
    reward: { money: 0, rep: 7, items: [{ cap: 'needle', n: 1 }] }, penalty: FREE,
  },
  {
    id: 'op-1-11', type: 'jury', title: 'Nimi listassa', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pajakoulun harkkoseinässä on oppilaiden nimiä kolmenkymmenen vuoden ajalta. Raami on jättänyt yhden kohdan tyhjäksi.',
    intro: [
      ['raami', 'Tähän kirjoitetaan nimi vain kerran. Kukaan ei ole korjannut omaansa, eikä kenenkään päälle ole menty.'],
      ['raami', 'Kirjoita se kahdesti. Ensin hitaasti, sitten niin kuin se lähtee kädestä. Niistä pitää nähdä sama ihminen.'],
      ['raami', 'Se neljäs ruutu vihkossa. Aloita siitä.', { done: 'op-1-10' }],
    ],
    win: [
      ['', 'Raami ottaa listan naulasta ja vetää viivan oman käsialansa yli. Sitten hän ojentaa kynän.'],
      ['raami', 'Kirjoita se itse. Nyt sulla on jotain, mitä kirjoittaa.'],
      ['raami', 'Parempi kuin mun oma. Se on tuolla oven takana, vähän vinossa.', { score: { 'op-1-11': 6.5 } }],
    ],
    lose: [['raami', 'Ylempi on sun. Alempi on jonkun, jolla on kiire bussiin. Uudestaan, rauhassa.']],
    requires: { missions: ['op-1-9', 'c1-07'] },
    skills: { kirjain: 2 },
    params: { wall: 'blocks', seed: 2104, minScore: 4.8, prove: ['letters'], theme: 'Oma tagisi kahdesti, ensin hitaasti ja sitten vauhdilla. Sama käsiala molemmissa.' },
    constraints: { timeMin: 12, maxColors: 2 },
    estimateCans: [1, 2], consumes: G,
    reward: { money: 10, rep: 10, rel: { raami: 1 }, skill: { kirjain: 3 }, items: [{ can: 'g0', n: 1 }], note: { id: 'op-nimi', title: 'Nimi listassa', text: 'Pajakoulun listassa nimi on nyt omaa käsialaa.', npc: 'raami' } }, penalty: { money: 3, rep: 3 },
  },
]);

// ---------- chapter 2: Aloittelija (Ratavarsi) ----------
oppi(2, [
  // Peruna: bubbles with Kiisu. The first one opens before the bubble exam (c2-03), the jam after the two-colour one (c2-07)
  {
    id: 'op-2-1', type: 'apurina', title: 'Hengitä sisään', giver: 'kiisu', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Kiisu maalaa tunnelin suulla kuplakirjaimia ja nauraa. Hän ottaa sut täyttäjäksi, koska hänellä on neljä väriä ja vain kaksi kättä.',
    intro: [
      ['kiisu', 'Me maalattiin jo kerran seinä, jota kukaan ei nähnyt! Nyt tehdään semmoinen, jonka kaikki näkee!', { picked: { 'c2-v1': 'kiisu' } }],
      ['kiisu', 'Kupla on kirjain, joka hengittää sisään ja pidättää! Älä päästä ilmaa pois!'],
      ['kiisu', 'Mä teen reunat, sä täytät. Ja naura, niin käsi rentoutuu! Se on tekniikkaa!'],
    ],
    win: [['kiisu', 'Siitä tuli hieno! Paitsi tuo yksi. Tuo on peruna!'], ['', 'Se on peruna. Sillä on jopa varjo.']],
    lose: [['kiisu', 'Nyt siitä pääsi ilma! Väriä reunaan asti eikä yhtään kulmaa!']],
    requires: { missions: ['c2-01'] },
    params: { lesson: 'p2-kuplat', with: 'kiisu', player: [1, 3, 4], minScore: 62, note: 'Kupla on ilmapallo. Pyöristä joka kulma ja anna kirjainten nojata toisiinsa.', skill: { kirjain: 2 } },
    reward: { money: 5, rep: 8 }, penalty: FREE,
  },
  {
    id: 'op-2-2', type: 'jam', title: 'Perunajam', giver: 'kiisu', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Sun peruna levisi. Kiisu on järjestänyt työmaa-aidalle jamin, jossa neljä writeriä maalaa saman sanan. Arvaa, minkä.',
    intro: [
      ['kiisu', 'Mä näytin kuvan kolmelle ihmiselle! Nyt ne kaikki haluaa maalata perunan!'],
      ['raami', 'Mä olen ollut tässä lajissa kolmekymmentä vuotta. Nyt mä seison perunajamissa.'],
      ['kiisu', 'Tästä aidasta sä jo voitit mut! Mutta perunassa sä et voita!', { done: 'c2-09' }],
    ],
    win: [['', 'Aidan ohi kävelee isä ja tytär. Tyttö pysähtyy sun kohdalle ja osoittaa. Isi, peruna.'], ['kiisu', 'Se tunsi sen! Muiden kohdalla se sanoi pilvi, lammas ja mummo!']],
    lose: [['kiisu', 'Ihan hyvä peruna! Vähän raaka!'], ['raami', 'Väriraja karkasi kiireessä. Raja ensin, täyttö vasta sitten.']],
    requires: { missions: ['op-2-1', 'c2-07'] },
    skills: { taytto: 1, kirjain: 2 },
    params: { wall: 'wood', seed: 2201, writers: ['kiisu', 'sirkka', 'kuura'], limitMin: 10, theme: 'PERUNA', place: 2, minScore: 5.2, level: 'rento', prove: ['outline'] },
    constraints: { minColors: 3 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 24, rep: 13, lossRep: 3, rel: { kiisu: 1 }, items: [{ can: 'c145', n: 1, label: '1 × Ruskea vaalea, perunan väri' }] }, penalty: { money: 6, rep: 4 },
  },

  // Lupa valua: drips without a permit, a cutback, and drips with one. The first opens before the museum wagon (c2-06)
  {
    id: 'op-2-3', type: 'mentori', title: 'Valuma ilman lupaa', giver: 'raami', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Ratavarressa on peltiä, kosteaa betonia ja kiiltävää maalia. Kaikki kolme saa maalin juoksemaan. Raami haluaa, että opit sen harjoituksissa etkä vaunun kyljessä.',
    intro: [
      ['raami', 'Valuma on se hetki, kun käsi jäi miettimään ja maali ei.'],
      ['raami', 'Kiiltävä juoksee nopeammin kuin matta. Kevyesti, ja anna joka kerroksen hengittää.'],
      ['', 'Raamin hihassa on valuma vuodelta, jota hän ei suostu kertomaan.'],
    ],
    win: [['raami', 'Kuivaa työtä. Se on tässä lajissa kehu.']],
    lose: [['raami', 'Se lähti. Älä pyyhi. Pyyhitty valuma on kaksi valumaa.']],
    requires: { missions: ['c2-01'] },
    params: { lesson: 'p1-valumat', minScore: 62, note: 'Jos valuma lähtee, älä pyyhi. Anna sen kuivua ja maalaa vasta sitten yli.', skill: { taytto: 2 } },
    reward: { money: 0, rep: 7 }, penalty: FREE,
  },
  {
    id: 'op-2-4', type: 'harjoitus', title: 'Luvalla ja ilman', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Samana iltapäivänä kaksi vastakkaista asiaa: ensin leikkaat sotkun pois millilleen, sitten teet uuden tahallaan.',
    intro: [
      ['raami', 'Ensin siivotaan. Leikkaa liian paksu reuna takaisin fillin värillä. Kukaan ei saa nähdä, että siinä oli mitään.'],
      ['raami', 'Sitten sotketaan. Pysäytä käsi vedon loppuun ja laske kahteen. Ero on siinä, kuka päätti.'],
    ],
    win: [['raami', 'Terävä reuna ja kahdeksan valumaa, jotka tottelee. Sut voi kohta päästää ulos.']],
    lose: [['raami', 'Sä siivosit valumat ja valutit reunan. Toisin päin.']],
    requires: { missions: ['op-2-3', 'c2-03'] },
    params: { lessons: ['p2-cutback', 't-valuma'], min: 8, minScore: 62 },
    reward: { money: 3, rep: 7, skill: { outline: 2 }, items: [{ cap: 'skinny', n: 2 }] }, penalty: FREE,
  },
  {
    id: 'op-2-5', type: 'tilaus', title: 'Vuotaa', giver: 'kannas', client: 'kannas', district: 'ratavarsi', spot: 'rata-aita',
    brief: 'Työnjohtaja Kannas on saanut aitaan lisää metrejä ja pyytää siihen sadetta. Kirjaimista saa valua, mutta vain alas ja vain luvalla.',
    intro: [
      ['kannas', 'Naapurin mummo kysyi, koska tulee lisää. Mulla on aitaa ja sateinen syksy.'],
      ['kannas', 'Sä olet se, joka kirjoitti nuokkarin seinään MÄRKÄ? Sopii tähän linjaan.', { done: 'op-1-2' }],
      ['kannas', 'Sinistä. Sana SADE. Saa valua, mutta siististi. Vesieristäjät on töissä tuossa vieressä, ne hermostuu helposti.'],
      ['raami', 'Joka valumalla pitää olla lupa. Reunoilla sitä ei ole.'],
    ],
    win: [
      ['kannas', 'Se näyttää niin oikealta, että mä soitin putkimiehen.'],
      ['kannas', 'Se katsoi aitaa kymmenen minuuttia, laskutti kuusikymmentä euroa ja sanoi, että tämä on taidetta.'],
      ['raami', 'Kuusikymmentä. Mä olen väärällä alalla.'],
    ],
    lose: [['kannas', 'Tuo ei näytä sateelta. Tuo näyttää siltä, että joku jätti työn kesken. Mulla on niitä täällä jo kolme.']],
    requires: { missions: ['op-2-4', 'c2-11'] },
    skills: { taytto: 2, purkki: 2 },
    params: { wall: 'wood', seed: 2202, minScore: 5.3, prove: ['drips', 'letters'], theme: 'Sana SADE: tahallisia valumia kirjainten alareunoista, muuten siistit reunat.', client: { name: 'Ratavarren Asunnot', wants: ['Sinistä sadetta', 'Valumat alas, ei sivuille', 'Luettava bussipysäkiltä'] } },
    constraints: { timeMin: 14, requireColors: ['c126'], maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 40, rep: 14, rel: { kannas: 1 }, skill: { taytto: 3 }, items: [{ can: 'c126', line: 'gloss', n: 1 }] }, penalty: { money: 10, rep: 4 },
  },

  // Tunnelin lamppu: a tilted can makes the shadow, and you decide where the light is. Before the first 3D of the trunk (c2-12)
  {
    id: 'op-2-6', type: 'mentori', title: 'Vino purkki', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Tunnelin keskimmäinen lamppu on rikki, ja varjot on olleet siitä asti hukassa. Raami näyttää, miten varjon tekee itse: purkkia kallistamalla.',
    intro: [
      ['mirja', 'Lampusta on tehty ilmoitus maaliskuussa. Se on käsittelyssä.'],
      ['raami', 'Kallista purkkia. Lähempi reuna jää teräväksi, kauempi leviää sumuksi. Siinä on varjo ilman teippiä.'],
      ['raami', 'Päätä ensin, mistä valo tulee. Täällä se on sun päätös, kun lamppu ei tee sitä.'],
    ],
    win: [['raami', 'Nyt se palikka seisoo jossain. Äsken se vain oli.']],
    lose: [['raami', 'Terävä puoli jäi väärälle laidalle. Sumu menee sinne, minne varjo kaatuu.']],
    requires: { missions: ['c2-02'] },
    params: { lesson: 'p1-kallistus', minScore: 64, note: 'Kallistettu purkki tekee yhdellä vedolla terävän ja pehmeän reunan. Terävä kiinni esineeseen, pehmeä poispäin valosta.', skill: { purkki: 2 } },
    reward: { money: 0, rep: 7, items: [{ cap: 'soft', n: 1 }] }, penalty: FREE,
  },
  {
    id: 'op-2-7', type: 'jury', title: 'Sä olet lamppu', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Tunnelin pimein ruutu on vapaana, koska kukaan ei halua sitä. Mirja lupaa sen sulle viikoksi, jos saat kirjaimet irti seinästä ilman lamppua.',
    intro: [
      ['mirja', 'Tätä ruutua ei ole varannut kukaan sitten maaliskuun. Lomakkeessa lukee syynä: pimeä.'],
      ['raami', 'Pehmeä varjo joka kirjaimelle, kaikki samalle puolelle. Sä olet lamppu.'],
    ],
    win: [
      ['mirja', 'Hyviä uutisia! Lamppu vaihdettiin tänään. Se on nyt tunnelin toisella puolella.'],
      ['', 'Kaikki oikeat varjot kaatuu vasemmalle ja sun varjot oikealle. Ihmiset pysähtyy, eikä kukaan osaa sanoa miksi.'],
      ['raami', 'Sun valo oli siinä ensin.'],
    ],
    lose: [['mirja', 'Joku soitti ja kysyi, onko seinässä kosteusvaurio.'], ['raami', 'Varjo tarvitsee yhden terävän reunan. Ilman sitä se on läikkä.']],
    requires: { missions: ['op-2-6', 'c2-03'], tools: ['suojain'] },
    skills: { purkki: 2 },
    params: { wall: 'underpass', seed: 2203, minScore: 5.3, prove: ['tilt'], theme: 'Oma nimesi ja pehmeä varjo jokaisen kirjaimen alla. Kaikki varjot samalle puolelle.' },
    constraints: { timeMin: 14, minColors: 2, maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 26, rep: 13, rel: { mirja: 1 }, skill: { purkki: 3 }, items: [{ cap: 'soft', n: 2 }] }, penalty: { money: 7, rep: 4 },
  },

  // Kylmä viiva: outline with Halla, who never says well done. The helper job shows the two-colour throw-up before its exam (c2-07)
  {
    id: 'op-2-8', type: 'mentori', title: 'Viiva ei saa hakea', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Halla seisoo tunnelissa purkki kädessä ja katsoo kelloa. Kukaan ei ole sopinut mitään, mutta hän on tullut opettamaan yhden asian.',
    intro: [
      ['halla', 'Yksi veto. Sitä ei korjata.'],
      ['halla', 'Jos epäröit, seiso. Jos seisot, älä paina.'],
      ['halla', 'Sä buffasit omasi itse. Siksi mä olen täällä.', { picked: { 'c2-v1': 'buffaa' } }],
      ['', 'Se on pisin ohje, jonka Halla on antanut kenellekään.', { not: { picked: { 'c2-v1': 'buffaa' } } }],
    ],
    win: [['halla', 'Torstaina. Sama aika.'], ['', 'Seinän juureen jäi musta purkki, kolmannes jäljellä. Halla ei ole ikinä ennen unohtanut mitään.']],
    lose: [['halla', 'Viiva haki. Viiva ei saa hakea.']],
    requires: { missions: ['c2-02'] },
    params: { lesson: 'p2-freestyle', lesson2: 't-outline', minScore: 64, note: 'Päätä viivan loppu ennen kuin painat. Epäröinti näkyy seinässä, päätös ei.', skill: { outline: 1 } },
    reward: { money: 0, rep: 8, items: [{ can: 'g0', ml: 140, label: 'Hallan vajaa musta' }] }, penalty: FREE,
  },
  {
    id: 'op-2-9', type: 'apurina', title: 'Hallan fill', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Halla maalaa kaksivärisen fillin ja jättää reunan sulle. Hän sanoo sen niin kuin se olisi rangaistus.',
    intro: [
      ['halla', 'Mä teen värit. Sä teet reunan.'],
      ['raami', 'Se antaa sulle oman fillinsä. Tiedätkö sä, monelleko se on sen ennen antanut?'],
      ['halla', 'Nollalle.'],
    ],
    win: [['halla', 'Pitää.'], ['', 'Halla vetää pipon silmille. Joku muu saattaisi sanoa, että se hymyili.']],
    lose: [['halla', 'Sun viiva kävi mun fillin päällä. Se huomattiin.']],
    requires: { missions: ['op-2-8'] },
    params: { lesson: 'p2-throw2', with: 'halla', player: [2], minScore: 65, note: 'Reuna kulkee fillin rajaa pitkin. Yksi varma veto näkyy pidemmälle kuin kolme korjausta.', skill: { outline: 2 } },
    reward: { money: 5, rep: 9, items: [{ cap: 'superskinny', n: 1 }] }, penalty: FREE,
  },
  {
    id: 'op-2-10', type: 'jury', title: 'Ei mitään sanottavaa', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Halla varasi tunnelista ruudun sun nimellä ja lähetti siitä viestin, jossa lukee vain numero. Se on ruudun numero.',
    intro: [
      ['halla', 'Kaksi väriä. Yksi reuna. Mä seison tuolla.'],
      ['raami', 'Älä odota, että se kehuu. Mä olen odottanut sitä kuusi vuotta, enkä mä edes maalaa sille.'],
      ['halla', 'Utu sanoi, että sulla on käsi. Se käytti siihen kolme sanaa.', { done: 'op-2-13' }],
    ],
    win: [
      ['', 'Halla katsoo reunan alusta loppuun, laittaa hupun päähän ja lähtee. Se ei sano mitään.'],
      ['mirja', 'Maanantain telat myöhästyi kymmenen minuuttia. Joku seisoi sun ruudun edessä kuvaamassa eikä suostunut siirtymään.'],
      ['halla', 'Se kuva tuli vahingossa.', { rel: { halla: 3 } }],
      ['raami', 'Sanoiko se, että hyvä? Eikö? Sitten se oli.', { relBelow: { halla: 3 } }],
    ],
    lose: [['halla', 'Kolme kohtaa. Sä tiedät mitkä.'], ['raami', 'Se jäi sanomaan ne ääneen. Muille se vain kävelee pois.']],
    requires: { missions: ['op-2-9', 'c2-07'], tools: ['suojain'] },
    skills: { outline: 2 },
    params: { wall: 'underpass', seed: 2204, minScore: 5.4, prove: ['outline', 'clean'], theme: 'Kaksivärinen throw-up omalla tagillasi. Reuna yhdellä kierroksella, ei korjauksia.' },
    constraints: { timeMin: 14, minColors: 3, maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 28, rep: 15, rel: { halla: 1 }, skill: { outline: 3 } }, penalty: { money: 7, rep: 4 },
  },

  // Yksitoista sanaa: flares with Utu. His words in the lines below are counted (1 + 2, 2, 5 + 1), and the twelfth is on purpose
  {
    id: 'op-2-11', type: 'mentori', title: 'Yksitoista sanaa', giver: 'utu', district: 'ratavarsi', spot: 'rata-kaappi',
    brief: 'Utu odottaa sähkökaapin vieressä ja aikoo opettaa flaren: viivan, joka alkaa leveänä ja loppuu neulana. Kiisu on lyönyt vetoa siitä, montako sanaa siihen kuluu.',
    intro: [
      ['utu', 'Katso.'],
      ['', 'Utu aloittaa kaukaa ja tulee lähelle samalla, kun käsi kiihtyy. Viiva ohenee neulaksi. Sitten hän ojentaa purkin.'],
      ['kiisu', 'Yksi! Mä sanoin, että tällä kurssilla se puhuu yksitoista sanaa! Halla veikkasi viittä!'],
    ],
    win: [['utu', 'Nyt toisinpäin.'], ['kiisu', 'Kolme! Se innostui!']],
    lose: [['', 'Utu pudistaa päätään, astuu kauemmas seinästä ja tekee saman liikkeen uudestaan. Hitaasti.']],
    requires: { missions: ['c2-04'] },
    params: { lesson: 'p2-flare', minScore: 64, note: 'Kaukaa sisään, vauhti päälle ja irti liikkeessä. Kärki syntyy vauhdista.', skill: { viiva: 1 } },
    reward: { money: 0, rep: 7 }, penalty: FREE,
  },
  {
    id: 'op-2-12', type: 'harjoitus', title: 'Toisinpäin', giver: 'utu', district: 'ratavarsi', spot: 'rata-kaappi',
    brief: 'Kaksikymmentä flarea: kymmenen, jotka ohenee, ja kymmenen, jotka leviää. Utu istuu kaapin päällä ja kuuntelee suihkun ääntä.',
    intro: [
      ['', 'Utu näyttää sormilla: kymmenen. Sitten hän kääntää käden ympäri ja näyttää uudestaan: kymmenen.'],
      ['kiisu', 'Sormia ei lasketa sanoiksi! Me sovittiin siitä Hallan kanssa!'],
    ],
    win: [['utu', 'Huomenna tunnelissa.'], ['kiisu', 'Viisi! Halla, viisi täynnä! Se jatkaa vielä!']],
    lose: [['', 'Utu sulkee silmät, kuuntelee yhden vedon ja nostaa peukalon vaakasuoraan. Ei ylös eikä alas.']],
    requires: { missions: ['op-2-11'] },
    params: { lessons: ['t-flare', 't-kflare'], min: 8, minScore: 62 },
    reward: { money: 3, rep: 7, skill: { viiva: 2 } }, penalty: FREE,
  },
  {
    id: 'op-2-13', type: 'jury', title: 'Yhdestoista', giver: 'utu', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Utun kurssin viimeinen päivä. Oma tagi tunnelin seinään niin, että jokainen pitkä veto loppuu neulana. Kiisu istuu lattialla vihkon kanssa ja laskee.',
    intro: [
      ['utu', 'Sun nimi. Kaikkiin vetoihin häntä.'],
      ['kiisu', 'Kymmenen! Enää yksi! Mä en kestä!'],
    ],
    win: [['utu', 'Kelpaa.'], ['kiisu', 'Yksitoista! Mä voitin!'], ['utu', 'Kaksitoista.']],
    lose: [['', 'Utu piirtää seinän viereen ilmaan sun viivan. Lopussa hän ei hidasta. Sä hidastit.']],
    requires: { missions: ['op-2-12'], tools: ['suojain'] },
    skills: { viiva: 2, kirjain: 1 },
    params: { wall: 'underpass', seed: 2205, minScore: 5.2, prove: ['letters', 'clean'], theme: 'Oma tagisi isosti. Jokainen pitkä veto loppuu terävään kärkeen.' },
    constraints: { timeMin: 12, maxColors: 2 },
    estimateCans: [1, 2], consumes: G,
    reward: { money: 24, rep: 13, rel: { utu: 2 }, skill: { viiva: 3 }, items: [{ cap: 'superskinny', n: 2, label: 'Kiisun hävitty veto: 2 × Super Skinny' }] }, penalty: { money: 6, rep: 4 },
  },
]);
