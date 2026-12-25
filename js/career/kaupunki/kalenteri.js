// What the week in Kivisatama looks like. Data only, used by clock.js.
//   day: 0 = Sunday ... 6 = Saturday (cityDay), icon: apu.js ico(), when: condition (cond.js)
//   types: mission types that get the bonus of the day (none = every painted job), pay / rep: extra share, min: at least this much
//   text: the tooltip on the strip, line: the bonus line on the result
export const WEEKLY = [
  { id: 'buffaus', day: 1, name: 'Buffauspäivä', icon: 'tela', text: 'Vuoroseinät telataan puhtaiksi. Mitä oli, siirtyy muistoksi Omaan seinään.' },
  { id: 'pajailta', day: 3, name: 'Raamin pajailta', icon: 'kuppi', text: 'Tentit ja harjoitukset antavat vähän enemmän mainetta. Kahvi on keitetty aamulla.', types: ['exam', 'mentori', 'apurina', 'harjoitus', 'luonnos'], rep: 0.2, min: 3, line: 'Raamin pajailta' },
  { id: 'toripaiva', day: 6, name: 'Toripäivä', icon: 'tori', when: { chapter: 3 }, text: 'Tilaajat ovat liikkeellä ja lompakot auki. Tilaustöistä maksetaan vähän enemmän.', types: ['tilaus'], pay: 0.1, min: 5, line: 'Toripäivän lisä' },
];
// One of these a week, on a day the week leaves free. The order is drawn for each career.
export const EVENTS = [
  { id: 'kirppu', name: 'Pihakirppis', text: 'Haaralan pihoilla myydään kaikkea, mitä kukaan ei osta. Yleisöä riittää.', pay: 0.1, min: 3, line: 'Kirppisväki maksoi vähän päälle' },
  { id: 'pannukakku', name: 'Pannukakkupäivä', text: 'Sanni paistaa nuorisotalolla. Jono alkaa seinältä.', rep: 0.15, min: 3, line: 'Pannukakkujono katsoi vierestä' },
  { id: 'koirat', name: 'Koirien kaupunkikävely', text: 'Neljäkymmentä koiraa ja niiden ihmiset. Kaikki pysähtyvät samaan kulmaan.', rep: 0.15, min: 3, line: 'Neljäkymmentä koiraa haisteli' },
  { id: 'kuvaajat', name: 'Valokuvakerhon kierros', text: 'Kerho kuvaa kaiken, mikä ei liiku. Sun seinä ei liiku.', rep: 0.2, min: 4, line: 'Valokuvakerho osui paikalle' },
  { id: 'pyorat', name: 'Pyöräviikon avaus', text: 'Tero huoltaa jarruja torilla, ja koko kaupunki polkee tunnelin läpi.', rep: 0.15, min: 3, line: 'Pyöräilijät hidastivat' },
  { id: 'kuoro', name: 'Kuoroharjoitukset ulkona', text: 'Kuoro laulaa siellä, missä kaikuu. Se on yleensä siellä, missä on seinä.', rep: 0.15, min: 3, line: 'Kuoro lauloi taustalla' },
  { id: 'museo', name: 'Museon ilmainen päivä', when: { chapter: 2 }, text: 'Leena avaa vaunut kaikille ja kertoo jokaisesta ruuvista.', rep: 0.15, min: 4, line: 'Museokävijät jäivät katsomaan' },
  { id: 'lautta', name: 'Lautta tulee satamaan', when: { chapter: 3 }, text: 'Kuusisataa matkustajaa, tunti aikaa ja yksi kaupunki kuvattavaksi.', pay: 0.1, min: 5, line: 'Lautan matkustajat maksoivat' },
  { id: 'pulla', name: 'Pullapäivä Paahteella', when: { chapter: 4 }, text: 'Samu paistaa, Raami arvostelee. Kaikilla on hyvä mieli, paitsi pullilla.', pay: 0.08, min: 5, line: 'Pullapäivän tippi' },
  { id: 'runot', name: 'Runoilta Sivupinossa', when: { chapter: 4 }, text: 'Pirkko lukee ääneen. Joku itkee, yleensä Pirkko.', rep: 0.15, min: 5, line: 'Runoillan väki luki seinääsi' },
  { id: 'panimo', name: 'Panimon avoimet ovet', when: { chapter: 4 }, text: 'Ossi esittelee tynnyreitä. Tynnyrit eivät sano mitään, joten Ossi puhuu.', pay: 0.1, min: 5, line: 'Panimon vieraat maksoivat' },
  { id: 'varjot', name: 'Pimeä tunti', when: { chapter: 5 }, text: 'Torikatu sammuttaa valot tunniksi. Aaro harjoittelee, kaupunki kompastelee.', rep: 0.15, min: 6, line: 'Pimeässä hohti vain sun seinä' },
  { id: 'tarkastus', name: 'Vesitornin tarkastus', when: { chapter: 6 }, text: 'Kerttu laskee portaat. Niitä on sama määrä kuin viimeksi.', rep: 0.12, min: 6, line: 'Kerttu näki koko työn ylhäältä' },
  { id: 'vihkot', name: 'Vihkokerho', text: 'Haaralan nuoret kopioivat seiniä ruutupaperille. Nyt ne kopioivat sun seinää.', rep: 0.15, min: 3, line: 'Vihkokerho piirsi mallista' },
  { id: 'arpajaiset', name: 'Nuorisotalon arpajaiset', text: 'Pääpalkinto on polkupyörä. Toinen palkinto on tieto siitä, mihin Tero laittoi ensimmäisen.', pay: 0.1, min: 3, line: 'Arpajaisvoitto meni maalipurkkeihin' },
  { id: 'lokit', name: 'Lokkilaskenta', when: { chapter: 3 }, text: 'Vapaaehtoiset laskevat lokit. Lokit laskevat vapaaehtoiset.', rep: 0.12, min: 4, line: 'Lokkilaskijat laskivat sutkin' },
];
// walls that are washed on Mondays; free: the player's own weekly turn opens there (see rivalmem.js)
export const ROTATING = {
  'haarala-nuta': { free: { done: 'c1-08' } },
  'rata-tunneli': { free: { done: 'c2-02' } },
  'satama-kontti': { free: { done: 'c3-01' } },
  'keskusta-kontit': {},
};
