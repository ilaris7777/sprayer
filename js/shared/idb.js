// A small promise layer over IndexedDB for everything the game keeps besides the gallery:
// the unfinished studio wall, safety copies of saves and picture caches the game made itself.
// It is a database of its own, so the player's gallery (js/data/gallery.js) never needs an upgrade.
// Works in the page and in workers. Without IndexedDB hasIdb() is false and every call rejects.
const DB = 'sprayer6500-turva', VER = 1;
const NAMES = ['kv', 'walls', 'tiles', 'strokes', 'thumbs']; // all with keys given by the caller
let opening = null, live = null;

export function hasIdb() { try { return typeof indexedDB !== 'undefined' && !!indexedDB; } catch { return false; } }

// false = this browser has never had the database, so nothing can be in it (a very first start need not wait for it to
// be made). When the browser cannot tell, the answer is true.
export async function dbExists() { try { return (await indexedDB.databases()).some((d) => d.name === DB); } catch { return true; } }

export function openDb() {
  if (opening) return opening;
  const p = new Promise((res, rej) => {
    if (!hasIdb()) return rej(new Error('IndexedDB puuttuu'));
    const rq = indexedDB.open(DB, VER);
    rq.onupgradeneeded = () => { for (const n of NAMES) if (!rq.result.objectStoreNames.contains(n)) rq.result.createObjectStore(n); };
    rq.onsuccess = () => {
      const db = rq.result; live = db;
      const gone = () => { if (live === db) live = null; if (opening === p) opening = null; };
      db.onversionchange = () => { db.close(); gone(); };
      db.onclose = gone; // the browser cleared the site's data: open again on the next call
      res(db);
    };
    rq.onerror = () => rej(rq.error);
    rq.onblocked = () => rej(new Error('IndexedDB on varattu'));
  });
  opening = p; p.catch(() => { if (opening === p) opening = null; });
  return p;
}

// One transaction: fn(store) gets a function from a store name to its object store. What fn returns is the
// result (a request gives its value). Resolves when the data is really in the database, rejects if any part failed.
export async function tx(names, mode, fn) {
  for (let again = 0; ; again++) {
    const db = await openDb();
    let t;
    try { t = db.transaction(names, mode); } catch (e) {
      if (again || e?.name !== 'InvalidStateError') throw e;
      live = null; opening = null; continue; // the connection had closed under us
    }
    return new Promise((res, rej) => {
      let out;
      t.oncomplete = () => res(out && typeof out === 'object' && 'readyState' in out && 'result' in out ? out.result : out);
      t.onabort = () => rej(t.error || new Error('Tallennus keskeytyi'));
      t.onerror = () => {}; // onabort follows
      try { out = fn((n) => t.objectStore(n), t); } catch (e) { try { t.abort(); } catch { /* already over */ } rej(e); }
    });
  }
}

// The page is going away: write now, on the open connection, without waiting for anything. false = no connection.
export function txNow(names, fn) {
  if (!live) return false;
  try { const t = live.transaction(names, 'readwrite'); fn((n) => t.objectStore(n), t); t.commit?.(); return true; } catch { return false; }
}

export const get = (store, key) => tx([store], 'readonly', (s) => s(store).get(key));
export const put = (store, key, value) => tx([store], 'readwrite', (s) => { s(store).put(value, key); });
export const del = (store, key) => tx([store], 'readwrite', (s) => { s(store).delete(key); });
// every key [id, …] of a store whose keys are arrays
export const under = (id) => IDBKeyRange.bound([id], [id, []]);
