// Hidden places and hidden people. See docs/ura2-sopimus.md. The finds and their missions (prefix ss-) live in
//   paikat-seudut.js   places: the basement, the lighthouse, the far end of the tunnel, the small arch, the missing number, the roof
// and the small tools they share in paikat-apu.js. Nothing in the game tells how any of these is found.
// init runs once when the career hub exists: init(app, hub, actions).
import { onCareer } from '../career/state.js';
import { askedNow } from './paikat-seudut.js';
import { knock } from './paikat-apu.js';

export function init(app, hub) {
  const map = hub?.map;
  knock(map, 'majakka', 3, 'ss-majakka', (c) => map.night() && c.d.chapter >= 3);
  onCareer((career) => career.on('pick', (p) => setTimeout(() => askedNow(career, p), 0)));
}
