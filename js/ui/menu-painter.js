// The writer behind the main menu: paints tags on a hall of fame wall, live with the real spray engine.
// Procedural and seeded, no runtime AI and no DOM, so it runs in a worker (menubg-worker.js) or on the page (menubg.js).
import { PaintEngine } from '../paint/engine.js';
import { compositeRegion } from '../render/compositor.js';
import { StrokePlayer } from '../lessons/painter.js';
import { fitWord, cleanWord } from '../lessons/font.js';
import { Sh, rasterize, hatch, contours } from '../lessons/shapes.js';

const PPC = 3, WCM = 400, HCM = 200;
// bright fills and the classic outline colours
const FILLS = ['c102', 'c106', 'c110', 'c114', 'c118', 'c126', 'c130', 'c138', 'c142', 'n0', 'n2', 'm0', 'g7'];
const LINES = ['g0', 'g0', 'g0', 'g7', 'c128', 'c120'];
const WORDS = ['TAHKA', 'UTU', 'NOVA', 'SIRU', 'ROUTA', 'HALA', 'VORN', 'KISU', 'MYRS', 'VAPA', 'ROK', 'KAJ', 'SADE', 'USVA', 'KIPU', 'RUNE', 'OSMO', 'TUIKE', 'LUMO', 'HURMA'];
const SPEED = 2.2; // a little faster than real time
const MAX_PIECES = 11;

export const MENU_W = WCM * PPC, MENU_H = HCM * PPC;

