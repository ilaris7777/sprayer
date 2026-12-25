// Secrets the game never explains. Everything here is legal and local. A secret is data plus a check:
//   registerSecret({ id: 'raamiTag_1', name: 'Shown only after it is found', kind: 'spot'|'hahmo'|'maali'|'tarina'|'tuomaristo'|'aika'|'ng', tier: 1..3,
//     text: 'what the notebook says after it is found', rumour: [npcId, 'a vague hint someone may drop, never an instruction'] ,
//     on: 'result' | 'pick' | 'rel' | ... (career event names, or 'app' for app events), check: (payload, career, app) => bool,
//     when: cond (cond.js; tested before check), reward: effects (effects.js), meta: true (remembered over all careers) })
// find(id, career, app) marks it found, gives the reward and tells the player. The toast is the only place where the game speaks about it.
import { met } from '../career/cond.js';
import { applyEffects } from '../career/effects.js';
import { onCareer, getCareer } from '../career/state.js';
import { getMeta, metaSecret } from '../career/meta.js';

export const SECRETS = [], SECRET_BY_ID = {};
export function registerSecret(s) { if (SECRET_BY_ID[s.id]) return Object.assign(SECRET_BY_ID[s.id], s); SECRETS.push(s); SECRET_BY_ID[s.id] = s; return s; }
export const foundIn = (career) => SECRETS.filter((s) => career?.d.secrets[s.id]);
export const foundEver = () => SECRETS.filter((s) => getMeta().secrets[s.id]);
let app = null, tell = null;
const early = [];
export const beforeEvent = (fn) => { early.push(fn); }; // fn(event name or 'app', payload, career), run before the secrets see the event (detect.js keeps app.lastMeasure this way)
const prepare = (ev, payload, career) => { for (const fn of early) { try { fn(ev, payload, career); } catch (e) { console.error('secrets', ev, e); } } };
export const setSecretToast = (fn) => { tell = fn; }; // the secrets builder draws its own reveal: fn(secret, career, out)
export function find(id, career = getCareer(), payload) {
  const s = SECRET_BY_ID[id]; if (!s || !career || career.d.secrets[id]) return false;
  career.findSecret(id); metaSecret(id);
  const out = applyEffects(career, s.reward, { source: s.name });
  career.save();
  try { if (tell) tell(s, career, out, payload); else app?.toast(`Löysit jotain: ${s.name}`, 3600); } catch (e) { console.error(e); }
  return true;
}
function test(s, ev, payload, career) {
  if (s.on !== ev && !(Array.isArray(s.on) && s.on.includes(ev))) return;
  if (career.d.secrets[s.id] || !met(s.when, career)) return;
  try { if (!s.check || s.check(payload, career, app)) find(s.id, career, payload); } catch (e) { console.error('secret', s.id, e); }
}
onCareer((career) => career.on('*', (ev, payload) => { if (ev === 'secret' || ev === 'save') return; prepare(ev, payload, career); for (const s of SECRETS) test(s, ev, payload, career); }));
export function initSecrets(a) {
  app = a;
  app.on((w) => {
    if (!w || typeof w !== 'object') return;
    const c = getCareer(); prepare('app', w, c);
    if (c) for (const s of SECRETS) test(s, 'app', w, c);
  });
}
