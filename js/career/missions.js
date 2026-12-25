import { mountBelt } from './belt.js';
import { payout, penaltyOf, REPLAY } from './economy.js';
import { chapterByN, CHAPTERS, NPCS, CREWS } from './world.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { BY_ID as LESSON_BY_ID } from '../lessons/catalog.js';
import { WRITER_BY_ID } from '../rivals/writers.js';
import { CRITERIA } from '../judging/jury.js';
import { stopBattleSilently } from './types/util.js';
import { met, whyNot, setMissionNamer } from './cond.js';
import { setTrialGate } from './state.js';
import { applyEffects } from './effects.js';
import { resolve } from './text.js';
import { routeOf, routeKey } from './story.js';
import { skillText } from './skills.js';

// Career missions: data format, type registry, availability and the runner.
//
// Mission (plain data, see js/career/data/chapter1.js):
// { id: 'c1-05', chapter: 1, type: 'jury', title, giver: npcId, district, spot,
//   brief: 'one paragraph', intro: [[npcId|'', 'line'], ...], win: [...], lose: [...],
//   requires: { missions: [ids], rank: 0, rep: 0, tools: [ids], flags: [keys], crew: bool },
//   params: { ...type specific },
//   constraints: { timeMin, maxColors, requireColors: [colorIds], minColors, onlyLines: ['matte'], useTools: ['roller', 'brush'] },
//   fee: 0, consumes: { hanskat: 1 },
//   reward: { money, rep, items: [{ can: colorId, line, n } | { cap: id, n } | { tool: id, n } | { pot: colorId }], unlock: { districts, spots, chapter }, flags: { k: v }, lossRep },
//   penalty: { money, rep },          // unfinished or aborted (default 25 % money, 30 % rep of the reward)
//   repeat: false | true, cooldown: 0, daily: false, optional: false, finale: false, estimateCans: [1, 2],
//   // routes update (v34), all optional, see docs/ura2-sopimus.md:
//   route: 'crew' | [ids],               // only on this route, hidden otherwise
//   show: cond,                          // hidden until the condition holds (cond.js)
//   lane: 'paa'|'reitti'|'sivu'|'oppi'|'arvo'|'toisto',  // group on the board (laneOf gives the default)
//   chain: 'nappi', trial: 3, skills: { fade: 2 } (advice), sponsor: 'kide', noReplay: true, order: number,
//   variants: [...], third element in dialogue lines (text.js) }
// requires also takes: chapter: n, when: cond, why: 'text', routeKey: true, skills: { fade: 2 } (only on optional missions)
// reward also takes every effect of effects.js (rel, lean, count, skill, secret, note, coll, ending...); reward.each: effects on every pass;
// onFail: effects once when the mission is failed for the first time.
//
// Type handler: registerMissionType('jam', {
//   label: 'Jam', icon: 'J', usesBelt: true,
//   describe(m) -> ['objective line', ...],
//   canStart(m, career, app) -> null | 'reason',
//   async start(ctx),     // build the wall or open the mode, call ctx.mountBelt() if usesBelt, later ctx.done(result)
//   submit(ctx),          // HUD 'Valmis' button (optional; hidden if missing)
//   abort(ctx),           // cleanup when the player aborts
//   hud: { submit: 'Tuomaristolle', timer: true } })
// result = { score: 0..10, ok: bool, unfinished?: bool, lines?: ['...'], verdict?, extra? }
// ctx = { app, view, actions, career, m, p: params, run, ui, done(result), cancel(reason), mountBelt(opts) }

export const MISSION_TYPES = {};
export function registerMissionType(type, handler) { MISSION_TYPES[type] = { type, usesBelt: false, ...handler }; return MISSION_TYPES[type]; }
export const MISSIONS = [];
export const MISSION_BY_ID = {};
export function registerMissions(list) {
  for (const m of list) {
    if (MISSION_BY_ID[m.id]) Object.assign(MISSION_BY_ID[m.id], m);
    else { MISSIONS.push(m); MISSION_BY_ID[m.id] = m; }
  }
}

