// Mission type 'sopimus' (builder D): a sponsor deal. The player signs one of
// the offered sponsors or declines. At most two deals per career.
//   params: { sponsors: ['routa', 'hohka'] } (default: every sponsor the rank allows)
// Perks: price mods (registerPriceMod), cap life (career.capLifeMul, Hohka),
// double emulsion (career.potMul, Kaira), a kit at signing and at each chapter start.
// Duty (talous): two jobs per chapter for each sponsor. A job counts when the wall shows their things (DUTY.test), when it is
// their event (DUTY.types) or when the mission says sponsor: '<id>'. Dailies and replays count too, so it can always be done.
// Missing it pauses the discount and the kit and brings a dry letter; two jobs in the new chapter bring them back at once.
// Without sponsors the player is independent: a shop discount from Raami's friend and a little more reputation.
// Data: d.duty = { from: chapter, jobs: { id: { chapter: n } }, off: { id: chapter }, mail: [{ id, kind }] }
import { registerMissionType, registerPayMod } from '../missions.js';
import { SPONSORS } from '../world.js';
import { registerPriceMod, RANKS } from '../economy.js';
import { Career, onCareer } from '../state.js';
import { choose } from '../choice.js';
import { COLOR_BY_ID } from '../../data/palette.js';

export const MAX_SPONSORS = 2;
export const OBLIGATION = 2;
const has = (career, id) => (career.d.sponsors || []).includes(id);
const MATTE = new Set(['matte', 'gloss']), SPECIAL = new Set(['neon', 'chrome', 'candy']);

// ---------- the duty ----------
// what each brand wants to see: say = one line for the contract and the brief, short = for the hub
const family = (...f) => (u) => u.colors.some((c) => f.includes(COLOR_BY_ID[c]?.family));
export const DUTY = {
  routa: { say: 'Seinällä on sinistä tai turkoosia, tai työ on jami.', short: 'sinistä seinälle tai jami', types: ['jam'], test: family('Sininen', 'Turkoosi') },
  hohka: { say: 'Samassa työssä on vähintään kolme eri capia, tai työ on turnaus tai tyylibattle.', short: 'kolme eri capia samaan työhön', types: ['turnaus', 'tyyli'], test: (u) => u.caps.length >= 3 },
  kide: { say: 'Seinällä on neonia, kromia tai candya, tai työ on festivaalilla.', short: 'neonia, kromia tai candya', types: ['festari'], test: family('Neon', 'Metalli', 'Candy') },
  kaira: { say: 'Työssä on käytetty telaa, sivellintä, teippiä, pahvia tai sapluunaa.', short: 'telaa, sivellintä, teippiä tai sapluunaa', types: [], test: (u) => u.kinds.some((k) => ['roller', 'brush', 'tape', 'card', 'stencil'].includes(k)) },
};
export const dutyData = (career) => { const d = (career.d.duty ||= { from: career.d.chapter }); d.jobs ||= {}; d.off ||= {}; d.mail ||= []; return d; }; // an old save starts counting from its next chapter
// what was used on the wall: colours, caps and tools (stroke kinds and the masks in place)
export function usedIn(run) {
  const app = run?.ctx?.app, st = app?.stats, log = app?.slog?.active || [];
  return { colors: run?.colors || [...(st?.colors || [])], caps: [...(st?.caps || [])], kinds: [...new Set(log.flatMap((s) => [s.kind, ...(s.masks || [])]))] };
}
export const counts = (id, m, used) => m.sponsor === id || !!DUTY[id]?.types.includes(m.type) || !!DUTY[id]?.test({ colors: [], caps: [], kinds: [], ...used });
export const paused = (career, id) => !!career.d.duty?.off?.[id];
// a passed job: count it for every sponsor it serves; the second one of a chapter brings a paused discount back
export function noteJob(career, m, used) {
  const d = dutyData(career), ch = career.d.chapter, got = [];
  for (const id of career.d.sponsors || []) {
    if (!counts(id, m, used)) continue;
    const j = (d.jobs[id] ||= {}); j[ch] = (j[ch] || 0) + 1; got.push({ id, done: j[ch], need: OBLIGATION });
    if (d.off[id] && j[ch] >= OBLIGATION) { delete d.off[id]; d.mail = d.mail.filter((x) => x.id !== id); d.mail.push({ id, kind: 'back' }); career.log('info', 0, `${SPONSORS[id]?.name || id}: alennus palasi`); career.emit('sponsorBack', { id }); }
  }
  return got;
}
// the duty of a chapter; the chapter of the signing asks for nothing
export function obligation(career, id, chapter = career.d.chapter) {
  const free = (career.d.sponsorAt?.[id] ?? chapter) >= chapter || (career.d.duty?.from ?? 0) >= chapter;
  return { done: career.d.duty?.jobs?.[id]?.[chapter] || 0, need: free ? 0 : OBLIGATION };
}
// one line per sponsor for the hub and the notebook
export function dutyLines(career) {
  return (career.d.sponsors || []).map((id) => {
    const o = obligation(career, id), off = paused(career, id), n = Math.min(o.done, OBLIGATION);
    return { id, name: SPONSORS[id]?.name || id, color: SPONSORS[id]?.color, ...o, off, ok: !off && o.done >= o.need,
      text: off ? `alennus tauolla, ${n}/${OBLIGATION} työtä` : !o.need ? 'sopimus alkoi tässä luvussa' : o.done >= o.need ? `luvun työt tehty ${n}/${OBLIGATION}` : `${n}/${OBLIGATION} työtä tässä luvussa`, say: DUTY[id]?.say || '', short: DUTY[id]?.short || '' };
  });
}

