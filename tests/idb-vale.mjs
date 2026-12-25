// A tiny in-memory IndexedDB for the Node tests: only what js/shared/idb.js and js/tallennus/kopiot.js use.
// Requests answer on microtasks, a transaction completes when no request is open, abort puts everything back.
const cmp = (a, b) => {
  const A = Array.isArray(a), B = Array.isArray(b);
  if (A !== B) return A ? 1 : -1; // arrays sort after strings and numbers
  if (A) { for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = cmp(a[i], b[i]); if (c) return c; } return a.length - b.length; }
  if (typeof a !== typeof b) return typeof a === 'number' ? -1 : 1;
  return a < b ? -1 : a > b ? 1 : 0;
};
const id = (k) => JSON.stringify(k);
export function fakeIdb() {
  const stores = new Map(); // name → Map(id → { k, v })
  const ctl = { stores, full: false, broken: false, writes: 0, value: (store, key) => stores.get(store)?.get(id(key))?.v };
  class Store {
    constructor(t, name) { this.t = t; this.m = stores.get(name); this.name = name; }
    put(v, k) { return this.t.ask(() => { if (ctl.full) throw Object.assign(new Error('täynnä'), { name: 'QuotaExceededError' }); ctl.writes++; this.t.keep(this.name); this.m.set(id(k), { k, v: structuredClone(v) }); return k; }); }
    get(k) { return this.t.ask(() => { const e = this.m.get(id(k)); return e && structuredClone(e.v); }); }
    delete(k) { return this.t.ask(() => { this.t.keep(this.name); if (k?.range) { for (const [i, e] of [...this.m]) if (k.has(e.k)) this.m.delete(i); } else this.m.delete(id(k)); }); }
    openCursor(range) {
      const list = [...this.m.values()].filter((e) => !range || range.has(e.k)).sort((a, b) => cmp(a.k, b.k)); let i = 0;
      const rq = this.t.ask(() => at());
      const at = () => (i < list.length ? { key: list[i].k, value: structuredClone(list[i].v), continue: () => { i++; this.t.ask(() => at(), rq); } } : null);
      return rq;
    }
  }
  class Tx {
    constructor(names, mode) { this.names = names; this.mode = mode; this.open = 0; this.done = false; this.old = new Map(); this.error = null; queueMicrotask(() => this.settle()); }
    objectStore(n) { return new Store(this, n); }
    keep(n) { if (!this.old.has(n)) this.old.set(n, new Map(stores.get(n))); }
    ask(fn, again) {
      const rq = again || { readyState: 'pending', result: undefined, onsuccess: null, onerror: null };
      if (this.done) throw Object.assign(new Error('ohi'), { name: 'TransactionInactiveError' });
      this.open++;
      queueMicrotask(() => {
        if (this.done) return;
        try { rq.result = fn(); rq.readyState = 'done'; } catch (e) { this.error = e; this.abort(); return; }
        rq.onsuccess?.({ target: rq }); this.open--; queueMicrotask(() => this.settle());
      });
      return rq;
    }
    settle() { if (!this.done && this.open === 0) { this.done = true; this.oncomplete?.(); } }
    commit() {}
    abort() { if (this.done) return; this.done = true; for (const [n, m] of this.old) stores.set(n, m); this.onabort?.(); }
  }
  const db = {
    objectStoreNames: { contains: (n) => stores.has(n) },
    createObjectStore: (n) => stores.set(n, new Map()),
    transaction: (names, mode) => new Tx([].concat(names), mode), close() {},
  };
  globalThis.IDBKeyRange = { bound: (a, b) => ({ range: true, has: (k) => cmp(k, a) >= 0 && cmp(k, b) <= 0 }) };
  globalThis.indexedDB = {
    open() {
      const rq = { result: db, error: null };
      queueMicrotask(() => {
        if (ctl.broken) { rq.error = new Error('ei aukea'); return rq.onerror?.(); }
        if (!stores.size) rq.onupgradeneeded?.(); rq.onsuccess?.();
      });
      return rq;
    },
  };
  return ctl;
}
// localStorage with a size limit in characters, like the browsers' five million
export function fakeLocalStorage(limit = Infinity) {
  const m = new Map(), ls = {
    m, limit, blocked: false,
    get used() { let n = 0; for (const [k, v] of m) n += k.length + v.length; return n; },
    getItem(k) { if (ls.blocked) throw new Error('estetty'); return m.get(k) ?? null; },
    setItem(k, v) {
      if (ls.blocked) throw new Error('estetty');
      v = String(v); const old = m.has(k) ? k.length + m.get(k).length : 0;
      if (ls.used - old + k.length + v.length > ls.limit) throw Object.assign(new Error('täynnä'), { name: 'QuotaExceededError' });
      m.set(k, v);
    },
    removeItem(k) { m.delete(k); }, key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; },
  };
  globalThis.localStorage = ls;
  return ls;
}
