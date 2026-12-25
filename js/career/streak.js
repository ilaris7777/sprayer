// Gentle streaks: passes in a row, personal bests, the first job of the day, and a warm word after days away.
//   career.d.streak = { n, best, pb: best judged score 0–10, judged: judged works so far, crit: { criterionId: running mean } (apu.js),
//     day: 'YYYY-MM-DD' of the latest first-job bonus, seen: last visit in ms, back: { days } while the comeback card waits }
// A streak only ever gives. When it ends nothing is said and nothing is lost; giving a job up does not touch it.
// Events: career.on('streak', { n, best }), career.on('best', { score, from, id }). Helpers: streakNow, bestScore, nextStep, recap.
import { registerPayMod, boardFor, isTrunk } from './missions.js';
import { onCareer } from './state.js';
import { met, now } from './cond.js';
import { fill } from './text.js';
import { RANKS } from './economy.js';
import { chapterByN, DISTRICT_BY_ID } from './world.js';
import { el, dialog, portrait, lineEl } from './ui.js';
import { clockOf } from './clock.js';
import { offers, claimNow, recordText, metRival } from './rivalmem.js';
import { GREET, BEATS } from './kaupunki/kertaus.js';
import { say, at, pts, luck, pickBy, verdictOf, QUIET_TYPES, nameOf, whereOf } from './kaupunki/apu.js';

