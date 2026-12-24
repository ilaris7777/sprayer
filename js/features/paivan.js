// Feature 'paivan': Päivän battle (one seeded battle per day) and Tyylibattle
// (given style and word on a ready letter template). See features/index.js.
import { addMenuItem } from '../ui/menu-ext.js';
import { createDaily } from '../compete/daily.js';

export default {
  id: 'paivan',
  init(app, view, actions) {
    const d = createDaily(app, view, actions);
    app.daily = d;
    const item = { go: 'paivan', title: 'Päivän battle', sub: d.subText(), order: 30, open: () => d.openDaily(true) };
    addMenuItem(item);
    d.bindMenuItem(item);
    addMenuItem({ go: 'tyylibattle', title: 'Tyylibattle', sub: 'Valmis kirjainpohja, tuomarit katsovat tyyliä', order: 31, open: () => d.openStyle(true) });
  },
};
