// Builder D entry: wires the career systems into the hub (called once from features/ura.js).
import { initSystems, isBroke, APU, dx, startable } from './systems.js';
import { openStats } from './stats.js';
import { initPolish } from './polish.js';
import { joinCrew } from './types/kutsu.js';
import { signSponsor, obligation } from './types/sopimus.js';
import { taskOf } from './types/luonnos.js';
import { beltPicker } from './beltpick.js';

export function initCareerD(app, hub, actions) {
  const polish = initPolish(app, hub);
  initSystems(app, hub, actions, { openStats: (c, tab) => openStats(c, tab, { app }) });
  return { isBroke, startable, APU, dx, openStats: (c, tab) => openStats(c, tab, { app }), joinCrew, signSponsor, obligation, taskOf, beltPicker, ...polish };
}
