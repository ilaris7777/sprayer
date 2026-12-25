// Career mission type 'turnaus': a fresh 8-writer bracket in the tournament mode
// (js/compete/tournament.js, runExternal). The player's own free-mode bracket is
// left alone. Every battle is painted with the hardcore belt.
// params: { field: [7 writer ids, the first meets the player], walls: [3], styles: [3], limitsMin: [3],
//           round: 1 = semifinal, 2 = final, 3 = win it, champBonus: { money, rep }, title }
import { registerMissionType } from '../missions.js';
import { WRITER_BY_ID } from '../../rivals/writers.js';
import { fmt, wallName, stopBattleSilently } from './util.js';

const ROUND_GOAL = ['Pelaa kaavio loppuun', 'Pääse välieriin', 'Pääse finaaliin', 'Voita turnaus'];
const REACHED = ['Putosit puolivälierässä.', 'Putosit välierässä.', 'Hävisit finaalin.', 'Voitit turnauksen!'];

registerMissionType('turnaus', {
  label: 'Turnaus', icon: 'K', usesBelt: true,
  hud: { submit: 'Kaavio', timer: false },
  describe(m) {
    const p = m.params || {}, out = [ROUND_GOAL[Math.max(0, Math.min(3, p.round ?? 3))]];
    out.push('Kahdeksan writerin kaavio, kolme kierrosta. Häviö pudottaa ulos.');
    if (p.field?.length) out.push(`Ensimmäinen vastustaja: ${WRITER_BY_ID[p.field[0]]?.name || p.field[0]}`);
    if (p.walls?.length) out.push(`Seinät: ${p.walls.map(wallName).join(', ')}`);
    out.push(`Ajat: ${(p.limitsMin || p.limits || [6, 5, 4]).join(', ')} min`);
    if (p.champBonus) out.push(`Mestarille lisäpalkkio ${p.champBonus.money || 0} € ja ${p.champBonus.rep || 0} mainetta`);
    return out;
  },
  canStart(m, career, app) {
    if (!app.tournament?.runExternal) return 'Turnaustila puuttuu';
    if (app.battle || app.jam) return 'Lopeta käynnissä oleva battle tai jam ensin';
    const f = m.params?.field; if (f && (f.length !== 7 || f.some((id) => !WRITER_BY_ID[id]))) return 'Turnauksen kaavio on rikki';
    return null;
  },
  async start(ctx) {
    const { app, p, m, run } = ctx;
    const need = p.round ?? 3;
    const onEnd = (r) => {
      if (run.ended || run.aborting) return;
      if (r.aborted) return ctx.done({ unfinished: true, ok: false, score: 0, lines: ['Jätit turnauksen kesken.'] });
      const score = r.scores.length ? r.scores.reduce((a, b) => a + b, 0) / r.scores.length : 0;
      const ok = r.reached >= need, champ = r.reached >= 3;
      const lines = [REACHED[Math.max(0, Math.min(3, r.reached))], `Battleja ${r.scores.length}, keskiarvo ${fmt(score)}.`];
      if (r.quit) lines.push('Luovutit battlen kesken.');
      if (ok && champ && p.champBonus) lines.push('Mestarin lisäpalkkio maksettu.');
      ctx.done({ score, ok, lines, bonusMoney: ok && champ ? p.champBonus?.money || 0 : 0, bonusRep: ok && champ ? p.champBonus?.rep || 0 : 0, extra: { reached: r.reached, champion: r.champion } });
    };
    ctx.ui.hideHub?.();
    app.tournament.runExternal({
      field: p.field, walls: p.walls, styles: p.styles, limitsMin: p.limitsMin || p.limits, /* writerit: c3-13 calls them limits */ title: p.title || m.title, sub: 'Urapolku', titles: false, tag: ctx.career.tag,
      onEnd, onGiveUp: () => app.ura?.runner.abort(),
    });
    ctx.mountBelt();
  },
  submit(ctx) { if (!ctx.app.battle) ctx.app.tournament.open(); else ctx.app.toast('Battle on käynnissä. Kaavio aukeaa sen jälkeen.', 2000); },
  abort(ctx) {
    ctx.run.aborting = true;
    stopBattleSilently(ctx.app);
    ctx.app.tournament.endExternal(true);
  },
});
