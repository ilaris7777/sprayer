// One busy veil above everything: app.busy('Rakennetaan seinää…') and app.idle().
//   const done = app.busy('Valmistellaan tehtävää…'); try { await work(); } finally { done(); }
// busy() returns its own end function, app.idle() ends the latest one. Calls nest: the newest text shows
// and the veil leaves when the last one ends. It takes every click and key at once, so a second click does
// nothing, but it becomes visible only after 300 ms (css/base.css, #busy): quick work never flashes.
// The veil is a popover, so it sits above the menu, the career map and open dialogs. A dialog that opens
// during the wait (a question, a story scene) comes above it and stays usable.
// Building a wall drives it through the { loading } events; the first wall loads quietly behind the menu.
const STUCK_MS = 25000; // after this Esc lifts the veil: the player is never locked out

// let the browser paint the pressed button and the veil before heavy work (never hangs in a hidden tab)
export const nextPaint = () => new Promise((res) => {
  const t = setTimeout(res, 90);
  requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); res(); }, 0));
});

export function createBusy(app) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const veil = el('div'); veil.id = 'busy'; veil.setAttribute('role', 'status');
  const box = el('div', 'bz'), label = el('p');
  box.append(el('div', 'spin'), label, el('small', '', 'Vielä hetki, iso seinä vie aikaa.'));
  veil.append(box); veil.popover = 'manual'; document.body.append(veil);

  const stack = [];
  let open = false, held = 0, since = 0, ended = -1e9, seen = false;
  let earlier = new Set();           // dialogs that were already open under the veil
  let pressed = null, pressT = -1e9, marked = null;

  function sync() {
    const on = stack.length > 0 && !held, now = performance.now();
    if (on) label.textContent = stack[stack.length - 1].text;
    if (on === open) return;
    open = on;
    document.body.classList.toggle('busy', on);
    if (on) {
      const same = seen && now - ended < 600; // a wait in several parts stays one wait, without a blink
      if (!same) since = now;
      veil.classList.toggle('now', same);
      earlier = new Set(document.querySelectorAll('dialog[open]'));
      try { veil.showPopover(); } catch { /* old browser: the stage loader still shows */ }
      if (pressed?.isConnected && now - pressT < 1500) { marked = pressed; marked.classList.add('working'); marked.setAttribute('aria-busy', 'true'); }
    } else {
      ended = now; seen = now - since > 300;
      try { veil.hidePopover(); } catch { /* not open */ }
      if (marked) { marked.classList.remove('working'); marked.removeAttribute('aria-busy'); marked = null; }
      pressed = null;
    }
  }
  function busy(text = 'Hetki…') {
    const entry = { text }; stack.push(entry); sync();
    return () => { const i = stack.indexOf(entry); if (i >= 0) { stack.splice(i, 1); sync(); } };
  }
  const idle = () => { stack.pop(); sync(); };
  // a question to the player pauses the veil (confirmDlg)
  const hold = () => { held++; sync(); seen = false; let done = false; return () => { if (!done) { done = true; held--; sync(); } }; };

  // only real input is stopped: the game's own calls go on
  const stop = (e) => {
    if (e.type === 'click') { const b = e.target.closest?.('button, [role=button]'); if (b && !open) { pressed = b; pressT = performance.now(); } }
    if (!open || !e.isTrusted) return;
    const d = e.target.closest?.('dialog[open]');
    if (d && !earlier.has(d)) return;
    e.stopImmediatePropagation();
    if (e.type === 'keydown') {
      if (e.key === 'Escape' && performance.now() - since > STUCK_MS) { stack.length = 0; sync(); }
      if (/^F\d+$/.test(e.key) || ((e.ctrlKey || e.metaKey) && !/^[szy01+-]$/i.test(e.key))) return; // reload and the like
    }
    e.preventDefault();
  };
  for (const t of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'keydown']) window.addEventListener(t, stop, true);

  const walls = []; let first = true;
  app.on((w) => {
    if (!w || typeof w !== 'object' || !('loading' in w)) return;
    if (w.loading) { walls.push(first ? null : busy('Rakennetaan seinää…')); first = false; } else walls.shift()?.();
  });

  app.busy = busy; app.idle = idle; app.isBusy = () => open;
  return { busy, idle, hold };
}
