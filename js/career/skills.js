// Skills the player learns by painting. A level comes from proof (a passed lesson exam or a jury piece), never from money.
// career.skill(id) -> 0..3, career.setSkill(id, level) emits 'skill'. Missions name them: skills: { fade: 2 } (advice in the brief)
// or requires.skills: { fade: 2 } (a gate, only on optional missions).
// What proves a level (the rules are played in taidot.js, the pure parts live here and are tested in tests/taidot.test.mjs):
//   1 Opit            a passed lesson of the skill: mentor, helper, exam or a free lesson (50 points or more)
//   2 Harjoittelit    a second lesson of the skill, a drill job (harjoitus) after the first pass, or the same lesson again with 70 or more
//   3 Näytit seinällä the jury saw it in a passed work on a real wall (verdict.tech, or the criterion), when level 2 was already there
// lead = what it is, wall = how it shows on a wall, learn = lessons for level 1, drill = lessons for level 2 (both in order; ids that do not
// exist yet are skipped), ch = the first chapter that teaches it, tech = technique ids of verdict.tech, crit = jury criterion that proves it when it is WALL_CRIT or more.
export const SKILLS = [
  { id: 'purkki', ch: 1, name: 'Purkinhallinta', lead: 'Etäisyys, vauhti, kulma ja oikea cap. Kaikki muu seisoo tämän päällä.', wall: 'Raati etsii valopisteitä, kallistettuja vetoja, kolmea eri capia tai valumia, jotka on tehty tahallaan.', tech: ['highlight', 'tilt', 'caps3', 'drips'],
    learn: ['p1-etaisyys', 'p1-nopeus', 'p1-ravistus', 'p1-capit'], drill: ['t-pisteet', 't-kallistus', 't-kiilto', 't-valuma', 'p1-kallistus'] },
  { id: 'viiva', ch: 1, name: 'Viiva', lead: 'Suora, kaari ja pitkä linja yhdellä vedolla. Sama leveys alusta loppuun.', wall: 'Raati etsii siistiä jälkeä, jossa viivan ympärillä ei leiju sumua.', tech: ['clean'],
    learn: ['p1-vaaka', 'p1-pysty', 'p1-kaaret'], drill: ['t-pitka', 't-vaaka', 't-pysty', 't-skaari', 't-flare', 't-pysaytys', 't-kaari-iso', 't-ympyra'] },
  { id: 'taytto', ch: 1, name: 'Täyttö', lead: 'Peittävä pinta ilman laikkuja ja valumia. Ensin ohut kerros, sitten toinen.', wall: 'Raati etsii kerroksia: ohut pohja ja sen päällä toinen, joka peittää kunnolla.', tech: ['layers'],
    learn: ['p1-tayttö', 'p1-valumat', 'p2-dusting'], drill: ['t-fill', 't-sekoitus', 'p2-throw2', 'p3-needlefill'] },
  { id: 'fade', ch: 3, name: 'Häivytys', lead: 'Kaksi väriä, joiden välissä ei näy rajaa. Etäisyys tekee sen, ei kiire.', wall: 'Raati etsii pehmeää liukua väristä toiseen.', tech: ['fade'],
    learn: ['p1-hayvytys', 'p3-fade'], drill: ['t-hayvytys', 't-savy', 'p3-fade', 'p3-sylinteri', 'p4-kolmivari'] },
  { id: 'outline', ch: 2, name: 'Outline', lead: 'Yksi varma viiva, joka pitää kirjaimen kasassa.', wall: 'Raati etsii tummaa ääriviivaa, joka kulkee fillin reunassa loppuun asti.', tech: ['outline'],
    learn: ['p2-hollow', 'p2-hollow-luonnos', 'p2-throwup'], drill: ['t-outline', 't-cutback', 'p2-cutback', 't-tupla', 'p3-rosoinen'] },
  { id: 'd3', ch: 3, name: '3D ja varjo', lead: 'Kylki tai varjo samaan suuntaan joka kirjaimessa. Silmä uskoo heti.', wall: 'Raati etsii tummempaa kylkeä, joka seuraa kirjaimia yhdeltä puolelta.', tech: ['d3'],
    learn: ['p3-3d-pudotus', 'p3-3d-palikka'], drill: ['t-3d', 'p3-3d-persp', 'p3-3d-valo', 'p3-irtovarjo'] },
  { id: 'kirjain', ch: 1, name: 'Kirjaimet', lead: 'Rungot, välit ja sama kallistus. Nimi, jonka tunnistaa kadun toiselta puolelta.', wall: 'Raati etsii kirjaimia, joista saa selvän.', tech: ['letters'],
    learn: ['p2-tagi', 'p2-anatomia', 'p2-kallistus'], drill: ['t-kirjain', 't-kirjainrytmi', 'p2-aakkoset', 'p2-kuplat', 'p3-block', 'p4-wild'] },
  { id: 'pinta', ch: 3, name: 'Pinnat', lead: 'Betoni juo, pelti valuttaa, tiilessä on saumat. Seinä kertoo, miten sitä maalataan.', wall: 'Raati etsii työtä, jossa seinän oma muoto on otettu mukaan kuvaan.', tech: ['feature'], crit: 'pinta',
    learn: ['p2-betoni', 'p3-pelti', 'p3-tiili'], drill: ['p3-tiilisauma', 'p4-kaari', 'p4-osat', 'p4-yovalo', 'p4-halkeamat'] },
  { id: 'valine', ch: 1, name: 'Välineet', lead: 'Teippi, pahvi, sapluuna, tela ja sivellin. Oikea väline säästää tunnin.', wall: 'Raati etsii maskattua reunaa, sapluunaa, telan pohjaa tai siveltimen viivaa.', tech: ['mask', 'stencil', 'roller', 'brush'],
    learn: ['p1-teippi', 'p1-pahvi'], drill: ['p5-tela-pohja', 'p5-sivellin', 'p3-sapluuna', 'p3-iltaraidat', 'p5-roller'] },
  { id: 'erikois', ch: 5, name: 'Erikoismaalit', lead: 'Kromi, neon ja candy. Jokainen vaatii oman pohjansa.', wall: 'Raati etsii kromia, neonia tai candya, joka on saanut oikean pohjan alleen.', tech: ['special', 'chrome', 'neon', 'candy'],
    learn: ['p4-kromi', 'p4-neon'], drill: ['p4-candy', 'p4-neonputki', 'p4-kaksoisvalotus'] },
  { id: 'sommittelu', ch: 4, name: 'Sommittelu', lead: 'Koko, paikka ja tyhjä tila. Se, mikä näkyy ensin ja mikä vasta lähempää.', wall: 'Raadin sommittelupisteet kertoo tämän: 7,5 tai enemmän hyväksytystä työstä.', tech: [], crit: 'sommittelu',
    learn: ['p1-seina', 'p3-piece', 'p3-varit'], drill: ['p4-luonnoksesta', 'p3-fullcolor', 'p4-rullalauta', 'p4-abstrakti'] },
];
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const SKILL_MAX = 3;
export const skillText = (id, level) => `${SKILL_BY_ID[id]?.name || id} ${level}`;
export const STAMPS = ['', 'Opit', 'Harjoittelit', 'Näytit seinällä'];
export const LESSON_PASS = 50, LESSON_AGAIN = 70, WALL_CRIT = 7.5;

