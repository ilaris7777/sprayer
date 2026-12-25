// Belt picker in the mission brief: which backpack cans go to the belt and which cap sits on each.
// Hardcore rule from Ilari: every cap shows how far the paint reaches with it (seconds of spray, metres of line).
//   beltPicker(career, m, { onShop(tab, colorId) }) -> { el, value() -> { pick: [inventory can ids], capPref: { colorId: capId } }, chosen }
// The runner passes value() to mountBelt via run.pick / run.capPref.
// The first choice follows the job: the colours the client asks for, at most as many as the job allows, and what the
// player took to the last job of the same type (career.d.belts[type] = { keys, caps }).
import { el } from './ui.js';
import { pickBelt, defaultCap } from './belt.js';
import { canReach, fmtMl, fmtTime, CAN_ML } from './economy.js';
import { COLOR_BY_ID, PALETTE } from '../data/palette.js';
import { CAPS } from '../data/caps.js';
import { PAINTS } from '../data/paints.js';
import { isWet } from '../data/wettools.js';

const keyOf = (g) => `${g.colorId}|${g.line}`;
const order = (id) => { const i = PALETTE.findIndex((c) => c.id === id); return i < 0 ? 999 : i; };
const cans = (ml) => (ml / CAN_ML).toFixed(1).replace('.', ',').replace(',0', '');
export const ownedCaps = (career) => CAPS.filter((c) => !isWet(c.id) && career.hasCap(c.id));
// the reach of one colour group (all its cans) with a cap
export function groupReach(g, capId) { return canReach(g.colorId, g.line, capId, g.ml); }
// how many colours belong on the belt for this job
export function beltLimit(career, m) { const c = m.constraints || {}; return Math.max(1, Math.min(career.beltSlots, Math.max(c.maxColors || 99, c.requireColors?.length || 0))); }
// the keys (colour|line) to start with: wanted colours, then the last belt of this kind of job, then the usual order
export function firstBelt(career, m, { memory = true } = {}) {
  const need = m.constraints?.requireColors || [], lim = beltLimit(career, m), have = new Set(career.canGroups().map(keyOf)), out = [];
  const add = (k) => { if (out.length < lim && have.has(k) && !out.includes(k)) out.push(k); };
  const usual = pickBelt(career, { slots: 99, prefer: need }).map((c) => `${c.colorId}|${c.line}`);
  for (const id of need) add(usual.find((k) => k.startsWith(`${id}|`)));
  const last = memory ? career.d.belts?.[m.type]?.keys || [] : []; last.forEach(add);
  if (out.length < Math.max(1, need.length, m.constraints?.minColors || 0) || !last.length) usual.forEach(add); // the last belt is respected also when it was a small one
  return out;
}

