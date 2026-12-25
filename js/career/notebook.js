// Muistikirja: the player's notebook. Systems add their own tab from their own file:
//   registerTab({ id: 'taidot', name: 'Taidot', order: 10, badge: (career) => 'number or text' , render(body, career, { app, refresh, close }) })
// Orders: 10 Taidot, 20 Ihmiset, 30 Reitti, 40 Kokoelmat, 50 Löydöt, 60 Merkinnät.
import { el, dialog } from './ui.js';
export const TABS = [];
export function registerTab(t) { const i = TABS.findIndex((x) => x.id === t.id); if (i >= 0) TABS[i] = { ...TABS[i], ...t }; else TABS.push(t); TABS.sort((a, b) => (a.order ?? 50) - (b.order ?? 50)); }
export function openNotebook(career, { tab = null, app = null, onClose } = {}) {
  if (!career) return null;
  const d = dialog('wide ura-book'); let cur = TABS.some((t) => t.id === tab) ? tab : TABS[0]?.id;
  const head = el('div', 'ura-book-h'), tabs = el('div', 'ura-tabs'), body = el('div', 'ura-book-b');
  head.append(el('h2', '', 'Muistikirja'), tabs);
  const foot = el('div', 'row end'), ok = el('button', 'btn accent', 'Sulje'); ok.onclick = () => d.close(); foot.append(ok);
  d.append(head, body, foot);
  const refresh = () => {
    tabs.replaceChildren(...TABS.map((t) => { const b = el('button', `ura-tab${t.id === cur ? ' on' : ''}`, t.name); b.dataset.tab = t.id; let n = null; try { n = t.badge?.(career); } catch (e) { console.error(e); } if (n) b.append(el('i', 'ura-tabn', String(n))); b.onclick = () => { cur = t.id; refresh(); }; return b; }));
    body.replaceChildren(); const t = TABS.find((x) => x.id === cur);
    try { t?.render(body, career, { app, refresh, close: () => d.close() }); } catch (e) { console.error('notebook', cur, e); }
  };
  d.addEventListener('close', () => { d.remove(); onClose?.(); }, { once: true });
  refresh(); d.showModal(); ok.focus({ preventScroll: true });
  return d;
}
registerTab({ id: 'merkinnat', name: 'Merkinnät', order: 60, render(body, career) {
  const list = career.d.notes.slice().reverse();
  if (!list.length) { body.append(el('p', 'muted', 'Tänne kertyy muistiinpanoja sitä mukaa, kun ura etenee.')); return; }
  for (const n of list) { const c = el('div', 'ura-note'); if (n.title) c.append(el('b', '', n.title)); c.append(el('p', '', n.text)); body.append(c); }
} });
