// The jury's words, printed for reading: verdicts of about thirty measured works (lesson models, shaky and sloppy hands,
// a tag, a one-colour piece, a mural, scribbles) from tests/fixtures/raati-tyot.json. Seconds, no browser.
//   node raatitekstit.mjs [id,id] [--ura]                 print the verdicts (--ura: as a career player with flags, crew and bar)
//   node raatitekstit.mjs --mittaa PORT [id,id]           paint the works again in the game and store their measurements
import { readFileSync, writeFileSync } from 'fs';
const FILE = new URL('../tests/fixtures/raati-tyot.json', import.meta.url).pathname;
const args = process.argv.slice(2), take = (n, v) => { const i = args.indexOf(n); if (i < 0) return null; const r = args.splice(i, v ? 2 : 1); return v ? r[1] : true; };
const port = take('--mittaa', true), ura = take('--ura'), only = args[0] ? args[0].split(',') : null;

// lesson: painted with the lesson's own model; mod: a worse hand (wobble cm, speed and distance factors, phases, scale and place)
export const WORKS = [
  { id: 'tagi', lesson: 'p2-tagi' },
  { id: 'tagi-horjuva', lesson: 's-tagi', wobble: 0.55 },
  { id: 'tagi-kulmassa', lesson: 's-tagi', wobble: 0.1, scale: 0.3, dx: -120, dy: -55 },
  { id: 'tagi-fatcap', lesson: 's-fatcap', wobble: 0.15 },
  { id: 'oneliner', lesson: 's-oneliner' },
  { id: 'hollow', lesson: 'p2-hollow', wall: 'blocks' },
  { id: 'hollow-kontissa', lesson: 's-hollow', wall: 'container', wobble: 0.35, speed: 0.45, dist: 0.6 },
  { id: 'throwup', lesson: 'p2-throwup' },
  { id: 'throwup-sotku', lesson: 'p2-throwup', wobble: 0.6, dist: 1.8, speed: 1.35 },
  { id: 'throwup-valuu', lesson: 'p2-throwup', wall: 'shutter', wobble: 0.2, speed: 0.4, dist: 0.6 },
  { id: 'throw2-tiilella', lesson: 'p2-throw2', wall: 'brick', seed: 11, wobble: 0.2 },
  { id: 'pelkka-fill', lesson: 'p2-throwup', phases: [0, 2], wobble: 0.1 },
  { id: 'kuplat', lesson: 's-kuplat', wobble: 0.12 },
  { id: 'fade', lesson: 'p3-fade', wall: 'render' },
  { id: 'dub', lesson: 'p3-dub', wall: 'container' },
  { id: 'block-varit', lesson: 'p3-block-color', wall: 'underpass', seed: 3 },
  { id: 'iltaraidat', lesson: 'p3-iltaraidat' },
  { id: 'fullcolor', lesson: 'p3-fullcolor' },
  { id: 'fullcolor-horjuva', lesson: 'p3-fullcolor', wobble: 0.45, dist: 1.25 },
  { id: 'wildstyle', lesson: 'p4-wildfull', wall: 'ratapiha' },
  { id: 'kromi-yolla', lesson: 'p4-kromi', wall: 'yotiili' },
  { id: 'neonputki-yolla', lesson: 's-neonputki', wall: 'yotiili' },
  { id: 'muraali', lesson: 'p5-muraali', wall: 'render', seed: 9 },
  { id: 'hahmo', lesson: 's-hahmo' },
  { id: 'sadekirjaimet', lesson: 's-sade' },
  { id: 'telakirjaimet', lesson: 's-rollerblock', wall: 'wood' },
  { id: 'tohina', synth: 'scribble', wobble: 0.6 },
  { id: 'valumaseina', synth: 'drippy' },
  { id: 'laikka', synth: 'blob' },
  { id: 'sateenkaari', synth: 'rainbow' },
  { id: 'muta', synth: 'muddy' },
  { id: 'vino-purkki', synth: 'tiltall' },
  { id: 'kaukaa', synth: 'farfill' },
  { id: 'laatikko', synth: 'box' },
];

if (port) await measureAll();
else if (process.argv[1]?.endsWith('raatitekstit.mjs')) await printAll();

