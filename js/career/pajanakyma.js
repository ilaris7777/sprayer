// Screens of the studio economy: the shop tabs "Paja" and "Kirppis" and the notebook tab "Paja". The rules are in paja.js and
// kirppis.js, the drawing in pajakuva.js and the looks in css/ura-talous.css.
import { el, playScene, lineEl } from './ui.js';
import { openShop, SHOP_TABS } from './shop.js';
import { registerTab } from './notebook.js';
import { PALETTE, COLOR_BY_ID } from '../data/palette.js';
import { fmtMoney, fmtMl, lineOf, CAN_ML, HALPIS } from './economy.js';
import { TIERS, tierOf, nextTier, whyNotBuild, build, CRATE, cratePrice, buyCrate, works, shown, studio, weekly, tinOf, emptyTin, visitor, guestBook, VISITORS, canParty, party, PARTY, PARTY_SCENE, SHOWS, showRep, whyNotShow, holdShow, showScene, practiceWalls, practiceWall, mixOf, potColors, mixMl, mix, FILL, empties, fillsLeft, whyNotFill, fillCan, SCENES } from './paja.js';
import { SHADES, SHADE, daysLeft, weekShades, shadeLeft, shadePrice, shadesFound, buyShade, halpisPrice, buyHalpis, HALPIS_PACK, BOX, boxHere, buyBox, teroSays } from './kirppis.js';
import { planSvg } from './pajakuva.js';
import { openPractice } from './types/omaseina.js';
import { dutyLines, independent, INDEPENDENT } from './types/sopimus.js';

const btn = (cls, text, fn, off = false) => { const b = el('button', `btn ${cls}`, text); b.type = 'button'; b.disabled = !!off; b.onclick = fn; return b; };
const box = (title, ...kids) => { const b = el('section', 'tal-box'); if (title) b.append(el('h4', '', title)); b.append(...kids.filter(Boolean)); return b; };
const dot = (hex, cls = '') => { const i = el('i', `tal-dot ${cls}`); i.style.background = hex; return i; };
const p = (text, cls = 'muted') => el('p', cls, text);
const bar = (frac) => { const b = el('span', 'tal-bar'), i = el('i'); i.style.width = `${Math.round(100 * Math.max(0, Math.min(1, frac)))}%`; b.append(i); return b; };
const works1 = (n) => (n === 1 ? 'yhden työn' : `${n} työn`);
// the head of the shop says where we are; the next tab click puts its own name back
function titled(body, name) {
  const d = body.closest('.ura-shop'), h = d?.querySelector('.ura-shop-h h2'), tabs = d?.querySelector('.ura-tabs'); if (!h || !tabs) return;
  h.dataset.home ||= h.textContent; h.textContent = name;
  if (!tabs.dataset.tal) { tabs.dataset.tal = '1'; tabs.addEventListener('click', () => { h.textContent = h.dataset.home; }, true); }
}
let hub = null;
const view = { room: 0, crate: 'g0', line: 'matte', a: null, b: null, ratio: 2, fill: null, own: true, cheap: 'g0', pack: 1 };

