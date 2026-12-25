// The drawing of the studio: a cross-section of the old pumping station of Haarala as one SVG. Rooms the player has are lit and show
// real things (the cans of the backpack on the shelf, the emulsions on the table, the best work on the wall); the next one is dim with
// a price, the rest are dark. Only strings: pajanakyma.js puts it on the screen and listens to [data-room].
import { COLOR_BY_ID } from '../data/palette.js';
import { TIERS, tierOf, works, shown, tinOf, potColors } from './paja.js';
import { fmtMoney } from './economy.js';

const R = { // inside of each room: path, middle, where the name goes
  1: { d: 'M428 234H564V330H428Z', x: 496, y: 282, tx: 434, ty: 240 },
  2: { d: 'M36 234H416V330H36Z', x: 226, y: 282, tx: 42, ty: 240 },
  3: { d: 'M352 104H564V218H352Z', x: 458, y: 161, tx: 358, ty: 110 },
  4: { d: 'M36 218V102L186 49L336 102V218Z', x: 186, y: 146, tx: 42, ty: 106 },
};
const rect = (x, y, w, h, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${more}/>`;
const line = (d, s, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" ${more}/>`;
const pic = (w, x, y, ww, hh) => (/^data:image\//.test(w?.thumb || '') ? `<image href="${w.thumb}" x="${x}" y="${y}" width="${ww}" height="${hh}" preserveAspectRatio="xMidYMid slice"/>` : '');
const tape = (x, y, r = -20) => `<rect x="${x - 9}" y="${y - 3}" width="18" height="6" fill="#e2d09e" opacity=".9" transform="rotate(${r} ${x} ${y})"/>`;
const lamp = (x, y0, len, r = 62) => `${line(`M${x} ${y0}V${y0 + len}`, '#171412', 1.5)}<path d="M${x - 9} ${y0 + len + 7}L${x - 4} ${y0 + len}H${x + 4}L${x + 9} ${y0 + len + 7}Z" fill="#23201d"/><circle class="tal-glow" cx="${x}" cy="${y0 + len + 10}" r="${r}" fill="url(#tpWarm)"/><circle cx="${x}" cy="${y0 + len + 8}" r="2.6" fill="#fff3cf"/>`;

function closet(career) { // the shelf holds the player's own cans, up to 32 of them
  const cans = career.d.inv.cans.slice().sort((a, b) => (a.colorId < b.colorId ? -1 : 1)).slice(0, 32); let s = `${rect(428, 234, 136, 96, 'url(#tpWood)')}`;
  s += lamp(496, 234, 6, 78);
  for (const y of [282, 312]) s += rect(436, y, 120, 4, '#2a1d13') + rect(440, y + 4, 3, 8, '#2a1d13') + rect(549, y + 4, 3, 8, '#2a1d13');
  cans.forEach((c, i) => { const x = 439 + (i % 16) * 7.2, y = i < 16 ? 266 : 296, hex = COLOR_BY_ID[c.colorId]?.hex || '#888'; s += rect(x, y, 5.6, 16, hex, 'rx="1.4" stroke="#0009" stroke-width=".7"') + rect(x + 1.6, y - 3, 2.4, 3, '#dedad0') + rect(x + 0.9, y + 1.5, 1.1, 12, '#fff5'); });
  if (!cans.length) s += '<text x="496" y="300" class="tal-ghost">hylly odottaa</text>';
  return s;
}
function workshop(career, t) { // the long practice wall, three lamps and the coffee tin by the door
  const w = t >= 4 ? works(career)[1] : shown(career), tin = t >= 2 ? tinOf(career) : 0;
  let s = rect(36, 234, 380, 96, '#4b443d') + rect(52, 246, 322, 74, 'url(#tpConcrete)') + rect(52, 246, 322, 74, 'none', 'stroke="#2b2724" stroke-width="2"');
  s += line('M132 246V320M213 246V320M294 246V320', '#5f5a52', 1);
  s += '<path d="M62 312c10-26 14-40 26-40s4 34 16 34 8-28 20-30" fill="none" stroke="#ff2d95" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M310 262c12 4 22 2 30-8M308 300c18 8 40 6 56-10" fill="none" stroke="#17b0c4" stroke-width="4" stroke-linecap="round" opacity=".55"/>';
  if (w) s += pic(w, 143, 249, 140, 68) + tape(146, 250, -30) + tape(281, 316, -30);
  s += lamp(100, 234, 5) + lamp(213, 234, 5) + lamp(330, 234, 5);
  s += '<ellipse cx="196" cy="327" rx="12" ry="2" fill="#1b1917"/>' + rect(382, 268, 26, 62, '#2a2420', 'stroke="#171412" stroke-width="1.5"') + '<circle cx="402" cy="300" r="1.8" fill="#e2d09e"/>';
  s += rect(352, 312, 18, 3, '#8a6a48') + line('M355 315V330M367 315V330', '#8a6a48', 2) + rect(355, 299, 12, 13, '#b5382f', 'rx="1.5"') + rect(355, 303, 12, 4, '#f1eee6');
  if (tin > 0) s += '<g class="tal-coin"><circle cx="359" cy="298" r="2.4" fill="#ffe14d"/><circle cx="363.5" cy="297" r="2.4" fill="#f0b93a"/></g>';
  return s;
}
function lab(career) { // north light, the colour wheel, the emulsions in jars and the filling machine
  const pots = potColors(career).slice(0, 7), ghosts = Math.max(0, 5 - pots.length);
  let s = rect(352, 104, 212, 114, '#39434a') + rect(440, 114, 112, 56, 'url(#tpNorth)') + line('M440 114H552V170H440ZM468 114V170M496 114V170M524 114V170M440 142H552', '#20282d', 3);
  s += '<path d="M440 170H552L520 218H372Z" fill="#d7ecf8" opacity=".13"/>';
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, b = ((i + 1) * Math.PI) / 6, x = 402, y = 146, r = 19; s += `<path d="M${x} ${y}L${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}A${r} ${r} 0 0 1 ${(x + r * Math.cos(b)).toFixed(1)} ${(y + r * Math.sin(b)).toFixed(1)}Z" fill="hsl(${i * 30} 72% 56%)"/>`; }
  s += '<circle cx="402" cy="146" r="7" fill="#39434a"/>' + rect(362, 192, 192, 5, '#9a7850') + line('M370 197V218M546 197V218', '#6d5337', 4);
  const jar = (i, f, o) => { const x = 368 + i * 17; return rect(x, 175, 13, 17, '#dfeaf022', 'rx="2.5" stroke="#cfe0ea88" stroke-width="1"') + (o ? rect(x + 1, 175 + 17 * (1 - o), 11, 17 * o - 1, f, 'rx="1.5"') : '') + rect(x + 1.5, 172, 10, 3, '#c9b98a'); };
  pots.forEach((p, i) => { s += jar(i, COLOR_BY_ID[p.id]?.hex || '#888', Math.min(0.95, 0.35 + p.ml / 1600)); }); for (let i = 0; i < ghosts; i++) s += jar(pots.length + i, '', 0);
  s += rect(504, 162, 30, 30, '#6c777d', 'rx="3"') + rect(510, 174, 18, 18, '#262c30') + rect(515, 177, 7, 15, '#cfcabd', 'rx="1.5"') + line('M519 162V152L536 145', '#c9c3b5', 3) + '<circle cx="537" cy="144.500" r="3.500" fill="#ff2d95"/>';
  return s;
}
function hall(career, t) { // the pump hall: the last wall of the house, own scaffolds with blue tape, people after the opening
  const w = shown(career), s0 = career.d.studio || {};
  let s = `<path d="${R[4].d}" fill="url(#tpHall)"/>` + line('M36 104H336M36 104L186 62L336 104M111 104V84M186 104V62M261 104V84M111 104L186 62M261 104L186 62', '#191615', 3);
  s += rect(92, 116, 176, 90, '#6b655c', 'stroke="#1c1918" stroke-width="3"') + (w ? pic(w, 94, 118, 172, 86) : '<path d="M112 188c14-40 26-58 44-58s6 50 24 50 14-40 34-44 20 14 32 6" fill="none" stroke="#8a8378" stroke-width="6" stroke-linecap="round"/>');
  for (const x of [128, 232]) s += `<path class="tal-beam" d="M${x} 106L${x - 34} 206H${x + 34}Z" fill="url(#tpBeam)"/>` + rect(x - 6, 101, 12, 7, '#23201d', 'rx="2"');
  s += '<path d="M46 210V176a13 13 0 0 1 26 0v34Z" fill="#2f5a52"/><circle cx="59" cy="184" r="9" fill="#24453f" stroke="#5d8a80" stroke-width="2"/><path d="M59 163V112M72 194H86V210" fill="none" stroke="#2f5a52" stroke-width="6"/>';
  s += line('M284 122V210M324 122V210M284 150H324M284 180H324M284 150L324 122M284 180L324 150M284 210L324 180', '#c9c3b5', 1.8);
  for (const [x, y] of [[284, 150], [324, 150], [284, 180], [324, 180]]) s += rect(x - 3, y - 4, 6, 8, '#2f86e0');
  s += rect(36, 210, 300, 8, '#1a1716');
  if (s0.party) for (const [i, x] of [112, 128, 149, 186, 201, 226, 244].entries()) { const h = 20 + ((i * 7) % 9); s += `<path d="M${x - 6} 212V${212 - h + 6}a6 6 0 0 1 12 0V212Z" fill="#100e0e"/><circle cx="${x}" cy="${212 - h - 2}" r="4.200" fill="#100e0e"/>`; }
  return s;
}
const DRAW = { 1: closet, 2: workshop, 3: lab, 4: hall };
const lock = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M-6 -2V-7a6 6 0 0 1 12 0V-2" fill="none" stroke="${c}" stroke-width="2.600"/><rect x="-9" y="-2" width="18" height="14" rx="2.500" fill="${c}"/><circle cx="0" cy="5" r="2.200" fill="#141417"/></g>`;
const key = (x, y, c) => `<g transform="translate(${x} ${y}) rotate(-28)"><circle cx="-9" cy="0" r="6.500" fill="none" stroke="${c}" stroke-width="3.400"/><path d="M-2.500 0H15M9 0V6M14 0V5" fill="none" stroke="${c}" stroke-width="3.400" stroke-linecap="round"/></g>`;

export function planSvg(career, { sel = 0, still = false } = {}) {
  const t = tierOf(career), ch = career.d.chapter;
  let s = `<svg class="tal-svg" viewBox="0 0 600 372" role="group" aria-label="Haaralan vanha pumppaamo, poikkileikkaus"><defs>
<linearGradient id="tpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1220"/><stop offset=".55" stop-color="#231f31"/><stop offset="1" stop-color="#4a2f3b"/></linearGradient>
<radialGradient id="tpWarm"><stop offset="0" stop-color="#ffdf9a" stop-opacity=".62"/><stop offset=".45" stop-color="#ffc562" stop-opacity=".2"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<linearGradient id="tpNorth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dceefa"/><stop offset="1" stop-color="#84abc9"/></linearGradient>
<linearGradient id="tpHall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2524"/><stop offset="1" stop-color="#5d4a3a"/></linearGradient>
<linearGradient id="tpBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0c4" stop-opacity=".5"/><stop offset="1" stop-color="#fff0c4" stop-opacity="0"/></linearGradient>
<linearGradient id="tpConcrete" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a857b"/><stop offset=".5" stop-color="#9d978c"/><stop offset="1" stop-color="#807b72"/></linearGradient>
<linearGradient id="tpWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d5239"/><stop offset="1" stop-color="#4a3726"/></linearGradient>
<pattern id="tpBrick" width="22" height="12" patternUnits="userSpaceOnUse"><rect width="22" height="12" fill="#5a3a30"/><path d="M0 0H22M0 6H22M5 0V6M16 6V12" stroke="#40281f" stroke-width="1.300" fill="none"/></pattern>
<pattern id="tpHatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" stroke="#ffffff12" stroke-width="3" fill="none"/></pattern></defs>`;
  s += '<rect width="600" height="372" fill="url(#tpSky)"/><circle cx="536" cy="34" r="13" fill="#f3e9cf"/><circle cx="541" cy="30" r="12" fill="#14182a"/>';
  for (const [x, y] of [[36, 24], [82, 46], [118, 16], [262, 22], [334, 40], [384, 18], [420, 44], [486, 14], [572, 62]]) s += `<circle cx="${x}" cy="${y}" r="1.100" fill="#e9e2d0" opacity=".7"/>`;
  s += '<path d="M392 92V70H410V60H432V92ZM446 92V58l-8-4V34q20-13 40 0V54l-8 4V92ZM486 92V74H512V66H530V92Z" fill="#1c1a27"/>'; // roofs and the water tower far away
  s += '<path d="M22 340V93L186 34L350 93H578V340Z" fill="url(#tpBrick)" stroke="#120f0f" stroke-width="3"/><path d="M12 99L186 36L352 96H586" fill="none" stroke="#1d1a1b" stroke-width="8" stroke-linejoin="round"/>';
  s += rect(300, 34, 20, 44, 'url(#tpBrick)', 'stroke="#120f0f" stroke-width="2"') + rect(297, 30, 26, 6, '#1d1a1b');
  for (const n of [4, 3, 2, 1]) {
    const r = R[n], x = TIERS[n], own = t >= n, next = n === t + 1, soon = next && ch >= x.chapter, state = own ? 'own' : soon ? 'next' : 'shut';
    s += `<g class="tal-room ${state}${sel === n ? ' sel' : ''}" data-room="${n}"${still ? '' : ` role="button" tabindex="0" aria-pressed="${sel === n}" aria-label="${x.name}, ${own ? 'oma' : soon ? `avain ${fmtMoney(x.price)}` : 'kiinni'}"`}>`;
    s += `<g${own ? '' : ` class="tal-dim"`}>${DRAW[n](career, t)}</g>`;
    if (!own) s += `<path d="${r.d}" fill="#0c0c10" opacity="${soon ? 0.6 : 0.8}"/><path d="${r.d}" fill="url(#tpHatch)"/>`;
    s += `<path class="tal-edge" d="${r.d}" fill="none" stroke="#120f0f" stroke-width="3"/>`;
    if (own) s += `<g transform="rotate(-1.500 ${r.tx} ${r.ty})">${rect(r.tx, r.ty, 12 + x.name.length * 6.1, 15, '#e2d09e')}<text x="${r.tx + 6}" y="${r.ty + 11.5}" class="tal-name">${x.name}</text></g>`;
    else s += (soon ? key(r.x, r.y - 15, '#ff2d95') : lock(r.x, r.y - 18, '#8f8c95')) + `<text x="${r.x}" y="${r.y + 13}" class="tal-lname">${x.name}</text><text x="${r.x}" y="${r.y + 28}" class="tal-lsub">${soon ? fmtMoney(x.price) : ch < x.chapter ? `Luku ${x.chapter} · ${fmtMoney(x.price)}` : `Ensin ${TIERS[n - 1].name.toLowerCase()}`}</text>`;
    s += '</g>';
  }
  // the ground, the old main under it and Kerttu's bucket by the back door
  s += rect(0, 340, 600, 32, '#17131a') + line('M0 340H600', '#3b2c33', 2) + line('M0 358H238V340M600 356H470V340', '#2b3a44', 7) + line('M0 356H238M600 354H470', '#46606e', 1.5);
  return `${s}</svg>`;
}
