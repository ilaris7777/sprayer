// The city calendar: career.d.clock.day grows by one per painted job (missions.js). Day 0 is a Monday.
//   Monday washes the rotating walls: the player's works there move to the history under "Oma seinä".
//   One special day a week and three standing ones give a small extra pay (kaupunki/kalenteri.js).
//   "Kaupungissa tapahtui": now and then a small paper waits on the map (kaupunki/uutiset.js), no item twice in a career.
// Conditions for other systems: { cityDay: [1] } (0 = Sunday, 1 = Monday), { cityWeek: 3 } (at least), { buffed: 5 } (works washed so far).
// Event: career.on('monday', ({ day, week, works }) => ...). Helpers: weekdayName, weekday, cityWeek, nextDays, clockOf, paperNow.
// career.d.clock = { day, n: results counted, monday: last washed Monday, works: { spot: [work] }, old: [washed works], buffed, plan: { week: { id, day } },
//   last: the latest job, washed / riv / claimEnd { how, w, spot }: news since the last paper, claim, turns (rivalmem.js), due, paper: { n, no, day, items, open }, told: { newsId: n } }
import { registerCond, met } from './cond.js';
import { onCareer } from './state.js';
import { registerPayMod } from './missions.js';
import { fill } from './text.js';
import { onWallView } from './stats.js';
import { el } from './ui.js';
import { WEEKLY, EVENTS, ROTATING } from './kaupunki/kalenteri.js';
import { NEWS, KINDS } from './kaupunki/uutiset.js';
import { rngOf, hashStr } from './types/util.js';
import { WEEKDAY, WEEKDAY_SHORT, WEEKDAY_EVERY, dayOf, weekdayAt, weekAt, nextMonday, inDays, jobDay, painted, luck, pickBy, pts, whereOf, spotName, nameOf, genOf, cap1, at, ico } from './kaupunki/apu.js';

const arr = (v) => (Array.isArray(v) ? v : [v]);
export function clockOf(career) { const k = (career.d.clock ||= { day: 0 }); k.day ||= 0; k.n ||= 0; k.works ||= {}; k.old ||= []; k.plan ||= {}; k.told ||= {}; k.washed ||= []; return k; }
export const weekday = (career) => weekdayAt(dayOf(career));
export const weekdayName = (career) => WEEKDAY[weekday(career)];
export const cityWeek = (career) => weekAt(dayOf(career));
registerCond('cityDay', (v, c) => arr(v).includes(weekday(c)), (v) => `Auki ${arr(v).map((d) => WEEKDAY_EVERY[d]).join(' ja ')}`);
registerCond('cityWeek', (v, c) => cityWeek(c) >= v, (v) => `Aukeaa kaupungin viikolla ${v}`);
registerCond('buffed', (v, c) => (c.d.clock?.buffed || 0) >= v, () => 'Maanantai ei ole vielä käynyt tarpeeksi monta kertaa');

// ---------- the program of the week ----------
const FREE_DAYS = [2, 4, 5, 0]; // Tuesday, Thursday, Friday, Sunday: days without a standing program
export function planOf(career, week) { // the special day of a week: { id, day }, drawn once and never the same as in the last weeks
  const k = clockOf(career); if (k.plan[week]) return k.plan[week];
  const recent = Object.values(k.plan).map((p) => p.id).concat(k.plan0 || []);
  const fits = EVENTS.filter((e) => met(e.when, career)), list = fits.filter((e) => !recent.includes(e.id));
  const e = pickBy(list.length ? list : fits, luck(career, 'viikko', week));
  k.plan[week] = { id: e.id, day: pickBy(FREE_DAYS, luck(career, 'päivä', week)) };
  for (const w of Object.keys(k.plan)) if (+w < week - 1) { k.plan0 = [...(k.plan0 || []), k.plan[w].id].slice(-8); delete k.plan[w]; }
  return k.plan[week];
}
export function programOf(career, day) { // what happens on a day of the calendar: [{ id, name, icon, text, ... }]
  const wd = weekdayAt(day), p = planOf(career, weekAt(day)), out = WEEKLY.filter((w) => w.day === wd && met(w.when, career));
  if (p.day === wd) { const e = EVENTS.find((x) => x.id === p.id); if (e) out.push({ icon: 'tahti', ...e, day: wd, special: true }); }
  return out;
}
export function nextDays(career, n = 8) { // the coming program from tomorrow on: [{ day, in: days, ...item }]
  const d0 = dayOf(career), out = [];
  for (let i = 1; i <= n; i++) for (const p of programOf(career, d0 + i)) out.push({ ...p, day: d0 + i, in: i });
  return out;
}
registerPayMod((career, m, { money, rep, replay }) => {
  if (replay) return null;
  const p = programOf(career, dayOf(career)).find((x) => (x.pay || x.rep) && (x.types ? x.types.includes(m.type) : painted(m)));
  return p ? { label: p.line || p.name, money: p.pay ? Math.max(p.min, money * p.pay) : 0, rep: p.rep ? Math.max(p.min, rep * p.rep) : 0 } : null;
});