// ---------- the studio ----------
export const openPaja = (career, onClose) => { view.room = 0; return openShop(career, { tab: 'paja', onClose }); };
function renderPaja(body, career, refresh) {
  titled(body, 'Oma paja');
  const root = el('div', 'tal-paja'), left = el('div', 'tal-left'), plan = el('div', 'tal-plan'), foot = el('div', 'tal-foot'), pick1 = el('div', 'tal-onwall'), panel = el('div', 'tal-panel');
  left.append(plan, foot, pick1); root.append(left, panel); body.append(root);
  const t0 = tierOf(career); if (!view.room || (view.room > t0 && view.room !== t0 + 1)) view.room = !t0 || (nextTier(career) && !whyNotBuild(career)) ? t0 + 1 : t0;
  const pick = (n, key) => { view.room = n; draw(); if (key) plan.querySelector(`[data-room="${n}"]`)?.focus(); };
  const scene = (lines, title) => playScene(lines, { title, chapter: career.d.chapter });
  function draw(opened = 0) {
    const t = tierOf(career), n = view.room;
    plan.innerHTML = planSvg(career, { sel: n }); // only constants, palette colours and own pictures: nothing typed by a player
    for (const g of plan.querySelectorAll('[data-room]')) {
      const k = Number(g.dataset.room); if (k === opened) g.classList.add('opened');
      g.addEventListener('click', () => pick(k)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k, true); } });
    }
    drawFoot(t); pick1.replaceChildren(...(t >= 2 && t < 4 ? [el('small', 'muted', 'Seinällä nyt'), picture(false)] : [])); panel.replaceChildren(...(n > t ? buyRoom(n, t) : [null, closet, workshop, lab, hall][n](t)).filter(Boolean)); panel.scrollTop = 0;
  }
  function drawFoot(t) {
    const nx = nextTier(career), ring = el('span', 'tal-ring'); for (let i = 1; i <= 4; i++) ring.append(el('i', i <= t ? 'on' : ''));
    foot.replaceChildren(ring, el('b', '', `Avaimia ${t}/4`));
    if (nx) { const g = el('span', 'tal-goal'); g.append(el('small', '', career.d.chapter < nx.chapter ? `${nx.name} aukeaa luvussa ${nx.chapter}` : `${nx.name} ${fmtMoney(Math.min(career.money, nx.price))} / ${fmtMoney(nx.price)}`), bar(career.d.chapter < nx.chapter ? 0 : career.money / nx.price)); foot.append(g); } else foot.append(el('small', 'muted', 'Kertun nippu on sun.'));
    const tin = tinOf(career); if (tin) { const b = btn('small tal-tinb', `Kahvipurkki ${fmtMoney(tin)}`, () => pick(2)); b.prepend(el('i', 'tal-coinb')); foot.append(b); }
  }
  const head = (n, sub, tag) => { const h = el('header', 'tal-ph'); h.append(el('small', 'ura-kicker', sub), el('h3', '', TIERS[n].name), p(TIERS[n].blurb)); if (tag) h.append(el('span', 'ura-chip skill ok', tag)); return h; };

  function buyRoom(n, t) {
    const x = TIERS[n], next = n === t + 1, why = next ? whyNotBuild(career) : `Ensin ${TIERS[n - 1].name.toLowerCase()}`, short = x.price - career.money;
    const ul = el('ul', 'tal-gives'); x.gives.forEach((g) => ul.append(el('li', '', g)));
    const b = btn('accent tal-buy', `Osta avain · ${fmtMoney(x.price)}`, async () => { if (!build(career)) return; draw(n); await scene(SCENES[n], x.name); }, why);
    const note = why ? el('p', 'tal-why', next && career.d.chapter >= x.chapter && short > 0 ? `Vielä ${fmtMoney(short)}` : why) : p('Maksat kerran. Paja on sun koko uran ajan.', 'muted small');
    return [head(n, `Kertun nippu, avain ${n}/4`), ul, b, note];
  }
  function closet() {
    const cans = career.d.inv.cans, open = cans.filter((c) => c.ml < CAN_ML - 1).length, c = COLOR_BY_ID[view.crate], ln = lineOf(view.crate, view.line), price = cratePrice(career, view.crate, ln);
    const chips = el('div', 'ura-chips'); chips.append(el('span', 'ura-chip', `Hyllyssä ${cans.length} purkkia`), el('span', 'ura-chip skill ok', open ? `${open} vajaata valmiiksi ravistettuna` : 'Vajaat pysyvät lämpiminä'));
    const grid = el('div', 'tal-grid'); for (const k of PALETTE) { if (k.type !== 'std') continue; const s = el('button', `tal-sw${k.id === view.crate ? ' on' : ''}${career.mlOf(k.id) ? ' own' : ''}`); s.type = 'button'; s.style.setProperty('--c', k.hex); s.title = k.name; s.setAttribute('aria-label', k.name); s.onclick = () => { view.crate = k.id; draw(); }; grid.append(s); }
    const row = el('div', 'tal-row'), name = el('span', 'tal-pick'); name.append(dot(c.hex, 'big'), el('b', '', c.name), el('small', 'muted', career.mlOf(c.id) ? `repussa ${career.cansOf(c.id).length}` : ''));
    const seg = el('span', 'tal-seg'); for (const [id, nm] of [['matte', 'Matta'], ['gloss', 'Kiilto']]) seg.append(btn(`small ${ln === id ? 'accent' : 'ghost'}`, nm, () => { view.line = id; draw(); })); row.append(name, seg);
    const full = career.priceCans(view.crate, ln, 1) * CRATE.n, buy = el('div', 'tal-row'); buy.append(btn('accent', `Tilaa ${CRATE.n} · ${fmtMoney(price)}`, () => { if (buyCrate(career, view.crate, ln)) draw(); }, !career.canAfford(price)), el('small', 'tal-save', `Säästö ${fmtMoney(full - price)}`));
    return [head(1, 'Avain 1/4'), chips, box('Laatikkotilaus', p(`${CRATE.n} purkkia samaa sävyä, ${Math.round(CRATE.off * 100)} % halvemmalla kuin yksitellen.`, 'muted small'), grid, row, buy)];
  }
  function picture(big) { // the work on the show wall and the arrows to change it; without big only its name, the drawing shows the rest
    const list = works(career), w = shown(career); if (!w) return p('Seinä odottaa ensimmäistä hyväksyttyä maalausta.', 'muted small');
    const f = el('figure', `tal-pic${big ? '' : ' slim'}`); if (big) { const img = el('img'); img.src = w.thumb; img.alt = w.title; f.append(img); } f.append(el('figcaption', '', w.title));
    if (list.length > 1) for (const [cls, txt, by, lab] of [['prev', '‹', -1, 'Edellinen työ'], ['next', '›', 1, 'Seuraava työ']]) { const b = btn(`tal-ar ${cls}`, txt, () => { const s = studio(career); s.show = ((s.show || 0) + by + list.length) % list.length; career.save(); draw(); }); b.setAttribute('aria-label', lab); f.append(b); }
    return f;
  }
  function workshop() {
    const cur = practiceWall(career), walls = el('div', 'tal-chips'); for (const [id, nm] of practiceWalls(career)) walls.append(btn(`small ${id === cur ? 'on' : 'ghost'}`, nm, () => { studio(career).wall = id; career.save(); draw(); }));
    const go = (own) => () => { const d = body.closest('dialog'), back = () => openPaja(career, () => hub?.render()); if (hub?.runner.active) return; view.room = 2; d?.close(); openPractice(hub, { own, wall: cur, onBack: back }); };
    const own = el('div', 'tal-row'); own.append(btn('accent', 'Omilla purkeilla', go(true), career.totalMl() < 20), btn('', 'Koulun purkeilla', go(false)));
    const tin = tinOf(career), row = el('div', 'tal-row tal-tin'); row.append(el('b', tin ? 'on' : '', fmtMoney(tin)), btn(tin ? 'accent small' : 'small ghost', 'Tyhjennä purkki', () => { if (emptyTin(career)) draw(); }, !tin), el('small', 'muted', `Noin ${fmtMoney(weekly(career))} viikossa. Viikko on seitsemän työtä.`));
    return [head(2, 'Avain 2/4'), box('Harjoitusseinä', p('Ei tilaajaa, ei kelloa, ei tuomaristoa. Omat purkit kuluvat, koulun purkit eivät.', 'muted small'), walls, own), box('Kahvipurkki', row, lineEl(visitor(career)))];
  }
  function lab() {
    const pots = potColors(career), ids = pots.map((x) => x.id), out = [head(3, 'Avain 3/4')], R = [[1, 3], [1, 2], [1, 1], [2, 1], [3, 1]];
    if (!ids.includes(view.a)) view.a = ids[0] || null; if (!ids.includes(view.b) || view.b === view.a) view.b = ids.find((x) => x !== view.a) || null;
    const jars = (k) => { const r = el('div', 'tal-jars'); for (const x of pots) { const c = COLOR_BY_ID[x.id], j = el('button', `tal-jar${view[k] === x.id ? ' on' : ''}`); j.type = 'button'; j.title = `${c.name}, ${fmtMl(x.ml)}`; j.setAttribute('aria-label', j.title); const f = el('i'); f.style.cssText = `background:${c.hex};height:${Math.round(100 * Math.min(0.92, 0.25 + x.ml / 1400))}%`; j.append(f); j.onclick = () => { const o = k === 'a' ? 'b' : 'a'; if (view[o] === x.id) view[o] = view[k]; view[k] = x.id; draw(); }; r.append(j); } return r; };
    if (pots.length < 2) out.push(box('Sekoituspöytä', p('Pöydälle tarvitaan kaksi eri emulsiota. Niitä myydään Välineet-hyllyllä, ja sävyn valitset maalihyllystä.', 'muted small')));
    else {
      const [ra, rb] = R[view.ratio], to = mixOf(view.a, view.b, ra, rb), ml = mixMl(career, view.a, view.b, ra, rb), A = COLOR_BY_ID[view.a], B = COLOR_BY_ID[view.b], c = COLOR_BY_ID[to];
      const seg = el('div', 'tal-seg'); R.forEach(([x, y], i) => seg.append(btn(`small ${i === view.ratio ? 'accent' : 'ghost'}`, `${x}:${y}`, () => { view.ratio = i; draw(); })));
      const eq = el('div', 'tal-mix'); eq.append(dot(A.hex, 'big'), el('span', '', '+'), dot(B.hex, 'big'), el('span', '', '='), dot(c?.hex || '#333', 'huge'), el('b', '', c ? c.name : 'Ei synny uutta'), el('small', 'muted', c ? fmtMl(ml) : ''));
      const two = el('div', 'tal-two'); two.append(jars('a'), jars('b'));
      out.push(box('Sekoituspöytä', two, seg, eq, btn('accent', c ? `Sekoita ${fmtMl(ml)}` : 'Sekoita', () => { const r = mix(career, view.a, view.b, ra, rb); if (r) { draw(); panel.querySelector('.tal-mix .huge')?.classList.add('pop'); } }, !c || ml < 50)));
    }
    if (!ids.includes(view.fill) || career.potMl(view.fill) < FILL.ml) view.fill = pots.find((x) => x.ml >= FILL.ml)?.id || ids[0] || null;
    const why = whyNotFill(career, view.fill), cs = el('div', 'tal-chips'); for (const x of pots) { const c = COLOR_BY_ID[x.id], b = btn(`small ${view.fill === x.id ? 'on' : 'ghost'}`, c.name, () => { view.fill = x.id; draw(); }, x.ml < FILL.ml); b.prepend(dot(c.hex)); cs.append(b); }
    const row = el('div', 'tal-row'); row.append(btn('accent', 'Täytä purkki', () => { if (fillCan(career, view.fill)) draw(); }, why), el('small', 'muted', why || `Tyhjiä ${empties(career)} · tänään vielä ${fillsLeft(career)}`));
    out.push(box('Täyttökone', p(`${FILL.ml} ml emulsiota ja tyhjä purkki tekevät yhden täyden mattapurkin.`, 'muted small'), pots.length ? cs : null, row));
    return out;
  }
  function hall() {
    const kids = [], n = works(career).length;
    if (canParty(career)) kids.push(p('Halli on valmis ja kuvia riittää. Kaikki kysyvät, koska ovi aukeaa.', 'muted small'), btn('accent tal-buy', `Pidä avajaiset · ${PARTY.money} € ja ${PARTY.rep} mainetta`, async () => { if (party(career)) { draw(); await scene(PARTY_SCENE, 'Avajaiset'); } }));
    else {
      if (n < PARTY.need) kids.push(p(`Avajaisiin tarvitaan ${PARTY.need} hyväksyttyä työtä seinälle. Nyt niitä on ${n}.`, 'muted small'));
      for (const x of SHOWS) { const why = whyNotShow(career, x.id), r = el('div', 'tal-show'), tx = el('span'); tx.append(el('b', '', x.name), el('small', 'muted', x.say)); r.append(tx, el('span', 'ura-chip rep', `+${showRep(career, x.id)} mainetta`), btn('small accent', fmtMoney(x.price), async () => { const res = holdShow(career, x.id); if (res) { const sc = showScene(career, x.id); draw(); await scene([...sc, ['', `${res.name} on ohi. ${res.rep} mainetta.`]], res.name); } }, why)); if (why) r.title = why; kids.push(r); }
      const w = SHOWS.map((x) => whyNotShow(career, x.id)), all = w.every(Boolean) && career.d.studio.party ? w[0] : ''; if (all && n >= PARTY.need) kids.push(el('p', 'tal-why', all));
    }
    return [head(4, 'Avain 4/4', 'Omat telineet, ei vuokria'), box('Takaseinällä nyt', picture(true)), box('Näyttelyt', ...kids)];
  }
  draw();
}

