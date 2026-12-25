import { el, dialog, portrait, playScene, openBrief, showResult, createHud, rewardChips } from './ui.js';
import { createMap } from './map.js';
import { openShop } from './shop.js';
import { pickBelt } from './belt.js';
import { beltPicker } from './beltpick.js';
import { getCareer, loadCareer, newCareer, slotSummaries, deleteSlot, loadAll } from './state.js';
import { createRunner, boardFor, chapterProgress, laneOf, MISSION_TYPES, MISSION_BY_ID, missionStatus, setRankNamer, recoverInterrupted } from './missions.js';
import { DISTRICTS, DISTRICT_BY_ID, CHAPTERS, chapterByN, NPCS, CITY, CREWS } from './world.js';
import { RANKS, fmtMoney, fmtMl, fmtTime } from './economy.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { resolve } from './text.js';
import { openNotebook } from './notebook.js';
import { showEnding } from './story.js';

// The career hub: a full-screen city map with the chapter, wallet, rank and
// mission board. Opened from the main menu entry "Urapolku".
setRankNamer((n) => RANKS[n]?.name || String(n));
const STATUS_TXT = { open: 'Auki', done: 'Tehty', locked: 'Lukittu', needs: 'Tarvitset välineen', cooldown: 'Odottaa', failed: 'Yritä uudelleen' };

