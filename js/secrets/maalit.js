// Secret paints and caps, judges with secrets, easter eggs of the world and finds of a second career. See docs/ura2-sopimus.md.
// init runs once when the career hub exists: init(app, hub, actions).
//   maalit-varit.js      the paints and caps as data (palette.js and caps.js can always resolve them)
//   maalit-tunnista.js   small measures of the stroke log
//   maalit-tyokalut.js   where a found paint or cap is offered: shop, belt, cap shelf, free studio
//   maalit-raati.js      the judges
//   maalit-maailma.js    words, days, small sights and what one career leaves to the next
//   maalit-kuvat.js      the drawings of the finds for the notebook
//   maalit.js (this)     the finds that give a paint or a cap
// record() keeps small counters in career.d.sx: tyhjat { n, last: [colour ids of the emptied cans, newest last] }, harmaat (grey works in a row),
// tagit [wall ids where the own tag was written with the calligraphy cap]. No luck anywhere: the same act always gives the same answer.
import { registerSecret, beforeEvent, keepOf, find, SECRET_BY_ID } from './registry.js';
import { DRAWN } from './maalit-kuvat.js';
import { jobWall, wordMatch } from './detect.js';
import { farShare, lineShares } from './maalit-tunnista.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { onCareer } from '../career/state.js';
import { sakkaOf, namelessOf } from './maalit-varit.js';
import { initTools, knowPaints } from './maalit-tyokalut.js';
import { initJudges } from './maalit-raati.js';
import { initWorld } from './maalit-maailma.js';

let app = null;
const hand = new Map(); // inventory can id -> colour id, the cans that were sprayed in the running job
const strokesOf = (M) => (M?.strokes || []).filter((s) => s.color && s.pts?.length);
export const wallOf = (out) => { const M = jobWall(app, out); return M && strokesOf(M).length ? M : null; };
const grey = (id) => COLOR_BY_ID[id]?.family === 'Harmaat';
const paint = (id, s) => registerSecret({ id, kind: 'maali', tier: 2, on: 'result', ...s });
const shortName = (id) => { const c = COLOR_BY_ID[id]; return c && (c.type === 'std' && c.family !== 'Harmaat' && !c.weekly ? c.family : c.name).toLowerCase(); };
const LOW = 60; // ml: a can nobody wants to finish
export const dregs = (career) => career.d.inv.cans.filter((c) => c.ml > 1 && c.ml <= LOW).length;
const mixOf = (career) => sakkaOf((career.d.sx?.tyhjat?.last || []).map((id) => COLOR_BY_ID[id]?.hex).filter(Boolean));
const mixCan = (career) => { const id = mixOf(career); return { can: id, line: 'sakka', n: 1, label: `Pohjasakka, ${COLOR_BY_ID[id].name.toLowerCase()}` }; };

// ---------- the paints ----------
paint('pohjasakka', {
  name: 'Pohjasakka', line: 'Monta loppua samassa purkissa', riddle: 'Tyhjä ei ole koskaan ihan tyhjä.',
  text: 'Kaupan takahuoneessa kaadettiin viimeiset tipat yhteen: [viimeksi]. Sävyä ei ole missään kartassa, koska sen teit sinä.',
  rumour: ['vorna', 'Tyhjässä purkissa on aina kahdeksan tippaa. Mä laskin ne kerran. Joku kysyi, minne ne menee.'],
  check: (o, c) => (c.d.sx?.tyhjat?.n || 0) >= 10,
  memo: (o, c) => { const l = [...new Set((c.d.sx?.tyhjat?.last || []).slice().reverse().map(shortName).filter(Boolean))].slice(0, 3); return { viimeksi: l.length > 1 ? `${l.slice(0, -1).join(', ')} ja ${l.at(-1)}` : l[0] || 'mitä oli' }; },
  reward: (o, c) => ({ items: [mixCan(c)] }),
});
paint('betoniharmaa', {
  name: 'Betoniharmaa', line: 'Sävy, jota kukaan ei huomaa', riddle: 'Kaupunki on maalattu yhdellä värillä. Melkein.',
  text: 'Neljä harmaata työtä peräkkäin. Viidettä ei meinannut löytyä kuvasta, ennen kuin aurinko osui siihen sivusta.',
  rumour: ['sora', 'Harmaa on väri, jota kukaan ei varaa. Siksi sitä on aina vapaana.'],
  check: (o, c) => (c.d.sx?.harmaat || 0) >= 4, reward: { items: [{ can: 'ss-betoni', line: 'betoni', n: 2, label: '2 × Betoniharmaa' }] },
});
paint('liitu', {
  name: 'Liitupöly', line: 'Kaukaa maali on pelkkää pölyä', riddle: 'Askel taaksepäin on myös askel.',
  text: 'Seisoit koko työn ajan melkein kadulla asti. Maali ehti kuivua ilmassa. Pilkku piti sitä liituna ja aikoi piirtää ruudukon.',
  rumour: ['pilkku', 'Mä puhalsin kerran liidusta kaiken pölyn seinään ja se jäi siihen! Se oli paras piirros ikinä! Sit satoi.'],
  check: (o) => { const M = wallOf(o), f = M && farShare(strokesOf(M), 40); return o.ok && !!f && f.len >= 400 && f.share >= 0.85; },
  reward: { items: [{ can: 'ss-liitu-v', line: 'liitu', n: 1 }, { can: 'ss-liitu-s', line: 'liitu', n: 1 }, { can: 'ss-liitu-p', line: 'liitu', n: 1 }, { can: 'ss-liitu-k', line: 'liitu', n: 1 }] },
});
paint('nimeton', {
  name: 'Ei etikettiä', line: 'Tätä et ole ostanut', riddle: 'Laske reppusi uudestaan.',
  text: 'Repussa kolisi monta melkein tyhjää. Laskit ne kahdesti, ja toisella kerralla niitä oli yksi enemmän. Siinä ei lue mitään.',
  rumour: ['ruusu', 'Mulla on verstaalla hylly vajaille purkeille. Niitä on aina yksi enemmän kuin mä olen sinne laittanut.'],
  check: (o, c) => !!wallOf(o) && dregs(c) >= 6, reward: (o, c) => ({ items: [{ can: namelessOf(c.d.created), line: 'nimeton', n: 1, label: 'Purkki ilman etikettiä' }] }),
});
paint('revontuli', {
  name: 'Revontuli', tier: 3, line: 'Sävy, joka ei pysy paikallaan', riddle: 'Kolme valoa mahtuu yhteen yöhön.',
  text: 'Vihreä, pinkki ja syvä sininen samalla seinällä. Aaro vannoi, että maali liikkui, kun kukaan ei katsonut. Hän antoi todisteen.',
  rumour: ['aaro', 'Joskus taivas tekee ihan itse sen, mitä me yritetään kolmella nosturilla! Kolme väriä, ei yhtään lamppua!'],
  check: (o) => { const M = wallOf(o), by = M && lineShares(strokesOf(M)).by; return o.ok && !!by && ['n3', 'n2', 'k1'].every((id) => (by[id] || 0) >= 0.08); },
  reward: { items: [{ can: 'ss-revontuli', line: 'revontuli', n: 1 }] },
});

