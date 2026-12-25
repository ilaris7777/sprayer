// The crossroads (chapter 4): the four routes and the choice that locks one of them for the whole career.
// Route content lives in reitti-<route>.js; endings in loput.js. See docs/ura2-sopimus.md.
import { registerMissions } from '../missions.js';
import { registerRoute, registerNpc, registerCrew } from '../world.js';
import { routeChoices } from '../story.js';

// the new people of the routes (all fictional); route builders may add more in their own files
[
  { id: 'sora', name: 'Sora', role: 'Harmaan Linjan vetäjä', color: '#8d8f93', crew: 'harmaalinja', bio: 'Varaa seinät kalenterista ja jättää ne tyhjiksi. Sanoo, että tyhjäkin on kannanotto.' },
  { id: 'tuisku', name: 'Tuisku', role: 'Crewikaveri', color: '#ffd1e8', bio: 'Maalaa aina vasemmassa reunassa. Muuttaa kevääseen mennessä toiseen kaupunkiin, eikä ole sanonut siitä kenellekään.' },
  { id: 'varis', name: 'Riina Varis', role: 'Seinäpalvelu Variksen omistaja', color: '#c0563b', bio: 'Tekee muraaleja projektorilla ja kiireellä. Voittaa tarjouskilpailut hinnalla.' },
  { id: 'hovi', name: 'Rasmus Hovi', role: 'Kide Colorsin brändivastaava', color: '#ff5fae', bio: 'Muistaa kaikkien nimet ja jokaisen logon paikan. Hymyilee ennen kuin pyytää.' },
  { id: 'sillankorva', name: 'Esko Sillankorva', role: 'Valtuutettu', color: '#9aa7b0', bio: 'Haluaa tunneliin mainosnäytöt ja järjestyksen. Ei ole koskaan kävellyt tunnelin läpi.' },
].forEach(registerNpc);
registerCrew({ id: 'harmaalinja', name: 'Harmaa Linja', short: 'HLN', color: '#8d8f93', rival: true, leader: 'sora', perk: 'Varaa kaikki seinät. Ei maalaa niitä.' });

registerRoute({ id: 'crew', order: 1, name: 'Crewin tie', short: 'CREW', color: '#7fd1ff', npc: '@crew', when: { crew: true }, why: 'Vaatii crewin',
  pitch: 'Seinät porukalle. Jamit, crew-battlet ja yksi muutto liikaa.',
  body: ['{crew} tarvitsee sinua. Harmaa Linja varaa kaikki luvalliset seinät ja jättää ne tyhjiksi.', 'Paljon jameja ja battleja, crew mukana jokaisessa käänteessä.'],
  perk: 'Crewin omat keikat ja crewin luottamus', keys: { 4: 'rc-4-k', 5: 'rc-5-k', 6: 'rc-6-k', 7: 'rc-7-k' } });
registerRoute({ id: 'muraali', order: 2, name: 'Muralistin tie', short: 'MUR', color: '#9be564', npc: 'mirja',
  pitch: 'Isot seinät, jotka jäävät. Koulut, tarjouskilpailut ja kysymys siitä, kenen luonnos on kenenkin.',
  body: ['Mirja tarvitsee tekijän, joka tekee itse. Seinäpalvelu Varis tekee halvemmalla ja kopioi.', 'Paljon tilauksia, telaa, sivellintä ja luonnoksia.'],
  perk: 'Kaupungin muraalitilaukset', keys: { 4: 'rm-4-k', 5: 'rm-5-k', 6: 'rm-6-k', 7: 'rm-7-k' } });
registerRoute({ id: 'valo', order: 3, name: 'Valojen tie', short: 'VALO', color: '#ff2d95', npc: 'aaro', when: { any: [{ sponsor: true }, { rank: 3 }] }, why: 'Vaatii sponsorin tai arvon Writer',
  pitch: 'Lavat, neon ja isot rahat. Joku toinen päättää, mitä seinässä lukee.',
  body: ['Aaro vie sut lavoille ja Kide Colors maksaa. Rasmus Hovilla on aina yksi pieni pyyntö lisää.', 'Paljon festareita, neonia, kromia ja näyttöjä yleisön edessä.'],
  perk: 'Festivaalikeikat ja sponsorien erikoispurkit', keys: { 4: 'rv-4-k', 5: 'rv-5-k', 6: 'rv-6-k', 7: 'rv-7-k' } });
