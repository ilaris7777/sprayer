// Secret paints and caps as plain data. palette.js and caps.js make them resolvable by id (so saves, belts, the gallery and
// replays always work), but never list them: a paint or cap comes to the shop, the palette and the cap strip only when it has
// been found (js/secrets/maalit-tyokalut.js). No DOM here, and no import of palette.js or caps.js: they import this file.
import { PAINTS } from '../data/paints.js';
import { hexToRgb, hslToHex } from '../shared/color.js';

const lerp = (a, b, t) => a + (b - a) * t;
const toHex = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

// ---------- paint types: own lines with the engine's existing finishes (0 matte, 1 gloss, 3 neon) ----------
// Not enumerable, so lists of paint lines (the help page) stay as they were.
export const SECRET_PAINTS = {
  sakka: { id: 'sakka', name: 'Pohjasakka', finish: 0, pressure: 0.85, cover: 1.05, dotAlpha: 1.0, drip: 1.15, dryTau: 17, note: 'monen purkin viimeiset tipat, matta ja sameaa' },
  betoni: { id: 'betoni', name: 'Kivisatama', finish: 1, pressure: 0.85, cover: 1.0, dotAlpha: 0.95, drip: 0.9, dryTau: 15, note: 'sama harmaa kuin kaupungissa, kiiltää vasta sivuvalossa' },
  liitu: { id: 'liitu', name: 'Liitu', finish: 0, pressure: 0.62, cover: 0.82, dotAlpha: 0.72, drip: 0.12, dryTau: 5, note: 'pölyävä matta, ei juuri valu, kuivuu heti' },
  nimeton: { id: 'nimeton', name: 'Ei etikettiä', finish: 1, pressure: 1.0, cover: 1.2, dotAlpha: 1.05, drip: 1.0, dryTau: 15, note: 'kukaan ei tiedä, kuka tämän on tehnyt' },
  revontuli: { id: 'revontuli', name: 'Revontuli', finish: 3, pressure: 0.85, cover: 0.85, dotAlpha: 0.85, drip: 0.85, dryTau: 13, note: 'sävy vaihtuu viivan matkalla' },
  kingi: { id: 'kingi', name: 'Vanha satsi', finish: 1, pressure: 0.95, cover: 1.35, dotAlpha: 1.05, drip: 1.1, dryTau: 18, note: 'paksua ja vanhaa, satsi jota kukaan ei kirjannut' },
};
for (const [k, value] of Object.entries(SECRET_PAINTS)) if (!PAINTS[k]) Object.defineProperty(PAINTS, k, { value, enumerable: false, configurable: true, writable: true });

// ---------- Pohjasakka: what is left when the last drops of many cans are poured together ----------
// The colour depends on the emptied cans, so the possible mixes are a fixed set of muddy tones with ids that never change.
const HUE_WORDS = ['tiili', 'ruoste', 'sinappi', 'oliivi', 'sammal', 'havu', 'lampi', 'myrsky', 'yö', 'mustikka', 'marja', 'puolukka'];
const SATS = [9, 22, 38], LIGHTS = [20, 31, 42, 54], LIGHT_WORDS = ['syvä ', 'tumma ', '', 'vaalea '];
const first = (t) => t[0].toUpperCase() + t.slice(1);
const sakkaId = (h, s, l) => `ss-ps-${h}-${s}-${l}`;
const SAKKA = [];
for (let h = 0; h < 12; h++) for (let s = 0; s < SATS.length; s++) for (let l = 0; l < LIGHTS.length; l++) {
  SAKKA.push({ id: sakkaId(h, s, l), code: `P-${h + 1}${'abc'[s]}${l + 1}`, name: first(LIGHT_WORDS[l] + HUE_WORDS[h]), family: 'Ruskea', hex: hslToHex(h * 30 + 8, SATS[s], LIGHTS[l]), type: 'sakka', secret: 'pohjasakka' });
}
const lin = (v) => ((v / 255) <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const srgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
// Paint mixes darker than light does: halfway between the mean and the geometric mean of the emptied colours.
export function mixRgb(hexes) {
  const n = hexes.length || 1, out = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    let a = 0, g = 0;
    for (const h of hexes) { const v = lin(hexToRgb(h)[k]); a += v; g += Math.log(Math.max(0.004, v)); }
    out[k] = srgb(0.5 * (a / n) + 0.5 * Math.exp(g / n));
  }
  return out;
}
function hslOf([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 1e-6) return [0, 0, l * 100];
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, (d / (1 - Math.abs(2 * l - 1))) * 100, l * 100];
}
const nearest = (list, v) => list.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(list[b] - v) ? i : b), 0);
// the mix of these emptied colours (hex codes) as the id of a Pohjasakka paint
export function sakkaOf(hexes) {
  const [h, s, l] = hslOf(mixRgb(hexes.length ? hexes : ['#6b6256']));
  return sakkaId(Math.round(((h - 8 + 360) % 360) / 30) % 12, nearest(SATS, s * 0.75), nearest(LIGHTS, l));
}