// ---------- after every job ----------
let app = null; // the studio, for a small picture of the wall (none in the Node tests)
const KEEP = 36, PICS = 10; // washed works kept in the history, and how many of the newest keep their picture
function onResult(career, out) {
  const k = clockOf(career), m = out.m, ms = career.ms(m.id), day0 = jobDay(career, out), day1 = dayOf(career), paint = painted(m), score = out.res?.flat ? 0 : out.res?.score || 0;
  k.n++; k.monday ??= (weekAt(day0) - 1) * 7;
  if (k.paper) k.paper.open = false; // read or not, the next job folds it
  k.last = { id: m.id, title: m.title, type: m.type, ok: !!out.ok, unfinished: !!out.res?.unfinished, painted: paint, q: score, fails: out.ok && (ms.done || 0) <= 1 ? ms.fails || 0 : 0, spot: m.spot || null, district: m.district || null, day: day0 };
  if (paint && out.ok && ROTATING[m.spot]) {
    let thumb = null; try { thumb = app?.thumb?.(220, 110, 0.6) || null; } catch { /* no picture, the work is still remembered */ }
    (k.works[m.spot] ||= []).push({ id: m.id, title: m.title, score: Math.round(score * 10) / 10, day: day0, ...(thumb ? { thumb } : {}) });
  }
  const mon = (weekAt(day1) - 1) * 7;
  if (mon > k.monday) monday(career, mon);
  const since = k.n - (k.paper?.n || 0), p = out.chapterTo || out.ending || k.n < 3 ? 0 : since >= 3 && k.washed.length ? 1 : at([0, 0, 0.2, 0.35, 0.6, 1], since);
  if (luck(career, 'lehti', k.n) < p) k.due = k.n;
}
function monday(career, day) {
  const k = clockOf(career), works = [];
  for (const [spot, list] of Object.entries(k.works)) works.push(...list.map((w) => ({ ...w, spot, buffed: day })));
  k.works = {}; k.monday = day; k.buffed = (k.buffed || 0) + works.length;
  k.old = [...k.old, ...works].slice(-KEEP); k.old.slice(0, -PICS).forEach((w) => { delete w.thumb; });
  k.washed.push(...works.map(({ title, spot, score }) => ({ title, spot, score }))); k.mondayN = k.n;
  career.emit('monday', { day, week: weekAt(day), works });
}
onCareer((career) => career.on('result', (out) => onResult(career, out)));

