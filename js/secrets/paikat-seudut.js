// Hidden places: walls the city has and the map does not show. Every one of them is a permitted wall, somebody holds the key.
// A spot with secret: 'id' stays off the map and out of every list until that secret is found (career/lanes.js spotOpen).
import { registerSpot, registerNpc } from '../career/world.js';
import { getMeta, metaFlag } from '../career/meta.js';
import { longestStroke, wordMatch, colourOrder, weekdayNow } from './detect.js';
import { wallOf } from './tarinat.js';
import { mulberry32 } from '../shared/random.js';
import { place, person, hidden, crackToFloor, alongTheTop, family, inOrder } from './paikat-apu.js';

registerNpc({ id: 'ilmari', name: 'Ilmari Luoto', role: 'Majakanvartija', color: '#f2c14e', bio: 'Asuu majakassa, jonka valo syttyy itsestään. Maalaa kyljen valkoiseksi joka kevät ja keittää kahvit kahdelle.' });
registerNpc({ id: 'valto', name: 'Valto Helle', role: 'Kaupungin telamies', color: '#e6e2d6', bio: 'Telaa maanantaisin tunnelin valkoiseksi. Pesee telansa huolellisemmin kuin useimmat autonsa.' });
registerNpc({ id: 'pouta', name: 'Pouta', role: 'Asuu torin ylimmässä kerroksessa', color: '#8fc7e8', bio: 'Kirjoittaa säätä vihkoon kolmesti päivässä. Tuulimittari on kotitekoinen ja aina oikeassa.' });

registerSpot('haarala', { id: 'haarala-kellari', name: 'Pajakoulun kellari', wall: 'kellari', dx: 62, dy: 44, secret: 'ss-kellari', blurb: 'Pajan alla, luukun takana. Yksi lamppu ja seinä, jonka Raami tuntee ulkoa.' });
registerSpot('satama', { id: 'satama-majakka', name: 'Majakan kylki', wall: 'majakka', dx: 168, dy: -86, secret: 'ss-majakka', blurb: 'Valkoinen torni lahden toisella puolella. Kyljen saa maalata, jos vartija antaa luvan.' });
registerSpot('ratavarsi', { id: 'rata-kaiku', name: 'Tunnelin toinen pää', wall: 'underpass', dx: -74, dy: 26, secret: 'ss-kaiku', blurb: 'Samaa tunnelia, samaa lupaa. Kukaan ei vain kävele tänne asti.' });
registerSpot('ratavarsi', { id: 'rata-sivukaari', name: 'Sivukaari', wall: 'underpass', dx: -10, dy: 46, secret: 'ss-sivukaari', blurb: 'Pieni kaari tunnelin kyljessä. Luvassa lukee: tunneli kaarineen.' });
registerSpot('ratavarsi', { id: 'rata-vaunu', name: 'Pressun alta', wall: 'wagon', dx: 54, dy: 60, secret: 'ss-numero', blurb: 'Museon hallin perimmäinen raide. Vaunu, joka ei ole koskaan lähtenyt.' });
registerSpot('keskusta', { id: 'keskusta-katto', name: 'Kattokerros', wall: 'render', dx: -48, dy: -40, secret: 'ss-katto', blurb: 'Torin talon ylin seinä, räystään takana. Näkyy vain linnuille ja yhdelle naapurille.' });

