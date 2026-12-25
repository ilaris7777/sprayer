// The ending screen: the wall of the ending is painted live behind the scene, then the title, the stamp and slow credits
// with the player's own numbers. Everything can be skipped, works with the keyboard and respects reduced motion.
// playEnding(ending, career, { app, actions }) -> Promise that resolves when the player goes back to the city.
import { NPCS } from './world.js';
import { el, portrait } from './ui.js';
import { linesOf, fill } from './text.js';
import { MISSION_BY_ID, MISSION_TYPES } from './missions.js';
import { fmtMoney, fmtMl, RANKS } from './economy.js';
import { dx } from './systems.js';
import { createArt } from './ending-art.js';

export const EPILOGUE_MAX = 10; // more than this and nobody reads the last ones
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
export const dateOf = (t) => { const d = new Date(t || Date.now()); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };
const comma = (v, n = 1) => v.toFixed(n).replace('.', ',');

// ---------- what the credits say ----------
export function careerNumbers(career) {
  const d = career.d, s = d.stats || {}, played = d.played || 0, best = dx(career).wall[0];
  const walls = Object.entries(d.missions || {}).filter(([id, x]) => x.done && MISSION_TYPES[MISSION_BY_ID[id]?.type]?.usesBelt).length, colors = Object.keys(d.lo?.colors || {}).length;
  return [
    ['Aikaa seinän ääressä', played >= 3600 ? `${comma(played / 3600)} h` : `${Math.max(1, Math.round(played / 60))} min`],
    ['Tehtyjä keikkoja', String(s.done || 0)],
    ['Maalattuja seiniä', String(walls)],
    ['Maalia', fmtMl(s.ml || 0)],
    colors ? ['Eri sävyjä', String(colors)] : null,
    ['Tyhjiä purkkeja', String(s.cansEmptied || 0)],
    ['Voitettuja battleja', String(s.battlesWon || 0)],
    best ? ['Paras tulos', comma(best.score)] : null,
    ['Tienattu', fmtMoney(Math.round(s.earned || 0))],
    ['Arvo', RANKS[career.rank]?.name || ''],
  ].filter(Boolean);
}
// first and last finished work; careers from before this feature fall back to the wall of the notebook
export function firstAndLast(career) {
  const lo = career.d.lo || {}, wall = [...dx(career).wall].sort((a, b) => a.t - b.t), old = wall[0] || null;
  const first = lo.first && (!old || lo.first.t <= old.t) ? lo.first : old || lo.first || null, last = lo.last || wall.at(-1) || null;
  return { first, last: last && first && last.t === first.t ? null : last };
}
// every choice as [mission title, what was decided], in the order of the story
export function picksOf(career, max = 10) {
  const out = [];
  for (const [id, opt] of Object.entries(career.d.picks || {})) {
    const m = MISSION_BY_ID[id], o = (m?.params?.options || m?.options || []).find((x) => x.id === opt), name = o?.line || o?.name || o?.title;
    if (m && name) out.push([fill(m.title, career), fill(name, career), m.chapter || 0]);
  }
  return out.sort((a, b) => a[2] - b[2]).slice(-max);
}
export const epilogueOf = (ending, career) => linesOf(ending.epilogue, career).slice(0, EPILOGUE_MAX);
function crewList(career) {
  const s = career.d.stats || {};
  return [
    ['Maalaus', career.tag], ['Kahvi', 'Raami'], ['Pulla', 'Raamin mukaan ei ollut'], ['Tikkaat', 'lainassa'], ['Kuivuminen', 'ilma'],
    ['Buffaus', 'maanantai'], ['Portaita vesitorniin', 'yhdeksänkymmentäkuusi'], ['Purkkien ravistelu', s.cansEmptied > 60 ? 'naapurit laskivat' : 'jokainen itse'],
    ['Sää', 'mitä sattui'], ['Koira', 'sai yhdeksän'], ['Luvat', 'kunnossa'],
  ];
}

