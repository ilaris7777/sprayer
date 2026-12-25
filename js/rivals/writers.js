// Fictional AI writers for battles. No real people or crews: names are plain
// Finnish words. Each paints procedurally with the same spray engine as the
// player: a style from its repertoire, its own palette shift and a virtual
// hand whose steadiness follows its skill.
// sig: the writer's signature in one line (Writerit gallery).
// after: the writer that opened this one in the first, 8-writer ladder. Keeps
// old saves' unlocks when new writers are slotted in between.
// rank7: the same ladder on the career's seven ranks (career/economy.js). The
// galleries show these names; rank stays for old saves and the free ladder.
// sign: the signature move painted into every piece (signature.js), move: the
// same in words. grow: skill by career chapter 1–7, learns: styles that join
// the repertoire from a chapter on. edge: how far above the chapter's jury bar
// the writer paints in the career. exp: expected jury score per style at the
// free-play skill (expect.js, measured with tools/aical.mjs --write).
import { EXP } from './expect.js';

export const RANKS = ['Toy', 'Aloittelija', 'Writer', 'Kokenut', 'King'];
export const RANKS7 = ['Toy', 'Aloittelija', 'Nouseva', 'Writer', 'Kokenut', 'Mestari', 'King'];

export const WRITERS = [
  { id: 'nappi', name: 'Nappi', tag: 'NAPI', rank: 0, skill: 0.3, shift: 2, styles: ['s-tagi', 's-hollow', 's-throw2l'],
    rank7: 0, edge: 0.3, grow: [0.3, 0.34, 0.4, 0.47, 0.54, 0.6, 0.66], learns: [[3, 's-throw'], [5, 's-block']],
    bio: 'Ensimmäinen kesä legal wallilla. Tagit vapisevat, mutta into on kova.', sig: 'Vapiseva tagi ja ontto throw-up' },
  { id: 'sirkka', name: 'Sirkka', tag: 'SIRK', rank: 0, skill: 0.34, shift: 4, styles: ['s-oneliner', 's-hollow', 's-tagi'],
    rank7: 0, edge: 0.35, grow: [0.34, 0.36, 0.42, 0.5, 0.56, 0.62, 0.68], learns: [[3, 's-throw2l'], [5, 's-block']], sign: 'oneline', move: 'Koko sana yhdellä viivalla, purkki ei nouse seinästä',
    bio: 'Ei nosta purkkia seinästä koko tagin aikana. Joskus ei nosta silloinkaan, kun pitäisi.', sig: 'One-liner yhdellä vedolla', after: 'nappi' },
  { id: 'rosti', name: 'Rosti', tag: 'ROST', rank: 0, skill: 0.4, shift: 5, styles: ['s-fatcap', 's-hollow', 's-tagi'],
    rank7: 1, edge: 0.5, sign: 'drips', move: 'Harkitut valumat kirjainten alareunassa', grow: [0.4, 0.44, 0.49, 0.55, 0.61, 0.66, 0.7], learns: [[3, 's-throw2l'], [4, 's-raw']],
    bio: 'Fat cap ja valumat. Throw-upit vähän vinossa.', sig: 'Fat cap -vedot ja vinot throw-upit', after: 'nappi' },
  { id: 'poro', name: 'Poro', tag: 'PORO', rank: 0, skill: 0.42, shift: 9, styles: ['s-kaikuviiva', 's-oneliner', 's-oldenglish'],
    rank7: 1, edge: 0.4, grow: [0.42, 0.44, 0.48, 0.54, 0.6, 0.65, 0.7], learns: [[4, 's-throw'], [6, 's-block']],
    bio: 'Vetää saman tagin kolmesti peräkkäin ja kokeilee goottikirjaimia kirjaston kirjasta.', sig: 'Kaikuviiva: tagi kolmena kaikuna', after: 'rosti' },
  { id: 'utu', name: 'Utu', tag: 'UTU', rank: 1, skill: 0.45, shift: 8, styles: ['s-throw', 's-kuplat', 's-silver'],
    rank7: 2, edge: 0.4, sign: 'soft', move: 'Pehmeä usva kirjainten ympärillä, ei kovia reunoja', grow: [0.42, 0.45, 0.52, 0.6, 0.67, 0.74, 0.8], learns: [[3, 's-fade'], [5, 's-pilvet']],
    bio: 'Pyöreät kuplat ja pehmeät värit. Throw-up on kotikenttä.', sig: 'Pehmeä kuplathrow-up', after: 'rosti' },
  { id: 'kuura', name: 'Kuura', tag: 'KUURA', rank: 1, skill: 0.5, shift: 7, styles: ['s-kimalle', 's-kuplat', 's-oldenglish'],
    rank7: 2, edge: 0.45,
    bio: 'Talven lapsi. Pisteitä, kimallusta ja kylmiä sävyjä joka seinään.', sig: 'Kimallekirjaimet pisteistä', after: 'utu' },
  { id: 'kiisu', name: 'Kiisu', tag: 'KISU', rank: 1, skill: 0.5, shift: 3, styles: ['s-throw', 's-kuplat', 's-calli'],
    rank7: 2, edge: 0.5, sign: 'bubbles', move: 'Kuplia kirjainten ympärillä, jokaisessa valopilkku', grow: [0.46, 0.5, 0.56, 0.63, 0.7, 0.76, 0.82], learns: [[3, 's-freestyle'], [4, 's-blockc']],
    bio: 'Kuplia ja kalligrafiaa. Nopea, mutta vähän huolimaton käsi.', sig: 'Kupla ja kalligrafia', after: 'utu' },
  { id: 'vorna', name: 'Vorna', tag: 'VORN', rank: 2, skill: 0.6, shift: 10, styles: ['s-block', 's-dub', 's-3d-persp'],
    rank7: 3, edge: 0.6, sign: 'even', move: 'Täysin tasainen fill, josta ei erota yhtään vetoa', grow: [0.52, 0.56, 0.6, 0.68, 0.76, 0.83, 0.88], learns: [[4, 's-blockc'], [5, 's-3d-valo']],
    bio: 'Suorat kirjaimet ja tarkka 3D. Ei turhia koristeita.', sig: 'Block ja perspektiivi-3D', after: 'kiisu' },
  { id: 'taiga', name: 'Taiga', tag: 'TAIGA', rank: 2, skill: 0.6, shift: 11, styles: ['s-3d-2pp', 's-block', 's-3d-persp'],
    rank7: 3, edge: 0.5, sign: 'ruler', move: 'Viivaimella vedetyt apulinjat jäävät näkyviin',
    bio: 'Piirtää apuviivat viivaimella. Kaksi pakopistettä, ei yhtään arvausta.', sig: 'Kahden pakopisteen 3D', after: 'vorna' },
  { id: 'halla', name: 'Halla', tag: 'HALA', rank: 2, skill: 0.66, shift: 6, styles: ['s-fade', 's-dub', 's-silver'],
    rank7: 3, edge: 0.8, sign: 'cold', pal: 'cold', move: 'Kylmä häivytys, ja rajaan jää aina kymmenen senttiä', grow: [0.45, 0.5, 0.58, 0.7, 0.81, 0.91, 0.94], learns: [[3, 's-3d-persp'], [4, 's-irtovarjo'], [6, 's-full']],
    bio: 'Häivytykset ja kylmät sävyt. Värikkäät suorat kirjaimet.', sig: 'Kylmä häivytys', after: 'vorna' },
  { id: 'rautio', name: 'Rautio', tag: 'RAUT', rank: 3, skill: 0.76, shift: 0, styles: ['s-bevel', 's-bevel-kulunut', 's-kuutio'],
    rank7: 4, edge: 0.6, sign: 'bevel', move: 'Viiste joka kirjaimessa: vaalea ylhäällä, tumma alhaalla',
    bio: 'Takoo kirjaimet kuin terästä. Viisteet ja kuutiot mitataan silmällä.', sig: 'Bevel: viistetyt pinnat', after: 'halla' },
  { id: 'hiisi', name: 'Hiisi', tag: 'HIISI', rank: 3, skill: 0.72, shift: 6, styles: ['s-glitch', 's-abstrakti', 's-kaksoisvalotus'],
    rank7: 4, edge: 0.5,
    bio: 'Metsän peikko, joka rikkoo kirjaimet siivuiksi ja kasaa ne väärin päin.', sig: 'Glitch: repeytyneet siivut ja värikopiot', after: 'rautio' },
  { id: 'sumu', name: 'Sumu', tag: 'SUMU', rank: 3, skill: 0.74, shift: 2, styles: ['s-pilvet', 's-irtovarjo', 's-fade'],
    rank7: 4, edge: 0.5,
    bio: 'Revitty pahvi taskussa aina. Pehmeät reunat, ei ikinä kovaa viivaa.', sig: 'Pilvitausta revityllä pahvilla', after: 'hiisi' },
  { id: 'myrsky', name: 'Myrsky', tag: 'MYRS', rank: 3, skill: 0.8, shift: 0, styles: ['s-wild', 's-wildfull', 's-piece'],
    rank7: 5, edge: 0.9, sign: 'arrows', move: 'Iso nuoli nimen alla', grow: [0.66, 0.7, 0.74, 0.8, 0.85, 0.9, 0.93], learns: [[5, 's-full'], [6, 's-reunavalo']],
    bio: 'Wildstyle, nuolet ja kipinät. Rohkea ja nopea.', sig: 'Wildstyle nuolilla', after: 'halla' },
  { id: 'virta', name: 'Virta', tag: 'VIRTA', rank: 3, skill: 0.84, shift: 1, styles: ['s-heijastus', 's-iltaraidat', 's-sylinteri'],
    rank7: 5, edge: 0.6,
    bio: 'Maalaa joen rannassa. Teippi suorana ja peilikuva veteen.', sig: 'Vesiheijastus ja iltaraidat', after: 'myrsky' },
  { id: 'loimu', name: 'Loimu', tag: 'LOIMU', rank: 4, skill: 0.96, shift: 4, styles: ['s-reunavalo', 's-kaksoisvalotus', 's-neonputki'],
    rank7: 6, edge: 0.7, sign: 'glow', pal: 'warm', move: 'Lämmin hehku kirjainten takana',
    bio: 'Yöllinen valon maalari. Kirjaimet hehkuvat kuin kaukaa nähty nuotio.', sig: 'Neonputket ja reunavalo', after: 'myrsky' },
  { id: 'tahka', name: 'Tähkä', tag: 'TAHKA', rank: 4, skill: 0.95, shift: 1, styles: ['s-full', 's-piece', 's-wildfull'],
    rank7: 6, edge: 0.9, sign: 'crown', move: 'Pieni kruunu nimen päällä, eikä yhtään valumaa',
    bio: 'Hall of famen pitkäaikaisin nimi. Full colour piece ilman yhtään valumaa.', sig: 'Full colour piece ilman valumia', after: 'myrsky' },
  { id: 'kaamo', name: 'Kaamo', tag: 'KAAMO', rank: 4, skill: 0.97, shift: 8, styles: ['s-sylinteri', 's-hahmo', 's-kuutio'],
    rank7: 6, edge: 0.9, sign: 'still', move: 'Valmis ennen muita. Sitten hän seisoo ja katsoo.',
    bio: 'Talven pisin yö. Harvoin paikalla, mutta kun on, seinä pysähtyy.', sig: 'Sylinterivarjostus ja hahmo', after: 'tahka' },
];
for (const w of WRITERS) w.exp = EXP[w.id] || {};
export const WRITER_BY_ID = Object.fromEntries(WRITERS.map((w) => [w.id, w]));

