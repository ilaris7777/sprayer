// Skills the player learns by painting. A level comes from proof (a passed lesson exam or a jury piece), never from money.
// career.skill(id) -> 0..3, career.setSkill(id, level) emits 'skill'. Missions name them: skills: { fade: 2 } (advice in the brief)
// or requires.skills: { fade: 2 } (a gate, only on optional missions). The skills builder fills in what proves each level.
export const SKILLS = [
  { id: 'purkki', name: 'Purkinhallinta' }, { id: 'viiva', name: 'Viiva' }, { id: 'taytto', name: 'Täyttö' }, { id: 'fade', name: 'Häivytys' },
  { id: 'outline', name: 'Outline' }, { id: 'd3', name: '3D ja varjo' }, { id: 'kirjain', name: 'Kirjaimet' }, { id: 'pinta', name: 'Pinnat' },
  { id: 'valine', name: 'Välineet' }, { id: 'erikois', name: 'Erikoismaalit' }, { id: 'sommittelu', name: 'Sommittelu' },
];
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const SKILL_MAX = 3;
export const skillText = (id, level) => `${SKILL_BY_ID[id]?.name || id} ${level}`;
