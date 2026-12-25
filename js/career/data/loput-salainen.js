// The hidden ending (chapter 7). Four missions that the game never announces: no chain, no rumour, no empty slot, no locked card.
// They appear when one ending has been seen in another career, all five old tags are found, Raami trusts the player, Nappi came back
// and Tähkä has had his rematch. What everybody already knows from other missions and what this answers:
//   the five tags      "Kaksi poikaa ja yksi lainattu purkki ... Se on siellä vieläkin, kaiken alla." (secrets/tarinat.js)
//   the tunnel's HH    only the two who made it may take it away, together (chain tagi)
//   the photo of 1996  two hands, halves leaning apart, a middle letter that holds both, no seam (chain valokuvat)
//   Tähkä's corner     he always starts from the lower left (c6-07: Halla took it for a tactic)
//   Pajakoulu's rule   toisen työn päälle ei mennä (c1-01)
// The word is HÖYRY: Tähkä paints HÖ, Raami RY, the Y between them used to be painted by both at once.
import { registerMissions } from '../missions.js';
import '../ending-rules.js';
import '../types/hoyry.js';

// each one shows only after the one before it: a locked card would tell that there is more
const hidden = (id, after) => ({ id, chapter: 7, optional: true, lane: 'sivu', noReplay: true,
  show: { aiempiLoppu: 1, secret: ['raamiTag_1', 'raamiTag_2', 'raamiTag_3', 'raamiTag_4', 'raamiTag_5'], rel: { raami: 7 }, flag: 'nappiPalasi', done: ['c7-07', ...(after ? [after] : [])] } });

