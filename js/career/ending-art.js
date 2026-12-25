// The walls of the endings: small paintings of their own, made live by the virtual hand with the real spray engine.
// Nothing here touches the player's wall. createArt(id, career, opts) gives a painter:
//   art.step(seconds)  paints that much of the picture in real time, art.finish() paints the rest at once,
//   art.canvas is the picture (2:1), art.done and art.progress tell where it is.
// hoyryPlan(part) is the first layer of the water tower (HÖYRY), shared with the secret final in types/hoyry.js.
import { PaintEngine } from '../paint/engine.js';
import { SURFACE_BY_ID, bakeWall } from '../surfaces/index.js';
import { compositeRegion } from '../render/compositor.js';
import { StrokePlayer } from '../lessons/painter.js';
import { planFor, estimateS } from '../rivals/plan.js';
import { cleanWord, layoutWord } from '../lessons/font.js';
import { Sh, rasterize, hatch, contours } from '../lessons/shapes.js';
import { CREWS, NPCS } from './world.js';

const can = (colorId, capId = 'superfat', line = 'matte') => ({ colorId, capId, line, shake: 1 });
const st = (c, pts, cap, dist, speed, more) => ({ can: c, pts, cap, dist, speed, ...more });
export const wordOf = (career, max = 6) => cleanWord(career?.tag || '', max) || 'KIVI';

