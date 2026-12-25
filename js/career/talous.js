// Economy systems on top of economy.js: the pay curve and the rents, the player's studio, the flea table, the sponsor duty on the
// hub, and a hand on the shoulder before an empty wall goes to the jury. See docs/ura2-sopimus.md section 8.
// init runs once when the career hub exists: init(app, hub, actions).
import { applyPayCurve, applyRents, fmtMoney, penaltyOf } from './economy.js';
import { getCareer, onCareer } from './state.js';
import { MISSIONS, MISSION_TYPES, registerSubmitGuard } from './missions.js';
import { el, onBrief, onResultView, playScene } from './ui.js';
import { imageMetrics } from '../judging/metrics.js';
import { SPONSORS } from './world.js';
import { TIERS, tierOf, nextTier, whyNotBuild, tinOf, scaffolds } from './paja.js';
import { dutyLines, independent, LETTERS, counted } from './types/sopimus.js';
import { initViews, openPaja } from './pajanakyma.js';
import './types/omaseina.js';

const tune = () => { applyPayCurve(MISSIONS, () => getCareer()?.d.chapter || 1); applyRents(MISSIONS); };
tune();

// ---------- lifts and scaffolds ----------
// Paid from the pay after the first try (passed or not), once per job, never more than the wallet holds.
export const rentOf = (career, m) => (m.params?.rent && !career.ms(m.id).rent && !scaffolds(career) ? m.params.rent : null);
function payRent(career, out) {
  const m = out.m, r = rentOf(career, m); if (!r) return;
  const n = Math.min(r.money, Math.max(0, Math.floor(career.money))); career.setMs(m.id, { rent: 1 });
  if (n) { career.addMoney(-n, `Vuokra: ${r.name.toLowerCase()}`); out.money -= n; out.bonus.push({ label: `Vuokra, ${r.name.toLowerCase()}:`, money: -n, rep: 0 }); }
  career.save();
}

// ---------- an empty wall ----------
// The jury does not look at an empty wall, and that used to cost a fine. Now the game asks first: a wall that was never started
// is left without a fine, and one that was painted and cleaned away tells what handing it in means.
const JURY = new Set(['jury', 'tilaus', 'festari']);
export function emptyWall(run) {
  const app = run.ctx?.app, log = app?.slog?.active || []; if (!app || !(JURY.has(run.m.type) || run.h.guardEmpty)) return null; // guardEmpty: another type that goes to the jury can ask for this too
  const used = (run.ml || 0) + (run.potMl || 0); if (log.length >= 2 && (used > 25 || imageMetrics(app.eng).areaCm2 >= 120)) return null; // the same limits as in judging/jury.js
  if (used <= 25) {
    const [title, text] = log.length ? ['Työ on vasta alussa', 'Tuomaristo ei arvioi muutamaa viivaa.'] : ['Seinä on vielä tyhjä', 'Tuomaristolla ei ole mitään katsottavaa.'];
    return { title, text: `${text} Jatka maalaamista, tai lähde seinältä. Keikka jää odottamaan, eikä siitä tule sakkoa.`, ok: 'Lähde seinältä', out: 'Lähdit seinältä. Ei sakkoa, keikka odottaa.', late: 'Aika loppui, mutta seinä oli vasta alussa. Ei sakkoa, keikka odottaa.' };
  }
  const pen = penaltyOf(run.m); return { title: 'Seinä on tyhjä', text: `Maalia kului, mutta tuomaristolla ei ole mitään katsottavaa. Jos annat seinän nyt, keikka jää kesken: sakko ${pen.money} € ja ${pen.rep} mainetta.`, ok: 'Anna silti' };
}

