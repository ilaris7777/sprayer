// Writes and reads the unfinished walls away from the painting. One job at a time, in the order they came.
import { tx, get, under } from '../shared/idb.js';
import { zip, unzip, canZip, writeWall } from './laatat.js';

const ALL = ['walls', 'tiles', 'strokes'];
const OPS = {
  async save(m) {
    if (canZip) await Promise.all(m.tiles.map(async (t) => { if (t.b) { t.b = await zip(t.b); t.z = true; } }));
    // the page may have written something newer by itself when it was closing
    // or another tab may have cleared the wall away: then all of it is asked for again
    let old = false, gone = false;
    await tx(ALL, 'readwrite', (s) => { const r = s('walls').get(m.id); r.onsuccess = () => { old = r.result?.rev >= m.meta.rev; gone = m.stored && !r.result; if (!old && !gone) writeWall(s, m); }; });
    return { old, gone };
  },
  async load({ id }) {
    const meta = await get('walls', id); if (!meta) return null;
    const all = (name) => tx([name], 'readonly', (s) => { const out = [], rq = s(name).openCursor(under(id)); rq.onsuccess = () => { const c = rq.result; if (!c) return; out.push([c.key[1], c.value]); c.continue(); }; return out; });
    const [tiles, strokes] = [await all('tiles'), await all('strokes')];
    return { meta, strokes, tiles: await Promise.all(tiles.map(async ([k, t]) => ({ k, b: t.z ? await unzip(t.b) : t.b }))) };
  },
  remove: ({ id }) => tx(ALL, 'readwrite', (s) => { s('walls').delete(id); s('tiles').delete(under(id)); s('strokes').delete(under(id)); }),
};
let chain = Promise.resolve();
self.onmessage = ({ data: m }) => {
  chain = chain.then(async () => {
    try { const r = await OPS[m.op](m); self.postMessage({ no: m.no, r }, r?.tiles ? r.tiles.map((t) => t.b) : []); }
    catch (e) { self.postMessage({ no: m.no, err: { name: e?.name || 'Error', message: String(e?.message || e) } }); }
  });
};