const today = () => new Date().toISOString().slice(0, 10);
// daily events: missions with daily: true and pool: 'name'. DAILY_PER_POOL of each pool are on the board per day.
export const DAILY_PER_POOL = 2;
const hashStr = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
// With a career only the events whose `show` holds are in the draw, so a closed district never eats a place of the day.
export function dailyPicks(pool, day = today(), career = null) {
  const list = MISSIONS.filter((m) => m.daily && (m.pool || 'paiva') === pool && MISSION_TYPES[m.type] && (!career || met(m.show, career))).sort((a, b) => (hashStr(day + a.id) - hashStr(day + b.id)));
  return list.slice(0, DAILY_PER_POOL).map((m) => m.id);
}

// other systems can close or hide a mission: registerStatus((m, career) => null | { st: 'hidden'|'locked'|'cooldown', why })
const STATUS_HOOKS = [];
export const registerStatus = (fn) => { STATUS_HOOKS.push(fn); };
setMissionNamer((id) => MISSION_BY_ID[id]?.title || id);
const trialMissions = (n) => MISSIONS.some((m) => m.trial === n);
setTrialGate(trialMissions);

// status: hidden | locked | needs | open | done | cooldown
export function missionStatus(m, career) {
  if (!MISSION_TYPES[m.type]) return { st: 'hidden', why: 'tyyppi puuttuu' };
  if (m.visible && !m.visible(career)) return { st: 'hidden', why: '' }; // e.g. the broke-player gig
  const d = career.d, r = m.requires || {}, ms = career.ms(m.id);
  if (m.chapter > d.chapter) return { st: 'hidden', why: `luku ${m.chapter}` };
  if (m.route && !(Array.isArray(m.route) ? m.route : [m.route]).includes(d.route)) return { st: 'hidden', why: 'toinen reitti' };
  if (m.show && !ms.done && !met(m.show, career)) return { st: 'hidden', why: '' };
  if (m.trial && !m.finale && !ms.done && !(d.rank >= m.trial - 1 && career.progress().trialDue)) return { st: 'hidden', why: 'arvokoe' }; // appears when the rep is enough
  for (const f of STATUS_HOOKS) { const x = f(m, career); if (x) return x; }
  if (m.daily && !dailyPicks(m.pool || 'paiva', today(), career).includes(m.id)) return { st: 'hidden', why: 'ei tänään' };
  for (const id of r.missions || []) if (!career.isDone(id)) return { st: 'locked', why: `Tee ensin: ${MISSION_BY_ID[id]?.title || id}` };
  if ((r.chapter || 0) > d.chapter) return { st: 'locked', why: `Aukeaa luvussa ${r.chapter}` };
  if ((r.rank || 0) > d.rank) return { st: 'locked', why: `Vaatii arvon ${rankName(r.rank)}` };
  if ((r.rep || 0) > d.rep) return { st: 'locked', why: `Vaatii ${r.rep} mainetta` };
  for (const f of r.flags || []) if (!d.flags[f]) return { st: 'locked', why: 'Tarina ei ole vielä täällä' };
  if (r.crew && !d.crew) return { st: 'locked', why: 'Vaatii crewin' };
  if (r.when && !met(r.when, career)) return { st: 'locked', why: r.why || whyNot(r.when, career) };
  if (r.routeKey && MISSION_BY_ID['c4-00']) {
    if (!routeOf(career)) return { st: 'locked', why: `Tee ensin: ${MISSION_BY_ID['c4-00'].title}` };
    const key = routeKey(career, m.chapter);
    if (key && MISSION_BY_ID[key] && !career.isDone(key)) return { st: 'locked', why: `Tee ensin: ${resolve(MISSION_BY_ID[key], career).title}` };
  }
  for (const [k, n] of Object.entries(r.skills || {})) if (career.skill(k) < n) return { st: 'locked', why: `Tarvitset taidon: ${skillText(k, n)}`, skill: { id: k, level: n } };
  if (m.daily && ms.day === today()) return { st: 'cooldown', why: 'Tehty tänään. Uusi huomenna.' };
  if (ms.done && !m.repeat && !m.daily) return { st: 'done', why: 'Tehty. Voit maalata uudelleen pienemmällä palkkiolla.' };
  if (ms.done && m.cooldown && d.stats.done - (ms.atN || 0) < m.cooldown) return { st: 'cooldown', why: `Taas ${m.cooldown - (d.stats.done - (ms.atN || 0))} keikan päästä` };
  const missing = (r.tools || []).filter((t) => !career.hasTool(t));
  if (missing.length) return { st: 'needs', why: 'Tarvitset välineen', tools: missing };
  return { st: ms.done ? 'done' : 'open' };
}
let rankName = (n) => String(n);
export function setRankNamer(fn) { rankName = fn; }

