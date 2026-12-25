// AI writer calibration without a browser: plans, paints and judges the fictional writers in Node.
//   node aical.mjs                    every writer x style at the free-play skill, next to the stored expected score
//   node aical.mjs vorna,utu 3        some writers, n seeds
//   node aical.mjs --write            measure again and rewrite js/rivals/expect.js. Do this after a change in the
//                                     jury, the paint engine, the lesson models or the plans.
//   node aical.mjs --career [ids]     every rival of the career's battles, jams and tournaments on the mission's own wall,
//                                     three seeds: the median must lie in the chapter's band, no seed over 1.2 below it
//   options: --jobs n (threads, 3)  --ppc n (6 = the game's normal quality)  --seeds n
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import './nodecanvas.mjs';

const { SURFACE_BY_ID, bakeWall } = await import('../js/surfaces/index.js');
const { PaintEngine } = await import('../js/paint/engine.js');
const { paintNow } = await import('../js/lessons/painter.js');
const { StrokeLog } = await import('../js/judging/strokelog.js');
const { WRITERS, WRITER_BY_ID, writerAt, targetFor, CHAPTER_BARS } = await import('../js/rivals/writers.js');
const { planFor, expectAt } = await import('../js/rivals/plan.js');
const { judgeHalf } = await import('../js/compete/battle.js');
const { STYLE_POOL } = await import('../js/compete/daily.js');

// ---------- one rival on one wall ----------
const walls = new Map();
function wallOf(id, seed, w, ppc) {
  const k = `${id}:${seed}:${w}`; let b = walls.get(k);
  if (!b) { if (walls.size > 1) walls.delete(walls.keys().next().value); walls.set(k, (b = bakeWall(SURFACE_BY_ID[id] || SURFACE_BY_ID.buff, w * ppc, 200 * ppc, ppc, seed))); }
  return b;
}
// j: { id, style?, ch?, target?, limitS, wall?, wallSeed?, seed, half?, wallW?, word?, plain?, skill? }
export function paintJob(j, ppc = 6) {
  let w = WRITER_BY_ID[j.id] || WRITERS[0];
  if (j.ch) w = writerAt(w, j.ch);
  if (j.style) w = { ...w, styles: [j.style] };
  if (j.plain) w = { ...w, sign: null, pal: null, shift: 0, tag: j.word || 'SANA' };
  if (j.skill != null) w = { ...w, skill: j.skill };
  const half = j.half || { x: 0, y: 0, w: 200, h: 200 }, wall = wallOf(j.wall || 'buff', j.wallSeed ?? 7, j.wallW || 200, ppc);
  const plan = planFor(w, { half, limitS: j.limitS || 600, seed: j.seed, target: j.target, word: j.word, wall: wall.params });
  const eng = new PaintEngine(wall, { seed: 9 + (j.seed % 97) }), log = new StrokeLog();
  paintNow(eng, plan.strokes, plan.cans, { settle: 600, log, wobble: plan.wobble, seed: j.seed });
  const v = judgeHalf(eng, half, log.active, 0, 29);
  return { score: v.refused ? 0 : v.total, style: plan.styleId, skill: plan.skill, est: Math.round(plan.estS), q: v.q, crit: v.criteria?.map((c) => c.score), drips: eng.dripXs.length };
}

if (!isMainThread) {
  parentPort.on('message', (j) => { let r; try { r = paintJob(j, workerData.ppc); } catch (e) { r = { error: e.stack, score: 0 }; } parentPort.postMessage(r); });
  parentPort.postMessage({ ready: true });
}

