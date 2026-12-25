// Rank content: the rank trials (arvokokeet), rank steps, privileges and the gigs of each rank.
// A trial appears when the rep is enough for the next rank (missions.js) and the rank rises when it is passed.
// The trial of King is the water tower itself (c6-finale, trial: 6).
import { registerMissions } from '../missions.js';

registerMissions([
  { id: 'arvo-1', chapter: 1, trial: 1, type: 'jury', title: 'Arvokoe: Aloittelija', giver: 'raami', district: 'haarala', spot: 'haarala-paja',
    brief: 'Raami katsoo yhden tagin ja yhden täytön. Sitten sä et ole enää toy.',
    intro: [['raami', 'Yksi seinä, kaksi väriä. Mä en neuvo, mä vaan katson.']], win: [['raami', 'No niin. Aloittelija. Se on isompi hyppy kuin miltä se kuulostaa.']], lose: [['raami', 'Ei vielä. Tuu huomenna.']],
    params: { wall: 'blocks', seed: 9001, minScore: 4.5, theme: 'Oma tagi ja yksi täytetty kirjain' }, constraints: { timeMin: 12, minColors: 2 }, estimateCans: [1, 2], reward: { money: 20, rep: 10 }, penalty: { money: 0, rep: 0 } },
  { id: 'arvo-2', chapter: 1, trial: 2, type: 'jury', title: 'Arvokoe: Nouseva', giver: 'raami', district: 'ratavarsi', spot: 'rata-tunneli',
    brief: 'Throw-up, joka toimii kaukaa ja läheltä.',
    intro: [['raami', 'Fill, outline ja highlight. Siinä järjestyksessä.']], win: [['raami', 'Nouseva. Seinät alkaa puhua susta.']], lose: [['raami', 'Lähellä. Outline ratkaisee.']],
    params: { wall: 'underpass', seed: 9002, minScore: 5.5, theme: 'Kaksivärinen throw-up ja outline' }, constraints: { timeMin: 14, minColors: 3 }, estimateCans: [2, 3], reward: { money: 40, rep: 15 }, penalty: { money: 0, rep: 0 } },
  { id: 'arvo-3', chapter: 1, trial: 3, type: 'jury', title: 'Arvokoe: Writer', giver: 'raami', district: 'satama', spot: 'satama-halli',
    brief: 'Kokonainen piece varjoineen. Tästä eteenpäin sua sanotaan writeriksi.',
    intro: [['raami', 'Writer on se, jonka kirjaimet tunnistaa ilman nimeä.']], win: [['raami', 'Writer. Mä en sano sitä kevyesti.']], lose: [['raami', 'Kirjaimet on vielä lainassa jostain muualta.']],
    params: { wall: 'render', seed: 9003, minScore: 6, theme: 'Piece omalla tagilla: fill, outline ja 3D-varjo' }, constraints: { timeMin: 18, minColors: 4 }, estimateCans: [3, 5], reward: { money: 70, rep: 20 }, penalty: { money: 0, rep: 0 } },
  { id: 'arvo-4', chapter: 1, trial: 4, type: 'jury', title: 'Arvokoe: Kokenut', giver: 'raami', district: 'tehdas', spot: 'tehdas-studio',
    brief: 'Häivytys, kolmiulotteisuus ja hallittu paletti samassa työssä.',
    intro: [['raami', 'Kokenut tietää, mitä jättää pois.']], win: [['raami', 'Kokenut. Nyt mä voin lopettaa neuvomisen. En mä lopeta.']], lose: [['raami', 'Liikaa kaikkea. Valitse.']],
    params: { wall: 'blocks', seed: 9004, minScore: 6.5, theme: 'Piece, jossa on häivytys ja 3D' }, constraints: { timeMin: 22, minColors: 4, maxColors: 7 }, estimateCans: [4, 6], reward: { money: 110, rep: 25 }, penalty: { money: 0, rep: 0 } },
  { id: 'arvo-5', chapter: 1, trial: 5, type: 'jury', title: 'Arvokoe: Mestari', giver: 'raami', district: 'keskusta', spot: 'keskusta-kirjasto',
    brief: 'Koko seinä haltuun. Tausta, kirjaimet ja valo yhdessä.',
    intro: [['raami', 'Mestari ei maalaa kirjaimia. Mestari maalaa seinän.']], win: [['raami', 'Mestari. Mulla ei ole enää mitään opetettavaa. Paitsi kahvinkeitto.']], lose: [['raami', 'Hyvä piece. Mutta seinä jäi sen ympärille yksin.']],
    params: { wall: 'underpass', seed: 9005, minScore: 7, theme: 'Koko seinän kokonaisuus taustoineen' }, constraints: { timeMin: 26, minColors: 5 }, estimateCans: [5, 8], reward: { money: 160, rep: 30 }, penalty: { money: 0, rep: 0 } },
]);
