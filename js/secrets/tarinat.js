// Story secrets: the city notices how somebody plays. Habits, patience, kindness, and things only a second career can show.
// No luck and no broken rules: the same act always gives the same answer, and nothing here is ever explained to the player.
//   raamiTag_1…5   five old pencil tags "HH". Their lines form one sentence, and the hidden ending asks for all five.
//   st-…           the rest. The list with triggers is in the builder's report, never in anything a player can read.
// record() keeps small counters of the habits in career.d.sx: corner { k, n }, stock (jobs in a row with the stock cap only),
// left (jams in a row with an empty left edge), today { d, n }, cans { canId: [chapters] }, shop (visits without buying), heard [npc],
// ch { n, jobs, bad, free, co, part } = the running chapter (part = the counting began in the middle of it, so it proves nothing).
// Other careers are in the meta flag 'sxRuns': [{ c: created, tag, crew, route, ans }] (the last 12).
import { registerSecret, beforeEvent, keepOf } from './registry.js';
import { jobWall, wordMatch, shapeMatch, oneStroke, cornerOf, paintIn, strokeCm, firstStrokeAt, night, hourNow, weekdayNow, dayKey, daysSince } from './detect.js';
import { getMeta, metaFlag } from '../career/meta.js';
import { getCareer, onCareer } from '../career/state.js';
import { linesOf } from '../career/text.js';
import { NPCS, CREWS } from '../career/world.js';
import { lineEl } from '../career/ui.js';
import { WRITER_BY_ID } from '../rivals/writers.js';

let app = null;
const hand = { cans: new Set() }; // cans used in the running job
const savedAt = new WeakMap(); // when this career was last saved before it was opened now
onCareer((c) => { savedAt.set(c, c.d.saved || 0); });

const uniq = (a) => [...new Set(a)];
const paintOf = (M) => (M?.strokes || []).filter((s) => s.color);
export const wallOf = (out) => { const M = jobWall(app, out); return M && paintOf(M).length ? M : null; };
const nameOf = (id) => (id === 'kallioportti' ? 'Panimon väki' : NPCS[id]?.name?.split(' ')[0] || 'Joku');
const pleased = (id, n = 1) => (NPCS[id] ? { rel: { [id]: n } } : { rep: 2 });

// ---------- the habits ----------
export function record(career, out, M, cans = hand.cans) {
  const x = keepOf(career), c = out.m.constraints || {}, st = career.d.stats, strokes = paintOf(M);
  const n = out.chapterTo ? out.chapterTo - 1 : career.d.chapter; // the chapter this job was done in
  if (x.ch?.n !== n) x.ch = { n, jobs: 0, bad: 0, free: 0, co: [], part: x.ch ? n !== x.ch.n + 1 : st.done + st.failed + st.aborted > 1 };
  x.ch.jobs++; if (!out.ok) x.ch.bad++;
  if (!strokes.length) return x;
  const co = uniq(strokes.map((s) => s.color)), caps = uniq(strokes.filter((s) => s.kind === 'spray').map((s) => s.cap));
  if (!(c.minColors > 1) && !((c.requireColors || []).length > 1)) { x.ch.free++; x.ch.co = uniq([...x.ch.co, ...co]).slice(0, 4); }
  const own = M.rect || { x: 0, y: 0, w: M.wall.w, h: M.wall.h }, last = strokes.at(-1), k = cornerOf([last], { wall: own, frac: 0.36, min: 0.9 });
  x.corner = { k, n: k ? (x.corner?.k === k ? x.corner.n : 0) + 1 : 0 };
  if (caps.length) x.stock = caps.length === 1 && caps[0] === 'universal' ? (x.stock || 0) + 1 : 0;
  if (out.m.type === 'jam' && M.rect) x.left = paintIn(M, { ...own, w: own.w * 0.22 }) < 0.002 && paintIn(M, own) > 0.012 ? (x.left || 0) + 1 : 0;
  if (out.ok) { const d = dayKey(); x.today = { d, n: x.today?.d === d ? x.today.n + 1 : 1 }; }
  x.cans ||= {};
  for (const id of cans) { const l = (x.cans[id] ||= []); if (!l.includes(n)) l.push(n); }
  for (const id of Object.keys(x.cans)) if (!(career.canById(id)?.ml > 0.5)) delete x.cans[id];
  return x;
}
const oldCan = (career) => Object.entries(career.d.sx?.cans || {}).find(([, l]) => l.length >= 3)?.[0];

