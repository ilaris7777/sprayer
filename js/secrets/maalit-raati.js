// The judges notice things that no score tells. A reaction never changes a point: it is one more line on a judge's card, a guest beside
// the five, or a small pencil drawing in the corner. It comes through the juryVerdict event, and the panel is dressed after it has opened
// (js/ui/jury-panel.js builds #juryBody). In a job the first time is also a find; in the free studio it is only a reaction.
import { registerSecret, beforeEvent, keepOf } from './registry.js';
import { wordMatch, shapeMatch, hourNow } from './detect.js';
import { plannedDrips } from './maalit-tunnista.js';
import { pencil } from './kyna.js';
import { getCareer } from '../career/state.js';
import { getMeta } from '../career/meta.js';
import { el, portrait } from '../career/ui.js';

let app = null, hub = null;
const strokesOf = (M) => (M?.strokes || []).filter((s) => s.color && s.pts?.length);
export const NAMES = { kaari: 'KAARI', sumu: 'SUMU', neon: 'NEON', ruutu: 'RUUTU', kipina: 'KIPINÄ' };
const OWN = { // what a judge says about the own name on the wall
  kaari: 'Kaari. Se on minun nimeni. Nyt minun täytyy katsoa jokainen kaari kahdesti, eikä se ole sinulle eduksi.',
  sumu: 'Tuossa lukee mun nimi. Kirjoitin pisteet ensin ja hengitin vasta sitten.',
  neon: 'Toi on mun nimi! Mä kysyin jo, saako siitä antaa lisää pisteitä. Ei kuulemma saa.',
  ruutu: 'Nimeni on seinällä. Mittasin etäisyydet reunoihin. En kerro, miksi hymyilin.',
  kipina: 'Hei, mä! Yleensä mun nimestä unohtuu pisteet. Kummatkin pisteet.',
};
const CIRCLE = 'Hetkinen. Tuo ympyrä on yksi veto. Kävelin sen ympäri katseella kolme kertaa, enkä löytänyt ovea.';
const DRIPS = 'Laskin valumat. Ne eivät ole vahinkoja, ne ovat jonossa. Mä haluan samanlaiset verhot.';
const DRY = 'Viisi seinää, ei yhtään valumaa. Piirsin sulle jotain. Sitä ei tarvitse kastella.';
const RAAMI = 'Mun nimi seinällä. Otin tuolin. En anna pisteitä, mä en osaa laskea noin pieniä. Mutta kirjaimet seisoo.';
export const shadowWord = (total) => (total >= 8 ? 'Kyllä.' : total >= 6.5 ? 'Melkein.' : total >= 5 ? 'Vielä.' : 'Huomenna.');

// ---------- what the wall holds ----------
const asked = (m, career) => `${m ? `${m.title || ''} ${m.brief || ''} ${JSON.stringify(m.params || {})}` : ''} ${career?.tag || ''}`.toUpperCase().replace(/Ä/g, 'A');
export function reactionsFor(M, v, { m = null, career = null, eng = null, hour = hourNow() } = {}) {
  const out = {}; if (!M || !v || v.refused || !v.judges) return out;
  const strokes = strokesOf(M), no = asked(m, career), free = (w) => !no.includes(w.replace(/Ä/g, 'A'));
  if (strokes.length >= 3) {
    if (free('RAAMI') && wordMatch(M, 'RAAMI') > 0) out.raami = 1;
    else for (const [id, w] of Object.entries(NAMES)) if (free(w) && wordMatch(M, w) > 0) { out.nimi = id; break; }
  }
  if (shapeMatch(strokes.filter((s) => s.kind === 'spray' && !s.masks?.length), 'circle', { min: 40, tol: 0.055, gap: 4 }) > 0) out.ympyra = 1;
  if (plannedDrips(strokes, eng?.dripCount) >= 12) out.valumat = 1;
  const sc = v.judges.map((j) => j.score); if (sc.length >= 5 && v.total >= 6 && Math.max(...sc) - Math.min(...sc) <= 0.25) out.samaa = 1;
  if (hour < 1) out.varjo = shadowWord(v.total);
  return out;
}
const seen = new WeakMap(); // verdict -> reactions
const now = (w) => (w.juryVerdict ? seen.get(w.juryVerdict) || {} : {});
const inJob = () => app?.lastMeasure?.kind === 'jury' && !!app.lastMeasure.mission; // a find belongs to a career job