registerMissions([
  {
    ...hidden('lo-k-1'), type: 'tarina', title: 'Kaksi kuppia', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Pajakoulussa palaa valo, vaikka kello on kaksitoista. Et ole sopinut mitään kenenkään kanssa. Ovi on silti auki.',
    params: {
      goal: 'Istu alas',
      scene: [
        ['', 'Pajakoulussa palaa yksi lamppu. Pöydällä on kaksi kuppia. Raami juo toisesta.'],
        ['raami', 'Tuo ei ole sulle.'],
        ['', 'Toisen kupin kyljessä on halkeama ja käsin maalattu höyryjuna. Juojalle juna näkyy vain, jos kuppia pitää vasemmassa kädessä.'],
        ['raami', 'Sä löysit ne kaikki. Mä kirjoitin sen lauseen viiteen paikkaan, ettei kukaan varmasti lukis sitä loppuun.'],
        ['raami', 'Etkä sä kysynyt multa mitään. Siksi mä kerron.'],
        ['raami', 'Meitä oli kaksi. Haaralan Höyry. Nimi tuli kahvista. Se höyrysi. Mitään muuta hyvää siinä ei ollut.'],
        ['raami', 'Mä otin aina oikean puolen. Keskellä me mentiin toistemme läpi, eikä siitä löytynyt saumaa. Me etsittiin. Usein.'],
        ['raami', 'Sitten torniin sai jättää yhden nimen. Se toinen voitti. Reilusti. Ja maalasi meidän päälle, koska niin silloin tehtiin.'],
        ['raami', 'Mä seisoin portaiden alapäässä ja sanoin sille yhden sanan. Hieno. Se on viimeinen, mitä me ollaan puhuttu.'],
        ['', 'Seinällä hänen takanaan on Pajakoulun säännöt. Toisen työn päälle ei mennä. Olet aina luullut sitä kohteliaisuudeksi.'],
        ['raami', 'Nappi lähti, ja Nappi tuli takaisin. Mä en tiennyt, että niin voi tehdä.'],
        ['', 'Et kysy, kuka se toinen oli. Tässä kaupungissa vain yksi aloittaa aina vasemmasta alakulmasta.'],
        ['raami', 'Mä en pyydä sua mihinkään. Mä vaan keitin liikaa.'],
        ['', 'Hän kaataa junakupin täyteen ja laittaa päälle lautasen, ettei se jäähdy matkalla. Matkasta ei puhuta mitään.'],
      ],
    },
    reward: { money: 0, rep: 10, note: { id: 'lo-k-1', npc: 'raami', title: 'Kaksi kuppia', text: 'Toinen on ollut hyllyllä nurinpäin niin kauan kuin muistan. Nyt se on repussa, täynnä.' } },
  },
  {
    ...hidden('lo-k-2', 'lo-k-1'), type: 'jury', title: 'Vasen alakulma', giver: 'tahka', district: 'vesitorni', spot: 'vesitorni-muuri',
    brief: 'Vesitorninmäellä on hiljaista. Sinulla on kuppi, joka ei ole sinun, ja lautanen sen päällä. Tukimuurilla joku maalaa ennen kuin kukaan ehtii katsomaan.',
    intro: [
      ['', 'Tähkä aloittaa vasemmasta alakulmasta, niin kuin aina. Muurin oikea puoli on tyhjä, niin kuin aina.'],
      ['', 'Lasket kupin muurille. Hän nostaa sen vasemmalla kädellä, ennen kuin ehtii miettiä, onko se hänelle.'],
      ['tahka', 'Halla kirjoitti vihkoonsa, että se on taktiikka. Että mä jätän oikean puolen auki ja toinen lähtee juoksemaan.'],
      ['tahka', 'Se on varattu. Siinä koko taktiikka.'],
    ],
    win: [
      ['tahka', 'Sä et kysynyt, kenelle.'],
      ['tahka', 'Mä maalasin tornin kolme kertaa ja odotin, että joku tulis sanomaan, että lopeta jo. Kukaan ei tullut. Se oli kuulemma hieno.'],
      ['', 'Hän juo kupin loppuun, vaikka se on kylmää ja huonoa, ja kuivaa sen paidanhelmaan.'],
      ['tahka', 'Vie se takaisin. Älä sano mitään. Se katsoo, onko pohjalla mitään, ja ymmärtää.'],
    ],
    lose: [['tahka', 'Sä mietit jotain muuta. Niin mäkin. Mä oon täällä huomenna. Mä oon täällä aina.']],
    requires: { missions: ['lo-k-1'] },
    params: { wall: 'blocks', seed: 1997, minScore: 7, theme: 'Maalaa muurin vasempaan puoliskoon. Oikea puoli on varattu, eikä siihen osu mitään.' },
    constraints: { varattuOikea: true, minColors: 3 },
    skills: { outline: 3, sommittelu: 2 },
    estimateCans: [3, 5], consumes: { hanskat: 1 },
    reward: { money: 0, rep: 30, rel: { tahka: 2 }, note: { id: 'lo-k-2', npc: 'tahka', title: 'Tyhjä kuppi', text: 'Raami käänsi sen ylösalaisin, katsoi pohjaa ja laittoi hyllylle oikeinpäin.' } }, penalty: { money: 0, rep: 8 },
  },
  {
    ...hidden('lo-k-3', 'lo-k-2'), type: 'luonnos', title: 'Kosteusmittaus', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-pumppaamo',
    brief: 'Kerttu soittaa vuoden kylmimpänä aamuna. Hän haluaa näyttää vian, jota ei aio korjata. Ota blackbook mukaan.',
    intro: [
      ['kerttu', 'Säiliön ja ulkokuoren välissä on huoltokäytävä. Pimeä, kylmä ja ahdas. Mä syön siellä eväät.'],
      ['', 'Lampun valossa kuoren sisäpinta on märkä, mutta ei joka kohdasta. Pisarat ovat asettuneet riviin. Ne piirtävät kirjaimia, väärin päin.'],
      ['kerttu', 'Pakkasella tästä näkee, mikä maali on alimpana. Höyry. Mä tilasin siitä kolme kosteusmittausta, ennen kuin mä luin sen oikein päin.'],
      ['kerttu', 'Keskeltä puuttuu yksi. Siinä kulkee hitsaussauma. Mä tunnen vain putket, mutta tuo on Y-haara. Kaksi sisään, yksi ulos. Vuotaa aina liitoksesta.'],
    ],
    win: [
      ['kerttu', 'Kuusi haaraa. Viisi vuotaisi.'],
      ['', 'Kuudennessa kumpikaan haara ei ala ensin.'],
      ['kerttu', 'Perjantaina on huoltokatko. Mä ilmoitin siitä kahdelle ihmiselle ja laitoin vahingossa saman kellonajan. Semmoista sattuu mulle kerran kolmessakymmenessä vuodessa.'],
    ],
    lose: [['kerttu', 'Noista vuotaa jokainen. Ei se mitään. Pakkasta on luvattu koko viikoksi.']],
    requires: { missions: ['lo-k-2'], tools: ['blackbook'] },
    params: { task: 'y-haara', minScore: 5.5 },
    reward: { money: 0, rep: 24, rel: { kerttu: 1 }, note: { id: 'lo-k-3', npc: 'kerttu', title: 'Y-haara', text: 'Kaksi sisään, yksi ulos. Vuotaa aina liitoksesta, paitsi jos kumpikaan ei ala ensin.' } }, penalty: { money: 0, rep: 6 },
  },
  {
    ...hidden('lo-k-4', 'lo-k-3'), type: 'hoyry', title: 'Keskimmäinen kirjain', giver: 'kerttu', district: 'vesitorni', spot: 'vesitorni-sailio',
    brief: 'Huoltokatko alkaa kuudelta. Kerttu on kutsunut paikalle kaksi ihmistä samaan aikaan ja sanoo sitä vahingoksi. Tuo purkkeja. Kahvi tulee muualta.',
    intro: [
      ['', 'Raami nousee yhdeksänkymmentäkuusi askelmaa ja pitää jokaisella tasanteella tauon, jota hän sanoo maisemaksi.'],
      ['', 'Ylimmällä portaalla istuu Tähkä. Portaassa on tilaa kahdelle. Siinä on ollut tilaa kahdelle koko ajan.'],
      ['raami', 'Terve.'],
      ['tahka', 'Terve.'],
      ['kerttu', 'Kolmekymmentä vuotta, ja siihen meni kaksi sanaa. Putkessa mulla menee kauemmin. Sisäpinta on pesty ja luvat on kunnossa. Olkaa hyvät.'],
    ],
    win: [
      ['', 'Raami etsii saumaa. Tähkä etsii saumaa. Sitten he etsivät sitä uudestaan, hitaammin.'],
      ['tahka', 'Tää on parempi kuin silloin.'],
      ['raami', 'Silloin meitä oli vaan kaksi.'],
      ['', 'Nurkkaan tulee kahvirengas ja sen viereen tähkä. Kolmas paikka on tyhjä, juuri tagin kokoinen.'],
    ],
    lose: [['tahka', 'Ei se mitään. Me ollaan odotettu pitempäänkin.'], ['raami', 'Kahvia on. Se on pahempaa kuin äsken.']],
    requires: { missions: ['lo-k-3'], tools: ['tikkaat', 'suojain'] },
    params: {
      wall: 'tower', seed: 1996, box: { x: 40, y: 34, w: 320, h: 104 }, seconds: 95, pass: 5, goal: 'Katso, mihin kohtaan sinua tarvitaan',
      talk: [
        [0.03, 'tahka', 'Kumpi aloittaa?'], [0.08, 'raami', 'Sä aloitit jo.'],
        [0.21, 'tahka', 'Tää H on lihonut.'], [0.27, 'raami', 'Niin mäkin.'],
        [0.42, 'tahka', 'Muistatko sä vielä, minkä väriset ne oli?'], [0.5, 'raami', 'Mä en ole muuta muistanutkaan.'],
        [0.66, 'tahka', 'Sä pidät purkkia edelleen väärin.'], [0.73, 'raami', 'Jonkun piti sanoa se jo silloin.'],
        [0.88, 'kerttu', 'Mä en katso. Mä lasken pisaroita.'],
      ],
      ready: [['tahka', 'Mä jätin keskimmäisen sulle.'], ['raami', 'Mä jätin sen sulle.'], ['', 'Kumpikaan ei liiku. Sitten molemmat katsovat sinua.'], ['raami', 'No. Ei se ravistu itsestään.']],
    },
    skills: { outline: 3, fade: 2 },
    estimateCans: [2, 4], consumes: { hanskat: 1 },
    reward: { money: 0, rep: 60, rel: { raami: 2, tahka: 2, kerttu: 1 }, items: [{ label: 'Kolmas kuppi' }], flags: { ensimmainenKerros: true }, salainenLoppu: 'kerros' }, penalty: { money: 0, rep: 0 },
  },
]);