export function boardFor(career, { district = null } = {}) {
  return MISSIONS.filter((m) => !district || m.district === district)
    .map((m) => ({ m, s: missionStatus(m, career) }))
    .filter((x) => x.s.st !== 'hidden');
}
// the groups on the board: main story, own route, side work, learning, rank trial, repeating jobs
export function laneOf(m) { return m.lane || (m.trial && !m.finale ? 'arvo' : m.daily || m.repeat ? 'toisto' : m.route ? 'reitti' : m.chain || m.optional ? 'sivu' : 'paa'); }
export const isTrunk = (m) => ['paa', 'reitti'].includes(laneOf(m)) && !m.optional && !m.repeat && !m.daily;
export function chapterProgress(career, n = career.d.chapter) {
  const list = MISSIONS.filter((m) => m.chapter === n && isTrunk(m) && MISSION_TYPES[m.type] && (career.isDone(m.id) || missionStatus(m, career).st !== 'hidden' || n > career.d.chapter));
  const done = list.filter((m) => career.isDone(m.id)).length;
  return { done, total: list.length, frac: list.length ? done / list.length : 0 };
}

// ---------- runner ----------
export function createRunner(app, view, actions, ui, careerRef) {
  let run = null;
  const runner = {
    get active() { return run; },
    async start(id, opts = {}) { // opts: { pick: [inventory can ids], capPref: { colorId: capId } } from the brief's belt picker
      const career = careerRef(), m = resolve(MISSION_BY_ID[id], career); // the variant and texts are fixed at the start
      if (!career || !m || run) return false;
      const h = MISSION_TYPES[m.type]; if (!h) return false;
      const s = missionStatus(m, career);
      if (['hidden', 'locked', 'needs', 'cooldown'].includes(s.st)) { app.toast(s.why || 'Ei vielä auki'); return false; }
      if ((m.noReplay || h.noReplay) && career.isDone(m.id)) { app.toast('Tämä on jo tehty, eikä sitä voi tehdä uudelleen.', 2400); return false; }
      const why = h.canStart?.(m, career, app);
      if (why) { app.toast(why, 2600); return false; }
      if (h.usesBelt && career.totalMl() < 20 && !m.noPaint) { app.toast('Repussa ei ole maalia. Käy kaupassa ennen keikkaa.', 2800); return false; }
      if (m.fee && !career.spend(m.fee, `Osallistumismaksu: ${m.title}`)) { app.toast(`Maksu ${m.fee} € ei riitä lompakkoon`); return false; }
      for (const [t, n] of Object.entries(m.consumes || {})) career.useTool(t, n);
      const replay = !!career.ms(m.id).done && !m.repeat && !m.daily;
      career.setMs(m.id, { st: 'running', tries: career.ms(m.id).tries + 1 });
      run = { m, h, t0: performance.now(), elapsed: 0, replay, belt: null, ended: false, startColors: null, pick: opts.pick || null, capPref: opts.capPref || null, autoPick: opts.autoPick || null };
      const ctx = run.ctx = {
        app, view, actions, career, m, p: m.params || {}, run, ui,
        done: (res) => runner.finish(res),
        cancel: (reason) => runner.cancel(reason),
        mountBelt: (opts = {}) => { if (!run.belt) run.belt = mountBelt(app, career, run, { prefer: m.constraints?.requireColors || [], ...opts }); return run.belt; },
      };
      ui.hud.show(run);
      app.emit({ career: 'start', id: m.id });
      try { await h.start(ctx); } catch (e) { console.error('mission start', e); runner.cancel('Keikan aloitus epäonnistui'); return false; }
      return true;
    },
    tick(dt) {
      if (!run || run.ended) return;
      run.belt?.hooks.poll();
      if ((run.saveT = (run.saveT || 0) + dt) > 10) { run.saveT = 0; careerRef().save(); } // paint used so far survives a reload
      const paused = app.menu?.isOpen?.() || document.querySelector('dialog[open]') || ui.hubOpen?.();
      if (!paused) { run.elapsed += dt; careerRef().d.played += dt; }
      const lim = run.m.constraints?.timeMin;
      if (lim && run.h.hud?.timer !== false && run.elapsed >= lim * 60 && !run.timeUp) {
        run.timeUp = true;
        const g = guardOf(run); if (g?.out) return runner.leave(g.late || g.out); // talous
        app.toast('Aika loppui! Työ menee arvioitavaksi.', 2600);
        if (run.h.submit) run.h.submit(run.ctx); else runner.finish({ unfinished: true, ok: false, score: 0, lines: ['Aika loppui kesken.'] });
      }
      ui.hud.update(run);
    },
    async submit() {
      if (!run || run.ended || !run.h.submit) return;
      const g = guardOf(run), r = run; // talous: an empty wall asks first
      if (g) { if (!await actions.confirm(g.title, g.text, g.ok) || run !== r) return; if (g.out) return runner.leave(g.out); }
      run.h.submit(run.ctx);
    },
    leave(why) { try { run?.h.abort?.(run.ctx); } catch (e) { console.error(e); } runner.cancel(why); }, // out of a job that never really began, no fine
    async abort() {
      if (!run || run.ended) return;
      const pen = penaltyOf(run.m), free = run.h.leave; // taidot: type handler `leave: { title, text, ok, toast }` = leaving costs nothing and the mission stays open
      const ok = free ? await actions.confirm(free.title, free.text, free.ok) : await actions.confirm('Keskeytä keikka?', pen.money || pen.rep ? `Keskeneräisestä tulee sakko: ${pen.money} € ja ${pen.rep} mainetta. Käytetty maali on mennyt.` : 'Käytetty maali ja maksu ovat menneet.', 'Keskeytä');
      if (!ok || !run) return;
      try { run.h.abort?.(run.ctx); } catch (e) { console.error(e); }
      if (free) return runner.cancel(free.toast);
      runner.finish({ unfinished: true, aborted: true, ok: false, score: 0, lines: ['Keskeytit keikan.'] });
    },
    // the mode never really started: give the fee back, no penalty
    cancel(reason) {
      if (!run) return;
      const r = run; run = null;
      const career = careerRef();
      if (r.m.fee) career.addMoney(r.m.fee, 'Maksu palautettu');
      r.belt?.unmount();
      career.setMs(r.m.id, { st: career.ms(r.m.id).done ? 'done' : 'open', tries: Math.max(0, career.ms(r.m.id).tries - 1) });
      career.save(); ui.hud.hide();
      if (reason) app.toast(reason, 2600);
      ui.backToHub?.();
    },
    finish(res) {
      if (!run || run.ended) return;
      const r = run; r.ended = true; run = null;
      const career = careerRef(), m = r.m;
      const use = r.belt ? r.belt.unmount() : { ml: 0, emptied: 0, worn: [] };
      ui.hud.hide();
      // generic constraints
      const fails = res.unfinished ? [] : checkConstraints(m, r, res);
      const ok = !!res.ok && !res.unfinished && !fails.length;
      const out = { m, res, ok, fails, use, money: 0, rep: 0, items: [], unlocked: [], rankFrom: career.rank, replay: r.replay, time: r.elapsed, bonus: [], fx: [], ending: null, boardFrom: openIds(career) };
      const ms = career.ms(m.id);
      if (ok) {
        const min = m.params?.minScore != null ? (m.type === 'exam' ? m.params.minScore / 10 : m.params.minScore) : 0;
        const daily = m.daily || m.repeat;
        const pay = payout(m.reward, { score: res.flat ? min : (res.score ?? 10), min, replay: r.replay && !daily, done: ms.done, best: ms.best || null, type: m.type });
        if (pay.why) (res.lines ||= []).push(pay.why); // talous: a replay pays for getting better
        out.score = pay.q;
        let { money, rep } = pay;
        const perk = career.d.crew && CREWS[career.d.crew]?.perkKey;
        if (perk?.jamMoney && (m.type === 'jam' || m.type === 'festari')) money = Math.round(money * (1 + perk.jamMoney));
        if (perk?.tilausRep && m.type === 'tilaus') rep = Math.round(rep * (1 + perk.tilausRep));
        out.money = money + (res.bonusMoney || 0); out.rep = rep + (res.bonusRep || 0);
        for (const f of PAY_MODS) { // streaks, rank privileges, events: each line is shown on the result
          try { const b = f(career, m, { ...out, money: out.money, rep: out.rep, res, run: r }); if (b && (b.money || b.rep)) { out.bonus.push({ label: b.label || '', money: Math.round(b.money || 0), rep: Math.round(b.rep || 0) }); out.money += Math.round(b.money || 0); out.rep += Math.round(b.rep || 0); } } catch (e) { console.error('pay mod', e); }
        }
        career.addMoney(out.money, m.title); career.addRep(out.rep, m.title);
        if (!ms.done) giveRewards(career, m, out);
        if (m.reward?.each) mergeFx(out, applyEffects(career, m.reward.each, { source: m.title }));
        if (res.fx) mergeFx(out, res.fx);
        if (m.trial) career.passTrial(m.trial);
        career.setMs(m.id, { st: 'done', done: (ms.done || 0) + 1, best: Math.max(ms.best || 0, res.score || 0), at: Date.now(), atN: career.d.stats.done + 1, day: today() });
        career.d.stats.done++;
        if (m.type === 'battle') career.d.stats.battlesWon++;
        if (m.finale) advanceChapter(career, m, out);
      } else if (res.unfinished) {
        const pen = penaltyOf(m); out.money = -Math.min(pen.money, Math.max(0, career.money)); out.rep = -pen.rep;
        if (out.money) career.addMoney(out.money, `Sakko: ${m.title}`);
        if (out.rep) career.addRep(out.rep, `Kesken: ${m.title}`);
        career.setMs(m.id, { st: ms.done ? 'done' : 'failed' }); career.d.stats.aborted++;
      } else {
        const lr = m.reward?.lossRep || 0; if (lr) { career.addRep(lr, `Yritys: ${m.title}`); out.rep = lr; }
        career.setMs(m.id, { st: ms.done ? 'done' : 'failed', best: Math.max(ms.best || 0, res.score || 0), fails: (ms.fails || 0) + 1 });
        career.d.stats.failed++;
        if (m.onFail && !ms.fails) mergeFx(out, applyEffects(career, m.onFail, { source: m.title }));
      }
      out.rankTo = career.rank;
      career.d.clock.day += r.h.days ?? (['tarina', 'valinta', 'kutsu', 'sopimus'].includes(m.type) ? 0 : 1); // the city calendar: painting takes a day
      const before = new Set(out.boardFrom); out.opened = openIds(career).filter((id) => !before.has(id)); // what this result opened
      career.save();
      app.emit({ career: 'end', id: m.id, ok });
      career.emit('result', out);
      ui.result(out);
    },
  };
  return runner;
}