// ---------- the strip above the board: the studio, the letters and the sponsors ----------
function chips(c, hub) {
  const out = [], t = tierOf(c), nx = nextTier(c), tin = tinOf(c), go = () => openPaja(c, () => hub.render());
  const chip = (cls, text, title, fn) => { const b = el(fn ? 'button' : 'span', `tal-chip ${cls}`, text); b.title = title || ''; if (fn) { b.type = 'button'; b.onclick = fn; } out.push(b); return b; };
  const mail = c.d.duty?.mail?.[0]; if (mail && LETTERS[mail.id]?.[mail.kind]) chip('mail', 'Kirje', 'Avaa kirje', () => { c.d.duty.mail = c.d.duty.mail.filter((x) => x !== mail); c.save(); playScene(LETTERS[mail.id][mail.kind], { title: SPONSORS[mail.id]?.name || 'Purkkipiste', chapter: c.d.chapter }).then(() => hub.render()); });
  if (t || (nx && !whyNotBuild(c))) chip(`paja${tin || (nx && !whyNotBuild(c)) ? ' hot' : ''}`, tin ? `Paja · purkissa ${fmtMoney(tin)}` : nx && !whyNotBuild(c) ? `Kertulla on avain: ${nx.name}` : 'Oma paja', t ? TIERS[t].blurb : 'Vanha pumppaamo Haaralassa', go);
  for (const d of dutyLines(c)) { const b = chip(`spon${d.off ? ' off' : d.ok ? ' ok' : ''}`, `${d.name} ${d.off || d.need ? `${Math.min(d.done, 2)}/2` : ''}`.trim(), `${d.name}: ${d.text}. ${d.say}`); b.style.setProperty('--c', d.color || '#888'); if (d.off) b.append(el('small', '', 'alennus tauolla')); }
  if (independent(c)) chip('indie', 'Oma nimi', 'Ei logoja. Purkkipisteen hyllyltä purkit ja välineet halvemmalla, omista seinistä vähän enemmän mainetta.');
  return out;
}

let done = false;
export function init(app, hub) {
  tune(); if (done) return; done = true;
  initViews(app, hub);
  registerSubmitGuard(emptyWall);
  onCareer((career) => career.on('result', (out) => payRent(career, out)));
  const strip = el('div', 'tal-strip');
  hub.onRender((c, { side, board }) => { if (strip.nextSibling !== board) side.insertBefore(strip, board); strip.replaceChildren(...chips(c, hub)); strip.hidden = !strip.children.length; });
  onBrief(({ m, career, right }) => {
    const h = MISSION_TYPES[m.type], r = m.params?.rent; let list = right.querySelector('.ura-costs');
    const line = (t, cls) => { if (!list) { list = el('ul', 'ura-costs'); right.append(el('h4', '', 'Kustannukset'), list); } list.append(el('li', cls || '', t)); };
    if (r) line(scaffolds(career) ? `${r.name} omasta hallista, ei vuokraa` : career.ms(m.id).rent ? `${r.name} ovat jo pystyssä, vuokra on maksettu` : `${r.name}: vuokra ${fmtMoney(r.money)}, maksetaan kerran`, scaffolds(career) ? 'tal-free' : '');
    if (!h?.usesBelt) return;
    const lines = dutyLines(career).filter((d) => d.off || (d.need && d.done < d.need)); if (!lines.length) return;
    const box = el('div', 'tal-hint'); for (const d of lines) { const p = el('p'); const i = el('i'); i.style.background = d.color || '#888'; p.append(i, el('b', '', `${d.name} ${Math.min(d.done, 2)}/2`), el('span', '', m.sponsor === d.id ? 'Tämä on heidän keikkansa ja menee suoraan laskuun.' : d.say)); box.append(p); }
    const belt = [...right.querySelectorAll('h4')].find((x) => x.textContent === 'Reppu mukaan') || null; right.insertBefore(el('h4', '', 'Sponsorin työ'), belt); right.insertBefore(box, belt);
  });
  onResultView(({ out, career, right }) => {
    const got = out.ok ? counted : []; if (!got.length) return;
    for (const g of got) { const s = SPONSORS[g.id], p = el('p', 'tal-counted'); const i = el('i'); i.style.background = s?.color || '#888'; p.append(i, el('span', '', g.done <= g.need ? `${s?.name || g.id}: työ laskettiin, ${g.done}/${g.need}` : `${s?.name || g.id}: luvun työt on jo tehty`)); right.append(p); }
  });
}
