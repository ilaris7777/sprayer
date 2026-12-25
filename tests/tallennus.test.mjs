// Saves that must not get lost: a full localStorage, a broken career, the safety copies and the career file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeIdb, fakeLocalStorage } from './idb-vale.mjs';

const idb = fakeIdb();
let ls = fakeLocalStorage(), n = 0;
const K = await import('../js/tallennus/kopiot.js');
const settle = () => new Promise((r) => setTimeout(r, 15));
// a new page load: a fresh storage.js on the same browser profile
async function reload() {
  await settle(); K.resetSession();
  const S = await import(`../js/shared/storage.js?lataus=${++n}`), heard = [];
  return { S, heard, hear: () => S.onTrouble((e) => heard.push(e)) };
}
const wipe = () => { ls = fakeLocalStorage(); for (const m of idb.stores.values()) m.clear(); idb.full = false; };
const career = (tag = 'KIVI', more = {}) => ({ v: 1, tag, created: 1, saved: 1, played: 0, money: 40, rep: 0, rank: 0, chapter: 1, inv: { cans: [], caps: {}, tools: {}, pots: [], nextId: 1 }, unlocked: { districts: [] }, missions: {}, ledger: [], stats: { done: 0 }, seen: {}, ...more });
const all = (...slots) => ({ active: 0, slots: [slots[0] ?? null, slots[1] ?? null, slots[2] ?? null] });
const KEY = 'sprayer6500:career';

test('an ordinary save goes to localStorage as before and old saves still load', async () => {
  wipe();
  ls.setItem('sprayer6500:vanha', '{"v":1,"data":{"a":1}}');
  const { S } = await reload();
  assert.deepEqual(S.load('vanha', 1, null), { a: 1 });
  assert.equal(S.load('puuttuu', 1, 'oletus'), 'oletus');
  assert.deepEqual(S.load('vanha', 2, null, { 1: (o) => ({ v: 2, data: { b: o.data.a } }) }), { b: 1 });
  assert.equal(S.save('uusi', 1, [1, 2]), true); assert.equal(ls.getItem('sprayer6500:uusi'), '{"v":1,"data":[1,2]}');
  assert.equal(S.load('vanha', 3, 'ei'), 'ei');
});

test('a full localStorage: caches go first, then the value moves to IndexedDB and the next start has it', async () => {
  wipe();
  let r = await reload(); r.hear();
  ls.setItem('sprayer6500:lthumb:3:x:', JSON.stringify({ v: 1, data: 'x'.repeat(3000) })); ls.limit = ls.used + 20;
  assert.equal(r.S.save('career', 1, all(career('KIVI', { money: 77 }))), true, 'the picture cache made room');
  assert.equal(ls.getItem('sprayer6500:lthumb:3:x:'), null); assert.deepEqual(r.heard, []); await settle(); assert.equal(idb.value('thumbs', 'lthumb:3:x:').length, 3000, 'the picture moved');

  ls.limit = ls.used + 5; // now nothing of our own is left to clear
  const big = all(career('KIVI', { money: 500, notes: Array(50).fill('muisto') }));
  assert.equal(r.S.save('career', 1, big), 'varalla');
  assert.deepEqual(r.S.load('career', 1, null), big, 'this session reads the newest value');
  await settle(); assert.deepEqual(r.heard, [{ kind: 'varalla', key: 'career' }]);
  assert.equal(JSON.parse(ls.getItem(KEY)).data.slots[0].money, 77, 'the older value is still there');

  r = await reload(); assert.equal(r.S.load('career', 1, null).slots[0].money, 500, 'the next start reads the safe place');
  assert.deepEqual(r.S.heldKeys(), ['career']);

  ls.limit = Infinity; r = await reload();
  assert.equal(r.S.load('career', 1, null).slots[0].money, 500); assert.deepEqual(r.S.heldKeys(), [], 'back in localStorage when there is room');
  assert.equal(JSON.parse(ls.getItem(KEY)).data.slots[0].money, 500); await settle(); assert.equal(idb.value('kv', 'ls:career'), undefined);
});

