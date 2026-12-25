// Keeps the modulepreload list of index.html: every module js/main.js imports at start, found by following the imports.
// Without the list the browser learns of them one import level at a time (seven round trips).
// Low priority: the style sheets go first, otherwise the first paint waits for the code (measured with kaynnistystest.mjs).
//   node tools/esilataus.mjs          is the list up to date? (exit 1 = no)
//   node tools/esilataus.mjs --write  write it. Run this after modules have been added or removed.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), page = `${root}/index.html`;
const IMPORT = /^\s*(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm;
const seen = new Set([`${root}/js/main.js`]); // breadth first: what is needed first is asked for first
for (const f of seen) for (const m of readFileSync(f, 'utf8').matchAll(IMPORT)) { const d = resolve(dirname(f), m[1] || m[2]); if (existsSync(d)) seen.add(d); }
const list = [...seen].map((f) => `<link rel="modulepreload" fetchpriority="low" href="${relative(root, f)}">`).join('\n');
const A = '<!-- modulepreload: tools/esilataus.mjs --write -->', B = '<!-- /modulepreload -->', html = readFileSync(page, 'utf8'), a = html.indexOf(A), b = html.indexOf(B);
if (a < 0 || b < a) { console.log('index.html has no place for the list'); process.exit(1); }
const next = `${html.slice(0, a + A.length)}\n${list}\n${html.slice(b)}`;
if (process.argv.includes('--write')) { writeFileSync(page, next); console.log(`${seen.size} modules`); } else { console.log(next === html ? `up to date, ${seen.size} modules` : 'out of date: node tools/esilataus.mjs --write'); process.exit(next === html ? 0 : 1); }
