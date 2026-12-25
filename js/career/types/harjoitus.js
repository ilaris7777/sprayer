// Mission type 'harjoitus': one or several drills in a row with the school's cans (docs/ura2-sopimus.md, section 6).
//   params: { lessons: [ids] | lesson, min: 6 }. The mean of the drills is the score, the best one is remembered (career.ms(id).best).
// Repeatable (repeat: true is the default), no fee and no fine. Under the bar only the weakest drill is painted again.
import { registerMissionType } from '../missions.js';
import { getCareer } from '../state.js';
import { personOf, say, fixLine } from '../mentorit.js';
import { LEAVE, bar100, lessonsOf, titleOf, joinFi, open, tidy, leave, remember, playLesson, coach, weakest, talk } from './oppitunti.js';

const seed = () => Math.floor(Math.random() * 997);
const mean = (a) => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length));
async function drills(ctx) {
  const { app, m, p, run, career } = ctx, ids = lessonsOf(p), bar = bar100(p.min ?? p.minScore), who = personOf(m.giver), side = open(ctx, who), got = {}, old = Math.round((career.ms(m.id).best || 0) * 10);
  const onPhase = ({ dlg, k, r, phases }) => { const w = weakest({ [k]: r }, phases, 1)[0]; coach(dlg, who, r.score >= 80 || !w ? say(who.voice, 'hyva', seed()) : say(who.voice, w.kind, seed())); };
  let todo = ids.slice(), tries = 0;
  for (;;) {
    for (let i = 0; i < todo.length; i++) {
      const id = todo[i], r = await playLesson(ctx, id, { onPhase, onOpen: () => { if (!i) side.line(tries ? 'vuoro' : 'alku'); } });
      if (r?.stopped || run.ended) return;
      if (!r) return leave(ctx, Object.keys(got).length ? 'Harjoitus jäi kesken. Tehdyt toistot jäivät silti käteen.' : LEAVE.toast);
      if (!got[id] || r.total > got[id].total) got[id] = r;
      app.emit({ drillDone: { id, total: r.total } }); // taidot.js: every finished drill is practice, also when the rest is left for another day
      if (todo[i + 1]) app.toast(`${titleOf(id)}: ${r.total}/100. Seuraavaksi ${titleOf(todo[i + 1])} (${i + 2}/${todo.length}).`, 3200);
    }
    tries++; const list = ids.map((id) => ({ id, total: got[id].total })), avg = mean(list.map((x) => x.total)); if (avg < bar) remember(ctx, avg);
    if (avg >= bar) {
      tidy(ctx);
      const lines = [ids.length > 1 ? `Harjoitusten keskiarvo ${avg}/100.` : `Tulos ${avg}/100.`, ...(ids.length > 1 ? [list.map((x) => `${titleOf(x.id)} ${x.total}`).join(' · ')] : []), ...(old ? [avg > old ? `Uusi oma ennätys. Vanha oli ${old}.` : `Oma ennätyksesi on yhä ${old}.`] : [])];
      return ctx.done({ score: avg / 10, ok: true, lines, extra: { drills: list, tries, record: avg > old } });
    }
    const worst = list.reduce((a, x) => (x.total < a.total ? x : a)), r = got[worst.id], weak = weakest(r.rows, r.phases, 2), kind = weak[0]?.kind || 'muu';
    const pick = await talk(run, { who, kicker: ids.length > 1 ? 'Harjoitusten keskiarvo' : titleOf(worst.id), title: 'Vielä vähän', lines: [say(who.voice, bar - avg <= 4 ? 'melkein' : kind, seed())], total: avg, bar, weak, advice: fixLine(kind, seed()),
      buttons: [{ id: 'leave', text: 'Riittää tältä erää' }, { id: 'again', text: ids.length > 1 ? `Uudestaan: ${titleOf(worst.id)}` : 'Uudestaan', main: true }] });
    if (run.tidied || run.ended) return;
    if (pick !== 'again') return leave(ctx, `Paras tänään ${avg}/100. Käsi muistaa tämän huomennakin.`);
    todo = [worst.id];
  }
}
registerMissionType('harjoitus', {
  label: 'Harjoitus', icon: 'H', usesBelt: false, hud: { timer: false }, leave: LEAVE, days: 0, // a warm-up does not take a day
  describe(m) {
    const ids = lessonsOf(m.params), best = Math.round((getCareer()?.ms(m.id).best || 0) * 10);
    return [...(m.params?.goal ? [m.params.goal] : []), `${ids.length > 1 ? 'Harjoitukset' : 'Harjoitus'}: ${joinFi(ids.map(titleOf))}`, `${ids.length > 1 ? 'Keskiarvo' : 'Tulos'} vähintään ${bar100(m.params?.min ?? m.params?.minScore)} pistettä sadasta`, best ? `Oma ennätyksesi ${best}. Tämän saa toistaa niin usein kuin haluaa.` : 'Tämän saa toistaa niin usein kuin haluaa. Koulu antaa purkit.'];
  },
  canStart(m) { return lessonsOf(m.params).length ? null : 'Tätä harjoitusta ei löydy'; },
  start: (ctx) => { drills(ctx).catch((e) => { console.error('harjoitus', e); tidy(ctx); ctx.cancel('Harjoitus ei käynnistynyt'); }); },
  abort: (ctx) => tidy(ctx),
});
