import { WRITERS, WRITER_BY_ID, RANKS7 } from '../rivals/writers.js';
import { letterMask } from '../rivals/plan.js';
import { BY_ID, styleWord } from '../lessons/catalog.js';
import { cleanWord } from '../lessons/font.js';
import { rasterize } from '../lessons/shapes.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { SURFACE_BY_ID } from '../surfaces/index.js';
import { fmtScore } from '../judging/jury.js';
import { HALF_P } from './battle.js';
import { load, save } from '../shared/storage.js';
import { unlock as achUnlock, progress as achProgress } from '../progress/achievements.js';

// Päivän battle and Tyylibattle, both on top of the 1v1 battle (battle.js).
// Päivän battle: one matchup per calendar day, seeded by the date only, so
// every player gets the same wall, rival, style and word with no network.
// One ranked attempt per day, then free practice. Tyylibattle: a given style
// and word with the style's letters as a ready template on the wall; the jury
// runs in 'style' mode and weighs the look over letter structure.

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pad2 = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const keyDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = keyDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rngOf(seed) { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickR = (R, a) => a[Math.floor(R() * a.length) % a.length];

// Words of the day: plain Finnish words, A–Z only so every letter style can draw them.
export const WORDS = ['SUMU', 'KAIKU', 'VIRTA', 'LOIMU', 'TUISKU', 'HUURU', 'RAITA', 'PUTKI', 'VALO', 'SADE', 'ROUTA', 'TUULI', 'KUURA', 'HELLE',
  'SALAMA', 'AALTO', 'KOSKI', 'TAIKA', 'KUPLA', 'LIEKKI', 'HOHTO', 'VAUHTI', 'KIVI', 'METRO', 'PILVI', 'RYTMI', 'JYRY', 'KIPINA', 'TAKKU', 'VIIMA',
  'HURMA', 'SAVU', 'KOLINA', 'TIKKU', 'PAUKE', 'KAJO', 'REVIIRI', 'NOKKA', 'KULMA', 'PORTTI'].map((w) => cleanWord(w, 6)).filter((w) => w.length >= 3);
// Walls of the day: the battle's 400 x 200 cm surfaces (the water tower is a mural spot, not a battle wall)
export const DAILY_WALLS = ['buff', 'brick', 'blocks', 'render', 'wood', 'underpass', 'container', 'shutter'];
// Monday is gentle, Sunday brings the king
const RANK_OF_DAY = [4, 0, 1, 1, 2, 2, 3]; // indexed by Date.getDay() (0 = sunday)
const LIMIT_OF = { 's-tagi': 5, 's-hollow': 5, 's-throw2l': 5, 's-fatcap': 5, 's-calli': 5, 's-raw': 5, 's-throw': 10, 's-kuplat': 10, 's-silver': 10, 's-freestyle': 10,
  's-block': 10, 's-blockc': 15, 's-dub': 10, 's-fade': 10, 's-varjo': 10, 's-3d-persp': 15, 's-3d-valo': 15, 's-wild': 15, 's-wildfull': 20, 's-piece': 20, 's-full': 20 };
// Tyylibattle styles: letter styles whose model has no tape or stencils (the rival can paint them live)
export const STYLE_POOL = ['s-tagi', 's-fatcap', 's-calli', 's-hollow', 's-throw', 's-silver', 's-kuplat', 's-throw2l', 's-freestyle', 's-block', 's-blockc',
  's-dub', 's-fade', 's-varjo', 's-3d-persp', 's-3d-valo', 's-wild', 's-piece', 's-wildfull', 's-raw'];

// The matchup of a day: the same for everyone on that date.
export function dailyFor(key = dayKey()) {
  const R = rngOf(hashStr(`sprayer6500:paivan:${key}`));
  const rank = RANK_OF_DAY[keyDate(key).getDay()];
  const pool = WRITERS.filter((w) => w.rank === rank);
  const writer = pickR(R, pool.length ? pool : WRITERS);
  const style = pickR(R, writer.styles);
  const word = pickR(R, WORDS);
  const wall = pickR(R, DAILY_WALLS.filter((id) => SURFACE_BY_ID[id]));
  const wallSeed = (R() * 2 ** 31) >>> 0, seed = (R() * 2 ** 31) >>> 0;
  return { key, writer, rank, style, styleTitle: BY_ID[style]?.title || style, word, wall, wallName: SURFACE_BY_ID[wall]?.name || wall, wallSeed, seed, limitMin: LIMIT_OF[style] ?? 10 };
}

// Play streak: consecutive days with a ranked attempt. Today still open does not break it.
export function streakOf(days, today = dayKey()) {
  let k = days[today] ? today : addDays(today, -1), n = 0;
  while (days[k]) { n++; k = addDays(k, -1); }
  return n;
}
const RES_WORD = { win: 'Voitto', loss: 'Tappio', draw: 'Tasapeli' };
const fiDay = (k, o = { weekday: 'long', day: 'numeric', month: 'numeric' }) => keyDate(k).toLocaleDateString('fi-FI', o);

// ---------- letter template (Tyylibattle) ----------
// The style lesson's guides, as the lesson runner shows them: tinted zones in the
// can colours with a hatch, sharp zone edges and the dashed guide lines. Built once
// in the region's own cm space and scaled into the player's half like the rival's plan.
const TPL_PPC = 3;
export function buildTemplate(styleId, word, half = HALF_P) {
  const les = BY_ID[styleId]; if (!les) return null;
  const B = les.build({ word });
  const rg = B.region, W = Math.round(rg.w * TPL_PPC), H = Math.round(rg.h * TPL_PPC);
  const col = (k) => COLOR_BY_ID[B.cans[k]?.colorId]?.hex || '#ffffff';
  const zones = new Map(), lines = [];
  for (const ph of B.phases) {
    for (const [key, k] of ph.show?.zones || []) if (B.shapes[key]) { zones.delete(key); zones.set(key, k); }
    for (const l of ph.show?.lines || []) if (!l.faint) lines.push(l);
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  for (const [key, k] of zones) {
    const Rz = rasterize(B.shapes[key], rg, TPL_PPC), hex = col(k);
    const r = parseInt(hex.slice(1, 3), 16), gg = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    for (let y = 0; y < Rz.h; y++) for (let x = 0; x < Rz.w; x++) {
      const i = y * Rz.w + x; if (!Rz.m[i]) continue;
      const edge = x === 0 || y === 0 || x === Rz.w - 1 || y === Rz.h - 1 || !Rz.m[i - 1] || !Rz.m[i + 1] || !Rz.m[i - Rz.w] || !Rz.m[i + Rz.w];
      const o = i * 4; d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = edge ? 235 : ((x + y) % 9) < 2 ? 110 : 30;
    }
  }
  g.putImageData(img, 0, 0);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const l of lines) for (const p of l.polys || []) {
    g.beginPath(); p.forEach(([x, y], i) => { const X = (x - rg.x) * TPL_PPC, Y = (y - rg.y) * TPL_PPC; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
    g.setLineDash([9, 6]); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#29e3ff'; g.stroke();
  }
  const s = Math.min(1, (half.w - 16) / rg.w, (half.h - 20) / rg.h);
  const cx = half.x + half.w / 2, cy = half.y + half.h / 2;
  const rect = { x: cx - rg.w * s / 2, y: cy - rg.h * s / 2, w: rg.w * s, h: rg.h * s };
  return { cv, cans: B.cans, rect, mask: letterMask(B, rect, half), title: les.title }; // mask: the letters alone, the jury looks if they got paint (ctx.template)
}

export function createDaily(app, view, actions) {
  const B = () => app.battleUI;
  let data = load('daily', 1, { days: {}, best: 0, practice: {} });
  data.days ||= {}; data.practice ||= {};
  let styleHist = load('styleBattles', 1, []);
  const saveData = () => save('daily', 1, data);
  // achievements: catch up on ranked days played before they existed (silent)
  if (Object.values(data.days).some((d) => d.done && !d.quit)) { achUnlock('paivan_haaste', { silent: true }); achProgress('joka_paiva', Math.max(data.best || 0, streakOf(data.days)), { silent: true }); }
  let tpl = null, tplOn = true;

  // ---------- dialogs (built here, styled by css/paivan.css) ----------
  const dlg = el('dialog', 'dlg wide battle pv'); dlg.id = 'dlgDaily';
  const sdlg = el('dialog', 'dlg wide battle pv'); sdlg.id = 'dlgStyleBattle';
  document.body.append(dlg, sdlg);
  for (const d of [dlg, sdlg]) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  let tickT = null, fromMenu = false;
  // closed without starting: back to the main menu it was opened from
  const back = () => { if (fromMenu && !app.battle) actions.showMenu(); fromMenu = false; };
  dlg.addEventListener('close', () => { clearInterval(tickT); back(); });
  sdlg.addEventListener('close', back);

  // stage chip during a daily or style battle: mode, style, word and the template toggle
  const chip = el('div', 'pvchip'); chip.hidden = true;
  document.querySelector('#stage')?.append(chip);
  function renderChip() {
    const b = app.battle, o = b?.opts;
    if (!o?.pv) { chip.hidden = true; return; }
    chip.hidden = false; chip.replaceChildren();
    chip.style.left = o.chip ? 'auto' : ''; chip.style.right = o.chip ? '12px' : ''; // career: the mission HUD sits bottom left
    chip.append(el('span', `pvmode ${o.pv}`, o.chip || (o.pv === 'daily' ? 'Päivän battle' : o.pv === 'practice' ? 'Harjoitus' : 'Tyylibattle')),
      el('b', '', o.word), el('span', 'muted', o.styleTitle));
    if (tpl) { const t = el('button', 'btn small ghost', tplOn ? 'Kirjainpohja pois' : 'Kirjainpohja'); t.onclick = () => { tplOn = !tplOn; renderChip(); }; chip.append(t); }
  }
  // the template is drawn with the battle overlay (centre line, names)
  const drawBattle0 = view.drawBattle;
  view.drawBattle = function (ctx) {
    drawBattle0.call(this, ctx);
    const b = app.battle;
    if (!b) { if (!chip.hidden) chip.hidden = true; return; }
    if (!tpl || !tplOn || b.opts?.tpl !== tpl || !app.eng) return;
    const v = app.view, k = app.eng.ppc * v.s, r = tpl.rect;
    ctx.save(); ctx.globalAlpha = 0.9; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(tpl.cv, v.ox + r.x * k, v.oy + r.y * k, r.w * k, r.h * k);
    ctx.restore();
  };

  function endCommon() { tpl = null; chip.hidden = true; app.restoreBelt(); }
  async function run(o) {
    if (app.battle) { app.toast('Battle on jo käynnissä', 2000); return false; }
    fromMenu = false; dlg.close(); sdlg.close();
    await B().start(o);
    if (!app.battle || app.battle.opts !== o) { tpl = null; return false; }
    if (o.cans) app.setLessonCans(o.cans);
    renderChip();
    return true;
  }

  // ---------- Päivän battle ----------
  const today = () => dailyFor(dayKey());
  const streak = () => streakOf(data.days);
  function record(key, entry) {
    data.days[key] = { ...(data.days[key] || {}), ...entry };
    const s = streakOf(data.days); if (s > (data.best || 0)) data.best = s;
    // keep a year of days
    const ks = Object.keys(data.days).sort(); while (ks.length > 370) delete data.days[ks.shift()];
    saveData(); refreshSub();
  }
  function optsFor(m, ranked) {
    const o = {
      mode: ranked ? 'daily' : 'daily-practice', pv: ranked ? 'daily' : 'practice', writer: { ...m.writer, styles: [m.style] }, word: m.word, styleTitle: m.styleTitle,
      wall: m.wall, wallSeed: m.wallSeed, seed: m.seed, limitMin: m.limitMin, again: () => openDaily(),
    };
    const les = BY_ID[m.style];
    try { if (les) o.cans = les.build({ word: m.word }).cans; } catch { /* the belt stays as it is */ }
    o.onQuit = () => { if (ranked) record(m.key, { me: 0, them: 0, res: 'loss', quit: true, done: true }); endCommon(); };
    o.onResult = (r) => {
      endCommon();
      if (ranked) { record(m.key, { me: r.sP, them: r.sR, res: r.resK, dq: !!r.dq, done: true }); achUnlock('paivan_haaste'); achProgress('joka_paiva', streak()); }
      else if (r.sP > (data.practice[m.key] || 0)) { data.practice = { [m.key]: r.sP }; saveData(); }
      resultNote(ranked ? 'daily' : 'practice', m, r);
    };
    return o;
  }
  async function startDaily(ranked) {
    const m = today();
    if (ranked && data.days[m.key]) return openDaily();
    const o = optsFor(m, ranked);
    if (await run(o) && ranked) record(m.key, { started: true, rival: m.writer.id, style: m.style, word: m.word, wall: m.wall, at: Date.now() });
  }
  function resultNote(kind, m, r) {
    const body = document.querySelector('#brBody'); if (!body) return;
    const box = el('div', 'pvres');
    if (kind === 'style') {
      const best = Math.max(0, ...styleHist.filter((h) => h.style === m.style).map((h) => h.me));
      box.append(el('span', 'pvmode style', 'Tyylibattle'), el('p', '', `${m.styleTitle} · ${m.word}. Tuomarit painottivat ilmettä, värejä ja tyylikkyyttä.${r.sP >= best && r.sP > 0 ? ' Uusi paras tällä tyylillä!' : ''}`));
    } else if (kind === 'practice') {
      box.append(el('span', 'pvmode practice', 'Harjoitus'), el('p', '', `Harjoitus ei muuta päivän tulosta. Paras harjoituksesi tänään ${fmtScore(data.practice[m.key] || r.sP)}.`));
    } else {
      const s = streak();
      box.append(el('span', 'pvmode daily', 'Päivän battle'), el('p', '', `Tulos tallennettu. Putki ${s} ${s === 1 ? 'päivä' : 'päivää'}${s >= (data.best || 0) && s > 1 ? ', oma ennätys!' : '.'} Uusi vastustaja huomenna.`), strip(7));
    }
    body.prepend(box);
  }

  // last n days as small tiles (result dialog)
  function strip(n) {
    const row = el('div', 'pvstrip');
    const t = dayKey();
    for (let i = n - 1; i >= 0; i--) {
      const k = addDays(t, -i), e = data.days[k];
      const c = el('span', `pvd ${e ? (e.res || 'open') : 'miss'}${k === t ? ' today' : ''}`);
      c.append(el('i', '', fiDay(k, { weekday: 'short' })), el('b', '', e?.done ? fmtScore(e.me || 0) : '·'));
      row.append(c);
    }
    return row;
  }

  function calendar() {
    const wrap = el('div', 'pvcal');
    const t = dayKey(), start = addDays(t, -29);
    const head = el('div', 'pvcalhead');
    for (const w of ['ma', 'ti', 'ke', 'to', 'pe', 'la', 'su']) head.append(el('span', '', w));
    const grid = el('div', 'pvcalgrid');
    const lead = (keyDate(start).getDay() + 6) % 7;
    for (let i = 0; i < lead; i++) grid.append(el('span', 'pvc pad'));
    const info = el('p', 'pvcalinfo muted small', 'Valitse päivä nähdäksesi sen battlen.');
    for (let i = 0; i < 30; i++) {
      const k = addDays(start, i), e = data.days[k], m = dailyFor(k);
      const c = el('button', `pvc ${e ? (e.done ? e.res : 'open') : 'miss'}${k === t ? ' today' : ''}`); c.type = 'button';
      c.style.setProperty('--i', i);
      c.append(el('i', '', String(keyDate(k).getDate())), el('b', '', e?.done ? fmtScore(e.me || 0) : k === t ? 'tänään' : '–'));
      const desc = `${fiDay(k)}: ${m.writer.name}, ${m.styleTitle}, ${m.word}. ` + (e?.done ? `${RES_WORD[e.res] || ''} ${fmtScore(e.me || 0)}–${fmtScore(e.them || 0)}${e.quit ? ' (luovutettu)' : ''}` : e ? 'Jäi kesken.' : k === t ? 'Odottaa sinua.' : 'Ei pelattu.');
      c.title = desc;
      c.onclick = () => { info.textContent = desc; grid.querySelectorAll('.pvc.sel').forEach((x) => x.classList.remove('sel')); c.classList.add('sel'); };
      grid.append(c);
    }
    wrap.append(head, grid, info);
    return wrap;
  }

  function untilMidnight() {
    const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
    const s = Math.max(0, Math.floor((m - n) / 1000));
    return `${Math.floor(s / 3600)} h ${pad2(Math.floor(s / 60) % 60)} min`;
  }

  function openDaily(menu = false) {
    if (menu) fromMenu = true;
    const m = today(), e = data.days[m.key], s = streak();
    const W = m.writer;
    dlg.replaceChildren();
    const top = el('div', 'pvtop');
    top.append(el('h2', '', 'Päivän battle'), el('span', 'ltag', fiDay(m.key)));
    // matchup hero
    const hero = el('div', 'pvhero');
    const me = el('div', 'pvside me'); me.append(el('small', '', 'Sinä'), el('b', 'pvtag', styleWord(app.settings.writer)), el('span', 'muted small', 'Vasen puolisko'));
    const vs = el('div', 'pvvs', 'VS');
    const them = el('div', 'pvside them'); them.append(el('small', '', `${RANKS7[W.rank7]} · taito ${Math.round(W.skill * 10)}/10`), el('b', 'pvtag', W.tag), el('span', '', W.name), el('p', 'muted small', W.bio));
    hero.append(me, vs, them);
    const facts = el('div', 'pvfacts');
    for (const [k, v] of [['Tyyli', m.styleTitle], ['Sana', m.word], ['Seinä', m.wallName], ['Aika', `${m.limitMin} min`]]) { const f = el('div', 'pvfact'); f.append(el('small', '', k), el('b', '', v)); facts.append(f); }
    // streak and stats
    const last30 = Array.from({ length: 30 }, (_, i) => data.days[addDays(m.key, -i)]).filter((x) => x?.done);
    const wins = last30.filter((x) => x.res === 'win').length, avg = last30.length ? last30.reduce((a, x) => a + (x.me || 0), 0) / last30.length : 0;
    const stats = el('div', 'pvstats');
    const st = (v, l, hot) => { const d = el('div', `pvstat${hot ? ' hot' : ''}`); d.append(el('b', '', v), el('small', '', l)); return d; };
    stats.append(st(String(s), s === 1 ? 'päivän putki' : 'päivän putki', s >= 3), st(String(data.best || 0), 'paras putki'), st(`${wins}/${last30.length}`, 'voittoa 30 pv'), st(last30.length ? fmtScore(avg) : '–', 'keskiarvo'));
    // action
    const act = el('div', 'pvact');
    if (e) {
      const line = e.done ? `${RES_WORD[e.res] || ''} ${fmtScore(e.me || 0)}–${fmtScore(e.them || 0)}${e.quit ? ' (luovutettu)' : ''}` : 'Päivän yritys jäi kesken.';
      const msg = el('div', `pvdone ${e.done ? e.res : 'open'}`); msg.append(el('b', '', 'Päivän yritys käytetty'), el('span', '', line));
      const cd = el('small', 'muted', `Uusi battle ${untilMidnight()} päästä`);
      msg.append(cd);
      clearInterval(tickT); tickT = setInterval(() => { cd.textContent = `Uusi battle ${untilMidnight()} päästä`; if (dayKey() !== m.key) openDaily(); }, 15000);
      const pr = el('button', 'btn', 'Harjoittele samaa'); pr.onclick = () => startDaily(false); pr.dataset.pv = 'practice';
      const close = el('button', 'btn ghost', 'Sulje'); close.onclick = () => dlg.close();
      act.append(msg, el('span', 'grow'), close, pr);
    } else {
      const note = el('p', 'muted small', 'Kaikilla on tänään sama seinä, vastustaja, tyyli ja sana. Yksi yritys lasketaan, sen jälkeen voit harjoitella vapaasti.');
      const close = el('button', 'btn ghost', 'Myöhemmin'); close.onclick = () => dlg.close();
      const go = el('button', 'btn accent big', 'Aloita päivän battle'); go.onclick = () => startDaily(true); go.dataset.pv = 'ranked';
      act.append(note, el('span', 'grow'), close, go);
    }
    dlg.append(top, hero, facts, stats, el('h3', 'pvh', 'Viimeiset 30 päivää'), calendar(), act);
    if (!dlg.open) dlg.showModal();
  }

  // ---------- Tyylibattle ----------
  let sb = load('styleBattlePick', 1, { style: 's-throw', word: '', rival: null });
  const styles = () => STYLE_POOL.filter((id) => BY_ID[id]);
  const unlockedWriters = () => {
    const hist = load('battles', 1, []), studio = new URLSearchParams(location.search).has('studio');
    return WRITERS.filter((w, i) => i === 0 || studio || hist.some((h) => h.rival === WRITERS[i - 1].id && h.res === 'win'));
  };
  const rollWord = () => pickR(rngOf((Math.random() * 2 ** 31) >>> 0), WORDS);
  function openStyle(menu = false) {
    if (menu) fromMenu = true;
    if (!sb.word) sb.word = rollWord();
    if (!styles().includes(sb.style)) sb.style = styles()[0];
    const open = unlockedWriters();
    if (!open.some((w) => w.id === sb.rival)) sb.rival = open[open.length - 1].id;
    sdlg.replaceChildren();
    const top = el('div', 'pvtop'); top.append(el('h2', '', 'Tyylibattle'), el('span', 'ltag', 'Valmis kirjainpohja'));
    const intro = el('p', 'muted', 'Kirjaimet ovat valmiina seinällä. Tuomarit katsovat ilmettä: värejä, sommittelua, viimeistelyä ja tyylikkyyttä. Kirjainten rakenne painaa vähän.');
    const grid = el('div', 'pvstyles');
    const w0 = styleWord(app.settings.writer);
    for (const id of styles()) {
      const les = BY_ID[id];
      const best = Math.max(0, ...styleHist.filter((h) => h.style === id).map((h) => h.me));
      const c = el('button', `pvst${id === sb.style ? ' on' : ''}`); c.type = 'button'; c.dataset.style = id;
      const pic = el('span', 'pvthumb'); pic.dataset.tpl = id; pic.append(el('i', '', les.title.slice(0, 1)));
      c.append(pic, el('b', '', les.title), el('small', '', best ? `Paras ${fmtScore(best)}` : les.short));
      c.onclick = () => { sb.style = id; save('styleBattlePick', 1, sb); grid.querySelectorAll('.pvst').forEach((x) => x.classList.toggle('on', x === c)); lim.value = String(LIMIT_OF[id] ?? 10); };
      grid.append(c);
    }
    const opts = el('div', 'pvopts');
    const wl = el('label', 'pvword'); wl.append(el('small', '', 'Sana'));
    const wi = el('input'); wi.value = sb.word; wi.maxLength = 6; wi.spellcheck = false; wi.id = 'pvWord';
    let thT = null;
    const setWord = (w, now) => { sb.word = w; wi.value = w; save('styleBattlePick', 1, sb); clearTimeout(thT); thT = setTimeout(() => thumbs(grid, w), now ? 0 : 450); };
    wi.oninput = () => setWord(cleanWord(wi.value, 6), false);
    const roll = el('button', 'btn small ghost', 'Arvo sana'); roll.type = 'button'; roll.onclick = () => setWord(rollWord(), true);
    const own = el('button', 'btn small ghost', 'Oma tagi'); own.type = 'button'; own.onclick = () => setWord(w0, true);
    const wrow = el('div', 'pvrow'); wrow.append(wi, roll, own); wl.append(wrow);
    const rl = el('label'); rl.append(el('small', '', 'Vastustaja'));
    const rs = el('select'); rs.id = 'pvRival';
    for (const w of open) { const o = el('option', '', `${w.name} · ${RANKS7[w.rank7]}`); o.value = w.id; if (w.id === sb.rival) o.selected = true; rs.append(o); }
    rs.onchange = () => { sb.rival = rs.value; save('styleBattlePick', 1, sb); };
    rl.append(rs);
    const ll = el('label'); ll.append(el('small', '', 'Aikaraja'));
    const lim = el('select'); lim.id = 'pvLimit';
    for (const mm of [5, 10, 15, 20, 30]) { const o = el('option', '', `${mm} min`); o.value = String(mm); lim.append(o); }
    lim.value = String(LIMIT_OF[sb.style] ?? 10);
    ll.append(lim);
    opts.append(wl, rl, ll);
    const act = el('div', 'pvact');
    const close = el('button', 'btn ghost', 'Peruuta'); close.onclick = () => sdlg.close();
    const go = el('button', 'btn accent big', 'Aloita tyylibattle'); go.dataset.pv = 'style';
    go.onclick = () => startStyle({ style: sb.style, word: cleanWord(wi.value, 6).length >= 2 ? cleanWord(wi.value, 6) : rollWord(), rival: rs.value, limitMin: +lim.value });
    act.append(el('p', 'muted small', 'Saat tyylin purkit. Vastustaja maalaa saman tyylin ja sanan oikealle puolelle.'), el('span', 'grow'), close, go);
    sdlg.append(top, intro, grid, opts, act);
    if (!sdlg.open) sdlg.showModal();
    thumbs(grid, sb.word);
  }
  // style previews: the ready letter template of each style with the chosen word
  const thumbCache = new Map();
  let thumbGen = 0;
  async function thumbs(grid, word) {
    const gen = ++thumbGen, w = cleanWord(word, 6).length >= 2 ? cleanWord(word, 6) : 'SPRAY';
    for (const pic of grid.querySelectorAll('.pvthumb')) {
      if (gen !== thumbGen) return;
      const key = `${pic.dataset.tpl}:${w}`;
      let cv = thumbCache.get(key);
      if (!cv) {
        await new Promise((res) => setTimeout(res, 0));
        if (gen !== thumbGen || !sdlg.open) return;
        try { cv = buildTemplate(pic.dataset.tpl, w, { x: 0, y: 0, w: 400, h: 200 }).cv; } catch { continue; }
        thumbCache.set(key, cv);
        if (thumbCache.size > 80) thumbCache.delete(thumbCache.keys().next().value);
      }
      const c = document.createElement('canvas'); c.width = 240; c.height = 120;
      const g = c.getContext('2d'), sc = Math.min(c.width / cv.width, c.height / cv.height) * 0.92;
      g.drawImage(cv, (c.width - cv.width * sc) / 2, (c.height - cv.height * sc) / 2, cv.width * sc, cv.height * sc);
      pic.replaceChildren(c); pic.classList.add('ready');
    }
    grid.dataset.word = w;
  }
  async function startStyle({ style, word, rival, limitMin }) {
    const w = WRITER_BY_ID[rival] || WRITERS[0];
    let t = null;
    try { t = buildTemplate(style, word); } catch (e) { console.warn('template', style, e); }
    const m = { style, word, styleTitle: BY_ID[style]?.title || style };
    const o = {
      mode: 'style', pv: 'style', jury: { mode: 'style' }, writer: { ...w, styles: [style] }, word, styleTitle: m.styleTitle, limitMin,
      cans: t?.cans, tpl: t, again: () => openStyle(),
      onQuit: () => endCommon(),
      onResult: (r) => {
        endCommon();
        styleHist.push({ style, word, rival: w.id, me: r.sP, them: r.sR, res: r.resK, at: Date.now() });
        if (styleHist.length > 200) styleHist = styleHist.slice(-200);
        save('styleBattles', 1, styleHist);
        resultNote('style', m, r);
      },
    };
    tpl = t; tplOn = true;
    await run(o);
  }

  // ---------- career hook ----------
  // A daily-style or style battle that leaves the free-mode records alone (no day used, no style history).
  // kind 'daily' | 'style'; m: { writer, style, word, wall, wallSeed, seed, limitMin }; ext: { chip, onEnd(r) }.
  // The player paints with the belt they have (the career mounts its own): no lesson cans here.
  async function startExternal(kind, m, ext = {}) {
    let t = null;
    if (kind === 'style') { try { t = buildTemplate(m.style, m.word); } catch (e) { console.warn('template', m.style, e); } }
    const styleTitle = BY_ID[m.style]?.title || m.style;
    const stop = () => { tpl = null; chip.hidden = true; };
    const o = {
      mode: `career-${kind}`, pv: kind === 'style' ? 'style' : 'daily', chip: ext.chip, writer: { ...m.writer, styles: [m.style] }, word: m.word, styleTitle,
      wall: m.wall, wallSeed: m.wallSeed, seed: m.seed, limitMin: m.limitMin, tpl: t, jury: kind === 'style' ? { mode: 'style' } : undefined,
      onQuit: () => { stop(); try { ext.onEnd?.({ quit: true, res: 'loss', me: 0, them: 0 }); } catch (e) { console.error(e); } },
      onResult: (r) => { stop(); try { ext.onEnd?.({ res: r.resK, me: r.sP, them: r.sR, dq: !!r.dq, verdict: r.vP }); } catch (e) { console.error(e); } },
    };
    tpl = t; tplOn = true;
    return run(o);
  }

  // ---------- menu entry text ----------
  function subText() {
    const m = today(), e = data.days[m.key], s = streak();
    const st = s ? ` · putki ${s} pv` : '';
    return e?.done ? `Tehty: ${RES_WORD[e.res] || ''} ${fmtScore(e.me || 0)}${st}` : `Tänään vs ${m.writer.name}: ${m.styleTitle}, ${m.word}${st}`;
  }
  let lastKey = dayKey();
  function refreshSub() {
    const it = menuItem; if (!it) return;
    it.sub = subText();
    const sm = document.querySelector('.throws [data-go="paivan"] small'); if (sm) sm.textContent = it.sub;
  }
  let menuItem = null;
  setInterval(() => { if (dayKey() !== lastKey) { lastKey = dayKey(); refreshSub(); } }, 60000);

  return {
    openDaily, openStyle, startDaily, startStyle, startExternal, today, subText, streak, data: () => data,
    bindMenuItem(it) { menuItem = it; refreshSub(); },
  };
}
