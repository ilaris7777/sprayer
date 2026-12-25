// "Kaupungissa tapahtui": the items of Kivisataman Kaiku, the paper on the hub. Data only, used by clock.js.
//   [id, headline, text, when, more]   when: condition (cond.js), more: { near: missionId (only within some jobs of it), on: (x) => bool }
//   x: { last: {...} the last job, monday, buff: [works washed since the last paper], claim, claimEnd: 'won'|'kept', rival: { id, w, l, s, last }, streak, stats }
//   tokens of text.js and: {tyo} {paikassa} {pisteet} {buffattu} {buffatut} {kilpailija} {kilpailijan} {voitot} {tappiot} {varaaja} {varaus}
// An item is printed once in a career. Every kind has its own list; clock.js picks one to three of different kinds.
const on = (f) => ({ on: f }), near = (id, n) => ({ near: id, ...(n ? { jobs: n } : {}) });
const washed = (spot) => ({ spot, ...on((x) => x.buff.some((w) => w.spot === spot)) }); // {buffattu} is a work of this wall

// ---------- Monday ----------
const buff = [
  ['b-tunneli', 'Tunneli taas valkoinen', 'Telat kävivät maanantaina. Työstä ”{buffattu}” jäi kuva, muisto ja vähän väriä lattiaan.', { chapter: 2 }, washed('rata-tunneli')],
  ['b-nuta', 'Nuorisotalo vaihtoi paitaa', 'Vuoroseinä telattiin. Sanni pyyhki pölyt vuorolistasta ja teroitti kynän.', null, washed('haarala-nuta')],
  ['b-kontti', 'Kontit palasivat harmaiksi', 'Satamassa telattiin konttirivi. Lokit istuivat jonossa ja odottivat, että oma paikka kuivuu.', { chapter: 3 }, washed('satama-kontti')],
  ['b-evaat', 'Telaaja kysyi tekijää', 'Buffausvuoron telaaja söi eväät erään seinän edessä ennen kuin aloitti. ”Kiireessä ei tule hyvää harmaata”, hän perusteli.', null, on((x) => x.buff.some((w) => w.score >= 6.5))],
  ['b-savy', 'Harmaalle uusi sävy', 'Kaupunki on vaihtanut buffausmaalin. Uusi sävy on nimeltään harmaa. Vanha oli harmaa.', { chapter: 2 }, on((x) => x.monday)],
  ['b-varsi', 'Maanantai jatkui tiistaina', 'Telan varsi katkesi kesken buffauksen. Mirja teippasi sen ja jatkoi. Teippi jäi seinään, ja siitä pidettiin.', { chapter: 2 }, on((x) => x.monday)],
  ['b-kerros', 'Kaksi senttiä taidetta', 'Tunnelin seinä on kasvanut maalista kaksi senttiä kymmenessä vuodessa. Pyörätie kapenee, mutta kauniisti.', { chapter: 2 }, on((x) => x.monday)],
  ['b-kysymys', 'Lukija kysyy maanantaista', 'Miksi hyvä työ telataan pois? Mirja Saarela vastaa: ”Jotta seuraava mahtuu.” Lukija kysyy, milloin seuraava tulee.', { chapter: 2 }, on((x) => x.buff.length > 0)],
  ['b-lista', 'Telaajat tervehtivät', 'Buffauslistalla on jo {buffatut} työtä samalta nimeltä. Telaajat ovat alkaneet moikata sille kadulla.', { buffed: 8 }, on((x) => x.monday)],
  ['b-ruutu', 'Joku pelasti palan', 'Telauksen alta löytyi teipattu ruutu, kämmenen kokoinen. Siinä näkyy yksi kulma työstä ”{buffattu}”. Kukaan ei tunnusta.', { cityWeek: 4 }, on((x) => x.buff.length > 0)],
  ['b-lapsi', 'Huomio telausvuorossa', 'Pieni poika kysyi telaajalta, onko seinä nyt valmis. Telaaja mietti asiaa kahvitauon verran ja sanoi, että ei ikinä.', { cityWeek: 3 }, on((x) => x.monday)],
];

