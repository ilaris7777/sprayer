// Saavutukset screen: the sticker wall (achievements) and the statistics page with canvas charts.
import { ACHIEVEMENTS, CATS, isUnlocked, unlockedAt, progressOf, goalOf, stats, count } from './achievements.js';
import { badgeCanvas } from './badge.js';
import { dayKey } from './tracker.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { CAP_BY_ID } from '../data/caps.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmtN = (v, d = 0) => Number(v || 0).toLocaleString('fi-FI', { maximumFractionDigits: d, minimumFractionDigits: d });
const fmtL = (ml) => (ml >= 1000 ? `${fmtN(ml / 1000, ml >= 10000 ? 0 : 1)} l` : `${fmtN(ml)} ml`);
const fmtT = (s) => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${m} min` : m ? `${m} min` : `${s} s`; };
const fmtDate = (t) => new Date(t).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric', year: 'numeric' });
const TOOL_NAMES = { spray: 'Spraypurkki', roller: 'Tela', brush: 'Sivellin', sticker: 'Tarra', paste: 'Wheat paste' };
const ACC = '#ff2d95', INK = '#f1eee6', MUTE = '#a3a1a8', GRID = 'rgba(255,255,255,.07)';

function progText(def, v) {
  const g = goalOf(def.id);
  if (def.fmt === 'ml') return `${fmtL(v)} / ${fmtL(g)}`;
  if (def.fmt === 'h') return `${fmtT(v)} / ${fmtT(g)}`;
  if (def.fmt === 's') return `${Math.floor(v)} / ${g} s`;
  if (def.fmt === 'cm') return `${fmtN(v / 100, 1)} / ${fmtN(g / 100, 0)} m`;
  return `${fmtN(Math.floor(v))} / ${fmtN(g)}`;
}

// ---- canvas charts ----
function chartCanvas(w, h) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const c = el('canvas', 'achChart'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = '100%'; c.style.aspectRatio = `${w} / ${h}`;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  return { c, g, w, h };
}
const rTop = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h); g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r); g.lineTo(x + w, y + h); g.closePath(); };
const rRight = (g, x, y, w, h, r) => { r = Math.min(r, h / 2, w); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r); g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r); g.lineTo(x, y + h); g.closePath(); };
// hover: each chart keeps hit boxes and shows a small tooltip
function hover(c, tip, hits) {
  c.addEventListener('mousemove', (e) => {
    const r = c.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width, sy = (e.clientY - r.top) / r.height;
    const h = hits.find((b) => sx >= b.x0 && sx <= b.x1 && sy >= b.y0 && sy <= b.y1);
    if (!h) { tip.hidden = true; return; }
    tip.textContent = h.text; tip.hidden = false;
    tip.style.left = `${Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 12)}px`; tip.style.top = `${e.clientY - 34}px`;
  });
  c.addEventListener('mouseleave', () => { tip.hidden = true; });
}

// vertical bars over days (one measure, one hue)
function daysChart(days, tip) {
  const W = 560, H = 210, L = 44, R = 10, T = 14, B = 30;
  const { c, g } = chartCanvas(W, H);
  const keys = []; for (let i = 13; i >= 0; i--) keys.push(dayKey(Date.now() - i * 86400000));
  const vals = keys.map((k) => (days[k]?.ml || 0) / 1000);
  const max = Math.max(0.5, ...vals), step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  g.font = '600 12px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle';
  for (let v = 0; v <= top + 1e-9; v += step) { const y = T + (H - T - B) * (1 - v / top); g.strokeStyle = GRID; g.beginPath(); g.moveTo(L, y); g.lineTo(W - R, y); g.stroke(); g.fillStyle = MUTE; g.textAlign = 'right'; g.fillText(`${fmtN(v, step < 1 ? 1 : 0)} l`, L - 6, y); }
  const bw = (W - L - R) / keys.length, hits = [];
  keys.forEach((k, i) => {
    const v = vals[i], x = L + i * bw + 3, w = bw - 6, h = (H - T - B) * (v / top), y = H - B - h;
    if (v > 0) { g.fillStyle = i === keys.length - 1 ? ACC : '#c21f72'; rTop(g, x, y, w, Math.max(2, h), 4); g.fill(); }
    const d = new Date(Date.now() - (13 - i) * 86400000);
    g.fillStyle = i === keys.length - 1 ? INK : MUTE; g.textAlign = 'center'; g.fillText(i === keys.length - 1 ? 'tänään' : `${d.getDate()}.${d.getMonth() + 1}.`, x + w / 2, H - B + 14);
    hits.push({ x0: (L + i * bw) / W, x1: (L + (i + 1) * bw) / W, y0: 0, y1: 1, text: `${d.getDate()}.${d.getMonth() + 1}.: ${fmtL(v * 1000)}, ${fmtT(days[k]?.s || 0)}, ${days[k]?.n || 0} vetoa` });
  });
  hover(c, tip, hits);
  return c;
}
function niceStep(max) { const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

// horizontal bars, each row coloured by the entity it shows (a paint colour) or one hue
function rowsChart(rows, tip, { unit = (v) => fmtN(v), swatch = false } = {}) {
  const W = 560, rowH = 28, H = Math.max(1, rows.length) * rowH + 8, L = 150, R = 70;
  const { c, g } = chartCanvas(W, H);
  const max = Math.max(1e-9, ...rows.map((r) => r.v)), hits = [];
  g.font = '600 14px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle';
  rows.forEach((r, i) => {
    const y = 4 + i * rowH, cy = y + rowH / 2, w = Math.max(3, (W - L - R) * r.v / max);
    if (swatch) { g.fillStyle = r.hex; g.beginPath(); g.arc(12, cy, 7, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.stroke(); }
    g.fillStyle = INK; g.textAlign = 'left'; g.fillText(r.label.length > 20 ? r.label.slice(0, 19) + '…' : r.label, swatch ? 26 : 4, cy);
    g.fillStyle = r.hex || ACC; rRight(g, L, y + 6, w, rowH - 12, 4); g.fill();
    if (swatch) { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.stroke(); }
    g.fillStyle = MUTE; g.fillText(unit(r.v), L + w + 8, cy);
    hits.push({ x0: 0, x1: 1, y0: y / H, y1: (y + rowH) / H, text: `${r.label}: ${unit(r.v)}${r.extra ? ' · ' + r.extra : ''}` });
  });
  hover(c, tip, hits);
  return c;
}

// jury scores over time, 0–10
function juryChart(hist, tip) {
  const W = 560, H = 190, L = 34, R = 14, T = 12, B = 22;
  const { c, g } = chartCanvas(W, H);
  g.font = '600 12px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle';
  const Y = (v) => T + (H - T - B) * (1 - v / 10);
  for (const v of [0, 2.5, 5, 7.5, 10]) { g.strokeStyle = GRID; g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(W - R, Y(v)); g.stroke(); g.fillStyle = MUTE; g.textAlign = 'right'; g.fillText(fmtN(v, v % 1 ? 1 : 0), L - 6, Y(v)); }
  const n = hist.length, X = (i) => (n < 2 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1));
  g.strokeStyle = ACC; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); hist.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.stroke();
  const hits = [];
  hist.forEach((v, i) => {
    g.fillStyle = '#16161a'; g.beginPath(); g.arc(X(i), Y(v), 5, 0, 7); g.fill(); g.fillStyle = ACC; g.beginPath(); g.arc(X(i), Y(v), 3.5, 0, 7); g.fill();
    const half = n < 2 ? 1 : (W - L - R) / (n - 1) / 2;
    hits.push({ x0: (X(i) - half) / W, x1: (X(i) + half) / W, y0: 0, y1: 1, text: `Arvio ${i + 1}: ${fmtN(v, 1)}` });
  });
  const best = Math.max(...hist), bi = hist.indexOf(best);
  g.fillStyle = INK; g.textAlign = 'center'; g.fillText(`paras ${fmtN(best, 1)}`, Math.min(W - 40, Math.max(L + 30, X(bi))), Y(best) - 13);
  hover(c, tip, hits);
  return c;
}

export function createScreen(app, { onBack } = {}) {
  const root = el('section', 'overlay'); root.id = 'achv'; root.hidden = true; root.setAttribute('aria-label', 'Saavutukset');
  const head = el('header', 'ghead');
  const title = el('h2', 'gtitle', 'Saavutukset');
  const sum = el('span', 'muted achSum');
  const row = el('div', 'row');
  const tabs = el('div', 'seg achTabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Osio');
  const tA = el('button', '', 'Tarrat'), tS = el('button', '', 'Tilastot'); tA.type = tS.type = 'button'; tA.dataset.t = 'ach'; tS.dataset.t = 'stats';
  tabs.append(tA, tS);
  const back = el('button', 'btn ghost', 'Takaisin'); back.type = 'button'; back.id = 'achBack';
  row.append(tabs, back); head.append(title, sum, row);
  const body = el('div', 'achBody');
  const tip = el('div', 'achTip'); tip.hidden = true;
  root.append(head, body, tip);
  document.body.append(root);
  let tab = 'ach', filter = 'all';

  function setTab(t) { tab = t; render(); }
  tA.onclick = () => setTab('ach'); tS.onclick = () => setTab('stats');
  back.onclick = () => close();
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });

  function renderAch() {
    const wrap = el('div', 'achWall');
    const n = count(), tot = ACHIEVEMENTS.length;
    // completion ring + latest stickers
    const top = el('div', 'achTop');
    const ring = el('div', 'achRing'); ring.style.setProperty('--p', `${Math.round(n / tot * 100)}`);
    ring.append(el('b', '', `${Math.round(n / tot * 100)} %`), el('small', '', `${n}/${tot} tarraa`));
    const latest = el('div', 'achLatest');
    const got = ACHIEVEMENTS.filter((a) => isUnlocked(a.id)).sort((a, b) => unlockedAt(b.id) - unlockedAt(a.id)).slice(0, 6);
    latest.append(el('h3', '', got.length ? 'Viimeisimmät' : 'Ensimmäinen tarra odottaa'));
    const strip = el('div', 'achStrip');
    if (got.length) for (const a of got) { const s = el('div', 'achMini'); s.title = a.title; s.append(badgeCanvas(a, 64, 'on')); strip.append(s); }
    else strip.append(el('p', 'muted', 'Maalaa, opettele ja battlaa: jokaisesta etapista saat tarran blackbookin kanteen.'));
    latest.append(strip);
    top.append(ring, latest);
    // category chips
    const chips = el('div', 'achChips');
    const chip = (id, label, k) => { const b = el('button', `achChip${filter === id ? ' on' : ''}`); b.type = 'button'; b.append(el('span', '', label), el('small', '', k)); b.onclick = () => { filter = id; render(); }; chips.append(b); };
    chip('all', 'Kaikki', `${n}/${tot}`);
    for (const c of CATS) { const list = ACHIEVEMENTS.filter((a) => a.cat === c.id); chip(c.id, c.name, `${list.filter((a) => isUnlocked(a.id)).length}/${list.length}`); }
    wrap.append(top, chips);
    for (const c of CATS) {
      if (filter !== 'all' && filter !== c.id) continue;
      const list = ACHIEVEMENTS.filter((a) => a.cat === c.id);
      const sec = el('section', 'achCat'); sec.style.setProperty('--ach', c.hue);
      sec.append(el('h3', 'achCatT', c.name));
      const grid = el('div', 'achGrid');
      list.forEach((a, i) => {
        const on = isUnlocked(a.id), secret = a.hidden && !on;
        const card = el('article', `achCard${on ? ' on' : ''}${secret ? ' secret' : ''}`); card.dataset.id = a.id;
        card.style.animationDelay = `${Math.min(i, 12) * 30}ms`;
        const b = el('div', 'achBadge'); b.append(badgeCanvas(a, 92, on ? 'on' : secret ? 'secret' : 'off'));
        const tx = el('div', 'achTx');
        tx.append(el('b', '', secret ? 'Salainen tarra' : a.title), el('p', '', secret ? 'Jatka maalaamista, niin tämä selviää.' : a.desc));
        if (on) tx.append(el('small', 'achDate', `Avattu ${fmtDate(unlockedAt(a.id))}`));
        else if (!secret && goalOf(a.id) > 1) {
          const v = progressOf(a.id), bar = el('div', 'achBar'), i2 = el('i'); i2.style.width = `${Math.min(100, v / goalOf(a.id) * 100)}%`; bar.append(i2);
          tx.append(bar, el('small', 'achProg', progText(a, v)));
        }
        card.append(b, tx); grid.append(card);
      });
      sec.append(grid); wrap.append(sec);
    }
    return wrap;
  }

  function renderStats() {
    const S = stats(), wrap = el('div', 'achStats');
    const tiles = el('div', 'achTiles');
    const tile = (label, value, sub) => { const t = el('div', 'achTile'); t.append(el('small', '', label), el('b', '', value)); if (sub) t.append(el('span', 'muted', sub)); tiles.append(t); };
    const acc = Math.max(0, S.drips - S.dripsInt);
    tile('Maalia yhteensä', fmtL(S.ml), `${fmtN(S.cans)} purkkia tyhjäksi`);
    tile('Aikaa pelissä', fmtT(S.playS), `suihkuttaen ${fmtT(S.sprayS)}`);
    tile('Vedot', fmtN(S.strokes), `pisin ${fmtN(S.longest / 100, 1)} m`);
    tile('Seinät', fmtN(S.walls), `${Object.keys(S.surfaces).length} eri pintaa`);
    tile('Valumat', fmtN(S.drips), `${fmtN(S.dripsInt)} tahallaan · ${fmtN(acc)} vahingossa`);
    tile('Tuomaristo', S.juries ? fmtN(S.juryBest, 1) : '–', S.juries ? `paras arvio · ${S.juries} arviota` : 'ei arvioita vielä');
    wrap.append(tiles);
    const card = (t, sub, content) => { const c = el('section', 'achCard2'); c.append(el('h3', '', t)); if (sub) c.append(el('p', 'muted small', sub)); c.append(content); return c; };
    const empty = (t) => el('p', 'achEmpty', t);
    const grid = el('div', 'achCharts');
    grid.append(card('Maalia päivittäin', 'Viimeiset 14 päivää, litroina', daysChart(S.days, tip)));
    const cols = Object.entries(S.colMl).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, v]) => ({ label: COLOR_BY_ID[id]?.name || id, hex: COLOR_BY_ID[id]?.hex || '#888', v, extra: `${S.colN[id] || 0} vetoa` }));
    grid.append(card('Lempivärit', 'Eniten maalia kuluttaneet sävyt', cols.length ? rowsChart(cols, tip, { unit: fmtL, swatch: true }) : empty('Maalaa purkilla, niin lempivärisi näkyvät tässä.')));
    const caps = Object.entries(S.capN).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, v]) => ({ label: CAP_BY_ID[id]?.name || id, v, extra: fmtL(S.capMl[id] || 0) }));
    grid.append(card('Lempicapit', 'Vetoja capeittain', caps.length ? rowsChart(caps, tip, { unit: (v) => `${fmtN(v)} vetoa` }) : empty('Capit tilastoituvat ensimmäisestä vedosta.')));
    const tools = Object.entries(S.tools).sort((a, b) => b[1] - a[1]).map(([id, v]) => ({ label: TOOL_NAMES[id] || id, v }));
    grid.append(card('Työkalut', 'Vetoja ja lätkäisyjä työkaluittain', tools.length ? rowsChart(tools, tip, { unit: (v) => fmtN(v) }) : empty('Työkalut tilastoituvat käytön mukaan.')));
    grid.append(card('Tuomariston arviot', 'Viimeisimmät arviot 0–10', S.juryHist.length ? juryChart(S.juryHist, tip) : empty('Pyydä tuomariston arvio vapaassa maalauksessa (J).')));
    wrap.append(grid);
    return wrap;
  }

  function render() {
    tA.setAttribute('aria-pressed', tab === 'ach'); tS.setAttribute('aria-pressed', tab === 'stats');
    sum.textContent = `${count()}/${ACHIEVEMENTS.length} tarraa avattu`;
    body.replaceChildren(tab === 'ach' ? renderAch() : renderStats());
    body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap');
  }
  function open(t = tab) { tab = t; render(); root.hidden = false; root.scrollTop = 0; requestAnimationFrame(() => root.classList.add('in')); back.focus({ preventScroll: true }); }
  function close() { root.classList.remove('in'); root.hidden = true; tip.hidden = true; onBack?.(); }
  return { open, close, render, root, isOpen: () => !root.hidden };
}
