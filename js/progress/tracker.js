// Feeds Saavutukset from the running game without touching the game loop:
// a light 2 Hz poll of app.stats, the can, the stroke log and the drip counter,
// plus app events ({ verdict }, { gallerySaved }, 'stencils') and the lesson and
// battle records that runner.js and battle.js already keep in localStorage.
import { ACHIEVEMENTS, BY_ID, stats, touch, evaluate, isFresh, flush } from './achievements.js';
import { LESSONS, STYLES, LEVELS, STYLE_GROUPS } from '../lessons/catalog.js';
import { WRITERS } from '../rivals/writers.js';
import { SURFACES } from '../surfaces/index.js';
import { gallery } from '../data/gallery.js';

const PREFIX = 'sprayer6500:';
const raw = (k) => { try { return localStorage.getItem(PREFIX + k) || ''; } catch { return ''; } };
const parse = (s, d) => { try { const o = JSON.parse(s); return o && 'data' in o ? o.data : d; } catch { return d; } };
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const inc = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };

// lesson progress -> derived numbers
export function deriveLessons(progress = {}) {
  let stars = 0, three = 0, styleDone = 0, wild = 0;
  for (const l of [...LESSONS, ...STYLES]) { const p = progress[l.id]; if (!p) continue; stars += p.stars || 0; if (p.stars >= 3) three++; }
  const groups = new Set();
  for (const l of STYLES) { const p = progress[l.id]; if (p?.stars > 0) { styleDone++; groups.add(l.group); if (/wild/.test(l.id) && p.stars >= 2) wild = 1; } }
  const levelDone = {};
  for (const lv of LEVELS) { const list = LESSONS.filter((l) => l.level === lv.n); levelDone[lv.n] = list.length > 0 && list.every((l) => progress[l.id]?.stars > 0); }
  return { stars, three, styleDone, styleGroups: STYLE_GROUPS.filter((g) => groups.has(g)).length, wild, levelDone };
}
// battle history -> derived numbers
export function deriveBattles(hist = []) {
  const winRank = [0, 0, 0, 0, 0], beatenSet = new Set();
  let draws = 0, streak = 0, bestStreak = 0, battles = 0, battleBest = 0;
  const rankOf = Object.fromEntries(WRITERS.map((w) => [w.id, w.rank]));
  for (const h of hist) {
    if (!h.quit) battles++;
    if (h.res === 'win') { streak++; bestStreak = Math.max(bestStreak, streak); beatenSet.add(h.rival); const r = rankOf[h.rival]; if (r != null) winRank[r]++; } else streak = 0;
    if (h.res === 'draw') draws++;
    if (!h.quit && h.me > battleBest) battleBest = h.me;
  }
  return { battles, winRank, draws, bestStreak, beaten: beatenSet.size, battleBest };
}