// ---------- earlier careers ----------
const RUNS = 'sxRuns';
const runsOf = () => getMeta().flags[RUNS] || [];
export function keepRun(career) {
  const list = runsOf().slice(), c = career.d.created; let r = list.find((q) => q.c === c), old = JSON.stringify(r);
  if (!r) { r = { c }; list.push(r); } else list[list.indexOf(r)] = r = { ...r };
  Object.assign(r, { tag: career.tag, crew: career.d.crew || null, route: career.d.route || null, ans: career.d.picks?.['c3-05'] || null });
  if (JSON.stringify(r) !== old) metaFlag(RUNS, list.slice(-12));
}
const before = (career, key) => runsOf().filter((r) => r.c !== career.d.created && r[key]).at(-1)?.[key] || (key === 'route' ? getMeta().kings.at(-1)?.route : null) || null;
const oldTags = (career) => uniq([...runsOf().filter((r) => r.c !== career.d.created).map((r) => r.tag), ...getMeta().kings.map((k) => k.tag)]).filter((t) => t && t !== career.tag && t.length >= 3);

// ---------- words on the wall ----------
const asked = (out, career) => `${out.m.title} ${out.m.brief || ''} ${out.m.params?.theme || ''} ${out.m.params?.word || ''} ${JSON.stringify(out.m.params?.client || '')} ${career.tag}`.toUpperCase();
export function spokenWords(out, career) { // [[WORD, npc]] of the brief, without what the job itself asks for
  const no = asked(out, career), list = [];
  for (const [npc, t] of linesOf(out.m.intro, career)) if (npc) for (const w of t.match(/\p{L}+/gu) || []) {
    const u = w.toUpperCase(); if (u.length >= 4 && u.length <= 10 && !no.includes(u) && !list.some(([q]) => q === u)) list.push([u, npc]);
  }
  return list.slice(0, 40);
}
const painted = (out, career, word) => { const M = wallOf(out); return !!M && !asked(out, career).includes(word) && wordMatch(M, word) > 0; };
const heardIn = new WeakMap(); // the answer for one result, so that check, memo and reward read the wall once
function saidWord(out, career) {
  if (!heardIn.has(out)) { const M = wallOf(out); heardIn.set(out, (M && paintOf(M).length > 2 && spokenWords(out, career).find(([w]) => wordMatch(M, w))) || null); }
  return heardIn.get(out);
}
const angry = (career) => (career.d.flags.paalleMaalattu ? 'halla' : Object.entries(career.d.rel || {}).filter(([id, v]) => v <= -3 && NPCS[id]).sort((a, b) => a[1] - b[1])[0]?.[0] || null);

// ---------- 1. the five old tags ----------
const tag = (n, s) => registerSecret({ id: `raamiTag_${n}`, kind: 'tarina', pic: 'hh', ...s });
tag(1, {
  name: 'Hyllyn takana', tier: 2, line: 'Kaksi poikaa ja yksi lainattu purkki', riddle: 'Luuta näkee enemmän kuin kävijä.',
  text: 'Viidennellä siivouskerralla siirsit hyllyn. Takana oli kaksi kirjainta ja kahvikupin jälki. Raami sanoi, että ne tulivat talon mukana.',
  rumour: ['raami', 'Hyllyn takana on pölyä vuodelta yhdeksänkymmentäkuusi. Mä en ole siivonnut sitä. Mulla on syyni.'],
  on: ['result', 'count'], check: (p, c) => (c.d.counters.siivous || 0) >= 5 || (c.ms('c1-06').done || 0) >= 5, reward: { rel: { raami: 1 } },
});
tag(2, {
  name: 'Valkoisen alla', tier: 2, line: 'maalasivat yhtenä valoisana yönä, luvan kanssa,', riddle: 'Päivällä valkoinen on vain valkoinen.',
  text: 'Yöllä valkoinen ei ollut vielä kuiva. Kaksi kirjainta nousi sen läpi hetkeksi ja katosi, kun käänsit lamppua.',
  rumour: ['mirja', 'Valkoinen maali ei peitä kaikkea. Päivällä se vain näyttää siltä.'],
  on: 'result', check: (o) => o.m.id === 'c2-05' && o.ok && night(22, 4), reward: { rel: { mirja: 1 } },
});
tag(3, {
  name: 'Irtotiili', tier: 2, line: 'seinän, jonka he olivat ensin hävinneet.', riddle: 'Hävinnyt nojaa seinään. Voittaja ei ehdi.',
  text: 'Voitettuasi huomasit, mihin nojasit silloin, kun hävisit. Yksi tiili oli irti. Sen takana oli kaksi kirjainta.',
  rumour: ['kajo', 'Kellohallin tiilissä on yksi, joka liikkuu. Sen huomaa vasta, kun nojaa siihen oikein väsyneenä.'],
  on: 'result', check: (o, c) => o.m.id === 'c3-15' && o.ok && (c.ms('c3-15').fails || 0) >= 1, reward: { rel: { halla: 1 } },
});
tag(4, {
  name: 'Kääntöpuoli', tier: 2, line: 'Kukaan ei maksanut siitä mitään.', riddle: 'Paperilla on aina toinen puoli.',
  text: 'Käänsit toisenkin sopimuksen ympäri. Joku oli ehtinyt ensin: kaksi kirjainta ja päiväys, josta ei saa enää selvää.',
  rumour: ['raami', 'Mulle tarjottiin sopimusta kaksi kertaa. En muista, mitä siinä luki. Muistan, mitä mä piirsin sen taakse.'], rumourWhen: { chapter: 3, sponsor: false },
  on: ['result', 'flag'], check: (p, c) => !c.d.sponsors.length && Object.keys(c.d.flags).filter((k) => k.startsWith('sponsorNo_') && c.d.flags[k]).length >= 2, reward: { rel: { raami: 1 } },
});
tag(5, {
  name: 'Kuvan takana', tier: 2, line: 'Se on siellä vieläkin, kaiken alla.', riddle: 'Viimeinen kuva on otettu ensimmäisenä.',
  text: 'Viimeisen kuvan takana oli lyijykynällä kaksi kirjainta. Kerttu sanoi, ettei se ole hänen käsialaansa. Raami ei sanonut mitään.',
  rumour: ['kerttu', 'Valokuva näyttää kaiken paitsi sen, kuka piti kamerasta kiinni. Mä olen miettinyt sitä monta vuotta.'], rumourWhen: { chapter: 6 },
  on: ['result', 'flag'], check: (p, c) => !!c.d.flags.kertunKuva, reward: { rel: { tahka: 1 } },
});

