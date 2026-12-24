import { registerMissionType, MISSION_TYPES } from '../missions.js';
import { el, dialog, portrait } from '../ui.js';
import { measure } from '../../judging/metrics.js';
import { WRITER_BY_ID } from '../../rivals/writers.js';
import { NPCS } from '../world.js';

// Mission type 'festari': a Valofestivaali round (rakentaja B, docs/ura.md 4 and 7).
// Jury based like 'jury', plus a crowd score of 0..1.5 from colour, size and use of
// the surface, and a round table against fictional writers.
// params: { wall, seed, minScore (combined 0..10), round: 'karsinta'|'valiera'|'finaali',
//   writers: [writerIds], place?: n (must place n or better), theme, criteria: { id: min } }
// The jury criteria are checked on the jury's own scores; minScore on jury + crowd.

export const ROUNDS = {
  karsinta: { name: 'Karsinta', crowd: 'Iltapäivän yleisö', edge: -0.25 },
  valiera: { name: 'Välierä', crowd: 'Yöyleisö', edge: 0 },
  finaali: { name: 'Finaali', crowd: 'Koko tori', edge: 0.1 },
};
export const CROWD_MAX = 1.5;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

// crowd score from the image metrics and the jury's 'pinta' criterion
export function crowdScore(img, pinta = 5) {
  const n = img?.nColors || 0, spread = img?.hueSpread || 0, size = img?.sizeUse || 0;
  const bright = (img?.colors || []).filter((c) => c.s >= 0.55).reduce((a, c) => a + c.share, 0);
  const colour = 0.45 * clamp01((n - 1) / 4) + 0.3 * clamp01(spread / 150) + 0.25 * clamp01(bright / 0.5);
  const koko = clamp01((size - 0.06) / 0.34);
  const surf = clamp01((pinta - 4) / 5);
  const parts = { colour, koko, surf };
  return { value: Math.round(CROWD_MAX * (0.45 * colour + 0.35 * koko + 0.2 * surf) * 10) / 10, parts };
}

