// The found paints and caps as real tools. Every id resolves everywhere all the time (maalit-varit.js); this file decides where they are
// offered. In a career: the ones found in that career (shop tab "Tiskin alta", cap shelf, belt). In the free studio: everything that has
// been found in any career, as an own row under the palette. Nobody else ever sees them.
//   career.d.sx.paints = [colour ids this career has had]      meta flag sxPaints = the same over all careers (free studio)
import { CAPS } from '../data/caps.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { PAINTS } from '../data/paints.js';
import { CAN_PRICE, CAP_SHOP, CAN_ML, fmtMoney, fmtMl } from '../career/economy.js';
import { SHOP_TABS } from '../career/shop.js';
import { getCareer, onCareer } from '../career/state.js';
import { getMeta, metaFlag } from '../career/meta.js';
import { el } from '../career/ui.js';
import { keepOf } from './registry.js';
import { SECRET_COLORS, SECRET_CAPS, SECRET_CAN_PRICE, SECRET_CAP_SHOP, isSecretColor, setAuroraReach } from './maalit-varit.js';

Object.assign(CAN_PRICE, SECRET_CAN_PRICE); // prices for the shop, the brief and "Viimeksi vyöllä"
Object.assign(CAP_SHOP, SECRET_CAP_SHOP);

let app = null, hub = null;
const MAX = 24; // paints kept in the free studio, the oldest mixes give way
const inCareer = () => !!(hub?.runner?.active || hub?.visible);
export const paintsOf = (career) => career?.d.sx?.paints || [];
export const paintsEver = () => (getMeta().flags.sxPaints || []).filter((id) => COLOR_BY_ID[id]);
export const capFound = (cap, career) => (career ? !!career.d.secrets[cap.secret] || career.hasCap(cap.id) : !!getMeta().secrets[cap.secret]);
// a paint has been in the player's hands: remember it for the shop tab and for the free studio
export function knowPaints(career, ids) {
  const k = keepOf(career), list = (k.paints ||= []), ever = paintsEver(); let more = false;
  for (const id of ids) { if (!isSecretColor(id)) continue; if (!list.includes(id)) list.push(id); if (!ever.includes(id)) { ever.push(id); more = true; } }
  while (list.length > MAX) list.splice(list.findIndex((id) => COLOR_BY_ID[id].secret === 'pohjasakka'), 1);
  while (ever.length > MAX) { const i = ever.findIndex((id) => COLOR_BY_ID[id].secret === 'pohjasakka'); ever.splice(i < 0 ? 0 : i, 1); }
  if (more) metaFlag('sxPaints', ever);
}

// ---------- the shop: a tab that exists only when there is something under the counter ----------
const TAB = { id: 'tiski', name: 'Tiskin alta', render(body, career, refresh) {
  body.append(el('p', 'muted small', 'Näitä ei ole hinnastossa. Myyjä nostaa ne tiskille, kun muita ei näy.'));
  const list = el('div', 'ura-toollist sxm-list'); body.append(list);
  for (const id of paintsOf(career)) {
    const c = COLOR_BY_ID[id], own = career.cansOf(id), row = el('div', `ura-toolrow${own.length ? ' own' : ''}`), dot = el('i', 'sxm-can'), tx = el('div'), p = career.priceCans(id, c.type, 1);
    dot.style.setProperty('--c', c.id === 'ss-revontuli' ? 'linear-gradient(160deg, #3df29a, #38b9f2 45%, #7f7bff 70%, #c05cf0)' : c.hex);
    tx.append(el('b', '', c.name), el('small', 'muted', PAINTS[c.type].name === c.name ? PAINTS[c.type].note : `${PAINTS[c.type].name}: ${PAINTS[c.type].note}`));
    const b = el('button', 'btn small accent', `Osta 1 · ${fmtMoney(p)}`); b.type = 'button'; b.dataset.id = id; b.disabled = !career.canAfford(p);
    b.onclick = () => { if (career.buyCans(id, c.type, 1)) refresh(); };
    row.append(dot, tx, el('span', 'ura-capown', own.length ? `repussa ${own.length}, ${fmtMl(own.reduce((a, k) => a + Math.min(CAN_ML, k.ml), 0))}` : ''), b); list.append(row);
  }
} };

