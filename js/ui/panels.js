import { CAPS, CAP_BY_ID } from '../data/caps.js';
import { PALETTE, COLOR_BY_ID } from '../data/palette.js';
import { PAINTS } from '../data/paints.js';
import { WET, WET_BY_ID, isWet } from '../data/wettools.js';
import { SURFACES } from '../surfaces/index.js';
import { QUALITY, FPS_CAPS } from '../shared/settings.js';
import { TUNING } from '../paint/engine.js';
import { layerCanvas } from '../tools/masks.js';

const $ = (s) => document.querySelector(s);
const h = (tag, attrs = {}, kids = []) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null) e.setAttribute(k, v);
  }
  for (const c of [].concat(kids)) if (c) e.append(c);
  return e;
};
export { $, h };

const LINE_TAG = { matte: 'M', gloss: 'K', chrome: 'KR', neon: 'N', candy: 'C' };
LINE_TAG.halpis = 'H'; // the career's cheap cans (talous)
const TOOL_HINT = {
  spray: 'Spray: vasen painike suihkuttaa · rulla etäisyys · W/S kesken vedon · A+hiiri kallistus · Shift+klikkaus suora veto',
  tape: 'Teippi: vedä teippi seinään · Shift lukitsee 15° · jatka vetämällä teipin päästä · P irrottaa',
  card: 'Pahvi: vedä nurkasta nurkkaan (snap) tai klikkaa 70 × 50 · nurkka- ja reunakahvat venyttävät · raahaa siirtää · Shift+rulla kääntää · Alt = ei snappia · Shift+C revitty reuna',
  stencil: 'Sapluuna: klikkaa paikalleen · Shift+rulla kääntää · Ctrl+Alt+rulla koko · [ ] kerros · P irrottaa',
  roller: 'Tela: vedä rullaten · yksi veto peittää · D kastaa maaliin · rulla tai Q/E vaihtaa leveyttä · väri paletista',
  brush: 'Sivellin: outlinet ja tekstit · D kastaa maaliin · rulla tai Q/E vaihtaa kokoa · piirtopöydän paine = leveys',
  paste: 'Wheat paste: klikkaa seinää liisteröidäksesi kuvan · Shift+rulla kääntää · uusi kuva paneelista',
  sticker: 'Tarra: klikkaa seinää lyödäksesi tarran kiinni · Shift+rulla kääntää · P irrottaa kursorin alta · uusi tarra paneelista',
  pick: 'Pipetti: klikkaa maalia seinällä, niin väri vaihtuu valittuun purkkiin',
  hand: 'Käsi: vedä siirtääksesi näkymää',
};

