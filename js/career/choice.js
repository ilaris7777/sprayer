// A choice view for career decisions (story choice, crew invite, sponsor deal): paper cards taped over the city.
// choose({ cls, kicker, title, lead, lines, cards: [{ id, name, short, color, body: [..], perk, note, mark, disabled, btn }], decline, later (null = must decide), remember })
// -> Promise<id | 'decline' | null (closed with Esc)>
// Keys: arrows or 1 to 4 pick up a card, Enter confirms, Esc thinks it over. No card is picked up at the start, so a
// hurried Enter from the scene before cannot decide anything.
import { el, dialog, lineEl } from './ui.js';
import { linesOf } from './text.js';
import { getCareer } from './state.js';

const LEAN = [-1.1, .8, -.6, 1.2]; // how the papers lie, in degrees
export function choose({ cls = '', kicker = '', title = '', lead = '', lines = [], cards = [], decline = null, later: laterTxt = 'Mietin vielä', remember = 'Valintasi muistetaan' }) {
  return new Promise((resolve) => {
    const d = dialog(`wide urad-choice ${cls}`), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let picked = null; const born = performance.now();
    const head = el('div', 'urad-choice-h'); head.tabIndex = -1;
    head.append(el('small', 'ura-kicker', kicker), el('h2', '', title));
    if (lead) head.append(el('p', 'muted', lead));
    d.append(head);
    const mid = el('div', 'urad-choice-m');
    if (lines.length) { const ls = el('div', 'ura-brief-lines'); linesOf(lines, getCareer()).forEach((l) => ls.append(lineEl(l))); mid.append(ls); }
    const row = el('div', 'urad-cards'); row.dataset.n = cards.length;
    const hold = (card) => { for (const c of row.children) c.classList.toggle('up', c === card); };
    cards.forEach((c, i) => {
      const card = el('div', `urad-card${c.disabled ? ' off' : ''}`); card.style.setProperty('--c', c.color || '#ff2d95'); card.style.setProperty('--lean', `${LEAN[i % 4]}deg`); card.style.animationDelay = `${i * 90}ms`;
      card.dataset.id = c.id;
      const badge = el('span', 'urad-badge', c.short || c.name.slice(0, 3).toUpperCase());
      card.append(el('i', 'urad-tape'), badge, el('b', 'urad-cname', c.name));
      for (const t of c.body || []) card.append(el('p', '', t));
      if (c.mark) card.append(el('span', 'urad-mark', c.mark));
      if (c.perk) { const p = el('div', 'urad-perk'); p.append(el('small', '', 'Etu'), el('span', '', c.perk)); card.append(p); }
      if (c.note) card.append(el('small', 'urad-note', c.note));
      const b = el('button', `btn ${c.disabled ? 'ghost' : 'accent'}`, c.btn || 'Valitse');
      b.disabled = !!c.disabled; b.setAttribute('aria-label', `${c.btn || 'Valitse'}: ${c.name}`);
      b.onclick = () => {
        if (picked || performance.now() - born < 350) return;
        picked = c.id; hold(card); row.classList.add('done'); card.classList.add('picked'); setTimeout(() => d.close(), calm ? 0 : 520);
      };
      b.onfocus = () => hold(card);
      if (!c.disabled) { card.append(el('kbd', 'urad-key', String(i + 1))); card.addEventListener('click', (e) => { if (e.target !== b && !picked) b.focus(); }); } // the paper picks the card up, the button decides
      card.append(b); row.append(card);
    });
    mid.append(row); d.append(mid);
    const foot = el('div', 'row end urad-choice-f');
    if (remember) foot.append(el('span', 'urad-remember', remember));
    if (laterTxt) { const later = el('button', 'btn ghost', laterTxt); later.onclick = () => { if (!picked) d.close(); }; foot.append(later); }
    if (decline) { const no = el('button', 'btn', decline); no.onclick = () => { if (picked) return; picked = 'decline'; d.close(); }; foot.append(no); }
    d.append(foot);
    d.addEventListener('cancel', (e) => { if (!laterTxt || picked) e.preventDefault(); }); // a decision that has to be made
    const btns = [...row.querySelectorAll('.btn:not([disabled])')];
    d.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !laterTxt) return e.preventDefault();
      if (e.key === 'Enter' && e.repeat) return e.preventDefault(); // a held key never decides
      const at = btns.indexOf(document.activeElement), n = /^[1-9]$/.test(e.key) ? row.children[e.key - 1]?.querySelector('.btn:not([disabled])') : null;
      const to = n || (['ArrowRight', 'ArrowDown'].includes(e.key) ? btns[at + 1] || btns[0] : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? btns[at - 1] || btns.at(-1) : null);
      if (to) { e.preventDefault(); to.focus(); to.closest('.urad-card').scrollIntoView({ block: 'nearest' }); }
    });
    d.addEventListener('close', () => { d.remove(); resolve(picked); }, { once: true });
    d.showModal(); head.focus({ preventScroll: true });
  });
}