registerRoute({ id: 'puhdas', order: 4, name: 'Tunnelin tie', short: 'TUN', color: '#e2d09e', npc: 'halla', when: { done: 'c2-08', rel: { halla: 0 } }, why: 'Halla ei vielä luota sinuun',
  pitch: 'Ei tilaajia, ei logoja. Vain tunneli, joka aiotaan sulkea.',
  body: ['Valtuutettu Sillankorva haluaa mainosnäytöt tunneliin. Halla ei pyydä apua, mutta seisoo ovella.', 'Paljon omia piecejä, wildstyleä ja paritöitä Hallan kanssa.'],
  perk: 'Hallan paritöt ja tunnelin viikkoseinät', keys: { 4: 'rp-4-k', 5: 'rp-5-k', 6: 'rp-6-k', 7: 'rp-7-k' } });

registerMissions([
  {
    id: 'c4-00', chapter: 4, type: 'valinta', title: 'Risteys', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Neljä ihmistä on kysynyt samaa asiaa saman viikon aikana. Raami on keittänyt kahvia ja piirtänyt pöydälle neljä viivaa.',
    params: {
      goal: 'Valitse, mihin suuntaan ura jatkuu',
      ask: 'Mihin sun käsi menee?',
      lead: 'Reitti on pysyvä tällä uralla. Kaikki pääkeikat ovat auki joka reitillä, mutta juttu, ihmiset ja loppu muuttuvat.',
      scene: [
        ['', 'Pajakoulun pöydällä on neljä liituviivaa. Raami on kirjoittanut jokaisen päähän yhden nimen.'],
        ['raami', 'Tähän asti mä oon sanonut, mitä seuraavaksi. Nyt mä en sano.'],
        ['raami', 'Crew tarvitsee sua. Mirja tarvitsee sua. Aaro tarvitsee sua. Ja Halla ei tarvitse ketään, mutta se kysyi, missä sä olet.', { rel: { halla: 0 } }],
        ['raami', 'Crew tarvitsee sua. Mirja tarvitsee sua. Aaro tarvitsee sua. Halla ei kysy, mutta se katsoo.', { relBelow: { halla: 0 } }],
        ['raami', 'Kaikissa maalataan. Ne vaan päättyy eri seinään.'],
      ],
      options: (career) => routeChoices(career).map(({ route, why, lean }) => ({
        id: route.id, name: route.name, short: route.short, color: route.color, body: [route.pitch, ...route.body], perk: route.perk, when: route.when, why, mark: lean ? 'Sun käsi on jo valinnut' : '',
        set: { route: route.id }, line: `Valitsit reitin: ${route.name}.`,
        after: { crew: [['raami', 'Porukka. Mä arvasin. Pidä niistä huolta, ne ei osaa itse pyytää.'], ['@crew', 'Kontissa on sun kuppi. Tuu heti.']], muraali: [['raami', 'Isot seinät. Osta telaan uusi varsi ja hyvät kengät.'], ['mirja', 'Mulla on kansio, jossa lukee sun nimi. Tuu hakemaan se.']], valo: [['raami', 'Lavat. Muista syödä jotain muuta kuin tarjoilua.'], ['aaro', 'Loistavaa! Mä soitan sulle. Tai joku soittaa mun puolesta.']], puhdas: [['raami', '...Tunneli. Mä pelkäsin ja toivoin sitä yhtä paljon.'], ['halla', 'Tiistaina. Kuudelta. Älä tuo kahvia, mä en juo.']] }[route.id],
      })),
    },
    requires: { missions: ['c4-07'], when: { any: [{ done: 'c4-08' }, { rank: 3 }, { chapter: 5 }] }, why: 'Tee ensin: Ensimmäinen sponsori' },
    reward: { money: 0, rep: 30 },
  },
]);