// ---------- what you did ----------
const sina = [
  ['s-eka', 'Uusi nimi nuorisotalolla', 'Haaralan seinässä lukee nyt {tag}. Sannin mukaan luvat ovat kunnossa ja kirjaimet melkein.', null, near('c1-05', 5)],
  ['s-ovi', 'Rullaovi sai ilmeen', 'Teron pyöräpajan ovi on nyt sinivalkoinen. Kaksi ihmistä on jo tuonut sinne purjeveneen.', null, near('c1-10', 6)],
  ['s-seinapaiva', 'Seinäpäivä keräsi korttelin', 'Haaralassa syötiin sata makkaraa ja katsottiin yhtä seinää. Makkarat loppuivat ensin.', null, near('c1-13', 5)],
  ['s-vaunu', 'Museovaunu näyttää lähtevän', 'Vaunu ei liiku, mutta nyt se näyttää siltä, että voisi. Leena Hiekkala on käynyt varmistamassa jarrut.', null, near('c2-06', 8)],
  ['s-aita', 'Aita, jonka ohi ei kävellä', 'Ratavarren työmaa-aita kerää katsojia. Rakennuttaja miettii, kannattaako taloa enää rakentaa sen eteen.', null, near('c2-11', 8)],
  ['s-pitka', 'Tunnelin pitkä seinä valmis', 'Uuden seinän ohi pyöräilee yhdessätoista sekunnissa. Kävellen siihen menee koko iltapäivä.', null, near('c2-finale', 6)],
  ['s-pk', 'Pääkontti nousi pystyyn', 'Satama Jamin pääkontti näkyy lautalle asti. Kapteeni vilkutti ensimmäisen kerran kahteenkymmeneen vuoteen.', null, near('c3-finale', 6)],
  ['s-paaty', 'Kutomon pääty puhuttaa', 'Sata vuotta vanha tiiliseinä sai uuden kerroksen. Talon vanhin vuokralainen sanoo, että se on ”vihdoin valmis”.', null, near('c4-05', 8)],
  ['s-panimo', 'Panimon seinä kiehuu', 'Kallioportin pihaseinää käydään katsomassa myös ilman janoa. Ossi pitää tilannetta huolestuttavana ja kauniina.', null, near('c4-finale', 6)],
  ['s-festari', 'Torikatu ei nukkunut', 'Valofestivaalin pääseinä paloi aamuneljään. Tori oli täynnä ihmisiä, joiden piti olla vain ohikulkumatkalla.', null, near('c5-finale', 6)],
  ['s-kesken', 'Seinä jäi odottamaan', 'Eräs työ jäi kesken {paikassa}. Seinä ei pahastunut. Seinät ovat hyviä odottamaan.', null, on((x) => x.last?.unfinished && x.last.painted)],
  ['s-hylky', 'Raati jatkoi bussissa', 'Tuomaristo hylkäsi työn ”{tyo}” ja puhui siitä silti koko kotimatkan. ”Siinä oli jotain”, yksi tuomareista myöntää.', null, on((x) => x.last && !x.last.ok && !x.last.unfinished && x.last.painted)],
  ['s-uusinta', 'Toinen kerta kannatti', '”{tyo}” meni läpi uusintakierroksella. Tekijän mukaan eka kerta oli harjoitus. Raamin mukaan kaikki on.', null, on((x) => x.last?.ok && x.last.fails > 0)],
  ['s-siisti', 'Raati jäi sanattomaksi', 'Työ ”{tyo}” sai {pisteet} pistettä sadasta. Yksi tuomareista pyysi vapaapäivän, koska ei keksinyt moitittavaa.', null, on((x) => x.last?.ok && x.last.painted && x.last.q >= 7.8)],
  ['s-ennatys', 'Ennätys meni', '{tag} paransi omaa ennätystään. Uusi luku on {pisteet}. Vanha luku on lehden mukaan vähän katkera.', null, on((x) => x.last?.pb)],
  ['s-tentti', 'Kiitettävä Pajakoulusta', 'Raami antoi tentistä {pisteet} pistettä sadasta. Hän kielsi kertomasta sitä kenellekään, joten kerromme sen tässä.', null, on((x) => x.last?.ok && x.last.type === 'exam' && x.last.q >= 9)],
  ['s-jam', 'Jamista jäi hyvä mieli', 'Jonna Lehtiö laski jamin jälkeen kuusikymmentä kahvikuppia ja yhden hanskan. Hanskan omistaja voi ilmoittautua.', { chapter: 3 }, on((x) => x.last?.ok && ['jam', 'festari'].includes(x.last.type))],
  ['s-putki', 'Viisi putkeen', '{tag} on saanut viisi työtä läpi peräkkäin. Kaupungilla puhutaan putkesta. Putkimiehet ovat hämmentyneitä.', null, on((x) => x.streak >= 5)],
  ['s-purkit', 'Kierrätyslaatikko täyttyi', 'Yhden tekijän tyhjät purkit täyttivät Pajakoulun laatikon. Raami on tilannut isomman ja katsoo merkitsevästi.', null, on((x) => x.stats.cansEmptied >= 15)],
  ['s-purkit2', 'Purkeista polkupyörä', '{tag} on palauttanut viisikymmentä tyhjää purkkia. Niistä tulee joskus polkupyörä. Tero on jo kysynyt, milloin.', null, on((x) => x.stats.cansEmptied >= 50)],
  ['s-capit', 'Kymmenen capin muistohetki', 'Kymmenes loppuun kulunut cap laskettiin Pajakoulun kahvipurkkiin. Raami piti puheen. Se kuului: ”Hyvä cap.”', null, on((x) => x.stats.capsWorn >= 10)],
  ['s-litra', 'Kylpyammeellinen maalia', '{tag} on maalannut seiniin jo sata litraa. Se on ammeellinen. Kukaan ei ole ehdottanut kylpemistä.', null, on((x) => x.stats.ml >= 1e5)],
  ['s-rikas', 'Kassalla ei kaivettu kolikoita', 'Purkkipisteen kassa vahvistaa: joku osti kerralla kuusi purkkia ja sai silti takin taskun kiinni.', { chapter: 2, money: 300 }],
  ['s-koyha', 'Taide ei elätä vielä', 'Tekijä kaivoi taskustaan seitsemän euroa ja vanhan bussilipun. Purkkipiste ei ota vaihdossa bussilippuja.', { chapterIs: [1, 2, 3], not: { money: 12 } }],
  ['s-nimi', 'Nimi kiertää', 'Nimi {tag} on nähty jo kolmessa kaupunginosassa. Neljännessä se oli kirjoitettu väärin, mutta isosti.', { rank: 2 }],
  ['s-puhelin', 'Puhelin soi', 'Tilaajat kyselevät tekijän {tag} numeroa. Lehti ei anna numeroita, mutta näyttää mielellään seinää.', { rank: 4 }],
  ['s-torni', 'Uusi nimi tornissa', 'Vesitornin kyljessä lukee {tag}. Se näkyy lautalle, bussiin ja Haaralaan, josta kaikki alkoi.', null, near('c6-finale', 6)],
];