// ---------- the flea table ----------
let reveal = null; // the last opened box, shown until the tab is left
function renderKirppis(body, career, refresh) {
  titled(body, 'Kirppispöytä');
  const root = el('div', 'tal-kirppis'); body.append(root); reveal = null;
  function draw() {
    const top = el('div', 'tal-ktop'), left = daysLeft(career); top.append(lineEl(['tero', teroSays(career)]), el('span', 'ura-chip', `Pöytä vaihtuu ${works1(left)} päästä`));
    root.replaceChildren(top, shades(), boxCol(), cheap());
  }
  function shades() {
    const price = shadePrice(career), row = el('div', 'tal-week');
    for (const c of weekShades(career)) {
      const n = shadeLeft(career, c.id), own = career.cansOf(c.id).length, card = el('article', 'tal-shade'), can = el('div', 'ura-bigcan'); can.style.setProperty('--c', c.hex); can.append(el('span', '', 'Pieni erä'));
      const st = el('span', 'tal-stock'); for (let i = 0; i < SHADE.stock; i++) st.append(el('i', i < n ? 'on' : '')); st.title = `Jäljellä ${n}/${SHADE.stock}`;
      card.append(can, el('b', '', c.name), el('small', 'muted', `${c.code}${own ? ` · repussa ${own}` : ''}`), st, btn('accent small', n ? fmtMoney(price) : 'Loppu', () => { if (buyShade(career, c.id)) draw(); }, !n || !career.canAfford(price))); row.append(card);
    }
    const got = career.d.studio?.flea?.got || {}, book = el('div', 'tal-book'); for (const s of SHADES) { const i = dot(got[s.id] ? s.hex : 'transparent', got[s.id] ? 'got' : 'no'); i.title = got[s.id] ? s.name : 'Ei vielä löytynyt'; book.append(i); }
    return box('Viikon sävyt', p('Kaksi pientä erää viikossa. Näitä sävyjä ei ole kaupan hyllyssä.', 'muted small'), row, el('small', 'tal-booktx', `Sävykirja ${shadesFound(career)}/${SHADES.length}${shadesFound(career) >= SHADES.length ? ', täynnä' : `, täydestä ${SHADE.bonus} mainetta`}`), book);
  }
  function boxCol() {
    const here = boxHere(career), b = box('Kirppislaatikko'), art = el('div', `tal-crate${reveal ? ' open' : here ? '' : ' gone'}`); art.append(el('i', 'flap l'), el('i', 'flap r'), el('span', '', reveal ? 'AUKI' : here ? 'SEKALAISTA' : '')); b.append(art);
    if (reveal) { const l = el('div', 'tal-loot'); reveal.forEach((x, i) => { const r = el('div', `tal-item${x.rare ? ' rare' : ''}`); r.style.animationDelay = `${180 + i * 170}ms`; if (x.kind === 'can') { const m = el('span', 'ura-minican big'), f = el('i'); f.style.cssText = `height:${Math.round(x.frac * 100)}%;background:${x.hex}`; m.append(f); r.append(m); } else r.append(x.hex ? dot(x.hex, 'big') : el('i', `tal-ico ${x.kind}`)); r.append(el('b', '', x.text), el('small', 'muted', x.note)); l.append(r); }); b.append(l); return b; }
    b.append(p(here ? 'Vajaita purkkeja, capeja, joskus jotain ihan muuta. Laatikkoa ei saa avata ennen maksamista.' : 'Laatikko on myyty. Sulle.', 'muted small'), btn('accent', here ? `Osta laatikko · ${fmtMoney(BOX.price)}` : `Seuraava ${works1(daysLeft(career))} päästä`, () => { reveal = buyBox(career); draw(); }, !here || !career.canAfford(BOX.price)));
    return b;
  }
  function cheap() {
    const c = COLOR_BY_ID[view.cheap], row = el('div', 'tal-grid cheap'), n = view.pack, price = halpisPrice(career, view.cheap, n), own = career.cansOf(view.cheap, 'halpis').length;
    for (const id of HALPIS) { const k = COLOR_BY_ID[id], s = el('button', `tal-sw${id === view.cheap ? ' on' : ''}`); s.type = 'button'; s.style.setProperty('--c', k.hex); s.title = k.name; s.setAttribute('aria-label', k.name); s.onclick = () => { view.cheap = id; draw(); }; row.append(s); }
    const can = el('div', 'tal-cheapcan'), big = el('div', 'ura-bigcan'), tx = el('div'); big.style.setProperty('--c', c.hex); big.append(el('span', '', 'HALPIS')); tx.append(el('b', '', c.name), el('small', 'muted', own ? `Repussa ${own}` : 'Ei repussa'), row); can.append(big, tx);
    const seg = el('span', 'tal-seg'); for (const k of [1, HALPIS_PACK]) seg.append(btn(`small ${k === n ? 'accent' : 'ghost'}`, `${k} kpl`, () => { view.pack = k; draw(); }));
    const buy = el('div', 'tal-row'); buy.append(seg, btn('accent', `Osta · ${fmtMoney(price)}`, () => { if (buyHalpis(career, view.cheap, n)) draw(); }, !career.canAfford(price)));
    return box('Halpis', p('Kaupan omaa merkkiä. Ohut maali ja laiska paine: peittää kahdella kerroksella sen, minkä muut yhdellä. Pohjiin ja harjoitteluun.', 'muted small'), can, buy);
  }
  draw();
}