// ---------- 2. habits ----------
const story = (id, s) => registerSecret({ id: `st-${id}`, kind: 'tarina', tier: 1, on: 'result', pic: id, ...s });
story('ikkuna', {
  name: 'Ikkunaostoksilla', line: 'Viisi käyntiä, nolla kuittia', riddle: 'Kaikkea ei tarvitse ostaa.',
  text: 'Viidennellä kerralla myyjä ei enää kysynyt, voiko auttaa. Hän nosti tiskille capin, jota ei löydy hinnastosta.',
  rumour: ['tero', 'Purkkikaupan myyjä muistaa ne, jotka vain katsoo. Se sanoo, että niissä on jotain rauhoittavaa.'],
  on: 'shop', check: (p, c) => (c.d.sx?.shop || 0) >= 5, reward: { items: [{ cap: 'skinny', n: 1, label: 'Tiskin vanhin skinny' }] },
});
story('kulma', {
  name: 'Sama kulma', line: 'Viimeinen veto, taas sama kulma', riddle: 'Kulmassa tekijä on yksin.',
  text: 'Viisi työtä peräkkäin päättyi samaan kulmaan. Joku on alkanut katsoa sinne ensin.',
  rumour: ['pirkko', 'Minä luen seinät lopusta alkuun. Viimeinen viiva kertoo, kuka oli lähdössä kotiin.'],
  check: (o, c) => !!wallOf(o) && (c.d.sx?.corner?.n || 0) >= 5, reward: { rep: 2, items: [{ tool: 'teippi', n: 1 }] },
});
story('vakiocap', {
  name: 'Kirje tehtaalta', line: 'Kahdeksan työtä, yksi ja sama cap', riddle: 'Tavallinen on harvinaisempaa kuin luulisi.',
  text: 'Kahdeksan työtä pelkällä vakiocapilla. Tehtaalta tuli kirje, jossa kiitettiin. Kuoressa oli mallikappale, jota ei ole tarkoitus käyttää.',
  rumour: ['vorna', 'Mä mittasin kerran vakiocapin. Se oli täsmälleen se, mitä luvattiin. Niin käy harvoin.'],
  check: (o, c) => !!wallOf(o) && (c.d.sx?.stock || 0) >= 8, reward: { items: [{ cap: 'skinny', n: 1, label: 'Tehtaan mallikappale' }] },
});
story('purkki', {
  name: 'Sama purkki', tier: 2, line: 'Sama purkki, kolmas luku', riddle: 'Vanha purkki tuntee käden.',
  text: 'Kolme lukua samalla purkilla. Etiketti on irti ja kylki naarmuilla, mutta aamulla se painoi enemmän kuin illalla.',
  rumour: ['ruusu', 'Mulla on vasara, johon on vaihdettu varsi kahdesti ja pää kerran. Se on silti sama vasara.'],
  check: (o, c) => !!oldCan(c), memo: (o, c) => ({ purkki: oldCan(c) }),
  reward: (o, c) => { const can = c.canById(oldCan(c)); if (can) can.ml = Math.min(400, can.ml + 90); return { items: [{ label: 'Purkki, joka ei suostu loppumaan' }] }; },
});
story('yksi-vari', {
  name: 'Yhden värin luku', tier: 2, line: 'Koko luku samaa väriä', riddle: 'Yksi riittää, jos se on oikea.',
  text: 'Kokonainen luku yhdellä värillä aina, kun sen sai itse valita. Kaupassa sut tunnetaan nyt sävynumerosta.',
  rumour: ['tilda', 'Söin kerran koko viikon pelkkää puuroa. Kolmantena päivänä se alkoi maistua joltain.'],
  check: (o, c) => { const k = c.d.sx?.ch; return !!o.chapterTo && !!k && !k.part && k.free >= 3 && k.co.length === 1; },
  reward: (o, c) => ({ items: [{ can: c.d.sx.ch.co[0], line: 'matte', n: 2 }] }),
});
story('puhdas-luku', {
  name: 'Luku ilman kumia', tier: 2, line: 'Ei yhtään yliviivausta', riddle: 'Puhdas sivu kääntyy hiljaa.',
  text: 'Kokonainen luku, eikä yhtään työtä tarvinnut selitellä. Raami huomasi sen ennen sinua. Pöydällä oli kaksi kuppia.',
  rumour: ['raami', 'Mulla on kaapissa kaksi kuppia. Toinen on käyttämättä. Se on niille, joiden vihossa ei ole yhtään yliviivausta.'],
  check: (o, c) => { const k = c.d.sx?.ch; return !!o.chapterTo && !!k && !k.part && k.jobs >= 6 && !k.bad; }, reward: { rel: { raami: 1 }, items: [{ label: 'Se toinen kuppi' }] },
});
story('sunnuntai', {
  name: 'Sunnuntaimaalari', line: 'Kolme työtä ja lepopäivä', riddle: 'Seitsemäs päivä tuoksuu pullalta.',
  text: 'Kolme työtä yhtenä sunnuntaina. Kioskin luukusta ojennettiin pulla ja sanottiin, että lepopäivä on tulkintakysymys.',
  rumour: ['samu', 'Sunnuntaina en paahda mitään. Silti joku käy aina kysymässä, onko pullaa. Maalia hihoissa, joka kerta.'],
  check: (o, c) => o.ok && !!wallOf(o) && weekdayNow() === 0 && c.d.sx?.today?.d === dayKey() && c.d.sx.today.n >= 3, reward: { rep: 3, items: [{ label: 'Pulla, jo vähän kuiva' }] },
});
story('tilaa', {
  name: 'Vasen reuna', tier: 2, line: 'Tilaa yhdelle', riddle: 'Tyhjä kohta voi olla varattu.',
  text: 'Kolmet jamit, ja joka kerta vasen reuna jäi tyhjäksi. Tuisku oli seissyt siinä koko ajan. Hän kiitti tilasta.',
  rumour: ['tuisku', 'Mä seison jameissa aina vasemmassa reunassa. Kukaan ei ole vielä huomannut, ja mä olen siitä vähän ylpeä.'],
  check: (o, c) => o.m.type === 'jam' && (c.d.sx?.left || 0) >= 3, reward: { rel: { tuisku: 2 } },
});

