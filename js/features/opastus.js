// Feature 'opastus': first-run studio tour, searchable help (F1 / Ohjeet) and one-time tool hints.
// Code lives in js/help/. The help replaces the old openHelp() through setHelpImpl() in panels.js.
import { setHelpImpl } from '../ui/panels.js';
import { load, save } from '../shared/storage.js';
import { createHelp } from '../help/help.js';
import { createTour } from '../help/tour.js';
import { createHints } from '../help/hints.js';

const KEY = 'opastus', VER = 1;

export default {
  id: 'opastus',
  init(app) {
    const st = Object.assign({ tourDone: false, hints: {} }, load(KEY, VER, {}));
    const persist = () => save(KEY, VER, st);
    // automated browsers (other agents' tests) get no surprise overlays unless the URL asks: ?opastus
    const auto = !navigator.webdriver || new URLSearchParams(location.search).has('opastus');
    // a mode of its own runs (jam, tournament / daily / style battle, career mission, sketchbook): no tour, no hints
    const inMode = () => !!(app.lesson || app.battle || app.jam || app.career || app.ura?.runner?.active || app.overlay === 'bbook' || app.overlay === 'learn' || app.ura?.hub?.visible);
    const inStudio = () => app.eng && !app.overlay && !inMode() && !document.querySelector('dialog[open]') && document.getElementById('loading')?.hidden !== false;

    const tour = createTour(app, { onDone: (completed) => {
      st.tourDone = true; persist();
      if (completed) app.toast('Esittely valmis. Hyvää sessiota!', 2600);
    } });
    const help = createHelp({ onTour: () => { app.menu?.closeMenu?.(); setTimeout(() => tour.start(), 120); } });
    setHelpImpl(() => help.open());
    const hints = createHints(app, {
      seen: (id) => !!st.hints[id],
      markSeen: (id) => { st.hints[id] = 1; persist(); },
      allowed: () => auto && !tour.active() && !inMode(),
    });

    // the tour starts once, the first time the player is in the studio
    if (auto && !st.tourDone) {
      let since = 0;
      const poll = setInterval(() => {
        if (st.tourDone || tour.active()) { clearInterval(poll); return; }
        // wait until the studio has been calm for a moment, then begin
        if (!inStudio()) { since = 0; return; }
        if (!since) { since = performance.now(); return; }
        if (performance.now() - since > 600) { clearInterval(poll); tour.start(); }
      }, 400);
    }

    app.opastus = {
      tour, help, hints,
      reset() { st.tourDone = false; st.hints = {}; persist(); },
      state: () => JSON.parse(JSON.stringify(st)),
    };
  },
};