// ---------- the caps ----------
paint('prototyyppi', {
  name: 'Prototyyppi', line: 'Numero nolla, ei jatkoon', riddle: 'Kulunut on todiste.',
  text: 'Kuluneiden cappien pussi oli täysi. Tehdas halusi ne takaisin ja lähetti vaihdossa capin, joka hylättiin, koska se oli liian tarkka.',
  rumour: ['vorna', 'Tehtaalla on laatikko nolla. Siinä on se, mitä ei uskallettu myydä. En kysynyt, miksi mä tiedän sen.'],
  check: (o, c) => (c.d.stats.capsWorn || 0) >= 10, reward: { items: [{ cap: 'ss-proto', n: 2 }] },
});
paint('sulkacap', {
  name: 'Sulkacap', line: 'Sama nimi, neljä seinää, yksi käsi', riddle: 'Käsiala on nimi, joka on opetellut kävelemään.',
  text: 'Kirjoitit nimesi neljälle eri seinälle samalla leveällä suuttimella. Pirkko tunnisti käden ennen nimeä ja leikkasi sulle cappiin sulan kärjen.',
  rumour: ['pirkko', 'Kalligrafi kirjoittaa saman sanan, kunnes se lakkaa olemasta sana. Tämän sanoi eräs, joka ei enää kirjoita.'],
  check: (o, c) => (c.d.sx?.tagit || []).length >= 4, reward: { items: [{ cap: 'ss-sulka', n: 2 }] },
});

// ---------- the counters ----------
export function record(career, out, M, used = hand) {
  const x = keepOf(career), strokes = strokesOf(M);
  const gone = [...used].filter(([id]) => !career.canById(id)).map(([, colour]) => colour); // dropEmpty() has already taken the empty ones
  if (gone.length) { const t = (x.tyhjat ||= { n: 0, last: [] }); t.n += gone.length; t.last = [...t.last, ...gone].slice(-8); }
  if (!strokes.length) return x;
  const by = lineShares(strokes).by, ids = Object.keys(by), caps = lineShares(strokes, 'cap');
  if (out.ok) x.harmaat = ids.length >= 2 && ids.every(grey) ? (x.harmaat || 0) + 1 : 0;
  const wall = M.wall?.id;
  if (wall && !(x.tagit || []).includes(wall) && (caps.by.calli || 0) >= 0.8 && caps.all >= 80 && wordMatch(M, career.tag) > 0) (x.tagit ||= []).push(wall);
  return x;
}

for (const [id, pic] of Object.entries(DRAWN)) if (SECRET_BY_ID[id]) SECRET_BY_ID[id].pic = pic;

export function init(a, hub) {
  app = a;
  beforeEvent((ev, w, career) => {
    if (ev === 'app') { if (w.career === 'start') hand.clear(); if (w.stroke?.invId) hand.set(w.stroke.invId, w.stroke.colorId); return; }
    if (ev === 'result' && career) record(career, w, wallOf(w));
  });
  // whoever has the mix gets a new one at the start of every chapter, from what was emptied last
  onCareer((career) => career.on('chapter', ({ n }) => {
    if (!career.d.secrets.pohjasakka || !career.d.sx?.tyhjat?.last.length) return;
    const it = mixCan(career); career.addCan(it.can, it.line, 1); career.addNote({ id: `sakka-${n}`, title: 'Takahuoneesta', text: `Tiskillä odotti taas purkki, jota kukaan ei ollut tilannut. Tällä kertaa se on ${COLOR_BY_ID[it.can].name.toLowerCase()}.` });
  }));
  initJudges(a, hub);
  initTools(a, hub);
  initWorld(a, hub, wallOf);
}
export { find, knowPaints };
