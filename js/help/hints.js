// One-time contextual hints: the first time a tool is picked (or the cutting table opens)
// a small card slides in with the essentials. Each hint is shown once and remembered.
import { el, keyChips, svgIcon } from './dom.js';

export const HINTS = {
  tape: { title: 'Maalarinteippi', text: 'Vedä teippi seinään ja maalaa sen yli. Kun irrotat teipin, reuna jää veitsenterävä.', keys: [['Shift', '15° kulmat'], ['Rulla', 'leveys 5 / 2,5 cm'], ['P', 'irrota']] },
  card: { title: 'Pahvimaski', text: 'Vedä nurkasta nurkkaan tai klikkaa valmis 70 × 50 cm pahvi. Kahvoista venytät ja käännät.', keys: [['Alt+rulla', 'nosta, reuna pehmenee'], ['Shift+C', 'revitty reuna'], ['P', 'irrota']] },
  stencil: { title: 'Sapluuna', text: 'Valitse sapluuna paneelista ja klikkaa se seinään. Monikerroksisessa vaihdat kerrosta samassa kohdassa.', keys: [['Ctrl+Alt+rulla', 'koko'], ['[ / ]', 'kerros'], ['P', 'irrota']] },
  editor: { title: 'Leikkuupöytä', text: 'Leikkaa sapluuna itse. Valitse terä näppäimellä, Ctrl+Z kumoaa leikkauksen.', keys: [['F / G / R / E', 'vapaa, monikulmio, suorakulmio, ellipsi'], ['L / M', 'viivain, leimasin'], ['X', 'leikkaa tai paikkaa']] },
  roller: { title: 'Tela', text: 'Emulsio peittää yhdellä vedolla. Maali loppuu vedon aikana, joten kasta tela uudelleen.', keys: [['D', 'kasta'], ['Rulla / Q / E', 'telan leveys']] },
  brush: { title: 'Sivellin', text: 'Outlinet ja tekstit emulsiolla. Piirtopöydän paine leventää viivaa.', keys: [['D', 'kasta'], ['Rulla / Q / E', 'siveltimen koko']] },
  sticker: { title: 'Tarrat', text: 'Tagaa tarra tarrapöydällä ja lyö se seinään klikkaamalla. Uuden tarran teet Sapluunat-välilehdeltä.', keys: [['Shift+rulla', 'käännä'], ['P', 'irrota kursorin alta']] },
  paste: { title: 'Wheat paste', text: 'Valitse kuva, ja se liisteröidään paperina seinään. Rypyt, saumat ja kuluminen tulevat mukaan.', keys: [['Klikkaus', 'liisteröi'], ['Shift+rulla', 'käännä']] },
};

export function createHints(app, { seen, markSeen, allowed }) {
  let node = null, timer = 0, host = null;

  function show(id, inside) {
    const H = HINTS[id];
    if (!H || seen(id) || !allowed()) return false;
    markSeen(id);
    hide(true);
    const close = el('button', { class: 'op-hx', type: 'button', 'aria-label': 'Sulje vinkki', onclick: () => hide() }, svgIcon('M6 6l12 12M18 6L6 18'));
    node = el('aside', { class: 'op-hint' + (inside ? ' in-dlg' : ''), role: 'status', 'data-hint': id }, [
      el('div', { class: 'op-hhd' }, [el('span', { class: 'op-badge', text: 'Vinkki' }), el('b', { text: H.title }), close]),
      el('p', { text: H.text }),
      el('dl', {}, H.keys.flatMap(([k, v]) => [el('dt', {}, keyChips(k)), el('dd', { text: v })])),
      el('div', { class: 'op-hbar' }, el('i')),
    ]);
    // a modal dialog lives in the top layer: put the hint inside it so it shows above the backdrop
    host = inside || document.body;
    host.append(node);
    requestAnimationFrame(() => node && node.classList.add('on'));
    clearTimeout(timer); timer = setTimeout(() => hide(), 12000);
    node.addEventListener('pointerenter', () => { clearTimeout(timer); node && node.classList.add('hold'); });
    node.addEventListener('pointerleave', () => { clearTimeout(timer); node && node.classList.remove('hold'); timer = setTimeout(() => hide(), 5000); });
    return true;
  }
  function hide(now) {
    clearTimeout(timer);
    const n = node; node = null;
    if (!n) return;
    if (now) { n.remove(); return; }
    n.classList.remove('on'); n.classList.add('off');
    setTimeout(() => n.remove(), 300);
  }

  app.on((w) => { if (w === 'tool') show(app.tool); });
  // the stencil cutting table is a modal dialog: watch its open attribute
  const ed = document.getElementById('dlgEditor');
  if (ed) new MutationObserver(() => { if (ed.open) show('editor', ed); else if (host === ed) hide(true); }).observe(ed, { attributes: true, attributeFilter: ['open'] });
  return { show, hide, get current() { return node && node.dataset.hint; } };
}
