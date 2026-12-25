import { hslToHex } from '../shared/color.js';
import { SECRET_COLORS } from '../secrets/maalit-varit.js'; // secret paints: always resolvable by id, never listed in PALETTE

// 64 colours: 12 families x 4 steps, 8 greys, 4 neon, 2 metal, 2 candy.
const FAMILIES = [
  ['Keltainen', 50, 95], ['Oranssi', 28, 95], ['Punainen', 2, 80], ['Pinkki', 335, 78],
  ['Violetti', 285, 55], ['Indigo', 245, 55], ['Sininen', 212, 80], ['Turkoosi', 188, 70],
  ['Petrooli', 168, 60], ['Vihreä', 135, 55], ['Lime', 82, 65], ['Ruskea', 24, 45],
];
const STEPS = [['vaalea', 80], ['perus', 56], ['tumma', 38], ['syvä', 22]];

export const PALETTE = [];
let n = 101;
for (const [fam, h, s] of FAMILIES) {
  for (const [st, l] of STEPS) {
    const sat = st === 'vaalea' ? s * 0.85 : st === 'syvä' ? s * 0.8 : s;
    PALETTE.push({ id: `c${n}`, code: `S-${n}`, name: `${fam} ${st}`, family: fam, hex: hslToHex(h, sat, l), type: 'std' });
    n++;
  }
}
const GREYS = ['#0c0c0d', '#262628', '#45464a', '#67696d', '#8d8f93', '#b4b5b8', '#dadad8', '#f7f6f2'];
const GREY_NAMES = ['Musta', 'Grafiitti', 'Tummanharmaa', 'Betoni', 'Harmaa', 'Vaaleanharmaa', 'Luunvalkoinen', 'Valkoinen'];
GREYS.forEach((hex, i) => PALETTE.push({ id: `g${i}`, code: `S-${200 + i}`, name: GREY_NAMES[i], family: 'Harmaat', hex, type: 'std' }));
PALETTE.push(
  { id: 'n0', code: 'N-1', name: 'Neon keltainen', family: 'Neon', hex: '#e9ff1f', type: 'neon' },
  { id: 'n1', code: 'N-2', name: 'Neon oranssi', family: 'Neon', hex: '#ff6a13', type: 'neon' },
  { id: 'n2', code: 'N-3', name: 'Neon pinkki', family: 'Neon', hex: '#ff2d95', type: 'neon' },
  { id: 'n3', code: 'N-4', name: 'Neon vihreä', family: 'Neon', hex: '#3dff2a', type: 'neon' },
  { id: 'm0', code: 'M-1', name: 'Kromi', family: 'Metalli', hex: '#cfd3d8', type: 'chrome' },
  { id: 'm1', code: 'M-2', name: 'Kulta', family: 'Metalli', hex: '#d8ac3a', type: 'chrome' },
  { id: 'k0', code: 'C-1', name: 'Candy punainen', family: 'Candy', hex: '#c8102e', type: 'candy' },
  { id: 'k1', code: 'C-2', name: 'Candy sininen', family: 'Candy', hex: '#1f4fd1', type: 'candy' },
);
export const COLOR_BY_ID = Object.fromEntries(PALETTE.map((c) => [c.id, c]));
for (const c of SECRET_COLORS) Object.defineProperty(COLOR_BY_ID, c.id, { value: c, enumerable: false });

// Paint type for a colour: special colours force their type; standard ones use the chosen line.
export function paintTypeFor(color, line) {
  return color.type === 'std' ? line : color.type;
}
