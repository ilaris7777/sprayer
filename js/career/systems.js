// Career systems (builder D): bookkeeping and history, achievements, the
// broke-player gig, "Oma seinä" (best career pieces) and the hub extras.
// Data lives in career.d.dx (own namespace in the save):
//   hist: [{ t, n, money, rep, rank, ml, id, ok, dm, dr, pml }]  one point per mission result (and shop visits)
//   books: { category: { in, out } }   income and expenses by category
//   chapters: { n: { in, out, ml, done } }
//   ranks: [{ rank, t, n }]            rank history
//   wall: [{ id, title, score, thumb, t, district, type, workId }]  best pieces (top WALL_MAX)
import './types/luonnos.js';
import './types/kutsu.js';
import './types/sopimus.js';
import { onCareer, getCareer } from './state.js';
import { registerMissions, MISSION_TYPES, missionStatus, MISSIONS, MISSION_BY_ID } from './missions.js';
import { chapterByN } from './world.js';
import { RANKS, fmtMoney, fmtMl } from './economy.js';
import { sureMoney, CAN_ML } from './economy.js'; // talous
import { unlock } from '../progress/achievements.js';
import { gallery, newWorkId } from '../data/gallery.js';
import { el } from './ui.js';

export const WALL_MAX = 12, HIST_MAX = 300;
export function dx(career) {
  const d = (career.d.dx ||= {});
  d.hist ||= []; d.books ||= {}; d.chapters ||= {}; d.wall ||= [];
  d.ranks ||= [{ rank: 0, t: career.d.created || Date.now(), n: 0 }];
  return d;
}

// ---------- bookkeeping ----------
export function categoryOf(delta, reason = '') {
  const r = reason.toLowerCase();
  if (r === 'debug') return 'Muut';
  if (delta > 0) return r.startsWith('maksu palautettu') ? 'Palautukset' : r.startsWith('bonus') ? 'Bonukset' : 'Palkkiot';
  if (r.startsWith('sakko')) return 'Sakot';
  if (r.startsWith('osallistumismaksu')) return 'Osallistumismaksut';
  if (r.includes('purkkia')) return 'Purkit';
  if (r.endsWith(' cap')) return 'Capit';
  if (r.startsWith('vuokra')) return 'Vuokrat'; if (r.startsWith('paja')) return 'Oma paja'; // talous
  return 'Välineet';
}
export const INCOME_CATS = ['Palkkiot', 'Bonukset', 'Palautukset', 'Muut'];
function point(career, extra = {}) {
  const d = dx(career);
  d.hist.push({ t: Date.now(), n: career.d.stats.done, money: career.money, rep: career.rep, rank: career.rank, ml: Math.round(career.d.stats.ml), ...extra });
  if (d.hist.length > HIST_MAX) d.hist = d.hist.filter((p, i) => i === 0 || i % 2 === 1 || i > d.hist.length - 40); // thin out the old half
}
export function attach(career) {
  if (career.__dx) return; career.__dx = true;
  dx(career);
  career.on('money', ({ delta, reason }) => {
    const d = dx(career), cat = categoryOf(delta, reason), b = (d.books[cat] ||= { in: 0, out: 0 });
    if (delta > 0) b.in += delta; else b.out -= delta;
    const ch = (d.chapters[career.d.chapter] ||= { in: 0, out: 0, ml: 0, done: 0 });
    if (delta > 0) ch.in += delta; else ch.out -= delta;
    d.shopDirty = delta < 0 && !reason.startsWith('Sakko') && !reason.startsWith('Osallistumismaksu');
  });
  career.on('result', (out) => {
    const d = dx(career), ch = (d.chapters[out.m.chapter] ||= { in: 0, out: 0, ml: 0, done: 0 });
    ch.ml += out.use?.ml || 0; if (out.ok) ch.done++;
    point(career, { id: out.m.id, ok: out.ok ? 1 : 0, dm: out.money, dr: out.rep, pml: Math.round(out.use?.ml || 0) });
  });
  career.on('rank', ({ to }) => {
    dx(career).ranks.push({ rank: to, t: Date.now(), n: career.d.stats.done });
    // achievements: every rank-up, and the top of the career
    try { unlock('nousukiito'); if (to >= RANKS.length - 1) unlock('legenda'); } catch (e) { console.error(e); }
  });
  career.on('save', () => { const d = dx(career); if (d.shopDirty) { d.shopDirty = false; point(career, { shop: 1 }); } });
  // catch up quietly with careers from before this system
  try { if (career.d.rank >= 1) unlock('nousukiito', { silent: true }); if (career.d.rank >= RANKS.length - 1) unlock('legenda', { silent: true }); } catch { /* storage */ }
}
onCareer(attach);