// ---------- the basement ----------
place('ss-kellari', {
  name: 'Kellari', line: 'Halkeama jatkui lattian alle', riddle: 'Jokin jatkuu siitä, mihin seinä loppuu.',
  text: 'Viiva seurasi halkeamaa lattiaan asti, ja siinä kohdassa kävi veto. Raami siirsi maton. Luukku oli ollut sen alla koko ajan. No niin, hän sanoi, ja haki avaimen.',
  rumour: ['raami', 'Pajan seinässä on halkeama, joka menee lattiaan. Mä olen luvannut itselleni, etten mieti, mihin se siitä jatkuu.'],
  pic(p) { p.line(20, 92, 280, 92, { w: 1.7, a: 0.95 }); p.curve([[150, 12], [142, 34], [156, 56], [146, 76], [150, 92]], { w: 2, a: 0.95 }); p.path([[104, 112], [196, 112], [214, 158], [86, 158], [104, 112]], { w: 1.7, a: 0.95 }); p.hatch(88, 114, 124, 42, { gap: 4, a: 0.6, inside: (x, y) => Math.abs(x - 150) < 44 + (y - 112) * 0.38 }); p.line(150, 92, 148, 112, { w: 1.6, a: 0.8 }); p.box(224, 126, 42, 18, { w: 0.8, a: 0.4 }); },
  check: (o) => { const M = o.m.spot === 'haarala-paja' && wallOf(o); return !!M && M.wall.id === 'blocks' && crackToFloor(M); }, reward: { rel: { raami: 1 } },
});
hidden('ss-kellari', [
  { id: 'ss-kellari-1', chapter: 1, type: 'jury', title: 'Yksi lamppu', giver: 'raami', district: 'haarala', spot: 'haarala-kellari',
    brief: 'Pajan alla on seinä, jota ei ole missään listassa, koska kukaan ei ole kysynyt siitä. Raami antaa avaimen ja jää itse portaisiin.',
    intro: [
      ['raami', 'Varo kolmatta askelmaa. Siinä ei ole vikaa, mutta se on hyvä tapa.'],
      ['raami', 'Täällä mä aloitin. Yksi lamppu, yksi seinä, eikä kukaan nähnyt, kun meni pieleen. Paras koulu, missä mä olen ollut.'],
      ['', 'Sulaketaulun vieressä on lyijykynän viivoja, viiden nipuissa. Viisikymmentäseitsemän. Rivin lopussa on jotain, mikä voisi olla kaksi kirjainta.'],
      ['raami', 'Joku laski siinä öitä. Mä en muista, mihin asti piti päästä.'],
    ],
    win: [['raami', 'Lamppu paloi koko ajan. Yleensä se sammuu, kun joku yrittää liikaa.'], ['', 'Raami vetää viivojen perään yhden lisää. Viisikymmentäkahdeksan.']],
    lose: [['raami', 'Kukaan ei nähnyt. Se on kellarin koko idea. Uudestaan.']],
    params: { wall: 'kellari', seed: 8801, minScore: 5, theme: 'Vapaa työ yhden lampun valossa. Keskellä näkyy kaikki, reunoilla vain se, minkä sinä päätät.' },
    constraints: { timeMin: 16, maxColors: 3 }, estimateCans: [1, 2], reward: { money: 18, rep: 10, lossRep: 2, rel: { raami: 1 }, note: { id: 'ss-kellari-1', title: 'Viisikymmentäkahdeksan', text: 'Kellarin seinässä on laskettu öitä. Raami lisäsi yhden.', npc: 'raami' } } },
  { id: 'ss-kellari-2', chapter: 2, type: 'jury', title: 'Kuusi oikeaa hanskaa', giver: 'sanni', district: 'haarala', spot: 'haarala-kellari',
    brief: 'Sanni on säilyttänyt löytölaatikossa kuutta vasemman käden hanskaa. Kellarin pimeimmästä nurkasta löytyi kuusi oikeaa. Hän haluaa merkin, jonka löytää ilman lamppuakin.',
    intro: [
      ['sanni', 'Kuusi. Ja kaikki oikean käden. Mä en tiedä, pitäisikö mun olla iloinen vai soittaa jollekin.'],
      ['raami', 'Mä ihmettelinkin, miksi kädet palelee aina eri puolelta.'],
      ['sanni', 'Maalaa nurkkaan jotain vaaleaa. Seuraava, joka hukkaa jotain, löytää ainakin seinän.'],
    ],
    win: [['', 'Sanni sammuttaa lampun. Työ näkyy vielä hetken, tai sitten te vain muistatte sen.'], ['sanni', 'Hyvä. Nyt laitetaan parit kaappiin. Eri kaappeihin, ettei ne totu.']],
    lose: [['sanni', 'Mä en löytänyt sitä, ja mä tiesin, missä se on. Vaaleampaa ja isompaa.']],
    requires: { missions: ['ss-kellari-1'] }, params: { wall: 'kellari', seed: 8802, minScore: 5.3, criteria: { vari: 5 }, theme: 'Vaalea työ hämärässä. Pohja imee tummat värit, joten anna vaalean kantaa muoto.' },
    constraints: { timeMin: 15, minColors: 2 }, estimateCans: [1, 3], reward: { money: 24, rep: 11, lossRep: 2, rel: { sanni: 1 }, items: [{ tool: 'hanskat', n: 3, label: 'Kolme paria hanskoja, nyt molemmat kädet' }] } },
  { id: 'ss-kellari-x', chapter: 2, type: 'jury', title: 'Kellarivuoro', giver: 'raami', district: 'haarala', spot: 'haarala-kellari', repeat: true, cooldown: 3, lane: 'toisto',
    brief: 'Avain on naulassa ja lamppu katossa. Raami maksaa vähän siitä, että joku pitää kellarin lämpimänä.',
    intro: [['raami', 'Avain on naulassa. Naula on seinässä. Seinä on alhaalla.', { not: { hour: [22, 5] } }], ['raami', 'Tähän aikaan? No, siellä on sama valo yöllä kuin päivällä.', { hour: [22, 5] }]],
    win: [['raami', 'Kolmas askelma piti taas.']], lose: [['raami', 'Kellari ei kerro kenellekään. En mäkään.']],
    requires: { missions: ['ss-kellari-1'] }, params: { wall: 'kellari', minScore: 5.2, theme: 'Vapaa työ kellarin seinään.' },
    constraints: { timeMin: 12, maxColors: 3 }, estimateCans: [1, 2], reward: { money: 12, rep: 5 } },
]);

