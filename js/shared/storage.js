// Versioned localStorage with migrations; never throws.
//
// Nothing is lost silently when localStorage is full or blocked: save() first clears the picture caches the game made
// itself, then keeps the value in memory and in IndexedDB. The next start reads such values back before anyone calls load().
//   save() → true          stored as usual
//            'varalla'     localStorage refused it, the value went to the safe place (still a success)
//            false         could not be stored at all
// Career saves also get safety copies (js/tallennus/kopiot.js); a broken career file is replaced with the newest whole copy.
// onTrouble(fn) hears about all this: { kind: 'varalla' | 'ei', key }, { kind: 'palautettu', restored }, { kind: 'rikki' }.
import { hasIdb, dbExists, tx, put, del } from './idb.js';
import { noteCareer, startsSession, brokenCareer, restoreCareer } from '../tallennus/kopiot.js';

const PREFIX = 'sprayer6500:', MARK = `${PREFIX}varalla`, CAREER = 'career', CACHES = `${PREFIX}lthumb:`;
const held = new Map(); // key → the newest text, while localStorage does not take it
const fresh = new Set(); // keys saved since this start: nothing older may replace them

const read = (key) => { try { return localStorage.getItem(PREFIX + key); } catch { return null; } };
const write = (key, text) => { try { localStorage.setItem(PREFIX + key, text); return true; } catch { return false; } };

export function load(key, version, fallback, migrate = {}) {
  try {
    const raw = held.get(key) ?? localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    let obj = JSON.parse(raw);
    while (obj && obj.v < version && migrate[obj.v]) obj = migrate[obj.v](obj);
    return obj && obj.v === version ? obj.data : fallback;
  } catch { return fallback; }
}
export function save(key, version, data) {
  let text; try { text = JSON.stringify({ v: version, data }); } catch { return false; }
  const before = key === CAREER && startsSession() ? held.get(key) ?? read(key) : null;
  fresh.add(key);
  let ok = write(key, text) || (dropCaches() && write(key, text));
  if (ok) { if (held.has(key)) release(key); } else ok = hold(key, text);
  if (key === CAREER) noteCareer(version, data, before);
  return ok;
}

// ---------- when localStorage is full ----------
const listeners = new Set(), early = [];
export function onTrouble(fn) { listeners.add(fn); for (const e of early.splice(0)) fn(e); return () => listeners.delete(fn); }
function tell(e) { if (!listeners.size) early.push(e); for (const fn of listeners) { try { fn(e); } catch (x) { console.error(x); } } }
export const heldKeys = () => [...held.keys()];

// lesson thumbnails of older versions: they move to the picture store at once (js/tallennus/pikkukuvat.js does it calmly)
function dropCaches() {
  try {
    const old = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(CACHES)) old.push(k); }
    const pics = old.map((k) => { try { return [k.slice(PREFIX.length), JSON.parse(localStorage.getItem(k)).data]; } catch { return null; } }).filter((p) => p && typeof p[1] === 'string');
    if (pics.length && hasIdb()) tx(['thumbs'], 'readwrite', (s) => { for (const [k, url] of pics) s('thumbs').put(url, k); }).catch(() => {}); // the game can draw them again if this fails
    for (const k of old) localStorage.removeItem(k);
    return old.length > 0;
  } catch { return false; }
}
// The mark names the keys whose newest value is in IndexedDB. It is written with room to spare while there is space,
// so it can still be changed when localStorage is full.
const readMark = () => { try { const m = JSON.parse(localStorage.getItem(MARK)); return Array.isArray(m) ? m : null; } catch { return null; } };
function writeMark(keys) {
  const text = JSON.stringify(keys);
  for (const t of [text.padEnd(240), text]) { try { localStorage.setItem(MARK, t); return true; } catch { /* try without the room */ } }
  return false;
}
function hold(key, text) {
  if (!hasIdb()) { tell({ kind: 'ei', key }); return false; }
  held.set(key, text); writeMark(heldKeys());
  put('kv', `ls:${key}`, { t: Date.now(), text }).then(() => tell({ kind: 'varalla', key }), (e) => { console.warn('varalla', key, e); tell({ kind: 'ei', key }); });
  return 'varalla';
}
function release(key) { held.delete(key); writeMark(heldKeys()); del('kv', `ls:${key}`).catch(() => {}); }

// ---------- start ----------
// names: the marked keys; null = there is no mark (first start, or it could not be written), so everything in the safe place counts
async function bringBack(names) {
  if (!names && !(await dbExists())) return void writeMark([]);
  const got = await tx(['kv'], 'readonly', (s) => {
    const out = new Map(), rq = s('kv').openCursor(IDBKeyRange.bound('ls:', 'ls:\uffff'));
    rq.onsuccess = () => { const c = rq.result; if (!c) return; out.set(String(c.key).slice(3), c.value?.text); c.continue(); };
    return out;
  });
  for (const [key, text] of got) {
    if (typeof text !== 'string' || (names && !names.includes(key)) || fresh.has(key)) continue;
    held.set(key, text);
    if (write(key, text)) release(key); // there is room again
  }
  if (!names) writeMark(heldKeys());
}
async function mendCareer() {
  const text = held.get(CAREER) ?? read(CAREER); if (!brokenCareer(text)) return;
  await put('kv', 'rikki:career', { t: Date.now(), text }).catch(() => {}); // the broken text is kept too, for a repair by hand
  const r = await restoreCareer(text); if (fresh.has(CAREER)) return; // the game went on without waiting: its own save counts
  if (!r) return tell({ kind: 'rikki' });
  const fixed = JSON.stringify({ v: r.v, data: r.data });
  if (write(CAREER, fixed)) { if (held.has(CAREER)) release(CAREER); } else hold(CAREER, fixed);
  tell({ kind: 'palautettu', restored: r.restored });
}
// Almost every start skips this. The others wait for IndexedDB, because the first load() comes right after.
if (typeof WorkerGlobalScope === 'undefined' && hasIdb()) { // workers have no localStorage and need none of this
  const mark = readMark(), jobs = [];
  if (!mark || mark.length) jobs.push(() => bringBack(mark));
  if (jobs.length || brokenCareer(read(CAREER))) jobs.push(mendCareer);
  if (jobs.length) {
    const run = (async () => { for (const j of jobs) { try { await j(); } catch (e) { console.warn('tallennus', e); } } })();
    await Promise.race([run, new Promise((r) => { setTimeout(r, 6000).unref?.(); })]);
  }
}
