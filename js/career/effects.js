// One place that changes the career because of story: mission rewards, failed missions, choices, endings, secrets, collections.
// applyEffects(career, fx, { source }) with any of:
//   { money, rep, items: [{ can, line, n } | { cap, n } | { tool, n, label } | { pot, ml } | { money, label }],
//     unlock: { districts: [ids], spots: [ids] }, flags: { k: v }, rel: { halla: 1 }, lean: { crew: 1 }, count: { siivous: 1 },
//     skill: { fade: 2 }, secret: 'id' | [ids], note: 'text' | { id, title, text, npc }, picks: { missionId: optionId },
//     route: 'crew', crew: 'yovuoro', sponsor: 'routa', trial: 2, coll: { setId: [itemIds] }, meta: { flag: true }, ending: true | 'id' }
// Returns { items: [text], unlocked: [{ kind, id }], fx: [{ kind, id, delta, text }], ending } for the result screen.
// Other systems add keys with registerEffect('key', (value, career, out, opts) => {}).
import { COLOR_BY_ID } from '../data/palette.js';
import { CAP_BY_ID } from '../data/caps.js';
import { TOOL_BY_ID } from './economy.js';
import { metaFlag } from './meta.js';
import { decideEnding } from './story.js';

const arr = (v) => (Array.isArray(v) ? v : [v]);
export function giveItem(career, it) { // returns the text for the "Sait" chips
  const n = it.n || 1;
  if (it.can) { career.addCan(it.can, it.line || 'matte', n, it.ml); return it.label || `${n} × ${COLOR_BY_ID[it.can]?.name || it.can}`; }
  if (it.cap) { career.addCap(it.cap, n); return it.label || `${n} × ${CAP_BY_ID[it.cap]?.name || it.cap}`; }
  if (it.tool) { career.addTool(it.tool, n); return it.label || TOOL_BY_ID[it.tool]?.name || it.tool; }
  if (it.pot) { career.addPot(it.pot, it.ml || 1000); return it.label || `Emulsio ${COLOR_BY_ID[it.pot]?.name || ''}`; }
  if (it.money) { career.addMoney(it.money, it.label || 'Bonus'); return it.label || `${it.money} €`; }
  return it.label || '';
}
const EFFECTS = {
  money: (v, c, o, { source }) => { c.addMoney(v, source || 'Bonus'); o.fx.push({ kind: 'money', delta: v }); },
  rep: (v, c, o, { source }) => { c.addRep(v, source || 'Tarina'); o.fx.push({ kind: 'rep', delta: v }); },
  items: (v, c, o) => { for (const it of v) { const t = giveItem(c, it); if (t) o.items.push(t); } },
  unlock: (v, c, o) => { for (const d of v.districts || []) if (c.unlock('districts', d)) o.unlocked.push({ kind: 'district', id: d }); for (const s of v.spots || []) if (c.unlock('spots', s)) o.unlocked.push({ kind: 'spot', id: s }); },
  flags: (v, c) => { for (const [k, x] of Object.entries(v)) c.flag(k, x); },
  picks: (v, c) => Object.assign(c.d.picks, v),
  rel: (v, c, o) => { for (const [id, n] of Object.entries(v)) { const delta = c.addRel(id, n); if (delta) o.fx.push({ kind: 'rel', id, delta }); } },
  lean: (v, c) => { for (const [k, n] of Object.entries(v)) c.addLean(k, n); },
  count: (v, c) => { for (const [k, n] of Object.entries(v)) c.count(k, n); },
  skill: (v, c, o) => { for (const [k, n] of Object.entries(v)) if (c.setSkill(k, n)) o.fx.push({ kind: 'skill', id: k, delta: n }); },
  secret: (v, c) => { for (const id of arr(v)) c.findSecret(id); },
  note: (v, c) => { for (const n of arr(v)) c.addNote(n); },
  coll: (v, c, o) => { for (const [set, ids] of Object.entries(v)) for (const id of arr(ids)) { const s = (c.d.coll[set] ||= {}); if (!s[id]) { s[id] = Date.now(); c.emit('coll', { set, id }); o.fx.push({ kind: 'coll', id, set, delta: 1 }); } } },
  route: (v, c, o) => { if (c.setRoute(v)) o.fx.push({ kind: 'route', id: v }); },
  crew: (v, c) => { if (!c.d.crew) { c.d.crew = v; c.flag(`crew_${v}`, true); c.emit('crew', { id: v }); } },
  sponsor: (v, c) => { if (!c.d.sponsors.includes(v)) c.d.sponsors.push(v); },
  trial: (v, c) => c.passTrial(v),
  meta: (v) => { for (const [k, x] of Object.entries(v)) metaFlag(k, x); },
  ending: (v, c, o) => { o.ending = decideEnding(c, v === true ? null : v); },
};
export function registerEffect(key, fn) { EFFECTS[key] = fn; }
export const effectKeys = () => Object.keys(EFFECTS);
export function applyEffects(career, fx, opts = {}) {
  const out = { items: [], unlocked: [], fx: [], ending: null };
  if (!fx) return out;
  // the ending comes last, when flags and relationships of the same reward are in place
  for (const k of Object.keys(fx).sort((a, b) => (a === 'ending') - (b === 'ending'))) { const f = EFFECTS[k]; if (f && fx[k] != null) f(fx[k], career, out, opts); }
  return out;
}
