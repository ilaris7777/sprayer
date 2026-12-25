// Feature modules: each file adds a mode or system without editing main.js.
// A feature: { id, init(app, view, actions) } called once after the studio, menu, lessons and battle exist.
// Main-menu entries: import { addMenuItem } from '../ui/menu-ext.js' inside init().
import jam from './jam.js';
import turnaus from './turnaus.js';
import paivan from './paivan.js';
import ura from './ura.js';
import blackbook from './blackbook.js';
import aikakuvaus from './aikakuvaus.js';
import glcomp from './glcomp.js';
import saavutukset from './saavutukset.js';
import opastus from './opastus.js';
import viimeistely from './viimeistely.js';
import writerit from './writerit.js';
import seinat from './seinat.js';
import turva from './turva.js';

export const FEATURES = [jam, turnaus, paivan, ura, blackbook, aikakuvaus, glcomp, saavutukset, opastus, viimeistely, writerit, seinat, turva];
