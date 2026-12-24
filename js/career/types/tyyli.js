// Career mission type 'tyyli': a style battle (js/compete/daily.js) with a ready
// letter template on the wall and the jury in style mode. Own cans, hardcore belt.
// params: style or styles, word ('tag' = the player's own tag), rival, wall, minScore, winBonus (see match.js)
import { registerMissionType } from '../missions.js';
import { matchHandler } from './match.js';

registerMissionType('tyyli', matchHandler('style', { label: 'Tyylibattle', icon: 'S', chip: 'Urapolku · tyylibattle' }));
