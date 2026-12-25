// Career systems that attach to the hub. Each module exports init(app, hub, actions) and is started once from features/ura.js.
import * as m0 from './taidot.js';
import * as m1 from './talous.js';
import * as m2 from './clock.js';
import * as m3 from './rivalmem.js';
import * as m4 from './collections.js';
import * as m5 from './streak.js';
import * as m6 from './ranks.js';
import * as m7 from './people.js';
import * as m8 from './endings.js';
import * as m9 from '../secrets/detect.js';
import * as m10 from '../secrets/rumours.js';
import * as m11 from '../secrets/book.js';
import * as m12 from '../secrets/paikat.js';
import * as m13 from '../secrets/maalit.js';

const PLUGINS = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13];
export function initPlugins(app, hub, actions) { for (const p of PLUGINS) { try { p.init?.(app, hub, actions); } catch (e) { console.error('career plugin', e); } } }
