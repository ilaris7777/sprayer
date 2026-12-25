// The opponents of the career: how far a writer has come, which score they aim at and what Halla has noticed.
// Free play gives null everywhere, and the writers paint at their own level as before.
import { WRITERS, WRITER_BY_ID, writerAt, targetFor, skillAt } from './writers.js';
import { styleGap } from './plan.js';
import { WALL, RECIPES } from './recipes.js';

// jobs that come back all through the career follow the player, everything else its own chapter
const moves = (m) => !!(m.repeat || m.daily || m.rivalOf || m.turnOf || /^(uu|d)-/.test(m.id || ''));
export function careerMatch(app) {
  const run = app?.ura?.runner?.active; if (!run?.m || run.ended) return null;
  const career = run.ctx?.career || app.ura.career, m = run.m, own = m.chapter || 1;
  return { career, m, params: m.params || {}, ch: moves(m) ? Math.max(own, career?.d.chapter || 1) : own };
}
export const ROUND_EDGE = [0.3, 0.55, 0.8]; // a tournament gets harder by the round

// The target on this wall. A wall that drips takes points from a loose hand but not from a steady one, so a high aim is not pushed further up:
// when the guess is wrong, it is wrong in the player's favour.
export const wallAim = (aim, wall) => { const t = aim - (WALL[wall] || 0); return t > aim ? Math.max(aim, Math.min(t, 7.9)) : t; };
// The career's bracket. field: the job's seven, or seven writers up to params.maxRank (the old five ranks), weakest first.
export function cupField(match) {
  const p = match.params, ok = p.field?.length === 7 && p.field.every((id) => WRITER_BY_ID[id]); if (ok) return p.field;
  const pool = WRITERS.filter((w) => p.maxRank == null || w.rank <= p.maxRank), list = (pool.length >= 7 ? pool : WRITERS).map((w) => [skillAt(w, match.ch), w.id]).sort((a, b) => a[0] - b[0]);
  return list.slice(-7).map((x) => x[1]);
}
// one style for each round from a shuffled pool: one that the rivals the player can meet in that round paint near the round's bar
export function cupStyles(match, field, walls, pool) {
  const left = pool.slice();
  return ROUND_EDGE.map((edge, r) => {
    const ids = [field.slice(0, 1), field.slice(1, 3), field.slice(3)][r], foes = ids.map((id) => writerAt(WRITER_BY_ID[id], match.ch));
    // a style that everyone who can meet the player in this round has a tested plan for (recipes.js) goes first
    const plans = ids.map((id) => RECIPES[match.m?.id]?.[id] || []), ready = match.ch === (match.m?.chapter || 0) && left.find((s) => plans.every((l) => l.some((x) => x[0] === s)));
    if (ready) { left.splice(left.indexOf(ready), 1); return ready; }
    const gap = (id) => Math.max(...foes.map((w) => styleGap(w, id, wallAim(targetFor(w, match.ch, match.params, edge), walls[r]))));
    let best = left[0], bg = 9; for (const id of left) { const g = gap(id); if (g < bg - 1e-9) { bg = g; best = id; } if (g <= 0.35) break; }
    left.splice(left.indexOf(best), 1); return best;
  });
}
// a jam has one writer to beat for the win and others within reach: { id: edge }
export function jamEdges(match, writers) {
  return Object.fromEntries(writers.slice().sort((a, b) => skillAt(b, match?.ch) - skillAt(a, match?.ch)).map((w, i) => [w.id, [0.8, 0.55, 0.4, 0.3][i] ?? 0.3]));
}

// Halla remembers the player's weakest side (career.d.rivals.halla.weak, js/career/rivalmem.js), picks a style that needs it and says so.
export const COUNTER = {
  muoto: { styles: ['s-dub', 's-3d-persp'], saw: 'Sun kirjainten reunat horjuu.', does: 'Mä teen tänään ihan suoraa.' },
  flow: { styles: ['s-silver', 's-full'], saw: 'Sun kirjaimet kulkee vielä eri tahtiin.', does: 'Kato, miten mun kulkee.' },
  tekniikka: { styles: ['s-fade', 's-irtovarjo'], saw: 'Sulla on kiire, ja se näkyy jäljessä.', does: 'Mä otan tän ihan rauhassa.' },
  vari: { styles: ['s-fade', 's-full'], saw: 'Sun värit riitelee keskenään.', does: 'Mun värit on vanhoja kavereita.' },
  sommittelu: { styles: ['s-3d-persp', 's-full'], saw: 'Sulla jää tila aina väärään paikkaan.', does: 'Mä täytän omani.' },
  omap: { styles: ['s-irtovarjo', 's-silver'], saw: 'Siistiä jälkeä, mutta kenen?', does: 'Mun työn tunnistaa kylmästä.' },
  pinta: { styles: ['s-silver', 's-fade'], saw: 'Sä et kuuntele seinää.', does: 'Mä maalaan tänään sen mukaan.' },
};
export function grudge(match, id) {
  if (!match || id !== 'halla') return null;
  return COUNTER[match.career?.d.rivals?.halla?.weak] || null;
}

// a rival for this match: { w, target, want, line, recipe }. styles: the style is given by the job. edge: tournament rounds. wall: its id.
// A fixed job has tested plans (recipes.js), a rematch has them for every chapter and wall (uu-halla/4/underpass); elsewhere the target is corrected by what the wall does to a score.
export function rivalFor(match, w, { styles, edge, wall } = {}, random = Math.random) {
  if (!match || !w) return { w: styles ? { ...w, styles } : w };
  const g = styles ? null : grudge(match, w.id), at = writerAt(w, match.ch), aim = targetFor(at, match.ch, match.params, edge);
  const m = match.m || {}, key = m.rivalOf ? `${m.id}/${match.ch}/${wall}` : match.ch === (m.chapter || 0) ? m.id : null;
  let list = RECIPES[key]?.[w.id] || [];
  if (styles) list = list.filter((r) => styles.includes(r[0]));
  const liked = g ? list.filter((r) => g.styles.includes(r[0])) : []; if (liked.length) list = liked;
  return { w: styles ? { ...at, styles } : at, aim, target: wallAim(aim, wall), want: g?.styles, grudge: g, recipe: list.length ? list[Math.floor(random() * list.length) % list.length] : null };
}
// what Halla says: what she saw, and what she does about it when the plan really does it
export const grudgeLine = (g, styleId) => (g ? (g.styles.includes(styleId) ? `${g.saw} ${g.does}` : g.saw) : null);
