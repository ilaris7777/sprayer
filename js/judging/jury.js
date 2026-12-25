import { HOT_WORD, sigDistance } from './metrics.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { JUDGES, commentFor, tasteOf } from './bank.js';
import { techSignals } from './techsignals.js';

// The jam jury: seven criteria scored 1–10 from the measurements, five
// fictional judges who weight them differently, and comments from a local
// comment bank. Deterministic for the same wall (seeded by its signature).

export { JUDGES };
const band = (v, ...pts) => {
  if (v <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (v - x0) / (x1 - x0); }
  return pts[pts.length - 1][1];
};
const wmean = (parts) => { let s = 0, w = 0; for (const p of parts) if (p.w > 0 && Number.isFinite(p.s)) { s += p.s * p.w; w += p.w; } return w ? s / w : 5; };
const clamp = (v, a = 1, b = 10) => Math.max(a, Math.min(b, v));
const fmt = (v, d = 0) => v.toFixed(d).replace('.', ',');

export const CRITERIA = [
  { id: 'muoto', name: 'Kirjaimet ja muoto' },
  { id: 'flow', name: 'Flow' },
  { id: 'tekniikka', name: 'Tekniikka' },
  { id: 'vari', name: 'Väri' },
  { id: 'sommittelu', name: 'Sommittelu' },
  { id: 'omap', name: 'Omaperäisyys' },
  { id: 'pinta', name: 'Pinnan käyttö' },
];