// ---------- the lighthouse ----------
place('ss-majakka', {
  name: 'Majakka', line: 'Valo pysähtyi sun kohdalle', riddle: 'Valo kiertää, jotta joku katsoisi takaisin.', on: 'majakka', when: { chapter: 3 },
  text: 'Vilkutit majakalle kolme kertaa keskellä yötä. Seuraavalla kierroksella valo pysähtyi sun kohdalle. Ilmari Luoto oli odottanut sitä syksystä 1988.',
  rumour: ['jonna', 'Majakanvartija valittaa, ettei kukaan ole kysynyt siltä mitään vuoden 1988 jälkeen. Se valittaa siitä radiossa, aina keskellä yötä.'], rumourWhen: { chapter: 3 },
  pic(p) { p.path([[132, 156], [140, 58], [160, 58], [168, 156]], { w: 1.7, a: 0.95 }); p.box(139, 40, 22, 18); p.path([[134, 40], [150, 24], [166, 40]], { w: 1.7, a: 0.95 }); p.path([[139, 46], [24, 20], [24, 74], [139, 54]], { w: 0.8, a: 0.4 }); p.hatch(26, 22, 112, 50, { gap: 6, a: 0.28, inside: (x, y) => Math.abs(y - 49) < 4 + (139 - x) * 0.2 }); p.curve([[20, 160], [80, 152], [150, 158], [220, 152], [282, 160]], { w: 1.4, a: 0.8 }); p.curve([[40, 170], [110, 164], [190, 170], [262, 165]], { w: 0.8, a: 0.4 }); },
  reward: { rel: { ilmari: 1 } },
});
hidden('ss-majakka', [
  { id: 'ss-majakka-1', chapter: 3, type: 'valinta', title: 'Yksi kysymys', giver: 'ilmari', district: 'satama', spot: 'satama-majakka',
    brief: 'Majakan ovessa on lappu: avoinna, kun valo palaa. Ilmari Luodolla on kaikki vastaukset valmiina. Häneltä puuttuu vain kysymys.',
    params: {
      goal: 'Kysy majakanvartijalta yksi asia', ask: 'Mitä kysyt?', lead: 'Ilmari on istunut alas. Hän on odottanut tätä pitkään.',
      scene: [
        ['', 'Vene vie perille puolessa tunnissa. Ovessa on lappu: avoinna, kun valo palaa. Valo palaa.'],
        ['ilmari', 'Tulit. Mä ajattelin jo, että olen vilkuttanut väärään suuntaan.'],
        ['ilmari', 'Edellinen, joka kysyi multa jotain, kysyi kelloa. Syksyllä kahdeksankymmentäkahdeksan. Kello oli puoli neljä.'],
        ['ilmari', 'Joku istui tuossa tuolissa ennen sinua ja lähti samalla lailla kysymättä jäänyt suussa. Kävelykin oli sama.', { meta: { flag: 'ssMajakka' } }],
        ['ilmari', 'Sen jälkeen mä olen miettinyt valmiiksi kaikki vastaukset. Ole hyvä. Yksi kysymys.'],
      ],
      options: [
        { id: 'valo', name: 'Kenelle sä näytät valoa?', short: 'VALO', color: '#f5c518', body: ['Laivat kulkevat satelliitin mukaan.', 'Valo palaa silti.'], set: { rel: { ilmari: 1 }, flags: { majakkaKysymys: 'valo' } }, line: 'Kysyit valosta.',
          after: [['ilmari', 'Sille, joka ei ole vielä tulossa.'], ['ilmari', 'Tulossa olevat löytää perille muutenkin. Hyvä kysymys. Mä olin valmistellut siihen pidemmän vastauksen, mutta tuo on parempi.']] },
        { id: 'yksin', name: 'Onko täällä yksinäistä?', short: 'YKSIN', color: '#7fb2d9', body: ['Pöydällä on kaksi kuppia.', 'Toisessa ei ole kahvirantua.'], set: { rel: { ilmari: 1 }, flags: { majakkaKysymys: 'yksin' } }, line: 'Kysyit suoraan.',
          after: [['ilmari', 'On. Mutta se on hyvin valaistua.'], ['', 'Hän kaataa kahvia toiseenkin kuppiin. Käsi ei tärise yhtään.']] },
        { id: 'seina', name: 'Kuka maalaa tän seinän?', short: 'SEINÄ', color: '#f4f1e8', body: ['Kylki on valkoinen ja paksu.', 'Maalia on enemmän kuin kiveä.'], set: { rel: { ilmari: 1 }, flags: { majakkaKysymys: 'seina' }, items: [{ can: 'g7', line: 'matte', n: 1 }] }, line: 'Kysyit seinästä. Totta kai kysyit.',
          after: [['ilmari', 'Mä. Joka kevät, ja aina samaa valkoista. Satakunta kerrosta. Mä en ole koskaan maalannut siihen mitään, pelkkää seinää vain.'], ['ilmari', 'Tuossa jäi yli purkki. Se on nyt sun, kun kerran kysyit.']] },
        { id: 'kello', name: 'Paljonko kello on?', short: 'KELLO', color: '#c9a46a', body: ['Joku kysyi tätä jo kerran.', 'Hän näyttää toivovan jotain muuta.'], set: { rel: { ilmari: -1 }, rep: 1, flags: { majakkaKysymys: 'kello' } }, line: 'Kysyit kelloa.',
          after: [['ilmari', '...'], ['ilmari', 'Puoli neljä.'], ['', 'Kello seinällä näyttää ihan muuta. Hän nauraa niin, että lamppu vilkkuu.']] },
      ],
    },
    reward: { money: 0, rep: 10 } },
  { id: 'ss-majakka-2', chapter: 3, type: 'tilaus', title: 'Valkoista valkoiselle', giver: 'ilmari', district: 'satama', spot: 'satama-majakka',
    brief: 'Kylkeen saa maalata, kunhan laivat eivät hämmenny. Ilmari haluaa työn, jonka näkee vasta, kun on tullut tarpeeksi lähelle.',
    intro: [
      ['ilmari', 'Merenkulkulaitos sallii kuvan, jos torni näyttää kaukaa valkoiselta. Mä kysyin. Ne vastasivat kahdessa päivässä, koska kukaan ei ollut kysynyt ennen.'],
      ['ilmari', 'Vaaleaa siis. Sellaista, mitä lokki ei huomaa mutta vieras huomaa.'],
      ['ilmari', 'Sä sanoit, että mun pitää kertoa, kuka tämän maalaa. Nyt siinä tulee olemaan kaksi nimeä.', { picked: { 'ss-majakka-1': 'seina' } }],
    ],
    win: [['', 'Veneestä katsoen torni on valkoinen. Laiturilta katsoen se ei ole.'], ['ilmari', 'Mä kävelin edestakaisin puoli tuntia. Siinä on kohta, jossa se ilmestyy. Mä laitoin siihen kiven.']],
    lose: [['ilmari', 'Lokki huomasi. Ne istui kaikki sen päällä. Vaaleampaa.']],
    requires: { missions: ['ss-majakka-1'] }, params: { wall: 'majakka', seed: 8804, minScore: 5.7, criteria: { pinta: 5 }, client: { name: 'Ilmari Luoto', wants: ['Vaaleaa valkoisen päälle, ei yhtään tummaa pintaa', ['Pohja peittää kiven tasaisesti', 'pinta', 5], 'Muoto näkyy vasta, kun valo osuu siihen sivusta'], minScore: 5.7 }, theme: 'Vaaleat sävyt valkoiselle kiville. Muodon tekee reuna ja varjo, ei väri.' },
    constraints: { timeMin: 18, maxColors: 4, minColors: 2 }, estimateCans: [2, 3], reward: { money: 60, rep: 20, lossRep: 3, rel: { ilmari: 1 } } },
  { id: 'ss-majakka-3', chapter: 3, type: 'jury', title: 'Luettavaksi laivasta', giver: 'ilmari', district: 'satama', spot: 'satama-majakka',
    brief: 'Kerran vuodessa ohi menee laiva, jonka miehistö vilkuttaa. Ilmari haluaa tänä vuonna vastata. Yksi sana, luettavaksi kolmen kilometrin päästä.',
    intro: [
      ['ilmari', 'Mä olen miettinyt sitä sanaa. Hei on liian lyhyt. Tervetuloa on valehtelua, ne menee ohi.'],
      ['ilmari', 'VALO. Neljä kirjainta. Se on kohteliasta ja pitää paikkansa.'],
      ['ilmari', 'Sen toisen vastauksen mä annan sullekin nyt. Yksinäistä on silloin, kun kukaan ei lue.', { picked: { 'ss-majakka-1': 'yksin' } }],
      ['ilmari', 'Ja kello on puoli neljä, jos sä sitä mietit.', { picked: { 'ss-majakka-1': 'kello' } }],
    ],
    win: [['', 'Laiva menee ohi kahdeltatoista. Se vilkuttaa. Sitten se hidastaa ja vilkuttaa uudestaan, neljä kertaa, yhden joka kirjaimelle.'], ['ilmari', 'Ne luki sen. Koko sanan.']],
    lose: [['ilmari', 'Radiosta kysyttiin, onko täällä joku hädässä. Selvempää. Isompaa.']],
    requires: { missions: ['ss-majakka-2'] }, params: { wall: 'majakka', seed: 8805, minScore: 5.8, prove: ['letters'], theme: 'Sana VALO niin isona ja selvänä, että sen lukee mereltä. Kaksi väriä riittää.' },
    constraints: { timeMin: 18, maxColors: 2 }, estimateCans: [2, 4], reward: { money: 65, rep: 24, lossRep: 3, rel: { ilmari: 2 }, items: [{ label: 'Kivi, johon on merkitty paras katselupaikka' }], note: { id: 'ss-majakka-3', title: 'Neljä vilkutusta', text: 'Laiva luki sanan. Ilmari keittää nyt kahvit kolmelle, varmuuden vuoksi.', npc: 'ilmari' } } },
]);

