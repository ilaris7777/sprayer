// One career slot as a file, so a career can be moved to another computer or kept somewhere safe.
// The file is plain JSON. Reading it never runs anything from it: every value is checked and copied into fresh objects.
import { validCareer } from './kopiot.js';
import { CAREER_V } from '../career/state.js';
import { RANKS } from '../career/economy.js';
import { COLOR_BY_ID } from '../data/palette.js';

export const MAX_BYTES = 8e6; // a long career with its wall pictures is well under one megabyte
const GAME = 'Sprayer 6500', KIND = 'ura', FORMAT = 1;

// tells a damaged or cut file from a whole one (not a secret, only a checksum)
export function checksum(text) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}

export function careerToText(d, now = new Date()) {
  const ura = JSON.parse(JSON.stringify(d));
  return JSON.stringify({ peli: GAME, laji: KIND, muoto: FORMAT, versio: CAREER_V, tag: ura.tag, viety: now.toISOString(), tarkiste: checksum(JSON.stringify(ura)), ura });
}
export function careerFileName(d, now = new Date()) {
  const tag = String(d.tag || 'ura').normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '').toLowerCase() || 'ura', p = (n) => String(n).padStart(2, '0');
  return `sprayer6500-ura-${tag}-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

const NEVER = new Set(['__proto__', 'constructor', 'prototype']);
const IMAGE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, ADDRESS = /^\s*(?:(?:javascript|vbscript|data|blob|file|https?|ftp):|\/\/)/i;
class Bad extends Error {}
// a deep copy with only plain JSON values in it; addresses are dropped, so a file cannot make the game fetch anything
function copy(v, st, depth = 0) {
  if (++st.n > 400000 || depth > 16) throw new Bad('liian iso');
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Bad('luku'); return v; }
  if (typeof v === 'string') return v.length > 600000 || (ADDRESS.test(v) && !IMAGE.test(v)) ? '' : v;
  if (Array.isArray(v)) return v.map((x) => copy(x, st, depth + 1));
  const o = {}; for (const k of Object.keys(v)) if (!NEVER.has(k)) o[k] = copy(v[k], st, depth + 1);
  return o;
}
const between = (n, a, b) => Number.isFinite(n) && n >= a && n <= b;

// → { ok: true, d } or { ok: false, why } with a sentence for the player
export function readCareer(text) {
  const no = (why) => ({ ok: false, why });
  if (typeof text !== 'string' || !text.trim()) return no('Tiedosto on tyhjä.');
  if (text.length > MAX_BYTES) return no('Tiedosto on liian iso uratiedostoksi.');
  let o; try { o = JSON.parse(text); } catch { return no('Tiedosto on vioittunut tai se ei ole uratiedosto.'); }
  if (!o || typeof o !== 'object' || o.peli !== GAME || o.laji !== KIND || !o.ura) return no('Tämä ei ole Sprayer 6500:n uratiedosto.');
  if (!(o.muoto <= FORMAT) || !(o.versio <= CAREER_V)) return no('Tiedosto on uudemmasta pelistä. Päivitä peli ensin ja yritä sitten uudelleen.');
  if (o.tarkiste !== checksum(JSON.stringify(o.ura))) return no('Tiedosto on muuttunut tai jäänyt vajaaksi. Vie ura uudestaan ja kokeile sitä tiedostoa.');
  let d; try { d = copy(o.ura, { n: 0 }); } catch { return no('Tiedoston sisältö ei kelpaa uraksi.'); }
  if (!validCareer(d) || !between(d.money, 0, 1e7) || !between(d.rep, 0, 1e7) || !Number.isInteger(d.rank) || !between(d.rank, 0, RANKS.length - 1) || !Number.isInteger(d.chapter) || !between(d.chapter, 1, 99)) return no('Tiedoston sisältö ei kelpaa uraksi.');
  const paint = [...d.inv.cans, ...d.inv.pots];
  if (!paint.every((c) => c && typeof c.id === 'string' && between(c.ml, 0, 1e5))) return no('Tiedoston sisältö ei kelpaa uraksi.');
  if (!paint.every((c) => Object.hasOwn(COLOR_BY_ID, c.colorId))) return no('Repussa on värejä, joita tämä peli ei tunne. Päivitä peli ensin ja yritä sitten uudelleen.');
  d.tag = d.tag.replace(/[\u0000-\u001f\u007f]/g, '').trim().toUpperCase().slice(0, 12) || 'TOY';
  return { ok: true, d };
}
