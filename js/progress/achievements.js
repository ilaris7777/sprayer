// Saavutukset: achievements and lifetime statistics. Public API for every module.
//
//   import { unlock, progress, IDS } from '../progress/achievements.js';
//   unlock('jamikarpanen');          // unlock now (no-op if already open); returns true when newly opened
//   progress('joka_paiva', 3);       // report progress; keeps the highest value, opens at the goal
//   bump('joka_paiva');              // progress +1
//   isUnlocked(id), progressOf(id)   // read state
//   onUnlock((def, at) => ...)       // listen (the toast in toast.js uses this); returns an unsubscribe
//
// IDS lists every id. EXT_IDS lists the ones that no built-in hook opens and that other modules trigger:
//   jamikarpanen     (jam: player took part in a jam)            -> unlock
//   jamin_kingi      (jam: player won a jam)                     -> unlock
//   turnausmestari   (tournament: player won a tournament)       -> unlock
//   paivan_haaste    (daily battle: played one)                  -> unlock
//   joka_paiva       (daily battle: days in a row, goal 7)       -> progress(id, streak)
//   nousukiito       (career: rose to the next career level)     -> unlock
//   legenda          (career: reached the top of the career)     -> unlock
// Any id may be opened with unlock() too, e.g. a mode that wants to award 'eka_battle'.
//
// Nothing here touches window or the DOM: the module also runs in Node (tests).
// Storage: localStorage 'achievements' (through shared/storage.js), version 1:
//   { got: { id: unlockedAtMs }, prog: { id: value }, stats: { lifetime totals, see STATS0 } }
import { load, save } from '../shared/storage.js';
import { ACHIEVEMENTS, BY_ID, CATS, CAT_BY_ID } from './defs.js';

export { ACHIEVEMENTS, BY_ID, CATS, CAT_BY_ID };
export const IDS = Object.freeze(ACHIEVEMENTS.map((a) => a.id));
export const EXT_IDS = Object.freeze(ACHIEVEMENTS.filter((a) => a.ext).map((a) => a.id));

const KEY = 'achievements', VER = 1;
// lifetime statistics; maps are { key: number }
export const STATS0 = () => ({
  ml: 0, sprayS: 0, playS: 0, strokes: 0, cans: 0, drips: 0, dripsInt: 0, walls: 0,
  shakeS: 0, unclogs: 0, gasOuts: 0, close: 0, longest: 0, stencilSprays: 0,
  saves: 0, juries: 0, juryBest: 0, night: 0,
  surfaces: {}, colMl: {}, colN: {}, capMl: {}, capN: {}, tools: {}, dial: {}, stencils: {},
  juryHist: [], days: {},
});

let st = null;
const listeners = new Set();
let dirty = false, saveT = null;

function state() {
  if (st) return st;
  const d = load(KEY, VER, null);
  st = { got: {}, prog: {}, ...(d || {}), fresh: !d };
  st.stats = { ...STATS0(), ...(d?.stats || {}) };
  return st;
}
function persist(now = false) {
  dirty = true;
  if (now) return flush();
  if (!saveT) saveT = setTimeout(flush, 4000);
}
export function flush() {
  clearTimeout(saveT); saveT = null;
  if (!dirty || !st) return;
  dirty = false;
  const { fresh, ...rest } = st;
  save(KEY, VER, rest);
}

export const goalOf = (id) => BY_ID[id]?.goal || 1;
export const isUnlocked = (id) => !!state().got[id];
export const unlockedAt = (id) => state().got[id] || 0;
export const progressOf = (id) => (isUnlocked(id) ? goalOf(id) : Math.min(goalOf(id), state().prog[id] || 0));
export const stats = () => state().stats;
export const isFresh = () => state().fresh;
export const count = () => IDS.filter((id) => state().got[id]).length;

export function onUnlock(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// opts.silent: store it without telling listeners (first run, catching up on old play)
export function unlock(id, opts = {}) {
  const def = BY_ID[id]; if (!def) return false;
  const s = state();
  if (s.got[id]) return false;
  const at = Date.now();
  s.got[id] = at; delete s.prog[id];
  persist(true);
  if (!opts.silent) for (const fn of listeners) { try { fn(def, at); } catch { /* listener failed */ } }
  return true;
}
export function progress(id, value, opts = {}) {
  const def = BY_ID[id]; if (!def || !Number.isFinite(value)) return 0;
  const s = state();
  if (s.got[id]) return goalOf(id);
  const v = Math.max(s.prog[id] || 0, value);
  if (v >= goalOf(id)) { unlock(id, opts); return goalOf(id); }
  if (v !== (s.prog[id] || 0)) { s.prog[id] = v; persist(); }
  return v;
}
export function bump(id, by = 1) { return progress(id, (state().prog[id] || 0) + by); }

// stats are written by the tracker; call touch() after changing them
export function touch() { persist(); }
// evaluate every achievement that reads stats; D = derived data (lessons, battles)
export function evaluate(D, opts = {}) {
  const S = state().stats;
  for (const a of ACHIEVEMENTS) {
    if (!a.val || state().got[a.id]) continue;
    let v = 0; try { v = +a.val(S, D) || 0; } catch { v = 0; }
    progress(a.id, v, opts);
  }
  if (state().fresh) { state().fresh = false; persist(true); }
}
// tests and the "start over" button
export function resetAll() { const s = state(); s.got = {}; s.prog = {}; s.fresh = false; for (const k of Object.keys(s.stats)) delete s.stats[k]; Object.assign(s.stats, STATS0()); persist(true); }
export function _reload() { st = null; return state(); }
