// Ranks in the game: step rewards as they happen, the rights of each rank in the brief, the hub, the shop and the result,
// and the rank page of the notebook. The data and the logic are in ranksteps.js, the painted wall in rankwall.js.
// init runs once when the career hub exists: init(app, hub, actions).
import { el, portrait, lineEl, onBrief, onResultView } from './ui.js';
import { registerPayMod, registerStatus, missionStatus, MISSIONS, MISSION_BY_ID, MISSION_TYPES } from './missions.js';
import { onCareer, getCareer } from './state.js';
import { RANKS, ROMAN, REPLAY, fmtMoney, fmtMl, CAN_ML } from './economy.js';
import { SHOP_TABS } from './shop.js';
import { registerTab, openNotebook } from './notebook.js';
import { linesOf } from './text.js';
import { NPCS } from './world.js';
import { reduced } from './polish.js';
import { writerPoolFor } from './types/util.js';
import { COLOR_BY_ID, PALETTE } from '../data/palette.js';
import { CAP_BY_ID } from '../data/caps.js';
import {
  STAGES, STEP_REWARDS, PRIVILEGES, PRIV_BY_ID, hasPrivilege, stepsOf, stepName, nextKey, box, attachSteps, capReady, claimCap, creditLimit, creditLeft, debtOf,
  takeCredit, payCredit, creditDue, ownColour, canChangeColour, setOwnColour, shelfOpen, shelfOf, buyShelf, usedThisChapter, canReserve, canGift, cityDay, cityWeek, isBig, openAdvance,
} from './ranksteps.js';
import { drawRankWall, WALL_WORDS } from './rankwall.js';

export { hasPrivilege, STEP_REWARDS, PRIVILEGES, STAGES };
const fmt1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };

// ---------- rights chosen in the brief: { id, opts } is picked up when the mission starts and used up when it ends ----------
let picked = null, active = null;
const RIMA = 0.5, RIMA_PAY = 1 / 3, VIERAS_PAY = 0.2, TUTTU_PAY = 0.05, AIKA_MIN = 5;
// a guest judge looks at one thing only
export const GUESTS = [
  { npc: 'halla', crit: 'tekniikka', look: 'reunat ja puhtaus', ok: 'Ei yhtään turhaa valumaa. Hyväksyn.', no: 'Reuna numero kolme. Tiedät itse.' },
  { npc: 'kiisu', crit: 'flow', look: 'liike', ok: 'Tää liikkuu! Tää ihan oikeesti liikkuu!', no: 'Se seisoo vähän! Mut se seisoo kivasti!' },
  { npc: 'tilda', crit: 'vari', look: 'värit', ok: 'Tämä maistuu. Ihan loppuun asti.', no: 'Mausteita on, mutta ruoka puuttuu.' },
  { npc: 'mirja', crit: 'sommittelu', look: 'sommittelu', ok: 'Tämän voi panna esitteeseen rajaamatta.', no: 'Joudun rajaamaan tästä puolet pois.' },
  { npc: 'vorna', crit: 'muoto', look: 'kirjainten rakenne', ok: 'Suorassa. Mittasin.', no: 'Kaksi astetta vinossa. Mittasin.' },
  { npc: 'myrsky', crit: 'omap', look: 'omaperäisyys', ok: 'Tällaista säätä ei ole ennen ollut!', no: 'Kaunista! Mutta olen nähnyt tämän pilven!' },
  { npc: 'aho', crit: 'pinta', look: 'seinän käyttö', ok: 'Seinä näyttää siltä kuin se olisi rakennettu tätä varten.', no: 'Työ on hyvä. Seinä on tässä vain vieraana.' },
];
const critOf = (res, id) => res?.verdict?.criteria?.find((c) => c.id === id)?.score;
const isJury = (m) => m.type === 'jury' || m.type === 'tilaus';
const deposit = (m) => Math.round((m.reward?.money || 0) / 3);