export function createTracker(app) {
  // goals that follow the game's content
  BY_ID.joka_lajin.goal = STYLE_GROUPS.length;
  BY_ID.koko_kortteli.goal = WRITERS.length;
  BY_ID.joka_pinnalle.goal = SURFACES.length;
  BY_ID.joka_pinnalle.val = (S) => SURFACES.filter((w) => S.surfaces?.[w.id]).length; // hidden walls do not count

  const S = stats();
  let D = { stars: 0, three: 0, styleDone: 0, styleGroups: 0, wild: 0, levelDone: {}, battles: 0, winRank: [0, 0, 0, 0, 0], draws: 0, bestStreak: 0, beaten: 0, battleBest: 0 };
  let lRaw = null, bRaw = null;
  const seen = new WeakSet(), pending = [];
  let last = null, lastT = performance.now(), clogCan = null, gasWas = false, wallKey = null, wallCounted = false;
  let eng = null, dripsSeen = 0, dripXsSeen = 0;

  function readStores() {
    const l = raw('lessons'); if (l !== lRaw) { lRaw = l; Object.assign(D, deriveLessons(parse(l, {}))); }
    const b = raw('battles'); if (b !== bRaw) { bRaw = b; Object.assign(D, deriveBattles(parse(b, []))); }
  }
  const day = () => { const k = dayKey(); return (S.days[k] ||= { ml: 0, s: 0, n: 0 }); };

  // longest unbroken path in cm. The run breaks where the can could not have travelled with paint:
  // faster than any hand sprays (> 15 m/s: a lifted can, or the sim catching up with the move to the
  // next stroke) or a pause of over 0.3 s, so quick strokes in a row never add up. A long step at hand
  // speed (a slow frame) is still paint.
  function strokeLen(r) {
    const p = r.pts; let L = 0, best = 0;
    for (let k = 1; k < p.length; k++) {
      const d = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]), dt = p[k][2] - p[k - 1][2];
      if (dt > 0.3 || (d > 2 && d > 1500 * Math.max(dt, 1e-3))) { L = 0; continue; }
      L += d; if (L > best) best = L;
    }
    return best;
  }
  function scanLog() {
    const log = app.slog; if (!log) return;
    const list = log.list, n = Math.min(log.n, list.length);
    for (let k = Math.max(0, n - 30); k < n; k++) {
      const r = list[k]; if (!r || seen.has(r)) continue;
      seen.add(r);
      const kind = r.kind || 'spray';
      inc(S.tools, kind);
      if (r.color) inc(S.colN, r.color);
      if (r.cap && (kind === 'spray')) inc(S.capN, r.cap);
      if (kind === 'spray' && r.masks && r.masks.includes('stencil')) S.stencilSprays++;
      if (kind === 'spray') pending.push({ r, t: performance.now() });
      day().n++;
      if (new Date().getHours() < 4) S.night = 1;
    }
    // finished spray strokes: length, distance and intended drips
    for (let k = pending.length - 1; k >= 0; k--) {
      const { r, t } = pending[k];
      if (r === log.cur) continue;
      if (r.drips == null && performance.now() - t < 4000) continue;
      pending.splice(k, 1);
      const p = r.pts || []; if (p.length < 1) continue;
      const L = strokeLen(r), T = p[p.length - 1][2] - p[0][2];
      if (L > S.longest) S.longest = Math.round(L);
      if (L > 15 && p.filter((q) => q[3] > 0 && q[3] < 5).length > p.length * 0.6) S.close++;
      const dr = r.drips ?? (app.eng ? Math.max(0, app.eng.dripCount - r.d0) : 0);
      if (L < 1.5 && T > 0.3 && dr > 0) S.dripsInt++;
    }
  }

  function poll() {
    const now = performance.now(), dt = Math.min(2, (now - lastT) / 1000); lastT = now;
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') { S.playS += dt; day().s += dt; }
    readStores();
    const a = app.stats;
    if (a && app.eng) {
      // per-wall counters reset with resetStats(): take only the growth
      const key = a.started;
      if (!last || last.started !== key) last = { started: key, ml: 0, sprayS: 0, strokes: 0, cans: 0 };
      const dml = Math.max(0, a.ml - last.ml);
      if (dml > 0) {
        S.ml += dml; day().ml += dml;
        if (!app.wetTool) { inc(S.colMl, app.can.colorId, dml); inc(S.capMl, app.cap.id, dml); if (app.cap.dial) S.dial[app.settings.capDial ?? 3] = 1; }
      }
      S.sprayS += Math.max(0, a.sprayS - last.sprayS);
      S.strokes += Math.max(0, a.strokes - last.strokes);
      S.cans += Math.max(0, a.cans - last.cans);
      Object.assign(last, { ml: a.ml, sprayS: a.sprayS, strokes: a.strokes, cans: a.cans });
      // a wall counts once it has ten strokes
      if (wallKey !== key) { wallKey = key; wallCounted = false; }
      if (!wallCounted && a.strokes >= 10 && !app.lesson) { wallCounted = true; S.walls++; inc(S.surfaces, app.settings.wall); }
      // drips: the player's own (not the lesson demo, not the rival's half)
      if (app.eng !== eng) { eng = app.eng; dripsSeen = eng.dripCount; dripXsSeen = eng.dripXs.length; }
      if (eng.dripCount < dripsSeen) { dripsSeen = eng.dripCount; dripXsSeen = eng.dripXs.length; }
      const nd = eng.dripCount - dripsSeen;
      if (nd > 0) {
        let mine = nd;
        if (app.demo) mine = 0;
        else if (app.battle) mine = eng.dripXs.slice(dripXsSeen).filter((x) => x < 200).length;
        S.drips += mine;
      }
      dripsSeen = eng.dripCount; dripXsSeen = eng.dripXs.length;
      // can handling
      if (app.shaking) S.shakeS += dt;
      const can = app.can;
      if (can && can.clogged) clogCan = can; else if (clogCan === can && can && !can.clogged) { S.unclogs++; clogCan = null; }
      if (app.emptyWarned && !gasWas) S.gasOuts++;
      gasWas = !!app.emptyWarned;
      scanLog();
    }
    // own stencils
    if (app.stencils) for (const s of app.stencils.values()) if (!s.preset && !S.stencils[s.id]) S.stencils[s.id] = 1;
    // keep 60 days of daily numbers
    const ks = Object.keys(S.days); if (ks.length > 60) for (const k of ks.sort().slice(0, ks.length - 60)) delete S.days[k];
    touch();
    evaluate(D);
  }

  app.on((w) => {
    if (!w || typeof w !== 'object') return;
    if (w.verdict && !w.verdict.refused) {
      S.juries++; S.juryBest = Math.max(S.juryBest, w.verdict.total || 0);
      S.juryHist.push(Math.round((w.verdict.total || 0) * 10) / 10); if (S.juryHist.length > 40) S.juryHist.splice(0, S.juryHist.length - 40);
      touch(); evaluate(D);
    }
    if (w.gallerySaved) { S.saves++; touch(); evaluate(D); }
    if (w.resumed) { // [turva] an unfinished wall came back: its strokes, paint and runs were counted when they were made
      const a = app.stats; last = { started: a.started, ml: a.ml, sprayS: a.sprayS, strokes: a.strokes, cans: a.cans };
      wallKey = a.started; wallCounted = a.strokes >= 10; for (const r of app.slog.list) seen.add(r);
      eng = app.eng; dripsSeen = eng.dripCount; dripXsSeen = eng.dripXs.length;
    }
  });

  // first run: catch up silently on what was already done before Saavutukset existed
  const first = isFresh();
  readStores();
  if (first && gallery.available) gallery.list().then((l) => { S.saves = Math.max(S.saves, l.length); touch(); evaluate(D, { silent: true }); }).catch(() => {});
  evaluate(D, { silent: first });
  const timer = setInterval(poll, 500);
  if (typeof addEventListener !== 'undefined') { addEventListener('pagehide', flush); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); }); }
  return { poll, derived: () => D, stop: () => clearInterval(timer) };
}
export const _defs = ACHIEVEMENTS;
