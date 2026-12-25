// District side chains A: Napin paluu, Buffaamaton tagi, Kontin vastaus. Ids sk-nappi-*, sk-tagi-*, sk-kontti-*. See docs/ura2-sopimus.md.
// Each chain: seven missions in order (1–7, the seventh ends the story and sets the flag) and one extra (x) that nothing waits for.
// The small choice of a chain is a 'valinta' whose pick the last mission reads with { picked: … }.
import { registerMissions } from '../missions.js';
import { registerChain, registerNpc } from '../world.js';

const S = { optional: true, lane: 'sivu' };
const G = { hanskat: 1 };

// ---------- Napin paluu (Haarala, chapters 2–4) ----------
// Nappi stopped after losing c1-09. One letter, one terrible wall, one good one, and then he turns out to be the better teacher.
// Seeds that come back: the twelve spanners ("avain"), the N that leans back, the photo of the terrible wall, the player's own trick in sk-nappi-2.
const lostToNappi = (c) => (c.ms('c1-09').fails || 0) > 0; // Nappi won at least once in chapter 1
const beatNappi = (c) => !lostToNappi(c);
registerChain({
  id: 'nappi', name: 'Napin paluu', district: 'haarala', npc: 'nappi', color: '#ff8a1e', order: 10,
  text: 'Nappi korjaa pyöriä Teron pajalla ja sanoo, ettei mökötä. Sen kuulee kadulle asti.',
  blurb: 'Nappi korjaa pyöriä Teron pajalla ja sanoo, ettei mökötä. Sen kuulee kadulle asti.',
  missions: ['sk-nappi-1', 'sk-nappi-2', 'sk-nappi-3', 'sk-nappi-4', 'sk-nappi-5', 'sk-nappi-6', 'sk-nappi-7'],
});
registerMissions([
  {
    id: 'sk-nappi-1', chapter: 2, type: 'tilaus', chain: 'nappi', ...S, title: 'Ilmaista ilmaa', giver: 'tero', client: 'tero', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Tero on pultannut pajan seinään ilmaisen pumpun, eikä kukaan huomaa sitä. Rullaoveen tarvitaan sana ILMAA. Pajan perältä kuuluu vasaran ääni, vaikka polkupyörässä ei ole juuri mitään vasaroitavaa.',
    intro: [
      ['tero', 'Nappi on ollut mulla töissä kolme viikkoa. Se korjaa hyvin. Se korjaa kovaa.'],
      ['nappi', 'Kas! Sut mä tunnen! Sä hävisit mulle nuorisotalon seinällä! Mä kerron siitä jokaiselle asiakkaalle, myös niille, jotka tuli hakemaan ketjua!', lostToNappi],
      ['tero', 'Kerro samalla, miten se toinen kerta meni.', lostToNappi],
      ['nappi', '...Mulla on tässä venttiili kesken.', lostToNappi],
      ['nappi', 'Mä en mökötä! Mä vaan kasvoin ulos maalaamisesta. Viisi minuuttia sen meidän battlen jälkeen.', beatNappi],
      ['tero', 'Se sanoo tuon joka aamu. Mä en ole vielä kertaakaan kysynyt.', beatNappi],
    ],
    win: [
      ['tero', 'Kolme ihmistä on jo kysynyt, maksaako ilma.'],
      ['', 'Nappi katsoo ovea pää kallellaan. Sitten se katsoo viimeistä A:ta vielä pidempään.'],
      ['nappi', 'Toi viimeinen A kaatuu. Ei sillä, että mua kiinnostaisi.'],
    ],
    lose: [['tero', 'Joku kävi juuri kysymässä, myydäänkö täällä limaa. Kokeillaan vielä kerran.'], ['nappi', 'Mä en sano mitään. Mä vaan hymyilen. Kovaa.']],
    requires: { missions: ['c2-02'] },
    skills: { kirjain: 1 },
    params: { wall: 'shutter', seed: 8101, minScore: 5.0, criteria: { muoto: 4.8 }, theme: 'Sana ILMAA niin isosti, että sen lukee liikkuvan pyörän selästä.', client: { name: 'Haaralan Pyöräpaja', wants: ['Sana ILMAA', 'Keltaista, joka näkyy risteykseen asti', 'Siistit reunat, ei valumia pumpun päälle'] } },
    constraints: { timeMin: 14, requireColors: ['c102'], maxColors: 4 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 40, rep: 14, rel: { tero: 1 } }, penalty: { money: 10, rep: 4 },
  },
  {
    id: 'sk-nappi-2', chapter: 2, type: 'valinta', chain: 'nappi', ...S, title: 'Yksi kirjain', giver: 'nappi', district: 'haarala', spot: 'haarala-pyora',
    brief: 'Tero lähti pankkiin ja jätti Napin vahtimaan pajaa. Sä jäit vahtimaan Nappia. Pajan nurkassa on tyhjä pahvilaatikko, ja sun repussa on musta purkki.',
    params: {
      goal: 'Saa Nappi maalaamaan yksi kirjain',
      ask: 'Miten saat Napin maalaamaan yhden kirjaimen?',
      lead: 'Yksi riittää. Kahta se ei vielä kestäisi.',
      scene: [
        ['', 'Nappi lakaisee lattiaa, joka on jo puhdas.'],
        ['nappi', 'Mulla on täällä ihan oikea ammatti! Kato! Kaksitoista avainta, ja jokaisessa on numero!'],
        ['', 'Ne on kiintoavaimia. Yksikään niistä ei avaa ovea.'],
        ['', 'Työpöytää vasten nojaa uuden pyörän laatikko. Kaksi neliötä tyhjää, ruskeaa pahvia.'],
        ['nappi', 'Älä edes ajattele sitä. Mä näen, että sä ajattelet sitä!'],
      ],
      options: [
        { id: 'apu', name: 'Pyydä apua', short: 'APU', color: '#7fd1ff', body: ['Maalaa pahviin N, joka näyttää H:lta, ja kysy, mikä siinä on vikana.'],
          set: { rel: { nappi: 1 } }, line: 'Nappi maalasi kirjaimen, koska sun oli niin huono.',
          after: [['nappi', 'Toi on H! Toi on ihan selvä H! Anna tänne se purkki!'], ['', 'Kirjain on pahvissa, ennen kuin se ehtii muistaa lopettaneensa. Sitten se on hiljaa. Melkein minuutin.']] },
        { id: 'veto', name: 'Lyö vetoa', short: 'VETO', color: '#ff8a1e', body: ['Huonomman kirjaimen tekijä lakaisee pajan viikon. Nappi ei ole ikinä sanonut vedolle ei.'],
          set: { rel: { nappi: 1 } }, line: 'Nappi voitti vedon. Tai ainakin Tero sanoi niin.',
          after: [['nappi', 'Viikon? KAKSI viikkoa! Ja pihan!'], ['tero', 'Mä en ymmärrä kirjaimista mitään. Mutta tuo vasemmanpuoleinen on iloisempi.'], ['', 'Vasemmanpuoleinen on Napin. Tero näki ikkunasta, kumpi on kumman, mutta sitä se ei kerro kenellekään.']] },
        { id: 'purkki', name: 'Jätä purkki pöydälle', short: 'HILJAA', color: '#e2d09e', body: ['Musta purkki laatikon viereen ja kotiin. Ei sanaakaan.'],
          set: { rel: { nappi: 1 } }, line: 'Purkki jäi pöydälle.',
          after: [['', 'Aamulla purkki on täsmälleen samassa paikassa. Laatikossa on yksi N. Sen vieressä on toinen, jonka joku on yrittänyt raaputtaa pois.'], ['tero', 'En mä mitään nähnyt. Mutta valot oli päällä yhteentoista.']] },
      ],
    },
    requires: { missions: ['sk-nappi-1', 'c2-03'] },
    reward: { money: 0, rep: 8 },
  },
  {
    id: 'sk-nappi-3', chapter: 2, type: 'luonnos', chain: 'nappi', ...S, title: 'Kuusi ännää', giver: 'nappi', district: 'haarala', spot: 'haarala-paja',
    brief: 'Yksi kirjain voi olla vahinko. Nappi haluaa tietää, onko se vahinko kuusi kertaa. Pajakoulun pöydällä on kaksi arkkia: sille N, sulle oman nimesi ensimmäinen kirjain, kuusi eri tyyliä kummallekin.',
    intro: [['nappi', 'Sovitaan, että tämä ei ole maalaamista! Tämä on piirtämistä. Pankkivirkailijatkin piirtää!'], ['raami', 'Pöytä on vapaa ja kynät on terässä. Kahvia on. Jättäkää se rauhaan.']],
    win: [
      ['', 'Napin arkilla on kuusi ännää. Viisi niistä on sama kirjain eri hatulla. Kuudes nojaa taaksepäin, niin kuin se nauraisi.'],
      ['nappi', 'Mistä toi yks tuli? Mä en tehnyt tota! Siis tein, mutta en tarkoittanut!'],
      ['raami', 'Ne viisi on jonkun toisen. Tuo on sun.'],
    ],
    lose: [['raami', 'Kuusi kertaa sama kirjain on yksi kirjain. Käännä sivu.'], ['nappi', 'Mulla meni viisi sivua! Älä kerro Terolle, ne oli sen tilauslomakkeita!']],
    requires: { missions: ['sk-nappi-2', 'c2-09'], tools: ['blackbook'] },
    params: { pages: 2, task: 'kirjain6', style: 'kirjain', minScore: 5 },
    reward: { money: 20, rep: 12, rel: { nappi: 1 } },
  },
  {
    id: 'sk-nappi-4', chapter: 3, type: 'battle', chain: 'nappi', ...S, title: 'Huonoin seinä ikinä', giver: 'nappi', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nappi haluaa maalata ensimmäisen kokonaisen seinänsä silloin, kun kukaan ei näe. Kello on kuusi aamulla, ja nuorisotalon pihassa on kaksi ihmistä ja yksi lokki. Kumpikin maalaa oman puolikkaansa. Voittajaa ei lasketa.',
    intro: [
      ['nappi', 'Säännöt! Kukaan ei naura! Joka nauraa, ostaa pullat! Koskee myös tota lokkia!'],
      ['', 'Lokki katsoo seinää. Se ei lupaa mitään.'],
      ['nappi', 'Kello pitää olla. Jos ei ole kelloa, mä ehdin miettiä, ja sitten mä lähden kotiin.'],
      ['nappi', 'Sä sait silloin meidän battlessa yli seitsemän. Mä en ole ajatellut sitä ollenkaan. Tänään.', { score: { 'c1-09': 7 } }],
    ],
    win: [
      ['', 'Nappi astuu taakse. Kirjaimia on neljä ja kokoja viisi, ja outline loppuu ennen viimeistä.'],
      ['nappi', 'Tää on kauhea. Tää on huonoin seinä, minkä mä oon ikinä nähnyt! Kato tota P:tä! Se on luovuttanut!'],
      ['', 'Sitten se nauraa niin, että lokki lähtee. Pullat menee Napin piikkiin. Seinästä se ottaa kuvan.'],
    ],
    lose: [['nappi', 'Siis sun puoli on huonompi kuin tämä? TÄMÄ?'], ['nappi', 'Uudestaan. Mä en halua olla paras näin.']],
    requires: { missions: ['sk-nappi-3', 'c3-01'] },
    params: { rival: 'nappi', limitMin: 10, mustWin: false, minScore: 5.5, wall: 'buff', seed: 8104 },
    estimateCans: [2, 3], consumes: G,
    reward: { money: 40, rep: 18, rel: { nappi: 1 } }, penalty: { money: 10, rep: 5 },
  },
  {
    id: 'sk-nappi-5', chapter: 3, type: 'apurina', chain: 'nappi', ...S, title: 'Tänään mä määrään', giver: 'nappi', district: 'haarala', spot: 'haarala-paja',
    brief: 'Nappi on suunnitellut seinän, jossa kaikki on kerrankin kohdallaan. Luonnos ja outline ovat sen. Se tarvitsee jonkun, joka osaa fillata ja olla hiljaa. Tänään apulainen olet sinä.',
    intro: [
      ['nappi', 'Mä teen reunat, sä fillaat! Jos sä menet yli, mä huudan! Mä huudan muutenkin, mutta silloin siihen on syy!'],
      ['', 'Luonnos on Teron tilauslomakkeen takana. Siinä on öljyisiä sormenjälkiä ja N, joka nojaa taaksepäin.'],
    ],
    win: [
      ['', 'Nappi vetää viimeisen valon ja laskee purkin. Se on hiljaa yksitoista sekuntia.'],
      ['nappi', 'Onko toi hyvä? Älä sano mitään. Toi on hyvä.'],
      ['raami', 'Kumpi teistä teki outlinen? Mä kysyn vaan, koska mä en löydä siitä mitään sanottavaa.'],
    ],
    lose: [['nappi', 'Toi filli tuli mun reunan päälle! Mä en huuda! Mä selitän kovaa!']],
    requires: { missions: ['sk-nappi-4', 'c3-04'] },
    params: { lesson: 'p3-block-color', with: 'nappi', minScore: 65, note: 'Filli saa mennä vähän reunan alle. Outline siivoaa sen, mutta outlinea ei siivoa kukaan.', skill: { taytto: 2 } },
    reward: { money: 20, rep: 15, rel: { nappi: 1 } },
  },
  {
    id: 'sk-nappi-6', chapter: 3, type: 'jury', chain: 'nappi', ...S, title: 'Kaksi ryhmää', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Nuorisotalon pajapäivä: yksitoista lasta, kaksikymmentä purkkia ja kaksi ohjaajaa. Sä maalaat mallin, ja sun ryhmä seuraa. Nappi saa ne loput, koska kukaan muu ei ehtinyt paikalle.',
    intro: [
      ['sanni', 'Yksitoista lasta, kaksikymmentä purkkia ja yksi vessa. Kysykää multa illalla, miten meni.'],
      ['nappi', 'Mä en osaa opettaa! Mä en osaa edes itse! Mitä mä niille sanon?'],
      ['sanni', 'Sano vaikka tuo.'],
      ['kajo', 'Mä en nouse tähän aikaan kenenkään muun takia. Ja kuka antoi tuolle pienelle mun termarin?', { crew: 'yovuoro' }],
      ['tilda', 'Mä toin lapsille sävykartan. Ne söi siitä mansikan.', { crew: 'savykartta' }],
      ['ruusu', 'Yksitoista lasta, kaksikymmentäkaksi kättä, kaksikymmentä hansikasta. Mä otan sen puuttuvan.', { crew: 'betonikukat' }],
    ],
    win: [
      ['nappi', 'Mä näytin niille sen kuvan! Siis sen kauhean seinän! Ne löysi siitä neljätoista virhettä! Mä olin laskenut yhdeksän!'],
      ['', 'Sun ryhmä seisoo suu auki sun seinän edessä. Napin ryhmä on maalissa korviin asti, ja aidassa on kuusi ännää, jotka kaatuu kuuteen suuntaan.'],
      ['sanni', 'Sun ryhmä katsoi, kun sä maalasit. Napin ryhmä maalasi.'],
    ],
    lose: [['sanni', 'Kaunis. Mutta yksi lapsi itkee, koska ei löydä siitä jiitä. Mehutauko ja uudestaan.']],
    requires: { missions: ['sk-nappi-5', 'c3-10'] },
    skills: { outline: 1, kirjain: 1 },
    params: { wall: 'buff', seed: 8106, minScore: 5.8, criteria: { muoto: 5.5 }, theme: 'Sana PAJA niin selvästi, että kahdeksanvuotias osaa piirtää sen perässä.', prove: ['outline'] },
    constraints: { timeMin: 18, minColors: 2, maxColors: 4 },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 60, rep: 24, rel: { sanni: 1, nappi: 1 } }, penalty: { money: 15, rep: 7 },
  },
  {
    // the extra one: the children run the jam, nothing waits for it
    id: 'sk-nappi-x', chapter: 4, type: 'jam', chain: 'nappi', ...S, title: 'Tarratuomarit', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Pajan lapset järjestävät oman jamin. Kaikki maalaavat sanan HAARALA, ja pisteet annetaan tarroina. Sääntöjä on kolmekymmentäyksi, ja niistä neljä koskee hevosia.',
    intro: [
      ['sanni', 'Ne teki tämän ihan itse. Mä vaan allekirjoitin luvan. Toivottavasti se oli lupa.'],
      ['nappi', 'Mä opetin niille kaiken, mitä mä osaan! Siihen meni kaksi iltapäivää!'],
      ['@crew', 'Mulla on ollut kovia tuomareita. Yksikään niistä ei ole jättänyt battlea kesken jäätelöauton takia.', { route: 'crew' }],
      ['mirja', 'Saisiko nuo säännöt meille? Kohta seitsemän on selvempi kuin kaupungin oma.', { route: 'muraali' }],
      ['aaro', 'Tarroja! Miksi mulla ei ole festivaalilla tarroja?', { route: 'valo' }],
      ['halla', 'Mä tulin vaan katsomaan. ...Kuka näistä antaa ne hevostarrat?', { route: 'puhdas' }],
    ],
    win: [['', 'Sun ruudussa on yhdeksän tarraa ja yksi puoliksi syöty.'], ['nappi', 'Mä sain kahdeksan! KAHDEKSAN! Ja yksi niistä on hevonen!']],
    lose: [['sanni', 'Raati haluaa nähdä uuden. Raati haluaa myös jäätelöä.']],
    requires: { missions: ['sk-nappi-6', 'c4-02'] },
    params: { wall: 'buff', seed: 8108, writers: ['nappi', 'sirkka', 'poro'], limitMin: 14, theme: 'HAARALA', place: 2, minScore: 6.5, level: 'rento' },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 70, rep: 24, rel: { sanni: 1 }, items: [{ label: 'Hevostarra' }, { cap: 'pinkfat', n: 1 }] }, penalty: { money: 15, rep: 7 },
  },
  {
    id: 'sk-nappi-7', chapter: 4, type: 'tilaus', chain: 'nappi', ...S, title: 'Kolmastoista avain', giver: 'raami', client: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami on raaputtanut Pajakoulun maalikaapin yläpuolelta kolmenkymmenen vuoden tarrat. Tilalle tulee nimi. Ei sun, eikä Raamin.',
    intro: [
      ['raami', 'Kolmekymmentä vuotta mä oon avannut tuon kaapin itse. Selkä on sitä mieltä, että riittää.'],
      ['raami', 'Se on pajalla neljään. Sen jälkeen se tulee tänne huutamaan jotain. Siihen mennessä seinässä lukee sen nimi.'],
      ['raami', 'Tee se niin kuin tekisit omasi.'],
    ],
    win: [
      ['nappi', 'Miksi tuolla lukee... Kuka tuon... Miksi se ännä nojaa just oikein?'],
      ['raami', 'Sulla on kaksitoista avainta. Tässä on kolmastoista. Tällä saa jopa oven auki.'],
      ['', 'Nappi ottaa avaimen molemmilla käsillä. Sitten kuuluu pieni molskahdus Raamin kahvipannusta.'],
      ['raami', 'No niin. Nyt siinä on ainakin jotain makua.'],
      ['nappi', 'Voisitko sä auttaa? Mun käsi ei mahdu tonne pannuun.', { picked: { 'sk-nappi-2': 'apu' } }],
      ['nappi', 'Veto! Mä saan sen ylös, ennen kuin sä lasket kymmeneen! Häviäjä lakaisee!', { picked: { 'sk-nappi-2': 'veto' } }],
      ['', 'Illalla kaapin ylähyllyllä on tyhjä musta purkki. Kyljessä on päivämäärä ja yksi N.', { picked: { 'sk-nappi-2': 'purkki' } }],
    ],
    lose: [['raami', 'Lukeeko tuossa PAPPI? Se huutaisi kummastakin, mutta eri syystä. Aikaa on vielä.']],
    requires: { missions: ['sk-nappi-6', 'c4-09'] },
    skills: { outline: 2, d3: 1 },
    params: { wall: 'blocks', seed: 8107, minScore: 6.3, criteria: { muoto: 6.0 }, theme: 'Sana NAPPI Pajakoulun seinään maalikaapin yläpuolelle. Ensimmäinen N saa nojata taaksepäin.', client: { name: 'Pajakoulu', wants: ['Sana NAPPI', 'Yhtä hyvä kuin sun oma nimi', 'Valmis ennen neljää'] } },
    constraints: { timeMin: 22, minColors: 3, maxColors: 6 },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 90, rep: 28, rel: { nappi: 2, raami: 1 }, flags: { nappiPalasi: true },
      items: [{ label: 'Kuva Napin huonoimmasta seinästä' }, { can: 'c106', n: 2 }],
      note: { id: 'sk-nappi', title: 'Huonoin seinä ikinä', text: 'Kuva, jonka Nappi antoi mulle. Takana lukee: tästä lähdettiin.', npc: 'nappi' } },
    penalty: { money: 22, rep: 8 },
  },
]);

