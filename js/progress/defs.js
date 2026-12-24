// Achievement definitions for Saavutukset (see achievements.js for the public API).
// Each entry: { id, cat, title, desc, icon, goal?, hidden?, val?(S, D), ext? }
//   cat    category id (CATS below)
//   icon   glyph name drawn by badge.js
//   goal   progress target; without it the achievement is a plain unlock
//   val    reads the running stats S and the derived data D (lessons, battles) and returns progress
//   ext    true = triggered by another module through unlock()/progress() (jam, tournament, daily, career)
//   hidden true = title and description stay secret until unlocked

export const CATS = [
  { id: 'purkki', name: 'Purkinhallinta', hue: '#ffe14d', shape: 'round' },
  { id: 'opetus', name: 'Oppipolku', hue: '#29e3ff', shape: 'star' },
  { id: 'tyylit', name: 'Tyylikoulu', hue: '#b8f05a', shape: 'hex' },
  { id: 'battle', name: 'Battlet', hue: '#ff2d95', shape: 'shield' },
  { id: 'tuomaristo', name: 'Tuomaristo', hue: '#ff8a1e', shape: 'burst' },
  { id: 'maali', name: 'Maali ja purkit', hue: '#9b7bff', shape: 'round' },
  { id: 'seinat', name: 'Seinät', hue: '#e2d09e', shape: 'tag' },
  { id: 'valumat', name: 'Valumat', hue: '#4ad6c3', shape: 'drop' },
  { id: 'sapluunat', name: 'Sapluunat', hue: '#f4f1ea', shape: 'hex' },
  { id: 'tyokalut', name: 'Työkalut', hue: '#ff7a3d', shape: 'tag' },
  { id: 'aika', name: 'Aika', hue: '#7fd1ff', shape: 'round' },
  { id: 'kisat', name: 'Jamit, kisat ja ura', hue: '#f5c518', shape: 'burst' },
];
export const CAT_BY_ID = Object.fromEntries(CATS.map((c) => [c.id, c]));

const n = (o, k) => (o && o[k]) || 0;
const keys = (o) => (o ? Object.keys(o).length : 0);