// ---------- the finds ----------
const judge = (id, s) => registerSecret({ id, kind: 'tuomaristo', tier: 2, on: 'app', ...s });
judge('raami-raadissa', {
  name: 'Kuudes tuoli', line: 'Raami otti tuolin mukaansa', riddle: 'Tuoleja on viisi, jalkoja kaksikymmentäyksi.',
  text: 'Seinässä luki RAAMI. Hän tuli paikalle omalla tuolilla, istui tuomareiden viereen eikä antanut yhtään pistettä.',
  rumour: ['raami', 'Kysyivät mua kerran tuomaristoon. Sanoin, että tulen, jos joku pyytää mua nimellä. Kukaan ei ymmärtänyt.'],
  check: (w) => !!now(w).raami && inJob(), reward: { rel: { raami: 1 } },
});
judge('tuomarin-nimi', {
  name: 'Tuomari luki nimensä', line: 'Tuomarikin osaa punastua', riddle: 'Se, joka arvostelee kirjaimia, on itsekin kirjaimista tehty.',
  text: 'Maalasit seinään nimen [nimi], ja tuomari sattui olemaan paikalla. Pisteet pysyivät samoina. Ilme ei.',
  rumour: ['kerttu', 'Olen kuvannut tuomareita vuosia. Kukaan heistä ei ole kuvissa oman nimensä vieressä. Outoa, kun sitä miettii.'],
  check: (w) => !!now(w).nimi && inJob(), memo: (w) => ({ nimi: NAMES[now(w).nimi] || '' }), reward: { rep: 3 },
});
judge('taysympyra', {
  name: 'Täysi ympyrä', tier: 3, line: 'Ei alkua eikä loppua', riddle: 'Pisin matka palaa lähtöpaikkaan.',
  text: 'Yksi veto lähti liikkeelle ja tuli takaisin samaan kohtaan. Sumu etsi sauman eikä löytänyt.',
  rumour: ['utu', 'Se alkoi siitä, mihin se loppui.'],
  check: (w) => !!now(w).ympyra && inJob(), reward: { rep: 5, items: [{ cap: 'superskinny', n: 1 }] },
});
judge('valumaseina', {
  name: 'Sadeverho', line: 'Jokainen valuma oli kutsuttu', riddle: 'Joskus kannattaa pysähtyä liian pitkäksi aikaa.',
  text: 'Pidit purkkia paikallaan, kunnes maali lähti itse liikkeelle. Teit sen kaksitoista kertaa. Kipinä kysyi, saako verhot kotiin.',
  rumour: ['tilda', 'Mun ikkunassa on verhot, jotka näyttää sateelta. Mä haluaisin seinän, joka näyttää mun verhoilta.'],
  check: (w) => !!now(w).valumat && inJob(), reward: { items: [{ can: 'g4', line: 'gloss', n: 1 }, { cap: 'superfat', n: 1 }] },
});
judge('samaa-mielta', {
  name: 'Viisi nyökkäystä', line: 'Kerrankin kukaan ei väittänyt vastaan', riddle: 'Hiljaisuus on viiden hengen kuoro.',
  text: 'Kaikki viisi tuomaria antoivat melkein samat pisteet. He katsoivat toisiaan epäluuloisesti ja lähtivät eri suuntiin.',
  rumour: ['jonna', 'Viisi tuomaria ei ole kertaakaan ollut samaa mieltä. Mulla on siitä taulukko. Siinä on yksi tyhjä rivi, varalta.'],
  check: (w) => !!now(w).samaa && inJob(), reward: { rep: 4 },
});
judge('varjo', {
  name: 'Varjo', tier: 3, kind: 'hahmo', line: 'Joku istui jo valmiiksi pimeässä', riddle: 'Kello kaksitoista tuomareita on yksi liikaa.',
  text: 'Vuorokausi oli juuri vaihtunut, kun raati tuli seinän eteen. Kuudennella tuolilla istui joku. Hän sanoi yhden sanan: [sana]',
  rumour: ['myrsky', 'Puolenyön jälkeen näkyvyys heikkenee, mutta joku näkee silti. Sellaista ei lue missään sääkartassa.'],
  check: (w) => !!now(w).varjo && inJob(), memo: (w) => ({ sana: now(w).varjo }), reward: { rep: 3 },
});
registerSecret({
  id: 'kuiva-kasi', kind: 'tuomaristo', tier: 2, on: 'result', name: 'Kuiva käsi', line: 'Viisi seinää, nolla pisaraa', riddle: 'Pisara on viivan ajatus, joka karkasi.',
  text: 'Viisi hyvää työtä peräkkäin ilman yhtään valumaa. Sumu piirsi arvostelulomakkeen kulmaan kaktuksen. Se on siinä nyt aina.',
  rumour: ['kajo', 'Sumulla on kotona yksi kasvi. Se ei ole kastellut sitä ikinä. Kasvi voi hyvin.'],
  check: (o, c) => (c.d.sx?.kuivat || 0) >= 5, reward: { rep: 5 },
});
export function recordDry(career, out, M) { // jury works in a row without a single drip, at seven or better
  const v = M?.verdict, x = keepOf(career); if (!v?.judges || M.kind !== 'jury') return;
  x.kuivat = out.ok && v.total >= 7 && !(M.drips > 0) ? (x.kuivat || 0) + 1 : 0;
}