// ---------- without a sponsor ----------
export const INDEPENDENT = { off: 0.07, rep: 0.06 };
// said no to an offer and has no deal: Raami's friend at Purkkipiste keeps a shelf for these
export const independent = (career) => !(career.d.sponsors || []).length && Object.keys(career.d.flags || {}).some((k) => k.startsWith('sponsorNo_') && career.d.flags[k]);
export let counted = []; // what the last passed job counted for, shown on its result
registerPayMod((career, m, { run, rep }) => {
  counted = []; if (!run?.h?.usesBelt) return null;
  counted = noteJob(career, m, usedIn(run)); // counted here, because the chapter can change right after the pay
  return independent(career) && rep >= 8 ? { label: 'Oma nimi, ei logoja:', money: 0, rep: Math.max(1, Math.round(rep * INDEPENDENT.rep)) } : null;
});

// price perks
registerPriceMod((career, q) => {
  let p = q.price; const on = (id) => has(career, id) && !paused(career, id);
  if (q.kind === 'can' && MATTE.has(q.line) && on('routa')) p *= 0.85;
  if (q.kind === 'cap' && on('hohka')) p *= 0.5;
  if (q.kind === 'can' && SPECIAL.has(q.line) && on('kide')) p *= 0.8;
  if (q.kind === 'tool' && on('kaira')) p *= 0.75;
  if (q.kind !== 'cap' && independent(career)) p *= 1 - INDEPENDENT.off;
  return p;
});
// Hohka: caps last 25 % longer; Kaira: emulsion pots come double. An explicit value set on the career wins.
const perkProp = (name, fn) => Object.defineProperty(Career.prototype, name, { configurable: true, get() { return this[`_${name}`] ?? fn(this); }, set(v) { this[`_${name}`] = v; } });
perkProp('capLifeMul', (c) => (has(c, 'hohka') ? 1.25 : 1));
perkProp('potMul', (c) => (has(c, 'kaira') ? 2 : 1));

// kits: at signing and at the start of each chapter
export const KITS = {
  routa: { cans: [['g0', 'matte', 1], ['g7', 'matte', 1], ['c102', 'matte', 1], ['c110', 'matte', 1], ['c126', 'matte', 1], ['c138', 'matte', 1]], txt: '6 mattapurkkia' },
  hohka: { caps: [['skinny', 2], ['nyfat', 2]], txt: '2 skinny- ja 2 fat-capia' },
  kide: { cans: [['n0', 'neon', 1], ['n2', 'neon', 1]], txt: '2 neonpurkkia' },
  kaira: { pots: [['g7', 1000]], tools: [['hanskat', 10]], txt: 'Emulsio 1 l ja hanskat' },
};
export function giveKit(career, id) {
  const k = KITS[id]; if (!k) return '';
  for (const [c, line, n] of k.cans || []) career.addCan(c, line, n);
  for (const [cap, n] of k.caps || []) career.addCap(cap, n);
  for (const [c, ml] of k.pots || []) career.addPot(c, ml);
  for (const [t, n] of k.tools || []) career.addTool(t, n);
  return k.txt;
}
export function signSponsor(career, id) {
  const s = SPONSORS[id]; if (!s || has(career, id) || career.d.sponsors.length >= MAX_SPONSORS) return null;
  career.d.sponsors.push(id);
  (career.d.sponsorAt ||= {})[id] = career.d.chapter;
  const kit = giveKit(career, id);
  career.emit('sponsor', { id });
  return { s, kit };
}
export function sponsorOptions(m, career) {
  const ids = m.params?.sponsors || Object.values(SPONSORS).filter((s) => (s.rank ?? 0) <= career.d.rank).map((s) => s.id);
  return ids.map((id) => SPONSORS[id]).filter((s) => s && !has(career, s.id));
}

