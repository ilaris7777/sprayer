// Endings of the career: the screen, what the career remembers for it, the wall of endings in the notebook and the marks
// in the city. The new round lives in uusikierros.js, the words in data/loput.js. See docs/ura2-sopimus.md.
// init runs once when the career hub exists: init(app, hub, actions).
import { onCareer } from './state.js';
import { registerEndingView } from './story.js';
import { ENDING_BY_ID } from './world.js';
import { playEnding } from './ending-view.js';
import { endingToShow } from './ending-rules.js';

// d.lo = { first, last, colors }: first and latest finished wall (small pictures) and every shade used, for the credits
function remember(app, career, out) {
  const lo = (career.d.lo ||= {}), colors = (lo.colors ||= {}); let used = false;
  for (const id of app.stats?.colors || []) { colors[id] = 1; used = true; }
  if (!out.ok || out.res.flat || out.res.score == null || !used || !app.slog?.active?.length) return;
  const w = { title: out.m.title, score: out.res.score, t: Date.now(), thumb: app.thumb(320, 160, 0.72) };
  if (!lo.first) lo.first = w; lo.last = w; career.save();
}

export function init(app, hub, actions) {
  registerEndingView((ending, career) => { const e = endingToShow(ending, career); career.save(); return playEnding(e, career, { app, actions }); });
  onCareer((career) => { if (career) career.on('result', (out) => { try { remember(app, career, out); } catch (e) { console.error('ending memory', e); } }); });
}
export { ENDING_BY_ID };
