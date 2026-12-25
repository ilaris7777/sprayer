// Career statistics and ledger dialog (builder D): summary, bookkeeping
// (income and expenses by category and chapter, money and rep over time),
// rank history and "Oma seinä", the wall of the best career pieces.
import { el, dialog } from './ui.js';
import { dx, INCOME_CATS } from './systems.js';
import { RANKS, fmtMoney, fmtMl, fmtTime } from './economy.js';
import { chapterByN, DISTRICT_BY_ID, CREWS, SPONSORS } from './world.js';
import { MISSION_BY_ID } from './missions.js';
import { gallery } from '../data/gallery.js';
import { toHundred } from './lanes.js';

const TABS = [['yhteenveto', 'Yhteenveto'], ['kirjanpito', 'Kirjanpito'], ['arvot', 'Arvot'], ['seina', 'Oma seinä']];
const day = (t) => new Date(t).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' });
const num = (v, d = 0) => v.toFixed(d).replace('.', ',');

export function openStats(career, tab = 'yhteenveto', { app } = {}) {
  const d = dialog('wide urad-stats');
  let cur = tab;
  const head = el('div', 'urad-stats-h'), tabs = el('div', 'ura-tabs'), body = el('div', 'urad-stats-b');
  head.append(el('h2', '', `${career.tag}: ura`), el('span', 'ura-wallet', fmtMoney(career.money)), tabs);
  const close = el('button', 'btn accent', 'Takaisin'); close.onclick = () => d.close();
  const foot = el('div', 'row end'); foot.append(close);
  d.append(head, body, foot);
  const draw = () => {
    tabs.replaceChildren(...TABS.map(([id, name]) => { const b = el('button', `ura-tab${id === cur ? ' on' : ''}`, name); b.type = 'button'; b.dataset.tab = id; b.onclick = () => { cur = id; draw(); tabs.querySelector('.on').focus(); }; return b; }));
    body.replaceChildren(); body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    ({ yhteenveto: summary, kirjanpito: books, arvot: ranks, seina: wall })[cur](body, career, app);
  };
  tabs.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); cur = TABS[(TABS.findIndex(([id]) => id === cur) + k + TABS.length) % TABS.length][0]; draw(); tabs.querySelector('.on').focus(); });
  d.addEventListener('close', () => d.remove(), { once: true });
  draw(); d.showModal(); tabs.querySelector('.on').focus({ preventScroll: true });
  return d;
}

function card(label, value, sub) { const c = el('div', 'urad-tile'); c.append(el('small', '', label), el('b', '', value)); if (sub) c.append(el('span', 'muted', sub)); return c; }

function summary(b, c) {
  const s = c.d.stats, x = dx(c);
  const tiles = el('div', 'urad-tiles');
  tiles.append(
    card('Ansaittu', fmtMoney(s.earned), `Käytetty ${fmtMoney(s.spent)}`),
    card('Tulos', fmtMoney(s.earned - s.spent), s.earned - s.spent >= 0 ? 'plussalla' : 'miinuksella'),
    card('Maalia käytetty', fmtMl(s.ml), `${s.cansEmptied} tyhjää purkkia`),
    card('Capeja kulunut', String(s.capsWorn), 'loppuun käytettyä'),
    card('Keikat', String(s.done), `${s.failed} hylättyä · ${s.aborted} kesken`),
    card('Battlet voitettu', String(s.battlesWon), ''),
    card('Arvo', RANKS[c.rank].name, `${c.rep} mainetta`),
    card('Peliaika', fmtTime(c.d.played || 0), `Luku ${c.d.chapter}`),
  );
  b.append(tiles);
  const mine = x.hist.filter((p) => p.id && p.ok && p.pml);
  if (mine.length) {
    const top = mine.slice().sort((a, b2) => b2.pml - a.pml).slice(0, 5);
    const t = el('table', 'urad-table'); const hr = el('tr'); ['Eniten maalia', 'Maali', 'Raha'].forEach((h) => hr.append(el('th', '', h))); t.append(hr);
    for (const p of top) { const r = el('tr'); r.append(el('td', '', MISSION_BY_ID[p.id]?.title || p.id), el('td', '', fmtMl(p.pml)), el('td', '', `${p.dm >= 0 ? '+' : ''}${fmtMoney(p.dm)}`)); t.append(r); }
    b.append(el('h4', '', 'Maalisyöpöimmät keikat'), t);
  }
  const extra = el('div', 'urad-chips');
  if (c.d.crew) extra.append(el('span', 'ura-chip', `Crew: ${CREWS[c.d.crew]?.name || c.d.crew}`));
  for (const sp of c.d.sponsors || []) extra.append(el('span', 'ura-chip item', `Sponsori: ${SPONSORS[sp]?.name || sp}`));
  if (extra.children.length) b.append(extra);
}

