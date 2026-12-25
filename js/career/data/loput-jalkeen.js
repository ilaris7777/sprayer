// The epilogue: what the city does with what the player gave it. Opens after any ending (show: { ending: true }),
// eight for everyone (chain 'jalkeen') and one of its own for every ending. Lines read the ending, the route and earlier choices.
// New flags: papuSeina 'koko' | 'reuna' | 'yhdessa', nimiPaikka 'pysakki' | 'hylly' | 'ei', palomuuriTyhja. See docs/ura2-sopimus.md.
import { registerMissions } from '../missions.js';
import { registerNpc, registerChain } from '../world.js';

registerNpc({ id: 'papu', name: 'Papu', role: 'Nuorisotalon nuorin', color: '#9fd8b0', bio: 'Yhdeksän. Kysyy luvan kaikkeen, myös siihen, saako kysyä.' });

const G = { hanskat: 1 };
const after = { ending: true };
registerChain({ id: 'jalkeen', name: 'Kruunun jälkeen', npc: 'raami', district: 'haarala', color: '#f5c518', when: after, order: 90, blurb: 'Mitä kaupunki tekee sillä, mitä sä annoit sille.', text: 'Mitä kaupunki tekee sillä, mitä sä annoit sille.',
  missions: ['lo-1', 'lo-2', 'lo-3', 'lo-4', 'lo-5', 'lo-6', 'lo-7', 'lo-8'] });