// ---------- broke player: a cheap repeatable gig that can never be locked ----------
export const MIN_ML = 200;
const cheapestCan = (career) => career.priceCans('g0', 'matte', 1);
// can the player start a paying gig right now?
export function startable(career, m) {
  if (m.id === APU.id || !MISSION_TYPES[m.type] || !(sureMoney(m, career.ms(m.id)) > 0)) return false; // only gigs that pay count (talous: a replayed exam pays nothing)
  const s = missionStatus(m, career), h = MISSION_TYPES[m.type];
  if (!['open', 'done'].includes(s.st)) return false;
  if (m.fee && !career.canAfford(m.fee)) return false;
  if (h.usesBelt && !m.noPaint && career.totalMl() < MIN_ML) return false;
  try { if (h.canStart?.(m, career, globalThis.__app || {})) return false; } catch { return false; } // unsure counts as not startable: the gig shows
  return true;
}
// what starting a paying gig would cost now: its fee and the cans that are missing from a careful piece (talous)
export function startCost(career, m) {
  const h = MISSION_TYPES[m.type];
  if (m.id === APU.id || !h || !(sureMoney(m, career.ms(m.id)) > 0) || !['open', 'done'].includes(missionStatus(m, career).st)) return Infinity; // never asks APU itself (its visibility comes from here)
  try { if (h.canStart?.(m, career, globalThis.__app || {})) return Infinity; } catch { return Infinity; }
  if (!h.usesBelt || m.noPaint) return m.fee || 0;
  const miss = (m.constraints?.requireColors || []).filter((id) => !career.mlOf(id)); // the client's colours come first, the rest is any can
  const need = Math.max(MIN_ML, (m.estimateCans?.[0] || 1) * CAN_ML * 0.75), have = career.totalMl() + miss.length * CAN_ML;
  return (m.fee || 0) + miss.reduce((a, id) => a + career.priceCans(id, 'matte', 1), 0) + Math.ceil(Math.max(0, need - have) / CAN_ML) * cheapestCan(career);
}
export const BROKE_MAX = 30; // with this much money there is always something to paint
export function isBroke(career) { // no open gig that pays can be started with this money: one can is not enough when each of them needs three
  if (career.money >= BROKE_MAX) return false;
  if (career.money < cheapestCan(career) && career.totalMl() < MIN_ML) return true;
  return !MISSIONS.some((m) => startCost(career, m) <= career.money + 1e-6);
}
const APU_SCENES = {
  1: [['raami', 'Purkit loppu ja lompakko tyhjä? Tuttu juttu. Pajakoulun seinät pitää pohjamaalata ennen tenttejä.'], ['', 'Telaat kaksi seinää valkoiseksi. Raami maksaa käteisellä ja kaataa kahvia.']],
  2: [['', 'Pyörätunnelin siivouspäivä. Kaupunki maksaa writereille roskien keräämisestä.'], ['raami', 'Kukaan ei ole liian hyvä siivoamaan omaa seinäänsä.']],
  3: [['jonna', 'Tarvitsen käsiä kontteja siirtämään ennen jamia. Maksan heti.']],
  4: [['', 'Panimon pihalla puretaan vanhoja lavoja. Työnjohtaja maksaa tunnista.']],
  5: [['aaro', 'Valofestivaalin kaapelit pitää vetää ennen iltaa. Kaikki apu kelpaa.']],
  6: [['', 'Vesitorninmäen portaat haravoidaan. Pieni palkka, iso maisema.']],
  7: [['raami', 'Kingikin joskus kantaa pahveja. Auta Pajakoulun syysmyyjäisissä.']],
};
export const APU = {
  id: 'd-apu', chapter: 1, type: 'keikka', title: 'Pikakeikka: käteistä heti', giver: 'raami', repeat: true, optional: true,
  brief: 'Rahat ja maali loppu. Tällä keikalla saat käteistä heti, ilman omia purkkeja. Sen jälkeen pääset taas kauppaan.',
  visible: (career) => isBroke(career),
  get district() { const c = getCareer(); return chapterByN(c?.d.chapter || 1)?.district || 'haarala'; },
  get reward() { const n = getCareer()?.d.chapter || 1; return { money: 9 + 3 * (Math.min(7, n) - 1), rep: 1 }; },
  get params() { const n = getCareer()?.d.chapter || 1; return { goal: 'Tee pikakeikka ja saat rahaa kauppaan', scene: APU_SCENES[n] || APU_SCENES[1], after: 'Käteinen lompakossa. Nyt kauppaan.' }; },
  penalty: { money: 0, rep: 0 },
};
registerMissions([APU]);

