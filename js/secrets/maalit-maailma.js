// Small things in the world that nobody mentions: words, days, a coffee stain, a ball in a can. And what one career leaves to the next.
// record: career.d.sx.tahra { n: how often the notebook has been opened after new work, at: works at the last time }.
// Meta flag sxKirje = the letter of the last finished career { c, tag, route, colour (family), jobs }.
import { registerSecret, beforeEvent, keepOf } from './registry.js';
import { wordMatch, dayKey, isDate, hourNow, weekdayNow } from './detect.js';
import { familyOrder } from './maalit-tunnista.js';
import { kingCanOf } from './maalit-varit.js';
import { dice } from './rumours.js';
import { now, registerCond } from '../career/cond.js';
import { getCareer, onCareer } from '../career/state.js';
import { getMeta, metaFlag } from '../career/meta.js';
import { MISSION_BY_ID } from '../career/missions.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { reduced } from '../career/polish.js';
import { el } from '../career/ui.js';

let app = null, hub = null, wallOf = () => null;
const world = (id, s) => registerSecret({ id, kind: 'aika', tier: 1, on: 'result', ...s });
const strokesOf = (M) => M.strokes.filter((s) => s.color && s.pts?.length);

// ---------- words and colours ----------
world('kaiku', {
  name: 'Kaiku', kind: 'tarina', tier: 2, line: 'Tunneli vastasi', riddle: 'Huuda, niin se vastaa. Maalaa, niin se miettii.',
  text: 'Kirjoitit tunneliin KAIKU. Aamulla sama sana luki tunnelin toisessa päässä, vähän himmeämpänä. Kaupunki sanoi, ettei sillä ole asiasta merkintää.',
  rumour: ['utu', 'Tunneli kuulee. Se vastaa hitaasti.'],
  check: (o, c) => { const M = wallOf(o); return !!M && M.wall.id === 'underpass' && !JSON.stringify([o.m.title, o.m.params?.theme, o.m.params?.word]).toUpperCase().includes('KAIKU') && c.tag !== 'KAIKU' && wordMatch(M, 'KAIKU') > 0; },
  reward: { rel: { utu: 1 }, rep: 3 },
});
const BOW = ['Punainen', 'Oranssi', 'Keltainen', 'Vihreä', 'Sininen', 'Violetti'];
export const bowOrder = (strokes) => { const f = familyOrder(strokes, 15).filter((x) => BOW.includes(x)).join(); return f === BOW.join() || f === BOW.slice().reverse().join(); };
world('sateenkaari', {
  name: 'Oikeassa järjestyksessä', kind: 'maali', tier: 2, line: 'Kuusi purkkia samassa jonossa kuin taivaalla', riddle: 'Taivaalla on yksi jono, jossa kukaan ei etuile.',
  text: 'Otit värit repusta siinä järjestyksessä kuin sade ne tekee. Tilda näki sen kadun toiselta puolelta ja unohti ylittää kadun.',
  rumour: ['tilda', 'Mä järjestän sukat samalla tavalla kuin sade. Kukaan ei ole kysynyt, mitä se tarkoittaa.'],
  check: (o) => { const M = wallOf(o); return !!M && bowOrder(strokesOf(M)); }, reward: { items: [{ can: 'k0', line: 'candy', n: 1 }] },
});