// ---------- the career ----------
// the jury bars of new content by chapter (docs/ura2-sopimus.md, section 8)
export const CHAPTER_BARS = { 1: [4, 4.8], 2: [4.8, 5.5], 3: [5.5, 6], 4: [6, 6.5], 5: [6.5, 7], 6: [7, 7.5], 7: [7, 8] };
const chOf = (ch) => Math.max(1, Math.min(7, Math.round(ch) || 1));
export const skillAt = (w, ch) => (ch && w.grow ? w.grow[chOf(ch) - 1] : w.skill);
// the writer as they paint in a chapter: skill and repertoire. Free play (no chapter) keeps today's writer.
export function writerAt(w, ch) {
  if (!w || !ch) return w;
  const c = chOf(ch), extra = (w.learns || []).filter(([n]) => n <= c).map(([, id]) => id);
  return { ...w, base: w.base ?? w.skill, skill: skillAt(w, c), styles: [...new Set([...w.styles, ...extra])], ch: c };
}
// the jury score a career rival aims at: the job's own bar (inside the chapter's range) plus the writer's edge
export function targetFor(w, ch, params = {}, edge = w?.edge ?? 0.5) {
  if (Number.isFinite(params?.rivalTarget)) return params.rivalTarget;
  const [lo, hi] = CHAPTER_BARS[chOf(ch)], bar = Number.isFinite(params?.minScore) ? Math.max(lo, Math.min(hi, params.minScore)) : (lo + hi) / 2;
  return Math.min(8.2, Math.round((bar + edge) * 100) / 100); // clean honest work gets 8.2 to 8.6: nobody in the career asks for more
}

// A writer opens when the one before it in the list has been beaten once, or
// the writer it followed in the first ladder (after), or any stronger one.
export function isUnlocked(i, beaten) {
  if (i <= 0) return true;
  const w = WRITERS[i];
  return beaten(WRITERS[i - 1].id) || (w.after && beaten(w.after)) || WRITERS.slice(i).some((x) => beaten(x.id));
}
