// Finds that belong to one road: something only the tunnel route shows, something every crew shows only to its own,
// and the woman who draws the city map again whenever somebody starts from the beginning.
import { registerNpc } from '../career/world.js';
import { getCareer } from '../career/state.js';
import { CREWS, NPCS } from '../career/world.js';
import { place, person, hidden, own } from './paikat-apu.js';
import { pencil } from './kyna.js';

registerNpc({ id: 'aino', name: 'Aino Mittakaava', role: 'Kartanpiirtäjä', color: '#b98a5e', bio: 'Piirtää Kivisataman karttaa käsin. Kävelee jokaisen kadun ensin itse ja laskee askeleet ääneen.' });

// ---------- the umbrella (only on the tunnel route, after the councillor has walked) ----------
place('ss-sateenvarjo', {
  kind: 'tarina', name: 'Sateenvarjo', line: 'Joku unohti sen tunnelin puoliväliin', riddle: 'Katon alla ei sada. Silti joku varautui.', when: { route: 'puhdas', flag: 'sillankorvaKaveli' },
  text: 'Tela kolahti johonkin tunnelin puolivälissä. Musta sateenvarjo, kahvassa kirjaimet E. S. Kukaan, joka kävelee tunnelista usein, ei tuo sinne sateenvarjoa. Se on ensikertalaisen merkki.',
  rumour: ['halla', 'Tunnelin puolivälissä kaikki ensikertalaiset pysähtyy. Siihen kohtaan jää tavaroita. Mulla on sieltä kolme hattua.'], rumourWhen: { route: 'puhdas', flag: 'sillankorvaKaveli' },
  pic(p) { p.arc(150, 92, 78, 62, Math.PI, Math.PI * 2, { w: 1.8, a: 0.95 }); for (let k = 0; k < 4; k++) p.arc(91.5 + k * 39, 92, 19.5, 9, Math.PI, Math.PI * 2, { w: 1.4, a: 0.9 }); for (const x of [111, 150, 189]) p.line(150, 30, x, 86, { w: 0.8, a: 0.5 }); p.line(150, 24, 150, 146, { w: 1.8, a: 0.95 }); p.arc(159, 146, 9, 10, 0, Math.PI, { w: 2.2, a: 0.95 }); p.text('E.S.', 180, 132, 16, { w: 1.8, a: 0.8 }); p.line(40, 164, 262, 164, { w: 0.8, a: 0.4 }); },
  check: (o) => o.m.id === 'c2-05' && o.ok, reward: { items: [{ label: 'Musta sateenvarjo, kahvassa E. S.' }] },
});
hidden('ss-sateenvarjo', [
  { id: 'ss-varjo-1', chapter: 6, route: 'puhdas', type: 'valinta', title: 'Musta sateenvarjo', giver: 'halla', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Valtuutetun sateenvarjo on nojannut tunnelin seinään yön yli. Aamulla sen vieressä oli toinen, punainen. Kukaan ei tiedä, kuka sen toi.',
    params: {
      goal: 'Päätä, minne sateenvarjo kuuluu', kicker: 'E. S.', ask: 'Mitä sateenvarjolle tehdään?', lead: 'Ulkona ei sada. Tunnelissa ei koskaan.',
      scene: [['halla', 'Se on Sillankorvan. Se piti sitä kädessä koko matkan ja päästi irti juuri tässä.'], ['utu', 'Pysähtyi.'], ['halla', 'Niin. Elvin vihreän kohdalle. Siinä kädet unohtaa, mitä ne kantoi.']],
      options: [
        { id: 'palauta', name: 'Vie se kaupungintalolle', short: 'PALAUTA', color: '#7d8a72', body: ['Hän saa sateenvarjonsa.', 'Ja syyn miettiä, mihin se jäi.'], set: { rel: { sillankorva: 2 }, flags: { tunnelinVarjo: 'palautettu' } }, line: 'Veit sateenvarjon takaisin.',
          after: [['sillankorva', 'Todetaan esine palautetuksi. Todetaan myös, että se on maalissa.'], ['', 'Kahvassa on vihreä peukalonjälki. Hän ei pyyhi sitä pois.']] },
        { id: 'laina', name: 'Jätä se tunneliin lainattavaksi', short: 'LAINA', color: '#f5c518', body: ['Joku voi tarvita sitä päissä, joissa tunneli loppuu.', 'Naula löytyy valmiina.'], set: { rel: { halla: 1, sillankorva: 1 }, flags: { tunnelinVarjo: 'laina' } }, line: 'Tunnelissa on nyt kaupungin ainoa lainasateenvarjo.',
          after: [['', 'Viikon päästä naulassa on yksitoista sateenvarjoa. Kukaan ei ole pyytänyt ketään tuomaan niitä.'], ['halla', 'Sillankorva kävi. Se lainasi punaisen.']] },
      ],
    }, reward: { money: 0, rep: 12 } },
]);