// ---------- which lesson teaches which skills (a lesson can teach two or three) ----------
const MAP = {
  purkki: 'p1-ravistus p1-etaisyys p1-nopeus p1-capit p1-saato p1-tahtays p1-kallistus t-pisteet t-valuma t-kallistus t-kiilto p1-valumat p2-fatcap p3-budjetti p4-roiske p4-kello s-fatcap s-raw',
  viiva: 't-pysty t-vaaka t-ympyra t-skaari t-flare t-kflare t-pitka t-kaari-iso t-pysaytys p1-vaaka p1-pysty p1-kaaret p2-flare p2-kflare p2-oneliner p2-toistoseina p2-calli p4-wild s-oneliner s-kaikuviiva s-calli s-picho s-wild',
  taytto: 't-fill t-sekoitus p1-tayttö p1-valumat p2-dusting p2-throwup p2-throw2 p3-dub p3-needlefill p3-kimalle p3-tiili s-needlefill s-kimalle s-throw s-throw2l',
  fade: 't-hayvytys t-savy p1-hayvytys p3-fade p3-piece p3-sylinteri p3-sirpale p3-routa p4-reunavalo p4-kolmivari p5-revontulet s-fade s-sylinteri s-sirpale s-routa s-reunavalo s-piece s-revontulet',
  outline: 't-outline t-cutback t-tupla p2-hollow p2-hollow-luonnos p2-throwup p2-throw2 p2-cutback p2-kuplat p2-freestyle p3-rosoinen p3-piece p3-block p4-wildfull p5-sivellin s-hollow s-hollowl s-throw s-freestyle s-kuplat s-rosoinen s-wildfull s-silver',
  d3: 't-3d p3-3d-pudotus p3-3d-palikka p3-3d-persp p3-3d-2pp p3-3d-valo p3-3d-tyyli p3-kuutio p3-bevel p3-sylinteri p3-irtovarjo p3-varjokirjaimet p3-block p3-block-color p3-piece p4-anamorfinen p4-kolmivari s-block s-blockc s-3d-persp s-3d-2pp s-kuutio s-3d-valo s-bevel s-bevel-kulunut s-3d-tyyli s-anamorfinen s-sylinteri s-irtovarjo s-varjo',
  kirjain: 't-kirjain t-kirjainrytmi p2-anatomia p2-kallistus p2-tagi p2-aakkoset p2-oneliner p2-toistoseina p2-fatcap p2-sade p2-calli p2-oldenglish p2-throwup p2-kuplat p2-freestyle p3-block p3-dub p3-block-color p4-wild p4-wildfull p4-glitch p5-roller s-tagi s-oneliner s-kaikuviiva s-fatcap s-sade s-raw s-calli s-oldenglish s-picho s-block s-blockc s-dub s-wild s-wildfull s-glitch s-roller s-rollerblock s-anti',
  pinta: 'p2-betoni p3-pelti p3-tiilisauma p3-tiili p4-halkeamat p4-yovalo p4-kaari p4-osat s-tiili s-bevel-kulunut',
  valine: 'p1-teippi p1-pahvi p3-sapluuna p3-rasteri p3-sirpale p3-iltaraidat p3-pilvet p4-glitch p5-tela-pohja p5-revontulet p5-roller p5-sivellin p5-muraali s-rasteri s-iltaraidat s-pilvet s-glitch s-roller s-rollerblock s-revontulet s-muraali s-sirpale',
  erikois: 'p4-kromi p4-candy p4-neon p4-neonputki p4-kaksoisvalotus p3-iltaraidat s-silver s-neonputki s-kaksoisvalotus',
  sommittelu: 'p1-seina p3-varit p3-piece p3-fullcolor p3-pilvet p3-liekkitausta p4-rullalauta p4-hahmo p4-abstrakti p4-heijastus p4-osat p4-luonnoksesta p5-muraali s-ikoni-hymy s-ikoni-sydan s-ikoni-kruunu s-ikoni-tahti s-piece s-full s-liekki s-heijastus s-hahmo s-abstrakti s-muraali',
};
export const LESSON_SKILLS = {};
for (const [skill, ids] of Object.entries(MAP)) for (const id of ids.split(' ')) (LESSON_SKILLS[id] ||= []).push(skill);
LESSON_SKILLS.luonnos = ['sommittelu']; // a passed page of the sketchbook (mission type luonnos) teaches composition
export const skillsOfLesson = (id) => LESSON_SKILLS[id] || [];
// a shared wall (apurina) teaches only what the player painted: the skills of the lesson that show in the titles of those phases
const PHASE = {
  taytto: /fill|täyt|pohja|väri|pinta|kerro/i, d3: /3d|varjo|kylki|kyljet|syvyy/i, outline: /outline|reunaviiva|ääriviiva/i, fade: /häivy|fade|liuku|sävy/i,
  kirjain: /kirjain|kirjaim|luonnos|runko|rungot|tagi|sana/i, viiva: /viiva|veto|kaari|kaaret/i, valine: /teip|pahvi|sapluuna|tela|sivel|mask/i, sommittelu: /tausta|maisema|hahmo/i, erikois: /kromi|neon|candy|hehku/i,
};
export function skillsOfPhases(id, titles) { const all = skillsOfLesson(id), hit = all.filter((s) => PHASE[s] && titles.some((t) => PHASE[s].test(t))); return hit.length ? hit : all.slice(0, 1); }

