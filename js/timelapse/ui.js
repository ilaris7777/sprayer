// Aikakuvaus dialog: plays a work back stroke by stroke, scrubs, and saves a WebM.
import { Replay } from './replay.js';
import { fromApp, unpack, bakeWallFor } from './record.js';
import { recordVideo, webmType, exportSeconds } from './video.js';
import { SURFACE_BY_ID } from '../surfaces/index.js';
import { fileSafe } from '../ui/menu.js';

export const SPEEDS = [1, 4, 16, 64];
const fmtT = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fmtDay = (t) => new Date(t).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric', year: 'numeric' });
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'text') e.textContent = v; else if (k === 'cls') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  e.append(...kids.filter(Boolean)); return e;
}
const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M7 4.5h3.5v15H7zM13.5 4.5H17v15h-3.5z" fill="currentColor" stroke="none"/></svg>',
  again: '<svg viewBox="0 0 24 24"><path d="M4 4v5h5M4.6 9A8 8 0 1 1 4 13"/></svg>',
};

export function createTimelapseUI(app, actions) {
  let speed = 16, rep = null, info = null, playing = false, seekTo = null, raf = 0, last = 0, prevOverlay = null, exporting = null, size = 720;
  const sub = el('span', { cls: 'muted tlsub' });
  const closeBtn = el('button', { cls: 'btn ghost', type: 'button', text: 'Sulje', onclick: () => dlg.close() });
  const stage = el('div', { cls: 'tlstage' });
  const loader = el('div', { cls: 'tlload' }, el('i'), el('span', { text: 'Valmistellaan seinää…' }));
  const clock = el('span', { cls: 'tlclock' }), count = el('span', { cls: 'tlcount' }), badge = el('span', { cls: 'tlbadge' });
  stage.append(loader, el('div', { cls: 'tlhud' }, clock, count), badge);
  const fill = el('i', { cls: 'tlfill' }), knob = el('b', { cls: 'tlknob' });
  const bar = el('div', { cls: 'tlbar', role: 'slider', 'aria-label': 'Aikajana', tabindex: '0' }, fill, knob);
  const playBtn = el('button', { cls: 'btn icon tlplay', type: 'button', 'aria-label': 'Toista', onclick: () => toggle() });
  const againBtn = el('button', { cls: 'btn icon', type: 'button', 'aria-label': 'Alusta', title: 'Alusta', onclick: () => { seek(0); setPlaying(true); } });
  againBtn.innerHTML = ICON.again;
  const speedBtns = SPEEDS.map((s, i) => el('button', { type: 'button', cls: 'tlsp', title: `Nopeus ${s}× (${i + 1})`, text: `${s}×`, onclick: () => setSpeed(s) }));
  const sizeSel = el('select', { 'aria-label': 'Videon koko', onchange: () => { size = +sizeSel.value; syncEst(); } }, el('option', { value: '720', text: '720p' }), el('option', { value: '1080', text: '1080p' }));
  const est = el('span', { cls: 'muted small tlest' });
  const vidBtn = el('button', { cls: 'btn accent', type: 'button', text: 'Tallenna video', onclick: () => exportVideo() });
  const expFill = el('i'), expTxt = el('span', { text: 'Tallennetaan videota…' });
  const expCancel = el('button', { cls: 'btn ghost small', type: 'button', text: 'Peruuta', onclick: () => { if (exporting) exporting.cancelled = true; } });
  const expRow = el('div', { cls: 'tlexp', hidden: '' }, expTxt, el('div', { cls: 'tlexpbar' }, expFill), expCancel);
  const ctl = el('div', { cls: 'tlctl' }, playBtn, againBtn, el('div', { cls: 'tlspeeds', role: 'group', 'aria-label': 'Nopeus' }, ...speedBtns), el('div', { cls: 'tlgap' }), est, sizeSel, vidBtn);
  const dlg = el('dialog', { cls: 'dlg tl', id: 'dlgTimelapse' },
    el('div', { cls: 'tlhead' }, el('div', {}, el('h2', { text: 'Aikakuvaus' }), sub), closeBtn), stage, bar, ctl, expRow);
  document.body.append(dlg);

  function setPlaying(v) { playing = v; playBtn.innerHTML = v ? ICON.pause : ICON.play; playBtn.setAttribute('aria-label', v ? 'Tauko' : 'Toista'); }
  function setSpeed(s) { speed = s; speedBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(SPEEDS[i] === s))); syncEst(); badge.textContent = `${s}×`; badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }
  function syncEst() { est.textContent = rep ? `Video n. ${fmtT(exportSeconds(rep, speed))}` : ''; }
  function toggle() { if (!rep || exporting) return; if (rep.done && !playing) seek(0); setPlaying(!playing); }
  function seek(t) {
    if (!rep || exporting) return;
    t = Math.max(0, Math.min(rep.total, t));
    if (t < rep.T) { rep.restart(); rep.render(); }
    seekTo = t > rep.T ? t : null;
  }
  function hud() {
    if (!rep) return;
    const k = rep.progress;
    fill.style.width = `${k * 100}%`; knob.style.left = `${k * 100}%`;
    clock.textContent = `${fmtT(rep.T)} / ${fmtT(rep.total)}`;
    count.textContent = seekTo != null ? 'Kelataan…' : `Veto ${rep.strokeNo} / ${rep.tl.strokes.length}`;
    bar.setAttribute('aria-valuenow', String(Math.round(k * 100)));
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    if (!rep || exporting) return;
    if (seekTo != null) {
      rep.step(seekTo - rep.T, 40);
      if (rep.T >= seekTo - 1e-6) seekTo = null;
      rep.render(); hud(); return;
    }
    if (playing) {
      rep.step(dt * speed);
      if (rep.done) setPlaying(false);
      rep.render(); hud();
    }
  }
  // drag on the timeline
  let drag = false;
  const at = (e) => { const r = bar.getBoundingClientRect(); return (e.clientX - r.left) / r.width * (rep ? rep.total : 0); };
  bar.addEventListener('pointerdown', (e) => { if (!rep || exporting) return; drag = true; bar.setPointerCapture(e.pointerId); seek(at(e)); hud(); });
  bar.addEventListener('pointermove', (e) => { if (drag) { seek(at(e)); hud(); } });
  bar.addEventListener('pointerup', () => { drag = false; });
  bar.addEventListener('keydown', (e) => { if (!rep) return; if (e.key === 'ArrowRight') seek(rep.T + rep.total / 20); else if (e.key === 'ArrowLeft') seek(rep.T - rep.total / 20); else return; e.preventDefault(); e.stopPropagation(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT') return;
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (/^Digit[1-4]$/.test(e.code)) { e.preventDefault(); setSpeed(SPEEDS[+e.code.slice(5) - 1]); }
  });
  dlg.addEventListener('cancel', (e) => { if (exporting) { e.preventDefault(); exporting.cancelled = true; } });
  dlg.addEventListener('close', () => {
    if (dlg.open) return; // reopened before the event arrived
    cancelAnimationFrame(raf); raf = 0; setPlaying(false);
    if (exporting) exporting.cancelled = true;
    rep?.cv.remove(); rep = null; info = null;
    if (app.overlay === 'aikakuvaus') app.overlay = prevOverlay;
  });

  function show(subText) {
    sub.textContent = subText; setPlaying(false); seekTo = null; rep?.cv.remove(); rep = null;
    stage.classList.add('loading'); fill.style.width = '0%'; knob.style.left = '0%'; clock.textContent = ''; count.textContent = ''; est.textContent = '';
    vidBtn.disabled = !webmType(); vidBtn.title = vidBtn.disabled ? 'Selain ei osaa tallentaa WebM-videota' : 'Tallenna aikakuvaus WebM-videona';
    expRow.hidden = true; ctl.classList.remove('busy');
    setSpeed(speed);
    if (app.overlay !== 'aikakuvaus') prevOverlay = app.overlay;
    app.overlay = 'aikakuvaus';
    if (!dlg.open) dlg.showModal();
    last = 0; if (!raf) raf = requestAnimationFrame(frame);
  }
  function mount(r, inf) {
    rep = r; info = inf;
    r.cv.className = 'tlcv'; stage.prepend(r.cv);
    stage.classList.remove('loading');
    syncEst(); hud(); setPlaying(true);
  }

  // the wall in the studio right now
  function openLive() {
    if (!app.eng || !app.slog || !app.slog.n) { app.toast('Seinä on vielä tyhjä. Maalaa ensin jotain, niin aikakuvaus syntyy itsestään.'); return false; }
    const tl = fromApp(app);
    const wall = tl.wallLabel || SURFACE_BY_ID[tl.wall]?.name || '';
    show(`${tl.tag ? tl.tag + ' · ' : ''}${wall} · ${tl.strokes.length} vetoa`);
    // build after the dialog has painted, so opening feels instant
    setTimeout(() => {
      if (!dlg.open) return;
      mount(new Replay(tl, app.wall, { stencils: app.stencils, tuning: app.tuning }), { tag: tl.tag, title: '', wall, date: tl.created, name: tl.tag || 'seina' });
    }, 30);
    return true;
  }
  // a gallery work (needs its saved log)
  async function openWork(work) {
    if (!work?.tl) { app.toast('Tällä teoksella ei ole tallennettua aikakuvausta'); return false; }
    const wall = work.wallLabel || SURFACE_BY_ID[work.wall]?.name || '';
    show(`${work.title || 'Nimetön'} · ${work.tag ? work.tag + ' · ' : ''}${wall} · ${fmtDay(work.created)}`);
    try {
      const tl = await unpack(work.tl);
      const W = await bakeWallFor(tl);
      if (!dlg.open) return false;
      const st = new Map(app.stencils); for (const s of tl.stencilList || []) if (!st.has(s.id)) st.set(s.id, s);
      mount(new Replay(tl, W, { stencils: st, tuning: app.tuning }), { tag: work.tag || tl.tag, title: work.title, wall, date: work.created, name: work.title || work.tag || 'teos' });
      return true;
    } catch (e) {
      console.warn('aikakuvaus', e); dlg.close(); app.toast('Aikakuvauksen avaaminen epäonnistui'); return false;
    }
  }

  async function exportVideo() {
    if (!rep || exporting) return;
    const sig = (exporting = { cancelled: false });
    setPlaying(false); seekTo = null;
    ctl.classList.add('busy'); expRow.hidden = false; expFill.style.width = '0%';
    expTxt.textContent = `Tallennetaan ${size}p-videota…`;
    try {
      const blob = await recordVideo(rep, { size, speed, info, signal: sig, onProgress: (k) => { expFill.style.width = `${Math.min(100, k * 100)}%`; if (rep) { const kk = rep.progress; fill.style.width = `${kk * 100}%`; knob.style.left = `${kk * 100}%`; clock.textContent = `${fmtT(rep.T)} / ${fmtT(rep.total)}`; } } });
      exporting = null;
      if (blob && blob.size) {
        const d = new Date(), p = (n) => String(n).padStart(2, '0');
        const name = `${fileSafe(info?.name)}-aikakuvaus-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.webm`;
        app.lastTimelapseVideo = blob;
        await actions.saveBlob(blob, name);
        app.toast(`Video tallennettu: ${name}`);
        expTxt.textContent = `Valmis: ${name} (${(blob.size / 1048576).toFixed(1)} Mt)`;
      } else expTxt.textContent = sig.cancelled ? 'Videon tallennus peruttiin' : 'Videota ei syntynyt';
    } catch (e) {
      console.warn('aikakuvaus video', e); exporting = null;
      expTxt.textContent = 'Videon tallennus epäonnistui tässä selaimessa';
    }
    ctl.classList.remove('busy'); expFill.style.width = '100%';
    setTimeout(() => { if (!exporting) expRow.hidden = true; }, 4000);
    if (rep) { rep.render(); hud(); }
  }

  return { openLive, openWork, exportVideo, get replay() { return rep; }, get dialog() { return dlg; }, setSpeed, seek, toggle };
}