// a small line chart on canvas with a hover readout (one series per chart, no dual axes)
function lineChart(points, { label, color, fmt }) {
  const wrap = el('div', 'urad-chart'), cv = el('canvas'), tip = el('div', 'urad-tip');
  wrap.append(el('small', 'urad-chart-l', label), cv, tip); tip.hidden = true;
  const W = 420, H = 150, P = { l: 46, r: 10, t: 12, b: 22 };
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = `${W}px`; cv.style.height = `${H}px`;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const vals = points.map((p) => p.v), lo = Math.min(0, ...vals), hi = Math.max(1, ...vals);
  const X = (i) => P.l + (points.length < 2 ? 0 : (i / (points.length - 1)) * (W - P.l - P.r)), Y = (v) => H - P.b - ((v - lo) / (hi - lo || 1)) * (H - P.t - P.b);
  const paint = (hi2 = -1) => {
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#ffffff14'; g.lineWidth = 1; g.fillStyle = '#a3a1a8'; g.font = '600 11px "Barlow Condensed", sans-serif'; g.textAlign = 'right';
    for (let k = 0; k <= 3; k++) { const v = lo + ((hi - lo) * k) / 3, y = Y(v); g.beginPath(); g.moveTo(P.l, y); g.lineTo(W - P.r, y); g.stroke(); g.fillText(fmt(v), P.l - 6, y + 4); }
    if (points.length) { g.textAlign = 'left'; g.fillText(day(points[0].t), P.l, H - 6); g.textAlign = 'right'; g.fillText(day(points[points.length - 1].t), W - P.r, H - 6); }
    g.strokeStyle = color; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
    points.forEach((p, i) => (i ? g.lineTo(X(i), Y(p.v)) : g.moveTo(X(i), Y(p.v)))); g.stroke();
    if (hi2 >= 0) { const p = points[hi2]; g.strokeStyle = '#ffffff40'; g.beginPath(); g.moveTo(X(hi2), P.t); g.lineTo(X(hi2), H - P.b); g.stroke(); g.fillStyle = color; g.strokeStyle = '#18181b'; g.lineWidth = 2; g.beginPath(); g.arc(X(hi2), Y(p.v), 4.5, 0, 7); g.fill(); g.stroke(); }
  };
  paint();
  cv.addEventListener('mousemove', (e) => {
    if (!points.length) return;
    const r = cv.getBoundingClientRect(), mx = e.clientX - r.left;
    let i = Math.round(((mx - P.l) / (W - P.l - P.r)) * (points.length - 1)); i = Math.max(0, Math.min(points.length - 1, i));
    paint(i); const p = points[i];
    tip.replaceChildren(el('b', '', fmt(p.v)), el('span', '', p.what || day(p.t))); tip.hidden = false;
    tip.style.left = `${Math.min(W - 150, Math.max(0, X(i) - 60))}px`;
  });
  cv.addEventListener('mouseleave', () => { paint(); tip.hidden = true; });
  return wrap;
}

function books(b, c) {
  const x = dx(c), cats = Object.entries(x.books);
  const inc = cats.filter(([k]) => INCOME_CATS.includes(k)), exp = cats.filter(([k]) => !INCOME_CATS.includes(k));
  const tIn = cats.reduce((a, [, v]) => a + v.in, 0), tOut = cats.reduce((a, [, v]) => a + v.out, 0);
  const cols = el('div', 'urad-cols');
  const table = (title, rows, key, tot) => {
    const box = el('div'); const t = el('table', 'urad-table');
    const hr = el('tr'); hr.append(el('th', '', title), el('th', '', '')); t.append(hr);
    for (const [k, v] of rows.sort((a, b2) => b2[1][key] - a[1][key])) {
      if (!v[key]) continue;
      const r = el('tr'), bar = el('i', 'urad-bar'); bar.style.width = `${Math.round((v[key] / (tot || 1)) * 100)}%`;
      const name = el('td'); name.append(el('span', '', k), bar); r.append(name, el('td', 'num', fmtMoney(v[key]))); t.append(r);
    }
    const f = el('tr', 'tot'); f.append(el('td', '', 'Yhteensä'), el('td', 'num', fmtMoney(tot))); t.append(f);
    box.append(t); return box;
  };
  cols.append(table('Tulot', inc.length ? inc : [], 'in', tIn), table('Menot', exp, 'out', tOut));
  b.append(cols);
  // per chapter
  const chs = Object.entries(x.chapters).sort((a, b2) => a[0] - b2[0]);
  if (chs.length) {
    const t = el('table', 'urad-table'); const hr = el('tr'); ['Luku', 'Tulot', 'Menot', 'Maali', 'Keikat'].forEach((h) => hr.append(el('th', '', h))); t.append(hr);
    for (const [n, v] of chs) { const r = el('tr'); r.append(el('td', '', `${n}. ${chapterByN(+n)?.title || ''}`), el('td', 'num', fmtMoney(v.in)), el('td', 'num', fmtMoney(v.out)), el('td', 'num', fmtMl(v.ml)), el('td', 'num', String(v.done))); t.append(r); }
    b.append(el('h4', '', 'Luvuittain'), t);
  }
  // over time
  const pts = [{ t: c.d.created, money: 40, rep: 0 }, ...x.hist, { t: Date.now(), money: c.money, rep: c.rep }];
  const what = (p) => (p.id ? `${MISSION_BY_ID[p.id]?.title || p.id}${p.ok ? '' : ' (ei hyväksytty)'}` : p.shop ? 'Kauppa' : day(p.t));
  const charts = el('div', 'urad-cols');
  charts.append(lineChart(pts.map((p) => ({ t: p.t, v: p.money, what: what(p) })), { label: 'Lompakko ajan mittaan', color: '#ffe14d', fmt: (v) => `${Math.round(v)} €` }),
    lineChart(pts.map((p) => ({ t: p.t, v: p.rep, what: what(p) })), { label: 'Maine ajan mittaan', color: '#ff2d95', fmt: (v) => String(Math.round(v)) }));
  b.append(el('h4', '', 'Kehitys'), charts);
  // the latest entries
  const recent = c.d.ledger.filter((e) => e.kind === 'money' || e.kind === 'info').slice(-14).reverse();
  if (recent.length) {
    const t = el('table', 'urad-table small'); const hr = el('tr'); ['Päivä', 'Tapahtuma', 'Summa'].forEach((h) => hr.append(el('th', '', h))); t.append(hr);
    for (const e of recent) { const r = el('tr', e.amount < 0 ? 'neg' : ''); r.append(el('td', '', day(e.t)), el('td', '', e.reason || ''), el('td', 'num', e.kind === 'info' ? '' : `${e.amount > 0 ? '+' : ''}${fmtMoney(e.amount)}`)); t.append(r); }
    b.append(el('h4', '', 'Viimeisimmät'), t);
  }
}

