// Two mission types of the ending missions (data/loput*.js).
//   pohja   an old picture is still on the wall, the player rolls it away and leaves the wall empty
//           params: { wall, seed, old: 'kulta', color?, cover: 0.85 }   needs a roller, no jury, ends only when the wall is covered
//   hoyry   two old hands paint their own halves live, the player paints the letter between them
//           params: { wall, seed, box: {x,y,w,h} cm, pass (score, not told on the card), talk: [[at 0..1, npc, text]], ready: [[npc, text]] }
// While hoyry runs, app.tick / app.undo / view.drawBattle are wrapped and put back when the mission ends.
import { registerMissionType, registerCheck } from '../missions.js';
import { StrokePlayer } from '../../lessons/painter.js';
import { judgeHalf } from '../../compete/battle.js';
import { estimateS } from '../../rivals/plan.js';
import { WET_BY_ID } from '../../data/wettools.js';
import { TASK_BY_ID } from '../../blackbook/tasks.js';
import { NPCS } from '../world.js';
import { el, portrait } from '../ui.js';
import { fill } from '../text.js';
import { hoyryPlan, hoyryBoxes, letterPlan, wordOf } from '../ending-art.js';

// constraints: { varattuOikea: true } the right half of the wall belongs to somebody else
registerCheck('varattuOikea', {
  describe: () => 'Oikea puolisko jää tyhjäksi',
  check: (v, { run }) => { const app = run.ctx.app; let n = 0, over = 0; for (const s of app.slog?.active || []) for (const p of s.pts || []) { n++; if (p[0] > 204) over++; } return n && over / n > 0.03 ? 'Oikea puoli oli varattu, ja siihen osui maalia.' : null; },
});
const num = (v) => v.toFixed(1).replace('.', ',');
const frame = () => new Promise((r) => requestAnimationFrame(r));

// Kerttu's sketch task: the sketchbook's six styles of one letter, but the letter is Y and not the player's own. Not in the task list.
if (TASK_BY_ID.kirjain6 && !TASK_BY_ID['y-haara']) TASK_BY_ID['y-haara'] = { ...TASK_BY_ID.kirjain6, id: 'y-haara', name: 'Y-haara', short: 'Sama kirjain kuudella tavalla', build: (ctx) => TASK_BY_ID.kirjain6.build({ ...ctx, word: 'Y' }) };