// letters: dry when the duty was missed, short when it is all right again. Opened from the hub (talous.js).
export const LETTERS = {
  routa: {
    miss: [['', 'Routa Maalit, asiakaspalvelu. Aihe: puuttuva sininen.'], ['', '"Hei. Kävimme läpi luvun kuvat. Sinistä oli taivaalla. Taivas ei ole sopimuskumppanimme."'], ['', '"Alennus on tauolla. Se palaa, kun kaksi työtä on tehty. Purkit toimivat sillä välin aivan normaalisti."'], ['raami', 'Noin kohteliasta kirjettä mä oon saanut vain sähkölaitokselta. Silloin meni valot.']],
    back: [['', 'Routa Maalit, asiakaspalvelu. Aihe: sininen löytyi.'], ['', '"Hei. Kaksi kuvaa, molemmissa sinistä. Alennus on taas voimassa. Tähän viestiin ei tarvitse vastata."']],
  },
  hohka: {
    miss: [['', 'Hohka Caps. Käsin kirjoitettu lappu tyhjässä cap-pussissa.'], ['', '"Laskettiin kuvista sun capit. Päästiin yhteen. Meillä on niitä myynnissä kaksitoista erilaista."'], ['', '"Alennus lepää. Kaksi työtä, joissa on kolme eri capia, niin jatketaan."'], ['raami', 'Ne laski capit kuvasta. Sellaista työtä joku tekee päivät pitkät.']],
    back: [['', 'Hohka Caps. Sama pussi, tällä kertaa siinä rapisee.'], ['', '"Fat, skinny ja jotain siltä väliltä. Näin me kuviteltiin tämän menevän. Alennus on takaisin."']],
  },
  kide: {
    miss: [['hovi', 'Moikka {tag}! Mä katsoin sun luvun kuvat läpi kahteen kertaan. Ihania. Ja kaikki aivan mattaa.'], ['hovi', 'Ei mitään hätää! Me laitetaan alennus vaan hetkeksi lepäämään. Ihan pikkujuttu.'], ['hovi', 'Kaksi työtä, joissa joku kohta hehkuu tai kiiltää, ja kaikki on niin kuin ennen.'], ['raami', 'Se hymyilee koko puhelun ajan. Sen kuulee.']],
    back: [['hovi', '{tag}! Nyt hehkuu! Mä näytin kuvat koko käytävälle, myös niille, jotka ei kysyneet.'], ['hovi', 'Alennus on päällä taas. Se oli vaan pikkujuttu, eiks niin.']],
  },
  kaira: {
    miss: [['', 'Kaira Tools. Lomake K 14, ruksi kohdassa: väline käyttämättä.'], ['', '"Tela: ei havaittu. Sivellin: ei havaittu. Teippi: havaittu paketissa. Alennus keskeytetään seuraavaan havaintoon."'], ['', '"Vaadittava määrä: kaksi (2) työtä. Lomaketta ei tarvitse palauttaa."'], ['raami', 'Havaittu paketissa. Mä laitan tämän jääkaapin oveen.']],
    back: [['', 'Kaira Tools. Lomake K 15, ruksi kohdassa: väline käytössä.'], ['', '"Havaittu kahdesti. Alennus jatkuu. Teippiä voi irrottaa myös rauhallisesti."']],
  },
  vapaa: {
    back: [['raami', 'Sä sanoit ei. Hyvä. Tai huono. Mutta se oli sun oma ei.'], ['raami', 'Mä soitin Purkkipisteelle. Omistaja on mulle velkaa yhden muuton ja kaksi pianoa.'], ['', 'Purkkipisteen takahuoneessa on hylly, jossa lukee teipillä: EI LOGOJA.'], ['raami', 'Siltä hyllyltä purkit ja välineet saa vähän halvemmalla. Se on niille, jotka allekirjoittaa vain seiniä.'], ['raami', 'Ja kun sun nimi on seinässä yksin, ihmiset muistaa sen paremmin. Siitä ei saa kuittia.']],
  },
};

