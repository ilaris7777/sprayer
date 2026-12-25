// Rules of the endings without any DOM: conditions and effects the ending missions, the epilogue and the new round use.
//   conditions  loppu: 'crew'      this career has had that ending (also when a later one took its place)
//               aiempiLoppu: 1     this many endings seen in other careers (over all slots)
//               kierros: 2         this career is at least the second round (uusikierros.js); kierros: 1 = the first one
//               muisto: 'kuppi'    the keepsake that came along from the last round
//               samaTagi: true     the new round is played with the same tag as the last king
//   text token  {lastKing}         in a new round the king before this career, also after this career's own ending
//   effect      salainenLoppu: 'kerros'   the hidden ending. It is told even when the career already has an ending: the old one is kept
//                                         in d.endingWas and stays in the notebook.
import { registerCond } from './cond.js';
import { registerEffect } from './effects.js';
import { decideEnding } from './story.js';
import { ENDINGS } from './world.js';
import { met } from './cond.js';
import { getMeta, metaEnding, lastKing } from './meta.js';
import { TOKENS } from './text.js';

const arr = (v) => (Array.isArray(v) ? v : [v]);
export const endingsOf = (career) => [...(career.d.endingWas || []).map((e) => e.id), career.d.ending].filter(Boolean);
// kings of other careers: the entries this career made itself do not count
export const priorKings = (career) => getMeta().kings.filter((k) => !(k.tag === career.tag && k.t >= (career.d.created || 0)));
export const roundOf = (career) => career?.d.round || 1;

registerCond('loppu', (v, c) => (v === true ? !!c.d.ending : arr(v).some((id) => endingsOf(c).includes(id))), () => 'Tarina ei ole vielä täällä');
registerCond('aiempiLoppu', (v, c) => priorKings(c).length >= v, () => 'Ei vielä');
registerCond('kierros', (v, c) => (v === 1 ? roundOf(c) === 1 : roundOf(c) >= v), () => 'Ei tällä kierroksella');
registerCond('muisto', (v, c) => (v === true ? !!c.d.keepsake : v === false ? !c.d.keepsake : arr(v).includes(c.d.keepsake)), () => 'Jokin puuttuu repusta');

registerCond('samaTagi', (v, c) => ((c.d.vanhaKing || '') === c.tag) === v, () => 'Ei tällä nimellä');
TOKENS.lastKing = (c) => c?.d.vanhaKing || lastKing() || 'Tähkä';

const keepOld = (career) => { if (career.d.ending) (career.d.endingWas ||= []).push({ id: career.d.ending, t: career.d.endedAt || Date.now() }); };
registerEffect('salainenLoppu', (id, career, out) => {
  if (endingsOf(career).includes(id)) { out.ending = null; return; }
  keepOld(career); career.d.ending = null; out.ending = decideEnding(career, id);
});

// decideEnding() keeps the first ending for good. When the hidden one came first and the route finale is painted after it, the finale still
// deserves its own ending: this picks it, moves the hidden one to endingWas and returns what the screen should show.
export function endingToShow(ending, career) {
  const shown = (career.d.endShown ||= {});
  if (!shown[ending.id]) { shown[ending.id] = Date.now(); return ending; }
  const own = ENDINGS.find((e) => !e.secret && (!e.route || e.route === career.d.route) && met(e.when, career));
  if (!ending.secret || !own || shown[own.id]) return ending;
  keepOld(career); career.d.ending = own.id; career.d.endedAt = shown[own.id] = Date.now();
  metaEnding(own.id, career); career.emit('ending', { id: own.id });
  return own;
}
