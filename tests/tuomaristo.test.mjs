import test from 'node:test';
import assert from 'node:assert/strict';
const mem = {}; globalThis.localStorage ??= { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
const { letterMetrics, letterEvidence, sideBand } = await import('../js/judging/letters.js');
const { lettersFor, packSig, openSig, rememberWork, previousWorks, missionContext, juryContext } = await import('../js/judging/context.js');
const { templateFit } = await import('../js/judging/jury.js');

// a 200 × 100 cm picture (half centimetre cells) from rectangles [x, y, w, h, colour 1…] in cm
const COL = [{ r: 240, g: 200, b: 20 }, { r: 20, g: 20, b: 20 }, { r: 40, g: 80, b: 200 }];
function picture(list) {
  const gw = 400, gh = 200, n = gw * gh, G = { gw, gh, cm: 0.5, rgb: new Uint8Array(n * 3) }, P = new Uint8Array(n);
  for (const [x, y, w, h, c] of list) for (let j = y * 2; j < (y + h) * 2; j++) for (let i = x * 2; i < (x + w) * 2; i++) { const k = j * gw + i; P[k] = c ? 1 : 0; const q = COL[(c || 1) - 1]; G.rgb.set([q.r, q.g, q.b], k * 3); }
  const used = COL.slice(0, Math.max(...list.map((r) => r[4] || 0)));
  return { G, P, groups: used };
}
const see = (list, strokes = []) => { const { G, P, groups } = picture(list); return letterMetrics(G, P, groups, strokes); };
const E = (x, c = 1) => [[x, 20, 8, 60, c], [x, 20, 30, 9, c], [x, 45, 24, 9, c], [x, 71, 30, 9, c]], H = (x, c = 1) => [[x, 20, 9, 60, c], [x + 24, 20, 9, 60, c], [x, 45, 30, 9, c]];

test('kirjaimet: palikkakirjaimet kelpaavat, laatikko ja raidat eivät', () => {
  assert.ok(letterEvidence(see([...H(20), ...E(70), ...E(110)]), 'HEE', false) >= 0.99);
  assert.ok(letterEvidence(see([[20, 20, 150, 60, 1]]), 'SPRAY', false) < 0.2);
  assert.ok(letterEvidence(see([[20, 20, 150, 60, 2], [24, 24, 142, 52, 1]]), 'SPRAY', false) < 0.2, 'kehystetty laatikko');
  assert.ok(letterEvidence(see([[20, 20, 40, 60, 1], [70, 20, 40, 60, 1], [120, 20, 40, 60, 1]]), 'SPRAY', false) < 0.2, 'kolme laatikkoa');
});
test('kirjaimet: kirjaimet täytetyn taustan päällä löytyvät väristä', () => {
  assert.ok(letterEvidence(see([[5, 5, 190, 90, 1], ...H(20, 2), ...E(70, 2), ...E(120, 2)]), 'HEE', false) >= 0.99);
});
test('kirjaimet: kaksikirjaiminen sana tarvitsee vähemmän, sekamelska ei kelpaa', () => {
  const two = see(E(70)); assert.ok(letterEvidence(two, 'E', false) >= letterEvidence(two, 'SPRAY', false));
  assert.equal(letterEvidence({ marks: 20, dips: 9, span: 0.9, conv: 0.3, tall: 0.2, one: 0.1 }, 'SPRAY', true), 0);
  assert.equal(letterEvidence({ marks: 6, dips: 0, span: 0.9, conv: 0.3, tall: 0.9, one: 0.1 }, 'SPRAY', true), 1);
});
test('3D: kylki yhdellä puolella erottuu joka puolen reunasta', () => {
  const lab = (list) => { const w = 200, h = 100, L = new Uint8Array(w * h); for (const [x, y, a, b, c] of list) for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) L[j * w + i] = c; return { w, h, L }; };
  assert.ok(sideBand(lab([[34, 34, 60, 40, 2], [30, 28, 60, 40, 1]]), COL.slice(0, 2)).v > 0.4);
  assert.ok(sideBand(lab([[26, 24, 68, 48, 2], [30, 28, 60, 40, 1]]), COL.slice(0, 2)).v < 0.2);
});
test('tehtävä pyytää kirjaimia vain, kun aihe puhuu niistä', () => {
  const m = (theme, params = {}, type = 'jury') => ({ id: 'x', type, params: { theme, ...params } });
  assert.deepEqual(lettersFor(m('Maalaa tagisi isosti ja selkeästi.'), 'NOKI'), { word: 'NOKI' });
  assert.deepEqual(lettersFor(m('Sana KOTI sinun tyylilläsi. Ei tagia, ei kruunua.'), 'NOKIA'), { word: 'KOTI' });
  assert.equal(lettersFor(m('Kissa, jolla on kypärä. Jos kissa ei taivu, kirjoita MIU.'), 'NOKI'), null);
  assert.equal(lettersFor(m('Maalaa tagisi', { abstract: true }), 'NOKI'), null);
  assert.equal(lettersFor(m('Maalaa tagisi', { letters: false }), 'NOKI'), null);
  assert.deepEqual(lettersFor(m('Kissa seinään', { letters: true }), 'NOKI'), { word: 'NOKI' });
  assert.equal(lettersFor(m('Nopea kahden värin pala ovelle.'), 'NOKI'), null);
  assert.deepEqual(lettersFor(m('', {}, 'battle'), 'NOKI'), { word: 'NOKI' });
});
test('uran muisti: 30 viimeistä työtä, sama tehtävä ei ole toisto', () => {
  const c = { d: { tag: 'NOKI', flags: { a: 1 }, rank: 2 } }, sig = Array.from({ length: 256 }, (_, i) => i % 16);
  assert.deepEqual(openSig(packSig(sig)), sig);
  for (let i = 0; i < 35; i++) rememberWork(c, `m${i}`, sig);
  assert.equal(c.d.sigs.length, 30); assert.equal(previousWorks(c, 'm34').length, 29);
  const x = missionContext(c, { id: 'm1', type: 'jury', district: 'haarala', params: { minScore: 5, theme: 'Oma tagi' } });
  assert.equal(x.bar, 5); assert.equal(x.letters.word, 'NOKI'); assert.equal(x.career.rank, 2); assert.equal(x.previous.length, 30);
  assert.deepEqual(juryContext({}), {}); assert.deepEqual(juryContext(null), {});
});
test('tyylibattlen pohja: kuinka suuri osa kirjaimista sai maalia', () => {
  const gw = 400, gh = 200, P = new Uint8Array(gw * gh); for (let y = 40; y < 120; y++) for (let x = 40; x < 140; x++) P[y * gw + x] = 1;
  const t = { m: new Uint8Array(200 * 80).fill(1), w: 200, h: 80, x: 20, y: 20, ppc: 2 };
  assert.ok(Math.abs(templateFit({ img: { paint: { P, gw, gh, cm: 0.5 } } }, t).cover - 0.5) < 0.02);
});