function pool(jobs, n, ppc) {
  return new Promise((done) => {
    const out = new Array(jobs.length); let next = 0, left = jobs.length; if (!left) return done(out);
    for (let k = 0; k < Math.min(n, jobs.length); k++) {
      const wk = new Worker(new URL(import.meta.url), { workerData: { ppc } }); let cur = -1;
      wk.on('message', (r) => {
        if (!r.ready) { out[cur] = r; if (r.error) console.error(jobs[cur], r.error); if (--left === 0) return wk.terminate().then(() => done(out)); }
        if (next < jobs.length) { cur = next++; wk.postMessage(jobs[cur]); } else wk.terminate();
      });
    }
  });
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

// every rival the career has: battles, jams, tournament rounds, day and style battles
async function careerJobs() {
  const { MISSIONS } = await import('../js/career/data/index.js');
  const out = [];
  for (const m of MISSIONS) {
    const p = m.params || {}, ch = m.chapter || 0, base = { ch, wall: p.wall, wallSeed: p.seed, limitS: (p.limitMin || 10) * 60 };
    if (!ch) continue;
    const add = (id, o = {}) => { const w = WRITER_BY_ID[id]; if (w) out.push({ m: m.id, type: m.type, id, ...base, target: targetFor(writerAt(w, ch), ch, p, o.edge), ...o }); };
    if (m.type === 'battle' && p.rival) add(p.rival, { half: { x: 200, y: 0, w: 200, h: 200 }, wallW: 400 });
    if (m.type === 'jam') (p.writers || []).forEach((id, i) => add(id, { half: { x: 160 * i, y: 0, w: 160, h: 200 }, wallW: 160 * ((p.writers || []).length + 1), word: p.theme || undefined }));
    if (m.type === 'turnaus') [0, 1, 2].forEach((r) => p.field?.[r ? p.field.length - r : 0] && add(p.field[r ? p.field.length - r : 0], { edge: ROUND_EDGE[r], style: p.styles?.[r], wall: p.walls?.[r], limitS: (p.limitsMin?.[r] || 6 - r) * 60, half: { x: 200, y: 0, w: 200, h: 200 }, wallW: 400 }));
    if (/^(paiva|tyyli)$/.test(m.type) && p.rival) add(p.rival, { style: p.style, half: { x: 200, y: 0, w: 200, h: 200 }, wallW: 400 });
  }
  return out;
}
const ROUND_EDGE = [0.3, 0.55, 0.8];

async function main() {
  const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : +A[i + 1]; }, flag = (k) => A.includes(k);
  const free = A.filter((a, i) => !a.startsWith('--') && !(A[i - 1] || '').startsWith('--j') && !/^--(ppc|seeds)$/.test(A[i - 1] || '') && !/^https?:/.test(a));
  const ids = free[0]?.split(','), seeds = opt('--seeds', +free[1] || 3), n = opt('--jobs', 3), ppc = opt('--ppc', 6), t0 = Date.now();
  let bad = 0;
  if (flag('--career')) {
    const jobs = (await careerJobs()).filter((j) => !ids || ids.includes(j.id) || ids.includes(j.m));
    const res = await pool(jobs.flatMap((j) => Array.from({ length: seeds }, (_, k) => ({ ...j, seed: 3000 + k * 131 }))), n, ppc);
    for (const [i, j] of jobs.entries()) {
      const r = res.slice(i * seeds, (i + 1) * seeds), sc = r.map((x) => x.score), md = med(sc), [lo, hi] = CHAPTER_BARS[j.ch], a = lo + 0.3, b = hi + 0.9;
      const miss = [md < a - 0.05 || md > b + 0.05 ? 'MEDIAN' : '', Math.min(...sc) < md - 1.2 ? 'SEED' : ''].filter(Boolean).join(' '); if (miss) bad++;
      console.log(`ch${j.ch} ${j.m.padEnd(10)} ${j.id.padEnd(7)} target ${j.target.toFixed(2)} band ${f1(a)}–${f1(b)} median ${f1(md)} [${sc.map(f1).join(' ')}] ${[...new Set(r.map((x) => `${x.style}@${x.skill}`))].join(' ')} ${j.wall || 'buff'} drips ${r.map((x) => x.drips).join('/')} ${miss}`);
    }
    console.log(`${bad ? `FAIL ${bad} of ${jobs.length}` : `ok, ${jobs.length} rivals`} · ${Math.round((Date.now() - t0) / 1000)} s`);
  } else {
    const list = WRITERS.filter((w) => !ids || ids.includes(w.id)), write = flag('--write');
    const combos = list.flatMap((w) => [...new Set([...w.styles, ...(write ? (w.learns || []).map(([, s]) => s) : [])])].map((style) => ({ id: w.id, style })));
    const styles = write ? [...new Set([...WRITERS.flatMap((w) => [...w.styles, ...(w.learns || []).map(([, s]) => s)]), ...STYLE_POOL])] : [];
    const KN = [0.3, 0.6, 0.9], jobs = [
      ...styles.flatMap((style) => KN.flatMap((skill) => Array.from({ length: seeds }, (_, k) => ({ id: 'nappi', plain: true, style, skill, seed: 500 + k * 61 })))),
      ...combos.flatMap((c) => Array.from({ length: seeds }, (_, k) => ({ ...c, seed: 1000 + k * 77 })))];
    const res = await pool(jobs, n, ppc), r2 = (v) => Math.round(v * 100) / 100;
    const curve = {}, exp = {}; let at = 0;
    for (const s of styles) { const c = KN.map(() => { const r = res.slice(at, at += seeds); return { m: mean(r.map((x) => x.score)), e: mean(r.map((x) => x.est)), all: r.map((x) => x.score) }; }); curve[s] = [...c.map((x) => r2(x.m)), Math.round(c[2].e)]; console.log(`curve ${s.padEnd(17)} ${c.map((x) => f1(x.m)).join(' ')}  (${c.map((x) => x.all.map(f1).join(' ')).join(' | ')})  ${curve[s][3]} s`); }
    for (const c of combos) {
      const r = res.slice(at, at += seeds), sc = r.map((x) => x.score), w = WRITER_BY_ID[c.id], old = expectAt(w, c.style);
      (exp[c.id] ||= {})[c.style] = r2(mean(sc));
      const low = Math.min(...sc) < med(sc) - 1.2; if (low) bad++;
      console.log(`${c.id.padEnd(7)} ${c.style.padEnd(17)} ${f1(mean(sc))}  [${sc.map(f1).join(' ')}]${old != null ? ` stored ${f1(old)}` : ''} drips ${r.map((x) => x.drips).join('/')} est ${r[0].est} s q ${Object.values(r[0].q || {}).map((x) => x.toFixed(2)).join('/')}${low ? ' SEED' : ''}`);
    }
    if (write) {
      const file = new URL('../js/rivals/expect.js', import.meta.url), row = (o) => Object.entries(o).map(([k, v]) => `  ${/^\w+$/.test(k) ? k : `'${k}'`}: ${JSON.stringify(v).replace(/"([\w-]+)":/g, "'$1': ").replace(/,/g, ', ').replace(/^\{/, '{ ').replace(/\}$/, ' }')},`).join('\n');
      if (ids) { const M = await import(file); for (const [k, v] of Object.entries(M.EXP)) exp[k] ||= v; }
      fs.writeFileSync(file, `// Measured with tools/aical.mjs --write. Do not edit by hand.\n// EXP: expected jury score of each writer's styles at the free-play skill.\n// CURVE: [score at hand 0.3, 0.6, 0.9, seconds of painting] of a style without a signature move.\nexport const EXP = {\n${row(Object.fromEntries(WRITERS.filter((w) => exp[w.id]).map((w) => [w.id, exp[w.id]])))}\n};\nexport const CURVE = {\n${row(curve)}\n};\n`);
      console.log('wrote js/rivals/expect.js');
    }
    console.log(`${jobs.length} plans, ${Math.round((Date.now() - t0) / 1000)} s${bad ? `, ${bad} with a seed over 1.2 below the median` : ''}`);
  }
  if (bad) process.exitCode = 1;
}
if (isMainThread && process.argv[1]?.endsWith('aical.mjs')) await main();
