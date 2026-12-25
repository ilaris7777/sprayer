// "Mitä sulle kuuluu": greetings after days away and the story so far, one line per turning point. Player text in Finnish.
export const GREET = { // [days at least, lines]; nobody scolds, nothing has been lost
  raami: [
    [30, ['Kas. Mä jo mietin, että sulla on oma elämä. Hyvä niin. Otatko kahvia?', 'Pitkästä aikaa. Käsi muistaa enemmän kuin luulet. Aloitetaan rauhassa.', 'Tervetuloa takaisin. Mikään ei mennyt ohi. Kaupunki osaa odottaa.']],
    [7, ['No niin, siinähän sä oot. Pesin sun mukin, ja se on multa paljon.', 'Terve. Kaupunki on tallella, laskin seinät eilen.', 'Siinähän sä. Kukaan ei ole koskenut sun cappeihin. Mä vahdin.']],
    [0, ['Terve. Kahvi ehti jäähtyä, joten keitin uutta.', 'No moi. Pidin sun paikkaa penkillä. Sanni yritti istua siihen.', 'Siinähän sä. Seinä kyseli susta. Mä sanoin, että kohta.']],
  ],
  sanni: [
    [7, ['Hei! Ihana nähdä. Nuorisotalon ovi on ollut auki koko ajan.', 'Moi! Sun hanskat on vielä samassa naulassa.']],
    [0, ['Hei! Tule sisään, täällä on lämmintä ja joku toi pullaa.', 'Moi! Mä just mietin, milloin sä tulet.']],
  ],
};
// in the order of the story: the latest that holds is told
export const BEATS = [
  { text: 'Kaikki alkoi Haaralasta: yksi musta purkki, Pajakoulu ja Raamin liian vahva kahvi.' },
  { when: { done: 'c1-13' }, text: 'Haaralan seinäpäivänä nimesi jäi nuorisotalon seinälle, ja koko kortteli näki sen.' },
  { when: { picked: { 'c2-v1': 'kuva' } }, text: 'Tunneli maalattiin maanantaina harmaaksi, mutta viikon seinäsi jäi Mirjan kuvaan.' },
  { when: { picked: { 'c2-v1': 'buffaa' } }, text: 'Buffasit viikon seinäsi itse, reunasta reunaan. Se huomattiin.' },
  { when: { picked: { 'c2-v1': 'kiisu' } }, text: 'Maalasit viikon seinän vielä kerran Kiisun kanssa, juuri ennen kuin telat tulivat.' },
  { when: { done: 'c2-finale' }, text: 'Tunnelin pitkä seinä oli viikon sinun. Halla katsoi sitä pitkään ja sanoi, että satamassa nähdään.' },
  { when: { picked: { 'c3-05': 'ei' } }, text: 'Halla tarjosi paikkaa Kylmästä Sivusta. Pidit oman nimesi.' },
  { when: { picked: { 'c3-05': 'kylla' } }, text: 'Otit Hallan tarjouksen vastaan ja maalasit seinälle KSV. Satama puhui siitä koko illan.' },
  { when: { picked: { 'c3-05': 'vierekkain' } }, text: 'Maalasitte Hallan kanssa vierekkäin, kumpikin omalla nimellään.' },
  { when: { crew: true }, text: 'Kolme crewiä kutsui samana iltana. Nyt porukkasi on {crew}.' },
  { when: { done: 'c3-finale' }, text: 'Satama Jamin pääkontti on maalattu. Halla väittää, ettei katsonut tulostaulua.' },
  { when: { route: 'crew' }, text: 'Risteyksessä valitsit Crewin tien. Seinä on siitä lähtien ollut yhteinen.' },
  { when: { route: 'muraali' }, text: 'Risteyksessä valitsit Muralistin tien. Talot ovat isompia, ja niillä on mielipiteitä.' },
  { when: { route: 'valo' }, text: 'Risteyksessä valitsit Valojen tien. Siellä nimi näkyy pimeälläkin.' },
  { when: { route: 'puhdas' }, text: 'Risteyksessä valitsit Tunnelin tien. Jonkun pitää huolehtia siitä, että seinä pysyy vapaana.' },
  { when: { done: 'c4-finale' }, text: 'Panimon iso seinä valmistui, ja Tehdaskortteli on nyt vähän sinunkin.' },
  { when: { done: 'c5-finale' }, text: 'Valofestivaalin pääseinä loisti torin päädyssä, ja koko tori taputti.' },
  { when: { done: 'c6-07' }, text: 'Halla näytti sinulle muistikirjansa. Kukaan Kylmästä Sivusta ei ole nähnyt sitä.' },
  { when: { picked: { 'c6-v1': 'yksin' } }, text: 'Vesitornissa on kaksi kylkeä. Päätit, että yksi nimi riittää.' },
  { when: { picked: { 'c6-v1': 'halla' } }, text: 'Kutsuit Hallan vesitornin toiseen kylkeen.' },
  { when: { picked: { 'c6-v1': 'raami' } }, text: 'Kutsuit Raamin vesitornin toiseen kylkeen. Hän oli hetken ihan hiljaa.' },
  { when: { done: 'c6-finale' }, text: 'Vesitornin kylki on sinun. Satamassa soi laivan torvi, kun laskeuduit tikkailta.' },
  { when: { done: 'c7-02' }, text: 'Pilkusta tuli oppilaasi. Hän uskoo kaiken, mitä sanot, joten sano hyvin.' },
  { when: { done: 'c7-08' }, text: 'Kaupungin pisin seinä on valmis, ja iltajunat hidastavat sen kohdalla.' },
  { when: { ending: true }, text: 'Tarinasi sai loppunsa, mutta kaupunki jatkuu. Maanantaina on taas vapaita seiniä.' },
];
