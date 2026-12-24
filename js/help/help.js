// Searchable help (F1 / Ohjeet). Built from JS as its own <dialog>, so index.html stays untouched.
import { el, keyChips, svgIcon, marked } from './dom.js';
import { helpSections } from './content.js';

export function createHelp({ onTour } = {}) {
  let dlg = null, search, nav, body, count, cur = 'ohjaus', sections = [];

  function build() {
    search = el('input', { type: 'search', class: 'op-search', placeholder: 'Hae ohjeista: teippi, Ctrl+Z, fade…', 'aria-label': 'Hae ohjeista', spellcheck: 'false', autocomplete: 'off' });
    count = el('span', { class: 'op-count muted small' });
    nav = el('nav', { class: 'op-nav', 'aria-label': 'Ohjeiden osiot' });
    body = el('div', { class: 'op-body', tabindex: '-1' });
    const close = el('button', { class: 'op-x', type: 'button', 'aria-label': 'Sulje', onclick: () => dlg.close() }, svgIcon('M6 6l12 12M18 6L6 18'));
    const tourBtn = el('button', { class: 'btn ghost', type: 'button', 'data-op': 'tour', onclick: () => { dlg.close(); if (onTour) onTour(); } }, [svgIcon('M8 5v14l11-7z', 'op-ico sm'), ' Käy esittely uudelleen']);
    dlg = el('dialog', { id: 'dlgOhje', class: 'dlg op-help', 'aria-label': 'Ohjeet' }, [
      el('header', { class: 'op-hhead' }, [
        el('h2', { text: 'Ohjeet' }),
        el('label', { class: 'op-sbox' }, [svgIcon('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4'), search]),
        count, close,
      ]),
      el('div', { class: 'op-hmain' }, [nav, body]),
      el('footer', { class: 'op-hfoot' }, [
        el('span', { class: 'muted small', text: 'F1 avaa ohjeet missä tahansa studiossa. Esc sulkee.' }),
        el('div', { class: 'row' }, [tourBtn, el('button', { class: 'btn accent', type: 'button', text: 'Selvä', onclick: () => dlg.close() })]),
      ]),
    ]);
    search.addEventListener('input', render);
    search.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    });
    // first Esc clears the search, the second closes
    dlg.addEventListener('cancel', (e) => { if (search.value) { e.preventDefault(); search.value = ''; render(); } });
    dlg.addEventListener('close', () => document.dispatchEvent(new CustomEvent('opastus:help', { detail: { open: false } })));
    // typing anywhere in the dialog goes to the search
    dlg.addEventListener('keydown', (e) => {
      if (e.target === search || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 && /\S/.test(e.key)) { search.focus(); }
    });
    document.body.append(dlg);
  }

  function step(d) {
    if (search.value.trim()) return;
    const i = sections.findIndex((s) => s.id === cur);
    cur = sections[(i + d + sections.length) % sections.length].id; render();
  }

  const norm = (s) => s.toLowerCase();
  const rowText = (s, g, r) => norm(`${s.title} ${g.t} ${r[0]} ${r[1]}`);
  const cardText = (s, g, c) => norm(`${s.title} ${g.t} ${c.t} ${c.d}`);
  const cardsOf = (g) => (typeof g.cards === 'function' ? g.cards() : g.cards) || [];

  function renderGroup(s, g, words, hl) {
    const rows = (g.rows || []).filter((r) => words.every((w) => rowText(s, g, r).includes(w)));
    const cards = cardsOf(g).filter((c) => words.every((w) => cardText(s, g, c).includes(w)));
    if (!rows.length && !cards.length) return null;
    const out = el('section', { class: 'op-group' }, el('h3', { text: g.t }));
    if (rows.length) {
      out.append(el('dl', { class: 'op-rows' + (g.plain ? ' plain' : '') }, rows.flatMap(([k, v]) => [
        el('dt', {}, g.plain ? el('b', {}, marked(k, hl)) : keyChips(k)),
        el('dd', {}, marked(v, hl)),
      ])));
      if (hl && !g.plain) out.querySelectorAll('dt').forEach((dt, i) => { if (norm(rows[i][0]).includes(hl)) dt.classList.add('hit'); });
    }
    if (cards.length) out.append(el('div', { class: 'op-cards' }, cards.map((c) => el('article', { class: 'op-card2' }, [el('b', {}, marked(c.t, hl)), el('p', {}, marked(c.d, hl))]))));
    return { node: out, n: rows.length + cards.length };
  }

  function render() {
    const q = norm(search.value.trim());
    const words = q.split(/\s+/).filter(Boolean);
    const hl = words.slice().sort((a, b) => b.length - a.length)[0] || '';
    nav.replaceChildren(...sections.map((s) => {
      const n = words.length ? s.groups.reduce((a, g) => a + (g.rows || []).filter((r) => words.every((w) => rowText(s, g, r).includes(w))).length + cardsOf(g).filter((c) => words.every((w) => cardText(s, g, c).includes(w))).length, 0) : null;
      return el('button', { type: 'button', class: 'op-tab', 'data-sec': s.id, 'aria-pressed': String(!words.length && s.id === cur), disabled: n === 0, onclick: () => { search.value = ''; cur = s.id; render(); body.scrollTop = 0; } },
        [svgIcon(s.icon), el('span', { text: s.title }), n ? el('i', { class: 'op-n', text: String(n) }) : null]);
    }));
    const parts = [];
    let total = 0;
    for (const s of sections) {
      if (!words.length && s.id !== cur) continue;
      const gs = s.groups.map((g) => renderGroup(s, g, words, hl)).filter(Boolean);
      if (!gs.length) continue;
      total += gs.reduce((a, g) => a + g.n, 0);
      parts.push(el('div', { class: 'op-sec', 'data-sec': s.id }, [
        el('header', {}, [el('h3', { class: 'op-stitle', text: s.title }), words.length ? null : el('p', { class: 'muted', text: s.lead })]),
        el('div', { class: 'op-groups' }, gs.map((g) => g.node)),
      ]));
    }
    if (!parts.length) parts.push(el('div', { class: 'op-empty' }, [el('b', { text: 'Ei osumia' }), el('p', { class: 'muted', text: 'Kokeile lyhyempää sanaa, esimerkiksi "teippi", "cap" tai "zoom".' })]));
    body.replaceChildren(...parts);
    body.classList.remove('op-in'); void body.offsetWidth; body.classList.add('op-in');
    count.textContent = words.length ? `${total} osumaa` : '';
  }

  function open(section) {
    if (!dlg) build();
    sections = helpSections();
    if (section) cur = section;
    search.value = '';
    render();
    if (!dlg.open) dlg.showModal();
    search.focus();
    document.dispatchEvent(new CustomEvent('opastus:help', { detail: { open: true } }));
  }
  return { open, close: () => dlg && dlg.close(), get dialog() { return dlg; } };
}
