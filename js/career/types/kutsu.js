// Mission type 'kutsu' (builder D): the crew invite. Three crews present
// themselves, the player picks one (career.d.crew, permanent) or thinks it over.
//   params: { crews: ['yovuoro', 'savykartta', 'betonikukat'] } (default: every crew that is not a rival)
// Consequences: the crew perk (perkKey: jamMoney and tilausRep are applied in the
// runner, specialOff here as a price mod), a welcome gift, flag 'crew_<id>' for story
// branches, and the crew chip on the hub.
import { registerMissionType } from '../missions.js';
import { CREWS } from '../world.js';
import { registerPriceMod } from '../economy.js';
import { choose } from '../choice.js';
import { COLOR_BY_ID } from '../../data/palette.js';

// flavour and the welcome gift of each crew (fictional)
export const CREW_INFO = {
  yovuoro: { pitch: 'Maalataan kun muut nukkuu. Jamit on meidän olohuone.', who: 'Kuusi writeriä, kaksi konttia ja yksi termospullo.', gift: { cans: [['c126', 'matte', 2]] }, giftTxt: '2 × Sininen perus' },
  savykartta: { pitch: 'Me ei maalata värejä, me sekoitetaan niitä. Neonit tulee meille halvemmalla.', who: 'Värimestareita Torikadun studioilta.', gift: { cans: [['n2', 'neon', 1]] }, giftTxt: '1 × Neon pinkki' },
  betonikukat: { pitch: 'Tilaajat soittaa meille ensin. Hyvä maine kantaa pitkälle.', who: 'Muraaliporukka, joka tekee seiniä kouluille ja kahviloille.', gift: { pot: ['g7', 1000] }, giftTxt: 'Emulsio Valkoinen 1 l' },
};
const SPECIAL = new Set(['neon', 'chrome', 'candy']);
registerPriceMod((career, q) => {
  const off = career.d.crew && CREWS[career.d.crew]?.perkKey?.specialOff;
  if (off && q.kind === 'can' && SPECIAL.has(q.line)) return q.price * (1 - off);
  return q.price;
});

export function crewOptions(m) {
  const ids = m.params?.crews || Object.values(CREWS).filter((c) => !c.rival).map((c) => c.id);
  return ids.map((id) => CREWS[id]).filter(Boolean);
}
// apply the choice: used by the handler and the tests
export function joinCrew(career, id) {
  const crew = CREWS[id]; if (!crew || crew.rival || career.d.crew) return null;
  career.d.crew = id; career.flag(`crew_${id}`, true);
  const info = CREW_INFO[id] || {}, items = [];
  for (const [c, line, n] of info.gift?.cans || []) { career.addCan(c, line, n); items.push(`${n} × ${COLOR_BY_ID[c]?.name || c}`); }
  if (info.gift?.pot) { career.addPot(...info.gift.pot); items.push(info.giftTxt); }
  career.emit('crew', { id });
  return { crew, items };
}

registerMissionType('kutsu', {
  label: 'Crew-kutsu', icon: 'C', usesBelt: false,
  hud: { timer: false, hidden: true },
  describe(m) { return [`Valitse crew: ${crewOptions(m).map((c) => c.name).join(', ')}`, 'Valinta on pysyvä. Jokaisella crewillä on oma etu.']; },
  canStart(m, career) { return career.d.crew ? `Olet jo ${CREWS[career.d.crew]?.name || 'crewin'} jäsen` : null; },
  async start(ctx) {
    const { m, career } = ctx;
    const cards = crewOptions(m).map((c) => ({
      id: c.id, name: c.name, short: c.short, color: c.color,
      body: [CREW_INFO[c.id]?.pitch || '', CREW_INFO[c.id]?.who || ''].filter(Boolean),
      perk: c.perk, note: CREW_INFO[c.id]?.giftTxt ? `Tervetuliaislahja: ${CREW_INFO[c.id].giftTxt}` : '', btn: `Liity ${c.short}`,
    }));
    const rival = Object.values(CREWS).find((c) => c.rival);
    if (rival) cards.push({ id: rival.id, name: rival.name, short: rival.short, color: rival.color, body: ['Hallan crew. Ne ei kutsu ketään, ne valitsee itse.'], disabled: true, btn: 'Ei kutsua' });
    const id = await choose({ cls: 'urad-kutsu', kicker: 'Crew-kutsu', title: m.title || 'Kenen kanssa maalaat?', lead: 'Valinta on pysyvä. Crew näkyy nimesi vieressä ja etu on voimassa koko uran.', lines: m.params?.scene || [], cards });
    if (!id || id === 'decline') return ctx.cancel('Kutsu odottaa. Voit palata siihen kartalta.');
    const r = joinCrew(career, id);
    if (!r) return ctx.cancel('Crew-valinta ei onnistunut');
    ctx.done({ ok: true, flat: true, score: 10, lines: [`Liityit crewiin ${r.crew.name} (${r.crew.short}).`, r.crew.perk, ...(r.items.length ? [`Tervetuliaislahja: ${r.items.join(', ')}.`] : [])], extra: { crew: id } });
  },
});
