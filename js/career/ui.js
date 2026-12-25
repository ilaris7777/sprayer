import { NPCS, CHAPTERS, chapterByN, DISTRICT_BY_ID, SPOT_BY_ID, CHAIN_BY_ID, ROUTE_BY_ID } from './world.js';
import { MISSION_TYPES, chapterProgress, describeChecks, missionStatus } from './missions.js';
import { linesOf, fill, resolve } from './text.js';
import { SKILL_BY_ID, skillText } from './skills.js';
import { getCareer } from './state.js';
import { RANKS, fmtMoney, fmtMl, fmtTime, penaltyOf, payout, REPLAY } from './economy.js';
import { COLOR_BY_ID } from '../data/palette.js';
import { SURFACE_BY_ID } from '../surfaces/index.js';
import { onCareer } from './state.js';
import { ROMAN, STEPS, KING_STEPS, TOOL_BY_ID } from './economy.js';
import { TALK, laneKey, laneInfo, barOf, scoreOf, starsOf, goalText, whyNow, nextStory, openTrial, missionOf } from './lanes.js';
import { chainState } from './story.js';
import { BY_ID as LESSON_BY_ID, styleWord } from '../lessons/catalog.js';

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
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// a number that counts up from zero, once: it starts from its own first frame and always ends on the exact value
export function countTo(node, to, fmt = (v) => String(Math.round(v)), { dur = 900, delay = 0 } = {}) {
  node.textContent = fmt(0);
  if (!to || reducedMotion()) { node.textContent = fmt(to); return; }
  let t0 = null;
  const step = (now) => {
    t0 ??= now + delay; const u = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - (1 - u) ** 3;
    node.textContent = fmt(u < 1 ? to * e : to);
    if (u < 1 && node.isConnected) requestAnimationFrame(step); else node.textContent = fmt(to);
  };
  requestAnimationFrame(step);
}
export const starRow = (n, max = 3) => { const s = el('span', 'stars'); for (let k = 0; k < max; k++) { const i = el('i', k < n ? 'on' : '', '★'); i.style.setProperty('--k', k); s.append(i); } s.title = `${n}/${max} tähteä`; return s; };
// 0 to 100 as a line with the pass mark on it
export function scoreLine(score, bar, { best = null } = {}) {
  const b = el('div', 'ura-line100'), f = el('i', 'ura-line100-f'); f.style.width = `${score ?? best ?? 0}%`; if (bar != null && (score ?? best ?? 0) >= bar) f.classList.add('ok'); b.append(f);
  if (bar != null) { const t = el('span', 'ura-line100-b', `raja ${bar}`); t.style.left = `${bar}%`; b.append(t); }
  if (best != null) { const t = el('span', 'ura-line100-p', `paras ${best}`); t.style.left = `${best}%`; if (bar != null && Math.abs(best - bar) < 16) t.classList.add('low'); b.append(t); }
  return b;
}
// result lines speak of a jury mean such as 7,3; every career screen shows the same thing as 73
export const say100 = (t) => String(t).replace(/(\d{1,2}(?:,\d)?)(, tarvittiin )(\d{1,2}(?:,\d)?)(?=[.\s]|$)/g, (a, x, w, y) => `${h100(x)}${w}${h100(y)}`)
  .replace(/(^|[\s(–])(\d{1,2},\d)(?!\d| ?(?:€|%|cm|mm|m\b|ml|l\b|min|s\b|x\b|×|h\b))/g, (a, pre, x) => (parseFloat(x.replace(',', '.')) <= 11.5 ? `${pre}${h100(x)}` : a));
const h100 = (x) => String(Math.min(100, Math.round(parseFloat(String(x).replace(',', '.')) * 10)));
let app = null; // set by the hub; the lesson pictures come from the lessons
export const setApp = (a) => { app = a; };

// Extra parts of the brief and the result, added by other systems from their own files:
//   onBrief(fn)       fn({ m, career, status, left, right, body, dialog, buttons })
//   onResultView(fn)  fn({ out, m, career, left, right, body, dialog, buttons })
// left and right are the two columns, body holds them and scrolls: a wide part of your own goes to the end of body. Keep one .btn.accent in buttons.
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
  if (f.kind === 'route') return chip('route', `Reitti: ${ROUTE_BY_ID[f.id]?.name || f.id}`);
  if (f.kind === 'coll' && !f.text) return chip('coll', 'Jotain uutta kokoelmiin');
  return f.text ? chip(f.kind, f.text) : null;
}
// what a mission brought besides its rewards: notes, rank steps and finds arrive as career events
const got = { notes: [], steps: [], trials: [] };
onCareer((career) => {
  career.on('mission', ({ st }) => { if (st === 'running') { got.notes = []; got.steps = []; got.trials = []; } });
  career.on('note', ({ note }) => got.notes.push(note)); career.on('step', (x) => got.steps.push(x)); career.on('trial', (x) => got.trials.push(x));
});

