// Secrets the game never explains. Everything here is legal and local. A secret is data plus a check:
//   registerSecret({ id: 'raamiTag_1', name: 'Shown only after it is found', kind: 'spot'|'hahmo'|'maali'|'tarina'|'tuomaristo'|'aika'|'ng', tier: 1..3,
//     text: 'what the notebook says after it is found' (tokens like {tag}, and [nimi] for what memo returned),
//     line: 'the one line of the reveal, at most about 40 letters' (default: the name),
//     riddle: 'a faint line on an empty page of the notebook, only after a few finds. It never says what to do',
//     rumour: [npcId, 'a vague hint someone may drop, never an instruction'] (or a list of those), rumourWhen: cond ,
//     pic: 'seina' (a drawing in kuvat.js) | (p) => {} (your own pencil drawing on 300 x 180, see kyna.js) (default: by kind),
//     on: 'result' | 'pick' | 'rel' | ... (career event names, or 'app' for app events, or a list), check: (payload, career, app) => bool,
//     when: cond (cond.js; tested before check), reward: effects (effects.js) | (payload, career, app) => effects,
//     memo: (payload, career, app) => small data kept with the find (names for the text), soon: true (told between two strokes, not after the job),
//     meta: true (needs an earlier career; every find is remembered over all careers) })
// find(id, career, payload) marks it found, gives the reward and tells the player. The reveal is the only place where the game speaks about it.
// A mission can also give one: reward: { secret: 'id' }.
import { met } from '../career/cond.js';
import { applyEffects } from '../career/effects.js';
import { onCareer, getCareer } from '../career/state.js';
import { getMeta, metaSecret } from '../career/meta.js';
import { fill } from '../career/text.js';

export const SECRETS = [], SECRET_BY_ID = {};
export function registerSecret(s) { if (SECRET_BY_ID[s.id]) return Object.assign(SECRET_BY_ID[s.id], s); SECRETS.push(s); SECRET_BY_ID[s.id] = s; return s; }
export const foundIn = (career) => SECRETS.filter((s) => career?.d.secrets[s.id]);
export const foundEver = () => SECRETS.filter((s) => getMeta().secrets[s.id]);
// what the secrets keep for one career (d.sx): found = { id: { memo, got: [item texts] } }, the rest belongs to tarinat.js and rumours.js
export const keepOf = (career) => { const x = (career.d.sx ||= {}); x.found ||= {}; return x; };
export const memoOf = (career, id) => career?.d.sx?.found?.[id]?.memo;
export function textOf(s, career, key = 'text') { const memo = memoOf(career, s.id) || {}; return fill(s[key] || '', career).replace(/\[(\w+)\]/g, (all, k) => memo[k] ?? all); }

let app = null, tell = null, own = '';
const early = [];
export const beforeEvent = (fn) => { early.push(fn); }; // fn(event name or 'app', payload, career), run before the secrets see the event (detect.js keeps app.lastMeasure this way)
const prepare = (ev, payload, career) => { for (const fn of early) { try { fn(ev, payload, career); } catch (e) { console.error('secrets', ev, e); } } };
export const setSecretToast = (fn) => { tell = fn; }; // the secrets builder draws its own reveal: fn(secret, career, out)
export function find(id, career = getCareer(), payload) {
  const s = SECRET_BY_ID[id]; if (!s || !career || career.d.secrets[id]) return false;
  own = id; career.findSecret(id); own = '';
  return settle(s, career, payload);
}
function settle(s, career, payload) {
  metaSecret(s.id);
  const kept = (keepOf(career).found[s.id] = {}); let fx = null;
  try { const memo = s.memo?.(payload, career, app); if (memo) kept.memo = memo; } catch (e) { console.error('secret memo', s.id, e); }
  try { fx = typeof s.reward === 'function' ? s.reward(payload, career, app) : s.reward; } catch (e) { console.error('secret reward', s.id, e); }
  const out = applyEffects(career, fx, { source: s.name });
  if (out.items.length) kept.got = out.items.slice(0, 4);
  career.save();
  try { if (tell) tell(s, career, out, payload); else app?.toast?.(`Löysit jotain: ${s.name}`, 3600); } catch (e) { console.error(e); }
  return true;
}
function test(s, ev, payload, career) {
  if (s.on !== ev && !(Array.isArray(s.on) && s.on.includes(ev))) return;
  if (career.d.secrets[s.id] || !met(s.when, career)) return;
  try { if (!s.check || s.check(payload, career, app)) find(s.id, career, payload); } catch (e) { console.error('secret', s.id, e); }
}
onCareer((career) => career.on('*', (ev, payload) => {
  if (ev === 'save') return;
  if (ev === 'secret') { const s = SECRET_BY_ID[payload.id]; if (s && own !== s.id) settle(s, career, payload); return; } // given by a mission or an effect, not by find()
  prepare(ev, payload, career); for (const s of SECRETS) test(s, ev, payload, career);
}));
export function initSecrets(a) {
  app = a;
  app.on((w) => {
    if (!w || typeof w !== 'object') return;
    const c = getCareer(); prepare('app', w, c);
    if (c) for (const s of SECRETS) test(s, 'app', w, c);
  });
}
