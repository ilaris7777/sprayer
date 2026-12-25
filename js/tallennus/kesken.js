// "Jatka maalausta": the unfinished walls as the first cards of the spot picker (ui/menu.js calls this).
import { SURFACE_BY_ID } from '../surfaces/index.js';

const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const when = (t) => { const d = new Date(t), hm = `klo ${d.getHours()}.${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === new Date().toDateString() ? `tänään ${hm}` : `${d.getDate()}.${d.getMonth() + 1}. ${hm}`; };

const SHOWN = 3; // the newest ones; the rest behind a button

export function wallCards(app, actions, wall, grid) {
  const cur = wall.current, now = app.stats?.strokes && cur ? wall.list.find((w) => w.id === cur) : null;
  const cards = [now, ...wall.others()].filter(Boolean).map((w) => {
    const name = w.label || SURFACE_BY_ID[w.wall]?.name || 'Seinä', here = w.id === cur;
    const card = el('div', 'spcard kesken'), pv = el('button', 'pv'), cv = el('canvas'), info = el('div'), meta = el('div', 'meta');
    cv.width = 280; cv.height = 140; pv.setAttribute('aria-label', `Jatka maalausta: ${name}`); const go = el('span', 'go', 'Jatka maalausta'); go.style.opacity = 1; pv.append(cv, go);
    if (w.thumb) createImageBitmap(w.thumb).then((b) => cv.getContext('2d').drawImage(b, 0, 0, 280, 140)).catch(() => {});
    info.append(el('b', '', name), el('small', '', `Kesken, ${when(w.saved)}`)); meta.append(info);
    const open = () => document.getElementById('spContinue').click();
    pv.onclick = async () => { if (here) return open(); pv.classList.add('working'); if (await wall.goOn(w.id)) open(); pv.classList.remove('working'); };
    if (!here) { // the wall that is up now goes with "Vaihda seinä"
      const del = el('button', 'btn small ghost', 'Poista');
      del.onclick = async () => { if (await actions.confirm('Poista keskeneräinen seinä?', `${name}: maalaus häviää pysyvästi.`, 'Poista')) { await wall.remove(w.id).catch(() => {}); card.remove(); } };
      meta.append(del);
    }
    card.append(pv, meta); return card;
  });
  const more = cards.slice(SHOWN);
  if (more.length) {
    const b = el('button', 'btn ghost', `Näytä vanhemmat keskeneräiset (${more.length})`); b.style.gridColumn = '1 / -1'; b.style.justifySelf = 'start';
    b.onclick = () => { b.replaceWith(...more); more[0].querySelector('.pv').focus(); };
    grid.prepend(...cards.slice(0, SHOWN), b);
  } else grid.prepend(...cards);
}
