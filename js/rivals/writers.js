// Fictional AI writers for battles. No real people or crews: names are plain
// Finnish words. Each paints procedurally with the same spray engine as the
// player: a style from its repertoire, its own palette shift and a virtual
// hand whose steadiness follows its skill.
// sig: the writer's signature in one line (Writerit gallery).
// after: the writer that opened this one in the first, 8-writer ladder. Keeps
// old saves' unlocks when new writers are slotted in between.
export const RANKS = ['Toy', 'Aloittelija', 'Writer', 'Kokenut', 'King'];

export const WRITERS = [
  { id: 'nappi', name: 'Nappi', tag: 'NAPI', rank: 0, skill: 0.3, shift: 2, styles: ['s-tagi', 's-hollow', 's-throw2l'],
    bio: 'Ensimmäinen kesä legal wallilla. Tagit vapisevat, mutta into on kova.', sig: 'Vapiseva tagi ja ontto throw-up' },
  { id: 'sirkka', name: 'Sirkka', tag: 'SIRK', rank: 0, skill: 0.34, shift: 4, styles: ['s-oneliner', 's-hollow', 's-tagi'],
    bio: 'Ei nosta purkkia seinästä koko tagin aikana. Joskus ei nosta silloinkaan, kun pitäisi.', sig: 'One-liner yhdellä vedolla', after: 'nappi' },
  { id: 'rosti', name: 'Rosti', tag: 'ROST', rank: 0, skill: 0.4, shift: 5, styles: ['s-fatcap', 's-hollow', 's-tagi'],
    bio: 'Fat cap ja valumat. Throw-upit vähän vinossa.', sig: 'Fat cap -vedot ja vinot throw-upit', after: 'nappi' },
  { id: 'poro', name: 'Poro', tag: 'PORO', rank: 0, skill: 0.42, shift: 9, styles: ['s-kaikuviiva', 's-oneliner', 's-oldenglish'],
    bio: 'Vetää saman tagin kolmesti peräkkäin ja kokeilee goottikirjaimia kirjaston kirjasta.', sig: 'Kaikuviiva: tagi kolmena kaikuna', after: 'rosti' },
  { id: 'utu', name: 'Utu', tag: 'UTU', rank: 1, skill: 0.45, shift: 8, styles: ['s-throw', 's-kuplat', 's-silver'],
    bio: 'Pyöreät kuplat ja pehmeät värit. Throw-up on kotikenttä.', sig: 'Pehmeä kuplathrow-up', after: 'rosti' },
  { id: 'kuura', name: 'Kuura', tag: 'KUURA', rank: 1, skill: 0.5, shift: 7, styles: ['s-kimalle', 's-kuplat', 's-oldenglish'],
    bio: 'Talven lapsi. Pisteitä, kimallusta ja kylmiä sävyjä joka seinään.', sig: 'Kimallekirjaimet pisteistä', after: 'utu' },
  { id: 'kiisu', name: 'Kiisu', tag: 'KISU', rank: 1, skill: 0.5, shift: 3, styles: ['s-throw', 's-kuplat', 's-calli'],
    bio: 'Kuplia ja kalligrafiaa. Nopea, mutta vähän huolimaton käsi.', sig: 'Kupla ja kalligrafia', after: 'utu' },
  { id: 'vorna', name: 'Vorna', tag: 'VORN', rank: 2, skill: 0.6, shift: 10, styles: ['s-block', 's-dub', 's-3d-persp'],
    bio: 'Suorat kirjaimet ja tarkka 3D. Ei turhia koristeita.', sig: 'Block ja perspektiivi-3D', after: 'kiisu' },
  { id: 'taiga', name: 'Taiga', tag: 'TAIGA', rank: 2, skill: 0.6, shift: 11, styles: ['s-3d-2pp', 's-block', 's-3d-persp'],
    bio: 'Piirtää apuviivat viivaimella. Kaksi pakopistettä, ei yhtään arvausta.', sig: 'Kahden pakopisteen 3D', after: 'vorna' },
  { id: 'halla', name: 'Halla', tag: 'HALA', rank: 2, skill: 0.66, shift: 6, styles: ['s-fade', 's-dub', 's-silver'],
    bio: 'Häivytykset ja kylmät sävyt. Värikkäät suorat kirjaimet.', sig: 'Kylmä häivytys', after: 'vorna' },
  { id: 'rautio', name: 'Rautio', tag: 'RAUT', rank: 3, skill: 0.76, shift: 0, styles: ['s-bevel', 's-bevel-kulunut', 's-kuutio'],
    bio: 'Takoo kirjaimet kuin terästä. Viisteet ja kuutiot mitataan silmällä.', sig: 'Bevel: viistetyt pinnat', after: 'halla' },
  { id: 'hiisi', name: 'Hiisi', tag: 'HIISI', rank: 3, skill: 0.72, shift: 6, styles: ['s-glitch', 's-abstrakti', 's-kaksoisvalotus'],
    bio: 'Metsän peikko, joka rikkoo kirjaimet siivuiksi ja kasaa ne väärin päin.', sig: 'Glitch: repeytyneet siivut ja värikopiot', after: 'rautio' },
  { id: 'sumu', name: 'Sumu', tag: 'SUMU', rank: 3, skill: 0.74, shift: 2, styles: ['s-pilvet', 's-irtovarjo', 's-fade'],
    bio: 'Revitty pahvi taskussa aina. Pehmeät reunat, ei ikinä kovaa viivaa.', sig: 'Pilvitausta revityllä pahvilla', after: 'hiisi' },
  { id: 'myrsky', name: 'Myrsky', tag: 'MYRS', rank: 3, skill: 0.8, shift: 0, styles: ['s-wild', 's-wildfull', 's-piece'],
    bio: 'Wildstyle, nuolet ja kipinät. Rohkea ja nopea.', sig: 'Wildstyle nuolilla', after: 'halla' },
  { id: 'virta', name: 'Virta', tag: 'VIRTA', rank: 3, skill: 0.84, shift: 1, styles: ['s-heijastus', 's-iltaraidat', 's-sylinteri'],
    bio: 'Maalaa joen rannassa. Teippi suorana ja peilikuva veteen.', sig: 'Vesiheijastus ja iltaraidat', after: 'myrsky' },
  { id: 'loimu', name: 'Loimu', tag: 'LOIMU', rank: 4, skill: 0.96, shift: 4, styles: ['s-reunavalo', 's-kaksoisvalotus', 's-neonputki'],
    bio: 'Yöllinen valon maalari. Kirjaimet hehkuvat kuin kaukaa nähty nuotio.', sig: 'Neonputket ja reunavalo', after: 'myrsky' },
  { id: 'tahka', name: 'Tähkä', tag: 'TAHKA', rank: 4, skill: 0.95, shift: 1, styles: ['s-full', 's-piece', 's-wildfull'],
    bio: 'Hall of famen pitkäaikaisin nimi. Full colour piece ilman yhtään valumaa.', sig: 'Full colour piece ilman valumia', after: 'myrsky' },
  { id: 'kaamo', name: 'Kaamo', tag: 'KAAMO', rank: 4, skill: 0.97, shift: 8, styles: ['s-sylinteri', 's-hahmo', 's-kuutio'],
    bio: 'Talven pisin yö. Harvoin paikalla, mutta kun on, seinä pysähtyy.', sig: 'Sylinterivarjostus ja hahmo', after: 'tahka' },
];
export const WRITER_BY_ID = Object.fromEntries(WRITERS.map((w) => [w.id, w]));

// A writer opens when the one before it in the list has been beaten once, or
// the writer it followed in the first ladder (after), or any stronger one.
export function isUnlocked(i, beaten) {
  if (i <= 0) return true;
  const w = WRITERS[i];
  return beaten(WRITERS[i - 1].id) || (w.after && beaten(w.after)) || WRITERS.slice(i).some((x) => beaten(x.id));
}