// ---------- Buffaamaton tagi (Ratavarsi, chapters 2–5) ----------
// A palm-sized "HH" in the tunnel that every Monday crew goes around. Two hands made it, permit number one says only the two together may
// remove it, and they have never come. Who they are is NOT told here (the secret final does it): the coffee ring, the drawn "fishbone",
// the shared bun, Raami who does not walk into the tunnel and the steps "from the hill" are the only clues. Keep it that way.
registerNpc({ id: 'telamaki', name: 'Eino Telamäki', role: 'Eläkkeellä oleva maanantaimaalari', color: '#a9b0b6', bio: 'Maalasi tunnelin harmaaksi yhdeksäntoista vuotta. Sanoo, että harmaa on vaikein väri, koska sen pitää loppua johonkin.' });
registerChain({
  id: 'tagi', name: 'Buffaamaton tagi', district: 'ratavarsi', npc: 'mirja', color: '#7fd1ff', order: 20,
  text: 'Joka maanantai tunneli maalataan harmaaksi. Yhtä pientä tagia lukuun ottamatta.',
  blurb: 'Joka maanantai tunneli maalataan harmaaksi. Yhtä pientä tagia lukuun ottamatta.',
  missions: ['sk-tagi-1', 'sk-tagi-2', 'sk-tagi-3', 'sk-tagi-4', 'sk-tagi-5', 'sk-tagi-6', 'sk-tagi-7'],
});
registerMissions([
  {
    id: 'sk-tagi-1', chapter: 2, type: 'tarina', chain: 'tagi', ...S, title: 'Kämmenen kokoinen', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Maanantaiaamu tunnelissa. Seinää telataan puhtaaksi neljäkymmentä metriä, ja yksi kohta jää maalaamatta. Sama kohta kuin viime maanantaina. Ja sitä edellisenä.',
    params: {
      goal: 'Kysy Mirjalta, miksi yksi tagi jää aina seinään',
      scene: [
        ['', 'Kello on seitsemän. Viikon seinät katoaa telan alle yksi kerrallaan, vasemmalta oikealle.'],
        ['', 'Sitten tela pysähtyy. Betonissa on tagi, kämmenen kokoinen ja melkein ruskea. Tela kiertää sen siististi ja jatkaa matkaa.'],
        ['mirja', 'Niin. Se jää. Se on jäänyt joka maanantai niin kauan kuin mä oon ollut täällä töissä.'],
        ['mirja', 'Työohjeessa lukee: kierrä. Ei sitä, miksi. Se ohje on tehty kirjoituskoneella.'],
        ['', 'Kirjaimia on kaksi. H ja H. Tai sitten se on pätkä aitaa.'],
        ['mirja', 'Sä rullasit täällä kerran oman seinäsi itse. Sä kiersit tuon silloinkin. Huomasitko?', { picked: { 'c2-v1': 'buffaa' } }],
        ['mirja', 'Kaupunki tekee seinärekisteriä. Jokaiselle jäljelle tarvitaan omistaja. Mulla on yksi tyhjä rivi, ja se on tuo.'],
        ['mirja', 'Sä käyt täällä muutenkin. Kysele vähän. Mä panin määräpäiväksi ensi kevään.'],
      ],
      after: 'Mirjan rekisterissä on yksi tyhjä rivi. Nyt se on sun.',
    },
    requires: { missions: ['c2-02'] },
    reward: { money: 0, rep: 8, note: { id: 'sk-tagi-1', title: 'Tyhjä rivi', text: 'Tunnelissa on kämmenen kokoinen tagi, jonka jokainen maanantai kiertää. HH. Kukaan ei tiedä, miksi.', npc: 'mirja' } },
  },
  {
    id: 'sk-tagi-2', chapter: 2, type: 'luonnos', chain: 'tagi', ...S, title: 'Käsiala', giver: 'utu', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Utu katsoo pientä tagia neljä minuuttia sanomatta mitään. Sitten hän antaa sulle kynän ja pyytää kirjoittamaan oman nimesi kymmenen kertaa.',
    intro: [['utu', 'Kirjoita sun nimi. Kymmenen kertaa. Sitten mä sanon jotain.'], ['utu', 'Käsi tekee aina yhden asian samalla tavalla. Etsi se.']],
    win: [
      ['utu', 'Sun nimi kaatuu samaan suuntaan. Kymmenen kertaa kymmenestä. Kaikilla se menee niin.'],
      ['utu', 'Tunnelissa ensimmäinen H kaatuu eteen. Toinen kaatuu taakse.'],
      ['', 'Utu sulkee vihkon ja lähtee. Vasta kotimatkalla sä tajuat, mitä se sanoi. Niitä oli kaksi.'],
    ],
    lose: [['utu', 'Liian nopeasti. Sä mietit vielä, miltä se näyttää.'], ['utu', 'Kymmenen lisää.']],
    requires: { missions: ['sk-tagi-1', 'c2-04'], tools: ['blackbook'] },
    params: { pages: 2, task: 'tagi10', style: 'tagi', minScore: 5 },
    reward: { money: 20, rep: 12, rel: { utu: 1 } },
  },
  {
    id: 'sk-tagi-3', chapter: 3, type: 'tilaus', chain: 'tagi', ...S, title: 'Sekalaista', giver: 'leena', client: 'leena', district: 'ratavarsi', spot: 'rata-museo',
    brief: 'Rautatiemuseon arkistossa on laatikko, jonka kyljessä lukee TUNNELI, SEKALAISTA. Leena Hiekkala avaa sen, kun museon arkistovaunu saa nimen kylkeensä. Hänestä vaihtokauppa on reilu.',
    intro: [
      ['leena', 'HH? Rautatiellä se voisi olla höyryhuolto. Mutta tunnelissa ei ole koskaan huollettu höyryä. Siellä on huollettu korkeintaan polkupyöriä.'],
      ['leena', 'Laatikossa lukee sekalaista. Se on arkistossa ruma sana. Minä en ole avannut sitä.'],
      ['leena', 'Arkistovaunusta puuttuu kyltti. Sanon tämän vain tiedoksi.'],
    ],
    win: [
      ['', 'Laatikossa on avain, johon ei löydy lukkoa, valokuva ja kuitti: kaksi kahvia ja yksi pulla.'],
      ['', 'Kuvassa tunneli on uusi ja tyhjä. Ihmisiä ei näy. Seinällä on kaksi varjoa, ja toisella on kädessä purkki.'],
      ['leena', 'Kaksi kahvia, yksi pulla. Joku on jakanut sen. Kirjaan sen ylös.'],
    ],
    lose: [['leena', 'Vuonna viisikymmentäkaksi tällainen kyltti olisi palautettu maalarille postissa. Minä palautan sen vain suullisesti.']],
    requires: { missions: ['sk-tagi-2', 'c3-02'] },
    skills: { kirjain: 1, outline: 1 },
    params: { wall: 'wagon', seed: 8203, minScore: 5.8, criteria: { muoto: 5.8, pinta: 5.0 }, theme: 'Sana ARKISTO museovaunun kylkeen vanhan rautatiekyltin henkeen: suorat kirjaimet ja ohut reunaviiva.', client: { name: 'Rautatiemuseo', wants: ['Sana ARKISTO', 'Viininpunainen ja kerma', 'Kirjaimet suorassa kuin kiskot'] } },
    constraints: { timeMin: 18, requireColors: ['c111', 'g6'], maxColors: 4 },
    estimateCans: [3, 4], consumes: G,
    reward: { money: 70, rep: 26, rel: { leena: 1 }, note: { id: 'sk-tagi-3', title: 'Tunneli, sekalaista', text: 'Avain ilman lukkoa. Kuitti: kaksi kahvia, yksi pulla. Kuva, jossa on kaksi varjoa ja yksi purkki.', npc: 'leena' } },
    penalty: { money: 17, rep: 8 },
  },
  {
    id: 'sk-tagi-4', chapter: 3, type: 'mentori', chain: 'tagi', ...S, title: 'Mies joka kiersi', giver: 'telamaki', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Kannas tuntee miehen, joka tietää. Eino Telamäki maalasi tunnelin harmaaksi yhdeksäntoista vuotta ja kiersi saman tagin lähes tuhat kertaa. Tagista hän ei puhu, mutta reunoista puhuu.',
    intro: [
      ['kannas', 'Eino istuu tuolla penkillä. Kun siltä kysyy tagista, se ei kuule. Kysy reunoista.'],
      ['telamaki', 'Sanotaan, että harmaa on helppo väri. Niin sanoo se, jonka ei ole tarvinnut lopettaa sitä mihinkään.'],
      ['telamaki', 'Nykyään siihen vedetään välillä valkoista. Mä en ota siihen kantaa. Mä en nuku, mutta mä en ota kantaa.'],
    ],
    win: [
      ['telamaki', 'Noin. Nyt siinä on reuna, eikä siinä ole yhtään viivaa.'],
      ['telamaki', 'Ensimmäisenä maanantaina mulle annettiin tela ja sanottiin: kierrä se. Paperi on kaapissa, jos joku kysyy.'],
      ['telamaki', 'Kukaan ei kysynyt yhdeksääntoista vuoteen. Sä oot ensimmäinen.'],
    ],
    lose: [['telamaki', 'Ei se mitään. Mulla meni kaksi vuotta, ennen kuin reuna lakkasi tärisemästä.']],
    requires: { missions: ['sk-tagi-3', 'c3-08'] },
    params: { lesson: 'p2-cutback', lesson2: 't-cutback', minScore: 65, note: 'Reunan voi tehdä myös taustalla: vie taustaväri kiinni kirjaimeen, niin viiva terävöityy.', skill: { outline: 2 } },
    reward: { money: 0, rep: 15, rel: { telamaki: 1 } },
  },
  {
    // the extra one: the only spot nobody ever buffs is of course what Rosti wants
    id: 'sk-tagi-x', chapter: 4, type: 'battle', chain: 'tagi', ...S, title: 'Ikuinen paikka', giver: 'rosti', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Rosti on tajunnut, että tunnelissa on yksi kohta, jota ei ikinä maalata yli. Hän haluaa siihen oman taginsa. Kaksitoista minuuttia, ja voittaja päättää, kenen nimi seinään jää.',
    intro: [
      ['rosti', 'Kaikki muu katoaa maanantaina! Tuo ei! Tajuatko sä? Siinä mun nimi olisi ikuisesti!'],
      ['rosti', 'Siinä on nyt joku vanha töherrys. Se on niin pieni, että mun cap on isompi.'],
      ['', 'Raami seisoo tunnelin suulla kahvikuppi kädessä. Se ei tule sisään, vaikka sataa.'],
      ['raami', 'Toisen työn päälle ei mennä.'],
    ],
    win: [
      ['rosti', 'Okei, okei. Mä maalaan viereen.'],
      ['rosti', '...Kuinka kauas viereen?'],
      ['', 'Sä käännyt tunnelin suulle, mutta Raami on jo lähtenyt. Kuppi on kaiteella. Se on täynnä.'],
    ],
    lose: [['rosti', 'Voitin! Mä tulen heti, kun sade loppuu!'], ['', 'Sade ei lopu moneen päivään. Ratavarressa sitä pidetään merkkinä.']],
    requires: { missions: ['sk-tagi-4', 'c4-02'] },
    params: { rival: 'rosti', limitMin: 12, mustWin: true, wall: 'underpass', seed: 8208 },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 70, rep: 26, lossRep: 5, rel: { raami: 1 } }, penalty: { money: 17, rep: 8 },
  },
  {
    id: 'sk-tagi-5', chapter: 4, type: 'tilaus', chain: 'tagi', ...S, title: 'Lue tämä', giver: 'kannas', client: 'kannas', district: 'ratavarsi', spot: 'rata-kaappi',
    brief: 'Asemanseudun vanhasta sähkökaapista on viety virrat jo kauan sitten, ja avain on ollut hukassa vielä kauemmin. Leenan laatikon avain voisi sopia. Kannas haluaa silti, että kaappi maalataan ensin.',
    intro: [
      ['kannas', 'Tämä on ollut lukossa koko sen ajan, kun mä oon ollut täällä. Sitä ennen se oli lukossa mun edeltäjällä.'],
      ['kannas', 'Eino käski katsoa kaappiin. Mä kysyin, mihin kaappiin. Se sanoi, että siihen kaappiin.'],
      ['kannas', 'Mutta maalataan ensin. Tarkastaja tulee kahdelta, ja se tarkastaa vain ulkopuolen.'],
    ],
    win: [
      ['', 'Avain kääntyy. Oven sisäpuolella on muovitasku, ja siinä lukee isoilla kirjaimilla: LUE TÄMÄ. Muovia ei ole koskaan avattu.'],
      ['kannas', 'Lupa numero yksi, vuodelta yhdeksänkymmentäkuusi. Merkki jää seinään. Sen saa poistaa vain ne kaksi, jotka sen teki. Ja vain yhdessä.'],
      ['kannas', 'Allekirjoituksia on kaksi. Toisen päällä on kahvikupin jälki, ja toinen on piirtänyt nimensä tilalle kalanruodon.'],
    ],
    lose: [['kannas', 'Tarkastaja kysyi, onko tämä rikki. Mä sanoin, että se on taidetta. Se kirjoitti, että rikki.']],
    requires: { missions: ['sk-tagi-4', 'c4-05'] },
    skills: { pinta: 1, outline: 2 },
    params: { wall: 'kaappi', seed: 8205, minScore: 6.2, criteria: { pinta: 5.8 }, theme: 'Vanha sähkökaappi uuteen asuun: sana RATA tai radan merkkejä, ovi ja sivut samaa kuvaa.', client: { name: 'Ratavarren Asunnot', wants: ['Ovi ja sivut yhtenä kuvana', 'Vähintään kolme väriä', 'Valmis ennen kahta'] } },
    constraints: { timeMin: 22, minColors: 3, maxColors: 6 },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 100, rep: 28, rel: { kannas: 1 }, note: { id: 'sk-tagi-5', title: 'Lupa numero yksi', text: 'Vuosi 1996. Merkki jää seinään. Sen saavat poistaa vain ne kaksi, jotka sen tekivät, yhdessä. Allekirjoitukset: kahvikupin jälki ja kalanruoto.', npc: 'kannas' } },
    penalty: { money: 25, rep: 8 },
  },
  {
    id: 'sk-tagi-6', chapter: 5, type: 'valinta', chain: 'tagi', ...S, title: 'Tyhjä rivi', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Mirjan seinärekisteri menee painoon perjantaina. Sulla on taskussa kopio luvasta numero yksi, ja Mirjalla on kynä.',
    params: {
      goal: 'Päätä, mitä rekisteriin kirjoitetaan',
      ask: 'Mitä tyhjälle riville kirjoitetaan?',
      lead: 'Kolmesataa riviä on täynnä. Tämä on viimeinen.',
      scene: [
        ['', 'Mirja lukee luvan kahteen kertaan ja laskee sen pöydälle kuin se olisi märkä.'],
        ['mirja', 'Kaksi ihmistä saisi ottaa sen pois, jos ne tulisi yhdessä. Niillä on ollut siihen kolmekymmentä vuotta.'],
        ['mirja', 'Joko ne on unohtaneet koko paikan, tai sitten ne muistaa sen liian hyvin.'],
        ['', 'Sä näytit paperia myös Raamille. Raami katsoi kahvitahraa pitkään ja sanoi, että huonoa kahvia. Sitten se kysyi, onko sulla nälkä.', { rel: { raami: 4 } }],
        ['', 'Raamille sä et ole näyttänyt paperia. Sä meinasit. Sitten sä katsoit tahraa vielä kerran ja panit paperin takaisin taskuun.', { relBelow: { raami: 4 } }],
        ['mirja', 'No niin. Omistaja. Mitä mä siihen kirjoitan?'],
      ],
      options: [
        { id: 'tuntematon', name: 'Tuntematon', short: '?', color: '#9aa7b0', body: ['Rivi täyttyy, eikä kukaan tule kyselemään.'],
          set: { rel: { raami: 1 } }, line: 'Rekisterissä lukee: tuntematon.',
          after: [['mirja', 'Tuntematon. Sen kanssa voi elää. Sen kanssa täällä on eletty koko ajan.']] },
        { id: 'kaksi', name: 'Kaksi ihmistä', short: '2', color: '#e2d09e', body: ['Ei nimiä. Vain se, minkä tiedät varmasti.'],
          set: { rel: { mirja: 1 } }, line: 'Rekisterissä lukee: kaksi ihmistä.',
          after: [['mirja', 'Lomakkeessa on tilaa yhdelle nimelle.'], ['', 'Mirja ottaa viivoittimen ja piirtää toisen viivan. Kumpaankaan ei kirjoiteta mitään.']] },
        { id: 'tyhja', name: 'Jätä rivi tyhjäksi', short: '...', color: '#7fd1ff', body: ['Jos joku haluaa joskus täyttää sen itse, siinä on tilaa.'],
          set: { rel: { mirja: 1 } }, line: 'Rivi jäi tyhjäksi. Kynä jäi viereen.',
          after: [['mirja', 'Mulla ei ole ikinä ollut lomaketta, joka odottaa jotakuta.'], ['mirja', '...No. Nyt on. Mä jätän kynän esille.']] },
      ],
    },
    requires: { missions: ['sk-tagi-5', 'c5-03'] },
    reward: { money: 0, rep: 12 },
  },
  {
    id: 'sk-tagi-7', chapter: 5, type: 'jury', chain: 'tagi', ...S, title: 'Kierrä se', giver: 'mirja', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Mirja antaa sulle koko tunnelin viikoksi. Ehto on vanha ja löytyy luvasta numero yksi: pieni tagi jää seinään. Maalaa iso seinä, joka tekee sille tilaa.',
    intro: [
      ['mirja', 'Koko seinä, koko viikko. Kukaan muu ei ole varannut sitä, koska mä unohdin kertoa.'],
      ['halla', 'Tää paperi ei pelasta tunnelia. Mutta nyt mä tiedän, mitä me pelastetaan.', { route: 'puhdas' }],
      ['halla', 'Mä oon aina jättänyt sen ympärille tilaa. Mä luulin, että vain mä teen niin.', { not: { route: 'puhdas' } }],
      ['rosti', 'Mä maalasin viereen! Neljä metriä! Mirja mittasi!', { done: 'sk-tagi-x' }],
      ['telamaki', 'Mä tulin vaan katsomaan reunaa. Älkää välittäkö musta.'],
    ],
    win: [
      ['', 'Koko viikon ihmiset pysähtyy tunneliin. Ne katsoo ensin isoa seinää ja sitten sitä pientä.'],
      ['', 'Perjantaiyönä sataa. Aamulla lattialla on märkiä askelia, yhdet Haaralan suunnasta ja toiset mäeltä. Molemmat loppuu kolmen metrin päähän tagista, kumpikin omalle puolelleen.'],
      ['mirja', 'Rekisteri tuli painosta. Joku on vetänyt lyijykynällä viivan sanan tuntematon yli ja kirjoittanut viereen: melkein.', { picked: { 'sk-tagi-6': 'tuntematon' } }],
      ['mirja', 'Muistatko ne kaksi viivaa? Toisen päällä on nyt kahvikupin jälki. Toinen on vielä tyhjä.', { picked: { 'sk-tagi-6': 'kaksi' } }],
      ['mirja', 'Riville ei ole kirjoitettu mitään. Mutta kynä oli aamulla eri paikassa.', { picked: { 'sk-tagi-6': 'tyhja' } }],
      ['', 'Maanantaina tela on sun kädessä. Uusi poika osoittaa seinää ja kysyy, eikö tuo unohtunut.'],
      ['', 'Sä sanot saman kuin kaikki ennen sua. Kierrä se.'],
    ],
    lose: [['mirja', 'Iso seinä on komea, mutta se pieni hukkuu siihen. Sulla on vielä koko viikko.'], ['telamaki', 'Anna sille ilmaa. Reuna tarvitsee ilmaa.']],
    requires: { missions: ['sk-tagi-6', 'c5-08'] },
    skills: { sommittelu: 1, outline: 2 },
    params: { wall: 'underpass', seed: 8207, minScore: 6.9, criteria: { sommittelu: 6.6, muoto: 6.3 }, theme: 'Iso piece omalla nimelläsi. Jätä seinään yksi kämmenen kokoinen rauhallinen paikka, johon mikään viiva ei osu.', prove: ['outline', 'clean'] },
    constraints: { timeMin: 28, minColors: 4 },
    estimateCans: [5, 7], consumes: G,
    reward: { money: 160, rep: 40, rel: { mirja: 2, raami: 1 }, flags: { tagiRatkesi: true },
      items: [{ label: 'Kopio luvasta numero yksi' }, { cap: 'astrofat', n: 1 }],
      note: { id: 'sk-tagi', title: 'HH', text: 'Kaksi ihmistä, kaksi kättä ja yksi pulla. Vain ne kaksi saavat pyyhkiä sen pois, ja vain yhdessä. He eivät ole tulleet.', npc: 'mirja' } },
    penalty: { money: 40, rep: 12 },
  },
]);