// a reload in the middle of a mission counts as leaving the job unfinished
export function recoverInterrupted(career, app) {
  let n = 0;
  for (const [id, ms] of Object.entries(career.d.missions)) {
    if (ms.st !== 'running') continue;
    const m = MISSION_BY_ID[id], pen = m ? penaltyOf(m) : { money: 0, rep: 0 };
    if (pen.money) career.addMoney(-Math.min(pen.money, Math.max(0, career.money)), `Sakko: ${m?.title || id}`);
    if (pen.rep) career.addRep(-pen.rep, `Kesken: ${m?.title || id}`);
    career.setMs(id, { st: ms.done ? 'done' : 'failed' }); career.d.stats.aborted++; n++;
  }
  if (career.d.runRealism && app) { app.setSetting('realism', career.d.runRealism); delete career.d.runRealism; }
  if (n) { career.dropEmpty(); career.save(); }
  return n;
}

// bonuses on a pass: registerPayMod((career, m, { money, rep, score, replay, res, run }) => null | { label, money, rep })
const PAY_MODS = [];
export const registerPayMod = (fn) => { PAY_MODS.push(fn); };
// asks before a job is handed in: registerSubmitGuard((run) => null | { title, text, ok: 'button', out: 'toast after leaving without a fine', late: 'the same when the time ran out' });
// without out the job is handed in after the yes
const SUBMIT_GUARDS = [];
export const registerSubmitGuard = (fn) => { SUBMIT_GUARDS.push(fn); };
const guardOf = (run) => { for (const f of SUBMIT_GUARDS) { try { const g = f(run); if (g) return g; } catch (e) { console.error('submit guard', e); } } return null; };
// extra rules a mission can set in constraints or params: registerCheck('maxMl', { describe: (v, m) => 'text', check: (v, { m, run, res, career }) => null | 'why it failed' })
const CHECKS = {};
export const registerCheck = (key, c) => { CHECKS[key] = c; };
export const checkValue = (m, key) => m.constraints?.[key] ?? m.params?.[key];
export function describeChecks(m) { return Object.entries(CHECKS).filter(([k]) => checkValue(m, k) != null).map(([k, c]) => c.describe?.(checkValue(m, k), m)).flat().filter(Boolean); }
const openIds = (career) => boardFor(career).filter((x) => x.s.st === 'open').map((x) => x.m.id);
function mergeFx(out, fx) { if (!fx) return; out.items.push(...fx.items); out.unlocked.push(...fx.unlocked); out.fx.push(...fx.fx); if (fx.ending) out.ending = fx.ending; }

