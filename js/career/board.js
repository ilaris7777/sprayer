// The mission board beside the map: what to do next on top, then the lanes with their open jobs.
// Locked and finished jobs stay folded, so the list stays short when hundreds of missions are in play.
// The answers come from lanes.js; this file only draws them.
//   createBoard({ career, open(id), shop(tab), changed() }) -> { el, render(), state, setLane(id), setDistrict(id), fresh(ids), focus() }
import { el, portrait, rewardChips, starRow } from './ui.js';
import { MISSION_TYPES } from './missions.js';
import { DISTRICTS, DISTRICT_BY_ID, SPOT_BY_ID, NPCS } from './world.js';
import { TOOL_BY_ID, RANKS, REPLAY, fmtMoney } from './economy.js';
import { LANE_BY_ID, boardLanes, nextStory, openTrial, whyNow, waitText, sideWork, districtOpen, laneKey, laneInfo, scoreOf, starsOf, TALK } from './lanes.js';
import { resolve } from './text.js';

const SHOWN = { paa: 4, reitti: 4, sivu: 3, oppi: 3, arvo: 3, paiva: 4, toisto: 3 }; // open jobs of a lane before "Näytä kaikki"
const DONE_SHOWN = 20;
const EMPTY = {
  paa: 'Pääjuoni odottaa. Katso ylhäältä, mitä siihen tarvitaan.', reitti: 'Reitilläsi ei ole nyt avointa keikkaa.', sivu: 'Ei avoimia sivujuttuja juuri nyt.', oppi: 'Ei uutta opittavaa juuri nyt.',
  arvo: 'Ei arvokeikkoja juuri nyt.', paiva: 'Ei päivän keikkoja nyt. Huomenna uudet.', toisto: 'Ei toistettavia keikkoja juuri nyt.',
};
const placeOf = (m) => SPOT_BY_ID[m.spot]?.name || DISTRICT_BY_ID[m.district]?.name || '';
const whereOf = (m) => [SPOT_BY_ID[m.spot]?.name, DISTRICT_BY_ID[m.district]?.name].filter(Boolean).join(', ');
const button = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; if (fn) b.onclick = fn; return b; };
const dot = () => el('i', 'ura-dot');
export function payLine(m, career) { // [money, rep] in short, for a row
  const rw = m.reward || {}, k = career.isDone(m.id) && !m.repeat && !m.daily ? REPLAY : 1, a = Math.round((rw.money || 0) * k), b = Math.round((rw.money || 0) * 1.4 * k), r = Math.round((rw.rep || 0) * k);
  return [a ? (b > a && !TALK.has(m.type) ? `${a}–${b} €` : `${a} €`) : '', r ? `+${r} mainetta` : ''];
}

