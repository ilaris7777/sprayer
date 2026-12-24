import { openRadial, closeRadial, openHelp, openTuning, setShaking } from './panels.js';
import { DIST_MIN, DIST_MAX } from '../data/caps.js';

import { snapPoint, snapAngle, snapMove } from '../tools/snap.js';
const MASK_KINDS = new Set(['teipin pää', 'teipin reuna', 'kulma', 'reuna']);
const TOOL_KEYS = { KeyB: 'spray', KeyJ: 'roller', KeyK: 'brush', KeyX: 'sticker', KeyY: 'paste', KeyT: 'tape', KeyC: 'card', KeyV: 'stencil', KeyI: 'pick', KeyH: 'hand' };
const CURSOR = { spray: 'none', roller: 'none', brush: 'none', sticker: 'none', paste: 'none', tape: 'crosshair', card: 'copy', stencil: 'copy', pick: 'crosshair', hand: 'grab' };

// Pointer, wheel and keyboard handling for the studio.
export function bindInput(app, view, actions) {
  const cv = view.cv, stage = cv.parentElement;
  let pan = null;
  let wheelEditT = 0;
  const sxy = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const updateCursor = () => {
    stage.style.cursor = pan ? 'grabbing' : app.keys.has('Space') ? 'grab' : app.hoverMask && ['tape', 'card', 'stencil'].includes(app.tool) ? 'move' : CURSOR[app.tool];
  };
  app.on((w) => { if (w === 'tool') updateCursor(); });

  function handleAt(sx, sy) {
    const m = app.selMask && app.maskById(app.selMask);
    if (!m) return null;
    for (const hd of view.handles(m)) if (Math.hypot(hd.x - sx, hd.y - sy) < 11) return { m, hd };
    return null;
  }
  const editOnce = (label) => { const now = performance.now(); if (now - wheelEditT > 700) app.beginMaskEdit(label); wheelEditT = now; };

  // tape end: a snap target wins, otherwise the angle snaps (Shift = always 15°)
  function snapEnd(px, py, x0, y0, force, exclude = null) {
    // priority: other masks > straight angle > wall seams / grid
    const s = force ? null : snapPoint(app, px, py, { exclude });
    if (s && MASK_KINDS.has(s.kind)) return [[s.x, s.y], s];
    const a0 = Math.atan2(py - y0, px - x0), a = snapAngle(app, a0, force), l = Math.hypot(px - x0, py - y0);
    if (a !== a0) {
      const x = x0 + Math.cos(a) * l, y = y0 + Math.sin(a) * l;
      return [[x, y], { x, y, kind: `${Math.round(((a * 180 / Math.PI) % 360 + 360) % 360)}°` }];
    }
    if (s) return [[s.x, s.y], s];
    return [[px, py], null];
  }
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    if (!app.eng) return;
    const [sx, sy] = sxy(e);
    const [px, py] = app.toPaint(sx, sy);
    app.noSnap = e.altKey && e.ctrlKey ? false : e.altKey;
    closeRadial();
    if (e.button === 2) { app.radialT = performance.now(); openRadial(app, actions, e.clientX, e.clientY); return; }
    if (e.button === 1 || app.keys.has('Space') || (e.button === 0 && app.tool === 'hand')) {
      pan = { sx, sy, ox: app.view.ox, oy: app.view.oy }; cv.setPointerCapture(e.pointerId); updateCursor(); return;
    }
    if (e.button !== 0) return;
    cv.setPointerCapture(e.pointerId);
    if (e.altKey && !e.ctrlKey || app.tool === 'pick') {
      const c = app.pickColorAt(px, py);
      if (c) { app.setColor(c.id); app.toast(`Väri poimittu: ${c.name}`); } else app.toast('Kohdassa ei ole maalia');
      return;
    }
    if (app.tool === 'spray' || app.wetTool) {
      if (e.pointerType === 'pen') app.pen = e.pressure;
      app.beginStroke(e.timeStamp, sx, sy, e.shiftKey);
      return;
    }
    if (app.tool === 'sticker') {
      if (!app.curSticker) { actions.openSticker(); return; }
      app.slapSticker(px, py); return;
    }
    if (app.tool === 'paste') {
      if (!app.pasteSrc) { actions.openPaste(); return; }
      app.pastePoster(px, py); return;
    }
    const ppc = app.eng.ppc;
    // masks: handles, move, create
    const hh = handleAt(sx, sy);
    if (hh) {
      if (app.locked.has(hh.m.id)) return app.toast('Maski on lukittu');
      const extend = hh.hd.kind === 'pt' && e.ctrlKey && (hh.hd.i === 0 || hh.hd.i === hh.m.pts.length - 1);
      if (hh.hd.kind === 'corner' || hh.hd.kind === 'edge') {
        app.beginMaskEdit('Venytä pahvia');
        const pts = app.outline(hh.m), i = hh.hd.i;
        // the opposite corner / edge middle stays where it is
        const O = hh.hd.kind === 'corner' ? pts[(i + 2) % 4] : (() => { const a = pts[(i + 2) % 4], b = pts[(i + 3) % 4]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; })();
        app.drag = { kind: hh.hd.kind, m: hh.m, i, O };
        return;
      }
      app.beginMaskEdit(extend ? 'Jatka teippiä' : hh.hd.kind === 'rot' ? 'Käännä' : 'Siirrä');
      if (extend) { if (hh.hd.i === 0) hh.m.pts.unshift([px, py]); else hh.m.pts.push([px, py]); app.drag = { kind: 'pt', m: hh.m, i: hh.hd.i === 0 ? 0 : hh.m.pts.length - 1 }; }
      else app.drag = hh.hd.kind === 'rot' ? { kind: 'rot', m: hh.m, a0: Math.atan2(py - hh.m.y, px - hh.m.x) - hh.m.rot } : { kind: 'pt', m: hh.m, i: hh.hd.i };
      return;
    }
    const hit = app.maskAt(px, py);
    if (hit) {
      app.selMask = hit.id; app.emit('masks');
      if (app.locked.has(hit.id)) return app.toast('Maski on lukittu');
      app.drag = { kind: 'move', m: hit, px, py, started: false };
      return;
    }
    if (app.tool === 'tape') {
      const s0 = snapPoint(app, px, py); const p0 = s0 ? [s0.x, s0.y] : [px, py];
      app.drag = { kind: 'newTape', pts: [p0, [...p0]], wCm: app.tapeW || 5 }; return;
    }
    if (app.tool === 'card') {
      // press and drag = draw the card from corner to corner; a plain click places a 70 × 50 card
      const s0 = snapPoint(app, px, py);
      app.drag = { kind: 'newCard', a: s0 ? [s0.x, s0.y] : [px, py], click: [px, py], sx, sy, m: null };
      return;
    }
    if (app.tool === 'card' || app.tool === 'stencil') {
      if (app.tool === 'stencil' && !app.stencils.get(app.curStencil)) return app.toast('Valitse sapluuna paneelista');
      const m = app.tool === 'card' ? { type: 'card', x: px, y: py, rot: app.ghostRot || 0, wCm: 70, hCm: 50, liftCm: 0.6 }
        : { type: 'stencil', sid: app.curStencil, layer: 0, x: px, y: py, rot: app.ghostRot || 0, scale: app.ghostScale || 1, liftCm: 0 };
      const b = snapMove(app, m); if (b) { m.x += b.dx; m.y += b.dy; }
      app.addMask(m);
    }
    void ppc;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!app.eng) return;
    const [sx, sy] = sxy(e);
    app.noSnap = e.altKey;
    if (app.tiltAdj) {
      const T = app.tiltAdj, dx = sx - T.sx, dy = sy - T.sy, L = Math.hypot(dx, dy);
      if (L > 6) { T.moved = true; app.tiltDeg = Math.min(60, Math.round(L / 2.5)); app.tiltDir = Math.atan2(dy, dx); app.ghostT = performance.now(); }
      return;
    }
    app.cursor.sx = sx; app.cursor.sy = sy; app.cursor.inside = true;
    [app.cursor.px, app.cursor.py] = app.toPaint(sx, sy);
    if (pan) { app.view.ox = pan.ox + sx - pan.sx; app.view.oy = pan.oy + sy - pan.sy; view.clampPan(); return; }
    if (app.press != null && !app.auto) {
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ce of (list.length ? list : [e])) { const [x, y] = sxy(ce); app.addSample(ce.timeStamp, x, y, e.pointerType === 'pen' ? ce.pressure : null); }
      if (e.pointerType === 'pen') { const tx = e.tiltX || 0, ty = e.tiltY || 0, m = Math.hypot(tx, ty); app.penTilt = m > 6 ? { a: Math.min(60, m) * Math.PI / 180, dir: Math.atan2(ty, tx) } : null; }
      return;
    }
    const d = app.drag;
    const [px, py] = [app.cursor.px, app.cursor.py];
    if (d) {
      if (d.kind === 'newTape') {
        let [x0, y0] = d.pts[0];
        [d.pts[1], app.snapHit] = snapEnd(px, py, x0, y0, e.shiftKey);
      } else if (d.kind === 'move') {
        if (!d.started) { if (Math.hypot(px - d.px, py - d.py) * app.view.s < 3) return; app.beginMaskEdit('Siirrä'); d.started = true; }
        // move from the unsnapped position, then snap the mask's key points
        const dx = px - d.px, dy = py - d.py; d.px = px; d.py = py;
        const shift = (m, ax, ay) => { if (m.type === 'tape') m.pts = m.pts.map(([x, y]) => [x + ax, y + ay]); else { m.x += ax; m.y += ay; } };
        if (d.snapD) shift(d.m, -d.snapD[0], -d.snapD[1]);
        shift(d.m, dx, dy);
        const b = snapMove(app, d.m);
        d.snapD = b ? [b.dx, b.dy] : null; app.snapHit = b ? b.s : null;
        if (b) shift(d.m, b.dx, b.dy);
        app.rebuildMasks(true);
      } else if (d.kind === 'pt') {
        const o = d.m.pts[d.i === 0 ? 1 : d.i - 1];
        let p = [px, py]; app.snapHit = null;
        if (o) [p, app.snapHit] = snapEnd(px, py, o[0], o[1], e.shiftKey, d.m.id);
        d.m.pts[d.i] = p; app.rebuildMasks(true);
      } else if (d.kind === 'newCard') {
        if (!d.m && Math.hypot(sx - d.sx, sy - d.sy) < 6) return;
        const s1 = snapPoint(app, px, py); app.snapHit = s1;
        d.m = cardFromCorners(d.a, s1 ? [s1.x, s1.y] : [px, py], app.ghostRot || 0, app.eng.ppc);
      } else if (d.kind === 'corner' || d.kind === 'edge') {
        const s1 = snapPoint(app, px, py, { exclude: d.m.id }); app.snapHit = s1;
        stretchCard(d, s1 ? [s1.x, s1.y] : [px, py], app.eng.ppc);
        app.rebuildMasks(true);
      } else if (d.kind === 'rot') {
        let a = Math.atan2(py - d.m.y, px - d.m.x) - d.a0;
        a = snapAngle(app, a, e.shiftKey);
        d.m.rot = a; app.rebuildMasks(true);
      }
      return;
    }
    const hov = ['tape', 'card', 'stencil'].includes(app.tool) ? app.maskAt(px, py) : null;
    if ((hov && hov.id) !== (app.hoverMask && app.hoverMask.id)) { app.hoverMask = hov; updateCursor(); }
  });
  const up = (e) => {
    if (pan) { pan = null; updateCursor(); }
    if (app.press != null) app.endStroke(e.timeStamp);
    const d = app.drag; app.drag = null; app.snapHit = null;
    if (d && d.kind === 'newTape') {
      const [[x0, y0], [x1, y1]] = d.pts;
      if (Math.hypot(x1 - x0, y1 - y0) > app.eng.ppc * 1) app.addMask({ type: 'tape', pts: d.pts, wCm: d.wCm });
    }
    if (d && d.kind === 'newCard') {
      // 'Revitty reuna' on (Shift+C): each new card gets its own torn edge (torn = seed)
      const tornOf = (m) => (app.cardTorn ? Object.assign(m, { torn: 1 + Math.floor(Math.random() * 999) }) : m);
      if (d.m && d.m.wCm >= 3 && d.m.hCm >= 3) app.addMask(tornOf(d.m));
      else {
        const m = { type: 'card', x: d.click[0], y: d.click[1], rot: app.ghostRot || 0, wCm: 70, hCm: 50, liftCm: 0.6 };
        const b = snapMove(app, m); if (b) { m.x += b.dx; m.y += b.dy; }
        app.addMask(tornOf(m));
      }
    }
    if (d && (d.kind === 'corner' || d.kind === 'edge')) app.emit('masks');
    if (d && (d.kind === 'move' || d.kind === 'pt' || d.kind === 'rot')) app.emit('masks');
    if (e.button === 2) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (el && el.closest('#radial button') && performance.now() - (app.radialT || 0) > 250) el.click();
    }
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { app.cursor.inside = false; });
  cv.addEventListener('pointerenter', () => { app.cursor.inside = true; });

  cv.addEventListener('wheel', (e) => {
    if (!app.eng) return;
    e.preventDefault();
    const [sx, sy] = sxy(e);
    let dy = e.deltaY || e.deltaX;
    if (e.deltaMode === 1) dy *= 33; else if (e.deltaMode === 2) dy *= 400;
    const sel = app.selMask && app.maskById(app.selMask);
    if (e.ctrlKey && e.altKey) {
      if (sel && sel.type === 'stencil') { editOnce('Skaalaa'); sel.scale = Math.min(4, Math.max(0.2, sel.scale * Math.exp(-dy * 0.002))); app.rebuildMasks(); }
      else if (app.tool === 'stencil') app.ghostScale = Math.min(4, Math.max(0.2, (app.ghostScale || 1) * Math.exp(-dy * 0.002)));
      return;
    }
    if (e.ctrlKey || (app.distLocked && !e.shiftKey && !e.altKey)) { view.zoomTo(app.view.s * Math.exp(-dy * 0.0018), sx, sy); return; }
    if (e.shiftKey) {
      const step = Math.sign(dy) * Math.PI / 18;
      if (app.tool === 'spray') { app.angle += step; app.ghostT = performance.now(); }
      else if (sel && sel.type !== 'tape' && !app.locked.has(sel.id)) { editOnce('Käännä'); sel.rot += step; app.rebuildMasks(); }
      else app.ghostRot = (app.ghostRot || 0) + step;
      return;
    }
    if (e.altKey) {
      if (sel && sel.type !== 'tape') { editOnce('Etäisyys'); sel.liftCm = Math.min(3, Math.max(0, (sel.liftCm || 0) - Math.sign(dy) * 0.2)); app.rebuildMasks(); app.toast(`Etäisyys seinästä ${sel.liftCm.toFixed(1)} cm`, 900); }
      return;
    }
    if (app.wetTool) { const now = performance.now(); if (now - (app.wheelT || 0) > 180) { app.wheelT = now; app.cycleWet(dy > 0 ? 1 : -1); app.toast(app.wetName(), 900); } return; }
    if (app.tool === 'tape') { app.tapeW = (app.tapeW || 5) === 5 ? 2.5 : 5; app.toast(`Teipin leveys ${app.tapeW} cm`, 900); return; }
    app.nudgeDist(dy * 0.01 * (e.ctrlKey ? 0.5 : 1));
  }, { passive: false });

  // ---- keyboard ----
  const isTyping = (e) => e.target.closest && e.target.closest('input, select, textarea');
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    if (isTyping(e)) return;
    if (app.overlay) { if (e.code === 'Escape' && (app.overlay === 'gallery' || app.overlay === 'spots' || app.overlay === 'learn')) { e.preventDefault(); actions.showMenu(); } else if (e.code === 'Escape') { e.preventDefault(); actions.closeMenu(); } return; }
    const k = e.code;
    const ctrl = e.ctrlKey || e.metaKey;
    if (e.key === 'Alt') e.preventDefault();
    if (ctrl) {
      if (k === 'KeyZ') { e.preventDefault(); e.shiftKey ? app.redo() : app.undo(); }
      else if (k === 'KeyY') { e.preventDefault(); app.redo(); }
      else if (k === 'Digit0' || k === 'Numpad0') { e.preventDefault(); view.fit(); }
      else if (k === 'Digit1' || k === 'Numpad1') { e.preventDefault(); view.zoomTo(1, app.cursor.inside ? app.cursor.sx : undefined, app.cursor.inside ? app.cursor.sy : undefined); }
      else if (k === 'KeyS') { e.preventDefault(); e.shiftKey ? actions.saveWork() : actions.savePng(); }
      else if (k === 'Equal' || k === 'NumpadAdd') { e.preventDefault(); view.zoomTo(app.view.s * 1.25); }
      else if (k === 'Minus' || k === 'NumpadSubtract') { e.preventDefault(); view.zoomTo(app.view.s / 1.25); }
      return;
    }
    if (e.altKey && /^Digit[123]$/.test(k)) {
      e.preventDefault();
      const i = +k.slice(5) - 1;
      if (e.shiftKey) { app.settings.distFav[i] = Math.round(app.dist); app.setSetting('distFav', app.settings.distFav); app.toast(`Suosikki ${i + 1} tallennettu: ${Math.round(app.dist)} cm`); }
      else { app.setDist(app.settings.distFav[i]); app.toast(`Etäisyys ${app.settings.distFav[i]} cm`, 900); }
      return;
    }
    if (/^Digit\d$/.test(k)) { const n = +k.slice(5); app.selectCan(n === 0 ? 9 : n - 1); return; }
    if (app.lesson && actions.lessonKey && actions.lessonKey(k)) { e.preventDefault(); return; }
    if (k === 'KeyC' && e.shiftKey) { app.toggleCardTorn(); return; }
    if (TOOL_KEYS[k]) { actions.setTool(TOOL_KEYS[k]); return; }
    switch (k) {
      case 'Space': e.preventDefault(); app.keys.add('Space'); updateCursor(); break;
      case 'KeyG': { const S = { ...app.settings.snap, on: !app.settings.snap.on }; app.setSetting('snap', S); app.toast(S.on ? 'Kohdistus päällä (Alt ohittaa)' : 'Kohdistus pois'); break; }
      case 'KeyW': case 'KeyS': e.preventDefault(); app.keys.add(k); app.ghostT = performance.now(); break;
      case 'KeyR': app.keys.add(k); setShaking(true); break;
      case 'KeyQ': if (e.shiftKey && app.cap.dial) app.turnDial(-1); else app.cycleCap(-1); break;
      case 'KeyE': if (e.shiftKey && app.cap.dial) app.turnDial(1); else app.cycleCap(1); break;
      case 'KeyU': app.startUnclog(); break;
      case 'KeyD': app.dip(); break;
      case 'KeyN': app.newCan(); break;
      case 'KeyA':
        // hold A and move the mouse: a joystick for the can's tilt; a quick tap resets it
        if (!e.repeat && !app.tiltAdj && app.press == null) app.tiltAdj = { sx: app.cursor.sx, sy: app.cursor.sy, t0: performance.now(), deg: app.tiltDeg, dir: app.tiltDir, moved: false };
        break;
      case 'KeyL': app.distLocked = !app.distLocked; app.toast(app.distLocked ? `Etäisyys lukittu ${Math.round(app.dist)} cm – rulla zoomaa` : 'Etäisyyden lukitus pois', 1400); break;
      case 'KeyP': if (e.shiftKey) app.peelAll(); else { const id = app.selMask || (app.hoverMask && app.hoverMask.id); if (id) app.peel(id); else if (!(app.cursor.inside && app.peelStickerAt(app.cursor.px, app.cursor.py))) app.toast('Valitse irrotettava maski tai vie kursori tarran päälle'); } break;
      case 'Delete': case 'Backspace': if (app.selMask) app.peel(app.selMask); break;
      case 'BracketLeft': case 'BracketRight': {
        const m = app.selMask && app.maskById(app.selMask);
        if (m && m.type === 'stencil') {
          const s = app.stencils.get(m.sid), n = s.layers.length;
          if (n < 2) { app.toast('Sapluunassa on yksi kerros'); break; }
          app.beginMaskEdit('Kerros'); m.layer = (m.layer + (k === 'BracketRight' ? 1 : n - 1)) % n; app.rebuildMasks();
          app.toast(`Kerros ${m.layer + 1}/${n} – sama paikka, vaihda väri`, 1500);
        }
        break;
      }
      case 'Tab': e.preventDefault(); document.getElementById('app').classList.toggle('clean'); setTimeout(() => { view.resize(); }, 0); break;
      case 'KeyF': actions.fullscreen(); break;
      case 'F1': e.preventDefault(); openHelp(); break;
      case 'F2': e.preventDefault(); openTuning(app); break;
      case 'Escape': closeRadial(); app.drag = null; app.selMask = null; app.emit('masks'); break;
    }
  });
  window.addEventListener('keyup', (e) => {
    app.keys.delete(e.code);
    if (e.code === 'KeyR') setShaking(false);
    if (e.code === 'Space') updateCursor();
    if (e.code === 'KeyA' && app.tiltAdj) {
      const T = app.tiltAdj; app.tiltAdj = null;
      if (!T.moved && performance.now() - T.t0 < 350) { app.tiltDeg = 0; app.toast('Purkki kohtisuoraan seinään', 1000); }
      else if (T.moved) app.toast(`Kallistus ${app.tiltDeg}° lukittu – napauta A palauttaaksesi`, 1400);
    }
  });
  window.addEventListener('blur', () => { app.tiltAdj = null; app.keys.clear(); setShaking(false); if (app.press != null) app.endStroke(performance.now()); });
  void DIST_MIN; void DIST_MAX;
}

