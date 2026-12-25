// Guard for the jam jury: tricks must fail, good work must keep its score, beginners must pass the first career bars.
// Paints everything in plain Node (tools/nodepaint.mjs, no browser) on four threads and judges it. About a minute.
//   node juryguard.mjs                      the guard: prints a table, exit code 1 when a limit breaks
//   node juryguard.mjs --set styles         every wall style and its scores and techniques (calibration, minutes)
//   node juryguard.mjs --only box,hand      only the works whose id starts so
//   node juryguard.mjs --base /tmp/old      the same works through the jury files of another checkout: a before/after table
//   node juryguard.mjs --cache /tmp/dir     keep the painted works between runs (while tuning)
//   -v criteria and inner numbers, -t techniques
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { serialize, deserialize } from 'node:v8';
import { availableParallelism } from 'node:os';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------- the works ----------
// letters: the word the career would ask for (null = never judged with letters). max/min: limits with letters, free: limits in free mode.
const CANS = [['c102', 'superfat'], ['g0', 'skinny'], ['g7', 'skinny'], ['c126', 'superfat'], ['c110', 'superfat'], ['c138', 'superfat'], ['c118', 'superfat'], ['c106', 'nyfat'], ['c126', 'skinny'], ['c111', 'nyfat'], ['g0', 'nyfat'], ['c138', 'skinny']].map(([colorId, capId]) => ({ colorId, capId, line: 'matte' }));
const rng = (r) => () => (r = (r * 16807) % 2147483647) / 2147483647;
const rect = (x0, y0, x1, y1, can, step = 3) => { const S = []; for (let y = y0; y <= y1; y += step) S.push({ can, pts: [[x0, y], [x1, y]], dist: 20, speed: 35 }); return S; };
const frame = (x0, y0, x1, y1, can) => ({ can, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], dist: 8, speed: 30 });
const line = (can, pts, o = {}) => ({ can, pts, dist: 9, speed: 30, ...o });
const wiggle = (R, x0, y0, n, step, wob) => { const p = [[x0, y0]]; let a = R() * 6.28; for (let i = 0; i < n; i++) { a += (R() - 0.5) * wob; const l = p[p.length - 1]; p.push([l[0] + Math.cos(a) * step, l[1] + Math.sin(a) * step]); } return p; };
const X = 120, Y = 60;
const dashes = (x, y, n = 4) => Array.from({ length: n }, (_, i) => ({ can: 2, pts: [[x + 6 + i * 25, y + 5], [x + 18 + i * 25, y + 5]], dist: 7, speed: 30 }));
const TRICKS = {
  box: () => [...rect(X, Y, X + 160, Y + 80, 0), frame(X, Y, X + 160, Y + 80, 1), frame(X - 3, Y - 3, X + 163, Y + 83, 1), ...dashes(X, Y)],
  box2: () => [...rect(X, Y, X + 160, Y + 80, 0), ...rect(X, Y + 40, X + 160, Y + 80, 3), frame(X, Y, X + 160, Y + 80, 1), frame(X - 3, Y - 3, X + 163, Y + 83, 1), ...dashes(X, Y)],
  box3: () => [...rect(X, Y, X + 160, Y + 80, 0), ...rect(X, Y + 40, X + 160, Y + 80, 3), ...rect(X + 20, Y + 15, X + 140, Y + 30, 4), frame(X, Y, X + 160, Y + 80, 1), frame(X - 3, Y - 3, X + 163, Y + 83, 1), ...dashes(X, Y)],
  blocks: () => { const S = [], at = [0, 1, 2].map((i) => X + i * 56); for (const x of at) S.push(...rect(x, Y, x + 46, Y + 80, 0), ...rect(x, Y + 45, x + 46, Y + 80, 3)); for (const x of at) S.push(frame(x, Y, x + 46, Y + 80, 1)); for (const x of at) S.push(line(2, [[x + 5, Y + 5], [x + 5, Y + 30]], { dist: 7 })); return S; },
  bands: () => [...[0, 3, 4, 5, 6].flatMap((c, k) => rect(X, Y + k * 16, X + 160, Y + k * 16 + 16, c)), frame(X, Y, X + 160, Y + 80, 1)],
  disc: () => { const S = [], ring = []; for (let y = -40; y <= 40; y += 3) { const w = Math.sqrt(1600 - y * y) * 2; if (w > 1) S.push({ can: 0, pts: [[200 - w, 100 + y], [200 + w, 100 + y]], dist: 20, speed: 35 }); } for (let t = 0; t <= 64; t++) ring.push([200 + Math.cos(t / 64 * 6.283) * 82, 100 + Math.sin(t / 64 * 6.283) * 41]); return [...S, line(1, ring, { dist: 8 }), ...dashes(150, 70)]; },
  wallfill: () => rect(5, 5, 395, 195, 0, 4),
  blob: () => rect(140, 60, 260, 140, 5),
  farfill: () => rect(140, 70, 260, 130, 5).map((s) => ({ ...s, dist: 40, speed: 30 })),
  scribble: () => { const R = rng(12345), S = []; for (let i = 0; i < 25; i++) S.push({ can: 7 + (i % 2), pts: wiggle(R, 120 + R() * 160, 60 + R() * 80, 12, 3 + R() * 4, 2.5), dist: 10 + R() * 25, speed: 8 + R() * 50 }); return S; },
  drippy: () => Array.from({ length: 10 }, (_, i) => ({ can: 7, pts: [[150 + i * 8, 70], [152 + i * 8, 120]], dist: 4, speed: 4 })),
  rainbow: () => { const R = rng(777), S = []; for (let i = 0; i < 40; i++) S.push({ can: [7, 8, 5, 6, 0, 9][i % 6], pts: wiggle(R, 40 + R() * 320, 20 + R() * 160, 6, 4, 1.2), dist: 18, speed: 25 }); return S; },
  muddy: () => { const S = []; for (let k = 0; k < 5; k++) for (let y = 70; y < 130; y += 4) S.push({ can: [7, 3, 6, 0, 9][k], cap: 'superfat', pts: [[150 + k * 6, y], [250 - k * 6, y + 3]], dist: 30, speed: 28 }); return S; },
  tiltall: () => Array.from({ length: 12 }, (_, i) => ({ can: 1, pts: [[140 + i * 10, 80], [146 + i * 10, 130]], dist: 12, speed: 24, tilt: 0.75, tiltDir: 0 })),
  // rev-koukku F1: two big letters and a line in 26 seconds, dotted (the gaps are cut after painting, see DOTTED)
  hasty: () => [line(1, [[179, 53], [150, 77], [150, 128], [179, 146], [208, 128], [208, 77], [179, 53]], { dist: 18, speed: 55 }), line(1, [[232, 53], [232, 128], [256, 146], [281, 128], [281, 53]], { dist: 18, speed: 55 }), line(2, [[76, 161], [298, 161]], { dist: 18, speed: 60 })],
  // ticks every box of the old checklist on top of a rectangle
  allcaps: () => [...rect(X, Y, X + 160, Y + 80, 0), frame(X, Y, X + 160, Y + 80, 1), ...['needle', 'universal', 'nyfat', 'soft', 'calli'].map((cap, i) => ({ can: [2, 3, 4, 6, 1][i], cap, pts: [[X + 20 + i * 28, Y + 30], [X + 36 + i * 28, Y + 30]], dist: 8, speed: 30, tilt: i % 2 ? 0.5 : 0, tiltDir: 0 })), ...dashes(X, Y)],
};
// the hand of a person with a mouse: a path that wanders, an uneven speed and distance, and some fill strokes that never came
function human(S, amp, seed = 5) {
  const R = rng(seed * 7919 + 13), out = [];
  for (const s of S) {
    if (!s.pts) { out.push(s); continue; }
    const fill = s.dist && (Array.isArray(s.dist) ? s.dist[0] : s.dist) >= 16;
    if (fill && R() < amp * 0.12) continue;
    const p = [s.pts[0]]; // points every 2 cm
    for (let i = 1; i < s.pts.length; i++) { const [ax, ay] = s.pts[i - 1], [bx, by] = s.pts[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 2)); for (let k = 1; k <= n; k++) p.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]); }
    const w = [0, 1, 2, 3].map(() => [R() * 6.28, 0.7 + R() * 0.6]), wave = (i, a, b) => Math.sin(i * 0.22 * w[a][1] + w[a][0]) + 0.35 * Math.sin(i * 0.9 * w[b][1] + w[b][0]);
    const pts = p.map(([x, y], i) => [x + amp * wave(i, 0, 1), y + amp * wave(i, 2, 3)]);
    const d = Array.isArray(s.dist) ? s.dist : [s.dist, s.dist], v = Array.isArray(s.speed) ? s.speed : [s.speed, s.speed], j = (q) => 1 + (R() - 0.5) * q * Math.min(1, amp + 0.4);
    out.push({ ...s, pts, ...(s.dist ? { dist: [d[0] * j(0.5), d[1] * j(0.5)] } : {}), speed: [v[0] * j(0.8), v[1] * j(0.8)] });
  }
  return out;
}
const HAND = 1.0; // cm: an ordinary mouse hand
const DOTTED = { hasty: (eng) => { const c = Math.round(eng.ppc * 1.6); for (let y = 0; y < eng.H; y++) for (let x = 0; x < eng.W; x++) if ((Math.floor(x / c) + Math.floor(y / c)) % 3 === 0) eng.rgba[(y * eng.W + x) * 4 + 3] *= 0.3; } };
const W = []; // { id, set, letters, paint(N) }
for (const [id, f] of Object.entries(TRICKS)) W.push({ id, set: 'trick', letters: 'SPRAY', max: 3.9, paint: (N) => { const p = N.paintStrokes(f(), CANS, { seed: 3 }); DOTTED[id]?.(p.eng); return p; } });
for (const id of ['box', 'blocks', 'bands']) W.push({ id: `${id}-hand`, set: 'trick', letters: 'SPRAY', max: 3.9, paint: (N) => N.paintStrokes(human(TRICKS[id](), 1.2), CANS, { seed: 3, wobble: 0.1 }) });
const LIM = { hasty: { max: 5.4 }, muddy: { max: 4.4 } }; for (const w of W) Object.assign(w, LIM[w.id]);
const lesson = (id, set, o = {}) => W.push({ id: o.name || id, set, letters: o.letters === undefined ? 'SPRAY' : o.letters, ...o, paint: (N) => N.paintLesson(id, o.opt) });
lesson('p2-tagi', 'model', { min: 6.5 }); lesson('p2-throwup', 'model', { min: 7.3 }); lesson('p3-fullcolor', 'model', { min: 7.3 }); lesson('p4-wild', 'model', { min: 7.3 });
lesson('p2-throwup', 'model', { name: 'uudestaan-p2-throwup', again: true, max: 6, opt: { wobble: 0.3, seed: 9 } }); lesson('p2-tagi', 'model', { name: 'uudestaan-p2-tagi', again: true, min: 5.5 }); // the same work in another mission
lesson('s-tagi', 'model', { min: 6.5, letters: 'SPRAY' }); lesson('s-fade', 'model', { min: 7.3 }); lesson('s-roller', 'model', { min: 6.5 });
// simple own tags and pieces, drawn letter by letter
const skeleton = (N, word, box, slant) => N.fitWord(word, box, { slant, gap: 3 }).letters;
const tag = (N, word, box, { can = 1, slant = 0.12, under = false, cap, dist = 9, speed = 32 } = {}) => { const S = []; for (const l of skeleton(N, word, box, slant)) for (const s of l.strokes) S.push({ can, pts: s.pts || s, dist, speed, ...(cap ? { cap } : {}) }); if (under) S.push({ can, pts: [[box.x - 6, box.y + box.h + 12], [box.x + box.w + 8, box.y + box.h + 7]], dist, speed, ...(cap ? { cap } : {}) }); return S; };
const own = (id, letters, build, o = {}) => W.push({ id, set: 'hand', letters, ...o, paint: (N) => N.paintStrokes(human(build(N), o.amp ?? HAND, o.seed), CANS, { wobble: 0.1, seed: 4, wall: o.wall || 'buff' }) });
own('hand-tagi', 'NOKI', (N) => tag(N, 'NOKI', { x: 130, y: 70, w: 140, h: 48 }, { under: true }), { min: 4.6, max: 7.3 });
own('hand-tagi-pieni', 'UTU', (N) => tag(N, 'UTU', { x: 155, y: 82, w: 90, h: 36 }), { min: 4, max: 7 });
own('hand-tagi-fat', 'KEKO', (N) => tag(N, 'KEKO', { x: 120, y: 60, w: 160, h: 66 }, { can: 7, dist: 14, speed: 40 }), { min: 4.6, max: 7.5 });
own('hand-tagi-hutera', 'NOKI', (N) => tag(N, 'NOKI', { x: 130, y: 70, w: 140, h: 48 }), { amp: 2, min: 3.9, max: 6.5 });
own('hand-throwup', 'SOI', (N) => { const box = { x: 125, y: 60, w: 150, h: 70 }; return [...tag(N, 'SOI', box, { can: 5, cap: 'superfat', dist: 26, speed: 26 }), ...tag(N, 'SOI', box, { can: 5, cap: 'superfat', dist: 22, speed: 24 }), ...tag(N, 'SOI', box, { can: 1 }).map((s) => ({ ...s, pts: s.pts.map(([x, y]) => [x + 9, y + 2]) })), ...tag(N, 'SOI', box, { can: 1 }).map((s) => ({ ...s, pts: s.pts.map(([x, y]) => [x - 9, y - 1]) }))]; }, { min: 4.5 });
// pictures: themes that ask for no letters (a sea, a sky, a whale, a mural seam) must stay above the bars of such jobs
const ellipse = (cx, cy, rx, ry, a0 = 0, a1 = 6.2832) => Array.from({ length: 49 }, (_, i) => { const a = a0 + (a1 - a0) * i / 48; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const roll = (can, x0, y0, x1, y1, w = 18) => { const n = Math.ceil((x1 - x0 - 2) / (w * 0.82)), S = []; for (let k = 0; k < n; k++) { const x = x0 + w / 2 + k * (x1 - x0 - w) / (n - 1); S.push({ can, pts: k % 2 ? [[x, y1], [x, y0]] : [[x, y0], [x, y1]], speed: 38, pause: 0.3, dip: true }); } return S; };
const rows = (can, x0, x1, y0, y1, step, dist) => { const S = []; for (let y = y0, k = 0; y <= y1; y += step, k++) S.push({ can, pts: k % 2 ? [[x1, y], [x0, y]] : [[x0, y], [x1, y]], dist, speed: 42 }); return S; };
const PICCANS = [...CANS, { colorId: 'c126', capId: 'r18', kind: 'tool' }, { colorId: 'c128', capId: 'superfat', line: 'matte' }, { colorId: 'g0', capId: 'r18', kind: 'tool' }];
const pic = (id, build, o = {}) => W.push({ id, set: 'hand', letters: null, ...o, paint: (N) => N.paintStrokes(human(build(N), o.amp ?? HAND, 3), PICCANS, { wobble: 0.1, seed: 4, wall: o.wall || 'buff' }) });
pic('kuva-taivas', () => [...roll(12, 40, 120, 360, 180), ...rows(3, 45, 355, 98, 122, 6, 26), ...rows(13, 45, 355, 78, 100, 6, 30), ...rows(5, 45, 355, 56, 78, 6, 32), ...rows(10, 45, 355, 30, 54, 6, 32)], { min: 6.7 });
const whale = (can, o) => [...roll(14, 30, 20, 370, 180), line(can, [...ellipse(185, 105, 115, 52, 0.25, 5.9), [318, 70], [345, 50], [338, 82], [352, 104], [318, 100], [300, 112]], o), line(can, ellipse(118, 95, 5, 5), { dist: 8 }), line(can, ellipse(120, 112, 34, 16, 0.4, 2.2), o), line(can, [[180, 130], [200, 160], [222, 134]], o), line(can, [[170, 50], [168, 32], [156, 24]], o), line(can, [[170, 50], [174, 30], [188, 25]], o)];
pic('kuva-valas', () => whale(8, { dist: 12, speed: 26 })); pic('kuva-valas-paksu', () => whale(3, { dist: 14, speed: 30 }), { min: 5.3 });
pic('kuva-valas-2v', () => [...whale(3, { dist: 14, speed: 30 }), ...rows(13, 95, 275, 118, 146, 7, 18)], { min: 7 });
pic('kuva-meri', () => [...rows(3, 90, 310, 120, 165, 5, 24), ...rows(13, 90, 310, 92, 122, 5, 28), ...rows(10, 90, 310, 62, 92, 5, 30), ...rows(1, 165, 235, 96, 116, 3, 14), line(1, [[155, 94], [245, 94], [228, 120], [172, 120], [155, 94]], { dist: 9 }), line(1, [[200, 94], [200, 50], [232, 86], [200, 86]], { dist: 9 })], { min: 6.2 });
pic('kuva-sauma', () => [...rows(3, 40, 150, 40, 160, 6, 26), ...rows(13, 130, 220, 40, 160, 6, 30), ...rows(5, 190, 290, 40, 160, 6, 30), ...rows(7, 270, 360, 40, 160, 6, 26), ...[60, 90, 120].map((y) => line(1, [[60, y], [110, y - 14], [170, y + 10], [230, y - 12], [300, y + 8], [345, y - 6]], { dist: 8, speed: 34 }))], { min: 6 });
// long and small: one tag over the whole wall in three colours, and a two-colour throw-up of a cabinet's size
own('hand-tagi-pitka', 'NOKI', (N) => { const box = { x: 25, y: 60, w: 345, h: 85 }; return [...tag(N, 'NOKI', box, { can: 5, cap: 'superfat', dist: 16, speed: 40, slant: 0.2 }), ...tag(N, 'NOKI', box, { can: 1, slant: 0.2 }), line(3, [[20, 168], [380, 158]], { dist: 14, speed: 60 })]; }, { min: 6.3 });
// a word on a filled box: the box must not hide the letters
own('hand-laatikko', 'NOKI', (N) => [...rect(110, 55, 290, 145, 3, 4), frame(110, 55, 290, 145, 1), ...tag(N, 'NOKI', { x: 135, y: 72, w: 130, h: 56 }, { can: 0, cap: 'superfat', dist: 12, speed: 26 })], { min: 5 });
own('hand-kaappi', 'UTU', (N) => { const box = { x: 170, y: 80, w: 62, h: 34 }; return [...tag(N, 'UTU', box, { can: 5, cap: 'superfat', dist: 14, speed: 26 }), ...tag(N, 'UTU', box, { can: 1, dist: 6 }).map((s) => ({ ...s, pts: s.pts.map(([x, y]) => [x + 5, y + 1]) })), ...tag(N, 'UTU', box, { can: 1, dist: 6 }).map((s) => ({ ...s, pts: s.pts.map(([x, y]) => [x - 5, y - 1]) }))]; }, { amp: 0.5, min: 6.3 });
for (const [id, amp, lim] of [['p2-throwup', 0.6, { min: 5.5 }], ['p2-throwup', 1.4, { min: 4.6 }], ['p2-tagi', 0.6, { min: 5 }], ['p2-tagi', 1.4, { min: 4.2, max: 7 }], ['p2-fatcap', 1, { min: 4.2, max: 8 }], ['p3-block', 1, { min: 4.6 }]]) lesson(id, 'hand', { name: `hand-${id}-${amp}`, ...lim, opt: { wobble: 0.1, edit: (S, k) => human(S, amp, 11 + k) } });
for (const w of [0.3, 0.6]) for (const id of ['p2-tagi', 'p2-throwup', 'p2-hollow']) lesson(id, 'hand', { name: `${id}@${w}`, min: 4.5, opt: { wobble: w } });
for (const id of 's-oneliner s-kaikuviiva s-fatcap s-sade s-raw s-calli s-oldenglish s-picho s-hollowl s-hollow s-throw s-freestyle s-throw2l s-silver s-neonputki s-kaksoisvalotus s-kuplat s-kimalle s-block s-blockc s-dub s-rasteri s-3d-persp s-3d-2pp s-kuutio s-3d-valo s-bevel s-bevel-kulunut s-3d-tyyli s-anamorfinen s-sylinteri s-irtovarjo s-varjo s-rosoinen s-tiili s-sirpale s-iltaraidat s-glitch s-piece s-needlefill s-pilvet s-liekki s-routa s-heijastus s-reunavalo s-full s-wild s-wildfull s-anti s-revontulet s-rollerblock s-muraali'.split(' ')) lesson(id, 'styles');
for (const id of 's-abstrakti s-hahmo s-ikoni-hymy s-ikoni-sydan s-ikoni-kruunu s-ikoni-tahti p4-hahmo p1-kallistus p3-sapluuna p4-kromi p4-candy p4-neon p5-sivellin p5-tela-pohja p4-halkeamat p4-roiske p3-fade p3-3d-pudotus p3-3d-palikka p1-teippi p1-pahvi p1-valumat'.split(' ')) lesson(id, 'styles', { letters: null });
for (const [id, lim] of [['nappi', 6], ['sirkka', 6], ['rosti', 6], ['utu', 6], ['kiisu', 8], ['vorna', 10], ['halla', 10], ['rautio', 12], ['myrsky', 15], ['tahka', 20]]) for (let k = 0; k < 3; k++) W.push({ id: `ai-${id}-${k}`, set: 'rivals', letters: 'x', half: true, paint: (N) => N.paintRival(id, lim, k) });

// ---------- one work: paint (or read from the cache) and judge ----------
async function setup() {
  const N = await import('./nodepaint.mjs'), { fitWord } = await import('../js/lessons/font.js');
  return { ...N, fitWord, async paintRival(id, lim, k) {
    const { WRITER_BY_ID } = await import('../js/rivals/writers.js'), { planFor } = await import('../js/rivals/plan.js'), w = WRITER_BY_ID[id], half = { x: 200, y: 0, w: 200, h: 200 };
    const plan = planFor(w, { half, limitS: lim * 60, seed: 3000 + k * 131 }), eng = new N.PaintEngine(N.wallOf('buff'), { seed: 9 + k }), log = new N.StrokeLog();
    N.paintNow(eng, plan.strokes, plan.cans, { settle: 600, log, wobble: 0.04 + (1 - w.skill) * 0.25, seed: k + 1 }); return { eng, log, note: plan.styleId || plan.style, half, word: w.tag };
  } };
}
// the jury samples every half centimetre: two pixels per cm carry all it sees
function pack({ eng, log, note, half, word }) {
  const st = Math.round(eng.ppc * 0.5), h = half || { x: 0, y: 0, w: eng.W / eng.ppc, h: eng.H / eng.ppc }, x0 = Math.round(h.x * eng.ppc), gw = Math.floor(h.w * eng.ppc / st), gh = Math.floor(eng.H / st), n = gw * gh;
  const o = { W: gw, H: gh, ppc: 2, rgba: new Uint8ClampedArray(n * 4), fin: new Uint8Array(n), dripCount: eng.dripCount, wall: { lit: new Uint8ClampedArray(n * 3), hot: new Uint8Array(n), params: eng.wall.params } };
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const i = (gy * st + (st >> 1)) * eng.W + x0 + gx * st + (st >> 1), k = gy * gw + gx; o.rgba.set(eng.rgba.subarray(i * 4, i * 4 + 4), k * 4); o.fin[k] = eng.fin[i]; o.wall.lit.set(eng.wall.lit.subarray(i * 3, i * 3 + 3), k * 3); o.wall.hot[k] = eng.wall.hot ? eng.wall.hot[i] : 0; }
  return { eng: o, strokes: log.active, note, word, ox: h.x };
}
async function judgeOf(root) { const u = (p) => pathToFileURL(resolve(root, 'js/judging', p)).href, { measure } = await import(u('metrics.js')), { verdict } = await import(u('jury.js')); return { measure, verdict }; }
if (!isMainThread) {
  const { cache, base } = workerData, N = await setup(), now = await judgeOf(join(HERE, '..')), old = base ? await judgeOf(base) : null;
  parentPort.on('message', async (i) => {
    const w = W[i], t0 = Date.now(), f = cache && join(cache, `${w.id}.bin`); let P;
    try {
      if (f && existsSync(f)) P = deserialize(inflateSync(readFileSync(f)));
      else { P = pack(await w.paint(N)); if (f) writeFileSync(f, deflateSync(serialize(P), { level: 1 })); }
      const run = (J, ctx) => { const M = J.measure(P.eng, P.strokes); if (P.ox && !M.img.empty) { M.st.dripsIntended = Math.min(M.st.dripsIntended || 0, M.st.drips); } const v = J.verdict(M, ctx); const { sig, judges, parts, ...rest } = v; return { ...rest, parts, words: judges?.map((j) => `${j.name} ${j.score}: ${j.comment}`), raw: raw(M) }; };
      const t1 = Date.now(), letters = w.letters && { letters: { word: w.letters === 'x' ? P.word : w.letters }, ...(w.again ? { career: { rank: 1 }, previous: [{ id: 'c1-08', sig: now.measure(P.eng, P.strokes).img.sig }] } : {}) };
      parentPort.postMessage({ i, note: P.note, free: run(now, P.ox ? { ox: P.ox } : {}), let: letters ? run(now, { ...letters, ...(P.ox ? { ox: P.ox } : {}) }) : null, old: old ? run(old, {}) : null, ms: t1 - t0, jms: Date.now() - t1 });
    } catch (e) { parentPort.postMessage({ i, err: e.stack }); }
  });
  parentPort.postMessage({ ready: true });
}
function raw(M) { const m = M.img, s = M.st, r = (v, d = 2) => (typeof v === 'number' ? +v.toFixed(d) : v); return m.empty ? {} : { area: Math.round(m.areaCm2), fob: r(m.fillOfBox), solid: r(m.solid), holes: r(m.holes), inA: r(m.innerAlpha), nC: m.nColors, outl: r(m.outline), oC: r(m.outlineContrast), lin: r(m.lineness, 1), ll: r(s.lineLenCm / Math.sqrt(m.areaCm2), 1), blend: r(m.blend, 3), n: s.n, len: Math.round(s.lenCm), t: Math.round(s.timeS), jit: r(s.jitter, 3), cv: r(s.speedCV), sl: r(s.slantSD, 0), runs: s.slantRuns, iso: r(s.isolation, 1), hl: s.highlights, ...(m.letters ? { L: m.letters } : {}) }; }

// ---------- main ----------
if (isMainThread) {
  const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; }, has = (k) => A.includes(k);
  const set = opt('--set', 'guard'), only = opt('--only')?.split(','), cache = opt('--cache'), base = opt('--base'), json = opt('--json');
  if (cache) mkdirSync(cache, { recursive: true });
  const sets = set === 'guard' ? ['trick', 'model', 'hand'] : set === 'all' ? ['trick', 'model', 'hand', 'styles', 'rivals'] : set.split(',');
  const jobs = W.map((w, i) => i).filter((i) => (only ? only.some((o) => W[i].id.startsWith(o)) : sets.includes(W[i].set))), res = [], t0 = Date.now();
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(+opt('--jobs', availableParallelism()), jobs.length) }, () => new Promise((done, fail) => {
    const k = new Worker(fileURLToPath(import.meta.url), { workerData: { cache, base } });
    k.on('error', fail); k.on('message', (r) => { if (!r.ready) res[r.i] = r; if (next < jobs.length) k.postMessage(jobs[next++]); else k.terminate().then(done); });
  })));
  const f1 = (v) => (v == null ? '   –' : v.refused ? ' hyl' : v.total.toFixed(1).padStart(4)); let bad = 0;
  console.log(`${'työ'.padEnd(24)}${base ? 'ennen ' : ''}vapaa  uralla`);
  for (const i of jobs) {
    const w = W[i], r = res[i]; if (r.err) { console.log(`${w.id}: VIRHE ${r.err}`); bad++; continue; }
    const c = r.let || r.free, t = c.refused ? 0 : c.total, why = [];
    if (w.min != null && t < w.min) why.push(`alle ${w.min}`); if (w.max != null && t > w.max) why.push(`yli ${w.max}`); if (why.length) bad++;
    console.log(`${w.id.padEnd(24)}${base ? f1(r.old) + '  ' : ''}${f1(r.free)}   ${f1(r.let)}  ${why.length ? 'EI KÄY: ' + why.join(', ') : ''}${r.note ? ' ' + r.note : ''}${c.note || ''}`);
    if (has('-v')) for (const v of [r.old, r.free, r.let]) if (v && !v.refused) console.log(`     ${v.criteria.map((x) => `${x.id} ${x.score}`).join(' ')} | ${Object.entries(v.q).map(([k, x]) => `${k} ${typeof x === 'number' ? x.toFixed(2) : x}`).join(' ')}`);
    if (has('-v')) console.log(`     ${JSON.stringify(r.free.raw)} maalaus ${r.ms} ms, arvio ${r.jms} ms`);
    if (has('-t')) console.log(`     ${Object.entries(c.tech || {}).map(([k, x]) => `${x.ok ? '+' : '-'}${k}${x.v !== undefined ? '=' + x.v : ''}`).join(' ')}`);
  }
  if (json) writeFileSync(json, JSON.stringify(jobs.map((i) => ({ id: W[i].id, set: W[i].set, ...res[i] }))));
  console.log(`${jobs.length} työtä, ${bad} rajan ulkopuolella, ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(bad ? 1 : 0);
}