// ---------- HUD on the stage while a mission runs ----------
// A slim strip that stays out of the way: on top of the lesson card in exams, under the bar of a battle or a jam,
// otherwise on the lower left edge, below the wall. It measures the others and never covers them.
const IN_LESSON = new Set(['exam', 'mentori', 'apurina', 'harjoitus']);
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
  let type = null, seat = '';
  const put = (o) => { for (const k of ['left', 'top', 'right', 'width']) hud.style[k] = o[k] != null ? `${Math.round(o[k])}px` : ''; };
  const visible = (e) => !!e && !e.hidden && e.offsetParent !== null && e.offsetWidth > 0;
  function dock() {
    const card = stage.querySelector('#lessonCard'), bar = [...stage.querySelectorAll('#battleBar, .jambar')].find(visible);
    const next = visible(card) && window.__app?.lesson ? 'lesson' : IN_LESSON.has(type) ? 'wait' : bar ? 'bar' : 'low';
    if (next !== seat) { seat = next; hud.dataset.seat = next; hud.classList.toggle('lesson', next === 'lesson'); stage.classList.toggle('ura-lessonhud', next === 'lesson'); put({}); }
    if (next === 'lesson') { const h = hud.offsetHeight + 6; stage.style.setProperty('--ura-strip', `${h}px`); put({ left: card.offsetLeft, top: card.offsetTop - h, width: card.offsetWidth }); }
    else if (next === 'bar') put({ right: stage.clientWidth - bar.offsetLeft - bar.offsetWidth, top: bar.offsetTop + bar.offsetHeight + 5 });
  }
  return {
    show(run) {
      const h = run.h; if (h.hud?.hidden) return;
      type = run.m.type; seat = '';
      const bar = barOf(run.m);
      hud.querySelector('.ura-hud-ico').textContent = h.icon || '•';
      hud.style.setProperty('--lane', laneInfo(laneKey(run.m), getCareer()).color);
      title.textContent = title.title = run.m.title; sub.textContent = h.label + (bar != null ? ` · raja ${bar}` : '');
      done.hidden = !h.submit; done.textContent = h.hud?.submit || 'Valmis';
      time.hidden = !(run.m.constraints?.timeMin && h.hud?.timer !== false); ml.textContent = ''; ml.hidden = !h.usesBelt;
      hud.hidden = false; dock(); requestAnimationFrame(() => { if (!hud.hidden) { dock(); hud.classList.add('on'); } });
    },
    update(run) {
      if (hud.hidden) return;
      const lim = run.m.constraints?.timeMin;
      if (lim) { const left = Math.max(0, lim * 60 - run.elapsed); time.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; time.classList.toggle('hurry', left < 60); }
      ml.textContent = run.belt ? `${fmtMl(run.ml || 0)} käytetty` : '';
      dock();
    },
    hide() { hud.classList.remove('on', 'lesson'); hud.hidden = true; seat = ''; stage.classList.remove('ura-lessonhud'); },
    el: hud,
  };
}

