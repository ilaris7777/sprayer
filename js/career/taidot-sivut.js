// What the player sees of the skills: the Taidot pages of the notebook, the practice list, and the skill parts of the brief and the result.
// The rules and the state are in taidot.js and skills.js, the drawings in taidot-kuvat.js, the styles in css/ura-taidot.css.
import { el, onBrief, onResultView } from './ui.js';
import { registerTab, openNotebook } from './notebook.js';
import { boardFor, MISSION_BY_ID } from './missions.js';
import { getCareer } from './state.js';
import { SKILLS, SKILL_BY_ID, STAMPS, TECH, techList, missingTech, verdictOf, skillsOfLesson } from './skills.js';
import { LESSON_TYPES, hasLesson, lessonOf, lessonsOf, skillOf, titleOf, playLesson, weakest, talk, joinFi } from './types/oppitunti.js';
import { say, fixLine } from './mentorit.js';
import { bookOf, practiceList, dropSuggestion, drillOfTech, side } from './taidot.js';
import { pips, stamp, doodle } from './taidot-kuvat.js';

let app = null, hub = null, actions = null;
const SCHOOL = { id: 'koulu', name: 'Pajakoulu', color: '#e2d09e', npc: null, voice: '' };

// ---------- the next step of a skill ----------
const WALL = new Set(['jury', 'tilaus', 'jam', 'battle', 'tyyli', 'festari', 'turnaus', 'match']);
const teaches = (m, id) => (m.params?.skill?.[id] ? 2 : [...lessonsOf(m.params), lessonOf(m.params)].some((l) => skillsOfLesson(l).includes(id)) ? 1 : 0);
// the lesson to practise next: learn before level 1, drills after it; one that is not passed yet, else the weakest one
export function lessonFor(career, id) {
  const s = SKILL_BY_ID[id], les = bookOf(career).les, lv = career.skill(id), all = (lv ? [...s.drill, ...s.learn] : [...s.learn, ...s.drill]).filter(hasLesson);
  return all.find((l) => !les[l]) || all.slice().sort((a, b) => (les[a].best || 0) - (les[b].best || 0))[0] || null;
}
// -> { level (the stamp that comes next), text, mission?, lesson? }
export function nextStep(career, id) {
  const lv = career.skill(id), s = SKILL_BY_ID[id], board = boardFor(career), open = (x) => x.s.st === 'open', lesson = lessonFor(career, id);
  if (lv >= 3) return { level: 0, text: 'Kaikki kolme leimaa on paikallaan. Tämä on nyt sun käsialaa.' };
  if (lv === 2) {
    const m = board.find((x) => open(x) && WALL.has(x.m.type) && (x.m.reward?.skill?.[id] >= 3 || techList(x.m.params?.prove || []).some((t) => s.tech.includes(t))))?.m;
    return { level: 3, mission: m?.id, text: m ? 'Tällä keikalla raati etsii juuri tätä. Hyväksytty työ riittää.' : `${s.wall} Mikä tahansa hyväksytty seinä kelpaa.` };
  }
  const rank = (x) => teaches(x.m, id) * 2 + (lv === (x.m.type === 'harjoitus' ? 1 : 0) ? 1 : 0);
  const m = board.filter((x) => (LESSON_TYPES.has(x.m.type) || x.m.type === 'exam') && (open(x) || (x.m.type === 'harjoitus' && x.s.st === 'done')) && teaches(x.m, id)).sort((a, b) => rank(b) - rank(a))[0]?.m;
  return { level: lv + 1, mission: m?.id, lesson, text: lv ? 'Toinen tunti samasta aiheesta tai yksi harjoitus riittää seuraavaan leimaan.' : m ? 'Joku kaupungilla näyttää tämän sinulle.' : s.ch > career.d.chapter ? `Kaupunki opettaa tämän luvussa ${s.ch}. Kokeilla saa jo nyt.` : 'Käy tunnilla. Koulu antaa purkit.' };
}

