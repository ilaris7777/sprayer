// Fictional AI writers for battles. No real people or crews: names are plain
// Finnish words. Each paints procedurally with the same spray engine as the
// player: a style from its repertoire, its own palette shift and a virtual
// hand whose steadiness follows its skill.
export const RANKS = ['Toy', 'Aloittelija', 'Writer', 'Kokenut', 'King'];

export const WRITERS = [
  { id: 'nappi', name: 'Nappi', tag: 'NAPI', rank: 0, skill: 0.3, shift: 2, styles: ['s-tagi', 's-hollow', 's-throw2l'],
    bio: 'Ensimmäinen kesä legal wallilla. Tagit vapisevat, mutta into on kova.' },
  { id: 'rosti', name: 'Rosti', tag: 'ROST', rank: 0, skill: 0.4, shift: 5, styles: ['s-fatcap', 's-hollow', 's-tagi'],
    bio: 'Fat cap ja valumat. Throw-upit vähän vinossa.' },
  { id: 'utu', name: 'Utu', tag: 'UTU', rank: 1, skill: 0.45, shift: 8, styles: ['s-throw', 's-kuplat', 's-silver'],
    bio: 'Pyöreät kuplat ja pehmeät värit. Throw-up on kotikenttä.' },
  { id: 'kiisu', name: 'Kiisu', tag: 'KISU', rank: 1, skill: 0.5, shift: 3, styles: ['s-throw', 's-kuplat', 's-calli'],
    bio: 'Kuplia ja kalligrafiaa. Nopea, mutta vähän huolimaton käsi.' },
  { id: 'vorna', name: 'Vorna', tag: 'VORN', rank: 2, skill: 0.6, shift: 10, styles: ['s-block', 's-dub', 's-3d-persp'],
    bio: 'Suorat kirjaimet ja tarkka 3D. Ei turhia koristeita.' },
  { id: 'halla', name: 'Halla', tag: 'HALA', rank: 2, skill: 0.66, shift: 6, styles: ['s-fade', 's-dub', 's-silver'],
    bio: 'Häivytykset ja kylmät sävyt. Värikkäät suorat kirjaimet.' },
  { id: 'myrsky', name: 'Myrsky', tag: 'MYRS', rank: 3, skill: 0.8, shift: 0, styles: ['s-wild', 's-wildfull', 's-piece'],
    bio: 'Wildstyle, nuolet ja kipinät. Rohkea ja nopea.' },
  { id: 'tahka', name: 'Tähkä', tag: 'TAHKA', rank: 4, skill: 0.95, shift: 1, styles: ['s-full', 's-piece', 's-wildfull'],
    bio: 'Hall of famen pitkäaikaisin nimi. Full colour piece ilman yhtään valumaa.' },
];
export const WRITER_BY_ID = Object.fromEntries(WRITERS.map((w) => [w.id, w]));