// ---------- the far end of the tunnel ----------
place('ss-kaiku', {
  name: 'Tunnelin kaiku', line: 'Askel palasi toisesta päästä', riddle: 'Pitkä lause kuulostaa lopussa toiselta.',
  text: 'Yksi veto koko seinän läpi, reunasta reunaan, sormi pohjassa. Kun pysähdyit, askeleesi jatkuivat vielä hetken toisesta päästä. Siellä ei ollut ketään. Siellä oli seinää, jota kukaan ei ollut laskenut mukaan.',
  rumour: ['utu', 'Tunneli vastaa. Jos puhuu tarpeeksi pitkään.'], rumourWhen: { chapter: 2 },
  pic(p) { for (let k = 0; k < 5; k++) p.arc(150, 160, 124 - k * 25, 132 - k * 26, Math.PI, Math.PI * 2, { w: 1.8 - k * 0.3, a: 0.95 - k * 0.16 }); p.line(16, 161, 284, 161); p.curve([[30, 96], [100, 88], [190, 98], [270, 90]], { w: 2.4, a: 0.9 }); },
  check: (o) => { const M = o.m.spot === 'rata-tunneli' && wallOf(o); if (!M || M.wall.id !== 'underpass') return false; const l = longestStroke(M.strokes.filter((s) => s.color)); return l.cm > M.wall.w * 0.75 && l.x0 < M.wall.w * 0.09 && l.x1 > M.wall.w * 0.91; }, reward: { rel: { utu: 1 } },
});
hidden('ss-kaiku', [
  { id: 'ss-kaiku-1', chapter: 2, type: 'jury', title: 'Sama uudestaan, hiljempaa', giver: 'utu', district: 'ratavarsi', spot: 'rata-kaiku',
    brief: 'Tunnelin toiseen päähän ei kävele kukaan muu kuin Utu. Hän ei selitä, miksi. Hän osoittaa seinää ja sitten uudestaan samaa kohtaa.',
    intro: [['utu', 'Tänne.'], ['', 'Utu sanoo sen kerran, ja tunneli sanoo sen toisen kerran. Jälkimmäinen kuulostaa ystävällisemmältä.'], ['utu', 'Noin. Maalaa se.']],
    win: [['', 'Seinässä on nimi, ja sen takana sama nimi, vähän myöhässä. Utu katsoo ensin taaempaa.'], ['utu', 'Kuulin.']],
    lose: [['utu', 'Kaksi huutoa. Ei kaikua.']],
    params: { wall: 'underpass', seed: 8811, minScore: 5.2, prove: ['letters'], theme: 'Nimesi kahdesti: ensin kovaa ja sitten hiljaa. Kaiku on sama muoto vaaleampana ja vähän sivussa.' },
    constraints: { timeMin: 15, minColors: 2, maxColors: 4 }, estimateCans: [1, 3], reward: { money: 32, rep: 15, lossRep: 2, rel: { utu: 1 }, items: [{ cap: 'skinny', n: 1 }] } },
]);

