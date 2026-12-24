// Feature 'writerit': the Writerit gallery of AI writers, opened from the
// battle setup dialog (a button next to Peruuta). See features/index.js.
import { createWriterGallery } from '../rivals/gallery.js';

export default {
  id: 'writerit',
  init(app) {
    const gal = createWriterGallery(app);
    app.writerGallery = gal;
    const row = document.querySelector('#dlgBattle .row.end');
    if (row && !row.querySelector('#btWriters')) {
      const b = document.createElement('button');
      b.id = 'btWriters'; b.type = 'button'; b.className = 'btn ghost wrbtn'; b.textContent = 'Writerit';
      b.title = 'Kaikki writerit, tyylit ja oma saldosi heitä vastaan';
      b.addEventListener('click', () => gal.open());
      row.prepend(b);
    }
  },
};
