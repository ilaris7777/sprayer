// Mission type 'sopimus' (builder D): a sponsor deal. The player signs one of
// the offered sponsors or declines. At most two deals per career.
//   params: { sponsors: ['routa', 'hohka'] } (default: every sponsor the rank allows)
// Perks: price mods (registerPriceMod), cap life (career.capLifeMul, Hohka),
// double emulsion (career.potMul, Kaira), a kit at signing and at each chapter start.
// Obligation: two of the sponsor's gigs (missions with sponsor: '<id>') per chapter;
// missing it skips the next chapter kit.
import { registerMissionType, MISSIONS } from '../missions.js';
import { SPONSORS } from '../world.js';
import { registerPriceMod, RANKS } from '../economy.js';
import { Career, onCareer } from '../state.js';
import { choose } from '../choice.js';

export const MAX_SPONSORS = 2;
export const OBLIGATION = 2;
const has = (career, id) => (career.d.sponsors || []).includes(id);
const MATTE = new Set(['matte', 'gloss']), SPECIAL = new Set(['neon', 'chrome', 'candy']);

// price perks
registerPriceMod((career, q) => {
  let p = q.price;
  if (q.kind === 'can' && MATTE.has(q.line) && has(career, 'routa')) p *= 0.85;
  if (q.kind === 'cap' && has(career, 'hohka')) p *= 0.5;
  if (q.kind === 'can' && SPECIAL.has(q.line) && has(career, 'kide')) p *= 0.8;
  if (q.kind === 'tool' && has(career, 'kaira')) p *= 0.75;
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
// obligation of a chapter: the sponsor's gigs done in it (need = min(2, how many exist))
export function obligation(career, id, chapter = career.d.chapter) {
  const list = MISSIONS.filter((m) => m.sponsor === id && m.chapter === chapter);
  return { done: list.filter((m) => career.isDone(m.id)).length, need: Math.min(OBLIGATION, list.length) };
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

// chapter start: each signed sponsor sends its kit if last chapter's gigs were done
onCareer((career) => career.on('chapter', ({ n }) => {
  for (const id of career.d.sponsors || []) {
    if ((career.d.sponsorAt?.[id] ?? n) >= n) continue;
    const ob = obligation(career, id, n - 1), name = SPONSORS[id]?.name || id;
    if (ob.done < ob.need) { career.log('info', 0, `${name}: paketti jäi tulematta (${ob.done}/${ob.need} sponsorikeikkaa)`); career.emit('sponsorMiss', { id, ...ob }); continue; }
    const txt = giveKit(career, id);
    career.log('info', 0, `${name}: luvun paketti, ${txt}`);
    career.emit('sponsorKit', { id, txt });
  }
}));

registerMissionType('sopimus', {
  label: 'Sponsori', icon: 'S', usesBelt: false,
  hud: { timer: false, hidden: true },
  describe(m) { return ['Lue tarjous ja päätä: allekirjoita tai kieltäydy', `Enintään ${MAX_SPONSORS} sponsoria koko uralla`, `Velvoite: ${OBLIGATION} sponsorin keikkaa per luku`]; },
  canStart(m, career) {
    if (career.d.sponsors.length >= MAX_SPONSORS) return 'Sinulla on jo kaksi sponsoria';
    if (!sponsorOptions(m, career).length) return 'Tarjolla ei ole uusia sponsoreita';
    return null;
  },
  async start(ctx) {
    const { m, career } = ctx;
    const cards = sponsorOptions(m, career).map((s) => {
      const low = (s.rank ?? 0) > career.d.rank;
      return { id: s.id, name: s.name, color: s.color, body: [`Arvoluokka: ${RANKS[s.rank ?? 0]?.name || ''}`], perk: s.perk, note: `Heti: ${KITS[s.id]?.txt || 'tervetuliaispaketti'}. Velvoite ${OBLIGATION} keikkaa per luku.`, disabled: low, btn: low ? `Vaatii arvon ${RANKS[s.rank]?.name}` : 'Allekirjoita' };
    });
    const id = await choose({ cls: 'urad-sopimus', kicker: 'Sponsorisopimus', title: m.title || 'Sponsori soittaa', lead: `Sopimuksia voi olla enintään ${MAX_SPONSORS}. Jos sponsorin keikat jäävät tekemättä, seuraavan luvun paketti ei tule.`, lines: m.params?.scene || [], cards, decline: 'Kieltäydy' });
    if (!id) return ctx.cancel('Tarjous odottaa vielä. Mieti rauhassa.');
    if (id === 'decline') { career.flag(`sponsorNo_${m.id}`, true); return ctx.done({ ok: true, flat: true, score: 10, lines: ['Kieltäydyit sopimuksesta. Pysyt vapaana writerinä.'], extra: { sponsor: null } }); }
    const r = signSponsor(career, id);
    if (!r) return ctx.cancel('Sopimus ei onnistunut');
    ctx.done({ ok: true, flat: true, score: 10, lines: [`Allekirjoitit: ${r.s.name}.`, r.s.perk, `Tervetuliaispaketti: ${r.kit}.`], extra: { sponsor: id } });
  },
});