// ---------- the panel ----------
let guestWall = null; const met = new Set(); // Raami comes once: in a career for the wall of the find, in the free studio once a session
function guest(face, name, role, text, cls = '') {
  const g = el('div', `sxm-guest ${cls}`), who = el('div', 'jwho'), p = el('p', '', text); if (face) g.append(face);
  if (name) { who.append(el('b', '', name), el('small', '', role)); g.append(who); } g.append(p); return g;
}
function cactus() { // Sumu's drawing
  const c = el('canvas', 'sxm-kaktus'), k = Math.min(2, window.devicePixelRatio || 1); c.width = 54 * k; c.height = 60 * k; c.title = 'Sumun piirros'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Pieni kaktus, Sumun piirros');
  const p = pencil('sumun kaktus'), o = { w: 2, a: 0.95 }, t = { w: 1.2, a: 0.7 };
  p.curve([[20, 46], [20, 20], [22, 9], [28, 5], [34, 9], [36, 20], [36, 46]], o); p.curve([[20, 32], [12, 31], [9, 26], [9, 18]], o); p.curve([[36, 27], [43, 26], [46, 21], [46, 14]], o);
  for (const [x, y] of [[25, 16], [30, 22], [25, 30], [31, 36], [26, 41]]) { p.line(x, y, x + 4, y - 2, t); } p.path([[13, 46], [43, 46], [39, 57], [17, 57], [13, 46]], o); p.draw(c.getContext('2d'), { scale: k, color: '#d9efff' }); return c;
}
export function dress(body, v, r) {
  const cards = body.querySelector('.jcards'); if (!cards || !r || body.querySelector('.sxm-guest, .sxm-say, .sxm-kaktus')) return;
  const say = (id, text) => { const i = v.judges.findIndex((j) => j.id === id), c = cards.children[i]; if (c) { const p = el('p', 'sxm-say', text); c.insertBefore(p, c.querySelector('.jnote')); } };
  if (r.nimi) say(r.nimi, OWN[r.nimi]);
  if (r.ympyra) say(r.nimi === 'sumu' ? 'ruutu' : 'sumu', CIRCLE);
  if (r.valumat && r.nimi !== 'kipina') say('kipina', DRIPS);
  if (r.juuriKuiva && r.nimi !== 'sumu' && !r.ympyra) say('sumu', DRY);
  const row = el('div', 'sxm-guests');
  if (r.vieras) row.append(guest(portrait('raami', 40), 'Raami', 'Toi oman tuolin', RAAMI));
  if (r.varjo) row.append(guest(el('span', 'sxm-varjo'), '', '', r.varjo, 'dark'));
  if (r.samaa) row.append(guest(null, '', '', 'Kaikki viisi nyökkäsivät yhtä aikaa. Kukaan ei ollut sopinut siitä.', 'all'));
  if (row.children.length) cards.after(row);
  if (r.kuiva) body.querySelector('.jtotal')?.append(cactus());
}

export function initJudges(a, h) {
  app = a; hub = h;
  beforeEvent((ev, w, career) => {
    if (ev === 'result' && career) { const M = app.lastMeasure; if (M && M.mission === w.m?.id) recordDry(career, w, M); return; }
    if (ev !== 'app' || !w.juryVerdict || seen.has(w.juryVerdict)) return;
    const M = app.lastMeasure, v = w.juryVerdict; if (!M || M.verdict !== v) return;
    const run = hub?.runner?.active || null, c = run ? career : null, r = reactionsFor(M, v, { m: run?.m, career: c, eng: app.eng }), st = strokesOf(M);
    M.drips = st.reduce((n, s, i) => n + (s.drips ?? (i === st.length - 1 ? Math.max(0, (app.eng?.dripCount || 0) - (s.d0 || 0)) : 0)), 0);
    if (r.raami) { const wall = st[0], key = c ? `${c.d.created}` : 'vapaa'; if (guestWall === wall || !(c ? c.d.secrets['raami-raadissa'] : met.has(key))) { r.vieras = 1; guestWall = wall; met.add(key); } }
    const runDry = c ? c.d.sx?.kuivat || 0 : 0; r.kuiva = c ? !!c.d.secrets['kuiva-kasi'] : !!getMeta().secrets['kuiva-kasi']; if (c && !r.kuiva && runDry === 4 && v.total >= 7 && !M.drips) r.kuiva = r.juuriKuiva = 1;
    seen.set(v, r);
  });
  const body = document.querySelector?.('#juryBody'); if (!body?.nodeType || typeof MutationObserver === 'undefined') return;
  new MutationObserver(() => { const v = app.lastVerdict?.v; if (v && seen.has(v)) { try { dress(body, v, seen.get(v)); } catch (e) { console.error('raati', e); } } }).observe(body, { childList: true });
}