function criteria(M, ctx) {
  const { img: m, st: s, surface } = M;
  const C = {};
  const lineWork = m.solid < 0.15 || m.fillOfBox < 0.2; // tags, hollows, line drawings
  // forms
  C.muoto = [
    { k: 'solid', s: band(m.holes, [0, 10], [0.03, 9], [0.08, 7], [0.18, 4], [0.35, 1.5]), w: lineWork ? 0 : 2, v: Math.round(m.holes * 100) },
    { k: 'edges', s: band(m.softEdge, [0.25, 10], [0.4, 8], [0.55, 6], [0.7, 3.5], [0.85, 1.5]), w: 1.5 },
    { k: 'smooth', s: band(s.jitter, [0.035, 10], [0.06, 8.5], [0.09, 5.5], [0.13, 3], [0.2, 1.5]), w: s.lines ? (lineWork ? 2.5 : 1.5) : 0 },
    { k: 'outline', s: m.nColors >= 2 ? band(m.outline * (0.5 + m.outlineContrast), [0.05, 3], [0.15, 6], [0.3, 8.5], [0.45, 10]) : 4, w: lineWork ? 0 : 1.5 },
  ];
  // flow
  C.flow = s.lines ? [
    { k: 'slant', s: s.slantSD == null ? 6 : band(s.slantSD, [6, 10], [11, 8.5], [17, 6], [25, 3.5], [35, 1.5]), w: s.slantSD == null || ctx.abstract ? 0 : 2, v: s.slantSD == null ? 0 : Math.round(s.slantSD) },
    { k: 'steady', s: band(s.speedCV, [0.2, 10], [0.35, 8], [0.55, 5.5], [0.8, 3], [1.2, 1.5]), w: 1.5 },
    { k: 'long', s: band(s.meanLen, [1.5, 1.5], [5, 4], [12, 7], [25, 9], [45, 10]), w: 1.5, v: Math.round(s.meanLen) },
    { k: 'still', s: band(s.stillShare, [0.04, 10], [0.12, 7.5], [0.25, 4.5], [0.45, 2]), w: 1 },
  ] : [{ k: 'long', s: 5, w: 1, v: 0 }];
  // technique
  const dripsPerM2 = (s.drips - (s.dripsIntended || 0)) / Math.max(0.25, m.areaCm2 / 10000);
  C.tekniikka = [
    { k: 'drips', s: band(dripsPerM2, [0, 10], [1, 8.5], [3, 6], [7, 3.5], [15, 1.5]), w: 2, v: s.drips - (s.dripsIntended || 0) },
    ...(s.dripsIntended >= 2 ? [{ k: 'dripsOk', s: 9, w: 0.5, v: s.dripsIntended }] : []),
    { k: 'overspray', s: band(m.overspray, [0.01, 10], [0.04, 8], [0.1, 5.5], [0.25, 3], [0.5, 1]), w: 1.5 },
    { k: 'distance', s: band(s.distGood, [0.4, 2.5], [0.7, 6], [0.85, 8.5], [0.95, 10]), w: s.kinds.spray ? 1 : 0 },
    { k: 'close', s: band(s.distClose, [0, 10], [0.08, 7], [0.2, 4], [0.4, 1.5]), w: s.kinds.spray ? 1 : 0 },
    { k: 'solid', s: band(m.holes, [0, 10], [0.04, 8.5], [0.12, 5.5], [0.3, 2]), w: lineWork ? 0 : 1, v: Math.round(m.holes * 100) },
    { k: 'spit', s: band(s.spitS, [0, 10], [1.5, 7], [5, 3.5]), w: s.spitS > 0 ? 0.7 : 0 },
    ...(s.tiltN ? [s.tiltShare > 0.6 ? { k: 'tiltAll', s: band(s.tiltShare, [0.6, 6], [0.9, 4]), w: 1 } : { k: 'tilt', s: 9, w: 0.6 }] : []),
    ...(s.distFar > 0.12 ? [{ k: 'dry', s: band(s.distFar, [0.12, 8], [0.3, 6], [0.6, 3]), w: 1 }] : []),
  ];
  // colour
  const h = m.hues.length;
  // muted cans used on purpose (greys, browns): their colour is not a muddy mix
  const greyCans = (s.colors || []).some((id) => /^g[1-6]$/.test(id) || COLOR_BY_ID[id]?.family === 'Ruskea');
  // grey-brown mix, or colours blended all over with no drawn structure on top
  const overmix = !s.lineLenCm && !s.kinds.roller && !s.kinds.brush ? Math.max(0, (m.blend - 0.08) * 4) : 0;
  const mud = Math.max(greyCans ? 0 : (m.mud || 0), overmix);
  // a fade makes in-between hues (yellow + blue → green): they are not clashing colours
  const hEff = m.blend > 0.03 && h >= 3 ? h - 1 : h;
  const harmony = hEff <= 1 ? 8.5 : hEff === 2 ? (m.hueSpread > 140 ? 10 : m.hueSpread < 50 ? 9 : 7.5) : hEff === 3 ? (m.hueSpread > 100 ? 8.5 : 7.5) : hEff === 4 ? 6.5 : band(hEff, [5, 5], [8, 3]);
  const special = Object.entries(m.finish).filter(([k, v]) => ['chrome', 'neon', 'candy'].includes(k) && v > 0.03).length;
  C.vari = [
    { k: m.nColors <= 1 ? 'ncolors1' : m.nColors === 2 ? 'ncolors2' : 'ncolors', s: band(m.nColors, [1, 4.5], [2, 8], [3, 9.5], [4, 10], [5, 9], [6, 7.5], [8, 5], [12, 3]), w: 1.5, v: m.nColors },
    { k: 'contrast', s: band(m.lumRange, [0.08, 2.5], [0.2, 5], [0.38, 8], [0.55, 10]), w: m.nColors >= 2 ? 1.5 : 0 },
    { k: 'wall', s: band(m.wallContrast, [0.04, 1.5], [0.1, 4.5], [0.18, 7.5], [0.28, 10]), w: 1.5 },
    { k: 'harmony', s: harmony, w: 1.5 },
    ...(special ? [{ k: 'special', s: 9 + special * 0.5, w: 0.6 }] : []),
    ...(m.blend > 0.02 && m.nColors >= 2 && !lineWork ? [{ k: 'fade', s: band(m.blend, [0.02, 7.5], [0.06, 9], [0.12, 10]), w: 1 }] : []),
    ...(mud > 0.12 ? [{ k: 'mud', s: band(mud, [0.12, 6], [0.3, 3.5], [0.5, 1.5]), w: 1.5, v: Math.round(mud * 100) }] : []),
  ];
  // composition
  C.sommittelu = [
    { k: m.sizeUse > 0.6 ? 'sizeBig' : 'size', s: band(m.sizeUse, [0.005, 1.5], [0.03, 4.5], [0.08, 7], [0.16, 9], [0.25, 10], [0.6, 10], [0.85, 7], [0.97, 5]), w: 1.5 },
    { k: 'margin', s: band(m.margin, [0, 3], [2, 5.5], [6, 8.5], [12, 10]), w: 1 },
    { k: 'balance', s: band(Math.abs(m.balanceX), [0.02, 10], [0.07, 8], [0.13, 5], [0.22, 2.5]), w: 1.2 },
    { k: 'clutter', s: band(m.stray, [0, 10], [0.02, 8], [0.06, 5.5], [0.15, 3], [0.3, 1]), w: 1.2, v: m.strayBits },
    { k: 'density', s: band(m.fillOfBox, [0.04, 2.5], [0.12, 5.5], [0.25, 8.5], [0.4, 10]), w: lineWork ? 0 : 0.8 },
  ];
  // originality
  const tools = new Set(Object.keys(s.kinds));
  let variety = 3.5 + Math.min(3.5, s.caps.length * 0.9) + (tools.size - 1) * 1.2 + (s.masks.length ? 1 : 0) + Math.min(1.5, s.special.length * 0.8) + (s.softUse ? 1 : 0) + (s.tiltN >= 2 && s.tiltShare <= 0.6 ? 1 : 0) + (m.blend > 0.03 ? 0.8 : 0);
  variety = clamp(variety);
  const layers = clamp(3 + (s.fillThenLine && !lineWork ? 3 : 0) + Math.min(2, s.highlights * 0.7) + Math.min(2, s.colorChanges * 0.25) + (m.outline > 0.2 ? 1 : 0));
  const nearest = ctx.previous?.length ? Math.min(...ctx.previous.map((p) => sigDistance(m.sig, p))) : 1;
  C.omap = [
    { k: 'variety', s: variety, w: 1.5 },
    { k: 'layers', s: layers, w: 1.5 },
    ...(nearest < 0.12 ? [{ k: 'repeat', s: nearest < 0.05 ? 1 : 4, w: 3 }] : ctx.previous?.length ? [{ k: 'repeat', s: 8.5, w: 0.5 }] : []),
  ];
  // surface
  const feats = m.features || [];
  const used = feats.filter((f) => f.ring > 0.2 && f.over < 0.6);
  const over = feats.filter((f) => [2, 3, 7].includes(f.id) && f.over > 0.45);
  const porous = (surface.absorb ?? 0.3) > 0.35 || (surface.rough ?? 0.3) > 0.4;
  const smooth = (surface.absorb ?? 0.3) < 0.15;
  const fatShare = s.caps.filter((c) => ['nyfat', 'pinkfat', 'superfat', 'astrofat', 'soft'].includes(c)).length + (s.kinds.roller ? 2 : 0);
  let fit = 8;
  if (porous) fit += fatShare ? 1.5 : -2.5;
  if (smooth) fit += s.drips === 0 ? 1.5 : -Math.min(4, s.drips);
  C.pinta = [
    ...(feats.length ? [{ k: 'features', s: used.length ? clamp(6.5 + used.length * 1.8) : 4, w: 2, v: used.map((f) => HOT_WORD[f.id]).filter(Boolean).slice(0, 2).join(' ja ') || 'yksityiskohdat' }] : []),
    ...(over.length ? [{ k: 'over', s: clamp(5 - over.length * 1.5), w: 1.5, v: over.map((f) => HOT_WORD[f.id]).join(' ja ') }] : feats.length ? [{ k: 'over', s: 9, w: 0.5 }] : []),
    { k: smooth ? 'fitSmooth' : 'fit', s: clamp(fit), w: 1.2 },
  ];
  const out = {};
  for (const c of CRITERIA) {
    let v = wmean(C[c.id]);
    if (c.id === 'tekniikka') { const big = C[c.id].filter((p) => p.w >= 0.7); if (big.length) v = 0.6 * v + 0.4 * Math.min(...big.map((p) => p.s)); }
    out[c.id] = { score: clamp(v), parts: C[c.id] };
  }
  // overall impression: craft, can control and ambition. A judge looks at the
  // whole piece first, so a clean but empty or messy piece cannot score high
  // on the side criteria either.
  const q = (id, k) => (C[id].find((p) => p.k === k)?.s ?? 5) / 10;
  const coh = band(s.isolation, [5, 1], [15, 0.6], [30, 0.2]);
  const disc = lineWork ? band(m.nColors, [2, 1], [3, 0.75], [4, 0.45], [6, 0.12]) : 1;
  const parts = lineWork ? [q('muoto', 'smooth'), s.slantSD == null ? 0.4 : q('flow', 'slant'), coh] : [q('muoto', 'solid'), q('muoto', 'edges'), band(m.fillOfBox, [0.03, 0.1], [0.1, 0.4], [0.2, 0.7], [0.35, 0.9], [0.5, 1]), coh];
  const hard = lineWork ? [parts[0], disc] : parts.slice(0, 3); // slant only counts in the average
  const craft = 0.5 * Math.min(...hard) + 0.5 * parts.reduce((a, v) => a + v, 0) / parts.length;
  const tech = out.tekniikka.score / 10;
  const structure = Math.min(1, (m.nColors >= 2 ? 0.3 : 0) + Math.min(0.3, m.outline * (0.4 + m.outlineContrast)) + (s.fillThenLine ? 0.2 : 0) + (s.highlights ? 0.1 : 0) + (s.colorChanges >= 3 ? 0.1 : 0) + (s.masks.length ? 0.2 : 0) + (s.kinds.roller || s.kinds.brush ? 0.1 : 0) + (m.blend > 0.03 ? 0.1 : 0) + (s.tiltN >= 2 && s.tiltShare <= 0.6 ? 0.1 : 0));
  const complexity = lineWork ? 0.5 : Math.max(band(Math.max(m.lineness, s.lineLenCm / Math.sqrt(m.areaCm2)), [4.6, 0], [6.5, 0.6], [9, 1]), (s.kinds.roller || s.kinds.brush || s.lineLenCm > 0) ? band(m.nColors + (m.blend > 0.03 ? 1 : 0), [2, 0], [3, 0.55], [5, 0.9]) : 0);
  const size = band(m.areaCm2, [150, 0.15], [600, 0.5], [2000, 0.8], [5000, 1]);
  const ambition = lineWork ? 0.45 + 0.3 * size + 0.15 * structure : 0.2 * size + 0.35 * structure + 0.45 * complexity;
  const mudQ = mud > 0.12 ? band(mud, [0.12, 0.75], [0.3, 0.45], [0.5, 0.2]) : 1;
  const Q = (0.5 * Math.min(craft, tech, ambition) + 0.5 * (craft + tech + ambition) / 3) * Math.sqrt(mudQ);
  const cap = band(Q, [0.3, 2], [0.45, 3.5], [0.6, 5.5], [0.75, 7.5], [0.9, 9.3], [1, 10]);
  for (const c of CRITERIA) { const o = out[c.id]; if (o.score > cap) o.score = clamp(cap + (o.score - cap) * 0.2); }
  out._q = { craft, tech, ambition, Q, cap };
  return out;
}

