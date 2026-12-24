// Extra main-menu entries registered by feature modules (js/features/).
// addMenuItem({ go: 'jam', title: 'Jam', sub: 'Kolmesta viiteen writeriä samalla seinällä', order: 50, open: () => {...} })
// Items render as throw-ups after the built-in ones (order: lower first). open() is called when chosen;
// the main menu is hidden first unless keepMenu is true.
export const MENU_EXT = [];
let rerender = null;
export function addMenuItem(item) { MENU_EXT.push(item); MENU_EXT.sort((a, b) => (a.order ?? 100) - (b.order ?? 100)); if (rerender) rerender(); }
export function bindMenuExt(fn) { rerender = fn; fn(); }
