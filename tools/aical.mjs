// AI writer calibration without a browser: plans, paints and judges the fictional writers in Node.
//   node aical.mjs                    every writer x style at the free-play skill, next to the stored expected score
//   node aical.mjs vorna,utu 3        some writers, n seeds
//   node aical.mjs [ids] --write      measure again (with ids or the word all: only the writers, the curves stay) and rewrite js/rivals/expect.js. Do this after a change in the
//                                     jury, the paint engine, the lesson models or the plans.
//   node aical.mjs --career [ids]     every rival of the career's battles, jams and tournaments on the mission's own wall,
//                                     three seeds: the median must lie in the chapter's band, no seed over 1.2 below it
//   node aical.mjs --curve s-fade     how the score follows the hand in a style
//   node aical.mjs --career --recipes [ids]  find three tested plans for every fixed battle and jam slot (js/rivals/recipes.js); goes on where
//                                     it was left. With --check --ppc 6 the plans on file are measured again in the game's own quality and the ones that moved replaced. To search again, empty RECIPES first.
//   node aical.mjs --career --rematch      the same for the rematches (uu-*): every rival, chapter and wall they can come on
//   options: --png dir (a picture of every work)  --jobs n (threads, 3)  --ppc n (4; 6 = the game's normal quality, twice as slow and within 0.2)  --seeds n
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { toRgb } from './nodepaint.mjs';