// ---------- Oma seinä: the best career pieces ----------
export function addToWall(career, entry) {
  const d = dx(career);
  d.wall.push(entry); d.wall.sort((a, b) => b.score - a.score || b.t - a.t);
  const kept = d.wall.slice(0, WALL_MAX), inTop = kept.includes(entry);
  d.wall = kept;
  return inTop;
}
function captureWall(app, career, out) {
  const m = out.m, h = MISSION_TYPES[m.type];
  if (!out.ok || !h?.usesBelt || !(out.use?.ml > 0)) return;
  const thumb = app.thumb?.(320, 160, 0.72); if (!thumb) return;
  const entry = { id: m.id, title: m.title, score: Math.round((out.res.score || 0) * 10) / 10, thumb, t: Date.now(), district: m.district, type: m.type, chapter: m.chapter };
  if (!addToWall(career, entry)) return;
  career.save();
  // a full copy into the player's gallery (blackbook) so it can be opened and downloaded
  if (!gallery.available || !app.exportImage) return;
  (async () => {
    try {
      const png = await app.exportImage(); const v = out.res.verdict;
      const work = { id: newWorkId(), title: `${m.title} (${career.tag})`, tag: career.tag, wall: app.settings.wall, seed: app.settings.wallSeed, wallLabel: app.wall?.label, created: Date.now(), thumb: app.thumb(640, 320, 0.82), png, w: app.eng.W, h: app.eng.H, verdict: v && !v.refused ? { total: v.total, title: v.title, criteria: v.criteria, judges: (v.judges || []).map(({ id, name, score, comment }) => ({ id, name, score, comment })), sig: v.sig } : null, career: { slot: career.slot, mission: m.id, score: entry.score } };
      await gallery.add(work); entry.workId = work.id; career.save();
    } catch (e) { console.warn('oma seinä', e); }
  })();
}

// ---------- hub extras: broke banner, stats button ----------
export function initSystems(app, hub, actions, { openStats } = {}) {
  onCareer((career) => career.on('result', (out) => captureWall(app, career, out)));
  const banner = el('div', 'urad-broke'); banner.hidden = true;
  hub.onRender((c, { side, board }) => {
    if (banner.parentNode !== side) side.insertBefore(banner, board);
    const broke = isBroke(c), low = !broke && c.totalMl() < MIN_ML && c.money < 20;
    banner.hidden = !broke && !low; banner.classList.toggle('hard', broke);
    if (banner.hidden) return;
    banner.replaceChildren();
    if (broke) {
      const apu = MISSION_BY_ID[APU.id];
      banner.append(el('b', '', 'Rahat loppu?'), el('p', '', `Purkki maksaa ${fmtMoney(cheapestCan(c))}, lompakossa on ${fmtMoney(c.money)} ja repussa ${fmtMl(c.totalMl())}. Pikakeikalla saat ${fmtMoney(apu.reward.money)} heti, ilman omaa maalia.`));
      const go = el('button', 'btn accent small', 'Tee pikakeikka'); go.id = 'uradApu'; go.onclick = () => hub.openMission(APU.id);
      banner.append(go);
    } else {
      banner.append(el('b', '', 'Reppu on melkein tyhjä'), el('p', '', `Maalia on ${fmtMl(c.totalMl())}. Tentit käyttävät koulun purkkeja, ja uusinnat maksavat vähän. Osta pari purkkia ennen seuraavaa seinää.`));
    }
  });
  // top bar: stats and Oma seinä
  const btns = hub.root.querySelector('.ura-topbtns');
  if (btns && openStats) {
    const b = el('button', 'btn', 'Tilastot'); b.id = 'uradStatsBtn'; b.onclick = () => { const c = getCareer(); if (c) openStats(c, 'yhteenveto'); };
    const w = el('button', 'btn', 'Oma seinä'); w.id = 'uradWallBtn'; w.onclick = () => { const c = getCareer(); if (c) openStats(c, 'seina'); };
    btns.insertBefore(w, btns.children[2] || null); btns.insertBefore(b, w);
  }
}
