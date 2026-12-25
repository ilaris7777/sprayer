import { el, dialog } from './ui.js';
import { PALETTE, COLOR_BY_ID } from '../data/palette.js';
import { CAPS, CAP_BY_ID } from '../data/caps.js';
import { PAINTS } from '../data/paints.js';
import { canPrice, packPrice, BULK, CAP_SHOP, TOOLS, reachTable, fmtMoney, fmtMl, fmtTime, lineOf, capLife, CAN_ML } from './economy.js';

// Shop "Purkkikauppa Kide & Routa": paints, caps, tools and the backpack view.
// Builders may extend tabs via SHOP_TABS.push({ id, name, render(body, career, refresh) }).
export const SHOP_TABS = [];
const linesFor = (c) => (c.type === 'std' ? ['matte', 'gloss'] : [c.type]);

let last = { sel: 'g0', line: 'matte' }; // the colour looked at last, for this session
const SPECIALS = ['Neon', 'Metalli', 'Candy'];
// colours in rows by family, in the same order as in the studio
function families() {
  const rows = []; for (const c of PALETTE) { const name = SPECIALS.includes(c.family) ? 'Erikois' : c.family; let r = rows.find((x) => x.name === name); if (!r) rows.push(r = { name, list: [] }); r.list.push(c); }
  return rows;
}
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000; };
const purkkia = (n) => (n === 1 ? '1 purkki' : `${n} purkkia`);
// opts: tab = 'maalit' | 'capit' | 'valineet' | 'reppu' | an added tab, color = the colour to show first
export function openShop(career, { tab = 'maalit', color = null, onClose } = {}) {
  const d = dialog('wide ura-shop');
  let cur = tab, sel = COLOR_BY_ID[color] ? color : last.sel, line = linesFor(COLOR_BY_ID[sel]).includes(last.line) ? last.line : linesFor(COLOR_BY_ID[sel])[0];
  const head = el('div', 'ura-shop-h');
  const wallet = el('span', 'ura-wallet');
  const tabs = el('div', 'ura-tabs'); tabs.setAttribute('role', 'tablist');
  const body = el('div', 'ura-shop-b');
  head.append(el('h2', '', 'Purkkikauppa'), tabs, wallet);
  const close = el('button', 'btn accent', 'Takaisin'); close.onclick = () => d.close();
  const foot = el('div', 'row end'); foot.append(el('span', 'muted small ura-shop-note', 'Kaikki ostettu jää reppuun. Tyhjä purkki on poissa, vajaat säilyvät.'), close);
  d.append(head, body, foot);
  const all = [
    { id: 'maalit', name: 'Maalit', render: renderPaints },
    { id: 'capit', name: 'Capit', render: renderCaps },
    { id: 'valineet', name: 'Välineet', render: renderTools },
    { id: 'reppu', name: 'Reppu', render: renderBag },
    ...SHOP_TABS,
  ];
  let shown = null;
  const refresh = () => {
    wallet.textContent = fmtMoney(career.money);
    const typing = tabs.contains(document.activeElement), y = shown === cur ? body.scrollTop : 0;
    tabs.replaceChildren(...all.map((t) => { const b = el('button', `ura-tab${t.id === cur ? ' on' : ''}`, t.name); b.type = 'button'; b.dataset.tab = t.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', t.id === cur); b.onclick = () => { cur = t.id; refresh(); }; return b; }));
    if (typing) tabs.querySelector('.on')?.focus();
    const t = all.find((x) => x.id === cur) || all[0];
    body.replaceChildren(); body.dataset.tab = t.id; t.render(body, career, refresh); body.classList.toggle('still', shown === cur); body.scrollTop = y; shown = cur; // the same tab again: no new entrance
  };
  tabs.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); cur = all[(all.findIndex((x) => x.id === cur) + k + all.length) % all.length].id; refresh(); tabs.querySelector('.on')?.focus(); });
  const buyFx = (btn, ok) => { btn.classList.remove('buy-ok', 'buy-no'); void btn.offsetWidth; btn.classList.add(ok ? 'buy-ok' : 'buy-no'); };

  function renderPaints(b) {
    const grid = el('div', 'ura-swatches'), more = el('div', 'ura-again'), left = el('div', 'ura-pleft'), right = el('div', 'ura-pright'), wrap = el('div', 'ura-paints'), sws = new Map();
    const mark = (id) => { // one swatch: the number of cans in it, and the ring of the picked one
      const s = sws.get(id), n = career.cansOf(id).length, c = COLOR_BY_ID[id]; s.classList.toggle('on', id === sel); s.classList.toggle('own', n > 0); s.tabIndex = id === sel ? 0 : -1;
      s.querySelector('i').textContent = n || ''; s.title = `${c.name} · ${n ? `repussa ${purkkia(n)}, ${fmtMl(career.mlOf(id))}` : 'ei repussa'}`; s.setAttribute('aria-label', s.title);
    };
    const pick = (id, focus) => { const old = sel; sel = id; if (!linesFor(COLOR_BY_ID[id]).includes(line)) line = linesFor(COLOR_BY_ID[id])[0]; last = { sel, line }; mark(old); mark(sel); info(); if (focus) sws.get(sel).focus(); };
    for (const f of families()) {
      const row = el('div', `ura-fam${f.list.length > 4 ? ' two' : ''}`); row.append(el('span', '', f.name));
      const box = el('div', 'ura-fam-c');
      for (const c of f.list) {
        const s = el('button', `ura-sw ${c.type}${lum(c.hex) > 150 ? ' light' : ''}`); s.type = 'button'; s.dataset.id = c.id; s.style.setProperty('--c', c.hex); s.append(el('i', ''));
        s.onclick = () => pick(c.id); sws.set(c.id, s); box.append(s);
      }
      row.append(box); grid.append(row);
    }
    // arrows walk the colours where they lie on the page, plus buys one more
    grid.addEventListener('keydown', (e) => {
      if (e.key === '+') { e.preventDefault(); right.querySelector('.ura-buys .btn')?.click(); return; }
      const v = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!v || !e.target.dataset.id) return; e.preventDefault();
      const a = e.target.getBoundingClientRect(); let best = null, bd = 1e9;
      for (const [id, s] of sws) { const r = s.getBoundingClientRect(), x = r.x - a.x, y = r.y - a.y, along = x * v[0] + y * v[1], side = Math.abs(x * v[1]) + Math.abs(y * v[0]); if (along > 4 && along + side * 3 < bd) { bd = along + side * 3; best = id; } }
      if (best) pick(best, true);
    });
    const buy = (id, ln, n, bt) => {
      const before = career.cansOf(id).length, ok = career.buyCans(id, ln, n); buyFx(bt, ok); if (!ok) return;
      mark(id); const s = sws.get(id); s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); setTimeout(() => { if (d.isConnected && cur === 'maalit') info(bt.dataset.k); }, before ? 200 : 260);
    };
    const buyBtn = (id, ln, n, text, key, cls = 'btn accent') => { const p = career.priceCans(id, ln, n), bt = el('button', cls, text(fmtMoney(p))); bt.type = 'button'; bt.dataset.k = key; bt.disabled = !career.canAfford(p); if (bt.disabled) bt.title = `Rahaa puuttuu ${fmtMoney(p - career.money)}`; bt.onclick = () => buy(id, ln, n, bt); return bt; };
    function info(focusKey) {
      const c = COLOR_BY_ID[sel], ln = lineOf(sel, line), top = el('div', 'ura-pinfo');
      const can = el('div', 'ura-bigcan'); can.style.setProperty('--c', c.hex); can.append(el('span', '', PAINTS[ln].name));
      const txt = el('div', 'ura-ptxt');
      txt.append(el('h3', '', c.name), el('small', 'muted', `${c.code} · ${PAINTS[ln].note}`));
      if (linesFor(c).length > 1) { const lrow = el('div', 'ura-lines'); for (const l of linesFor(c)) { const bt = el('button', `ura-seg${l === line ? ' on' : ''}`, PAINTS[l].name); bt.type = 'button'; bt.dataset.k = `l-${l}`; bt.setAttribute('aria-pressed', l === line); bt.onclick = () => { line = l; last = { sel, line }; info(`l-${l}`); }; lrow.append(bt); } txt.append(lrow); }
      const own = career.cansOf(sel, ln), ml = own.reduce((a, x) => a + x.ml, 0), o = el('p', `ura-own${own.length ? '' : ' none'}`);
      const minis = el('span', 'ura-bagcans'); for (const k of [...own].sort((a, x) => x.ml - a.ml).slice(0, 12)) minis.append(miniCan(k.ml, c.hex));
      o.append(minis, el('span', '', own.length ? `Repussa ${purkkia(own.length)}, ${fmtMl(ml)}` : 'Ei vielä repussa')); txt.append(o);
      const buys = el('div', 'ura-buys');
      buys.append(buyBtn(sel, ln, 1, (p) => `Osta 1 · ${p}`, 'b1'), buyBtn(sel, ln, BULK.n, (p) => `Osta ${BULK.n} · ${p}`, 'b6', 'btn')); buys.append(el('small', 'muted', `${BULK.n} kerralla on 10 % halvempi`));
      txt.append(buys); top.append(can, txt);
      const tbl = el('table', 'ura-reach'), hr = el('tr'); ['Cap', 'Suihkua', 'Viivaa', 'Pintaa'].forEach((t) => hr.append(el('th', '', t))); tbl.append(hr);
      for (const r of reachTable(sel, ln)) {
        const tr = el('tr', career.hasCap(r.capId) ? 'own' : '');
        tr.append(el('td', '', r.name), el('td', '', fmtTime(r.seconds)), el('td', '', `${Math.round(r.metres)} m`), el('td', '', `${r.areaM2.toFixed(1).replace('.', ',')} m²`)); tbl.append(tr);
      }
      const reach = el('div', 'ura-reachbox'); reach.append(el('h4', '', 'Mihin yksi täysi purkki riittää'), tbl, el('small', 'muted', 'Vihreät capit ovat sinulla. Valumat ja testit vievät osan.'));
      right.replaceChildren(top, reach); again();
      if (focusKey) wrap.querySelector(`[data-k="${focusKey}"]`)?.focus();
    }
    // the colours that were on the belt last, one button each for one more can
    function again() {
      const mem = Object.values(career.d.belts || {}).at(-1)?.keys || [], keys = [...new Set(mem)].filter((k) => COLOR_BY_ID[k.split('|')[0]]).slice(0, 6), row = el('div', 'ura-again-r'); if (!keys.length) return;
      more.replaceChildren(el('h4', '', 'Viimeksi vyöllä'), row);
      for (const k of keys) {
        const [id, l] = k.split('|'), c = COLOR_BY_ID[id], ln = linesFor(c).includes(l) ? l : linesFor(c)[0], // a line this counter does not sell is offered in its usual one
           ml = career.mlOf(id, ln), p = career.priceCans(id, ln, 1), bt = el('button', `ura-more1${ml < CAN_ML * .35 ? ' low' : ''}`); bt.type = 'button'; bt.dataset.k = `a-${k}`; bt.style.setProperty('--c', c.hex);
        bt.append(el('i', ''), el('b', '', c.name), el('small', '', ml ? `jäljellä ${fmtMl(ml)}` : 'loppu'), el('span', '', `+1 · ${fmtMoney(p)}`)); bt.disabled = !career.canAfford(p); bt.title = `Osta yksi: ${c.name}, ${PAINTS[ln].name}`; bt.onclick = () => buy(id, ln, 1, bt); row.append(bt);
      }
    }
    for (const id of sws.keys()) mark(id);
    left.append(grid, more); wrap.append(left, right); b.append(wrap); info();
  }
  const miniCan = (ml, hex) => { const m = el('span', 'ura-minican'), f = el('i'); f.style.height = `${Math.round((ml / CAN_ML) * 100)}%`; f.style.background = hex; m.append(f); m.title = fmtMl(ml); return m; };
  function renderCaps(b) {
    const list = el('div', 'ura-caplist');
    for (const c of CAPS) {
      const sh = CAP_SHOP[c.id] || {}, own = career.capCount(c.id), st = career.d.inv.caps[c.id];
      const row = el('div', `ura-caprow${own ? ' own' : ''}`);
      const dot = el('i', 'ura-capdot'); dot.style.width = dot.style.height = `${Math.min(26, 6 + c.maxW * 2)}px`; dot.style.filter = `blur(${(1 - c.edge) * 3}px)`;
      const tx = el('div'); tx.append(el('b', '', c.name), el('small', 'muted', `${c.cls} · ${c.use}`));
      const life = el('span', 'small', sh.stock ? 'Vakiocap, tulee jokaisen purkin mukana' : `Kestää noin ${fmtMl(capLife(c.id))} maalia`);
      const ow = el('span', 'ura-capown', sh.stock ? '∞' : `${own} kpl`);
      if (st && st.n > 0) { const bar = el('span', 'ura-wear'); const i = el('i'); i.style.width = `${Math.round((1 - st.wear) * 100)}%`; bar.append(i); ow.append(bar); }
      row.append(dot, tx, life, ow);
      if (!sh.stock) for (const n of [1, 5]) { const p = career.priceCap(c.id, n), bt = el('button', 'btn small', `${n === 1 ? 'Osta 1' : n} · ${fmtMoney(p)}`); bt.disabled = !career.canAfford(p); bt.onclick = () => { const ok = career.buyCap(c.id, n); buyFx(bt, ok); if (ok) setTimeout(refresh, 260); }; row.append(bt); }
      list.append(row);
    }
    b.append(list);
  }
  function renderTools(b) {
    const list = el('div', 'ura-toollist');
    for (const t of TOOLS) {
      const own = career.toolCount(t.id), row = el('div', `ura-toolrow${own ? ' own' : ''}`);
      const tx = el('div'); tx.append(el('b', '', t.name), el('small', 'muted', t.desc));
      const ow = el('span', 'ura-capown', t.kind === 'gear' ? (own ? 'Omistat' : '') : t.kind === 'pot' ? `${fmtMl(career.d.inv.pots.reduce((a, p) => a + p.ml, 0))} yhteensä` : `${own} jäljellä`);
      row.append(tx, ow);
      const potColor = COLOR_BY_ID[sel]?.type === 'std' ? sel : 'g7';
      const bt = el('button', 'btn small accent', t.kind === 'pot' ? `${COLOR_BY_ID[potColor].name} · ${fmtMoney(career.priceTool(t.id))}` : fmtMoney(career.priceTool(t.id)));
      bt.disabled = (t.kind === 'gear' && own > 0) || (t.needs && !career.hasTool(t.needs)) || !career.canAfford(career.priceTool(t.id));
      if (t.needs && !career.hasTool(t.needs)) bt.title = 'Vaatii ensin pienemmän repun';
      bt.onclick = () => { const ok = career.buyTool(t.id, 1, potColor); buyFx(bt, ok); if (ok) setTimeout(refresh, 260); };
      row.append(bt); list.append(row);
    }
    b.append(el('p', 'muted small', 'Emulsiomaalin sävy on Maalit-välilehdellä valittu tavallinen väri.'), list);
  }
  function renderBag(b) {
    const g = career.canGroups().sort((a, x) => PALETTE.findIndex((c) => c.id === a.colorId) - PALETTE.findIndex((c) => c.id === x.colorId));
    const tot = career.totalMl();
    b.append(el('p', 'ura-bagsum', `${career.d.inv.cans.length} purkkia, ${fmtMl(tot)} maalia. Vyölle mahtuu ${career.beltSlots}.`));
    const list = el('div', 'ura-bag');
    for (const x of g) {
      const c = COLOR_BY_ID[x.colorId], row = el('div', 'ura-bagrow');
      const sw = el('i', 'ura-bagsw'); sw.style.background = c.hex;
      const cans = el('span', 'ura-bagcans');
      for (const k of x.cans.sort((a, b2) => b2.ml - a.ml)) cans.append(miniCan(k.ml, c.hex));
      row.append(sw, el('b', '', c.name), el('small', 'muted', PAINTS[x.line].name), cans, el('span', 'small', fmtMl(x.ml)));
      list.append(row);
    }
    if (!g.length) list.append(el('p', 'muted', 'Reppu on tyhjä. Ilman maalia ei ole keikkaa.'));
    const caps = el('div', 'ura-chips');
    for (const [id, st] of Object.entries(career.d.inv.caps)) if (st.n > 0) caps.append(el('span', 'ura-chip item', `${CAP_BY_ID[id]?.name || id} × ${st.n}`));
    for (const [id, n] of Object.entries(career.d.inv.tools)) if (n > 0) caps.append(el('span', 'ura-chip', `${TOOLS.find((t) => t.id === id)?.name || id}${n > 1 ? ` × ${n}` : ''}`));
    for (const p of career.d.inv.pots) caps.append(el('span', 'ura-chip', `Emulsio ${COLOR_BY_ID[p.colorId]?.name} ${fmtMl(p.ml)}`));
    b.append(list, el('h4', '', 'Capit ja välineet'), caps);
  }
  const offM = career.on('money', () => { wallet.textContent = fmtMoney(career.money); });
  d.addEventListener('close', () => { offM(); career.save(); d.remove(); onClose?.(); }, { once: true });
  refresh(); d.showModal(); (body.querySelector('.ura-sw.on') || tabs.querySelector('.on'))?.focus({ preventScroll: true });
  return d;
}
export { canPrice };
