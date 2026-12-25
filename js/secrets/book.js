// What the player sees of the secrets: the reveal, the notebook tab Löydöt and the small old marks on the map.
// 1. The reveal: the light goes down for a moment and one line is written with a pencil. Three seconds, no box, no score, no button.
//    It waits for a quiet moment: never during a stroke, never during a job (unless the secret says soon: true), never over a ceremony
//    or a story scene. If the player starts to paint, it steps aside at once.
// 2. Löydöt: the tab does not exist before something has been found. A paper spread with a drawing and a text for every find, the finds
//    of earlier careers as faint pencil, and always two empty pages at the end. How many are missing is not told anywhere. After a few
//    finds an empty page may carry a faint riddle, and it changes when the career moves on.
// 3. The five old tags share one page, and each of them also stays on the map as a tiny pencil mark.
import { TABS, registerTab } from '../career/notebook.js';
import { el } from '../career/ui.js';
import { onCareer, getCareer } from '../career/state.js';
import { getMeta } from '../career/meta.js';
import { reduced } from '../career/polish.js';
import { DISTRICT_BY_ID, SPOT_BY_ID } from '../career/world.js';
import { SECRETS, setSecretToast, foundIn, keepOf, memoOf, textOf } from './registry.js';
import { pencil, textWidth } from './kyna.js';
import { drawPic } from './kuvat.js';
import { dice, reachable } from './rumours.js';

let app = null, hub = null;
const INK = '#2b2520', isTag = (s) => s.id.startsWith('raamiTag_'), dpr = () => Math.min(2, window.devicePixelRatio || 1);
function sheet(w, h, cls, label) { // a canvas in CSS pixels
  const c = el('canvas', cls), k = dpr(); c.width = Math.round(w * k); c.height = Math.round(h * k); c.style.width = `${w}px`; c.style.height = `${h}px`;
  if (label) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); } else c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d'); return { c, g, k };
}
function written(text, h, { max = 340, color = INK, a = 1 } = {}) { // handwriting that wraps between words
  const lines = []; for (const w of text.split(' ')) { const l = lines.at(-1); if (l && textWidth(`${l} ${w}`, h) <= max - h * 0.6) lines[lines.length - 1] = `${l} ${w}`; else lines.push(w); }
  const wide = Math.max(...lines.map((l) => textWidth(l, h))), step = h * 1.62, s = sheet(Math.ceil(wide + h * 0.8), Math.ceil(step * lines.length + h * 0.35), 'sx-hand', text), p = pencil(text);
  lines.forEach((l, k) => p.text(l, h * 0.1, h * 0.4 + k * step, h, { w: Math.max(1.25, h / 12.5), a: 0.98 * a, loose: h < 17 ? 0.7 : 1 })); p.draw(s.g, { scale: s.k, color }); return s.c;
}