function briefRights({ m, career, status, right }) {
  picked = { id: m.id, opts: {} };
  const o = picked.opts, h = MISSION_TYPES[m.type], playable = status.st === 'open' || status.st === 'done' || status.st === 'failed';
  if (!playable || !h?.usesBelt) return; // scenes, choices and lessons have nothing to adjust
  const sec = el('div', 'arvo-rights'), rows = [];
  const toggle = (key, id, name, text, make = null) => {
    const row = el('div', 'arvo-right'), b = btn('arvo-tick', '', () => { o[key] = o[key] ? null : make ? make() : true; paint(); });
    b.dataset.right = id; b.setAttribute('role', 'switch'); b.append(el('i'), el('b', '', name));
    const t = el('small', '', text), extra = el('div', 'arvo-seg'); row.append(b, t, extra); rows.push(row);
    const paint = () => { b.setAttribute('aria-checked', String(!!o[key])); row.classList.toggle('on', !!o[key]); extra.hidden = !o[key] || !extra.children.length; };
    paint(); return { row, extra, paint, text: t };
  };
  const segment = (box_, items, key, set) => items.forEach((it) => { const b = btn('', it.name, () => { set(it); box_.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }); b.title = it.title || ''; if (it.on) b.classList.add('on'); box_.append(b); });
  if (m.trial) { if (career.rank > 0) sec.append(el('p', 'arvo-note', 'Arvokokeessa arvosta ei ole apua. Siellä on vain seinä.')); }
  else {
    const p = m.params || {}, lim = m.constraints?.timeMin;
    if (lim && h?.hud?.timer !== false && hasPrivilege(career, 'aika')) {
      if (usedThisChapter(career, 'aika')) rows.push(el('p', 'arvo-note', 'Lisäaika on tässä luvussa jo käytetty.'));
      else toggle('aika', 'aika', 'Lisäaika', `${lim} minuutin sijaan ${lim + AIKA_MIN}. Kerran luvussa.`);
    }
    if (isJury(m) && p.minScore && hasPrivilege(career, 'rima')) toggle('rima', 'rima', 'Korotettu rima', `Raja ${fmt1(p.minScore)} nousee: ${fmt1(Math.min(9.5, p.minScore + RIMA))}. Palkkio ja maine kolmanneksen isommat.`);
    if (isJury(m) && hasPrivilege(career, 'vieras') && !usedThisChapter(career, 'vieras')) {
      const list = GUESTS.filter((g) => NPCS[g.npc] && g.npc !== m.giver && career.rel(g.npc) >= -1).sort((a, b) => career.rel(b.npc) - career.rel(a.npc)).slice(0, 3);
      if (list.length) { const t = toggle('vieras', 'vieras', 'Vierastuomari', 'Kutsu tuttu katsomaan yhtä asiaa. Kerran luvussa.', () => list[0]); segment(t.extra, list.map((g, i) => ({ ...g, name: NPCS[g.npc].name, title: `Katsoo: ${g.look}`, on: !i })), 'vieras', (g) => { o.vieras = GUESTS.find((x) => x.npc === g.npc); t.text.textContent = `${NPCS[g.npc].name} katsoo yhtä asiaa: ${g.look}.`; }); }
    }
    if (m.type === 'jam' && hasPrivilege(career, 'paikka') && !p.slot) { const t = toggle('slot', 'paikka', 'Jamipaikan valinta', 'Valitset paikkasi ennen muita. Reunassa on naapuri vain toisella puolella.', () => 'vasen'); segment(t.extra, [{ name: 'Vasen reuna', v: 'vasen', on: true }, { name: 'Oikea reuna', v: 'oikea' }], 'slot', (x) => { o.slot = x.v; }); }
    if (['paiva', 'tyyli'].includes(m.type) && !p.matchOfDay && !p.rival && hasPrivilege(career, 'vastustaja')) {
      const pool = [...writerPoolFor(career.rank, 0), ...writerPoolFor(career.rank, -1)].filter((w, i, a) => a.findIndex((x) => x.id === w.id) === i), k = cityDay(career) % Math.max(1, pool.length), three = [0, 1, 2].map((i) => pool[(k + i) % pool.length]).filter((w, i, a) => w && a.indexOf(w) === i);
      const t = toggle('rival', 'vastustaja', 'Vastustajan valinta', 'Valitse kolmesta, kuka tulee vastaan.', () => three[0].id); segment(t.extra, three.map((w, i) => ({ name: w.name, title: w.bio, on: !i, id: w.id })), 'rival', (w) => { o.rival = w.id; });
    }
    if (status.st === 'done' && !m.repeat && !m.daily && m.reward?.money && canReserve(career)) toggle('vakio', 'vakio', 'Vakioseinä', 'Tämä uusinta maksaa täyden palkkion. Kerran viikossa.');
    if (m.type === 'tilaus' && status.st !== 'done' && hasPrivilege(career, 'kasiraha') && deposit(m) > 0) {
      const had = box(career).adv[m.id], other = openAdvance(career, m.id);
      if (had) rows.push(el('p', 'arvo-note', `Käsiraha ${had} € on jo otettu tästä tilauksesta.`));
      else if (other) rows.push(el('p', 'arvo-note', `Käsiraha on vielä auki: ${MISSION_BY_ID[other]?.title || 'toinen tilaus'}. Yksi kerrallaan.`));
      else { const row = el('div', 'arvo-right'), n = deposit(m); const b = btn('btn small', `Ota käsiraha ${n} €`, () => { box(career).adv[m.id] = n; career.addMoney(n, `Käsiraha: ${m.title}`); career.save(); row.replaceChildren(el('p', 'arvo-note', `${n} € on lompakossa. Se vähennetään palkkiosta.`)); }); b.dataset.right = 'kasiraha'; row.append(b, el('small', '', 'Kolmannes etukäteen maaleja varten.')); rows.push(row); }
    }
    if (hasPrivilege(career, 'tasku') && isBig(m)) rows.push(el('p', 'arvo-note', 'Iso seinä: kylkitaskuun mahtuu yksi purkki lisää.'));
    if (hasPrivilege(career, 'mokavara') && (m.reward?.money || m.reward?.rep)) rows.push(el('p', 'arvo-note', 'Toy saa mokata: kesken jääneestä menee vain puolet sakosta.'));
  }
  if (!rows.length && !sec.children.length) return;
  sec.prepend(el('h4', '', 'Arvon oikeudet')); sec.append(...rows);
  // before the belt, so that the start button stays where it was
  const belt = [...right.children].find((x) => x.tagName === 'H4' && x.textContent === 'Reppu mukaan'); if (belt) belt.before(sec); else right.append(sec);
}

