import { gallery, newWorkId } from '../data/gallery.js';
import { judgeWall, verdictKey } from './jury-panel.js';
import { fmtScore } from '../judging/jury.js';
import { SURFACE_BY_ID, SURFACES, bakeWall } from '../surfaces/index.js';
import { CAP_BY_ID } from '../data/caps.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { $ } from './panels.js';
import { MENU_EXT, bindMenuExt, menuGroup, menuGroups } from './menu-ext.js';

// Main menu (throw-ups on a hall of fame wall), the blackbook gallery and the
// save-to-gallery dialog.
const fmtDate = (t) => new Date(t).toLocaleString('fi-FI', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmtDur = (s) => { s = Math.round(s); const m = Math.floor(s / 60); return m ? `${m} min ${s % 60} s` : `${s} s`; };
const plain = (v) => String(v ?? '');

function statRows(st, wall) {
  const colors = (st.colors || []).map((id) => COLOR_BY_ID[id]?.name).filter(Boolean);
  const caps = (st.caps || []).map((id) => CAP_BY_ID[id]?.name).filter(Boolean);
  return [
    ['Seinä', SURFACE_BY_ID[wall]?.name || wall],
    ['Suihkutusaika', fmtDur(st.sprayS || 0)],
    ['Maalia', `${Math.round(st.ml || 0)} ml`],
    ['Purkkeja tyhjäksi', String(st.cans || 0)],
    ['Vetoja', String(st.strokes || 0)],
    ['Värejä', colors.length ? `${colors.length}: ${colors.slice(0, 6).join(', ')}${colors.length > 6 ? '…' : ''}` : '–'],
    ['Capit', caps.length ? caps.join(', ') : '–'],
  ];
}
function fillStats(dl, rows) {
  dl.replaceChildren(...rows.flatMap(([k, v]) => { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; return [dt, dd]; }));
}

export function createMenu(app, view, actions) {
  const menu = $('#menu'), gal = $('#gallery'), spots = $('#spots');
  let items = [];

  function show(el) { el.hidden = false; app.overlay = el.id; const f = el.querySelector('button:not(:disabled)'); if (f) f.focus(); }
  function hide(el) { el.hidden = true; if (app.overlay === el.id) app.overlay = null; }

  function showMenu() {
    hide(gal); hide(spots); if (app.learn) app.learn.hide();
    const n = app.history ? app.history.undoStack.length : 0;
    $('#menu [data-go=free] small').textContent = app.ura?.runner?.active ? 'Jatka keikkaa, seinä odottaa' : app.lesson ? 'Vapaa maalaus – lopettaa tehtävän' : n || app.turva?.waiting ? 'Jatka maalausta, seinä odottaa' : 'Vapaa maalaus – oma seinä, oma tagi';
    $('#menuNote').textContent = gallery.available ? '' : 'Galleria ei ole käytettävissä tässä selaimessa.';
    show(menu);
  }
  function go(where) {
    if (app.ura?.runner?.active) { // a career mission is running: back to its wall, no second mode on top
      if (where === 'free') where = 'studio';
      else if (where === 'learn' || where === 'battle' || MENU_EXT.some((m) => m.go === where && where !== 'ura' && menuGroup(m) !== 'more')) { actions.missionBusy(); return; }
    }
    if (where === 'free') return openSpots();
    if (where === 'studio') {
      hide(menu); hide(spots); view.resize();
      if (!localStorage.getItem('sprayer6500:seen')) {
        app.toast('Tervetuloa! Rulla säätää etäisyyttä, R ravistaa, F1 näyttää ohjaukset.', 5000);
        try { localStorage.setItem('sprayer6500:seen', '1'); } catch { /* ignore */ }
      }
      return;
    }
    if (where === 'gallery') return openGallery();
    if (where === 'learn') { hide(menu); return actions.openLearn(); }
    if (where === 'battle') return actions.openBattle();
    if (where === 'settings') return actions.openSettings();
    if (where === 'audio') return actions.openAudio();
    if (where === 'help') return actions.openHelp();
    const ext = MENU_EXT.find((m) => m.go === where);
    if (ext) { if (!ext.keepMenu) hide(menu); return ext.open(); }
  }
  // feature entries (js/ui/menu-ext.js) as extra throw-ups
  bindMenuExt(() => {
    const nav = menu.querySelector('.throws');
    nav.querySelectorAll('[data-ext]').forEach((b) => b.remove());
    const groups = menuGroups(nav); // hero / main / more rows (menu-ext.js)
    MENU_EXT.forEach((m, i) => {
      const b = document.createElement('button'); b.className = `throw t${(i % 4) + 1} ext`; b.dataset.go = m.go; b.dataset.ext = '1';
      const t = document.createElement('span'); t.className = 'tw'; t.textContent = m.title;
      const sm = document.createElement('small'); sm.textContent = m.sub || '';
      b.append(t, sm);
      if (m.badge) { const bd = document.createElement('i'); bd.className = 'mbadge'; bd.textContent = m.badge; b.append(bd); }
      groups[menuGroup(m)].append(b);
    });
    // title length and stagger index for css/polish.css (font fit, spray-in order)
    nav.querySelectorAll('.throw').forEach((b, i) => { b.style.setProperty('--i', i); b.style.setProperty('--n', Math.max(4, b.querySelector('.tw')?.textContent.length || 6)); });
  });
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && !b.disabled) go(b.dataset.go); });

  // ---- spot picker ----
  let spotGen = 0;
  async function openSpots() {
    hide(menu); show(spots);
    $('#spContinue').hidden = !(app.stats && app.stats.strokes);
    const gen = ++spotGen;
    const cards = SURFACES.map((S) => {
      const seed = (Math.random() * 2 ** 31) >>> 0;
      const cv = document.createElement('canvas'); cv.width = 280; cv.height = 140;
      const pv = document.createElement('button'); pv.className = 'pv'; pv.setAttribute('aria-label', `Maalaa: ${S.name}`);
      const goTag = document.createElement('span'); goTag.className = 'go'; goTag.textContent = 'Maalaa';
      pv.append(cv, goTag);
      const b = document.createElement('b'); b.textContent = S.name;
      const sm = document.createElement('small'); sm.textContent = S.group || '';
      const info = document.createElement('div'); info.append(b, sm);
      const reroll = document.createElement('button'); reroll.className = 'btn small ghost'; reroll.textContent = 'Arvo toinen';
      const meta = document.createElement('div'); meta.className = 'meta'; meta.append(info, reroll);
      const card = document.createElement('div'); card.className = 'spcard'; card.append(pv, meta);
      const st = { S, seed, cv, b };
      pv.onclick = async () => { if (await actions.changeWall(S.id, false, false, st.seed)) go('studio'); };
      reroll.onclick = () => { st.seed = (Math.random() * 2 ** 31) >>> 0; drawPreview(st); };
      return { card, st };
    });
    $('#spGrid').replaceChildren(...cards.map((c) => c.card));
    app.turva?.cards($('#spGrid')); // [turva] unfinished walls first
    for (const { st } of cards) { if (gen !== spotGen || spots.hidden) return; await new Promise((r) => setTimeout(r, 0)); drawPreview(st); }
  }
  function drawPreview(st) {
    const w = bakeWall(st.S, 280, 140, 0.7, st.seed);
    const ctx = st.cv.getContext('2d'), img = ctx.createImageData(280, 140);
    for (let i = 0, n = 280 * 140; i < n; i++) { img.data[i * 4] = w.lit[i * 3]; img.data[i * 4 + 1] = w.lit[i * 3 + 1]; img.data[i * 4 + 2] = w.lit[i * 3 + 2]; img.data[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0);
    st.b.textContent = w.label || st.S.name;
  }
  $('#spBack').onclick = () => showMenu();
  $('#spContinue').onclick = () => go('studio');

  // ---- gallery ----
  async function openGallery() {
    hide(menu); show(gal);
    try { items = await gallery.list(); } catch { items = []; app.toast('Gallerian lukeminen epäonnistui'); }
    renderGrid();
  }
  function renderGrid() {
    const sort = $('#gSort').value;
    const kind = gal.dataset.kind || ''; // gallery filter tab (blackbook feature): '', 'teos' or 'luonnos'
    const list = [...items].filter((w) => !kind || (w.kind || 'teos') === kind).sort(sort === 'old' ? (a, b) => a.created - b.created : sort === 'name' ? (a, b) => a.title.localeCompare(b.title, 'fi') : (a, b) => b.created - a.created);
    $('#gCount').textContent = list.length ? `${list.length} teosta` : '';
    const grid = $('#gGrid');
    if (!list.length) {
      const p = document.createElement('div'); p.className = 'gempty';
      p.textContent = 'Blackbook on vielä tyhjä. Maalaa jotain ja paina "Tallenna galleriaan".';
      grid.replaceChildren(p); return;
    }
    grid.replaceChildren(...list.map((w) => {
      const b = document.createElement('button'); b.className = 'gcard';
      const img = document.createElement('img'); img.alt = ''; img.src = w.thumb || '';
      const t = document.createElement('b'); t.textContent = plain(w.title);
      const tag = document.createElement('span'); tag.className = 'gtag'; tag.textContent = plain(w.tag);
      const sm = document.createElement('small'); sm.textContent = `${fmtDate(w.created)} · ${w.kind === 'luonnos' ? `Luonnos${w.taskName ? ': ' + w.taskName : ''}` : w.wallLabel || SURFACE_BY_ID[w.wall]?.name || ''}`;
      b.append(img, t, tag, sm);
      if (w.verdict) { const sc = document.createElement('span'); sc.className = 'gscore'; sc.textContent = fmtScore(w.verdict.total); sc.title = `Tuomaristo: ${w.verdict.title}`; b.append(sc); }
      b.onclick = () => (w.kind === 'luonnos' && app.openSketch ? app.openSketch(w.id) : openWork(w.id));
      return b;
    }));
  }
  $('#gSort').onchange = renderGrid;
  $('#gBack').onclick = () => showMenu();

  // ---- single work ----
  const dlgW = $('#dlgWork');
  let cur = null, curUrl = null;
  async function openWork(id) {
    cur = await gallery.get(id).catch(() => null);
    if (!cur) return app.toast('Teosta ei löytynyt');
    if (curUrl) URL.revokeObjectURL(curUrl);
    curUrl = cur.png ? URL.createObjectURL(cur.png) : cur.thumb;
    $('#wkImg').src = curUrl; $('#wkImg').alt = plain(cur.title);
    $('#wkTitle').textContent = plain(cur.title);
    $('#wkMeta').textContent = `${cur.tag ? plain(cur.tag) + ' · ' : ''}${fmtDate(cur.created)}${cur.verdict ? ` · Tuomaristo ${fmtScore(cur.verdict.total)} – ${cur.verdict.title}` : ''}`;
    fillStats($('#wkStats'), statRows(cur.stats || {}, cur.wall));
    dlgW.dataset.work = cur.id; // aikakuvaus button
    dlgW.showModal();
  }
  $('#wkClose').onclick = () => dlgW.close();
  dlgW.addEventListener('close', () => { if (curUrl && curUrl.startsWith('blob:')) URL.revokeObjectURL(curUrl); curUrl = null; });
  $('#wkPng').onclick = () => { if (cur?.png) actions.saveBlob(cur.png, `${fileSafe(cur.title)}.png`); };
  $('#wkDel').onclick = async () => {
    if (!cur) return;
    dlgW.close();
    const ok = await actions.confirm('Poista teos?', `"${plain(cur.title)}" poistetaan blackbookista pysyvästi.`, 'Poista');
    if (!ok) return openWork(cur.id);
    await gallery.remove(cur.id).catch(() => app.toast('Poisto epäonnistui'));
    items = items.filter((w) => w.id !== cur.id); renderGrid(); app.toast('Teos poistettu');
  };
  $('#wkRename').onclick = () => {
    const h2 = $('#wkTitle');
    const inp = document.createElement('input'); inp.value = cur.title; inp.maxLength = 60; inp.style.maxWidth = '420px';
    h2.replaceChildren(inp); inp.focus(); inp.select();
    const done = async (save) => {
      const v = inp.value.trim();
      if (save && v && v !== cur.title) { cur.title = v; await gallery.rename(cur.id, v).catch(() => {}); const it = items.find((w) => w.id === cur.id); if (it) it.title = v; renderGrid(); }
      h2.textContent = cur.title;
    };
    inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); done(true); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
    inp.onblur = () => done(true);
  };

  // ---- save to gallery ----
  const dlgS = $('#dlgSaveWork');
  async function openSave() {
    if (!app.eng) return;
    if (!gallery.available) return app.toast('Galleria ei ole käytettävissä tässä selaimessa – käytä PNG-latausta');
    if (!app.stats.strokes) return app.toast('Seinä on tyhjä – maalaa ensin jotain');
    let n = 1; try { n = (await gallery.list()).length + 1; } catch { /* empty */ }
    $('#swTitle').value = `Teos #${n}`;
    $('#swTag').value = app.settings.writer || '';
    $('#swThumb').src = app.thumb(640, 320, 0.85) || '';
    fillStats($('#swStats'), statRows(serialStats(app.stats), app.settings.wall));
    dlgS.returnValue = '';
    dlgS.showModal(); $('#swTitle').select();
  }
  dlgS.addEventListener('close', async () => {
    if (dlgS.returnValue !== 'yes') return;
    const title = $('#swTitle').value.trim() || 'Nimetön';
    const tag = $('#swTag').value.trim().slice(0, 24);
    if (tag !== (app.settings.writer || '')) app.setSetting('writer', tag);
    app.toast('Tallennetaan…', 1500);
    try {
      const png = await app.exportImage();
      let verdict = null;
      try { const lv = app.lastVerdict; const v = lv && lv.key === verdictKey(app) ? lv.v : await judgeWall(app); if (!v.refused) verdict = { total: v.total, title: v.title, criteria: v.criteria, judges: v.judges.map(({ id, name, score, comment }) => ({ id, name, score, comment })), sig: v.sig }; } catch { /* judged later */ }
      const tl = app.timelapsePack ? await app.timelapsePack().catch(() => null) : null; // aikakuvaus
      await gallery.add({ verdict, tl, id: newWorkId(), title, tag, wall: app.settings.wall, seed: app.settings.wallSeed, wallLabel: app.wall?.label, created: Date.now(), stats: serialStats(app.stats), thumb: app.thumb(640, 320, 0.82), png, w: app.eng.W, h: app.eng.H });
      app.toast(`"${title}" tallennettu blackbookiin`);
      app.emit({ gallerySaved: { title, verdict } });
    } catch (e) {
      app.toast('Tallennus epäonnistui – selaimen tila voi olla täynnä');
    }
  });

  return { renderGallery: renderGrid, showMenu, openGallery, openSpots, openSave, closeMenu: () => go('studio'), isOpen: () => !menu.hidden || !gal.hidden };
}

function serialStats(st) { return { ...st, colors: [...st.colors], caps: [...st.caps] }; }
export function fileSafe(s) { return (String(s || 'teos').normalize('NFKD').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'teos').slice(0, 60); }
