// Hidden people: somebody who has been there all the time and speaks first only to a certain kind of player.
// Old Fox (kettu), the night guard (osmo), the one who rolls the walls white (valto), a cat, Halla's sketchbook and a packet of coffee.
import { registerNpc } from '../career/world.js';
import { night } from './detect.js';
import { wordMatch } from './detect.js';
import { wallOf } from './tarinat.js';
import { person, place, hidden, own } from './paikat-apu.js';

registerNpc({ id: 'kettu', name: 'Vanha Kettu', role: 'Istuu portailla', color: '#d9823b', bio: 'Seitsemänkymmentäkaksi. Muistaa ajan, jolloin capit leikattiin itse hajuvesipullosta. Puhuu harvoin ja vain harjaa pitelevälle.' });
registerNpc({ id: 'osmo', name: 'Osmo Lyhty', role: 'Sataman yövartija', color: '#5f79c4', bio: 'Kiertää satamaa kymmenestä viiteen. Taskulamppu on isompi kuin termari, ja termari on iso.' });
registerNpc({ id: 'valuma', name: 'Valuma', role: 'Kissa', color: '#3a3a44', bio: 'Musta, yksi valkoinen tassu. Asuu siellä, missä on lämmin purkki.' });

// ---------- Old Fox ----------
person('ss-kettu', {
  name: 'Vanha Kettu', line: 'Joku piti harjasta toisesta päästä', riddle: 'Luuta ei kysy, kuka sä olet nykyään.',
  text: 'Nimesi tunnetaan jo satamassa asti, ja silti lakaisit pajan lattian. Kahdesti. Toisella kerralla portailla istui vanha mies, joka katsoi harjaa eikä sinua. Hän maalasi Haaralan ensimmäisen luvallisen seinän. Siitä puhutaan, mutta häneltä ei ole kysytty.',
  rumour: ['raami', 'Portailla istuu joskus yksi vanha kettu. Se ei puhu maalareille. Se puhuu niille, joilla on harja.'], rumourWhen: { chapter: 3 },
  pic(p) { for (let k = 0; k < 4; k++) p.path([[40 + k * 44, 160 - k * 22], [40 + k * 44, 138 - k * 22], [84 + k * 44, 138 - k * 22]], { w: 1.5, a: 0.9 }); p.oval(150, 44, 9, 10); p.curve([[136, 94], [138, 64], [150, 55], [163, 64], [166, 94]], { w: 1.6, a: 0.95 }); p.line(140, 38, 160, 36, { w: 2.4, a: 0.9 }); p.line(196, 20, 178, 94, { w: 2, a: 0.95 }); p.hatch(168, 92, 22, 14, { gap: 3, a: 0.9 }); p.curve([[166, 92], [184, 88], [200, 76], [206, 60]], { w: 0.8, a: 0.4 }); },
  check: (o, c) => o.m.id === 'c1-06' && o.ok && (own(c).siivous || 0) >= 2, reward: { rel: { raami: 1, kettu: 1 } },
});
const FOX = { chapter: 3, type: 'mentori', giver: 'kettu', district: 'haarala', spot: 'haarala-paja' };
hidden('ss-kettu', [
  { ...FOX, id: 'ss-kettu-1', title: 'Väärinpäin', skills: { fade: 1 },
    brief: 'Vanha Kettu opettaa neljä temppua. Ne ovat vanhoja, eikä kukaan muu näytä niitä. Ensimmäisessä viiva alkaa lopusta.',
    intro: [['kettu', 'Kaikki osaa päästää viivan karkuun. Mä näytän, miten se päästetään tulemaan esiin seinän sisästä.'], ['kettu', 'Aloita ihan läheltä ja äkkiä. Sitten käsi poispäin ja hidasta. Alku on veitsi, loppu on savu.'], ['raami', 'Mä en osaa tuota. Mä en ole koskaan sanonut sitä ääneen.']],
    win: [['kettu', 'Noin. Nyt sulla on savua ilman tulta.'], ['kettu', 'Harja jäi muuten vinoon. Käy suoristamassa.']], lose: [['kettu', 'Sä pakenet liian aikaisin. Ole ensin lähellä. Se pätee muuhunkin.']],
    params: { lesson: 'p2-kflare', minScore: 62, note: 'Käänteinen flare: aloita läheltä ja nopeasti, vie purkki kauas ja hidasta. Terävä alku, pehmeä loppu.', skill: { fade: 1 } }, reward: { money: 0, rep: 8, rel: { kettu: 1 } } },
  { ...FOX, id: 'ss-kettu-2', title: 'Sanomalehden pisteet', skills: { valine: 1 },
    brief: 'Toinen temppu on lehdestä. Kettu on säästänyt sivun, jossa on hänen seinänsä. Kuva on niin rakeinen, ettei siitä näe mitään. Paitsi pisteet.',
    intro: [['kettu', 'Tämä on ainoa kuva mun seinästä. Siinä ei näy kirjaimia, vain pisteitä. Mä katsoin sitä niin kauan, että opin tekemään ne.'], ['kettu', 'Isot pisteet sinne, missä on pimeää. Pienet sinne, missä valo syö ne. Silmä tekee loput ilmaiseksi.']],
    win: [['', 'Kettu kävelee kauemmas ja pysähtyy kuudennelle portaalle.'], ['kettu', 'Täältä se on kuva. Sieltä se on työtä.']], lose: [['kettu', 'Pisteet valuvat toisiinsa. Pidä sapluuna kiinni seinässä ja malta mielesi.']],
    requires: { missions: ['ss-kettu-1'] }, params: { lesson: 'p3-rasteri', minScore: 62, note: 'Rasteri: isot pisteet tummaan, pienet vaaleaan. Sävy syntyy pisteen koosta, ei väristä.', skill: { valine: 1 } }, reward: { money: 0, rep: 9, rel: { kettu: 1 }, items: [{ tool: 'pahvi', n: 1 }] } },
  { ...FOX, id: 'ss-kettu-3', title: 'Varjo lähti kävelemään', skills: { d3: 1 },
    brief: 'Kolmas temppu irrottaa kirjaimet seinästä. Kettu näytti sen kerran lapselle, ja lapsi yritti katsoa niiden taakse.',
    intro: [['kettu', 'Muut liimaa varjon kirjaimeen kiinni. Päästä se irti. Kauemmas ja pehmeämmäksi.'], ['kettu', 'Kun varjon reuna on epävarma, kirjain nousee ilmaan. Terävä varjo pudottaa sen takaisin.'], ['nappi', 'Mä katsoin äsken niiden taakse! En sano kenellekään!', { done: 'c1-09' }]],
    win: [['', 'Raami kävelee ohi ja väistää kirjaimia. Hän ei huomaa sitä itse.'], ['kettu', 'Se riittää mulle.']], lose: [['kettu', 'Se seisoo vielä seinässä. Varjo kauemmas ja reuna pehmeäksi, purkki irti seinästä.']],
    requires: { missions: ['ss-kettu-2'] }, params: { lesson: 'p3-irtovarjo', minScore: 62, note: 'Irrotettu varjo: vie se kauemmas kirjaimesta ja pehmennä kaukoreuna. Pehmeys nostaa kirjaimen ilmaan.', skill: { d3: 1 } }, reward: { money: 0, rep: 10, rel: { kettu: 1 } } },
  { ...FOX, id: 'ss-kettu-4', title: 'Verkko, josta näkee läpi', skills: { taytto: 1 },
    brief: 'Neljäs temppu on viimeinen. Siihen aikaan maalia oli yksi purkki kolmelle. Täyttöä ei täytetty vaan kudottiin.',
    intro: [['kettu', 'Meillä oli yksi purkki kolmea poikaa kohti. Kukaan ei täyttänyt mitään. Me neulottiin.'], ['kettu', 'Ohut cap, löysä pohja, ja toisella värillä verkko päälle. Anna seinän näkyä läpi. Se on kolmas väri, ja se on ilmainen.']],
    win: [['kettu', 'Nyt sulla on kaikki neljä. Mulla ei ole enempää. Viidennen mä unohdin tarkoituksella, että sä keksit sen.'], ['', 'Hän antaa sinulle capin, joka on leikattu veitsellä. Se tuoksuu vielä vähän hajuvedelle.']], lose: [['kettu', 'Sä täytit sen. Vanhasta tottumuksesta. Jätä reikiä, ne tekee puolet työstä.']],
    requires: { missions: ['ss-kettu-3'] }, params: { lesson: 'p3-needlefill', minScore: 62, note: 'Needle-fill: löysä pohja, avoin ristikko toisella värillä. Seinä on kolmas väri.', skill: { taytto: 1 } }, reward: { money: 0, rep: 12, rel: { kettu: 1 }, items: [{ cap: 'superskinny', n: 2, label: 'Veitsellä leikattu cap ja sen pari' }] } },
  { ...FOX, id: 'ss-kettu-5', type: 'tarina', title: 'Ensimmäinen lupa', spot: 'haarala-nuta',
    brief: 'Kettu haluaa kävellä nuorisotalolle asti. Sinne on neljäsataa metriä. Hän on varannut siihen koko iltapäivän.',
    params: { goal: 'Kävele Ketun kanssa seinälle', scene: [
      ['', 'Valkoinen seinä, kuten aina. Kettu panee kämmenen siihen, vähän vasemmalle keskeltä.'],
      ['kettu', 'Talonmies tuli ulos ja kysyi, mitä me tehdään. Mä sanoin, että maalataan, jos saadaan lupa. Se mietti ja sanoi: no, jos kerran pakko.'],
      ['kettu', 'Se oli koko lupa. Ei paperia. Viisi sanaa. Kaikki muut luvat tässä kaupungissa on kirjoitettu sen päälle.'],
      ['sanni', 'Mulla on tuo kehystettynä toimistossa. Luulin, että se on talon motto.'],
      ['', 'Hän ottaa käden pois. Sormissa on valkoista. Ohi kulkee poika, jolla on yksi purkki ja kaksi kaveria.'],
      ['kettu', 'Sano niille, että niillä on lupa. Sä osaat sen jo ulkoa.'],
    ], after: 'Sanoit pojille viisi sanaa. Ne aloittivat vasemmalta keskeltä.' },
    requires: { missions: ['ss-kettu-4'] }, reward: { money: 0, rep: 14, rel: { kettu: 2, sanni: 1 }, note: { id: 'ss-kettu-5', title: 'No, jos kerran pakko', text: 'Kaupungin ensimmäinen lupa. Viisi sanaa eikä yhtään paperia.', npc: 'kettu' } } },
]);