// ---------- pohja ----------
export const GOLD_BOX = { x: 22, y: 20, w: 356, h: 160 };
const oldPictures = {
  // the campaign: the same small gold piece, six times
  kulta: (career) => { const w = wordOf(career, 5); return [0, 1, 2, 3, 4, 5].map((i) => letterPlan(w, { x: 26 + (i % 3) * 119, y: i < 3 ? 26 : 108, w: 110, h: 66 }, { fill: 'm1', line: 'g0', shade: 'c148', weight: 0.28, gap: 1.6, shines: 0 }))
    .map((q) => ({ ...q, strokes: q.strokes.map((s) => ({ ...s, speed: s.speed * (s.can === 1 ? 1.5 : 2.1) })) })); }, // a year of weather: thinner paint, and the player waits less
};
async function prepaint(app, plans, text) {
  const veil = el('div', 'lo-veil'), bar = el('i'); veil.append(el('span', '', text), bar); (document.querySelector('#stage') || document.body).append(veil);
  const eng = app.eng, d = 1 / 90; let n = 0;
  for (const p of plans) {
    const P = new StrokePlayer(eng, p.strokes, p.cans, { wobble: 0.03, seed: 5 + n, gap: 0 }); let t0 = performance.now();
    while (!P.done) { P.step(d); eng.now += d; eng.stepDrips(d); if (performance.now() - t0 > 220) { bar.style.width = `${Math.round((n + P.progress) / plans.length * 100)}%`; await frame(); t0 = performance.now(); if (app.eng !== eng) break; } }
    n++;
  }
  veil.remove(); eng.setContext(app.paintOf(app.can), app.settings.realism); app.slog.reset(); app.fullRedraw = true;
}
// share of the box the roller has covered: 5 cm cells, a dry roller covers nothing, spray on top opens the cell again
export function rollerCover(strokes, box = GOLD_BOX) {
  const S = 5, W = Math.ceil(box.w / S), H = Math.ceil(box.h / S), g = new Uint8Array(W * H);
  const mark = (x, y, r, v) => { for (let j = Math.max(0, Math.floor((y - r - box.y) / S)); j <= Math.min(H - 1, Math.floor((y + r - box.y) / S)); j++) for (let i = Math.max(0, Math.floor((x - r - box.x) / S)); i <= Math.min(W - 1, Math.floor((x + r - box.x) / S)); i++) { const dx = box.x + (i + 0.5) * S - x, dy = box.y + (j + 0.5) * S - y; if (dx * dx + dy * dy <= r * r) g[j * W + i] = v; } };
  for (const s of strokes) {
    const pts = s.pts || [], tool = WET_BY_ID[s.cap]; if (!pts.length) continue;
    if (s.kind !== 'roller') { for (const p of pts) mark(p[0], p[1], 4, 0); continue; }
    let left = (tool?.reach || 280) * Math.min(1, s.load ?? 1), prev = null; const r = (tool?.w || 18) / 2;
    for (const p of pts) {
      const len = prev ? Math.hypot(p[0] - prev[0], p[1] - prev[1]) : 0, n = Math.max(1, Math.ceil(len / 4)); left -= len; if (left < 0) break;
      for (let k = 1; k <= n; k++) { const u = k / n; mark(prev ? prev[0] + (p[0] - prev[0]) * u : p[0], prev ? prev[1] + (p[1] - prev[1]) * u : p[1], r, 1); }
      prev = p;
    }
  }
  return g.reduce((a, v) => a + v, 0) / g.length;
}
registerMissionType('pohja', {
  label: 'Telattava seinä', icon: '▭', usesBelt: true, hud: { submit: 'Seinä on tyhjä', timer: false },
  describe(m) { return ['Telaa koko vanha kuva piiloon', 'Mitään uutta ei maalata']; },
  async start(ctx) {
    const { app, actions, p, run, career, ui } = ctx;
    if (!await actions.changeWall(p.wall || 'brick', true, false, p.seed ?? 1)) return ctx.cancel();
    // the city lends the white: the roller must not wait for a shopping trip (only what is missing, never more)
    if (p.pot) { const miss = Math.round(p.pot.ml - career.potMl(p.pot.color)); if (miss > 0) career.addPot(p.pot.color, miss); }
    actions.closeMenu(); ui.hideHub?.(); ctx.mountBelt();
    await prepaint(app, (oldPictures[p.old] || oldPictures.kulta)(career), p.oldText || 'Vanha kuva on vielä seinässä');
    if (run.ended) return;
    const sub = ui.hud?.el?.querySelector('.ura-hud-s'), goal = p.cover ?? 0.85;
    run.cleanup = () => clearInterval(run.coverPoll);
    run.coverPoll = setInterval(() => { run.cover = rollerCover(app.slog.active); if (sub) sub.textContent = run.cover >= goal ? 'Vanha kuva on piilossa' : `Peitetty ${Math.round(run.cover * 100)} %`; }, 600);
    app.toast(p.startToast || 'Ota tela, kasta se ja vedä vanha kuva piiloon.', 3200);
  },
  submit(ctx) {
    const { app, p, run } = ctx; if (app.press != null) app.endStroke(performance.now());
    const c = rollerCover(app.slog.active), goal = p.cover ?? 0.85;
    if (c < goal) return app.toast(`Vanhaa kuvaa näkyy vielä. Peitetty ${Math.round(c * 100)} %.`, 2600);
    run.cleanup?.(); run.colors = [...app.stats.colors];
    ctx.done({ score: 10, ok: true, flat: true, lines: p.after ? [fill(p.after, ctx.career)] : [], extra: { cover: c } });
  },
  abort(ctx) { ctx.run.cleanup?.(); },
});