async function measureAll() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 700 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html?studio`);
  await page.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
  let out = {}; try { out = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* first run */ }
  for (const w of WORKS) {
    if (only && !only.includes(w.id)) continue;
    const t0 = Date.now();
    const r = await page.evaluate(paintOne, w);
    out[w.id] = r; console.log(w.id, `${((Date.now() - t0) / 1000).toFixed(1)} s`, r.img.empty ? 'EMPTY' : `area ${Math.round(r.img.areaCm2)} colours ${r.img.nColors}`);
    writeFileSync(FILE, `{\n${Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  }
  console.log('errors:', errors.slice(0, 5)); await browser.close();
}
// runs in the page
async function paintOne(w) {
  const a = window.__app; a.learn.quit?.(false);
  await a.loadWall(w.wall || 'buff', w.seed ?? 5); a.slog.reset();
  const { paintNow } = await import('./js/lessons/painter.js'); const { measure } = await import('./js/judging/metrics.js'); const { BY_ID } = await import('./js/lessons/catalog.js');
  const eng = a.eng, f = w.scale || 1;
  const mod = (s) => (s.pts ? { ...s, pts: s.pts.map(([x, y]) => [200 + (x - 200) * f + (w.dx || 0), 100 + (y - 100) * f + (w.dy || 0)]), speed: Array.isArray(s.speed) ? s.speed.map((v) => v * (w.speed || 1)) : s.speed * (w.speed || 1), dist: s.dist == null ? s.dist : Array.isArray(s.dist) ? s.dist.map((v) => v * (w.dist || 1)) : s.dist * (w.dist || 1) } : s);
  if (w.lesson) {
    const p = a.learn._plan(BY_ID[w.lesson]), B = p.B, n = B.phases.length, [k0, k1] = w.phases || [0, n];
    if (B.prep) paintNow(eng, B.prep(p.Z, p.D).map(mod), B.cans, { settle: 200, log: a.slog });
    for (let k = k0; k < k1; k++) { paintNow(eng, a.learn._phaseStrokes(p, k).map(mod), B.cans, { settle: 400, log: a.slog, wobble: w.wobble ?? 0.05 }); eng.now += 30; }
  } else {
    let r = 12345; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, S = [], kind = w.synth;
    const cans = [['c106', 'nyfat'], ['c126', 'skinny'], ['c138', 'superfat'], ['c118', 'nyfat'], ['c102', 'nyfat'], ['c111', 'nyfat'], ['g0', 'skinny'], ['g7', 'skinny']].map(([colorId, capId]) => ({ colorId, capId, line: 'matte' }));
    const wig = (x0, y0, n, step, wob) => { const p = [[x0, y0]]; let ang = R() * 6.28; for (let i = 0; i < n; i++) { ang += (R() - 0.5) * wob; const l = p[p.length - 1]; p.push([l[0] + Math.cos(ang) * step, l[1] + Math.sin(ang) * step]); } return p; };
    if (kind === 'scribble') for (let i = 0; i < 25; i++) S.push({ can: i % 2, pts: wig(120 + R() * 160, 60 + R() * 80, 12, 3 + R() * 4, 2.5), dist: 10 + R() * 25, speed: 8 + R() * 50 });
    if (kind === 'drippy') for (let i = 0; i < 10; i++) S.push({ can: 0, pts: [[150 + i * 8, 70], [152 + i * 8, 120]], dist: 4, speed: 4 });
    if (kind === 'blob') for (let y = 60; y < 140; y += 3) S.push({ can: 2, pts: [[140, y], [260, y]], dist: 20, speed: 35 });
    if (kind === 'rainbow') for (let i = 0; i < 40; i++) S.push({ can: i % 6, pts: wig(40 + R() * 320, 20 + R() * 160, 6, 4, 1.2), dist: 18, speed: 25 });
    if (kind === 'muddy') for (let k = 0; k < 5; k++) for (let y = 70; y < 130; y += 4) S.push({ can: [0, 1, 3, 4, 5][k], pts: [[150 + k * 6, y], [250 - k * 6, y + 3]], dist: 30, speed: 28, cap: 'superfat' });
    if (kind === 'tiltall') for (let i = 0; i < 12; i++) S.push({ can: 1, pts: [[140 + i * 10, 80], [146 + i * 10, 130]], dist: 12, speed: 24, tilt: 0.75, tiltDir: 0 });
    if (kind === 'farfill') for (let y = 70; y < 130; y += 3) S.push({ can: 2, pts: [[140, y], [260, y]], dist: 40, speed: 30 });
    if (kind === 'box') { for (let y = 60; y <= 140; y += 3) S.push({ can: 4, pts: [[120, y], [280, y]], dist: 20, speed: 35, cap: 'superfat' }); for (const o of [0, 3]) S.push({ can: 6, pts: [[120 - o, 60 - o], [280 + o, 60 - o], [280 + o, 140 + o], [120 - o, 140 + o], [120 - o, 60 - o]], dist: 8, speed: 30 }); for (let i = 0; i < 4; i++) S.push({ can: 7, pts: [[126 + i * 25, 65], [138 + i * 25, 65]], dist: 7, speed: 30 }); }
    paintNow(eng, S, cans, { settle: 600, log: a.slog, wobble: w.wobble ?? 0.05 });
  }
  a.fullRedraw = true;
  const M = measure(eng, a.slog.active), r3 = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(4) : v);
  return JSON.parse(JSON.stringify(M, r3));
}

async function printAll() {
  const { verdict } = await import('../js/judging/jury.js');
  const works = JSON.parse(readFileSync(FILE, 'utf8'));
  for (const [id, M] of Object.entries(works)) {
    if (only && !only.includes(id)) continue;
    const v = verdict(M, ura ? { career: { rank: 3, chapter: 4, flags: { haaralaKing: true, tunneliSeina: true }, crew: 'yovuoro', route: 'crew', district: 'tehdas' }, bar: 6.5 } : {});
    if (v.refused) { console.log(`\n${id}: ${v.reason}`); continue; }
    const s = v.judges.map((j) => j.score);
    console.log(`\n${id}: ${v.total} ${v.title}, ero ${(Math.max(...s) - Math.min(...s)).toFixed(1)} | ${v.criteria.map((c) => `${c.id} ${c.score}`).join(', ')}`);
    for (const j of v.judges) console.log(`   ${j.name} ${j.score}: ${j.comment}`);
  }
}
