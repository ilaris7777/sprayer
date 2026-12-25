// Main menu background: the best AI writer paints tags on a hall of fame wall
// behind the menu, live with the real spray engine. Procedural and seeded,
// no runtime AI. Runs only while the menu is open.
import { PaintEngine } from '../paint/engine.js';
import { SURFACE_BY_ID, bakeWall } from '../surfaces/index.js';
import { compositeRegion } from '../render/compositor.js';
import { StrokePlayer } from '../lessons/painter.js';
import { fitWord, cleanWord } from '../lessons/font.js';
import { lastKing } from '../career/meta.js'; // [maalit] the last king is still on the wall
import { Sh, rasterize, hatch, contours } from '../lessons/shapes.js';

const PPC = 3, WCM = 400, HCM = 200;
// bright fills and the classic outline colours
const FILLS = ['c102', 'c106', 'c110', 'c114', 'c118', 'c126', 'c130', 'c138', 'c142', 'n0', 'n2', 'm0', 'g7'];
const LINES = ['g0', 'g0', 'g0', 'g7', 'c128', 'c120'];
const WORDS = ['TAHKA', 'UTU', 'NOVA', 'SIRU', 'ROUTA', 'HALA', 'VORN', 'KISU', 'MYRS', 'VAPA', 'ROK', 'KAJ', 'SADE', 'USVA', 'KIPU', 'RUNE', 'OSMO', 'TUIKE', 'LUMO', 'HURMA'];
const SPEED = 2.2; // a little faster than real time
const MAX_PIECES = 11;

export function createMenuBg(app) {
  const menu = document.getElementById('menu');
  const cv = document.createElement('canvas');
  cv.className = 'mbg'; cv.width = WCM * PPC; cv.height = HCM * PPC; cv.setAttribute('aria-hidden', 'true');
  menu.prepend(cv);
  const g = cv.getContext('2d');
  let eng = null, img = null, player = null, wait = 0.8, placed = [], n = 0, seed = (Date.now() % 100000) + 1, last = 0, building = false;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  function reset() {
    const wall = bakeWall(SURFACE_BY_ID.buff, WCM * PPC, HCM * PPC, PPC, 3 + Math.floor(rnd() * 50));
    eng = new PaintEngine(wall, { seed: 5, tuning: app.tuning });
    app.menuEng = eng;
    img = g.createImageData(eng.W, eng.H);
    compositeRegion(eng, img.data, 0, 0, eng.W, eng.H, { masks: false });
    g.putImageData(img, 0, 0);
    placed = []; n = 0; player = null; wait = 0.6;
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
    if (n >= MAX_PIECES) { cv.classList.add('fade'); setTimeout(() => { reset(); cv.classList.remove('fade'); }, 1400); wait = 2; return; }
    building = true;
    // build off the frame so the menu never stalls on an input event
    setTimeout(() => {
      try {
        const kind = rnd(), big = kind > 0.55, w = big ? 140 + rnd() * 70 : 90 + rnd() * 60, h = w * (big ? 0.5 : 0.42);
        const half = spot(w, h);
        const word = WORDS[Math.floor(rnd() * WORDS.length)], king = n === 2 ? cleanWord(lastKing(), 8) : ''; // [maalit] once a wall
        const plan = king.length > 1 ? crowned(tagPlan(king, half), half) : kind < 0.4 ? tagPlan(word, half) : kind < 0.55 ? fatPlan(word, half) : throwPlan(word, half);
        placed.push(half); n++;
        player = new StrokePlayer(eng, plan.strokes, plan.cans, { wobble: 0.04, seed: n + 3, gap: 0.12 });
      } catch (e) { console.warn('menu bg', e); player = null; wait = 1; }
      building = false;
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
    const w = Math.min(26, r.w * 0.16), x = r.x + r.w * 0.2, y = r.y - 2, h = w * 0.62; p.strokes.push(st(0, [[x, y], [x - w * 0.08, y - h], [x + w * 0.27, y - h * 0.42], [x + w * 0.5, y - h * 1.12], [x + w * 0.73, y - h * 0.42], [x + w * 1.08, y - h], [x + w, y]], { cap: p.cans[0].capId, dist: 9, speed: 40 })); return p;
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
  function frame(now) {
    requestAnimationFrame(frame);
    const dtR = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (menu.hidden || document.hidden) return;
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
      if (!building) { wait -= dtR; if (wait <= 0) next(); }
    }
    if (eng.dx1 >= 0) {
      const x0 = Math.max(0, eng.dx0), y0 = Math.max(0, eng.dy0), x1 = Math.min(eng.W - 1, eng.dx1), y1 = Math.min(eng.H - 1, eng.dy1);
      compositeRegion(eng, img.data, x0, y0, x1 - x0 + 1, y1 - y0 + 1, { masks: false });
      g.putImageData(img, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      eng.resetDirty();
    }
  }
  requestAnimationFrame(frame);
}
