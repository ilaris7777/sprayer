// The unfinished studio wall survives a reload, a crash and a closed tab: paint, masks, stickers and the stroke log go
// to IndexedDB a few seconds after the last stroke and when the tab hides. The wall is read in slices of a few
// milliseconds and packed and written by a worker. Only the player's own free wall is kept, never a mission, a lesson,
// a battle or a jam. The belt is not here: app.saveBelt() has always kept it.
import { hasIdb, openDb, tx, txNow } from '../shared/idb.js';
import { tileCount, look, copyTile, pasteTile, writeWall } from './laatat.js';
import { serialize, deserialize } from '../timelapse/record.js';
import { QUALITY, saveSettings } from '../shared/settings.js';

const AFTER = 2500;   // quiet time before a save
const LATEST = 20000; // a long session is saved at least this often, between the strokes' frames
const SLICE = 3;      // ms of reading at a time
export const KEEP = 4; // unfinished walls that stay
const ALL = ['walls', 'tiles', 'strokes'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createWallSave(app, view, actions) {
  let list = [];               // the saved walls, newest first
  let c = null;                // the wall being kept: { eng, id, rev, hash, log, created }
  let since = 0, last = 0;     // first and latest unsaved change, 0 = all saved
  let running = null, works = hasIdb(), trouble = false;
  const modeN = new WeakMap(); // eng → strokes when a mode last owned it
  const subs = new Set();

  // ---------- the worker ----------
  let wk = null, no = 0; const open = new Map();
  function ask(m, move = []) {
    if (!wk) {
      wk = new Worker(new URL('./seinaworker.js', import.meta.url), { type: 'module' });
      wk.onmessage = ({ data }) => { const p = open.get(data.no); open.delete(data.no); if (data.err) p?.rej(Object.assign(new Error(data.err.message), { name: data.err.name })); else p?.res(data.r); };
      wk.onerror = (e) => { e.preventDefault?.(); wk = null; for (const p of open.values()) p.rej(new Error('seinaworker')); open.clear(); };
    }
    return new Promise((res, rej) => { open.set(++no, { res, rej }); wk.postMessage({ ...m, no }, move); });
  }

  // ---------- whose wall is it ----------
  const mode = () => !!(app.lesson || app.battle || app.jam || app.career || app.demo || app.ura?.runner?.active);
  function mine() {
    if (!app.eng || mode()) return false;
    const n = app.slog.n, was = modeN.get(app.eng);
    return was != null ? n > was : n > 0 || app.masks.length > 0;
  }
  let mute = false; // the wall that just came back is announced, but nothing on it changed
  function note() {
    if (!app.eng || mute) return;
    if (mode()) { modeN.set(app.eng, app.slog.n); return; }
    if (c?.eng !== app.eng) { if (!mine()) return; own(app.eng, null); }
    last = performance.now(); since ||= last;
  }
  // one tab at a time keeps a wall: the lock goes when the tab closes
  let release = null;
  const lock = (id) => new Promise((res) => {
    if (!navigator.locks) return res(() => {});
    navigator.locks.request(`sprayer6500:seina:${id}`, { ifAvailable: true }, (l) => { if (!l) { res(null); return null; } return new Promise((free) => res(free)); }).catch(() => res(() => {}));
  });
  function own(eng, meta, free) {
    release?.(); release = free || null;
    const id = meta?.id || `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    c = { eng, id, rev: meta?.rev || 0, hash: new Uint32Array(tileCount(eng)), doubt: new Set(), log: [], stored: !!meta, created: meta?.created || Date.now(), thumb: meta?.thumb || null, resumed: !!meta, wall: app.settings.wall, seed: app.settings.wallSeed, label: app.wall?.label || '' };
    if (!meta) { const me = c; lock(id).then((f) => { if (c === me) release = f; else f?.(); }); }
    since = last = 0;
  }

  // ---------- saving ----------
  const packStroke = (s) => { const { q, ...m } = serialize({ strokes: [s] }).strokes[0]; return { m: JSON.stringify({ ...m, d0: s.d0, drips: s.drips, spit: s.spit }), q: Float32Array.from(q) }; };
  // everything but the paint, as it is right now
  function snapshot(me) {
    const { slog: g, eng } = app, strokes = [], log = [];
    for (let k = 0; k < g.n; k++) {
      const s = g.list[k], len = s.pts.length, d = s.drips ?? -1, was = me.log[k];
      if (was && was.s === s && was.len === len && was.d === d) { log.push(was); continue; }
      log.push({ s, len, d }); strokes.push({ k, v: packStroke(s) });
    }
    if (me.mn !== g.mstates.length) { me.mn = g.mstates.length; me.mjson = JSON.stringify(g.mstates); }
    const st = app.stats;
    return { log, m: { op: 'save', id: me.id, n: g.n, stored: me.stored, strokes, tiles: [], meta: {
      id: me.id, v: 1, rev: ++me.rev, created: me.created, saved: Date.now(), wall: me.wall, seed: me.seed, label: me.label, ppc: eng.ppc, W: eng.W, H: eng.H,
      masks: JSON.stringify(app.masks), hidden: [...app.hidden], locked: [...app.locked], stickers: app.stickers.slice(), mstates: me.mjson,
      stats: { ...st, colors: [...st.colors], caps: [...st.caps] }, now: eng.now, drips: eng.dripCount, dripXs: eng.dripXs.slice(), thumb: me.thumb,
    } } };
  }
  // hash: checksums of what the database holds after this save; doubt: tiles that were sent, but nobody has confirmed them
  function tile(me, k, hash, tiles) { const h = look(me.eng, k); hash[k] = h; if (h !== me.hash[k] || me.doubt.has(k)) { me.doubt.add(k); tiles.push({ k, b: h ? copyTile(me.eng, k) : null }); } }
  function saved(me, snap, hash) {
    if (snap.m.meta.rev !== me.rev) { since ||= performance.now(); return; } // a newer save is on its way
    me.hash = hash; me.log = snap.log; me.doubt.clear(); me.stored = works = true;
    const { stickers, mstates, dripXs, ...row } = snap.m.meta; list = [row, ...list.filter((w) => w.id !== me.id)]; tidy(); subs.forEach((f) => f());
  }
  function tidy() { for (const w of list.splice(KEEP)) ask({ op: 'remove', id: w.id }).catch(() => {}); }
  function failed(e) {
    works = false; console.warn('keskeneräinen seinä', e);
    if (!trouble) { trouble = true; app.toast('Selaimessa ei ole tilaa keskeneräiselle seinälle. Tallenna työ galleriaan tai PNG:nä, niin se säilyy.', 7000); }
  }
  const shrink = (me) => { // a small picture for the spot picker, encoded off the main thread
    const comp = app.viewer?.comp; if (!comp || app.eng !== me.eng) return Promise.resolve();
    const t = document.createElement('canvas'); t.width = 280; t.height = 140; const x = t.getContext('2d'); x.imageSmoothingQuality = 'medium'; x.drawImage(comp, 0, 0, 280, 140);
    return new Promise((r) => { t.toBlob((b) => { if (b) me.thumb = b; r(); }, 'image/jpeg', 0.8); });
  };
  async function pass(fast) {
    const me = c, t0 = since; if (!me || !since) return; since = 0;
    if (!fast) await shrink(me);
    if (app.eng !== me.eng) return;
    const snap = snapshot(me), hash = new Uint32Array(me.hash.length), tiles = snap.m.tiles, busy = () => app.press != null && performance.now() - t0 < LATEST;
    for (let k = 0; k < hash.length;) {
      if (!fast) while (busy() && app.eng === me.eng) await wait(120); // the hand moves: the wall can wait a moment
      const until = performance.now() + (fast ? 12 : SLICE);
      while (k < hash.length && performance.now() < until) tile(me, k++, hash, tiles);
      await wait(fast ? 0 : 12);
    }
    if (!hash.some(Boolean) && !app.masks.length && app.eng === me.eng && !app.slog.n) { // everything was undone: there is no wall to keep
      if (list.some((w) => w.id === me.id)) await remove(me.id); return;
    }
    try { const r = await ask(snap.m, tiles.filter((t) => t.b).map((t) => t.b)); if (r.gone) { me.hash.fill(0); me.log = []; me.stored = false; since ||= t0; } else if (r.old) since ||= performance.now(); else saved(me, snap, hash); }
    catch (e) { since ||= t0; last = performance.now() + 20000; failed(e); } // tried again later
  }
  const run = (fast) => (running ||= pass(fast).catch((e) => console.error('keskeneräinen seinä', e)).finally(() => { running = null; }));
  // before the wall changes: the last strokes go in too
  async function flush() { if (running) await running; if (c && c.eng === app.eng && since) await run(true); }
  // the page may be gone in a moment: everything at once on the open connection, packed another time
  function saveNow() {
    const me = c; if (!me || me.eng !== app.eng || (!since && !running) || mode()) return false;
    const snap = snapshot(me), hash = new Uint32Array(me.hash.length); for (let k = 0; k < hash.length; k++) tile(me, k, hash, snap.m.tiles);
    if (!hash.some(Boolean) && !app.masks.length) return false;
    return txNow(ALL, (s, t) => { writeWall(s, snap.m); t.addEventListener('complete', () => { since = 0; saved(me, snap, hash); }); });
  }
  setInterval(() => {
    if (!app.eng) return;
    const now = performance.now();
    if (c?.eng === app.eng && !mode() && (app.press != null || app.eng.drips.length || app.eng.channels?.length)) { if (mine()) { last = now; since ||= now; } }
    if (since && !running && c?.eng === app.eng && !mode() && (now - last > AFTER || now - since > LATEST)) run(false);
  }, 500);
  app.on((w) => { if (w === 'history' || w === 'masks' || (w && w.stroke) || mode()) note(); });
  const lw = app.loadWall.bind(app);
  app.loadWall = async (...a) => {
    try { await flush(); } catch { /* the new wall comes anyway */ }
    release?.(); release = null; c = null; since = last = 0; // that wall is put away, whoever takes it next gets the lock
    return lw(...a);
  };

  // ---------- coming back ----------
  const ready = !works ? Promise.resolve() : openDb().then(() => tx(['walls'], 'readonly', (s) => {
    const out = [], rq = s('walls').openCursor(); rq.onsuccess = () => { const k = rq.result; if (!k) return; const { stickers, mstates, dripXs, ...row } = k.value; if (row.v === 1) out.push(row); k.continue(); }; return out;
  })).then((all) => { list = all.sort((a, b) => b.saved - a.saved); }).catch((e) => { works = false; console.warn('keskeneräiset seinät', e); });
  const fits = (w) => app.eng && app.settings.wall === w.wall && app.settings.wallSeed === w.seed && app.eng.W === w.W && app.eng.H === w.H;

  // puts a saved wall on the clean wall that is up now
  async function fill(id, free) {
    const eng = app.eng, got = await ask({ op: 'load', id }); if (!got || app.eng !== eng || !fits(got.meta) || app.slog.n) return false;
    const { meta, tiles, strokes } = got;
    const back = deserialize({ strokes: strokes.map(([, v]) => ({ ...JSON.parse(v.m), q: v.q })) }).strokes;
    own(eng, meta, free);
    let until = performance.now() + 12;
    for (const t of tiles) { if (pasteTile(eng, t.k, t.b)) c.hash[t.k] = look(eng, t.k); if (performance.now() > until) { await wait(0); until = performance.now() + 12; } }
    app.slog.reset(); app.slog.list = back; app.slog.n = back.length; app.slog.mstates = JSON.parse(meta.mstates || '[]');
    c.log = back.map((s) => ({ s, len: s.pts.length, d: s.drips ?? -1 }));
    const st = meta.stats; app.stats = { ...st, colors: new Set(st.colors), caps: new Set(st.caps), started: Date.now() - Math.max(0, meta.saved - st.started) };
    eng.now = meta.now; eng.dripCount = meta.drips; eng.dripXs = meta.dripXs;
    app.masks = JSON.parse(meta.masks).filter((m) => !m.sid || app.stencils.has(m.sid)); app.hidden = new Set(meta.hidden); app.locked = new Set(meta.locked); app.stickers = meta.stickers;
    app.emit({ resumed: true }); app.rebuildMasks(); app.fullRedraw = true; app.emit('history');
    since = last = 0; mute = true; setTimeout(() => { mute = false; }, 0); return true;
  }
  // at start: the wall that was left unfinished is painted back before the player gets to it
  async function resume() {
    await ready; const w = list[0]; if (!w || !fits(w) || mode()) return false;
    const free = await lock(w.id); if (!free) return false; // open in another tab
    app.emit({ loading: true });
    try { if (await fill(w.id, free)) return true; free(); return false; } catch (e) { console.warn('keskeneräinen seinä', e); free(); return false; }
    finally { app.emit({ loading: false }); }
  }
  // from the spot picker
  async function goOn(id) {
    const w = list.find((x) => x.id === id); if (!w || mode()) return false;
    if (c?.id === id && c.eng === app.eng) return true;
    const free = await lock(id); if (!free) { app.toast('Tämä seinä on auki toisessa välilehdessä'); return false; }
    const keep = app.settings.quality, q = Object.keys(QUALITY).find((k) => QUALITY[k].ppc === w.ppc); // the wall keeps the resolution it was painted at
    try {
      await flush(); if (q) app.settings.quality = q;
      const ok = await actions.changeWall(w.wall, true, works, w.seed); app.settings.quality = keep; saveSettings(app.settings);
      if (ok && await fill(id, free)) return true;
    } catch (e) { console.warn('keskeneräinen seinä', e); } finally { app.settings.quality = keep; }
    free(); app.toast('Seinää ei saatu auki'); return false;
  }
  // the player throws an unfinished wall away
  async function remove(id) { list = list.filter((w) => w.id !== id); if (c?.id === id) { c = null; since = 0; release?.(); release = null; } await ask({ op: 'remove', id }); subs.forEach((f) => f()); }

  return {
    resume, goOn, remove, flush, saveNow, ready, onSave: (f) => subs.add(f),
    get list() { return list; }, get works() { return works; },
    get current() { return c && c.eng === app.eng ? c.id : null; },
    get resumed() { return !!(c && c.eng === app.eng && c.resumed); },
    get unsaved() { return !!since || !!running; },
    others() { return list.filter((w) => w.id !== this.current); },
  };
}
