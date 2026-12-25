// Muistikirja: the player's notebook, a black sketchbook with index tabs on its edge. Systems add their own tab from their own file:
//   registerTab({ id: 'taidot', name: 'Taidot', order: 10, badge: (career) => 'number or text', when: (career) => bool, render(body, career, { app, refresh, close }) })
// Orders: 10 Taidot, 15 Arvo, 20 Ihmiset, 30 Reitti, 40 Kokoelmat, 45 Paja, 50 Löydöt, 60 Merkinnät, 70 Loput.
// when (or show, visible): the tab is in the book only while it returns true, so a secret tab gives nothing away. hidden: true hides it too.
// The book opens on the page it was closed on (career.d.ui.book). Arrow keys on the tabs, or Page Up and Page Down anywhere, turn the page.
import { el, dialog, portrait } from './ui.js';
import { MISSIONS } from './missions.js';
import { RANKS } from './economy.js';
import { CHAINS, NPCS, ROUTE_BY_ID, CREWS, SPONSORS, DISTRICT_BY_ID } from './world.js';
import { chainState } from './story.js';
import { fill, resolve, speaker } from './text.js';
import { chapterName, missionOf } from './lanes.js';
export const TABS = [];
export function registerTab(t) { const i = TABS.findIndex((x) => x.id === t.id); if (i >= 0) TABS[i] = { ...TABS[i], ...t }; else TABS.push(t); TABS.sort((a, b) => (a.order ?? 50) - (b.order ?? 50)); }
const val = (v, career, none) => { try { return v == null ? none : typeof v === 'function' ? v(career) : v; } catch (e) { console.error('notebook tab', e); return false; } };
export const visibleTabs = (career) => TABS.filter((t) => val(t.when ?? t.show ?? t.visible, career, true) && !val(t.hidden, career, false));
let opened = false; // the cover is turned once a session, after that the book opens on its page
export function openNotebook(career, { tab = null, app = null, onClose } = {}) {
  if (!career) return null;
  const d = dialog('wide ura-book'), ui = (career.d.ui ||= {}), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const has = (id) => visibleTabs(career).some((t) => t.id === id);
  let cur = has(tab) ? tab : has(ui.book) ? ui.book : visibleTabs(career)[0]?.id;
  const head = el('div', 'ura-book-h'), tabs = el('div', 'ura-tabs'), page = el('div', 'ura-book-p'), body = el('div', 'ura-book-b'), sub = el('span', 'ura-book-n');
  tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-orientation', 'vertical');
  const name = el('h2', '', 'Muistikirja'), ttl = el('div'); ttl.append(el('small', 'ura-kicker', 'Muistikirja'), name); head.append(ttl, sub);
  const foot = el('div', 'row end'), ok = el('button', 'btn accent', 'Takaisin'); ok.onclick = () => d.close(); foot.append(el('span', 'ura-book-own', `${career.d.tag || ''} · Kivisatama`), ok);
  page.append(head, body, foot); d.append(page, tabs);
  const refresh = () => {
    const list = visibleTabs(career); if (!list.some((t) => t.id === cur)) cur = list[0]?.id;
    const inTabs = tabs.contains(document.activeElement), t = list.find((x) => x.id === cur), same = body.dataset.tab === cur, y = same ? body.scrollTop : 0;
    tabs.replaceChildren(...list.map((x) => {
      const b = el('button', `ura-tab${x.id === cur ? ' on' : ''}`, x.name); b.type = 'button'; b.dataset.tab = x.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', x.id === cur); b.tabIndex = x.id === cur ? 0 : -1;
      const n = val(x.badge, career, null); if (n) b.append(el('i', 'ura-tabn', String(n))); b.onclick = () => turn(x.id); return b;
    }));
    name.textContent = t?.name || 'Muistikirja'; sub.textContent = `Sivu ${list.indexOf(t) + 1}/${list.length}`;
    body.replaceChildren(); body.dataset.tab = cur || ''; ui.book = cur;
    try { t?.render(body, career, { app, refresh, close: () => d.close() }); } catch (e) { console.error('notebook', cur, e); }
    body.scrollTop = y; if (inTabs) tabs.querySelector('.on')?.focus({ preventScroll: true });
  };
  // the page turns the way the tab lies: down the edge is forward, up is back
  function turn(id, focus = false) {
    const list = visibleTabs(career), a = list.findIndex((t) => t.id === cur), b = list.findIndex((t) => t.id === id); if (b < 0) return;
    cur = id; refresh(); if (focus) tabs.querySelector('.on')?.focus({ preventScroll: true });
    if (a !== b && !calm) { page.classList.remove('fwd', 'back'); void page.offsetWidth; page.classList.add(b > a ? 'fwd' : 'back'); }
  }
  d.addEventListener('keydown', (e) => {
    const onTab = tabs.contains(e.target), k = e.key === 'PageDown' || (onTab && ['ArrowDown', 'ArrowRight'].includes(e.key)) ? 1 : e.key === 'PageUp' || (onTab && ['ArrowUp', 'ArrowLeft'].includes(e.key)) ? -1 : 0; if (!k) return;
    e.preventDefault(); const list = visibleTabs(career), i = list.findIndex((t) => t.id === cur); turn(list[(i + k + list.length) % list.length].id, onTab);
  });
  d.addEventListener('close', () => { career.save?.(); d.remove(); onClose?.(); }, { once: true });
  refresh();
  if (!opened && !calm) d.append(cover(career, d));
  opened = true;
  d.showModal(); (tabs.querySelector('.on') || ok).focus({ preventScroll: true });
  return d;
}
// the cover: the writer's own name in marker, a strip of tape with the chapter; a key or a click does not have to wait for it
function cover(career, d) {
  const c = el('div', 'ura-cover'), r = ROUTE_BY_ID[career.d.route], tape = el('span', 'ura-cover-t', `Luku ${career.d.chapter}: ${chapterName(career.d.chapter)}`); if (r) c.style.setProperty('--lane', r.color);
  c.append(el('i', 'ura-cover-s'), el('small', '', 'Muistikirja'), el('b', '', career.d.tag || 'Nimetön'), tape, el('em', '', RANKS[career.rank]?.name || '')); c.setAttribute('aria-hidden', 'true');
  const off = () => c.remove(); c.addEventListener('animationend', off); c.onclick = off; d.addEventListener('keydown', off, { once: true }); setTimeout(off, 1500); return c;
}