export function buildUI(app, view, actions) {
  // walls
  const ws = $('#wallSel');
  const groups = [...new Set(SURFACES.map((s) => s.group || 'Muut'))];
  ws.replaceChildren(...groups.map((g) => h('optgroup', { label: g }, SURFACES.filter((s) => (s.group || 'Muut') === g).map((s) => h('option', { value: s.id, text: s.name })))));
  ws.value = app.settings.wall;
  ws.onchange = () => { if (actions.missionBusy()) ws.value = app.settings.wall; else actions.changeWall(ws.value); };
  $('#newWall').onclick = () => { if (!actions.missionBusy()) actions.changeWall(app.settings.wall, true); };
  $('#undo').onclick = () => app.undo();
  $('#redo').onclick = () => app.redo();
  $('#zoomBtn').onclick = () => view.fit();
  $('#zoomIn').onclick = () => view.zoomTo(app.view.s * 1.25);
  $('#zoomOut').onclick = () => view.zoomTo(app.view.s / 1.25);
  $('#savePng').onclick = () => actions.savePng();
  $('#saveWork').onclick = () => actions.saveWork();
  $('#menuBtn').onclick = () => actions.showMenu();
  $('#settingsBtn').onclick = () => openSettings(app, view, actions);
  $('#helpBtn').onclick = () => openHelp();
  document.querySelectorAll('#tools [data-tool]').forEach((b) => (b.onclick = () => actions.setTool(b.dataset.tool)));
  document.querySelectorAll('.tabs [data-tab]').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  document.querySelectorAll('#lineSeg [data-line]').forEach((b) => (b.onclick = () => app.setLine(b.dataset.line)));
  $('#newStencil').onclick = () => actions.openEditor(null);
  $('#newSticker').onclick = () => actions.openSticker();
  $('#newPaste').onclick = () => actions.openPaste();
  $('#peelAll').onclick = () => app.peelAll();
  $('#mini canvas').onclick = (e) => {
    const r = e.target.getBoundingClientRect(), v = app.view, { W, H } = app.eng;
    const px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H;
    v.ox = view.cssW / 2 - px * v.s; v.oy = view.cssH / 2 - py * v.s; view.clampPan(); app.emit('zoom');
  };
  buildPalette(app);
  let toastT = 0;
  app.on((w) => {
    if (w === 'belt' || w === 'settings') { renderBelt(app); renderCaps(app); renderCanInfo(app); markPalette(app); }
    if (w === 'tool') { renderTool(app); renderCaps(app); renderCanInfo(app); markPalette(app); }
    if (w === 'zoom') $('#zoomBtn').textContent = `${Math.round(app.view.s * 100)} %`;
    if (w === 'masks') renderMasks(app);
    if (w === 'settings') renderSnap(app);
    if (w === 'stencils') renderStencils(app, actions);
    if (w === 'stickers' || w === 'tool') renderStickers(app, actions);
    if (w === 'history' || w === 'masks') renderHistory(app);
    if (w && w.toast) {
      const t = $('#toast'); t.textContent = w.toast; t.classList.add('on');
      clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), w.ms || 2200);
    }
    if (w && typeof w === 'object' && 'loading' in w) $('#loading').hidden = !w.loading;
    if (w && typeof w === 'object' && w.wall && app.wall) { $('#wallSel').value = app.settings.wall; $('#wallLabel').textContent = app.wall.label || ''; $('#wallLabel').title = `Siemen ${app.wall.seed}`; }
  });
  renderBelt(app); renderCaps(app); renderCanInfo(app); markPalette(app); renderTool(app); renderStencils(app, actions); renderMasks(app); renderSnap(app); renderStickers(app, actions);
}

export function renderTool(app) {
  document.querySelectorAll('#tools [data-tool]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === app.tool));
  $('#toolhint').textContent = TOOL_HINT[app.tool] || '';
}
let thumbT = 0;
function renderHistory(app) {
  const hs = app.history;
  $('#undo').disabled = !hs || !hs.canUndo; $('#redo').disabled = !hs || !hs.canRedo;
  $('#histInfo').textContent = hs ? `${hs.undoStack.length} askelta` : '';
  if (!hs) return;
  // the step below the newest is finished: its picture is the wall as it is now
  const top = hs.undoStack[hs.undoStack.length - 1];
  const prev = hs.undoStack[hs.undoStack.length - 2];
  // thumbnails are encoded asynchronously so starting a stroke never waits for a JPEG
  const visible = () => !$('#panel [data-pane=hist]').hidden;
  if (prev && !prev.thumb && !prev.thumbing && !hs.redoStack.length) { prev.thumbing = true; app.thumbLater((u) => { prev.thumb = u; if (visible()) renderHistory(app); }); } // wall right before the new step
  if (!app.emptyThumb && !app.emptyThumbing && hs.undoStack.length === 1 && !hs.redoStack.length) { app.emptyThumbing = true; app.thumbLater((u) => { app.emptyThumb = u; }); }
  clearTimeout(thumbT);
  if (top && !top.thumb) thumbT = setTimeout(() => { if (!top.thumb && !top.thumbing) { top.thumbing = true; app.thumbLater((u) => { top.thumb = u; if (visible()) renderHistory(app); }); } }, 900);
  if ($('#panel [data-pane=hist]').hidden) return;
  const n = hs.undoStack.length;
  const row = (e, k, future) => {
    const src = e ? e.thumb : app.emptyThumb;
    const img = src ? h('img', { src, alt: '' }) : h('span', { class: 'ph' });
    const label = e ? e.label : 'Tyhjä seinä';
    return h('button', { class: 'hitem' + (future ? ' future' : ''), 'aria-current': !future && k === n,
      onclick: () => app.jumpHistory(k) }, [img, h('span', {}, [document.createTextNode(label), h('small', { text: k === 0 ? 'alku' : `vaihe ${k}` })])]);
  };
  const items = [];
  const redo = hs.redoStack;
  for (let j = 0; j < redo.length; j++) items.push(row(redo[j], n + redo.length - j, true));
  for (let k = n; k >= 1; k--) items.push(row(hs.undoStack[k - 1], k, false));
  items.push(row(null, 0, false));
  $('#histList').replaceChildren(...items);
}

function showTab(id) {
  document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === id));
  document.querySelectorAll('#panel [data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== id));
  if (id === 'hist' && window.__app) renderHistory(window.__app);
}
export { showTab };