// ---------- the small arch ----------
place('ss-sivukaari', {
  name: 'Sivukaari', line: 'Kaari, jota ei ole listassa', riddle: 'Viikolla on yksi ovi, ja se on alussa.',
  text: 'Oli oikea maanantai, ja sä telasit niin kuin maanantaina telataan. Telan alta tuli esiin sauma, sauman takaa ovi ja oven takaa pienempi kaari. Valto Helle sanoi, ettei sitä ole koskaan buffattu, koska se puuttuu listasta.',
  rumour: ['mirja', 'Maanantain työlista on aina yhden rivin liian lyhyt. Mä huomaan sen vain maanantaisin.'], rumourWhen: { chapter: 2 },
  check: (o) => o.m.id === 'c2-05' && o.ok && weekdayNow() === 1, reward: { rel: { valto: 1 } },
});
hidden('ss-sivukaari', [
  { id: 'ss-kaari-1', chapter: 2, type: 'jam', title: 'Kaarineen', giver: 'valto', district: 'ratavarsi', spot: 'rata-sivukaari',
    brief: 'Mirja luki luvan loppuun asti. Siinä lukee: tunneli kaarineen. Pieneen kaareen mahtuu kolme maalaria ja yksi, joka ei uskalla.',
    intro: [
      ['mirja', 'Kaarineen on monikko. Mä tarkistin sen kahdesta sanakirjasta. Olkaa hyvät.'],
      ['valto', 'Mä pidän ovea auki. Mulla on tela mukana, mutta se on vain tottumus.'],
      ['utu', 'Ahdas. Hyvä.'],
      ['sirkka', 'Saanko mä lainata reunaa? Mä palautan sen illalla.'],
    ],
    win: [['', 'Kolme työtä kaaressa, eikä yhtäkään suoraa seinää. Valto katsoo niitä pitkään tela kainalossa.'], ['valto', 'Maanantaina mä en löydä tätä ovea. Mä päätin sen juuri.']],
    lose: [['valto', 'Musta ne oli kaikki hyviä. Mutta mun mielipide on yleensä valkoinen.']],
    params: { wall: 'underpass', seed: 8812, writers: ['utu', 'sirkka'], limitMin: 10, theme: 'KAARI', place: 2, minScore: 5.2 }, estimateCans: [1, 3],
    reward: { money: 34, rep: 16, lossRep: 3, rel: { valto: 1, utu: 1 } }, penalty: { money: 6, rep: 4 } },
]);