// ---------- 3. time and patience ----------
story('minuutti', {
  name: 'Minuutti hiljaa', line: 'Ensin minuutti tyhjää', riddle: 'Kiire näkyy viivassa.',
  text: 'Seisoit seinän edessä minuutin etkä tehnyt mitään. Ohikulkija luuli sinua teokseksi ja jätti euron.',
  rumour: ['sora', 'Tyhjä seinä on varattu ajatuksille. Varaus on voimassa minuutin kerrallaan.'],
  check: (o) => o.ok && !!wallOf(o) && firstStrokeAt() >= 60, reward: { items: [{ money: 1, label: 'Euro ohikulkijalta' }] },
});
story('sekunti', {
  name: 'Kellon paristo', tier: 2, line: 'Sekunti jäi käyttämättä', riddle: 'Viimeinen sekunti on pisin.',
  text: 'Työ oli valmis sekuntia ennen aikaa. Kello pysähtyi siihen eikä lähtenyt enää käyntiin, joten pidit sen pariston.',
  rumour: ['jonna', 'Mulla on kolme kelloa, ja yksi niistä jättää aina sekunnin. Se lukee listalla kohdassa muut.'],
  check: (o) => { const left = (o.m.constraints?.timeMin || 0) * 60 - o.time; return o.ok && left > 0 && left < 2; }, reward: { rep: 3, items: [{ label: 'Kellon paristo' }] },
});
story('viikko', {
  name: 'Viikkoa myöhemmin', line: 'Päivälleen viikko', riddle: 'Sama päivä, eri viikko.',
  text: 'Edellisestä kerrasta oli päivälleen viikko. Penkillä odotti vajaa valkoinen purkki, etiketti oveen päin.',
  rumour: ['mirja', 'Mulla on kansio asioille, jotka palaavat viikon päästä. Useimmat eivät palaa. Kansio on silti tärkeä.'],
  on: 'load', check: (p, c) => !!savedAt.get(c) && daysSince(savedAt.get(c)) === 7, reward: { items: [{ can: 'g7', line: 'matte', n: 1, ml: 200, label: 'Vajaa valkoinen purkki' }] },
});
story('aamu', {
  name: 'Kuuden kahvi', line: 'Kaupunki nukkui vielä', riddle: 'Aikaisin on joskus vain hyvin myöhään.',
  text: 'Työ oli valmis ennen kuin kaupunki heräsi. Pajan portailla oli kuppi kahvia, kansi kiinni, ei lappua.',
  rumour: ['samu', 'Ensimmäinen kupillinen lähtee joka aamu Pajakoulun portaille. En ole kysynyt, kenelle. Kuppi palaa tyhjänä.'],
  check: (o) => o.ok && !!wallOf(o) && hourNow() >= 5 && hourNow() < 7, reward: { rel: { raami: 1 }, items: [{ label: 'Kuppi kahvia, kansi kiinni' }] },
});
story('kuuntelija', {
  name: 'Viimeinen lause', line: 'Tärkein tuli vasta lopuksi', riddle: 'Hiljaisuuskin loppuu, jos sen antaa.',
  text: 'Et lähtenyt heti, kun puhe loppui. [nimi] sanoi vielä yhden asian, jota ei ollut suunnitellut sanovansa.',
  rumour: ['pirkko', 'Tärkein sanotaan vasta, kun toisen luullaan jo lähteneen. Näin sanoi joku, kun olin jo ovella.'],
  on: 'linger', check: () => true, memo: (p) => ({ nimi: nameOf(p.npc) }), reward: (p) => pleased(p.npc),
});