// ---------- 1. the reveal ----------
const queue = []; let showing = null, polling = 0, calm = 0, before = '';
const DIALOGS_OK = '.ura-result, .ura-brief, .ura-book, .ura-shop';
function quiet(soon) {
  if (!app || app.press != null || document.hidden || document.querySelector('.urad-cer')) return false;
  if (!soon && (hub?.runner?.active || app.battle || app.jam)) return false;
  return [...document.querySelectorAll('dialog[open]')].every((d) => d.matches(DIALOGS_OK));
}
function poll() {
  const next = queue[0]; if (!next) { polling = clearInterval(polling) || 0; return; }
  if (showing) return;
  const now = [...document.querySelectorAll('dialog[open]')].map((d) => d.className).join('|') + hub?.visible; // a moment is quiet when nothing on the screen has changed for a while
  if (now !== before || !quiet(next.s.soon)) { before = now; calm = 0; return; }
  if (++calm < (next.s.soon ? 2 : 8)) return;
  calm = 0; queue.shift(); reveal(next.s, next.career);
}
function scratch(times) { // the pencil on paper: a short breath of noise for every line of a letter
  app?.audio?.fx?.((ctx, out) => {
    const n = Math.round(ctx.sampleRate * 0.4), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0); let low = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; low += (w - low) * 0.35; d[i] = (w - low) * (Math.random() < 0.5 ? 1 : 0.45); }
    const hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), all = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 1300; bp.type = 'bandpass'; bp.frequency.value = 3400; bp.Q.value = 0.6; all.gain.value = 0.11; hp.connect(bp); bp.connect(all); all.connect(out);
    for (const [at, len] of times) {
      const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + 0.02 + at, l = Math.max(0.03, Math.min(0.3, len)); s.buffer = buf; s.playbackRate.value = 0.8 + (at * 7.3 % 1) * 0.35;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + l * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + l); s.connect(g); g.connect(hp); s.start(t, (at * 3.1) % 0.08, l + 0.02);
    }
  });
}
const T = { in: 0.35, write: [0.35, 1.45], out: 2.45, end: 3 };
export function reveal(s, career) {
  const text = textOf(s, career, 'line') || s.name, W = window.innerWidth, H = window.innerHeight, still = reduced();
  const box = el('div', 'sx-reveal'), say = el('span', 'sx-sr', text); box.setAttribute('role', 'status'); box.append(say); document.body.append(box);
  if (box.showPopover) { box.popover = 'manual'; try { box.showPopover(); } catch { /* the plain overlay is enough */ } } // above an open dialog
  let h = Math.min(46, W / 34); h = Math.min(h, h * W * 0.84 / textWidth(text, h));
  const w = textWidth(text, h) + h, sh = sheet(Math.ceil(w), Math.ceil(h * 2.1), 'sx-line'); box.append(sh.c);
  const ink = pencil(`${s.id}:rivi`).text(text, h * 0.4, h * 0.6, h, { a: 1 }).ink({ scale: sh.k }), light = '#f1e8d2';
  if (isTag(s)) { const R = dice(s.id), t = sheet(92, 60, 'sx-tag'); pencil(s.id).text('HH', 14, 14, 30, { w: 2.2, a: 0.8 }).draw(t.g, { scale: t.k, color: light }); t.c.style.left = `${8 + R() * 78}%`; t.c.style.top = `${R() < 0.5 ? 14 + R() * 12 : 72 + R() * 12}%`; t.c.style.rotate = `${(R() - 0.5) * 24}deg`; box.append(t.c); }
  const t0 = performance.now(); let done = 0, gone = false; showing = box;
  if (still) { ink.put(sh.g, 0, ink.n, light); done = ink.n; }
  const [a, b] = T.write, times = []; let from = 0; for (const e of ink.ends) { times.push([a + (b - a) * from / ink.n, (b - a) * (e - from) / ink.n]); from = e; }
  scratch(times.map(([at, len]) => [at, len * 0.9]));
  requestAnimationFrame(() => box.classList.add('on'));
  const leave = () => { if (gone) return; gone = true; box.classList.remove('on'); setTimeout(() => { box.remove(); showing = null; }, 550); };
  const step = () => {
    if (gone) return; const t = (performance.now() - t0) / 1000;
    if (app?.press != null) return leave(); // the wall comes first
    const upto = Math.min(ink.n, Math.round(ink.n * (t - a) / (b - a))); if (!still && upto > done) { ink.put(sh.g, done, upto, light); done = upto; }
    if (t >= T.out) return leave(); requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return box;
}
function tell(s, career) { queue.push({ s, career }); if (!polling) { before = ''; calm = 0; polling = setInterval(poll, 200); } syncTab(career); }

// ---------- 2. the notebook ----------
const day = (t) => { const d = new Date(t); return `${['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'][d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`; };
const older = (career) => { const m = getMeta(); return SECRETS.filter((s) => m.secrets[s.id] && !career.d.secrets[s.id] && !isTag(s)).sort((a, b) => m.secrets[a.id] - m.secrets[b.id]); };
const seenOf = (career) => (keepOf(career).seen ||= []);
const fresh = (career) => foundIn(career).filter((s) => !(career.d.sx?.seen || []).includes(s.id));
export function riddleOf(career) { // a faint line about something that can still be found; it changes with every find and chapter
  const n = foundIn(career).length; if (n < 3) return null;
  const list = SECRETS.filter((s) => s.riddle && reachable(s, career)); if (!list.length) return null;
  return list[Math.floor(dice(`${career.d.created}:${n}:${career.d.chapter}`)() * list.length)].riddle;
}
function tagRows(career) { // the pieces in the order of the sentence, and one scribble for a hole however wide it is; at most three pieces on a page
  const rows = [], out = [[]]; for (let n = 1; n <= 5; n++) { const s = SECRETS.find((x) => x.id === `raamiTag_${n}`), x = s && career.d.secrets[s.id] ? s : null; if (x || rows.at(-1) !== null || !rows.length) rows.push(x); }
  for (const x of rows) { if (x && out.at(-1).filter(Boolean).length === 3) out.push([]); out.at(-1).push(x); }
  return out;
}
export function pagesOf(career) { // [{ kind: 'hh' | 'find' | 'old' | 'empty', s, rows, riddle }]
  const finds = foundIn(career).sort((a, b) => career.d.secrets[a.id] - career.d.secrets[b.id]), list = finds.filter((s) => !isTag(s)).map((s) => ({ kind: 'find', s })), first = finds.findIndex(isTag);
  if (first >= 0) list.splice(finds.slice(0, first).filter((s) => !isTag(s)).length, 0, ...tagRows(career).map((rows) => ({ kind: 'hh', s: finds[first], rows }))); // the five stay together, where the first of them was found
  list.push(...older(career).map((s) => ({ kind: 'old', s })), { kind: 'empty', riddle: riddleOf(career) }, { kind: 'empty' });
  if (list.length % 2) list.push({ kind: 'empty' });
  return list;
}
const PW = 366, PIC = { w: 300, h: 180 };
function pageEl(pg, career) {
  const box = el('div', `sx-page ${pg.kind}`), s = pg.s;
  if (pg.kind === 'empty') { if (pg.riddle) { const r = el('div', 'sx-riddle'); r.append(written(pg.riddle, 15, { max: PW - 90, a: 0.55 })); box.append(r); } return box; }
  if (pg.kind === 'hh') {
    pg.rows.forEach((x, k) => {
      if (!x) { const q = sheet(PW - 70, 26, 'sx-gap'); pencil(`aukko${k}`).scribble(96, 6, 150, 12, { w: 1, a: 0.34 }).draw(q.g, { scale: q.k }); box.append(q.c); return; }
      const row = el('div', 'sx-hh'), c = sheet(96, 58, 'sx-mini', x.name), t = el('div'); drawPic(c.g, x, { scale: 0.32 * c.k }); t.append(written(x.line, 13, { max: PW - 150 }), el('p', '', textOf(x, career))); row.append(c.c, t); box.append(row);
    });
    return box;
  }
  const old = pg.kind === 'old', c = sheet(PIC.w, PIC.h, 'sx-pic', s.name); drawPic(c.g, s, { scale: c.k, memo: old ? {} : memoOf(career, s.id), tag: career.tag }); box.append(c.c, written(s.name, 20, { max: PW - 56 }));
  if (old) return box;
  box.append(el('p', 'sx-text', textOf(s, career)));
  const got = career.d.sx?.found?.[s.id]?.got, foot = el('div', 'sx-foot'); if (got?.length) foot.append(el('span', '', got.join(', '))); foot.append(el('time', '', day(career.d.secrets[s.id]))); box.append(foot);
  return box;
}
let at = null; // the open spread while the notebook is open
function render(body, career, { refresh }) {
  const pages = pagesOf(career), news = fresh(career).map((s) => s.id), last = Math.ceil(pages.length / 2) - 1;
  if (at == null || !body.closest('dialog')?.dataset.sx) { const k = pages.findIndex((p) => (p.kind === 'hh' ? p.rows.some((x) => x && news.includes(x.id)) : p.kind === 'find' && news.includes(p.s.id))); at = k >= 0 ? k >> 1 : Math.max(0, pages.findLastIndex((p) => p.kind === 'find' || p.kind === 'hh')) >> 1; const d = body.closest('dialog'); if (d) d.dataset.sx = '1'; }
  at = Math.max(0, Math.min(last, at));
  const wrap = el('div', 'sx-book'), spread = el('div', 'sx-spread'), nav = el('div', 'sx-nav'); spread.append(pageEl(pages[at * 2], career), pageEl(pages[at * 2 + 1], career));
  const seen = seenOf(career); let added = false; for (const p of pages.slice(at * 2, at * 2 + 2)) for (const s of p.kind === 'hh' ? p.rows.filter(Boolean) : p.kind === 'find' ? [p.s] : []) if (!seen.includes(s.id)) { seen.push(s.id); added = true; }
  if (added) { career.save(); const tab = body.closest('dialog')?.querySelector('[data-tab="loydot"]'); if (tab && !fresh(career).length) tab.querySelector('.ura-tabn')?.remove(); }
  const turn = (d) => { const b = el('button', 'btn small ghost', d < 0 ? 'Edellinen' : 'Seuraava'); b.disabled = d < 0 ? at <= 0 : at >= last; b.onclick = () => { at += d; app?.uraSfx?.paper?.(); refresh(); requestAnimationFrame(() => { const n = document.querySelectorAll('.sx-nav .btn'); (d < 0 ? (n[0]?.disabled ? n[1] : n[0]) : (n[1]?.disabled ? n[0] : n[1]))?.focus(); }); }; return b; };
  nav.append(turn(-1), turn(1)); wrap.append(spread, nav); body.append(wrap);
  wrap.onkeydown = (e) => { const b = nav.children[e.key === 'ArrowLeft' ? 0 : 1]; if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !b.disabled) { e.preventDefault(); b.click(); } };
}
const TAB = { id: 'loydot', name: 'Löydöt', order: 50, badge: (career) => fresh(career).length || null, render };
export function syncTab(career = getCareer()) { // the tab exists only when there is something in it
  const on = !!career && (foundIn(career).length > 0 || older(career).length > 0), i = TABS.findIndex((t) => t.id === TAB.id);
  if (on && i < 0) registerTab(TAB); else if (!on && i >= 0) TABS.splice(i, 1);
}