const of = (career) => { const s = (career.d.streak ||= {}); s.n ||= 0; s.best ||= 0; s.pb ||= 0; s.judged ||= 0; return s; };
export const streakNow = (career) => career?.d.streak?.n || 0;
export const bestScore = (career) => career?.d.streak?.pb || 0;
const counts = (m) => !!m && !QUIET_TYPES.includes(m.type);
const today = () => { const t = now(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

// ---------- bonuses on a pass ----------
const NUM = { 4: 'Neljä', 8: 'Kahdeksan', 12: 'Kaksitoista' };
export const isMilestone = (n) => !!NUM[n] || (n > 12 && (n - 12) % 5 === 0);
const MONEY = [0, 4, 6, 8, 10, 12, 14, 16], REP = [0, 1, 2, 2, 3, 3, 4, 4];
const WARM_UP = 3; // the first judged works only set the level
const isBest = (career, res) => { const s = of(career); return !!verdictOf({ res }) && !res.flat && s.judged >= WARM_UP && (res.score || 0) > s.pb + 0.04; };
registerPayMod((career, m, { replay }) => { // a row of passes
  const n = of(career).n + 1; if (replay || !counts(m) || !isMilestone(n)) return null;
  return { label: `${NUM[n] || n} hyväksyttyä putkeen`, money: at(MONEY, career.d.chapter), rep: at(REP, career.d.chapter) };
});
registerPayMod((career, m, { res }) => (counts(m) && isBest(career, res) ? { label: `Oma ennätys ${pts(res.score)}`, rep: at(REP, career.d.chapter) + 1 } : null));
registerPayMod((career, m) => (counts(m) && of(career).day !== today() ? { label: 'Päivän eka keikka', money: at(MONEY, career.d.chapter), rep: 1 } : null));

function onResult(career, out) {
  const s = of(career), m = out.m, k = clockOf(career), res = out.res || {}; s.seen = now().getTime();
  if (!counts(m)) return;
  if (out.ok) { s.n++; s.best = Math.max(s.best, s.n); s.day = today(); career.emit('streak', { n: s.n, best: s.best }); } else if (!res.unfinished) s.n = 0;
  if (!verdictOf(out) || res.flat || res.unfinished) return;
  if (isBest(career, res)) { const from = s.pb; if (k.last) k.last.pb = true; if (!out.ok) say(out, { p: 6, cls: 'best', text: `Oma ennätys ${pts(res.score)}, vaikka tulos meni tällä kertaa toiselle.` }); career.emit('best', { score: res.score, from, id: m.id }); }
  s.judged++; s.pb = Math.max(s.pb, res.score || 0);
}

// ---------- after days away ----------
const DAY = 864e5, AWAY = 3;
function onLoad(career) {
  const s = of(career), t = now().getTime(), last = Math.max(s.seen || 0, +career.d.saved || 0), days = last ? Math.floor((t - last) / DAY) : 0;
  if (days >= AWAY && (career.d.stats?.done || 0) >= 3) s.back = { days };
  s.seen = t;
}
onCareer((career) => { onLoad(career); career.on('result', (out) => onResult(career, out)); });
export function nextStep(career) { // the story first, then a rank trial, then anything that is open
  const open = boardFor(career).filter((x) => x.s.st === 'open').map((x) => x.m);
  return open.find((m) => isTrunk(m) && m.chapter === career.d.chapter) || open.find((m) => isTrunk(m)) || open.find((m) => m.trial) || open[0] || null;
}
export function recap(career) { // three lines: where the player is, what happened last, what is still open
  const d = career.d, ch = chapterByN(d.chapter), beats = BEATS.filter((b) => met(b.when, career)), off = offers(career).find((id) => metRival(career, id)), c = claimNow(career), last = clockOf(career).last;
  const open = off ? `${recordText(career, off)}. ${nameOf(off)} odottaa uusintaa.` : c ? `${nameOf(c.w)} pitää viikon vuoroa ${whereOf(c.spot)}. Parempi työ tuo vuoron takaisin.` : last?.ok && last.q ? `Viimeksi valmistui ”${last.title}”. Se sai ${pts(last.q)} pistettä.` : beats.length > 1 ? beats.at(-2).text : 'Kaikki on vasta edessä, ja se on paras kohta.';
  return [['Missä mennään', `Luku ${d.chapter}, ${ch?.name || ch?.title || ''}. Arvosi on ${RANKS[d.rank]?.name || 'Toy'}${d.crew ? ' ja crewisi {crew}' : ''}.`], ['Mitä tapahtui', beats.at(-1)?.text || ''], ['Mikä jäi kesken', open]].map(([k, t]) => [k, fill(t, career)]);
}
export function greeting(career, days) { const who = career.rel('raami') < -1 ? 'sanni' : 'raami', [, lines] = GREET[who].find(([min]) => days >= min); return [who, pickBy(lines, luck(career, 'terve', days))]; }
let open = false;
function comeback(career, hub) {
  const s = of(career), days = s.back.days, d = dialog('urk-back'), next = nextStep(career); open = true;
  d.append(el('small', 'ura-kicker', `Olit poissa ${days} päivää`), el('h2', '', 'Mitä sulle kuuluu'), lineEl(greeting(career, days)));
  const list = el('div', 'urk-recap'); for (const [head, text] of recap(career)) { const r = el('div'); r.append(el('b', '', head), el('p', '', text)); list.append(r); } d.append(list);
  if (next) { const n = el('div', 'urk-nextjob'), t = el('div'); t.append(el('small', '', 'Tästä voit jatkaa'), el('b', '', fill(next.title, career)), el('span', '', DISTRICT_BY_ID[next.district]?.name || '')); n.append(portrait(next.giver, 46), t); d.append(n); }
  const row = el('div', 'row end'), map = el('button', 'btn ghost', 'Katson ensin karttaa'), go = el('button', 'btn accent', 'Avaa keikka'); let id = null;
  map.onclick = () => d.close(); go.onclick = () => { id = next.id; d.close(); }; row.append(map); if (next) row.append(go);
  d.append(row, el('p', 'muted small', 'Mitään ei kulunut eikä kadonnut sillä välin.'));
  d.addEventListener('close', () => { open = false; delete s.back; career.save(); d.remove(); if (id) hub.openMission(id); }, { once: true });
  d.showModal(); (next ? go : map).focus({ preventScroll: true });
}
export function init(app, hub) {
  let timer = 0;
  const tryShow = (career, left) => { clearTimeout(timer); if (open || !career.d.streak?.back || !hub.visible || left <= 0) return; if (document.querySelector('dialog[open]')) { timer = setTimeout(() => tryShow(career, left - 1), 1200); return; } comeback(career, hub); }; // a scene or a ceremony goes first
  hub.onRender((career) => { if (career.d.streak?.back && !open) { clearTimeout(timer); timer = setTimeout(() => tryShow(career, 25), 700); } });
}
