// The words and the tastes of the five fictional judges (the scoring is in jury.js). The lines live in words/*.js:
// two files of shared words per measured part and one file per judge. This file chooses: who praises what, who names which
// fault (never the same fault twice in one verdict), which old wall or career moment is remembered, and the two tips of "Raati sanoo".
import { SHARED_A } from './words/yhteiset-a.js';
import { SHARED_B } from './words/yhteiset-b.js';
import kaari from './words/kaari.js';
import sumu from './words/sumu.js';
import neon from './words/neon.js';
import ruutu from './words/ruutu.js';
import kipina from './words/kipina.js';
import { sigDistance } from './metrics.js';

// Weights per criterion; bias shifts the score. note: shown on the judge's card.
export const JUDGES = [
  { id: 'kaari', name: 'Kaari', role: 'Kirjainten vanha koulu', bias: -0.15, w: { muoto: 3, flow: 3, tekniikka: 1.5, vari: 1, sommittelu: 1, omap: 0.8, pinta: 0.5 } },
  { id: 'sumu', name: 'Sumu', role: 'Tuomari, katsoo reunat', bias: -0.35, w: { muoto: 1.5, flow: 1, tekniikka: 3.5, vari: 1, sommittelu: 1, omap: 0.6, pinta: 0.6 },
    note: 'Sama Sumu, joka maalaa. Väittää antavansa itselleen aina pisteen vähemmän.' },
  { id: 'neon', name: 'Neon', role: 'Värit ja tunnelma', bias: 0.1, w: { muoto: 1, flow: 1, tekniikka: 1, vari: 3.5, sommittelu: 1.5, omap: 1.5, pinta: 0.8 } },
  { id: 'ruutu', name: 'Ruutu', role: 'Sommittelu ja kokonaisuus', bias: 0, w: { muoto: 1, flow: 1, tekniikka: 1, vari: 1.5, sommittelu: 3, omap: 1, pinta: 2 } },
  { id: 'kipina', name: 'Kipinä', role: 'Omaperäisyys ja rohkeus', bias: 0.3, w: { muoto: 1, flow: 1.5, tekniikka: 0.6, vari: 1.5, sommittelu: 1, omap: 3.5, pinta: 2 } },
];
export const BANK = { ...SHARED_A, ...SHARED_B };
export const VOICES = { kaari, sumu, neon, ruutu, kipina };
const ALIAS = { kirjaimet: 'letters', pohja: 'template' }; // other names for the same part
const keyOf = (k) => ALIAS[k] || k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// the title of an earlier job for the part `repeat` ({ v2: mission id }); the career side fills this in (ui/jury-panel.js)
export const PLACES = { titleOf: () => '' };

