// Menu and screen transitions (viimeistely): parallax logo and wall, a short veil when the
// studio opens, and the dialog/overlay entrances in css/polish.css. Work happens only on
// pointer moves and on screen changes; nothing runs per frame when idle.
import { reduced } from './celebrate.js';

export function bindMenuFx(app) {
  const menu = document.getElementById('menu');
  if (!menu) return;
  // parallax: pointer position as --px/--py in [-1, 1], one style write per frame at most
  let pend = null;
  menu.addEventListener('pointermove', (e) => {
    if (reduced()) return;
    const first = !pend;
    pend = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1];
    if (first) requestAnimationFrame(() => { if (!pend) return; menu.style.setProperty('--px', pend[0].toFixed(3)); menu.style.setProperty('--py', pend[1].toFixed(3)); pend = null; });
  });
  menu.addEventListener('pointerleave', () => { menu.style.setProperty('--px', '0'); menu.style.setProperty('--py', '0'); });

  // studio entrance: when an overlay closes and no other overlay is up, the studio fades in from a veil
  const veil = document.createElement('div'); veil.className = 'fx-veil'; veil.setAttribute('aria-hidden', 'true'); veil.hidden = true;
  document.body.append(veil);
  const enter = () => {
    if (reduced() || document.querySelector('.overlay:not([hidden])')) return;
    veil.hidden = false; veil.classList.remove('go');
    void veil.offsetWidth;
    veil.classList.add('go');
  };
  veil.addEventListener('animationend', () => { veil.hidden = true; veil.classList.remove('go'); });
  new MutationObserver((recs) => {
    if (recs.some((r) => r.target.classList?.contains('overlay') && r.target.hidden && r.oldValue === null)) setTimeout(enter, 0);
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });
}
