import { COLOR_BY_ID } from '../../data/palette.js';
import { SPOT_BY_ID } from '../world.js';
import { CRITERIA } from '../../judging/jury.js';

// Client briefs for commission and mural jobs (tilaus). One source of truth:
// the brief the player reads on the paper note and the rules the runner checks
// come from the same object, so they can never disagree.
//   params.client = { name, wants: ['text' | ['text', criterionId, min]], colors: [colorIds], size: 'text', minScore }
// withBrief(m) fills params.minScore, params.criteria (from the tagged wants),
// constraints.requireColors (from colors) and turns client.wants into the lines
// shown on the brief: wishes, colours, size and spot, and the bar.
const num = (v) => Number(v).toFixed(1).replace('.', ',');
const critName = (id) => CRITERIA.find((c) => c.id === id)?.name || id;

export function withBrief(m) {
  const c = m.params?.client;
  if (!c || c.done) return m;
  const criteria = { ...(m.params.criteria || {}) }, lines = [];
  for (const w of c.wants || []) {
    if (Array.isArray(w)) { const [text, id, min] = w; lines.push(`${text} (${critName(id)} ${num(min)})`); criteria[id] = Math.max(criteria[id] || 0, min); }
    else lines.push(w);
  }
  if (c.colors?.length) lines.push(`Värit: ${c.colors.map((id) => COLOR_BY_ID[id]?.name || id).join(', ')}`);
  const spot = SPOT_BY_ID[m.spot];
  if (c.size) lines.push(`Koko: ${c.size}${spot ? `, ${spot.name}` : ''}`);
  lines.push(`Hyväksyntä: tuomaristo vähintään ${num(c.minScore)}`);
  m.params.minScore = c.minScore;
  if (Object.keys(criteria).length) m.params.criteria = criteria;
  m.constraints = { ...(m.constraints || {}) };
  if (c.colors?.length) m.constraints.requireColors = [...new Set([...(m.constraints.requireColors || []), ...c.colors])];
  m.params.client = { ...c, wants: lines, spec: c.wants, done: true };
  return m;
}