// ---------- the night guard ----------
const NIGHT = { hour: [22, 5] }, SHIFT = 'Osmo tulee vuoroon iltakymmeneltä ja lähtee viideltä';
person('ss-osmo', {
  name: 'Yövartija', line: 'Taskulamppu osui seinään', riddle: 'Joku laskee sun yösi ennen sinua.',
  text: 'Kolme työtä öisin. Kolmannella kerralla taskulamppu ei osunut sinuun vaan seinään ja jäi siihen. Osmo Lyhty on vartioinut satamaa kaksikymmentä vuotta. Hän sanoi, ettei siellä ole ennen ollut mitään vartioitavaa.',
  rumour: ['kajo', 'Satamassa on vartija, joka tervehtii vasta kolmannella kerralla. Kaksi ensimmäistä se luulee näkevänsä unta.'], rumourWhen: { chapter: 3 },
  pic(p) { p.path([[30, 104], [62, 96], [62, 122], [30, 114], [30, 104]], { w: 1.7, a: 0.95 }); p.path([[62, 96], [76, 90], [76, 128], [62, 122]], { w: 1.5, a: 0.9 }); p.line(76, 92, 236, 22, { w: 0.8, a: 0.4 }); p.line(76, 126, 236, 168, { w: 0.8, a: 0.4 }); p.box(212, 30, 70, 126, { w: 1.4, a: 0.8 }); p.text('YÖ', 224, 72, 30, { w: 2.6, a: 0.95 }); p.hatch(84, 50, 126, 104, { gap: 9, a: 0.18, inside: (x, y) => Math.abs(y - 109) < 14 + (x - 76) * 0.36 }); },
  check: (o, c) => (own(c).yo || 0) >= 3 && night(22, 5) && !!wallOf(o), reward: { rel: { osmo: 1 } },
});
hidden('ss-osmo', [
  { id: 'ss-osmo-1', chapter: 3, type: 'jury', title: 'Jotain vartioitavaa', giver: 'osmo', district: 'satama', spot: 'satama-kellohalli',
    brief: 'Osmo Lyhty tuntee sataman jokaisen lampun nimeltä. Hän haluaa kellohallin seinään jotain, minkä ohi kannattaa kävellä kuusi kertaa yössä.',
    intro: [['osmo', 'Mä kuljen tästä kuudesti yössä. Kaksikymmentä vuotta. Laske siitä. Mä laskin, ja sitten mä en nukkunut päivällä.'], ['osmo', 'Lupa on kysytty Jonnalta. Se kirjoitti lapun ja nukahti kesken nimen.'], ['osmo', 'Älä tee mitään säikyttävää. Mulla on sydän ja iso lamppu.']],
    win: [['', 'Aamulla vuorokirjassa on kaksikymmentä vuotta samaa riviä: ei huomattavaa. Viimeisessä rivissä lukee: huomattavaa.'], ['osmo', 'Mä kävelin tänään seitsemän kertaa.']], lose: [['osmo', 'Mä kävelin ohi, enkä huomannut. Se ei ole mun vika, mä olen ammattilainen.']],
    requires: { when: NIGHT, why: SHIFT }, params: { wall: 'yotiili', seed: 8841, minScore: 5.8, theme: 'Yötyö lampun alle. Tee yksi asia, jonka huomaa vasta seitsemännellä kerralla.', criteria: { omap: 5 } },
    constraints: { timeMin: 18 }, estimateCans: [2, 4], reward: { money: 70, rep: 22, lossRep: 3, rel: { osmo: 1 } } },
  { id: 'ss-osmo-2', chapter: 3, type: 'tarina', title: 'Kuusi kierrosta', giver: 'osmo', district: 'satama', spot: 'satama-kontti',
    brief: 'Osmo pyytää mukaan kierrokselle. Hän sanoo, että kaupunki on öisin eri kokoinen.',
    params: { goal: 'Kävele yksi kierros Osmon kanssa', scene: [
      ['osmo', 'Tästä alkaa ensimmäinen. Katso konttia numero yhdeksän. Se kuorsaa. Lämpölaajenemista, sanoo insinööri. Insinööri ei ole ollut täällä kolmelta.'],
      ['', 'Kontti numero yhdeksän kuorsaa.'],
      ['osmo', 'Tuolla valossa istuu kaksi lokkia, jotka eivät siedä toisiaan. Aina kaksi. Aina tuossa.'],
      ['osmo', 'Lahden takana on majakka. Me vilkutetaan toisillemme kolmelta. Ollaan tehty sitä vuosia. Mä en tiedä, kuka siellä on.', { not: { secret: 'ss-majakka' } }],
      ['osmo', 'Lahden takana on Ilmari. Mä sain vasta nyt tietää nimen. Me ollaan vilkutettu toisillemme kolmelta yksitoista vuotta.', { secret: 'ss-majakka' }],
      ['', 'Kello tulee kolme. Osmo nostaa lampun. Lahden takaa vastataan heti, kuin joku olisi odottanut sormi napilla.'],
      ['osmo', 'Siinä se. Enempää mä en tästä työstä osaa näyttää. Se on kyllä aika paljon.'],
    ], after: 'Kierros kesti tunnin. Kaupunki oli koko ajan vähän isompi kuin päivällä.' },
    requires: { missions: ['ss-osmo-1'], when: NIGHT, why: SHIFT }, reward: { money: 0, rep: 10, rel: { osmo: 1, ilmari: 1 }, note: { id: 'ss-osmo-2', title: 'Kolmelta', text: 'Satama ja majakka vilkuttavat toisilleen joka yö kello kolme.', npc: 'osmo' } } },
  { id: 'ss-osmo-x', chapter: 3, type: 'jury', title: 'Yövuoron seinä', giver: 'osmo', district: 'satama', spot: 'satama-kellohalli', repeat: true, cooldown: 2, lane: 'toisto',
    brief: 'Osmon vuorolla on aina yksi seinä vapaana. Hän maksaa kahvirahoistaan, joten summa on pieni ja tuoksuu kahville.',
    intro: [['osmo', 'Kierros alkaa vartin päästä. Ehdit aloittaa.'], ['osmo', 'Pakkasta. Sormet kiinni purkkiin ja purkki kainaloon.', { date: ['12-01', '02-28'] }]], win: [['osmo', 'Huomattavaa. Kirjasin.']], lose: [['osmo', 'Ei huomattavaa. Ei se mitään. Yö on pitkä.']],
    requires: { missions: ['ss-osmo-1'], when: NIGHT, why: SHIFT }, params: { wall: 'yotiili', minScore: 6, theme: 'Vapaa yötyö kellohallin tiileen.' }, constraints: { timeMin: 14 }, estimateCans: [1, 3], reward: { money: 34, rep: 10 } },
]);

