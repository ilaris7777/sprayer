// Premium polish for the career screens (builder D): UI sound cues through
// app.audio.fx (tonal only, never a spray sound), wallet and rep count-ups,
// the rank-up ceremony, and hand-drawn map extras (route line, "olet tässä",
// chapter seals, pins for every mission state). Respects prefers-reduced-motion.
import { el } from './ui.js';
import { onCareer, getCareer } from './state.js';
import { boardFor, MISSION_TYPES } from './missions.js';
import { CHAPTERS, DISTRICT_BY_ID } from './world.js';
import { RANKS, fmtMoney } from './economy.js';
import { mulberry32 } from '../shared/random.js';

export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = '#2b2520';

// ---------- sound cues ----------
export function makeSfx(app) {
  const tone = (notes, { type = 'triangle', vol = 0.35, len = 0.25, gap = 0.07 } = {}) => {
    const a = app.audio; if (!a?.fx) return false;
    return a.fx((ctx, out) => {
      const t0 = ctx.currentTime + 0.01;
      notes.forEach((m, i) => {
        const f = 440 * 2 ** ((m - 69) / 12), t = t0 + i * gap;
        const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
        o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 3600;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0006, t + len);
        o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
      });
    });
  };
  return {
    tick: () => tone([88], { type: 'sine', vol: 0.12, len: 0.05 }),
    paper: () => tone([60, 67], { type: 'sine', vol: 0.16, len: 0.14, gap: 0.05 }),
    coin: () => tone([84, 91], { type: 'square', vol: 0.06, len: 0.18, gap: 0.06 }),
    till: () => tone([79, 72], { type: 'triangle', vol: 0.18, len: 0.16, gap: 0.07 }),
    choose: () => tone([72, 76, 79], { vol: 0.2, len: 0.22, gap: 0.06 }),
    fanfare: () => tone([60, 64, 67, 72, 76, 79, 84], { vol: 0.28, len: 0.55, gap: 0.09 }),
  };
}

// ---------- count-up of a number shown in an element ----------
export function countUp(node, from, to, fmt, dur = 700) {
  if (reduced() || from === to || !Number.isFinite(from)) { node.textContent = fmt(to); return; }
  node.classList.remove('urad-up', 'urad-down'); void node.offsetWidth; node.classList.add(to > from ? 'urad-up' : 'urad-down');
  const t0 = performance.now(), id = (node._cu = (node._cu || 0) + 1);
  const step = (now) => {
    if (node._cu !== id) return;
    const u = Math.min(1, (now - t0) / dur), e = 1 - (1 - u) ** 3;
    node.textContent = fmt(from + (to - from) * e);
    if (u < 1) requestAnimationFrame(step); else node.textContent = fmt(to);
  };
  requestAnimationFrame(step);
}

// ---------- rank-up ceremony ----------
export function ceremony(from, to, sfx) {
  const r = RANKS[to]; if (!r) return Promise.resolve();
  return new Promise((resolve) => {
    const ov = el('div', 'urad-cer'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', `Uusi arvo: ${r.name}`);
    const splats = el('div', 'urad-splats');
    const R = mulberry32(to * 991 + 7);
    for (let k = 0; k < 14; k++) { const s = el('i'); s.style.left = `${8 + R() * 84}%`; s.style.top = `${10 + R() * 70}%`; s.style.setProperty('--s', `${18 + R() * 70}px`); s.style.setProperty('--c', ['#ff2d95', '#ffe14d', '#7fd1ff', '#9be564'][k % 4]); s.style.animationDelay = `${120 + k * 45}ms`; splats.append(s); }
    const box = el('div', 'urad-cer-box');
    box.append(el('small', 'ura-kicker', 'Uusi arvo'));
    if (RANKS[from]) box.append(el('s', 'urad-cer-old', RANKS[from].name));
    box.append(el('h1', 'urad-cer-name', r.name), el('p', '', r.line));
    if (to >= RANKS.length - 1) box.append(el('p', 'urad-cer-king', 'Kivisatama on sinun.'));
    const go = el('button', 'btn accent', 'Jatketaan'); box.append(go);
    ov.append(splats, box); document.body.append(ov);
    requestAnimationFrame(() => ov.classList.add('on'));
    sfx?.fanfare();
    const end = () => { ov.classList.remove('on'); setTimeout(() => { ov.remove(); resolve(); }, reduced() ? 0 : 320); document.removeEventListener('keydown', key, true); };
    const key = (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); end(); } };
    document.addEventListener('keydown', key, true);
    go.onclick = end; go.focus();
  });
}

