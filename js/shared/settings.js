import { load, save } from './storage.js';

export const QUALITY = {
  matala: { ppc: 4, name: 'Matala (1600 × 800)' },
  normaali: { ppc: 6, name: 'Normaali (2400 × 1200)' },
  korkea: { ppc: 8, name: 'Korkea (3200 × 1600)' },
  ultra: { ppc: 10, name: 'Ultra (4000 × 2000, 4K-vienti)' },
};
export const FPS_CAPS = [30, 60, 120, 144, 165, 240, 0];
export const WALL_CM = { w: 400, h: 200 };

const DEFAULTS = {
  quality: 'normaali', renderScale: 1, fpsCap: 0, realism: 'aito', tempC: 18,
  fine: true, // "Hieno maali": the finer look of paint (js/render/compositor.js)
  showFps: false, distFav: [5, 20, 40], penMode: 'flow', wall: 'buff', writer: '',
  snap: { on: true, angle: true, masks: true, wall: true, grid: false, gridCm: 5 },
};
const VERSION = 1;

export function loadSettings() { return { ...DEFAULTS, ...load('settings', VERSION, {}) }; }
export function saveSettings(s) { save('settings', VERSION, s); }
