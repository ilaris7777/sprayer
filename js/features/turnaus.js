// Feature 'turnaus': tournament toy → king (js/compete/tournament.js). See features/index.js.
import { addMenuItem } from '../ui/menu-ext.js';
import { createTournament } from '../compete/tournament.js';

export default {
  id: 'turnaus',
  init(app, view, actions) {
    const t = createTournament(app, view, actions);
    app.tournament = t;
    actions.openTournament = () => t.open();
    addMenuItem({ go: 'turnaus', title: 'Turnaus', sub: 'Kahdeksan writeriä, kolme kierrosta, yksi kruunu', order: 55, keepMenu: true, open: () => t.open() });
  },
};
