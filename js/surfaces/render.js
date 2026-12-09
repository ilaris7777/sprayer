import { makeNoise } from '../shared/noise.js';
import { makeCanvas, seeded, range, pick, clamp, pipe, box, grille, windowFeature, crack, weather, text, HOT } from './kit.js';

// House end wall with render (rappaus): roughcast or smooth plaster in a
// facade colour, concrete plinth, and details writers love to use: a window,
// a downpipe, a vent grille and an electrical cabinet.
const FACADE = [[0.86, 0.82, 0.72], [0.78, 0.7, 0.55], [0.62, 0.66, 0.62], [0.8, 0.62, 0.5], [0.7, 0.72, 0.76], [0.88, 0.86, 0.82], [0.66, 0.52, 0.42]];
export const render = {
  id: 'render', name: 'Rapattu pääty', group: 'Kivi ja rappaus',
  params: { rough: 0.3, absorb: 0.35, dripMul: 0.9, heightCm: 0.35, bleed: 0.1, metal: 0 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x4e7d), { noise, fbm } = makeNoise(seed + 61);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const col = pick(rng, FACADE), rough = rng() < 0.6, plinth = range(rng, 22, 45);
    c.all((i, xc, yc) => {
      const n = fbm(xc * 0.02, yc * 0.02, 4) - 0.5, fine = noise(xc * 7, yc * 7) - 0.5, grit = noise(xc * 18, yc * 18) - 0.5;
      if (yc > Hc - plinth) {
        const k = 0.5 + n * 0.08 + fine * 0.05 + grit * 0.04;
        c.set(i, k, k * 0.99, k * 0.97); c.height[i] = 0.5 + fine * 0.2;
        if (Math.abs(yc - (Hc - plinth)) < 1) { c.mul(i, 0.8); c.height[i] = 0.9; c.hot[i] = HOT.edge; }
        return;
      }
      const k = 1 + n * 0.12 + (rough ? fine * 0.1 + grit * 0.08 : fine * 0.03 + grit * 0.02);
      c.set(i, col[0] * k, col[1] * k, col[2] * k);
      c.height[i] = 0.5 + (rough ? fine * 0.5 + grit * 0.4 : fine * 0.1);
    });
    // patch repairs in a slightly different shade
    for (let p = 0; p < 1 + Math.floor(rng() * 3); p++) {
      const px = rng() * Wc, py = rng() * (Hc - plinth - 40), pw = range(rng, 20, 70), ph = range(rng, 15, 50), d = range(rng, -0.08, 0.06);
      c.rect(px, py, px + pw, py + ph, (i, xc, yc) => { const e = (noise(xc * 0.3 + p, yc * 0.3) - 0.5) * 6; if (xc > px + e && xc < px + pw - e && yc > py + e && yc < py + ph - e) c.add(i, d); });
    }
    // details: choose 2–4 of them, keep them apart
    const used = [];
    const free = (x0, x1) => used.every(([a, b]) => x1 < a - 15 || x0 > b + 15);
    const tryPlace = (w, fn) => { for (let t = 0; t < 20; t++) { const x0 = range(rng, 10, Wc - w - 10); if (free(x0, x0 + w)) { used.push([x0, x0 + w]); fn(x0); return; } } };
    if (rng() < 0.75) tryPlace(range(rng, 70, 110), (x0) => {
      const w = used[used.length - 1][1] - x0, y0 = range(rng, -20, 20), h = range(rng, 90, 120);
      windowFeature(c, { x0, y0, x1: x0 + w, y1: y0 + h, frame: pick(rng, [[0.9, 0.9, 0.88], [0.25, 0.22, 0.2], [0.5, 0.15, 0.12]]), bars: rng() < 0.6 ? 1 : 0, noise });
    });
    if (rng() < 0.8) tryPlace(14, (x0) => pipe(c, { x: x0 + 7, y0: -5, y1: Hc - plinth + 10, r: 5, col: pick(rng, [[0.5, 0.5, 0.52], [0.28, 0.28, 0.3], [0.55, 0.32, 0.2]]), noise }));
    if (rng() < 0.7) tryPlace(range(rng, 45, 70), (x0) => {
      const w = used[used.length - 1][1] - x0, y1 = Hc - plinth + range(rng, 5, plinth - 5), h = range(rng, 70, 110);
      box(c, { x0, y0: y1 - h, x1: x0 + w, y1, col: pick(rng, [[0.62, 0.64, 0.62], [0.42, 0.45, 0.43], [0.75, 0.74, 0.7]]), lockAt: [x0 + w - 6, y1 - h / 2], noise });
      text(c, '400 V', { x: x0 + 6, y: y1 - h + 8, size: 4, col: [0.15, 0.15, 0.15], noise });
    });
    if (rng() < 0.6) tryPlace(28, (x0) => grille(c, { x0, y0: range(rng, 20, 60), x1: x0 + 28, y1: range(rng, 85, 95), col: [0.55, 0.55, 0.55] }));
    for (let k = 0; k < Math.floor(rng() * 3); k++) crack(c, rng, { x: rng() * Wc, y: rng() * 60, len: range(rng, 20, 70), w: 0.18 });
    weather(c, noise, fbm, { streaks: 0.12, grime: 0.12 });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, params: rough ? {} : { rough: 0.12, absorb: 0.25, heightCm: 0.2 }, label: rough ? 'Rapattu pääty (karkea)' : 'Rapattu pääty (sileä)' };
  },
};