// ---------- the other paints ----------
const LIITU = [
  { id: 'ss-liitu-v', name: 'Liitu valkoinen', hex: '#eceade' }, { id: 'ss-liitu-k', name: 'Liitu keltainen', hex: '#efd98a' },
  { id: 'ss-liitu-s', name: 'Liitu sininen', hex: '#9fc3dc' }, { id: 'ss-liitu-p', name: 'Liitu pinkki', hex: '#e8a9b8' },
].map((c, i) => ({ code: `L-${i + 1}`, family: 'Liitu', type: 'liitu', secret: 'liitu', ...c }));
const NIMETON = ['#c5b4ea', '#ff9d78', '#78d6ba', '#b5482a', '#5b86ad', '#d98cae', '#a9c552', '#e0b45a']
  .map((hex, i) => ({ id: `ss-nimeton-${i}`, code: '?', name: 'Nimetön purkki', family: 'Löydetyt', hex, type: 'nimeton', secret: 'nimeton' }));
// a new career finds another colour, the same career always the same one
export function namelessOf(created) {
  let h = 2166136261; for (const ch of String(created || 0)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return NIMETON[(h >>> 0) % NIMETON.length].id;
}
const KINGI = {
  crew: { name: 'Vanhan kingin yö', hex: '#26357a' }, muraali: { name: 'Vanhan kingin savi', hex: '#bf5a33' }, valo: { name: 'Vanhan kingin lamppu', hex: '#ffb731' },
  puhdas: { name: 'Vanhan kingin sammal', hex: '#5d7a4a' }, muu: { name: 'Vanhan kingin kulta', hex: '#d2a02c' },
};
const KINGIT = Object.entries(KINGI).map(([k, c], i) => ({ id: `ss-kingi-${k}`, code: `K-${i}`, family: 'Löydetyt', type: 'kingi', secret: 'kinginPurkki', ...c }));
export const kingCanOf = (route) => `ss-kingi-${KINGI[route] ? route : 'muu'}`;

const BETONI = { id: 'ss-betoni', code: 'KS-1', name: 'Betoniharmaa', family: 'Ruskea', hex: '#95938d', type: 'betoni', secret: 'betoniharmaa' }; // the bare concrete of the city's walls

// ---------- Revontuli: the shade moves along the line. The engine asks for the colour on every tick, so a getter is enough ----------
const AURORA = ['#3df29a', '#2fe0c6', '#38b9f2', '#7f7bff', '#c05cf0', '#7f7bff', '#38b9f2', '#2fe0c6'].map(hexToRgb), STEP = 17; // cm from one shade to the next
export function auroraRgb(cm = 0) {
  const u = (Math.max(0, cm) / STEP) % AURORA.length, i = Math.floor(u), t = u - i, s = t * t * (3 - 2 * t), a = AURORA[i], b = AURORA[(i + 1) % AURORA.length];
  return [0, 1, 2].map((k) => lerp(a[k], b[k], s));
}
let reach = () => 0; // cm painted so far in the live stroke, set by maalit-tyokalut.js
export const setAuroraReach = (fn) => { reach = fn; };
const REVONTULI = { id: 'ss-revontuli', code: 'R-0', name: 'Revontuli', family: 'Löydetyt', rgbAt: auroraRgb, get hex() { return toHex(auroraRgb(reach())); }, type: 'revontuli', secret: 'revontuli' };

export const SECRET_COLORS = [...SAKKA, BETONI, ...LIITU, ...NIMETON, REVONTULI, ...KINGIT];
export const isSecretColor = (id) => typeof id === 'string' && id.startsWith('ss-');

// ---------- caps ----------
export const SECRET_CAPS = [
  { id: 'ss-proto', pr: { core: [0.9, 0.34, 0.5], ring: [0.09, 0.9, 0.07], halo: 0.015 }, name: 'Prototyyppi', cls: 'numero nolla', minW: 0.5, maxW: 2.2, flow: 0.55, edge: 0.95, clog: 0.7, use: 'terävin viiva, jonka tehdas on tehnyt', secret: 'prototyyppi' },
  { id: 'ss-sulka', pr: { core: [0.9, 0.4, 0.78], ring: [0.03, 1.0, 0.1], halo: 0.06 }, name: 'Sulkacap', cls: 'käsin leikattu', minW: 1.6, maxW: 6.2, flow: 1.6, edge: 0.9, clog: 0.6, shape: 'flat', aspect: 0.15, use: 'ohut sivulle, leveä alas', secret: 'sulkacap' },
];
// shop numbers: price of a can by line, price and life of a cap (set into economy.js by maalit-tyokalut.js)
export const SECRET_CAN_PRICE = { sakka: 4.9, betoni: 7.9, liitu: 6.4, nimeton: 4.0, revontuli: 14.9, kingi: 9.9 };
export const SECRET_CAP_SHOP = { 'ss-proto': { price: 3, life: 1100 }, 'ss-sulka': { price: 4, life: 1600 } };