// the chosen rights change this run only: its own copy of params and constraints
function applyRights(run, opts, hub) {
  const m = run.m, own = (k, value) => Object.defineProperty(m, k, { value, writable: true, enumerable: true, configurable: true });
  const p = { ...(m.params || {}) }, c = { ...(m.constraints || {}) };
  if (opts.aika && c.timeMin) c.timeMin += AIKA_MIN;
  if (opts.rima && p.minScore) p.minScore = Math.min(9.5, p.minScore + RIMA);
  if (opts.rival) p.rival = opts.rival;
  if (opts.slot) p.slot = opts.slot;
  own('params', p); own('constraints', c); run.ctx.p = p;
  if (!run.h.hud?.hidden) hub.ui.hud.show(run); // the new bar and time on the HUD
}

function payMods() {
  const on = (m, k) => (active && active.id === m.id ? active.opts[k] : null);
  registerPayMod((career, m, { money, replay }) => (m.type === 'tilaus' && !replay && money > 0 && hasPrivilege(career, 'tuttu') && MISSIONS.some((x) => x.id !== m.id && x.type === 'tilaus' && x.giver === m.giver && career.isDone(x.id)) ? { label: `Tuttu tekijä: ${NPCS[m.giver]?.name || 'tilaaja'}`, money: Math.max(1, money * TUTTU_PAY) } : null));
  registerPayMod((career, m, { money, rep, replay }) => (replay && on(m, 'vakio') ? { label: 'Vakioseinä: täysi palkkio', money: money / REPLAY - money, rep: rep / REPLAY - rep } : null));
  registerPayMod((career, m, { money, rep }) => (on(m, 'rima') ? { label: 'Korotettu rima', money: money * RIMA_PAY, rep: rep * RIMA_PAY } : null));
  registerPayMod((career, m, { money, res }) => { const g = on(m, 'vieras'); if (!g) return null; const v = critOf(res, g.crit); if (v == null || v < (m.params?.minScore || 6)) return null; career.addRel(g.npc, 1); return { label: `Vierastuomari ${NPCS[g.npc].name}`, money: money * VIERAS_PAY, rep: 2 }; });
  // what was paid beforehand and what is owed go last
  registerPayMod((career, m) => { const a = box(career).adv[m.id]; if (!a) return null; delete box(career).adv[m.id]; return { label: 'Käsiraha oli jo maksettu', money: -a }; });
  registerPayMod((career, m, { money }) => { const d = creditDue(career, money); if (d <= 0) return null; box(career).debt = Math.max(0, debtOf(career) - d); return { label: debtOf(career) ? `Tili Purkkipisteellä (velkaa jää ${debtOf(career)} €)` : 'Tili Purkkipisteellä: maksettu', money: -d }; });
}
// after every result: a halved penalty for a toy, a deposit taken back, once-per-chapter rights marked as used
function settle(career, out) {
  const m = out.m, b = box(career);
  if (out.res.unfinished && hasPrivilege(career, 'mokavara') && (out.money < 0 || out.rep < 0)) {
    const mo = Math.floor(-out.money / 2), re = Math.floor(-out.rep / 2);
    if (mo) career.addMoney(mo, 'Toy saa mokata'); if (re) career.addRep(re, 'Toy saa mokata');
    out.money += mo; out.rep += re; if (mo || re) out.bonus.push({ label: 'Toy saa mokata: puolet sakosta jäi pois', money: 0, rep: 0 });
  }
  if (out.res.unfinished && b.adv[m.id]) { const a = Math.min(b.adv[m.id], Math.max(0, Math.floor(career.money))); delete b.adv[m.id]; if (a) { career.addMoney(-a, `Käsiraha takaisin: ${m.title}`); out.money -= a; } out.bonus.push({ label: `Käsiraha ${a} € meni takaisin tilaajalle`, money: 0, rep: 0 }); }
  if (active?.id === m.id) {
    const o = active.opts;
    if (o.aika) b.used.aika = career.d.chapter;
    if (o.vieras) { b.used.vieras = career.d.chapter; const v = critOf(out.res, o.vieras.crit); if (v != null && !out.res.unfinished) out.guest = [o.vieras.npc, v >= (m.params?.minScore || 6) ? o.vieras.ok : o.vieras.no]; }
    if (o.vakio && out.ok) b.used.vakio = cityWeek(career);
  }
  active = null;
}