// ---------- plans ----------
// one of the game's own styles in a box (cm)
function styled(word, box, style, { shift = 0, seed = 1, skill = 0.97 } = {}) {
  const p = planFor({ id: 'loppu', tag: word, styles: [style], skill, shift }, { half: { x: box.x - 8, y: box.y - 10, w: box.w + 16, h: box.h + 20 }, limitS: 1e6, seed, word });
  return { strokes: p.strokes, cans: p.cans };
}
// the letter I is only a line: it needs air on both sides or it drowns in its neighbours
function airy(L, h) {
  let dx = 0;
  L.letters.forEach((l, i) => {
    if (i && (l.ch === 'I' || L.letters[i - 1].ch === 'I')) dx += h * 0.13;
    if (dx) { l.strokes = l.strokes.map((q) => q.map(([x, y]) => [x + dx, y])); l.x0 += dx; l.x1 += dx; }
  });
  return { ...L, strokes: L.letters.flatMap((l) => l.strokes), w: L.w + dx };
}
// solid letters of our own: shadow, fill that fades into a second colour, outline, shines. Ä and Ö keep their dots.
export function letterPlan(word, box, { fill = 'c102', fade = null, line = 'g0', shade = null, shine = 'g7', weight = 0.27, slant = 0, gap = 1, sx = 1, drop = 0.075, edge = 0.03, haze = null, shines = 1 } = {}) {
  const chars = [...word.toUpperCase()], plain = chars.map((c) => ({ Ö: 'O', Ä: 'A', Å: 'A' }[c] || c)).join('');
  const dotsAt = chars.map((c) => c === 'Ö' || c === 'Ä'), top = dotsAt.some(Boolean) ? 0.2 : 0;
  // height so that the word fits the box, room for the dots above
  const trial = airy(layoutWord(plain, { h: 10, gap, slant: Math.abs(slant), sx }), 10), pad = weight;
  const h = Math.min((box.h) / (1 + top + pad), box.w / (trial.w / 10 + pad)), T = h * weight;
  const L0 = airy(layoutWord(plain, { h, gap, slant, sx }), h);
  const xs = L0.strokes.flat().map((p) => p[0]), minX = Math.min(...xs), maxX = Math.max(...xs);
  const L = airy(layoutWord(plain, { h, gap, slant, sx, x: box.x + (box.w - (maxX - minX)) / 2 - minX, y: box.y + T / 2 + top * h + (box.h - h * (1 + top + pad)) / 2 }), h);
  const parts = L.letters.map((l, i) => {
    const s = Sh.stroke(l.strokes, T, 'square', 'miter'); if (!dotsAt[i]) return s;
    const mx = (l.x0 + l.x1) / 2 + 10 * slant * h / 10, y = Math.min(...l.strokes.flat().map((p) => p[1])) - T / 2 - h * 0.13;
    return Sh.union(s, Sh.circle(mx - h * 0.17, y, T * 0.36), Sh.circle(mx + h * 0.17, y, T * 0.36));
  });
  const S = Sh.union(...parts), reg = { x: box.x - 30, y: box.y - 26, w: box.w + 60, h: box.h + 56 }, ppc = 2.5;
  const strokes = [], cans = [can(fill), can(line, 'nyfat'), can(shade || line), can(fade || fill), can(shine, 'skinny'), can(haze || fill)];
  const step = Math.max(2.4, Math.min(4, h * 0.05));
  if (haze) for (const p of hatch(rasterize(Sh.grow(S, h * 0.12), reg, 1), 8, { pad: 6 })) strokes.push(st(5, p, 'superfat', 38, 95));
  if (shade) {
    const D = rasterize(Sh.minus(Sh.extrude(S, h * drop, h * drop, 10), Sh.grow(S, -0.5)), reg, ppc);
    for (const p of hatch(D, 2.6)) strokes.push(st(2, p, 'nyfat', 9, 60));
  }
  const R = rasterize(S, reg, ppc);
  for (const p of hatch(R, step)) strokes.push(st(0, p, 'superfat', 14, 62));
  if (fade) {
    const y0 = box.y + box.h * 0.52, low = rasterize(Sh.minus(S, Sh.rect(reg.x, reg.y, reg.w, y0 - reg.y)), reg, ppc);
    for (const p of hatch(low, step)) strokes.push(st(3, p, 'superfat', 14 + Math.max(0, 14 - (p[0][1] - y0) * 0.6), 62));
  }
  // every letter gets its own line, the letter before lies on top of the next one
  parts.forEach((part, i) => {
    const O = rasterize(Sh.grow(i ? Sh.minus(part, Sh.grow(parts[i - 1], h * edge * 0.8)) : part, h * edge / 2), reg, ppc);
    for (const p of contours(O)) strokes.push(st(1, p, h > 60 ? 'nyfat' : 'pocket', h > 60 ? 8 : 6, 42));
  });
  if (shine && shines) for (const l of L.letters) {
    const a = l.strokes[0][0], b = l.strokes[0][1] || a, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = Math.min(1, h * 0.16 / len), o = -T * 0.24;
    strokes.push(st(4, [[a[0] + o, a[1] + o], [a[0] + o + (b[0] - a[0]) * u, a[1] + o + (b[1] - a[1]) * u]], 'skinny', 5, 30));
  }
  return { strokes, cans, h, letters: L.letters };
}
// a hand tag in one go
function tag(word, box, color, { cap = 'nyfat', slant = 0.24, line = 'matte' } = {}) {
  const w = cleanWord(word, 8), t = layoutWord(w, { h: 10, gap: 0.9, slant, sx: 0.78 }), h = Math.min(box.h, box.w / (t.w / 10));
  const L = layoutWord(w, { h, gap: 0.9, slant, sx: 0.78, x: box.x, y: box.y });
  const fat = cap === 'skinny' ? 7 : Math.max(5, h * 0.2);
  return { strokes: L.strokes.map((p) => st(0, p, cap, fat, 52)), cans: [can(color, cap, line)] };
}