// ---------- techniques the jury can see (docs/ura2-sopimus.md, section 6) ----------
// name = the word in "Raati haluaa nähdä: ...", miss = what to do next time, lesson = where it is practised (the first that exists)
export const TECH = {
  outline: { skill: 'outline', name: 'outline', miss: 'Outline jäi puuttumaan. Vedä fillin reunaan yksi tumma viiva loppuun asti.' },
  fade: { skill: 'fade', name: 'häivytys', miss: 'Häivytystä ei näkynyt. Sumuta värien raja kauempaa, pitkin ja kevyin vedoin.' },
  d3: { skill: 'd3', name: '3D', miss: '3D jäi puuttumaan. Tee kirjainten yhdelle puolelle tummempi kylki, joka kirjaimeen samaan suuntaan.' },
  highlight: { skill: 'purkki', name: 'valopisteet', miss: 'Valopisteitä ei näkynyt. Muutama vaalea veto kirjainten yläreunaan riittää.', lesson: ['t-kiilto', 't-pisteet'] },
  tilt: { skill: 'purkki', name: 'kallistettu veto', miss: 'Kallistettua vetoa ei näkynyt. Käännä purkki vinoon, niin toinen reuna jää teräväksi ja toinen pehmeäksi.', lesson: ['t-kallistus', 'p1-kallistus'] },
  mask: { skill: 'valine', name: 'maskattu reuna', miss: 'Maskattua reunaa ei löytynyt. Käytä teippiä tai pahvia edes yhteen terävään rajaan.', lesson: ['p1-teippi', 'p1-pahvi'] },
  stencil: { skill: 'valine', name: 'sapluuna', miss: 'Sapluunan jälkeä ei löytynyt. Se kuuluu tähän työhön.', lesson: ['p3-sapluuna'] },
  roller: { skill: 'valine', name: 'tela', miss: 'Telan jälki puuttui. Tee pohja telalla.', lesson: ['p5-tela-pohja'] },
  brush: { skill: 'valine', name: 'sivellin', miss: 'Siveltimen jälkeä ei löytynyt. Vedä edes ääriviiva siveltimellä.', lesson: ['p5-sivellin'] },
  special: { skill: 'erikois', name: 'erikoismaali', miss: 'Erikoismaalia ei näkynyt. Kromi, neon tai candy kelpaa.' },
  chrome: { skill: 'erikois', name: 'kromi', miss: 'Kromia ei näkynyt. Se pääsee oikeuksiinsa tasaisena pintana mustan outlinen sisällä.', lesson: ['p4-kromi'] },
  neon: { skill: 'erikois', name: 'neon', miss: 'Neonia ei näkynyt. Muista valkoinen pohja sen alle.', lesson: ['p4-neon'] },
  candy: { skill: 'erikois', name: 'candy', miss: 'Candya ei näkynyt. Se tarvitsee kirkkaan pohjan ja ohuita kerroksia.', lesson: ['p4-candy'] },
  caps3: { skill: 'purkki', name: 'kolme eri capia', miss: 'Kolmea eri capia ei löytynyt. Vaihda capia fillin, outlinen ja yksityiskohtien välissä.', lesson: ['p1-capit'] },
  drips: { skill: 'purkki', name: 'hallitut valumat', miss: 'Tahallisia valumia ei näkynyt. Pysäytä veto hetkeksi loppuun ja anna maalin lähteä.', lesson: ['t-valuma'] },
  clean: { skill: 'viiva', name: 'siisti jälki', miss: 'Jälki jäi sumuiseksi. Vie purkki lähemmäs ja vedä nopeammin.' },
  feature: { skill: 'pinta', name: 'seinän oma muoto', miss: 'Seinän oma muoto jäi käyttämättä. Ota putki, ikkuna tai halkeama mukaan kuvaan.', lesson: ['p4-osat'] },
  layers: { skill: 'taytto', name: 'kerrokset', miss: 'Kerroksia ei näkynyt. Maalaa ohuesti, odota hetki ja vedä toinen kerros päälle.' },
  letters: { skill: 'kirjain', name: 'selvät kirjaimet', miss: 'Kirjaimista ei saanut selvää. Isommat välit ja selvät rungot auttaa.' },
};
export const techList = (v) => (Array.isArray(v) ? v : [v]).filter((t) => TECH[t]);
export const techNames = (ids) => ids.map((t) => TECH[t]?.name || t).join(', ');