// ---------- the step moment: a card that slides in over the map, never a dialog ----------
const queue = []; // { career, got: [{ key, items }] }
let cardEl = null, openPage = () => {};
export function sticker(key, size = '') { const t = STEP_REWARDS[key].tarra, s = el('span', `arvo-tarra ${size}`, t.t); s.style.setProperty('--c', t.c); s.style.setProperty('--r', `${((key.charCodeAt(0) * 7 + key.charCodeAt(2) * 11) % 13) - 6}deg`); s.title = `${stepName(key)}: ${t.t}`; return s; }
function stepCard(career, got) {
  const many = got.length > 2, last = got[got.length - 1], rw = STEP_REWARDS[last.key], c = el('div', `arvo-card${many ? ' many' : ''}`);
  c.setAttribute('role', 'status');
  const head = el('div', 'arvo-card-h'), tx = el('div');
  tx.append(el('small', 'ura-kicker', many ? 'Askelpalkinnot' : 'Uusi askel'), el('h3', '', many ? `${got.length} askelta odotti sua` : stepName(last.key)));
  head.append(many ? el('span', 'arvo-card-n', String(got.length)) : sticker(last.key, 'big'), tx); c.append(head);
  if (many) {
    c.append(el('p', '', 'Jokainen askel antaa nyt jotain pientä. Nämä olit jo ansainnut, joten ne tuli kerralla.'));
    const st = el('div', 'arvo-stickers'); got.slice(-12).forEach((g) => st.append(sticker(g.key))); c.append(st);
  } else for (const [npc, text] of linesOf([rw.line], career)) c.append(lineEl([npc, text]));
  const items = got.flatMap((g) => g.items), chips = el('div', 'ura-chips');
  if (many) { if (items.length) chips.append(el('span', 'ura-chip item', `${items.length} tavaraa reppuun`)); }
  else items.forEach((t) => chips.append(el('span', 'ura-chip item', t)));
  const opens = got.map((g) => STEP_REWARDS[g.key].opens).filter(Boolean);
  if (!many) opens.forEach((t) => chips.append(el('span', 'ura-chip arvo-opens', t)));
  if (chips.children.length) c.append(chips);
  const foot = el('div', 'arvo-card-f');
  foot.append(btn('btn ghost small', 'Arvosivu', () => { closeCard(); openPage(); }), btn('btn accent small', 'Selvä', () => closeCard()));
  c.append(foot); return c;
}
function closeCard() { const c = cardEl; if (!c) return; cardEl = null; c.classList.remove('on'); setTimeout(() => c.remove(), reduced() ? 0 : 260); }
function flush(hub) {
  if (!queue.length || cardEl || !hub.visible || hub.runner.active || document.querySelector('dialog[open], .urad-cer')) return;
  if (hub.root.querySelector('.urk-paper:not([hidden])')) { hub.root.addEventListener('paperclosed', () => setTimeout(() => flush(hub), 250), { once: true }); return; } // the city paper lies in the same corner: one at a time
  const career = getCareer(), list = queue.splice(0).filter((q) => q.career === career).flatMap((q) => q.got); if (!list.length) return;
  cardEl = stepCard(career, list); hub.root.querySelector('.ura-mapwrap')?.append(cardEl);
  requestAnimationFrame(() => cardEl?.classList.add('on'));
}

