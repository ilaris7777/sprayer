// Feature 'jam': legal-wall jam, the player and 2–4 AI writers on one long wall.
// The mode lives in js/compete/jam.js. Hooks are instance wrappers set here,
// so app.js, view.js and main.js stay untouched:
//  - app.tick: runs the writers after the normal tick
//  - app.undo / redo / jumpHistory: no undo in a jam, as on a real wall
//  - actions.changeWall: refused while a jam runs
//  - view.drawBattle: also draws the slot lines, names and the writers' hands
//  - app.thumb / thumbLater: keep the aspect of the long jam wall in thumbnails
import { addMenuItem } from '../ui/menu-ext.js';
import { createJam } from '../compete/jam.js';

function fitThumb(c, w, h) {
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  const x = t.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.fillStyle = '#121214'; x.fillRect(0, 0, w, h);
  const s = Math.min(w / c.width, h / c.height), dw = c.width * s, dh = c.height * s;
  x.drawImage(c, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return t;
}

export default {
  id: 'jam',
  init(app, view, actions) {
    const jam = createJam(app, view, actions);
    app.jamUI = jam;

    const tick = app.tick.bind(app);
    app.tick = (dt, t) => { tick(dt, t); if (app.jam && app.eng) app.jam.tick(dt); };
    const NO = 'Jamissa ei voi kumota, kuten oikealla seinällä';
    for (const k of ['undo', 'redo', 'jumpHistory']) {
      const f = app[k].bind(app);
      app[k] = (...a) => (app.jam ? (k === 'redo' ? undefined : app.toast(NO)) : f(...a));
    }
    const cw = actions.changeWall;
    actions.changeWall = (...a) => {
      if (app.jam) { app.toast('Jam on kesken: lopeta se ensin', 2600); return Promise.resolve(false); }
      return cw.apply(actions, a);
    };
    const db = view.drawBattle.bind(view);
    view.drawBattle = (ctx) => { db(ctx); if (app.jam) jam.draw(ctx); };

    // a long wall in a 2:1 thumbnail: letterbox instead of squashing
    const long = () => app.eng && Math.abs(app.eng.W / app.eng.H - 2) > 0.05 && app.viewer?.comp;
    const th = app.thumb?.bind(app);
    if (th) app.thumb = (w = 224, h = 112, q = 0.7) => {
      if (!long()) return th(w, h, q);
      try { return fitThumb(app.viewer.comp, w, h).toDataURL('image/jpeg', q); } catch { return null; }
    };
    const tl = app.thumbLater?.bind(app);
    if (tl) app.thumbLater = (done, w = 224, h = 112, q = 0.7) => {
      if (!long()) return tl(done, w, h, q);
      fitThumb(app.viewer.comp, w, h).toBlob((b) => { if (b) done(URL.createObjectURL(b)); }, 'image/jpeg', q);
    };

    addMenuItem({ go: 'jam', title: 'Jam', sub: 'Pitkä seinä, sinä ja 2–4 writeriä', order: 50, keepMenu: true, open: () => jam.open() });
  },
};