// ---------- 3. the marks on the map ----------
const WHERE = { raamiTag_1: ['haarala-paja', 26, 12], raamiTag_2: ['rata-tunneli', 30, 24], raamiTag_3: ['satama-kellohalli', 44, 48], raamiTag_4: ['tehdas-studio', 34, 14], raamiTag_5: ['vesitorni-sailio', 42, 26] }; // beside the spot, off the names and pins
function marks(career, { map, root }) {
  const base = root?.querySelector('canvas.ura-map'); if (!base || !map?.toPx) return;
  root.querySelector('.sx-marks')?.remove(); const found = foundIn(career).filter((s) => WHERE[s.id]); if (!found.length) return;
  const s = sheet(base.clientWidth || base.offsetWidth, base.clientHeight || base.offsetHeight, 'sx-marks'); s.c.style.left = `${base.offsetLeft}px`; s.c.style.top = `${base.offsetTop}px`;
  for (const f of found) {
    const [spot, dx, dy] = WHERE[f.id], sp = SPOT_BY_ID[spot], d = DISTRICT_BY_ID[sp?.district]; if (!sp || !d) continue;
    const [x, y] = map.toPx(d.x + sp.dx + dx, d.y + sp.dy + dy); pencil(f.id).text('HH', 0, 0, 10.5, { w: 1.25, a: 0.85 }).draw(s.g, { scale: s.k, x: x * s.k, y: y * s.k, color: INK });
  }
  base.after(s.c);
}

export function init(a, h) {
  app = a; hub = h; setSecretToast(tell);
  onCareer((career) => career.on('*', (ev) => { if (ev === 'load' || ev === 'secret') syncTab(career); }));
  hub?.onRender?.((career, view) => { syncTab(career); marks(career, view); });
  if (typeof ResizeObserver !== 'undefined') { const base = hub?.root?.querySelector('canvas.ura-map'); if (base) new ResizeObserver(() => { const c = getCareer(); if (c && hub.visible) requestAnimationFrame(() => marks(c, { map: hub.map, root: hub.root })); }).observe(base); }
}
