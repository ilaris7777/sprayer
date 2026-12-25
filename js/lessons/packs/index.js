// Lesson packs: each file adds lessons without touching catalog.js.
// A pack: { lessons: [lesson], styles: [style], after: { 'existing-id': ['new-id', ...] },
//           styleAfter: { 'existing-style-id': ['new-style-id'] }, groups: { 'new-id': 'Group name' },
//           styleGroups: ['New style group name'] }
// Lessons have the same shape as in catalog.js (id, track 'path'|'style', level, title, short, build(ctx)).
// Inside build() use helpers from K (import { K } from '../catalog.js'); never touch K at module top level
// (catalog.js imports the packs, so K is ready only once build() runs).
import oldenglish from './oldenglish.js';
import oneliner from './oneliner.js';
import bevel from './bevel.js';
import sylinteri from './sylinteri.js';
import kuutio3d from './kuutio3d.js';
import hahmo from './hahmo.js';
import sade from './sade.js';
import raidat from './raidat.js';
import neon from './neon.js';
import vesi from './vesi.js';
import rasteri from './rasteri.js';
import pilvet from './pilvet.js';
import abstrakti from './abstrakti.js';
import anamorfinen from './anamorfinen.js';
import harjoitteet from './harjoitteet.js';
import taitavat from './taitavat.js';

export const PACKS = [oldenglish, oneliner, bevel, sylinteri, kuutio3d, hahmo, sade, raidat, neon, vesi, rasteri, pilvet, abstrakti, anamorfinen, harjoitteet, taitavat];