// ---------- hoyry ----------
// how much of the letter the player has touched: points along the fill of the letter, hit by spray within 7 cm
export function letterCover(fillStrokes, strokes) {
  const targets = []; for (const s of fillStrokes) for (let i = 0; i < s.pts.length - 1; i++) { const [a, b] = [s.pts[i], s.pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 0; k < n; k++) targets.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  if (!targets.length) return 0;
  const cells = new Set(), S = 4; for (const s of strokes) if (s.kind === 'spray') for (const p of s.pts || []) cells.add(`${Math.round(p[0] / S)},${Math.round(p[1] / S)}`);
  let hit = 0; for (const [x, y] of targets) { const i = Math.round(x / S), j = Math.round(y / S); let ok = false; for (let a = -1; a <= 1 && !ok; a++) for (let b = -1; b <= 1 && !ok; b++) ok = cells.has(`${i + a},${j + b}`); if (ok) hit++; }
  return hit / targets.length;
}
registerMissionType('hoyry', {
  label: 'Yhteinen seinä', icon: 'Y', usesBelt: true, hud: { submit: 'Valmis', timer: false }, noReplay: true,
  describe(m) { return [m.params?.goal || 'Maalaa keskimmäinen kirjain']; },
  async start(ctx) {
    const { app, view, actions, p, run, ui } = ctx, box = p.box || { x: 40, y: 34, w: 320, h: 104 };
    if (!await actions.changeWall(p.wall || 'tower', true, false, p.seed ?? 1996)) return ctx.cancel();
    actions.closeMenu(); ui.hideHub?.(); ctx.mountBelt();
    const mid = hoyryBoxes(box).keski, plan = hoyryPlan('keski', box), guide = plan.strokes.filter((s) => s.can === 1).map((s) => s.pts), fillS = plan.strokes.filter((s) => s.can === 0);
    const hands = [['tahka', 'vasen'], ['raami', 'oikea']].map(([npc, part], i) => { const q = hoyryPlan(part, box); return { npc, est: estimateS(q.strokes), player: new StrokePlayer(app.eng, q.strokes, q.cans, { wobble: 0.05, seed: 1996 + i }), acc: 0 }; });
    const rate = Math.max(1, Math.max(...hands.map((h) => h.est)) / (p.seconds || 95)), eng = app.eng, talk = (p.talk || []).slice();
    const say = el('div', 'lo-puhe'); (document.querySelector('#stage') || document.body).append(say);
    const speak = (npc, text) => { const n = NPCS[npc], b = el('div', npc === 'tahka' ? 'v' : npc === 'raami' ? 'o' : 'k'); if (n) { b.style.setProperty('--c', n.color); b.append(portrait(npc, 34)); } b.append(el('p', '', fill(text, ctx.career))); for (const o of say.querySelectorAll(`.${b.className}`)) o.remove(); say.append(b); setTimeout(() => b.classList.add('old'), 6500); };
    Object.assign(run, { hands, ready: false, guideA: 0, mid, fillS, d0: eng.dripXs?.length || 0 });
    const old = { tick: app.tick, draw: view.drawBattle, undo: app.undo, redo: app.redo, jump: app.jumpHistory };
    const mine = {
      tick(dt, t) {
        old.tick.call(app, dt, t); if (app.eng !== eng || run.ended || app.menu?.isOpen?.() || document.querySelector('dialog[open]')) return;
        let painted = false;
        for (const h of hands) { if (h.player.done) continue; h.acc += dt * rate; let n = 0; while (h.acc >= dt && n < 5) { h.player.step(dt); h.acc -= dt; n++; } painted ||= n > 0; }
        if (painted) eng.setContext(app.paintOf(app.can), app.settings.realism);
        const at = hands.reduce((a, h) => a + h.player.progress, 0) / hands.length;
        while (talk.length && talk[0][0] <= at) { const [, npc, text] = talk.shift(); speak(npc, text); }
        if (!run.ready && hands.every((h) => h.player.done)) { run.ready = true; (p.ready || []).forEach(([npc, text], i) => setTimeout(() => { if (!run.ended) speak(npc, text); }, 900 + i * 2600)); }
        if (run.ready) run.guideA = Math.min(1, run.guideA + dt * 0.5);
      },
      draw(g) {
        old.draw.call(view, g); const v = app.view, k = eng.ppc * v.s; if (app.eng !== eng) return;
        g.save();
        for (const h of hands) { const d = h.player.pos; if (!d || h.player.done) continue; const X = v.ox + d.x * v.s, Y = v.oy + d.y * v.s, R = Math.max(4, (d.cap?.maxW || 4) * 0.3 * k); g.strokeStyle = NPCS[h.npc].color; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, R, 0, Math.PI * 2); g.stroke(); view.tag?.(g, NPCS[h.npc].name.toUpperCase(), X + R + 6, Y - R - 4, false); }
        if (run.guideA > 0) { g.globalAlpha = 0.75 * run.guideA; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.setLineDash([7, 7]); for (const c of guide) { g.beginPath(); c.forEach(([x, y], i) => (i ? g.lineTo(v.ox + x * k, v.oy + y * k) : g.moveTo(v.ox + x * k, v.oy + y * k))); g.stroke(); } }
        g.restore();
      },
    };
    const NO = 'Tätä seinää ei kumota. Kerran riitti.';
    app.tick = mine.tick; view.drawBattle = mine.draw; app.undo = () => app.toast(NO); app.redo = () => {}; app.jumpHistory = () => app.toast(NO);
    run.cleanup = () => { if (run.clean) return; run.clean = true; app.tick = old.tick; view.drawBattle = old.draw; app.undo = old.undo; app.redo = old.redo; app.jumpHistory = old.jump; say.remove(); app.fullRedraw = true; };
  },
  submit(ctx) {
    const { app, p, run } = ctx; if (app.press != null) app.endStroke(performance.now());
    if (!run.ready) return app.toast('Vanhat ovat vielä kesken. Kahvia on termarissa.', 2600);
    const mine = app.slog.active, c = letterCover(run.fillS, mine);
    if (c < 0.62) return app.toast(c < 0.08 ? 'Keskellä on tyhjää. Se kohta on sinun.' : 'Kirjain on vielä kesken. Kukaan ei katso kelloa.', 2600);
    const m = run.mid, v = judgeHalf(app.eng, { x: m.x - 8, y: m.y - 10, w: m.w + 16, h: m.h + 24 }, mine, run.d0, 19, {});
    const total = v.refused ? 0 : v.total, ok = total >= (p.pass ?? 5);
    run.colors = [...app.stats.colors]; run.cleanup?.();
    ctx.done({ score: total, ok, verdict: v.refused ? undefined : v, lines: [ok ? `Keskimmäinen kirjain ${num(total)}. Kukaan ei pyytänyt pisteitä.` : `Keskimmäinen kirjain ${num(total)}. Vielä yksi yritys.`], extra: { cover: c } });
  },
  abort(ctx) { ctx.run.cleanup?.(); },
});
