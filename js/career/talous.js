// Economy systems on top of economy.js: studio and other money sinks, shop tabs, sponsor duty. See docs/ura2-sopimus.md.
// init runs once when the career hub exists: init(app, hub, actions).
import { applyPayCurve, applyRents } from './economy.js';
import { getCareer } from './state.js';
import { MISSIONS } from './missions.js';
import './paja.js';

const tune = () => { applyPayCurve(MISSIONS, () => getCareer()?.d.chapter || 1); applyRents(MISSIONS); };
tune();
export function init() { tune(); }
