// Belt picker in the mission brief (builder D): choose which backpack cans and
// which cap on each go to the belt. Hardcore rule from Ilari: every cap shows how
// far the paint reaches with it (seconds of spray, metres of line).
//   beltPicker(career, m) -> { el, value() -> { pick: [inventory can ids], capPref: { colorId: capId } } }
// The runner passes value() to mountBelt via run.pick / run.capPref.
import { el } from './ui.js';
import { pickBelt, defaultCap } from './belt.js';
import { canReach, fmtMl, fmtTime, CAN_ML } from './economy.js';
import { COLOR_BY_ID, PALETTE } from '../data/palette.js';
import { CAPS } from '../data/caps.js';
import { PAINTS } from '../data/paints.js';
import { isWet } from '../data/wettools.js';

const keyOf = (g) => `${g.colorId}|${g.line}`;
const order = (id) => { const i = PALETTE.findIndex((c) => c.id === id); return i < 0 ? 999 : i; };
export const ownedCaps = (career) => CAPS.filter((c) => !isWet(c.id) && career.hasCap(c.id));
// the reach of one colour group (all its cans) with a cap
export function groupReach(g, capId) { return canReach(g.colorId, g.line, capId, g.ml); }

export function beltPicker(career, m) {
  const slots = career.beltSlots, prefer = m.constraints?.requireColors || [];
  const groups = career.canGroups().sort((a, b) => (prefer.includes(b.colorId) - prefer.includes(a.colorId)) || order(a.colorId) - order(b.colorId));
  const byKey = new Map(groups.map((g) => [keyOf(g), g]));
  const auto = () => pickBelt(career, { slots, prefer }).map((c) => `${c.colorId}|${c.line}`);
  let chosen = auto(), focus = chosen[0] || null;
  const caps = {}; // key -> cap id
  const capOf = (k) => caps[k] || defaultCap(career, byKey.get(k).cans[0]);
  const firstCan = (g) => g.cans.slice().sort((a, b) => a.ml - b.ml)[0];

  const root = el('div', 'urad-belt');
  const head = el('div', 'urad-belt-h'), beltRow = el('div', 'urad-belt-slots'), bag = el('div', 'urad-bag'), reach = el('div', 'urad-reach'), sum = el('div', 'urad-belt-sum');
  root.append(head, beltRow, reach, el('small', 'urad-sub', 'Repussa, klikkaa vyölle'), bag, sum);

  function render() {
    head.replaceChildren();
    head.append(el('b', '', `Vyö ${chosen.length}/${slots}`));
    const reset = el('button', 'btn ghost small', 'Automaattinen'); reset.type = 'button';
    reset.onclick = () => { chosen = auto(); focus = chosen[0] || null; render(); };
    const clear = el('button', 'btn ghost small', 'Tyhjennä'); clear.type = 'button';
    clear.onclick = () => { chosen = []; focus = null; render(); };
    head.append(reset, clear);

    beltRow.replaceChildren();
    for (let i = 0; i < slots; i++) {
      const k = chosen[i], g = k && byKey.get(k);
      if (!g) { beltRow.append(el('span', 'urad-slot empty', '')); continue; }
      const c = COLOR_BY_ID[g.colorId], can = firstCan(g);
      const s = el('div', `urad-slot${focus === k ? ' on' : ''}`); s.dataset.key = k; s.style.setProperty('--c', c.hex);
      const mini = el('span', 'ura-minican big'); const f = el('i'); f.style.height = `${Math.round((can.ml / CAN_ML) * 100)}%`; f.style.background = c.hex; mini.append(f);
      const x = el('button', 'urad-x', '×'); x.type = 'button'; x.title = 'Pois vyöltä';
      x.onclick = (e) => { e.stopPropagation(); chosen = chosen.filter((y) => y !== k); if (focus === k) focus = chosen[0] || null; render(); };
      const sel = el('select', 'urad-cap'); sel.title = 'Cap tälle purkille';
      for (const cp of ownedCaps(career)) { const o = el('option', '', cp.name); o.value = cp.id; o.selected = cp.id === capOf(k); sel.append(o); }
      sel.onclick = (e) => e.stopPropagation();
      sel.onchange = () => { caps[k] = sel.value; focus = k; render(); };
      const r = groupReach(g, capOf(k));
      s.append(x, mini, el('b', '', c.name), el('small', 'muted', `${PAINTS[g.line]?.name || g.line} · ${g.n > 1 ? `${g.n} purkkia` : fmtMl(can.ml)}`), sel, el('small', 'urad-r', `${fmtTime(r.seconds)} · ${Math.round(r.metres)} m`));
      s.onclick = () => { focus = k; render(); };
      beltRow.append(s);
    }

    // reach estimate per cap for the focused colour (all of its cans)
    reach.replaceChildren();
    const fg = focus && byKey.get(focus);
    if (fg) {
      const t = el('table', 'urad-rtab');
      const hr = el('tr'); ['Cap', 'Suihkua', 'Viivaa', ''].forEach((x) => hr.append(el('th', '', x))); t.append(hr);
      const owned = new Set(ownedCaps(career).map((c) => c.id));
      for (const cp of CAPS.filter((c) => !isWet(c.id) && !c.dial)) {
        const r = groupReach(fg, cp.id), mine = owned.has(cp.id), cur = capOf(focus) === cp.id;
        const tr = el('tr', `${mine ? 'own' : 'no'}${cur ? ' cur' : ''}`);
        tr.append(el('td', '', cp.name), el('td', '', fmtTime(r.seconds)), el('td', '', `${Math.round(r.metres)} m`), el('td', 'muted', cur ? 'valittu' : mine ? '' : 'ei omista'));
        if (mine) { tr.onclick = () => { caps[focus] = cp.id; render(); }; tr.title = 'Valitse tämä cap'; }
        t.append(tr);
      }
      reach.append(el('h5', '', `Riittävyys: ${COLOR_BY_ID[fg.colorId].name}, ${fmtMl(fg.ml)} repussa`), t);
    }

    bag.replaceChildren();
    const rest = groups.filter((g) => !chosen.includes(keyOf(g)));
    for (const g of rest) {
      const c = COLOR_BY_ID[g.colorId], b = el('button', 'urad-bagchip'); b.type = 'button'; b.style.setProperty('--c', c.hex);
      b.append(el('i'), el('span', '', `${c.name}${g.line !== 'matte' ? ` (${PAINTS[g.line]?.name || g.line})` : ''}`), el('small', '', fmtMl(g.ml)));
      b.disabled = chosen.length >= slots; b.title = b.disabled ? 'Vyö on täynnä. Ota ensin jokin pois.' : 'Vyölle';
      b.onclick = () => { chosen.push(keyOf(g)); focus = keyOf(g); render(); };
      bag.append(b);
    }
    if (!rest.length) bag.append(el('small', 'muted', groups.length ? 'Kaikki värit ovat vyöllä.' : 'Repussa ei ole maalia.'));

    sum.replaceChildren();
    const onMl = chosen.reduce((a, k) => a + (byKey.get(k)?.ml || 0), 0);
    sum.append(el('span', '', `Vyön väreissä ${fmtMl(onMl)} · koko repussa ${fmtMl(career.totalMl())}`));
    if (m.estimateCans) {
      const need = m.estimateCans[0] * CAN_ML;
      sum.append(el('span', onMl < need ? 'ura-warn' : 'urad-ok', onMl < need ? `Arvio ${m.estimateCans[0]}–${m.estimateCans[1]} purkkia. Maali voi loppua kesken.` : `Arvio ${m.estimateCans[0]}–${m.estimateCans[1]} purkkia. Riittää.`));
    }
    for (const id of prefer) {
      if (!career.mlOf(id)) sum.append(el('p', 'ura-warn', `${COLOR_BY_ID[id].name} puuttuu repusta. Osta se ennen keikkaa.`));
      else if (!chosen.some((k) => k.startsWith(`${id}|`))) sum.append(el('p', 'ura-warn', `Tilaajan väri ${COLOR_BY_ID[id].name} ei ole vyöllä.`));
    }
    const max = m.constraints?.maxColors;
    if (max && chosen.length > max) sum.append(el('small', 'muted', `Saat käyttää enintään ${max} väriä. Ylimääräiset saa olla vyöllä.`));
  }
  render();
  return {
    el: root,
    value() {
      const pick = chosen.map((k) => byKey.get(k)).filter(Boolean).map((g) => firstCan(g).id);
      const capPref = {}; for (const k of chosen) if (byKey.get(k)) capPref[byKey.get(k).colorId] = capOf(k);
      return { pick, capPref };
    },
    get chosen() { return chosen.slice(); },
  };
}
