// Career mission type 'jam': the jam mode (js/compete/jam.js) with the mission's
// wall, writers, time, theme and seed, painted with the hardcore belt.
// params: { wall, writers: [writer ids, 2–4], limitMin, theme, seed, place, minScore, winBonus: { money, rep } }
// params.slot: 'vasen' | 'oikea' puts the player on an edge of the wall (default: the middle)
// Passes when the place is params.place or better, or the jury gives at least params.minScore.
import { registerMissionType } from '../missions.js';
import { WRITER_BY_ID } from '../../rivals/writers.js';
import { fmt, wallName, writerName, dialogClosed } from './util.js';

const goalText = (p) => {
  const out = [];
  if (p.place != null) out.push(p.place === 1 ? 'Voita jam' : `Sijoitus ${p.place}. tai parempi`);
  if (p.minScore != null) out.push(`${p.place != null ? 'tai pisteet' : 'Pisteet'} vähintään ${fmt(p.minScore)}`);
  return out.join(' ');
};

registerMissionType('jam', {
  label: 'Jam', icon: '≡', usesBelt: true,
  hud: { timer: false },
  describe(m) {
    const p = m.params || {}, ws = (p.writers || []).filter((id) => WRITER_BY_ID[id]);
    const out = [];
    if (p.theme) out.push(`Teema: kaikki maalaavat sanan ${p.theme}`);
    out.push(goalText(p) || 'Maalaa slottisi valmiiksi');
    out.push(`Seinä: ${wallName(p.wall || 'buff')}, ${ws.length + 1} slottia`);
    if (ws.length) out.push(`Writerit: ${ws.map(writerName).join(', ')}`);
    out.push(`Aikaa ${p.limitMin || 10} min. Ei undoa, pysy omassa slotissasi.`);
    return out;
  },
  canStart(m, career, app) {
    const ws = (m.params?.writers || []).filter((id) => WRITER_BY_ID[id]);
    if (!app.jamUI) return 'Jam-tila puuttuu';
    if (ws.length < 1 || ws.length > 4) return 'Jamin kokoonpano on rikki';
    if (app.jam || app.battle) return 'Lopeta käynnissä oleva jam tai battle ensin';
    return null;
  },
  async start(ctx) {
    const { app, p, run } = ctx;
    const writers = (p.writers || []).filter((id) => WRITER_BY_ID[id]);
    const onEnd = async (r) => {
      if (run.ended || run.aborting) return;
      if (r.quit) return ctx.done({ unfinished: true, ok: false, score: 0, lines: ['Lähdit jamista kesken.'] });
      run.colors = [...app.stats.colors];
      await dialogClosed('#dlgJamRes');
      if (run.ended) return;
      const byPlace = p.place != null && r.place + 1 <= p.place, byScore = p.minScore != null && r.score >= p.minScore;
      const ok = !r.dq && (byPlace || byScore || (p.place == null && p.minScore == null));
      const win = r.place === 0 && !r.dq;
      const lines = [r.dq ? 'Hylätty: maalasit toisen slottiin.' : `${r.place + 1}. sija ${r.of} writerista, pisteesi ${fmt(r.score)}.`];
      if (win && p.winBonus) lines.push('Jamin voitto: järjestäjä maksaa voittajan bonuksen.');
      ctx.done({ score: r.score, ok, verdict: r.verdict, lines, bonusMoney: ok && win ? p.winBonus?.money || 0 : 0, bonusRep: ok && win ? p.winBonus?.rep || 0 : 0, extra: r });
    };
    ctx.ui.hideHub?.();
    const ok = await app.jamUI.start({ ext: { onEnd }, wall: p.wall || 'buff', lineup: writers, n: writers.length, limit: p.limitMin || 10, theme: p.theme || '', seed: p.seed, slotPlace: p.slot });
    if (!ok || !app.jam) return ctx.cancel('Jam ei käynnistynyt');
    ctx.mountBelt();
  },
  abort(ctx) { ctx.run.aborting = true; if (ctx.app.jam) ctx.app.jamUI.quit(); },
});
