// Shared helpers for the mode adapters (jam, turnaus, paiva, tyyli): the career
// side of the free modes in js/compete. See docs/ura.md, section 7, Rakentaja C.
import { WRITERS, WRITER_BY_ID } from '../../rivals/writers.js';
import { SURFACE_BY_ID } from '../../surfaces/index.js';

export const fmt = (v) => (Math.round((v || 0) * 10) / 10).toFixed(1).replace('.', ',');
export const wallName = (id) => SURFACE_BY_ID[id]?.name || id;
export const writerName = (id) => { const w = WRITER_BY_ID[id]; return w ? `${w.name} (${w.tag})` : id; };
export const today = () => new Date().toISOString().slice(0, 10); // the same day key as the daily pool in missions.js

export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rngOf(seed) { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pickR = (R, a) => a[Math.floor(R() * a.length) % a.length];

// career rank 0..6 (toy..king) to the writers' rank 0..4: daily rivals grow with the player
const WRITER_RANK = [0, 0, 1, 2, 3, 3, 4];
export function writerPoolFor(careerRank = 0, shift = 0) {
  const r = Math.max(0, Math.min(4, WRITER_RANK[Math.max(0, Math.min(6, careerRank))] + shift));
  const pool = WRITERS.filter((w) => w.rank === r);
  return pool.length ? pool : WRITERS;
}

export function dialogClosed(sel) {
  return new Promise((res) => { const d = document.querySelector(sel); if (!d || !d.open) return res(); d.addEventListener('close', () => res(), { once: true }); });
}

// a running 1v1 battle is taken down without judging (the career already asked "Keskeytä keikka?")
export function stopBattleSilently(app) {
  if (!app.battle) return;
  app.battle.ended = true; app.battle = null;
  const bar = document.querySelector('#battleBar'); if (bar) bar.hidden = true;
  app.fullRedraw = true;
}
// the battle result's "Uusi battle" button would open the free-mode picker: hidden while a career mission owns it
export function hideAgain(run) {
  const again = document.querySelector('#brAgain');
  if (again && !run.againHidden) { run.againHidden = true; again.hidden = true; }
  return () => { if (again && run.againHidden) { again.hidden = false; run.againHidden = false; } };
}