// ---------- the picture to keep ----------
export async function endingPng(ending, career, wall, when) {
  const W = 1600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  await document.fonts?.ready;
  const k = Math.max(W / wall.width, H / wall.height), w = wall.width * k, h = wall.height * k;
  g.drawImage(wall, (W - w) / 2, (H - h) / 2, w, h);
  const s = g.createLinearGradient(0, H * 0.5, 0, H); s.addColorStop(0, '#0000'); s.addColorStop(0.55, '#000a'); s.addColorStop(1, '#000e'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic'; g.shadowColor = '#000c'; g.shadowBlur = 14;
  let size = 84; const f = (px) => `${px}px Bungee, Impact, sans-serif`; g.font = f(size); while (size > 40 && g.measureText(ending.name.toUpperCase()).width > W * 0.66) g.font = f(size -= 4);
  g.fillStyle = ending.color || '#ff2d95'; g.fillText(ending.name.toUpperCase(), 70, H - 128);
  g.font = '600 34px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillStyle = '#f1eee6'; g.fillText(fill(ending.line || '', career), 72, H - 78);
  g.font = '600 25px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillStyle = '#c9c6cf'; g.fillText(`${career.tag} · Kivisatama · ${dateOf(when)}`, 72, H - 38);
  if (ending.stamp) {
    g.save(); g.font = f(40); const tw = g.measureText(ending.stamp).width; g.translate(W - 70 - tw / 2 - 26, H - 92); g.rotate(-0.13); g.shadowBlur = 0; g.globalAlpha = 0.94;
    g.strokeStyle = g.fillStyle = ending.color || '#ff2d95'; g.lineWidth = 6; g.beginPath(); g.roundRect(-tw / 2 - 26, -42, tw + 52, 80, 10); g.stroke(); g.fillText(ending.stamp, -tw / 2, 13); g.restore();
  }
  return new Promise((r) => c.toBlob(r, 'image/png'));
}

// ---------- the screen ----------
export function playEnding(ending, career, { app, actions, when = career.d.endedAt, onWall = null } = {}) {
  return new Promise((resolve) => {
    const d = el('dialog', 'ura-end'); d.style.setProperty('--e', ending.color || '#ff2d95'); d.setAttribute('aria-label', `Loppu: ${ending.name}`);
    const wall = el('div', 'ue-wall'), dark = el('div', 'ue-dark'), bars = [el('i', 'ue-bar top'), el('i', 'ue-bar bot')];
    const open = el('p', 'ue-open', 'Kivisatama'), scene = el('div', 'ue-scene'), title = el('div', 'ue-title'), cred = el('div', 'ue-cred');
    scene.setAttribute('aria-live', 'polite'); cred.tabIndex = -1;
    const ui = el('div', 'ue-ui'), hint = el('span', 'ue-hint'), skip = el('button', 'btn ghost small', 'Ohita'); ui.append(hint, skip);
    d.append(wall, dark, ...bars, open, scene, title, cred, ui); document.body.append(d);
    const quiet = still(), lines = linesOf(ending.scene, career);
    let phase = 'open', i = 0, art = null, raf = 0, last = 0, rolling = false, hold = 0, pos = 0, gone = false, finishing = null;
    d.classList.toggle('still', quiet);

    // the wall paints itself while people talk
    const frame = (now) => {
      if (gone) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      if (art && !finishing && !art.done) art.step(dt, 7);
      if (rolling && phase === 'cred') {
        if (hold > 0) { hold -= dt; pos = cred.scrollTop; }
        else { pos += dt * 46; cred.scrollTop = pos; if (cred.scrollTop + cred.clientHeight >= cred.scrollHeight - 2) { rolling = false; hint.textContent = ''; } }
      }
    };
    const finishWall = () => (finishing ||= art && !art.done ? art.finish(18) : Promise.resolve());

    // ---- scene ----
    const nextLine = () => {
      if (i >= lines.length) return toTitle();
      const [npc, text] = lines[i++], n = npc && NPCS[npc], row = el('div', `ue-line${n ? '' : ' nar'}`);
      if (n) { row.style.setProperty('--c', n.color); row.append(portrait(npc, 46)); const t = el('div'); t.append(el('b', '', n.name), el('p', '', text)); row.append(t); } else row.append(el('p', '', text));
      for (const o of scene.children) o.classList.add('old'); while (scene.children.length > 1) scene.firstChild.remove();
      scene.append(row); hint.textContent = i < 3 ? 'Välilyönti jatkaa' : '';
      d.style.setProperty('--p', String(i / lines.length));
    };
    // ---- title and stamp ----
    async function toTitle() {
      if (phase !== 'scene') return; phase = 'title'; d.dataset.phase = 'title'; hint.textContent = ''; finishWall();
      const name = el('h1', ''); [...ending.name].forEach((ch, k) => { const s = el('span', '', ch === ' ' ? '\u00a0' : ch); s.style.setProperty('--i', k); name.append(s); }); name.setAttribute('aria-label', ending.name);
      title.append(el('small', '', 'Loppu'), name, el('p', '', fill(ending.line || '', career)), el('span', 'ue-who', `${career.tag} · ${dateOf(when)}`));
      if (ending.stamp) title.append(el('div', 'ue-stamp', ending.stamp));
      title.classList.add('on'); await pause(quiet ? 0 : 1500); if (gone) return;
      title.classList.add('stamped'); hint.textContent = 'Välilyönti jatkaa';
      await finishWall(); if (!gone && art) onWall?.(art.canvas);
    }
    // ---- credits ----
    function toCredits() {
      if (phase !== 'title') return; phase = 'cred'; d.dataset.phase = 'cred';
      buildCredits(); cred.scrollTop = 0; pos = 0; cred.focus({ preventScroll: true });
      rolling = !quiet; hint.textContent = quiet ? 'Nuolet vierittävät' : 'Välilyönti pysäyttää'; hold = 1.4;
    }
    function buildCredits() {
      const h = (t) => el('h3', '', t), box = el('div', 'ue-roll');
      box.append(el('div', 'ue-gap'), el('h2', '', 'Tämä ura'), el('p', 'ue-lead', `${career.tag}, ${dateOf(career.d.created)} alkaen`));
      const nums = el('div', 'ue-nums'); for (const [k, v] of careerNumbers(career)) { const t = el('div'); t.append(el('b', '', v), el('small', '', k)); nums.append(t); } box.append(nums);
      const { first, last: latest } = firstAndLast(career);
      if (first) {
        const two = el('div', 'ue-two');
        for (const [w, t] of [[first, 'Ensimmäinen'], [latest, 'Viimeisin']]) if (w) { const f = el('figure', ''); const im = el('img'); im.alt = `${t} työ: ${w.title}`; im.src = w.thumb; const c = el('figcaption'); c.append(el('small', '', t), el('b', '', w.title), el('span', '', `${w.score != null ? `${comma(w.score)} · ` : ''}${dateOf(w.t)}`)); f.append(im, c); two.append(f); }
        box.append(h('Sama käsi'), two);
      }
      const picks = picksOf(career);
      if (picks.length) { const l = el('dl', 'ue-list'); for (const [a, b] of picks) l.append(el('dt', '', a), el('dd', '', b)); box.append(h('Mitä päätit'), l); }
      const ep = epilogueOf(ending, career);
      if (ep.length) {
        const g = el('div', 'ue-people');
        for (const [npc, text] of ep) { const n = NPCS[npc], c = el('div', n ? '' : 'nar'); if (n) { c.style.setProperty('--c', n.color); c.append(portrait(npc, 52)); } const t = el('div'); if (n) t.append(el('b', '', n.name)); t.append(el('p', '', text)); c.append(t); g.append(c); }
        box.append(h('Mitä heistä tuli'), g);
      }
      const l = el('dl', 'ue-list small'); for (const [a, b] of crewList(career)) l.append(el('dt', '', a), el('dd', '', b)); box.append(h('Tekijät'), l);
      const end = el('div', 'ue-last');
      end.append(el('div', 'ue-stamp', ending.stamp || ending.name), el('b', '', ending.name), el('p', '', 'Kaupunki on huomenna edelleen paikallaan. Niin ovat seinätkin.'));
      const row = el('div', 'ue-btns'), save = el('button', 'btn', 'Tallenna kuva'), again = el('button', 'btn ghost', 'Katso uudelleen'), go = el('button', 'btn accent', 'Takaisin kaupunkiin');
      save.onclick = async () => { save.disabled = true; try { await finishWall(); const b = await endingPng(ending, career, art.canvas, when); await actions?.saveBlob?.(b, `sprayer6500-loppu-${ending.id}-${career.tag.toLowerCase().replace(/[^\w-]+/g, '-')}.png`); } finally { save.disabled = false; } };
      again.onclick = () => { close(); playEnding(ending, career, { app, actions, when }); }; go.onclick = close;
      row.append(save, again, go); end.append(row); box.append(end); cred.replaceChildren(box);
    }
    const toEnd = () => { rolling = false; hint.textContent = ''; cred.scrollTop = cred.scrollHeight; cred.querySelector('.btn.accent')?.focus({ preventScroll: true }); };
    const close = () => { if (gone) return; gone = true; cancelAnimationFrame(raf); d.classList.add('bye'); setTimeout(() => { if (d.open) d.close(); d.remove(); resolve(); }, quiet ? 0 : 420); };
    const forward = () => { if (phase === 'scene') nextLine(); else if (phase === 'title') toCredits(); };
    const jump = () => { if (phase === 'open') return; if (phase === 'scene') { i = lines.length; toTitle(); } else if (phase === 'title') toCredits(); else if (cred.scrollTop + cred.clientHeight < cred.scrollHeight - 4) toEnd(); else close(); };

    skip.onclick = (e) => { e.stopPropagation(); jump(); };
    d.addEventListener('cancel', (e) => { e.preventDefault(); jump(); });
    d.addEventListener('click', (e) => { if (e.target.closest('button')) return; if (phase !== 'cred') forward(); });
    d.addEventListener('wheel', () => { hold = 2.5; }, { passive: true });
    d.addEventListener('close', () => close()); // the browser may close a dialog on a second Escape without asking
    d.addEventListener('keydown', (e) => {
      e.stopPropagation(); // the studio keys stay asleep
      const onBtn = e.target.closest?.('button');
      if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) jump(); return; }
      if (phase !== 'cred') { if ((e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') && !e.repeat && !onBtn) { e.preventDefault(); forward(); } return; }
      if (e.key === ' ' && !onBtn) { e.preventDefault(); rolling = !rolling; pos = cred.scrollTop; hold = 0; hint.textContent = rolling ? 'Välilyönti pysäyttää' : 'Välilyönti jatkaa'; }
      else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home'].includes(e.key)) { e.preventDefault(); hold = 2.5; cred.scrollTop += { ArrowDown: 90, ArrowUp: -90, PageDown: 500, PageUp: -500, Home: -1e6 }[e.key]; pos = cred.scrollTop; }
      else if (e.key === 'End') { e.preventDefault(); toEnd(); }
    });
    d.showModal(); d.dataset.phase = 'open'; skip.blur?.();
    (async () => {
      await pause(quiet ? 30 : 700); if (gone) return; // the city name is on screen while the wall is being built
      art = createArt(ending.id, career, { seconds: Math.max(26, lines.length * 4), tuning: app?.eng?.tuning });
      if (quiet) await finishWall();
      if (gone) return; art.canvas.setAttribute('role', 'img'); art.canvas.setAttribute('aria-label', 'Lopun seinä'); wall.append(art.canvas);
      await pause(quiet ? 0 : 500); if (gone) return;
      phase = 'scene'; d.dataset.phase = 'scene'; raf = requestAnimationFrame(frame); nextLine();
    })().catch((e) => { console.error('ending', e); phase = 'scene'; d.dataset.phase = 'scene'; raf = requestAnimationFrame(frame); nextLine(); });
  });
}