// ---------- practice: a drill or a lesson on the side, then back to where the player was ----------
const PASSED = ['Hyväksytty. Toinen toisto tekee siitä tavan.', 'Pohja on kunnossa. Sama vielä kerran rauhassa, tai takaisin seinälle.', 'Läpi meni. Käsi muistaa tämän huomenna paremmin.'];
export async function practise(lesson, back = {}) { // back: { mission: id } reopens its brief, { book: skill } the notebook, {} the city
  const career = getCareer(); if (!career || side.practising || !hasLesson(lesson)) return;
  if (hub.runner.active || app.battle || app.jam) return app.toast('Vie se keikka ensin loppuun, joka on kesken.', 2600);
  side.practising = true; const run = {}, prev = app.settings.writer; app.settings.writer = career.tag;
  document.querySelectorAll('dialog.ura-dlg[open]').forEach((d) => d.close());
  hub.hide(); actions.closeMenu();
  try {
    for (let tries = 1; ; tries++) {
      const was = { ...career.d.skills }, r = await playLesson({ app, run }, lesson); if (!r) break;
      const up = Object.keys(career.d.skills).filter((s) => career.skill(s) > (was[s] || 0)), weak = weakest(r.rows, r.phases, 2), kind = weak[0]?.kind || 'muu', ok = r.total >= 50;
      const pick = await talk(run, { who: SCHOOL, kicker: `Harjoitus${tries > 1 ? ` · toisto ${tries}` : ''}`, title: titleOf(lesson), total: r.total, bar: 50, weak, advice: weak.length ? fixLine(kind, tries) : '',
        lines: [r.total >= 85 ? say('', 'hyva', tries) : ok ? PASSED[tries % PASSED.length] : say('', kind, tries)], extra: up.length ? stampRow(career, up.map((s) => ({ s, n: career.skill(s) }))) : null,
        buttons: [{ id: 'again', text: 'Uudestaan', main: !ok }, { id: 'back', text: back.mission ? 'Takaisin keikalle' : back.book ? 'Takaisin muistikirjaan' : 'Takaisin uralle', main: ok }] });
      if (pick !== 'again') break;
    }
  } catch (e) { console.error('practise', e); app.toast('Harjoitus ei käynnistynyt.', 2600); }
  if (app.settings.writer !== prev) app.setSetting('writer', prev);
  if (app.lesson) app.learn.quit(false);
  app.learn.hide(); side.practising = false; hub.open();
  if (back.mission) hub.openMission(back.mission); else if (back.book) openBook(back.book);
}
export function openBook(skill) { if (skill && skill !== true) picked = skill; const c = getCareer(); return openNotebook(c, { tab: 'taidot', app, onClose: () => hub.render() }); }

// ---------- pieces shared by the views ----------
function stampRow(career, list, slam = true) { // [{ s: skill, n: level }] as ink stamps with the skill under them
  const row = el('div', 'taidot-saadut');
  list.forEach(({ s, n }, i) => { const f = el('figure'), day = bookOf(career).st[s]?.[n]?.day ?? career.d.clock.day; f.style.setProperty('--k', i); f.append(stamp(n, { day, seed: s.length + i * 3, size: 88, slam }), el('figcaption', '', SKILL_BY_ID[s].name)); row.append(f); });
  return row;
}
const byName = (ids) => joinFi(ids.map((s) => SKILL_BY_ID[s].name.toLowerCase()));

