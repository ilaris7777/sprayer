// Uusi kierros: after any ending a new career can begin as the next round. Same start and the same missions, but the city remembers the
// last king, one keepsake comes along, juries ask a little more, rivals are a little better and jobs pay a little more.
//   d.round      2, 3, …   (no field = the first round)      d.keepsake  'purkki' | 'kuppi' | 'cap' | 'kuva'      d.vanhaKing  tag of the last king
// The missions of the round are in data/loput-uusi.js, the conditions kierros / muisto / samaTagi in ending-rules.js.
import { onCareer, getCareer, newCareer, slotSummaries } from './state.js';
import { getMeta, saveMeta, lastKing } from './meta.js';
import { registerCheck, registerPayMod } from './missions.js';
import { WRITERS } from '../rivals/writers.js';
import { roundOf } from './ending-rules.js';
import { ALKU } from './data/loput-uusi.js';

export const BAR_UP = 0.2, PAY_UP = 0.08, SKILL_UP = 0.05;
const each = (career, t) => `${t} jokaisen luvun alussa.`;
export const KEEPSAKES = [
  { id: 'purkki', name: 'Vanha musta purkki', short: 'S', color: '#8d8a93', body: ['Etiketti on kulunut pois. Painaa aina vähän enemmän kuin pitäisi.'], perk: each(null, 'Yksi täysi musta') },
  { id: 'kuppi', name: 'Raamin kuppi', short: 'U', color: '#e2d09e', body: ['Halkeama, jota kukaan ei korjaa. Kahvi maistuu siitä juuri samalta.'], perk: 'Raami luottaa heti vähän enemmän. Läpäisty tentti palauttaa puolet maksusta.' },
  { id: 'cap', name: 'Kulunut cap', short: 'O', color: '#7fd1ff', body: ['Säädetty asentoon, jota kukaan muu ei käyttäisi.'], perk: each(null, 'Säätöcap') },
  { id: 'kuva', name: 'Valokuva', short: '×', color: '#ff9ac9', body: ['Seinä, jota ei enää ole. Kulmassa joku selin.'], perk: 'Vähän enemmän mainetta kahdessa ensimmäisessä luvussa.' },
];
export const canStartRound = () => Object.keys(getMeta().endings).length > 0;

const gift = (career) => { if (career.d.keepsake === 'purkki') career.addCan('g0', 'matte', 1); if (career.d.keepsake === 'cap') career.addCap('saato', 1); };
// turns a fresh career into the next round (also used by the tests)
export function makeRound(career, keepsake) {
  const m = getMeta(); m.lo ||= {}; m.lo.rounds = Math.max(1, m.lo.rounds || 1) + 1; saveMeta();
  Object.assign(career.d, { round: m.lo.rounds, keepsake: KEEPSAKES.some((k) => k.id === keepsake) ? keepsake : null, vanhaKing: lastKing() });
  if (keepsake === 'kuppi') career.addRel('raami', 1);
  gift(career); career.save(); return career;
}

// ---------- a little harder, a little richer ----------
registerCheck('minScore', {
  describe: (v, m) => (roundOf(getCareer()) >= 2 && barCounts(m, v) ? `Uusi kierros: raja on ${String(Math.round((v + BAR_UP) * 10) / 10).replace('.', ',')}` : null),
  check: (v, { m, res, career }) => (roundOf(career) >= 2 && barCounts(m, v) && res.ok && res.score != null && !res.flat && res.score < v + BAR_UP - 0.049 ? `Uudella kierroksella raja on ${String(Math.round((v + BAR_UP) * 10) / 10).replace('.', ',')}.` : null),
});
const barCounts = (m, v) => v <= 10 && !['exam', 'mentori', 'harjoitus'].includes(m.type) && !(m.type === 'battle' && m.params?.mustWin !== false);
registerPayMod((career, m, { money, rep, replay }) => (roundOf(career) >= 2 && !replay && (money > 0 || rep > 0) ? { label: 'Uusi kierros', money: money * PAY_UP, rep: rep * PAY_UP } : null));
registerPayMod((career, m, { replay }) => (career.d.keepsake === 'kuppi' && m.type === 'exam' && m.fee && !replay ? { label: 'Raamin kuppi', money: Math.round(m.fee / 2) } : null));
registerPayMod((career, m, { rep, replay }) => (career.d.keepsake === 'kuva' && m.chapter <= 2 && rep > 0 && !replay ? { label: 'Valokuva repussa', rep: Math.max(1, Math.round(rep * 0.12)) } : null));
// rivals: a steadier hand while a career mission of a later round runs, the free modes keep their writers as they are
let up = false;
export function rivalsUp(on) { if (on === up) return; up = on; for (const w of WRITERS) { if (on) { w.skill0 = w.skill; w.skill = Math.min(0.99, w.skill + SKILL_UP); } else if (w.skill0 != null) { w.skill = w.skill0; delete w.skill0; } } }

// ---------- the offer in the slot picker ----------
export function initRound(app, hub, actions) {
  app.on((w) => { if (w && typeof w === 'object' && w.career === 'start') rivalsUp(roundOf(getCareer()) >= 2); if (w && typeof w === 'object' && w.career === 'end') rivalsUp(false); });
  hub.onRender(() => { if (!hub.runner.active) rivalsUp(false); });
  onCareer((career) => { career.on?.('chapter', () => gift(career)); });
  hub.root.addEventListener('slots', async ({ detail: { row } }) => { // sent by showSlots() in hub.js
    if (!canStartRound()) return;
    const { el } = await import('./ui.js'), list = slotSummaries(), king = lastKing();
    row.querySelectorAll('.ura-slot').forEach((card, i) => {
      const s = list[i]; if (!s?.empty || card.querySelector('.lo-uusi')) return;
      const box = el('div', 'lo-uusi'), b = el('button', 'btn', 'Uusi kierros'), inp = card.querySelector('input');
      b.onclick = () => { const t = (inp?.value || '').trim(); if (!t) { inp?.focus(); app.toast('Kirjoita tagisi'); return; } start(app, hub, s.slot, t); };
      box.append(b, el('small', 'muted', king ? `Kaupunki muistaa, kuka oli ennen sinua: ${king}. Saat mukaan yhden muiston.` : 'Kaupunki muistaa edellisen. Saat mukaan yhden muiston.')); card.append(box);
    });
  });
}
async function start(app, hub, slot, tag) {
  const { choose } = await import('./choice.js'), { playScene } = await import('./ui.js');
  const id = await choose({ cls: 'lo-muisto', kicker: 'Uusi kierros', title: 'Mitä otat mukaan?', lead: 'Kaikki muu jää. Purkit, rahat ja maine alkavat alusta, ja rajat ovat vähän korkeammalla.', later: 'En vielä', cards: KEEPSAKES });
  if (!id) return;
  const c = makeRound(newCareer(slot, tag), id), slots = hub.root.querySelector('.ura-slots'); if (slots) slots.hidden = true;
  await playScene(ALKU, { title: 'Uudestaan', chapter: 1 });
  if (getCareer() === c) hub.open();
}