test('nothing works: save() says so', async () => {
  wipe(); const r = await reload(); r.hear(); ls.limit = ls.used; idb.full = true;
  assert.equal(r.S.save('career', 1, all(career())), 'varalla'); await settle();
  assert.deepEqual(r.heard, [{ kind: 'ei', key: 'career' }]);
  const had = globalThis.indexedDB; globalThis.indexedDB = undefined;
  assert.equal(r.S.save('muu', 1, 'x'), false); assert.deepEqual(r.heard.at(-1), { kind: 'ei', key: 'muu' });
  globalThis.indexedDB = had; idb.full = false;
});

test('a localStorage that was full before the first start', async () => {
  wipe(); ls.limit = 0; let r = await reload();
  assert.equal(r.S.save('career', 1, all(career('MURU'))), 'varalla'); await settle();
  r = await reload(); assert.equal(r.S.load('career', 1, null).slots[0].tag, 'MURU');
});

test('two earlier copies per slot, a broken file comes back from the newest whole copy', async () => {
  wipe(); let r = await reload();
  for (const money of [10, 20, 30, 40]) { r.S.save('career', 1, all(career('KIVI', { money }), null, career('MURU', { money: money * 2 }))); await K.flushCopies(); K.turnSoon(0); K.turnSoon(2); }
  assert.deepEqual((await K.copiesOf(0)).map((c) => c.d.money), [40, 30, 20]); assert.deepEqual((await K.copiesOf(2)).map((c) => c.d.money), [80, 60, 40]);
  assert.deepEqual(await K.copiesOf(1), []);

  ls.setItem(KEY, ls.getItem(KEY).slice(0, 200)); // cut off in the middle
  r = await reload(); r.hear();
  const d = r.S.load('career', 1, null); assert.equal(d.slots[0].money, 40); assert.equal(d.slots[2].tag, 'MURU'); assert.equal(d.slots[1], null);
  assert.equal(r.heard[0].kind, 'palautettu'); assert.deepEqual(r.heard[0].restored.map((x) => x.slot), [0, 2]);
  assert.ok(idb.value('kv', 'rikki:career').text.length === 200, 'the broken text is kept');
});

test('only the broken slot is replaced, and a broken copy is passed over', async () => {
  wipe(); let r = await reload();
  for (const money of [10, 20]) { r.S.save('career', 1, all(career('KIVI', { money }), career('MURU', { money }))); await K.flushCopies(); K.turnSoon(0); K.turnSoon(1); }
  idb.stores.get('kv').get('"ura:0:0"').v.json = '{"tag":"KI';
  const o = JSON.parse(ls.getItem(KEY)); o.data.slots[0].money = null; o.data.slots[1].money = 99; ls.setItem(KEY, JSON.stringify(o));
  r = await reload(); const d = r.S.load('career', 1, null);
  assert.equal(d.slots[0].money, 10, 'the earlier copy'); assert.equal(d.slots[1].money, 99, 'the whole slot stays as it was');
});

test('a broken save without copies: told, and left alone when it still opens', async () => {
  wipe(); ls.setItem(KEY, 'roskaa'); let r = await reload(); r.hear();
  assert.equal(r.S.load('career', 1, null), null); assert.deepEqual(r.heard, [{ kind: 'rikki' }]);
  wipe(); const odd = all(career('OUTO')); delete odd.slots[0].seen; ls.setItem(KEY, JSON.stringify({ v: 1, data: odd }));
  r = await reload(); assert.equal(r.S.load('career', 1, null).slots[0].tag, 'OUTO');
});

test('deleting a career removes its copies; a new career in the slot is never swapped for the old one', async () => {
  wipe(); let r = await reload();
  r.S.save('career', 1, all(career('KIVI'), career('MURU'))); await K.flushCopies();
  r.S.save('career', 1, all(null, career('MURU'))); await K.flushCopies();
  assert.deepEqual(await K.copiesOf(0), []); assert.equal((await K.copiesOf(1)).length, 1);
  r = await reload(); r.S.save('career', 1, all(career('UUSI', { created: 9 }), null)); await K.flushCopies();
  assert.deepEqual(await K.copiesOf(1), [], 'deleted as the first save of a session');
  ls.setItem(KEY, '{'); r = await reload(); assert.equal(r.S.load('career', 1, null).slots[0].tag, 'UUSI');
});