// ---------- the missing number ----------
// The fence posts carry numbers in order (surfaces/ratapiha.js). The books have one more than anybody can see.
export function postNumbers(seed, w = 400) {
  const rng = mulberry32((seed ^ 0x7a71) >>> 0), range = (a, b) => a + rng() * (b - a), Sp = range(215, 270), pw = range(16, 21), post0 = range(-Sp * 0.6, 0) + Sp * 0.25, out = [];
  for (let k = -1; k * Sp + post0 < w; k++) { const x = post0 + k * Sp + pw / 2; if (x >= 5 && x <= w - 5) out.push(10 + ((seed >> 3) % 40) + k); }
  return out;
}
const nextPost = (app) => { const n = postNumbers(app?.eng?.wall?.seed ?? -1); return n.length ? Math.max(...n) + 1 : 0; };
place('ss-numero', {
  name: 'Puuttuva numero', tier: 3, line: 'Kirjoissa on, radalla ei', riddle: 'Laske loppuun ja sitten vielä yksi.',
  text: 'Maalasit aitaan numeron [numero]. Sellaista tolppaa ei ole. Se on vain kirjoissa. Leena Hiekkala laski kahdesti, sulki kirjan ja sanoi, että silloin on olemassa vaunukin.',
  rumour: ['leena', 'Ratapihan tolpat on numeroitu järjestyksessä. Kirjan mukaan niitä on aina yksi enemmän kuin näkyy.'], rumourWhen: { chapter: 2 },
  pic(p, { memo }) { for (const [x, t] of [[40, ''], [126, ''], [212, memo?.numero || '?']]) { p.box(x, 34, 30, 122, { w: t ? 0.8 : 1.6, a: t ? 0.4 : 0.9 }); if (t) p.text(String(t), x + 3, 58, 20, { w: 2.4, a: 0.95 }); else p.scribble(x + 6, 58, 18, 12, { w: 1, a: 0.5 }); } for (const x of [70, 156]) for (const y of [58, 92, 126]) p.line(x, y, x + 56, y, { w: 0.8, a: 0.6 }); p.line(14, 158, 286, 158, { w: 1.4, a: 0.8 }); },
  check: (o, c, app) => { const M = wallOf(o), n = M?.wall.id === 'ratapiha' ? nextPost(app) : 0; return n > 0 && !`${o.m.brief} ${o.m.params?.theme || ''} ${c.tag}`.includes(String(n)) && wordMatch(M, String(n)) > 0; },
  memo: (o, c, app) => ({ numero: String(nextPost(app)) }), reward: { rel: { leena: 1 } },
});
hidden('ss-numero', [
  { id: 'ss-vaunu-1', chapter: 2, type: 'tilaus', title: 'Vaunu, joka ei lähtenyt', giver: 'leena', district: 'ratavarsi', spot: 'rata-vaunu',
    brief: 'Museon perimmäisellä raiteella seisoo vaunu, jota ei ole näyttelyssä. Se valmistui samana päivänä, kun rata suljettiin. Leena haluaa sille ensimmäisen värin.',
    intro: [
      ['leena', 'Se seisoi pressun alla kolmekymmentä vuotta. Pressussa luki: pressu.'],
      ['leena', 'Se poistettiin liikenteestä ennen kuin se ehti sinne. Mittarissa on yksitoista metriä. Sekin on hallin lattiaa.'],
      ['leena', 'Maalaa siihen paikka, jonne se olisi voinut mennä. Mä annan siitä museon luvan ja oman lupani.'],
    ],
    win: [['', 'Leena vetää seisontajarrusta. Vaunu nytkähtää kaksi senttiä ja pysähtyy.'], ['leena', 'Nyt se on käynyt jossain.']],
    lose: [['leena', 'Tuollaista paikkaa ei ole kartassa. Mä en löytäisi sieltä kahvilaa. Yritä uudestaan.']],
    params: { wall: 'wagon', seed: 8821, minScore: 5.5, client: { name: 'Leena Hiekkala', wants: ['Yksi paikannimi, keksitty tai kaivattu', 'Kirjaimet ikkunoiden alapuolella', 'Luettava myös laiturin toisesta päästä'], minScore: 5.5 }, theme: 'Paikan nimi vaunun kylkeen, keksitty tai kaivattu. Kirjaimet pysyvät ikkunoiden alapuolella.', prove: ['letters'] },
    constraints: { timeMin: 18, minColors: 3 }, estimateCans: [2, 3], reward: { money: 48, rep: 18, lossRep: 3, rel: { leena: 2 }, items: [{ label: 'Matkalippu, jossa ei ole määränpäätä' }] } },
]);