// g: 2d context of a MENU_W x MENU_H canvas; bake(spec): the wall or a promise of it; fade(on): hide or show the picture;
// look: draw a small wall first (only where baking does not hold up the page);
// king: the tag of the last king, painted with a crown once a wall [maalit]; painter.king = tag changes it.
export function createPainter({ g, tuning, seed = 1, bake, fade = () => {}, look = false, king = '' }) {
  let eng = null, img = null, player = null, wait = 0.8, placed = [], n = 0, building = false, making = 0, turn = 0, shown = false, broken = false;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // the very first wall: a small one scaled up is there at once, the sharp one takes its place
  function drawLook(w) {
    const c = new OffscreenCanvas(w.W, w.H), k = c.getContext('2d'), im = k.createImageData(w.W, w.H);
    for (let i = 0, o = 0; o < im.data.length; i += 3, o += 4) { im.data[o] = w.lit[i]; im.data[o + 1] = w.lit[i + 1]; im.data[o + 2] = w.lit[i + 2]; im.data[o + 3] = 255; }
    k.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, MENU_W, MENU_H);
  }
  // The next wall is made ready first; the old picture stays up until then and fades over to the new one.
  async function reset() {
    if (making || broken) return;
    const mine = making = ++turn;
    try {
      const old = shown, ws = 3 + Math.floor(rnd() * 50);
      if (look && !old) { drawLook(await bake({ id: 'buff', W: WCM, H: HCM, ppc: 1, seed: ws })); shown = true; fade(false); await new Promise((r) => setTimeout(r, 30)); }
      const wall = await bake({ id: 'buff', W: MENU_W, H: MENU_H, ppc: PPC, seed: ws });
      if (making !== mine) return;
      if (old) { fade(true); await new Promise((r) => setTimeout(r, 1400)); if (making !== mine) return; }
      eng = new PaintEngine(wall, { seed: 5, tuning });
      img = g.createImageData(eng.W, eng.H);
      compositeRegion(eng, img.data, 0, 0, eng.W, eng.H, { masks: false });
      g.putImageData(img, 0, 0); eng.resetDirty();
      placed = []; n = 0; player = null; wait = 0.6; shown = true; fade(false);
    } catch (e) { console.warn('menu bg', e); broken = true; } // the menu works without it
    if (making === mine) making = 0;
  }
  // a free spot: try a few and keep the one that overlaps least
  function spot(w, h) {
    let best = null;
    for (let k = 0; k < 24; k++) {
      const r = { x: 8 + rnd() * (WCM - w - 16), y: 8 + rnd() * (HCM - h - 16), w, h };
      const ov = placed.reduce((a, q) => a + Math.max(0, Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x)) * Math.max(0, Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y)), 0);
      if (!best || ov < best.ov) best = { r, ov };
      if (ov === 0) break;
    }
    return best.r;
  }
  function next() {
    if (n >= MAX_PIECES) { wait = 2; reset(); return; }
    building = true;
    // build off the frame so the menu never stalls on an input event
    setTimeout(() => {
      try {
        if (!eng) return;
        const kind = rnd(), big = kind > 0.55, w = big ? 140 + rnd() * 70 : 90 + rnd() * 60, h = w * (big ? 0.5 : 0.42);
        const half = spot(w, h);
        const word = WORDS[Math.floor(rnd() * WORDS.length)], kw = n === 1 ? cleanWord(king, 8) : '';
        const plan = kw.length > 1 ? crowned(tagPlan(kw, half), half) : kind < 0.4 ? tagPlan(word, half) : kind < 0.55 ? fatPlan(word, half) : throwPlan(word, half);
        placed.push(half); n++;
        player = new StrokePlayer(eng, plan.strokes, plan.cans, { wobble: 0.04, seed: n + 3, gap: 0.12 });
      } catch (e) { console.warn('menu bg', e); player = null; wait = 1; } finally { building = false; }
    }, 30);
  }
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const st = (can, pts, o) => ({ can, pts, cap: o.cap, dist: o.dist, speed: o.speed, flow: o.flow });
  // a fluid hand tag: one colour, fast strokes, a flared underline, now and then a drip
  function tagPlan(word, r) {
    const L = fitWord(word, { x: r.x + 4, y: r.y + 4, w: r.w - 8, h: r.h * 0.78 }, { gap: 0.9, slant: 0.18 + rnd() * 0.2, sx: 0.65 + rnd() * 0.2 });
    const col = rnd() < 0.5 ? pick(LINES) : pick(FILLS), cap = rnd() < 0.5 ? 'nyfat' : 'pocket', d = cap === 'nyfat' ? 9 + rnd() * 4 : 12;
    const strokes = L.strokes.map((p) => st(0, p, { cap, dist: d, speed: 45 + rnd() * 25 }));
    const y = r.y + r.h * 0.9, x0 = r.x + 6, x1 = r.x + r.w - 4;
    strokes.push(st(0, [[x0, y + 2], [x1, y - 3]], { cap: 'nyfat', dist: [8, 30], speed: [30, 90] }));
    if (rnd() < 0.5) { const q = L.strokes[0][0]; strokes.push(st(0, [q, [q[0] + 0.15, q[1]]], { cap: 'nyfat', dist: 5, speed: 0.6 })); }
    return { cans: [{ colorId: col, capId: cap, line: 'matte', shake: 1 }], strokes };
  }
  function crowned(p, r) { // [maalit] three points over the first letter
    const w = Math.min(26, r.w * 0.16), x = r.x + r.w * 0.2, y = r.y - 2, h = w * 0.62;
    p.strokes.push(st(0, [[x, y], [x - w * 0.08, y - h], [x + w * 0.27, y - h * 0.42], [x + w * 0.5, y - h * 1.12], [x + w * 0.73, y - h * 0.42], [x + w * 1.08, y - h], [x + w, y]], { cap: p.cans[0].capId, dist: 9, speed: 40 }));
    return p;
  }
  // fat cap tag: wide, slow enough to run
  function fatPlan(word, r) {
    const L = fitWord(word, { x: r.x + 6, y: r.y + 6, w: r.w - 12, h: r.h * 0.72 }, { gap: 1.2, slant: 0.12, sx: 0.7 });
    const col = pick(['g0', 'g0', 'c110', 'c118', 'n2', 'g7']);
    const strokes = L.strokes.map((p) => st(0, p, { cap: 'superfat', dist: 7 + rnd() * 3, speed: 22 + rnd() * 10 }));
    return { cans: [{ colorId: col, capId: 'superfat', line: 'gloss', shake: 1 }], strokes };
  }
  // throw-up: bubble letters, quick fill, outline, a couple of shines
  function throwPlan(word, r) {
    const L = fitWord(word.slice(0, 4), { x: r.x + r.w * 0.08, y: r.y + r.h * 0.12, w: r.w * 0.84, h: r.h * 0.7 }, { gap: 0.8, slant: 0.1 });
    const S = Sh.stroke(L.strokes, L.h * 0.34), O = Sh.grow(S, Math.max(2, L.h * 0.06) / 2);
    const reg = { x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 8 };
    const R = rasterize(S, reg, 2), RO = rasterize(O, reg, 2);
    const fillC = pick(FILLS), lineC = pick(LINES.filter((c) => c !== fillC));
    const strokes = [...hatch(R, 3).map((p) => st(0, p, { cap: 'superfat', dist: 20, speed: 55 })), ...contours(RO).map((p) => st(1, p, { cap: 'nyfat', dist: 11, speed: 30 }))];
    if (rnd() < 0.7) contours(rasterize(Sh.rim(S, L.h * 0.05), reg, 2)).slice(0, 3).forEach((p) => strokes.push(st(2, p.slice(0, Math.min(p.length, 7)), { cap: 'skinny', dist: 6, speed: 40 })));
    return { cans: [{ colorId: fillC, capId: 'superfat', line: 'matte', shake: 1 }, { colorId: lineC, capId: 'nyfat', line: 'matte', shake: 1 }, { colorId: 'g7', capId: 'skinny', line: 'matte', shake: 1 }], strokes };
  }
  // one frame: dtR seconds have passed
  function step(dtR) {
    if (!eng) { reset(); return; }
    let sim = dtR * SPEED;
    const h = 1 / 120;
    if (player) {
      while (sim > 0) {
        const d = Math.min(h, sim); sim -= d;
        if (!player.step(d)) { player = null; wait = 1.2 + rnd() * 1.5; break; }
        eng.now += d; eng.stepDrips(d);
      }
    } else {
      eng.now += sim; eng.stepDrips(sim);
      if (!building && !making) { wait -= dtR; if (wait <= 0) next(); }
    }
    for (const r of eng.takeDirtyRects()) {
      compositeRegion(eng, img.data, r.x, r.y, r.w, r.h, { masks: false });
      g.putImageData(img, 0, 0, r.x, r.y, r.w, r.h);
    }
  }
  return {
    step,
    get ready() { return !!eng; },
    get pieces() { return n; },
    set king(tag) { king = tag || ''; },
    free() { eng = null; img = null; player = null; making = 0; if (shown) fade(false); }, // the picture on the canvas stays
  };
}
