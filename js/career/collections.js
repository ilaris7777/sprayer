// Collections: small things that gather while the career goes on, with a notebook tab "Kokoelmat".
//   career.d.coll[set][item] = timestamp   sets: seinat, varit, capit, ihmiset (filled by people.js), writerit, kahvit, loydot (kaupunki/loydot.js)
//   career.d.coll.meta = { v, got: { 'seinat-5': result count }, titles: [id], title, stickers: [id], find, cup (result counts of the latest), seen }
// Nothing here is needed for progress. A result brings at most one find and one present; what waits comes with the next ones, so an old save opens slowly.
// Condition: { coll: { loydot: 6 } } (at least). Helpers: collect, collCount, titleNow, addTitle, dropChance.
import { bestScore } from './streak.js'; // also first in line on a result, so that a personal best is known here
import { registerCond, now } from './cond.js';
import { onCareer } from './state.js';
import { giveItem } from './effects.js';
import { fill } from './text.js';
import { MISSIONS } from './missions.js';
import { DISTRICTS, DISTRICT_BY_ID } from './world.js';
import { PALETTE, COLOR_BY_ID } from '../data/palette.js';
import { CAPS, CAP_BY_ID } from '../data/caps.js';
import { registerTab } from './notebook.js';
import { el, portrait } from './ui.js';
import { clockOf, weekday } from './clock.js';
import { record } from './rivalmem.js';
import { RIVAL_IDS } from './kaupunki/kilpailijat.js';
import { FINDS, FIND_BY_ID, CUPS, SETS, SET_BY_ID, STICKERS, TITLES } from './kaupunki/loydot.js';
import { say, luck, pickBy, painted, doneList, KNOWN_SPOTS, spotName, districtOf, districtOpen, nameOf, pts } from './kaupunki/apu.js';

export const FAMILIES = PALETTE.reduce((o, c) => { (o[c.family] ||= []).push(c.id); return o; }, {});
const CAP_IDS = CAPS.map((c) => c.id).filter((id) => id !== 'universal');
const ITEMS = { seinat: KNOWN_SPOTS, varit: PALETTE.map((c) => c.id), capit: CAP_IDS, ihmiset: null, writerit: RIVAL_IDS, kahvit: CUPS.map((c) => c.id), loydot: FINDS.map((f) => f.id) };
export function collOf(career) { const c = (career.d.coll ||= {}), m = (c.meta ||= {}); m.got ||= {}; m.titles ||= []; m.stickers ||= []; return c; }
export const has = (career, set, id) => !!career?.d.coll?.[set]?.[id];
export function collect(career, set, id) { // true when it is new
  const s = (collOf(career)[set] ||= {}); if (s[id] || (ITEMS[set] && !ITEMS[set].includes(id))) return false;
  s[id] = now().getTime(); career.emit('coll', { set, id }); return true;
}
export const collItems = (career, set) => { const s = career?.d.coll?.[set] || {}; return ITEMS[set] ? ITEMS[set].filter((id) => s[id]) : Object.keys(s); };
const familyDone = (career, f) => FAMILIES[f].every((id) => has(career, 'varit', id));
export const collCount = (career, set) => (set === 'varit' ? Object.keys(FAMILIES).filter((f) => familyDone(career, f)).length : collItems(career, set).length);
const totalOf = (set) => SET_BY_ID[set].steps.at(-1).n;
registerCond('coll', (v, c) => Object.entries(v).every(([set, n]) => collCount(c, set) >= n), () => 'Kokoelma on vielä kesken');

// ---------- titles under the tag ----------
export function addTitle(career, id) { const m = collOf(career).meta; if (!TITLES[id] || m.titles.includes(id)) return false; m.titles.push(id); m.title ??= id; return true; }
export const titleNow = (career) => TITLES[career?.d.coll?.meta?.title] || '';