// ---------- the roof ----------
place('ss-katto', {
  name: 'Kattokerros', line: 'Ylin reuna katsoi takaisin', riddle: 'Ylhäällä on tilaa, siksi siellä tuulee.',
  text: 'Vedit yhden pienen viivan niin ylös, ettei kukaan katso sinne. Räystään takaa katsottiin takaisin. Katolla oli nainen, tuulimittari ja talon ainoa tyhjä seinä, johon lupa on ollut koko ajan.',
  rumour: ['mirja', 'Torin päädyn yläreuna on aina tyhjä. Luvassa lukee koko seinä. Kukaan ei ole lukenut lupaa ylimpään riviin asti.'], rumourWhen: { chapter: 5 },
  pic(p) { p.path([[30, 162], [30, 62], [230, 62], [230, 162]], { w: 1.7, a: 0.95 }); p.line(22, 62, 240, 62, { w: 2, a: 0.95 }); for (let y = 84; y < 156; y += 26) for (let x = 48; x < 216; x += 34) p.box(x, y, 14, 16, { w: 0.8, a: 0.4 }); p.line(188, 62, 188, 18, { w: 1.4, a: 0.9 }); for (const d of [-1, 1]) { p.line(188, 20, 188 + d * 18, 20); p.arc(188 + d * 22, 20, 5, 5, 0, 6.3); } p.scribble(60, 66, 30, 8, { w: 1.6, a: 0.9 }); p.curve([[206, 30], [230, 24], [252, 32], [276, 26]], { w: 0.8, a: 0.4 }); },
  check: (o) => { const M = o.m.spot === 'keskusta-tori' && wallOf(o); return !!M && !M.rect && alongTheTop(M); }, reward: { rel: { pouta: 1 } },
});
hidden('ss-katto', [
  { id: 'ss-katto-1', chapter: 5, type: 'jury', title: 'Iltaa kohti selkenevää', giver: 'pouta', district: 'keskusta', spot: 'keskusta-katto',
    brief: 'Torin talon katolla asuu nainen, joka vastaa kaikkeen säätiedotuksella. Seinässä on lupa vuosien takaa, ja nyt siihen on maalari. Kuuntele, mitä hän sanoo.',
    intro: [
      ['mirja', 'Lupa on kunnossa. Se oli ollut täällä katolla koko ajan, kiven alla.'],
      ['pouta', 'Aamulla sinistä. Puoliltapäivin nousee harmaata. Illaksi repeää, ja reunasta tulee keltaista.'],
      ['', 'Kysyt, mitä hän haluaa seinään. Hän katsoo länteen ja sanoo saman uudestaan, hitaammin.'],
    ],
    win: [['pouta', 'Pilvisyys nolla kahdeksasosaa.'], ['', 'Hän avaa vihkonsa ja näyttää sarakkeen, jossa on vuosia ollut pelkkä viiva. Siinä lukee nyt: seuraa.']],
    lose: [['pouta', 'Näkyvyys heikko. Paranee huomenna.']],
    params: { wall: 'render', seed: 8831, minScore: 6.5, criteria: { vari: 6 }, theme: 'Kattokerroksen seinä. Tilaajan toive on säätiedotus, ja se kannattaa kuunnella loppuun.' },
    constraints: { timeMin: 20, minColors: 3 }, estimateCans: [3, 5], reward: { money: 100, rep: 28, lossRep: 4, rel: { pouta: 1 } } },
]);
person('ss-pouta', {
  name: 'Säätiedotus', tier: 3, line: 'Ensimmäinen lause ilman säätä', riddle: 'Päivä on lause, jossa on kolme sanaa.', when: { secret: 'ss-katto' },
  text: 'Maalasit hänen päivänsä siinä järjestyksessä, jossa hän sen sanoi. Pouta oli kauan hiljaa. Sitten hän sanoi ensimmäisen lauseen, jossa ei ollut säätä: mun nimi on Kaarina.',
  rumour: ['mirja', 'Katolla sanotaan joka aamu kolme asiaa samassa järjestyksessä. Mä luulin sitä sääksi.'], rumourWhen: { secret: 'ss-katto' },
  check: (o) => { const M = o.m.spot === 'keskusta-katto' && wallOf(o); return !!M && inOrder(colourOrder(M.strokes).map(family), ['sininen', 'harmaa', 'keltainen']); }, reward: { rel: { pouta: 3 } },
});
hidden('ss-pouta', [
  { id: 'ss-pouta-1', chapter: 5, type: 'tarina', title: 'Kaarina', giver: 'pouta', district: 'keskusta', spot: 'keskusta-katto',
    brief: 'Katolla on kaksi tuolia. Toinen on uusi. Säästä ei ole puhuttu koko aamuna.',
    params: { goal: 'Istu katolla ja kuuntele', scene: [
      ['', 'Tuulimittari pyörii. Kumpikaan ei sano siitä mitään, ja se vaatii teiltä molemmilta vähän.'],
      ['pouta', 'Säästä saa puhua kenelle vaan. Kukaan ei suutu. Mä en keksinyt muuta sellaista aihetta.'],
      ['pouta', 'Ajattelin, että puhun siitä pari päivää. Siitä on kaksitoista vuotta.'],
      ['pouta', 'Sinistä oli silloin, kun mä vielä kävin alhaalla. Harmaata on ollut pitkään. Keltaisen mä keksin. Joka aamu.'],
      ['', 'Hän näyttää seinää. Keltainen on siinä vielä, vähän valunut.'],
      ['pouta', 'Huomenna mä menen torille ostamaan leipää. Se ei ole ennuste.'],
    ], after: 'Kaarina kävi torilla. Hän osti kaksi leipää.' },
    reward: { money: 0, rep: 10, rel: { pouta: 1 }, items: [{ label: 'Säävihko, viimeinen sivu tyhjänä' }], note: { id: 'ss-pouta-1', title: 'Ei ennuste', text: 'Kaarina meni torille. Sarakkeessa lukee: leipää.', npc: 'pouta' } } },
]);