test('a broken state is never copied over a good one, and a page that closes writes at once', async () => {
  wipe(); const r = await reload(), bad = career('KIVI', { money: NaN });
  r.S.save('career', 1, all(career('KIVI', { money: 5 }))); await K.flushCopies(true); await settle();
  r.S.save('career', 1, all(bad)); await K.flushCopies();
  assert.deepEqual((await K.copiesOf(0)).map((c) => c.d.money), [5]);
});

// ---------- the career file ----------
globalThis.document ??= { createElement: () => ({ style: {}, getContext: () => null }), querySelector: () => null, querySelectorAll: () => [] };
const F = await import('../js/tallennus/uratiedosto.js'), ST = await import('../js/career/state.js');
const seal = (ura, over = {}) => JSON.stringify({ peli: 'Sprayer 6500', laji: 'ura', muoto: 1, versio: 1, tag: ura.tag, tarkiste: F.checksum(JSON.stringify(ura)), ura, ...over });

test('a career goes to a file and comes back the same', () => {
  wipe();
  const c = ST.newCareer(1, 'kivi'); c.addMoney(12.5, 'x'); c.addRep(400, 'x'); c.addCan('c126', 'gloss', 2); c.addNote('Halla: nähdään sillalla.'); c.d.dx = { wall: [{ id: 'a', thumb: 'data:image/jpeg;base64,AAAA' }] };
  const text = F.careerToText(c.d), r = F.readCareer(text);
  assert.ok(r.ok, r.why); assert.deepEqual(r.d, JSON.parse(JSON.stringify(c.d))); assert.notEqual(r.d, c.d);
  assert.ok(F.readCareer(JSON.stringify(JSON.parse(text), null, 2)).ok, 'line breaks do not matter');
  assert.match(F.careerFileName(c.d, new Date(2026, 0, 5)), /^sprayer6500-ura-kivi-2026-01-05\.json$/);
});

test('a wrong, broken or odd file is refused with a reason and never changes the prototypes', () => {
  const d = JSON.parse(JSON.stringify(ST.newCareer(0, 'KIVI').d)), text = F.careerToText(d);
  for (const t of ['', 'moi', '[]', '{"peli":"Muu"}', text.slice(0, -40), text.replace('"money":40', '"money":4000')]) { const r = F.readCareer(t); assert.equal(r.ok, false); assert.match(r.why, /\.$/); }
  assert.match(F.readCareer(seal(d, { versio: 2 })).why, /uudemmasta/); assert.match(F.readCareer(seal(d, { muoto: 9 })).why, /uudemmasta/);
  for (const bad of [{ money: null }, { money: 1e12 }, { rank: 40 }, { rank: 1.5 }, { chapter: 0 }, { inv: [] }, { inv: { ...d.inv, cans: [{ id: 'k1', colorId: 'g0', line: 'matte', ml: 'x' }] } }]) assert.equal(F.readCareer(seal({ ...d, ...bad })).ok, false, JSON.stringify(bad));
  assert.match(F.readCareer(seal({ ...d, inv: { ...d.inv, cans: [{ id: 'k1', colorId: 'constructor', line: 'matte', ml: 1 }] } })).why, /värejä/);
  const evil = seal(d).replace('"flags":{}', '"flags":{"__proto__":{"paha":1},"constructor":{"prototype":{"paha":1}}}'), o = JSON.parse(evil); o.tarkiste = F.checksum(JSON.stringify(o.ura));
  const r = F.readCareer(JSON.stringify(o)); assert.ok(r.ok, r.why); assert.equal({}.paha, undefined); assert.equal(r.d.flags.paha, undefined); assert.deepEqual(Object.keys(r.d.flags), []);
  const far = F.readCareer(seal({ ...d, dx: { wall: [{ thumb: 'https://example.com/x.png' }, { thumb: ' javascript:1' }, { thumb: '//example.com/x' }, { thumb: 'data:text/html,x' }] } }));
  assert.deepEqual(far.d.dx.wall.map((w) => w.thumb), ['', '', '', '']);
});