function hashSig(sig) { let h = 2166136261; for (const v of sig || []) { h ^= v; h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];
const fill = (t, v) => t.replace('{v}', v == null ? '' : String(v));

export const TITLES = [
  [9, 'Kingin tasoa', 'Seinä pysäyttää koko jamin.'],
  [8, 'Burner', 'Tämä polttaa: valmis, puhdas ja oma.'],
  [6.5, 'Vahva piece', 'Hyvä kokonaisuus, pari kohtaa hiottavaa.'],
  [5, 'Hyvä', 'Perusasiat ovat hallussa.'],
  [3.5, 'Ihan ok', 'Suunta on oikea, harjoittele perusteita.'],
  [0, 'Toy-taso', 'Kaikki aloittavat tästä. Tunneilla pääsee eteenpäin.'],
];

// mode: 'style' (opt-in, tyylibattle): the letters came from a ready template, so the
// judges weigh visual impression and style over letter structure.
const STYLE_W = { muoto: 0.35, flow: 0.6, tekniikka: 1, vari: 1.5, sommittelu: 1.3, omap: 1.4, pinta: 1 };
// verdict(M, { previous: [sig], abstract?, mode? }) -> result for the jury panel and the gallery.
// abstract: true (opt-in) drops the letter slant from Flow: abstract work is not meant to read as letters.
export function verdict(M, ctx = {}) {
  const m = M.img, s = M.st;
  if (m.empty) return { refused: true, reason: 'Seinä on tyhjä. Maalaa jotain, niin tuomaristo arvioi sen.' };
  if (m.areaCm2 < 120 || s.n < 2) return { refused: true, reason: 'Keskeneräistä ei arvioida. Jamissa keskeneräinen työ saa nolla pistettä.' };
  const crit = criteria(M, ctx);
  const R = rng(hashSig(m.sig) ^ (ctx.salt || 0));
  const shared = {};
  const judges = JUDGES.map((J0) => {
    const J = ctx.mode === 'style' ? { ...J0, w: Object.fromEntries(CRITERIA.map((c) => [c.id, J0.w[c.id] * STYLE_W[c.id]])) } : J0;
    let sw = 0, sc = 0;
    for (const c of CRITERIA) { sc += crit[c.id].score * J.w[c.id]; sw += J.w[c.id]; }
    const score = clamp(Math.round((sc / sw + J.bias + tasteOf(J, M, ctx) + (R() - 0.5) * 0.5) * 10) / 10);
    return { id: J.id, name: J.name, role: J.role, score, comment: commentFor({ J, crit, ids: CRITERIA.map((c) => c.id), R, score, pick, fill, shared, M, ctx }) };
  });
  const total = Math.round(judges.reduce((a, j) => a + j.score, 0) / judges.length * 10) / 10;
  const [, title, line] = TITLES.find(([t]) => total >= t);
  const criteriaOut = CRITERIA.map((c) => ({ id: c.id, name: c.name, score: Math.round(crit[c.id].score * 10) / 10 }));
  const parts = Object.fromEntries(CRITERIA.map((c) => [c.id, crit[c.id].parts])); // [{ k, s: 1–10, w, v }] per criterion
  return { total, title, line, judges, criteria: criteriaOut, parts, tech: techSignals(M, crit, ctx), q: crit._q, sig: m.sig, at: Date.now() };
}

export const fmtScore = (v) => fmt(v, 1);
