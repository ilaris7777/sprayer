// Shared by the 'paiva' and 'tyyli' career types: the matchup of a mission
// (rival, style, word, wall, seeds) and the handler that plays it through the
// daily module (js/compete/daily.js, startExternal) with the hardcore belt.
import { WRITER_BY_ID } from '../../rivals/writers.js';
import { BY_ID, styleWord } from '../../lessons/catalog.js';
import { WORDS, DAILY_WALLS, STYLE_POOL, dailyFor, dayKey } from '../../compete/daily.js';
import { SURFACE_BY_ID } from '../../surfaces/index.js';
import { getCareer } from '../state.js';
import { fmt, wallName, today, hashStr, rngOf, pickR, writerPoolFor, dialogClosed, stopBattleSilently, hideAgain } from './util.js';

// params (all optional): { rival, rivalShift, style, styles: [...], word: 'SANA' | 'tag', wall, walls: [...], seed, limitMin,
//   matchOfDay: true (the same matchup as everyone's Päivän battle today), mustWin, minScore, winBonus: { money, rep } }
// Without a fixed seed the matchup changes every day; the rival grows with the player's rank.
export function matchFor(m, kind, career = getCareer()) {
  const p = m.params || {};
  if (p.matchOfDay && kind === 'daily') {
    const d = dailyFor(dayKey());
    return { writer: d.writer, style: d.style, word: d.word, wall: d.wall, wallSeed: d.wallSeed, seed: d.seed, limitMin: p.limitMin || d.limitMin };
  }
  const R = rngOf(hashStr(`ura:${m.id}:${p.seed ?? today()}`));
  const writer = WRITER_BY_ID[p.rival] || pickR(R, writerPoolFor(career?.rank || 0, p.rivalShift || 0));
  const styles = p.styles?.filter((id) => BY_ID[id]) || [];
  const style = BY_ID[p.style] ? p.style : styles.length ? pickR(R, styles) : kind === 'style' ? pickR(R, STYLE_POOL.filter((id) => BY_ID[id])) : pickR(R, writer.styles.filter((id) => BY_ID[id]).length ? writer.styles.filter((id) => BY_ID[id]) : ['s-throw']);
  const word = p.word === 'tag' ? (styleWord(career?.tag || 'TAGI') || 'TAGI') : p.word || pickR(R, WORDS);
  const walls = (p.walls || []).filter((id) => SURFACE_BY_ID[id]);
  const wall = SURFACE_BY_ID[p.wall] ? p.wall : walls.length ? pickR(R, walls) : pickR(R, DAILY_WALLS.filter((id) => SURFACE_BY_ID[id]));
  const wallSeed = (R() * 2 ** 31) >>> 0, seed = (R() * 2 ** 31) >>> 0;
  return { writer, style, word, wall, wallSeed, seed, limitMin: p.limitMin || 10 };
}

const needsWin = (p) => p.mustWin !== false && !(p.minScore != null && p.mustWin == null);
export function goalOf(p) { return needsWin(p) ? 'Voita tuomaristo' : `Omat pisteet vähintään ${fmt(p.minScore ?? 0)}${p.winBonus ? ', voitosta bonus' : ''}`; }

export function matchHandler(kind, base) {
  return {
    usesBelt: true,
    hud: { timer: false },
    ...base,
    describe(m) {
      const p = m.params || {}, x = matchFor(m, kind);
      const out = [`Vastustaja: ${x.writer.name} (${x.writer.tag})`, `${kind === 'style' ? 'Tyyli' : 'Vastustajan tyyli'}: ${BY_ID[x.style]?.title || x.style}`, `Sana: ${x.word}`, `Seinä: ${wallName(x.wall)}, aikaa ${x.limitMin} min`, goalOf(p)];
      if (kind === 'style') out.push('Kirjainpohja on valmiina. Tuomarit katsovat ilmettä, värejä ja viimeistelyä.');
      return out;
    },
    canStart(m, career, app) {
      if (!app.daily?.startExternal || !app.battleUI) return 'Battle-tila puuttuu';
      if (app.battle || app.jam) return 'Lopeta käynnissä oleva battle tai jam ensin';
      return null;
    },
    async start(ctx) {
      const { app, p, m, run } = ctx;
      const x = matchFor(m, kind, ctx.career);
      const restore = hideAgain(run);
      run.cleanup = restore;
      const onEnd = async (r) => {
        if (run.ended || run.aborting) return;
        if (r.quit) { restore(); return ctx.done({ unfinished: true, ok: false, score: 0, lines: ['Luovutit battlen.'] }); }
        run.colors = [...app.stats.colors];
        await dialogClosed('#dlgBattleRes');
        restore();
        if (run.ended) return;
        const win = r.res === 'win' && !r.dq;
        const ok = !r.dq && (needsWin(p) ? win : r.me >= (p.minScore ?? 0));
        const vs = `${fmt(r.me)}–${fmt(r.them)}`;
        const lines = [r.dq ? 'Hylätty: maalasit vastustajan puolelle.' : win ? `Voitit ${x.writer.name}n ${vs}.` : r.res === 'draw' ? `Tasapeli ${vs}.` : `${x.writer.name} voitti ${vs}.`];
        if (ok && win && p.winBonus) lines.push('Voitit vastustajan: bonus maksettu.');
        ctx.done({ score: r.me, ok, verdict: r.verdict, lines, bonusMoney: ok && win ? p.winBonus?.money || 0 : 0, bonusRep: ok && win ? p.winBonus?.rep || 0 : 0, extra: r });
      };
      ctx.ui.hideHub?.();
      const started = await app.daily.startExternal(kind, x, { chip: base.chip, onEnd });
      if (!started || !app.battle) { restore(); return ctx.cancel('Battle ei käynnistynyt'); }
      // style battles: the template's colours go first on the belt when the backpack has them
      let prefer = [];
      if (kind === 'style') { try { prefer = BY_ID[x.style].build({ word: x.word }).cans.map((c) => c.colorId); } catch { prefer = []; } }
      ctx.mountBelt({ prefer });
    },
    abort(ctx) { ctx.run.aborting = true; stopBattleSilently(ctx.app); ctx.run.cleanup?.(); },
  };
}
