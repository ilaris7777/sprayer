// Writerit gallery: every fictional AI writer as a card with a throw-up of
// its tag, bio, skill, signature style and the player's record against it
// (localStorage 'battles'). Opened from the battle setup dialog.
import { WRITERS, RANKS7, isUnlocked } from './writers.js';
import { BY_ID, STYLES } from '../lessons/catalog.js';
import { load, save } from '../shared/storage.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const styleTitle = (id) => (BY_ID[id] || STYLES.find((s) => s.id === id))?.title || id;
// writer colour: from the palette shift, so a writer looks the same everywhere
export const writerHue = (w) => (48 + w.shift * 29) % 360;
const fmt = (v) => (typeof v === 'number' ? v.toFixed(1).replace('.', ',') : '–');

export function recordsFrom(hist) {
  const R = {};
  for (const h of hist) {
    const r = (R[h.rival] ||= { w: 0, l: 0, d: 0, best: null, last: null });
    if (h.res === 'win') r.w++; else if (h.res === 'loss') r.l++; else r.d++;
    if (!h.quit && typeof h.me === 'number' && (r.best == null || h.me > r.best)) r.best = h.me;
    if (!r.last || h.at > r.last.at) r.last = h;
  }
  return R;
}

export function createWriterGallery(app) {
  let dlg = null, filter = -1;
  const studio = () => new URLSearchParams(location.search).has('studio');

  function build() {
    dlg = el('dialog', 'dlg wide writerit'); dlg.id = 'dlgWriterit';
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    document.body.append(dlg);
  }
  function close() { if (!dlg?.open) return; dlg.classList.add('out'); setTimeout(() => { dlg.classList.remove('out'); dlg.close(); }, 160); }

  function challenge(w) {
    save('battleRival', 1, w.id);
    const ui = app.battleUI; if (!ui) return;
    ui._setRival?.(w.id);
    close(); ui.open();
  }

  function card(w, i, rec, open, idx) {
    const c = el('article', `wrcard r${w.rank}${open ? '' : ' locked'}`);
    c.style.setProperty('--wh', writerHue(w)); c.style.animationDelay = `${Math.min(idx, 12) * 28}ms`;
    c.dataset.writer = w.id;
    const tw = el('div', 'wrthrow'); const t = el('span', 'wrtag', w.tag); t.style.transform = `rotate(${((i * 37) % 7) - 3}deg)`; tw.append(t);
    const head = el('div', 'wrhead');
    head.append(el('b', 'wrname', w.name), el('span', `wrrank k${w.rank}`, RANKS7[w.rank7]));
    const skill = el('div', 'wrskill'); skill.title = `Taito ${Math.round(w.skill * 10)}/10`;
    const pips = el('span', 'wrpips'); const n = Math.round(w.skill * 10);
    for (let k = 0; k < 10; k++) pips.append(el('i', k < n ? 'on' : ''));
    skill.append(el('small', '', 'Taito'), pips, el('small', 'wrnum', `${n}/10`));
    const sig = el('p', 'wrsig'); sig.append(el('small', '', 'Tunnusmerkki'), el('span', '', w.sig || styleTitle(w.styles[0])));
    if (w.move) { sig.append(el('small', '', 'Seinästä tunnistaa'), el('span', '', w.move)); } // the signature move of js/rivals/signature.js
    const sts = el('div', 'wrstyles'); for (const s of w.styles) sts.append(el('span', '', styleTitle(s)));
    const r = rec[w.id], played = r ? r.w + r.l + r.d : 0;
    const stat = el('div', 'wrrec');
    if (played) {
      stat.append(el('span', 'win', `${r.w} V`), el('span', 'loss', `${r.l} T`));
      if (r.d) stat.append(el('span', '', `${r.d} tasan`));
      if (r.best != null) stat.append(el('span', 'best', `Paras ${fmt(r.best)}`));
      if (r.w) c.classList.add('beaten');
    } else stat.append(el('span', 'none', 'Ei vielä battleja'));
    const go = el('button', 'btn accent wrgo', open ? 'Haasta' : 'Lukittu'); go.type = 'button'; go.disabled = !open;
    go.addEventListener('click', () => challenge(w));
    const foot = el('div', 'wrfoot'); foot.append(stat, go);
    const prev = i > 0 ? WRITERS[i - 1] : null;
    c.append(tw, head, skill, el('p', 'wrbio', open ? w.bio : `Voita ${prev ? prev.name : 'edellinen'} avataksesi. ${w.bio}`), sig, sts, foot);
    return c;
  }

  function render() {
    const hist = load('battles', 1, []), rec = recordsFrom(hist);
    const beaten = (id) => (rec[id]?.w || 0) > 0;
    dlg.replaceChildren();
    const top = el('header', 'wrtop');
    const ttl = el('div'); ttl.append(el('h2', '', 'Writerit'), el('p', 'muted', `${WRITERS.length} writeriä toysta kingiin. Jokaisella oma käsi, omat värit ja oma tyyli.`));
    let W = 0, L = 0, beat = 0; for (const w of WRITERS) { const r = rec[w.id]; if (r) { W += r.w; L += r.l; if (r.w) beat++; } }
    const sum = el('div', 'wrsum');
    sum.append(el('span', '', `Voitetut ${beat}/${WRITERS.length}`), el('span', '', `Voitot ${W}`), el('span', '', `Tappiot ${L}`));
    top.append(ttl, sum);
    const seg = el('div', 'seg wrfilter');
    [['Kaikki', -1], ...RANKS7.map((r, k) => [r, k])].forEach(([lab, k]) => {
      const b = el('button', '', lab); b.type = 'button'; b.setAttribute('aria-pressed', String(k === filter));
      b.addEventListener('click', () => { filter = k; render(); }); seg.append(b);
    });
    const grid = el('div', 'wrgrid');
    let idx = 0;
    WRITERS.forEach((w, i) => {
      if (filter >= 0 && w.rank7 !== filter) return;
      grid.append(card(w, i, rec, isUnlocked(i, beaten) || studio(), idx++));
    });
    const row = el('div', 'row end');
    const cl = el('button', 'btn ghost', 'Sulje'); cl.type = 'button'; cl.id = 'wrClose'; cl.addEventListener('click', close);
    row.append(cl);
    dlg.append(top, seg, grid, row);
  }

  function open() {
    if (!dlg) build();
    render();
    if (!dlg.open) dlg.showModal();
  }
  return { open, close, render };
}