// ---------- what the crew keeps to itself: a different thing in every crew ----------
const leader = (c) => NPCS[CREWS[c.d.crew]?.leader]?.name || 'Joku';
place('ss-oma-poyta', {
  kind: 'hahmo', name: 'Oma pöytä', tier: 2, line: 'Yksi asia, jota ei näytetä muille', riddle: 'Se, joka kantaa, näkee mitä kannetaan.', when: { crew: true },
  text: 'Sulla on jo crew, ja silti kannoit pressut ja termarit. Kun viimeinenkin oli paikallaan, [nimi] viittoi konttien taakse. Jokaisella crewillä on yksi asia, jota ei näytetä muille. Nyt se näytettiin sulle.',
  rumour: ['jonna', 'Jokaisella crewillä on laatikko, jota ei saa kantaa kukaan muu. Mun listassa ne on kohdassa: laatikko.'], rumourWhen: { crew: true, chapter: 3 },
  check: (o, c) => o.m.id === 'c3-11' && o.ok && (own(c).kanto || 0) >= 2, memo: (o, c) => ({ nimi: leader(c) }), reward: { rel: { crew: 1 } },
});
hidden('ss-oma-poyta', [
  { id: 'ss-crew-1', chapter: 3, type: 'jury', title: 'Termarin pohja', giver: '@crew', district: 'satama', spot: 'satama-kontti',
    brief: 'Kajo on juonut samasta termarista kolme vuotta katsomatta pohjaan. Tänään hän kääntää sen ympäri. Pohjassa on pieni maalattu ikkuna, ja ikkunassa palaa valo.',
    intro: [['kajo', 'Sen teki se, joka piti tätä termaria ennen mua. Ja sitä ennen joku toinen maalasi kannen.'], ['kajo', 'Mä en ole katsonut, koska pohja tarkoittaa, että yö loppui. Katsotaan nyt.'], ['kajo', 'Maalaa se isona. Yö, ja yksi ikkuna, jossa joku valvoo.']],
    win: [['', 'Kajo sammuttaa otsalampun. Ikkuna jää seinään palamaan vielä hetkeksi, tai siltä se tuntuu.'], ['kajo', 'Seuraava kerros termariin on sun. Ota kansi mukaan.']], lose: [['kajo', 'Siitä puuttuu se, joka valvoo. Yötä on tarpeeksi.']],
    params: { wall: 'container', seed: 8871, minScore: 5.8, theme: 'Yö ja yksi lämmin ikkuna. Tumma saa olla suuri, valo pieni.' }, constraints: { timeMin: 18, minColors: 3 }, estimateCans: [2, 4],
    reward: { money: 60, rep: 22, lossRep: 3, rel: { crew: 2 } },
    variants: [
      { when: { crew: 'savykartta' }, title: 'Sadasensimmäinen sävy', brief: 'Tildan laukussa on sata värimallia ja yksi, jossa ei ole nimeä. Hän on yrittänyt nimetä sitä kuusi vuotta. Hän ei ole koskaan näyttänyt sitä kenellekään.',
        intro: [['tilda', 'Tämä. Se on löytynyt valmiina, laukun pohjalta. Mä en ole sekoittanut sitä.'], ['tilda', 'Se maistuu joltain, mitä mä söin lapsena ja minkä nimeä kukaan ei muista. Älä sano karpalo. Se ei ole karpalo.'], ['tilda', 'Maalaa se niin, että mä saan siitä kiinni. Yksi väri, kolme sävyä, ei muuta.']],
        win: [['', 'Tilda seisoo seinän edessä ja maistelee ilmaa.'], ['tilda', 'Rusinapullan pohja. Se on se! Se pala, joka tarttuu paperiin!'], ['', 'Hän kirjoittaa sen lappuun ja itkee vähän, mutta vain toisella silmällä.']], lose: [['tilda', 'Ei. Nyt se maistuu karpalolta. Mähän sanoin.']],
        params: { theme: 'Yksi väri kolmena sävynä. Vaalea, keskisävy ja tumma, eikä mitään muuta.', criteria: { vari: 5.5 } }, constraints: { timeMin: 18, maxColors: 3 } },
      { when: { crew: 'betonikukat' }, title: 'Laskematon seinä', brief: 'Ruusu laskee kaiken: purkit, askeleet, tiilet. Konttien takana on yksi vaneri, jota hän ei ole koskaan laskenut. Hän aloitti sen veljensä kanssa.',
        intro: [['ruusu', 'Tässä on puolikas. Mä tein vasemman. Oikea oli hänen.'], ['ruusu', 'Hän ei kuollut eikä mitään. Hän muutti ja rupesi kirjanpitäjäksi. Mä en tiedä, kumpi olisi ollut helpompi selittää.'], ['ruusu', 'Tee oikea puoli. Mä en kerro, montako purkkia siihen menee. Mä en tiedä.']],
        win: [['', 'Ruusu katsoo seinää laskematta. Huulet eivät liiku. Se näyttää vaikealta.'], ['ruusu', 'Mä lähetin sille kuvan. Se vastasi: paljonko maksoi. Mä nauroin varmaan minuutin. En ottanut aikaa.']], lose: [['ruusu', 'Tuo on vielä puolikas. Mä näen sauman.']],
        params: { theme: 'Vahvat, rakennetut kirjaimet, jotka jatkavat jonkun toisen aloittamaa työtä oikealle.', criteria: { muoto: 5.5 } }, constraints: { timeMin: 18, minColors: 2 } },
    ] },
]);