// chapter start: a sponsor whose jobs were done sends the kit; a missed duty pauses the discount and brings a letter
onCareer((career) => { dutyData(career); career.on('chapter', ({ n }) => {
  const d = dutyData(career);
  for (const id of career.d.sponsors || []) {
    if (career.d.sponsorAt?.[id] == null) { (career.d.sponsorAt ||= {})[id] = n; continue; } // a deal from a story reward starts now
    if (career.d.sponsorAt[id] >= n) continue;
    const ob = obligation(career, id, n - 1), name = SPONSORS[id]?.name || id;
    if (ob.done < ob.need) {
      career.log('info', 0, `${name}: alennus tauolla (${ob.done}/${ob.need} työtä)`);
      if (!d.off[id]) { d.off[id] = n; d.mail = d.mail.filter((x) => x.id !== id); d.mail.push({ id, kind: 'miss' }); }
      career.emit('sponsorMiss', { id, ...ob }); continue;
    }
    const txt = giveKit(career, id);
    career.log('info', 0, `${name}: luvun paketti, ${txt}`);
    career.emit('sponsorKit', { id, txt });
  }
}); });

registerMissionType('sopimus', {
  label: 'Sponsori', icon: 'S', usesBelt: false,
  hud: { timer: false, hidden: true },
  describe(m) { return ['Lue tarjous ja päätä: allekirjoita tai kieltäydy', `Enintään ${MAX_SPONSORS} sponsoria koko uralla`, `Velvoite: ${OBLIGATION} sponsorin työtä joka luvussa`, 'Myös ei on hyvä vastaus']; },
  canStart(m, career) {
    if (career.d.sponsors.length >= MAX_SPONSORS) return 'Sinulla on jo kaksi sponsoria';
    if (!sponsorOptions(m, career).length) return 'Tarjolla ei ole uusia sponsoreita';
    return null;
  },
  async start(ctx) {
    const { m, career } = ctx, first = !career.d.sponsors.length;
    const cards = sponsorOptions(m, career).map((s) => {
      const low = (s.rank ?? 0) > career.d.rank;
      return { id: s.id, name: s.name, color: s.color, body: [`Lupaat ${OBLIGATION} työtä joka luvussa.`, `Laskuun käy: ${(DUTY[s.id]?.say || 'sponsorin omat keikat.').replace(/^./, (c) => c.toLowerCase())}`], perk: s.perk, note: `Heti: ${KITS[s.id]?.txt || 'tervetuliaispaketti'}. Arvoluokka: ${RANKS[s.rank ?? 0]?.name || ''}.`, disabled: low, btn: low ? `Vaatii arvon ${RANKS[s.rank]?.name}` : 'Allekirjoita' };
    });
    if (first) cards.push({ id: 'decline', name: 'Oma nimi', short: 'EI', color: '#e2d09e', body: ['Et lupaa kenellekään mitään.', 'Seinässä lukee vain se, mitä sä siihen maalaat.'], perk: `Raamin tuttu Purkkipisteellä: purkit ja välineet ${Math.round(INDEPENDENT.off * 100)} % halvemmalla. Omista seinistä vähän enemmän mainetta.`, note: 'Voit ottaa sponsorin myöhemmin, jos joku vielä kysyy.', btn: 'Kieltäydy' });
    const id = await choose({ cls: 'urad-sopimus', kicker: 'Sponsorisopimus', title: m.title || 'Sponsori soittaa', lead: `Sopimuksia voi olla enintään ${MAX_SPONSORS}. Kaksi työtä luvussa pitää alennuksen voimassa. Jos ne jäävät, alennus lepää, kunnes kaksi työtä on tehty.`, lines: m.params?.scene || [], cards, decline: first ? null : 'Kieltäydy' });
    if (!id) return ctx.cancel('Tarjous odottaa vielä. Mieti rauhassa.');
    if (id === 'decline') {
      career.flag(`sponsorNo_${m.id}`, true);
      if (first) { dutyData(career).mail.push({ id: 'vapaa', kind: 'back' }); career.addNote({ id: 'talous-vapaa', title: 'Oma nimi', text: 'Sanoin sponsoreille ei. Purkkipisteen takahuoneessa on hylly, jossa lukee EI LOGOJA.', npc: 'raami' }); }
      return ctx.done({ ok: true, flat: true, score: 10, lines: ['Kieltäydyit sopimuksesta. Pysyt vapaana writerinä.', ...(first ? [`Purkit ja välineet ${Math.round(INDEPENDENT.off * 100)} % halvemmalla Raamin tutulta, ja omista seinistä vähän enemmän mainetta.`] : [])], extra: { sponsor: null } });
    }
    const r = signSponsor(career, id);
    if (!r) return ctx.cancel('Sopimus ei onnistunut');
    ctx.done({ ok: true, flat: true, score: 10, lines: [`Allekirjoitit: ${r.s.name}.`, r.s.perk, `Tervetuliaispaketti: ${r.kit}.`, `Laskuun käy: ${(DUTY[id]?.say || '').replace(/^./, (c) => c.toLowerCase())}`], extra: { sponsor: id } });
  },
});
