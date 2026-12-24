import { el, dialog } from './ui.js';
import { PALETTE, COLOR_BY_ID } from '../data/palette.js';
import { CAPS, CAP_BY_ID } from '../data/caps.js';
import { PAINTS } from '../data/paints.js';
import { canPrice, packPrice, BULK, CAP_SHOP, TOOLS, reachTable, fmtMoney, fmtMl, fmtTime, lineOf, capLife, CAN_ML } from './economy.js';

// Shop "Purkkikauppa Kide & Routa": paints, caps, tools and the backpack view.
// Builders may extend tabs via SHOP_TABS.push({ id, name, render(body, career, refresh) }).
export const SHOP_TABS = [];
const linesFor = (c) => (c.type === 'std' ? ['matte', 'gloss'] : [c.type]);

export function openShop(career, { tab = 'maalit', onClose } = {}) {
  const d = dialog('wide ura-shop');
  let cur = tab, sel = 'g0', line = 'matte';
  const head = el('div', 'ura-shop-h');
  const wallet = el('span', 'ura-wallet');
  const tabs = el('div', 'ura-tabs');
  const body = el('div', 'ura-shop-b');
  head.append(el('h2', '', 'Purkkikauppa'), wallet, tabs);
  const close = el('button', 'btn accent', 'Valmis'); close.onclick = () => d.close();
  const foot = el('div', 'row end'); foot.append(el('span', 'muted small ura-shop-note', 'Kaikki ostettu jää reppuun. Tyhjä purkki on poissa, vajaat säilyvät.'), close);
  d.append(head, body, foot);
  const all = [
    { id: 'maalit', name: 'Maalit', render: renderPaints },
    { id: 'capit', name: 'Capit', render: renderCaps },
    { id: 'valineet', name: 'Välineet', render: renderTools },
    { id: 'reppu', name: 'Reppu', render: renderBag },
    ...SHOP_TABS,
  ];
  const refresh = () => {
    wallet.textContent = fmtMoney(career.money);
    tabs.replaceChildren(...all.map((t) => { const b = el('button', `ura-tab${t.id === cur ? ' on' : ''}`, t.name); b.onclick = () => { cur = t.id; refresh(); }; return b; }));
    const t = all.find((x) => x.id === cur) || all[0];
    body.replaceChildren(); t.render(body, career, refresh);
  };
  const buyFx = (btn, ok) => { btn.classList.remove('buy-ok', 'buy-no'); void btn.offsetWidth; btn.classList.add(ok ? 'buy-ok' : 'buy-no'); };

  function renderPaints(b) {
    const grid = el('div', 'ura-swatches');
    const groups = {};
    for (const c of PALETTE) (groups[c.family] ||= []).push(c);
    for (const [fam, list] of Object.entries(groups)) {
      const col = el('div', 'ura-fam'); col.title = fam;
      for (const c of list) {
        const owned = career.mlOf(c.id);
        const s = el('button', `ura-sw${c.id === sel ? ' on' : ''}${owned ? ' own' : ''}`); s.style.setProperty('--c', c.hex); s.title = `${c.name} ${c.code}`;
        if (owned) s.append(el('i', '', String(career.cansOf(c.id).length)));
        s.onclick = () => { sel = c.id; if (!linesFor(c).includes(line)) line = linesFor(c)[0]; refresh(); };
        col.append(s);
      }
      grid.append(col);
    }
    const c = COLOR_BY_ID[sel], ln = lineOf(sel, line);
    const info = el('div', 'ura-pinfo');
    const can = el('div', 'ura-bigcan'); can.style.setProperty('--c', c.hex); can.append(el('span', '', PAINTS[ln].name));
    const txt = el('div');
    txt.append(el('h3', '', c.name), el('small', 'muted', `${c.code} · ${PAINTS[ln].note}`));
    const lrow = el('div', 'ura-lines');
    for (const l of linesFor(c)) { const bt = el('button', `btn small ${l === line ? 'accent' : 'ghost'}`, PAINTS[l].name); bt.onclick = () => { line = l; refresh(); }; lrow.append(bt); }
    const own = career.cansOf(sel, ln), ml = own.reduce((a, x) => a + x.ml, 0);
    txt.append(lrow, el('p', 'ura-own', own.length ? `Repussa ${own.length} purkkia, yhteensä ${fmtMl(ml)}` : 'Ei repussa'));
    const buys = el('div', 'ura-buys');
    for (const n of [1, BULK.n]) {
      const p = career.priceCans(sel, ln, n), bt = el('button', 'btn accent', n === 1 ? `Osta 1 · ${fmtMoney(p)}` : `Osta ${n} · ${fmtMoney(p)} (-10 %)`);
      bt.disabled = !career.canAfford(p);
      bt.onclick = () => { const ok = career.buyCans(sel, ln, n); buyFx(bt, ok); if (ok) setTimeout(refresh, 260); };
      buys.append(bt);
    }
    txt.append(buys); info.append(can, txt);
    // reach estimate per cap
    const tbl = el('table', 'ura-reach');
    const hr = el('tr'); ['Cap', 'Suihkua', 'Viivaa', 'Pintaa', ''].forEach((t) => hr.append(el('th', '', t))); tbl.append(hr);
    for (const r of reachTable(sel, ln)) {
      const tr = el('tr', career.hasCap(r.capId) ? 'own' : '');
      tr.append(el('td', '', r.name), el('td', '', fmtTime(r.seconds)), el('td', '', `${Math.round(r.metres)} m`), el('td', '', `${r.areaM2.toFixed(1).replace('.', ',')} m²`), el('td', 'muted', career.hasCap(r.capId) ? 'omistat' : ''));
      tbl.append(tr);
    }
    const reach = el('div', 'ura-reachbox'); reach.append(el('h4', '', 'Riittävyysarvio yhdelle täydelle purkille'), tbl, el('small', 'muted', 'Ravistettu purkki, tasainen 30 cm/s veto. Valumat, testisuihkut ja tyhjenevän purkin sputterointi vievät loput.'));
    const right = el('div', 'ura-pright'); right.append(info, reach);
    const wrap = el('div', 'ura-paints'); wrap.append(grid, right); b.append(wrap);
  }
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
      if (!sh.stock) for (const n of [1, 5]) { const p = career.priceCap(c.id, n), bt = el('button', 'btn small', `${n} · ${fmtMoney(p)}`); bt.disabled = !career.canAfford(p); bt.onclick = () => { const ok = career.buyCap(c.id, n); buyFx(bt, ok); if (ok) setTimeout(refresh, 260); }; row.append(bt); }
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
      for (const k of x.cans.sort((a, b2) => b2.ml - a.ml)) { const m = el('span', 'ura-minican'); const f = el('i'); f.style.height = `${Math.round((k.ml / CAN_ML) * 100)}%`; f.style.background = c.hex; m.append(f); m.title = fmtMl(k.ml); cans.append(m); }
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
  refresh(); d.showModal();
  return d;
}
export { canPrice };