// ---------- the one who rolls the walls white ----------
person('ss-telamies', {
  name: 'Telamies', line: 'Hän otti hanskan pois', riddle: 'Valkoinenkin on jonkun käsialaa.',
  text: 'Telasit tunnelin neljä kertaa. Neljännellä Valto Helle laski telan maahan, otti hanskan pois ja näytti kämmentään. Puhdas. Hän on peittänyt tuhansia töitä eikä ole koskaan pidellyt purkkia. Hän kysyi, onko se vaikeaa.',
  rumour: ['mirja', 'Valto telaa tunnelia yhdettätoista vuotta. Joskus se pysähtyy yhden kohdalle ja sanoo, että nyt on lounas. Kello on silloin kahdeksan.'], rumourWhen: { chapter: 2 },
  check: (o, c) => o.m.id === 'c2-05' && o.ok && (c.ms('c2-05').done || 0) >= 4, reward: { rel: { valto: 1, mirja: 1 } },
});
hidden('ss-telamies', [
  { id: 'ss-valto-1', chapter: 2, type: 'apurina', title: 'Täytöt mä osaan', giver: 'valto', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Valto Helle on tasaisen täytön maailmanmestari, mutta kukaan ei ole koskaan nähnyt sitä, koska se on aina valkoista. Tänään se on väriä, ja viivan vedät sinä.',
    intro: [['valto', 'Täytöt mä osaan. Reunoihin mä en koske. Reunassa pitää tietää, mihin asia loppuu.'], ['valto', 'Mun kädet tärisee. Ne ei ole tärissyt kertaakaan yhdessätoista vuodessa.'], ['', 'Hän ravistaa purkkia tasan kaksi minuuttia. Hän on lukenut etiketin. Kaikilla kielillä.']],
    win: [['', 'Valto astuu taakse ja nostaa vaistomaisesti telaa. Sitten hän laskee sen.'], ['valto', 'Tässä on väriä. Mä jätin tähän väriä.'], ['mirja', 'Mä en nähnyt mitään. Maanantaina mä näen taas.']], lose: [['valto', 'Vika on mun täytössä. Eikö? No, sitten se on viivassa. Otetaan uudestaan, mä en kerro.']],
    params: { lesson: 'p2-throw2', with: 'valto', player: [2], minScore: 60, note: 'Outline sitoo kaksi väriä yhteen. Vedä se viimeisenä ja yhdellä vauhdilla.', skill: { outline: 1 } }, reward: { money: 0, rep: 10, rel: { valto: 2 } } },
  { id: 'ss-valto-2', chapter: 2, type: 'jury', title: 'Valkoinen valkoisella', giver: 'valto', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Valto on maalannut ensimmäisen oman viivansa. Se on valkoinen ja valkoisella seinällä. Hän tarvitsee viereensä työn, jonka takia joku pysähtyy.',
    intro: [['valto', 'Se on tuossa. Ei, tuossa. Mä en uskaltanut ottaa toista väriä heti.'], ['mirja', 'Mulla on lomake nimettömälle viivalle. Mä tein sen eilen illalla.'], ['valto', 'Jos sun työ on tarpeeksi hyvä, joku seisoo tässä niin kauan, että silmä tottuu. Silloin se näkyy.']],
    win: [['', 'Ihmiset pysähtyvät. Yksi heistä kallistaa päätä ja sanoo: tuossa on viiva.'], ['valto', 'Sä kuulit sen myös?'], ['', 'Maanantaina hän telaa koko tunnelin. Oman viivansa hän telaa ensimmäisenä, että se on reilua.']], lose: [['valto', 'Kukaan ei pysähtynyt. Mä tiedän sen tunteen. Se menee ohi maanantaina.']],
    requires: { missions: ['ss-valto-1'] }, params: { wall: 'underpass', seed: 8813, minScore: 5.5, criteria: { sommittelu: 5 }, theme: 'Työ, jonka eteen pysähtyy. Jätä viereen tyhjää valkoista, siinä on jonkun viiva.' },
    constraints: { timeMin: 15, minColors: 2 }, estimateCans: [2, 3], reward: { money: 38, rep: 16, lossRep: 2, rel: { valto: 2, mirja: 1 }, items: [{ pot: 'g7', ml: 1000, label: 'Valton oma emulsioastia, kansi pesty' }] } },
]);

