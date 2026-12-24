// Feature 'blackbook': Luonnoskirja (sketchbook mode with blackbook tasks),
// sketches saved to the gallery as kind 'luonnos' and used on the wall as a
// faint reference. Code in js/blackbook/. See features/index.js.
import { addMenuItem } from '../ui/menu-ext.js';
import { createBook } from '../blackbook/book.js';
import { createRef } from '../blackbook/ref.js';

export default {
  id: 'blackbook',
  init(app, view, actions) {
    let ref = null;
    const emit = (type, detail) => { try { document.dispatchEvent(new CustomEvent('sprayer:blackbook', { detail: { type, ...detail } })); } catch { /* old browser */ } };
    const book = createBook(app, actions, {
      useOnWall: (work) => ref.useAndGo(work),
      onSave: (work) => emit('save', { id: work.id, task: work.task, score: work.score }),
      onGrade: (task, g) => emit('grade', { task: task.id, score: g.score, stars: g.stars }),
    });
    ref = createRef(app, view, actions, book);
    app.blackbook = { book, ref };
    actions.openBlackbook = (task) => book.open(task);
    app.openSketch = (id) => ref.openViewer(id); // gallery cards of kind 'luonnos' open here
    addMenuItem({ go: 'luonnoskirja', title: 'Luonnoskirja', sub: 'Blackbook-tehtävät: luonnostele ennen seinää', order: 30, open: () => book.open() });
    setTimeout(() => ref.restore(), 800);
  },
};