function canEl(app, can, k, small = false) {
  const col = COLOR_BY_ID[can.colorId];
  if (isWet(can.capId)) {
    const t = WET_BY_ID[can.capId];
    const b = h('button', { class: 'can wetslot', 'aria-pressed': k === app.sel, title: `${col.name} · ${t.name} · emulsio`, onclick: () => app.selectCan(k) }, [
      h('span', { class: 'wico', text: t.tool === 'roller' ? 'TELA' : 'SIV' }),
      h('span', { class: 'body' }, [h('span', { class: 'band' }), h('span', { class: 'lvl' }, h('i'))]),
      small ? null : h('kbd', { text: String((k + 1) % 10) }),
    ]);
    b.querySelector('.band').style.background = col.hex;
    b.querySelector('.lvl i').style.height = `${Math.round((can.wload ?? 1) * 100)}%`;
    return b;
  }
  const line = app.paintOf(can).id;
  const b = h('button', { class: 'can' + (can.frac < 0.1 && app.settings.realism !== 'rento' ? ' low' : ''), 'aria-pressed': k === app.sel, title: `${col.name} (${col.code}) · ${PAINTS[line].name} · ${CAP_BY_ID[can.capId].name} · ${Math.round(can.frac * 100)} %`, onclick: () => app.selectCan(k) }, [
    h('span', { class: 'nozzle' }), h('span', { class: 'top' }),
    h('span', { class: 'body' }, [h('span', { class: 'band' }), h('span', { class: 'lvl' }, h('i'))]),
    h('span', { class: 'tag', text: LINE_TAG[line] }),
    small ? null : h('kbd', { text: String((k + 1) % 10) }),
  ]);
  b.querySelector('.band').style.background = col.hex;
  if (line === 'chrome') b.querySelector('.band').style.backgroundImage = 'linear-gradient(180deg,#fff9,#fff0 45%,#0005 55%,#fff4)';
  if (line === 'neon') b.querySelector('.band').style.boxShadow = `0 0 10px ${col.hex}`;
  b.querySelector('.lvl i').style.height = `${Math.round((app.settings.realism === 'rento' ? 1 : can.frac) * 100)}%`;
  b.querySelector('.top').style.background = col.hex;
  b.querySelector('.top').style.filter = 'brightness(0.8)';
  return b;
}
function renderBelt(app) {
  $('#cans').replaceChildren(...app.cans.map((c, k) => canEl(app, c, k)));
}
export function setShaking(on) { const b = document.querySelector('.can[aria-pressed=true]'); if (b) b.classList.toggle('shake', on); }
export function refreshLevels(app) {
  document.querySelectorAll('#cans .can').forEach((b, k) => {
    const c = app.cans[k];
    if (isWet(c.capId)) { b.querySelector('.lvl i').style.height = Math.round((c.wload ?? 1) * 100) + '%'; return; }
    const pct = app.settings.realism === 'rento' ? 100 : Math.round(c.frac * 100);
    b.querySelector('.lvl i').style.height = pct + '%';
    b.classList.toggle('low', pct < 10 && app.settings.realism !== 'rento');
  });
  if (app.wetTool) {
    const r = app.wetRef(), m = document.querySelector('#canInfo .meter i'), st = document.querySelector('#canInfo .state');
    if (m) m.style.width = Math.round(r.load * 100) + '%';
    if (st) st.textContent = r.load < 0.02 ? 'Kuiva – kasta maaliin (D)' : r.load < 0.3 ? 'Maali vähissä – jälki kuivuu ja raitaantuu (D)' : `Maalia välineessä ${Math.round(r.load * 100)} %`;
    return;
  }
  const m = document.querySelector('#canInfo .meter i'); if (m) m.style.width = (app.settings.realism === 'rento' ? 100 : Math.round(app.can.frac * 100)) + '%';
  const st = document.querySelector('#canInfo .state'); if (st) st.textContent = canState(app);
}
function canState(app) {
  const c = app.can, r = app.settings.realism;
  const parts = [];
  parts.push(r === 'rento' ? 'Maali ei lopu' : `${Math.round(c.fill)} ml jäljellä`);
  parts.push(c.shake > 0.7 ? 'ravistettu' : c.shake > 0.35 ? 'ravistettu osittain' : 'ravista (R)');
  if (c.clogged) parts.push('suutin tukossa (U)');
  if (r === 'hardcore') parts.push(`varapurkkeja ${c.spares}`);
  return parts.join(' · ');
}
function renderCaps(app) {
  const lbl = document.getElementById('capLbl'); if (lbl) lbl.textContent = app.wetTool ? 'Koko' : 'Cap';
  if (app.wetTool) {
    const cur = app.wetRef().id;
    $('#caps').replaceChildren(...WET.filter((t) => t.tool === app.tool).map((t) => {
      const b = h('button', { class: 'cap', 'aria-pressed': t.id === cur, title: `${t.name} · ${t.use}`, onclick: () => app.setWetSize(t.id) }, [h('i'), h('span', { text: t.name })]);
      const w = Math.min(18, 3 + t.w * (t.tool === 'roller' ? 0.6 : 2.6));
      b.querySelector('i').style.width = w + 'px'; b.querySelector('i').style.height = (t.tool === 'roller' ? 5 : Math.max(2, w / 3)) + 'px';
      return b;
    }));
    return;
  }
  $('#caps').replaceChildren(...CAPS.map((c) => {
    const w = Math.min(18, 3 + c.maxW * 1.3);
    const b = h('button', { class: 'cap', 'aria-pressed': c.id === app.can.capId, title: `${c.name} · ${c.minW}–${c.maxW} cm · ${c.use}`, onclick: () => app.setCap(c.id) }, [
      h('i'), h('span', { text: c.dial ? `${c.name} ${app.settings.capDial ?? 3}` : c.name }),
    ]);
    b.querySelector('i').style.height = (c.shape === 'flat' ? 2 : Math.max(2, w / 3)) + 'px';
    b.querySelector('i').style.width = w + 'px';
    return b;
  }));
  const sel = document.querySelector('#caps [aria-pressed=true]'); if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function renderCanInfo(app) {
  if (app.wetTool) {
    const r = app.wetRef(), col = COLOR_BY_ID[r.colorId], t = WET_BY_ID[r.id];
    const sw = h('div', { class: 'sw' }); sw.style.background = col.hex;
    $('#canInfo').replaceChildren(sw,
      h('b', { text: `${col.name} · emulsio` }),
      h('span', { text: 'Vesiohenteinen seinämaali: peittää yhdellä vedolla, matta, kuivuu hitaasti' }),
      h('span', { text: `${t.name}: ${t.use}` }),
      h('div', { class: 'meter', style: 'grid-column: span 2' }, h('i')),
      h('span', { class: 'state', style: 'grid-column: span 2' }));
    document.querySelectorAll('#lineSeg [data-line]').forEach((b) => { b.disabled = true; b.setAttribute('aria-pressed', false); });
    refreshLevels(app);
    return;
  }
  const c = app.can, col = app.colorOf(c), p = app.paintOf(c), cap = app.cap;
  const sw = h('div', { class: 'sw' }); sw.style.background = col.hex;
  $('#canInfo').replaceChildren(sw,
    h('b', { text: `${col.name} · ${col.code}` }),
    h('span', { text: `${p.name} – ${p.note}` }),
    h('span', { text: `${cap.name}: ${cap.minW}–${cap.maxW} cm, ${cap.use}` }),
    h('div', { class: 'meter', style: 'grid-column: span 2' }, h('i')),
    h('span', { class: 'state', style: 'grid-column: span 2' }));
  const std = col.type === 'std';
  document.querySelectorAll('#lineSeg [data-line]').forEach((b) => { b.disabled = !std; b.setAttribute('aria-pressed', std && b.dataset.line === c.line); });
  refreshLevels(app);
}
function buildPalette(app) {
  const fams = [];
  for (const c of PALETTE) { let f = fams.find((x) => x.name === c.family); if (!f) fams.push(f = { name: c.family, list: [] }); f.list.push(c); }
  const rows = [];
  const specials = { name: 'Erikois', list: [] };
  for (const f of fams) {
    if (['Neon', 'Metalli', 'Candy'].includes(f.name)) { specials.list.push(...f.list); continue; }
    rows.push(f);
  }
  rows.push(specials);
  $('#palette').replaceChildren(...rows.map((f) => h('div', { class: 'fam' + (f.list.length > 4 ? ' wide' : '') }, [
    h('span', { text: f.name }),
    ...f.list.map((c) => {
      const b = h('button', { class: 'sw ' + c.type, title: `${c.name} · ${c.code}`, 'aria-label': c.name, 'data-id': c.id, onclick: () => app.setColor(c.id) });
      b.style.background = c.hex; b.style.color = c.hex;
      return b;
    }),
  ])));
}
function markPalette(app) {
  const id = app.wetTool ? app.wetRef().colorId : app.can.colorId;
  document.querySelectorAll('#palette .sw').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
}

function renderStencils(app, actions) {
  const list = [...app.stencils.values()];
  $('#stencilList').replaceChildren(...list.map((s) => {
    const cv = h('canvas'); cv.width = 120; cv.height = 80;
    const ctx = cv.getContext('2d');
    const k = Math.min(110 / s.layers[0].w, 70 / s.layers[0].h);
    s.layers.forEach((L, i) => { ctx.globalAlpha = i ? 0.45 : 1; ctx.drawImage(layerCanvas(L), (120 - L.w * k) / 2, (80 - L.h * k) / 2, L.w * k, L.h * k); });
    ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = '#cdc6b6'; ctx.fillRect(0, 0, 120, 80);
    const card = h('div', { class: 'scard', role: 'button', tabindex: 0, 'aria-pressed': s.id === app.curStencil, onclick: () => { app.curStencil = s.id; actions.setTool('stencil'); renderStencils(app, actions); } }, [
      cv, h('b', { text: `${s.name}${s.layers.length > 1 ? ` · ${s.layers.length} kerrosta` : ''}` }),
      h('div', { class: 'acts' }, [
        h('button', { text: s.preset ? 'Kopioi' : 'Muokkaa', onclick: (e) => { e.stopPropagation(); actions.openEditor(s.id); } }),
        s.preset ? null : h('button', { text: 'Poista', onclick: (e) => { e.stopPropagation(); actions.confirm('Poista sapluuna?', `Sapluuna "${s.name}" poistetaan kirjastosta.`, 'Poista').then((ok) => ok && app.deleteStencil(s.id)); } }),
      ]),
    ]);
    return card;
  }));
}
function renderStickers(app, actions) {
  $('#stickerList').replaceChildren(...app.stickerLib.map((st) => {
    const c = document.createElement('canvas'); c.width = 120; c.height = Math.round(120 * st.hCm / st.wCm);
    c.getContext('2d').drawImage(st.canvas, 0, 0, c.width, c.height);
    return h('button', { 'aria-pressed': app.curSticker === st, title: 'Valitse tarra', onclick: () => { app.curSticker = st; actions.setTool('sticker'); renderStickers(app, actions); } }, c);
  }));
}
const MNAME = { tape: 'Teippi', card: 'Pahvi', stencil: 'Sapluuna' };
function renderSnap(app) {
  const S = app.settings.snap;
  document.querySelectorAll('#snapBtns [data-snap]').forEach((b) => {
    const k = b.dataset.snap;
    b.setAttribute('aria-pressed', !!S[k]);
    b.disabled = k !== 'on' && !S.on;
    b.onclick = () => app.setSetting('snap', { ...app.settings.snap, [k]: !app.settings.snap[k] });
  });
}
function renderMasks(app) {
  const items = app.masks.map((m, k) => {
    const st = m.type === 'stencil' ? app.stencils.get(m.sid) : null;
    const name = `${MNAME[m.type]} ${k + 1}${st ? ` · ${st.name}${st.layers.length > 1 ? ` k${m.layer + 1}/${st.layers.length}` : ''}` : ''}`;
    const hid = app.hidden.has(m.id), lock = app.locked.has(m.id);
    return h('div', { class: 'mitem', 'aria-current': m.id === app.selMask }, [
      h('b', { text: name, onclick: () => { app.selMask = m.id; app.emit('masks'); } }),
      h('button', { text: hid ? 'Näytä' : 'Piilota', onclick: () => { hid ? app.hidden.delete(m.id) : app.hidden.add(m.id); app.rebuildMasks(); } }),
      h('button', { text: lock ? 'Avaa' : 'Lukitse', onclick: () => { lock ? app.locked.delete(m.id) : app.locked.add(m.id); app.emit('masks'); } }),
      h('button', { text: 'Irrota', onclick: () => app.peel(m.id) }),
    ]);
  });
  const torn = h('div', { class: 'row' }, [h('button', { class: 'btn ghost', 'aria-pressed': !!app.cardTorn, text: 'Revitty reuna (Shift+C)', title: 'Pahvi: rosoinen, revitty reuna pilviin ja vuoriin', onclick: () => app.toggleCardTorn() })]);
  $('#maskList').replaceChildren(torn, ...(items.length ? items : [h('p', { class: 'muted small', text: 'Seinällä ei ole maskeja.' })]));
}

// ---- dialogs ----
export function confirmDlg(title, text, yes = 'Jatka') {
  const d = $('#dlgConfirm');
  $('#cfTitle').textContent = title; $('#cfText').textContent = text; $('#cfYes').textContent = yes;
  d.returnValue = '';
  d.showModal();
  return new Promise((res) => d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }));
}
export function openSettings(app, view, actions) {
  const d = $('#dlgSettings'), s = app.settings;
  const q = $('#setQuality');
  q.replaceChildren(...Object.entries(QUALITY).map(([k, v]) => h('option', { value: k, text: v.name })));
  q.value = s.quality;
  q.onchange = async () => {
    const ok = !actions.missionBusy() && await actions.confirm('Vaihda resoluutio?', 'Seinä rakennetaan uudelleen ja nykyinen maalaus häviää.', 'Vaihda');
    if (ok) { app.setSetting('quality', q.value); actions.changeWall(app.settings.wall, true, true, app.settings.wallSeed); } else q.value = s.quality;
  };
  const sc = $('#setScale'); sc.value = s.renderScale; $('#setScaleOut').textContent = Math.round(s.renderScale * 100) + ' %';
  sc.oninput = () => { app.setSetting('renderScale', +sc.value); $('#setScaleOut').textContent = Math.round(sc.value * 100) + ' %'; view.resize(); };
  const f = $('#setFps');
  f.replaceChildren(...FPS_CAPS.map((v) => h('option', { value: v, text: v ? `${v} fps` : 'Rajoittamaton (näytön tahti)' })));
  f.value = s.fpsCap; f.onchange = () => app.setSetting('fpsCap', +f.value);
  $('#hzInfo').textContent = `Näyttösi virkistystaajuus on noin ${actions.displayHz()} Hz. Selain ei voi muuttaa sitä; pienempi raja jättää ruutuja väliin. Maalin simulaatio pyörii aina 240 Hz:n askeleella.`;
  const r = $('#setRealism'); r.value = s.realism;
  r.onchange = () => { app.setSetting('realism', r.value); app.cans.forEach((c) => (c.spares = r.value === 'hardcore' ? 1 : Infinity)); app.emit('belt'); };
  const t = $('#setTemp'); t.value = s.tempC; $('#setTempOut').textContent = s.tempC + ' °C';
  t.oninput = () => { app.setSetting('tempC', +t.value); $('#setTempOut').textContent = t.value + ' °C'; };
  const p = $('#setPen'); p.value = s.penMode; p.onchange = () => app.setSetting('penMode', p.value);
  const fs = $('#setFpsShow'); fs.checked = s.showFps; fs.onchange = () => { app.setSetting('showFps', fs.checked); $('#fps').hidden = !fs.checked; };
  d.showModal();
}
const HELP = [
  ['Spray', [['Vasen painike', 'suihkuta'], ['Rulla', 'etäisyys seinästä 2–60 cm'], ['Ctrl + rulla', 'zoomaa (tai trackpadin nipistys)'], ['W / S', 'lähemmäs / kauemmas kesken vedon (flare)'], ['Alt+1 / 2 / 3', 'suosikkietäisyys (Alt+Shift tallentaa)'], ['L', 'lukitse etäisyys'], ['A pohjassa + hiiri', 'purkin kallistus: suunta ja määrä (0–60°), lukittuu kun päästät · suihku leviää nuolen suuntaan, vastapuolen reuna pysyy terävänä'], ['A napautus', 'purkki kohtisuoraan'], ['Piirtopöytä', 'kynän kallistus kallistaa purkkia'], ['Shift + klikkaus', 'suora veto edellisen vedon päästä'], ['Shift + rulla', 'calligraphy-capin kulma'], ['Alt + klikkaus', 'poimi väri seinältä']]],
  ['Purkki', [['1–0', 'valitse purkki repusta'], ['Q / E', 'vaihda cap'], ['R pohjassa', 'ravista purkkia'], ['U', 'puhdista tukkeutunut suutin'], ['N', 'ota uusi purkki samaa väriä'], ['Oikea painike', 'ympyrävalikko: purkit ja työkalut']]],
  ['Tela ja sivellin', [['J', 'tela: pohjamaalaus ja roller-kirjaimet'], ['K', 'sivellin: outlinet ja tekstit'], ['D', 'kasta maaliin (maali loppuu vedon aikana)'], ['Rulla tai Q / E', 'telan leveys / siveltimen koko'], ['Paletti', 'emulsion väri'], ['Piirtopöydän paine', 'siveltimen leveys']]],
  ['Työkalut', [['B', 'spray'], ['J / K', 'tela / sivellin'], ['X', 'tarra (tagaa tarrapöydällä, lyö seinään, P irrottaa)'], ['Y', 'wheat paste: oma teos paperina seinään'], ['T', 'maalarinteippi'], ['C', 'pahvimaski'], ['V', 'sapluuna'], ['I', 'pipetti'], ['H / välilyönti', 'käsi eli näkymän siirto']]],
  ['Maskit', [['Raahaa', 'siirrä'], ['Pinkki kahva', 'käännä'], ['Shift + rulla', 'käännä valittua'], ['Alt + rulla', 'pahvin / sapluunan etäisyys seinästä (reunan pehmeys)'], ['Ctrl + Alt + rulla', 'sapluunan koko'], ['[ ja ]', 'sapluunan kerros'], ['P', 'irrota valittu'], ['Shift + P', 'irrota kaikki'], ['Delete', 'poista valittu'], ['G', 'kohdistus päälle / pois (maskit, seinän saumat, ruudukko, kulmat)'], ['Alt vedon aikana', 'ohita kohdistus'], ['Shift + veto', 'teippi ja kääntö 15° askelin']]],
  ['Näkymä ja tiedosto', [['Ctrl + Z', 'kumoa'], ['Ctrl + Shift + Z / Ctrl + Y', 'tee uudelleen'], ['Ctrl + 0', 'sovita seinä'], ['Ctrl + 1', '100 %'], ['Keskipainike tai välilyönti + veto', 'siirrä näkymää'], ['Tab', 'piilota paneelit'], ['F', 'koko näyttö'], ['Ctrl + S', 'tallenna PNG'], ['F2', 'testaajan säätöpaneeli']]],
];
// opastus feature (js/help/) installs the searchable help here; the old dialog stays as fallback
let helpImpl = null;
export function setHelpImpl(fn) { helpImpl = fn; }
export function openHelp() {
  if (helpImpl) return helpImpl();
  $('#helpBody').replaceChildren(...HELP.map(([t, rows]) => h('div', {}, [h('h3', { text: t }), h('dl', {}, rows.flatMap(([k, v]) => [h('dt', {}, h('kbd', { text: k })), h('dd', { text: v, style: 'margin:0' })]))])));
  $('#dlgHelp').showModal();
}
export function openTuning(app) {
  const defs = [['cover', 'Peittävyys', 5, 80, 1], ['dotR', 'Täplän koko', 0.4, 2.5, 0.05], ['dotAlpha', 'Täplän peitto', 0.05, 0.6, 0.01], ['overspray', 'Overspray', 0, 0.2, 0.005], ['dripThr', 'Valumakynnys', 0.8, 8, 0.1], ['dripSpeed', 'Valumien nopeus', 0.2, 3, 0.1]];
  $('#tuneBody').replaceChildren(...defs.map(([k, name, min, max, step]) => {
    const out = h('output', { text: String(app.tuning[k]) });
    const inp = h('input', { type: 'range', min, max, step, value: app.tuning[k] });
    inp.oninput = () => { app.tuning[k] = +inp.value; out.textContent = inp.value; if (app.eng) app.eng.setContext(app.paintOf(app.can), app.settings.realism); };
    return h('label', {}, [h('span', { text: name }), inp, out]);
  }), h('div', { class: 'row' }, h('button', { class: 'btn ghost small', type: 'button', text: 'Palauta oletukset', onclick: () => { Object.assign(app.tuning, TUNING); openTuning(app); } })));
  if (!$('#dlgTuning').open) $('#dlgTuning').showModal();
}