// ---------- 4. people ----------
const battle = (o) => (o.m.type === 'battle' || o.m.type === 'style' || o.res?.extra?.rival) && o.res?.extra?.res ? o.res.extra : null;
const rivalOf = (o) => { const r = battle(o)?.rival; return WRITER_BY_ID[r?.id || r] || null; };
story('napille', {
  name: 'Annettu voitto', tier: 2, line: 'Yhden illan Nappi oli paras', riddle: 'Joskus voittaa se, joka lähtee ensin.',
  text: 'Kolme vetoa, ja sitten laitoit purkin pois. Nappi ei kysynyt mitään. Aamulla oven kahvassa roikkui pussi, jossa oli vajaa oranssi.',
  rumour: ['sanni', 'Nappi kysyi multa, voiko voiton lainata. En tiennyt, mitä siihen vastataan.'],
  when: { done: 'c1-09' }, check: (o) => { const b = battle(o), M = wallOf(o); return !!b && !!M && rivalOf(o)?.id === 'nappi' && b.res === 'loss' && !b.dq && paintOf(M).length <= 3; },
  reward: { rel: { nappi: 2 }, items: [{ can: 'c106', line: 'matte', n: 1, ml: 90, label: 'Napin vajaa oranssi' }] },
});
story('vastustaja', {
  name: 'Toisen nimi', tier: 2, line: 'Väärä nimi, oikea puoli', riddle: 'Kohteliaisuus mahtuu kahteen metriin.',
  text: 'Maalasit vastustajan nimen omalle puolellesi. [nimi] katsoi sitä pidempään kuin omaansa.',
  rumour: ['kiisu', 'Joku maalasi kerran mun nimen, enkä se ollut mä! Se oli melkein parempi kuin mun!! Mietin sitä vieläkin.'],
  check: (o, c) => { const M = wallOf(o), w = rivalOf(o); return !!M && !!w && w.tag !== c.tag && (wordMatch(M, w.tag) > 0 || wordMatch(M, w.name) > 0); },
  memo: (o) => ({ nimi: rivalOf(o).name, id: rivalOf(o).id }), reward: (o) => pleased(rivalOf(o).id),
});
story('sana', {
  name: 'Sanasta sanaan', tier: 2, line: 'Joku sanoi sen ensin', riddle: 'Sanat kuivuvat hitaammin kuin maali.',
  text: 'Seinässä luki [sana]. [nimi] oli juuri sanonut sen, eikä ollut tarkoittanut sitä seinälle.',
  rumour: ['pirkko', 'Varo, mitä sanot, jos toisella on purkki kädessä. Se on lainaus. En muista, keneltä.'],
  check: (o, c) => !!saidWord(o, c), memo: (o, c) => { const [w, npc] = saidWord(o, c); return { sana: w, nimi: nameOf(npc) }; }, reward: (o, c) => pleased(saidWord(o, c)[1]),
});
story('kiitos', {
  name: 'Kiitos', tier: 2, line: 'Kolme ihmistä vastasi: ole hyvä', riddle: 'Lyhyt sana, jota kukaan ei tilaa.',
  text: 'Maalasit seinään kiitoksen etkä sanonut, kenelle. Seuraavana päivänä kolme ihmistä oli ottanut sen itselleen.',
  rumour: ['kerttu', 'Seinille toivotaan kaikenlaista. Yhtä sanaa ei ole toivonut vielä kukaan. En sano, mitä. Se pilaisi sen.'],
  check: (o, c) => painted(o, c, 'KIITOS'), reward: (o) => pleased(o.m.giver),
});
story('anteeksi', {
  name: 'Anteeksi', tier: 3, line: 'Seinän raskain sana', riddle: 'Raskainkin sana on vain kirjaimia.',
  text: 'Kirjoitit sen isoilla kirjaimilla, eikä se silti ollut helppoa. [nimi] ei vastannut mitään, mutta otti kuvan.',
  rumour: ['halla', 'Anteeksipyyntö on liian pitkä sana throw-upiksi. Siksi kukaan ei tee sitä.'],
  check: (o, c) => !!angry(c) && (painted(o, c, 'ANTEEKSI') || painted(o, c, 'SORI')), memo: (o, c) => ({ nimi: nameOf(angry(c)) }), reward: (o, c) => pleased(angry(c), 2),
});