// the verdict of a wall job: jury, order, festival, jam, daily and style battle give it as res.verdict, some battles inside res.extra
export const verdictOf = (res) => (res && (res.verdict || res.extra?.verdict || res.extra?.vP)) || null;
// techniques of `want` that the verdict clearly lacks. No verdict, no tech or no such id: nothing is missing.
export function missingTech(want, verdict) { const t = verdict?.tech; return t && !verdict.refused ? techList(want).filter((id) => t[id] && t[id].ok === false) : []; }
// what a finished wall shows: { tech: [ids], skills: [ids] }
export function wallProof(verdict) {
  const out = { tech: [], skills: [] };
  if (!verdict || verdict.refused) return out;
  for (const id of Object.keys(TECH)) if (verdict.tech?.[id]?.ok) { out.tech.push(id); if (!out.skills.includes(TECH[id].skill)) out.skills.push(TECH[id].skill); }
  for (const s of SKILLS) if (s.crit && !out.skills.includes(s.id) && (verdict.criteria?.find((c) => c.id === s.crit)?.score ?? 0) >= WALL_CRIT) out.skills.push(s.id);
  return out;
}

// ---------- level rules ----------
// les = { lessonId: { best, n, d, s? } }: passed lessons, n = times passed, d = of those as practice, s = only these skills (a shared wall).
// Returns 0, 1 or 2 (a third level needs a wall).
export function levelFromLessons(skill, les) {
  let lessons = 0, passes = 0, drills = 0, again = false;
  for (const [id, r] of Object.entries(les || {})) {
    if (!r || !(r.s || skillsOfLesson(id)).includes(skill)) continue;
    lessons++; passes += r.n || 1; drills += r.d || 0;
    if ((r.n || 1) >= 2 && (r.best || 0) >= LESSON_AGAIN) again = true;
  }
  return !lessons ? 0 : lessons >= 2 || again || (drills && passes >= 2) ? 2 : 1;
}