// ---------- rivals ----------
const kisa = [
  ['k-tappio', 'Ilta meni toiselle', '{kilpailija} voitti ja kertoi siitä kahvilassa kahdesti. Toisella kerralla seinä oli jo isompi.', null, on((x) => x.rival?.last === 'l')],
  ['k-voitto', 'Voitto puolella seinällä', '{tag} voitti {kilpailijan} puolikkaalla seinällä. Toinen puolikas on samaa mieltä, mutta ei sano sitä ääneen.', null, on((x) => x.rival?.last === 'w')],
  ['k-tasan', 'Tasan ollaan', '{tag} ja {kilpailija} ovat tasoissa {voitot}–{tappiot}. Kahviloissa istutaan nyt kahdessa pöydässä.', null, on((x) => x.rival && x.rival.w === x.rival.l && x.rival.w > 0)],
  ['k-kolme', 'Kolmas kerta sen sanoo', '{kilpailija} on hävinnyt samalle nimelle kolmesti ja kutsuu sitä nyt ystävyydeksi.', null, on((x) => x.rival?.s >= 3)],
  ['k-neuvot', 'Kilpailija jakaa neuvoja', '{kilpailija} on alkanut auttaa {tag}-nimistä tekijää. Asiantuntijan mukaan siihen auttaa vain voitto.', null, on((x) => x.rival?.s <= -3)],
  ['k-varaus', 'Varattu viikoksi', '{varaaja} varasi vuoron {varaus}. Varaus on luvallinen, ja ylpeys on omaa tuotantoa.', null, on((x) => x.claim && !x.claim.back)],
  ['k-takaisin', 'Vuoro vaihtoi nimeä', 'Parempi työ, uusi nimi vuorolistaan. {varaaja} ojensi kynän itse ja pyysi sen takaisin.', null, on((x) => x.claimEnd === 'won')],
  ['k-piti', 'Viikko tuli täyteen', '{varaaja} piti vuoronsa maanantaihin asti ja vei lähtiessään myös teipin.', null, on((x) => x.claimEnd === 'kept')],
  ['k-nappi', 'Haaralan äänekkäin harjoittelee', 'Nappi on haastanut nuorisotalolla kaikki läsnäolijat ja yhden sijaisen. Tulokset kerrotaan, kun hän on laskenut ne uudestaan.', { done: 'c1-09', chapterIs: 1 }],
  ['k-rosti', 'Leveys kasvaa', 'Rosti on löytänyt elämänsä leveimmän capin. Hän säilyttää sitä rasiassa, jossa on ilmareiät.', { chapterIs: [1, 2, 3] }, on((x) => x.met('rosti'))],
  ['k-utu', 'Lyhyt lausunto', 'Pyysimme Utulta kommentin viikon seinästä. Kommentti oli: ”Joo.” Julkaisemme sen kokonaan.', { done: 'c2-04' }],
  ['k-halla', 'Joku ehti ennen telaa', 'Yksi tunnelin ruuduista oli pesty jo ennen buffausvuoroa, reunoja myöten. Pesijä oli sama kuin maalaaja.', { done: 'c2-05' }],
  ['k-kiisu', 'Seitsemän kuplaa ja nauru', 'Kiisu maalasi aitaan seitsemän kuplaa ja nauroi niin, että viimeinen lähti vinoon. Se on niistä paras.', { done: 'c2-09' }],
  ['k-vorna', 'Viivain unohtui halliin', 'Varastohallista löytyi kahden metrin viivain. Vorna haki sen samana iltana ja mittasi lähtiessään oven.', { done: 'c3-04' }],
  ['k-myrsky', 'Nuolia Tehdaskorttelissa', 'Pistoraiteen aitaan on ilmestynyt kolmekymmentä nuolta. Kaikki osoittavat ylös. Siellä ei ole mitään, lehti tarkisti.', { done: 'c4-06' }],
  ['k-tahka', 'Kuningas nähtiin bussissa', 'Tähkä matkusti linjalla kuusi ja antoi paikkansa vanhukselle. Vanhus pyysi nimikirjoituksen kipsiinsä.', { chapter: 5 }],
  ['k-loimu', 'Juna lähti ilman valoa', 'Loimu myöhästyi pohjoisen junasta kolmatta kertaa. Asemalla epäillään tahallisuutta ja hyviä seiniä.', { done: 'c7-05' }],
  ['k-kaamo', 'Liitu loppui koululta', 'Vesitorninmäen muurissa lukee liidulla: KOHTA. Kaamo ei ole tavoitettavissa. Liitu on.', { done: 'c7-06' }],
];

