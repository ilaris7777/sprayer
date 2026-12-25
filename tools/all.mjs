// Runs the browser suites in parallel and prints one line per suite.
// node all.mjs [port] [group|suite,suite] [--jobs 4] [--t 240]     groups: core, ura, modes, all
import { spawn } from 'child_process';
import { mkdirSync, writeFileSync } from 'fs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : +args.splice(i, 2)[1]; };
const jobs = opt('jobs', 4), limit = opt('t', 240), port = args[0] || '8765', what = args[1] || 'core';
const GROUPS = {
  core: ['smoke', 'integtest', 'menushot', 'polishtest', 'opastustest', 'tallennustest'],
  ura: ['uratest', 'uraui', 'uraAtest', 'uraBtest', 'uraCtest', 'uraDtest', 'taidottest', 'kellotest'],
  modes: ['jamtest', 'turnaustest', 'dailytest', 'achievementstest', 'writerstest', 'blackbooktest'],
};
GROUPS.all = [...GROUPS.ura, ...GROUPS.modes, ...GROUPS.core];
const list = GROUPS[what] || what.split(','), dir = `/tmp/all-${port}`; mkdirSync(dir, { recursive: true });
const URL_ARG = new Set(['smoke', 'battletest']); // these take a whole address instead of a port
let bad = 0;
const run = (name) => new Promise((res) => {
  const t0 = Date.now(), a = URL_ARG.has(name) ? `http://127.0.0.1:${port}/index.html?studio` : port;
  const p = spawn('node', [new URL(`${name}.mjs`, import.meta.url).pathname, a], { stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; p.stdout.on('data', (d) => { log += d; }); p.stderr.on('data', (d) => { log += d; });
  const timer = setTimeout(() => { log += '\nTIMEOUT'; p.kill('SIGKILL'); }, limit * 1000);
  p.on('close', (code) => {
    clearTimeout(timer); writeFileSync(`${dir}/${name}.log`, log);
    const fails = log.split('\n').filter((l) => /^(\s*)(FAIL|BAD|TIMEOUT|pageerror|page\.|Error)/.test(l) || (/ERRORS:/.test(l) && !/none/.test(l)));
    const good = code === 0 && !fails.length; if (!good) bad++;
    console.log(`${good ? 'ok  ' : 'FAIL'} ${name} ${((Date.now() - t0) / 1000).toFixed(0)} s${good ? '' : `  → ${dir}/${name}.log`}`);
    for (const f of fails.slice(0, 6)) console.log(`       ${f.trim().slice(0, 200)}`);
    res();
  });
});
const q = [...list]; await Promise.all(Array.from({ length: Math.min(jobs, q.length) }, async () => { while (q.length) await run(q.shift()); }));
console.log(bad ? `${bad} suite(s) FAILED` : 'ALL SUITES OK'); process.exit(bad ? 1 : 0);
