// Paint types. Fictional lines modelled on real paint properties
// (pressure, finish, coverage, drying). finish: 0 matte 1 gloss 2 chrome 3 neon 4 candy.
export const PAINTS = {
  matte:  { id: 'matte',  name: 'Matta Matala', finish: 0, pressure: 0.8,  cover: 1.0,  dotAlpha: 1.0,  drip: 1.0, dryTau: 14, note: 'matala paine, matta, detaljit ja fadet' },
  gloss:  { id: 'gloss',  name: 'Kova Kiilto',  finish: 1, pressure: 1.05, cover: 1.15, dotAlpha: 1.05, drip: 1.25, dryTau: 18, note: 'korkea paine, kiiltävä, nopeat fillit' },
  chrome: { id: 'chrome', name: 'Kromi',        finish: 2, pressure: 1.05, cover: 1.1,  dotAlpha: 1.05, drip: 1.3, dryTau: 12, note: 'kromi-fill ja musta outline' },
  neon:   { id: 'neon',   name: 'Neon',         finish: 3, pressure: 0.75, cover: 0.6,  dotAlpha: 0.65, drip: 1.0, dryTau: 16, note: 'hehkuva, heikko peitto – valkoinen pohja alle' },
  candy:  { id: 'candy',  name: 'Candy',        finish: 4, pressure: 0.75, cover: 0.55, dotAlpha: 0.55, drip: 1.2, dryTau: 22, note: 'läpikuultava, sävy syvenee kerroksittain' },
};
export const CAN_ML = 400;
export const ML_PER_SEC_AT_FLOW1 = 3.2;
