// Story logic on top of the registries in world.js: which routes are open, which ending the career gets, side chains.
import { ROUTES, ROUTE_BY_ID, ENDINGS, ENDING_BY_ID, CHAINS } from './world.js';
import { met, whyNot, topLean } from './cond.js';
import { metaEnding } from './meta.js';

export const routeOf = (career) => ROUTE_BY_ID[career?.d.route] || null;
// cards for the crossroads: [{ route, open, why, lean (the strongest pull so far) }]
export function routeChoices(career) {
  const top = topLean(career);
  return ROUTES.map((route) => ({ route, open: met(route.when, career), why: route.why || whyNot(route.when, career), lean: route.id === top }));
}
// the route mission a chapter finale waits for: route.keys[chapter]
export const routeKey = (career, chapter) => routeOf(career)?.keys?.[chapter] || null;
// the ending the career would get now: the first registered ending (by order) whose condition holds
export function endingFor(career) { return ENDINGS.find((e) => (!e.route || e.route === career.d.route) && met(e.when, career)) || null; }
// store the ending: once per career; the first one stays, later calls return the same
export function decideEnding(career, id = null) {
  if (career.d.ending) return career.d.ending;
  const e = id ? ENDING_BY_ID[id] : endingFor(career);
  if (!e) return null;
  career.d.ending = e.id; career.d.endedAt = Date.now();
  metaEnding(e.id, career);
  career.emit('ending', { id: e.id });
  return e.id;
}
// how the ending is shown after the result dialog. The endings builder replaces the plain scene with registerEndingView(fn(ending, career) -> Promise)
let view = null;
export const registerEndingView = (fn) => { view = fn; };
export async function showEnding(id, career, playScene) {
  const e = ENDING_BY_ID[id]; if (!e) return;
  if (view) return view(e, career);
  await playScene?.([...(e.scene || []), ...(e.epilogue || [])], { title: e.name, chapter: 7 });
}
export function chainState(career, chain) {
  const done = chain.missions.filter((id) => career.isDone(id)).length;
  return { done, total: chain.missions.length, complete: done >= chain.missions.length, next: chain.missions.find((id) => !career.isDone(id)) || null };
}
export { ROUTES, ENDINGS, CHAINS };
