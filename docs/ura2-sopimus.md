# Urapolku 2: story bible and working contract

The one document every builder follows. Code is the truth for APIs (file names are given); this file is the truth for the story, names, flags, numbers and who owns what. Player text is Finnish, this document is English.

## 1. The idea in five lines
You start as a toy in Haarala with one black can and end as King of Kivisatama. Chapters 1–3 are shared. In chapter 4 the player stands at **Risteys** and picks one of four routes. The route changes the people, the missions, the lines and the ending. **What the city does with your name depends on what you did with other people's names.** That is the theme. Everything the player does on the way teaches painting for real.

Motifs to return to: **Monday** (the city buffs the tunnel), **Raami's bad coffee**, **the left edge** (Tuisku always paints there), **keys** (Kerttu's tower keys, Raami's school keys), Raami's third rule **"toisen työn päälle ei mennä"**.

## 2. Shape
- **Trunk:** every mission that existed before stays on every route. Never remove or replace one. Old lines stay; new ones are variants beside them.
- **Chapters 1–3** shared: `c2-v1` Maanantain valinta, `c3-05` Hallan tarjous (choice), `c3-06` crew.
- **Chapter 4:** `c4-00` Risteys sets `career.d.route` for good.
- **Chapters 4–6:** the route has its own missions and one **key mission** per chapter (`r?-4-k`, `r?-5-k`, `r?-6-k`). The chapter finale waits for it (`requires.routeKey`).
- **Chapter 6:** `c6-v1` Toinen kylki, then the tower (King trial).
- **Chapter 7:** the route's last missions and `r?-7-k`, which requires `c7-08` and gives `reward: { ending: true }`.
- **Side layers for everyone:** six district chains, learning missions, rank trials and rank gigs, secrets, dailies.

### Routes (js/career/data/risteys.js)
| id | Name | People | What is at stake | Midpoint choice (ch 5) | Ending |
|---|---|---|---|---|---|
| `crew` | Crewin tie | @crew (Kajo, Tilda or Ruusu), Tuisku, Jonna, against Sora of Harmaa Linja (HLN) | HLN books every wall in the city calendar and leaves them blank. Tuisku is moving away and has not told anyone. | `rc-5-v` Vieras kontti: give HLN a place in your own jam? flag `hlnPaikka: 'jaettu' \| 'kielletty'` | `crew` Crewin kruunu |
| `muraali` | Muralistin tie | Mirja, Leena Hiekkala, Pirkko, Sanni, against Riina Varis of Seinäpalvelu Varis | Who drew it. Varis wins on price and copies your sketch. Dated blackbook pages prove it. | `rm-5-v` Kenen luonnos: flag `varisRatkaisu: 'haastettu' \| 'opetettu'` | `muraali` Kaupungin käsiala |
| `valo` | Valojen tie | Aaro, your sponsor, Rasmus Hovi of Kide Colors | Whose name is on the wall. One small request more every time. | `rv-5-v` Logon paikka: flag `hoviLogo: 'kylla' \| 'ei'` | `valo` Valon nimi, or `kultainen` Kultainen häkki |
| `puhdas` | Tunnelin tie | Halla, Utu, Myrsky, Kiisu, against councillor Esko Sillankorva | The tunnel loses its status as a legal wall and gets ad screens. | `rp-5-v` Kesäsopu: tunnel open only in summer? flag `tunneliSopu: 'kesa' \| 'ei'` | `tunneli` Tunnelin vartija |

- **Valo, chapter 6, the big one:** `rv-6-v` Palomuurin kampanja. Hovi asks you to paint over Halla's four-year-old legal piece. The owner allows it, so it is legal, but it breaks Raami's rule. `paalleMaalattu: true` (big money, halla −5, raami −2) or `eiPaalle: true` (halla +2, raami +1).
- **Any route:** `rel.halla >= 8` and `hallaKutsuttu` (from `c6-v1`) and not `paalleMaalattu` gives `kaksi` Kaksi kuningasta.
- **Secret:** `kerros` Ensimmäinen kerros (flag `ensimmainenKerros`): Raami and Tähkä were once the duo Haaralan Höyry. Raami painted the first piece of the tower, Tähkä won the wall fairly and painted over it. They have not spoken since. The player, Raami and Tähkä paint the first layer again from Kerttu's photo, and Raami gives the school keys. It needs one ending already seen, all five `raamiTag_1..5`, raami ≥ 7 and Napin paluu. The game never says any of this.