function checkConstraints(m, r, res) {
  const c = m.constraints || {}, fails = [];
  const used = r.colors || [...(r.ctx.app.stats?.colors || [])];
  if (c.maxColors && used.length > c.maxColors) fails.push(`Värejä ${used.length}, raja oli ${c.maxColors}.`);
  if (c.minColors && used.length < c.minColors) fails.push(`Värejä ${used.length}, vähintään ${c.minColors} pyydettiin.`);
  for (const id of c.requireColors || []) if (!used.includes(id)) fails.push(`Tilaajan väri ${COLOR_BY_ID[id]?.name || id} puuttuu.`);
  const kinds = new Set((r.ctx.app.slog?.active || []).map((s) => s.kind)); // useTools: ['roller', 'brush'] for murals
  for (const k of c.useTools || []) if (!kinds.has(k)) fails.push(k === 'roller' ? 'Brief vaati telapohjan, telaa ei käytetty.' : k === 'brush' ? 'Brief vaati sivellintyötä, sivellintä ei käytetty.' : `Väline ${k} jäi käyttämättä.`);
  if (res.verdict && m.params?.criteria) for (const [id, min] of Object.entries(m.params.criteria)) {
    const cr = res.verdict.criteria?.find((x) => x.id === id);
    if (cr && cr.score < min) fails.push(`${cr.name} ${cr.score.toFixed(1).replace('.', ',')}, tarvittiin ${String(min).replace('.', ',')}.`);
  }
  for (const [k, x] of Object.entries(CHECKS)) {
    const v = checkValue(m, k); if (v == null || !x.check) continue;
    try { const why = x.check(v, { m, run: r, res, career: r.ctx.career }); if (why) fails.push(why); } catch (e) { console.error('check', k, e); }
  }
  return fails;
}
// everything in reward except the pay itself (payout) and the every-time part
function giveRewards(career, m, out) {
  const { money, rep, lossRep, each, ...fx } = m.reward || {}; // eslint-disable-line no-unused-vars
  mergeFx(out, applyEffects(career, fx, { source: m.title }));
}
function advanceChapter(career, m, out) {
  const n = m.chapter + 1;
  if (n <= career.d.chapter) return;
  career.setChapter(n);
  const ch = chapterByN(n);
  if (ch?.district && career.unlock('districts', ch.district)) out.unlocked.push({ kind: 'district', id: ch.district });
  out.chapterTo = n;
}

