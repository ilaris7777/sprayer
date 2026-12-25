// The practice wall of the studio (stage 2): the free studio on a surface the player picks, inside the career. It runs as a mission
// without a fee, a pay, a fine or a result, so the runner takes care of the bag: own cans wear down for real, the school's do not.
//   openPractice(hub, { own: true | false, wall, onBack })   starts it; 'Takaisin pajaan' in the strip on the stage ends it
import { registerMissionType, registerMissions } from '../missions.js';
import { getCareer } from '../state.js';

export const WALL_ID = 'oma-seina';
let next = { own: true, wall: 'buff', onBack: null }, opening = false, left = null; // left: how the last practice wall was left, so that a new one does not ask about it

registerMissionType('omaseina', {
  label: 'Oma harjoitusseinä', icon: 'H', usesBelt: true, days: 0,
  hud: { submit: 'Takaisin pajaan', timer: false },
  describe: () => ['Maalaa rauhassa. Ei tuomaristoa, ei kelloa.'],
  canStart: (m, career, app) => (app.battle || app.jam ? 'Lopeta käynnissä oleva battle tai jam ensin' : null),
  async start(ctx) {
    const { app, actions, career, run, ui } = ctx, { own, wall, onBack } = next;
    career.setMs(ctx.m.id, { st: 'open' }); career.save(); // a reload here is not an unfinished job
    const same = left && left.seed === app.settings.wallSeed && left.n === app.stats?.strokes, ok = await actions.changeWall(wall, true, !!same, (Math.random() * 2 ** 31) >>> 0);
    if (!ok) return ctx.cancel();
    actions.closeMenu(); ui.hideHub?.(); ui.hud.el?.classList.add('omaseina');
    if (own) ctx.mountBelt();
    run.leave = () => { left = { seed: app.settings.wallSeed, n: app.stats?.strokes }; ui.hud.el?.classList.remove('omaseina'); const ml = Math.round(run.ml || 0); ctx.cancel(own && ml ? `Maalia kului ${ml} ml. Seinä buffataan huomiseksi.` : 'Seinä buffataan huomiseksi.'); onBack?.(); };
    app.toast(own ? 'Oma seinä, omat purkit. Harjoittele rauhassa.' : 'Oma seinä, koulun purkit. Harjoittele rauhassa.', 3000);
  },
  submit(ctx) { ctx.run.leave?.(); },
  abort(ctx) { ctx.ui.hud.el?.classList.remove('omaseina'); },
});
registerMissions([{
  id: WALL_ID, chapter: 1, type: 'omaseina', title: 'Oma harjoitusseinä', giver: 'raami', district: 'haarala', repeat: true, optional: true,
  brief: 'Pajan pitkä seinä. Pinta vaihtuu Kertun vanhoilla levyillä.', reward: {}, penalty: { money: 0, rep: 0 },
  visible: () => opening, get noPaint() { return !next.own; }, // never on the board: it starts from the studio
}]);

export function openPractice(hub, { own = true, wall = 'buff', onBack = null } = {}) {
  if (hub.runner.active || !getCareer()) return false;
  next = { own, wall, onBack }; opening = true;
  try { hub.startMission(WALL_ID, {}); } finally { opening = false; } // the runner reads the status before its first wait
  return true;
}