// ---------- what to practise after a wall ----------
// the measured parts of a verdict (judging/jury.js, verdict.parts) -> { why: what the jury noticed, l: lessons that practise it (the first that exists) }
const P = (why, l) => ({ why, l: l.split(' ') });
export const PARTS = {
  edges: P('Reunat jäi pehmeiksi', 't-cutback p2-cutback p1-etaisyys'), solid: P('Täyttö jäi laikukkaaksi', 't-fill p1-tayttö'), smooth: P('Kaaret nykivät', 't-skaari p1-kaaret'), steady: P('Viivan leveys vaihteli', 't-vaaka t-pysty'),
  slant: P('Kirjaimet kallistui eri suuntiin', 'p2-kallistus t-kirjainrytmi'), spit: P('Purkki sylki pisaroita', 'p1-ravistus'), dry: P('Jälki jäi kuivaksi', 'p1-etaisyys'), drips: P('Valumia tuli liikaa', 'p1-valumat t-sekoitus'),
  overspray: P('Sumu levisi rajojen yli', 'p1-etaisyys p1-pahvi'), outline: P('Outline jäi kesken', 't-outline p2-hollow'), tilt: P('Kallistus jäi käyttämättä', 't-kallistus p1-kallistus'), tiltAll: P('Kallistus meni joka vetoon', 't-kallistus p1-kallistus'),
  still: P('Käsi pysähtyi vedon aikana', 't-pysaytys p1-nopeus'), long: P('Vedot jäi lyhyiksi', 't-pitka p2-oneliner'), distance: P('Etäisyys vaihteli', 'p1-etaisyys'), close: P('Purkki oli liian lähellä', 'p1-etaisyys'),
  contrast: P('Sävyt on liian lähellä toisiaan', 'p3-varit p3-fade'), wall: P('Väri hukkui seinään', 'p1-seina p3-varit'), harmony: P('Värit riiteli keskenään', 'p3-varit'), mud: P('Värit meni mudaksi', 't-hayvytys p1-hayvytys'), fade: P('Häivytys jäi rajaksi', 't-hayvytys p3-fade p1-hayvytys'),
  ncolors1: P('Yksi väri ei kantanut', 'p3-varit p1-hayvytys'), ncolors2: P('Kolmas väri puuttui', 'p3-varit p3-fade'), ncolors: P('Värejä oli liikaa', 'p3-varit'),
  size: P('Työ jäi pieneksi', 'p1-seina p3-piece'), sizeBig: P('Työ ei mahtunut seinälle', 'p1-seina'), margin: P('Reunoille ei jäänyt tilaa', 'p1-seina'), balance: P('Paino oli yhdellä puolella', 'p1-seina p3-piece'), clutter: P('Ympärille jäi roiskeita', 'p1-etaisyys'), density: P('Pinta jäi harvaksi', 'p1-seina t-fill'),
  variety: P('Sama ote joka vedossa', 'p1-capit p1-kallistus'), layers: P('Kerroksia oli vähän', 'p2-throwup p3-piece'), features: P('Seinän omat muodot jäi käyttämättä', 'p4-osat p3-tiilisauma'), fit: P('Pinta söi maalin', 'p2-betoni p2-dusting'), fitSmooth: P('Sileä pinta valutti', 'p3-pelti p1-valumat'),
};
const CRIT = { tekniikka: 'solid', muoto: 'smooth', flow: 'slant', vari: 'harmony', sommittelu: 'balance', omap: 'variety', pinta: 'fit' }; // an older verdict without parts: the weakest criterion
// the weakest parts of a verdict as lessons: [{ id, why }], worst first. has(id) tells if the lesson exists.
export function weakLessons(verdict, has, n = 2) {
  if (!verdict || verdict.refused) return [];
  const parts = verdict.parts ? Object.values(verdict.parts).flat().filter((p) => p && p.w > 0 && p.s < 6.5 && PARTS[p.k]).map((p) => ({ k: p.k, c: (10 - p.s) * p.w })) : (verdict.criteria || []).filter((c) => c.score < 6.5 && CRIT[c.id]).map((c) => ({ k: CRIT[c.id], c: 10 - c.score }));
  const out = [];
  for (const { k } of parts.sort((a, b) => b.c - a.c)) { const id = PARTS[k].l.find(has); if (id && !out.some((x) => x.id === id)) out.push({ id, why: PARTS[k].why }); if (out.length >= n) break; }
  return out;
}
