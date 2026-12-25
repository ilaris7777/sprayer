import { WRITERS, WRITER_BY_ID, RANKS7 } from '../rivals/writers.js';
import { careerMatch, ROUND_EDGE } from '../rivals/career.js';
import { WALL } from '../rivals/recipes.js';
import { easyEnough } from '../rivals/plan.js';
import { writerAt, targetFor } from '../rivals/writers.js';
import { SURFACES, SURFACE_BY_ID } from '../surfaces/index.js';
import { BY_ID, STYLES, styleWord } from '../lessons/catalog.js';
import { fmtScore } from '../judging/jury.js';
import { load, save } from '../shared/storage.js';
import { unlock as achUnlock } from '../progress/achievements.js';

// Turnaus toy → king: an 8-player knockout (quarterfinal, semifinal, final)
// of 1v1 battles against the fictional AI writers. Each round has its own
// random wall, a style-school style that the rival paints, and a shorter time
// limit. The bracket is saved (storage key 'tournament') so the player can go
// on later. Titles won go to 'tournamentTitles' and are read with getTitles().
const KEY = 'tournament', TKEY = 'tournamentTitles', VER = 1;
const ROUND_NAMES = ['Puolivälierä', 'Välierä', 'Finaali'];
const ROUND_COLS = ['Puolivälierät', 'Välierät', 'Finaali'];
const LIMITS_MIN = [6, 5, 4];
const TAG_COLORS = ['#ffe14d', '#29e3ff', '#b8f05a', '#ff7a3d', '#c99bff', '#7fd1ff', '#ff5f6d', '#f5c518'];
// titles for the career and achievements
export const TITLES = {
  'tour-semi': { name: 'Välierän writer', desc: 'Pääsit turnauksen välieriin.' },
  'tour-final': { name: 'Finalisti', desc: 'Maalasit turnauksen finaalissa.' },
  'tour-champ': { name: 'Turnausmestari', desc: 'Voitit turnauksen. Kuningas kaatui.' },
  'tour-champ3': { name: 'Seinän kuningas', desc: 'Voitit kolme turnausta.' },
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- titles (no app needed: career and achievements import these) ----
const blankTitles = () => ({ titles: {}, champs: 0, played: 0, best: -1, trophies: [] });
export function getTitleData() { return { ...blankTitles(), ...load(TKEY, VER, blankTitles()) }; }
// [{ id, name, desc, at }] in the order they were won
export function getTitles() {
  const d = getTitleData();
  return Object.entries(d.titles).map(([id, at]) => ({ id, ...TITLES[id], at })).filter((t) => t.name).sort((a, b) => a.at - b.at);
}
// trophies: one per won tournament { at, final: rival id, me, them }
export function getTrophies() { return getTitleData().trophies.slice(); }
function award(reached, final) {
  const d = getTitleData(), now = Date.now(), fresh = [];
  const give = (id) => { if (!d.titles[id]) { d.titles[id] = now; fresh.push(id); } };
  d.played++; d.best = Math.max(d.best, reached);
  if (reached >= 1) give('tour-semi');
  if (reached >= 2) give('tour-final');
  if (reached >= 3) { give('tour-champ'); d.champs++; d.trophies.push({ at: now, ...final }); if (d.champs >= 3) give('tour-champ3'); }
  save(TKEY, VER, d);
  if (d.titles['tour-champ']) achUnlock('turnausmestari');
  for (const id of fresh) { try { window.dispatchEvent(new CustomEvent('sprayer:title', { detail: { id, ...TITLES[id] } })); } catch { /* ignore */ } }
  return fresh;
}

// battle styles every writer's plan builder can paint
const STYLE_POOL = [...new Set(WRITERS.flatMap((w) => w.styles))].filter((id) => BY_ID[id] || STYLES.find((s) => s.id === id));
const styleName = (id) => (BY_ID[id] || STYLES.find((s) => s.id === id))?.title || id;
const wallName = (id) => SURFACE_BY_ID[id]?.name || id;

// o (optional, career): { field: [7 writer ids, the first meets the player], walls: [3], styles: [3], limitsMin: [3] }
function newState(o = {}) {
  const byskill = WRITERS.slice().sort((a, b) => a.skill - b.skill);
  // seven writers: one from the middle sits this one out
  const drop = 1 + Math.floor(Math.random() * (byskill.length - 2));
  const w = o.field?.length === 7 && o.field.every((id) => WRITER_BY_ID[id]) ? o.field : byskill.filter((_, i) => i !== drop).map((x) => x.id);
  const seats = ['me', w[0], w[1], w[2], w[3], w[4], w[5], w[6]];
  const walls = shuffle(SURFACES.map((s) => s.id)), styles = shuffle(STYLE_POOL);
  // the career's bracket: styles in which the round's rival can stay near the chapter's bar
  if (o.match) { const w = writerAt(WRITER_BY_ID.vorna, o.match.ch); for (const r of [0, 1, 2]) { const i = styles.findIndex((id, k) => k >= r && easyEnough(w, id, targetFor(w, o.match.ch, o.match.params, ROUND_EDGE[r]) - (WALL[SURFACE_BY_ID[o.walls?.[r]] ? o.walls[r] : walls[r % walls.length]] || 0))); if (i > r) [styles[r], styles[i]] = [styles[i], styles[r]]; } }
  const cfg = [0, 1, 2].map((r) => ({ wall: SURFACE_BY_ID[o.walls?.[r]] ? o.walls[r] : walls[r % walls.length], styleId: o.styles?.[r] || styles[r % styles.length], limitS: (o.limitsMin?.[r] || LIMITS_MIN[r]) * 60 }));
  const qf = [0, 2, 4, 6].map((i) => ({ a: seats[i], b: seats[i + 1], w: null }));
  return { v: 1, at: Date.now(), cfg, rounds: [qf, [], []], round: 0, out: false, done: false, champion: null, rematch: 0, fresh: [], awarded: false };
}

const skillOf = (id) => (id === 'me' ? 0.5 : WRITER_BY_ID[id]?.skill ?? 0.5);
// AI vs AI: the steadier hand usually wins, but not always
function simulate(m) {
  const sa = skillOf(m.a), sb = skillOf(m.b);
  const pA = Math.max(0.12, Math.min(0.88, 0.5 + (sa - sb) * 1.6));
  const aWins = Math.random() < pA;
  const score = (s) => Math.max(2, Math.min(9.6, 3.2 + s * 5.6 + (Math.random() - 0.5) * 1.4));
  let x = score(sa), y = score(sb);
  if (aWins !== x > y) [x, y] = [y, x];
  if (Math.abs(x - y) < 0.1) { if (aWins) x += 0.2; else y += 0.2; }
  m.sa = +x.toFixed(1); m.sb = +y.toFixed(1); m.w = aWins ? m.a : m.b;
}

export function createTournament(app, view, actions) {
  let S = load(KEY, VER, null);
  if (getTitleData().titles['tour-champ']) achUnlock('turnausmestari', { silent: true }); // titles won before achievements
  // career hook: ext = { title, sub, tag, titles, onEnd(result), onGiveUp() } runs a fresh bracket in memory;
  // the player's own saved tournament (kept) comes back when it ends
  let ext = null, kept = null;
  const persist = () => { if (!ext) save(KEY, VER, S); };
  const myTag = () => { try { return styleWord(ext?.tag || app.settings.writer) || 'MINÄ'; } catch { return 'MINÄ'; } };
  const nameOf = (id) => (id === 'me' ? 'Sinä' : WRITER_BY_ID[id]?.name || '?');
  const tagOf = (id) => (id === 'me' ? myTag() : WRITER_BY_ID[id]?.tag || '?');
  const colorOf = (id) => (id === 'me' ? '#ff2d95' : TAG_COLORS[WRITERS.findIndex((w) => w.id === id) % TAG_COLORS.length]);
  const myMatch = () => (S && !S.out && !S.done ? S.rounds[S.round].find((m) => m.a === 'me' || m.b === 'me') : null);

  // after the player's match: simulate the rest of the round and build the next
  function advance() {
    const fresh = S.rounds[S.round].map((_, i) => `${S.round}:${i}`);
    for (let r = S.round; r < 3; r++) {
      const ms = S.rounds[r];
      ms.forEach((m, i) => { if (!m.w) { simulate(m); if (!fresh.includes(`${r}:${i}`)) fresh.push(`${r}:${i}`); } });
      if (r < 2) S.rounds[r + 1] = [0, 2].slice(0, ms.length / 2).map((i) => ({ a: ms[i].w, b: ms[i + 1].w, w: null }));
      if (!S.out) { S.round = r + 1; break; }
    }
    if (S.round > 2 || S.out) {
      S.done = true; S.champion = S.rounds[2][0]?.w || null;
      if (S.round > 2) S.round = 2;
    }
    S.fresh = fresh;
  }
  // reached: 0 = lost in QF, 1 = semifinal, 2 = final, 3 = champion
  function reachedOf() { if (!S) return -1; if (S.champion === 'me') return 3; for (let r = 2; r >= 0; r--) if (S.rounds[r].some((m) => m.a === 'me' || m.b === 'me')) return r; return 0; }

  function applyResult(r) {
    const m = myMatch(); if (!m) return null;
    const meA = m.a === 'me';
    if (r.res === 'draw') { S.rematch++; persist(); return { draw: true }; }
    const win = r.res === 'win';
    m.sa = +(meA ? r.me : r.them).toFixed(1); m.sb = +(meA ? r.them : r.me).toFixed(1);
    m.w = win ? 'me' : meA ? m.b : m.a; m.quit = !!r.quit; m.dq = !!r.dq;
    S.rematch = 0;
    if (!win) S.out = true;
    const roundWas = S.round;
    advance();
    let fresh = [];
    if (S.done && !S.awarded && (!ext || ext.titles)) {
      S.awarded = true;
      const f = S.rounds[2][0];
      fresh = award(reachedOf(), f && S.champion === 'me' ? { final: f.a === 'me' ? f.b : f.a, me: f.a === 'me' ? f.sa : f.sb, them: f.a === 'me' ? f.sb : f.sa } : null);
    }
    persist();
    return { win, roundWas, titles: fresh };
  }

  // ---- bracket dialog ----
  const dlg = el('dialog', 'dlg tourn'); dlg.id = 'dlgTourn';
  document.body.append(dlg);
  dlg.addEventListener('close', () => { dlg.classList.remove('in'); if (ext && S && (S.done || S.out)) setTimeout(() => endExt(false), 0); });

  function tagChip(id, cls = '') {
    const t = el('span', `tt ${cls}`, tagOf(id));
    t.style.setProperty('--tc', colorOf(id));
    t.style.setProperty('--rot', `${((id.length * 37 + (id.charCodeAt(0) || 0)) % 7) - 3}deg`);
    return t;
  }
  function slot(id, score, m, fresh) {
    const s = el('div', 'tslot');
    if (!id) { s.classList.add('empty'); s.append(el('span', 'tt ghost', '???'), el('span', 'tn muted', 'Odottaa')); return s; }
    if (id === 'me') s.classList.add('me');
    if (m.w) s.classList.add(m.w === id ? 'won' : 'lost');
    if (fresh && m.w === id) s.classList.add('fresh');
    const nm = el('span', 'tn'); nm.append(el('b', '', nameOf(id)), el('small', '', id === 'me' ? 'Sinun tagisi' : RANKS7[WRITER_BY_ID[id]?.rank7 ?? 0]));
    s.append(tagChip(id), nm, el('span', 'tsc', m.w ? (m.quit && m.w !== id && (m.a === 'me' || m.b === 'me') ? 'luov.' : fmtScore(score)) : ''));
    return s;
  }

  function render() {
    dlg.replaceChildren();
    const head = el('div', 'thead');
    const h = el('div', 'thtitle'); h.append(el('h2', '', ext?.title || 'Turnaus'), el('span', 'tsub', ext?.sub || 'Toy → King'));
    head.append(h);
    if (!S) {
      const intro = el('div', 'tintro');
      intro.append(el('p', '', 'Kahdeksan writeriä, kolme kierrosta. Jokaisella kierroksella on uusi seinä, uusi tyyli ja vähemmän aikaa. Häviö pudottaa ulos.'),
        el('p', 'muted small', 'Puolivälierä 6 min, välierä 5 min, finaali 4 min. Turnaus tallentuu, joten voit jatkaa myöhemmin.'));
      const ts = getTitles();
      dlg.append(head, intro, titlesRow(ts), buttons([['Sulje', 'ghost', () => dlg.close()], ['Aloita turnaus', 'accent', () => { S = newState(); persist(); render(); }]]));
      return show();
    }
    const fresh = new Set(S.fresh || []);
    const st = el('p', 'tstate');
    if (S.done) st.textContent = S.champion === 'me' ? 'Olet turnauksen mestari. Kuningas kaatui.' : `Turnaus ohi. Mestari: ${nameOf(S.champion)}.`;
    else if (S.out) st.textContent = 'Putosit turnauksesta.';
    else st.textContent = `${ROUND_NAMES[S.round]} vuorossa.${S.rematch ? ' Tasapeli: uusintaottelu.' : ''}`;
    head.append(st);

    const br = el('div', 'tbr');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.classList.add('tlines');
    br.append(svg);
    const cols = [];
    for (let r = 0; r < 3; r++) {
      const col = el('div', `tcol r${r}`); col.style.setProperty('--d', `${r * 0.18}s`);
      const c = S.cfg[r];
      const hd = el('div', 'tch'); hd.append(el('b', '', ROUND_COLS[r]), el('small', '', `${wallName(c.wall)} · ${styleName(c.styleId)} · ${c.limitS / 60} min`));
      col.append(hd);
      const n = 4 >> r, list = el('div', 'tms');
      for (let i = 0; i < n; i++) {
        const m = S.rounds[r][i] || { a: null, b: null, w: null };
        const box = el('div', 'tm'); box.dataset.k = `${r}:${i}`;
        if (!m.w && !S.done && r === S.round && (m.a === 'me' || m.b === 'me')) box.classList.add('next');
        box.style.setProperty('--i', i);
        box.append(slot(m.a, m.sa, m, fresh.has(`${r}:${i}`)), slot(m.b, m.sb, m, fresh.has(`${r}:${i}`)));
        list.append(box);
      }
      col.append(list); br.append(col); cols.push(col);
    }
    const champ = el('div', 'tcol champ'); champ.style.setProperty('--d', '0.54s');
    const ch = el('div', 'tch'); ch.append(el('b', '', 'Mestari'), el('small', '', 'Hall of fame'));
    const cup = el('div', `tcup${S.champion ? ' has' : ''}${S.champion === 'me' ? ' me' : ''}`);
    cup.append(trophySvg(), S.champion ? tagChip(S.champion, 'big') : el('span', 'tt ghost big', '???'), el('small', '', S.champion ? nameOf(S.champion) : 'Kuka vie kruunun?'));
    champ.append(ch, cup); br.append(champ);
    dlg.append(head, br);

    const m = myMatch();
    if (m) {
      const c = S.cfg[S.round], opp = m.a === 'me' ? m.b : m.a, w = WRITER_BY_ID[opp];
      const nx = el('div', 'tnext');
      const l = el('div', 'tnl'); l.append(tagChip(opp, 'mid'));
      const tx = el('div', 'tnt');
      tx.append(el('b', '', `${ROUND_NAMES[S.round]}: ${w.name}`), el('span', 'muted small', `${RANKS7[w.rank7]} · taito ${Math.round(w.skill * 10)}/10. ${w.bio}`));
      const facts = el('div', 'tfacts');
      for (const [k, v] of [['Seinä', wallName(c.wall)], ['Tyyli', styleName(c.styleId)], ['Aika', `${c.limitS / 60} min`]]) { const f = el('span', 'tf'); f.append(el('small', '', k), el('b', '', v)); facts.append(f); }
      tx.append(facts); l.append(tx); nx.append(l);
      dlg.append(nx);
    }
    if (!ext) dlg.append(titlesRow(getTitles()));
    const bts = [['Sulje', 'ghost', () => dlg.close()]];
    if (ext && (S.done || S.out)) bts.splice(0, 1, ['Takaisin uralle', 'accent', () => dlg.close()]);
    else if (ext) {
      bts.unshift(['Keskeytä keikka', 'ghost danger', () => { dlg.close(); ext?.onGiveUp?.(); }]);
      bts.push([S.round === 0 && !S.rounds[0].some((x) => x.w) && !S.rematch ? 'Battleen' : 'Seuraava battle', 'accent', play]);
    }
    else if (S.done || S.out) bts.push(['Uusi turnaus', 'accent', () => { S = newState(); persist(); render(); }]);
    else {
      bts.unshift(['Luovu turnauksesta', 'ghost danger', async () => { dlg.close(); if (await actions.confirm('Luovu turnauksesta?', 'Nykyinen kaavio poistuu. Saavutetut tittelit jäävät.', 'Luovu')) { S = null; persist(); } open(); }]);
      bts.push([S.round === 0 && !S.rounds[0].some((x) => x.w) && !S.rematch ? 'Battleen' : 'Seuraava battle', 'accent', play]);
    }
    dlg.append(buttons(bts));
    show();
    requestAnimationFrame(() => drawLines(br, svg, cols, fresh));
    if (S.fresh?.length) { S.fresh = []; persist(); }
  }
  function show() {
    if (!dlg.open) dlg.showModal();
    dlg.classList.remove('in'); void dlg.offsetWidth; dlg.classList.add('in');
  }
  function buttons(list) {
    const row = el('div', 'row end tbtns');
    for (const [t, cls, fn] of list) { const b = el('button', `btn ${cls}`, t); b.type = 'button'; b.onclick = fn; row.append(b); }
    return row;
  }
  function titlesRow(ts) {
    const d = getTitleData(), row = el('div', 'ttitles');
    if (!ts.length) { row.append(el('span', 'muted small', 'Ei vielä turnaustittelejä. Pääse välieriin saadaksesi ensimmäisen.')); return row; }
    for (const t of ts) { const c = el('span', 'ttl', t.name); c.title = t.desc; row.append(c); }
    if (d.champs) row.append(el('span', 'muted small', `Pokaaleja ${d.champs}`));
    return row;
  }
  function trophySvg() {
    const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.classList.add('tsvg');
    s.innerHTML = '<path d="M14 6h20v10c0 7-4.5 12-10 12S14 23 14 16z"/><path d="M14 9H7c0 6 3 9 7.5 9.5M34 9h7c0 6-3 9-7.5 9.5"/><path d="M24 28v8M16 42h16M18 36h12v6H18z"/>';
    return s;
  }
  // connectors from each match to the next round, drawn on as they come in
  function drawLines(br, svg, cols, fresh) {
    const ns = 'http://www.w3.org/2000/svg', R = br.getBoundingClientRect();
    if (!R.width) return;
    svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); svg.replaceChildren();
    const boxes = cols.map((c) => [...c.querySelectorAll('.tm')]);
    const cupEl = br.querySelector('.tcup');
    for (let r = 0; r < 3; r++) {
      boxes[r].forEach((b, i) => {
        const a = b.getBoundingClientRect();
        const tgt = r < 2 ? boxes[r + 1][i >> 1]?.getBoundingClientRect() : cupEl.getBoundingClientRect();
        if (!tgt) return;
        const x0 = a.right - R.left, y0 = a.top + a.height / 2 - R.top, x1 = tgt.left - R.left, y1 = tgt.top + tgt.height / 2 - R.top, xm = (x0 + x1) / 2;
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', `M${x0} ${y0}H${xm}V${y1}H${x1}`);
        const m = S.rounds[r][i];
        const cls = ['tl'];
        if (m?.w) cls.push('done'); if (m?.w === 'me') cls.push('me');
        if (fresh.has(`${r}:${i}`)) cls.push('fresh');
        p.setAttribute('class', cls.join(' '));
        p.style.setProperty('--d', `${0.25 + r * 0.18 + i * 0.04}s`);
        svg.append(p);
      });
    }
  }

  // ---- play the player's match through the normal battle ----
  const res = document.querySelector('#dlgBattleRes'), again = document.querySelector('#brAgain');
  async function play() {
    const m = myMatch(); if (!m) return;
    const c = S.cfg[S.round], opp = m.a === 'me' ? m.b : m.a;
    dlg.close();
    await app.battleUI.start({ rivalId: opp, wall: c.wall, limitS: c.limitS, styleId: c.styleId, mode: 'tournament', edge: ROUND_EDGE[S.round], brief: { style: c.styleId }, onEnd });
    if (app.battle) {
      const bs = document.querySelector('#btStyle');
      if (bs) bs.textContent = `${ROUND_NAMES[S.round]} · ${styleName(c.styleId)}`;
    } else open(); // the wall did not change (cancelled): back to the bracket
  }
  function onEnd(r) {
    const out = applyResult(r);
    if (!out) return;
    const after = () => {
      if (out.draw) app.toast('Tasapeli! Uusintaottelu samalla kierroksella.', 2600);
      else if (out.titles?.length) app.toast(`Uusi titteli: ${out.titles.map((id) => TITLES[id].name).join(', ')}`, 3200);
      open();
    };
    if (r.quit || !res?.open) { after(); return; }
    // the normal battle result shows first; the bracket follows when it closes
    if (again) again.hidden = true;
    res.addEventListener('close', () => { if (again) again.hidden = false; setTimeout(after, 120); }, { once: true });
  }

  function open() { if (!ext) S = load(KEY, VER, null); render(); }
  // career: a fresh bracket that never touches the saved one. o: newState options + ext fields
  function runExternal(o = {}) {
    if (ext) endExt(true);
    kept = S; ext = o; S = newState({ ...o, match: careerMatch(app) });
    render();
    return true;
  }
  // reached: 0 = out in the quarterfinal, 1 = semifinal, 2 = final, 3 = champion
  function endExt(aborted = false) {
    if (!ext) return null;
    const e = ext, st = S, reached = reachedOf();
    const mine = [];
    for (const r of st.rounds) for (const m of r) if (m.w && (m.a === 'me' || m.b === 'me') && !m.quit) mine.push(m.a === 'me' ? m.sa : m.sb);
    ext = null; S = kept; kept = null;
    if (dlg.open) dlg.close();
    const out = { reached, champion: st.champion, out: st.out, done: st.done, aborted, scores: mine, quit: st.rounds.some((r) => r.some((m) => m.quit)), rounds: st.rounds };
    try { e.onEnd?.(out); } catch (err) { console.error(err); }
    return out;
  }

  return {
    open, getTitles, getTrophies, runExternal, endExternal: (aborted = true) => endExt(aborted), get external() { return !!ext; },
    _debug: {
      state: () => S && JSON.parse(JSON.stringify(S)),
      // fast-forward the player's current match without painting
      resolve: (resK = 'win', me = 7.5, them = 6.2) => { const o = applyResult({ res: resK, me: resK === 'loss' ? Math.min(me, them) : me, them: resK === 'loss' ? Math.max(me, them) : them }); if (dlg.open) render(); return o; },
      reset: () => { S = null; persist(); },
    },
  };
}
