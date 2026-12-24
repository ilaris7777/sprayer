// Feature 'saavutukset': achievements, unlock toasts and lifetime statistics.
// Code lives in js/progress/ (public API: js/progress/achievements.js).
import { addMenuItem } from '../ui/menu-ext.js';
import { createTracker } from '../progress/tracker.js';
import { createToasts } from '../progress/toast.js';
import { createScreen } from '../progress/screen.js';
import * as achievements from '../progress/achievements.js';

export default {
  id: 'saavutukset',
  init(app, view, actions) {
    // back returns where the screen was opened from: the main menu or the studio (toast click)
    let fromMenu = true;
    const screen = createScreen(app, { onBack: () => { app.overlay = null; if (fromMenu) actions.showMenu(); } });
    const open = (tab, menu) => { fromMenu = menu; app.overlay = 'achv'; screen.open(tab); };
    const openScreen = (tab = 'ach') => { const m = document.querySelector('#menu'); const menu = !!(m && !m.hidden); if (m) m.hidden = true; open(tab, menu); };
    const tracker = createTracker(app);
    createToasts(app, { onOpen: () => openScreen('ach') });
    addMenuItem({ go: 'saavutukset', title: 'Saavutukset', sub: 'Tarrat, tilastot ja ennätykset', order: 80, open: () => open('ach', true) });
    actions.openAchievements = openScreen;
    app.achievements = { ...achievements, screen, tracker };
  },
};