// ---------- facts: what may be said about this wall ----------
export const FACTS = ['tag', 'lines', 'outlined', 'clean', 'full', 'lights', 'fat', 'skinny', 'onecap', 'chrome', 'neon', 'candy', 'metal', 'porous', 'night', 'abstract', 'asked', 'mild', 'hard', 'single', 'few', 'many', 'number', 'percent', 'named', 'where', 'outlinesaid'];
export function facts(M, ctx = {}) {
  const m = M.img, s = M.st, su = M.surface || {}, fin = m.finish || {}, caps = s.caps || [];
  const tag = m.solid < 0.15 || m.fillOfBox < 0.2, lines = s.lineLenCm > 0 && m.nColors >= 2, outlined = lines && m.outline >= 0.2;
  return {
    tag, lines, outlined, clean: !tag && (outlined || (!!s.fillThenLine && lines)), full: m.nColors >= 5, lights: !tag && s.highlights > 0,
    fat: caps.some((c) => /fat|soft/.test(c)), skinny: caps.some((c) => /skinny|needle/.test(c)), onecap: !tag && caps.length === 1 && !s.kinds?.roller && !s.kinds?.brush,
    chrome: fin.chrome > 0.03, neon: fin.neon > 0.03, candy: fin.candy > 0.03, metal: !!su.metal, porous: (su.absorb ?? 0.3) > 0.35 || (su.rough ?? 0.3) > 0.4, night: !!su.night,
    abstract: !!ctx.abstract, asked: !!ctx.letters?.word, word: ctx.letters?.word || '', background: m.fillOfBox > 0.96 && m.sizeUse > 0.3, oneColor: m.nColors <= 1,
  };
}
const partFacts = (f, p) => { const n = Number.isFinite(p.v) ? p.v : null; return { ...f, mild: p.s >= 6.3, hard: p.s < 6.3, single: n === 1, few: n >= 1 && n <= 10, many: n > 30, number: n >= 2, percent: n >= 1, named: typeof p.v === 'string' && !!p.v && p.v !== 'yksityiskohdat', where: !!(p.v2 && PLACES.titleOf(p.v2)) }; };
const holds = (cond, f) => !cond || cond.split(' ').every((c) => !c || (c[0] === '!' ? !f[c.slice(1)] : f[c]));
const textOf = (x) => (Array.isArray(x) ? x[0] : x);
const goods = (list, f) => (list || []).filter((x) => !Array.isArray(x) || holds(x[1], f)).map(textOf);
const bads = (list, f) => (list || []).filter((x) => holds(x[2], f));
const WORDS = ['nolla', 'yksi', 'kaksi', 'kolme', 'neljä', 'viisi', 'kuusi', 'seitsemän', 'kahdeksan', 'yhdeksän', 'kymmenen'];
const inWords = (v) => (Number.isInteger(v) && v >= 0 && v <= 10 ? WORDS[v] : String(v ?? ''));
const cap1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const fillIn = (t, p = {}, f = {}, extra = {}) => t.replace(/\{(\w+)\}/g, (_, k) => (k === 'v' ? String(p.v ?? '') : k === 'n' ? inWords(p.v) : k === 'N' ? cap1(inWords(p.v)) : k === 'word' ? f.word || '' : k === 'where' ? PLACES.titleOf(p.v2) : k === 'about' ? BANK[extra.k]?.about || '' : extra[k] ?? ''));

// ---------- the parts of a verdict ----------
// every scored part once, with its criterion; plus two that only the whole tells: an unfinished work and loose strokes
function partsOf(parts, q, M, f) {
  const out = [], seen = {};
  for (const [crit, list] of Object.entries(parts)) for (const p0 of Array.isArray(list) ? list : []) {
    const p = { ...p0, k: keyOf(p0.k), crit }; if (!(p.w > 0) || !Number.isFinite(p.s) || !BANK[p.k]) continue;
    if (seen[p.k]) { if (p.s < seen[p.k].s) seen[p.k].s = p.s; continue; }
    out.push((seen[p.k] = p));
  }
  if (q?.why === 'effort' && !seen.effort) out.push((seen.effort = { k: 'effort', crit: 'omap', s: clamp((q.effort ?? 0.5) * 7, 1, 7), w: 2.5 })); // jury.js: the work itself set the ceiling
  if (q && q.ambition < (f.tag ? 0.5 : 0.62) && !seen.effort) out.push({ k: 'effort', crit: 'omap', s: clamp(q.ambition * 10, 1, 10), w: 2 });
  if (q && q.craft < 0.55 && M.st.isolation > 12 && M.st.meanLen < 40 && !seen.scatter && !(seen.letters?.s < 6)) out.push({ k: 'scatter', crit: 'muoto', s: 2.5, w: 2.5 });
  // three names for one thing: say the one that explains it
  const drop = (k) => { const i = out.findIndex((p) => p.k === k); if (i >= 0) out.splice(i, 1); };
  if (seen.dry && M.st.distFar > 0.3) drop('distance'); else if (seen.close?.s < 6) drop('distance');
  return out;
}
const familyOf = (k, f) => (f.tag ? [BANK[k].family || k] : k === 'ncolors1' ? ['outline', 'maara'] : k === 'effort' || (k === 'layers' && !f.lines) ? ['outline', 'keinot'] : [BANK[k].family || k]);
// praise that would sound false next to a fault of the same wall
const CLASH = { mud: 'ncolors ncolors2 harmony fade contrast special', wall: 'contrast ncolors1 size', smooth: 'long still steady', scatter: 'letters density long balance size slant smooth', letters: 'density slant size', effort: 'layers variety size density', slant: 'letters', drips: 'fitSmooth dripsOk close', outline: 'density', contrast: 'harmony', layers: 'variety', edges: 'overspray', dry: 'edges solid', size: 'margin' };
// a part can be a fault only when the facts leave something true and useful to say
function faultLines(k, pf, voice) { const own = bads(voice?.bad?.[k], pf), all = bads(BANK[k].bad, pf); return { own, all }; }
function canFault(p, f) {
  if (p.k === 'wall' && f.background) return false; // no wall left to stand out from
  if (p.k === 'outline' && (f.background || (!f.outlined && f.lines && (f.neon || f.chrome)))) return false; // a background to the edges or a glowing line: the measure cannot see the outline
  if ((p.k === 'layers' || p.k === 'variety') && f.tag && p.s >= 6) return false;
  return true;
}