export function beltPicker(career, m, { onShop = null } = {}) {
  const c0 = m.constraints || {}, slots = career.beltSlots, prefer = c0.requireColors || [];
  const groups = career.canGroups().sort((a, b) => (prefer.includes(b.colorId) - prefer.includes(a.colorId)) || order(a.colorId) - order(b.colorId));
  const byKey = new Map(groups.map((g) => [keyOf(g), g]));
  let chosen = firstBelt(career, m), focus = chosen[0] || null, cover = false;
  const owned = ownedCaps(career), caps = {}; // key -> cap id
  for (const [k, id] of Object.entries(career.d.belts?.[m.type]?.caps || {})) if (byKey.has(k) && owned.some((c) => c.id === id)) caps[k] = id;
  const capOf = (k) => caps[k] || defaultCap(career, byKey.get(k).cans[0]);
  const firstCan = (g) => g.cans.slice().sort((a, b) => a.ml - b.ml)[0];
  const button = (cls, text, f, fn) => { const b = el('button', cls, text); b.type = 'button'; if (f) b.dataset.f = f; b.onclick = fn; return b; };

  const root = el('div', 'urad-belt');
  const head = el('div', 'urad-belt-h'), beltRow = el('div', 'urad-belt-slots'), bagT = el('small', 'urad-sub', 'Repussa. Klikkaa vyölle.'), bag = el('div', 'urad-bag'), sum = el('div', 'urad-belt-sum'), more = el('details', 'urad-cover'), reach = el('div', 'urad-reach');
  more.append(el('summary', '', 'Näytä riittävyys'), reach); more.ontoggle = () => { cover = more.open; };
  root.append(head, beltRow, bagT, bag, sum, more);

  function render() {
    const keep = root.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    const lim = c0.maxColors && c0.maxColors < slots ? c0.maxColors : 0;
    head.replaceChildren(el('b', '', `Vyöllä ${chosen.length} ${chosen.length === 1 ? 'väri' : 'väriä'}`), el('small', chosen.length > lim && lim ? 'ura-warn' : '', lim ? `Keikalla saa käyttää enintään ${lim}` : `Paikkoja ${slots}`),
      button('btn ghost small', 'Automaattinen', 'auto', () => { chosen = firstBelt(career, m, { memory: false }); focus = chosen[0] || null; render(); }),
      button('btn ghost small', 'Tyhjennä', 'clear', () => { chosen = []; focus = null; render(); }));

    beltRow.replaceChildren();
    for (let i = 0; i < Math.max(chosen.length, Math.min(slots, lim || slots)); i++) {
      const k = chosen[i], g = k && byKey.get(k);
      if (!g) { beltRow.append(el('span', 'urad-slot empty', '')); continue; }
      const c = COLOR_BY_ID[g.colorId], can = firstCan(g);
      const s = el('div', `urad-slot${focus === k ? ' on' : ''}${lim && i >= lim ? ' over' : ''}`); s.dataset.key = k; s.style.setProperty('--c', c.hex);
      const mini = el('span', 'ura-minican big'); const f = el('i'); f.style.height = `${Math.round((can.ml / CAN_ML) * 100)}%`; f.style.background = c.hex; mini.append(f);
      const x = button('urad-x', '×', `x${i}`, (e) => { e.stopPropagation(); chosen = chosen.filter((y) => y !== k); if (focus === k) focus = chosen[0] || null; render(); }); x.title = 'Pois vyöltä'; x.setAttribute('aria-label', `${c.name} pois vyöltä`);
      const sel = el('select', 'urad-cap'); sel.title = 'Cap tälle purkille'; sel.setAttribute('aria-label', `Cap: ${c.name}`); sel.dataset.f = `cap${i}`;
      for (const cp of owned) { const o = el('option', '', cp.name); o.value = cp.id; o.selected = cp.id === capOf(k); sel.append(o); }
      sel.onclick = (e) => e.stopPropagation();
      sel.onchange = () => { caps[k] = sel.value; focus = k; render(); };
      const r = groupReach(g, capOf(k));
      const tx = el('span', 'urad-slot-t'); tx.append(el('b', '', c.name), el('small', 'muted', `${g.line !== 'matte' ? `${PAINTS[g.line]?.name || g.line} · ` : ''}${g.n > 1 ? `${g.n} purkkia` : fmtMl(can.ml)}`));
      s.append(x, mini, tx, sel, el('small', 'urad-r', `${fmtTime(r.seconds)} · ${Math.round(r.metres)} m`));
      if (prefer.includes(g.colorId)) s.append(el('i', 'urad-want', 'Tilaajan väri'));
      s.onclick = () => { focus = k; render(); };
      beltRow.append(s);
    }

    // reach estimate per cap for the focused colour (all of its cans)
    reach.replaceChildren(); more.open = cover;
    const fg = focus && byKey.get(focus); more.hidden = !fg;
    if (fg) {
      const t = el('table', 'urad-rtab');
      const hr = el('tr'); ['Cap', 'Suihkua', 'Viivaa', ''].forEach((x) => hr.append(el('th', '', x))); t.append(hr);
      const mineIds = new Set(owned.map((c) => c.id));
      for (const cp of CAPS.filter((c) => !isWet(c.id) && !c.dial)) {
        const r = groupReach(fg, cp.id), mine = mineIds.has(cp.id), cur = capOf(focus) === cp.id;
        const tr = el('tr', `${mine ? 'own' : 'no'}${cur ? ' cur' : ''}`);
        tr.append(el('td', '', cp.name), el('td', '', fmtTime(r.seconds)), el('td', '', `${Math.round(r.metres)} m`), el('td', 'muted', cur ? 'valittu' : mine ? '' : 'ei omista'));
        if (mine) { tr.onclick = () => { caps[focus] = cp.id; render(); }; tr.title = 'Valitse tämä cap'; }
        t.append(tr);
      }
      reach.append(el('h5', '', `${COLOR_BY_ID[fg.colorId].name}, ${fmtMl(fg.ml)} repussa. Näin pitkälle se riittää eri capeilla:`), t);
    }

    const rest = groups.filter((g) => !chosen.includes(keyOf(g))); bag.replaceChildren(); bagT.hidden = !rest.length;
    rest.forEach((g, i) => {
      const c = COLOR_BY_ID[g.colorId], b = button('urad-bagchip', null, `bag${i}`, () => { chosen.push(keyOf(g)); focus = keyOf(g); render(); }); b.style.setProperty('--c', c.hex);
      b.append(el('i'), el('span', '', `${c.name}${g.line !== 'matte' ? ` (${PAINTS[g.line]?.name || g.line})` : ''}`), el('small', '', fmtMl(g.ml)));
      b.disabled = chosen.length >= slots; b.title = b.disabled ? 'Vyö on täynnä. Ota ensin jokin pois.' : 'Vyölle';
      bag.append(b);
    });
    if (!groups.length) bag.append(el('small', 'muted', 'Repussa ei ole maalia.'));

    // will it be enough? A line from nothing to the most the job is expected to take
    sum.replaceChildren();
    const onMl = chosen.reduce((a, k) => a + (byKey.get(k)?.ml || 0), 0), warn = (t, tab, colorId, label = 'Kauppaan') => { const p = el('p', 'ura-warn', t); if (tab && onShop) p.append(button('btn small', label, `buy${sum.children.length}`, () => onShop(tab, colorId))); sum.append(p); };
    if (m.estimateCans) {
      const [lo, hi] = m.estimateCans.map((n) => n * CAN_ML), top = Math.max(hi * 1.25, 1), g = el('div', `urad-gauge${onMl < lo ? ' low' : onMl < hi ? ' tight' : ''}`), f = el('i'), z = el('u'); f.style.width = `${Math.min(100, (onMl / top) * 100)}%`; z.style.left = `${(lo / top) * 100}%`; z.style.width = `${((hi - lo) / top) * 100}%`; g.append(f, z);
      const t = el('div', 'urad-gauge-t'); t.append(el('b', '', `Maalia vyön väreissä ${cans(onMl)} ${onMl === CAN_ML ? 'purkki' : 'purkkia'}`), el('small', '', `Arvio ${m.estimateCans[0]}–${m.estimateCans[1]} purkkia`), el('span', onMl < lo ? 'no' : onMl < hi ? 'mid' : 'urad-ok', onMl < lo ? 'Ei riitä' : onMl < hi ? 'Riittää tarkalle maalaajalle' : 'Riittää')); sum.append(t, g);
      if (onMl < lo) { if (career.totalMl() < lo) warn('Maali loppuu melko varmasti kesken.', 'maalit', chosen[0]?.split('|')[0], 'Osta maalia'); else warn('Maali loppuu kesken. Ota vyölle toinenkin väri tai osta lisää.', 'maalit', chosen[0]?.split('|')[0], 'Osta maalia'); }
    } else sum.append(el('span', 'urad-sum0', `Vyön väreissä ${fmtMl(onMl)}, koko repussa ${fmtMl(career.totalMl())}.`));
    for (const id of prefer) {
      if (!career.mlOf(id)) warn(`${COLOR_BY_ID[id].name} on tilaajan väri, ja se puuttuu repusta.`, 'maalit', id, 'Osta se');
      else if (!chosen.some((k) => k.startsWith(`${id}|`))) warn(`${COLOR_BY_ID[id].name} on tilaajan väri, eikä se ole vyöllä.`);
    }
    const nCol = new Set(chosen.map((k) => k.split('|')[0])).size;
    if (lim && nCol > lim) warn(`Vyöllä on ${nCol} väriä, mutta seinälle saa mennä enintään ${lim}.`);
    if (c0.minColors && nCol < c0.minColors) warn(`Keikka pyytää vähintään ${c0.minColors} väriä, vyöllä on ${nCol}.`, new Set(groups.map((g) => g.colorId)).size < c0.minColors ? 'maalit' : null, null, 'Osta väri');
    if ((c0.useTools || []).length && !career.d.inv.pots.some((p) => p.ml > 50)) warn('Tela ja sivellin tarvitsevat emulsiomaalia, ja sitä ei ole.', 'valineet', null, 'Osta emulsiota');
    if (keep) (root.querySelector(`[data-f="${keep}"]:not([disabled])`) || root.querySelector('.urad-bagchip:not([disabled])') || root.querySelector('[data-f=auto]'))?.focus({ preventScroll: true });
  }
  render();
  return {
    el: root,
    value() {
      const pick = chosen.map((k) => byKey.get(k)).filter(Boolean).map((g) => firstCan(g).id);
      const capPref = {}; for (const k of chosen) if (byKey.get(k)) capPref[byKey.get(k).colorId] = capOf(k);
      if (chosen.length) { const mem = (career.d.belts ||= {}); delete mem[m.type]; mem[m.type] = { keys: chosen.slice(), caps: Object.fromEntries(chosen.map((k) => [k, capOf(k)])) }; } // the newest is last; for the next job of this kind
      return { pick, capPref };
    },
    get chosen() { return chosen.slice(); },
  };
}