// ---------- map extras ----------
function mapExtras(state) {
  const R = mulberry32(6501), jit = {};
  for (const c of CHAPTERS) jit[c.n] = [(R() - 0.5) * 70, (R() - 0.5) * 70];
  return (ctx, now, toPx) => {
    const c = getCareer(); if (!c) return;
    const s = Math.hypot(...toPx(1, 0).map((v, i) => v - toPx(0, 0)[i]));
    const chain = CHAPTERS.filter((ch) => ch.district && DISTRICT_BY_ID[ch.district]);
    // route: done legs as marker, the next leg dashed, the rest faint pencil
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < chain.length - 1; i++) {
      const a = DISTRICT_BY_ID[chain[i].district], b = DISTRICT_BY_ID[chain[i + 1].district], [jx, jy] = jit[chain[i].n];
      const [x0, y0] = toPx(a.x, a.y), [x1, y1] = toPx(b.x, b.y), [mx, my] = toPx((a.x + b.x) / 2 + jx, (a.y + b.y) / 2 + jy);
      const done = chain[i + 1].n <= c.d.chapter, next = chain[i].n === c.d.chapter;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1);
      // the road of the chapters stays in the background: the moving pink line belongs to the next job (map.js)
      if (done) { ctx.strokeStyle = '#ff2d9548'; ctx.lineWidth = 3 * Math.max(0.7, s); ctx.setLineDash([]); }
      else if (next) { ctx.strokeStyle = '#2b2520a0'; ctx.lineWidth = 1.8; ctx.setLineDash([8, 6]); }
      else { ctx.strokeStyle = '#2b252040'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 6]); }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // chapter seals
    for (const ch of chain) {
      const d = DISTRICT_BY_ID[ch.district], [x, y] = toPx(d.x - d.r * 0.72, d.y + d.r * 0.42), done = ch.n < c.d.chapter, cur = ch.n === c.d.chapter;
      ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fillStyle = done ? INK : cur ? '#ff2d95' : '#e9dcc0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = done || cur ? '#fff' : INK; ctx.font = '700 13px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(done ? '✓' : String(ch.n), x, y + 4.5);
    }
    // "olet tässä"
    const curCh = chain.find((ch) => ch.n === c.d.chapter);
    if (curCh) {
      const d = DISTRICT_BY_ID[curCh.district], [x, y] = toPx(d.x + d.r * 0.55, d.y - d.r * 0.85), bob = reduced() ? 0 : Math.sin(now / 420) * 2;
      ctx.save(); ctx.translate(x, y + bob); ctx.rotate(-0.08);
      ctx.font = '700 14px "Barlow Condensed", sans-serif'; ctx.textAlign = 'left';
      const tw = ctx.measureText('OLET TÄSSÄ').width;
      ctx.fillStyle = '#ffe14d'; ctx.fillRect(-4, -13, tw + 8, 18); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(-4, -13, tw + 8, 18);
      ctx.fillStyle = INK; ctx.fillText('OLET TÄSSÄ', 0, 1);
      ctx.beginPath(); ctx.moveTo(4, 6); ctx.quadraticCurveTo(-6, 18, -16, 22); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-16, 22); ctx.lineTo(-9, 22); ctx.moveTo(-16, 22); ctx.lineTo(-13, 16); ctx.stroke();
      ctx.restore();
    }
    // crown for the king
    if (c.rank >= RANKS.length - 1 && DISTRICT_BY_ID.vesitorni) {
      const d = DISTRICT_BY_ID.vesitorni, [x, y] = toPx(d.x, d.y - d.r * 0.75);
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#f5c518'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(-14, -6); ctx.lineTo(-7, 0); ctx.lineTo(0, -10); ctx.lineTo(7, 0); ctx.lineTo(14, -6); ctx.lineTo(14, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    // small pins for states the main pins skip
    for (const p of state.pins) {
      const [x, y] = toPx(p.x, p.y), col = { needs: '#ff8a1e', failed: '#e2513b', cooldown: '#8d8f93', locked: '#8d8f93' }[p.kind];
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#0005'; ctx.beginPath(); ctx.ellipse(1.5, 1.5, 3.5, 1.8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-6, -7, -6, -17, 0, -17); ctx.bezierCurveTo(6, -17, 6, -7, 0, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 9px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText({ needs: '!', failed: '↺', cooldown: '…', locked: '×' }[p.kind], 0, -8.5);
      ctx.restore();
    }
    ctx.restore();
  };
}
function extraPins(c) {
  const main = new Set(), extra = new Map();
  const items = boardFor(c);
  for (const x of items) if (x.s.st === 'open' || x.s.st === 'done') main.add(x.m.spot || x.m.district);
  for (const x of items) {
    const key = x.m.spot || x.m.district, d = DISTRICT_BY_ID[x.m.district]; if (!d || main.has(key) || extra.has(key)) continue;
    let kind = x.s.st === 'needs' ? 'needs' : x.s.st === 'cooldown' ? 'cooldown' : x.s.st === 'locked' && x.m.chapter === c.d.chapter ? 'locked' : null;
    if (c.ms(x.m.id).st === 'failed') kind = 'failed';
    if (!kind) continue;
    const s = d.spots.find((sp) => sp.id === x.m.spot) || { dx: 0, dy: 0 };
    extra.set(key, { x: d.x + s.dx + 12, y: d.y + s.dy + 4, kind, icon: MISSION_TYPES[x.m.type]?.icon });
  }
  return [...extra.values()];
}

