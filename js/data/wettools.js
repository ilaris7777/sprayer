// Rollers and brushes (emulsion / wall paint). w = width in cm.
// reach = cm of stroke one dip carries at full width before running dry.
export const WET = [
  { id: 'r10', tool: 'roller', name: 'Tela 10 cm', w: 10, reach: 360, use: 'kapeat roller-kirjaimet ja reunat' },
  { id: 'r18', tool: 'roller', name: 'Tela 18 cm', w: 18, reach: 320, use: 'pohjamaalaus ja roller-kirjaimet' },
  { id: 'r25', tool: 'roller', name: 'Tela 25 cm', w: 25, reach: 280, use: 'isot pohjat ja blockbusterit' },
  { id: 'b1', tool: 'brush', name: 'Sivellin 1 cm', w: 1, reach: 320, use: 'ohuet linjat ja tekstit' },
  { id: 'b25', tool: 'brush', name: 'Sivellin 2,5 cm', w: 2.5, reach: 230, use: 'outlinet' },
  { id: 'b5', tool: 'brush', name: 'Sivellin 5 cm', w: 5, reach: 170, use: 'leveät linjat ja paikkaukset' },
];
export const WET_BY_ID = Object.fromEntries(WET.map((t) => [t.id, t]));
export const isWet = (id) => !!WET_BY_ID[id];
