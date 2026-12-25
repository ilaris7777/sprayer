// Endings of the career: the screen, what the career remembers for it, the wall of endings in the notebook and the marks an ending
// leaves in the city. The words are in data/loput.js, the rules in ending-rules.js, the new round in uusikierros.js.
// init runs once when the career hub exists: init(app, hub, actions).
import { onCareer } from './state.js';
import { registerEndingView, chainState } from './story.js';
import { ENDING_BY_ID, CHAINS } from './world.js';
import { met } from './cond.js';
import { missionStatus, MISSION_BY_ID } from './missions.js';
import { getMeta, saveMeta } from './meta.js';
import { registerTab } from './notebook.js';
import { el } from './ui.js';
import { playEnding, dateOf } from './ending-view.js';
import { createArt } from './ending-art.js';
import { endingToShow, endingsOf, roundOf } from './ending-rules.js';
import { initRound } from './uusikierros.js';

// ---------- what the career remembers ----------
// d.lo = { first, last, colors }: first and latest finished wall (small pictures) and every shade used, for the credits
function remember(app, career, out) {
  const lo = (career.d.lo ||= {}), colors = (lo.colors ||= {}); let used = false;
  for (const id of app.stats?.colors || []) { colors[id] = 1; used = true; }
  if (!out.ok || out.res.flat || out.res.score == null || !used || !app.slog?.active?.length) return;
  const w = { title: out.m.title, score: out.res.score, t: Date.now(), thumb: app.thumb(320, 160, 0.72) };
  if (!lo.first) lo.first = w; lo.last = w; career.save();
}
// a small picture of the finished ending wall for the notebook, over all careers
function keepWall(id, canvas) {
  const c = document.createElement('canvas'); c.width = 360; c.height = 180; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(canvas, 0, 0, 360, 180);
  const m = getMeta(); m.lo ||= {}; (m.lo.walls ||= {})[id] = c.toDataURL('image/jpeg', 0.7); saveMeta();
}

// ---------- Loppujen seinä: seven frames. An empty one stays silent. ----------
const FRAMES = ['crew', 'muraali', 'valo', 'tunneli', 'kaksi', 'kultainen', 'kerros'];
let play = null;
function wallTab() {
  registerTab({
    id: 'loput', name: 'Loput', order: 70,
    render(body, career, { close }) {
      const meta = getMeta(), mine = endingsOf(career), grid = el('div', 'lo-seina');
      body.append(el('h3', 'lo-seina-h', 'Loppujen seinä'), grid);
      FRAMES.forEach((id, i) => {
        const e = ENDING_BY_ID[id], got = meta.endings[id], f = el('figure', `lo-kehys${got ? ' on' : ''}`); f.style.setProperty('--i', i); grid.append(f);
        const pic = el('div', 'lo-kuva'); f.append(pic); if (!e || !got) { f.setAttribute('aria-label', 'Tyhjä kehys'); return; }
        const king = meta.kings.filter((k) => k.ending === id).at(-1), cap = el('figcaption'); f.style.setProperty('--e', e.color || '#ff2d95');
        cap.append(el('b', '', e.name), el('small', '', `${king?.tag ? `${king.tag} · ` : ''}${dateOf(king?.t || got.t)}`)); f.append(cap);
        const src = meta.lo?.walls?.[id];
        if (src) { const im = el('img'); im.src = src; im.alt = `Lopun seinä: ${e.name}`; pic.append(im); }
        else { const art = createArt(id, { tag: king?.tag || career.tag, d: { crew: career.d.crew } }, { ppc: 1.4 }); pic.append(art.canvas); art.finish(20).then(() => keepWall(id, art.canvas)); }
        if (mine.includes(id)) { const b = el('button', 'btn small', 'Katso uudelleen'); b.onclick = () => { close(); play(e, career); }; f.append(b); }
      });
    },
  });
}

