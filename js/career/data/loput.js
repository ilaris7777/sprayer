// Endings of the career, the epilogue and New Game+. The route finales (rc-7-k, rm-7-k, rv-7-k, rp-7-k) give reward: { ending: true },
// and the first ending whose condition holds (lowest order) is stored for good. See docs/ura2-sopimus.md.
//   scene:    the moment itself, shown line by line on the ending screen (career/ending-view.js)
//   epilogue: what became of people. [npc | '', 'text', when]: the person is the heading, the text is told about them.
//             The ending's own lines come first, then the shared people below; the screen shows at most ten that hold.
//   line:     one sentence under the title. stamp: the word on the rubber stamp. wall/art: see career/ending-art.js
import { registerEnding } from '../world.js';
import './loput-jalkeen.js';
import './loput-salainen.js';
import './loput-uusi.js';

// ---------- what became of people (shared by every ending, conditions pick the variant) ----------
const RAAMI = [
  ['raami', 'Kertoo sinusta niille toyille, jotka eivät kysy. Ei koskaan niille, jotka kysyvät.', { rel: { raami: 7 } }],
  ['raami', 'Keittää edelleen. Kukaan ei ole korjannut keitintä.', { rel: { raami: 3 }, relBelow: { raami: 7 } }],
  ['raami', 'Sanoo, että olet hyvä. Sanoo sen kuin säätiedotuksen.', { relBelow: { raami: 3 } }],
];
const HALLA = [
  ['halla', 'Vaihtoi kerran puolta kadulla, kun tulit vastaan. Toisella kerralla ei enää vaihtanut.', { flag: 'paalleMaalattu' }],
  ['halla', 'Maalaa tiistaisin. Paikka sen vieressä on vapaa, eikä sitä ole tarvinnut varata.', { noFlag: 'paalleMaalattu', rel: { halla: 7 } }],
  ['halla', 'Nyökkää nykyään ensin.', { noFlag: 'paalleMaalattu', rel: { halla: 3 }, relBelow: { halla: 7 } }],
  ['halla', 'Käy katsomassa sinun seiniäsi silloin, kun luulee, ettet ole paikalla.', { noFlag: 'paalleMaalattu', relBelow: { halla: 3 } }],
];
const NAPPI = [
  ['nappi', 'Opettaa lauantaisin kuplakirjaimia. Kertoo jokaiselle voittaneensa sinut kerran. Se on melkein totta.', { flag: 'nappiPalasi' }],
  ['nappi', 'Korjaa pyöriä Terolla. Rungon alle, mihin kukaan ei katso, tulee aina pieni tagi.', { noFlag: 'nappiPalasi' }],
];
const PORUKKA = [
  ['kajo', 'Maalasi ensimmäistä kertaa päivällä. Sanoi, että siellä on kuuma ja liikaa ihmisiä.', { crew: 'yovuoro' }],
  ['tilda', 'Nimesi uuden sävyn sinun mukaasi. Se on vähän liian kirkas, ja siksi se on oikein.', { crew: 'savykartta' }],
  ['ruusu', 'Laski kaikki purkit yhteen. Ei kerro lukua kenellekään, mutta hymyilee sille.', { crew: 'betonikukat' }],
  ['', 'Crewiä ei tullut. Satamassa on silti aina yksi kuppi liikaa, ja se on siinä sinua varten.', { crew: false }],
];
const KAUPUNKI = [
  ['tuisku', 'Maalaa jossain muualla vasemmassa reunassa. Korteissa ei lue koskaan heippa.', { route: 'crew' }],
  ['jonna', 'Löysi vanhasta jamilistasta yhden nimettömän rivin. Kirjoitti siihen nimen. Sen oikean.', { flag: 'nimeton' }],
  ['', 'Merten takaa tuli kontti, jonka kyljessä oli pelkkä kysymysmerkki. Ulappa ei ole koskaan osannut lopettaa pisteeseen.', { flag: 'ulappaVastasi' }],
  ['pirkko', 'Myi vihkon loppuun ja jätti itselleen viimeisen. Siinä on kaksi painovirhettä, ja hän pitää niistä eniten.', { flag: 'pirkonKirja' }],
  ['leena', 'Museossa on uusi vitriini. Siinä on yksi lupalappu ja kahvitahra, jota ei saa pyyhkiä.', { flag: 'tagiRatkesi' }],
  ['kerttu', 'Otti tornista taas yhden kuvan samalta kiveltä. Siinä on ensimmäistä kertaa ihminen.', { flag: 'kertunKuva' }],
  ['myrsky', 'Kertoo kaikille, että vesitornin kylki oli myrskyn silmä. Väittää opettaneensa siihen nuolet.', { score: { 'c6-finale': 8.5 } }],
  ['', 'Sponsoreita ei tullut. Purkit on ostettu yksi kerrallaan, ja sen näkee hyllystä. Kaksi samaa ei ole koskaan ollut.', { sponsor: false }],
  ['', 'Sponsorin laatikko tulee joka kuun ensimmäinen päivä. Puolet siitä kävelee Pajakoulun hyllyyn.', { sponsor: true, noFlag: 'paalleMaalattu' }],
  ['pilkku', 'Täytti viisitoista ja ilmoitti olevansa nyt vanha.', { flag: 'oppilas' }],
  ['tahka', 'Nukkuu aamuisin pitkään. Sanoo, että kruunu oli enimmäkseen aikaisia aamuja.', { done: 'c7-07' }],
  ['kiisu', 'Sai ensimmäisen oman oppilaan. Kumpikaan ei ole hiljaa.'],
];
const people = (...own) => [...own, ...PORUKKA, ...NAPPI, ...HALLA, ...RAAMI, ...KAUPUNKI];

