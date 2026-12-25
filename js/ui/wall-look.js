// Something to see while a wall is being built: the same wall baked small (a tenth of a second in a worker) and scaled up,
// dimmed behind the waiting text in the place where the real wall will be. The real one fades in when it is ready.
// Follows the { loading, spec } events of app.loadWall; the veil (busy.js) keeps input blocked all the while.
import { quickWall } from '../surfaces/baker.js';

const PPC = 1.5, DIM = 0.5, FADE = 450; // px per cm; brightness; ms, a little over the css fade (css/polish.css, .wlook)

export function createWallLook(app) {
  const stage = document.getElementById('stage'), hosts = [[document.querySelector('#busy .bz'), document.getElementById('busy')], [document.getElementById('loading'), document.getElementById('loading')]].filter((h) => h[0]);
  let turn = 0, clearT = 0;

  function picture(w) {
    const c = document.createElement('canvas'); c.width = w.W; c.height = w.H; c.className = 'wlook'; c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d'), img = g.createImageData(w.W, w.H), d = img.data, L = w.lit;
    for (let i = 0, o = 0; o < d.length; i += 3, o += 4) { d[o] = L[i] * DIM; d[o + 1] = L[i + 1] * DIM; d[o + 2] = L[i + 2] * DIM; d[o + 3] = 255; } // dimmed here: a css filter under the spinner slows the bake where the page is drawn without a graphics card
    g.putImageData(img, 0, 0);
    return c;
  }
  const clear = () => { for (const [host, top] of hosts) { host.querySelector('.wlook')?.remove(); top.classList.remove('look'); } };
  // where View.fit() puts the whole wall, in the coordinates of the host
  function place(c, host, spec) {
    const s = stage.getBoundingClientRect(), fixed = host.id !== 'loading', k = Math.min((s.width - 40) / spec.W, (s.height - 40) / spec.H), w = spec.W * k, h = spec.H * k;
    Object.assign(c.style, { left: `${(fixed ? s.left : 0) + (s.width - w) / 2}px`, top: `${(fixed ? s.top : 0) + (s.height - h) / 2}px`, width: `${w}px`, height: `${h}px` });
  }
  async function look(spec) {
    const mine = ++turn, wc = spec.W / spec.ppc, hc = spec.H / spec.ppc;
    const w = await quickWall(spec.id, Math.round(wc * PPC), Math.round(hc * PPC), PPC, spec.seed);
    if (!w || mine !== turn) return; // the real wall came first
    clearTimeout(clearT); clear();
    const [host, top] = app.isBusy?.() ? hosts[0] : hosts[hosts.length - 1], c = picture(w); // the veil, or the stage when the first wall loads
    place(c, host, spec); host.prepend(c); top.classList.add('look');
  }
  // the picture leaves when both the wall and the work after it (setting up a mission) are done
  // (the first frames of a new wall are slow, so the fade is timed from the first one that was drawn)
  function leave() { const mine = turn; requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(clearT); clearT = setTimeout(() => { if (mine !== turn) return; if (app.isBusy?.()) leave(); else clear(); }, FADE); })); }
  app.on((w) => {
    if (!w || typeof w !== 'object' || !('loading' in w)) return;
    if (w.loading && w.spec) look(w.spec); else if (!w.loading && !w.more) { turn++; leave(); }
  });
}
