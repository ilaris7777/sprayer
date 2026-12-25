// First-run guided tour of the studio: a spotlight on the real UI and short Finnish steps.
// Non-blocking: the dim layer ignores the mouse, so every step is done in the real studio.
// A step finishes when the player does the action, or with the Seuraava button.
import { el, keyChips } from './dom.js';

const $ = (s) => document.querySelector(s);

// target(): element to spotlight (null = centred card, no hole). watch(t, done): start listening, return cleanup.
export const STEPS = [
  { id: 'hello', title: 'Tervetuloa studioon', text: 'Käydään perusteet läpi kymmenessä lyhyessä askeleessa. Jokainen etenee, kun teet asian itse, tai Seuraava-napista.', target: () => null, go: 'Aloitetaan' },
  { id: 'spray', title: 'Ensimmäinen veto', text: 'Pidä vasenta painiketta pohjassa ja vedä seinän yli. Purkki suihkuttaa niin kauan kuin painat.', keys: 'Vasen painike', target: () => $('#stage'), inside: true,
    watch: (t) => t.onApp((w) => w && typeof w === 'object' && 'stroke' in w) },
  { id: 'dist', title: 'Etäisyys rullalla', text: 'Rulla vie purkkia lähemmäs tai kauemmas seinästä. Lähellä viiva on terävä, kaukana leveä ja pehmeä.', keys: 'Rulla', target: () => $('#stage'), inside: true,
    watch: (t) => t.onApp((w) => w === 'dist', 3) },
  { id: 'shake', title: 'Ravista purkki', text: 'Pidä R pohjassa hetki. Ravistamaton purkki sylkee ja peittää huonosti.', keys: 'R pohjassa', target: () => $('#cans .can[aria-pressed=true]') || $('#cans'), side: 'top',
    watch: (t) => t.onHold('KeyR', 700) },
  { id: 'caps', title: 'Vaihda cap', text: 'Q ja E vaihtavat suutinta. Skinny tekee tagit ja ohuet linjat, fat isot fillit.', keys: 'Q / E', target: () => $('#caps')?.closest('.beltrow') || $('#caps'), side: 'top',
    watch: (t) => [t.onKey((e) => e.code === 'KeyQ' || e.code === 'KeyE'), t.onClick('#caps')] },
  { id: 'color', title: 'Valitse väri', text: 'Klikkaa väriä paletista, niin se vaihtuu valittuun purkkiin. Numerot 1–0 valitsevat purkin repusta.', keys: '1–0', target: () => $('#palette') || $('#panel'),
    enter: () => $('.tabs [data-tab=colors]')?.click(),
    watch: (t) => [t.onClick('#palette'), t.onClick('#cans'), t.onKey((e) => /^Digit\d$/.test(e.code) && !e.altKey && !e.ctrlKey)] },
  { id: 'tools', title: 'Työkalut', text: 'Vasemmalla ovat spray, tela, sivellin, maskit ja apuvälineet. Kokeile vaikka telaa J:llä ja palaa sprayhin B:llä.', keys: 'J / B', target: () => $('#tools'),
    watch: (t) => t.onApp((w) => w === 'tool') },
  { id: 'masks', title: 'Maskit', text: 'Teippi, pahvi ja sapluuna suojaavat seinää. Maalaa yli ja irrota P:llä, niin reuna jää terävä.', keys: 'T / C / V', target: () => $('#tools .tgroup[data-label=Maskit]') || $('#tools'),
    watch: (t) => t.onApp((w) => w === 'tool' && ['tape', 'card', 'stencil'].includes(t.app.tool)) },
  { id: 'undo', title: 'Kumoa', text: 'Ctrl+Z kumoaa ja Ctrl+Shift+Z palauttaa. Historia-välilehdeltä voit hypätä mihin tahansa vaiheeseen.', keys: 'Ctrl+Z', target: () => $('#undo')?.parentElement,
    watch: (t) => [t.onKey((e) => (e.ctrlKey || e.metaKey) && (e.code === 'KeyZ' || e.code === 'KeyY')), t.onClick('#undo'), t.onClick('#redo')] },
  { id: 'clean', title: 'Pelkkä seinä', text: 'Tab piilottaa paneelit, niin seinä täyttää ruudun. Paina Tab uudelleen, niin ne palaavat.', keys: 'Tab', target: () => $('#stage'), inside: true,
    watch: (t) => t.onClean() },
  { id: 'help', title: 'Ohjeet aina mukana', text: 'F1 avaa haettavat ohjeet ja kaikki pikanäppäimet. Sieltä voit myös käydä tämän esittelyn uudelleen.', keys: 'F1', target: () => $('#helpBtn'),
    watch: (t) => t.onHelp() },
];

