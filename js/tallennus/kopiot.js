// Safety copies of the career in IndexedDB: for every slot the newest state and two earlier ones.
// shared/storage.js calls noteCareer() after each career save and restoreCareer() when the stored text is broken.
import { hasIdb, tx, txNow, get } from '../shared/idb.js';

const KEY = (slot, k) => `ura:${slot}:${k}`; // k: 0 = newest, 1 and 2 = earlier
const GAP = 4 * 60e3;  // the two earlier copies are at least this far apart, or from an earlier session
const WAIT = 1500;     // saves come in bursts: one write after them
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// Can the game open this career? Asks only for what every version since the first one has written.
export function validCareer(d) {
  return isObj(d) && typeof d.tag === 'string' && Number.isFinite(d.money) && Number.isFinite(d.rep) && Number.isFinite(d.rank)
    && isObj(d.inv) && Array.isArray(d.inv.cans) && d.inv.cans.every(isObj) && isObj(d.inv.caps) && isObj(d.inv.tools) && Array.isArray(d.inv.pots)
    && isObj(d.unlocked) && isObj(d.stats) && Array.isArray(d.ledger) && isObj(d.seen) && (d.missions == null || isObj(d.missions));
}

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
const whole = (o) => isObj(o) && Number.isFinite(o.v) && isObj(o.data) && Array.isArray(o.data.slots);
export function brokenCareer(text) {
  if (text == null) return false; // no career yet
  const o = parse(text);
  return !whole(o) || o.data.slots.some((d) => d != null && !validCareer(d));
}

// ---------- writing ----------
const S = { data: null, v: 1, had: null, json: [], turned: [], timer: null };
export function resetSession() { clearTimeout(S.timer); Object.assign(S, { data: null, had: null, json: [], turned: [], timer: null }); } // tests

// before: the text that was stored when this session made its first save. A slot that had a career and now has none
// was deleted by the player, so its copies go too.
export function noteCareer(v, data, before) {
  if (!hasIdb() || !Array.isArray(data?.slots)) return;
  if (!S.had) { const o = parse(before ?? 'null'); S.had = whole(o) ? o.data.slots.map(Boolean) : []; }
  S.data = data; S.v = v;
  if (!S.timer) { S.timer = setTimeout(flushCopies, WAIT); S.timer.unref?.(); }
}
export const startsSession = () => !S.had;
// make the copies of a slot turn on the next write (a career is about to be replaced)
export function turnSoon(slot) { S.turned[slot] = 0; }

// now = the page is going away: only the newest copy is written, the earlier ones turn next time
export function flushCopies(now = false) {
  clearTimeout(S.timer); S.timer = null;
  const data = S.data; S.data = null;
  if (!data) return Promise.resolve();
  const t = Date.now(), jobs = [];
  data.slots.forEach((d, slot) => {
    if (!d) { if (S.had[slot]) { S.had[slot] = false; S.json[slot] = null; jobs.push({ slot }); } return; }
    S.had[slot] = true;
    if (!validCareer(d)) return; // never write a broken state over a good copy
    const json = JSON.stringify(d); if (json === S.json[slot]) return;
    S.json[slot] = json;
    const turn = now !== true && t - (S.turned[slot] || 0) >= GAP; if (turn) S.turned[slot] = t;
    jobs.push({ slot, turn, copy: { t, v: S.v, json } });
  });
  if (!jobs.length) return Promise.resolve();
  const write = (s) => {
    const kv = s('kv');
    for (const { slot, copy, turn } of jobs) {
      if (!copy) { for (let k = 0; k < 3; k++) kv.delete(KEY(slot, k)); continue; }
      if (!turn) { kv.put(copy, KEY(slot, 0)); continue; }
      const a = kv.get(KEY(slot, 1)); a.onsuccess = () => { if (a.result) kv.put(a.result, KEY(slot, 2)); };
      const b = kv.get(KEY(slot, 0)); b.onsuccess = () => { if (b.result) kv.put(b.result, KEY(slot, 1)); kv.put(copy, KEY(slot, 0)); };
    }
  };
  if (now === true && txNow(['kv'], write)) return Promise.resolve();
  return tx(['kv'], 'readwrite', write).catch((e) => { S.json = []; console.warn('uran kopiot', e); });
}

// ---------- reading ----------
// the whole copies of a slot, newest first: [{ t, v, d }]
export async function copiesOf(slot) {
  const out = [];
  for (let k = 0; k < 3; k++) {
    const c = await get('kv', KEY(slot, k)).catch(() => null), d = c && parse(c.json);
    if (validCareer(d)) out.push({ t: c.t, v: c.v, d });
  }
  return out.sort((a, b) => b.t - a.t);
}
// Puts together what is left of a broken save: whole slots stay, broken ones come from their newest whole copy.
// → { v, data, restored: [{ slot, tag, t }] } or null when no copy helps.
export async function restoreCareer(text, slots = 3) {
  const o = parse(text), ok = whole(o), data = ok ? o.data : { active: 0, slots: [] }, found = [];
  for (let slot = 0; slot < slots; slot++) {
    const d = data.slots[slot] ?? null;
    if (ok && (d == null || validCareer(d))) continue; // an empty slot of a whole file is really empty
    const list = (await copiesOf(slot)).filter((c) => !ok || c.v === o.v);
    if (list.length) found.push({ slot, ...list[0] });
  }
  if (!found.length) return null;
  const v = ok ? o.v : Math.max(...found.map((c) => c.v));
  const restored = [];
  for (const c of found) if (c.v === v) { data.slots[c.slot] = c.d; restored.push({ slot: c.slot, tag: c.d.tag, t: c.t }); }
  for (let k = 0; k < slots; k++) data.slots[k] ??= null;
  if (!data.slots[data.active]) data.active = Math.max(0, data.slots.findIndex(Boolean));
  if (!ok) data.active = restored.reduce((a, r) => (r.t > a.t ? r : a)).slot; // the one played last
  return { v, data, restored };
}