export const ACHIEVEMENTS = [
  // ---- can control ----
  { id: 'ravistaja', cat: 'purkki', icon: 'shake', title: 'Ravistaja', desc: 'Ravistele purkkeja yhteensä minuutin verran.', goal: 60, val: (S) => S.shakeS, fmt: 's' },
  { id: 'suutinlaakari', cat: 'purkki', icon: 'cap', title: 'Suutinlääkäri', desc: 'Puhdista tukkeutunut suutin viisi kertaa.', goal: 5, val: (S) => S.unclogs },
  { id: 'kaasua', cat: 'purkki', icon: 'can', title: 'Pelkkää kaasua', desc: 'Maalaa purkki tyhjäksi kesken vedon.', hidden: true, goal: 1, val: (S) => S.gasOuts },
  { id: 'nena_seinassa', cat: 'purkki', icon: 'dot', title: 'Nenä seinässä', desc: 'Vedä viiva alle 5 cm:n päästä seinästä.', goal: 1, val: (S) => S.close },
  { id: 'yhdella_vedolla', cat: 'purkki', icon: 'line', title: 'Yhdellä vedolla', desc: 'Yksi yhtenäinen veto, yli kolme metriä pitkä.', goal: 300, val: (S) => S.longest, fmt: 'cm' },
  { id: 'cap_kokoelma', cat: 'purkki', icon: 'cap', title: 'Cap-kokoelma', desc: 'Maalaa kahdeksalla eri capilla.', goal: 8, val: (S) => keys(S.capN) },
  { id: 'saataja', cat: 'purkki', icon: 'dial', title: 'Säätäjä', desc: 'Käytä säätö-capin kaikkia viittä asentoa.', goal: 5, val: (S) => keys(S.dial) },

  // ---- lessons ----
  { id: 'eka_tahti', cat: 'opetus', icon: 'star', title: 'Eka tähti', desc: 'Ansaitse ensimmäinen tähti tehtävästä.', goal: 1, val: (S, D) => D.stars },
  { id: 'tahtisade', cat: 'opetus', icon: 'star', title: 'Tähtisadetta', desc: 'Kerää 50 tähteä.', goal: 50, val: (S, D) => D.stars },
  { id: 'tahtitaivas', cat: 'opetus', icon: 'star', title: 'Tähtitaivas', desc: 'Kerää 150 tähteä.', goal: 150, val: (S, D) => D.stars },
  { id: 'taydet', cat: 'opetus', icon: 'star3', title: 'Täydet pisteet', desc: 'Kolme tähteä yhdestä tehtävästä.', goal: 1, val: (S, D) => D.three },
  { id: 'perfektionisti', cat: 'opetus', icon: 'star3', title: 'Perfektionisti', desc: 'Kolme tähteä kymmenestä tehtävästä.', goal: 10, val: (S, D) => D.three },
  { id: 'peruskoulu', cat: 'opetus', icon: 'book', title: 'Peruskoulu', desc: 'Läpäise oppipolun taso 1 kokonaan.', goal: 1, val: (S, D) => (D.levelDone[1] ? 1 : 0) },
  { id: 'keskitaso', cat: 'opetus', icon: 'book', title: 'Keskitaso', desc: 'Läpäise oppipolun taso 3 kokonaan.', goal: 1, val: (S, D) => (D.levelDone[3] ? 1 : 0) },
  { id: 'mestarikurssi', cat: 'opetus', icon: 'crown', title: 'Mestarikurssi', desc: 'Läpäise oppipolun taso 5 kokonaan.', goal: 1, val: (S, D) => (D.levelDone[5] ? 1 : 0) },

  // ---- styles ----
  { id: 'oma_kasiala', cat: 'tyylit', icon: 'tag', title: 'Oma käsiala', desc: 'Läpäise ensimmäinen tyylikoulun tehtävä.', goal: 1, val: (S, D) => D.styleDone },
  { id: 'monitaituri', cat: 'tyylit', icon: 'letters', title: 'Monitaituri', desc: 'Läpäise kymmenen tyylikoulun tehtävää.', goal: 10, val: (S, D) => D.styleDone },
  { id: 'joka_lajin', cat: 'tyylit', icon: 'letters', title: 'Joka lajin writer', desc: 'Läpäise tehtävä jokaisesta tyyliryhmästä.', goal: 6, val: (S, D) => D.styleGroups },
  { id: 'villi', cat: 'tyylit', icon: 'arrow', title: 'Villi', desc: 'Kaksi tähteä wildstyle-tehtävästä.', goal: 1, val: (S, D) => D.wild },

  // ---- battles ----
  { id: 'eka_battle', cat: 'battle', icon: 'vs', title: 'Ensimmäinen battle', desc: 'Käy yksi battle loppuun asti.', goal: 1, val: (S, D) => D.battles },
  { id: 'toy_kaatui', cat: 'battle', icon: 'fist', title: 'Toy kaatui', desc: 'Voita Toy-tason writer.', goal: 1, val: (S, D) => D.winRank[0] },
  { id: 'aloittelija_alas', cat: 'battle', icon: 'fist', title: 'Aloittelija alas', desc: 'Voita Aloittelija-tason writer.', goal: 1, val: (S, D) => D.winRank[1] },
  { id: 'writerien_joukossa', cat: 'battle', icon: 'fist', title: 'Writerien joukossa', desc: 'Voita Writer-tason writer.', goal: 1, val: (S, D) => D.winRank[2] },
  { id: 'kokeneen_kaataja', cat: 'battle', icon: 'trophy', title: 'Kokeneen kaataja', desc: 'Voita Kokenut-tason writer.', goal: 1, val: (S, D) => D.winRank[3] },
  { id: 'kuningasmurha', cat: 'battle', icon: 'crown', title: 'Kuningasmurha', desc: 'Voita King-tason writer.', goal: 1, val: (S, D) => D.winRank[4] },
  { id: 'kuuma_putki', cat: 'battle', icon: 'flame', title: 'Kuuma putki', desc: 'Voita kolme battlea putkeen.', goal: 3, val: (S, D) => D.bestStreak },
  { id: 'koko_kortteli', cat: 'battle', icon: 'trophy', title: 'Koko kortteli', desc: 'Voita jokainen writer ainakin kerran.', goal: 8, val: (S, D) => D.beaten },
  { id: 'pattitilanne', cat: 'battle', icon: 'vs', title: 'Pattitilanne', desc: 'Battle päättyy tasan.', hidden: true, goal: 1, val: (S, D) => D.draws },

  // ---- jury ----
  { id: 'tuomariston_edessa', cat: 'tuomaristo', icon: 'eye', title: 'Tuomariston edessä', desc: 'Saa tuomariston arvio työstäsi.', goal: 1, val: (S) => S.juries },
  { id: 'vahva_piece', cat: 'tuomaristo', icon: 'thumb', title: 'Vahva piece', desc: 'Tuomariston arvio 6,5 tai enemmän.', goal: 1, val: (S, D) => ((Math.max(S.juryBest, D.battleBest) >= 6.5) ? 1 : 0) },
  { id: 'burner', cat: 'tuomaristo', icon: 'flame', title: 'Burner', desc: 'Tuomariston arvio 8 tai enemmän.', goal: 1, val: (S, D) => ((Math.max(S.juryBest, D.battleBest) >= 8) ? 1 : 0) },
  { id: 'kingin_tasoa', cat: 'tuomaristo', icon: 'crown', title: 'Kingin tasoa', desc: 'Tuomariston arvio 9 tai enemmän.', goal: 1, val: (S, D) => ((Math.max(S.juryBest, D.battleBest) >= 9) ? 1 : 0) },
  { id: 'jamien_vakio', cat: 'tuomaristo', icon: 'eye', title: 'Jamien vakiokasvo', desc: 'Saa tuomariston arvio kymmenen kertaa.', goal: 10, val: (S) => S.juries },

  // ---- paint ----
  { id: 'eka_litra', cat: 'maali', icon: 'can', title: 'Ensimmäinen litra', desc: 'Maalaa yhteensä litra maalia.', goal: 1000, val: (S) => S.ml, fmt: 'ml' },
  { id: 'kymmenen_litraa', cat: 'maali', icon: 'can', title: 'Kymmenen litraa', desc: 'Maalaa yhteensä kymmenen litraa.', goal: 10000, val: (S) => S.ml, fmt: 'ml' },
  { id: 'maalitehdas', cat: 'maali', icon: 'cans', title: 'Maalitehdas', desc: 'Maalaa yhteensä 50 litraa.', goal: 50000, val: (S) => S.ml, fmt: 'ml' },
  { id: 'kymmenen_tyhjaa', cat: 'maali', icon: 'cans', title: 'Kymmenen tyhjää', desc: 'Tyhjennä kymmenen purkkia.', goal: 10, val: (S) => S.cans },
  { id: 'kierratyskeskus', cat: 'maali', icon: 'recycle', title: 'Kierrätyskeskus', desc: 'Tyhjennä sata purkkia.', goal: 100, val: (S) => S.cans },
  { id: 'sateenkaari', cat: 'maali', icon: 'rainbow', title: 'Sateenkaari', desc: 'Maalaa kolmellakymmenellä eri värillä.', goal: 30, val: (S) => keys(S.colN) },

  // ---- walls ----
  { id: 'eka_seina', cat: 'seinat', icon: 'wall', title: 'Eka seinä', desc: 'Maalaa seinään vähintään kymmenen vetoa.', goal: 1, val: (S) => S.walls },
  { id: 'hof_vakkari', cat: 'seinat', icon: 'wall', title: 'Hall of famen vakkari', desc: 'Maalaa kymmenen seinää.', goal: 10, val: (S) => S.walls },
  { id: 'joka_pinnalle', cat: 'seinat', icon: 'brick', title: 'Joka pinnalle', desc: 'Maalaa jokaiselle seinäpinnalle.', goal: 10, val: (S) => keys(S.surfaces) },
  { id: 'blackbookiin', cat: 'seinat', icon: 'book', title: 'Blackbookiin', desc: 'Tallenna teos blackbookiin.', goal: 1, val: (S) => S.saves },
  { id: 'paksu_blackbook', cat: 'seinat', icon: 'book', title: 'Paksu blackbook', desc: 'Tallenna 25 teosta.', goal: 25, val: (S) => S.saves },

  // ---- drips ----
  { id: 'eka_valuma', cat: 'valumat', icon: 'drip', title: 'Ensimmäinen valuma', desc: 'Purkki valuu ensimmäisen kerran.', goal: 1, val: (S) => S.drips },
  { id: 'tahallaan', cat: 'valumat', icon: 'drip', title: 'Tahallaan', desc: 'Tee tahallinen valuma: pidä purkkia paikallaan.', goal: 1, val: (S) => S.dripsInt },
  { id: 'valumataiteilija', cat: 'valumat', icon: 'drips', title: 'Valumataiteilija', desc: 'Tee 25 tahallista valumaa.', goal: 25, val: (S) => S.dripsInt },
  { id: 'vuotava_purkki', cat: 'valumat', icon: 'drips', title: 'Vuotava purkki', desc: 'Sata vahinkovalumaa. Rauhallisemmin!', hidden: true, goal: 100, val: (S) => Math.max(0, S.drips - S.dripsInt) },

  // ---- stencils ----
  { id: 'leikkuupoyta', cat: 'sapluunat', icon: 'knife', title: 'Leikkuupöytä', desc: 'Leikkaa oma sapluuna.', goal: 1, val: (S) => keys(S.stencils) },
  { id: 'sapluunatehdas', cat: 'sapluunat', icon: 'stencil', title: 'Sapluunatehdas', desc: 'Leikkaa kymmenen omaa sapluunaa.', goal: 10, val: (S) => keys(S.stencils) },
  { id: 'lapi_reiasta', cat: 'sapluunat', icon: 'stencil', title: 'Läpi reiästä', desc: 'Maalaa sapluunan läpi 20 vetoa.', goal: 20, val: (S) => S.stencilSprays },

  // ---- tools ----
  { id: 'telamies', cat: 'tyokalut', icon: 'roller', title: 'Telamies', desc: 'Vedä telalla 25 kertaa.', goal: 25, val: (S) => n(S.tools, 'roller') },
  { id: 'pensselisankari', cat: 'tyokalut', icon: 'brush', title: 'Pensselisankari', desc: 'Vedä siveltimellä 25 kertaa.', goal: 25, val: (S) => n(S.tools, 'brush') },
  { id: 'tarraterrori', cat: 'tyokalut', icon: 'sticker', title: 'Tarraterrori', desc: 'Lätkäise 50 tarraa.', goal: 50, val: (S) => n(S.tools, 'sticker') },
  { id: 'liisterikasi', cat: 'tyokalut', icon: 'paste', title: 'Liisterikäsi', desc: 'Liimaa juliste wheat pastella.', goal: 1, val: (S) => n(S.tools, 'paste') },
  { id: 'koko_pakki', cat: 'tyokalut', icon: 'kit', title: 'Koko pakki', desc: 'Käytä purkkia, telaa, sivellintä, tarraa ja liisteriä.', goal: 5, val: (S) => keys(S.tools) },

  // ---- time ----
  { id: 'tunti_seinalla', cat: 'aika', icon: 'clock', title: 'Tunti seinällä', desc: 'Pelaa yhteensä tunti.', goal: 3600, val: (S) => S.playS, fmt: 'h' },
  { id: 'seinan_asukas', cat: 'aika', icon: 'clock', title: 'Seinän asukas', desc: 'Pelaa yhteensä kymmenen tuntia.', goal: 36000, val: (S) => S.playS, fmt: 'h' },
  { id: 'viikon_putki', cat: 'aika', icon: 'calendar', title: 'Viikon session', desc: 'Maalaa seitsemänä eri päivänä.', goal: 7, val: (S) => keys(S.days) },
  { id: 'yovuoro', cat: 'aika', icon: 'moon', title: 'Yövuoro', desc: 'Maalaa keskellä yötä, kello 0–4.', hidden: true, goal: 1, val: (S) => S.night },

  // ---- jams, tournaments, daily battle and career (triggered by those modules) ----
  { id: 'jamikarpanen', cat: 'kisat', icon: 'crew', title: 'Jamikärpänen', desc: 'Maalaa jamissa muiden writerien kanssa.', ext: true },
  { id: 'jamin_kingi', cat: 'kisat', icon: 'crown', title: 'Jamin kingi', desc: 'Voita jami.', ext: true },
  { id: 'turnausmestari', cat: 'kisat', icon: 'trophy', title: 'Turnausmestari', desc: 'Voita turnaus.', ext: true },
  { id: 'paivan_haaste', cat: 'kisat', icon: 'calendar', title: 'Päivän haaste', desc: 'Pelaa päivän battle.', ext: true },
  { id: 'joka_paiva', cat: 'kisat', icon: 'flame', title: 'Joka päivä seinällä', desc: 'Päivän battle seitsemänä päivänä putkeen.', goal: 7, ext: true },
  { id: 'nousukiito', cat: 'kisat', icon: 'arrow', title: 'Nousukiito', desc: 'Nouse uralla seuraavalle tasolle.', ext: true },
  { id: 'legenda', cat: 'kisat', icon: 'crown', title: 'Legenda', desc: 'Nouse uran huipulle.', hidden: true, ext: true },
];
export const BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