// ---------- the lost one ----------
person('ss-kissa', {
  name: 'Kadonnut', tier: 1, line: 'Kuvassa oli sun hiha', riddle: 'Ilmoitustaulu lukee sinua.',
  text: 'Jätit Teron oveen lapun. Aamulla sen vieressä oli toinen: kadonnut, hihassa maalia, vastaa kun purkkia ravistaa. Kuvassa olit sinä. Allekirjoituksena oli tassunjälki.',
  rumour: ['tero', 'Joku käy yöllä lukemassa mun oven. Aamulla lasissa on nenänjälki. Matalalla.'],
  pic(p) { p.path([[84, 14], [214, 20], [208, 162], [78, 156], [84, 14]], { w: 1.7, a: 0.95 }); p.text('KADONNUT', 96, 28, 15, { w: 1.8, a: 0.95 }); p.oval(146, 78, 15, 17); p.curve([[112, 124], [118, 104], [146, 98], [174, 104], [181, 124]], { w: 1.5, a: 0.9 }); p.scribble(164, 108, 16, 12, { w: 1.6, a: 0.8 }); p.oval(188, 142, 6, 5, { w: 2, a: 0.9 }); for (const [x, y] of [[179, 134], [185, 130], [192, 131], [197, 136]]) p.oval(x, y, 2.2, 2.4, { w: 1.8, a: 0.9 }); for (const x of [92, 204]) p.dot(x, 24, 2); },
  check: (o) => { const M = o.m.spot === 'haarala-pyora' && wallOf(o); return !!M && (M.strokes.some((s) => s.kind === 'paste' || s.kind === 'sticker') || wordMatch(M, 'KISSA') > 0 || wordMatch(M, 'KADONNUT') > 0); }, reward: { rel: { tero: 1 } },
});
hidden('ss-kissa', [
  { id: 'ss-kissa-1', chapter: 1, type: 'tarina', title: 'Vastaa, kun purkkia ravistaa', giver: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Teron ovessa on ilmoitus kadonneesta ihmisestä. Kuva esittää sinua. Tero vannoo, ettei hänellä ole edes tulostinta.',
    params: { goal: 'Selvitä, kuka sinua etsii', scene: [
      ['tero', 'Mä en ole laittanut sitä. Mulla ei ole tulostinta. Mulla on kynä, ja sekin on lainassa.'],
      ['', 'Ravistat purkkia. Pyörähyllyn alta kuuluu kolahdus, sitten askelia. Neljä, hyvin kevyitä.'],
      ['', 'Musta kissa, yksi valkoinen tassu. Valkoinen ei ole karvaa. Se on mattavalkoista, ja se on kuivunut.'],
      ['tero', 'Se on istunut tuossa tiskillä kolme päivää ja katsonut ovea. Mä luulin, että se odottaa kumia.'],
      ['helvi', 'Ai, Valuma. Se karkaa meiltä aina, kun joku avaa purkin. Se ei ole kadonnut. Se on töissä.'],
      ['valuma', '...'],
      ['tero', 'Mitä se sanoi?'],
    ], after: 'Kissa tuli mukaan kulmaan asti. Sitten se muisti, että sillä on muutakin.' },
    reward: { money: 0, rep: 6, rel: { tero: 1, valuma: 1 }, items: [{ label: 'Kissankarva, joka ei lähde hihasta' }] } },
  { id: 'ss-kissa-2', chapter: 1, type: 'tilaus', title: 'Muotokuva', giver: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Kissa istuu joka aamu rullaoven edessä ja odottaa, että ovessa tapahtuisi jotain. Tero on päättänyt antaa periksi. Oveen tulee kissan nimi.',
    intro: [['tero', 'Asiakkaat kysyy jo, onko se mun esimies. Tehdään siitä sitten virallista.'], ['', 'Valuma istuu kahden metrin päässä ja katsoo ensin purkkia ja sitten sinua, samassa järjestyksessä kuin kaikki asiakkaat.'], ['tero', 'Kuusi kirjainta. Se on pitkä nimi noin pienelle, mutta en mä ruvennut kinaamaan.']],
    win: [['', 'Kissa kävelee nimensä päästä päähän, haistaa viimeistä kirjainta ja istuu sen eteen niin, ettei sitä näe.'], ['tero', 'Se tykkää. Tai sitten siellä lukee nyt VALUM. Kumpikin käy.']], lose: [['tero', 'Se katsoi sitä ja lähti. Mulla ei ole sille muuta palautetta.']],
    requires: { missions: ['ss-kissa-1'] }, params: { wall: 'shutter', seed: 8851, minScore: 4.6, client: { name: 'Haaralan Pyöräpaja', wants: ['Sana VALUMA kissan korkeudelta luettavaksi', 'Yhteen kirjaimeen valuma, jonka teit tarkoituksella', 'Muuten siistit reunat'], minScore: 4.6 }, theme: 'Sana VALUMA rullaoveen. Jätä yhteen kirjaimeen valuma, jonka olet tehnyt tarkoituksella.', prove: ['letters'] },
    constraints: { timeMin: 14, minColors: 2 }, estimateCans: [1, 2], reward: { money: 22, rep: 10, lossRep: 2, rel: { tero: 1, valuma: 2 } } },
]);

