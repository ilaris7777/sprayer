// Main menu background: the best AI writer paints tags on a hall of fame wall behind the menu (menu-painter.js).
// The painter lives in a worker with its own canvas, so the menu never stalls; where that is not possible it paints
// on the page and only the wall is baked elsewhere. Runs only while the menu is open and frees its engine soon after.
import { createPainter, MENU_W, MENU_H } from './menu-painter.js';
import { wallAside } from '../surfaces/baker.js';
import { lastKing } from '../career/meta.js'; // [maalit] the last king is still on the wall

const REST = 15000;  // ms with the menu closed before the engine is let go
const START = 10000; // ms for the worker's code to load before the page paints by itself

export function createMenuBg(app) {
  const menu = document.getElementById('menu');
  const seed = (Date.now() % 100000) + 1;
  const bg = app.menuBg = { ready: false, mode: 'wait' }; // for tests and curiosity
  let cv = null, to = null, painter = null, restT = 0, freed = false;

  function canvas() {
    const c = document.createElement('canvas');
    c.className = 'mbg fade'; /* fades in when the wall is there */ c.width = MENU_W; c.height = MENU_H; c.setAttribute('aria-hidden', 'true');
    if (cv) cv.replaceWith(c); else menu.prepend(c);
    cv = c;
  }
  const fade = (on) => cv.classList.toggle('fade', on);
  const open = () => !menu.hidden && !document.hidden;
  function sync() {
    const on = open();
    clearTimeout(restT);
    if (on) freed = false; else restT = setTimeout(() => { freed = true; to?.({ free: true }); painter?.free(); bg.ready = false; }, REST);
    to?.(on ? { run: on, king: lastKing() } : { run: on });
    if (painter && on) { painter.king = lastKing(); start(); }
  }

  // ---- on the page ----
  let going = false, last = 0;
  function start() { if (!going) { going = true; last = 0; requestAnimationFrame(frame); } }
  function frame(now) {
    if (!open() || !painter) { going = false; return; }
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, now - (last || now)) / 1000); last = now;
    painter.step(dt); bg.ready = painter.ready;
  }
  function onPage() {
    if (painter) return;
    to = null; bg.mode = 'sivu'; canvas();
    painter = createPainter({ g: cv.getContext('2d'), tuning: app.tuning, seed, bake: wallAside, fade });
    sync();
  }

  // ---- in a worker ----
  function inWorker() {
    const wk = new Worker(new URL('./menubg-worker.js', import.meta.url), { type: 'module' });
    const giveUp = () => { clearTimeout(slow); wk.terminate(); onPage(); };
    const slow = setTimeout(giveUp, START);
    wk.onerror = (e) => { e.preventDefault?.(); giveUp(); };
    wk.onmessage = ({ data: d }) => {
      if (d.hi) {
        clearTimeout(slow);
        try { const c = cv.transferControlToOffscreen(); wk.postMessage({ canvas: c, tuning: { ...app.tuning }, seed, fine: app.settings.fine !== false }, [c]); }
        catch { return giveUp(); }
        to = (m) => wk.postMessage(m); bg.mode = 'työläinen'; sync();
      }
      if (d.ready != null) bg.ready = d.ready && !freed;
      if (d.fade != null) fade(d.fade);
    };
    let fine = app.settings.fine;
    app.on((w) => { if (w === 'settings' && app.settings.fine !== fine) { fine = app.settings.fine; to?.({ fine: fine !== false }); } });
  }

  canvas();
  try { if (!cv.transferControlToOffscreen) throw new Error('ei OffscreenCanvasia'); inWorker(); } catch { onPage(); }
  new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', sync);
}
