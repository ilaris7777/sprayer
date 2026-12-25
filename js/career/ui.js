import { NPCS, CHAPTERS, chapterByN, DISTRICT_BY_ID, SPOT_BY_ID } from './world.js';
import { MISSION_TYPES, chapterProgress, describeChecks } from './missions.js';
import { linesOf, fill } from './text.js';
import { SKILL_BY_ID, skillText } from './skills.js';
import { getCareer } from './state.js';
import { RANKS, fmtMoney, fmtMl, fmtTime, penaltyOf, payout, REPLAY } from './economy.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { SURFACE_BY_ID } from '../surfaces/index.js';

// Career UI kit: element helper, NPC portrait, mission HUD on the stage,
// brief, story scene and result dialogs. Shared by hub.js and the builders.
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export function dialog(cls) { const d = el('dialog', `dlg ura-dlg ${cls || ''}`); document.body.append(d); return d; }
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function portrait(npcId, size = 56) {
  const n = NPCS[npcId] || { name: 'Kertoja', color: '#a3a1a8' };
  const p = el('span', 'ura-face'); p.style.setProperty('--c', n.color); p.style.width = p.style.height = `${size}px`;
  p.append(el('b', '', npcId ? n.name.replace(/^(.).*$/, '$1') : '»'));
  p.title = n.name; return p;
}
export function lineEl([npc, text]) {
  const row = el('div', `ura-line${npc ? '' : ' nar'}`);
  if (npc) { row.append(portrait(npc, 40)); const t = el('div', 'ura-say'); t.append(el('b', '', NPCS[npc]?.name || npc), el('p', '', text)); row.append(t); }
  else row.append(el('p', 'ura-nar', text));
  return row;
}
import { replayOffer } from './economy.js'; // talous
export function rewardChips(m, career) {
  const box = el('div', 'ura-chips'), rw = m.reward || {}, replay = career && career.isDone(m.id) && !m.repeat && !m.daily;
  if (replay) { for (const [kind, t] of replayOffer(m, career.ms(m.id))) box.append(chip(kind, t)); if (m.finale) box.append(chip('finale', 'Luvun finaali')); return box; } // talous: a replay pays for getting better
  const k = replay ? REPLAY : 1;
  if (rw.money) box.append(chip('money', `${Math.round(rw.money * k)}–${Math.round(rw.money * 1.4 * k)} €`));
  if (rw.rep) box.append(chip('rep', `+${Math.round(rw.rep * k)} mainetta`));
  if (!replay) for (const it of rw.items || []) box.append(chip('item', it.can ? `${it.n || 1} × ${COLOR_BY_ID[it.can]?.name}` : it.cap ? `${it.n || 1} × ${it.cap}-cap` : it.label || it.tool || 'Palkinto'));
  if (m.finale) box.append(chip('finale', 'Luvun finaali'));
  if (replay) box.append(chip('replay', 'Uusinta: 35 % palkkiosta'));
  return box;
}
const chip = (kind, text) => el('span', `ura-chip ${kind}`, text);

// Extra parts of the brief and the result, added by other systems from their own files:
//   onBrief(fn)       fn({ m, career, status, left, right, dialog, buttons })
//   onResultView(fn)  fn({ out, m, career, left, right, dialog, buttons })
const BRIEF_HOOKS = [], RESULT_HOOKS = [];
export const onBrief = (fn) => { BRIEF_HOOKS.push(fn); };
export const onResultView = (fn) => { RESULT_HOOKS.push(fn); };
const runHooks = (list, x) => { for (const f of list) { try { f(x); } catch (e) { console.error('career view hook', e); } } };
export function fxChip(f) { // a small chip for a story effect
  const s = f.delta > 0 ? `+${f.delta}` : String(f.delta ?? '');
  if (f.kind === 'rel') return chip('rel', `${f.id === 'crew' ? 'Crew' : NPCS[f.id]?.name || f.id} ${s}`);
  if (f.kind === 'skill') return chip('skill', `Taito: ${skillText(f.id, f.delta)}`);
  if (f.kind === 'money') return chip('money', `${s} €`);
  if (f.kind === 'rep') return chip('rep', `${s} mainetta`);
  return f.text ? chip(f.kind, f.text) : null;
}