// ---------- story scene: lines appear one by one, Enter or a click continues ----------
export function playScene(raw, m) {
  const lines = linesOf(raw, getCareer()); // conditional lines and tokens
  return new Promise((resolve) => {
    if (!lines.length) return resolve();
    const d = dialog('ura-scene');
    const ch = m && chapterByN(m.chapter), name = (m?.title || '').replace(/^Luku \d+: /, ''); // the chapter is said once, not twice
    const head = el('div', 'ura-scene-h');
    head.append(el('small', 'ura-kicker', ch ? `Luku ${ch.n}${ch.title && ch.title !== name ? ` · ${ch.title}` : ''}` : ''), el('h2', '', name));
    const list = el('div', 'ura-scene-l'), foot = el('div', 'ura-scene-f'), dots = el('span', 'ura-dots'), next = el('button', 'btn accent', 'Jatka');
    lines.forEach(() => dots.append(el('i')));
    foot.append(dots);
    if (lines.length > 3) { const skip = el('button', 'ura-skip', 'Ohita kohtaus'); skip.type = 'button'; skip.onclick = () => d.close(); foot.append(skip); }
    foot.append(next); d.append(head, list, foot);
    let i = 0;
    const step = () => {
      if (i >= lines.length) { d.close(); return; }
      list.lastElementChild?.classList.add('past');
      const row = lineEl(lines[i++]); row.classList.add('in'); list.append(row); list.scrollTop = 1e6;
      [...dots.children].forEach((x, k) => x.classList.toggle('on', k < i));
      next.textContent = i >= lines.length ? 'Selvä' : 'Jatka';
    };
    next.onclick = step;
    d.addEventListener('keydown', (e) => { if ((e.key === 'ArrowRight' || e.key === 'ArrowDown' || (e.key === ' ' && e.target !== next && !e.target.closest('.ura-skip'))) && !e.repeat) { e.preventDefault(); step(); } });
    d.addEventListener('close', () => { d.remove(); resolve(); }, { once: true });
    d.showModal(); step(); next.focus();
  });
}

// ---------- the lesson of an exam or a mentor job: the finished model and its steps ----------
const pics = new Map(); // lesson id + tag -> data url, for this session
async function lessonPic(les) {
  if (app?.learn?.thumb) return app.learn.thumb(les);
  const key = `${les.id}:${les.track === 'style' ? styleWord(app?.settings.writer || '') : ''}`;
  if (pics.has(key)) return pics.get(key);
  if (!app?.learn?._plan) return null;
  try { const t = JSON.parse(localStorage.getItem(`sprayer6500:lthumb:3:${key}`) || 'null'), url = t?.data ?? t; if (typeof url === 'string' && url.startsWith('data:image')) { pics.set(key, url); return url; } } catch { /* the cache is only a shortcut */ }
  await wait(420); // the dialog opens first
  const p = app.learn._plan(les), had = p.images, imgs = await app.learn._renderModel(p, 1.5); if (!had) p.images = null; // the lesson itself renders a sharper one
  const c = imgs[imgs.length - 1], t = document.createElement('canvas'); t.width = 520; t.height = Math.round(520 * c.height / c.width); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  const url = t.toDataURL('image/jpeg', 0.8); pics.set(key, url); return url;
}
export function lessonIds(m) { const p = m.params || {}; return [p.lesson2 && LESSON_BY_ID[p.lesson2] ? p.lesson2 : p.lesson, ...(p.lessons || [])].filter((id, i, a) => LESSON_BY_ID[id] && a.indexOf(id) === i); }
function lessonPart(m, d) {
  const ids = lessonIds(m); if (!ids.length) return null;
  const les = LESSON_BY_ID[ids[0]]; let B = null;
  try { B = les.build({ word: les.track === 'style' ? styleWord(app?.settings.writer || '') : '' }); } catch (e) { console.warn('lesson', les.id, e); }
  const box = el('section', 'ura-lesson'), fig = el('figure', 'ura-lesson-p wait'), img = el('img'); img.alt = `Malli: ${les.title}`;
  fig.append(img, el('figcaption', '', 'Malli: tähän pyritään'));
  lessonPic(les).then((u) => { if (!d.isConnected) return; if (!u) { fig.remove(); box.classList.add('nopic'); return; } img.onload = () => fig.classList.remove('wait'); img.src = u; }).catch((e) => { console.warn('lesson picture', les.id, e); fig.remove(); box.classList.add('nopic'); });
  const tx = el('div', 'ura-lesson-t'), ph = B?.phases || [];
  tx.append(el('h4', '', ids.length > 1 ? `Harjoitukset: ${ids.map((id) => LESSON_BY_ID[id].title).join(', ')}` : `Näin se tehdään: ${les.title}`));
  const ol = el('ol', 'ura-lesson-s');
  if (ph.length > 1) ph.forEach((q) => { const li = el('li'); li.append(el('b', '', q.title), el('span', '', q.goal || '')); ol.append(li); });
  else for (const s of (ph[0]?.steps?.length ? ph[0].steps : [ph[0]?.goal || les.goal || '']).filter(Boolean)) ol.append(el('li', '', s));
  tx.append(ol); box.append(fig, tx);
  return box;
}

