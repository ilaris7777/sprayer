import { App } from './app.js';
import { View } from './render/view.js';
import { startLoop } from './shared/loop.js';
import { createMenuBg } from './ui/menubg.js';
import { createWallLook } from './ui/wall-look.js';
import { createAudio } from './audio/audio.js';
import { buildUI, confirmDlg, refreshLevels, openSettings, openHelp, $ } from './ui/panels.js';
import { createMenu } from './ui/menu.js';
import { bindInput } from './ui/input.js';
import { createEditor } from './ui/stencil-editor.js';
import { createStickerEditor } from './ui/sticker-editor.js';
import { createPasteDialog } from './ui/paste-dialog.js';
import { createLearn } from './lessons/runner.js';
import { createJuryPanel } from './ui/jury-panel.js';
import { createBattle } from './compete/battle.js';
import { createViewpoint } from './ui/viewpoint.js';
import { FEATURES } from './features/index.js';

// Boot: build the studio, load the wall, run the 240 Hz simulation.
const app = new App();
const view = new View(app, $('#view'), $('#mini canvas'));
app.viewer = view;
let loop = null;
let downloads = null;
try { window.claude?.use?.('downloads').then((d) => { downloads = d; }).catch(() => {}); } catch { /* not in Claude */ }

const actions = {
  setTool(t) { if (app.tool === t) return; app.setTool(t); },
  confirm: confirmDlg,
  // a career mission owns the studio: other modes and wall changes wait until it ends
  missionBusy() { if (!app.ura?.runner?.active) return false; app.toast('Keikka on kesken. Vie se loppuun tai keskeytä se ensin.', 2800); return true; },
  displayHz: () => (loop ? loop.displayHz : 60),
  // seed: a number keeps that exact wall, undefined rolls a new variant
  async changeWall(id, force = false, skipAsk = false, seed, fromLesson = false) {
    if (app.battle) { app.toast('Battle on kesken: lopeta tai luovuta se ensin', 2600); return false; }
    if (app.lesson && !fromLesson) { learn.quit(false); skipAsk = true; }
    const dirty = app.history && (app.history.canUndo || app.turva?.wall.resumed) && !app.lesson;
    if (dirty && !skipAsk) {
      const ok = await confirmDlg(force ? 'Uusi seinä?' : 'Vaihda seinä?', app.turva?.keeps || 'Nykyinen maalaus häviää. Tallenna se ensin galleriaan tai PNG:nä, jos haluat säilyttää sen.', force ? 'Uusi seinä' : 'Vaihda');
      if (!ok) { $('#wallSel').value = app.settings.wall; return false; }
    }
    if (!await app.loadWall(id, seed ?? ((Math.random() * 2 ** 31) >>> 0))) return false; // another wall was chosen meanwhile
    view.setupWall(); app.emit('history'); app.emit('masks');
    return true;
  },
  async savePng() {
    if (!app.eng) return;
    app.toast('Tallennetaan kuvaa…', 1200);
    const blob = await app.exportImage();
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    await actions.saveBlob(blob, `sprayer6500-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.png`);
  },
  async saveBlob(blob, filename, done = 'Kuva tallennettu') {
    if (downloads) {
      try { await downloads.save({ filename, data: blob }); app.toast(done); } catch { app.toast('Tallennus peruttiin'); }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    app.toast(`${done}: ${filename}`);
  },
  saveWork: () => menu.openSave(),
  showMenu: () => menu.showMenu(),
  closeMenu: () => menu.closeMenu(),
  openSettings: () => openSettings(app, view, actions),
  openHelp: () => openHelp(),
  fullscreen() {
    try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => app.toast('Koko näyttö ei ole sallittu tässä näkymässä')); }
    catch { app.toast('Koko näyttö ei ole sallittu tässä näkymässä'); }
  },
};
const editor = createEditor(app, actions);
const menu = createMenu(app, view, actions);
createMenuBg(app);
const audio = createAudio(app);
app.audio = audio;
actions.openAudio = () => {
  const d = $('#dlgAudio'), st = audio.settings;
  const bind = (id, key) => { const el = $('#' + id), out = $('#' + id + 'V'); el.value = st[key]; out.textContent = st[key]; el.oninput = () => { out.textContent = el.value; audio.set(key, +el.value); }; };
  bind('auMaster', 'master'); bind('auMusic', 'music'); bind('auSfx', 'sfx');
  $('#auMusicOn').checked = st.musicOn; $('#auMusicOn').onchange = (e) => audio.set('musicOn', e.target.checked);
  $('#auSfxOn').checked = st.sfxOn; $('#auSfxOn').onchange = (e) => audio.set('sfxOn', e.target.checked);
  const track = () => { $('#auTrack').textContent = `Nyt soi: ${audio.trackNo}/4 ${audio.trackName}`; };
  track(); $('#auNext').onclick = () => { audio.unlock(); audio.nextTrack(); track(); };
  $('#auClose').onclick = () => d.close();
  audio.unlock(); d.showModal();
};
app.menu = menu;
const learn = createLearn(app, view, actions);
app.learn = learn;
actions.openLearn = () => { if (!actions.missionBusy()) learn.show(); };
actions.lessonKey = (k) => learn.key(k);
actions.openEditor = (id) => editor.open(id);
const stickerEd = createStickerEditor(app, actions);
actions.openSticker = () => stickerEd.open();
const pasteDlg = createPasteDialog(app, actions);
actions.openPaste = () => pasteDlg.open();
const jury = createJuryPanel(app, actions);
actions.openJury = () => jury.open();
$('#juryBtn').onclick = () => jury.open();
app.jury = jury;
app.viewpoint = createViewpoint(app);
const battle = createBattle(app, view, actions);
actions.openBattle = () => { if (!actions.missionBusy()) battle.open(); };
app.battleUI = battle;