export function createHub(app, view, actions) {
  const root = el('section', 'ura-hub'); root.id = 'uraHub'; root.hidden = true;
  document.body.append(root);
  let filter = null, raf = 0, hover = null;
  const renderHooks = []; // onRender(fn): fn(career, { board, side, root }) after the board is drawn
  const ui = {
    hud: null,
    result: (out) => showResult(out, getCareer(), { onClose: () => afterResult(out) }),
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
  const dcard = el('div', 'ura-dcard'); dcard.hidden = true; mapWrap.append(dcard);
  const running = el('div', 'ura-running'); running.hidden = true; mapWrap.append(running);
  const side = el('aside', 'ura-side');
  const chap = el('div', 'ura-chapter'), ftabs = el('div', 'ura-ftabs'), board = el('div', 'ura-board');
  side.append(chap, ftabs, board);
  main.append(mapWrap, side);
  const slots = el('div', 'ura-slots'); slots.hidden = true;
  root.append(top, main, slots);
  const map = createMap(cv);

  bShop.onclick = () => { const c = getCareer(); if (c) openShop(c, { onClose: render }); };
  bBag.onclick = () => { const c = getCareer(); if (c) openShop(c, { tab: 'reppu', onClose: render }); };
  bBook.onclick = () => openNotebook(getCareer(), { app, onClose: render });
  bSlots.onclick = () => showSlots();
  bMenu.onclick = () => { hide(); actions.showMenu(); };
  cv.addEventListener('mousemove', (e) => { const r = cv.getBoundingClientRect(); const d = map.hit(e.clientX - r.left, e.clientY - r.top); hover = d?.id || null; map.set({ hover }); cv.style.cursor = d ? 'pointer' : 'default'; showDcard(d, e.clientX - r.left, e.clientY - r.top); });
  cv.addEventListener('mouseleave', () => { hover = null; map.set({ hover: null }); dcard.hidden = true; });
  cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(); const d = map.hit(e.clientX - r.left, e.clientY - r.top); const c = getCareer(); if (!c) return; if (d && !districtOpen(d, c)) { app.toast(`${d.name} aukeaa luvussa ${d.chapter}`); return; } filter = d && filter !== d.id ? d.id : null; map.set({ sel: filter }); renderBoard(); });
  new ResizeObserver(() => { if (!root.hidden) { map.resize(); map.relayer(); } }).observe(mapWrap);

  const districtOpen = (d, c) => d.chapter <= c.d.chapter || c.isUnlocked('districts', d.id);
  function showDcard(d, x, y) {
    if (!d) { dcard.hidden = true; return; }
    const c = getCareer(), open = c && districtOpen(d, c);
    dcard.replaceChildren(el('b', '', d.name), el('p', '', open ? d.blurb : `Aukeaa luvussa ${d.chapter}.`));
    if (open) { const n = boardFor(c, { district: d.id }).filter((x) => x.s.st === 'open').length; dcard.append(el('small', '', n ? `${n} avointa keikkaa` : 'Ei avoimia keikkoja nyt')); for (const s of d.spots) dcard.append(el('span', 'ura-spot', s.name)); }
    dcard.style.left = `${Math.min(x + 16, mapWrap.clientWidth - 260)}px`; dcard.style.top = `${Math.min(y + 12, mapWrap.clientHeight - 160)}px`; dcard.hidden = false;
  }

  // ---------- rendering ----------
  function render() {
    const c = getCareer(); if (!c) return;
    const rp = c.progress();
    root.querySelector('.ura-tagname').textContent = c.tag;
    rankName.textContent = rp.name; rankBar.firstChild.style.width = `${Math.round(rp.frac * 100)}%`;
    rankTxt.textContent = rp.next ? rp.trialDue ? `Arvokoe odottaa: ${rp.next.name}` : `${c.rep} / ${rp.next.rep} mainetta · seuraava ${rp.next.name}` : `${c.rep} mainetta · huipulla`;
    money.textContent = fmtMoney(c.money); rep.textContent = `${c.rep} mainetta`;
    // chapter card
    const ch = chapterByN(c.d.chapter) || CHAPTERS[0], pr = chapterProgress(c);
    chap.replaceChildren();
    const k = el('small', 'ura-kicker', `Luku ${ch.n}${ch.sub ? ` · ${ch.sub}` : ''}`); const h = el('h2', '', ch.title);
    const bar = el('span', 'ura-chbar'); const bi = el('i'); bi.style.width = `${Math.round(pr.frac * 100)}%`; bar.append(bi);
    chap.append(k, h, el('p', '', ch.blurb || ''), bar, el('small', 'muted', `${pr.done}/${pr.total} päätehtävää`));
    const crew = c.d.crew && CREWS[c.d.crew]; if (crew) chap.append(el('span', 'ura-chip', `Crew: ${crew.name}`));
    // filter tabs
    ftabs.replaceChildren();
    const tab = (id, name) => { const b = el('button', `ura-ftab${filter === id ? ' on' : ''}`, name); b.onclick = () => { filter = id; map.set({ sel: id }); renderBoard(); }; ftabs.append(b); };
    tab(null, 'Kaikki'); for (const d of DISTRICTS) if (districtOpen(d, c)) tab(d.id, d.name);
    map.set({ visible: (d) => districtOpen(d, c), chapterOf: (d) => d.chapter, sel: filter });
    renderBoard(); renderRunning();
  }
  function renderBoard() {
    const c = getCareer(); if (!c) return;
    ftabs.querySelectorAll('.ura-ftab').forEach((b, i) => b.classList.toggle('on', (i === 0 && !filter) || b.textContent === DISTRICT_BY_ID[filter]?.name));
    const order = { open: 0, failed: 0, needs: 1, cooldown: 2, done: 3, locked: 4 };
    const items = boardFor(c, { district: filter }).map((x) => ({ ...x, st: c.ms(x.m.id).st === 'failed' && x.s.st === 'open' ? 'failed' : x.s.st }))
      .filter((x) => x.st !== 'locked' || x.m.chapter === c.d.chapter)
      .sort((a, b) => order[a.st] - order[b.st] || (b.m.chapter - a.m.chapter) || (a.m.finale ? 1 : 0) - (b.m.finale ? 1 : 0));
    board.replaceChildren();
    if (!items.length) board.append(el('p', 'muted', 'Tässä kaupunginosassa ei ole keikkoja juuri nyt.'));
    items.forEach((x, i) => {
      const m = resolve(x.m, c), h = MISSION_TYPES[m.type];
      const card = el('button', `ura-mcard st-${x.st} lane-${laneOf(m)}${m.finale ? ' finale' : ''}${m.optional ? ' opt' : ''}`); card.style.animationDelay = `${Math.min(i, 12) * 35}ms`;
      const ico = el('span', 'ura-mico', h.icon || '•');
      const tx = el('div', 'ura-mtx'); tx.append(el('small', 'ura-kicker', `${h.label}${m.optional ? ' · vapaaehtoinen' : ''}${m.repeat ? ' · toistuva' : ''} · ${DISTRICT_BY_ID[m.district]?.name || ''}`), el('b', '', m.title));
      const right = el('div', 'ura-mright');
      if (x.st === 'locked' || x.st === 'cooldown' || x.st === 'needs') right.append(el('small', 'muted', x.s.why));
      else right.append(rewardChips(m, c));
      right.append(el('span', `ura-st ${x.st}`, STATUS_TXT[x.st] || x.st));
      card.append(ico, tx, right);
      card.onclick = () => openMission(m.id);
      board.append(card);
    });
    // pins on the map
    const pins = new Map();
    for (const x of boardFor(c)) {
      const d = DISTRICT_BY_ID[x.m.district]; if (!d) continue;
      const s = d.spots.find((sp) => sp.id === x.m.spot) || { dx: 0, dy: 0 };
      const key = x.m.spot || x.m.district; const kind = x.s.st === 'open' ? (x.m.finale ? 'finale' : 'open') : x.s.st === 'done' ? 'done' : null;
      if (!kind) continue;
      const p = pins.get(key) || { x: d.x + s.dx, y: d.y + s.dy, kind, n: 0, icon: MISSION_TYPES[x.m.type].icon };
      if (kind !== 'done') { if (p.kind === 'done') { p.kind = kind; p.n = 0; } p.n++; if (kind === 'finale') p.kind = 'finale'; }
      pins.set(key, p);
    }
    map.set({ pins: [...pins.values()] });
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
  function openMission(id) {
    const c = getCareer(), m = resolve(MISSION_BY_ID[id], c); if (!c || !m) return;
    if (runner.active) { app.toast('Toinen keikka on kesken'); return; }
    const s = missionStatus(m, c);
    const bp = MISSION_TYPES[m.type].usesBelt && !m.noPaint ? beltPicker(c, m) : null;
    openBrief(m, c, s, { beltPreview: bp ? bp.el : MISSION_TYPES[m.type].usesBelt ? beltPreview(m) : null, onStart: () => startMission(id, bp ? bp.value() : {}) });
  }
  async function startMission(id, opts) {
    const ok = await runner.start(id, opts);
    if (!ok && !runner.active) render();
  }
  async function afterResult(out) {
    open();
    const c = getCareer();
    if (out.ending && c) { await showEnding(out.ending, c, playScene); render(); }
    if (out.chapterTo && c) { const ch = chapterByN(out.chapterTo); if (ch?.intro && !c.d.seen[`ch${ch.n}`]) { c.d.seen[`ch${ch.n}`] = 1; c.save(); playScene(ch.intro, { title: ch.title, chapter: ch.n }); } }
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
  function loop(now) { if (root.hidden) return; map.draw(now); raf = requestAnimationFrame(loop); }
  function open() {
    if (app.lesson && !runner.active) app.learn.quit(false);
    root.hidden = false; requestAnimationFrame(() => root.classList.add('on'));
    let c = getCareer() || (loadAll().slots[loadAll().active] ? loadCareer() : null);
    map.resize(); map.relayer();
    if (!c) { showSlots(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); return; }
    if (!runner.active && recoverInterrupted(c, app)) app.toast('Edellinen keikka jäi kesken. Siitä tuli sakko.', 3200);
    render();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    const ch = chapterByN(c.d.chapter);
    if (ch?.intro && !c.d.seen[`ch${ch.n}`]) { c.d.seen[`ch${ch.n}`] = 1; c.save(); playScene(ch.intro, { title: `Luku ${ch.n}: ${ch.title}`, chapter: ch.n }); }
  }
  function hide() { root.classList.remove('on'); root.hidden = true; cancelAnimationFrame(raf); }
  document.addEventListener('keydown', (e) => { if (!root.hidden && e.key === 'Escape' && !document.querySelector('dialog[open]')) { e.preventDefault(); hide(); actions.showMenu(); } }, true);

  return { open, hide, render, runner, ui, get visible() { return !root.hidden; }, startMission, openMission, map, root, onRender: (f) => renderHooks.push(f) };
}
