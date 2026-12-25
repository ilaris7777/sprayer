// Mission type 'valinta': a scene and a decision that stays. The plot, the relationships and later missions read it.
//   params: { scene: [lines], ask: 'question', lead: 'one line', final: true (cannot be thought over),
//             options: [{ id, name, short, color, body: ['..'], perk, note, when: cond, why, hide: true (hidden instead of greyed out),
//                         set: effects (effects.js), after: [lines] }] }
// The pick is stored in career.d.picks[missionId] and read with the condition { picked: { 'c3-05': 'ei' } }.
import { registerMissionType } from '../missions.js';
import { applyEffects } from '../effects.js';
import { met, whyNot } from '../cond.js';
import { fill, linesOf } from '../text.js';
import { choose } from '../choice.js';

export const optionsOf = (m, career) => (typeof m.params?.options === 'function' ? m.params.options(career) : m.params?.options || []).filter((o) => !o.hide || met(o.when, career));
export function pickOption(career, m, id) { // used by the handler, the tests and app.ura.debug.choose
  const o = optionsOf(m, career).find((x) => x.id === id); if (!o || !met(o.when, career)) return null;
  career.d.picks[m.id] = id;
  const out = applyEffects(career, o.set, { source: m.title });
  career.emit('pick', { id: m.id, option: id });
  return { o, out };
}
registerMissionType('valinta', {
  label: 'Valinta', icon: '?', usesBelt: false, noReplay: true,
  hud: { timer: false, hidden: true },
  describe(m) { return [m.params?.goal || 'Kuuntele ja päätä itse', 'Valinta on pysyvä ja vaikuttaa siihen, mitä myöhemmin tapahtuu']; },
  canStart(m, career) { return career.isDone(m.id) ? 'Tämä valinta on jo tehty' : null; },
  async start(ctx) {
    const { m, career, p, run } = ctx;
    if (p.scene?.length) await ctx.ui.scene(p.scene, m);
    const cards = optionsOf(m, career).map((o) => { const open = met(o.when, career); return { id: o.id, name: fill(o.name, career), short: o.short, color: o.color, body: (o.body || []).map((t) => fill(t, career)), perk: o.perk, note: open ? fill(o.note, career) : o.why || whyNot(o.when, career), mark: o.mark, disabled: !open, btn: open ? o.btn || 'Valitse' : 'Ei nyt' }; });
    const id = run.autoPick || await choose({ cls: `urad-valinta ${p.cls || ''}`, kicker: p.kicker || 'Valinta', title: p.ask ? fill(p.ask, career) : m.title, lead: fill(p.lead || '', career), cards, later: p.final ? null : 'Mietin vielä' });
    const r = id && id !== 'decline' ? pickOption(career, m, id) : null;
    if (!r) return ctx.cancel(p.final ? '' : 'Voit palata tähän valintaan kartalta.');
    ctx.done({ ok: true, flat: true, score: 10, lines: r.o.line ? [fill(r.o.line, career)] : [], story: linesOf(r.o.after, career), fx: r.out, extra: { pick: id } });
  },
});