// ---------- the endings ----------
registerEnding({
  id: 'kerros', order: 1, name: 'Ensimmäinen kerros', secret: true, when: { flag: 'ensimmainenKerros' }, color: '#f5c518', stamp: '1996',
  line: 'Kaksi haaraa, yksi jalka.',
  scene: [
    ['', 'Vesitornin sisäseinä muistaa enemmän kuin ulkoseinä.'],
    ['', 'Siinä lukee HÖYRY. Vasen puoli kallistuu vähän vasempaan, oikea vähän oikeaan. Keskimmäinen kirjain pitää molemmista kiinni.'],
    ['kerttu', 'Talvella tähän tiivistyy taas vesi. Sitten nähdään, mitä se tykkää.'],
    ['tahka', 'Mä en buffannut sitä silloin. Mä maalasin päälle, kun mä voitin. Se on eri asia.'],
    ['raami', 'Ei se ole eri asia.'],
    ['', 'Jossain ylhäällä tippuu vettä. Kerttu laskee pisaroita. Se on hänen työnsä.'],
    ['raami', 'Mutta se on ok.'],
    ['tahka', 'Sä sanoit silloin mulle yhden sanan. Hieno. Mä olen miettinyt kolmekymmentä vuotta, mitä sä tarkoitit.'],
    ['raami', 'Se oli hieno.'],
    ['', 'Tähkä katsoo pitkään lattiaa. Sitten hän kaataa termarista kolme kuppia ja ottaa itse sen, jossa on halkeama.'],
    ['raami', 'Mä avasin Pajakoulun, koska mulla ei ollut enää ketään, kenen kanssa maalata.'],
    ['raami', 'Nyt siellä on joka päivä joku. Mä en ole tainnut kertoa sulle, että se toimi.'],
    ['', 'Raami ojentaa avaimen. Se on katkennut joskus ja korjattu teipillä, ja teipissä lukee PAJA.'],
    ['raami', 'Katso, ettei kukaan joudu maalaamaan yksin, jos se ei halua. Muuta siinä hommassa ei ole.'],
    ['', 'Avain on lämmin. Se on ollut taskussa koko päivän.'],
    ['raami', 'Ja keittimeen ei kosketa.'],
  ],
  epilogue: [
    ['raami', 'Jäi eläkkeelle maanantaina. Tuli tiistaina Pajakoululle katsomaan, miten eläke sujuu.'],
    ['tahka', 'Hakee Raamin kahville joka torstai. He eivät puhu mitään. Se on eri hiljaisuus kuin ennen.'],
    ['kerttu', 'Mittasi huoltokäytävän kosteuden ja kirjoitti lomakkeeseen: kunnossa. Pienemmällä alle: kaunis.'],
    ['', 'Tunnelin pieni HH on edelleen paikallaan. Kaksi ihmistä kävi sen luona telan kanssa ja toi telan puhtaana takaisin.', { flag: 'tagiRatkesi' }],
    ['', 'Pumppaamon ensimmäisen kuvan alla luki kaksi kättä. Joku on korjannut sen kolmeksi.', { flag: 'kertunKuva' }],
    ...PORUKKA, ...NAPPI, ...HALLA, ...KAUPUNKI.filter(([n]) => !['tahka', 'kerttu'].includes(n)),
  ],
});
registerEnding({
  id: 'kaksi', order: 2, name: 'Kaksi kuningasta', when: { rel: { halla: 8 }, flag: 'hallaKutsuttu', noFlag: 'paalleMaalattu' }, color: '#7fd1ff', stamp: 'KAKSI KYLKEÄ',
  line: 'Kumpi teistä on kuningas? Riippuu kellonajasta.',
  scene: [
    ['', 'Vesitornissa on kaksi kylkeä, ja nyt molemmissa on nimi.'],
    ['', 'Aamulla aurinko osuu sinun puolellesi. Illalla Hallan. Kukaan ei sopinut siitä. Torni vain sattuu seisomaan niin päin.'],
    ['kerttu', 'Mä jouduin tekemään uuden lomakkeen. Avaimen haltija, ja sen alla toinen rivi.'],
    ['tahka', 'Mä maalasin molemmat kyljet itse joka kerta. Ei tullut mieleenkään, että toisen voisi antaa pois.'],
    ['kiisu', 'Kumpi teistä on nyt se kuningas?!'],
    ['halla', 'Riippuu kellonajasta.'],
    ['@crew', 'Me tehtiin teille kyltti. Molemmat nimet. Aakkosjärjestyksessä, ettei tule riitaa.', { route: 'crew' }],
    ['mirja', 'Postikorttiin mahtuu vain yksi kylki. Mä tilasin kaksi korttia. Se ei ole budjetissa.', { route: 'muraali' }],
    ['aaro', 'Mä valaisen pohjoisen! Kukaan ei ole ikinä valaissut pohjoista!', { route: 'valo' }],
    ['utu', 'Tunnelissa te ette puhunut mitään. Täällä te ette puhu mitään korkeammalla.', { route: 'puhdas' }],
    ['raami', 'Kylmä sivu ja lämmin sivu. Mä olen odottanut tuota vitsiä siitä asti, kun Kerttu haki toisen avaimen.'],
    ['halla', 'Se ei ollut hyvä.'],
    ['', 'Halla nauraa silti. Se on lyhyt ääni, ja heti sen jälkeen hän katsoo muualle.'],
    ['', 'Sade alkaa. Vesi juoksee kummankin työn yli samaan kouruun.'],
    ['halla', 'Tiistaina?'],
    ['', 'Tiistaina.'],
  ],
  epilogue: people(
    ['kerttu', 'Vie turistit tornille kahdesti päivässä. Kumpikin ryhmä luulee nähneensä sen paremman puolen.'],
    ['', 'Halla ei ole ottanut kylkeään puheeksi kertaakaan. Hän kiertää työmatkallaan mäen kautta. Se on kaksi kilometriä pidempi.'],
  ).filter(([n, , w]) => !(n === 'halla') && !(n === 'kerttu' && w)),
});
registerEnding({
  id: 'kultainen', order: 3, route: 'valo', name: 'Kultainen häkki', when: { flag: 'paalleMaalattu' }, color: '#d8ac3a', stamp: 'UUSITTU',
  line: 'Kaikki tietävät, miltä sun työt näyttää.',
  scene: [
    ['', 'Kaupunki on täynnä sun kuvia. Yksikään niistä ei ole sun.'],
    ['', 'Ne on painettu hyvin. Kulta on juuri oikea kulta. Bussi ajaa ohi, ja sen kyljessä on kirjain, jonka keksit kerran yöllä keittiön pöydän ääressä.'],
    ['hovi', 'Sopimus uusittiin. Sun ei tarvitse tehdä mitään. Se on tässä se kaunein kohta.'],
    ['', 'Uuden studion ikkuna on koko seinän levyinen. Siitä näkee palomuurin. Kaihtimet kuuluvat hintaan.'],
    ['', 'Hyllyssä on neljäkymmentä täyttä purkkia värijärjestyksessä. Yhdessäkään ei ole sormenjälkiä.'],
    ['pilkku', 'Hei, mulla on sun kynä! Siis se, jossa on sun kuva. Se kirjoittaa ihan ok.'],
    ['raami', 'Mä näin sut kaupassa. Maitopurkissa. Mä ostin sen maidon.'],
    ['raami', 'Se oli ihan hyvää maitoa.'],
    ['aaro', 'Kaikki rakastaa niitä kuvia. Niin. Kaikki rakastaa niitä.'],
    ['', 'Hallalta ei tule mitään. Numero on edelleen sama. Olet tarkistanut.'],
    ['hovi', 'Onko sulla kaikki hyvin? Mä kysyn ihan ihmisenä. Mulla on kymmenen minuuttia.'],
    ['', 'Illalla nostat kaihtimet. Muuri on kultainen, ja kun aurinko laskee tarpeeksi alas, kullan alta kuultaa sininen.'],
    ['', 'Sen näkee täältä hyvin.'],
  ],
  epilogue: people(
    ['hovi', 'Muistaa edelleen syntymäpäiväsi. Se on kalenterissa kampanjan vieressä.'],
    ['aaro', 'Kysyy joskus, milloin maalaat taas. Vaihtaa puheenaihetta ennen kuin ehdit vastata.'],
    ['', 'Palomuurin vuokra päättyy syksyllä. Kukaan ei ole vielä kysynyt, mitä siihen tulee.'],
  ),
});
registerEnding({
  id: 'crew', order: 10, route: 'crew', name: 'Crewin kruunu', color: '#7fd1ff', stamp: 'KUUSI NIMEÄ',
  line: 'Kysyttiin, kuka teistä on kuningas. Jokainen osoitti jotakuta toista.',
  scene: [
    ['', 'Tornin juuressa lukee yhden sijaan kuusi nimeä. Ylhäältä niitä ei näe. Ne on tehty luettaviksi maasta.'],
    ['', 'Seitsemännessä kohdassa on yksi harmaa viiva. Se on täysin suora. Vieressä lukee lyijykynällä: kiitos paikasta.', { flag: { hlnPaikka: 'jaettu' } }],
    ['', 'Seitsemäs kohta on tyhjä. Joku käy pyyhkimässä siitä pölyt. Sora sanoo, ettei tiedä asiasta.', { flag: { hlnPaikka: 'kielletty' } }],
    ['kerttu', 'Valot sammuu kymmeneltä. Mä voin unohtaa ne. Mä unohdan kesäisin paljon asioita.'],
    ['kajo', 'Kahvia on. Termari vuotaa vähän. Se on aina vuotanut.', { crew: 'yovuoro' }],
    ['tilda', 'Tuo sininen on mustikkaa. Eilen se oli vielä luumua. Maali tietää, milloin on valmis.', { crew: 'savykartta' }],
    ['ruusu', 'Kuusi nimeä, neljätoista purkkia, yhdet rikkinäiset tikkaat. Mä olen laskenut huonompiakin päiviä.', { crew: 'betonikukat' }],
    ['kiisu', 'Portilla kysyttiin, kuka teistä on se kuningas! Ja kaikki osoitti eri ihmistä!'],
    ['halla', 'Me oltiin neljä. Kylkeen maalattiin silti aina yksi.'],
    ['jonna', 'Mä tein ensi kevään listan valmiiksi. Siinä on yksi rivi: kysy niiltä.'],
    ['', 'Vasemmassa reunassa on pieni merkki, jota kukaan ei ole selittänyt turisteille.'],
    ['', 'Puhelin värähtää. Tuiskulta tulee kuva: bussin huurteinen ikkuna ja siihen sormella piirretty kruunu. Ei viestiä. Ei heippaa.'],
    ['', 'Kello on yksitoista. Valot palavat yhä. Kerttu on unohtanut ne.'],
    ['@crew', 'Huomenna yhdeksältä kontilla. Sä tuot pullat. Kuninkaalla ei ole erivapauksia.'],
    ['', 'Lähdette alas kaikki yhtä aikaa. Kukaan ei jää viimeiseksi, koska jokainen odottaa toista.'],
  ],
  epilogue: people(
    ['jonna', 'Nukkui jamiaamuna yhdeksään. Soitti silti ja kysyi, onko vessapaperia. Oli.'],
    ['sora', 'Varaa seiniä edelleen. Nykyään niissä on yksi viiva, ja joskus kaksi.', { flag: { hlnPaikka: 'jaettu' } }],
    ['sora', 'Varasi yhden seinän ja jätti sen tyhjäksi. Kukaan ei valittanut. Se oli oikeastaan aika kaunis.', { flag: { hlnPaikka: 'kielletty' } }],
  ),
});
registerEnding({
  id: 'muraali', order: 10, route: 'muraali', name: 'Kaupungin käsiala', color: '#9be564', stamp: 'VIISI MILLIÄ',
  line: 'Kun kaupunki kirjoittaa nimensä, se tekee sen sun kädellä.',
  scene: [
    ['', 'Kun kaupunki pyytää jotakuta kirjoittamaan nimensä, se pyytää sua.'],
    ['', 'Ensimmäinen bussi kääntyy kulmasta. Sen kyljessä, sen pysäkillä ja sen aikataulussa on sinun kirjaimesi.'],
    ['', 'Satamassa lukee SATAMA. Torilla lukee TORI. Kukaan ei pysähdy lukemaan, ja kaikki löytävät silti perille.'],
    ['mirja', 'Kansiossa ei ole enää yhtään tyhjää sivua. Mä jouduin hakemaan toisen kansion. Mä en ole ennen joutunut.'],
    ['sanni', 'Kolmosluokka tunnistaa sun A-kirjaimen mistä vaan. Ne sanoo, että sillä on kypärä päässä.'],
    ['pirkko', 'Käsiala on tapa olla paikalla vielä silloinkin, kun on itse mennyt kotiin.'],
    ['varis', 'Mä ajoin kaupungin läpi ilman radiota ja luin kylttejä. Mulla meni oma liittymä ohi.', { flag: { varisRatkaisu: 'haastettu' } }],
    ['varis', 'Mun oma kyltti on nyt piirretty käsin. Se on vähän vino. Asiakkaat kysyy, kuka sen teki.', { flag: { varisRatkaisu: 'opetettu' } }],
    ['', 'Vanha mies pysähtyy entisen raitiovaunupysäkin kohdalle. Hän lukee kyltin ääneen, nyökkää ja jatkaa matkaa.'],
    ['raami', 'Mä opetin sulle yhden tagin. Sä teit siitä aakkoset.'],
    ['mirja', 'Yksi juttu vielä. Kylttien alalaitaan kuuluu tekijän nimi. Viiden millin kirjaimilla.'],
    ['', 'Menet polvillesi jalkakäytävälle, että näet sen.'],
    ['mirja', 'Onko se liian pieni?'],
    ['', 'Ei ole.'],
  ],
  epilogue: people(
    ['mirja', 'Sai budjettiin rivin nimeltä seinät. Ennen se oli kohdassa muut menot.'],
    ['varis', 'Laskee tarjoukset nykyään itse. Ne ovat vähän kalliimpia ja paljon parempia.', { flag: { varisRatkaisu: 'haastettu' } }],
    ['varis', 'Möi projektorin. Osti samalla rahalla kyniä ja yhden vapaapäivän.', { flag: { varisRatkaisu: 'opetettu' } }],
    ['sanni', 'Koulun pihalla on edelleen kissa kypärä päässä. Se on pidempi kuin koulu.'],
  ),
});
registerEnding({
  id: 'valo', order: 10, route: 'valo', name: 'Valon nimi', color: '#ff2d95', stamp: 'EI LOGOJA',
  line: 'Yksi sana, eikä mitään sen vieressä.',
  scene: [
    ['', 'Pääseinä syttyy, ja sen alla lukee vain yksi sana.'],
    ['aaro', 'Mä pyysin niitä ottamaan logot pois. Kaikki. Mun omankin. Mulla tärisi kädet, kun mä painoin lähetä.'],
    ['', 'Torilla on neljätuhatta ihmistä ja yksi hetki, jona kukaan ei nosta puhelinta.'],
    ['hovi', 'Se on kaunis. Mä en nyt tarkoita sillä mitään. Se on vaan kaunis.'],
    ['', 'Hovi seisoo ilman esitettä. Hän ei oikein tiedä, mitä käsille tehdään.'],
    ['halla', 'Mun piece on vielä palomuurissa. Mä kävin katsomassa ensin sen ja sitten tämän.', { flag: 'eiPaalle', noFlag: 'hallaTelineet' }],
    ['halla', 'Mä rakensin tätä lavaa viisi syksyä. Tänään mä katsoin sitä ensimmäistä kertaa edestä.', { flag: 'hallaTelineet' }],
    ['pilkku', 'Toi sana on sun nimi! Mä tunsin sen jo takaapäin!'],
    ['raami', 'Kalliit lamput. Mä näin tuon saman ilman niitä. Haaralassa, kun sä harjoittelit ekaa kirjainta ja luulit, että mä luen lehteä.'],
    ['', 'Kello yksi valot sammuvat yksi kerrallaan. Viimeisenä sammuu se, joka osuu nimeen.'],
    ['aaro', 'Mä en koskenut siihen. Se sammui itse. Mä vannon.'],
    ['', 'Seinä jää pimeään. Nimi on siinä yhä. Sen tietää, vaikka sitä ei näe.'],
  ],
  epilogue: people(
    ['aaro', 'Osti kotiin yhden himmeän lampun. Istuu sen alla ja sanoo, että tämä on jatkokehitystä.'],
    ['hovi', 'Lähetti kukkia ilman korttia. Se oli hänen mielestään iso ele, ja se olikin.', { flag: { hoviLogo: 'ei' } }],
    ['hovi', 'Kysyi luvan ennen viimeistä kuvaa. Ensimmäistä kertaa. Sanoi, että se tuntui oudolta.', { flag: { hoviLogo: 'kylla' } }],
    ['', 'Kännykkäkuvissa seinä on aina vähän tärähtänyt. Kaikki sanovat, että se piti nähdä itse.'],
  ),
});
registerEnding({
  id: 'tunneli', order: 10, route: 'puhdas', name: 'Tunnelin vartija', color: '#e2d09e', stamp: 'MAANANTAI',
  line: 'Maanantai on nyt tavallinen päivä.',
  scene: [
    ['', 'Maanantaina kukaan ei tule buffaamaan.'],
    ['', 'Kello seitsemän kuuluu auto. Se ajaa ohi.'],
    ['halla', 'Mä heräsin silti viideltä.'],
    ['', 'Halla on lakaissut tunnelin. Se oli jo puhdas.'],
    ['halla', 'Mä olen ollut vihainen maanantaille kymmenen vuotta. Mä en tiedä, mitä mä nyt teen sillä päivällä.'],
    ['sillankorva', 'Asia on ratkaistu toistaiseksi. Toistaiseksi on valtuuston pisin aikamääre.'],
    ['sillankorva', 'Kesäaukiolon on todettu jatkuvan myös helmikuussa.', { flag: { tunneliSopu: 'kesa' } }],
    ['sillankorva', 'Mainosnäytöt on sijoitettu varastoon. Ne ovat siellä päällä. Kukaan ei löydä katkaisijaa.', { flag: { tunneliSopu: 'ei' } }],
    ['', 'Hän kävelee läpi keskeltä, hitaasti, ja lukee molemmat puolet.'],
    ['utu', 'Vieraskirja tuli täyteen. Mä toin uuden. Siinä on vähän paksumpi paperi.'],
    ['kiisu', 'Onks tää nyt voitettu? Mihin mä laitan kaiken tän energian?!'],
    ['halla', 'Mun eka on tuolla alimmaisena. Neljäkymmentä kerrosta. Mä en enää tarvitse sitä esiin.'],
    ['', 'Halla istuu kynnykselle ja kaivaa laukusta termospullon. Siinä on kahvia.'],
    ['halla', 'Raami pakotti. Se on hirveää.'],
    ['', 'Juotte sen puoliksi.'],
  ],
  epilogue: people(
    ['sillankorva', 'Kävelee tunnelin läpi joka aamu ja sanoo sitä oikotieksi. Se on kolmesataa metriä pidempi.'],
    ['mirja', 'Siirsi maanantain pesuauton asemalle. Kuski kysyi, onko hän tehnyt jotain väärin.'],
    ['utu', 'Kirjoitti uuden vieraskirjan ensimmäiselle sivulle päivämäärän. Muuta ei tarvittu.'],
  ),
});