registerMissions([
  {
    id: 'lo-1', chapter: 7, type: 'valinta', title: 'Lupa', giver: 'papu', district: 'haarala', spot: 'haarala-nuta', chain: 'jalkeen', optional: true, lane: 'sivu', show: after,
    brief: 'Nuorisotalon vuorolistan alimmalla rivillä on uusi nimi. Se on kirjoitettu puuvärillä, ja sen perässä on kysymysmerkki.',
    params: {
      goal: 'Kuuntele, mitä uusi nimi haluaa kysyä',
      ask: 'Mitä vastaat Papulle?',
      scene: [
        ['', 'Nuorisotalon varaston kyljessä on yksi vino tagi, jota kukaan ei ole koskaan buffannut. Se on sinun. Se on ensimmäinen.'],
        ['sanni', 'Mä olen kiertänyt tuon kohdan telan kanssa joka kevät. En mä tiedä miksi. Kai mä odotin, että sä tulisit katsomaan.'],
        ['sanni', 'Kuulin, että tunnelissa on toinen samanlainen. Sä tiedät siitä enemmän kuin mä.', { flag: 'tagiRatkesi' }],
        ['sanni', 'Nyt listassa on uusi nimi, ja se haluaa juuri tuon paikan. Mä sanoin, että sen pitää kysyä sulta itse.'],
        ['papu', 'Saanko mä kysyä yhden jutun? Toi ei ollut vielä se.'],
        ['papu', 'Raami sanoo, että toisen työn päälle ei mennä. Mutta jos se toinen sanoo joo, niin onks se silloin enää toisen?'],
        ['', 'Papu pitää lupalappua molemmin käsin. Siinä on viiva, johon sinä voisit kirjoittaa nimesi.'],
      ],
      options: [
        { id: 'koko', name: 'Saat koko seinän', short: 'KOKO', color: '#9fd8b0', body: ['Ensimmäinen lähtee. Sitä varten ne on tehty.'],
          set: { flags: { papuSeina: 'koko' }, rel: { sanni: 1 } }, line: 'Papu sai koko seinän.', after: [['papu', 'Ihan oikeesti? Mä otan siitä ensin kuvan. Sulle. Ettet sä unohda, kuinka huono sä olit.'], ['sanni', 'Se tarkoitti tuon kohteliaisuudeksi.']] },
        { id: 'reuna', name: 'Jätä vasen reuna', short: 'REUNA', color: '#e2d09e', body: ['Muu on sun. Reunaan jää yksi kirjain muistoksi.'],
          set: { flags: { papuSeina: 'reuna' } }, line: 'Vasempaan reunaan jää yksi vino kirjain.', after: [['papu', 'Mä maalaan ihan viereen mutta en päälle. Mulla on viivoitin.'], ['sanni', 'Sä opetit sille just enemmän kuin mä koko syksynä.']] },
        { id: 'yhdessa', name: 'Tehdään pohja yhdessä', short: 'KAKSI', color: '#7fd1ff', body: ['Yksi tela, kaksi paria hanskoja ja yksi liian iso esiliina.'],
          set: { flags: { papuSeina: 'yhdessa' }, rel: { sanni: 1 } }, line: 'Pohja tehdään kahdestaan.', after: [['papu', 'Saanko mä pitää telaa? Saanko mä pitää sitä koko ajan?'], ['sanni', 'Esiliina on multa. Se on sille liian iso ja sulle liian pieni.']] },
      ],
    },
    reward: { money: 0, rep: 15, note: { id: 'lo-papu', npc: 'papu', title: 'Lupalappu', text: 'Papu kysyi luvan maalata mun ekan tagin päälle. Kukaan ei ole ennen kysynyt multa sitä. Enkä mä ole ennen miettinyt, mitä vastaisin.' } },
  },
  {
    id: 'lo-2', chapter: 7, type: 'tilaus', title: 'Papun valas', giver: 'papu', client: 'papu', district: 'haarala', spot: 'haarala-nuta', chain: 'jalkeen', optional: true, lane: 'sivu', show: after,
    brief: 'Varaston kylki odottaa. Papu haluaa siihen valaan, mutta vain pohjan ja ääriviivat. Sisuksen hän aikoo täyttää itse, ja siihen voi mennä kevääseen.',
    intro: [
      ['papu', 'Valas on maailman isoin eläin. Siksi se pitää aloittaa aikuisen kanssa.'],
      ['papu', 'Mä otin siitä vanhasta tagista kuvan. Siinä on sun nimi ja yks tosi iso valuma.', { flag: { papuSeina: 'koko' } }],
      ['papu', 'Vasempaan reunaan ei saa mennä. Mä piirsin siihen rajan. Kahdesti, koska eka meni vinoon.', { flag: { papuSeina: 'reuna' } }],
      ['papu', 'Mulla on hanskat ja esiliina ja toiset hanskat. Mä olen ollut valmis eilisestä asti.', { flag: { papuSeina: 'yhdessa' } }],
      ['sanni', 'Tee siitä sellainen, että lapsi voi epäonnistua sen sisällä rauhassa.'],
    ],
    win: [
      ['papu', 'Se on just oikean kokoinen. Se ei mahdu kokonaan seinään.'],
      ['sanni', 'Mä varasin sille vuoron huhtikuun loppuun asti. Se kysyi, riittääkö se.'],
      ['', 'Valaan silmässä on sormenjälki. Se ei ole sinun.'],
    ],
    lose: [['papu', 'Se on hieno, mutta se näyttää vähän perunalta. Saako niin sanoa?'], ['sanni', 'Saa. Tuu huomenna uudestaan, mä pesen telat.']],
    requires: { missions: ['lo-1'], tools: ['tela'] },
    params: { wall: 'blocks', seed: 7802, minScore: 7, criteria: { sommittelu: 6.5 }, theme: 'Tasainen telapohja ja sen päälle iso valas selkeillä ääriviivoilla. Sisus jää Papulle.', client: { name: 'Papu, yhdeksän vuotta', wants: ['Valas', 'Iso', 'Vielä vähän isompi', 'Tilaa täyttää itse'] }, startToast: 'Pohja telalla, valas purkilla. Aikaa 22 minuuttia.' },
    constraints: { timeMin: 22, useTools: ['roller'], minColors: 2, maxColors: 5 },
    skills: { valine: 2, sommittelu: 2 },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 120, rep: 34, rel: { sanni: 1 }, items: [{ label: 'Papun piirtämä kiitoskortti' }] }, penalty: { money: 0, rep: 10 },
  },
  {
    id: 'lo-3', chapter: 7, type: 'exam', title: 'Raamin loma', giver: 'raami', district: 'haarala', spot: 'haarala-paja', chain: 'jalkeen', optional: true, lane: 'sivu', show: after,
    brief: 'Raami lähtee lomalle ensimmäistä kertaa kolmeenkymmeneen vuoteen. Kolme päivää. Sinulle jää lista, kahvinkeitin ja kolme toyta, jotka haluavat oppia häivytyksen.',
    intro: [
      ['raami', 'Listassa on kaikki. Avaa ovi. Keitä kahvi. Älä korjaa keitintä, se toimii just noin.'],
      ['raami', 'Toyt tulee kymmeneltä. Näytä niille häivytys. Älä sano, että se on helppoa. Mä sanoin niin kerran, ja yksi niistä on nyt kirjanpitäjä.'],
      ['', 'Bussi lähtee. Raami katsoo takaikkunasta Pajakoulua niin kauan kuin se näkyy.'],
    ],
    win: [
      ['raami', 'Mä soitin vaan kysyäkseni, onko ovi lukossa. Ja onko kaikki hengissä. Ja mitä ne sanoi.'],
      ['raami', 'Täällä on meri ja aurinkotuoli. Mä olen istunut siinä neljä minuuttia.'],
      ['raami', 'Täällä on jamit. Kukaan ei ole varannut yhtäkään ruutua etukäteen. Kauhea sotku. Mä ajattelin teitä.', { ending: 'crew' }],
      ['raami', 'Hotellin päädyssä on muraali, jossa hevosella on viisi jalkaa. Mä en ole nukkunut.', { ending: 'muraali' }],
      ['raami', 'Täällä tulee pimeä yhdeksältä, eikä kukaan ole valaissut mitään. Mä istuin rannalla ja mietin sua.', { ending: 'valo' }],
      ['raami', 'Hotellin aulassa on sun kuva. Siinä ei lue, kenen se on. Mä kerroin respassa. Ne kirjoitti sen ylös.', { ending: 'kultainen' }],
      ['raami', 'Täällä buffataan keskiviikkoisin. Mä kävin sanomassa niille huomenta.', { ending: 'tunneli' }],
      ['raami', 'Halla lähetti mulle viestin. Siinä luki: lomaile. Mä näytin sen kaikille aamiaisella.', { ending: 'kaksi' }],
      ['pilkku', 'Se soitti mullekin. Ja Sannille. Ja sit vielä kerran mulle.'],
    ],
    lose: [['raami', 'Kuulin jo. Joku toyista soitti mulle. Ei haittaa. Näytä huomenna uudestaan, vähän hitaammin.']],
    variants: [{
      when: { ending: 'kerros' },
      brief: 'Avaimet ovat nyt sinun, joten Raami ja Tähkä lähtevät lomalle. Yhdessä. Kolme päivää. Sinulle jää lista, kahvinkeitin ja kolme toyta, jotka haluavat oppia häivytyksen.',
      intro: [
        ['raami', 'Koulu on sun, joten mä voin lähteä. Listassa on kaikki. Älä korjaa keitintä.'],
        ['tahka', 'Se teki mullekin listan. Siinä lukee: ota hattu.'],
        ['', 'Kaksi miestä nousee samaan bussiin ja istuu eri penkeille. Bussin lähtiessä toinen vaihtaa paikkaa.'],
      ],
      win: [
        ['raami', 'Mä soitin vaan kysyäkseni, onko ovi lukossa. Tähkä sanoo, että se on. Se arvaa.'],
        ['tahka', 'Se pelaa minigolfia niin kuin maalaa. Hitaasti, ja sitten se voittaa.'],
        ['pilkku', 'Ne lähetti kortin! Siinä on kaksi eri käsialaa ja yks kahvitahra!'],
      ],
    }],
    requires: { missions: ['lo-1'] },
    params: { lesson: 'p3-fade', minScore: 82 },
    skills: { fade: 2 },
    fee: 0, reward: { money: 60, rep: 26, rel: { raami: 1 } }, penalty: { money: 0, rep: 0 },
  },
  {
    id: 'lo-4', chapter: 7, type: 'tilaus', title: 'Väärin päin', giver: 'kannas', client: 'mirja', district: 'ratavarsi', spot: 'rata-aita', chain: 'jalkeen', optional: true, lane: 'sivu', show: after,
    brief: 'Kaupunki rakensi sinun kunniaksesi luvallisen seinän. Se valmistui etuajassa ja väärin päin. Ainoa ikkuna, josta sen näkee, on bussivarikon taukohuoneessa.',
    intro: [
      ['kannas', 'Piirustuksessa oli pohjoisnuoli. Mä luulin sitä koristeeksi.'],
      ['mirja', 'Purkaminen maksaa enemmän kuin rakentaminen. Valtuusto merkitsi asian tiedoksi ja meni syömään.'],
      ['@crew', 'Harmaa Linja kysyi jo, voiko sen varata. Sora on kuulemma seissyt sen edessä tunnin.', { ending: 'crew' }],
      ['varis', 'Mun urakka se ei ollut. Mä sanon sen heti, koska kaikki kysyy.', { ending: 'muraali' }],
      ['hovi', 'Me voitaisiin kääntää kaupunki. Vitsi. Tai siis, mä kysyin siitä tarjouksen.', { ending: ['valo', 'kultainen'] }],
      ['halla', 'Väärin päin on suhteellista. Kysy niiltä, jotka istuu ikkunassa.', { ending: ['tunneli', 'kaksi'] }],
      ['tahka', 'Mulle ne ei rakentaneet mitään. Mä pidän tästä enemmän.', { ending: 'kerros' }],
      ['kannas', 'Kuskit on katsoneet sitä harmaata nyt kaksi viikkoa. Yksi kysyi, onko tää joku taidejuttu.'],
    ],
    win: [
      ['kannas', 'Taukohuoneessa siirrettiin pöytää. Nyt kaikki istuu samalla puolella.'],
      ['mirja', 'Kartassa siinä lukee edelleen suunnitteluvirhe. Kuskit sanoo sitä Taukoseinäksi.'],
      ['', 'Linjan neljätoista kuljettaja vilkuttaa sinulle nykyään. Kukaan muu pysäkillä ei tiedä miksi.'],
    ],
    lose: [['kannas', 'Ne katsoi sitä koko tauon eikä kukaan sanonut mitään. Se on niiltä paljon palautetta.']],
    params: { wall: 'render', seed: 7804, minScore: 7.2, criteria: { vari: 6.5, sommittelu: 6.5 }, theme: 'Kuva, jota jaksaa katsoa kaksikymmentä minuuttia kerrallaan, joka päivä, kahvikuppi kädessä.', client: { name: 'Bussivarikon taukohuone', wants: ['Jotain, mihin ei kyllästy', 'Ei busseja', 'Ei ainakaan linjaa neljätoista'] }, startToast: 'Taukoseinä. Kolme kuskia katsoo jo ikkunasta. Aikaa 25 minuuttia.' },
    constraints: { timeMin: 25, minColors: 4 },
    skills: { sommittelu: 2, fade: 2 },
    estimateCans: [4, 7], consumes: G,
    reward: { money: 190, rep: 40, rel: { mirja: 1 } }, penalty: { money: 45, rep: 12 },
  },
]);

