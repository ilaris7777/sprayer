import { measure } from '../judging/metrics.js';
import { verdict, fmtScore } from '../judging/jury.js';
import { juryContext } from '../judging/context.js';
import { gallery } from '../data/gallery.js';

// Jam jury for free mode: five judges reveal their scores one by one, then
// the total, the title and the criteria. Everything is computed locally.
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const COLORS = { kaari: '#f5c518', sumu: '#7fd1ff', neon: '#ff2d95', ruutu: '#9be564', kipina: '#ff8a1e' };

export async function judgeWall(app, { salt = 0 } = {}) {
  let previous = [];
  try { previous = (await gallery.list()).map((w) => w.verdict?.sig).filter(Boolean); } catch { /* no gallery */ }
  const M = measure(app.eng, app.slog.active);
  const v = verdict(M, { previous, salt, ...juryContext(app) });
  app.lastVerdict = { key: verdictKey(app), v };
  app.emit({ juryVerdict: v, verdict: v }); // career + achievements listen
  return v;
}
export const verdictKey = (app) => `${app.history?.undoStack.length ?? 0}:${app.slog.n}:${app.eng?.dripCount ?? 0}`;

export function createJuryPanel(app, actions) {
  const dlg = $('#dlgJury'), body = $('#juryBody');
  let timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  async function open() {
    if (!app.eng) return;
    if (app.lesson) return app.toast('Tunneilla arvion tekee tehtävä itse – tuomaristo arvioi vapaan maalauksen');
    clear();
    body.replaceChildren(el('p', 'jwait', 'Tuomaristo kävelee seinän eteen…'));
    dlg.showModal();
    const v = await judgeWall(app);
    render(v);
  }
  function render(v) {
    if (v.refused) { body.replaceChildren(el('p', 'jrefuse', v.reason)); return; }
    const head = el('div', 'jhead');
    const total = el('div', 'jtotal'); const big = el('b', '', '–'); const tt = el('span', 'jtitle', ''); const ln = el('small', '', '');
    total.append(big, tt, ln); head.append(total);
    const crit = el('div', 'jcrit');
    for (const c of v.criteria) {
      const row = el('div', 'jc'); const bar = el('i'); bar.style.setProperty('--v', '0%');
      row.append(el('span', '', c.name), el('span', 'jbar', ''), el('b', '', '–'));
      row.children[1].append(bar); row.dataset.v = c.score; crit.append(row);
    }
    head.append(crit);
    const cards = el('div', 'jcards');
    for (const j of v.judges) {
      const c = el('div', 'jcard'); c.style.setProperty('--jc', COLORS[j.id] || '#fff');
      const top = el('div', 'jtop'); top.append(el('span', 'jav', j.name[0]), el('div', 'jwho'));
      top.lastChild.append(el('b', '', j.name), el('small', '', j.role));
      const sc = el('div', 'jscore', '?');
      const cm = el('p', 'jcomm', j.comment); cm.hidden = true;
      c.append(top, sc, cm); cards.append(c);
    }
    body.replaceChildren(head, cards);
    // reveal: one judge at a time, then total and criteria
    v.judges.forEach((j, i) => timers.push(setTimeout(() => {
      const c = cards.children[i]; c.classList.add('on'); c.querySelector('.jscore').textContent = fmtScore(j.score); c.querySelector('.jcomm').hidden = false;
    }, 450 + i * 520)));
    timers.push(setTimeout(() => {
      big.textContent = fmtScore(v.total); tt.textContent = v.title; ln.textContent = v.line; total.classList.add('on');
      for (const r of crit.children) { r.querySelector('i').style.setProperty('--v', `${r.dataset.v * 10}%`); r.querySelector('b').textContent = fmtScore(+r.dataset.v); }
      app.emit({ celebrate: { kind: 'jury', dlg, el: total, score: v.total } }); // presentation only (js/fx/celebrate.js)
    }, 450 + v.judges.length * 520 + 200));
  }
  $('#jClose').onclick = () => dlg.close();
  $('#jSave').onclick = () => { dlg.close(); actions.saveWork(); };
  dlg.addEventListener('close', clear);
  return { open, _render: render };
}