// ---------- days ----------
// midsummer eve is the Friday between June 19 and 25; the night lasts until five on Saturday
export function midsummerNight(d = now()) {
  const h = d.getHours(), t = new Date(d); if (h < 5) t.setDate(t.getDate() - 1); else if (h < 21) return false;
  return t.getMonth() === 5 && t.getDay() === 5 && t.getDate() >= 19 && t.getDate() <= 25;
}
world('juhannusyo', {
  name: 'Yötön yö', line: 'Valo ei lähtenyt kotiin', riddle: 'Yhtenä yönä vuodessa ei tarvita lamppua.',
  text: 'Juhannusyönä maali kuivui auringossa. Kiisu oli kerännyt seitsemän kukkaa tyynyn alle ja näki unta seinästä, jossa ei ollut reunoja.',
  rumour: ['kiisu', 'Yhtenä yönä vuodessa mä en nuku ollenkaan, koska silloin värit ei mene kiinni! Sä tiedät, mikä yö!'],
  check: (o) => o.ok && !!wallOf(o) && midsummerNight(), reward: { rel: { kiisu: 1 }, items: [{ label: 'Seitsemän kukkaa' }, { can: 'c102', line: 'matte', n: 1 }] },
});
world('ensilumi', {
  name: 'Ensilumi', line: 'Ensimmäinen hiutale osui märkään maaliin', riddle: 'Valkoinen on hiljaisin väri.',
  text: 'Joulukuun ensimmäiset päivät. Yksi hiutale jäi maaliin kiinni ja suli sen läpi. Jäljen näkee vain, jos tietää, mistä katsoo.',
  rumour: ['myrsky', 'Ensilumi tulee joka vuosi yhdelle seinälle ennen muita. Mulla on siitä havaintoja, mutta ei todisteita.'],
  check: (o) => o.ok && !!wallOf(o) && isDate('12-01', '12-07'), reward: { rep: 2, items: [{ can: 'g7', line: 'gloss', n: 1, label: 'Lumenvalkoinen purkki' }] },
});
const TIN = ['laiva', 'avain', 'silta', 'kruunu', 'kala', 'portaat'];
world('uusivuosi', {
  name: 'Tina', line: 'Vuosi vaihtui, maali ei ehtinyt kuivua', riddle: 'Vanha vuosi kuivuu yhdessä yössä.',
  text: 'Vuodenvaihteen työ. Raami sulatti tinaa hellalla ja kaatoi sen siivousämpäriin. Hän sanoi, että se on [kuva]. Sinä näit purkin.',
  rumour: ['raami', 'Mä kaadan joka vuosi tinan siihen siivousämpäriin. Joka vuosi siitä tulee sama kuva. En kerro, mikä.'],
  check: (o) => !!wallOf(o) && (isDate('01-01') || (isDate('12-31') && hourNow() >= 15)), memo: (o, c) => ({ kuva: TIN[Math.floor(dice(`tina:${c.d.created}`)() * TIN.length)] }),
  reward: { rel: { raami: 1 }, items: [{ label: 'Tinapala' }] },
});
// the career's own day: the same day of a later month as when it began
export function careerMonths(career, d = now()) {
  const a = new Date(career.d.created), n = (d.getFullYear() - a.getFullYear()) * 12 + d.getMonth() - a.getMonth();
  return n >= 1 && d.getDate() === Math.min(a.getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) ? n : 0;
}
const since = (n) => (n % 12 === 0 ? (n === 12 ? 'Vuosi' : `${n / 12} vuotta`) : n === 1 ? 'Kuukausi' : `${n} kuukautta`);
world('merkkipaiva', {
  name: 'Merkkipäivä', line: 'Joku oli laskenut päivät', riddle: 'Seinällä on syntymäpäivä. Sinullakin.',
  text: '[aika] siitä, kun astuit ensimmäisen kerran Pajakouluun. Raami oli leiponut kakun. Se oli harmaa ja maistui kahvilta. Söitte sen kokonaan.',
  rumour: ['raami', 'Mulla on kalenterissa yksi rengas joka kuussa. En ole kertonut kenellekään, mikä päivä se on.'],
  check: (o, c) => !!wallOf(o) && careerMonths(c) > 0, memo: (o, c) => ({ aika: since(careerMonths(c)) }), reward: { rel: { raami: 1 }, items: [{ label: 'Pala harmaata kakkua' }] },
});