// ---------- the brief: which of the named skills the player has ----------
function briefPart({ m, career, status, right, dialog }) {
  const need = {}; for (const [k, n] of [...Object.entries(m.skills || {}), ...Object.entries(m.requires?.skills || {}), ...techList(m.params?.prove || []).map((t) => [TECH[t].skill, 1])]) if (SKILL_BY_ID[k]) need[k] = Math.max(need[k] || 0, n);
  const old = right.querySelector('.ura-skills') || dialog.querySelector('.ura-skills'), box = el('section', 'taidot-tarve'), ids = Object.keys(need);
  if (LESSON_TYPES.has(m.type)) {
    const give = skillOf(m.params), s = Object.keys(give).filter((k) => SKILL_BY_ID[k] && career.skill(k) < give[k]); if (!s.length) return;
    box.append(el('h4', '', 'Tästä jää käteen')); const l = el('p', 'taidot-lupaus'); l.append(...s.map((k) => { const x = el('span', 'taidot-nimi'); x.append(pips(career.skill(k), give[k]), el('b', '', SKILL_BY_ID[k].name), el('small', '', `leima: ${STAMPS[give[k]].toLowerCase()}`)); return x; })); box.append(l);
  } else {
    const win = [...new Set([...Object.keys(m.reward?.skill || {}).filter((k) => SKILL_BY_ID[k] && career.skill(k) < m.reward.skill[k] && !career.isDone(m.id)), ...techList(m.params?.prove || []).map((t) => TECH[t].skill).filter((k) => career.skill(k) === 2)])]; // stamps a pass brings
    if (!ids.length && !win.length) return;
    box.append(el('h4', '', m.requires?.skills ? 'Tähän tarvitset' : ids.length ? 'Näistä taidoista on apua' : 'Muistikirjaan'));
    const gap = (k) => need[k] - career.skill(k), miss = ids.filter((k) => gap(k) > 0 && career.skill(k) < 2).sort((a, b) => gap(b) - gap(a));
    for (const k of ids) { const lv = career.skill(k), r = el('div', `taidot-rivi${gap(k) > 0 ? ' puuttuu' : ''}`); r.append(pips(lv, need[k]), el('b', '', SKILL_BY_ID[k].name), el('small', '', gap(k) <= 0 ? 'hallussa' : lv ? `sinulla: ${STAMPS[lv].toLowerCase()}` : 'ei vielä opittu')); box.append(r); }
    const les = miss[0] && lessonFor(career, miss[0]);
    if (les && status.st !== 'done') { const b = el('button', 'btn ghost small', 'Harjoittele ensin'); b.type = 'button'; b.title = `${SKILL_BY_ID[miss[0]].name}: ${titleOf(les)}`; b.onclick = () => practise(les, { mission: m.id }); const p = el('div', 'taidot-ensin'); p.append(b, el('small', '', titleOf(les))); box.append(p); }
    if (win.length) box.append(el('p', 'taidot-voit', `Hyväksytty työ tuo leiman: ${byName(win)}.`));
  }
  if (old) { if (old.previousElementSibling?.tagName === 'H4') old.previousElementSibling.remove(); old.replaceWith(box); } else { const g = right.querySelector('.ura-goals'); if (g) g.after(box); else right.append(box); }
}

// ---------- the result: new stamps, what was shown on the wall, what was missing; at the end of a chapter the sum-up ----------
function resultPart({ out, m, career, left, right, dialog }) {
  const p = out.taidot, up = Object.entries(out.stamps || {}).flatMap(([s, x]) => Array.from({ length: x.to - x.from }, (_, i) => ({ s, n: x.from + 1 + i }))), box = el('section', 'taidot-tulos'), v = verdictOf(out.res);
  for (const c of dialog.querySelectorAll('.ura-chip.skill')) { const q = c.parentElement, h = q?.previousElementSibling; c.remove(); if (q && !q.children.length) { q.remove(); if (h?.tagName === 'H4') h.remove(); } } // the stamps say it better
  if (up.length) box.append(el('h4', '', up.length > 1 ? 'Uudet leimat muistikirjaan' : 'Uusi leima muistikirjaan'), stampRow(career, up.slice(-4)));
  if (p?.tech.length) {
    const asked = techList(m.params?.prove || []), t = [...p.tech].sort((a, b) => asked.includes(b) - asked.includes(a)).slice(0, 6), row = el('p', 'taidot-naytit'); row.append(el('span', '', 'Näytit seinällä: '), el('b', '', joinFi(t.map((x) => TECH[x].name)))); box.append(row);
    const pen = p.pencil.filter((s) => career.skill(s) < 2).slice(0, 2); if (pen.length) box.append(el('p', 'taidot-kyna', `Raati huomasi myös: ${byName(pen)}. ${pen.length > 1 ? 'Kun harjoittelet ne ensin, seuraava seinä tuo leimat.' : 'Kun harjoittelet sen ensin, seuraava seinä tuo leiman.'}`));
  }
  const note = out.ok && m.params?.note, seen = note && dialog.textContent.includes(note);
  if (note && !seen && career.d.notes.some((n) => n.id === `taito-${m.id}` && n.t > Date.now() - 6e4)) { const n = el('div', 'taidot-lappu'); n.append(el('small', '', 'Muistikirjaan'), el('p', '', note)); box.append(n); }
  if (!out.ok && v) { // the work did not pass: one tap to the drill that helps, then back to this brief
    const miss = missingTech(m.params?.prove || [], v)[0], w = miss ? { id: drillOfTech(miss) } : bookOf(career).weak[0];
    if (w?.id) { const b = el('button', 'btn ghost small', `Harjoittele: ${titleOf(w.id)}`); b.type = 'button'; b.onclick = () => { dialog.close(); after(() => practise(w.id, { mission: m.id })); }; const r = el('div', 'taidot-ensin'); r.append(b, el('small', '', w.why || 'Tästä se seinä jäi kiinni')); box.append(r); }
  }
  if (box.children.length) left.append(box);
  if (m.finale && out.ok && out.chapterTo) left.append(chapterSum(career, m.chapter));
}
// run f when the dialogs are gone and the city is on the screen again
function after(f, n = 0) { if (n > 60) return; if (hub.visible && !document.querySelector('dialog[open]')) f(); else setTimeout(() => after(f, n + 1), 100); }
export function learnedIn(career, chapter) { const best = {}; for (const { s, n } of bookOf(career).ch[chapter] || []) if (SKILL_BY_ID[s]) best[s] = Math.max(best[s] || 0, n); return Object.entries(best).map(([s, n]) => ({ s, n })).sort((a, b) => b.n - a.n); }
function chapterSum(career, chapter) {
  const l = learnedIn(career, chapter), box = el('section', 'taidot-luku'); box.append(el('h4', '', 'Tässä luvussa opit'));
  if (!l.length) { box.append(el('p', 'muted', 'Uusia leimoja ei tullut. Muistikirjan Taidot-sivu näyttää, mistä kannattaa aloittaa.')); return box; }
  const ul = el('ul'); for (const { s, n } of l) { const li = el('li'); li.append(pips(career.skill(s)), el('b', '', SKILL_BY_ID[s].name), el('span', '', STAMPS[n].toLowerCase())); ul.append(li); } box.append(ul); return box;
}

