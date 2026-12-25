// Endings of the career, the epilogue and New Game+. The route finales (rc-7-k, rm-7-k, rv-7-k, rp-7-k) give reward: { ending: true },
// and the first ending whose condition holds (lowest order) is stored for good. See docs/ura2-sopimus.md.
import { registerEnding } from '../world.js';
import './loput-jalkeen.js';

registerEnding({ id: 'kerros', order: 1, name: 'Ensimmäinen kerros', secret: true, when: { flag: 'ensimmainenKerros' }, color: '#f5c518', scene: [['', 'Vesitornin sisäseinä muistaa enemmän kuin ulkoseinä.']] });
registerEnding({ id: 'kaksi', order: 2, name: 'Kaksi kuningasta', when: { rel: { halla: 8 }, flag: 'hallaKutsuttu', noFlag: 'paalleMaalattu' }, color: '#7fd1ff', scene: [['', 'Vesitornissa on kaksi kylkeä, ja nyt molemmissa on nimi.']] });
registerEnding({ id: 'kultainen', order: 3, route: 'valo', name: 'Kultainen häkki', when: { flag: 'paalleMaalattu' }, color: '#d8ac3a', scene: [['', 'Kaupunki on täynnä sun kuvia. Yksikään niistä ei ole sun.']] });
registerEnding({ id: 'crew', order: 10, route: 'crew', name: 'Crewin kruunu', color: '#7fd1ff', scene: [['', 'Tornin juuressa lukee yhden sijaan kuusi nimeä.']] });
registerEnding({ id: 'muraali', order: 10, route: 'muraali', name: 'Kaupungin käsiala', color: '#9be564', scene: [['', 'Kun kaupunki pyytää jotakuta kirjoittamaan nimensä, se pyytää sua.']] });
registerEnding({ id: 'valo', order: 10, route: 'valo', name: 'Valon nimi', color: '#ff2d95', scene: [['', 'Pääseinä syttyy, ja sen alla lukee vain yksi sana.']] });
registerEnding({ id: 'tunneli', order: 10, route: 'puhdas', name: 'Tunnelin vartija', color: '#e2d09e', scene: [['', 'Maanantaina kukaan ei tule buffaamaan.']] });