buildUI(app, view, actions);
bindInput(app, view, actions);
app.actions = actions;
createWallLook(app);
for (const f of FEATURES) { try { f.init(app, view, actions); } catch (e) { console.error('feature', f.id, e); } }
view.resize();
// a new size wipes the canvas: draw at once, before the browser shows the empty one
new ResizeObserver(() => { view.resize(); if (app.eng) { view.clampPan(); view.draw(performance.now()); } }).observe($('#stage'));
$('#fps').hidden = !app.settings.showFps;

// what the paint levels in the backpack and the can state show, as one number: the page is touched only when it changes
function levelsKey() {
  let k = app.wetTool ? 7 : 1;
  const real = app.settings.realism; k = k * 31 + (real === 'rento' ? 1 : real === 'hardcore' ? 2 : 3);
  for (const c of app.cans) k = (k * 131 + Math.round(c.frac * 100) * 3 + Math.round((c.wload ?? 1) * 100) * 307) % 9007199254;
  const c = app.can; k = (k * 131 + Math.round(c.fill) * 11 + (c.shake > 0.7 ? 2 : c.shake > 0.35 ? 1 : 0) + (c.clogged ? 5 : 0) + app.sel * 17 + (c.spares === Infinity ? 0 : c.spares * 1009)) % 9007199254;
  const w = app.wet[app.tool]; return w ? (k * 131 + Math.round(w.load * 100)) % 9007199254 : k;
}
let frames = 0, fpsT = performance.now(), lvlT = 0, lvlK = -1, lvlAt = 0, simMs = 0, drawMs = 0, worst = 0, lastNow = 0;
loop = startLoop({
  tick: (dt, t) => { const t0 = performance.now(); app.tick(dt, t); simMs += performance.now() - t0; },
  getCap: () => app.settings.fpsCap,
  draw: (now) => {
    const t0 = performance.now();
    view.draw(now);
    drawMs += performance.now() - t0;
    if (lastNow) worst = Math.max(worst, now - lastNow); lastNow = now;
    frames++;
    // fps counter (Asetukset): also where the frame time goes, so lag can be pinned down
    if (now - fpsT > 500) { if (app.settings.showFps) $('#fps').textContent = `${Math.round(frames * 1000 / (now - fpsT))} fps · ${loop.displayHz} Hz · simulaatio ${(simMs / frames).toFixed(1)} ms · piirto ${(drawMs / frames).toFixed(1)} ms · pisin ${Math.round(worst)} ms`; frames = 0; fpsT = now; simMs = 0; drawMs = 0; worst = 0; }
    if (now - lvlT > 120 && app.eng && !view.wasCovered) { lvlT = now; const k = levelsKey(); if (k !== lvlK || now - lvlAt > 1000) { lvlK = k; lvlAt = now; refreshLevels(app); } }
  },
});

(async () => {
  if (!new URLSearchParams(location.search).has('studio')) menu.showMenu();
  if (!await app.loadWall(app.settings.wall, app.settings.wallSeed ?? 7)) return; // a mode already brought its own wall
  view.setupWall();
  await app.turva?.wall.resume(); // [turva] the unfinished wall comes back
  app.emit('history'); app.emit('zoom');
})();
window.__app = app; // dev console & smoke tests