### District chains (seven missions each, `chain:` id, lane sivu)
`nappi` Napin paluu (Haarala, ch 2–4): Nappi quit after losing; you get him painting again, he becomes the school's assistant, flag `nappiPalasi`. `tagi` Buffaamaton tagi (Ratavarsi, ch 2–5): one tunnel tag nobody ever buffs, Leena Hiekkala's archive, the 1996 permit, flag `tagiRatkesi`. `kontti` Kontin vastaus (Satama, ch 3–6): your container comes back with an answer from across the sea by **Ulappa** (new npc, id `ulappa`), each answer teaches a style, flag `ulappaVastasi`. `runot` Pirkon runot (Tehdas, ch 4–6): letters for poems, flag `pirkonKirja`. `telineet` Telineiden takana (Torikatu, ch 5–6): Halla built the festival rigs and never got the main wall, up to halla +3, flag `hallaTelineet`. `valokuvat` Kertun valokuvat (Vesitorninmäki, ch 6–7): the history of the tower, the last photo is the first piece from 1996, flag `kertunKuva`.

### Flags already used (read them, set them only where listed)
`haaralaKing` c1-13, `tunneliSeina hallaNakee` c2-finale, `hallaTarjous: 'ei'|'kylla'|'vierekkain'` and `nimeton` c3-05, `satamaPaakontti` c3-finale, `hallaRespect` c3-15, `crew_<id>` c3-06, `sponsorNo_<mission>` sopimus, `myrskyAlly` c4-15, `panimoSeina` c4-finale, `hallaLiittolainen` c5-15, `valofestivaali` c5-finale, `tahkanSalaisuus` c6-07, `torniYksin|hallaKutsuttu|raamiKutsuttu` c6-v1, `vesitorniKing` c6-finale, `oppilas` c7-02, `kaupunginMuraali` c7-08. New flags: name them in Finnish camelCase and list them in your report.

### Relationships
`career.rel(id)`, −5…10, hidden numbers. Start: raami 3, halla −2, myrsky −1, others 0. `crew` is the whole crew. Words for the player: 7+ "Luottaa sinuun", 3–6 "Kunnioittaa", −1…2 "Tuntee sinut", under −1 "Kylmä". A normal mission moves one person by 1, a big moment by 2, a betrayal by −3…−5. Halla over the whole game: about +10 possible without the route, so `kaksi` needs care, not grinding.

## 3. Data format
`js/career/missions.js` (top comment) has every mission field, `js/career/cond.js` every condition key, `js/career/effects.js` every effect, `js/career/text.js` variants and tokens, `js/career/types/valinta.js` the choice format. Examples to copy: `data/risteys.js`, `c2-v1` in `data/chapter2.js`, `c3-05` in `data/chapter3.js`.
```js
{ id: 'rc-4-2', chapter: 4, route: 'crew', type: 'jam', title: 'Varattu, varattu, varattu', giver: '@crew', district: 'satama', spot: 'satama-kontti',
  brief: '…', intro: [['@crew', '…'], ['kajo', '…', { crew: 'yovuoro' }]], win: […], lose: […],
  requires: { missions: ['rc-4-1'], when: { rel: { crew: 2 } }, why: 'Crew ei vielä luota sinuun' },
  skills: { outline: 2 }, params: { … }, constraints: { … }, estimateCans: [2, 4],
  reward: { money: 90, rep: 28, rel: { crew: 1 } }, penalty: { money: 20, rep: 8 } }
```
- `giver: '@crew'` and `['@crew', '…']` speak as the leader of the player's own crew. Write one shared line and add a conditional line per crew when the voice matters.
- **Never soft-lock.** Every route must reach its ending with the worst relationships and every choice. Gate extras with `rel`, not keys. Key missions and trials have no money gate and can be retried.
- Consequences are visible: at least every third mission of a route has a line, variant or option that reads an earlier choice, flag, crew, sponsor or relationship.

