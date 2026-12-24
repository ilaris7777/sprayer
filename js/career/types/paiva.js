// Career mission type 'paiva': a day battle on top of Päivän battle (js/compete/daily.js).
// The matchup comes from the mission (see match.js): a rival near the player's rank,
// or with params.matchOfDay the same matchup as everyone's Päivän battle today.
// It never uses up the free mode's one ranked attempt of the day.
import { registerMissionType } from '../missions.js';
import { matchHandler } from './match.js';

registerMissionType('paiva', matchHandler('daily', { label: 'Päivän battle', icon: 'P', chip: 'Urapolku · päivän battle' }));