export function initPolish(app, hub) {
  const sfx = makeSfx(app);
  app.uraSfx = sfx;
  // map
  const st = { pins: [] };
  hub.map.set({ extra: mapExtras(st) });
  const cv = hub.root.querySelector('canvas.ura-map'); cv?.addEventListener('click', () => sfx.tick());
  // count-ups and extra pins after each hub render
  const shown = { money: null, rep: null };
  hub.onRender((c, { root }) => {
    st.pins = extraPins(c);
    const mEl = root.querySelector('.ura-money'), rEl = root.querySelector('.ura-rep');
    if (mEl) { const from = shown.money?.slot === c.slot ? shown.money.v : c.money; countUp(mEl, from, c.money, fmtMoney); shown.money = { slot: c.slot, v: c.money }; }
    if (rEl) { const from = shown.rep?.slot === c.slot ? shown.rep.v : c.rep; countUp(rEl, from, c.rep, (v) => `${Math.round(v)} mainetta`); shown.rep = { slot: c.slot, v: c.rep }; }
  });
  // sounds for career events, a ceremony for each rank-up
  let pending = null;
  const flush = () => {
    if (!pending) return;
    if (window.__app?.ura?.runner?.active || document.querySelector('.ura-result[open], .urad-choice[open], .ura-scene[open]') || document.querySelector('.urad-cer')) { setTimeout(flush, 300); return; } // never over the wall mid-job
    const p = pending; pending = null; ceremony(p.from, p.to, sfx);
  };
  onCareer((career) => {
    career.on('money', ({ delta, reason }) => { if (reason === 'debug') return; if (delta > 0) sfx.coin(); else sfx.till(); });
    career.on('rank', ({ from, to }) => { pending = pending ? { from: pending.from, to } : { from, to }; setTimeout(flush, 120); });
    career.on('crew', () => sfx.choose()); career.on('sponsor', () => sfx.choose());
  });
  // a soft paper cue when a brief, shop or stats opens
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      if (!(n instanceof HTMLElement) || n.tagName !== 'DIALOG') continue;
      if (n.classList.contains('ura-brief') || n.classList.contains('urad-stats') || n.classList.contains('urad-choice')) sfx.paper();
      else if (n.classList.contains('ura-shop')) sfx.tick();
    }
  }).observe(document.body, { childList: true });
  return { sfx, ceremony: (from, to) => ceremony(from, to, sfx) };
}
