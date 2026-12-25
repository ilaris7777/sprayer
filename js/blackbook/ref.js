// A saved sketch as a faint reference on the wall while painting: a toggle,
// opacity, size and tint in a small card on the stage. Drawn by a hook in
// View.draw (view.extDraw) and never part of the painting or its export.
import { gallery } from '../data/gallery.js';
import { load, save } from '../shared/storage.js';
import { blobToImage } from './book.js';

const TINTS = [{ id: 'orig', name: 'Alkup.' }, { id: 'light', name: 'Vaalea' }, { id: 'blue', name: 'Sininen' }];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmtDate = (t) => new Date(t).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric', year: 'numeric' });

export function createRef(app, view, actions, book) {
  const saved = load('bbref', 1, null);
  let ref = null; // { id, title, img, variants, on, alpha, tint, wCm, cx, cy }
  let panel = null, ui = {};

  // ---- drawing hook ----
  (view.extDraw ||= []).push((ctx) => {
    if (!ref || !ref.on || !app.eng || ref.hidden) return;
    const v = app.view, k = app.eng.ppc * v.s, img = variant(ref.tint);
    const w = ref.wCm * k, h = w * ref.img.height / ref.img.width;
    const x = v.ox + ref.cx * k - w / 2, y = v.oy + ref.cy * k - h / 2;
    ctx.save(); ctx.globalAlpha = ref.alpha; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, x, y, w, h); ctx.restore();
  });
  function variant(t) {
    ref.variants ||= {};
    if (t === 'orig') return ref.img;
    if (ref.variants[t]) return ref.variants[t];
    const c = document.createElement('canvas'); c.width = ref.img.width; c.height = ref.img.height;
    const g = c.getContext('2d'); g.drawImage(ref.img, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = t === 'light' ? '#f4f1ea' : '#4fb0ff'; g.fillRect(0, 0, c.width, c.height);
    return (ref.variants[t] = c);
  }
  const persist = () => { view.invalidate?.(); save('bbref', 1, ref ? { id: ref.id, on: ref.on, alpha: ref.alpha, tint: ref.tint, wCm: ref.wCm, cx: ref.cx, cy: ref.cy, min: !!ref.min } : null); }; // [nakyma] the wall layer is drawn again

  // ---- placement ----
  function viewCenter() {
    const v = app.view, ppc = app.eng.ppc;
    return [(view.cssW / 2 - v.ox) / v.s / ppc, (view.cssH / 2 - v.oy) / v.s / ppc];
  }
  function wallCm() { return [app.eng.W / app.eng.ppc, app.eng.H / app.eng.ppc]; }
  function clampRef() {
    if (!ref || !app.eng) return;
    const [W, H] = wallCm();
    ref.wCm = Math.max(10, Math.min(W * 1.2, ref.wCm));
    ref.cx = Math.max(0, Math.min(W, ref.cx)); ref.cy = Math.max(0, Math.min(H, ref.cy));
  }

  // ---- use a sketch ----
  async function use(work, opts = {}) {
    const full = work.ink ? work : await gallery.get(work.id).catch(() => null);
    if (!full || !full.ink) { app.toast('Luonnosta ei löytynyt'); return false; }
    const img = await blobToImage(full.ink);
    ref = { id: full.id, title: full.title, thumb: full.thumb, img, on: true, alpha: 0.35, tint: 'blue', min: false, ...opts };
    if (app.eng && (opts.cx == null || opts.wCm == null)) {
      const [cx, cy] = viewCenter(), [W] = wallCm(), visW = view.cssW / app.view.s / app.eng.ppc;
      ref.cx = cx; ref.cy = cy; ref.wCm = Math.round(Math.min(W, visW) * 0.6);
    }
    clampRef(); persist(); showPanel();
    return true;
  }
  function useAndGo(work) {
    const gal = document.getElementById('gallery');
    if (gal && !gal.hidden) { gal.hidden = true; if (app.overlay === 'gallery') app.overlay = null; }
    if (app.menu) app.menu.closeMenu();
    return use(work).then((ok) => { if (ok) app.toast(`Luonnos seinällä: ${work.title}`); return ok; });
  }
  function remove() { ref = null; persist(); if (panel) panel.hidden = true; syncTop(); }

  // ---- stage card ----
  function buildPanel() {
    panel = el('div', 'bbref'); panel.id = 'bbRef'; panel.hidden = true;
    const head = el('div', 'bbref-head');
    ui.thumb = el('img'); ui.thumb.alt = '';
    const tt = el('div'); tt.append(el('small', null, 'Luonnos seinällä'), ui.title = el('b'));
    ui.min = el('button', 'bbref-x', '–'); ui.min.title = 'Pienennä'; ui.min.type = 'button';
    ui.min.onclick = () => { ref.min = !ref.min; persist(); syncPanel(); };
    head.append(ui.thumb, tt, ui.min);
    const body = el('div', 'bbref-body');
    const sw = el('label', 'bbref-switch'); ui.on = el('input'); ui.on.type = 'checkbox'; ui.on.id = 'bbRefOn';
    sw.append(ui.on, el('i'), el('span', null, 'Näytä referenssi'));
    ui.on.onchange = () => { ref.on = ui.on.checked; persist(); syncPanel(); };
    const range = (label, id, min, max, step, get, set, fmt) => {
      const f = el('label', 'bbref-range'); const top = el('div'); const out = el('output');
      top.append(el('span', null, label), out);
      const r = el('input'); r.type = 'range'; r.id = id; r.min = min; r.max = max; r.step = step;
      r.oninput = () => { set(+r.value); out.textContent = fmt(+r.value); persist(); };
      f.append(top, r); f.sync = () => { r.value = get(); out.textContent = fmt(get()); }; return f;
    };
    ui.alpha = range('Läpinäkyvyys', 'bbRefAlpha', 5, 90, 1, () => Math.round(ref.alpha * 100), (v) => { ref.alpha = v / 100; }, (v) => `${v} %`);
    ui.size = range('Koko', 'bbRefSize', 10, 400, 1, () => Math.round(ref.wCm), (v) => { ref.wCm = v; clampRef(); }, (v) => `${v} cm`);
    ui.tint = el('div', 'seg bbref-tint');
    TINTS.forEach((t) => { const b = el('button', null, t.name); b.type = 'button'; b.dataset.t = t.id; b.onclick = () => { ref.tint = t.id; persist(); syncPanel(); }; ui.tint.append(b); });
    const row = el('div', 'bbref-row');
    const center = el('button', 'btn small ghost', 'Keskitä näkymään'); center.type = 'button';
    center.onclick = () => { const [cx, cy] = viewCenter(); ref.cx = cx; ref.cy = cy; clampRef(); persist(); };
    const pick = el('button', 'btn small ghost', 'Vaihda'); pick.type = 'button'; pick.onclick = () => openPicker();
    const off = el('button', 'btn small ghost', 'Poista'); off.type = 'button'; off.onclick = () => remove();
    row.append(center, pick, off);
    body.append(sw, ui.alpha, ui.size, ui.tint, row);
    panel.append(head, body);
    const stage = document.getElementById('stage') || document.body;
    stage.append(panel);
    // keep painting keys away from the card's controls
    panel.addEventListener('keydown', (e) => { if (e.code !== 'Escape') e.stopPropagation(); });
  }
  function showPanel() { if (!panel) buildPanel(); panel.hidden = false; syncPanel(); syncTop(); }
  function syncPanel() {
    if (!panel || !ref) return;
    const [W] = app.eng ? wallCm() : [400];
    ui.size.querySelector('input').max = Math.round(W * 1.2);
    ui.title.textContent = ref.title; ui.thumb.src = ref.thumb || '';
    ui.on.checked = ref.on; ui.alpha.sync(); ui.size.sync();
    ui.tint.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === ref.tint)));
    panel.classList.toggle('min', !!ref.min); panel.classList.toggle('off', !ref.on);
    ui.min.textContent = ref.min ? '+' : '–'; ui.min.title = ref.min ? 'Näytä säätimet' : 'Pienennä';
  }

  // ---- top bar button + picker ----
  let topBtn = null;
  function addTopButton() {
    const jury = document.getElementById('juryBtn');
    if (!jury) return;
    topBtn = el('button', 'btn ghost', 'Luonnos'); topBtn.id = 'bbRefBtn'; topBtn.type = 'button';
    topBtn.title = 'Näytä luonnos seinällä haaleana referenssinä';
    topBtn.onclick = () => (ref ? (panel.hidden = !panel.hidden, syncTop()) : openPicker());
    jury.before(topBtn);
  }
  function syncTop() { if (topBtn) topBtn.classList.toggle('on', !!ref && panel && !panel.hidden); }

  let dlg = null;
  async function openPicker() {
    if (!dlg) { dlg = el('dialog', 'dlg wide bb-dlg'); dlg.id = 'dlgBbPick'; document.body.append(dlg); }
    let list = [];
    try { list = (await gallery.list()).filter((w) => w.kind === 'luonnos'); } catch { /* none */ }
    const h = el('h2', null, 'Valitse luonnos seinälle');
    const grid = el('div', 'bb-pick');
    if (!list.length) grid.append(el('div', 'gempty', 'Ei vielä luonnoksia. Piirrä ensin luonnoskirjassa ja tallenna aukeama.'));
    for (const w of list) {
      const b = el('button', 'gcard'); b.type = 'button';
      const img = el('img'); img.alt = ''; img.src = w.thumb || '';
      b.append(img, el('b', null, w.title || 'Luonnos'), el('small', null, `${w.taskName || 'Luonnos'} · ${fmtDate(w.created)}`));
      b.onclick = async () => { dlg.close(); await use(w); app.toast(`Luonnos seinällä: ${w.title}`); };
      grid.append(b);
    }
    const row = el('div', 'row end');
    const toBook = el('button', 'btn ghost', 'Avaa luonnoskirja'); toBook.type = 'button'; toBook.onclick = () => { dlg.close(); book.open(); };
    const cancel = el('button', 'btn ghost', 'Sulje'); cancel.type = 'button'; cancel.onclick = () => dlg.close();
    row.append(toBook, cancel);
    dlg.replaceChildren(h, grid, row);
    dlg.showModal();
  }

  // ---- gallery: filter tabs + sketch viewer ----
  function addGalleryFilter() {
    const gal = document.getElementById('gallery'), sort = document.getElementById('gSort');
    if (!gal || !sort) return;
    const seg = el('div', 'seg bb-gfilter'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Näytä');
    [['', 'Kaikki'], ['teos', 'Teokset'], ['luonnos', 'Luonnokset']].forEach(([k, n]) => {
      const b = el('button', null, n); b.type = 'button'; b.dataset.kind = k;
      b.onclick = () => { gal.dataset.kind = k; sync(); app.menu?.renderGallery?.(); };
      seg.append(b);
    });
    const sync = () => seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((gal.dataset.kind || '') === b.dataset.kind)));
    sync(); sort.before(seg);
  }
  let vdlg = null;
  async function openViewer(id) {
    const w = await gallery.get(id).catch(() => null);
    if (!w) return app.toast('Luonnosta ei löytynyt');
    if (!vdlg) { vdlg = el('dialog', 'dlg work bb-dlg'); vdlg.id = 'dlgBbView'; document.body.append(vdlg); vdlg.addEventListener('close', () => { if (vdlg.url) URL.revokeObjectURL(vdlg.url); vdlg.url = null; }); }
    if (vdlg.url) URL.revokeObjectURL(vdlg.url);
    vdlg.url = w.png ? URL.createObjectURL(w.png) : null;
    const head = el('div', 'wkhead'); const h = el('h2', null, w.title || 'Luonnos');
    head.append(h, el('span', 'muted', `${w.taskName || 'Luonnos'} · ${fmtDate(w.created)}${w.score != null ? ` · arvio ${w.score}/100 ${'★'.repeat(w.stars || 0)}${'☆'.repeat(3 - (w.stars || 0))}` : ''}`));
    const imgBox = el('div', 'wkimg bb-paperimg'); const img = el('img'); img.alt = w.title || ''; img.src = vdlg.url || w.thumb || ''; imgBox.append(img);
    const row = el('div', 'row end');
    const mk = (t, cls, fn) => { const b = el('button', cls, t); b.type = 'button'; b.onclick = fn; return b; };
    row.append(
      mk('Poista', 'btn ghost', async () => {
        vdlg.close();
        if (!(await actions.confirm('Poista luonnos?', `"${w.title}" poistetaan blackbookista pysyvästi.`, 'Poista'))) return openViewer(id);
        await gallery.remove(id).catch(() => {});
        if (ref && ref.id === id) remove();
        app.menu?.openGallery?.();
      }),
      mk('Lataa PNG', 'btn ghost', () => { if (w.png) actions.saveBlob(w.png, `luonnos-${(w.title || 'luonnos').replace(/[^\w-]+/g, '-').slice(0, 40)}.png`); }),
      mk('Jatka luonnoskirjassa', 'btn ghost', () => { vdlg.close(); const gal = document.getElementById('gallery'); gal.hidden = true; app.overlay = null; book.loadSketch(w); }),
      mk('Vie seinälle', 'btn accent', () => { vdlg.close(); useAndGo(w); }),
      mk('Sulje', 'btn ghost', () => vdlg.close()),
    );
    row.lastElementChild.previousElementSibling.id = 'bbViewWall';
    vdlg.replaceChildren(head, imgBox, row);
    vdlg.showModal();
  }

  // restore the last reference after a reload
  async function restore() {
    if (!saved || !saved.id || !gallery.available) return;
    try { const w = await gallery.get(saved.id); if (w && w.kind === 'luonnos') await use(w, saved); } catch { /* gone */ }
  }

  addTopButton(); addGalleryFilter();
  app.on((what) => { if (what === 'zoom' && ref && app.eng) clampRef(); });
  return { use, useAndGo, remove, openPicker, openViewer, restore, get ref() { return ref && { id: ref.id, on: ref.on, alpha: ref.alpha, tint: ref.tint, wCm: ref.wCm, cx: ref.cx, cy: ref.cy }; } };
}