// ---------- people ----------
const puhe = [
  ['p-raami1', 'Raami kehui jotakuta', 'Pajakoulun Raami sanoi ääneen sanat ”ihan hyvä”. Tapausta selvitetään.', { rel: { raami: 4 } }],
  ['p-raami2', 'Uusi koukku naulakossa', 'Raami naulasi Pajakoulun seinään koukun ja kirjoitti alle {tag}. Siihen saa ripustaa takin. Muuta hän ei asiasta sano.', { rel: { raami: 7 } }],
  ['p-sanni', 'Vuorolistan kärjessä', 'Sanni kirjoittaa nimen {tag} listaan jo valmiiksi. ”Säästyy kynä”, hän sanoo.', { rel: { sanni: 2 } }],
  ['p-tero', 'Pyöräpajalla vilkasta', 'Tero on korjannut viikossa neljätoista pyörää. Kahdeksan omistajaa tuli katsomaan ovea ja keksi vian vasta perillä.', { done: 'c1-10', chapterIs: [1, 2, 3] }],
  ['p-mirja', 'Kansio sai nimen', 'Mirja Saarela on hankkinut tekijälle {tag} oman kansion. Se on vihreä. Vihreitä on vain kaksi.', { rel: { mirja: 3 } }],
  ['p-leena', 'Puuttuva ruuvi löytyi', 'Leena Hiekkala löysi vaunun viimeisen ruuvin takkinsa taskusta. Se oli ollut siellä koko ajan turvassa.', { done: 'c2-13' }],
  ['p-jonna', 'Lista listoista', 'Satama Jamin Jonna Lehtiö sai listansa valmiiksi. Seuraavaksi hän tekee listan listoista.', { done: 'c3-01' }],
  ['p-kannas', 'Työmaa aikataulussa', 'Työnjohtaja Kannas vakuuttaa, että talo valmistuu ajallaan. Hän ei suostunut kertomaan, minä vuonna.', { done: 'c2-11' }],
  ['p-kiisu', 'Terveisiä Kiisulta', '”Sano sille, että mä voitan vielä!”, Kiisu pyysi lehteä kertomaan. Kerrottu.', { rel: { kiisu: 2 } }],
  ['p-halla1', 'Nyökkäys tunnelin suulla', 'Silminnäkijän mukaan Halla nyökkäsi jollekin. Nyökkäys oli lyhyt, mutta siitä on puhuttu koko viikko.', { rel: { halla: 1 } }],
  ['p-halla2', 'Kaksi termosta', 'Tunnelin kaiteella nähtiin kaksi termosta vierekkäin. Toinen on Hallan. Toisen omistajan löydät ehkä peilistä.', { rel: { halla: 5 } }],
  ['p-halla3', 'Kylmä Sivu vaikenee', 'Kylmä Sivu ei kommentoi. Se on heiltä poikkeuksellisen pitkä lausunto.', { chapter: 2, relBelow: { halla: -2 } }],
  ['p-samu', 'Kaappi myy kahvia', 'Kahvila Paahteen sähkökaappi tuo enemmän asiakkaita kuin kyltti. Samu kertoo, että kyltti on loukkaantunut.', { done: 'c4-01' }],
  ['p-pirkko', 'Kirjakauppias siteeraa', 'Pirkko Lind siteerasi runoilijaa, jota kukaan ei löydä mistään. ”Hyvä runo ei jätä jälkiä”, hän selitti ja osti tussin.', { done: 'c4-10' }],
  ['p-ossi', 'Tynnyri sai nimen', 'Panimolla on tynnyri nimeltä {tag}. Siihen ei saa koskea ennen joulua. Ossi koskee siihen joka päivä.', { done: 'c4-03' }],
  ['p-aaro', 'Valojohtaja pimeässä', 'Aaro Kuusela sammutti keittiönsä valot nähdäkseen, miltä jääkaappi näyttää. ”Upealta”, hän raportoi.', { chapter: 5 }],
  ['p-kerttu', 'Avainnippu punnittiin', 'Kerttu Vaaran avaimet painavat kaksi kiloa ja sata grammaa. Sata grammaa on avain, jonka lukkoa ei ole löydetty.', { chapter: 6 }],
  ['p-pilkku', 'Nuorin haastateltava', 'Pilkku, 14, kertoi lehdelle elämästään neljäkymmentä minuuttia. Kysymystä ei ehditty esittää.', { done: 'c7-01' }],
  ['p-myrsky', 'Ennuste muuttui', 'Myrsky on puhunut tekijästä {tag} kauniisti ja käyttänyt vain kahta ukkosvertausta. Se on häneltä tyyntä.', { rel: { myrsky: 2 } }],
  ['p-tahka', 'Penkki mäellä', 'Vesitorninmäen penkillä istuu iltaisin kaksi ihmistä. Toinen on Tähkä. Toisella on maalia hihassa.', { rel: { tahka: 2 } }],
  ['p-nappi', 'Paluu Haaralaan', 'Nappi on palannut seinälle. Seinä vahvistaa tiedon. Naapurit kuulivat sen jo aamulla.', { flag: 'nappiPalasi' }],
  ['p-crew', 'Crew piti kokouksen', '{crew} kokoontui konttien takana. Esityslistalla oli yksi kohta: kuka toi evääksi pelkkää kaalia.', { crew: true }],
  ['p-yovuoro', 'Liian hiljaista', 'Naapuri valittaa, että Yövuoro maalaa hiljaa. ”Siitä tietää, että ne on siellä”, hän sanoo.', { crew: 'yovuoro' }],
  ['p-savykartta', 'Kupillinen petroolia', 'Sävykartan Tilda kuvaili petroolin sävyä kahvilassa niin tarkasti, että joku tilasi sitä.', { crew: 'savykartta' }],
  ['p-betonikukat', 'Purkit täsmäsivät', 'Betonikukkien Ruusu laski purkit ennen ja jälkeen. Luku oli sama. Hän laski vielä kerran, koska se tuntui liian helpolta.', { crew: 'betonikukat' }],
  ['p-sponsori', 'Paketti sponsorilta', 'Paketissa oli purkkeja, tarroja ja kirje, jossa sana ”me” esiintyi yksitoista kertaa.', { sponsor: true }],
  ['p-oppilas', 'Pajakoulussa uusi ääni', 'Pajakoulun ovesta kuuluu nyt kaksi neuvojaa. Toinen puhuu kahvista ja toinen väreistä. Molempia kuunnellaan.', { flag: 'oppilas' }],
];