// ---------- after every job ----------
let app = null; // the studio knows which colours the hand really used (none in the Node tests: out.colors)
const colorsOf = (out) => out.colors || out.res?.extra?.colors || app?.stats?.colors || [];
const WITH_RAAMI = ['tentti', 'mentori', 'apurina', 'harjoitus'];
const GAP = 4, PITY = 13; // at least this many results between two finds, and one for sure after a long dry spell
export function dropChance(career, out) {
  if (!painted(out.m) || out.res?.unfinished) return 0;
  const k = clockOf(career), since = k.n - (collOf(career).meta.find || 0), ms = career.ms(out.m.id);
  if (since < GAP) return 0; if (since >= PITY) return 1;
  const first = out.ok && (ms.done || 0) <= 1 && !ms.fails, best = !!k.last?.pb;
  return Math.min(0.2, 0.08 * (out.ok ? 1 : 0.6) * (first || best ? 1.5 : 1) * (weekday(career) === 0 ? 1.25 : 1));
}
function drop(career, out) {
  const k = clockOf(career), m = collOf(career).meta, own = FINDS.filter((f) => f.d === out.m.district && !has(career, 'loydot', f.id));
  const near = FINDS.filter((f) => !has(career, 'loydot', f.id) && districtOpen(career, f.d)), list = own.length ? own : near;
  if (list.length && luck(career, 'löytö', k.n) < dropChance(career, out) * (own.length ? 1 : 0.6)) { const f = pickBy(list, luck(career, 'mikä', k.n)); collect(career, 'loydot', f.id); m.find = k.n; return { set: 'loydot', it: f }; }
  const raami = out.m.giver === 'raami' || (WITH_RAAMI.includes(out.m.type) && (out.m.giver || 'raami') === 'raami'), cups = CUPS.filter((c) => !has(career, 'kahvit', c.id)), left = cups.filter((c) => !c.last);
  if (!raami || !out.ok || out.res?.unfinished || !cups.length || k.n - (m.cup || 0) < 5 || k.n - (m.find || 0) < 2) return null;
  if (!left.length && career.rel('raami') < 3) return null;
  if (luck(career, 'kuppi', k.n) > 0.24) return null;
  const c = left.length ? pickBy(left, luck(career, 'muki', k.n)) : cups[0]; collect(career, 'kahvit', c.id); m.cup = k.n; return { set: 'kahvit', it: c };
}
function dues(career) { // presents that are earned but not given: whole sets first, then steps, districts and colour families
  const got = collOf(career).meta.got, out = [];
  for (const S of SETS) { const n = collCount(career, S.id); for (const s of S.steps) if (n >= s.n && !got[`${S.id}-${s.n}`]) out.push({ key: `${S.id}-${s.n}`, S, ...s, w: s.title ? 0 : 1 }); }
  for (const d of DISTRICTS) if (STICKERS[d.id] && !got[`alue-${d.id}`] && FINDS.filter((f) => f.d === d.id).every((f) => has(career, 'loydot', f.id))) out.push({ key: `alue-${d.id}`, sticker: d.id, w: 2, head: `Kaikki neljä löytöä kaupunginosasta ${d.name}` });
  for (const f of Object.keys(FAMILIES)) if (!got[`vari-${f}`] && familyDone(career, f)) out.push({ key: `vari-${f}`, w: 3, head: `Väriperhe ${f} on käytetty läpi`, gift: { can: FAMILIES[f][Math.min(1, FAMILIES[f].length - 1)], n: 1 } });
  return out.sort((a, b) => a.w - b.w);
}
function give(career, out, p) {
  const m = collOf(career).meta, parts = []; m.got[p.key] = clockOf(career).n;
  if (p.title && addTitle(career, p.title)) parts.push(`Lisänimesi on nyt ”${TITLES[p.title]}”.`);
  if (p.sticker && !m.stickers.includes(p.sticker)) { m.stickers.push(p.sticker); parts.push(`Muistikirjan kanteen tuli tarra ”${STICKERS[p.sticker].name}”.`); }
  if (p.gift) { const t = giveItem(career, p.gift); if (t) { (out.items ||= []).push(t); parts.push(`Repussa odottaa ${t}.`); } }
  say(out, { p: p.w === 3 ? 6 : 8, cls: 'set', text: `${p.head || (p.title ? `Kokoelma valmis: ${p.S.name}` : `Kokoelmassa ${p.n} ${p.S.what}`)}. ${parts.join(' ')}` });
}
const nameIn = (it, career) => fill(it.name, career);
function findCard(career, { set, it }) {
  const c = el('div', `urk-find ${set}`), t = el('div'); c.style.setProperty('--c', set === 'loydot' ? DISTRICT_BY_ID[it.d]?.color : '#e2d09e');
  t.append(el('small', '', set === 'loydot' ? `Löytö: ${DISTRICT_BY_ID[it.d]?.name || ''}` : 'Raamin kahvikuppi'), el('b', '', nameIn(it, career)), el('p', '', fill(it.text, career)));
  c.append(drawing(it.pic), t, el('i', '', `${collCount(career, set)}/${totalOf(set)}`)); return c;
}
function onResult(career, out) {
  const m = out.m, paint = painted(m);
  if (paint && !out.res?.unfinished) for (const id of colorsOf(out)) collect(career, 'varit', id);
  for (const id of out.use?.worn || []) collect(career, 'capit', id);
  if (paint && out.ok && m.spot) collect(career, 'seinat', m.spot);
  for (const id of RIVAL_IDS) if (record(career, id).w) collect(career, 'writerit', id);
  const found = drop(career, out); if (found) say(out, { p: 9, get node() { return findCard(career, found); }, text: `${nameIn(found.it, career)}. ${fill(found.it.text, career)}`, find: found.it.id });
  const list = dues(career), p = found ? list.find((x) => (x.S?.id || 'loydot') === found.set) : list[0]; if (p) give(career, out, p);
}
function backfill(career) { // an old save: what the finished missions already tell
  const m = collOf(career).meta; if (m.v) return; m.v = 1;
  for (const x of doneList(career)) { if (painted(x) && x.spot) collect(career, 'seinat', x.spot); if (x.type === 'battle' && !x.rivalOf && x.params?.rival) collect(career, 'writerit', x.params.rival); }
}
onCareer((career) => { backfill(career); career.on('result', (out) => onResult(career, out)); career.on('streak', ({ n }) => { if (n >= 12) addTitle(career, 'sarja'); }); });

