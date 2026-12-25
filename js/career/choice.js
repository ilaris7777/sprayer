// A card choice dialog for career decisions (crew invite, sponsor deal).
// choose({ cls, kicker, title, lead, lines, cards: [{ id, name, short, color, body: [..], perk, note, mark, disabled, btn }], decline, later (null = must decide) })
// -> Promise<id | 'decline' | null (closed with Esc)>
import { el, dialog, lineEl } from './ui.js';
import { linesOf } from './text.js';
import { getCareer } from './state.js';

export function choose({ cls = '', kicker = '', title = '', lead = '', lines = [], cards = [], decline = null, later: laterTxt = 'Mietin vielä' }) {
  return new Promise((resolve) => {
    const d = dialog(`wide urad-choice ${cls}`);
    let picked = null;
    const head = el('div', 'urad-choice-h');
    head.append(el('small', 'ura-kicker', kicker), el('h2', '', title));
    if (lead) head.append(el('p', 'muted', lead));
    d.append(head);
    if (lines.length) { const ls = el('div', 'ura-brief-lines'); linesOf(lines, getCareer()).forEach((l) => ls.append(lineEl(l))); d.append(ls); }
    const row = el('div', 'urad-cards');
    cards.forEach((c, i) => {
      const card = el('div', `urad-card${c.disabled ? ' off' : ''}`); card.style.setProperty('--c', c.color || '#ff2d95'); card.style.animationDelay = `${i * 90}ms`;
      card.dataset.id = c.id;
      const badge = el('span', 'urad-badge', c.short || c.name.slice(0, 3).toUpperCase());
      card.append(badge, el('b', 'urad-cname', c.name));
      for (const t of c.body || []) card.append(el('p', '', t));
      if (c.mark) card.append(el('span', 'urad-mark', c.mark));
      if (c.perk) { const p = el('div', 'urad-perk'); p.append(el('small', '', 'Etu'), el('span', '', c.perk)); card.append(p); }
      if (c.note) card.append(el('small', 'urad-note', c.note));
      const b = el('button', `btn ${c.disabled ? 'ghost' : 'accent'}`, c.btn || 'Valitse');
      b.disabled = !!c.disabled;
      b.onclick = () => { picked = c.id; card.classList.add('picked'); setTimeout(() => d.close(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420); };
      card.append(b); row.append(card);
    });
    d.append(row);
    const foot = el('div', 'row end');
    if (laterTxt) { const later = el('button', 'btn ghost', laterTxt); later.onclick = () => d.close(); foot.append(later); }
    else d.addEventListener('cancel', (e) => e.preventDefault()); // a decision that has to be made
    if (decline) { const no = el('button', 'btn', decline); no.onclick = () => { picked = 'decline'; d.close(); }; foot.append(no); }
    d.append(foot);
    d.addEventListener('close', () => { d.remove(); resolve(picked); }, { once: true });
    d.showModal();
    row.querySelector('button:not([disabled])')?.focus();
  });
}