// ---------- built-in types ----------
const dialogClosed = (sel) => new Promise((res) => { const d = document.querySelector(sel); if (!d || !d.open) return res(); d.addEventListener('close', () => res(), { once: true }); });

// lesson exam: the Pajakoulu supplies the cans, the player pays the fee
registerMissionType('exam', {
  label: 'Tentti', icon: 'T', usesBelt: false,
  hud: { timer: false },
  describe(m) { const l = LESSON_BY_ID[m.params.lesson]; return [`Tehtävä: ${l ? l.title : m.params.lesson}`, `Läpäisy: vähintään ${m.params.minScore} pistettä sadasta`, m.fee ? 'Pajakoulu antaa purkit, sinä maksat tentin' : 'Pajakoulu antaa purkit']; },
  canStart(m) { return LESSON_BY_ID[m.params.lesson] ? null : 'Tätä tehtävää ei löydy'; },
  async start(ctx) {
    const { app, p, career } = ctx;
    ctx.run.prevWriter = app.settings.writer; app.settings.writer = career.tag;
    let got = null;
    const off = app.on((w) => { if (w && w.lessonDone && w.lessonDone.id === p.lesson && !got) { got = w.lessonDone; w.handled = true; } });
    ctx.run.cleanup = () => { off(); if (app.settings.writer !== ctx.run.prevWriter) app.setSetting('writer', ctx.run.prevWriter); };
    ctx.actions.closeMenu(); ctx.ui.hideHub?.(); // the lesson is played in the studio, not behind the map
    await app.learn.start(p.lesson);
    if (!app.lesson) { ctx.run.cleanup(); return ctx.cancel('Tentti ei käynnistynyt'); }
    ctx.run.examPoll = setInterval(() => {
      if (got) {
        clearInterval(ctx.run.examPoll); ctx.run.cleanup();
        const total = got.total;
        setTimeout(() => { if (app.lesson) app.learn.quit(false); ctx.done({ score: total / 10, ok: total >= p.minScore, lines: [`Tentin tulos ${total}/100.`], stars: got.stars }); }, 0);
      } else if (!app.lesson) {
        clearInterval(ctx.run.examPoll); ctx.run.cleanup();
        ctx.done({ unfinished: true, ok: false, score: 0, lines: ['Lähdit tentistä kesken.'] });
      }
    }, 200);
  },
  abort(ctx) { clearInterval(ctx.run.examPoll); ctx.run.cleanup?.(); if (ctx.app.lesson) ctx.app.learn.quit(false); },
});