// ---------- a different question on a later career ----------
export const ASKED = 'ssMajakka'; // over all careers: the questions the keeper has heard
place('ss-toinen-kysymys', {
  kind: 'ng', meta: true, name: 'Toinen kysymys', tier: 3, line: 'Hän vastasi ennen kuin kysyit', riddle: 'Tuoli muistaa istujan.',
  text: 'Ilmari vastasi ennen kuin ehdit kysyä. Vastaus oli kysymykseen, jonka joku muu esitti kauan sitten samassa tuolissa. Sitten hän vastasi sullekin.',
  rumour: ['jonna', 'Majakanvartija puhuu radiossa vieraasta, joka on käynyt siellä kahdesti ensimmäistä kertaa.'], rumourWhen: { meta: { flag: 'ssMajakka' }, chapter: 3 },
  on: 'pick', when: { meta: { runs: 2 } }, check: (p, c) => { const was = getMeta().flags[ASKED] || {}; return p.id === 'ss-majakka-1' && Object.entries(was).some(([born, q]) => born !== String(c.d.created) && q !== p.option); }, reward: { rel: { ilmari: 2 }, items: [{ label: 'Kuppi, jossa on nyt kahviranta' }] },
});
export function askedNow(career, pick) { // called after the secrets have seen the pick
  if (pick.id !== 'ss-majakka-1') return; const all = { ...(getMeta().flags[ASKED] || {}), [career.d.created]: pick.option }, keys = Object.keys(all).slice(-12); metaFlag(ASKED, Object.fromEntries(keys.map((k) => [k, all[k]])));
}