// HÖYRY, the first piece of the tower (1996). The left hand leans left, the right hand leans right, the middle stands.
// part: 'vasen' (HÖ), 'oikea' (RY), 'keski' (Y), 'hh'. box is the whole word in cm.
export const HOYRY = { vasen: { word: 'HÖ', slant: -0.1, fill: 'c103', fade: 'c105' }, oikea: { word: 'RY', slant: 0.1, fill: 'c101', fade: 'c105' }, keski: { word: 'Y', slant: 0, fill: 'c103', fade: 'c101' } };
export function hoyryBoxes(box) { const u = box.w / 10; return { vasen: { x: box.x, y: box.y, w: u * 4, h: box.h }, keski: { x: box.x + u * 4, y: box.y, w: u * 2, h: box.h }, oikea: { x: box.x + u * 6, y: box.y, w: u * 4, h: box.h } }; }
export function hoyryPlan(part, box) {
  if (part === 'hh') return tag('HH', { x: box.x + box.w - 14, y: box.y + box.h + 6, w: 14, h: 9 }, 'c128', { cap: 'skinny', slant: 0.05 });
  const p = HOYRY[part]; return letterPlan(p.word, hoyryBoxes(box)[part], { ...p, line: 'c128', shade: 'c128', haze: 'c129', weight: 0.25, gap: 1.4, drop: 0.08 });
}