// ---------- mission brief ----------
// onStart() starts the mission. block = why it cannot start now, onShop(tab, colorId) goes shopping and comes back to the brief.
export function openBrief(m, career, status, { onStart, beltPreview, block = null, onShop = null }) {
  const d = dialog('wide ura-brief ura-frame'), h = MISSION_TYPES[m.type], lane = laneInfo(laneKey(m), career);
  d.style.setProperty('--lane', lane.color); d.dataset.type = m.type; d.dataset.lane = lane.id;
  const spot = SPOT_BY_ID[m.spot], dist = DISTRICT_BY_ID[m.district], talk = TALK.has(m.type);
  const top = el('div', 'ura-brief-top');
  const who = el('div', 'ura-brief-who'); who.append(portrait(m.giver || m.client, 64));
  const tt = el('div'); tt.append(el('small', 'ura-kicker', `${h?.label || m.type} · ${dist?.name || ''}${spot ? ` · ${spot.name}` : ''}`), el('h2', '', m.title), el('p', 'ura-brief-p', m.brief || ''));
  who.append(tt); top.append(who);
  const marks = el('div', 'ura-marks'), chain = CHAIN_BY_ID[m.chain];
  if (m.finale) marks.append(el('span', 'ura-mark gold', 'Luvun finaali'));
  if (m.trial) marks.append(el('span', 'ura-mark gold', `Arvokoe: ${RANKS[m.trial]?.name || ''}`));
  if (chain) { const c = chainState(career, chain); marks.append(el('span', 'ura-mark lane', `${chain.name} ${Math.min(c.total, chain.missions.indexOf(m.id) + 1)}/${c.total}`)); }
  else if (lane.id === 'reitti') marks.append(el('span', 'ura-mark lane', lane.name));
  if (spot?.wall && m.params?.wall && SURFACE_BY_ID[m.params.wall]) marks.append(el('span', 'ura-wall', `Pinta: ${SURFACE_BY_ID[m.params.wall].name}`));
  if (marks.children.length) top.append(marks);
  const body = el('div', 'ura-frame-b'), cols = el('div', 'ura-brief-cols');
  // left: the conversation
  const left = el('div', 'ura-brief-l');
  const intro = linesOf(m.intro, career);
  if (intro.length) { const ls = el('div', 'ura-brief-lines'); intro.forEach((l) => ls.append(lineEl(l))); left.append(ls); }
  const client = m.params?.client;
  if (client) { const cb = el('div', 'ura-client'); cb.append(el('b', '', `Tilaus: ${client.name}`)); const ul = el('ul'); client.wants.forEach((w) => ul.append(el('li', '', w))); cb.append(ul); left.append(cb); }
  if (!intro.length && !client) { const n = NPCS[m.giver]; const b = el('div', 'ura-place'); if (n?.bio) b.append(el('b', '', `${n.name}, ${n.role.charAt(0).toLowerCase()}${n.role.slice(1)}`), el('p', '', n.bio)); if (spot?.blurb) b.append(el('b', '', spot.name), el('p', '', spot.blurb)); if (b.children.length) left.append(b); }
  // right: the goals, the pay and the price
  const right = el('div', 'ura-brief-r');
  right.append(el('h4', '', 'Tavoite'));
  const ul = el('ul', 'ura-goals'); [...(h?.describe?.(m) || []), ...describeChecks(m)].forEach((t) => ul.append(el('li', '', goalText(fill(t, career), m)))); right.append(ul);
  const bar = barOf(m), ms = career.ms(m.id), best = ms.best ? scoreOf({ score: ms.best }) : null;
  if (bar != null || (best && !talk)) right.append(scoreLine(null, bar, { best }));
  if (m.skills) { const sk = el('div', 'ura-chips ura-skills'); for (const [id, n] of Object.entries(m.skills)) if (SKILL_BY_ID[id]) sk.append(chip(career.skill(id) >= n ? 'skill ok' : 'skill', skillText(id, n))); right.append(el('h4', '', 'Näistä taidoista on apua'), sk); }
  const pay = rewardChips(m, career); if (pay.children.length) right.append(el('h4', '', 'Palkkio'), pay);
  const pen = penaltyOf(m), costs = el('ul', 'ura-costs');
  if (m.fee) costs.append(el('li', career.canAfford(m.fee) ? '' : 'no', `Maksu ${fmtMoney(m.fee)}${career.canAfford(m.fee) ? '' : `, lompakossa ${fmtMoney(career.money)}`}`));
  if (!talk && !['mentori', 'apurina', 'harjoitus'].includes(m.type) && (pen.money || pen.rep)) costs.append(el('li', '', `Jos lähdet kesken: ${[pen.money ? `sakko ${pen.money} €` : '', pen.rep ? `${pen.rep} mainetta pois` : ''].filter(Boolean).join(' ja ')}`));
  if (m.estimateCans) costs.append(el('li', '', `Arvioitu kulutus ${m.estimateCans[0]}–${m.estimateCans[1]} purkkia`));
  for (const [t, n] of Object.entries(m.consumes || {})) costs.append(el('li', '', `Kuluu: ${(TOOL_BY_ID[t]?.name || t).replace(/ \(.*\)$/, '').toLowerCase()} × ${n}`));
  if (costs.children.length) right.append(el('h4', '', 'Mitä se maksaa'), costs);
  cols.append(left, right); body.append(cols);
  const lesson = lessonPart(m, d); if (lesson) body.append(lesson);
  if (h?.usesBelt && beltPreview) { const b = el('section', 'ura-brief-belt'); b.append(el('h4', '', 'Reppu mukaan'), beltPreview); body.append(b); }
  const row = el('div', 'row end ura-brief-btns');
  const note = el('span', 'ura-brief-note', status.st === 'done' ? 'Tehty. Voit maalata tämän uudelleen.' : m.optional || m.repeat || m.daily ? '' : whyNow(m, career));
  const back = el('button', 'btn ghost', 'Takaisin'); back.onclick = () => d.close();
  const go = el('button', 'btn accent', talk ? 'Aloita' : status.st === 'done' && !m.repeat && !m.daily ? 'Maalaa uudelleen' : 'Aloita keikka');
  const stop = (t) => { go.disabled = true; go.textContent = t; };
  const shop = (tab, t) => { if (!onShop) return; const b = el('button', 'btn ura-go', t); b.onclick = () => { d.close(); onShop(tab); }; row.insertBefore(b, go); };
  row.append(note, back, go);
  if (status.st === 'done' && (m.noReplay || h?.noReplay)) { stop('Valinta on tehty'); note.textContent = ''; }
  else if (status.st === 'needs') { stop(`Tarvitset: ${status.tools.map((t) => TOOL_BY_ID[t]?.name || t).join(', ')}`); shop('valineet', 'Kauppaan'); }
  else if (status.st === 'locked' || status.st === 'cooldown') stop(status.why);
  else if (block) { stop(block.why || block); if (block.shop) shop(block.shop, 'Kauppaan'); }
  go.onclick = () => { if (go.disabled) return; go.disabled = true; d.close(); onStart(); }; // a double click starts the job once
  d.append(top, body, row);
  runHooks(BRIEF_HOOKS, { m, career, status, left, right, body, dialog: d, buttons: row });
  d.addEventListener('close', () => d.remove(), { once: true });
  d.showModal(); (go.disabled ? row.querySelector('.ura-go') || back : go).focus({ preventScroll: true }); body.scrollTop = 0; d.scrollTop = 0;
  const more = () => d.classList.toggle('more', body.scrollHeight - body.clientHeight - body.scrollTop > 6); body.addEventListener('scroll', more, { passive: true }); more(); setTimeout(more, 60);
  return d;
}