// A card spanning two opposite corners (paint px), turned by rot.
function cardFromCorners(a, b, rot, ppc) {
  const c = Math.cos(rot), sn = Math.sin(rot), dx = b[0] - a[0], dy = b[1] - a[1];
  const lu = dx * c + dy * sn, lv = -dx * sn + dy * c;
  return { type: 'card', x: a[0] + (c * lu - sn * lv) / 2, y: a[1] + (sn * lu + c * lv) / 2, rot, wCm: Math.abs(lu) / ppc, hCm: Math.abs(lv) / ppc, liftCm: 0.6 };
}
// Stretch a card by a corner or an edge; the opposite corner / edge (d.O) stays fixed.
function stretchCard(d, p, ppc) {
  const m = d.m, c = Math.cos(m.rot), sn = Math.sin(m.rot), MIN = 3 * ppc;
  const dx = p[0] - d.O[0], dy = p[1] - d.O[1];
  let lu = dx * c + dy * sn, lv = -dx * sn + dy * c;
  if (d.kind === 'corner') {
    const su = lu < 0 ? -1 : 1, sv = lv < 0 ? -1 : 1;
    lu = su * Math.max(MIN, Math.abs(lu)); lv = sv * Math.max(MIN, Math.abs(lv));
    m.x = d.O[0] + (c * lu - sn * lv) / 2; m.y = d.O[1] + (sn * lu + c * lv) / 2;
    m.wCm = Math.abs(lu) / ppc; m.hCm = Math.abs(lv) / ppc;
  } else {
    // edges 0 top, 1 right, 2 bottom, 3 left: only that side moves
    const alongU = d.i === 1 || d.i === 3, side = d.i === 1 || d.i === 2 ? 1 : -1;
    const L = Math.max(MIN, (alongU ? lu : lv) * side);
    const ax = alongU ? c : -sn, ay = alongU ? sn : c;
    m.x = d.O[0] + ax * side * L / 2; m.y = d.O[1] + ay * side * L / 2;
    if (alongU) m.wCm = L / ppc; else m.hCm = L / ppc;
  }
}
