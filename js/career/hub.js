import { el, playScene, openBrief, showResult, createHud, setApp } from './ui.js';
import { createMap } from './map.js';
import { createBoard } from './board.js';
import { laneKey, laneInfo, stateOf, spotOpen, districtOpen } from './lanes.js';
import { chainState, routeOf } from './story.js';
import { SURFACE_BY_ID } from '../surfaces/index.js';
import { openShop } from './shop.js';
import { pickBelt } from './belt.js';
import { beltPicker } from './beltpick.js';
import { getCareer, loadCareer, newCareer, slotSummaries, deleteSlot, loadAll, onCareer } from './state.js';
import { createRunner, boardFor, chapterProgress, MISSION_TYPES, MISSION_BY_ID, missionStatus, setRankNamer, recoverInterrupted } from './missions.js';
import { DISTRICT_BY_ID, SPOT_BY_ID, CHAINS, CHAPTERS, chapterByN, CITY, CREWS } from './world.js';
import { RANKS, fmtMoney, fmtMl, fmtTime } from './economy.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { resolve } from './text.js';
import { openNotebook } from './notebook.js';
import { showEnding } from './story.js';

// The career hub: a full-screen city map with the chapter, wallet, rank and
// mission board. Opened from the main menu entry "Urapolku".
setRankNamer((n) => RANKS[n]?.name || String(n));