// every ending: the wall, its size in cm and the hands that paint it. Hands work side by side, a hand paints its plans in order.
// crew: six names of the same size at the foot of the tower, Tuisku on the left edge as always
const COLD = { fill: 'c126', fade: 'c129', line: 'c128', shade: 'c124', shine: 'g7' }; // Halla
const crewWords = (c) => { const crew = CREWS[c.d.crew] || CREWS.yovuoro; return { short: cleanWord(crew.short, 4) || 'CREW', leader: cleanWord(NPCS[crew.leader]?.name || 'Kajo', 5) }; };
export const ART = {
  crew: (c) => {
    const { short, leader } = crewWords(c), at = (i, r) => ({ x: 26 + i * 117, y: r ? 108 : 34, w: 112, h: 62 });
    return { wall: 'tower', seed: 21, w: 400, hands: [
      [letterPlan(leader, at(0, 0), { fill: 'c130', fade: 'c132', line: 'g0', shade: 'g0', weight: 0.3, gap: 1.5 }), letterPlan('PIKI', at(2, 1), { fill: 'g7', fade: 'g5', line: 'g0', shade: 'c110', weight: 0.24, gap: 2 })],
      [letterPlan(wordOf(c, 5), at(1, 0), { fill: 'c102', fade: 'c107', line: 'g0', shade: 'c120', weight: 0.3, gap: 1.4, slant: 0.06 }), letterPlan(short, at(1, 1), { fill: 'g0', line: 'g7', shade: 'c125', weight: 0.32, gap: 1.6, shine: 'g7' })],
      [letterPlan('TUISKU', at(0, 1), { fill: 'c113', fade: 'c118', line: 'g0', shade: 'g7', weight: 0.26, gap: 1.3, slant: 0.1 }), letterPlan('PÖLY', at(2, 0), { fill: 'c138', fade: 'c142', line: 'c140', shade: 'g0', weight: 0.3, gap: 1.4, slant: -0.05 })],
    ] };
  },
  // a mural with the name of the city: sky, sea, letters, and a sun with somebody's window in the middle of it
  muraali: () => {
    const all = { x: -4, y: -4, w: 408, h: 208 }, sun = Sh.circle(292, 58, 48), wave = (y, a) => Sh.poly([...Array.from({ length: 28 }, (_, i) => [i * 15 - 2, y + Math.sin(i * 0.9 + a) * 5]), [408, 206], [-4, 206]]);
    const area = (shape, color, step, dist) => ({ strokes: hatch(rasterize(shape, all, 1), step).map((p) => st(0, p, 'superfat', dist, 120)), cans: [can(color)] });
    return { wall: 'render', seed: 21, w: 400, hands: [[
      area(Sh.rect(-4, -4, 408, 208), 'c125', 5.5, 26), area(sun, 'c102', 4, 16), area(wave(136, 0), 'c126', 5, 18), area(wave(164, 2), 'c128', 5, 18),
      letterPlan('KIVI', { x: 26, y: 16, w: 210, h: 74 }, { fill: 'g7', line: 'c128', shade: 'c128', weight: 0.26, gap: 2.4, shines: 0 }),
      letterPlan('SATAMA', { x: 26, y: 98, w: 346, h: 82 }, { fill: 'g7', fade: 'c102', line: 'c128', shade: 'c128', weight: 0.26, gap: 2.1, shines: 0 }),
      tag('K', { x: 364, y: 183, w: 9, h: 7 }, 'g7', { cap: 'skinny', slant: 0.1 }),
    ]] };
  },
  valo: (c) => ({ wall: 'yotiili', seed: 5, w: 300, hands: [[styled(wordOf(c), { x: 55, y: 30, w: 190, h: 90 }, 's-neonputki', { seed: 2 })]] }),
  // the same picture six times in gold, and under the gold something blue that still shows
  kultainen: (c) => {
    const w = wordOf(c, 5), one = (i, r) => letterPlan(w, { x: 28 + i * 118, y: r ? 108 : 24, w: 108, h: 68 }, { fill: 'm1', line: 'g0', shade: 'c148', shine: 'g7', weight: 0.27, gap: 1.6 });
    return { wall: 'brick', seed: 14, w: 400, hands: [[
      letterPlan('HALA', { x: 60, y: 34, w: 280, h: 128 }, { ...COLD, weight: 0.28, gap: 1.6 }),
      { strokes: hatch(rasterize(Sh.rect(-4, -4, 408, 208), { x: -4, y: -4, w: 408, h: 208 }, 1), 6).map((p) => st(0, p, 'superfat', 24, 150)), cans: [can('c103')] },
      { strokes: hatch(rasterize(Sh.rect(-4, -4, 408, 208), { x: -4, y: -4, w: 408, h: 208 }, 1), 9).map((p) => st(0, p, 'superfat', 26, 190)), cans: [can('m1')] },
      one(0, 0), one(1, 0), one(2, 0), one(0, 1), one(1, 1), one(2, 1)]] };
  },
  // everybody who paints on Mondays
  tunneli: (c) => ({ wall: 'underpass', seed: 9, w: 400, hands: [
    [letterPlan('UTU', { x: 26, y: 24, w: 96, h: 56 }, { fill: 'g5', fade: 'g7', line: 'g0', weight: 0.34, gap: 1.3 }), letterPlan(wordOf(c, 5), { x: 116, y: 48, w: 172, h: 100 }, { fill: 'c102', fade: 'c110', line: 'g0', shade: 'g0', haze: 'g7', weight: 0.28, gap: 1.5, slant: 0.05 })],
    [letterPlan('KISU', { x: 22, y: 96, w: 106, h: 62 }, { fill: 'c114', fade: 'c113', line: 'g0', shade: 'c118', weight: 0.27, gap: 1.8 }), tag('NAPI', { x: 150, y: 158, w: 66, h: 24 }, 'c106', { cap: 'pocket' }), tag('ROST', { x: 236, y: 160, w: 66, h: 22 }, 'g0')],
    [letterPlan('HALA', { x: 282, y: 26, w: 96, h: 58 }, { ...COLD, weight: 0.3, gap: 1.6 }), letterPlan('MYRS', { x: 278, y: 100, w: 100, h: 56 }, { fill: 'c118', fade: 'c122', line: 'g7', shade: 'g0', weight: 0.25, gap: 1.6, slant: 0.14 }), tag('UTU', { x: 146, y: 20, w: 60, h: 22 }, 'g0')],
  ] }),
  kaksi: (c) => ({ wall: 'tower', seed: 33, w: 400, hands: [
    [letterPlan(wordOf(c, 5), { x: 26, y: 40, w: 170, h: 112 }, { fill: 'c102', fade: 'c110', line: 'c112', shade: 'c112', haze: 'c101', weight: 0.28, gap: 1.6, slant: 0.04 })],
    [letterPlan('HALA', { x: 204, y: 40, w: 170, h: 112 }, { ...COLD, haze: 'g7', weight: 0.28, gap: 1.6, slant: -0.04 })],
  ] }),
  kerros: () => { const box = { x: 40, y: 34, w: 320, h: 104 }; return { wall: 'tower', seed: 1996, w: 400, hands: [[hoyryPlan('vasen', box), hoyryPlan('keski', box)], [hoyryPlan('oikea', box), hoyryPlan('hh', box)]] }; },
};

