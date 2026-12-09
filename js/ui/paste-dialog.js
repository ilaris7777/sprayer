import { SIZES, AGES } from '../tools/paste.js';
import { gallery } from '../data/gallery.js';
import { $, h } from './panels.js';

// Picks the print for a wheat paste: a work from the blackbook or a sticker
// design, its size, orientation, the sandwich top coat and its age.
export function createPasteDialog(app, actions) {
  const dlg = $('#dlgPaste');
  let pick = null, opts = { size: 'A1', vertical: true, sandwich: true, age: 0 };
  async function open() {
    dlg.showModal();
    $('#psSize').replaceChildren(...SIZES.map((s) => h('option', { value: s.id, text: s.name })));
    $('#psSize').value = opts.size;
    $('#psAge').replaceChildren(...AGES.map((a) => h('button', { type: 'button', 'data-v': String(a.id), text: a.name, onclick: () => { opts.age = a.id; sync(); } })));
    $('#psOrient').replaceChildren(...[['Pysty', true], ['Vaaka', false]].map(([n, v]) => h('button', { type: 'button', 'data-v': String(v), text: n, onclick: () => { opts.vertical = v; sync(); } })));
    $('#psSandwich').checked = opts.sandwich;
    const items = [];
    try {
      if (gallery.available) for (const w of await gallery.list()) items.push({ kind: 'work', id: w.id, title: w.title || 'Nimetön', thumb: w.thumb });
    } catch { /* no gallery */ }
    for (const st of app.stickerLib) items.push({ kind: 'sticker', id: st.id, title: 'Tarra', canvas: st.canvas });
    $('#psEmpty').hidden = items.length > 0;
    $('#psList').replaceChildren(...items.map((it) => {
      const b = h('button', { type: 'button', title: it.title, onclick: () => { pick = it; sync(); } });
      if (it.thumb) b.append(h('img', { src: it.thumb, alt: '' })); else { const c = document.createElement('canvas'); c.width = 120; c.height = Math.round(120 * it.canvas.height / it.canvas.width); c.getContext('2d').drawImage(it.canvas, 0, 0, c.width, c.height); b.append(c); }
      b.append(h('span', { text: it.title })); b.dataset.id = it.id;
      return b;
    }));
    if (!pick && items[0]) pick = items[0];
    sync();
  }
  function sync() {
    document.querySelectorAll('#psList button').forEach((b) => b.setAttribute('aria-pressed', !!pick && b.dataset.id === pick.id));
    document.querySelectorAll('#psAge button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(opts.age)));
    document.querySelectorAll('#psOrient button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(opts.vertical)));
  }
  $('#psSize').onchange = () => { opts.size = $('#psSize').value; };
  $('#psSandwich').onchange = () => { opts.sandwich = $('#psSandwich').checked; };
  $('#psCancel').onclick = () => dlg.close();
  $('#psOk').onclick = async () => {
    if (!pick) { app.toast('Tee ensin teos galleriaan tai tarra'); return; }
    let src = pick.canvas;
    if (pick.kind === 'work') {
      const w = await gallery.get(pick.id);
      try { src = w && w.png ? await createImageBitmap(w.png) : null; } catch { src = null; }
      if (!src && w && w.thumb) { const im = new Image(); im.src = w.thumb; await im.decode(); src = im; }
    }
    if (!src) { app.toast('Kuvaa ei saatu auki'); return; }
    const sz = SIZES.find((s) => s.id === opts.size);
    const wCm = opts.vertical ? sz.w : sz.h, hCm = opts.vertical ? sz.h : sz.w;
    const sheet = sz.sheet ? (opts.vertical ? sz.sheet : [sz.sheet[1], sz.sheet[0]]) : null;
    app.pasteSrc = { src, wCm, hCm, sheet, sandwich: opts.sandwich, age: opts.age, title: pick.title };
    dlg.close(); actions.setTool('paste');
    app.toast('Klikkaa seinää: liisteri, paperi ja liisteri päälle', 2600);
  };
  return { open };
}