// ---------- HUD on the stage while a mission runs ----------
export function createHud(runnerRef) {
  const stage = document.querySelector('#stage') || document.body;
  const hud = el('div', 'ura-hud'); hud.hidden = true;
  const title = el('b', 'ura-hud-t'), sub = el('small', 'ura-hud-s'), time = el('span', 'ura-hud-time'), ml = el('span', 'ura-hud-ml');
  const sub2 = el('div', 'ura-hud-row');
  const done = el('button', 'btn accent small', 'Tuomaristolle'), quit = el('button', 'btn ghost small', 'Keskeytä');
  done.onclick = () => runnerRef().submit(); quit.onclick = () => runnerRef().abort();
  const tx = el('div', 'ura-hud-tx'); tx.append(title, sub);
  sub2.append(time, ml, done, quit);
  hud.append(el('span', 'ura-hud-ico', ''), tx, sub2);
  stage.append(hud);
  return {
    show(run) {
      const h = run.h; if (h.hud?.hidden) return;
      hud.querySelector('.ura-hud-ico').textContent = h.icon || '•';
      title.textContent = run.m.title; sub.textContent = h.label + (run.m.params?.minScore != null && run.m.type !== 'exam' ? ` · raja ${String(run.m.params.minScore).replace('.', ',')}` : '');
      done.hidden = !h.submit; done.textContent = h.hud?.submit || 'Valmis';
      time.hidden = !(run.m.constraints?.timeMin && h.hud?.timer !== false);
      hud.classList.toggle('lesson', run.m.type === 'exam'); // the lesson card owns the lower left corner
      hud.hidden = false; requestAnimationFrame(() => hud.classList.add('on'));
    },
    update(run) {
      if (hud.hidden) return;
      const lim = run.m.constraints?.timeMin;
      if (lim) { const left = Math.max(0, lim * 60 - run.elapsed); time.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; time.classList.toggle('hurry', left < 60); }
      ml.textContent = run.belt ? `${fmtMl(run.ml || 0)} käytetty` : '';
    },
    hide() { hud.classList.remove('on'); hud.hidden = true; },
    el: hud,
  };
}

// ---------- story scene: lines appear one by one, click to continue ----------
export function playScene(raw, m) {
  const lines = linesOf(raw, getCareer()); // conditional lines and tokens
  return new Promise((resolve) => {
    if (!lines.length) return resolve();
    const d = dialog('ura-scene');
    const head = el('div', 'ura-scene-h');
    head.append(el('small', '', m ? `${chapterByN(m.chapter)?.title ? `Luku ${m.chapter}: ${chapterByN(m.chapter).title}` : ''}` : ''), el('h2', '', m?.title || ''));
    const list = el('div', 'ura-scene-l'), next = el('button', 'btn accent', 'Jatka');
    d.append(head, list, next);
    let i = 0;
    const step = () => {
      if (i >= lines.length) { d.close(); return; }
      const row = lineEl(lines[i++]); row.classList.add('in'); list.append(row); list.scrollTop = 1e6;
      next.textContent = i >= lines.length ? 'Selvä' : 'Jatka';
    };
    next.onclick = step;
    d.addEventListener('close', () => { d.remove(); resolve(); }, { once: true });
    d.showModal(); step(); next.focus();
  });
}

