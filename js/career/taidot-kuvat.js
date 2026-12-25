// Drawn parts of the Taidot pages: ink stamps, pencil doodles and level dots. Pure SVG strings, no state (used by taidot-sivut.js).
import { el } from './ui.js';
import { SKILL_BY_ID, STAMPS } from './skills.js';

export const INK = ['', '#2a56a5', '#c2186b', '#14794a']; // blue, pink and green ink pads
const svg = (html, cls = '') => { const s = document.createElement('span'); s.className = cls; s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; };
// three dots: got ones in their ink, need = the level a mission asks for
export function pips(level, need = 0) {
  const p = el('span', 'taidot-pisteet'); p.setAttribute('role', 'img'); p.setAttribute('aria-label', `taso ${level}/3`);
  for (let n = 1; n <= 3; n++) { const i = el('i', `${n <= level ? 'on' : ''}${n > level && n <= need ? ' need' : ''}`); i.style.setProperty('--ink', INK[n]); p.append(i); }
  return p;
}
// the rubber stamp of a level. day: the city calendar, on: false draws the empty place in pencil. The ink wears a little, never the same way twice.
let uid = 0;
export function stamp(level, { on = true, day = null, seed = 0, size = 96, slam = false } = {}) {
  const words = STAMPS[level].toUpperCase().split(' '), two = words.length > 1, ink = INK[level], id = `tl${++uid}`, turn = on ? ((seed * 37 + level * 53) % 23) - 11 : 0;
  const lines = two ? [words[0], words.slice(1).join(' ')] : words, fs = (two ? 17 : words[0].length > 8 ? 16.5 : 21) * (on ? 1 : 0.86);
  const text = (fill) => lines.map((w, i) => `<text x="50" y="${two ? 47.5 + i * 15.5 : 50 + fs * 0.35}" font-size="${fs}" fill="${fill}">${w}</text>`).join('');
  const stars = Array.from({ length: level }, (_, i) => `<path transform="translate(${50 + (i - (level - 1) / 2) * 13} 23)" d="M0-5.6 1.6-1.8 5.6-1.6 2.5 1 3.5 5 0 2.8-3.5 5-2.5 1-5.6-1.6-1.6-1.8z"/>`).join('');
  const body = on
    ? `<defs><filter id="${id}" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${(seed * 7 + level) % 97}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.6" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></defs>
       <g filter="url(#${id})" fill="${ink}"><circle cx="50" cy="50" r="46" fill="none" stroke="${ink}" stroke-width="3.6"/><circle cx="50" cy="50" r="40.5" fill="none" stroke="${ink}" stroke-width="1.2"/><rect x="${two ? 5 : 2}" y="${two ? 31.5 : 37}" width="${two ? 90 : 96}" height="${two ? 36.5 : 26}" rx="2"/>${stars}${day != null ? `<text x="50" y="82" font-size="12.5">PÄIVÄ ${day + 1}</text>` : ''}${text('var(--paperi, #efe8d8)')}</g>`
    : `<g fill="none" stroke="currentColor" stroke-linecap="round" opacity=".62"><circle cx="50" cy="50" r="44" stroke-width="1.8" stroke-dasharray="5 7"/></g><g fill="currentColor" opacity=".78">${text('currentColor')}</g>`;
  const s = svg(`<svg viewBox="0 0 100 100" style="transform:rotate(${turn}deg)" text-anchor="middle">${body}</svg>`, `taidot-leima${on ? ' on' : ''}${slam ? ' isku' : ''}`);
  s.style.setProperty('--ink', ink); s.style.setProperty('--koko', `${size}px`); return s;
}

