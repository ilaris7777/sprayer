// What the game remembers over all careers and save slots: endings seen, kings crowned, secrets found.
// localStorage 'careerMeta' v1. Deleting a career slot never touches this.
//   { endings: { id: { n, t } }, kings: [{ tag, route, ending, t }], secrets: { id: t }, flags: { k: v }, runs: number of careers started }
import { load, save } from '../shared/storage.js';
const KEY = 'careerMeta', V = 1;
const empty = () => ({ endings: {}, kings: [], secrets: {}, flags: {}, runs: 0 });
let meta = null;
export function getMeta() { if (!meta) meta = { ...empty(), ...(load(KEY, V, null) || {}) }; return meta; }
export function saveMeta() { return save(KEY, V, getMeta()); }
export function metaFlag(k, v = true) { getMeta().flags[k] = v; saveMeta(); return v; }
export function metaEnding(id, career) {
  const m = getMeta(), e = (m.endings[id] ||= { n: 0, t: Date.now() }); e.n++;
  m.kings.push({ tag: career?.tag || '', route: career?.d.route || null, ending: id, t: Date.now() }); if (m.kings.length > 30) m.kings.shift();
  saveMeta(); return e;
}
export function metaSecret(id) { const m = getMeta(); if (m.secrets[id]) return false; m.secrets[id] = Date.now(); saveMeta(); return true; }
export function metaRun() { getMeta().runs++; saveMeta(); }
export const lastKing = () => getMeta().kings.at(-1)?.tag || '';
export function resetMetaForTests() { meta = empty(); saveMeta(); return meta; }
