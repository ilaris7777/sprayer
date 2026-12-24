// Result celebrations (viimeistely): stars stamp in, the score counts up and paint drops
// burst over the screen. Presentation only: grades and saved progress are untouched.
// Runs a short rAF loop only while drops are in the air, nothing when idle.
import { fmtScore } from '../judging/jury.js';

export const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const INKS = ['#ff2d95', '#ffe14d', '#29e3ff', '#b8f05a', '#ff7a3d', '#9d7bff', '#f4f1ea'];

// count a number element up from 0; fmt formats the shown value
export function countUp(el, to, { ms = 900, delay = 0, fmt = (v) => String(Math.round(v)) } = {}) {
  if (!el) return;
  if (reduced() || !(to > 0)) { el.textContent = fmt(to); return; }
  const t0 = performance.now() + delay;
  el.textContent = fmt(0); el.classList.add('fx-counting');
  const step = (now) => {
    if (!el.isConnected) return;
    const u = Math.min(1, Math.max(0, (now - t0) / ms)), e = 1 - (1 - u) ** 3;
    el.textContent = fmt(u >= 1 ? to : to * e);
    if (u < 1) requestAnimationFrame(step);
    else { el.classList.remove('fx-counting'); el.classList.add('fx-landed'); }
  };
  requestAnimationFrame(step);
}

// paint-drop confetti from a point (viewport px); n drops
let layer = null;
export function paintBurst(x, y, n = 40, { spread = 1, rect = null } = {}) {
  if (reduced() || n <= 0) return;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  if (layer) layer.remove();
  const cv = document.createElement('canvas'); cv.className = 'fx-drops'; cv.setAttribute('aria-hidden', 'true');
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  // a popover sits in the top layer above an open modal dialog
  const host = document.createElement('div'); host.className = 'fx-dropshost'; host.append(cv);
  if (host.showPopover) { host.popover = 'manual'; document.body.append(host); try { host.showPopover(); } catch { /* old browser */ } }
  else (document.querySelector('dialog[open]') || document.body).append(host);
  layer = host;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  let seed = (Date.now() % 9973) + 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const drops = [];
  for (let i = 0; i < n; i++) {
    // from the top edge of a dialog (rect) the drops fly up and rain past it; else a burst from x, y
    const edge = !!rect;
    const a = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * (edge ? 0.55 : 1.25 * spread), v = edge ? 620 + rnd() * 520 : 380 + rnd() * 620;
    const px = edge ? rect.left + 20 + rnd() * (rect.width - 40) : x + (rnd() - 0.5) * 30, py = edge ? rect.top + 4 : y + (rnd() - 0.5) * 16;
    drops.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.6 + rnd() * 5, c: INKS[Math.floor(rnd() * INKS.length)], d: edge ? rnd() * 0.35 : rnd() * 0.12 });
  }
  let last = performance.now(); const t0 = last;
  const frame = (now) => {
    if (layer !== host) return;
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    const age = (now - t0) / 1000;
    g.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of drops) {
      if (age < p.d) { alive++; continue; }
      p.vy += 1500 * dt; p.vx *= 1 - 0.9 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y - p.r * 4 > H) continue;
      alive++;
      const sp = Math.hypot(p.vx, p.vy), k = 1.6 + Math.min(3.2, sp / 260);
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx));
      g.globalAlpha = Math.max(0, Math.min(1, 3 - age));
      g.fillStyle = p.c;
      g.beginPath(); g.arc(0, 0, p.r, -Math.PI / 2, Math.PI / 2); g.lineTo(-p.r * k, 0); g.closePath(); g.fill();
      g.fillStyle = '#ffffff88'; g.beginPath(); g.arc(p.r * 0.25, -p.r * 0.35, p.r * 0.28, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    if (alive && age < 3.2) requestAnimationFrame(frame); else { host.remove(); if (layer === host) layer = null; }
  };
  requestAnimationFrame(frame);
}

const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

// called with app events { celebrate: { kind: 'phase'|'lesson'|'jury', dlg, stars, score, el } }
export function celebrate({ kind, dlg, stars = 0, score = 0, el }) {
  if (!dlg) return;
  dlg.classList.remove('fx-cel'); void dlg.offsetWidth; dlg.classList.add('fx-cel', `fx-${kind}`);
  if (kind === 'jury') {
    const b = el?.querySelector('b');
    countUp(b, score, { ms: 1100, fmt: (v) => fmtScore(v) });
    if (b && score >= 5) setTimeout(() => { if (dlg.open) paintBurst(...centerOf(b), score >= 8 ? 70 : score >= 6.5 ? 40 : 18, { rect: dlg.getBoundingClientRect() }); }, reduced() ? 0 : 900);
    return;
  }
  const st = dlg.querySelectorAll('.rbig .stars i');
  st.forEach((s, i) => s.style.setProperty('--k', i));
  const sc = dlg.querySelector('.rscore');
  if (sc) { sc.dataset.final = String(score); countUp(sc, score, { ms: 900, delay: 120 }); }
  dlg.querySelectorAll('.rbar i').forEach((b, i) => b.style.setProperty('--k', i));
  const n = (stars >= 3 ? 64 : stars === 2 ? 38 : stars === 1 ? 16 : 0) * (kind === 'lesson' ? 1.5 : 1);
  if (sc && n) setTimeout(() => { if (dlg.open) paintBurst(...centerOf(sc), Math.round(n), { rect: dlg.getBoundingClientRect() }); }, reduced() ? 0 : 420 + stars * 160);
}