// ---------- the hub: what the rank gives right now, one line under the chapter ----------
function hubStrip(career, { side }, hub, app) {
  side.querySelector('.arvo-strip')?.remove();
  const p = career.progress(), acts = [];
  if (p.trialDue) { const t = MISSIONS.find((m) => m.trial === p.rank + 1 && !m.finale && !career.isDone(m.id)); if (t) acts.push(btn('btn accent small', `Arvokoe: ${p.next.name}`, () => hub.openMission(t.id))); }
  if (capReady(career)) acts.push(btn('btn small', 'Hae päivän cap', () => { takeCap(career, app); hub.render(); }));
  if (!acts.length) return;
  const s = el('div', 'arvo-strip'); s.append(el('span', '', STAGES[p.rank].theme), ...acts);
  side.querySelector('.ura-chapter')?.after(s);
}
function takeCap(career, app) {
  const ids = claimCap(career); if (!ids) return false;
  career.save(); app?.uraSfx?.choose?.();
  app?.toast?.(`Raamin laatikosta: ${ids.map((id) => CAP_BY_ID[id]?.name || id).join(' ja ')}. Seuraava, kun olet maalannut.`, 2800);
  return true;
}

// ---------- the shop: credit and the back shelf ----------
function shopTabs() {
  SHOP_TABS.push({ id: 'takahylly', name: 'Takahylly ja tili', render(b, career, refresh) {
    const wrap = el('div', 'arvo-shop'), left = el('section'), right = el('section');
    left.append(el('h4', '', 'Takahylly: vajaat purkit puoleen hintaan'));
    if (!shelfOpen(career)) left.append(el('p', 'muted', 'Takahyllylle pääsee, kun arvo on Nouseva III. Siihen asti se on verho ja sen takana joku nauraa.'));
    else {
      const g = el('div', 'arvo-shelf');
      for (const it of shelfOf(career)) {
        const c = COLOR_BY_ID[it.colorId], row = btn(`arvo-can${it.sold ? ' sold' : ''}`, '', () => { if (buyShelf(career, it.k)) { career.save(); refresh(); } });
        const mini = el('span', 'ura-minican big'), f = el('i'); f.style.height = `${Math.round((it.ml / CAN_ML) * 100)}%`; f.style.background = c.hex; mini.append(f);
        row.append(mini, el('b', '', c.name), el('small', '', `${fmtMl(it.ml)} jäljellä`), el('span', 'arvo-price', it.sold ? 'Sun' : fmtMoney(it.price)));
        row.disabled = it.sold || !career.canAfford(it.price); g.append(row);
      }
      left.append(g, el('p', 'muted small', 'Hylly vaihtuu kerran kaupungin viikossa.'));
    }
    right.append(el('h4', '', 'Tili Purkkipisteellä'));
    const lim = creditLimit(career), debt = debtOf(career);
    if (!lim && !debt) right.append(el('p', 'muted', 'Tilin saa Aloittelijana. Toylle myydään käteisellä.'));
    else {
      const bar = el('span', 'arvo-debt'), i = el('i'); i.style.width = `${lim ? Math.min(100, (debt / lim) * 100) : 100}%`; bar.append(i);
      right.append(el('p', '', debt ? `Velkaa ${debt} €, raja ${lim} €.` : `Ei velkaa. Raja on ${lim} €.`), bar);
      const row = el('div', 'row'), step = Math.min(20, creditLeft(career));
      if (step > 0) row.append(btn('btn small', `Ota ${step} € tilille`, () => { takeCredit(career, step); career.save(); refresh(); }));
      if (debt > 0) { const pay = btn('btn accent small', `Maksa ${Math.min(debt, Math.floor(career.money))} €`, () => { payCredit(career); career.save(); refresh(); }); pay.disabled = career.money < 1; row.append(pay); }
      right.append(row, el('p', 'muted small', 'Velka lyhenee itsestään: kolmannes jokaisesta palkkiosta. Korkoa ei ole, mutta Raami kysyy siitä aina.'));
    }
    wrap.append(left, right); b.append(wrap);
  } });
}