// ---------- marks in the hub ----------
const PLACE = { crew: [742, 98], kaksi: [742, 98], kerros: [742, 98], muraali: [668, 560], valo: [640, 232], kultainen: [640, 232], tunneli: [330, 78] }; // map units, beside the district it happened in
function unfinished(career) { // what is still open after the crown: the next King step and the stories that have begun
  const p = career.progress(), rows = [];
  if (p.next) rows.push([p.next.name, p.trialDue ? 'Arvokoe odottaa' : `${career.rep} / ${p.next.rep} mainetta`, null]);
  for (const ch of CHAINS) {
    const s = chainState(career, ch); if (s.complete || (!s.done && ch.id !== 'jalkeen') || !met(ch.when, career)) continue;
    rows.push([ch.name, `${s.done} / ${s.total}`, s.next]);
  }
  return rows.slice(0, 5);
}
function sideCard(career, hub, side) {
  side.querySelector('.lo-kesken')?.remove(); const e = ENDING_BY_ID[career.d.ending]; if (!e) return;
  const card = el('div', 'lo-kesken'), rows = unfinished(career); card.style.setProperty('--e', e.color || '#ff2d95');
  const top = el('button', 'lo-kesken-h'); top.title = 'Katso loppu uudelleen'; top.append(el('span', 'lo-leima', e.stamp || e.name), el('b', '', e.name), el('small', '', dateOf(career.d.endedAt))); top.onclick = () => play(e, career); card.append(top);
  if (rows.length) {
    card.append(el('small', 'ura-kicker', 'Kesken jäi'));
    for (const [name, txt, next] of rows) {
      const open = next && MISSION_BY_ID[next] && missionStatus(MISSION_BY_ID[next], career).st === 'open', r = el(open ? 'button' : 'div', 'lo-rivi');
      r.append(el('span', '', name), el('em', '', txt)); if (open) r.onclick = () => hub.openMission(next); card.append(r);
    }
  }
  const chap = side.querySelector('.ura-chapter'); if (chap) chap.after(card); else side.prepend(card);
}
function mapMarks(career, map, wrap) {
  wrap.querySelectorAll('.lo-merkki').forEach((x) => x.remove());
  const put = (cls, text, [x, y], color) => { const [px, py] = map.toPx(x, y), i = el('i', `lo-merkki ${cls}`, text); if (!Number.isFinite(px)) return; i.style.left = `${px}px`; i.style.top = `${py}px`; if (color) i.style.setProperty('--e', color); i.setAttribute('aria-hidden', 'true'); wrap.append(i); };
  for (const id of endingsOf(career)) { const e = ENDING_BY_ID[id]; if (e && PLACE[id]) put('leima', e.stamp || e.name, id === career.d.ending ? PLACE[id] : [PLACE[id][0] + 20, PLACE[id][1] + 34], e.color); }
  const sign = career.d.flags.nimiPaikka; // lo-7: where the name of the king went
  if (sign === 'pysakki') put('kyltti', career.tag, [300, 196]); if (sign === 'hylly') put('kyltti', `${career.tag}-hylly`, [262, 420]);
  if (roundOf(career) >= 2 && career.d.vanhaKing && !sign) put('vanha', career.d.vanhaKing, [120, 372]); // the king before this one is still on the wall
}

export function init(app, hub, actions) {
  play = (ending, career, when) => playEnding(ending, career, { app, actions, when, onWall: (c) => keepWall(ending.id, c) });
  registerEndingView((ending, career) => { const e = endingToShow(ending, career); career.save(); return play(e, career); });
  onCareer((career) => { career.on('result', (out) => { try { remember(app, career, out); } catch (e) { console.error('ending memory', e); } }); career.on('ending', wallTab); });
  if (Object.keys(getMeta().endings).length) wallTab(); // the tab does not exist before the first ending
  const wrap = hub.root.querySelector('.ura-mapwrap'); let cur = null;
  const place = () => { if (cur && wrap?.clientWidth) mapMarks(cur, hub.map, wrap); };
  hub.onRender((c, { side }) => { cur = c; sideCard(c, hub, side); requestAnimationFrame(place); });
  if (wrap) new ResizeObserver(() => requestAnimationFrame(place)).observe(wrap);
  initRound(app, hub, actions);
}
