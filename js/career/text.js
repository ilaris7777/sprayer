// Story text that reacts to the player: mission variants, conditional dialogue lines and tokens.
//   line: [npcId | '', 'text', when?]            a third element is a condition (cond.js); the line shows only when it holds
//   tokens in any text: {tag} {crew} {crewShort} {crewLeader} {route} {rank} {lastKing}
//   mission.variants: [{ when, title?, brief?, giver?, intro?, win?, lose?, scene?, after?, params?, constraints? }]  the first that matches wins
import { CREWS, NPCS, ROUTE_BY_ID } from './world.js';
import { RANKS } from './economy.js';
import { met } from './cond.js';
import { lastKing } from './meta.js';

export const TOKENS = {
  tag: (c) => c.tag,
  crew: (c) => CREWS[c.d.crew]?.name || 'oma porukka',
  crewShort: (c) => CREWS[c.d.crew]?.short || c.tag,
  crewLeader: (c) => NPCS[CREWS[c.d.crew]?.leader]?.name || 'Kajo',
  route: (c) => ROUTE_BY_ID[c.d.route]?.name || 'oma tie',
  rank: (c) => RANKS[c.d.rank]?.name || '',
  lastKing: () => lastKing() || 'Tähkä',
};
export function fill(t, career) { return career && typeof t === 'string' && t.includes('{') ? t.replace(/\{(\w+)\}/g, (all, k) => (TOKENS[k] ? TOKENS[k](career) : all)) : t; }
// '@crew' as the speaker is the leader of the player's own crew
export const speaker = (id, career) => (id === '@crew' ? CREWS[career?.d.crew]?.leader || 'kajo' : id);
export function linesOf(lines, career) {
  return (lines || []).filter((l) => l && (l[2] == null || met(l[2], career))).map(([npc, text]) => [speaker(npc, career), fill(text, career)]);
}
const def = (o, k, value) => Object.defineProperty(o, k, { value, writable: true, enumerable: true, configurable: true });
export function resolve(m, career) {
  if (!m || !career || m.base) return m;
  const v = (m.variants || []).find((x) => met(x.when, career)) || {};
  const r = Object.create(m); // getters of the original (e.g. the broke-player gig) keep working
  def(r, 'base', m); def(r, 'variant', v);
  def(r, 'title', fill(v.title ?? m.title, career)); def(r, 'brief', fill(v.brief ?? m.brief, career));
  def(r, 'giver', speaker(v.giver ?? m.giver, career));
  for (const k of ['intro', 'win', 'lose']) if (v[k]) def(r, k, v[k]);
  if (v.scene || v.after || v.params) def(r, 'params', { ...m.params, ...v.params, ...(v.scene ? { scene: v.scene } : {}), ...(v.after ? { after: v.after } : {}) });
  if (v.constraints) def(r, 'constraints', { ...m.constraints, ...v.constraints });
  return r;
}