// ---------- who says what: made once per verdict for all five judges ----------
function planFor(crit, M, ctx) {
  const f = facts(M, ctx), scored = Object.values(crit).filter((c) => c && Array.isArray(c.parts)), avg = scored.reduce((a, c) => a + c.score, 0) / (scored.length || 1);
  const parts = partsOf(Object.fromEntries(Object.entries(crit).filter(([, c]) => Array.isArray(c?.parts)).map(([id, c]) => [id, c.parts])), crit._q, M, f);
  const fit = (J, p, side) => { const top = Math.max(...Object.values(J.w)), own = VOICES[J.id][side]?.[p.k] ? 1.5 : 1; return (0.25 + J.w[p.crit] / top) * own; };
  const faults = {}, praise = {}, taken = new Set();
  const deal = (into, list, max, side, lines) => { // the strongest pair first, one line per judge, one family per verdict
    const pairs = JUDGES.flatMap((J) => list.map((p) => ({ J, p, v: p.value * fit(J, p, side) }))).sort((a, b) => b.v - a.v);
    for (const { J, p } of pairs) {
      if (Object.keys(into).length >= max) return; const fam = familyOf(p.k, f); if (into[J.id] || fam.some((x) => taken.has(x))) continue;
      const pf = partFacts(f, p); if (!lines(J, p, pf)) continue;
      into[J.id] = p; fam.forEach((x) => taken.add(x));
    }
  };
  const hasFault = (J, p, pf) => { const l = faultLines(p.k, pf, VOICES[J.id]); return l.own.length + l.all.length > 0; };
  const bad = parts.filter((p) => p.s < 7.6 && canFault(p, f)).map((p) => ({ ...p, value: (10 - p.s) * Math.sqrt(p.w) }));
  deal(faults, bad, avg >= 8 ? 2 : avg >= 7.4 ? 3 : avg >= 6.5 ? 4 : 5, 'bad', hasFault);
  if (!Object.keys(faults).length) deal(faults, parts.filter((p) => p.s < 9.2 && canFault(p, f)).map((p) => ({ ...p, value: 10 - p.s })), 1, 'bad', hasFault); // even a great wall teaches one thing
  f.outlinesaid = Object.values(faults).some((p) => familyOf(p.k, f).includes('outline'));
  const clash = new Set(Object.values(faults).flatMap((p) => (CLASH[p.k] || '').split(' ')));
  const good = parts.filter((p) => p.s >= (avg < 5 ? 8 : 7.2) && !clash.has(p.k)).map((p) => ({ ...p, value: (p.s - 5) * Math.sqrt(p.w) }));
  deal(praise, good, avg < 5 ? 4 : 5, 'good', (J, p, pf) => goods(VOICES[J.id].good?.[p.k], pf).length + goods(BANK[p.k].good, pf).length > 0);
  const est = JUDGES.reduce((a, J) => { let x = 0, w = 0; for (const [id, c] of Object.entries(crit)) if (J.w[id] && Number.isFinite(c?.score)) { x += c.score * J.w[id]; w += J.w[id]; } return a + (w ? x / w : 5) + J.bias + tasteOf(J, M, ctx); }, 0) / JUDGES.length; // about the total, before anyone has said it
  return { f, avg, est, parts, faults, praise, special: 0, kinds: new Set(), agreed: false };
}