// one small pencil drawing for each skill, 120 × 84
const D = {
  purkki: '<path d="M44 30h26v44H44zM48 30v-7h18v7M53 23v-6h8v6"/><path d="M44 40h26M44 63h26M50 46v11M55 45v13" opacity=".6"/><path d="M52 14l-8-3M52 11l-6-6M52 17l-9 2" opacity=".7"/><g class="p"><circle cx="34" cy="9" r="1.4"/><circle cx="27" cy="15" r="1.1"/><circle cx="24" cy="6" r="1"/><circle cx="17" cy="12" r="1.3"/><circle cx="30" cy="22" r="1"/><circle cx="14" cy="20" r=".9"/></g>',
  viiva: '<path d="M10 18h98" stroke-width="3.4"/><path d="M10 42c22-24 36 22 56 0s30-6 42-2" stroke-width="3.4"/><path d="M10 68c14-1 60-3 98-1" stroke-width="3.4"/><path d="M8 26h3M110 26h3M8 50h3M110 50h3" opacity=".5"/>',
  taytto: '<path d="M20 12h80v60H20z"/><path d="M24 20h72M24 27h72M24 34h72M24 41h72M24 48h72" stroke-width="4.6" opacity=".55"/><path d="M24 57h40M24 64h22" stroke-width="4.6" opacity=".35"/><path d="M64 57l5 3M46 64l5 3" opacity=".7"/>',
  fade: '<path d="M18 12h84v60H18z"/><path d="M22 18h76M22 23h76M22 28h76" stroke-width="4" opacity=".75"/><path d="M22 34h76" stroke-width="3.4" opacity=".55" stroke-dasharray="9 3"/><path d="M22 41h76" stroke-width="3" opacity=".45" stroke-dasharray="5 5"/><path d="M22 48h76" stroke-width="2.6" opacity=".4" stroke-dasharray="3 7"/><path d="M22 55h76" stroke-width="2.4" opacity=".35" stroke-dasharray="1.5 10"/><path d="M26 63h70" stroke-width="2.2" opacity=".3" stroke-dasharray="1 15"/>',
  outline: '<path d="M30 70l18-56h16l20 56H68l-4-13H48l-4 13z" stroke-width="4.4" stroke-linejoin="round"/><path d="M52 44h9l-4.600-15z" stroke-width="3.400" stroke-linejoin="round"/><path d="M36 65l14-44M60 20l15 44" opacity=".28" stroke-width="6"/>',
  d3: '<path d="M28 18h14v18l16-18h17L56 39l21 27H60L42 44v22H28z" stroke-linejoin="round"/><path d="M42 18l8 7v5M75 18l8 7-19 21 21 27-8-7M85 73H68l-8-7M42 66l8 7H36l-8-7M50 73V54" stroke-linejoin="round" opacity=".75"/><path d="M45 69l5-9M70 70l6 0M80 26l-14 15" opacity=".5"/>',
  kirjain: '<path d="M12 14h96M12 70h96" opacity=".45" stroke-dasharray="4 4"/><path d="M12 42h96" opacity=".3" stroke-dasharray="2 5"/><path d="M22 70l12-56 12 56M27 50h14M58 14v56M58 14c20-2 20 26 0 26 24-2 24 32 0 30M102 22c-20-18-24 22-8 24 18 3 12 34-9 18" stroke-width="3.200" stroke-linecap="round"/>',
  pinta: '<path d="M14 14h92v56H14zM14 28h92M14 42h92M14 56h92M36 14v14M66 14v14M94 14v14M22 28v14M52 28v14M80 28v14M36 42v14M66 42v14M94 42v14M22 56v14M52 56v14M80 56v14" opacity=".62"/><path d="M58 8l-5 12 8 9-9 13 7 10-6 12 4 11" stroke-width="3"/>',
  valine: '<circle cx="36" cy="40" r="23"/><circle cx="36" cy="40" r="13"/><path d="M59 42c1 12-6 21-20 22h34l3-4 2 4 3-4" /><path d="M78 14h28v32H78z"/><path d="M92 20l3.200 6.600 7.200.8-5.300 5 1.400 7.100-6.500-3.500-6.500 3.500 1.400-7.100-5.300-5 7.200-.8z" opacity=".75"/>',
  erikois: '<path d="M22 58c8-52 20 14 30-18s22-22 24 2-12 30 24 10" stroke-width="5.400" opacity=".28"/><path d="M22 58c8-52 20 14 30-18s22-22 24 2-12 30 24 10" stroke-width="2"/><path d="M96 14v14M89 21h14M91.500 16.500l9 9M100.500 16.500l-9 9M24 12v8M20 16h8M66 66v8M62 70h8" opacity=".75"/>',
  sommittelu: '<path d="M12 10h96v64H12z"/><path d="M44 10v64M76 10v64M12 31h96M12 53h96" opacity=".35" stroke-dasharray="3 4"/><path d="M28 62c4-26 14-40 30-36s8 24 26 16" stroke-width="3.200"/><circle cx="76" cy="31" r="8" stroke-width="2.600"/>',
};
export const doodle = (id) => svg(`<svg viewBox="0 0 120 84" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${D[id] || ''}</svg>`, `taidot-luonnos l-${SKILL_BY_ID[id] ? id : 'muu'}`);