registerMissions([
  {
    id: 'lo-5', chapter: 7, type: 'jury', title: 'Viimeinen musta', giver: 'raami', district: 'haarala', spot: 'haarala-paja', chain: 'jalkeen', optional: true, lane: 'sivu', show: after,
    brief: 'Raamin hyllyssä on purkki, jonka sinä jätit pöydälle ensimmäisenä päivänä. Musta, kolhittu, vähän jäljellä. Tehdas on lopettanut juuri sen mustan. Yksi purkki, yksi sana.',
    intro: [
      ['raami', 'Mä en heitä pois purkkia, jossa on vielä maalia. Se on neljäs sääntö. Mä en ole kertonut sitä kenellekään.'],
      ['raami', 'Uusi musta on kuulemma parempi. Voi olla. Se on vaan eri musta.'],
      ['', 'Kuula lähtee liikkeelle vasta kolmannella ravistuksella, niin kuin se olisi nukkunut.'],
    ],
    win: [
      ['', 'Purkki sylkäisee ilmaa ja hiljenee. Käännät sen ylösalaisin ja puhallat suuttimen tyhjäksi, vaikka sitä ei enää käytetä mihinkään.'],
      ['raami', 'Anna se tänne. Tyhjä on tyhjä. Mutta tämä jää hyllyyn.'],
      ['raami', 'Ei siksi, että se on sun. Siksi, että siitä tietää, mistä aloitetaan.'],
    ],
    lose: [['raami', 'Siinä on vielä tippa. Tuu huomenna uudestaan, sama purkki. Se on odottanut pidempäänkin.']],
    requires: { missions: ['lo-3'] },
    params: { wall: 'blocks', seed: 7805, minScore: 6, criteria: { flow: 6 }, theme: 'Yksi sana mustalla. Mikä tahansa sana, jonka takana seisot.', startToast: 'Vain musta. Ei toista väriä, ei korjauksia. Aikaa 14 minuuttia.' },
    constraints: { timeMin: 14, requireColors: ['g0'], maxColors: 1 },
    skills: { purkki: 2, viiva: 2 },
    estimateCans: [1, 1], consumes: G,
    reward: { money: 40, rep: 30, rel: { raami: 1 }, items: [{ can: 'g0', line: 'matte', n: 2, label: 'Kaksi uutta mustaa' }], note: { id: 'lo-musta', npc: 'raami', title: 'Neljäs sääntö', text: 'Purkkia ei heitetä pois niin kauan kuin siinä on maalia.' } }, penalty: { money: 0, rep: 9 },
  },
  {
    id: 'lo-6', chapter: 7, type: 'jam', title: 'Toyjen jam', giver: 'pilkku', district: 'haarala', spot: 'haarala-nuta', chain: 'jalkeen', optional: true, lane: 'sivu', show: after,
    brief: 'Pilkku on järjestänyt elämänsä ensimmäisen jamin. Lupa on kunnossa, mehu on liian vahvaa ja tuomareina on kolme alle kymmenvuotiasta. Sinä olet listalla viimeisenä.',
    intro: [
      ['pilkku', 'Mä kysyin Jonnalta, mitä jamissa pitää olla. Se puhui tunnin! Mä kirjoitin ylös kahvin ja vessan.'],
      ['papu', 'Mä oon tuomari. Saanko mä antaa pisteitä koiralle? Tuolla on koira.'],
      ['nappi', 'Mä en tullut tänne häviämään toyille. Tai siis voin mä hävitä. Kunhan kukaan ei kerro kenellekään!', { noFlag: 'nappiPalasi' }],
      ['nappi', 'Mä hoidan ajanoton. Raami antoi mulle pillin. Se katui sitä jo ennen kuin mä puhalsin!', { flag: 'nappiPalasi' }],
      ['@crew', 'Me hoidetaan mehu. Se on ollut crewin vaikein tehtävä tähän asti.', { ending: 'crew' }],
      ['pilkku', 'Ja sä et saa antaa meidän voittaa. Sen näkee heti. Yks aikuinen teki niin kerran, ja mä olin viikon vihainen.'],
    ],
    win: [
      ['papu', 'Sä sait kahdeksan ja puoli. Puolikas lähti, koska siinä ei ollut eläintä.'],
      ['pilkku', 'Ens vuonna mä voitan. Tai sitä seuraavana. Mulla on lista.'],
      ['', 'Koira sai yhdeksän.'],
    ],
    lose: [['pilkku', 'Hei. Sä annoit meidän voittaa.'], ['', 'Et antanut. Et sano sitä.']],
    requires: { missions: ['lo-2'] },
    params: { wall: 'buff', seed: 7806, writers: ['sirkka', 'poro', 'nappi'], limitMin: 13, theme: '', place: 1, minScore: 7.2, level: 'rento' },
    estimateCans: [2, 4], consumes: G,
    reward: { money: 90, rep: 32, items: [{ label: 'Mehupullon korkki, jossa on kruunu' }] }, penalty: { money: 0, rep: 10 },
  },
  {
    id: 'lo-7', chapter: 7, type: 'valinta', title: 'Nimistötoimikunta', giver: 'mirja', district: 'keskusta', spot: 'keskusta-kirjasto', chain: 'jalkeen', optional: true, lane: 'sivu', show: after,
    brief: 'Kaupunki haluaa nimetä jotain sinun mukaasi. Asiasta on pidetty seitsemän kokousta. Mirja pyytää anteeksi jo etukäteen.',
    params: {
      goal: 'Istu kokouksessa ja päätä, mihin nimesi laitetaan',
      ask: 'Mihin sun nimi laitetaan?',
      scene: [
        ['sillankorva', 'Toimikunta on kokoontunut asiassa seitsemän kertaa. Kolmessa kokouksessa on käsitelty kahvia.'],
        ['sillankorva', 'Kadut on todettu varatuiksi. Niiden nimet kuuluvat kuolleille ja puille. Esitys ei ole kumpaakaan.'],
        ['mirja', 'Jäljelle jäi kolme kohdetta. Yksi niistä on siivouskomero, mutta mä sain sen pois listalta.'],
        ['pirkko', 'Nimi on lyhin runo, jonka ihminen saa. Harva lukee omansa ääneen.'],
        ['sillankorva', 'Toimikunta kävelee nykyään tunnelin kautta kokouksiin. Se on todettu nopeammaksi.', { ending: 'tunneli' }],
        ['mirja', 'Hovi tarjoutui maksamaan kyltin, jos siihen saa logon. Mä sanoin, että kyltissä lukee jo nimi.', { ending: ['valo', 'kultainen'] }],
        ['mirja', 'Valitse sä. Muuten meillä menee jouluun.'],
      ],
      options: [
        { id: 'pysakki', name: 'Bussipysäkki varikolla', short: '14', color: '#7fd1ff', body: ['Linja neljätoista kääntyy siinä. Kukaan ei nouse kyytiin, mutta jokainen kuski pysähtyy.'],
          set: { flags: { nimiPaikka: 'pysakki' } }, line: 'Kartassa on nyt pysäkki {tag}.', after: [['sillankorva', 'Merkitään pysäkki tiedoksi.'], ['kannas', 'Mä pystytin kyltin. Oikein päin. Mä tarkistin kolme kertaa ja kysyin vielä vaimolta.']] },
        { id: 'hylly', name: 'Hylly Pajakoululla', short: 'HYLLY', color: '#e2d09e', body: ['Siihen jätetään purkit, joissa on vähän jäljellä. Kuka tahansa saa ottaa.'],
          set: { flags: { nimiPaikka: 'hylly' }, rel: { raami: 1 } }, line: 'Pajakoululla on nyt {tag}-hylly.', after: [['raami', 'Hyllylle. Hyvä. Se on ainoa paikka tässä kaupungissa, jota joku oikeasti katsoo.'], ['sillankorva', 'Toimikunta käy paikalla. Toimikunta kysyy, onko siellä kahvia.']] },
        { id: 'ei', name: 'Ei mihinkään', short: '0', color: '#8d8f93', body: ['Nimi on jo seinässä. Ainakin maanantaihin.'],
          set: { flags: { nimiPaikka: 'ei' }, rel: { halla: 1 } }, line: 'Nimesi ei tullut mihinkään.', after: [['sillankorva', 'Kieltäytymiselle ei ole lomaketta. Sellainen laaditaan.'], ['mirja', 'Kiitos. Sä säästit multa neljä kokousta.']] },
      ],
    },
    requires: { missions: ['lo-4'] },
    reward: { money: 0, rep: 15 },
  },
  {
    id: 'lo-8', chapter: 7, type: 'jury', title: 'Tavallinen tiistai', giver: 'sanni', district: 'haarala', spot: 'haarala-nuta', chain: 'jalkeen', optional: true, lane: 'sivu', show: after,
    brief: 'Tiistaiaamu, nuorisotalon seinä, vuoro kello yhdeksän. Ei tilaajaa, ei teemaa, ei yleisöä. Vuorolistassa on sinun nimesi ja sen alla Papun. Muita ei ole tulossa.',
    intro: [
      ['sanni', 'Huomenta. Samat säännöt kuin silloin, kun sä tulit tänne ekan kerran. Seinä on sun puoli tuntia.'],
      ['raami', 'Kahvi on tossa. Se on pahaa. Mä testasin.', { not: { ending: 'kerros' } }],
      ['raami', 'Mä keitin kahvin. Vanhasta tottumuksesta. Tähkä joi sen. Vanhasta tottumuksesta.', { ending: 'kerros' }],
      ['', 'Pysäkin suunnalta kuuluu torvi. Linja neljätoista, kaksi lyhyttä.', { flag: { nimiPaikka: 'pysakki' } }],
      ['papu', 'Saanko mä vaan katsoa? Mä en sano mitään. Mä sanoin nyt tän, mut tää oli viimeinen.'],
    ],
    win: [
      ['', 'Seinä on valmis ennen kymmentä. Se on hyvä. Maanantaina se on taas valkoinen.'],
      ['papu', 'Miks sä maalasit ton, jos se lähtee pois?'],
      ['raami', 'Hyvä kysymys. Mä olen miettinyt sitä kolmekymmentä vuotta. Lapsi keksii sen ennen lounasta.'],
      ['sanni', 'Ensi tiistai on vapaa. Laitanko mä sun nimen?'],
    ],
    lose: [['raami', 'Aina ei tule. Siksi niitä tiistaita on niin monta.']],
    requires: { missions: ['lo-5', 'lo-6', 'lo-7'] },
    params: { wall: 'buff', seed: 1101, minScore: 6.8, theme: 'Mitä haluat. Kukaan ei ole pyytänyt tätä.', startToast: 'Sama seinä kuin ensimmäisenä päivänä. Puoli tuntia, ei teemaa.' },
    constraints: { timeMin: 30 },
    estimateCans: [2, 6], consumes: G,
    reward: { money: 0, rep: 40, rel: { raami: 1 }, note: { id: 'lo-tiistai', title: 'Tiistai', text: 'Maalasin nuorisotalon seinälle. Kukaan ei ollut tilannut sitä. En ole varma, olenko koskaan maalannut mitään näin rauhassa.' } }, penalty: { money: 0, rep: 0 },
  },
]);