// ---------- mission brief ----------
export function openBrief(m, career, status, { onStart, beltPreview }) {
  const d = dialog('wide ura-brief'), h = MISSION_TYPES[m.type];
  const spot = SPOT_BY_ID[m.spot], dist = DISTRICT_BY_ID[m.district];
  const top = el('div', 'ura-brief-top');
  const who = el('div', 'ura-brief-who'); who.append(portrait(m.giver || m.client, 64));
  const tt = el('div'); tt.append(el('small', 'ura-kicker', `${h?.label || m.type} · ${dist?.name || ''}${spot ? ` · ${spot.name}` : ''}`), el('h2', '', m.title), el('p', 'ura-brief-p', m.brief || ''));
  who.append(tt); top.append(who);
  if (spot?.wall && SURFACE_BY_ID[spot.wall] && m.params?.wall) top.append(el('span', 'ura-wall', `Pinta: ${SURFACE_BY_ID[m.params.wall]?.name || ''}`));
  d.append(top);
  const cols = el('div', 'ura-brief-cols');
  const left = el('div', 'ura-brief-l');
  const intro = linesOf(m.intro, career);
  if (intro.length) { const ls = el('div', 'ura-brief-lines'); intro.forEach((l) => ls.append(lineEl(l))); left.append(ls); }
  const client = m.params?.client;
  if (client) { const cb = el('div', 'ura-client'); cb.append(el('b', '', `Brief: ${client.name}`)); const ul = el('ul'); client.wants.forEach((w) => ul.append(el('li', '', w))); cb.append(ul); left.append(cb); }
  const right = el('div', 'ura-brief-r');
  right.append(el('h4', '', 'Tavoite'));
  const ul = el('ul', 'ura-goals'); [...(h?.describe?.(m) || []), ...describeChecks(m)].forEach((t) => ul.append(el('li', '', fill(t, career)))); right.append(ul);
  if (m.skills) { const sk = el('div', 'ura-chips ura-skills'); for (const [id, n] of Object.entries(m.skills)) if (SKILL_BY_ID[id]) sk.append(chip(career.skill(id) >= n ? 'skill ok' : 'skill', skillText(id, n))); right.append(el('h4', '', 'Näistä taidoista on apua'), sk); }
  right.append(el('h4', '', 'Palkkio'), rewardChips(m, career));
  const pen = penaltyOf(m), costs = el('ul', 'ura-costs');
  if (m.fee) costs.append(el('li', '', `Maksu ${fmtMoney(m.fee)}`));
  if (m.type !== 'tarina' && (pen.money || pen.rep)) costs.append(el('li', '', `Kesken jäävästä sakko ${pen.money} € ja ${pen.rep} mainetta`));
  if (m.estimateCans) costs.append(el('li', '', `Arvioitu kulutus ${m.estimateCans[0]}–${m.estimateCans[1]} purkkia`));
  for (const [t, n] of Object.entries(m.consumes || {})) costs.append(el('li', '', `Kuluu: ${t} × ${n}`));
  if (costs.children.length) right.append(el('h4', '', 'Kustannukset'), costs);
  if (h?.usesBelt && beltPreview) right.append(el('h4', '', 'Reppu mukaan'), beltPreview);
  cols.append(left, right); d.append(cols);
  const row = el('div', 'row end ura-brief-btns');
  const back = el('button', 'btn ghost', 'Takaisin'); back.onclick = () => d.close();
  const go = el('button', 'btn accent', ['tarina', 'valinta', 'kutsu', 'sopimus'].includes(m.type) ? 'Aloita' : status.st === 'done' ? 'Maalaa uudelleen' : 'Aloita keikka');
  if (status.st === 'done' && (m.noReplay || h?.noReplay)) { go.disabled = true; go.textContent = 'Valinta on tehty'; }
  if (status.st === 'needs') { go.disabled = true; go.textContent = `Tarvitset: ${status.tools.join(', ')}`; }
  if (status.st === 'locked' || status.st === 'cooldown') { go.disabled = true; go.textContent = status.why; }
  go.onclick = () => { d.close(); onStart(); };
  row.append(back, go); d.append(row);
  runHooks(BRIEF_HOOKS, { m, career, status, left, right, dialog: d, buttons: row });
  d.addEventListener('close', () => d.remove(), { once: true });
  d.showModal(); go.focus({ preventScroll: true }); d.scrollTop = 0; // a tall brief opens at its top, not scrolled to the start button
  return d;
}

