import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANK, VOICES, JUDGES, FACTS, PLACES, facts, tasteOf, adviceFor } from '../js/judging/bank.js';
import { verdict } from '../js/judging/jury.js';
import { BY_ID } from '../js/lessons/catalog.js';

const works = JSON.parse(readFileSync(new URL('./fixtures/raati-tyot.json', import.meta.url), 'utf8'));
const lines = []; // [text, cond, where]
const good = (l, at) => { for (const x of l || []) lines.push(Array.isArray(x) ? [x[0], x[1] || '', at] : [x, '', at]); };
const bad = (l, at) => { for (const x of l || []) lines.push([x[0], x[2] || '', at], [x[1], '', at]); };
for (const [k, p] of Object.entries(BANK)) { good(p.good, k); bad(p.bad, k); good(p.tip, `${k}.tip`); }
for (const [j, V] of Object.entries(VOICES)) {
  for (const l of Object.values(V.open)) good(l, j); for (const [k, l] of Object.entries(V.good)) good(l, `${j}.${k}`); for (const [k, l] of Object.entries(V.bad)) bad(l, `${j}.${k}`);
  for (const k of ['ok', 'high', 'agree', 'fixed', 'again', 'best', 'near']) good(V[k], `${j}.${k}`); for (const l of Object.values(V.taste)) good(l, `${j}.taste`); for (const [, t] of V.career) lines.push([t, '', `${j}.career`]);
}

test('raadin rivit: kokonaisia lauseita, ei viivoja eikä nuolia, ehdot tunnetaan', () => {
  for (const [t, cond, at] of lines) {
    assert.ok(!/[–—→←]| - /.test(t), `${at}: ${t}`); assert.match(t, /^[A-ZÅÄÖ{].*[.!?]$/, `${at}: ${t}`);
    for (const c of cond.split(' ').filter(Boolean)) assert.ok(FACTS.includes(c.replace('!', '')), `${at}: ehto ${c}`);
  }
  for (const [j, V] of Object.entries(VOICES)) for (const k of [...Object.keys(V.good), ...Object.keys(V.bad)]) assert.ok(BANK[k], `${j}: tuntematon osa ${k}`);
  for (const [k, p] of Object.entries(BANK)) if (p.bad.length) { assert.ok(p.tip?.length, `${k}: ei vinkkiä`); assert.ok((p.lesson || '').split(' ').some((id) => BY_ID[id]), `${k}: ei olemassa olevaa tuntia`); }
});

test('sama vika kuuluu vain yhdeltä tuomarilta, eikä valmista outlinea pyydetä', () => {
  for (const [id, M] of Object.entries(works)) for (let salt = 0; salt < 4; salt++) {
    const mem = { n: salt, best: {}, fault: {}, said: [] }, v = verdict(M, { salt, mem }); if (v.refused) continue;
    const said = v.judges.map((j) => j.comment), faults = Object.values(mem.now.fault);
    assert.equal(new Set(faults).size, faults.length, `${id}: ${faults}`); assert.equal(new Set(said).size, 5, id);
    assert.ok(said.every((t) => t.length > 20 && t.length < 260 && !/[{}]|undefined|NaN/.test(t)), `${id}: ${said.join(' | ')}`);
    if (facts(M).outlined) assert.ok(!said.some((t) => /Outline puuttuu|Outlinea ei ole|puuttuu ääriviiva|Vedä päälle outline/.test(t)), `${id}: ${said.join(' | ')}`);
    assert.deepEqual(v.judges.map((j) => j.score), verdict(M, { salt }).judges.map((j) => j.score), `${id}: muisti ei saa muuttaa pisteitä`);
  }
});

test('mieltymykset: tuomarit eri mieltä, keskiarvo pysyy', () => {
  for (const [id, M] of Object.entries(works)) for (const ctx of [{}, { last: M.img.sig }]) {
    const t = JUDGES.map((J) => tasteOf(J, M, ctx)); assert.ok(t.every((x) => Math.abs(x) <= 0.6), id); assert.ok(Math.abs(t.reduce((a, b) => a + b, 0) / 5) < 0.2, `${id}: ${t}`);
  }
});

test('Raati sanoo: kaksi eri vinkkiä, joilla on eri tunnit', () => {
  const has = (id) => !!BY_ID[id];
  for (const [id, M] of Object.entries(works)) { const v = verdict(M, {}); if (v.refused) continue; const a = adviceFor(v, M, {}, has); assert.ok(a.length >= 1 && a.length <= 2, id); assert.ok(a.every((x) => x.text && !/[{}]/.test(x.text) && (!x.lesson || BY_ID[x.lesson])), id); if (a.length > 1) assert.notEqual(a[0].k, a[1].k); }
  assert.deepEqual(adviceFor({ refused: true }, null), []);
});

test('tuntematon osa ja toiston paikka eivät riko sanoja', () => {
  PLACES.titleOf = () => 'Haaralan seinäpäivä';
  const M = structuredClone(works.throwup), v = verdict(M, { previous: [M.img.sig] });
  assert.ok(v.judges.every((j) => j.comment)); assert.ok(adviceFor({ ...v, parts: { ...v.parts, uusi: [{ k: 'jotain', s: 1, w: 9 }], muoto: [{ k: 'repeat', s: 1, w: 3, v2: 'c1-13' }] } }, M).some((a) => a.k === 'repeat'));
  PLACES.titleOf = () => '';
});