// ---------- result ----------
// why it did not pass, in words: the rule that broke, how far the bar was, and what cost the most
export function missReason(out) {
  const s = scoreOf(out.res), bar = barOf(out.m), lines = [];
  if (out.ok || out.res.unfinished) return lines;
  if (bar != null && s != null) {
    const far = bar - s;
    if (far <= 0) lines.push(out.fails.length ? 'Pisteet olisivat riittäneet, mutta sovittu ehto jäi täyttämättä.' : 'Pisteet riittivät, mutta voitto meni toiselle.');
    else if (far <= 3) lines.push(`Rajasta jäi ${far === 1 ? 'yksi piste' : `${far} pistettä`}. Yksi varma veto lisää, ja se on siinä.`);
    else if (far <= 12) lines.push(`Rajasta jäi ${far} pistettä. Suunta on oikea.`);
    else lines.push(`Rajasta jäi ${far} pistettä. Harjoittele hetki ja tule takaisin.`);
  }
  const cs = out.res.verdict?.criteria?.filter((c) => Number.isFinite(c.score)) || [];
  if (cs.length && (s == null || s < 85)) { const w = cs.reduce((a, c) => (c.score < a.score ? c : a)); lines.push(`Eniten pisteitä vei ${w.name.toLowerCase()} (${Math.round(w.score * 10)}).`); }
  return lines;
}
const STAMP = { battle: 'VOITTO', valinta: 'PÄÄTETTY', kutsu: 'MUKANA', sopimus: 'SOVITTU', tarina: 'KUULTU', keikka: 'TEHTY' };
function openedCard(id, career, go) { // a newly opened mission on the result: opens its brief
  const m = missionOf(id); if (!m) return null; const r = resolve(m, career), l = laneInfo(laneKey(m), career);
  const b = el('button', 'ura-opened'); b.type = 'button'; b.style.setProperty('--lane', l.color); b.dataset.id = id;
  b.append(el('i', 'ura-dot'), el('b', '', r.title), el('small', '', `${l.name} · ${DISTRICT_BY_ID[m.district]?.name || ''}`)); b.onclick = () => go(id); return b;
}
// onClose(out, { next }): next = the mission whose brief should open in the city, or null
export function showResult(out, career, { onClose }) {
  const m = out.m, talk = TALK.has(m.type), d = dialog(`wide ura-result ura-frame${talk ? ' talk' : ''}${out.ending ? ' ending' : ''}`);
  const kind = out.ok ? 'ok' : out.res.unfinished ? 'kesken' : 'fail', route = (out.fx || []).find((f) => f.kind === 'route');
  if (route) d.style.setProperty('--lane', ROUTE_BY_ID[route.id]?.color || '#ff2d95'); d.classList.toggle('route', !!route);
  const refused = m.type === 'sopimus' && out.ok && !out.res.extra?.sponsor;
  const stamp = el('div', `ura-stamp ${kind}`, out.ending ? 'VALMIS' : out.ok ? (refused ? 'PÄÄTETTY' : route ? 'REITTI' : STAMP[m.type] || 'HYVÄKSYTTY') : out.res.unfinished ? 'KESKEN' : m.type === 'battle' ? 'TAPPIO' : 'HYLÄTTY');
  const s = scoreOf(out.res), bar = barOf(m), head = el('div', 'ura-res-h');
  const sc = el('div', 'ura-res-score');
  const big = el('b', '', '');
  if (s != null) { const n = el('div', 'ura-res-n'); n.append(big, el('i', '', '/100'), starRow(starsOf(s))); sc.append(n); }
  sc.append(el('small', '', m.title));
  if (s != null) sc.append(scoreLine(0, bar));
  head.append(sc, stamp);
  const body = el('div', 'ura-frame-b'), grid = el('div', 'ura-res-b');
  const left = el('div', 'ura-res-l');
  for (const t of out.res.lines || []) left.append(el('p', 'ura-res-line', s != null ? say100(t) : t));
  for (const f of out.fails) left.append(el('p', 'ura-res-fail', say100(f)));
  for (const t of missReason(out)) left.append(el('p', 'ura-res-why', t));
  const story = out.res.story?.length ? out.res.story : linesOf(out.ok ? m.win : m.lose, career);
  if (story.length) { const ls = el('div', 'ura-brief-lines'); story.forEach((l) => ls.append(lineEl(l))); left.append(ls); }
  const right = el('div', 'ura-res-r');
  const money = el('div', `ura-stat ${out.money < 0 ? 'neg' : out.money ? '' : 'nil'}`); money.append(el('small', '', 'Raha'), el('b', '', '0 €'));
  const rep = el('div', `ura-stat ${out.rep < 0 ? 'neg' : out.rep ? '' : 'nil'}`); rep.append(el('small', '', 'Maine'), el('b', '', '0'));
  if (out.money || !talk) right.append(money); if (out.rep || !talk) right.append(rep); // a talk shows only what it changed
  for (const b of out.bonus || []) right.append(el('p', 'ura-bonus', `${b.label}${b.money ? ` ${b.money > 0 ? '+' : ''}${b.money} €` : ''}${b.rep ? ` ${b.rep > 0 ? '+' : ''}${b.rep} mainetta` : ''}`));
  // a new step inside a rank: a small moment of its own; a whole rank gets the ceremony (polish.js)
  const step = got.steps.at(-1);
  if (step && out.rankTo === out.rankFrom) {
    const r = RANKS[step.rank], n = step.rank >= RANKS.length - 1 ? KING_STEPS : STEPS, u = el('div', 'ura-stepup'), pips = el('span', 'ura-pips');
    for (let k = 1; k <= n; k++) pips.append(el('i', k < step.step ? 'on' : k === step.step ? 'on new' : ''));
    u.append(el('small', '', 'Uusi porras'), el('b', '', `${r?.name || ''} ${ROMAN[step.step] || step.step}`), pips); right.append(u);
  }
  if (out.rankTo > out.rankFrom) right.append(el('div', 'ura-rankup', `Uusi arvo: ${RANKS[out.rankTo].name}`));
  if (out.chapterTo) right.append(el('div', 'ura-rankup ch', `Luku ${out.chapterTo}: ${chapterByN(out.chapterTo)?.title || ''}`));
  // what changed: relationships, skills, notes, finds
  const fxs = (out.fx || []).map(fxChip).filter(Boolean);
  for (const n of got.notes) fxs.push(chip('note', `Muistikirjaan: ${short(n.title || n.text, 38)}`));
  if (fxs.length) { const box = el('div', 'ura-chips'); fxs.forEach((c, i) => { c.style.setProperty('--k', i); box.append(c); }); right.append(el('h4', '', 'Mitä muuttui'), box); }
  if (out.items.length) { const it = el('div', 'ura-chips'); out.items.forEach((t) => it.append(chip('item', t))); right.append(el('h4', '', 'Sait'), it); }
  const use = el('div', 'ura-use');
  if (out.use.ml) use.append(el('span', '', `Maalia käytetty ${fmtMl(out.use.ml)}`));
  if (out.use.emptied) use.append(el('span', '', `Tyhjiä purkkeja ${out.use.emptied}`));
  if (out.use.worn?.length) use.append(el('span', '', `Capeja kului ${out.use.worn.length}`));
  if (out.use.potMl) use.append(el('span', '', `Emulsiota ${fmtMl(out.use.potMl)}`));
  if (out.time >= 1 && !talk) use.append(el('span', '', `Aika ${fmtTime(out.time)}`));
  if (use.children.length) right.append(use);
  grid.append(left, right); body.append(grid);
  // what this result opened, and where to go next
  let next = null; const go = (id) => { next = id; d.close(); };
  const fresh = (out.opened || []).filter((id) => missionOf(id) && !missionOf(id).daily && id !== m.id), places = out.unlocked || [];
  if ((fresh.length || places.length) && !out.ending) {
    const box = el('section', 'ura-res-open'), list = el('div', 'ura-openlist'), trial = openTrial(career);
    for (const u of places) list.append(el('span', 'ura-unlock', u.kind === 'district' ? `Uusi kaupunginosa: ${DISTRICT_BY_ID[u.id]?.name || u.id}` : `Uusi paikka: ${SPOT_BY_ID[u.id]?.name || u.id}`));
    const rank = (id) => (trial?.m.id === id ? 0 : ['paa', 'reitti'].includes(laneKey(missionOf(id))) ? 1 : missionOf(id).chain ? 2 : 3);
    const cards = fresh.sort((a, b) => rank(a) - rank(b)); cards.slice(0, 4).forEach((id) => { const c = openedCard(id, career, go); if (c) list.append(c); });
    if (cards.length > 4) list.append(el('span', 'ura-more', `ja ${cards.length - 4} muuta`));
    box.append(el('h4', '', 'Avautui'), list); body.append(box);
  }
  const row = el('div', 'row end'); const ok = el('button', 'btn accent', 'Takaisin kaupunkiin'); ok.onclick = () => d.close(); row.append(ok);
  const n = out.ending ? null : nextStep(out, career);
  if (n) { row.classList.add('has-go'); const b = el('button', 'btn ura-go', n.text); b.dataset.id = n.id; b.onclick = () => go(n.id); row.append(b); }
  else if (out.ending) ok.textContent = 'Katso, miten tarina päättyy';
  d.append(head, body, row);
  runHooks(RESULT_HOOKS, { out, m, career, left, right, body, dialog: d, buttons: row });
  d.addEventListener('close', () => { d.remove(); onClose?.(out, { next }); }, { once: true });
  d.showModal(); (row.querySelector('.ura-go') || ok).focus({ preventScroll: true }); body.scrollTop = 0;
  // the numbers rise, the line passes the bar, then the stamp comes down
  if (s != null) { countTo(big, s); const f = sc.querySelector('.ura-line100-f'); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = `${s}%`; if (bar == null || s >= bar) f.classList.add('ok'); })); }
  countTo(money.lastChild, out.money, (v) => `${v >= 0.5 ? '+' : ''}${Math.round(v)} €`, { delay: s != null ? 260 : 0 });
  countTo(rep.lastChild, out.rep, (v) => `${v >= 0.5 ? '+' : ''}${Math.round(v)}`, { delay: s != null ? 260 : 0 });
  setTimeout(() => { if (d.isConnected) { stamp.classList.add('on'); d.classList.add('shown'); } }, reducedMotion() ? 0 : s != null ? 900 : 260);
  return d;
}
const short = (t, n) => { const x = String(t || '').trim(); return x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x; };
// the button after a result: again after a miss, otherwise an open rank trial that just came, otherwise the story
function nextStep(out, career) {
  const title = (m) => short(resolve(m, career).title, 34);
  if (!out.ok && !TALK.has(out.m.type) && !career.isDone(out.m.id)) return missionStatus(missionOf(out.m.id) || out.m, career).st === 'open' ? { id: out.m.id, text: 'Yritä uudelleen' } : null;
  const t = openTrial(career); if (t && (out.opened || []).includes(t.m.id)) return { id: t.m.id, text: `Seuraava: ${title(t.m)}` };
  const n = nextStory(career);
  if (n.kind === 'open' || n.kind === 'needs') return { id: n.m.id, text: `Seuraava: ${title(n.m)}` };
  return t ? { id: t.m.id, text: `Seuraava: ${title(t.m)}` } : null;
}

export { CHAPTERS, chapterProgress, payout };