// jury piece: free paint on a given wall with own cans, judged by the jam jury
const jury = {
  label: 'Tuomaristotyö', icon: 'J', usesBelt: true,
  hud: { submit: 'Tuomaristolle', timer: true },
  describe(m) {
    const p = m.params || {}, c = m.constraints || {}, out = [];
    if (p.theme) out.push(p.theme);
    out.push(`Tuomariston keskiarvo vähintään ${String(p.minScore ?? 0).replace('.', ',')}`);
    for (const [id, v] of Object.entries(p.criteria || {})) out.push(`${CRITERIA.find((x) => x.id === id)?.name || id} vähintään ${String(v).replace('.', ',')}`);
    if (c.timeMin) out.push(`Aikaa ${c.timeMin} min`);
    if (c.maxColors) out.push(`Enintään ${c.maxColors} väriä`);
    if (c.minColors) out.push(`Vähintään ${c.minColors} väriä`);
    if (c.requireColors?.length) out.push(`Pakolliset värit: ${c.requireColors.map((id) => COLOR_BY_ID[id]?.name || id).join(', ')}`);
    if (c.useTools?.length) out.push(`Käytä: ${c.useTools.map((k) => (k === 'roller' ? 'tela' : k === 'brush' ? 'sivellin' : k)).join(' ja ')}`);
    return out;
  },
  async start(ctx) {
    const { app, actions, p } = ctx;
    const ok = await actions.changeWall(p.wall || 'buff', true, false, p.seed ?? ((Math.random() * 2 ** 31) >>> 0));
    if (!ok) return ctx.cancel();
    actions.closeMenu(); ctx.ui.hideHub?.();
    ctx.mountBelt();
    const off = app.on((w) => {
      if (!w || typeof w !== 'object' || !w.juryVerdict || ctx.run.ended) return;
      const v = w.juryVerdict; ctx.run.colors = [...app.stats.colors];
      off();
      dialogClosed('#dlgJury').then(() => {
        if (v.refused) return ctx.done({ unfinished: true, ok: false, score: 0, lines: [v.reason] });
        ctx.done({ score: v.total, ok: v.total >= (p.minScore ?? 0), verdict: v, lines: [`${v.title}. ${v.line}`] });
      });
    });
    ctx.run.cleanup = off;
    app.toast(p.startToast || 'Keikka alkaa. Maalaa omilla purkeillasi, sitten Tuomaristolle.', 3000);
  },
  submit(ctx) { if (ctx.app.press != null) ctx.app.endStroke(performance.now()); ctx.app.jury.open(); },
  abort(ctx) { ctx.run.cleanup?.(); },
};
registerMissionType('jury', jury);
registerMissionType('tilaus', { ...jury, label: 'Tilaustyö', icon: '€' });

