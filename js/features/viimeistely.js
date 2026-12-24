// Feature 'viimeistely': premium presentation layer. Menu layout and motion, result
// celebrations, transitions and focus styles (css/polish.css). No gameplay changes.
import { celebrate, paintBurst, countUp } from '../fx/celebrate.js';
import { bindMenuFx } from '../fx/menufx.js';

export default {
  id: 'viimeistely',
  init(app) {
    app.fx = { celebrate, paintBurst, countUp };
    app.on((w) => { if (w && typeof w === 'object' && w.celebrate) { try { celebrate(w.celebrate); } catch (e) { console.warn('fx', e); } } });
    bindMenuFx(app);
  },
};
