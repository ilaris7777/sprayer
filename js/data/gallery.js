// The player's own gallery (blackbook) in this browser's IndexedDB.
// Works offline, from a file and on GitHub Pages; nothing leaves the machine.
const DB = 'sprayer6500', STORE = 'works', VER = 1;
let dbP = null;

function open() {
  if (dbP) return dbP;
  dbP = new Promise((res, rej) => {
    let req;
    try { req = indexedDB.open(DB, VER); } catch (e) { rej(e); return; }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' }).createIndex('created', 'created');
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
  dbP.catch(() => { dbP = null; });
  return dbP;
}
function tx(mode, fn) {
  return open().then((db) => new Promise((res, rej) => {
    const t = db.transaction(STORE, mode), st = t.objectStore(STORE);
    let out;
    Promise.resolve(fn(st)).then((v) => { out = v; });
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('abort'));
  }));
}
const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export const gallery = {
  available: typeof indexedDB !== 'undefined',
  async add(work) { await tx('readwrite', (st) => reqP(st.put(work))); return work.id; },
  // list without the big PNG blobs
  async list() {
    const all = await tx('readonly', (st) => reqP(st.getAll()));
    return all.map(({ png, ...rest }) => rest).sort((a, b) => b.created - a.created);
  },
  async get(id) { return tx('readonly', (st) => reqP(st.get(id))); },
  async remove(id) { return tx('readwrite', (st) => reqP(st.delete(id))); },
  async rename(id, title) {
    const w = await this.get(id); if (!w) return;
    w.title = title; await this.add(w);
  },
};

export function newWorkId() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