export function createBoard({ career: careerRef, open, shop, changed }) {
  const root = el('div', 'ura-board'), focus = el('div', 'ura-focus'), bar = el('div', 'ura-filters'), list = el('div', 'ura-lanes');
  const state = { lane: null, district: null, folds: new Set(), fresh: new Set(), lanes: [], next: null };
  root.append(focus, bar, list);

  // ---------- one job as a row ----------
  function row(x, c, { slim = false } = {}) {
    const m = resolve(x.m, c), h = MISSION_TYPES[m.type], ms = c.ms(m.id), failed = ms.st === 'failed' && x.st === 'open', st = failed ? 'failed' : x.st;
    const b = button(`ura-mcard st-${st}${m.finale ? ' finale' : ''}${slim ? ' slim' : ''}`, null, () => { state.fresh.delete(m.id); open(m.id); });
    b.dataset.id = m.id; b.style.setProperty('--lane', laneInfo(laneKey(x.m), c).color);
    const tx = el('span', 'ura-mtx'), title = el('b', '', m.title);
    if (slim) {
      if (st === 'done') {
        const s = TALK.has(m.type) ? null : scoreOf({ score: ms.best || null }), r = el('span', 'ura-mright'); if (s != null) r.append(starRow(starsOf(s)), el('em', '', String(s)));
        tx.append(title, el('small', '', DISTRICT_BY_ID[m.district]?.name || '')); b.append(el('i', 'ura-tick', '✓'), tx, r);
      } else { tx.append(title, el('small', '', x.s.why || '')); b.title = x.s.why || ''; b.append(el('i', 'ura-lock'), tx); }
      return b;
    }
    const sub = el('small', '', `${h.label}${placeOf(m) ? ` · ${placeOf(m)}` : ''}`); tx.append(title, sub);
    if (st === 'needs') sub.textContent = `Tarvitset: ${(x.s.tools || []).map((t) => (TOOL_BY_ID[t]?.name || t).replace(/ \(.*\)$/, '')).join(', ')}`;
    else if (st === 'wait') sub.textContent = x.s.why || '';
    const right = el('span', 'ura-mright'), [money, rep] = payLine(m, c);
    if (failed) right.append(el('span', 'ura-st failed', 'Yritä uudelleen'));
    else if (st === 'open' && state.fresh.has(m.id)) right.append(el('span', 'ura-st new', 'Uusi'));
    else if (st === 'open' && ms.done && ms.best && !TALK.has(m.type)) right.append(el('span', 'ura-st best', `paras ${scoreOf({ score: ms.best })}`));
    if (st === 'needs') right.append(el('span', 'ura-st needs', 'Väline puuttuu'));
    else if (st === 'wait') right.append(el('span', 'ura-st', 'Odottaa'));
    else { if (money) right.append(el('span', 'ura-pay', money)); if (rep) right.append(el('span', 'ura-payrep', rep)); }
    b.append(el('span', 'ura-mico', h.icon || '•'), tx, right);
    return b;
  }
  // "Lukittuna 8" and "Tehdyt 24": a word on the header line of the lane, its list opens under the open jobs
  function fold(key, name, items, c, { limit = 0 } = {}) {
    if (!items.length) return null;
    const on = state.folds.has(key), b = button(`ura-foldb${on ? ' on' : ''}`, null, () => { if (!state.folds.delete(key)) state.folds.add(key); render(); }); b.dataset.id = `fold:${key}`; b.setAttribute('aria-expanded', String(on));
    b.append(document.createTextNode(`${name} `), el('b', '', String(items.length)), el('i', 'ura-chev'));
    if (!on) return { b };
    const all = !limit || state.folds.has(`${key}:all`), l = el('div', 'ura-foldl'); l.append(el('h4', '', name)); items.slice(0, all ? undefined : limit).forEach((x) => l.append(row(x, c, { slim: true })));
    if (!all && items.length > limit) l.append(button('ura-morebtn', `Näytä loput ${items.length - limit}`, () => { state.folds.add(`${key}:all`); render(); }));
    return { b, l };
  }

  // ---------- a side story ----------
  function chainBlock(ch, c, shown) {
    const { chain, state: s } = ch, box = el('div', `ura-chain${s.complete ? ' full' : ''}${ch.open.length ? '' : ' quiet'}`); box.dataset.chain = chain.id; if (chain.color) box.style.setProperty('--c', chain.color);
    const head = el('div', 'ura-chain-h'), pips = el('span', 'ura-pips'); for (let i = 0; i < s.total; i++) pips.append(el('i', i < s.done ? 'on' : ''));
    head.append(portrait(chain.npc, 26), el('b', '', chain.name), pips, el('small', '', s.complete ? 'Valmis' : `${s.done}/${s.total}`)); if (chain.blurb) head.title = chain.blurb; box.append(head);
    ch.open.filter((x) => shown(x)).forEach((x) => box.append(row(x, c)));
    if (!ch.open.length && !s.complete) box.append(el('p', 'ura-chain-w', ch.locked[0]?.s.why ? `${ch.locked[0].s.why}.` : 'Jatkuu myöhemmin.'));
    return box;
  }

  // ---------- one lane ----------
  function laneBlock(l, c) {
    const one = state.lane === l.id, skip = (x) => x.m.id !== state.next?.m?.id && x.m.id !== state.trial?.m.id, openList = l.open.filter(skip), hiddenHere = l.open.length - openList.length;
    if (!l.open.length && !l.locked.length && !l.done.length) return null;
    if (!one && !openList.length && !l.locked.length && !l.done.length) return null; // its only job is already on the big card
    const sec = el('section', `ura-lane${openList.length ? '' : ' quiet'}`); sec.dataset.lane = l.id; sec.style.setProperty('--lane', l.color);
    const head = el('header', 'ura-lane-h'), h = el('h3', '', l.name); head.append(dot(), h);
    if (openList.length) head.append(el('small', '', l.id === 'paiva' ? 'vaihtuvat huomenna' : `${openList.length} auki`));
    else head.append(el('small', '', l.done.length && !l.locked.length ? 'kaikki tehty' : hiddenHere ? 'seuraava on ylhäällä' : 'ei avoimia nyt'));
    const lists = []; for (const f of [fold(`${l.id}:locked`, 'Lukittuna', l.locked, c), fold(`${l.id}:done`, 'Tehdyt', l.done, c, { limit: DONE_SHOWN })]) if (f) { head.append(f.b); if (f.l) lists.push(f.l); }
    sec.append(head);
    let rest = 0;
    if (l.id === 'sivu' && l.chains.length) {
      const inChain = new Set(l.chains.flatMap((x) => x.open.map((y) => y.m.id))), loose = openList.filter((x) => !inChain.has(x.m.id)), alive = l.chains.filter((x) => x.open.length), sleeping = l.chains.filter((x) => !x.open.length && !x.state.complete && (x.state.done || x.locked.length)), full = l.chains.filter((x) => x.state.complete);
      const lim = one ? 99 : SHOWN.sivu; alive.slice(0, lim).forEach((x) => sec.append(chainBlock(x, c, skip)));
      rest += alive.slice(lim).reduce((a, x) => a + x.open.length, 0);
      const k = one ? 99 : Math.max(1, 4 - Math.min(lim, alive.length)); loose.slice(0, k).forEach((x) => sec.append(row(x, c))); rest += Math.max(0, loose.length - k);
      if (one) [...sleeping, ...full].forEach((x) => sec.append(chainBlock(x, c, skip)));
    } else {
      const lim = one ? 999 : SHOWN[l.id] || 3; openList.slice(0, lim).forEach((x) => sec.append(row(x, c))); rest = Math.max(0, openList.length - lim);
    }
    if (rest) sec.append(button('ura-morebtn', `Näytä kaikki ${openList.length}`, () => setLane(l.id)));
    if (one && !openList.length && !hiddenHere) sec.append(el('p', 'ura-lane-e', EMPTY[l.id]));
    sec.append(...lists);
    return sec;
  }

  // ---------- what next ----------
  function nextCard(c) {
    const n = state.next, t = state.trial, wrap = el('div', 'ura-next-row'); if (!n) return wrap;
    if (n.kind === 'end') {
      const card = el('div', 'ura-next end'); card.append(el('span', 'ura-next-tape', c.d.ending ? 'Tarina on kerrottu' : 'Kaikki tehty'));
      card.append(el('b', 'ura-next-t', c.d.ending ? 'Kaupunki jatkaa elämäänsä' : 'Tässä luvussa ei ole enää töitä'), el('p', 'ura-next-w', 'Vapaat seinät, sivujutut ja uusinnat ovat auki.')); wrap.append(card); helpers(card, c);
    } else {
      const m = resolve(n.m, c), l = laneInfo(laneKey(n.m), c), h = MISSION_TYPES[m.type], card = el('div', `ura-next k-${n.kind}${m.finale ? ' finale' : ''}`); card.style.setProperty('--lane', l.color);
      const b = button(`ura-mcard ura-next-b st-${n.kind}`, null, () => { state.fresh.delete(m.id); open(m.id); }); b.dataset.id = m.id;
      const tx = el('span', 'ura-next-x'), who = NPCS[m.giver]?.name;
      tx.append(el('small', 'ura-kicker', `${l.name} · ${h.label}`), el('b', 'ura-next-t', m.title), el('span', 'ura-next-p', [who, whereOf(m)].filter(Boolean).join(' · ')));
      b.append(portrait(m.giver || m.client, 52), tx);
      card.append(el('span', 'ura-next-tape', n.kind === 'locked' ? 'Tarina odottaa' : 'Seuraavaksi'), b);
      if (n.kind === 'open') { const ch = rewardChips(m, c); card.append(el('p', 'ura-next-w', whyNow(n.m, c)), foot(ch, button('btn accent ura-next-go', TALK.has(m.type) ? 'Avaa' : 'Avaa keikka', () => b.click()))); }
      else if (n.kind === 'needs') {
        const tools = n.s.tools || [], sum = tools.reduce((a, id) => a + c.priceTool(id), 0);
        card.append(el('p', 'ura-next-w', `Tarvitset ensin: ${n.tools.map((x) => x.replace(/ \(.*\)$/, '')).join(', ')} (${fmtMoney(sum)}). Lompakossa on ${fmtMoney(c.money)}.`), foot(null, button('btn accent ura-next-go', 'Kauppaan', () => shop('valineet'))));
        if (sum > c.money) helpers(card, c, 'Rahaa saat täältä');
      } else {
        const w = waitText(n, c); card.append(el('p', 'ura-next-w', [w.why ? `${w.why}.` : '', w.hint].filter(Boolean).join(' '))); if (!t) helpers(card, c, 'Näistä mainetta');
      }
      wrap.append(card);
    }
    if (t && t.m.id !== n.m?.id) { // an open rank trial has its own card beside the story
      const m = resolve(t.m, c), b = button('ura-mcard ura-trial st-open', null, () => open(m.id)); b.dataset.id = m.id;
      b.append(el('small', 'ura-kicker', 'Arvokoe'), el('b', 'ura-trial-r', RANKS[t.m.trial]?.name || ''), el('span', 'ura-trial-t', m.title), el('span', 'ura-trial-p', placeOf(m)), el('span', 'btn small', 'Avaa koe'));
      wrap.append(b); wrap.classList.add('two');
    }
    return wrap;
  }
  function foot(left, go) { const f = el('div', 'ura-next-f'); if (left?.children.length) f.append(left); f.append(go); return f; }
  function helpers(card, c, name = 'Tee vaikka näitä') {
    const list2 = sideWork(c, 2); if (!list2.length) return;
    const h = el('div', 'ura-next-h'); h.append(el('small', '', name));
    for (const x of list2) { const m = resolve(x.m, c), b = button('ura-helper', null, () => open(m.id)); b.dataset.id = m.id; b.style.setProperty('--lane', laneInfo(laneKey(x.m), c).color); b.append(dot(), el('b', '', m.title), el('span', '', payLine(m, c)[1])); h.append(b); }
    card.append(h);
  }

  // ---------- filters ----------
  function filterBar(c) {
    const chip = (id, name, n, color) => {
      const b = button(`ura-fchip${state.lane === id ? ' on' : ''}${n ? '' : ' nil'}`, null, () => setLane(state.lane === id ? null : id)); b.dataset.id = `lane:${id || ''}`; b.setAttribute('aria-pressed', String(state.lane === id));
      if (color) { b.style.setProperty('--lane', color); b.append(dot()); } b.append(document.createTextNode(name)); if (n) b.append(el('b', '', String(n))); return b;
    };
    const total = state.lanes.reduce((a, l) => a + l.open.length, 0), out = [chip(null, 'Kaikki', total)];
    for (const l of state.lanes) if (l.open.length || l.locked.length || l.done.length || state.lane === l.id) { const b = chip(l.id, l.short || l.name, l.open.length, l.color); b.title = l.name; out.push(b); }
    const sel = el('select', `ura-dsel${state.district ? ' on' : ''}`); sel.title = 'Kaupunginosa. Voit valita sen myös kartalta.'; sel.setAttribute('aria-label', 'Kaupunginosa'); sel.dataset.id = 'district';
    const o = (v, t) => { const x = el('option', '', t); x.value = v; x.selected = (state.district || '') === v; sel.append(x); };
    o('', 'Koko kaupunki'); for (const d of DISTRICTS) if (districtOpen(d, c)) o(d.id, d.name);
    sel.onchange = () => setDistrict(sel.value || null); out.push(sel);
    bar.replaceChildren(...out);
  }

  // ---------- drawing ----------
  function render() {
    const c = careerRef(); if (!c) return;
    const keep = root.contains(document.activeElement) ? document.activeElement.dataset.id : null, y = root.scrollTop;
    if (state.district && !districtOpen(DISTRICT_BY_ID[state.district], c)) state.district = null;
    state.lanes = boardLanes(c, { district: state.district }); state.next = nextStory(c); state.trial = openTrial(c);
    focus.replaceChildren(nextCard(c)); filterBar(c);
    const blocks = state.lanes.filter((l) => !state.lane || l.id === state.lane).map((l) => laneBlock(l, c)).filter(Boolean);
    if (!blocks.length) blocks.push(el('p', 'ura-lane-e big', state.district ? `${DISTRICT_BY_ID[state.district].name}: ei keikkoja tällä kaistalla juuri nyt.` : EMPTY[state.lane] || 'Ei keikkoja juuri nyt.'));
    list.replaceChildren(...blocks);
    root.replaceChildren(focus, bar, list); // what other systems added on the last round goes; they add it again in onRender
    root.scrollTop = y; if (keep) [...root.querySelectorAll('[data-id]')].find((e) => e.dataset.id === keep)?.focus({ preventScroll: true });
  }
  function toLanes() { const y = bar.offsetTop - 4; if (root.scrollTop > y || state.lane || state.district) root.scrollTop = Math.min(root.scrollTop, y); }
  function setLane(id) { state.lane = LANE_BY_ID[id] ? id : null; render(); toLanes(); changed(); }
  function setDistrict(id) { state.district = id || null; render(); toLanes(); changed(); }
  // arrows walk through the list, so the whole board works without a mouse
  root.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || e.target.tagName === 'SELECT') return;
    const items = [...root.querySelectorAll('button')].filter((b) => b.offsetParent && !b.classList.contains('ura-fchip')), i = items.indexOf(document.activeElement); if (!items.length) return;
    e.preventDefault(); const k = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
    items[k].focus({ preventScroll: true }); items[k].scrollIntoView({ block: 'nearest' });
  });
  return {
    el: root, state, render, setLane, setDistrict,
    fresh(ids) { for (const id of ids || []) state.fresh.add(id); },
    focus() { focus.querySelector('.ura-mcard')?.focus({ preventScroll: true }); },
    reset() { state.lane = state.district = null; state.folds.clear(); state.fresh.clear(); root.scrollTop = 0; },
  };
}
export { dot };
