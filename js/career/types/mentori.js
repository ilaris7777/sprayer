// Mission type 'mentori': a guided lesson with a person beside you (docs/ura2-sopimus.md, section 6).
//   params: { lesson, lesson2?, minScore: 60–70, note?, skill?, scene?, drill? }. The engine is in oppitunti.js.
// The giver speaks. No fee and no fine: under the bar the giver says what to fix and the mission stays open.
import { registerMissionType } from '../missions.js';
import { personOf } from '../mentorit.js';
import { LEAVE, bar100, hasLesson, lessonOf, titleOf, tidy, lessonMission } from './oppitunti.js';

registerMissionType('mentori', {
  label: 'Mentori', icon: 'M', usesBelt: false, hud: { timer: false }, leave: LEAVE,
  describe(m) {
    const p = m.params || {};
    return [...(p.goal ? [p.goal] : []), `${personOf(m.giver).name} näyttää: ${titleOf(lessonOf(p))}`, `Vähintään ${bar100(p.minScore)} pistettä sadasta`, 'Koulu antaa purkit. Yrittäminen ei maksa mitään.'];
  },
  canStart(m) { return hasLesson(lessonOf(m.params)) ? null : 'Tätä tehtävää ei löydy'; },
  start: (ctx) => { lessonMission(ctx).catch((e) => { console.error('mentori', e); tidy(ctx); ctx.cancel('Tunti ei käynnistynyt'); }); },
  abort: (ctx) => tidy(ctx),
});