export function createHub(app, view, actions) {
  setApp(app);
  const root = el('section', 'ura-hub'); root.id = 'uraHub'; root.hidden = true;
  document.body.append(root);
  let filter = null, raf = 0, hover = null, shown = null; // filter = the chosen district (the board and the map follow it), shown = the career on the screen
  const renderHooks = []; // onRender(fn): fn(career, { board, side, root, map }) after the board is drawn. board and side: add your own parts to them, they are cleared before every round
  const ui = {
    hud: null,
    result: (out) => showResult(out, getCareer(), { onClose: (o, x) => afterResult(o || out, x) }),
    scene: (lines, m) => playScene(lines, m),
    hideHub: () => hide(),
    hubOpen: () => !root.hidden,
    backToHub: () => open(),
  };
  const runner = createRunner(app, view, actions, ui, getCareer);
  ui.hud = createHud(() => runner);
  // the runner's clock: real time, paused while dialogs or the menu are open
  let last = performance.now();
  setInterval(() => { const now = performance.now(); runner.tick(Math.min(1, (now - last) / 1000)); last = now; }, 250);
  // the colours of a finished wall stay on the map
  onCareer((career) => career.on('result', (out) => { const cols = out.ok && out.use?.ml > 0 ? wallColours(app) : []; if (cols.length && career.d.missions[out.m.id]) career.d.missions[out.m.id].cols = cols; }));

  // ---------- layout ----------
  const top = el('header', 'ura-top');
  const brand = el('div', 'ura-brand'); brand.append(el('span', 'ura-logo', 'URAPOLKU'), el('span', 'ura-tagname', ''));
  const rank = el('div', 'ura-rank'); const rankName = el('b'), rankBar = el('span', 'ura-rankbar'), rankTxt = el('small'); rankBar.append(el('i')); rank.append(rankName, rankBar, rankTxt);
  const wallet = el('div', 'ura-walletbox'); const money = el('span', 'ura-money'), rep = el('span', 'ura-rep'); wallet.append(money, rep);
  const btns = el('div', 'ura-topbtns');
  const bShop = el('button', 'btn accent', 'Kauppa'), bBag = el('button', 'btn', 'Reppu'), bBook = el('button', 'btn', 'Muistikirja'), bSlots = el('button', 'btn ghost', 'Tallennukset'), bMenu = el('button', 'btn ghost', 'Päävalikko');
  btns.append(bShop, bBag, bBook, bSlots, bMenu); bBook.id = 'uraBookBtn';
  top.append(brand, rank, wallet, btns);
  const main = el('div', 'ura-main');
  const mapWrap = el('div', 'ura-mapwrap'); const cv = el('canvas', 'ura-map'); mapWrap.append(cv, el('i', 'ura-tape a'), el('i', 'ura-tape b'), el('i', 'ura-tape c'));
  const dcard = el('div', 'ura-dcard'); dcard.hidden = true;
  const sheet = el('section', 'ura-dsheet'); sheet.hidden = true;
  const running = el('div', 'ura-running'); running.hidden = true; mapWrap.append(dcard, sheet, running);
  const side = el('aside', 'ura-side'), chap = el('div', 'ura-chapter');
  const list = createBoard({ career: getCareer, open: (id) => openMission(id), shop: (tab) => goShop(tab), changed: () => { filter = list.state.district; afterBoard(); } }), board = list.el;
  side.append(chap, board);
  main.append(mapWrap, side);
  const slots = el('div', 'ura-slots'); slots.hidden = true;
  root.append(top, main, slots);
  const map = createMap(cv);

  const goShop = (tab) => { const c = getCareer(); if (c) openShop(c, { tab, onClose: render }); };
  bShop.onclick = () => goShop('maalit');
  bBag.onclick = () => goShop('reppu');
  bBook.onclick = () => openNotebook(getCareer(), { app, onClose: render });
  bSlots.onclick = () => showSlots();
  bMenu.onclick = () => { hide(); actions.showMenu(); };

  // ---------- the map under the mouse ----------
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('mousemove', (e) => {
    const [x, y] = at(e), p = map.pinAt(x, y), d = p ? null : map.hit(x, y);
    hover = d?.id || null; map.set({ hover }); cv.style.cursor = p?.ids || d ? 'pointer' : 'default'; showDcard(p, d, x, y);
  });
  cv.addEventListener('mouseleave', () => { hover = null; map.set({ hover: null }); dcard.hidden = true; });
  cv.addEventListener('click', (e) => {
    const c = getCareer(), [x, y] = at(e); if (!c) return;
    if (map.click(x, y, e)) return; // a drawing took it (map.hit)
    const p = map.pinAt(x, y); if (p?.ids) { dcard.hidden = true; if (p.ids.length === 1) openMission(p.ids[0]); else pinList(p); return; }
    const d = map.hit(x, y);
    if (d && !districtOpen(d, c)) { app.toast(`${d.name} aukeaa luvussa ${d.chapter}`); return; }
    dcard.hidden = true; list.setDistrict(d && list.state.district !== d.id ? d.id : null);
  });
  new ResizeObserver(() => { if (!root.hidden) { map.resize(); map.relayer(); } }).observe(mapWrap);

  function showDcard(p, d, x, y) { // a small note at the pointer: the jobs of a pin, or the district
    const c = getCareer(); if (!c || (!p?.ids && !d) || (d && d.id === list.state.district)) { dcard.hidden = true; return; }
    if (p) { dcard.replaceChildren(el('b', '', p.title || ''), ...p.ids.slice(0, 5).map((id) => jobLine(id, c))); if (p.ids.length > 5) dcard.append(el('small', '', `ja ${p.ids.length - 5} muuta`)); }
    else {
      const isOpen = districtOpen(d, c), n = isOpen ? boardFor(c, { district: d.id }).filter((q) => stateOf(q.m, q.s) === 'open').length : 0;
      dcard.replaceChildren(el('b', '', d.name), el('p', '', isOpen ? d.blurb : `Aukeaa luvussa ${d.chapter}.`)); if (isOpen) dcard.append(el('small', '', n ? `${n === 1 ? 'Yksi avoin keikka' : `${n} avointa keikkaa`}` : 'Ei avoimia keikkoja nyt'));
    }
    dcard.style.left = `${Math.min(x + 16, mapWrap.clientWidth - 268)}px`; dcard.style.top = `${Math.min(y + 12, mapWrap.clientHeight - 40 - (p ? 34 + 24 * Math.min(6, p.ids.length) : 120))}px`; dcard.hidden = false;
  }
  function jobLine(id, c) { const m = resolve(MISSION_BY_ID[id], c), e = el('span', 'ura-job'); e.style.setProperty('--lane', laneInfo(laneKey(MISSION_BY_ID[id]), c).color); e.append(el('i', 'ura-dot'), el('span', '', m.title)); return e; }

  // ---------- a paper note on the map: the district, or the jobs of one spot ----------
  function paper(title, kicker, onClose, x0 = 999) { // x0: where on the map it belongs, so that the note never lies on its own place
    sheet.replaceChildren(); sheet.classList.toggle('east', x0 < 540); const x = el('button', 'ura-dx', '×'); x.type = 'button'; x.title = 'Sulje'; x.setAttribute('aria-label', 'Sulje'); x.onclick = onClose;
    sheet.append(x, el('small', 'ura-dk', kicker), el('h3', '', title)); sheet.hidden = false; sheet.classList.remove('in'); void sheet.offsetWidth; sheet.classList.add('in');
  }
  let pinned = null;
  function pinList(p) {
    const c = getCareer(); pinned = p; paper(p.title || 'Keikat', `${p.ids.length} keikkaa täällä`, () => { pinned = null; renderSheet(); }, DISTRICT_BY_ID[MISSION_BY_ID[p.ids[0]]?.district]?.x);
    const l = el('div', 'ura-dl'); for (const id of p.ids) { const b = el('button', 'ura-djob'); b.type = 'button'; b.append(jobLine(id, c)); b.onclick = () => openMission(id); l.append(b); } sheet.append(l); l.querySelector('button')?.focus({ preventScroll: true });
  }
  function renderSheet() { // the chosen district: its story, its walls and its side story
    const c = getCareer(), d = DISTRICT_BY_ID[list.state.district]; if (!c || !d) { if (!pinned) sheet.hidden = true; return; }
    pinned = null; paper(d.name, d.chapter === c.d.chapter ? 'Tämän luvun kaupunginosa' : 'Kaupunginosa', () => list.setDistrict(null), d.x); sheet.append(el('p', '', d.blurb));
    const items = boardFor(c, { district: d.id }), ul = el('div', 'ura-dspots');
    for (const s of d.spots) {
      if (!spotOpen(s, c)) continue;
      const here = items.filter((x) => x.m.spot === s.id), n = here.filter((x) => stateOf(x.m, x.s) === 'open').length, m = marks.get(s.id), r = el('div', 'ura-dspot'), dabs = el('span', 'ura-dabs');
      r.title = s.blurb || ''; for (const h of (m?.colors || []).slice(0, 4)) { const i = el('i'); i.style.background = h; dabs.append(i); }
      const tx = el('span', 'ura-dt'); tx.append(el('b', '', s.name), el('small', '', [SURFACE_BY_ID[s.wall]?.name, m?.n ? (m.n === 1 ? 'yksi työsi' : `${m.n} työtäsi`) : ''].filter(Boolean).join(' · ')));
      r.append(tx, dabs, el('em', n ? 'on' : '', n ? `${n} auki` : '')); ul.append(r);
    }
    sheet.append(ul);
    for (const ch of CHAINS) { if (ch.district !== d.id) continue; const st = chainState(c, ch); if (!st.done && !ch.missions.some((id) => MISSION_BY_ID[id] && missionStatus(MISSION_BY_ID[id], c).st === 'open')) continue; const r = el('div', 'ura-dchain'); r.append(el('b', '', ch.name), el('small', '', st.complete ? 'Juttu on kerrottu loppuun' : `${st.done}/${st.total}`)); sheet.append(r); }
  }

  // ---------- rendering ----------
  let marks = new Map();
  function render() {
    const c = getCareer(); if (!c) return;
    const rp = c.progress();
    root.querySelector('.ura-tagname').textContent = c.tag;
    rankName.textContent = rp.name; rankBar.firstChild.style.width = `${Math.round(rp.frac * 100)}%`; rank.classList.toggle('due', !!rp.trialDue);
    rankTxt.textContent = rp.next ? rp.trialDue ? `Arvokoe odottaa: ${rp.next.name}` : `${c.rep} / ${rp.next.rep} · seuraava ${rp.next.name}` : `${c.rep} mainetta, huipulla`;
    money.textContent = fmtMoney(c.money); rep.textContent = `${c.rep} mainetta`;
    // chapter card
    const ch = chapterByN(c.d.chapter) || CHAPTERS[0], pr = chapterProgress(c), route = routeOf(c), crew = c.d.crew && CREWS[c.d.crew];
    const l = el('div', 'ura-ch-l'); l.append(el('small', 'ura-kicker', `Luku ${ch.n}${ch.sub ? ` · ${ch.sub}` : ''}`), el('h2', '', ch.title));
    const r = el('div', 'ura-ch-r'); r.append(el('b', '', `${pr.done}/${pr.total}`), el('small', '', 'päätehtävää'));
    const bar = el('span', 'ura-chbar'), bi = el('i'); bi.style.width = `${Math.round(pr.frac * 100)}%`; bar.append(bi);
    chap.replaceChildren(l, r, bar); chap.title = ch.blurb || '';
    const tags = el('div', 'ura-ch-t'); if (route) { const t = el('span', 'ura-mark lane', route.name); t.style.setProperty('--lane', route.color); tags.append(t); } if (crew) { const t = el('span', 'ura-mark lane', crew.name); t.style.setProperty('--lane', crew.color); tags.append(t); }
    if (tags.children.length) l.append(tags); else if (ch.blurb) chap.append(el('p', 'ura-ch-p', ch.blurb));
    if (shown !== c) { list.reset(); shown = c; filter = null; pinned = null; } list.state.district = filter; list.render(); filter = list.state.district; afterBoard(); renderRunning();
  }
  // everything that follows the board: the pins, the paper note and the parts of other systems
  function afterBoard() {
    const c = getCareer(); if (!c || shown !== c) return;
    const next = list.state.next; marks = wallMarks(c);
    map.set({ visible: (d) => districtOpen(d, c), spot: (s) => spotOpen(s, c), chapterOf: (d) => d.chapter, sel: list.state.district, pins: pinsOf(c, next, list.state.lane), marks: [...marks.values()], next: next?.m && ['open', 'needs'].includes(next.kind) ? spotXY(next.m) : null, here: lastSpot(c) });
    renderSheet();
    for (const f of renderHooks) { try { f(c, { board, side, root, map }); } catch (e) { console.error(e); } }
  }
  function renderRunning() {
    const r = runner.active; running.hidden = !r;
    if (!r) return;
    running.replaceChildren(el('b', '', `Keikka kesken: ${r.m.title}`));
    const go = el('button', 'btn accent small', 'Jatka keikkaa'); go.onclick = () => { hide(); actions.closeMenu(); };
    const q = el('button', 'btn ghost small', 'Keskeytä'); q.onclick = async () => { await runner.abort(); };
    running.append(go, q);
  }

  function beltPreview(m) {
    const c = getCareer(), cans = pickBelt(c, { slots: c.beltSlots, prefer: m.constraints?.requireColors || [] });
    const box = el('div', 'ura-beltprev');
    for (const k of cans) { const s = el('span', 'ura-minican big'); const f = el('i'); f.style.height = `${Math.round(k.ml / 4)}%`; f.style.background = COLOR_BY_ID[k.colorId].hex; s.append(f); s.title = `${COLOR_BY_ID[k.colorId].name} ${fmtMl(k.ml)} (+${c.cansOf(k.colorId, k.line).length - 1} varalla)`; box.append(s); }
    const tot = el('small', 'muted', cans.length ? `Vyöllä ${cans.length}/${c.beltSlots} väriä · repussa ${fmtMl(c.totalMl())}` : 'Repussa ei ole maalia');
    const w = el('div'); w.append(box, tot);
    for (const id of m.constraints?.requireColors || []) if (!c.mlOf(id)) w.append(el('p', 'ura-warn', `${COLOR_BY_ID[id].name} puuttuu repusta. Osta se ennen keikkaa.`));
    return w;
  }
  // why the job cannot start now, before the player presses the button: { why, shop }
  function blocked(m, c, s) {
    const h = MISSION_TYPES[m.type]; if (!['open', 'done'].includes(s.st)) return null;
    if (m.fee && !c.canAfford(m.fee)) return { why: 'Maksuun ei riitä rahaa' };
    if (h.usesBelt && !m.noPaint && c.totalMl() < 20) return { why: 'Reppu on tyhjä', shop: 'maalit' };
    try { const why = h.canStart?.(m, c, app); if (why) return { why }; } catch (e) { console.error('canStart', m.id, e); }
    return null;
  }
  function openMission(id) {
    const c = getCareer(), m = resolve(MISSION_BY_ID[id], c); if (!c || !m) return;
    if (runner.active) { app.toast('Toinen keikka on kesken'); return; }
    const s = missionStatus(m, c), h = MISSION_TYPES[m.type]; let brief = null;
    const onShop = (tab, colorId) => openShop(c, { tab, color: colorId, onClose: () => { render(); openMission(id); } });
    const bp = h.usesBelt && !m.noPaint ? beltPicker(c, m, { onShop: (tab, colorId) => { brief?.close(); onShop(tab, colorId); } }) : null;
    brief = openBrief(m, c, s, { beltPreview: bp ? bp.el : h.usesBelt ? beltPreview(m) : null, block: blocked(m, c, s), onShop, onStart: () => startMission(id, bp ? bp.value() : {}) });
    return brief;
  }
  async function startMission(id, opts) {
    const done = app.busy?.('Valmistellaan keikkaa…'); let ok = false; // the veil of js/ui/busy.js, when it is there
    try { ok = await runner.start(id, opts); } finally { done?.(); }
    if (!ok && !runner.active) render();
  }
  // waits until no scene, ceremony or card of another system is on the screen
  async function quiet(first = 0) {
    let calm = 0; const t0 = performance.now(); if (first) await new Promise((r) => setTimeout(r, first));
    while (calm < 3 && performance.now() - t0 < 600000) { await new Promise((r) => setTimeout(r, 120)); calm = document.querySelector('dialog[open], .urad-cer') ? 0 : calm + 1; if (root.hidden) return false; }
    return true;
  }
  async function afterResult(out, { next = null } = {}) {
    list.fresh(out.opened);
    open();
    const c = getCareer();
    if (out.ending && c) { await showEnding(out.ending, c, playScene); render(); }
    if (out.chapterTo && c) { const ch = chapterByN(out.chapterTo); if (ch?.intro && !c.d.seen[`ch${ch.n}`]) { c.d.seen[`ch${ch.n}`] = 1; c.save(); playScene(ch.intro, { title: ch.title, chapter: ch.n }); } }
    if (next && await quiet(out.rankTo > out.rankFrom ? 700 : 0) && !runner.active) openMission(next);
  }

  // ---------- slots ----------
  function showSlots() {
    slots.hidden = false; slots.replaceChildren();
    const box = el('div', 'ura-slotbox');
    box.append(el('h2', '', 'Urapolku'), el('p', 'muted', `${CITY.name}. ${CITY.sub} Toysta kingiksi, omilla purkeilla.`));
    const row = el('div', 'ura-slotrow');
    for (const s of slotSummaries()) {
      const card = el('div', `ura-slot${s.empty ? ' empty' : ''}`);
      if (s.empty) {
        card.append(el('small', 'ura-kicker', `Paikka ${s.slot + 1}`), el('b', '', 'Uusi ura'));
        const inp = el('input'); inp.maxLength = 12; inp.placeholder = 'Tagisi'; inp.value = (app.settings.writer || '').toUpperCase().slice(0, 12);
        const go = el('button', 'btn accent', 'Aloita ura');
        go.onclick = () => { const t = inp.value.trim(); if (!t) { inp.focus(); app.toast('Kirjoita tagisi'); return; } newCareer(s.slot, t); slots.hidden = true; filter = null; open(); };
        inp.onkeydown = (e) => { if (e.key === 'Enter') go.click(); e.stopPropagation(); };
        card.append(inp, el('small', 'muted', 'Aina hardcore: purkit kuluvat ja kaikki ostetaan itse.'), go);
      } else {
        card.append(el('small', 'ura-kicker', `Paikka ${s.slot + 1}`), el('b', 'ura-slottag', s.tag), el('span', '', `${s.rank} · luku ${s.chapter}`), el('span', 'muted small', `${fmtMoney(s.money)} · ${s.rep} mainetta · ${fmtTime(s.played)}`));
        const go = el('button', 'btn accent', getCareer()?.slot === s.slot ? 'Jatka' : 'Lataa'); go.onclick = () => { loadCareer(s.slot); slots.hidden = true; filter = null; open(); };
        const del = el('button', 'btn ghost small', 'Poista'); del.onclick = async () => { if (await actions.confirm('Poista ura?', `${s.tag}: kaikki raha, maine ja purkit häviävät pysyvästi.`, 'Poista')) { deleteSlot(s.slot); showSlots(); } };
        const r = el('div', 'row'); r.append(go, del); card.append(r);
      }
      row.append(card);
    }
    box.append(row);
    if (getCareer()) { const back = el('button', 'btn ghost', 'Takaisin karttaan'); back.onclick = () => { slots.hidden = true; }; box.append(back); }
    else { const back = el('button', 'btn ghost', 'Päävalikko'); back.onclick = () => { hide(); actions.showMenu(); }; box.append(back); }
    root.dispatchEvent(new CustomEvent('slots', { detail: { box, row } })); // the offer of a new round comes from uusikierros.js
    slots.append(box);
  }

  // ---------- open / close ----------
  let drawn = 0;
  function loop(now) { // thirty pictures a second are enough for the pins, and a dialog on top needs fewer
    if (root.hidden) return; raf = requestAnimationFrame(loop);
    if (now - drawn < (document.querySelector('dialog[open], .urad-cer') ? 250 : map.animated ? 31 : 120)) return; drawn = now; map.draw(now);
  }
  function open() {
    if (app.lesson && !runner.active) app.learn.quit(false);
    root.hidden = false; requestAnimationFrame(() => root.classList.add('on'));
    let c = getCareer() || (loadAll().slots[loadAll().active] ? loadCareer() : null);
    map.resize(); map.relayer(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); drawn = 0;
    if (!c) { showSlots(); return; }
    if (!runner.active && recoverInterrupted(c, app)) app.toast('Edellinen keikka jäi kesken. Siitä tuli sakko.', 3200);
    render(); if (!document.querySelector('dialog[open]')) list.focus();
    const ch = chapterByN(c.d.chapter);
    if (ch?.intro && !c.d.seen[`ch${ch.n}`]) { c.d.seen[`ch${ch.n}`] = 1; c.save(); playScene(ch.intro, { title: `Luku ${ch.n}: ${ch.title}`, chapter: ch.n }); }
  }
  function hide() { root.classList.remove('on'); root.hidden = true; cancelAnimationFrame(raf); }
  document.addEventListener('keydown', (e) => {
    if (root.hidden || e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (pinned) { pinned = null; renderSheet(); return; } if (list.state.district || list.state.lane) { list.state.lane = null; list.setDistrict(null); return; } // one step back at a time
    hide(); actions.showMenu();
  }, true);

  return { open, hide, render, showSlots, runner, ui, get visible() { return !root.hidden; }, startMission, openMission, map, root, list, onRender: (f) => renderHooks.push(f) };
}

// ---------- what the map shows ----------
const RANGE = ['paa', 'reitti', 'arvo', 'sivu', 'oppi', 'paiva', 'toisto']; // whose colour a shared pin takes
function spotXY(m) { const d = DISTRICT_BY_ID[m.district]; if (!d) return null; const s = SPOT_BY_ID[m.spot]; return s && s.district === d.id ? { x: d.x + s.dx, y: d.y + s.dy } : { x: d.x + d.r * 0.42, y: d.y - d.r * 0.42 }; }
function pinsOf(c, next, lane) {
  const by = new Map();
  for (const x of boardFor(c)) {
    const st = stateOf(x.m, x.s), k = laneKey(x.m), isNext = x.m.id === next?.m?.id; if (!['open', 'needs'].includes(st) && !(isNext && st !== 'done')) continue;
    if (lane && k !== lane && !isNext) continue;
    const s = SPOT_BY_ID[x.m.spot], d = DISTRICT_BY_ID[x.m.district]; if (!d || !districtOpen(d, c) || (s && !spotOpen(s, c))) continue;
    const key = s?.id || d.id, g = by.get(key) || { ...spotXY(x.m), title: s?.name || d.name, jobs: [] }; g.jobs.push({ x, k, st, isNext }); by.set(key, g);
  }
  return [...by.values()].map((g) => {
    g.jobs.sort((a, b) => b.isNext - a.isNext || RANGE.indexOf(a.k) - RANGE.indexOf(b.k)); const a = g.jobs[0], lanes = [...new Set(g.jobs.map((j) => j.k))], colour = (k) => laneInfo(k, c).color;
    return { x: g.x, y: g.y, title: g.title, ids: g.jobs.map((j) => j.x.m.id), n: g.jobs.length, icon: MISSION_TYPES[a.x.m.type].icon, color: colour(a.k), next: a.isNext, crown: !!a.x.m.finale, flag: a.k === 'reitti', small: !a.isNext && ['paiva', 'toisto'].includes(a.k), dots: lanes.slice(1).map(colour), label: a.isNext ? cut(resolve(a.x.m, c).title, 26) : '' };
  });
}
const cut = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
// finished walls by spot: the colours of the latest work, or the colour of the district for works from before they were kept
function wallMarks(c) {
  const by = new Map();
  for (const [id, ms] of Object.entries(c.d.missions)) {
    const m = ms.done && MISSION_BY_ID[id], s = m && SPOT_BY_ID[m.spot], d = s && DISTRICT_BY_ID[s.district]; if (!d || !MISSION_TYPES[m.type]?.usesBelt || !spotOpen(s, c)) continue;
    const g = by.get(s.id) || { x: d.x + s.dx, y: d.y + s.dy, n: 0, at: -1, colors: [d.color] }; g.n++; if (ms.cols?.length && (ms.at || 0) >= g.at) { g.at = ms.at || 0; g.colors = ms.cols; } by.set(s.id, g);
  }
  return by;
}
function lastSpot(c) { let at = 0, m = null; for (const [id, ms] of Object.entries(c.d.missions)) if (ms.done && (ms.at || 0) >= at && MISSION_BY_ID[id]?.district) { at = ms.at || 0; m = MISSION_BY_ID[id]; } return m ? spotXY(m) : null; }
// the four colours that cover the most of the wall that was just painted
function wallColours(app) {
  const n = new Map(); for (const s of app.slog?.active || []) if (COLOR_BY_ID[s.color]) n.set(s.color, (n.get(s.color) || 0) + s.pts.length);
  const ids = n.size ? [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id) : [...(app.stats?.colors || [])]; return ids.slice(0, 4).map((id) => COLOR_BY_ID[id]?.hex).filter(Boolean);
}