// ---------- saves made with older versions of the game (localStorage as those versions left it) ----------
const { readFileSync } = await import('node:fs');
const old = JSON.parse(readFileSync(new URL('./fixtures/vanhat-tallennukset.json', import.meta.url), 'utf8'));
for (const [name, store] of Object.entries(old)) test(`a save made with ${name} loads unchanged and nobody is told anything`, async () => {
  wipe(); for (const [k, v] of Object.entries(store)) ls.setItem(k, v);
  const r = await reload(); r.hear(); await settle();
  for (const [k, v] of Object.entries(store)) { assert.equal(ls.getItem(k), v, k); const o = JSON.parse(v); assert.deepEqual(r.S.load(k.slice('sprayer6500:'.length), o.v, null), o.data); }
  assert.deepEqual(r.heard, []); assert.equal(K.brokenCareer(store[KEY]), false);
  const all = JSON.parse(store[KEY]).data; assert.deepEqual(all.slots.map((d) => d?.tag), ['KIVI', undefined, 'MURU']);
  const c = ST.loadCareer(0); assert.equal(c.money, all.slots[0].money); assert.equal(c.d.inv.cans.length, all.slots[0].inv.cans.length); assert.deepEqual(Object.keys(c.d.missions), Object.keys(all.slots[0].missions));
  assert.equal(c.save(), true); assert.equal(ST.loadAll().slots[2].money, all.slots[2].money);
  const f = F.readCareer(F.careerToText(c.d)); assert.ok(f.ok, f.why); assert.deepEqual(f.d, JSON.parse(JSON.stringify(c.d)));
});

test('caches never win over a career, and a value left in the safe place is found even when its mark could not be written', async () => {
  wipe(); ls.setItem('muu-sivu', 'x'.repeat(500)); ls.limit = ls.used; let r = await reload();
  assert.equal(r.S.save('career', 1, all(career('KIVI', { money: 3 }))), 'varalla'); await settle();
  assert.equal(ls.getItem('sprayer6500:varalla'), null); ls.limit = Infinity; // something else on the site gave room before the next start
  r = await reload(); assert.equal(r.S.load('career', 1, null)?.slots[0].money, 3);
});

test('a first start does not wait for a database that has never been made; one that exists is always read', async () => {
  wipe(); ls.limit = 0; let r = await reload(); assert.equal(r.S.save('career', 1, all(career('KIVI', { money: 8 }))), 'varalla'); await settle(); ls.limit = Infinity;
  const open = indexedDB.open; let opened = 0; indexedDB.open = (...a) => { opened++; return open(...a); };
  indexedDB.databases = async () => [{ name: 'sprayer6500-turva' }]; r = await reload(); assert.equal(r.S.load('career', 1, null)?.slots[0].money, 8, 'no mark, but the database is there');
  wipe(); indexedDB.databases = async () => [{ name: 'muu' }]; opened = 0; r = await reload(); assert.equal(r.S.load('career', 1, null), null); assert.equal(opened, 0); assert.ok(ls.getItem('sprayer6500:varalla'), 'the next start knows there is nothing');
  wipe(); indexedDB.databases = async () => { throw new Error('ei kerro'); }; r = await reload(); assert.equal(r.S.save('x', 1, 1), true);
  delete indexedDB.databases; indexedDB.open = open;
});