// ---------- the coffee stain in the notebook ----------
const RINGS = 12;
world('kahvitahra', {
  name: 'Kahvitahra', kind: 'tarina', line: 'Kaksitoista kuppia, yksi rengas', riddle: 'Jokainen kirja muistaa, mitä sen päällä on pidetty.',
  text: 'Muistikirjan kulmaan kasvoi tahra. Kukaan ei myöntänyt laskeneensa kuppia siihen. Kun rengas sulkeutui, se näytti ihan vesitornilta ylhäältä päin.',
  rumour: ['samu', 'Kuppi jättää aina renkaan. Mä en pyyhi niitä. Ne on tän kahvilan vuosirenkaat.'],
  on: 'muistikirja', check: (p, c) => (c.d.sx?.tahra?.n || 0) >= RINGS, reward: { rel: { raami: 1 }, items: [{ label: 'Rengas, joka sulkeutui' }] },
});
export function stainGrows(career) { // once after every new job, however many times the book is opened
  const x = keepOf(career), t = (x.tahra ||= { n: 0, at: -1 }), st = career.d.stats, jobs = st.done + st.failed; if (jobs > t.at) { if (t.at >= 0 || jobs > 0) t.n++; t.at = jobs; } return t.n;
}
function stain(n, seed) { // a ring that closes little by little, with the drops around it
  const S = 170, c = el('canvas', 'sxm-tahra'), k = Math.min(2, window.devicePixelRatio || 1), g = c.getContext('2d'), R = dice(`tahra:${seed}`), full = Math.min(1, n / RINGS); c.width = c.height = S * k; c.setAttribute('aria-hidden', 'true'); g.scale(k, k);
  const cups = Math.min(3, 1 + Math.floor(n / 5));
  for (let u = 0; u < cups; u++) {
    const cx = S / 2 + (R() - 0.5) * 16 * u, cy = S / 2 + (R() - 0.5) * 16 * u, r = 50 + R() * 5, a0 = R() * 6.3, turn = Math.PI * 2 * Math.min(1, (u ? 0.5 : 0.28) + full * (0.45 + R() * 0.3)), ph = R() * 6;
    for (let a = 0; a < turn; a += 0.012) { const edge = Math.min(1, a / 0.25, (turn - a) / 0.25 + (turn > 6.27 ? 1 : 0)), w = (1.6 + 1.5 * Math.sin(a * 2 + ph) ** 2) * (0.5 + full * 0.8), q = r + Math.sin(a * 3 + ph) * 1.3; g.globalAlpha = 0.055 * edge * (0.6 + R() * 0.8); g.fillStyle = '#c08a4e'; g.beginPath(); g.arc(cx + Math.cos(a + a0) * q, cy + Math.sin(a + a0) * q, w, 0, 7); g.fill(); }
  }
  g.fillStyle = '#c08a4e'; for (let i = 0; i < n; i++) { const a = R() * 6.3, q = 62 + R() * 18; g.globalAlpha = 0.16 + R() * 0.14; g.beginPath(); g.arc(S / 2 + Math.cos(a) * q, S / 2 + Math.sin(a) * q, 0.8 + R() * 2, 0, 7); g.fill(); }
  return c;
}
function book(d) {
  const career = getCareer(), page = d.querySelector('.ura-book-p'); if (!career || !page) return;
  const n = stainGrows(career); if (n > 0) page.append(stain(n, career.d.created)); career.emit('muistikirja', { n });
}

// ---------- the ball that comes out of the can ----------
world('kuula', {
  name: 'Karannut kuula', kind: 'tarina', tier: 2, line: 'Jokin kolahti lattialle', riddle: 'Purkissa asuu joku, joka haluaa ulos.',
  text: 'Ravistit niin pitkään, että sekoituskuula löysi tien ulos. Se vieri kadun yli, pysähtyi kaivon reunalle ja mietti hetken. Sait sen kiinni.',
  rumour: ['ruusu', 'Avasin kerran purkin sorvilla. Kuula katsoi mua. Panin kannen takaisin.'],
  on: 'kuula', check: () => true, reward: { items: [{ label: 'Sekoituskuula' }, { cap: 'skinny', n: 1 }] },
});
const SHAKE = 20; let shakeT = 0, rolled = 0;
export function rollBall() { // a small steel ball across the lower edge of the wall; it takes nothing and stops nothing
  const stage = document.querySelector('#stage'); if (!stage || Date.now() - rolled < 60000) return false; rolled = Date.now();
  if (!reduced()) { const b = el('i', 'sxm-kuula'); b.setAttribute('aria-hidden', 'true'); stage.append(b); b.addEventListener('animationend', () => b.remove()); setTimeout(() => b.remove(), 7000); }
  if (hub?.runner?.active) getCareer()?.emit('kuula', {}); return true;
}
function shaking(on) { clearTimeout(shakeT); shakeT = on ? setTimeout(() => { if (app.shaking && app.press == null) rollBall(); }, SHAKE * 1000) : 0; }