// rivals: deterministic per mission seed, placed around the round's bar by skill
function rng(seed) { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function rivalTable(p) {
  const R = rng((p.seed || 1) * 31 + 7), edge = ROUNDS[p.round]?.edge || 0, bar = p.minScore ?? 6.5;
  return (p.writers || []).map((id) => {
    const w = WRITER_BY_ID[id];
    const jury = Math.max(3, Math.min(9.6, bar - 1.2 + ((w?.skill ?? 0.5) - 0.62) * 3.6 + edge + (R() - 0.5) * 0.8));
    const crowd = Math.round((0.5 + R() * 0.9) * 10) / 10;
    return { id, name: w?.name || id, tag: w?.tag || id.toUpperCase(), jury: Math.round(jury * 10) / 10, crowd, total: Math.min(10, Math.round((jury + crowd) * 10) / 10) };
  });
}

export function festivalResult(p, v, img) {
  const pinta = v.criteria?.find((c) => c.id === 'pinta')?.score ?? 5;
  const crowd = crowdScore(img, pinta);
  const total = Math.min(10, Math.round((v.total + crowd.value) * 10) / 10);
  const table = [...rivalTable(p), { id: 'me', me: true, name: 'Sinä', jury: v.total, crowd: crowd.value, total }].sort((a, b) => b.total - a.total || (a.me ? -1 : 1));
  const place = table.findIndex((r) => r.me) + 1;
  const ok = total >= (p.minScore ?? 0) && (!p.place || place <= p.place);
  return { total, crowd, table, place, ok };
}

let cssDone = false;
function ensureCss() {
  if (cssDone || document.querySelector('link[href$="css/festari.css"]')) { cssDone = true; return; }
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../../css/festari.css', import.meta.url).href;
  document.head.append(l); cssDone = true;
}

const HUES = ['#7fd1ff', '#ff2d95', '#9be564', '#ff8a1e', '#b06bff', '#f5c518', '#e2d09e'];
function face(row) {
  if (NPCS[row.id]) return portrait(row.id, 26);
  const f = el('span', 'ura-face'); let h = 0; for (const ch of row.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  f.style.setProperty('--c', HUES[h % HUES.length]); f.style.width = f.style.height = '26px'; f.append(el('b', '', row.name[0])); f.title = row.name; return f;
}

// the round table: crowd meter fills up, the rows slide in from the bottom
function showBoard(m, fr) {
  return new Promise((resolve) => {
    ensureCss();
    const p = m.params, r = ROUNDS[p.round] || ROUNDS.karsinta;
    const d = dialog('wide fest-board');
    const head = el('div', 'fest-h');
    const tt = el('div'); tt.append(el('small', 'fest-kick', `Valofestivaali · ${r.name}`), el('h2', '', m.title));
    const pl = el('div', `fest-place${fr.place === 1 ? ' gold' : ''}`); pl.append(el('b', '', `${fr.place}.`), el('small', '', `/ ${fr.table.length}`));
    head.append(tt, pl); d.append(head);
    const crowd = el('div', 'fest-crowd');
    const lab = el('div', 'fest-crowd-l'); lab.append(el('span', '', r.crowd), el('b', '', `+${f1(fr.crowd.value)}`));
    const bar = el('div', 'fest-bar'); const fill = el('i'); bar.append(fill);
    const parts = el('div', 'fest-parts');
    [['Värikkyys', fr.crowd.parts.colour], ['Koko', fr.crowd.parts.koko], ['Pinnan käyttö', fr.crowd.parts.surf]].forEach(([n, v]) => { const s = el('span'); s.append(el('small', '', n)); const mb = el('em'); const mi = el('i'); mi.style.setProperty('--v', v.toFixed(2)); mb.append(mi); s.append(mb); parts.append(s); });
    crowd.append(lab, bar, parts); d.append(crowd);
    const tbl = el('div', 'fest-table');
    fr.table.forEach((row, i) => {
      const tr = el('div', `fest-row${row.me ? ' me' : ''}`); tr.style.animationDelay = `${0.35 + i * 0.12}s`;
      const who = el('span', 'fest-who'); who.append(row.me ? el('span', 'fest-me', '★') : face(row));
      who.append(el('b', '', row.me ? 'Sinä' : `${row.name}`), el('small', '', row.me ? '' : row.tag));
      tr.append(el('span', 'fest-n', `${i + 1}`), who, el('span', 'fest-j', f1(row.jury)), el('span', 'fest-c', `+${f1(row.crowd)}`), el('b', 'fest-t', f1(row.total)));
      tbl.append(tr);
    });
    const th = el('div', 'fest-row th'); th.append(el('span', 'fest-n', '#'), el('span', 'fest-who', 'Writer'), el('span', 'fest-j', 'Tuomaristo'), el('span', 'fest-c', 'Yleisö'), el('b', 'fest-t', 'Yht.'));
    d.append(th, tbl);
    const row = el('div', 'row end'); const go = el('button', 'btn accent', 'Jatka'); go.onclick = () => d.close(); row.append(go); d.append(row);
    d.addEventListener('close', () => { d.remove(); resolve(); }, { once: true });
    d.showModal(); go.focus();
    requestAnimationFrame(() => { fill.style.width = `${(fr.crowd.value / CROWD_MAX) * 100}%`; d.classList.add('on'); });
  });
}

const dialogClosed = (sel) => new Promise((res) => { const d = document.querySelector(sel); if (!d || !d.open) return res(); d.addEventListener('close', () => res(), { once: true }); });
const jury = () => MISSION_TYPES.jury;

export const festari = registerMissionType('festari', {
  label: 'Festivaali', icon: '✦', usesBelt: true,
  hud: { submit: 'Tuomaristolle', timer: true },
  describe(m) {
    const p = m.params || {}, r = ROUNDS[p.round] || ROUNDS.karsinta;
    const base = jury().describe({ ...m, params: { ...p, minScore: undefined, theme: undefined } }).filter((t) => !/^Tuomariston keskiarvo/.test(t));
    const ws = (p.writers || []).map((id) => WRITER_BY_ID[id]?.name || id);
    return [
      ...(p.theme ? [p.theme] : []),
      `${r.name}: tuomaristo + yleisö (0–${f1(CROWD_MAX)}) vähintään ${f1(p.minScore ?? 0)}`,
      ...(p.place ? [`Sijoitus ${p.place}. tai parempi`] : []),
      ...(ws.length ? [`Samalla kierroksella: ${ws.join(', ')}`] : []),
      'Yleisö palkitsee värikkyyden, koon ja pinnan käytön',
      ...base,
    ];
  },
  canStart(m) { return (m.params?.writers || []).every((id) => WRITER_BY_ID[id]) ? null : 'Kierroksen writer puuttuu'; },
  async start(ctx) {
    const { app, actions, p, m } = ctx;
    const ok = await actions.changeWall(p.wall || 'render', true, false, p.seed ?? ((Math.random() * 2 ** 31) >>> 0));
    if (!ok) return ctx.cancel();
    actions.closeMenu(); ctx.ui.hideHub?.();
    ctx.mountBelt();
    const off = app.on((w) => {
      if (!w || typeof w !== 'object' || !w.juryVerdict || ctx.run.ended) return;
      const v = w.juryVerdict; ctx.run.colors = [...app.stats.colors];
      let img = null; try { img = measure(app.eng, app.slog.active).img; } catch (e) { console.error('festari measure', e); }
      off();
      dialogClosed('#dlgJury').then(async () => {
        if (v.refused) return ctx.done({ unfinished: true, ok: false, score: 0, lines: [v.reason] });
        const fr = festivalResult(p, v, img);
        ctx.run.festival = fr;
        await showBoard(m, fr);
        const rw = m.reward?.money || 0;
        const bonus = fr.ok ? Math.round(rw * (fr.place === 1 ? 0.15 : fr.place === 2 ? 0.08 : 0)) : 0;
        ctx.done({
          score: fr.total, ok: fr.ok, verdict: v, bonusMoney: bonus, extra: fr,
          lines: [`${v.title}. ${v.line}`, `Tuomaristo ${f1(v.total)} + yleisö ${f1(fr.crowd.value)} = ${f1(fr.total)}`, `Sijoitus ${fr.place}/${fr.table.length}${bonus ? `, sijoitusbonus ${bonus} €` : ''}.`],
        });
      });
    });
    ctx.run.cleanup = off;
    app.toast(`${(ROUNDS[p.round] || ROUNDS.karsinta).name} alkaa. Yleisö katsoo, tuomaristo arvioi.`, 3000);
  },
  submit(ctx) { jury().submit(ctx); },
  abort(ctx) { ctx.run.cleanup?.(); },
});
