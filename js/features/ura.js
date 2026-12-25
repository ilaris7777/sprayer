// Feature 'ura': the career mode (Urapolku). See js/career/ and docs/ura.md.
import { addMenuItem } from '../ui/menu-ext.js';
import { createHub } from '../career/hub.js';
import * as state from '../career/state.js';
import * as missions from '../career/missions.js';
import * as world from '../career/world.js';
import * as economy from '../career/economy.js';
import * as cond from '../career/cond.js';
import * as story from '../career/story.js';
import * as meta from '../career/meta.js';
import * as effects from '../career/effects.js';
import * as skills from '../career/skills.js';
import * as notebook from '../career/notebook.js';
import * as secrets from '../secrets/registry.js';
import { pickOption } from '../career/types/valinta.js';
import '../career/data/index.js';
import { initPlugins } from '../career/plugins.js';
import { initCareerD } from '../career/urad.js'; // builder D: mission types luonnos/kutsu/sopimus, belt picker, stats, polish

export default {
  id: 'ura',
  init(app, view, actions) {
    const hub = createHub(app, view, actions);
    // a reload in the middle of a career mission: give the free mode its own realism back
    try { const all = state.loadAll(), d = all.slots[all.active]; if (d?.runRealism && app.settings.realism !== d.runRealism) app.setSetting('realism', d.runRealism); } catch (e) { console.error(e); }
    // public API for other features (jam, turnaus, saavutukset...) and tests
    app.ura = {
      hub, runner: hub.runner, state, missions, world, economy, cond, story, meta, effects, skills, notebook, secrets,
      get career() { return state.getCareer(); },
      open: () => hub.open(),
      registerMissionType: missions.registerMissionType,
      registerMissions: missions.registerMissions,
      debug: {
        newCareer: (tag = 'TESTI', slot = 0) => { const c = state.newCareer(slot, tag); hub.render(); return c.d; },
        // rep from here also passes the rank trials on the way (trials: false keeps them ahead)
        give: (money = 0, rep = 0, { trials = true } = {}) => { const c = state.getCareer(); c.addMoney(money, 'debug'); c.addRep(rep, 'debug'); if (trials) { for (let r = 1; r <= economy.rankFor(c.rep); r++) c.d.trials[r] ||= 1; c.checkRank(); } c.save(); hub.render(); },
        route: (id) => { const c = state.getCareer(); c.d.route = null; c.setRoute(id); c.setMs('c4-00', { st: 'done', done: 1, at: Date.now() }); c.save(); hub.render(); },
        choose: (missionId, optionId) => { const c = state.getCareer(), r = pickOption(c, missions.MISSION_BY_ID[missionId], optionId); if (r) c.setMs(missionId, { st: 'done', done: 1, at: Date.now() }); c.save(); hub.render(); return !!r; },
        effects: (fx) => { const c = state.getCareer(), o = effects.applyEffects(c, fx, { source: 'debug' }); c.save(); hub.render(); return o; },
        complete: (...ids) => { const c = state.getCareer(); for (const id of ids) c.setMs(id, { st: 'done', done: 1, at: Date.now() }); c.save(); hub.render(); },
        start: (id, opts) => hub.runner.start(id, opts),
        // run the open lesson exam through the lesson's own model (as the player) and hand in the result
        async examAuto() {
          const learn = app.learn; if (!app.lesson) return null;
          for (;;) { const r = learn._auto(); app.lesson.last = r; if (!(await learn._next())) break; }
          const d = document.querySelector('#dlgResult'); d.showModal(); d.close('next');
          return true;
        },
        snapshot: () => { const c = state.getCareer(); return c && { money: c.money, rep: c.rep, rank: c.rank, ml: c.totalMl(), cans: c.d.inv.cans.length, chapter: c.d.chapter, missions: { ...c.d.missions }, stats: { ...c.d.stats } }; },
      },
    };
    secrets.initSecrets(app);
    app.ura.sys = initCareerD(app, hub, actions);
    initPlugins(app, hub, actions);
    addMenuItem({ go: 'ura', title: 'Urapolku', sub: 'Toysta kingiksi omilla purkeilla', order: 1, group: 'hero', open: () => hub.open() });
  },
};