// ---------- your choices ----------
const valinta = [
  ['v-kuva', 'Kuva kaupungin esitteessä', 'Uudessa esitteessä on kuva tunnelista. Alla lukee pienellä {tag}. Luupin saa lainaksi kirjastosta.', { picked: { 'c2-v1': 'kuva' } }, near('c2-v1', 12)],
  ['v-itse', 'Tekijä telasi itse', 'Tunnelissa nähtiin tekijä, joka telasi oman työnsä ennen kaupunkia. ”Hyvä harmaa”, sanoi joku hupun alta.', { picked: { 'c2-v1': 'buffaa' } }, near('c2-v1', 12)],
  ['v-kiisu', 'Yhden yön näyttely', 'Tunnelissa oli sunnuntaina näyttely, jonka näki yksi koira ja sen ihminen. Arvosana: viisi tähteä, koiralta kuusi.', { picked: { 'c2-v1': 'kiisu' } }, near('c2-v1', 12)],
  ['v-en', 'Lampun alla sanottiin en', 'Kellohallilla käytiin lyhyt keskustelu. Siinä sanottiin kerran ”en”, ja silti molemmat lähtivät ryhdikkäämpinä.', { flag: { hallaTarjous: 'ei' } }, near('c3-05', 12)],
  ['v-ksv', 'Kuka maalasi KSV:n', 'Kylmän Sivun kontissa on kirjaimia, joiden tekijää ei tunneta. Kiisulla on teoria. Kiisulla on aina teoria.', { flag: 'nimeton' }, near('c3-05', 16)],
  ['v-kaksi', 'Kontissa kaksi nimeä', 'Kylmän Sivun kontissa on ensimmäistä kertaa kaksi nimeä vierekkäin. Kontti ei ole kuulemma koskaan näyttänyt niin leveältä.', { flag: { hallaTarjous: 'vierekkain' } }, near('c3-05', 16)],
  ['v-yksin', 'Yksi ihminen tornissa', 'Vesitornin telineille kiipesi yksi ihminen. Kerttu laski askeleet kahdesti ja jätti ovelle eväät.', { flag: 'torniYksin' }, near('c6-v1', 8)],
  ['v-hallan', 'Portaissa kahdet askeleet', 'Kerttu antoi tornin avaimet yhdelle ja kuuli kahdet askeleet. ”En nähnyt mitään”, hän sanoo ja hymyilee.', { flag: 'hallaKutsuttu' }, near('c6-v1', 8)],
  ['v-raamin', 'Pajakoulu kiinni', 'Pajakoulu oli suljettu ensimmäistä kertaa kolmeenkymmeneen vuoteen. Ovessa luki käsin: ylhäällä.', { flag: 'raamiKutsuttu' }, near('c6-v1', 8)],
];