function hash(t, h = 2166136261) { for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rngOf(seed) { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// The words of one judge: how they start (a memory, a liking, or just their way), what is good and what to do next.
// crit = the scored criteria of jury.js, shared = one object for all five judges of a verdict.
// ctx.mem (optional, ui/jury-panel.js): { n, best: { judge: score }, fault: { judge: part }, said: [hashes] }; the lines used now are
// written to ctx.mem.now = { said, fault, score }. The words use their own dice, so a memory never moves a score.
const TASTE_PART = { suora: 'slant', horjuu: 'slant', pelti: 'drips', terava: 'edges', hehku: 'special', karkki: 'special', harmaa: 'harmony', paikka: 'features', talo: 'over', valuu: 'dripsOk', taas: 'repeat', uusi: 'repeat' }; // the part a liking already talks about
export function commentFor({ J, crit, score, shared = {}, M, ctx = {} }) {
  const plan = (shared.plan ||= planFor(crit, M, ctx)), { f, avg } = plan, V = VOICES[J.id], mem = ctx.mem || null, C = ctx.career || null;
  const R = rngOf(hash(`${J.id}|${(M.img.sig || []).join()}|${ctx.salt || 0}|${mem?.n || 0}`)), now = mem ? (mem.now ||= { said: [], fault: {}, score: {} }) : null;
  const old = new Set(mem?.said || []);
  const take = (list) => { const fresh = list.filter((x) => !old.has(hash(textOf(x)))), l = fresh.length ? fresh : list, x = l[Math.floor(R() * l.length)]; if (x && now) now.said.push(hash(textOf(x))); return x; };
  const fault = plan.faults[J.id], good = plan.praise[J.id];
  if (now) { now.score[J.id] = score; if (fault) now.fault[J.id] = fault.k; }

  // the start
  let lead = '', special = true; const once = (kind) => { if (plan.kinds.has(kind)) return false; plan.kinds.add(kind); return true; };
  const last = mem?.fault?.[J.id], lastNow = last && BANK[last] && plan.parts.find((p) => p.k === last), liking = tasteParts(J, M, ctx).filter((t) => Math.abs(t.v) >= 0.25 && V.taste[t.id] && (t.v < 0 || avg >= 5.5) && !(t.id === 'valuu' && Object.values(plan.faults).some((p) => p.k === 'drips'))).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
  if (mem?.n >= 3 && mem.best?.[J.id] && score >= mem.best[J.id] + 0.2 && score >= 5 && once('best')) lead = take(V.best);
  else if (ctx.bar && plan.est < ctx.bar - 0.12 && plan.est > ctx.bar - 0.6 && score < ctx.bar && score >= ctx.bar - 0.6 && once('near')) lead = take(V.near);
  else if (last && fault?.k === last && once('again')) lead = fillIn(take(V.again), {}, f, { k: last });
  else if (last && lastNow?.s >= 8.2 && fault?.k !== last && once('fixed')) lead = fillIn(take(V.fixed), {}, f, { k: last });
  else if (liking && R() < 0.75 && once('taste')) lead = take(V.taste[liking.id]);
  else if (C && plan.special < 2 && R() < 0.45 && !plan.kinds.has('career')) { const l = V.career.filter(([when]) => { try { return when({ flags: {}, rank: 0, ...C }); } catch { return false; } }).map(([, t]) => t); if (l.length) { once('career'); lead = take(l); } }
  if (lead) plan.special++; else { special = false; lead = take(V.open[score < 5 ? 'low' : score >= 7.8 ? 'high' : 'mid']); }

  // what is good, what to do next
  const lines = [lead], about = lead && liking && V.taste[liking.id]?.includes(lead) ? TASTE_PART[liking.id] : ''; let own;
  if (good && good.k !== about) { const pf = partFacts(f, good); own = avg < 5 ? [] : goods(V.good?.[good.k], pf); lines.push(fillIn(take(own.length ? own : goods(BANK[good.k].good, pf).length ? goods(BANK[good.k].good, pf) : goods(V.good?.[good.k], pf)), good, f)); }
  if (fault) {
    const pf = partFacts(f, fault), l = faultLines(fault.k, pf, V), x = take(l.own.length && (l.own.length > 1 || R() < 0.7) ? l.own : l.all.length ? l.all : l.own);
    lines.push(fillIn(fault.k === about ? x[1] : `${x[0]} ${x[1]}`, fault, f));
  } else {
    const i = JUDGES.findIndex((x) => x.id === J.id), heard = JUDGES.slice(0, i).filter((x) => plan.faults[x.id]).sort((a, b) => plan.faults[a.id].s - plan.faults[b.id].s)[0];
    if (avg < 7.4 && heard && V.agree && !plan.agreed) { plan.agreed = true; lines.push(fillIn(take(V.agree), {}, f, { k: plan.faults[heard.id].k, name: heard.name })); } else if (score >= 8 || (avg < 7.8 && V.ok)) lines.push(take(score >= 8 ? V.high : V.ok));
  }
  if (!special && lines.length > 2 && lines.join(' ').length > 215) lines.shift(); // short enough for a card
  return lines.filter(Boolean).join(' ');
}

// ---------- "Raati sanoo": the two things that would raise the score most ----------
const PULLS = { craft: 'solid edges smooth slant scatter letters density', tech: 'drips overspray distance close dry spit tiltAll', ambition: 'layers outline ncolors1 ncolors2 size effort variety contrast' };
// v = the verdict, has(lessonId) = does the lesson exist. Returns [{ k, name, text, lesson }], the most useful first.
export function adviceFor(v, M, ctx = {}, has = () => true, n = 2) {
  if (!v || v.refused || !v.parts || !M) return [];
  const f = facts(M, ctx), all = partsOf(v.parts, v.q, M, f), out = [], fams = new Set(), weak = v.q ? ['craft', 'tech', 'ambition'].sort((a, b) => v.q[a] - v.q[b])[0] : '';
  const sums = {}; for (const p of all) sums[p.crit] = (sums[p.crit] || 0) + p.w;
  const lessonsOf = (p) => `${(f.tag && BANK[p.k].tagLesson) || (v.total >= 7.5 && BANK[p.k].highLesson) || ''} ${BANK[p.k].lesson || ''}`.split(' ').filter((id) => id && has(id));
  const list = all.filter((p) => p.s < 8.6 && BANK[p.k].tip && canFault(p, f)).map((p) => ({ ...p, gain: ((10 - p.s) * p.w) / sums[p.crit] * (PULLS[weak]?.split(' ').includes(p.k) && v.q[weak] < 0.85 ? 2 : 1) * (p.k === 'letters' && p.s < 5 ? 4 : 1) })).sort((a, b) => b.gain - a.gain);
  for (const p of list) {
    if (out.length >= n) break;
    const pf = partFacts(f, p), fam = familyOf(p.k, f), tip = BANK[p.k].tip.find((t) => holds(t[1], pf)); if (!tip || fam.some((x) => fams.has(x)) || !faultLines(p.k, pf).all.length) continue;
    fam.forEach((x) => fams.add(x)); out.push({ k: p.k, name: BANK[p.k].name, text: fillIn(tip[0], p, pf), lesson: lessonsOf(p).find((id) => !out.some((o) => o.lesson === id)) || null });
  }
  return out;
}

// ---------- tastes: what each judge happens to like (-0.6…0.6 points), found out by playing ----------
const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
// how strong the work is in each judge's own field, 0–1
function fields(M) {
  const m = M.img, s = M.st, fin = m.finish || {}, kinds = Object.keys(s.kinds || {}).length, per = (s.drips - (s.dripsIntended || 0)) / Math.max(0.25, m.areaCm2 / 10000), mean = (...a) => a.reduce((x, y) => x + y, 0) / a.length;
  return {
    kaari: mean(1 - ramp(s.jitter ?? 0.05, 0.03, 0.13), s.slantSD == null ? 0.6 : 1 - ramp(s.slantSD, 7, 26), 1 - ramp(s.speedCV ?? 0.3, 0.2, 0.9)),
    sumu: Math.min(1 - ramp(per, 0, 6), 1 - ramp(s.distClose || 0, 0, 0.3), 1) * 0.5 + 0.5 * mean(1 - ramp(m.softEdge, 0.3, 0.75), 1 - ramp(m.overspray, 0.01, 0.12), 1 - ramp(m.holes || 0, 0, 0.12)),
    neon: mean(ramp(m.nColors, 0.5, 3.5), ramp(m.lumRange || 0, 0.1, 0.5), ramp(m.wallContrast, 0.05, 0.28), (m.hues || []).length ? 1 : 0.3, fin.neon > 0.03 || fin.candy > 0.03 || fin.chrome > 0.03 ? 1 : 0.6),
    ruutu: mean(ramp(m.sizeUse, 0.02, 0.2) - 0.6 * ramp(m.sizeUse, 0.7, 1), 1 - ramp(Math.abs(m.balanceX || 0), 0.03, 0.2), ramp(m.margin, 0, 8), 1 - ramp(m.stray || 0, 0, 0.12)),
    kipina: clamp(0.15 + 0.13 * (s.caps || []).length + 0.15 * (kinds - 1) + (s.masks?.length ? 0.15 : 0) + (m.blend > 0.03 ? 0.12 : 0) + (s.dripsIntended >= 2 ? 0.15 : 0) + (s.highlights ? 0.1 : 0) + (m.nColors >= 3 ? 0.12 : 0), 0, 1),
  };
}
export function tasteParts(J, M, ctx = {}) {
  const m = M.img, s = M.st, su = M.surface || {}, fin = m.finish || {}, out = [], add = (id, v) => out.push({ id, v });
  const F = fields(M), mean = Object.values(F).reduce((a, b) => a + b, 0) / 5;
  add('ala', clamp((F[J.id] - mean) * 1.1, -0.35, 0.35)); // a judge sees their own field first: a lopsided work divides the table
  if (J.id === 'kaari' && s.slantSD != null && !ctx.abstract) { if (s.slantSD <= 8) add('suora', 0.25); else if (s.slantSD >= 18) add('horjuu', -0.3); }
  if (J.id === 'sumu') { if (su.metal && s.drips - (s.dripsIntended || 0) > 0) add('pelti', -0.5); else if (m.softEdge < 0.38 && m.overspray < 0.02 && m.solid > 0.4 && !(s.drips > 0)) add('terava', 0.3); }
  if (J.id === 'neon') { if (fin.neon > 0.03 || fin.candy > 0.03) add(su.night || fin.neon > 0.03 ? 'hehku' : 'karkki', su.night ? 0.6 : 0.35); else if (m.nColors >= 2 && !(m.hues || []).length && !(fin.chrome > 0.03)) add('harmaa', -0.4); }
  if (J.id === 'ruutu') { const used = (m.features || []).filter((x) => x.ring > 0.2 && x.over < 0.6), over = (m.features || []).filter((x) => [2, 3, 7].includes(x.id) && x.over > 0.45); if (over.length) add('talo', -0.4); else if (used.length) add('paikka', 0.4); }
  if (J.id === 'kipina') {
    const near = ctx.last ? sigDistance(m.sig, ctx.last) : null;
    if (s.dripsIntended >= 2) add('valuu', 0.35);
    if (near != null) { if (near < 0.16) add('taas', -0.45); else if (near > 0.3) add('uusi', 0.3); }
  }
  return out;
}
// One judge's taste in points. The table as a whole stays put: if everybody leans the same way, the lean is taken back.
export function tasteOf(J, M, ctx = {}) {
  const all = JUDGES.map((x) => clamp(tasteParts(x, M, ctx).reduce((a, t) => a + t.v, 0), -0.6, 0.6)), mean = all.reduce((a, b) => a + b, 0) / all.length, i = JUDGES.findIndex((x) => x.id === J.id);
  return i < 0 ? 0 : Math.round(clamp(all[i] - (mean - clamp(mean, -0.12, 0.12)), -0.6, 0.6) * 100) / 100;
}