// ---------- the painter ----------
export function createArt(id, career, { ppc = 4, seconds = 48, tuning, live = true } = {}) {
  const spec = (ART[id] || ART.crew)(career), wCm = spec.w || 400, hCm = wCm / 2, k = ppc * 400 / wCm;
  const W = Math.round(wCm * k), H = Math.round(hCm * k);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const eng = new PaintEngine(bakeWall(SURFACE_BY_ID[spec.wall], W, H, k, spec.seed), { seed: 7, ...(tuning ? { tuning } : {}) });
  const img = g.createImageData(W, H);
  const draw = (x, y, w, h) => { compositeRegion(eng, img.data, x, y, w, h, { masks: false }); g.putImageData(img, 0, 0, x, y, w, h); };
  draw(0, 0, W, H); eng.resetDirty();
  const hands = spec.hands.map((plans, i) => ({ plans: plans.slice(), wait: i * 0.9, player: null, seed: i * 17 + 3, est: plans.reduce((a, p) => a + estimateS(p.strokes), 0) }));
  const total = Math.max(1, ...hands.map((h) => h.est)), rate = Math.max(1, Math.min(16, total / seconds));
  const next = (h) => { const p = h.plans.shift(); if (!p) return null; return new StrokePlayer(eng, p.strokes, p.cans, { wobble: 0.03, seed: h.seed++, gap: 0.05 }); };
  const flush = () => { if (eng.dx1 < 0) return; for (const r of eng.takeDirtyRects()) { const x = Math.max(0, r.x), y = Math.max(0, r.y), w = Math.min(W - x, r.w), h = Math.min(H - y, r.h); if (w > 0 && h > 0) draw(x, y, w, h); } };
  const art = {
    canvas, eng, spec, get done() { return hands.every((h) => !h.plans.length && (!h.player || h.player.done)); },
    get progress() { const left = hands.reduce((a, h) => a + h.plans.length + (h.player && !h.player.done ? 1 - h.player.progress : 0), 0), all = spec.hands.reduce((a, h) => a + h.length, 0); return 1 - left / Math.max(1, all); },
    step(dt, budgetMs = 9) { // real seconds; stops early when the frame is running out of time
      const t0 = performance.now(), d = 1 / 120; let sim = Math.min(0.1, dt) * rate;
      while (sim > 0 && performance.now() - t0 < budgetMs) {
        for (const h of hands) { if (h.wait > 0) { h.wait -= d; continue; } if (!h.player || h.player.done) h.player = next(h); h.player?.step(d); }
        eng.now += d; eng.stepDrips(d); sim -= d;
      }
      flush();
    },
    // the rest at once, in slices so that the page stays alive
    async finish(sliceMs = 24) {
      const d = 1 / 120; let guard = 0;
      while (!art.done && guard++ < 4000) {
        const t0 = performance.now();
        while (!art.done && performance.now() - t0 < sliceMs) { for (const h of hands) { h.wait = 0; if (!h.player || h.player.done) h.player = next(h); h.player?.step(d); } eng.now += d; eng.stepDrips(d); }
        flush(); await new Promise((r) => setTimeout(r, 0));
      }
      for (let i = 0; i < 240; i++) { eng.now += d; eng.stepDrips(d); }
      flush();
    },
  };
  if (!live) art.ready = art.finish(200);
  return art;
}