// ---------- which lists are open right now ----------
export function sync() {
  const career = inCareer() ? getCareer() : null, on = SECRET_CAPS.filter((c) => (inCareer() ? career && capFound(c, career) : capFound(c, null)));
  let caps = false; for (const c of SECRET_CAPS) { const i = CAPS.indexOf(c), want = on.includes(c); if (want === i >= 0) continue; caps = true; if (want) CAPS.push(c); else CAPS.splice(i, 1); }
  const c = getCareer(), i = SHOP_TABS.indexOf(TAB), shelf = paintsOf(c).length > 0; if (shelf && i < 0) SHOP_TABS.push(TAB); else if (!shelf && i >= 0) SHOP_TABS.splice(i, 1);
  row(career);
  if (caps && app?.can) app.emit('belt'); // the cap strip draws itself again
}
// the row under the palette: in a job the cans of the own backpack, in the free studio everything that has ever been found
let drawn = '';
function row(career) {
  const box = typeof document !== 'undefined' && document.querySelector?.('#palette'); if (!box?.append) return;
  const ids = career ? [...new Set(career.canGroups().map((g) => g.colorId).filter(isSecretColor))] : app?.lesson ? [] : paintsEver(), key = ids.join(' ');
  let fam = box.querySelector('.sxm-fam');
  if (key !== drawn || (ids.length && !fam)) {
    drawn = key; fam?.remove(); fam = null;
    if (ids.length) {
      fam = el('div', `fam sxm-fam${ids.length > 4 ? ' wide' : ''}`); fam.append(el('span', '', 'Löydetyt'));
      for (const id of ids) { const c = COLOR_BY_ID[id], b = el('button', `sw ${c.type}`); b.type = 'button'; b.dataset.id = id; b.title = `${c.name} · ${c.code}`; b.setAttribute('aria-label', c.name); b.style.background = b.style.color = c.hex; b.onclick = () => app.setColor(id); fam.append(b); }
      box.append(fam);
    }
  }
  if (fam) { const id = app.wetTool ? app.wetRef().colorId : app.can?.colorId; for (const b of fam.querySelectorAll('.sw')) b.setAttribute('aria-pressed', b.dataset.id === id); }
}

export function initTools(a, h) {
  app = a; hub = h;
  // Revontuli: the length of the line that is being sprayed right now, counted once per new point
  let cur = null, at = 0, cm = 0;
  setAuroraReach(() => {
    const s = app.slog?.cur; if (!s?.pts || app.press == null) return 0;
    if (s !== cur || s.pts.length < at) { cur = s; at = 1; cm = 0; }
    for (; at < s.pts.length; at++) { const p = s.pts[at - 1], q = s.pts[at]; cm += Math.hypot(q[0] - p[0], q[1] - p[1]); }
    return cm;
  });
  onCareer((career) => {
    career.on('inv', () => { const ids = new Set(paintsOf(career)), fresh = career.d.inv.cans.map((c) => c.colorId).filter((id) => isSecretColor(id) && !ids.has(id)); if (fresh.length) knowPaints(career, fresh); });
    career.on('secret', () => sync());
  });
  hub.onRender?.(() => sync());
  app.on((w) => { if (w === 'belt' || w?.career) sync(); });
  if (typeof MutationObserver !== 'undefined' && hub.root?.nodeType) new MutationObserver(() => { sync(); if (!hub.visible && !hub.runner.active) app.emit('belt'); }).observe(hub.root, { attributes: true, attributeFilter: ['hidden'] }); // the map opened or closed
  sync();
}
export { SECRET_COLORS };