// ---------- the unfinished wall as tiles ----------
const L = await import('../js/tallennus/laatat.js');
const engine = (W = 256, H = 200) => ({ W, H, rgba: new Uint8ClampedArray(W * H * 4), ov: new Uint8ClampedArray(W * H * 4), th: new Float32Array(W * H), fin: new Uint8Array(W * H) });
test('a tile tells when its paint changes, and goes through packing the same to the last bit', async () => {
  const a = engine(), b = engine(); assert.equal(L.tileCount(a), 4);
  for (let k = 0; k < 4; k++) assert.equal(L.look(a, k), 0, 'bare');
  const i = 140 * 256 + 200; a.rgba.set([10, 200, 30, 255], i * 4); a.th[i] = 0.123456; a.fin[i] = 3; a.ov[i * 4 + 3] = 9; // tile 3, shorter than the others
  const h = L.look(a, 3); assert.notEqual(h, 0); assert.deepEqual([0, 1, 2].map((k) => L.look(a, k)), [0, 0, 0]);
  a.fin[i] = 4; assert.notEqual(L.look(a, 3), h); a.fin[i] = 3; assert.equal(L.look(a, 3), h, 'back to the same paint');
  const raw = L.copyTile(a, 3), packed = await L.zip(raw); assert.equal(raw.byteLength, 128 * 72 * L.BPP); assert.ok(packed.byteLength < raw.byteLength / 50);
  assert.ok(L.pasteTile(b, 3, await L.unzip(packed))); assert.equal(L.look(b, 3), h); assert.deepEqual(b.th, a.th); assert.deepEqual(b.rgba, a.rgba); assert.deepEqual(b.ov, a.ov); assert.deepEqual(b.fin, a.fin);
  assert.equal(L.pasteTile(b, 3, new ArrayBuffer(8)), false, 'a cut tile is not painted');
});
test('one save of a wall: changed tiles in, bare ones out, undone strokes gone', async () => {
  wipe(); const { tx, get } = await import('../js/shared/idb.js'), all = ['walls', 'tiles', 'strokes'], buf = () => new ArrayBuffer(4);
  await tx(all, 'readwrite', (s) => L.writeWall(s, { id: 's1', n: 3, meta: { id: 's1', rev: 1 }, tiles: [{ k: 0, b: buf() }, { k: 5, b: buf(), z: true }], strokes: [0, 1, 2].map((k) => ({ k, v: `veto ${k}` })) }));
  await tx(all, 'readwrite', (s) => L.writeWall(s, { id: 's2', n: 1, meta: { id: 's2', rev: 1 }, tiles: [], strokes: [{ k: 0, v: 'muu' }] }));
  await tx(all, 'readwrite', (s) => L.writeWall(s, { id: 's1', n: 2, meta: { id: 's1', rev: 2 }, tiles: [{ k: 0, b: null }], strokes: [{ k: 1, v: 'uusi' }] }));
  assert.equal((await get('walls', 's1')).rev, 2); assert.equal(await get('tiles', ['s1', 0]), undefined); assert.equal((await get('tiles', ['s1', 5])).z, true);
  assert.deepEqual(await Promise.all([0, 1, 2].map((k) => get('strokes', ['s1', k]))), ['veto 0', 'uusi', undefined]); assert.equal(await get('strokes', ['s2', 0]), 'muu');
});

test('lesson pictures move out of localStorage, and stay there if the move fails', async () => {
  wipe(); const P = await import('../js/tallennus/pikkukuvat.js'), pic = 'data:image/jpeg;base64,AAAA', k = P.thumbKey(3, 'p1-x:KIVI');
  ls.setItem(`sprayer6500:${k}`, JSON.stringify({ v: 1, data: pic })); ls.setItem('sprayer6500:settings', '{"v":1,"data":{}}');
  assert.equal(await P.getThumb(k), pic, 'found before the move'); idb.full = true; await assert.rejects(P.moveThumbs()); assert.ok(ls.getItem(`sprayer6500:${k}`));
  idb.full = false; assert.equal(await P.moveThumbs(), 1); assert.equal(ls.getItem(`sprayer6500:${k}`), null); assert.equal(await P.getThumb(k), pic); assert.ok(ls.getItem('sprayer6500:settings'));
  await P.putThumb(P.thumbKey(3, 'uusi:'), pic); assert.equal(idb.value('thumbs', 'lthumb:3:uusi:'), pic); assert.equal(await P.moveThumbs(), 0);
});