// ---------- 5. stubborn hands ----------
story('neljas', {
  name: 'Neljäs kerta', line: 'Kolme eitä ja yksi joo', riddle: 'Seinäkin väsyy sanomaan samaa.',
  text: 'Kolme kertaa seinä sanoi ei. Neljännellä se kyllästyi sanomaan.',
  rumour: ['raami', 'Tunsin yhden, joka hävisi samalle seinälle kolme kertaa. Sitten se seinä kyllästyi.'],
  check: (o, c) => o.ok && (c.ms(o.m.id).fails || 0) >= 3, reward: { rep: 4 },
});
story('pisara', {
  name: 'Viimeinen pisara', tier: 2, line: 'Reppu kolisi tyhjää', riddle: 'Pohjalla on aina jotain.',
  text: 'Reppu oli niin tyhjä, että sen kuuli. Vuorin alta löytyi purkki, jota et muista ostaneesi.',
  rumour: ['tero', 'Tyhjä reppu painaa enemmän kuin täysi. Kysy keneltä vaan, joka on kantanut tyhjää.'],
  check: (o, c) => o.ok && !!wallOf(o) && c.totalMl() < 15, reward: { items: [{ can: 'g4', line: 'matte', n: 1, ml: 240, label: 'Unohdettu purkki' }] },
});
story('veto', {
  name: 'Yksi veto', tier: 3, line: 'Alku ja loppu samaa viivaa', riddle: 'Kirjaimet pitävät toisiaan kädestä.',
  text: 'Et nostanut sormea kertaakaan. Utu katsoi seinää pitkään ja sanoi: noin.',
  rumour: ['utu', 'Kerran. Se riitti.'],
  check: (o) => { const M = wallOf(o), s = M && oneStroke(paintOf(M), { spare: 3 }); return o.ok && !!s && strokeCm(s) >= 150; }, reward: { rel: { utu: 1 }, items: [{ cap: 'superskinny', n: 1 }] },
});
story('tahti', {
  name: 'Tähti ilman sapluunaa', line: 'Yksi sakara on pidempi', riddle: 'Vino on tekijän nimi.',
  text: 'Tähti vapaalla kädellä. Yksi sakara on muita pidempi, ja siitä sen tunnistaa sinun tekemäksesi.',
  rumour: ['raami', 'Sapluunalla kaikki osaa tehdä tähden. Siksi kukaan ei muista niistä yhtäkään.'],
  check: (o) => { const M = wallOf(o); return !!M && shapeMatch(paintOf(M).filter((s) => !s.masks?.length), 'star', { min: 25 }) > 0; }, reward: { items: [{ tool: 'pahvi', n: 1 }] },
});
story('kierre', {
  name: 'Perhosen rata', tier: 3, line: 'Joku oli lentänyt sen ensin', riddle: 'Valo vetää, eikä päästä irti.',
  text: 'Yksi kiertävä veto kellohallin tiileen. Lampun yöperhonen laskeutui sen keskelle ja oli poissa ennen kuin sait kuvan.',
  rumour: ['kajo', 'Kellohallissa on yöperhonen, joka kiertää lamppua. Katsoin sitä kerran koko yön. Sillä on yksi ainoa reitti.'],
  check: (o) => { const M = wallOf(o); return M?.wall.id === 'yotiili' && paintOf(M).some((s) => shapeMatch([s], 'spiral', { min: 25 }) > 0); }, reward: { items: [{ can: 'n0', line: 'neon', n: 1, ml: 100, label: 'Vajaa neon, jota kukaan ei kaipaa' }] },
});
story('ensimmainen', {
  name: 'Sama vuorolista', tier: 2, line: 'Vuoro yksi, sama nimi', riddle: 'Tie ylös alkaa ovelta, jonka jo tunnet.',
  text: 'Kuninkaana takaisin ensimmäiselle seinälle. Sannin listassa sun nimi oli yhä samassa kohdassa, lyijykynällä.',
  rumour: ['sanni', 'En ole vaihtanut sitä ensimmäistä vuorolistaa. Siinä on yksi nimi, joka voi vielä tulla takaisin.'],
  when: { flag: 'vesitorniKing' }, check: (o) => o.m.id === 'c1-05' && o.ok, reward: { rel: { sanni: 1 }, items: [{ can: 'g0', line: 'matte', n: 1, label: 'Musta, jolla kaikki alkoi' }] },
});

