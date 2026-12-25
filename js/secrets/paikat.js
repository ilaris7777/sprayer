// Hidden places and hidden people. See docs/ura2-sopimus.md. The finds and their missions (prefix ss-) live in
//   paikat-seudut.js    places: the basement, the lighthouse, the far end of the tunnel, the small arch, the missing number, the roof
//   paikat-ihmiset.js   people: Old Fox, the night guard, the one who rolls the walls white, a cat, Halla's sketchbook, a packet of coffee
//   paikat-tiet.js      what only one route, one crew or a later career can show
// and the small tools they share in paikat-apu.js. Nothing in the game tells how any of these is found.
// init runs once when the career hub exists: init(app, hub, actions).
import { onCareer } from '../career/state.js';
import { beforeEvent } from './registry.js';
import { night } from './detect.js';
import { wallOf } from './tarinat.js';
import { askedNow } from './paikat-seudut.js';
import './paikat-ihmiset.js';
import { newPlace } from './paikat-tiet.js';
import { knock, bump } from './paikat-apu.js';
import { HIDDEN_SURFACES } from '../surfaces/index.js';
import { getMeta } from '../career/meta.js';

export function count(career, out) { // the small counters behind some of the finds, before the secrets see the result
  if (out.m.id === 'c1-06' && out.ok && career.d.chapter >= 3) bump(career, 'siivous'); // still sweeping when nobody has to
  if (out.m.id === 'c3-11' && out.ok && career.d.crew) bump(career, 'kanto');           // still carrying with a crew of one's own
  if (night(22, 5) && wallOf(out)) bump(career, 'yo');
}
// The hidden walls in the wall list of the studio: the name shows in the bar while a job runs there, and the wall can be
// picked in free play only after somebody has found the place (ss-<wall id>) in any career.
export function hiddenWalls() {
  const ws = globalThis.document?.querySelector?.('#wallSel'); if (!ws?.append) return;
  const group = document.createElement('optgroup'); group.label = 'Löydetyt';
  const opts = HIDDEN_SURFACES.map((w) => { const o = document.createElement('option'); o.value = w.id; o.textContent = w.name; group.append(o); return o; });
  const show = () => { for (const o of opts) o.hidden = o.disabled = !getMeta().secrets[`ss-${o.value}`]; group.hidden = opts.every((o) => o.hidden); };
  ws.append(group); show(); return show;
}
export function init(app, hub) {
  const walls = hiddenWalls();
  const map = hub?.map;
  beforeEvent((ev, out, career) => { if (ev === 'result' && career) count(career, out); });
  knock(map, 'majakka', 3, 'ss-majakka', () => map.night());
  knock(map, 'kahvi', 3, 'ss-kahvi');
  knock(map, 'kompassi', 4, 'ss-kartta');
  newPlace(map);
  onCareer((career) => career.on('secret', () => setTimeout(() => walls?.(), 0))); // after the find is in the memory of all careers
  onCareer((career) => career.on('pick', (p) => setTimeout(() => askedNow(career, p), 0)));
}
