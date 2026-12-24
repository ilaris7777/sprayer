// Extra main-menu entries registered by feature modules (js/features/).
// addMenuItem({ go: 'jam', title: 'Jam', sub: 'Kolmesta viiteen writeriä samalla seinällä', order: 50, open: () => {...} })
// Items render as throw-ups after the built-in ones (order: lower first). open() is called when chosen;
// the main menu is hidden first unless keepMenu is true.
export const MENU_EXT = [];
let rerender = null;
export function addMenuItem(item) { MENU_EXT.push(item); MENU_EXT.sort((a, b) => (a.order ?? 100) - (b.order ?? 100)); if (rerender) rerender(); }
export function bindMenuExt(fn) { rerender = fn; fn(); }
// Optional item fields for the menu layout (viimeistely): group: 'hero' | 'main' | 'more', badge: short tape label.
// Without a group the entry is placed by its id and title: Ura goes to the hero slot, battles, jams and
// tournaments next to Maalaa / Opetus / Battle, everything else to the smaller row.
export const BUILTIN_GROUP = { free: 'main', learn: 'main', battle: 'main', gallery: 'more' };
export function menuGroup(m) {
  if (m.group === 'hero' || m.group === 'main' || m.group === 'more') return m.group;
  const s = `${m.go || ''} ${m.title || ''}`.toLowerCase();
  if (/(^|\s)ura(polku)?(\s|$)/.test(s)) return 'hero';
  if (/jam|turnaus|battle|kisa|haaste/.test(s)) return 'main';
  return 'more';
}
// Group containers inside the menu nav, created once; built-in throw-ups move into theirs.
export function menuGroups(nav) {
  const out = {};
  for (const g of ['hero', 'main', 'more']) {
    let host = nav.querySelector(`:scope > .mgrp[data-group=${g}]`);
    if (!host) { host = document.createElement('div'); host.className = `mgrp ${g}`; host.dataset.group = g; nav.append(host); }
    out[g] = host;
  }
  for (const b of nav.querySelectorAll(':scope > .throw[data-go]')) (out[BUILTIN_GROUP[b.dataset.go]] || out.more).append(b);
  return out;
}