// ---------- the rank page: the seven ranks as one wall ----------
const GIFTS = [
  { npc: 'sirkka', when: (c) => c.isDone('ar-1-3'), line: 'Koko vuoro? Mä en edes ehdi hengittää välissä!' }, { npc: 'nappi', line: 'Mitä sä haluat vastineeksi? Et mitään? Epäilyttävää.' },
  { npc: 'pilkku', when: (c) => c.isDone('c7-01'), line: 'Mä maalaan siihen lohikäärmeen! Tai ankan! Riippuu miten se alkaa!' }, { npc: 'poro', when: (c) => c.isDone('ar-1-4'), line: 'Kiitos. Kiitos. Kiitos.' },
  { npc: 'utu', line: 'Mä en unohda tätä. En sano sitä kahdesti.' }, { npc: 'sanni', line: 'Laitoin siihen sen pojan, joka on seissyt portilla kolme viikkoa. Se ei uskaltanut kysyä.' },
];
function giveTurn(career) { // King: the turn goes to someone else; nothing comes back but a line and a relationship
  if (!canGift(career)) return null;
  const n = career.count('annetutVuorot'), list = GIFTS.filter((g) => NPCS[g.npc] && (!g.when || g.when(career))), g = list[n % list.length];
  box(career).used.lahja = cityDay(career); career.count('annetutVuorot', 1); career.addRel(g.npc, 1);
  career.addNote({ title: `Vuoro pois: ${NPCS[g.npc].name}`, text: g.line, npc: g.npc }); career.save();
  return g;
}
let sel = null;
function renderPage(body, career, { app, refresh, close }) {
  const p = career.progress(), root = el('div', 'arvo-page'); if (sel == null || !STAGES[sel]) sel = p.rank;
  // the wall
  const wall = el('div', 'arvo-wall'), cv = el('canvas'); cv.setAttribute('aria-hidden', 'true'); wall.append(cv);
  WALL_WORDS.forEach((w, r) => { const b = btn(`arvo-word${r === sel ? ' on' : ''}${r > p.rank ? ' far' : ''}`, '', () => { sel = r; refresh(); }); b.style.cssText = `left:${w.x * 100}%;top:${w.y * 100}%;width:${w.w * 100}%;height:${w.h * 100}%`; b.title = RANKS[r].name; b.setAttribute('aria-label', `${RANKS[r].name}: ${STAGES[r].theme}`); wall.append(b); });
  const got = box(career).got, stick = el('div', 'arvo-door'); Object.keys(STEP_REWARDS).filter((k) => got[k]).forEach((k) => stick.append(sticker(k))); if (stick.children.length) wall.append(stick);
  root.append(wall);
  requestAnimationFrame(() => drawRankWall(cv, p.rank, p.step, { animate: !reduced() && sel === p.rank }));
  // where you are
  const now = el('div', 'arvo-now'), bar = el('span', 'arvo-bar'), fill = el('i'); fill.style.width = `${Math.round(p.stepFrac * 100)}%`; bar.append(fill);
  const nk = nextKey(career), left = p.next ? Math.max(0, Math.ceil(p.cur.rep + ((p.next.rep - p.cur.rep) * p.step) / p.steps) - career.rep) : null;
  now.append(el('b', '', p.name), bar, el('span', '', p.trialDue ? `Maine riittää. Arvokoe ratkaisee: ${p.next.name}` : nk ? `Seuraava askel: ${stepName(nk)}${left != null ? `, ${left} mainetta` : ''}` : 'Ylempää askelta ei ole'));
  if (p.trialDue) { const t = MISSIONS.find((m) => m.trial === p.rank + 1 && !career.isDone(m.id)), st = t && missionStatus(t, career).st; if (st === 'open') now.append(btn('btn accent small', 'Avaa arvokoe', () => { close(); app.ura.hub.openMission(t.id); })); else if (t) now.append(el('small', 'muted', `Koe on ${t.title}. Se odottaa tarinassa.`)); }
  root.append(now);
  // the chosen rank
  const R = RANKS[sel], cols = el('div', 'arvo-cols'), a = el('section', 'arvo-a'), b = el('section', 'arvo-b');
  a.append(el('small', 'ura-kicker', R.name), el('h3', '', STAGES[sel].theme), el('p', '', STAGES[sel].mood), el('p', 'arvo-expect', STAGES[sel].expect));
  const steps = el('ol', 'arvo-steps');
  for (let s = 1; s <= stepsOf(sel); s++) {
    const k = `${sel}.${s}`, has = !!got[k], next = k === nk, li = el('li', has ? 'has' : next ? 'next' : 'later');
    li.append(el('b', 'arvo-roman', ROMAN[s]));
    const t = el('div');
    if (has || next) { const rw = STEP_REWARDS[k]; const what = [rw.opens, ...(rw.fx?.items || []).map((it) => it.label || `${it.n || 1} × ${COLOR_BY_ID[it.can]?.name || CAP_BY_ID[it.cap]?.name || it.tool}`)].filter(Boolean).join(' · '); t.append(el('span', '', what || rw.tarra.t)); if (has) { const [n, line] = rw.line; t.append(el('small', '', `${n ? `${NPCS[n]?.name}: ` : ''}${line}`)); } else t.append(el('small', '', 'Tämä tulee seuraavaksi')); }
    else t.append(el('span', '', 'Vielä paljasta seinää'));
    li.append(t); if (has) li.append(sticker(k)); steps.append(li);
  }
  a.append(steps); 
  // rights
  b.append(el('h4', '', 'Oikeudet'));
  for (const pr of PRIVILEGES.filter((x) => x.rank === sel)) {
    const on = hasPrivilege(career, pr.id), gone = pr.until != null && career.rank > pr.until, row = el('div', `arvo-priv${on ? ' on' : ''}${gone ? ' gone' : ''}`);
    row.append(el('b', '', pr.name), el('p', '', gone ? 'Tämä jäi Toylle. Sulta odotetaan jo enemmän.' : pr.text)); const act = on && privAction(pr.id, career, { app, refresh }); if (act) row.append(act); b.append(row);
  }
  const also = PRIVILEGES.filter((x) => x.rank !== sel && hasPrivilege(career, x.id));
  if (also.length) { const w = el('div', 'arvo-also'); w.append(el('small', '', sel === p.rank ? 'Käytössä myös' : 'Käytössä nyt')); for (const pr of also) { const c = btn('', pr.name, () => { sel = pr.rank; refresh(); }); c.title = pr.text; w.append(c); } b.append(w); }
  const gigs = MISSIONS.filter((m) => m.id.startsWith(`ar-${sel}-`)), g = el('div', 'arvo-gigs');
  for (const m of gigs) { const s = missionStatus(m, career), done = career.isDone(m.id), c = btn(`arvo-gig ${done ? 'done' : s.st}`, done || s.st !== 'hidden' ? m.title : '?', () => { close(); app.ura.hub.openMission(m.id); }); c.disabled = !['open', 'done'].includes(s.st); c.title = done ? 'Tehty' : s.st === 'open' ? 'Avoinna nyt' : s.why || 'Ei vielä auki'; g.append(c); }
  if (gigs.length) b.append(el('h4', '', `Tämän arvon keikat ${gigs.filter((m) => career.isDone(m.id)).length}/${gigs.length}`), g);
  cols.append(a, b); root.append(cols); body.append(root);
}
function privAction(id, career, { app, refresh }) {
  const box_ = el('div', 'arvo-act');
  if (id === 'cap') { const ok = capReady(career), b = btn('btn small', ok ? 'Hae päivän cap' : 'Haettu, laatikko täyttyy kun maalaat', () => { if (takeCap(career, app)) refresh(); }); b.disabled = !ok; box_.append(b); }
  else if (id === 'tili') box_.append(el('small', '', debtOf(career) ? `Velkaa ${debtOf(career)} € / ${creditLimit(career)} €. Tili löytyy kaupasta.` : `Raja ${creditLimit(career)} €. Tili löytyy kaupasta.`));
  else if (id === 'aika' || id === 'vieras') box_.append(el('small', '', usedThisChapter(career, id) ? 'Käytetty tässä luvussa' : 'Käytettävissä tässä luvussa'));
  else if (id === 'vakio') box_.append(el('small', '', canReserve(career) ? 'Käytettävissä: avaa jokin tehty keikka' : 'Käytetty tällä viikolla'));
  else if (id === 'nimikko') {
    const cur = ownColour(career), can = canChangeColour(career);
    if (cur) { const c = COLOR_BY_ID[cur], s = el('span', 'arvo-own'); s.style.setProperty('--c', c.hex); s.append(el('i'), el('b', '', c.name)); box_.append(s); }
    if (can) { const list = el('div', 'arvo-swatches'); for (const c of PALETTE.filter((x) => x.type === 'std')) { const b = btn(c.id === cur ? 'on' : '', '', () => { if (setOwnColour(career, c.id)) { career.save(); app?.uraSfx?.choose?.(); refresh(); } }); b.style.setProperty('--c', c.hex); b.title = c.name; b.setAttribute('aria-label', c.name); list.append(b); } box_.append(list); }
    else box_.append(el('small', '', 'Vaihdettavissa taas seuraavassa luvussa'));
  } else if (id === 'lahja') {
    const ok = canGift(career), n = career.count('annetutVuorot'), b = btn('btn small', ok ? 'Anna vuoro pois' : 'Vuoro on annettu, uusi muutaman keikan päästä', () => { const g = giveTurn(career); if (!g) return; refresh(); app?.toast?.(`${NPCS[g.npc].name}: ${g.line}`, 4200); });
    b.disabled = !ok; box_.append(b); if (n) box_.append(el('small', '', n === 1 ? 'Olet antanut pois yhden vuoron' : `Olet antanut pois ${n} vuoroa`));
  } else return null;
  return box_;
}