// ---------- result ----------
export function showResult(out, career, { onClose }) {
  const m = out.m, d = dialog('wide ura-result');
  const kind = out.ok ? 'ok' : out.res.unfinished ? 'kesken' : 'fail';
  const stamp = el('div', `ura-stamp ${kind}`, out.ok ? (m.type === 'battle' ? 'VOITTO' : m.type === 'valinta' ? 'PÄÄTETTY' : 'HYVÄKSYTTY') : out.res.unfinished ? 'KESKEN' : m.type === 'battle' ? 'TAPPIO' : 'HYLÄTTY');
  const head = el('div', 'ura-res-h');
  const sc = el('div', 'ura-res-score'); const big = el('b', '', out.res.score != null && !out.res.unfinished && !out.res.flat ? '0,0' : '');
  sc.append(big, el('small', '', m.title));
  head.append(sc, stamp); d.append(head);
  const body = el('div', 'ura-res-b');
  const left = el('div');
  for (const t of out.res.lines || []) left.append(el('p', 'ura-res-line', t));
  for (const f of out.fails) left.append(el('p', 'ura-res-fail', f));
  const story = out.res.story?.length ? out.res.story : linesOf(out.ok ? m.win : m.lose, career);
  if (story.length) { const ls = el('div', 'ura-brief-lines'); story.forEach((l) => ls.append(lineEl(l))); left.append(ls); }
  const right = el('div', 'ura-res-r');
  const money = el('div', `ura-stat ${out.money < 0 ? 'neg' : ''}`); money.append(el('small', '', 'Raha'), el('b', '', '0 €'));
  const rep = el('div', `ura-stat ${out.rep < 0 ? 'neg' : ''}`); rep.append(el('small', '', 'Maine'), el('b', '', '0'));
  right.append(money, rep);
  const use = el('div', 'ura-use');
  if (out.use.ml) use.append(el('span', '', `Maalia käytetty ${fmtMl(out.use.ml)}`));
  if (out.use.emptied) use.append(el('span', '', `Tyhjiä purkkeja ${out.use.emptied}`));
  if (out.use.worn?.length) use.append(el('span', '', `Capeja kului ${out.use.worn.length}`));
  if (out.use.potMl) use.append(el('span', '', `Emulsiota ${fmtMl(out.use.potMl)}`));
  if (out.time >= 1) use.append(el('span', '', `Aika ${fmtTime(out.time)}`));
  right.append(use);
  for (const b of out.bonus || []) right.append(el('p', 'ura-bonus', `${b.label}${b.money ? ` ${b.money > 0 ? '+' : ''}${b.money} €` : ''}${b.rep ? ` ${b.rep > 0 ? '+' : ''}${b.rep} mainetta` : ''}`));
  const fxs = (out.fx || []).map(fxChip).filter(Boolean);
  if (fxs.length) { const box = el('div', 'ura-chips'); box.append(...fxs); right.append(box); }
  if (out.items.length) { const it = el('div', 'ura-chips'); out.items.forEach((t) => it.append(chip('item', t))); right.append(el('h4', '', 'Sait'), it); }
  for (const u of out.unlocked) right.append(el('p', 'ura-unlock', u.kind === 'district' ? `Uusi kaupunginosa: ${DISTRICT_BY_ID[u.id]?.name || u.id}` : `Uusi paikka: ${SPOT_BY_ID[u.id]?.name || u.id}`));
  if (out.rankTo > out.rankFrom) right.append(el('div', 'ura-rankup', `Uusi arvo: ${RANKS[out.rankTo].name}`));
  if (out.chapterTo) right.append(el('div', 'ura-rankup ch', `Luku ${out.chapterTo}: ${chapterByN(out.chapterTo)?.title || ''}`));
  body.append(left, right); d.append(body);
  const row = el('div', 'row end'); const ok = el('button', 'btn accent', 'Takaisin kaupunkiin'); ok.onclick = () => d.close(); row.append(ok); d.append(row);
  runHooks(RESULT_HOOKS, { out, m, career, left, right, dialog: d, buttons: row });
  d.addEventListener('close', () => { d.remove(); onClose?.(out); }, { once: true });
  d.showModal(); ok.focus();
  // count up
  const target = out.res.score ?? 0, t0 = performance.now(), dur = 900;
  const anim = (now) => {
    const u = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - (1 - u) ** 3; // the first frame can start before t0
    if (big.textContent) big.textContent = (target * e).toFixed(1).replace('.', ',');
    money.lastChild.textContent = `${out.money >= 0 ? '+' : ''}${Math.round(out.money * e)} €`;
    rep.lastChild.textContent = `${out.rep >= 0 ? '+' : ''}${Math.round(out.rep * e)}`;
    if (u < 1 && d.open) requestAnimationFrame(anim); else stamp.classList.add('on');
  };
  requestAnimationFrame(anim);
  return d;
}

export { CHAPTERS, chapterProgress, payout };