// battle 1v1 against a writer from js/rivals
registerMissionType('battle', {
  label: 'Battle', icon: 'B', usesBelt: true,
  hud: { timer: false },
  describe(m) { const w = WRITER_BY_ID[m.params.rival]; return [`Vastustaja: ${w ? `${w.name} (${w.tag})` : m.params.rival}`, `Aikaa ${m.params.limitMin || 10} min`, m.params.mustWin === false ? `Pisteet vähintään ${String(m.params.minScore).replace('.', ',')}` : 'Voita tuomaristo']; },
  canStart(m, career, app) { return !WRITER_BY_ID[m.params.rival] ? 'Vastustajaa ei löydy' : app.battle || app.jam ? 'Lopeta käynnissä oleva battle tai jam ensin' : null; },
  async start(ctx) {
    const { app, p } = ctx, b = app.battleUI;
    b._setRival(p.rival); b._setLimit(p.limitMin || 10);
    const again = document.querySelector('#brAgain'); if (again) again.hidden = true;
    let got = null;
    const off = app.on((w) => { if (w && typeof w === 'object' && w.battleDone && !got) { got = w.battleDone; } });
    ctx.run.cleanup = () => { off(); if (again) again.hidden = false; };
    ctx.ui.hideHub?.();
    await b.start(p.wall ? { wall: p.wall, wallSeed: p.seed } : undefined); // optional wall for the battle (params.wall, params.seed)
    if (!app.battle) { ctx.run.cleanup(); return ctx.cancel(); }
    ctx.mountBelt();
    ctx.run.battlePoll = setInterval(async () => {
      if (!got) return;
      clearInterval(ctx.run.battlePoll);
      if (got.quit) { ctx.run.cleanup(); return ctx.done({ unfinished: true, ok: false, score: 0, lines: ['Luovutit battlen.'] }); }
      ctx.run.colors = [...app.stats.colors];
      await dialogClosed('#dlgBattleRes');
      ctx.run.cleanup();
      const win = got.res === 'win', ok = p.mustWin === false ? got.me >= (p.minScore ?? 0) : win;
      ctx.done({ score: got.me, ok, lines: [got.dq ? 'Hylätty: maalasit vastustajan puolelle.' : win ? `Voitit ${String(got.me.toFixed(1)).replace('.', ',')}–${String(got.them.toFixed(1)).replace('.', ',')}.` : got.res === 'draw' ? 'Tasapeli.' : `Hävisit ${String(got.me.toFixed(1)).replace('.', ',')}–${String(got.them.toFixed(1)).replace('.', ',')}.`], extra: got });
    }, 200);
  },
  abort(ctx) { ctx.run.aborting = true; clearInterval(ctx.run.battlePoll); stopBattleSilently(ctx.app); ctx.run.cleanup?.(); },
});

// story scene or side gig: no painting, the scene plays and the mission is done
const tarina = {
  label: 'Tarina', icon: '»', usesBelt: false,
  hud: { timer: false, hidden: true },
  describe(m) { return m.params?.goal ? [m.params.goal] : []; },
  async start(ctx) {
    await ctx.ui.scene?.(ctx.m.params?.scene || ctx.m.intro || [], ctx.m);
    ctx.done({ ok: true, flat: true, score: 10, lines: ctx.m.params?.after ? [ctx.m.params.after] : [] });
  },
};
registerMissionType('tarina', tarina);
registerMissionType('keikka', { ...tarina, label: 'Sivukeikka', icon: '+' });

export { CHAPTERS, NPCS, REPLAY };