### Text rules
Spoken, warm, dry Finnish (mä, sä). Intro 2–4 lines, win 1–3, lose 1–2, scenes 4–9 lines, one or two sentences per line, at most about 180 characters. **No long dashes, no arrows, no English** (say luvallinen seinä, liisterijuliste, kunniagalleria). Numbers in words when spoken. Titles 1–4 words and unique. No real people, crews, brands or cities. Only permitted walls, commissions, jams and festivals; never trains in traffic, trespassing or painting over someone as a reward. Do not explain the mechanics in dialogue; the brief and goals do that. Someone should be able to laugh once per mission or feel something once per mission.

**Voices.** Raami: dry, short, says the truth sideways, coffee. Halla: few words, exact, never an exclamation mark. Kiisu: fast, laughs, exclamation marks. Myrsky: grand, weather and arrows. Tähkä: calm, a tired king, slightly ironic. Mirja: official but warm, folders and deadlines. Aaro: excited, talks about light. Jonna: practical, lists, coffee cups. Kajo: quiet, nights, thermos. Tilda: colours as food. Ruusu: a carpenter, counts everything. Kerttu: utility worker humour, keys and permits. Pilkku: fourteen, says everything at once. Nappi: loud when scared. Sanni: patient, kind, tired. Pirkko: quotes nobody has said. Sora: polite and flat, sentences like calendar entries. Riina Varis: prices and schedules, not evil, in a hurry. Hovi: charming, first names, "ihan pikkujuttu". Sillankorva: council language, passive voice. Tuisku: shy jokes, never says goodbye.