// ---------- 6. only on a later career ----------
const again = (id, s) => story(id, { kind: 'ng', tier: 2, meta: true, when: { meta: { runs: 2 } }, ...s });
again('toinen-vastaus', {
  name: 'Toinen vastaus', line: 'Tällä kertaa toisin', riddle: 'Sama kysymys, toinen uni.',
  text: 'Viimeksi vastasit toisin. Halla katsoi sinua kuin olisi muistanut senkin.',
  rumour: ['halla', 'Näin unta, että sä vastasit toisin. Se ei ollut parempi uni. Se oli eri.'], rumourWhen: { notDone: 'c3-05' },
  on: 'pick', check: (p, c) => { const a = before(c, 'ans'); return p.id === 'c3-05' && !!a && a !== c.d.picks['c3-05']; }, reward: { rel: { halla: 1 } },
});
again('toinen-crew', {
  name: 'Toinen pöytä', line: 'Purkki toisesta pöydästä', riddle: 'Tuoli jäi lämpimäksi.',
  text: 'Istut eri pöydässä kuin viimeksi. [nimi] jätti sulle silti purkin, eikä osannut sanoa, miksi.',
  rumour: ['jonna', 'Jameissa on aina yksi pöytä, josta katsotaan toista pöytää. En ole saanut sitä vielä millekään listalle.'], rumourWhen: { crew: false },
  on: 'crew', check: (p, c) => { const a = before(c, 'crew'); return !!a && !!c.d.crew && a !== c.d.crew; }, memo: (p, c) => ({ nimi: nameOf(CREWS[before(c, 'crew')]?.leader) }),
  reward: { items: [{ can: 'c101', line: 'matte', n: 1, label: 'Purkki toisesta pöydästä' }] },
});
again('toinen-tie', {
  name: 'Jalanjäljet', line: 'Kenkä oli sun kokoa', riddle: 'Risteyksessä on kulunut kohta.',
  text: 'Tällä tiellä oli valmiiksi jalanjäljet. Kenkä oli sun kokoa, mutta askel oli pidempi.',
  rumour: ['kannas', 'Työmaan mudassa oli aamulla jälki, joka lähti kahteen suuntaan. Samoilla kengillä. Kirjasin sen säähän.'], rumourWhen: { route: false },
  on: 'route', check: (p, c) => { const a = before(c, 'route'); return !!a && !!c.d.route && a !== c.d.route; }, reward: { rep: 5 },
});
again('vanha-nimi', {
  name: 'Vanha nimi', tier: 3, line: 'Nimi, jota ei ole ollut', riddle: 'Joku oli täällä ennen sinua, samoilla käsillä.',
  text: 'Seinässä luki [sana]. Kukaan ei tiennyt, kenen se on. Paitsi sinä.',
  rumour: ['raami', 'Mä en unohda nimiä. Välillä muistan yhden, jota ei ole ollut.'],
  check: (o, c) => { const M = wallOf(o); return !!M && oldTags(c).some((t) => wordMatch(M, t) > 0); }, memo: (o, c) => ({ sana: oldTags(c).find((t) => wordMatch(wallOf(o), t) > 0) }), reward: { rel: { raami: 1 } },
});