// ---------- the four routes ----------
const reitti = [
  ['r-crew1', 'Varattu', 'Harmaa Linja on varannut kalenterista kaikki torstait. Kysyimme syytä. Vastaus oli: ”Varattu.”', { route: 'crew' }],
  ['r-crew2', 'Tyhjä seinä sai katsojan', 'Varattu ja tyhjäksi jätetty seinä keräsi kolme ihmistä ja yhden kysymyksen: ”Tuleeko tähän jotain?”', { route: 'crew', cityWeek: 4 }],
  ['r-crew3', 'Kahvia konttien väliin', 'Jonna löysi aamulla crewin {crew} nukkumasta konttien välistä. Kahvia meni kaksi pannullista ja termoksen korkki.', { route: 'crew', chapterIs: [4, 5] }],
  ['r-crew4', 'Vasen reuna täynnä', 'Yksi maalaa aina vasemmassa reunassa. Kysyimme Tuiskulta, miksi. ”Siitä pääsee helposti lähtemään”, hän vitsaili.', { route: 'crew', chapterIs: [4, 5] }],
  ['r-crew5', 'Muuttolaatikoita', 'Rautakaupasta ostettiin kaksitoista muuttolaatikkoa ja yksi teippi. Ostaja vitsaili kassalla, mutta ei nauranut.', { route: 'crew', chapter: 5 }],
  ['r-crew6', 'Yksi paikka lisää', 'Jamilistaan on kirjattu nimi Harmaa Linja. Sora tarkisti merkinnän kahdesti ja totesi sen oikeaksi.', { flag: { hlnPaikka: 'jaettu' } }],
  ['r-crew7', 'Harmaa Linja jäi ilman', 'Sora merkitsi puuttuvan kontin kalenteriinsa kohtaan ”muut”. Kohdassa oli jo kaksi muuta.', { flag: { hlnPaikka: 'kielletty' } }],
  ['r-mur1', 'Kaksi samaa luonnosta', 'Kulttuuritoimeen tuli kaksi samanlaista luonnosta. Toinen on viikkoa vanhempi, ja siinä on kahvitahra.', { route: 'muraali' }],
  ['r-mur2', 'Seinäpalvelu kasvaa', 'Seinäpalvelu Varis osti toisen projektorin. Ensimmäinen näyttää nyt sen kuvaa.', { route: 'muraali', cityWeek: 4 }],
  ['r-mur3', 'Päivän tärkein tunti', 'Torikadun telineillä seisoi ihminen, joka katsoi seinää tunnin eikä tehnyt mitään. Mirjan mukaan se oli työaikaa.', { route: 'muraali', chapter: 5 }],
  ['r-mur4', 'Vihko näyteikkunassa', 'Sivupinon ikkunassa on luonnosvihko auki. Sivua ei saa kääntää. Jono kiertää kulman.', { route: 'muraali', done: 'c4-10' }],
  ['r-mur5', 'Paperit pöydällä', 'Päivätyt vihkon sivut riittivät. Riina Varis myönsi, että hänen kalenterinsa oli viikon jäljessä.', { flag: { varisRatkaisu: 'haastettu' } }],
  ['r-mur6', 'Varis osti vihkon', 'Riina Varis nähtiin Sivupinossa ostamassa ensimmäistä luonnosvihkoaan. Hän pyysi kuitin ja kynän.', { flag: { varisRatkaisu: 'opetettu' } }],
  ['r-valo1', 'Ihan pikkujuttu', 'Rasmus Hovi pyysi lehden kulmaan pientä logoa. Se olisi ollut ihan pikkujuttu. Kulma olisi ollut etusivu.', { route: 'valo' }],
  ['r-valo2', 'Lyhdyt pestiin', 'Torikadun lyhtypylväät on pesty. Aaron mukaan ne näkevät nyt paremmin.', { route: 'valo', cityWeek: 4 }],
  ['r-valo3', 'Kuka on {tag}?', 'Festivaalin väki kysyi sitä lipunmyynnissä. Kolme ihmistä osoitti seinää ja yksi itseään.', { route: 'valo', chapter: 5 }],
  ['r-valo4', 'Lukija löysi logon', 'Tarkkasilmäinen lukija löysi seinästä logon. Hovi lähetti hänelle kortin ja käytti etunimeä.', { flag: { hoviLogo: 'kylla' } }],
  ['r-valo5', 'Kulma jäi tyhjäksi', 'Erään seinän alakulma on tyhjä. Kide Colorsista kerrotaan, että kulmasta oli puhe.', { flag: { hoviLogo: 'ei' } }],
  ['r-valo6', 'Palomuurin uusi pinta', 'Kauppakujan palomuuri on nyt kampanjan värinen. Vanha työ on yhä alla. Siitä ei puhuttu avajaisissa.', { flag: 'paalleMaalattu' }],
  ['r-valo7', 'Kampanja vaihtoi seinää', 'Palomuurin neljä vuotta vanha työ sai jäädä. Joku oli jättänyt sen eteen termoksen ja kaksi kuppia.', { flag: 'eiPaalle' }],
  ['r-puh1', 'Tunneli valmistelussa', 'Valtuutettu Sillankorva esittää tunneliin mainosnäyttöjä. Asia on valmistelussa, toteaa sitä valmisteleva Sillankorva.', { route: 'puhdas' }],
  ['r-puh2', 'Kävelyretki siirtyi', 'Valtuutettua pyydettiin kävelylle tunnelin läpi. Kävely siirrettiin ajankohtaan, jota kukaan ei löydä kalenterista.', { route: 'puhdas', cityWeek: 4 }],
  ['r-puh3', 'Nimiä tunnelin puolesta', 'Nimilista tunnelin puolesta on täynnä. Osa nimistä on niin hienolla käsialalla, ettei niitä pysty lukemaan.', { route: 'puhdas' }],
  ['r-puh4', 'Neljä samassa tunnelissa', 'Halla, Utu, Myrsky ja Kiisu nähtiin samassa tunnelissa ilman battlea. Kaupunki on tarkistanut asian.', { route: 'puhdas', chapter: 5 }],
  ['r-puh5', 'Tunneli aukeaa kesäksi', 'Sovun mukaan tunneliin saa maalata kesällä. Kylmän Sivun mukaan kesä alkaa maaliskuussa.', { flag: { tunneliSopu: 'kesa' } }],
  ['r-puh6', 'Sopua ei tullut', 'Kesäsopu jäi tekemättä. Tunnelin kaiteelle ilmestyi silti pitkä rivi termoksia.', { flag: { tunneliSopu: 'ei' } }],
];