const { SURFACE_BY_ID, bakeWall } = await import('../js/surfaces/index.js');
const { PaintEngine } = await import('../js/paint/engine.js');
const { StrokePlayer } = await import('../js/lessons/painter.js');
const { StrokeLog } = await import('../js/judging/strokelog.js');
const { WRITERS, WRITER_BY_ID, writerAt, targetFor, CHAPTER_BARS } = await import('../js/rivals/writers.js');
const { planFor, expectAt, KNOTS } = await import('../js/rivals/plan.js');
const { jamEdges, ROUND_EDGE, cupField, cupStyles, wallAim } = await import('../js/rivals/career.js');
const { WALL, RECIPES } = await import('../js/rivals/recipes.js');
const { stylesNear, handFor, styleGap } = await import('../js/rivals/plan.js');
const { jamSlots } = await import('../js/compete/jam.js');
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
// a small PNG for the eye (--png dir)
const CRC = Int32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1; return n; });
const crc = (b) => { let c = -1; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
export function png(eng, h) {
  const rgb = toRgb(eng), x0 = Math.round(h.x * eng.ppc), w = Math.min(eng.W - x0, Math.round(h.w * eng.ppc)), st = eng.ppc > 3 ? 2 : 1, W = Math.floor(w / st), H = Math.floor(eng.H / st), raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) rgb.copy(raw, y * (W * 3 + 1) + 1 + x * 3, (y * st * eng.W + x0 + x * st) * 3, (y * st * eng.W + x0 + x * st) * 3 + 3);
  const part = (t, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(W); hd.writeUInt32BE(H, 4); hd.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', hd), part('IDAT', zlib.deflateSync(raw)), part('IEND', Buffer.alloc(0))]);
}
// the same clock as a battle (js/compete/battle.js tick): a writer in a hurry takes several steps on one tick and the paint dries less between them
function paintLive(eng, plan, log, seed) {
  const P = new StrokePlayer(eng, plan.strokes, plan.cans, { seed, log, wobble: plan.wobble }), dt = 1 / 240; let acc = 0, guard = 0;
  while (!P.done && guard++ < 4e6) { acc += dt * plan.rate; while (acc >= dt && !P.done) { P.step(dt); acc -= dt; } eng.now += dt; eng.stepDrips(dt); }
  for (let k = 0; k < 600; k++) { eng.now += dt; eng.stepDrips(dt); }
}
export function paintJob(j, ppc = 6, dir = null) {
  let w = WRITER_BY_ID[j.id] || WRITERS[0];
  if (j.ch) w = writerAt(w, j.ch);
  if (j.style) w = { ...w, styles: [j.style] };
  if (j.plain) w = { ...w, sign: null, pal: null, shift: 0, tag: j.word || 'SANA' };
  if (j.skill != null) w = { ...w, skill: j.skill };
  const half = j.half || { x: 0, y: 0, w: 200, h: 200 }, wall = wallOf(j.wall || 'buff', j.wallSeed ?? 7, j.wallW || 200, ppc);
  const plan = planFor(w, { half, limitS: j.limitS || 600, seed: j.seed, target: j.target, word: j.word, wall: wall.params, recipe: j.recipe });
  const eng = new PaintEngine(wall, { seed: 99 }), log = new StrokeLog();
  paintLive(eng, plan, log, j.recipe ? j.recipe[2] : j.seed);
  // the rival is held to the round's style and the jam's word just as the player is (themeCheck in js/compete/battle.js)
  const brief = j.type === 'turnaus' ? { style: plan.styleId } : j.type === 'jam' && j.word ? { word: j.word } : null;
  const v = judgeHalf(eng, half, log.active, 0, 29, { ...(plan.letters ? { letters: plan.letters } : {}), ...(brief ? { brief } : {}) });
  if (dir) fs.writeFileSync(`${dir}/${[j.m, j.id, plan.styleId, j.skill, j.seed].filter((x) => x != null).join('_')}.png`, png(eng, half));
  return { score: v.refused ? 0 : v.total, style: plan.styleId, skill: plan.skill, est: Math.round(plan.estS), q: v.q, crit: v.criteria?.map((c) => c.score), top: v.caps || null, lett: v.tech?.letters?.v, comments: v.advice?.map?.((a) => a.k || a), drips: eng.dripXs.length };
}

if (!isMainThread) {
  parentPort.on('message', (j) => { let r; try { r = paintJob(j, workerData.ppc, workerData.dir); } catch (e) { r = { error: e.stack, score: 0 }; } parentPort.postMessage(r); });
  parentPort.postMessage({ ready: true });
}

// workers that take one job at a time and hand back a promise, for the search
function crew(n, ppc) {
  const idle = [], wait = [], all = [];
  const next = () => { while (idle.length && wait.length) { const wk = idle.pop(), [job, done] = wait.shift(); wk.done = done; wk.postMessage(job); } };
  for (let k = 0; k < n; k++) { const wk = new Worker(new URL(import.meta.url), { workerData: { ppc, dir: null } }); all.push(wk); wk.on('message', (r) => { if (!r.ready) { if (r.error) console.error(r.error); wk.done(r); } idle.push(wk); next(); }); }
  return { run: (job) => new Promise((done) => { wait.push([job, done]); next(); }), end: () => Promise.all(all.map((w) => w.terminate())) };
}
const PNG = process.argv.includes('--png') ? process.argv[process.argv.indexOf('--png') + 1] : null;
function pool(jobs, n, ppc) {
  return new Promise((done) => {
    const out = new Array(jobs.length); let next = 0, left = jobs.length; if (!left) return done(out);
    for (let k = 0; k < Math.min(n, jobs.length); k++) {
      const wk = new Worker(new URL(import.meta.url), { workerData: { ppc, dir: PNG } }); let cur = -1;
      wk.on('message', (r) => {
        if (!r.ready) { out[cur] = r; if (r.error) console.error(jobs[cur], r.error); if (left % 100 === 0) console.error(`${left} left`); if (--left === 0) return wk.terminate().then(() => done(out)); }
        if (next < jobs.length) { cur = next++; wk.postMessage(jobs[cur]); } else wk.terminate();
      });
    }
  });
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

const slotOf = (p, i) => { const g = jamSlots(p.writers.length, p.slot); return g.slots.filter((_, k) => k !== g.me)[i]; };
// every rival the career has: battles, jams, tournament rounds, day and style battles
async function careerJobs() {
  const mem = {}; globalThis.localStorage ??= { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } }; globalThis.location ??= { search: '', href: '' };
  await import('../js/career/data/index.js'); const { MISSIONS } = await import('../js/career/missions.js');
  const out = [], again = process.argv.includes('--rematch'), list = again ? [] : MISSIONS;
  if (again) { // a rematch follows the player's chapter and is painted on one of the rival's own walls (js/career/rivalmem.js)
    const { RIVALS } = await import('../js/career/kaupunki/kilpailijat.js'), { SPOT_BY_ID } = await import('../js/career/world.js');
    for (const [id, r] of Object.entries(RIVALS)) for (const wall of new Set(r.spots.map((x) => SPOT_BY_ID[x]?.wall).filter(Boolean))) for (let c = r.ch; c <= 7; c++) list.push({ id: `uu-${id}/${c}/${wall}`, type: 'battle', chapter: c, params: { rival: id, limitMin: r.min, wall } });
  }
  for (const m of list) {
    const p = m.params || {}, ch = m.chapter || 0, base = { ch, wall: p.wall, wallSeed: p.seed, limitS: (p.limitMin || 10) * 60 };
    if (!ch) continue;
    const add = (id, o = {}) => { const w = WRITER_BY_ID[id]; if (w) out.push({ m: m.id, type: m.type, id, ...base, target: targetFor(writerAt(w, ch), ch, p, o.edge), ...o }); };
    if (m.type === 'battle' && p.rival) add(p.rival, { half: { x: 200, y: 0, w: 200, h: 200 }, wallW: 400 });
    if (m.type === 'jam') (p.writers || []).forEach((id, i) => add(id, { edge: jamEdges({ ch }, p.writers.map((x) => WRITER_BY_ID[x]))[id], half: slotOf(p, i), wallW: 160 * ((p.writers || []).length + 1), word: p.theme || undefined }));
    if (m.type === 'turnaus') { // three draws of the bracket's styles; the bracket fixes who can meet the player when: field[0], then 1 or 2, then 3 to 6
      const match = { ch, params: p, m }, field = cupField(match), walls = (p.walls || []).slice(0, 3), draws = [1, 2, 3].map((q) => { let R = q * 7919; const r = () => (R = (R * 16807) % 2147483647) / 2147483647; return cupStyles(match, field, walls, STYLE_POOL.map((id) => [r(), id]).sort((x, y) => x[0] - y[0]).map((x) => x[1])); });
      field.forEach((id, i) => { const r = i > 2 ? 2 : i ? 1 : 0; add(id, { round: r + 1, edge: ROUND_EDGE[r], draws: draws.map((d) => d[r]), wall: walls[r], limitS: ((p.limitsMin || p.limits)?.[r] || 6 - r) * 60, half: { x: 200, y: 0, w: 200, h: 200 }, wallW: 400 }); });
    }
    if (/^(paiva|tyyli)$/.test(m.type) && p.rival) add(p.rival, { style: p.style, word: p.word === 'tag' ? 'KIVI' : p.word, half: { x: 200, y: 0, w: 200, h: 200 }, wallW: 400 });
  }
  return out;
}

function writeRecipes(wall, out) {
  const at = new URL('../js/rivals/recipes.js', import.meta.url), head = fs.readFileSync(at, 'utf8').split('\n').slice(0, 4).join('\n');
  fs.writeFileSync(at, `${head}\nexport const WALL = ${JSON.stringify(wall)};\nexport const RECIPES = {\n${Object.entries(out).map(([m, o]) => `  '${m}': ${JSON.stringify(o)},`).join('\n')}\n};\n`);
}
// Tested plans for the career's fixed jobs: try a style and a hand, paint it on the job's wall, correct by what came out, keep three that land near the target.
async function findRecipes(jobs, n, ppc, all) {
  const C = crew(n, ppc), out = Object.fromEntries(Object.entries(RECIPES).map(([m, o]) => [m, { ...o }])), off = {}, t0 = Date.now(); let left = jobs.length, tries = 0;
  const save = () => {
    const wall = { ...WALL }; for (const [k, l] of Object.entries(off)) if (l.length >= 8 && k !== 'buff') wall[k] = Math.round(mean(l) * 100) / 100;
    writeRecipes(all ? wall : WALL, out); // a few rivals say little about a wall: only a full search changes WALL
  };
  // with --check: the plans on file are painted again first (at this --ppc), and those that moved out are dropped
  if (process.argv.includes('--check')) await Promise.all(jobs.map(async (j) => {
    const [lo, hi] = CHAPTER_BARS[j.ch], keep = [];
    for (const r of out[j.m]?.[j.id] || []) { const s = (await C.run({ ...j, style: undefined, recipe: r, seed: 0 })).score; if (s >= Math.max(lo + 0.2, j.target - 0.6) && s <= Math.min(hi + 0.9, j.target + 0.5)) keep.push([r[0], r[1], r[2], s]); }
    (out[j.m] ||= {})[j.id] = keep;
  }));
  await Promise.all(jobs.map(async (j) => {
    if (out[j.m]?.[j.id]?.length >= 3) { left--; return; }
    const w0 = writerAt(WRITER_BY_ID[j.id], j.ch), w = j.style ? { ...w0, styles: [j.style] } : w0, [lo, hi] = CHAPTER_BARS[j.ch], bias = {}, all = [], good = [...(out[j.m]?.[j.id] || [])], from = good.length || process.argv.includes('--check') ? 40 : 0;
    const min = Math.max(lo + 0.3, j.target - 0.45), max = Math.min(hi + 0.9, j.target + 0.45);
    for (let k = 0; k < 10 && good.length < 3; k++) {
      const seed = 3000 + (k + from) * 131, b = (id) => bias[id] ?? WALL[j.wall] ?? 0; let R = seed; const rnd = () => (R = (R * 16807) % 2147483647) / 2147483647;
      // styles by how near they come on this wall; one that has been good already gives way to another a little
      const style = w.styles.map((id) => { const e = expectAt(w, id, handFor(w, id, j.target - b(id))); return e == null || !stylesNear({ ...w, styles: [id] }, 5).length ? null : { id, g: Math.abs(e + b(id) - j.target) + good.filter((x) => x[0] === id).length * 0.25 + all.filter((x) => x[0] === id && Math.abs(x[3] - j.target) > 0.45).length * 0.12 + rnd() * 0.15 }; }).filter(Boolean).sort((p, q) => p.g - q.g)[0].id;
      const hand = Math.round((handFor(w, style, j.target - b(style)) + (rnd() - 0.5) * 0.04) * 100) / 100, r = await C.run({ ...j, style: undefined, recipe: [style, hand, seed], seed }); tries++;
      const e = expectAt(w, style, hand) ?? r.score; bias[style] = bias[style] == null ? 0.7 * (r.score - e) + 0.3 * b(style) : 0.5 * bias[style] + 0.5 * (r.score - e); (off[j.wall || 'buff'] ||= []).push(r.score - e);
      const rec = [style, hand, seed, r.score]; all.push(rec); if (r.score >= min - 0.001 && r.score <= max + 0.001) good.push(rec);
    }
    // not three near ones: the closest that are not above the band and not over a point off fill in
    for (const x of all.filter((x) => !good.includes(x) && x[3] <= max + 0.15 && x[3] >= Math.max(lo + 0.15, j.target - 0.7)).sort((p, q) => Math.abs(p[3] - j.target) - Math.abs(q[3] - j.target))) if (good.length < 3) good.push(x);
    (out[j.m] ||= {})[j.id] = good; left--; if (left % 5 === 0) save();
    console.log(`ch${j.ch} ${j.m.padEnd(12)} ${j.id.padEnd(7)} ${(j.wall || 'buff').padEnd(9)} target ${j.target.toFixed(2)} got ${good.map((x) => `${x[3]} ${x[0].slice(2)}@${x[1]}`).join(', ') || 'NOTHING'}${good.length < 3 ? ` (${good.length}; tried ${all.map((x) => `${x[0].slice(2)}@${x[1]}=${x[3]}`).join(' ')})` : ''} · ${left} left, ${tries} plans, ${Math.round((Date.now() - t0) / 1000)} s`);
  }));
  save(); await C.end();
}
// The tournaments: the round's style is common to all, so a style counts only when everyone who can meet the player in that round has a tested plan in it.
async function findCups(jobs, n, ppc) {
  const C = crew(n, ppc), t0 = Date.now(), found = {}, rounds = {}; let tries = 0;
  for (const j of jobs) (rounds[`${j.m}/${j.round}`] ||= []).push(j);
  await Promise.all(Object.entries(rounds).map(async ([key, foes]) => {
    const [lo, hi] = CHAPTER_BARS[foes[0].ch], all = foes.map((j) => writerAt(WRITER_BY_ID[j.id], j.ch));
    const order = STYLE_POOL.map((id) => [Math.max(...foes.map((j, i) => styleGap(all[i], id, wallAim(j.target, j.wall)))), id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    let ok = 0;
    for (const style of order.slice(0, 16)) {
      if (ok >= 4) break;
      const got = await Promise.all(foes.map(async (j, i) => {
        const w = { ...all[i], styles: [style] }, good = []; let bias = WALL[j.wall] ?? 0;
        for (let k = 0; k < 7 && good.length < 2; k++) {
          const seed = 9000 + k * 131, hand = Math.round((handFor(w, style, j.target - bias) + (k % 3 - 1) * 0.02) * 100) / 100, r = await C.run({ ...j, style: undefined, recipe: [style, hand, seed], seed }); tries++;
          bias = 0.4 * bias + 0.6 * (r.score - (expectAt(w, style, hand) ?? r.score));
          if (r.score >= Math.max(lo + 0.3, j.target - 0.6) - 0.001 && r.score <= Math.min(hi + 0.9, j.target + 0.5) + 0.001) good.push([style, hand, seed, r.score]);
          if (k === 3 && !good.length) break;
        }
        return good;
      }));
      const pass = got.every((g) => g.length); if (pass) { ok++; foes.forEach((j, i) => ((found[j.m] ||= {})[j.id] ||= []).push(got[i])); }
      console.log(`${key} ${style.padEnd(14)} ${pass ? 'ok' : '--'} ${foes.map((j, i) => `${j.id} ${j.target.toFixed(1)}: ${got[i].map((g) => g[3]).join(' ') || '-'}`).join(', ')} · ${tries} plans, ${Math.round((Date.now() - t0) / 1000)} s`);
    }
  }));
  // style by style first, so that the first plans of a list are in different styles
  const cups = Object.fromEntries(Object.entries(found).map(([m, o]) => [m, Object.fromEntries(Object.entries(o).map(([id, l]) => [id, [...l.map((x) => x[0]), ...l.map((x) => x[1]).filter(Boolean)]]))]));
  writeRecipes(WALL, { ...RECIPES, ...cups }); await C.end();
}
async function main() {
  const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : +A[i + 1]; }, flag = (k) => A.includes(k);
  const free = A.filter((a, i) => !a.startsWith('--') && !(A[i - 1] || '').startsWith('--j') && !/^--(ppc|seeds|png)$/.test(A[i - 1] || '') && !/^https?:/.test(a));
  const ids = (free[0] === 'all' ? WRITERS.map((w) => w.id).join() : free[0])?.split(','), seeds = opt('--seeds', +free[1] || 3), n = opt('--jobs', 3), ppc = opt('--ppc', 4), t0 = Date.now();
  let bad = 0; const chap = {};
  if (flag('--curve')) { // one hand after another: how much a shaky hand costs in a style
    const styles = ids || STYLE_POOL, KS = [0.25, 0.4, 0.55, 0.7, 0.85, 0.97], res = await pool(styles.flatMap((style) => KS.flatMap((skill) => Array.from({ length: seeds }, (_, k) => ({ id: 'nappi', plain: true, style, skill, seed: 500 + k * 61 })))), n, ppc);
    styles.forEach((s, i) => console.log(s.padEnd(17), KS.map((k, q) => `${k}: ${res.slice((i * KS.length + q) * seeds, (i * KS.length + q + 1) * seeds).map((r) => f1(r.score)).join(' ')}`).join(' | ')));
  } else if (flag('--career')) {
    const jobs = (await careerJobs()).filter((j) => !ids || ids.includes(j.id) || ids.includes(j.m));
    if (flag('--recipes')) return flag('--cups') ? findCups(jobs.filter((j) => j.type === 'turnaus'), n, ppc) : findRecipes(jobs.filter((j) => j.type !== 'turnaus'), n, ppc, !ids);
    const plan = (j, k) => { const list = RECIPES[j.m]?.[j.id] || []; return list.length ? { ...j, recipe: list[k % list.length], seed: 0 } : { ...j, ...(j.draws ? { style: j.draws[k % 3] } : {}), target: wallAim(j.target, j.wall), seed: 3000 + k * 131 }; };
    const res = await pool(jobs.flatMap((j) => Array.from({ length: seeds }, (_, k) => plan(j, k))), n, ppc);
    for (const [i, j] of jobs.entries()) {
      const r = res.slice(i * seeds, (i + 1) * seeds), sc = r.map((x) => x.score), md = med(sc), [lo, hi] = CHAPTER_BARS[j.ch], a = lo + 0.3, b = hi + 0.9;
      const miss = [md < a - 0.05 || md > b + 0.05 ? 'MEDIAN' : '', Math.min(...sc) < md - 1.2 ? 'SEED' : '', Math.max(...sc) > b + 0.5 ? 'HIGH' : ''].filter(Boolean).join(' '); if (miss) bad++; (chap[j.ch] ||= []).push({ md, id: j.id, sc });
      console.log(`ch${j.ch} ${j.m.padEnd(10)} ${j.id.padEnd(7)} target ${j.target.toFixed(2)} band ${f1(a)}–${f1(b)} median ${f1(md)} [${sc.map(f1).join(' ')}] ${[...new Set(r.map((x) => `${x.style}@${x.skill}`))].join(' ')} ${j.wall || 'buff'} drips ${r.map((x) => x.drips).join('/')} ${miss}`);
    }
    for (const [ch, l] of Object.entries(chap)) { const m = l.map((x) => x.md); console.log(`luku ${ch}: ${l.length} vastustajaa, raati ${CHAPTER_BARS[ch].join('–')}, tavoiteväli ${f1(CHAPTER_BARS[ch][0] + 0.3)}–${f1(CHAPTER_BARS[ch][1] + 0.9)}, mediaanit ${f1(Math.min(...m))}–${f1(Math.max(...m))}, keskiarvo ${f1(mean(m))}, kaikki siemenet ${f1(Math.min(...l.flatMap((x) => x.sc)))}–${f1(Math.max(...l.flatMap((x) => x.sc)))}`); }
    console.log(`${bad ? `FAIL ${bad} of ${jobs.length}` : `ok, ${jobs.length} rivals`} · ${Math.round((Date.now() - t0) / 1000)} s`);
  } else {
    const list = WRITERS.filter((w) => !ids || ids.includes(w.id)), write = flag('--write');
    const combos = list.flatMap((w) => [...new Set([...w.styles, ...(write ? (w.learns || []).map(([, s]) => s) : [])])].map((style) => ({ id: w.id, style })));
    const styles = write && !ids ? [...new Set([...WRITERS.flatMap((w) => [...w.styles, ...(w.learns || []).map(([, s]) => s)]), ...STYLE_POOL])] : [];
    const KN = KNOTS, jobs = [
      ...styles.flatMap((style) => KN.flatMap((skill) => Array.from({ length: seeds }, (_, k) => ({ id: 'nappi', plain: true, style, skill, seed: 500 + k * 61 })))),
      ...combos.flatMap((c) => Array.from({ length: seeds }, (_, k) => ({ ...c, seed: 1000 + k * 77 })))];
    const res = await pool(jobs, n, ppc), r2 = (v) => Math.round(v * 100) / 100;
    const curve = {}, exp = {}; let at = 0;
    for (const s of styles) { const c = KN.map(() => { const r = res.slice(at, at += seeds); return { m: mean(r.map((x) => x.score)), e: mean(r.map((x) => x.est)), all: r.map((x) => x.score) }; }); curve[s] = [...c.map((x) => r2(x.m)), Math.round(c[c.length - 1].e)]; console.log(`curve ${s.padEnd(17)} ${c.map((x) => f1(x.m)).join(' ')}  (${c.map((x) => x.all.map(f1).join(' ')).join(' | ')})  ${curve[s][KN.length]} s`); }
    for (const c of combos) {
      const r = res.slice(at, at += seeds), sc = r.map((x) => x.score), w = WRITER_BY_ID[c.id], old = expectAt(w, c.style);
      (exp[c.id] ||= {})[c.style] = r2(mean(sc));
      const low = Math.min(...sc) < med(sc) - 1.2; if (low) bad++;
      console.log(`${c.id.padEnd(7)} ${c.style.padEnd(17)} ${f1(mean(sc))}  [${sc.map(f1).join(' ')}]${old != null ? ` stored ${f1(old)}` : ''} drips ${r.map((x) => x.drips).join('/')} est ${r[0].est} s q ${Object.values(r[0].q || {}).map((x) => (x == null ? '-' : (+x).toFixed(2))).join('/')}${low ? ' SEED' : ''}`);
    }
    if (write) {
      const file = new URL('../js/rivals/expect.js', import.meta.url), row = (o) => Object.entries(o).map(([k, v]) => `  ${/^\w+$/.test(k) ? k : `'${k}'`}: ${JSON.stringify(v).replace(/"([\w-]+)":/g, "'$1': ").replace(/,/g, ', ').replace(/^\{/, '{ ').replace(/\}$/, ' }')},`).join('\n');
      if (ids) { const M = await import(file); for (const [k, v] of Object.entries(M.EXP)) exp[k] = { ...v, ...exp[k] }; Object.assign(curve, M.CURVE); }
      fs.writeFileSync(file, `// Measured with tools/aical.mjs --write. Do not edit by hand.\n// EXP: expected jury score of each writer's styles at the free-play skill.\n// CURVE: [score at each hand of plan.js KNOTS, then seconds of painting] of a style without a signature move.\nexport const EXP = {\n${row(Object.fromEntries(WRITERS.filter((w) => exp[w.id]).map((w) => [w.id, exp[w.id]])))}\n};\nexport const CURVE = {\n${row(curve)}\n};\n`);
      console.log('wrote js/rivals/expect.js');
    }
    console.log(`${jobs.length} plans, ${Math.round((Date.now() - t0) / 1000)} s${bad ? `, ${bad} with a seed over 1.2 below the median` : ''}`);
  }
  if (bad) process.exitCode = 1;
}
if (isMainThread && process.argv[1]?.endsWith('aical.mjs')) await main();