## 4. Ids and files
| Prefix | Content | File |
|---|---|---|
| `c1`–`c7`, `c?-v?` | trunk and its variants | data/chapter1–7.js |
| `rc-` `rm-` `rv-` `rp-` | routes | data/reitti-crew, -muraali, -valo, -puhdas |
| `op-` / `oq-` | learning ch 1–3 / ch 4–7, lane `oppi` | data/oppi13, oppi47 |
| `sk-nappi-` `sk-tagi-` `sk-kontti-` | chains A | data/ketju-a |
| `sk-runot-` `sk-telineet-` `sk-valokuvat-` | chains B | data/ketju-b |
| `arvo-n`, `ar-` | trials, rank gigs | data/arvot, career/ranks |
| `lo-` | epilogue, endings, New Game+ | data/loput, career/endings |
| `ss-` | hidden missions | secrets/* |
Route missions: `rc-4-1`, `rc-4-2` … and `rc-4-k`. Only touch files of your own area; the hooks below exist so that you do not need others.

## 5. Hooks (use these instead of editing shared files)
- **Missions:** `registerMissions`, `registerMissionType`, `registerStatus(fn)`, `registerPayMod(fn)` (bonus lines on the result), `registerCheck(key, { describe, check })` (extra rules in `constraints` or `params`), `laneOf(m)`.
- **Conditions and effects:** `registerCond(key, test, why)`, `registerEffect(key, fn)`.
- **Screens:** `onBrief(fn)`, `onResultView(fn)` in ui.js, `hub.onRender(fn)`, `SHOP_TABS.push(tab)` in shop.js, `registerTab(tab)` in notebook.js (orders: 10 Taidot, 20 Ihmiset, 30 Reitti, 40 Kokoelmat, 50 Löydöt, 60 Merkinnät), `registerEndingView(fn)` in story.js, `setSecretToast(fn)` in secrets/registry.js.
- **Career events:** `onCareer((career) => career.on('result' | 'rank' | 'step' | 'trial' | 'rel' | 'route' | 'pick' | 'skill' | 'secret' | 'coll' | 'count' | 'chapter' | 'ending' …, fn))`. `result` gives `out` with `m, ok, money, rep, bonus, fx, opened (ids opened by this result), res.verdict`.
- **Systems** export `init(app, hub, actions)` and are already listed in `career/plugins.js`.
- **State:** your system keeps its data under its own key: `d.skills`, `d.studio`, `d.clock`, `d.rivals`, `d.coll`, `d.streak`, `d.secrets`, `d.steps` (all exist). Over all careers: `career/meta.js`.
- **Tests:** `app.ura.debug`: `newCareer, give(money, rep, { trials }), complete(...ids), route(id), choose(missionId, optionId), effects(fx), start(id), examAuto(), snapshot()`.

## 6. New mission types (career/types)
- `valinta`: done, see the file.
- `mentori`: a lesson with a person. `params: { lesson, minScore: 60–70, note: 'one line for the notebook', skill: { fade: 1 } }`. No fee, no penalty; under the bar the mentor says what to fix and it stays open. School cans.
- `apurina`: you work on someone else's wall. Same params plus `with: writerId`: the mentor paints the first or last phases, the player the rest. If the lesson has too few phases it behaves like mentori.
- `harjoitus`: a drill for warm-up. `params: { lessons: [ids] | lesson, min: 6 }`, repeatable, tiny pay, best result remembered.
- `params.prove: ['outline', 'fade', …]` on jury, tilaus, jam, battle: techniques that must be seen in the work. Ids: outline, fade, d3, highlight, tilt, mask, stencil, roller, brush, special, chrome, neon, candy, caps3, drips, clean, feature, layers, letters. They read `verdict.tech[id] = { ok, v }`; a missing `tech` never fails anyone.

## 7. Skills and the teaching spine
Skill ids: purkki, viiva, taytto, fade, outline, d3, kirjain, pinta, valine, erikois, sommittelu; levels 1–3. Level 1 = a mentor or exam passed, 2 = practice and a second lesson, 3 = proven on a real wall. What each chapter teaches (lesson ids in /home/user/agent-ref.md):
- **1 Toy:** can control, straight lines, even fill, tag. **2 Aloittelija:** flare, tilt, outline, hollow, bubble and two-colour throw-up, cutback. **3 Nouseva:** drop shadow and 3D, fade, dub, block letters, container metal. **4 Writer:** full piece, block 3D, roller, brush, budgets, client colours. **5 Kokenut:** neon, chrome, candy, murals, night walls, perspective. **6 Mestari:** wildstyle, three-colour light, curved walls, wall features, sketch to wall. **7 King:** own style and teaching others.
- `skills: { fade: 2 }` on a mission is advice in the brief. `requires.skills` is a gate and allowed only on side, learning and rank gigs.

## 8. Numbers
- **Ranks:** 0, 350, 1000, 2200, 3700, 5200, 6600 rep and a passed trial (`arvo-1`…`arvo-5`, King = `c6-finale`). Three steps per rank, King I–V every 1500. Old saves are moved once.
- **New content, reward at the minimum score** (the best result gives +40 %):

| Chapter | money | rep | jury bar | time |
|---|---|---|---|---|
| 1 | 10–20 | 6–10 | 4–4.8 | 10–14 min |
| 2 | 20–45 | 10–18 | 4.8–5.5 | 12–16 |
| 3 | 35–75 | 15–28 | 5.5–6 | 14–18 |
| 4 | 60–150 | 20–35 | 6–6.5 | 16–24 |
| 5 | 90–220 | 25–42 | 6.5–7 | 18–28 |
| 6 | 100–260 | 28–50 | 7–7.5 | 20–30 |
| 7 | 120–250 | 30–50 | 7–8 | 20–40 |

  Learning, story and choice missions are at the low end or below (0–30 €, 5–20 rep). Penalty about 25 % money and 30 % rep.
- **Hours per run** (uracheck counts them): one route ≥ 9 h (32–36 missions), chains A and B ≥ 5.5 h each, learning 5.5 h + 6.5 h, rank gigs ≥ 7 h, epilogue and endings ≥ 2 h, secrets ≥ 2 h. Together a run grows by about 40 h.
- **Mix:** per ten route missions about 3–4 jury or tilaus, 1–2 battle, 1 jam, turnaus or festari, 1 luonnos, 1 choice, 1–2 tarina, 1–2 mentori or apurina. Never three of the same type in a row. Use every type and many walls.

## 9. Who owns what
Render: `render/compositor.js`, `render/gl-compositor.js` (kiilto); `paint/*` (moottori); wall files in `surfaces/` (seinat). Speed: `render/view.js`, `main.js` (nakyma); `surfaces/index.js`, `surfaces/worker.js`, `ui/menubg.js`, undo in `app.js` (taustat); storage, fonts, thumbnails, autosave (tallennus). Judging: `judging/metrics.js`, `judging/jury.js`, `judging/techsignals.js` (tuomaristo); `judging/bank.js`, `ui/jury-panel.js`, `css/palaute.css` (palaute); `rivals/*`, `compete/*` (writerit). Lessons: `packs/harjoitteet.js` + check `budget` (harjoitteet), `packs/taitavat.js` + check `feature` (taitavat). UI: base css, index.html, panels, menu, lesson card, help (ui); `career/hub.js, ui.js, shop.js, map.js, beltpick.js, notebook.js, choice.js, polish.js`, `css/ura.css, urad.css, ura2.css` (uraui). Systems: `economy.js, talous.js, types/sopimus.js, css/ura-talous.css` (talous); `skills.js, taidot.js, types/mentori, apurina, harjoitus, css/ura-taidot.css` (taidot); `clock.js, rivalmem.js, collections.js, streak.js, people.js, css/ura-kaupunki.css` (kello). Content: one file per builder as in section 4; `endings.js, css/ura-tarina.css` (loput); `ranks.js, css/ura-arvot.css` (arvot). Secrets: `secrets/registry.js, detect.js, rumours.js, book.js, css/salaisuudet.css` (salat), `paikat.js` (paikat), `maalit.js` (maalit). `missions.js`, `state.js`, `cond.js`, `effects.js`, `text.js`, `story.js`, `meta.js`, `plugins.js` and `data/index.js` belong to the lead: use the hooks, and if something is truly missing add the smallest hook and say so.

## 10. Interfaces between builders
- **Jury:** `verdict()` returns `parts: { criterion: [{ k, s, w, v }] }` (every measured part, s 1–10) and `tech: { outline: { ok, v }, … }` from `judging/techsignals.js` (tuomaristo). The words come from `commentFor()` and the tastes from `tasteOf()` in `judging/bank.js` (palaute). `judging/context.js` tells the jury about a running career mission: `{ letters: { word }, career, previous, bar }` (tuomaristo); battles pass the same context for the player's half (writerit).
- **Proof:** `params.prove` is checked through `registerCheck('prove')` (taidot) and reads `verdict.tech`.
- **Lesson checks** in `lessons/grade.js`: `budget` (harjoitteet) and `feature` (taitavat).
- **New lesson ids others may use:** drills `t-outline`, `t-hayvytys`, `t-3d`, `t-cutback`, `t-pitka`, `t-kiilto` (harjoitteet); `p1-seina`, `p2-betoni`, `p3-pelti`, `p3-tiilisauma`, `p3-varit`, `p3-budjetti`, `p4-yovalo`, `p4-kolmivari`, `p4-kaari`, `p4-osat`, `p4-luonnoksesta`, `p4-kello` (taitavat). They exist only after the merge. A learning mission that wants one before that names it in `params.lesson2` and an existing lesson in `params.lesson`; the skills system uses `lesson2` when the lesson exists.
- **New walls** `kellari` and `majakka` belong to the secrets (paikat). Nobody else uses them.
- **Harmaa Linja does not paint itself.** It hires the writers `taiga` and `rautio`; use them as its battle rivals.
- **Tools:** `tools/uracheck.mjs` (data), `tools/keikkatesti.mjs` (missions in the real game).