export function init(app, hub) {
  openPage = () => { const c = getCareer(); if (c) { sel = null; openNotebook(c, { tab: 'arvo', app, onClose: () => hub.render() }); } };
  registerTab({ id: 'arvo', name: 'Arvo', order: 15, badge: (career) => (career.progress().trialDue || capReady(career) ? '!' : null), render: renderPage });
  shopTabs(); payMods(); onBrief(briefRights);

  // the hip pocket: one can more on a big wall. The brief asks the status of its mission just before it builds the belt.
  let asked = null;
  registerStatus((m) => { if (!asked) queueMicrotask(() => { asked = null; }); asked = m; return null; });
  hub.onRender((career, view) => { hubStrip(career, view, hub, app); flush(hub); });
  onCareer((career) => {
    const slots = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(career), 'beltSlots').get;
    Object.defineProperty(career, 'beltSlots', { configurable: true, get() { const m = hub.runner.active?.m || asked; return slots.call(this) + (m && hasPrivilege(this, 'tasku') && isBig(m) ? 1 : 0); } });
    career.on('result', (out) => { settle(career, out); out.steps = queue.filter((q) => q.career === career).flatMap((q) => q.got); career.save(); });
  });
  app.on((w) => {
    if (!w || w.career !== 'start') return;
    const run = hub.runner.active; active = null; closeCard();
    if (picked?.id === w.id && run) { active = { id: w.id, opts: picked.opts }; if (Object.values(active.opts).some(Boolean)) applyRights(run, active.opts, hub); }
    picked = null;
  });
  onResultView(({ out, left, right, career }) => {
    if (out.guest) { const l = el('div', 'ura-brief-lines arvo-guest'); l.append(el('small', 'ura-kicker', 'Vierastuomari'), lineEl(out.guest)); left.append(l); }
    for (const g of out.steps || []) { const r = el('div', 'ura-rankup arvo-up'); r.append(sticker(g.key), el('span', '', `Uusi askel: ${stepName(g.key)}`)); right.append(r); }
  });
  attachSteps((career, got) => { queue.push({ career, got }); setTimeout(() => flush(hub), 200); });
  setInterval(() => flush(hub), 700); // after the result and the ceremony have closed
  app.ura && (app.ura.arvo = { openPage: () => openPage(), claimCap, takeCredit, box, giveTurn, hasPrivilege });
}
