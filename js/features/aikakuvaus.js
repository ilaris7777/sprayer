// Feature 'aikakuvaus' (timelapse): replays how a work was painted, from the
// stroke log, in its own engine; saves it as WebM. See js/timelapse/.
import { createTimelapseUI } from '../timelapse/ui.js';
import { fromApp, pack } from '../timelapse/record.js';
import { gallery } from '../data/gallery.js';

export default {
  id: 'aikakuvaus',
  init(app, view, actions) {
    const ui = createTimelapseUI(app, actions);
    app.timelapse = ui;
    actions.openTimelapse = () => ui.openLive();
    // menu.js stores this with every gallery work (gzip-packed log)
    app.timelapsePack = () => (app.eng && app.slog?.n ? pack(fromApp(app), app.stencils) : Promise.resolve(null));

    // studio top bar: next to the jury
    const jury = document.getElementById('juryBtn');
    if (jury) {
      const b = document.createElement('button');
      b.id = 'tlBtn'; b.className = 'btn ghost'; b.textContent = 'Aikakuvaus'; b.title = 'Katso miten seinä maalattiin ja tallenna video';
      b.addEventListener('click', () => { if (app.battle) return app.toast('Aikakuvaus aukeaa battlen jälkeen'); ui.openLive(); });
      jury.before(b);
    }
    // gallery detail view: shown when the work has a saved log
    const dlgW = document.getElementById('dlgWork'), png = document.getElementById('wkPng');
    if (dlgW && png) {
      const b = document.createElement('button');
      b.id = 'wkTl'; b.className = 'btn'; b.textContent = 'Aikakuvaus'; b.hidden = true;
      png.before(b);
      let work = null;
      const sync = async () => {
        const id = dlgW.dataset.work; work = null; b.hidden = true;
        if (!id || !dlgW.open) return;
        try { const w = await gallery.get(id); if (w && w.id === dlgW.dataset.work && w.tl) { work = w; b.hidden = false; } } catch { /* no gallery */ }
      };
      new MutationObserver(sync).observe(dlgW, { attributes: true, attributeFilter: ['data-work', 'open'] });
      b.addEventListener('click', () => { if (work) ui.openWork(work); });
    }
  },
};