// ---------- the city goes on ----------
const kaupunki = [
  ['c-hanska', 'Löydetty ja kadonnut', 'Kadonnut: musta hanska, vasen. Löydetty: musta hanska, vasen. Lehti ehdottaa tapaamista.'],
  ['c-pyora', 'Myydään', 'Polkupyörä, vähän maalia satulassa. Väri on kauniimpi kuin pyörä. Tiedustelut Terolle.'],
  ['c-hiljaisuus', 'Ostetaan', 'Halutaan ostaa hiljaisuutta. Yhteydenotot nuorisotalon yläkertaan, koputtakaa kovaa.'],
  ['c-kiitos', 'Kiitos', 'Kiitos sille, joka kantoi kassini neljänteen kerrokseen ja jätti kaiteeseen sormenjäljen. Väri oli kaunis.'],
  ['c-metrit', 'Oikaisu', 'Kerroimme, että tunneli on yhdeksänkymmentä metriä pitkä. Se pitää paikkansa vain, jos ei pysähdy katsomaan.', { chapter: 2 }],
  ['c-kahvi', 'Oikaisu Pajakoulusta', 'Kirjoitimme, että Raamin kahvi on hyvää. Pahoittelemme virhettä.'],
  ['c-omistaja', 'Kysy kaupungilta', '”Kuka omistaa seinän?” Seinän omistaja. ”Entä sen, mitä siinä on?” Kysykää maanantaina uudestaan.', { chapter: 2 }],
  ['c-kirja', 'Kirja palasi kotiin', 'Kirjastoon palautettiin goottikirjainten opas, kolme viikkoa myöhässä. Marginaalissa oli pieniä poroja.', { chapter: 2 }],
  ['c-linja', 'Linja kuusi vaihtoi reittiä', 'Bussi ajaa nyt tunnelin ohi, koska matkustajat pyysivät. Eniten pyysi kuljettaja.', { chapter: 2 }],
  ['c-kapteeni', 'Kapteenin kiikarit', 'Lautan kapteeni tunnistaa sataman nykyään konttien väreistä. Kartta on silti pidetty mukana.', { chapter: 3 }],
  ['c-taksi', 'Kolme kierrosta torilla', 'Taksi ajoi torin kolmesti ympäri, koska asiakas halusi nähdä päädyn uudestaan. Kolmas kierros meni talon piikkiin.', { done: 'c5-12' }],
  ['c-koira', 'Koira valitsi seinän', 'Raamin koira pysähtyy aina saman seinän kohdalle. Raami väittää, että koira päättää reitin.'],
  ['c-pingis', 'Pingispöytä palasi', 'Nuorisotalon pingispöytä on korjattu. Se on nyt vihreä, mutta eri vihreä.'],
  ['c-kaapit', 'Kaksisataa kaappia', 'Kaupungissa on kaksisataakaksitoista sähkökaappia. Neljä niistä on kauniita. Lehti seuraa lukua.', { chapter: 2 }],
  ['c-kissa', 'Harmaa kissa', 'Harmaa kissa on istunut buffatun seinän edessä kolme päivää. Ensimmäisenä päivänä kukaan ei huomannut sitä.'],
  ['c-teippi', 'Teippi loppui', 'Maalarinteippi loppui rautakaupasta. Vorna ei kommentoi.', { done: 'c3-04' }],
  ['c-kello', 'Torin kello edistää', 'Torin kello on seitsemän minuuttia edellä. Sitä ei korjata, koska kaikki ovat tottuneet olemaan ajoissa.', { chapter: 5 }],
  ['c-kysely', 'Asukaskysely', 'Kyselyn mukaan seitsemän kymmenestä asukkaasta pitää seinistä. Loput pitävät ovista.'],
  ['c-tikkaat', 'Tikkailla asuu varpunen', 'Kutomon pihalle jääneet tikkaat ovat yhä siellä. Omistajaa pyydetään odottamaan, kunnes poikaset ovat lentäneet.', { chapter: 4 }],
  ['c-sana1', 'Viikon sana: valuma', 'Käyttöesimerkki: ”En mä nukkunut pommiin, mulla oli vaan pieni valuma.”'],
  ['c-sana2', 'Viikon sana: buffi', 'Käyttöesimerkki: ”Mä siivosin huoneeni, ja äiti sanoi, että hyvä buffi.”', { cityWeek: 2 }],
  ['c-sana3', 'Viikon sana: kiire', 'Käyttöesimerkki: ”Maali kuivuu omaa tahtiaan.” Lehti pahoittelee, tämä on esimerkki jostain muusta.', { cityWeek: 3 }],
  ['c-lapsi', 'Lapsen suusta', '”Miksi toi seinä ei ole vielä valmis?” ”Se on harmaa, kulta.” ”Niin.”'],
  ['c-ravista', 'Purkkipiste muistuttaa', 'Ravistettava ennen käyttöä. Koskee purkkeja, ei myyjää.'],
  ['c-fatcap', 'Muistokirjoitus', 'Vanha fat cap, palveli neljä vuotta. Viimeinen veto oli leveä, niin kuin se olisi itse halunnut.', { cityWeek: 2 }],
  ['c-lamppu', 'Viikon pulma', 'Montako writeria tarvitaan vaihtamaan lamppu? Viisi. Yksi vaihtaa, neljä sanoo, että käsi tärisee.'],
  ['c-varasto', 'Kaupungin varasto', 'Kaupungin varastossa on neljäsataa litraa harmaata ja yksi purkki pinkkiä. Pinkistä ei puhuta.', { chapter: 2 }],
  ['c-kahvila', 'Kahvila Paahde tiedottaa', 'Kahvikupin pohjasta ennustaminen on lopetettu. Kaikille tuli sama ennuste: lisää kahvia.', { chapter: 4 }],
  ['c-lokki', 'Lokki vei eväät', 'Satamassa lokki vei writerilta sämpylän ja palautti paperin. Paperissa oli hyvä luonnos.', { chapter: 3 }],
  ['c-lehti', 'Lehti kiittää', 'Tämä lehti ilmestyy silloin, kun jotain tapahtuu. Kiitos siitä, että tapahtuu.', { cityWeek: 3 }],
];
const saa = [
  ['w-pouta', 'Sää', 'Huomenna poutaa. Ylihuomenna myös, mutta vähemmän vakuuttavasti.'],
  ['w-tuuli', 'Tuulta laiturilla', 'Meren puolella puhaltaa. Kontin kyljessä purkki kannattaa pitää lähellä ja pipo syvällä.', { chapter: 3 }],
  ['w-sade', 'Sade väistyi', 'Sateen piti alkaa kolmelta. Se kävi katsomassa, näki märän maalin ja tuli toisena päivänä.'],
  ['w-pakkanen', 'Kylmää luvassa', 'Kylmä purkki sylkee. Raami säilyttää omiaan takin sisällä ja sanoo, että ne ovat hyvää seuraa.'],
  ['w-sumu', 'Sumua aamulla', 'Vesitorni katosi puoleksi tunniksi. Se löytyi samasta paikasta.'],
  ['w-helle', 'Hellettä', 'Asfaltti pehmeni, ja niin pehmenivät aikataulutkin. Maali kuivui ennen kuin tekijä ehti katua.'],
  ['w-ranta', 'Räntää vaakasuoraan', 'Torstain räntä tuli sivusta, leveni loppua kohti ja hävisi. Writerien mukaan se oli puhdas flare.'],
  ['w-iltavalo', 'Iltavalo tunnelissa', 'Aurinko osuu tunneliin seitsemältä. Se kestää yksitoista minuuttia ja tekee kaikista parempia.', { chapter: 2 }],
  ['w-kuu', 'Täysikuu', 'Kuu paistaa koko yön. Yöllä maalaavat säästävät lampussa ja sanovat, että varjot tulevat ilmaiseksi.', { chapter: 3 }],
  ['w-lokit', 'Tuuli kääntyi', 'Sataman lokit vaihtoivat laituria. Kaupunki odottaa, mitä ne tietävät.', { chapter: 3 }],
  ['w-kaari', 'Sateenkaari Haaralassa', 'Nuorisotalolla todettiin, että häivytykset olivat hyvät, mutta outline puuttui.'],
  ['w-ukkonen', 'Ukkonen kiersi kaupungin', 'Sade meni pohjoisesta ohi. Myrsky ottaa siitä kunnian.', { done: 'c4-06' }],
  ['w-liukas', 'Liukasta', 'Varokaa jäisiä portaita, märkää maalia ja Rostia.', { chapterIs: [2, 3] }],
  ['w-tyyni', 'Ei mitään uutta', 'Mitään ei tapahtunut. Lehti kiittää ja maalaa huomenna itse aidan.', { cityWeek: 2 }],
];

// kind: weight when it fits (what just happened comes first, the city fills the rest)
export const KINDS = { buff: 9, kisa: 7, sina: 6, valinta: 6, reitti: 5, puhe: 4, kaupunki: 2, saa: 1.5 };
const table = { buff, sina, kisa, puhe, valinta, reitti, kaupunki, saa };
export const NEWS = Object.entries(table).flatMap(([kind, list]) => list.map(([id, head, text, when = null, more = {}]) => ({ id, kind, head, text, when, ...more })));