// ---------- the paper ----------
function context(career) {
  const k = clockOf(career), d = career.d, r = k.riv && d.rivals?.[k.riv];
  return { last: k.last || null, buff: k.washed, monday: k.mondayN != null && k.mondayN > (k.paper?.n ?? -1), claim: k.claim || null, claimEnd: k.claimEnd?.how || null, holder: k.claim || k.claimEnd || null, rival: r ? { id: k.riv, ...r } : null,
    streak: d.streak?.n || 0, stats: d.stats, buffed: k.buffed || 0, met: (id) => !!d.rivals?.[id] || !!d.coll?.ihmiset?.[id], ago: (id) => { const m = career.ms(id); return m.done && m.atN ? d.stats.done - m.atN : Infinity; } };
}
export function newsFits(n, career, x = context(career)) { return met(n.when, career) && (!n.near || x.ago(n.near) <= (n.jobs || 10)) && (!n.on || !!n.on(x)); }
export function fillNews(t, n, career, x = context(career)) {
  const w = x.buff.filter((b) => !n.spot || b.spot === n.spot).at(-1), own = {
    tyo: () => x.last?.title, paikassa: () => whereOf(x.last?.spot, x.last?.district), pisteet: () => pts(x.last?.q), buffattu: () => w?.title, buffatut: () => String(x.buffed),
    kilpailija: () => nameOf(x.rival?.id), kilpailijan: () => genOf(x.rival?.id), voitot: () => String(x.rival?.w ?? 0), tappiot: () => String(x.rival?.l ?? 0), varaaja: () => nameOf(x.holder?.w), varaus: () => whereOf(x.holder?.spot),
  };
  return fill(t.replace(/\{(\w+)\}/g, (all, key) => (own[key] ? own[key]() ?? '' : all)), career);
}
function compose(career) {
  const k = clockOf(career), x = context(career), R = rngOf(hashStr(`${career.d.created || 0}|lehti|${k.n}`)), want = R() < 0.32 ? 1 : R() < 0.7 ? 2 : 3;
  const fits = NEWS.filter((n) => !k.told[n.id] && newsFits(n, career, x)), picks = [];
  while (picks.length < want) {
    const kinds = [...new Set(fits.map((n) => n.kind))].filter((kind) => !picks.some((p) => p.kind === kind)); if (!kinds.length) break;
    let r = R() * kinds.reduce((a, kind) => a + KINDS[kind], 0); const kind = kinds.find((q) => (r -= KINDS[q]) <= 0) || kinds[0];
    const list = fits.filter((n) => n.kind === kind), hot = list.filter((n) => n.near || n.on); // what just happened before what is always true
    picks.push(pickBy(hot.length ? hot : list, R()));
  }
  return picks.sort((a, b) => KINDS[b.kind] - KINDS[a.kind]).map((n) => { k.told[n.id] = k.n; return { id: n.id, kind: n.kind, head: fillNews(n.head, n, career, x), text: fillNews(n.text, n, career, x) }; });
}
// The paper to show now, or null. A new one is written the first time this is called after a job that made news.
export function paperNow(career) {
  const k = clockOf(career);
  if (k.due) {
    k.due = 0; const items = compose(career);
    if (items.length) { k.no = (k.no || 0) + 1; k.paper = { n: k.n, no: k.no, day: dayOf(career), items, open: true }; k.washed = []; k.riv = null; k.claimEnd = null; career.save(); }
  }
  return k.paper || null;
}