// ---------- Kontin vastaus (Satama, chapters 3–6) ----------
// The container from c3-14 comes back with an answer on its other side. Ulappa writes with a dictionary, answers one question and asks
// another, and saves the player's own word (picked in sk-kontti-1) for the very last answer. The two never meet. Painted words are in capitals.
registerNpc({ id: 'ulappa', name: 'Ulappa', role: 'Vastaaja meren takaa', color: '#3fb8c9', bio: 'Maalaa luvallista satamamuuria meren toisella puolella. Kirjoittaa sanakirjan kanssa. Vastaa aina yhteen kysymykseen ja kysyy uuden.' });
const word = (id) => ({ picked: { 'sk-kontti-1': id } });
const wordTheme = (w) => `Sana ${w} ja kysymysmerkki koko kontin kylkeen. Kirjaimille varjo tai 3D yhteen suuntaan.`;
registerChain({
  id: 'kontti', name: 'Kontin vastaus', district: 'satama', npc: 'ulappa', color: '#3fb8c9', order: 30,
  text: 'Kontti palasi mereltä, ja joku on maalannut sen toiseen kylkeen vastauksen.',
  blurb: 'Kontti palasi mereltä, ja joku on maalannut sen toiseen kylkeen vastauksen.',
  missions: ['sk-kontti-1', 'sk-kontti-2', 'sk-kontti-3', 'sk-kontti-4', 'sk-kontti-5', 'sk-kontti-6', 'sk-kontti-7'],
});
registerMissions([
  {
    id: 'sk-kontti-1', chapter: 3, type: 'valinta', chain: 'kontti', ...S, title: 'Kontti tuli takaisin', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Kontti, jonka maalasit merelle, seisoo taas laiturilla. Jonnalla on rahtikirja kädessä ja ilme, jota rahtikirjassa ei ole.',
    params: {
      goal: 'Kierrä kontin ympäri ja päätä, mitä vastaat',
      ask: 'Minkä sanan lähetät takaisin?',
      lead: 'Yksi sana mahtuu. Kysymysmerkki perään, niin siihen on pakko vastata.',
      scene: [
        ['jonna', 'Rahtikirja. Lasti: kaksikymmentä tonnia sitruunoita. Vauriot: ei ole. Huomautukset: kyljessä tekstiä.'],
        ['jonna', 'Muistatko sen kuvan? Joku kuvasi sun konttia jossain kaukana. No. Nyt me tiedetään, kuka.'],
        ['jonna', 'Perämies sanoi, että siellä satamassa oli jono sun maalauksen edessä. Se luuli ensin, että ne jonottaa sitruunoita.', { score: { 'c3-14': 8 } }],
        ['', 'Toinen kylki oli tyhjä, kun laiva lähti. Nyt siinä on isoja sinisiä kirjaimia.'],
        ['ulappa', 'HYVÄ PÄIVÄ {tag}. MINUN SEINÄN TAKANA ON MERI. MITÄ ON SINUN SEINÄN TAKANA? TERVEISIN ULAPPA'],
        ['jonna', 'Se on kirjoitettu sanakirjan kanssa. Jokainen sana on oikein, ja kaikki seisoo vähän liian suorassa.'],
        ['jonna', 'Sama laiva lähtee takaisin torstaina. Mä en painosta. Mä vaan sanon, että torstaina.'],
      ],
      options: [
        { id: 'meri', name: 'MERI?', short: 'MERI', color: '#3fb8c9', body: ['Sama vesi molemmissa päissä. Ehkä.'],
          set: { rel: { ulappa: 1 } }, line: 'Kylkeen tulee sana MERI ja kysymysmerkki.',
          after: [['jonna', 'Siis sä kysyt mereltä, onko se meri. Mä tykkään tästä jo.']] },
        { id: 'koti', name: 'KOTI?', short: 'KOTI', color: '#ffb35c', body: ['Lyhyt sana, jota on vaikea löytää sanakirjasta.'],
          set: { rel: { ulappa: 1 } }, line: 'Kylkeen tulee sana KOTI ja kysymysmerkki.',
          after: [['jonna', 'Koti. Sille ei ole rahtikirjassa koodia. Mä laitan: muut tavarat.']] },
        { id: 'kahvi', name: 'KAHVI?', short: 'KAHVI', color: '#a9764a', body: ['Jos joku tulee käymään, sitähän siltä kysytään.'],
          set: { rel: { ulappa: 1 } }, line: 'Kylkeen tulee sana KAHVI ja kysymysmerkki.',
          after: [['jonna', 'Se on ainoa kysymys, jolla tässä satamassa on ikinä saatu mitään aikaan.']] },
      ],
    },
    requires: { missions: ['c3-14'] },
    reward: { money: 0, rep: 10 },
  },
  {
    id: 'sk-kontti-2', chapter: 3, type: 'jury', chain: 'kontti', ...S, title: 'Yksi sana merelle', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Kontti lähtee torstaina samaan satamaan. Kylkeen mahtuu yksi sana ja yksi kysymysmerkki, niin isosti, että sen lukee laiturilta, jolla et ole koskaan käynyt.',
    intro: [
      ['jonna', 'Mä kirjoitin rahtikirjaan: lasti, yksi sana. Satamavahti kysyi, paljonko se painaa.'],
      ['jonna', 'Mä sanoin, että se selviää perillä.'],
      ['kajo', 'Joku toisella puolella merta valvoo sun takia. Mä pidän siitä ihmisestä jo nyt.', { crew: 'yovuoro' }],
      ['tilda', 'Aurinko syö punaisen ensin, niin kuin jälkiruuan. Laita alle jotain, mikä kestää matkan.', { crew: 'savykartta' }],
      ['ruusu', 'Kontti on kuusi metriä. Mä jaoin sen jo sun kirjaimille. Kysymysmerkki saa loput.', { crew: 'betonikukat' }],
      ['raami', 'Kun kirjoittaa kauas, kirjoitetaan isosti. Ja vähän.', { crew: false }],
    ],
    win: [
      ['', 'Torstaina laiva irtoaa laiturista. Sun sana erottuu vielä, kun laivaa ei enää erota.'],
      ['jonna', 'Nyt odotetaan. Mä en ole hyvä siinä. Mä tein siitä listan.'],
    ],
    lose: [['jonna', 'Perämies luki sen ääneen. Se ei ollut sana millään kielellä, ja se mies osaa kuutta. Vielä kerran.']],
    requires: { missions: ['sk-kontti-1'] },
    skills: { d3: 1, kirjain: 1 },
    params: { wall: 'container', seed: 8302, minScore: 5.9, criteria: { muoto: 5.8 }, theme: 'Yksi sana ja kysymysmerkki koko kontin kylkeen. Kirjaimille varjo tai 3D yhteen suuntaan.', prove: ['d3'] },
    variants: [
      { when: word('meri'), params: { theme: wordTheme('MERI') } },
      { when: word('koti'), params: { theme: wordTheme('KOTI') } },
      { when: word('kahvi'), params: { theme: wordTheme('KAHVI') } },
    ],
    constraints: { timeMin: 18, minColors: 3, maxColors: 6 },
    estimateCans: [3, 5], consumes: G,
    reward: { money: 65, rep: 26, rel: { jonna: 1 } }, penalty: { money: 16, rep: 8 },
  },
  {
    id: 'sk-kontti-3', chapter: 4, type: 'mentori', chain: 'kontti', ...S, title: 'Viisi kuvaa ovessa', giver: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Kontti on taas laiturilla. Ulappa on vastannut, kysynyt ja maalannut oven sisäpuolelle viisi pientä kuvaa. Ne ovat ohje. Luultavasti.',
    intro: [
      ['jonna', 'Rahtikirja. Lasti: pumppuja, kolme polkupyörää ja yksi kysymys. Mä tein niille oman sarakkeen.'],
      ['ulappa', 'SINUN KYSYMYS ON HYVÄ. SIIHEN VASTAAN VIIMEISEKSI. OSAATKO ILLAN?'],
      ['jonna', 'Kuva yksi: joku vetää teippiä. Kuva kaksi: joku vetää lisää teippiä. Kuva kolme on joko aurinko tai appelsiini. Aloitetaan.'],
    ],
    win: [
      ['', 'Viides kuva on pelkkä peukalo. Sä luulit sitä virheeksi. Nyt sä tiedät, mitä se tarkoittaa.'],
      ['jonna', 'Siellä aurinko laskee mereen. Täällä se nousee siitä. Se on koko ajan jommankumman puolella.'],
    ],
    lose: [['jonna', 'Mä katsoin kuvaa kaksi nyt kolmannen kerran. Se irrottaa sen teipin paljon hitaammin.']],
    requires: { missions: ['sk-kontti-2', 'c4-01'] },
    params: { lesson: 'p3-iltaraidat', minScore: 62, note: 'Iltaraidat: teipit ensin, raidat vaakavedoin lämpimästä kylmään, teippi irti vasta lopuksi.', skill: { valine: 2 } },
    reward: { money: 0, rep: 18, rel: { ulappa: 1 } },
  },
  {
    id: 'sk-kontti-4', chapter: 4, type: 'tilaus', chain: 'kontti', ...S, title: 'Meidän ilta', giver: 'jonna', client: 'jonna', district: 'satama', spot: 'satama-kontti',
    brief: 'Ulappa kysyi, osaatko illan. Satamayhtiö maksaa vastauksen, koska kontti on alkanut kiinnostaa myös toimistossa. Kivisataman ilta raitoina, lämpimästä kylmään, ja oma nimesi päälle.',
    intro: [
      ['jonna', 'Toimisto kysyi, miksi yksi kontti käy koko ajan samassa satamassa. Mä sanoin, että se on asiakassuhde.'],
      ['@crew', 'Me tultiin pitämään teippiä. Viisi ihmistä ja yksi teippi. Kyllä tämä tästä.', { route: 'crew' }],
      ['mirja', 'Kaupungilla on neljä ystävyyskaupunkia. Yksikään niistä ei ole ikinä vastannut mihinkään.', { route: 'muraali' }],
      ['hovi', 'Kansainvälinen kontti! Siihen mahtuisi pieni logo. Ihan pikkujuttu.', { route: 'valo' }],
      ['jonna', 'Mä kirjasin sen logon. Se on kohdassa vauriot.', { route: 'valo' }],
      ['halla', 'Joku, joka ei tiedä, kuka sä oot. Ja vastaa silti. ...Maalaa se hyvin.', { route: 'puhdas' }],
    ],
    win: [
      ['', 'Iltavuoro jää katsomaan konttia. Trukkikuski sammuttaa moottorin, mitä se ei ole tehnyt kertaakaan työaikana.'],
      ['jonna', 'Mä kirjoitin lastiksi: ilta, yksi kappale. Toimisto ei kysynyt mitään.'],
    ],
    lose: [['jonna', 'Tuo on enemmän aamu. Kaunis aamu. Mutta siellä pyydettiin iltaa.']],
    requires: { missions: ['sk-kontti-3', 'c4-07'] },
    skills: { valine: 2, fade: 1 },
    params: { wall: 'container', seed: 8304, minScore: 6.4, criteria: { vari: 6.2 }, theme: 'Kivisataman ilta raitoina, lämpimästä väristä kylmään, ja oma nimesi sen päällä.', prove: ['mask'], client: { name: 'Satamayhtiö', wants: ['Vaakaraidat teipillä tai pahvilla rajattuina', 'Lämmin ylhäällä, kylmä alhaalla', 'Oma nimesi niin, että se tunnistetaan meren takana'] } },
    constraints: { timeMin: 24, minColors: 5 },
    estimateCans: [4, 6], consumes: G,
    reward: { money: 130, rep: 33, rel: { jonna: 1, ulappa: 1 } }, penalty: { money: 32, rep: 10 },
  },
]);