function ranks(b, c) {
  const x = dx(c), list = el('ol', 'urad-ranks');
  RANKS.forEach((r, i) => {
    const got = x.ranks.find((e) => e.rank === i) || (i <= c.rank ? { t: null } : null);
    const li = el('li', got ? 'got' : i === c.rank + 1 ? 'next' : ''); li.style.animationDelay = `${i * 60}ms`;
    li.append(el('b', '', r.name), el('small', '', `${r.rep} mainetta`));
    li.append(el('span', 'muted', got ? (got.t ? `${day(got.t)}${got.n != null ? `, keikkoja ${got.n}` : ''}` : 'saavutettu') : i === c.rank + 1 ? `Vielä ${r.rep - c.rep} mainetta` : r.line));
    list.append(li);
  });
  b.append(list);
}

// other systems add a part under "Oma seinä": onWallView(fn(body, career, app)) (used by clock.js: the works that Monday washed away)
const WALL_HOOKS = [];
export const onWallView = (fn) => { WALL_HOOKS.push(fn); };
function wall(b, c, app) {
  const x = dx(c);
  b.append(el('p', 'muted', 'Uran parhaat seinät. Jokainen hyväksytty maalauskeikka pääsee tänne, jos se on kahdentoista parhaan joukossa. Täydet kuvat löytyvät galleriasta.'));
  const w = el('div', 'urad-wall');
  if (!x.wall.length) w.append(el('p', 'urad-empty', 'Seinä odottaa ensimmäistä hyväksyttyä työtäsi.'));
  x.wall.forEach((p, i) => {
    const f = el('figure', 'urad-piece'); f.style.setProperty('--r', `${((i * 37) % 7) - 3}deg`); f.style.animationDelay = `${i * 50}ms`;
    const img = el('img'); img.src = p.thumb; img.alt = p.title; img.loading = 'lazy';
    const cap = el('figcaption'); cap.append(el('b', '', p.title), el('small', '', `${toHundred(p.score)}/100 · ${DISTRICT_BY_ID[p.district]?.name || ''} · ${day(p.t)}`));
    f.append(el('i', 'urad-pin'), img, cap);
    if (i === 0) f.classList.add('best');
    if (p.workId && gallery.available) { f.classList.add('link'); f.title = 'Avaa iso kuva'; f.onclick = () => bigView(p); }
    w.append(f);
  });
  b.append(w);
  for (const f of WALL_HOOKS) { try { f(b, c, app); } catch (e) { console.error('oma seinä', e); } }
}
async function bigView(p) {
  let url = p.thumb;
  try { const wk = await gallery.get(p.workId); if (wk?.png) url = URL.createObjectURL(wk.png); else if (wk?.thumb) url = wk.thumb; } catch { /* thumb */ }
  const d = dialog('wide urad-big'); const img = el('img'); img.src = url; img.alt = p.title;
  const ok = el('button', 'btn accent', 'Takaisin'); ok.onclick = () => d.close();
  const row = el('div', 'row end'); row.append(el('span', 'muted', `${p.title} · ${toHundred(p.score)}/100`), ok);
  d.append(img, row); d.addEventListener('close', () => { if (url.startsWith('blob:')) URL.revokeObjectURL(url); d.remove(); }, { once: true }); d.showModal();
}
