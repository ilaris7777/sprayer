// Mission type 'apurina': you work as the helper on someone else's wall (docs/ura2-sopimus.md, section 6).
//   params: { lesson, lesson2?, minScore, with: writer or npc id, player?: [phase indexes you paint], note?, skill?, scene?, drill? }
// The other person paints their phases live with the virtual hand: at real speed first, then fast forward.
// By default you do the fills, shadows and backgrounds, they do the sketch, the outlines and the finish.
// A lesson with under three phases behaves like 'mentori'.
import { registerMissionType } from '../missions.js';
import { personOf } from '../mentorit.js';
import { getCareer } from '../state.js';
import { LEAVE, bar100, hasLesson, lessonOf, titleOf, tidy, helperOf, joinFi, lessonMission } from './oppitunti.js';

registerMissionType('apurina', {
  label: 'Apurina', icon: 'A', usesBelt: false, hud: { timer: false }, leave: LEAVE,
  describe(m) {
    const p = m.params || {}, h = helperOf(m, getCareer()?.tag), part = (l) => joinFi(l.map((i) => h.titles[i].toLowerCase()));
    return [...(p.goal ? [p.goal] : []), `Yhteinen seinä: ${titleOf(lessonOf(p))}`,
      ...(h ? [`Sinä maalaat: ${part(h.split.mine)}`, `${h.name} maalaa: ${part(h.split.theirs)}`] : [`${personOf(p.with || m.giver).name} on vieressä koko ajan`]),
      `Oma osuutesi vähintään ${bar100(p.minScore)} pistettä sadasta`, 'Koulu antaa purkit. Yrittäminen ei maksa mitään.'];
  },
  canStart(m) { return hasLesson(lessonOf(m.params)) ? null : 'Tätä tehtävää ei löydy'; },
  start: (ctx) => { lessonMission(ctx, { shared: true }).catch((e) => { console.error('apurina', e); tidy(ctx); ctx.cancel('Yhteinen seinä ei käynnistynyt'); }); },
  abort: (ctx) => tidy(ctx),
});
