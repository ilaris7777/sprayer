import { SECRET_CAPS } from '../secrets/maalit-varit.js'; // secret caps: always resolvable by id, in CAPS only when found
// Spray caps (nozzles). Widths in cm (line width at ~2 cm .. ~40 cm distance),
// based on manufacturer/shop charts; flow relative to a universal cap (1.0);
// edge 0 = soft/dusty, 1 = hard. Values are tuning starting points.
export const CAPS = [
  { id: 'superskinny', pr: { core: [0.86, 0.36, 0.3], ring: [0.09, 0.9, 0.14], halo: 0.05 }, name: 'Super Skinny', cls: 'super skinny', minW: 0.4, maxW: 1.5, flow: 0.3, edge: 0.9, clog: 3.0, use: 'tarkimmat detaljit, tukkeutuu helposti' },
  { id: 'skinny', pr: { core: [0.78, 0.36, 0.3], ring: [0.15, 0.95, 0.1], halo: 0.07 }, name: 'Skinny', cls: 'skinny', minW: 0.5, maxW: 2.5, flow: 0.5, edge: 0.85, clog: 1.5, use: 'tagit ja outlinet' },
  { id: 'needle', pr: { core: [0.58, 0.45, 0.1], ring: [0.17, 1.1, 0.3], halo: 0.25 }, name: 'Needle', cls: 'erikois', minW: 0.4, maxW: 2.0, flow: 0.4, edge: 0.3, clog: 1.2, spit: 2.5, use: 'pisteet, roiskeet ja kiillot' },
  { id: 'universal', pr: { core: [0.86, 0.42, 0.6], ring: [0.07, 1.0, 0.12], halo: 0.07 }, name: 'Universal', cls: 'skinny–medium', minW: 0.5, maxW: 3.0, flow: 1.0, edge: 0.8, clog: 0.8, use: 'monikäyttö, säästää maalia' },
  { id: 'pocket', pr: { core: [0.9, 0.4, 0.75], ring: [0.05, 0.98, 0.1], halo: 0.05 }, name: 'Pocket', cls: 'medium-ohut', minW: 1.4, maxW: 2.5, flow: 0.7, edge: 0.85, clog: 0.3, use: 'outlinet, tukkeutuu vähiten' },
  { id: 'soft', pr: { core: [0.7, 0.7, 0], ring: [0.1, 1.05, 0.5], halo: 0.2, poly: [6, 0.06] }, name: 'Soft', cls: 'medium, pehmeä', minW: 1.0, maxW: 4.5, flow: 1.4, edge: 0.35, clog: 0.6, use: 'fadet ja liukuvärit' },
  { id: 'nyfat', pr: { core: [0.62, 0.38, 0.3], ring: [0.26, 1.0, 0.12], halo: 0.08 }, name: 'NY Fat', cls: 'fat', minW: 1.9, maxW: 6.0, flow: 2.0, edge: 0.7, clog: 0.4, use: 'klassinen outline ja fill' },
  { id: 'pinkfat', pr: { core: [0.64, 0.32, 0.2], ring: [0.26, 0.95, 0.11], halo: 0.07, poly: [5, 0.08] }, name: 'Pink Fat', cls: 'fat', minW: 1.8, maxW: 5.0, flow: 2.2, edge: 0.6, clog: 0.4, use: 'fill' },
  { id: 'superfat', pr: { core: [0.6, 0.42, 0.55], ring: [0.28, 1.0, 0.1], halo: 0.08, poly: [4, 0.09] }, name: 'Super Fat', cls: 'wide', minW: 3.0, maxW: 8.0, flow: 3.5, edge: 0.6, clog: 0.3, use: 'fillit ja flaret' },
  { id: 'astrofat', pr: { core: [0.55, 0.38, 0.45], ring: [0.33, 1.0, 0.08], halo: 0.09 }, name: 'Astro Fat', cls: 'very wide', minW: 3.0, maxW: 12.5, flow: 5.0, edge: 0.45, clog: 0.3, use: 'isot fillit, kantaa kauas' },
  { id: 'saato', pr: { core: [0.75, 0.4, 0.4], ring: [0.18, 1.0, 0.12], halo: 0.1 }, name: 'Säätö', cls: 'säädettävä', minW: 0.6, maxW: 8.0, flow: 1.6, edge: 0.6, clog: 0.5, dial: true, use: 'sivusäätö 1–5: kapea viiva – leveä pehmeä häivytys (Shift+Q/E)' },
  { id: 'calli', pr: { core: [0.86, 0.4, 0.7], ring: [0.04, 1.0, 0.1], halo: 0.1 }, name: 'Calligraphy', cls: 'calligraphy', minW: 1.2, maxW: 4.5, flow: 1.5, edge: 0.85, clog: 0.6, shape: 'flat', aspect: 0.3, use: 'viivan leveys riippuu suunnasta' },
];
// Adjustable cap: a side dial (1 = narrow and hard, 5 = wide and soft) blends a skinny-like and a soft fat-like nozzle.
const DIAL_A = { minW: 0.6, maxW: 2.2, flow: 0.6, edge: 0.85, core: [0.8, 0.36, 0.3], ring: [0.14, 0.95, 0.1], halo: 0.06 };
const DIAL_B = { minW: 3.2, maxW: 8.5, flow: 2.8, edge: 0.4, core: [0.66, 0.6, 0.1], ring: [0.14, 1.05, 0.4], halo: 0.18 };
const lerp = (a, b, t) => a + (b - a) * t, lerpA = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const DIAL_CACHE = {};
export function dialCap(n = 3) {
  n = Math.max(1, Math.min(5, Math.round(n)));
  if (DIAL_CACHE[n]) return DIAL_CACHE[n];
  const t = (n - 1) / 4, base = CAPS.find((c) => c.id === 'saato');
  return (DIAL_CACHE[n] = { ...base, dialN: n, minW: lerp(DIAL_A.minW, DIAL_B.minW, t), maxW: lerp(DIAL_A.maxW, DIAL_B.maxW, t), flow: lerp(DIAL_A.flow, DIAL_B.flow, t), edge: lerp(DIAL_A.edge, DIAL_B.edge, t),
    pr: { core: lerpA(DIAL_A.core, DIAL_B.core, t), ring: lerpA(DIAL_A.ring, DIAL_B.ring, t), halo: lerp(DIAL_A.halo, DIAL_B.halo, t) } });
}
export const CAP_BY_ID = Object.fromEntries(CAPS.map((c) => [c.id, c]));
for (const c of SECRET_CAPS) Object.defineProperty(CAP_BY_ID, c.id, { value: c, enumerable: false });

export const DIST_MIN = 2;   // cm
export const DIST_MAX = 60;  // cm

// Full line width (cm) for a cap at distance d (cm).
export function capWidth(cap, d) {
  const n = Math.max(0, (d - 2) / 38);
  if (n <= 1) return cap.minW + (cap.maxW - cap.minW) * n;
  return cap.maxW * (1 + (n - 1) * 0.9); // keeps widening past 40 cm
}
