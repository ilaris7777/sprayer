// Mission type 'luonnos' (builder D): a blackbook sketch task on top of the
// Luonnoskirja feature (js/blackbook). The player sketches the given task on an
// empty spread and hands it in; the sketchbook's own rating (0–100) is the score.
//   params: { task: 'tagi10' | style: 'tagi'|'throwup'|'piece'|..., minScore: 0–10 }
import { registerMissionType } from '../missions.js';
import { TASK_BY_ID } from '../../blackbook/tasks.js';

// mission data may name a style instead of a blackbook task id
export const STYLE_TASK = { tagi: 'tagi10', tag: 'tagi10', throwup: 'throwup', kupla: 'throwup', piece: 'piece3d', block: 'piece3d', kirjain: 'kirjain6', kirjaimet: 'aakkoset', aakkoset: 'aakkoset', varit: 'varit', lammittely: 'lammittely' };
export function taskOf(m) {
  const p = m.params || {};
  if (p.task && TASK_BY_ID[p.task]) return p.task;
  return STYLE_TASK[p.style] || 'tagi10';
}
const fmt = (v) => String(v).replace('.', ',');

registerMissionType('luonnos', {
  label: 'Luonnos', icon: 'L', usesBelt: false,
  hud: { timer: false, hidden: true },
  describe(m) {
    const t = TASK_BY_ID[taskOf(m)], p = m.params || {};
    return [`Blackbook-tehtävä: ${t ? t.name : 'luonnos'}`, `Luonnoksen arvio vähintään ${fmt(p.minScore ?? 5)} / 10`, 'Ei maalia: kynä ja tussit omasta blackbookista'];
  },
  canStart(m, career, app) {
    if (!app.blackbook?.book) return 'Luonnoskirja ei ole käytettävissä';
    if (!career.hasTool('blackbook')) return 'Tarvitset blackbookin. Sen saa kaupasta.';
    return null;
  },
  async start(ctx) {
    const { app, actions, m, run } = ctx, book = app.blackbook.book, taskId = taskOf(m);
    if (book.state.strokes > 0) {
      const ok = await actions.confirm('Uusi aukeama keikalle?', 'Luonnoskirjassa on keskeneräinen aukeama. Keikka alkaa tyhjältä sivulta, joten tallenna vanha ensin, jos haluat pitää sen.', 'Aloita tyhjältä');
      if (!ok) return ctx.cancel();
    }
    ctx.ui.hideHub?.();
    if (book.startFresh) book.startFresh(taskId); else book.open(taskId);
    // "Palauta" button in the sketchbook header while the mission runs
    const row = document.querySelector('#bbook .ghead .row');
    const hand = document.createElement('button');
    hand.className = 'btn accent urad-handin'; hand.id = 'uradHandIn'; hand.textContent = 'Palauta luonnos';
    hand.title = 'Raami arvioi aukeaman';
    row?.prepend(hand);
    let handed = false;
    hand.onclick = () => { handed = true; book.close(true); };
    app.toast('Luonnostele aukeama. Kun olet valmis, paina Palauta luonnos.', 3200);
    run.cleanup = () => { clearInterval(run.bbPoll); hand.remove(); };
    run.bbPoll = setInterval(() => {
      if (book.isOpen()) return;
      run.cleanup();
      actions.closeMenu?.();
      const st = book.state, g = st.grade;
      if (!st.strokes) return ctx.cancel('Aukeama jäi tyhjäksi. Keikka ei alkanut.');
      if (!handed) return ctx.done({ unfinished: true, ok: false, score: 0, lines: ['Suljit blackbookin palauttamatta luonnosta.'] });
      const score = Math.round((g?.score || 0)) / 10, min = m.params?.minScore ?? 5;
      ctx.done({ score, ok: score >= min, lines: [`Luonnoksen arvio ${g?.score || 0}/100${g ? ` ${'★'.repeat(g.stars)}${'☆'.repeat(3 - g.stars)}` : ''}.`, `Osiot valmiina ${g?.done || 0}/${g?.zones || 0}.`], extra: { sketch: g } });
    }, 250);
  },
  abort(ctx) { ctx.run.cleanup?.(); if (ctx.app.blackbook?.book.isOpen()) ctx.app.blackbook.book.close(true); },
});