// ---------- the one who stays ----------
// Everybody has one more thing to say to somebody who does not leave right after the last line. Said once in a career.
const LATER = {
  raami: 'Vielä täällä? Hyvä. Suurin osa lähtee ennen kuin kahvi on valmista.', sanni: 'Sä jäit. Luulin jo puhuvani tyhjälle huoneelle. Teen sitä joskus.',
  tero: 'Ai niin, sun takarengas on vajaa. Siis jos sulla olisi pyörä.', nappi: 'Mitä sä siinä vielä? En mä oo hermostunut! Vähän vaan.', rosti: 'Mä nojaan nyt tähän seinään. Sä voit nojata tohon toiseen.',
  utu: 'Niin.', kiisu: 'Sä oot yhä siinä! Mä ehdin jo keksiä kaksi uutta kirjainta!', vorna: 'Kaksikymmentäviisi sekuntia. Mä laskin.', halla: 'Sä et lähtenyt. Yleensä ne lähtee.',
  myrsky: 'Rintama on pysähtynyt. Siis sinä. Arvostan säätä, joka pysyy paikallaan.', tahka: 'Moni tulee tänne kysymään jotain. Sä vain olet. Se on parempi.',
  jonna: 'Sä seisot kohdassa, jossa listan mukaan ei ole ketään. Mä lisäsin sut.', mirja: 'Kansio on kiinni, joten tämä ei ole virallista: mä pidän siitä seinästä.',
  aaro: 'Odota, odota! Nyt se lamppu… ei. Melkein. Mutta sä näit sen, eikö niin?', kallioportti: 'Meillä ei ole kiire. Käyminen hoitaa sen puolen.',
  leena: 'Kun täällä on hiljaista, vaunu naksahtaa. Se on lämpölaajenemista. Virallisesti.', kannas: 'Eihän täällä kukaan odota. Työmaalla se tarkoittaa, että kaikki on myöhässä.',
  kajo: 'Näin hiljaista ei ole edes neljältä aamulla. Kaadanko sulle termarista?', tilda: 'Mietin vielä sitä sävyä. Paahtoleipä, kolmas minuutti.', ruusu: 'Laskin jo lähteneet. Tuli yksi liian vähän.',
  ossi: 'Hiiva tekee työnsä vasta, kun kaikki ovat lähteneet. Sä olisit huono hiiva.', aho: 'Mulla on avain myös oveen, jota ei ole. Kukaan ei ole vielä kysynyt.',
  samu: 'Kahvila on kiinni, mutta kuppi on lämmin. Älä kerro ovelle.', pirkko: 'Jäit lukemaan loppuun. Se on harvinaisempaa kuin ensipainos.',
  kerttu: 'Vesimittari raksuttaa hiljaa. Sen kuulee vain, kun kukaan ei puhu. No niin, nyt mä pilasin sen.', pilkku: 'Mä luulin et sä lähit jo! Harjottelin just, miten mä sanon sulle huomenna moi!',
  loimu: 'Sä et räpäytä silmiä. Pidän siitä.', kaamo: 'Hyvä.', sora: 'Viivyit. Sille ei ole varausta. Olkoon.', tuisku: 'Kerroin tässä jo yhden vitsin. Hiljaa. Se oli hyvä.',
  varis: 'Mulla on kolme minuuttia seuraavaan kohteeseen. Kaksi ja puoli. Olkoon, seisotaan.', hovi: 'Useimmat lähtevät, kun lopetan hymyilemisen. Kiitos.',
  sillankorva: 'Onko tässä vielä jokin kohta? Ei. Sitten tässä on vain kaksi ihmistä. Erikoista.', '': 'Hetkeen kukaan ei sano mitään. Kukaan ei myöskään lähde.',
};
const STAY = 25000;
function listen(d) {
  const next = d.querySelector('.btn.accent'), list = d.querySelector('.ura-scene-l'), career = getCareer(); if (!next || !list || !career) return;
  let timer = 0; const off = () => clearTimeout(timer);
  const more = () => {
    const who = [...list.querySelectorAll('.ura-line')].at(-1)?.querySelector('.ura-say b')?.textContent || '', npc = Object.keys(NPCS).find((id) => NPCS[id].name === who) || '';
    const x = keepOf(career), text = LATER[npc] || LATER['']; x.heard ||= []; if (!d.open || x.heard.includes(npc)) return;
    x.heard.push(npc);
    const row = lineEl([LATER[npc] ? npc : '', text]); row.classList.add('in'); list.append(row); list.scrollTop = 1e6; career.emit('linger', { npc });
  };
  const arm = () => { off(); if (next.textContent === 'Selvä') timer = setTimeout(more, STAY); };
  next.addEventListener('click', () => setTimeout(arm)); d.addEventListener('close', off, { once: true }); arm();
}
function visit(d) { // looking around in the shop; the player's own bag is not a visit
  const career = getCareer(); if (!career || d.querySelector('.ura-tab.on')?.textContent === 'Reppu') return;
  const spent = career.d.stats.spent; d.addEventListener('close', () => career.emit('shop', { spent: career.d.stats.spent - spent }), { once: true });
}

// ---------- the running game ----------
export function initStories(a) {
  app = a;
  beforeEvent((ev, w, career) => {
    if (ev === 'app') { if (w.career === 'start') hand.cans.clear(); if (w.stroke?.invId) hand.cans.add(w.stroke.invId); return; }
    if (!career) return;
    if (ev === 'result') record(career, w, wallOf(w));
    if (ev === 'shop') { const x = keepOf(career); x.shop = w.spent > 0 ? 0 : (x.shop || 0) + 1; }
    if (ev === 'load' || ev === 'crew' || ev === 'route' || ev === 'pick') keepRun(career);
  });
  if (typeof MutationObserver === 'undefined' || !document?.body?.nodeType) return;
  new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.classList?.contains('ura-shop')) visit(n); else if (n.classList?.contains('ura-scene')) listen(n); }).observe(document.body, { childList: true });
}