// ---------- the notebook ----------
function renderBook(body, career, { close }) {
  const root = el('div', 'tal-nb'), left = el('div', 'tal-nl'), right = el('div', 'tal-nr'), t = tierOf(career);
  const plan = el('div', 'tal-plan'); plan.innerHTML = planSvg(career, { still: true });
  const top = el('div', 'tal-row'); top.append(btn('accent', t ? 'Avaa paja' : 'Katso pajaa', () => { close(); openPaja(career, () => hub?.render()); }), el('small', 'muted', t ? `Avaimia ${t}/4 Kertun nipusta` : 'Vanha pumppaamo Haaralassa. Kertulla on avaimet.')); left.append(plan, top);
  const deals = dutyLines(career), list = el('div', 'tal-deals');
  for (const d of deals) { const r = el('div', `tal-deal${d.off ? ' off' : d.ok ? ' ok' : ''}`); r.append(dot(d.color || '#888', 'big')); const tx = el('span'); tx.append(el('b', '', d.name), el('small', '', d.text), el('small', 'muted', d.say)); r.append(tx); list.append(r); }
  if (!deals.length) list.append(p(independent(career) ? `Oma nimi, ei logoja. Purkkipisteen hyllyltä purkit ja välineet ${Math.round(INDEPENDENT.off * 100)} % halvemmalla, omista seinistä ${Math.round(INDEPENDENT.rep * 100)} % enemmän mainetta.` : 'Ei sopimuksia. Ensimmäinen puhelu tulee, kun nimi alkaa kiertää.', 'muted'));
  const g = guestBook(career).slice().reverse(), guests = el('div', 'tal-guests'); g.forEach((v) => guests.append(lineEl(v))); if (!g.length) guests.append(p(t >= 2 ? 'Tyhjennä kahvipurkki, niin näet, kuka siellä on käynyt.' : 'Vieraskirja avataan, kun pajan toinen ovi aukeaa.', 'muted'));
  left.append(box('Sopimukset', list)); right.append(box(g.length ? `Vieraskirja ${g.length}/${VISITORS.length}` : 'Vieraskirja', guests)); root.append(left, right); body.append(root);
}

export function initViews(app, h) {
  hub = h; if (SHOP_TABS.some((x) => x.id === 'paja')) return;
  SHOP_TABS.push({ id: 'paja', name: 'Paja', render: renderPaja }, { id: 'kirppis', name: 'Kirppis', render: renderKirppis });
  registerTab({ id: 'paja', name: 'Paja', order: 45, badge: (c) => c.d.duty?.mail?.length || null, render: renderBook });
}