// ---------- Halla's sketchbook ----------
const hallaBeat = (o) => { const x = o.res?.extra, r = x?.rival; return x?.res === 'loss' && !x.dq && !x.quit && (r?.id || r || o.m.params?.rival) === 'halla'; };
place('ss-luonnoskirja', {
  kind: 'tarina', name: 'Hallan luonnoskirja', line: 'Hänen repustaan putosi jotain', riddle: 'Häviäjä lähtee viimeisenä ja näkee, mitä jäi.',
  text: 'Hävisit Hallalle, etkä koskenut hänen puoleensa. Kun hän nosti reppunsa, jotain jäi penkille: musta luonnoskirja, kulmat pyöreiksi kuluneet, kuminauha solmulla. Kannessa ei ole nimeä. Sun nimi on kirjanmerkissä.',
  rumour: ['kiisu', 'Halla pudottelee tavaroita vain silloin, kun se on voittanut! Muuten se pitää reppua kaksin käsin!'], rumourWhen: { chapter: 2 },
  pic(p) { p.path([[88, 40], [204, 34], [212, 140], [94, 148], [88, 40]], { w: 1.8, a: 0.95 }); p.path([[94, 148], [100, 156], [218, 148], [212, 140]], { w: 1.2, a: 0.8 }); p.hatch(92, 38, 116, 106, { gap: 5, a: 0.55, inside: (x, y) => x < 206 && y > 40 && y < 142 && Math.abs(x - 186) > 4 }); p.line(184, 34, 191, 144, { w: 3, a: 0.95 }); p.path([[130, 148], [129, 170], [136, 164], [143, 171], [142, 147]], { w: 1.2, a: 0.9 }); },
  check: (o) => hallaBeat(o) && (wallOf(o)?.strokes.length || 0) >= 4, reward: {},
});
hidden('ss-luonnoskirja', [
  { id: 'ss-kirja-1', chapter: 2, type: 'valinta', title: 'Kuminauha', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Sulla on Hallan luonnoskirja. Kukaan ei nähnyt, että otit sen talteen. Kukaan ei myöskään nähnyt, jos avaat sen.',
    params: {
      goal: 'Päätä, mitä kirjalle tapahtuu', kicker: 'Musta kirja', ask: 'Mitä teet kirjalle?', lead: 'Kuminauha on solmulla. Solmu ei ole samanlainen kuin sinun solmusi.', final: false,
      scene: [
        ['', 'Kirja on painavampi kuin miltä se näyttää. Sivut ovat aaltoilleet maalista. Joku on nukkunut tämä tyynynä.'],
        ['', 'Jos sen avaa, näkee kaiken: miten Halla aloittaa, missä hän epäröi, mitä hän ei näytä kenellekään.'],
        ['raami', 'Mä en näe sulla mitään kirjaa. Mä vain huomautan, että mulla oli kerran samanlainen. Se palautettiin mulle. Avattuna.'],
      ],
      options: [
        { id: 'palauta', name: 'Palauta avaamatta', short: 'PALAUTA', color: '#7fd1ff', body: ['Solmu pysyy hänen solmunaan.', 'Et saa koskaan tietää, mitä siellä oli.'], set: { rel: { halla: 2 }, flags: { hallanKirja: 'palautettu' } }, line: 'Palautit kirjan. Solmu oli hänen.',
          after: [['halla', 'Sä et avannut sitä.'], ['', 'Se ei ole kysymys. Hän katsoo solmua, ei sinua.'], ['halla', 'Kirjanmerkki on sun tarra. Se irtosi jostain ovesta. Se ei tarkoita mitään.']] },
        { id: 'kurkista', name: 'Kurkista yksi sivu ja palauta', short: 'KURKISTA', color: '#9fd8b0', body: ['Yksi sivu. Satunnainen.', 'Solmun saa takaisin melkein samanlaiseksi.'], set: { rel: { halla: 1 }, flags: { hallanKirja: 'kurkistettu' } }, line: 'Katsoit yhden sivun ja kerroit sen.',
          after: [['halla', 'Solmu on väärin päin.'], ['', 'Myönnät. Yksi sivu. Häivytys, jossa on jäätä.'], ['halla', 'Mikä siinä oli vikana?'], ['', 'Sanot, ettei mikään. Halla on hetken hiljaa ja panee kirjan reppuun, selkä sinuun päin.']] },
        { id: 'pida', name: 'Pidä kirja', short: 'PIDÄ', color: '#45464a', body: ['Kaikki hänen temppunsa.', 'Yksi asia, jota et voi kertoa kenellekään.'], set: { rel: { halla: -3 }, flags: { hallanKirja: 'pidetty' }, items: [{ label: 'Musta luonnoskirja' }] }, line: 'Kirja jäi sun reppuun. Reppu painaa nyt enemmän.',
          after: [['', 'Seuraavana päivänä Halla kysyy kaikilta muilta. Sinulta hän ei kysy. Hän vain katsoo reppua.']] },
      ],
    }, reward: { money: 0, rep: 6 } },
  { id: 'ss-kirja-2', chapter: 3, type: 'mentori', title: 'Hallan sivu', giver: 'halla', district: 'satama', spot: 'satama-halli', show: { any: [{ picked: { 'ss-kirja-1': 'palauta' } }, { picked: { 'ss-kirja-1': 'kurkista' } }] },
    brief: 'Ovenraossa on repäisty sivu. Siinä on aika, paikka ja häivytys, jossa on jäätä. Ei nimeä, ei terveisiä.',
    intro: [
      ['halla', 'Yksi sivu. Mä valitsin sen itse. Se on eri asia kuin löytää se.'],
      ['halla', 'Tätä sä katsoit silloin. Mä päättelin sen siitä, että sä yritit samaa viikon päästä. Huonosti.', { picked: { 'ss-kirja-1': 'kurkista' } }],
      ['halla', 'Sä et kysynyt, mitä kirjassa on. Siksi mä näytän.', { picked: { 'ss-kirja-1': 'palauta' } }],
      ['halla', 'Kylmä häivytys. Vaalea ylhäällä. Halkeamat viimeisenä. Mä en toista.'],
    ],
    win: [['halla', 'Se on sun nyt. Älä sano sitä mun mukaan.'], ['', 'Hän repäisee kirjasta seuraavankin sivun, katsoo sitä ja panee sen takaisin.']], lose: [['halla', 'Liian lämmin. Pese kädet ja aloita alusta.']],
    params: { lesson: 'p3-routa', minScore: 62, note: 'Hallan sivu: kylmä häivytys ylhäältä alas, jäätausta väljäksi ja halkeamat vasta lopuksi.', skill: { fade: 2 } }, skills: { fade: 1 }, reward: { money: 0, rep: 14, rel: { halla: 1 } } },
  { id: 'ss-kirja-3', chapter: 3, type: 'jury', title: 'Lainattu häivytys', giver: 'raami', district: 'satama', spot: 'satama-halli', show: { picked: { 'ss-kirja-1': 'pida' } },
    brief: 'Sivulla neljätoista on häivytys, jota kukaan muu ei osaa. Nyt sinä osaat sen paperilla. Varastohallin päädyssä on tyhjää, eikä Halla ole paikalla.',
    intro: [['', 'Avaat kirjan sivulta neljätoista. Häivytys on neljässä vaiheessa, nuolilla. Viereen on kirjoitettu pienellä: näytä tämä {tag}lle, jos se joskus kysyy.'], ['', 'Luet sen uudestaan. Siinä lukee niin.'], ['raami', 'Mitä sä luet? Sun naama on ihan valkoinen.']],
    win: [['raami', 'Hieno häivytys. Mä tunnen sen.'], ['', 'Hän ei sano, keneltä. Se on pahempi.']], lose: [['', 'Seinässä se on vain sinistä ja valkoista. Kirjassa se oli kylmää.'], ['raami', 'Tuo ei ole sun käsi. Mä näen sen täältä asti.']],
    params: { wall: 'render', seed: 8861, minScore: 6, prove: ['fade'], theme: 'Kylmä häivytys omalla nimelläsi. Vaalea ylhäällä, tumma alhaalla.' }, constraints: { timeMin: 16, minColors: 3 }, skills: { fade: 1 }, estimateCans: [2, 4], reward: { money: 55, rep: 16, lossRep: 2, skill: { fade: 1 } } },
  { id: 'ss-kirja-4', chapter: 3, type: 'valinta', title: 'Sivu neljätoista', giver: 'raami', district: 'haarala', spot: 'haarala-paja', show: { picked: { 'ss-kirja-1': 'pida' }, done: 'ss-kirja-3' },
    brief: 'Kirja on ollut repussasi jo pitkään. Tuntuu kuin se painaisi joka viikko sivun verran enemmän.',
    params: {
      goal: 'Päätä, kauanko kirja pysyy repussa', kicker: 'Musta kirja', ask: 'Entä nyt?', lead: 'Raami kaataa kahvia ja puhuu säästä. Hän ei koskaan puhu säästä.',
      scene: [['raami', 'Tuulista. Kylmä puoli. Semmoinen sivutuuli.'], ['raami', 'Mä sanoin silloin, että mun kirja palautettiin avattuna. Mä en sanonut, että siihen meni kaksi vuotta. Eikä sitä, että se oli silti paras päivä sinä vuonna.']],
      options: [
        { id: 'myohassa', name: 'Palauta se nyt', short: 'NYT', color: '#7fd1ff', body: ['Myöhässä ja avattuna.', 'Mitään selitystä ei ole.'], set: { rel: { halla: 2, raami: 1 }, flags: { hallanKirja: 'myohassa' } }, line: 'Palautit kirjan. Myöhässä.',
          after: [['halla', 'Sä luit sivun neljätoista.'], ['', 'Nyökkäät.'], ['halla', 'Sitten sä tiedät, että sä olisit voinut vain kysyä.']] },
        { id: 'hylly', name: 'Jätä se Pajakoulun hyllyyn', short: 'HYLLY', color: '#e2d09e', body: ['Joku löytää sen.', 'Se joku et ole sinä.'], set: { rel: { raami: -1, halla: 1 }, flags: { hallanKirja: 'hylly' } }, line: 'Kirja jäi hyllyyn, selkä seinään päin.',
          after: [['raami', 'Tässä oli kirja. Mä vein sen sille. Se kysyi, kuka sen toi. Mä sanoin, että hylly.'], ['raami', 'Mä en valehdellut. Mutta mä en pitänyt siitä.']] },
      ],
    }, reward: { money: 0, rep: 6 } },
]);