// ---------- drawings ----------
const NS = 'http://www.w3.org/2000/svg';
function svg(size, cls, add) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${size} ${size}`); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); const path = (d, at) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); for (const [k, v] of Object.entries(at)) p.setAttribute(k, v); s.append(p); }; add(path); return s; }
export const drawing = ([shape, color, line]) => svg(24, 'urk-draw', (path) => { path(shape, { fill: color, transform: 'translate(.9 .7)', class: 'f' }); path(line, { class: 'l' }); });
export const sticker = (id) => { const { layers, name } = STICKERS[id], s = svg(64, 'urk-sticker', (path) => { path(layers[0][0], { fill: '#fff', stroke: '#fff', 'stroke-width': 9, 'stroke-linejoin': 'round' }); for (const [d, f, st, w] of layers) path(d, { fill: f || 'none', stroke: st || 'none', 'stroke-width': w || 0, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }); }); s.setAttribute('data-id', id); s.setAttribute('aria-hidden', 'false'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `Tarra: ${name}`); return s; };

// ---------- the tab ----------
const SLOTS = [[77, 20, 9, 74], [12, 73, -12, 66], [59, 74, 6, 70], [89, 66, -7, 66], [11, 25, 8, 62], [36, 80, 14, 60], [44, 19, -9, 58], [74, 50, -14, 58], [27, 20, 5, 52], [60, 24, -4, 50], [90, 38, 12, 52], [24, 55, -6, 46], [50, 88, 9, 46]]; // x %, y %, turn, size
function cover(career) {
  const m = collOf(career).meta, c = el('div', 'urk-cover'), lab = el('div', 'urk-coverlab'); c.append(el('i', 'urk-spiral'));
  m.stickers.filter((id) => STICKERS[id]).forEach((id, i) => { const [x, y, r, w] = SLOTS[i % SLOTS.length], s = sticker(id); s.style.cssText = `left:${x}%;top:${y}%;width:${w}px;height:${w}px;--r:${r}deg`; c.append(s); });
  lab.append(el('b', '', career.tag), el('small', '', titleNow(career) || 'muistikirja')); c.append(lab); return c;
}
function titles(career, refresh) {
  const m = collOf(career).meta, box = el('div', 'urk-titles'); box.append(el('h4', '', 'Lisänimi tagin alle'));
  if (!m.titles.length) { box.append(el('p', 'muted', 'Täysi kokoelma antaa lisänimen. Se näkyy tagisi alla kartalla ja muistikirjan kannessa.')); return box; }
  const row = el('div', 'urk-chips'), chip = (id, text) => { const b = el('button', `urk-chip pick${(m.title || null) === id ? ' on' : ''}`, text); b.type = 'button'; b.setAttribute('aria-pressed', String((m.title || null) === id)); b.onclick = () => { m.title = id; career.save(); showTitle(career); refresh(); }; row.append(b); };
  for (const id of m.titles) chip(id, TITLES[id]); chip(null, 'Pelkkä tagi'); box.append(row); return box;
}
const giftText = (g) => (g.can ? `${g.n} × ${COLOR_BY_ID[g.can]?.name}` : `${g.n} × ${CAP_BY_ID[g.cap]?.name}`);
const stepText = (s) => [s.title && `lisänimi ”${TITLES[s.title]}”`, s.gift && giftText(s.gift), s.sticker && 'tarra kanteen'].filter(Boolean).join(' ja ');
function setCard(career, id, body, cls = '') {
  const S = SET_BY_ID[id], n = collCount(career, id), total = totalOf(id), next = S.steps.find((s) => n < s.n), c = el('section', `urk-set ${id} ${cls}${next ? '' : ' full'}`), h = el('header'), bar = el('span', 'urk-setbar'), i = el('i');
  h.append(el('b', '', S.name), el('span', '', `${Math.min(n, total)}/${total}`)); i.style.width = `${Math.min(100, (n / total) * 100)}%`; bar.append(i);
  for (const s of S.steps) { const t = el('u', n >= s.n ? 'on' : ''); t.style.left = `${(s.n / total) * 100}%`; t.title = `${s.n}: ${stepText(s)}`; bar.append(t); }
  c.append(h, bar, el('small', 'urk-next', next ? `Kun koossa on ${next.n}: ${stepText(next)}` : 'Täynnä. Hieno juttu.'), body); return c;
}
function gallery(career, list, set) { // tiles of drawings with one story under them
  const wrap = el('div', 'urk-gal'), row = el('div', 'urk-tiles'), info = el('p', 'urk-story'), got = list.filter((x) => has(career, set, x.id)), newest = got.slice().sort((a, b) => career.d.coll[set][b.id] - career.d.coll[set][a.id])[0];
  const show = (x, b) => { row.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); b?.classList.add('on'); info.replaceChildren(...(x ? [el('b', '', nameIn(x, career)), document.createTextNode(` ${fill(x.text, career)}`)] : [document.createTextNode(set === 'kahvit' ? 'Kaapissa on vielä tilaa.' : 'Vielä hukassa. Joku kaipaa tätäkin.')])); };
  let first = null, group = null, gid = null;
  for (const x of list) {
    if (x.d && x.d !== gid) { gid = x.d; group = el('div', 'urk-dist'); group.style.setProperty('--c', DISTRICT_BY_ID[gid].color); group.append(el('small', '', DISTRICT_BY_ID[gid].name)); row.append(group); }
    const ok = has(career, set, x.id), b = el('button', `urk-tile${ok ? '' : ' no'}`); b.type = 'button'; b.append(ok ? drawing(x.pic) : el('span', '', '?')); b.setAttribute('aria-label', ok ? nameIn(x, career) : 'Vielä löytämättä');
    b.onclick = b.onfocus = () => show(ok ? x : null, b); (group || row).append(b); if (x === newest) first = [x, b];
  }
  wrap.append(row, info); show(...(first || [null, null])); return wrap;
}
function wallsBody(career) { const w = el('div', 'urk-walls'); for (const d of DISTRICTS) { const list = KNOWN_SPOTS.filter((s) => districtOf(s) === d.id); if (!list.length) continue; const g = el('div', 'urk-wall'); g.style.setProperty('--c', d.color); g.append(el('small', '', d.name)); for (const s of list) g.append(el('span', has(career, 'seinat', s) ? 'on' : '', spotName(s))); w.append(g); } return w; }
function colorsBody(career) { const w = el('div', 'urk-fams'); for (const [f, ids] of Object.entries(FAMILIES)) { const g = el('div', `urk-fam${familyDone(career, f) ? ' on' : ''}`), row = el('span'); for (const id of ids) { const s = el('i', has(career, 'varit', id) ? 'on' : ''); s.style.setProperty('--c', COLOR_BY_ID[id].hex); s.title = COLOR_BY_ID[id].name; row.append(s); } g.append(row, el('small', '', f)); w.append(g); } return w; }
function chipsBody(ids, on, name) { const w = el('div', 'urk-chips'); for (const id of ids) w.append(el('span', `urk-chip${on(id) ? ' on' : ''}`, name(id))); return w; }
function facesBody(career, ids, on, empty) { const w = el('div', 'urk-faces'); for (const id of ids) { const p = portrait(id, 34), ok = on(id); if (!ok) p.classList.add('no'); p.title = nameOf(id); p.setAttribute('role', 'img'); p.setAttribute('aria-label', `${nameOf(id)}${ok ? '' : ', vielä voittamatta'}`); w.append(p); } if (!ids.length) w.append(el('p', 'muted', empty)); return w; }
const sum = (career) => SETS.reduce((n, S) => n + collItems(career, S.id).length, 0);
registerTab({ id: 'kokoelmat', name: 'Kokoelmat', order: 40, badge: (career) => { const n = sum(career) - (career.d.coll?.meta?.seen || 0); return n > 0 ? `+${n}` : null; }, render(body, career, { refresh }) {
  const m = collOf(career).meta, wrap = el('div', 'urk-koko'), top = el('div', 'urk-kokotop'), side = el('div'), left = STICKERS && Object.keys(STICKERS).length; m.seen = sum(career);
  side.append(el('h3', '', 'Kaupungin muruset'), el('p', 'muted', 'Nämä kertyvät itsestään, kun maalaat. Mitään ei tarvita uralla etenemiseen, mutta täysi kokoelma antaa aina jotain oikeaa.'), el('p', 'urk-count', [`Tarroja kannessa ${m.stickers.length}/${left}`, (career.d.streak?.best || 0) > 2 && `pisin putki ${career.d.streak.best}`, bestScore(career) > 0 && `oma ennätys ${pts(bestScore(career))}`].filter(Boolean).join(' · ')), titles(career, refresh));
  top.append(cover(career), side);
  wrap.append(top, setCard(career, 'loydot', gallery(career, FINDS, 'loydot'), 'wide'), setCard(career, 'kahvit', gallery(career, CUPS, 'kahvit'), 'wide'), setCard(career, 'seinat', wallsBody(career), 'wide'), setCard(career, 'varit', colorsBody(career), 'wide'),
    setCard(career, 'writerit', facesBody(career, RIVAL_IDS, (id) => has(career, 'writerit', id))), setCard(career, 'ihmiset', facesBody(career, collItems(career, 'ihmiset'), () => true, 'Ensimmäinen tuttu on aina se, joka antaa ensimmäisen keikan.')), setCard(career, 'capit', chipsBody(CAP_IDS, (id) => has(career, 'capit', id), (id) => CAP_BY_ID[id].name), 'wide'));
  body.append(wrap);
} });

// ---------- on the hub ----------
let tagEl = null;
function showTitle(career) { if (!tagEl) return; tagEl.querySelector('.urk-title')?.remove(); const t = titleNow(career); if (t) tagEl.append(el('small', 'urk-title', t)); }
export function init(theApp, hub) { app = theApp; hub.onRender((career, { root }) => { tagEl = root.querySelector('.ura-tagname'); showTitle(career); }); }