// ---------- first snow and Christmas on the map: a few slow flakes, once a visit ----------
export const snowDay = () => isDate('12-01', '12-07') || isDate('12-24', '12-26');
let snowed = '';
function snow() {
  if (!snowDay() || reduced() || snowed === dayKey() || !hub?.visible) return; const host = hub.root.querySelector('.ura-mapwrap'); if (!host) return; snowed = dayKey();
  const box = el('div', 'sxm-lumi'), R = dice(`lumi:${dayKey()}`); box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 26; i++) { const f = el('i'), s = 2 + R() * 3.5; f.style.cssText = `left:${(R() * 100).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;opacity:${(0.35 + R() * 0.45).toFixed(2)};--x:${((R() - 0.5) * 90).toFixed(0)}px;animation-duration:${(11 + R() * 9).toFixed(1)}s;animation-delay:${(R() * 9).toFixed(1)}s`; box.append(f); }
  host.append(box); setTimeout(() => box.remove(), 31000);
}

// ---------- what one career leaves to the next ----------
const kingBefore = (career) => getMeta().kings.filter((k) => k.tag && k.t < career.d.created).at(-1) || null;
const letter = (career) => { const l = getMeta().flags.sxKirje; return l && l.c !== career.d.created && l.c < career.d.created ? l : null; };
const again = (id, s) => registerSecret({ id, kind: 'ng', tier: 2, meta: true, on: 'result', when: { meta: { runs: 2, endings: 1 } }, ...s });
again('kingin-purkki', {
  name: 'Kaapin perällä', line: 'Joku jätti sen seuraavalle', riddle: 'Kaapissa on aina yksi hylly, jota kukaan ei siivoa.',
  text: 'Siivosit Pajakoulun kaapin. Perällä oli purkki, jonka kylkeen oli kirjoitettu [nimi]. Raami sanoi: se jätti sen sille, joka jaksaa siivota.',
  rumour: ['raami', 'Kaapin perällä on yksi purkki, jota mä en ole saanut siirrettyä. Se odottaa jotakuta. En mua.'],
  check: (o, c) => o.m.id === 'c1-06' && o.ok && !!kingBefore(c), memo: (o, c) => ({ nimi: kingBefore(c).tag }), reward: (o, c) => ({ items: [{ can: kingCanOf(kingBefore(c).route), line: 'kingi', n: 1, label: `Purkki, jossa lukee ${kingBefore(c).tag}` }] }),
});
const PART = { Keltainen: 'keltaista', Oranssi: 'oranssia', Punainen: 'punaista', Pinkki: 'pinkkiä', Violetti: 'violettia', Indigo: 'indigoa', Sininen: 'sinistä', Turkoosi: 'turkoosia', Petrooli: 'petroolia', Vihreä: 'vihreää', Lime: 'limeä', Ruskea: 'ruskeaa', Neon: 'neonia', Metalli: 'kromia', Candy: 'candya', Liitu: 'liitua', Löydetyt: 'sävyä, jolla ei ole nimeä' };
export const letterText = (l) => `Hei sinä. Viimeksi meidän nimi oli ${l.tag}. Töitä tuli tehtyä ${l.jobs}, ja melkein kaikissa oli ${PART[l.colour] || 'mustaa'}. En kerro, miten siinä kävi. Kokeile tällä kertaa jotain, mitä mä en uskaltanut. Terveisin sinä.`;
again('kirje-itselle', {
  name: 'Kirje itselle', tier: 3, line: 'Käsiala oli tuttu', riddle: 'Kirje kulkee joskus väärään suuntaan.',
  text: 'Oven alta oli työnnetty kirje. Kuoressa luki sinun nimesi, sisällä puhuttiin nimestä [nimi]. Käsiala oli sinun. Kirje on tallessa merkinnöissä.',
  rumour: ['pirkko', 'Joku pyysi minua säilyttämään kirjettä, kunnes hän tulee hakemaan sen itseltään. Outo lause. Säilytin silti.'], rumourWhen: { chapter: 2 },
  check: (o, c) => c.d.chapter >= 3 && !!letter(c), memo: (o, c) => ({ nimi: letter(c).tag }), reward: (o, c) => ({ rep: 5, note: { id: 'sx-kirje', title: 'Kirje itseltä', text: letterText(letter(c)) } }),
});
const keepLetter = (career) => { // the most used colour of the paint that is known: the last belts, else the first can
  const by = {}; for (const b of Object.values(career.d.belts || {})) for (const k of b.keys || []) { const f = COLOR_BY_ID[k.split('|')[0]]?.family; if (f && f !== 'Harmaat') by[f] = (by[f] || 0) + 1; }
  const f = Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0]; metaFlag('sxKirje', { c: career.d.created, tag: career.tag, route: career.d.route || null, colour: f || '', jobs: career.d.stats.done });
};
// Halla's offer in the harbour has three answers. Somebody who has stood there before has a fourth one; the story goes on as after a no.
export const FOURTH = {
  id: 'sx-muistan', name: 'Sä tiedät jo, mitä mä vastaan', short: '...', color: '#c9c4d8', hide: true, when: { sxVastannut: true }, body: ['Olet seissyt tässä ennenkin. Lamppu surisi silloin samaa nuottia.'],
  set: { picks: { 'c3-05': 'ei' }, flags: { hallaTarjous: 'ei', hallaMuisti: true }, lean: { crew: 1 }, rel: { halla: 3 } }, line: 'Kumpikaan ei sanonut vastausta ääneen. Pidit oman nimesi.',
  after: [['halla', 'Mä näin tän kohdan jo kerran. Siinä sä seisoit just noin.'], ['halla', 'Hyvä. Sitten meidän ei tarvitse selittää mitään.'], ['', 'Halla sammutti lampun ja sytytti sen uudestaan. Surina oli sama.']],
};
registerCond('sxVastannut', (v, c) => (getMeta().flags.sxRuns || []).some((r) => r.c !== c.d.created && r.ans), () => 'Et ole vielä seissyt tässä');
again('neljas-vastaus', {
  name: 'Neljäs vastaus', tier: 3, when: { meta: { runs: 2 } }, line: 'Kysymys oli tuttu, vastaus uusi', riddle: 'Kolme vastausta riittää sille, jolta kysytään ensimmäistä kertaa.',
  text: 'Hallan tarjoukseen on kolme vastausta. Sinulla oli neljäs, koska olit kuullut kysymyksen ennenkin. Lamppu surisi samaa nuottia.',
  rumour: ['halla', 'Joskus kysyn jotain, ja toinen näyttää siltä, että on jo vastannut. Silloin mä en tiedä, kumpi meistä uneksii.'], rumourWhen: { notDone: 'c3-05' },
  on: 'pick', check: (p) => p.option === FOURTH.id, reward: { rep: 5 },
});

export function initWorld(a, h, wall) {
  app = a; hub = h; wallOf = wall;
  const o = MISSION_BY_ID['c3-05']?.params?.options; if (Array.isArray(o) && !o.some((x) => x.id === FOURTH.id)) o.push(FOURTH);
  onCareer((career) => career.on('ending', () => keepLetter(career)));
  beforeEvent((ev, w) => { if (ev === 'app' && w.stroke) clearTimeout(shakeT); });
  if (typeof MutationObserver === 'undefined' || !document?.body?.nodeType) return;
  document.addEventListener('keydown', (e) => { if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey) shaking(true); }, true);
  document.addEventListener('keyup', (e) => { if (e.code === 'KeyR') shaking(false); }, true);
  new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.classList?.contains('ura-book')) book(n); }).observe(document.body, { childList: true });
  hub.onRender?.(() => snow());
}