// ---- radial menu ----
export function openRadial(app, actions, x, y) {
  const r = $('#radial');
  r.style.left = x + 'px'; r.style.top = y + 'px';
  const btns = [];
  app.cans.forEach((c, k) => {
    const a = -Math.PI / 2 + k / app.cans.length * Math.PI * 2;
    const col = COLOR_BY_ID[c.colorId];
    const b = h('button', { 'aria-pressed': k === app.sel, title: col.name, text: String((k + 1) % 10), onclick: () => { app.selectCan(k); closeRadial(); } });
    b.style.left = 130 + Math.cos(a) * 105 + 'px'; b.style.top = 130 + Math.sin(a) * 105 + 'px';
    b.style.background = col.hex; b.style.color = luminant(col.hex) ? '#000' : '#fff';
    btns.push(b);
  });
  const tools = [['spray', 'B'], ['roller', 'J'], ['brush', 'K'], ['tape', 'T'], ['card', 'C'], ['stencil', 'V'], ['sticker', 'X'], ['paste', 'Y'], ['pick', 'I'], ['hand', 'H']];
  tools.forEach(([t, key], k) => {
    const a = -Math.PI / 2 + k / tools.length * Math.PI * 2;
    const b = h('button', { class: 'tool', 'aria-pressed': app.tool === t, text: key, title: t, onclick: () => { actions.setTool(t); closeRadial(); } });
    b.style.left = 130 + Math.cos(a) * 52 + 'px'; b.style.top = 130 + Math.sin(a) * 52 + 'px';
    btns.push(b);
  });
  r.replaceChildren(...btns);
  r.hidden = false;
}
export function closeRadial() { $('#radial').hidden = true; }
function luminant(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 150; }
