// Conditions for dialogue that fits what just happened, beside the ones in cond.js. Used by the trunk (chapters 1-3), free for all.
//   { last: 'far' } or { last: ['miss', 'close'] }   how the mission on the result screen went. Exactly one of these holds:
//       pass   approved
//       close  just under the bar, or a battle lost by a hair        miss   the ordinary failure in between
//       far    a disaster (about half of the bar, or crushed)        rule   the points were enough, a rule of the brief was broken
//       out    painted on the other half                             draw   a draw
//       quit   the player walked away                                time   the clock ran out or there was nothing to judge
//   { last: { how, min: 7, under: 9, weak: 'tekniikka' | [ids], strong: 'vari', first: true, fresh: true, try: 3, ml: 900, spare: 0.3, won: true, place: 1 } }
//       min / under  score 0..10          weak / strong  the lowest and the highest criterion of the verdict
//       first  the first try ever         fresh  the first pass (not a replay)        try  at least the third try
//       ml     at least so much paint     spare  at least so big a part of the time was left
//       won    beat the rival (some battles pass on points), won the jam or the cup        place  a jam or festival place, 1 = first, at least this good
//   { fails: { 'c1-09': 1 } }     failed there at least so many times, ever (stays true after a pass)
//   { firstTry: 'c1-13' | [..] }  passed without a single failure
// The result lives in memory only: win and lose lines are read right after it, nothing has to be saved.
import { registerCond } from './cond.js';
import { onCareer } from './state.js';

const LAST = new WeakMap();
onCareer((career) => career.on('result', (out) => LAST.set(career, out)));
export const lastResult = (career) => LAST.get(career) || null;

export function howOf(out) {
  const r = out.res || {}, x = r.extra || {}, m = out.m || {};
  if (out.ok) return 'pass';
  if (r.aborted || x.quit) return 'quit';
  if (r.unfinished) return /^(Lähdit|Luovutit|Jätit|Suljit|Keskeytit)/.test(r.lines?.[0] || '') ? 'quit' : 'time';
  if (x.dq) return 'out';
  if (x.res === 'draw') return 'draw';
  if (r.ok) return 'rule';
  if (x.reached != null) return (m.params?.round ?? 3) - x.reached <= 1 && x.reached > 0 ? 'close' : x.reached ? 'miss' : 'far'; // a cup: one round short, or out at once
  if (x.them != null && x.me != null) { const d = x.them - x.me; return d <= 0.6 ? 'close' : d >= 2.2 ? 'far' : 'miss'; }
  const p = m.params || {}, bar = p.minScore == null ? null : p.minScore > 10 ? p.minScore / 10 : p.minScore, s = r.score || 0;
  if (bar == null && x.place != null && p.place != null) return x.place + 1 >= (x.of || 99) ? 'far' : x.place + 1 - p.place <= 1 ? 'close' : 'miss'; // a jam decided by the place
  if (bar == null) return s < 3 ? 'far' : 'miss';
  return s < bar * 0.55 ? 'far' : s >= bar - Math.max(0.5, bar * 0.1) ? 'close' : 'miss';
}
const arr = (v) => (Array.isArray(v) ? v : [v]);
const edge = (out, dir) => { const c = [...(out.res?.verdict?.criteria || [])].filter((x) => Number.isFinite(x.score)); return c.sort((a, b) => dir * (a.score - b.score))[0]?.id || null; };
const PART = {
  how: (v, o) => arr(v).includes(howOf(o)),
  min: (v, o) => !o.res?.unfinished && !o.res?.flat && (o.res?.score || 0) >= v,
  under: (v, o) => !o.res?.unfinished && !o.res?.flat && (o.res?.score || 0) < v,
  weak: (v, o) => arr(v).includes(edge(o, 1)), strong: (v, o) => arr(v).includes(edge(o, -1)),
  first: (v, o, c) => (c.ms(o.m.id).tries <= 1) === !!v, fresh: (v, o) => !o.replay === !!v, try: (v, o, c) => c.ms(o.m.id).tries >= v,
  ml: (v, o) => (o.use?.ml || 0) >= v,
  won: (v, o) => { const x = o.res?.extra || {}; return (x.res === 'win' || x.champion === true || (o.m.type === 'jam' && x.place === 0)) === !!v; },
  place: (v, o) => { const pl = o.res?.extra?.place; return pl != null && (o.m.type === 'jam' ? pl + 1 : pl) <= v; }, // jams count from zero
  spare: (v, o) => { const lim = (o.m.constraints?.timeMin || 0) * 60; return lim > 0 && o.time <= lim * (1 - v); },
};
export const LAST_KEYS = Object.keys(PART);
export const HOWS = ['pass', 'close', 'miss', 'far', 'rule', 'out', 'draw', 'quit', 'time'];
registerCond('last', (v, career) => {
  const o = lastResult(career); if (!o) return false;
  const q = typeof v === 'string' || Array.isArray(v) ? { how: v } : v;
  return Object.entries(q).every(([k, x]) => !!PART[k]?.(x, o, career));
});
registerCond('fails', (v, career) => Object.entries(v).every(([id, n]) => (career.ms(id).fails || 0) >= n));
registerCond('firstTry', (v, career) => arr(v).every((id) => career.isDone(id) && !career.ms(id).fails), () => 'Vaatii puhtaan suorituksen');
