import { STOCKS, MARKERS, WIDTHS, PX_PER_CM, drawStock, drawMarker, renderSticker, saveLibrary } from '../tools/stickers.js';
import { $, h } from './panels.js';

// Sticker table: pick a blank sticker, tag it with a paint marker, then slap
// copies on the wall with the sticker tool (X).
export function createStickerEditor(app, actions) {
  const dlg = $('#dlgSticker'), cv = $('#stCanvas'), ctx = cv.getContext('2d');
  let s = null, drawing = null, scale = 1;

  function open() {
    s = { stock: STOCKS[1], strokes: [], marker: MARKERS[0], width: WIDTHS[1] };
    $('#stStock').replaceChildren(...STOCKS.map((st) => h('button', { 'data-v': st.id, text: st.name, onclick: () => { s.stock = st; s.strokes = []; sync(); } })));
    $('#stMarker').replaceChildren(...MARKERS.map((m) => { const b = h('button', { class: 'sw', 'data-v': m.id, title: m.name, 'aria-label': m.name, onclick: () => { s.marker = m; sync(); } }); b.style.background = m.hex; return b; }));
    $('#stWidth').replaceChildren(...WIDTHS.map((wd) => h('button', { 'data-v': String(wd.cm), text: wd.name, onclick: () => { s.width = wd; sync(); } })));
    dlg.showModal(); sync();
  }
  function sync() {
    document.querySelectorAll('#stStock button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === s.stock.id));
    document.querySelectorAll('#stMarker button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === s.marker.id));
    document.querySelectorAll('#stWidth button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(s.width.cm)));
    const box = cv.parentElement.getBoundingClientRect();
    scale = Math.min((box.width - 30) / (s.stock.w * PX_PER_CM), 1.6, (window.innerHeight * 0.55) / (s.stock.h * PX_PER_CM));
    cv.width = Math.round(s.stock.w * PX_PER_CM); cv.height = Math.round(s.stock.h * PX_PER_CM);
    cv.style.width = cv.width * scale + 'px'; cv.style.height = cv.height * scale + 'px';
    render();
  }
  function render() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    drawStock(ctx, s.stock, cv.width, cv.height);
    ctx.save(); for (const st of s.strokes) drawMarker(ctx, st, PX_PER_CM); ctx.restore();
  }
  const cm = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * s.stock.w, (e.clientY - r.top) / r.height * s.stock.h]; };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drawing = { pts: [cm(e)], hex: s.marker.hex, w: s.width.cm * (e.pointerType === 'pen' ? 0.5 + e.pressure : 1) }; s.strokes.push(drawing); render(); });
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ce of list.length ? list : [e]) { const p = cm(ce), q = drawing.pts[drawing.pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.04) drawing.pts.push(p); }
    render();
  });
  const up = () => { drawing = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('#stUndo').onclick = () => { s.strokes.pop(); render(); };
  $('#stClear').onclick = () => { s.strokes = []; render(); };
  $('#stCancel').onclick = () => dlg.close();
  $('#stSave').onclick = () => {
    if (!s.strokes.length) { app.toast('Tagaa tarra ensin tussilla'); return; }
    const st = { id: 't' + Date.now().toString(36), stock: s.stock.id, strokes: s.strokes.map((x) => ({ ...x, pts: x.pts.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]) })), wCm: s.stock.w, hCm: s.stock.h };
    st.canvas = renderSticker(s.stock, st.strokes);
    app.stickerLib.unshift(st); app.stickerLib = app.stickerLib.slice(0, 16);
    if (!saveLibrary(app.stickerLib)) app.toast('Tarran tallennus selaimeen epäonnistui');
    app.curSticker = st; dlg.close();
    actions.setTool('sticker'); app.emit('stickers');
    app.toast('Tarra valmis: klikkaa seinää lyödäksesi sen kiinni', 2600);
  };
  dlg.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); s.strokes.pop(); render(); } });
  return { open };
}