// ---------- on the hub ----------
const PAPER = 'Kivisataman Kaiku';
export function init(theApp, hub) {
  app = theApp;
  const wrap = hub.root.querySelector('.ura-mapwrap'); if (!wrap) return;
  const strip = el('section', 'urk-strip'), sheet = el('article', 'urk-paper'), fold = el('button', 'urk-fold'); let shown = null;
  strip.setAttribute('aria-label', 'Kaupungin viikko'); sheet.hidden = fold.hidden = true; fold.type = 'button';
  wrap.append(strip, sheet, fold);
  hub.onRender((career) => { drawStrip(strip, career); drawPaper(career); });

  function drawPaper(career) {
    const p = paperNow(career), key = p ? `${career.d.created}|${p.no}` : null;
    sheet.hidden = !p?.open; fold.hidden = !p || p.open; if (!p) { shown = null; return; }
    fold.replaceChildren(ico('lehti'), el('span', '', `Kaiku n:o ${p.no}`)); fold.title = 'Lue viimeisin lehti';
    fold.onclick = () => { p.open = true; career.save(); shown = null; drawPaper(career); };
    if (key === shown) return; shown = key;
    const close = el('button', 'urk-x', 'Taita kokoon'); close.type = 'button'; close.onclick = () => { p.open = false; career.save(); sheet.classList.remove('in'); drawPaper(career); hub.root.dispatchEvent(new Event('paperclosed')); };
    const top = el('header'); top.append(el('b', '', PAPER), el('small', '', `N:o ${p.no} · ${WEEKDAY[weekdayAt(p.day)]}, viikko ${weekAt(p.day)}`));
    const list = el('div', 'urk-news'); p.items.forEach((it, i) => { const a = el('section', `urk-item${i ? '' : ' lead'}`); a.append(el('h3', '', it.head), el('p', '', it.text)); list.append(a); });
    sheet.replaceChildren(top, list, close); sheet.classList.remove('in'); void sheet.offsetWidth; sheet.classList.add('in');
  }
}
function drawStrip(box, career) {
  const d = dayOf(career), mon0 = (weekAt(d) - 1) * 7, k = clockOf(career);
  const wk = el('div', 'urk-wk'); wk.append(el('small', '', 'Viikko'), el('b', '', String(weekAt(d))));
  const days = el('ol', 'urk-days');
  for (let i = 0; i < 7; i++) {
    const day = mon0 + i, prog = programOf(career, day), li = el('li', `urk-day${day < d ? ' past' : day === d ? ' today' : ''}${prog.some((p) => p.id === 'buffaus') ? ' buff' : prog.length ? ' ev' : ''}`);
    li.append(el('b', '', WEEKDAY_SHORT[weekdayAt(day)])); if (prog[0]) li.append(ico(prog[0].icon)); if (day < d) li.append(ico('risti', 'x'));
    li.title = [cap1(WEEKDAY[weekdayAt(day)]), ...prog.map((p) => `${p.name}: ${p.text}`)].join('\n'); days.append(li);
  }
  const today = programOf(career, d)[0], ahead = nextDays(career), n = Object.values(k.works).reduce((a, l) => a + l.length, 0), left = nextMonday(d) - d, ev = ahead.find((p) => p.id !== 'buffaus');
  const cell = (cls, small, big, note, tip) => { const c = el('div', `urk-cell ${cls}`); c.append(el('small', '', small), el('b', '', big), el('span', '', note)); if (tip) c.title = tip; return c; };
  const works = Object.entries(k.works).flatMap(([spot, l]) => l.map((w) => `${w.title}, ${spotName(spot).toLowerCase()}`));
  box.replaceChildren(wk, days,
    cell('today', 'Tänään', cap1(WEEKDAY[weekdayAt(d)]), today ? today.name : 'Tavallinen päivä', today?.text),
    cell('buff', 'Telat tulevat', cap1(left === 1 ? 'huomenna' : 'maanantaina'), n ? `${n} ${n === 1 ? 'työsi siirtyy muistoksi' : 'työtäsi siirtyy muistoksi'}` : left === 1 ? 'Vuoroseinät puhtaiksi' : `${left} päivää aikaa`, works.length ? `Vuoroseinillä nyt:\n${works.join('\n')}` : 'Tunneli, nuorisotalon seinä ja kontit telataan puhtaiksi.'),
    ...(ev ? [cell('ev', 'Seuraavaksi', ev.name, cap1(inDays(ev.in, d)), ev.text)] : []));
}

// ---------- "Oma seinä": the works Monday washed away ----------
onWallView((body, career) => {
  const list = clockOf(career).old.slice().reverse(); if (!list.length) return;
  const box = el('section', 'urk-old'); box.append(el('h4', '', `Telan alle jääneet (${clockOf(career).buffed || list.length})`), el('p', 'muted', 'Vuoroseinät pestään joka maanantai. Seinä vaihtuu, työ jää tänne.'));
  const row = el('div', 'urk-oldrow');
  for (const w of list) {
    const f = el('figure', `urk-oldwork${w.thumb ? '' : ' nopic'}`); if (w.thumb) { const img = el('img'); img.src = w.thumb; img.alt = w.title; img.loading = 'lazy'; f.append(img); }
    f.append(el('span', 'urk-buffstamp', 'Buffattu maanantaina'));
    const cap = el('figcaption'); cap.append(el('b', '', w.title), el('small', '', `${pts(w.score)} · ${spotName(w.spot)}, vk ${weekAt(w.day)}`)); f.append(cap); row.append(f);
  }
  box.append(row); body.append(box);
});
