// "Vie tiedostoon" and "Tuo tiedostosta" in the slot picker of the career (hub.js sends 'slots' every time it draws it).
import { loadAll, getCareer, setCurrent, CAREER_KEY, CAREER_V } from '../career/state.js';
import { rankProgress } from '../career/economy.js';
import { save, heldKeys } from '../shared/storage.js';
import { careerToText, careerFileName, readCareer, MAX_BYTES } from './uratiedosto.js';
import { turnSoon } from './kopiot.js';

const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const who = (d) => `${d.tag} (${rankProgress(d.rep, d.rank).name}, luku ${d.chapter})`;

// d (already checked by readCareer) into a slot; the career that was there stays in the safety copies for a while
export function putCareer(slot, d) {
  const all = loadAll(), cur = getCareer();
  if (cur?.slot === slot) { cur.save = () => true; setCurrent(null); } // the replaced career must not write itself back
  all.slots[slot] = d; turnSoon(slot);
  return save(CAREER_KEY, CAREER_V, all);
}

export function initCareerFiles(app, hub, actions) {
  const file = el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true; file.id = 'uraFile'; document.body.append(file);
  let target = 0;
  const pick = (slot) => { target = slot; file.value = ''; file.click(); };
  file.onchange = async () => {
    const f = file.files[0], slot = target; if (!f) return;
    const r = f.size > MAX_BYTES ? { ok: false, why: 'Tiedosto on liian iso uratiedostoksi.' } : readCareer(await f.text().catch(() => ''));
    if (!r.ok) return app.toast(`${r.why} Mitään ei muutettu.`, 6000);
    if (hub.runner.active) return app.toast('Keikka on kesken. Vie se loppuun ennen kuin tuot uran.', 3200);
    const old = loadAll().slots[slot];
    if (old && !(await actions.confirm('Korvataanko ura?', `Paikassa ${slot + 1} on ${who(old)}. Tilalle tulee tiedoston ura ${who(r.d)}. Jos haluat pitää vanhan, vie se ensin tiedostoon.`, 'Korvaa'))) return;
    const ok = putCareer(slot, r.d);
    if (hub.visible) hub.showSlots();
    app.toast(ok ? `Ura ${r.d.tag} on nyt paikassa ${slot + 1}` : 'Uraa ei saatu tallennettua, koska selain ei anna tilaa.', 4000);
  };
  const toFile = (slot) => {
    const cur = getCareer(); if (cur?.slot === slot) cur.save();
    const d = loadAll().slots[slot]; if (!d) return;
    return actions.saveBlob(new Blob([careerToText(d)], { type: 'application/json' }), careerFileName(d), 'Ura viety');
  };
  hub.root.addEventListener('slots', ({ detail: { box, row } }) => {
    const all = loadAll().slots;
    row.querySelectorAll('.ura-slot').forEach((card, slot) => {
      const r = el('div', 'row ura-tiedosto');
      const add = (text, title, fn) => { const b = el('button', 'btn ghost small', text); b.title = title; b.onclick = fn; r.append(b); };
      if (all[slot]) add('Vie tiedostoon', 'Tallentaa tämän uran tiedostoksi, jonka voi tuoda toisella koneella', () => toFile(slot));
      add('Tuo tiedostosta', all[slot] ? 'Korvaa tämän uran tiedostosta luetulla. Kysyy ensin.' : 'Tuo tähän paikkaan aiemmin viety ura', () => pick(slot));
      card.append(r);
    });
    if (heldKeys().includes(CAREER_KEY)) box.append(el('p', 'muted small', 'Selaimen tallennustila on täynnä, joten ura on tallessa pelin varakopiossa. Vie se varmuuden vuoksi myös tiedostoon.'));
  });
  return { toFile, pick };
}