// ---------- the most powerful thing in the game ----------
const knows = (id) => (c) => !!c.d.contacts?.[id]; // somebody the player has met (people.js)
place('ss-kahvi', {
  kind: 'tarina', name: 'Raamin kahvi', line: 'Kupin jälki oli vielä lämmin', riddle: 'Jokainen tahra on joskus ollut kupin alla.', on: 'kahvi', when: { chapter: 2 },
  text: 'Kartan kulmassa on kupin jälki, kolmekymmentä vuotta vanha. Se oli lämmin. Sen alla oli avaamaton kahvipaketti ja lappu: yhteen hätään. Käsiala on Raamin. Paketti on hyvää kahvia. Juuri siksi hän ei ole avannut sitä.',
  rumour: ['raami', 'Kartassa on mun kupin jälki. Mä tein sen kolmekymmentä vuotta sitten. Se ei ole vieläkään kuivunut.'], rumourWhen: { chapter: 2 },
  pic(p) { p.oval(92, 116, 46, 40, { w: 3, a: 0.4 }); p.oval(92, 116, 42, 36, { w: 1, a: 0.3 }); p.path([[160, 158], [156, 56], [228, 52], [234, 156], [160, 158]], { w: 1.8, a: 0.95 }); p.path([[156, 56], [164, 38], [222, 34], [228, 52]], { w: 1.6, a: 0.9 }); p.line(164, 46, 225, 43, { w: 1, a: 0.7 }); p.text('KAHVI', 166, 88, 17, { w: 2.2, a: 0.95 }); p.path([[188, 118], [250, 112], [254, 140], [192, 146], [188, 118]], { w: 1.2, a: 0.9 }); p.scribble(198, 122, 44, 14, { w: 0.9, a: 0.7 }); },
  reward: { flags: { kahvipaketti: true }, items: [{ label: 'Kahvipaketti, avaamaton' }] },
});
const cup = (id, name, color, body, set, line, after, extra = {}) => ({ id, name, short: 'KAHVI', color, body, set: { ...set, flags: { kahviMeni: id, kahvipaketti: false } }, line, after, hide: true, ...extra });
hidden('ss-kahvi', [
  { id: 'ss-kahvi-1', chapter: 2, type: 'valinta', title: 'Yhteen hätään', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Repussa on kahvipaketti, jonka kanssa pääsisi mistä tahansa ovesta. Se riittää yhteen pannulliseen, joten sen voi antaa vain kerran.',
    params: {
      goal: 'Anna kahvi yhdelle ihmiselle', kicker: 'Avaamaton', ask: 'Kenelle kahvi menee?', lead: 'Paketti ei ole iso. Se tuoksuu pahvin läpi siltä kuin joku olisi juuri tullut kotiin.',
      scene: [['', 'Kuljet kaupungin läpi paketti repussa. Kolme tuntematonta sanoo huomenta. Bussikuski odottaa.'], ['', 'Yhtä asiaa kukaan ei ole ennen kokeillut: antaa se pois ilman, että pyytää mitään.']],
      options: [
        cup('raami', 'Raamille', '#e2d09e', ['Se oli hänen alun perinkin.', 'Hän ei ole avannut sitä kolmeenkymmeneen vuoteen.'], { rel: { raami: 2 }, items: [{ cap: 'calli', n: 1, label: 'Raamin calligraphy-cap' }] }, 'Annoit kahvin Raamille.', [['raami', 'Tää on hyvää kahvia.'], ['', 'Hän sanoo sen kuin diagnoosin. Sitten hän keittää sitä kaksi kuppia ja kaataa omansa siihen, joka on aina hyllyssä.'], ['raami', 'Älä kerro kenellekään, että mä erotan sen.']], { hide: false }),
        cup('halla', 'Hallalle', '#7fd1ff', ['Hän ei ota vastaan mitään.', 'Paitsi ehkä tämän.'], { rel: { halla: 2 } }, 'Annoit kahvin Hallalle.', [['halla', 'Mikä tässä on takana?'], ['', 'Ei mikään. Hän tarkistaa paketin pohjan.'], ['halla', 'Hyvä. Mulla on kaksi kuppia. Toista ei ole käytetty.']], { when: knows('halla') }),
        cup('mirja', 'Mirjalle', '#f7f6f2', ['Hän juo automaatista.', 'Automaatti on ollut rikki keväästä.'], { rel: { mirja: 2 }, rep: 6 }, 'Annoit kahvin Mirjalle.', [['mirja', 'Mun pitäisi kirjata tämä lahjaksi. Lomakkeessa on kohta: arvo. Mä kirjoitin siihen: suuri.']], { when: knows('mirja') }),
        cup('osmo', 'Yövartija Osmolle', '#5f79c4', ['Kuusi kierrosta yössä.', 'Termari on iso, mutta kahvi on laihaa.'], { rel: { osmo: 3 } }, 'Annoit kahvin Osmolle.', [['osmo', 'Mä otin tästä yhden kupin ja kävelin kierroksen. Tiesitkö, että satamassa on kuudes lamppu?']], { when: { secret: 'ss-osmo' } }),
        cup('ilmari', 'Majakalle', '#f2c14e', ['Hän keittää aina kahdelle.', 'Nyt siihen on syy.'], { rel: { ilmari: 3 } }, 'Annoit kahvin Ilmarille.', [['ilmari', 'Tätä ei saa keittää yksin. Laita vene kiinni, tässä menee hetki.']], { when: { secret: 'ss-majakka' } }),
        cup('sora', 'Soralle', '#8d8f93', ['Hänen kalenterissaan ei ole taukoa.', 'Tämä voisi olla sellainen.'], { rel: { sora: 2 } }, 'Annoit kahvin Soralle.', [['sora', 'Varaus kello kahdeltatoista: kahvi. Kaksi henkilöä. Se on kalenterissa. Se on ainoa rivi, jota ei ole jätetty tyhjäksi.']], { when: { route: 'crew' } }),
        cup('varis', 'Riina Varikselle', '#c0463a', ['Hän juo seisaaltaan ja kylmänä.', 'Minuutissa.'], { rel: { varis: 2 } }, 'Annoit kahvin Riinalle.', [['varis', 'Mulla ei ole aikaa tähän. ...Onko tuossa toinen tuoli?'], ['', 'Hän istuu yksitoista minuuttia. Puhelin soi neljästi.']], { when: { route: 'muraali' } }),
        cup('hovi', 'Rasmus Hoville', '#ff2d95', ['Hän on aina se, joka tarjoaa.', 'Kukaan ei ole kokeillut toisin päin.'], { rel: { hovi: 2 } }, 'Annoit kahvin Rasmukselle.', [['hovi', 'Mitä sä haluat tästä?'], ['', 'Et mitään. Hän hymyilee, sitten hän ei hymyile, ja se on ensimmäinen kerta, kun hän näyttää omalta itseltään.']], { when: { route: 'valo' } }),
        cup('sillankorva', 'Valtuutettu Sillankorvalle', '#7d8a72', ['Kokous on kestänyt kuusi tuntia.', 'Asialistalla on tunneli.'], { rel: { sillankorva: 2 } }, 'Annoit kahvin valtuutetulle.', [['sillankorva', 'Ehdotetaan taukoa. Ehdotus hyväksytään yksimielisesti. Se ei ole tapahtunut tässä salissa ennen.']], { when: { route: 'puhdas' } }),
        cup('itse', 'Keitän sen itse', '#6b4a33', ['Kukaan ei saa koskaan tietää.', 'Sä tiedät.'], { rep: 1, items: [{ label: 'Tyhjä kahvipaketti' }] }, 'Joit sen itse.', [['', 'Se on elämäsi paras kahvi. Katsot ympärillesi, kenelle sen voisi sanoa.']], { hide: false }),
      ],
    }, reward: { money: 0, rep: 8 } },
  { id: 'ss-kahvi-2', chapter: 2, type: 'tarina', title: 'Pannu lämpimänä', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pajakoulussa on hetken aikaa outo tuoksu. Se on kahvi, eikä se ole pilalla.',
    params: { goal: 'Istu alas', scene: [
      ['raami', 'Se paketti. Mä sain sen siltä, joka sanoi, että kun sä joskus tarvit apua etkä kehtaa pyytää, niin keitä tätä ja kutsu joku.'],
      ['raami', 'Mä olen tarvinnut sitä neljästi. Joka kerta mä keitin sitä huonoa ja kutsuin silti. Kaikki tuli.'],
      ['', 'Ovi käy. Halla seisoo kynnyksellä käsissään kaksi kuppia, ja toinen niistä on tyhjä. Hän ei sano mitään. Raami kaataa.', { picked: { 'ss-kahvi-1': 'halla' } }],
      ['mirja', 'Mä tulin palauttamaan paketin. Se on tyhjä. Se piti kirjata.', { picked: { 'ss-kahvi-1': 'mirja' } }],
      ['raami', 'Sä annoit sen mulle takaisin. Tiedätkö, kukaan ei ole ennen antanut mulle kahvia. Ne on kaikki juonut sitä.', { picked: { 'ss-kahvi-1': 'raami' } }],
      ['raami', 'Mä kuulin, että Osmo teki seitsemän kierrosta. Ja että joku lamppu löytyi.', { picked: { 'ss-kahvi-1': 'osmo' } }],
      ['raami', 'Majakka on vilkkunut koko illan. Mä sanoin, että siellä on nyt joku kylässä.', { picked: { 'ss-kahvi-1': 'ilmari' } }],
      ['raami', 'Se, jolle sä annoit sen, kävi tässä. Istui tuossa. Ei puhunut töistä. Mä katsoin kelloa, se oli täysin kunnossa.', { any: [{ picked: { 'ss-kahvi-1': 'sora' } }, { picked: { 'ss-kahvi-1': 'varis' } }, { picked: { 'ss-kahvi-1': 'hovi' } }, { picked: { 'ss-kahvi-1': 'sillankorva' } }] }],
      ['raami', 'Sä joit sen itse. Hyvä. Joskus se joku on sinä.', { picked: { 'ss-kahvi-1': 'itse' } }],
      ['raami', 'Tässä on uusi paketti. Halvinta. Pane se samaan paikkaan.'],
    ], after: 'Kartan kulmassa on taas kupin jälki. Se on vielä märkä.' },
    requires: { missions: ['ss-kahvi-1'] }, reward: { money: 0, rep: 10, rel: { raami: 1 }, note: { id: 'ss-kahvi-2', title: 'Yhteen hätään', text: 'Kahvi ei ollut se juttu. Se, että joku kutsuttiin, oli.', npc: 'raami' } } },
]);