// ---------- the map maker (after an ending, on the next career) ----------
person('ss-kartta', {
  kind: 'ng', meta: true, name: 'Kartanpiirtäjä', tier: 3, line: 'Kartta on piirretty ennenkin', riddle: 'Pohjoinen on siellä, mihin viimeksi päädyit.', on: 'kompassi', when: { meta: { endings: 1 } },
  text: 'Kosketit kompassin jokaista ilmansuuntaa. Kartan reunassa oli käsialaa, jota siinä ei viimeksi ollut. Aino Mittakaava piirtää Kivisataman uudestaan joka kerta, kun joku aloittaa alusta. Hän on ainoa, joka muistaa edellisen version.',
  rumour: ['kerttu', 'Kaupungin kartassa on virhe, joka vaihtaa paikkaa. Viimeksi se oli tornin vieressä. Kysyin, ja mulle sanottiin, ettei mitään viimeksiä ole.'], rumourWhen: { meta: { endings: 1 } },
  pic(p) { p.oval(150, 90, 62, 62, { w: 1.7, a: 0.95 }); p.oval(150, 90, 54, 54, { w: 0.8, a: 0.4 }); p.path([[150, 36], [160, 90], [150, 144], [140, 90], [150, 36]], { w: 1.6, a: 0.95 }); p.hatch(140, 36, 20, 54, { gap: 2.6, a: 0.8, inside: (x, y) => Math.abs(x - 150) < (y - 36) * 0.18 }); for (const [t, x, y] of [['P', 146, 12], ['E', 146, 158], ['L', 74, 85], ['I', 222, 85]]) p.text(t, x, y, 12, { w: 1.6, a: 0.9 }); p.curve([[30, 150], [60, 130], [84, 146], [104, 170]], { w: 0.8, a: 0.4 }); p.line(214, 40, 262, 18, { w: 2.4, a: 0.9 }); },
  reward: { rel: { aino: 1 } },
});
hidden('ss-kartta', [
  { id: 'ss-kartta-1', chapter: 1, type: 'tarina', title: 'Edellinen versio', giver: 'aino', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Aino Mittakaava seisoo nuorisotalon edessä ja laskee askelia ääneen. Hänen kainalossaan on kaksi karttaa samasta kaupungista.',
    params: { goal: 'Katso kumpaakin karttaa', scene: [
      ['aino', 'Kuusisataakaksi, kuusisataakolme. Hetki. Nyt saa puhua.'],
      ['aino', 'Tämä on uusi. Tämä toinen on se edellinen. Niitä ei saisi näyttää vierekkäin, mutta sä kosketit kompassia oikeassa järjestyksessä. Mikä tahansa järjestys on oikea.'],
      ['aino', 'Tässä oli viimeksi neljä nimeä samassa kruunussa. Se piti piirtää niin leveäksi, että torni jäi alle.', { meta: { ending: 'crew' } }],
      ['aino', 'Viimeksi joka korttelissa oli seinä, jonka alareunassa oli päiväys. Mä luin karttaa kuin kirjaa.', { meta: { ending: 'muraali' } }],
      ['aino', 'Viimeksi jouduin vaihtamaan musteen. Kaupunki paistoi paperin läpi yölläkin.', { meta: { ending: 'valo' } }],
      ['aino', 'Tähän piti viimeksi piirtää logo. Mä piirsin sen pienellä ja lyijykynällä.', { meta: { ending: 'kultainen' } }],
      ['aino', 'Tunneli oli viimeksi paksulla viivalla. Joku yritti kumittaa sitä. Kumi loppui ensin.', { meta: { ending: 'tunneli' } }],
      ['aino', 'Tornin kohdalla luki viimeksi kaksi nimeä samassa ruudussa. Kumpikaan ei suostunut olemaan pienemmällä.', { meta: { ending: 'kaksi' } }],
      ['aino', 'Ja tässä, tornin alla, oli toinen torni. Siitä mä en puhu, koska sä et ole vielä nähnyt sitä. Paitsi että olet.', { meta: { ending: 'kerros' } }],
      ['', 'Kartat ovat samaa kaupunkia. Vain yksi asia on eri paikassa. Se olet sinä.'],
      ['aino', 'Jätä uuteen jotain, mitä vanhassa ei ollut. Muuten mä teen tätä ihan turhaan.'],
    ], after: 'Aino jatkoi laskemista. Kuusisataaneljä.' },
    reward: { money: 0, rep: 6, rel: { aino: 1 } } },
  { id: 'ss-kartta-2', chapter: 1, type: 'jury', title: 'Paikka, jota ei vielä ole', giver: 'aino', district: 'haarala', spot: 'haarala-nuta',
    brief: 'Uudessa kartassa on tyhjä kohta. Aino piirtää siihen paikan, jos joku ensin maalaa sen nimen. Tällä kertaa saat keksiä sen itse.',
    intro: [['aino', 'Se voi olla mikä vain. Yksi keksi viimeksi rannan. Nyt siellä on vettä, mene katsomaan.'], ['sanni', 'Hän on varannut seinän tunniksi. Lomakkeessa lukee: tarkoitus, maantiede.']],
    win: [['', 'Aino mittaa seinän askelilla ja kirjoittaa luvun karttaan.'], ['aino', 'Valmis. Paikka on olemassa. Pieni vielä, mutta niin ne kaikki alkaa.']], lose: [['aino', 'En saanut nimestä selvää. Siitä tulisi risteys. Meillä on niitä jo.']],
    requires: { missions: ['ss-kartta-1'] }, params: { wall: 'buff', seed: 8881, minScore: 5, prove: ['letters'], theme: 'Keksityn paikan nimi, jonka sun mielestä pitäisi olla kartalla.' }, constraints: { timeMin: 15, minColors: 2 }, estimateCans: [1, 3],
    reward: { money: 24, rep: 12, lossRep: 2, rel: { aino: 2 }, flags: { uusiPaikka: true }, note: { id: 'ss-kartta-2', title: 'Uusi paikka', text: 'Kartassa on nyt paikka, jota edellisessä ei ollut. Se on pieni, ja sen piirsi Aino.', npc: 'aino' } } },
]);
// the new place, drawn in pencil on the map once its name has been painted: a little flag on the west shore
export function newPlace(map) {
  let ink = null;
  map?.layer?.('ss-paikka', (g, now, toPx) => {
    const c = getCareer(); if (!c?.d.flags.uusiPaikka) return;
    ink ||= pencil('uusi paikka').line(0, 0, 1, -26, { w: 1.5, a: 0.95 }).path([[1, -26], [19, -21], [2, -15]], { w: 1.4, a: 0.95 }).curve([[-16, 3], [-4, -1], [9, 2], [18, 0]], { w: 1.2, a: 0.7 }).ink({ scale: 1 });
    const [x, y] = toPx(74, 262); g.translate(x, y); ink.put(g, 0, ink.n, '#2b2520');
  });
}
