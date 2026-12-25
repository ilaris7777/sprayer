// Feature 'turva': what the player makes does not get lost. The career's safety copies and its file, the unfinished
// studio wall (both in js/tallennus/), and one calm message when the browser has no room left. The storing itself is in shared/storage.js.
import { onTrouble } from '../shared/storage.js';
import { flushCopies } from '../tallennus/kopiot.js';
import { initCareerFiles } from '../tallennus/uranapit.js';
import { loadAll } from '../career/state.js';
import { createWallSave } from '../tallennus/seina.js';
import { wallCards } from '../tallennus/kesken.js';
import { moveThumbs } from '../tallennus/pikkukuvat.js';

const at = (t) => { const d = new Date(t); return `${d.getDate()}.${d.getMonth() + 1}. klo ${d.getHours()}.${String(d.getMinutes()).padStart(2, '0')}`; };
function words(e) {
  if (e.kind === 'varalla') return 'Selaimen tallennustila on täynnä. Peli tallentaa nyt varakopioon, eikä mitään hävinnyt.';
  if (e.kind === 'ei') return 'Selain ei anna pelin tallentaa juuri nyt. Vie ura tiedostoon Urapolun tallennuksista, niin se säilyy.';
  if (e.kind === 'palautettu') return `Uran tallennus oli vioittunut, joten tilalle tuli varmuuskopio: ${e.restored.map((r) => `${r.tag}, ${at(r.t)}`).join(' ja ')}.`;
  if (e.kind === 'rikki' && !loadAll().slots.some(Boolean)) return 'Uran tallennus on vioittunut, eikä varmuuskopiota löytynyt. Jos sinulla on uratiedosto, tuo se Urapolun tallennuksista.';
  return null; // odd but it opens: nothing to worry the player with
}

export default {
  id: 'turva',
  init(app, view, actions) {
    const fonts = document.getElementById('fontCss'); if (fonts && fonts.media !== 'all') fonts.media = 'all'; // see index.html
    const mode = () => !!(app.lesson || app.battle || app.jam || app.ura.runner.active);
    const told = new Set(), started = performance.now();
    onTrouble((e) => {
      if (told.has(e.kind)) return; const text = words(e); if (!text) return;
      told.add(e.kind); setTimeout(() => app.toast(text, 8000), Math.max(0, 1500 - (performance.now() - started))); // the menu is up first
    });
    const wall = createWallSave(app, view, actions);
    const leaving = () => { flushCopies(true); wall.saveNow(); };
    addEventListener('pagehide', leaving);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leaving(); });
    app.turva = {
      wall, flushCopies, files: initCareerFiles(app, app.ura.hub, actions),
      cards: (grid) => wallCards(app, actions, wall, grid),
      get waiting() { return !mode() && (wall.resumed || wall.others().length > 0); }, // an unfinished wall to go on with
      // the words of "Vaihda seinä?" when the wall is not really lost
      get keeps() { return wall.works && wall.current && !mode() ? 'Nykyinen maalaus jää keskeneräisiin, ja voit jatkaa sitä kohdasta Maalaa. Neljä viimeisintä säilyy, joten tallenna tärkeä työ galleriaan.' : null; },
    };
    setTimeout(() => moveThumbs().catch((e) => console.warn('pikkukuvat', e)), 4000);
    // the menu was up before the walls were read
    wall.ready.then(() => { const t = document.querySelector('#menu [data-go=free] small'); if (t && wall.list.length && !mode()) t.textContent = 'Jatka maalausta, seinä odottaa'; });
  },
};