// ---------- Reitti: the road walked so far. Only what has happened: nothing here tells what is still to come ----------
const at = (career, id) => career.ms(id).at || 0;
// what the player answered at every fork: [{ m, answer, after, color }], oldest first
export function choicesMade(career) {
  const out = [], sponsors = (career.d.sponsors || []).slice();
  for (const m of MISSIONS.filter((x) => ['valinta', 'kutsu', 'sopimus'].includes(x.type) && career.isDone(x.id)).sort((a, b) => at(career, a.id) - at(career, b.id))) {
    if (m.type === 'valinta') {
      const id = career.d.picks[m.id]; let list = m.params?.options || []; try { if (typeof list === 'function') list = list(career); } catch { list = []; }
      const o = list.find((x) => x.id === id); if (o) out.push({ m, answer: fill(o.name, career), after: fill(o.line || '', career), color: o.color });
    } else if (m.type === 'kutsu') { const c = CREWS[career.d.crew]; if (c) out.push({ m, answer: `Liityit: ${c.name}`, after: c.perk || '', color: c.color }); } else {
      if (career.d.flags[`sponsorNo_${m.id}`]) { out.push({ m, answer: 'Kieltäydyit sopimuksesta', after: '', color: '#e2d09e' }); continue; }
      const s = SPONSORS[sponsors.shift()]; if (s) out.push({ m, answer: `Allekirjoitit: ${s.name}`, after: s.perk || '', color: s.color });
    }
  }
  return out;
}
const routeJobs = (career, r) => MISSIONS.filter((m) => [].concat(m.route || []).includes(r.id) && career.isDone(m.id)).sort((a, b) => at(career, a.id) - at(career, b.id));
function face(id, career, role) { const n = NPCS[speaker(id, career)]; if (!n) return null; const p = el('span', 'ura-who'); p.append(portrait(n.id, 40), el('b', '', n.name), el('small', '', role || n.role || '')); return p; }
registerTab({ id: 'reitti', name: 'Reitti', order: 30, render(body, career) {
  const r = ROUTE_BY_ID[career.d.route], wrap = el('div', 'ura-road'), left = el('div', 'ura-road-l'), right = el('div', 'ura-road-r');
  const card = el('section', `ura-road-c${r ? '' : ' none'}`); if (r) card.style.setProperty('--lane', r.color);
  if (r) {
    const jobs = routeJobs(career, r), keys = Object.entries(r.keys || {}).filter(([, id]) => career.isDone(id));
    card.append(el('small', '', 'Sinun reittisi'), el('b', 'ura-road-n', r.name), el('p', '', r.pitch || ''));
    const ids = [...new Set([r.npc, ...jobs.map((m) => m.giver)])].map((id) => face(id, career)).filter(Boolean).slice(0, 6), row = el('div', 'ura-whos'); row.append(...ids); if (ids.length) card.append(el('h4', '', 'Ihmiset tällä tiellä'), row);
    if (jobs.length) { const ul = el('ul', 'ura-road-k'); for (const m of jobs.slice(-6)) { const li = el('li', keys.some(([, id]) => id === m.id) ? 'key' : '', resolve(m, career).title); li.append(el('small', '', DISTRICT_BY_ID[m.district]?.name || '')); ul.append(li); } card.append(el('h4', '', jobs.length > 6 ? `Maalattu tällä tiellä ${jobs.length}, viimeisimmät` : 'Maalattu tällä tiellä'), ul); }
  } else card.append(el('small', '', 'Sinun reittisi'), el('b', 'ura-road-n', 'Ei vielä valittu'), el('p', '', 'Maalaat vielä kaikille ja itsellesi. Kadut eivät ole pyytäneet sua valitsemaan.'));
  left.append(card);
  const made = choicesMade(career), line = el('ol', 'ura-forks'); right.append(el('h4', '', made.length ? `Mitä olet valinnut (${made.length})` : 'Mitä olet valinnut'), line);
  if (!made.length) line.replaceWith(el('p', 'muted', 'Et ole vielä joutunut valitsemaan. Kun joudut, vastauksesi kirjataan tähän.'));
  for (const x of made) { const li = el('li'); li.style.setProperty('--c', x.color || '#ff2d95'); li.append(el('small', '', `Luku ${x.m.chapter} · ${fill(x.m.params?.ask || resolve(x.m, career).title, career)}`), el('b', '', x.answer)); if (x.after) li.append(el('p', '', x.after)); line.append(li); }
  const known = CHAINS.map((c) => ({ c, s: chainState(career, c) })).filter((x) => x.s.done), side = el('div', 'ura-sides'); left.append(el('h4', '', 'Sivutarinat'), side);
  if (!known.length) side.replaceWith(el('p', 'muted', 'Sivutarinat kirjataan tänne, kun olet tehnyt niistä ensimmäisen osan.'));
  for (const { c, s } of known.sort((a, b) => a.s.complete - b.s.complete)) {
    const last = missionOf(c.missions.filter((id) => career.isDone(id)).at(-1)), box = el('div', `ura-side1${s.complete ? ' full' : ''}`), pips = el('span', 'ura-pips'); for (let i = 0; i < s.total; i++) pips.append(el('i', i < s.done ? 'on' : ''));
    const n = NPCS[speaker(c.npc, career)]; box.append(...(n ? [portrait(n.id, 34)] : []), el('b', '', c.name), pips, el('small', '', s.complete ? 'Tarina on kerrottu loppuun' : `Viimeksi: ${last ? resolve(last, career).title : ''}`)); side.append(box);
  }
  wrap.append(left, right); body.append(wrap);
} });
registerTab({ id: 'merkinnat', name: 'Merkinnät', order: 60, render(body, career) {
  const list = career.d.notes.slice().reverse();
  if (!list.length) { body.append(el('p', 'muted', 'Tänne kertyy muistiinpanoja sitä mukaa, kun ura etenee.')); return; }
  const box = el('div', 'ura-notes'); body.append(box);
  for (const n of list) { const c = el('div', 'ura-note'); if (n.title) c.append(el('b', '', n.title)); c.append(el('p', '', n.text)); box.append(c); }
} });