export function createTour(app, { onDone } = {}) {
  let root = null, spot = null, card = null, i = 0, cleanups = [], tick = 0, finishing = 0, lastRect = '';

  function build() {
    spot = el('div', { class: 'op-spot' });
    card = el('div', { class: 'op-tcard', role: 'dialog', 'aria-live': 'polite', 'aria-label': 'Esittely' });
    root = el('div', { id: 'opTour', class: 'op-tour' }, [spot, card]);
    document.body.append(root);
  }

  // listener helpers handed to each step's watch()
  const helpers = {
    app,
    onApp(test, times = 1) { let n = 0; return app.on((w) => { if (test(w) && ++n >= times) done(); }); },
    onKey(test) { const f = (e) => { if (test(e)) done(); }; window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true); },
    onClick(sel) { const f = (e) => { if (e.target.closest && e.target.closest(sel)) done(); }; document.addEventListener('pointerdown', f, true); return () => document.removeEventListener('pointerdown', f, true); },
    onHold(code, ms) {
      let t = null;
      const dn = (e) => { if (e.code === code && !t) t = setTimeout(done, ms); };
      const up = (e) => { if (e.code === code) { clearTimeout(t); t = null; } };
      window.addEventListener('keydown', dn, true); window.addEventListener('keyup', up, true);
      return () => { clearTimeout(t); window.removeEventListener('keydown', dn, true); window.removeEventListener('keyup', up, true); };
    },
    onClean() {
      const a = $('#app'); let hidden = false;
      const mo = new MutationObserver(() => {
        const c = a.classList.contains('clean');
        if (c && !hidden) { hidden = true; setText('Hienoa. Nyt paina Tab uudelleen, niin paneelit palaavat.'); }
        else if (!c && hidden) done();
      });
      mo.observe(a, { attributes: true, attributeFilter: ['class'] });
      return () => mo.disconnect();
    },
    onHelp() { const f = (e) => { if (e.detail && e.detail.open) done(true); }; document.addEventListener('opastus:help', f); return () => document.removeEventListener('opastus:help', f); },
  };

  function setText(t) { const p = card.querySelector('.op-ttext'); if (p) p.textContent = t; place(); }

  function clear() { for (const c of cleanups) try { c(); } catch { /* listener gone */ } cleanups = []; }

  function show(k) {
    clear(); clearTimeout(finishing); finishing = 0;
    i = k; const s = STEPS[i];
    if (s.enter) s.enter();
    const n = STEPS.length - 1;
    const dots = el('div', { class: 'op-dots', 'aria-hidden': 'true' }, STEPS.slice(1).map((_, j) => el('i', { class: j + 1 < i ? 'd' : j + 1 === i ? 'on' : '' })));
    const skip = el('button', { class: 'btn ghost small', type: 'button', 'data-op': 'skip', text: i === 0 ? 'Ohita esittely' : 'Lopeta', onclick: () => end(false) });
    const next = el('button', { class: 'btn accent small', type: 'button', 'data-op': 'next', text: s.go || (i === n ? 'Valmis' : 'Seuraava'), onclick: () => advance() });
    card.replaceChildren(...[
      i ? el('div', { class: 'op-step' }, [el('span', { text: `${i}/${n}` }), dots]) : el('div', { class: 'op-step' }, el('span', { class: 'op-brand', text: 'SPRAYER 6500' })),
      el('h3', { class: 'op-ttitle', text: s.title }),
      el('p', { class: 'op-ttext', text: s.text }),
      s.keys ? el('div', { class: 'op-do' }, [el('span', { class: 'op-dolbl', text: 'Kokeile' }), keyChips(s.keys)]) : null,
      el('div', { class: 'op-tbtns' }, [skip, next]),
    ].filter(Boolean)); // replaceChildren would print a null as text
    card.dataset.step = s.id;
    card.classList.remove('ok', 'op-pop'); void card.offsetWidth; card.classList.add('op-pop');
    root.classList.toggle('nohole', !s.target());
    lastRect = '';
    place();
    if (s.watch) cleanups = [].concat(s.watch(helpers)).filter(Boolean);
  }

  // the action was done: tick, a short beat, next step
  function done(last) {
    if (finishing) return;
    clear();
    card.classList.add('ok');
    const btn = card.querySelector('[data-op=next]'); if (btn) btn.textContent = 'Hienoa!';
    if (last || i === STEPS.length - 1) { finishing = setTimeout(() => end(true), 500); return; }
    finishing = setTimeout(() => advance(), 750);
  }
  function advance() { if (i >= STEPS.length - 1) { end(true); return; } show(i + 1); }

  // spotlight and card placement; cheap enough to run on a slow interval
  function place() {
    if (!root) return;
    const s = STEPS[i], t = s.target();
    const vw = innerWidth, vh = innerHeight;
    let r = t && t.getBoundingClientRect();
    if (r && (r.width < 2 || r.height < 2)) r = null;
    if (!r) {
      // no target (or it is hidden): dim everything, card in the middle
      spot.style.cssText = `left:${vw / 2}px;top:${vh / 2}px;width:0;height:0`;
      const cw = card.offsetWidth, ch = card.offsetHeight;
      card.style.left = Math.round((vw - cw) / 2) + 'px'; card.style.top = Math.round((vh - ch) / 2) + 'px';
      return;
    }
    const key = `${r.left|0},${r.top|0},${r.width|0},${r.height|0},${vw},${vh},${card.offsetHeight}`;
    if (key === lastRect) return; lastRect = key;
    const pad = s.inside ? -6 : 6;
    spot.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    const cw = card.offsetWidth, ch = card.offsetHeight, g = 18;
    let x, y;
    if (s.inside) { x = r.left + (r.width - cw) / 2; y = r.top + 22; }
    else if (s.side === 'top' && r.top - g - ch > 8) { x = r.left + Math.min(r.width / 2, 160) - cw / 2; y = r.top - g - ch; }
    else if (r.right + g + cw < vw - 8) { x = r.right + g; y = r.top + r.height / 2 - ch / 2; }
    else if (r.left - g - cw > 8) { x = r.left - g - cw; y = r.top + r.height / 2 - ch / 2; }
    else if (r.top - g - ch > 8) { x = r.left + r.width / 2 - cw / 2; y = r.top - g - ch; }
    else { x = r.left + r.width / 2 - cw / 2; y = r.bottom + g; }
    card.style.left = Math.round(Math.min(vw - cw - 8, Math.max(8, x))) + 'px';
    card.style.top = Math.round(Math.min(vh - ch - 8, Math.max(8, y))) + 'px';
  }

  function onKey(e) {
    if (!root || document.querySelector('dialog[open]')) return;
    if (e.code === 'Enter' && !e.repeat && !(e.target.closest && e.target.closest('input, select, textarea'))) { e.preventDefault(); advance(); }
  }

  function start() {
    if (active()) return;
    if (!root) build();
    root.hidden = false; root.classList.remove('op-out');
    requestAnimationFrame(() => root.classList.add('op-on'));
    $('#app')?.classList.remove('clean');
    show(0);
    tick = setInterval(place, 250);
    addEventListener('resize', place);
    addEventListener('keydown', onKey);
    app.opastusTour = true;
  }
  function end(completed) {
    clear(); clearTimeout(finishing); finishing = 0; clearInterval(tick);
    removeEventListener('resize', place); removeEventListener('keydown', onKey);
    app.opastusTour = false;
    if (root) { root.classList.remove('op-on'); root.classList.add('op-out'); setTimeout(() => { if (root && !app.opastusTour) root.hidden = true; }, 320); }
    if (onDone) onDone(completed);
  }
  const active = () => !!(root && !root.hidden && app.opastusTour);
  return { start, end: () => active() && end(false), active, get step() { return STEPS[i] && STEPS[i].id; }, next: advance };
}