// ---------- the notebook: eleven skills as pages of a sketchbook ----------
let picked = null;
const HINT = ['', 'Tunti, tentti tai mentori', 'Harjoitus tai toinen tunti', 'Raati näkee sen työssäsi'];
function proofText(s) { // where and when a stamp was earned: [what, where]
  if (s.how === 'ennen') return ['Osasit tämän jo ennen tätä kirjaa', ''];
  const place = [s.who && !['seina', 'harjoitus', 'vapaa'].includes(s.how) ? s.who : '', s.where].filter(Boolean).join(', ');
  return [s.title || 'Merkitty muistikirjaan', place];
}
function startSkill(career) { // the page that is worth opening: the newest stamp, else the lowest skill this chapter teaches
  const st = bookOf(career).st, t = (id) => Math.max(0, ...Object.values(st[id] || {}).map((x) => x.t || 0)), newest = SKILLS.filter((s) => t(s.id) > (bookOf(career).view || 0)).sort((a, b) => t(b.id) - t(a.id))[0];
  return (newest || SKILLS.filter((s) => s.ch <= career.d.chapter).sort((a, b) => career.skill(a.id) - career.skill(b.id))[0] || SKILLS[0]).id;
}
const inkBtn = (text, f, cls = '') => { const b = el('button', `taidot-nappi ${cls}`, text); b.type = 'button'; b.onclick = f; return b; };
function skillPage(career, id, close) {
  const s = SKILL_BY_ID[id], lv = career.skill(id), t = bookOf(career), st = t.st[id] || {}, page = el('article', 'taidot-sivu');
  const head = el('header'), tx = el('div'); tx.append(el('h3', '', s.name), el('p', '', s.lead)); head.append(tx, doodle(id)); page.append(head);
  const row = el('div', 'taidot-leimat');
  for (let n = 1; n <= 3; n++) {
    const on = n <= lv, f = el('figure', on ? 'on' : ''), x = st[n] || { how: 'ennen' }, [what, place] = on ? proofText(x) : [HINT[n], ''], cap = el('figcaption');
    cap.append(el('b', '', what)); if (place) cap.append(el('small', '', place)); f.append(stamp(n, { on, day: on && x.how !== 'ennen' ? x.day : null, seed: id.length + n * 5, size: 104 }), cap); if (on) f.title = `${STAMPS[n]}: ${[what, place].filter(Boolean).join(', ')}`; row.append(f);
  }
  page.append(row);
  const notes = career.d.notes.filter((n) => n.skill === id).slice(-2).reverse();
  if (notes.length) { const box = el('div', 'taidot-opit'); for (const n of notes) { const q = el('blockquote'); q.append(el('p', '', n.text), el('cite', '', (n.title || '').split(':')[0])); box.append(q); } page.append(box); }
  const seen = lv < 2 && t.seen[id], step = nextStep(career, id), foot = el('footer', 'taidot-askel'), ft = el('div'), go = el('div', 'taidot-napit'); foot.dataset.level = step.level;
  ft.append(el('h4', '', lv >= 3 ? 'Valmis sivu' : 'Seuraava askel'), el('p', '', step.text)); if (seen) ft.append(el('p', 'taidot-kyna', `Raati huomasi tämän jo seinällä: ${seen.title}. Leima tulee, kun harjoittelet sen ensin.`));
  if (step.mission) { const m = MISSION_BY_ID[step.mission]; go.append(inkBtn(WALL.has(m.type) ? `Keikalle: ${m.title}` : `Tunnille: ${m.title}`, () => { close(); after(() => hub.openMission(m.id)); })); }
  if (step.lesson) go.append(inkBtn(`Harjoittele: ${titleOf(step.lesson)}`, () => { close(); after(() => practise(step.lesson, { book: id })); }, step.mission ? 'kevyt' : ''));
  foot.append(ft); if (go.children.length) foot.append(go); page.append(foot);
  return page;
}
function practiceCards(career, close, redraw) {
  const box = el('section', 'taidot-harjoitus'), list = practiceList(career), row = el('div', 'taidot-kortit'); box.append(el('h4', '', 'Harjoituslista'));
  if (!list.length) { box.append(el('p', 'taidot-tyhja', 'Tyhjä juuri nyt. Raati ja mentorit kirjaavat tähän, mitä kannattaa hioa seuraavaksi.')); return box; }
  for (const x of list) {
    const c = el('div', 'taidot-kortti'), no = el('button', 'taidot-pois', '×'); no.type = 'button'; no.title = 'Poista listalta'; no.setAttribute('aria-label', `Poista listalta: ${titleOf(x.id)}`); no.onclick = () => { dropSuggestion(career, x.id); redraw(); };
    c.append(el('b', '', titleOf(x.id)), el('small', '', [x.why, x.from].filter(Boolean).join(' · ') || 'Mentorin toive'), inkBtn('Harjoittele', () => { close(); after(() => practise(x.id, { book: true })); }, 'pieni'), no); row.append(c);
  }
  box.append(row); return box;
}
function renderTab(body, career, { close }) {
  const t = bookOf(career), since = t.view || 0, total = SKILLS.reduce((a, s) => a + career.skill(s.id), 0), book = el('div', 'taidot-kirja'), left = el('nav', 'taidot-v'), right = el('div', 'taidot-o'), low = el('div', 'taidot-a');
  if (!SKILL_BY_ID[picked]) picked = startSkill(career);
  left.setAttribute('aria-label', 'Taidot'); const h = el('header'); h.append(el('h3', '', 'Taidot'), el('small', '', `${total}/${SKILLS.length * 3} leimaa`)); left.append(h);
  const show = (id) => { picked = id; for (const b of left.querySelectorAll('button')) { const on = b.dataset.skill === id; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); } right.replaceChildren(skillPage(career, id, close)); };
  for (const s of SKILLS) {
    const lv = career.skill(s.id), late = !lv && s.ch > career.d.chapter, b = el('button', `taidot-hakemisto${late ? ' myohemmin' : ''}`); b.type = 'button'; b.dataset.skill = s.id;
    b.append(el('b', '', s.name)); if (Object.values(t.st[s.id] || {}).some((x) => x.t > since && x.how !== 'ennen') && since) b.append(el('em', '', 'uusi')); if (late) b.append(el('small', '', `luku ${s.ch}`)); b.append(el('i', 'taidot-pisteviiva'), pips(lv)); b.onclick = () => show(s.id); left.append(b);
  }
  left.addEventListener('keydown', (e) => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!k) return; const l = [...left.querySelectorAll('button')], n = l[(l.indexOf(document.activeElement) + k + l.length) % l.length]; e.preventDefault(); e.stopPropagation(); n.focus(); show(n.dataset.skill); });
  const cards = () => low.replaceChildren(practiceCards(career, close, cards));
  book.append(left, right, low); body.append(book); show(picked); cards();
  t.view = Date.now(); if (t.news) { t.news = 0; career.save(); }
}

export function initViews(a, h, act) {
  app = a; hub = h; actions = act;
  onBrief(briefPart); onResultView(resultPart);
  registerTab({ id: 'taidot', name: 'Taidot', order: 10, badge: (career) => bookOf(career).news || null, render: renderTab });
  hub.onRender?.((career) => { const t = career && bookOf(career); if (t?.hello !== 1) return; t.hello = 2; career.save(); app.toast('Muistikirjaan tuli uusi sivu: Taidot. Jo opitut on merkitty sinne valmiiksi.', 4200); }); // an old save, once
}
