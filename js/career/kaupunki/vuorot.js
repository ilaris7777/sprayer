// The player's weekly turn on the walls that Monday washes, and the words for it. Data only, used by rivalmem.js.
// A rival can hold the same wall for a week; then the lines come from kilpailijat.js (vuoro, vpois, vjaa).
export const TURNS = {
  'haarala-nuta': { id: 'uu-vuoro-nuta', ch: 1, giver: 'sanni', name: 'nuorisotalo', time: 10,
    brief: 'Nuorisotalon seinä on telattu puhtaaksi, ja viikon vuoro on vapaa. Maalaat, mitä haluat. Maanantaina seinä pestään taas.',
    intro: ['Seinä on pesty ja vuorolista tyhjä. Paitsi ekalla rivillä lukee jo sun nimi. Hups.', 'Kerho maalaa tällä viikolla pahville. Seinä on sun.', 'Mulla on puoli pannua teetä ja tyhjä seinä. Toinen niistä on sulle.', 'Valkoinen seinä näyttää mun mielestä aina vähän yksinäiseltä.'],
    win: ['Otin kuvan ikkunasta. Siinä näkyy myös mun sormi, mutta seinä on hieno.', 'Mä kierrän kotiin tätä kautta koko viikon.', 'Kolme lasta kysyi, missä tollaista oppii. Mä sanoin, että täällä.'],
    lose: ['Seinä ei karkaa mihinkään. Vuoro on yhä sun.', 'Juo teetä ja kokeile uudestaan. Lista odottaa.'] },
  'rata-tunneli': { id: 'uu-vuoro-tunneli', ch: 2, giver: 'mirja', name: 'tunneli', time: 12, tools: ['suojain'],
    brief: 'Telat kävivät, ja tunnelissa on yksi vapaa ruutu. Se on sinun maanantaihin asti. Aihe on vapaa.',
    intro: ['Ruutu neljätoista on vapaa. Merkitsin sen sulle lyijykynällä, sen voi vaihtaa musteeseen.', 'Kansiossa on yksi tyhjä rivi ja mulla yksi hyvä kynä.', 'Virallisesti kysyn, mitä maalaat. Epävirallisesti odotan tätä joka viikko.', 'Pyöräilijät kysyy jo, koska seinässä on taas jotain.'],
    win: ['Kirjasin sen kansioon. Huomautuksiin tuli yksi sana: hieno.', 'Työmatka tunnelin läpi kestää nyt kaksi minuuttia pidempään. Se on hyvä tilasto.', 'Kukaan ei ole valittanut. Se on kaupungilla ylistys.'],
    lose: ['Ruutu on sun maanantaihin. Mä en vie kynää pois.', 'Luonnoskin on asiakirja. Yritetään uudestaan.'] },
  'satama-kontti': { id: 'uu-vuoro-kontti', ch: 3, giver: 'jonna', name: 'kontti', time: 14,
    brief: 'Konttirivistä on yksi kylki pesty ja vapaana. Viikon ajan se on sinun, ja sitten se lähtee taas telattavaksi.',
    intro: ['Kontti kolme on vapaa. Listalla lukee nyt: kontti, kahvi, sä.', 'Laiva lähtee sunnuntaina. Kyljessä saa lukea jotain, mitä kannattaa katsoa.', 'Mulla on kaksi termosta ja yksi tyhjä kontti. Sä saat molemmat.', 'Pelti on pesty. Lokkeja on pyydetty poistumaan, mutta ne ei lue listoja.'],
    win: ['Ruksi listaan. Mä ruksasin sen kahdesti, kun se oli niin hyvä.', 'Nosturikuski pyysi kääntämään kontin, että se näkyy hyttiin.', 'Tästä tulee seuraavan jamin juliste. Mun ei tarvinnut edes miettiä.'],
    lose: ['Ei hätää, listalla on tilaa. Mä siirsin sua vaan yhden rivin alemmas.', 'Pelti antaa anteeksi. Kahvi on yhä kuumaa.'] },
};
// a wish for the week, only a nudge: nobody checks it
export const WISHES = ['jotain, minkä näkee pyörän selästä', 'kirjaimet, jotka nojaa toisiinsa', 'pelkkiä lämpimiä värejä', 'pelkkiä kylmiä värejä', 'yksi kirjain puolta isompi kuin muut', 'outline, josta ei löydä aloituskohtaa', 'jotain hauskaa, jonka huomaa vasta toisella kerralla',
  'varjo, joka lankeaa joka kirjaimessa samaan suuntaan', 'sana, joka ei ole sun tagi', 'kaksi väriä ja paljon tilaa', 'häivytys, jota ei voi osoittaa sormella', 'jotain, mistä Raami sanoisi vain hm', 'kirjaimet, jotka kestää katsoa läheltä', 'seinän oma pinta mukaan työhön'];
// numbers by chapter (index = chapter)
export const TURN_PAY = { money: [0, 9, 15, 24, 36, 48, 60, 70], rep: [0, 5, 8, 12, 15, 18, 22, 25], bar: [4, 4, 4.4, 5, 5.5, 6, 6.4, 6.7] };
export const CLAIM_BAR = [4.6, 4.6, 5, 5.5, 6.1, 6.6, 7, 7.3];
export const BATTLE_PAY = { money: [0, 14, 28, 45, 72, 100, 125, 145], rep: [0, 8, 13, 19, 25, 31, 37, 40] };
// what a rival has noticed in the player's work: the weakest criterion lately (judging/jury.js CRITERIA)
export const WEAK = {
  muoto: ['Sun kirjaimet kaatuilee. Mä en koske niihin, mutta mä katson.', 'Yksi sun kirjaimista asuu aina eri talossa kuin muut.'],
  flow: ['Sun kirjaimet ei puhu toisilleen.', 'Sun viiva pysähtyi viimeksi kahdesti. Mä laskin.'],
  tekniikka: ['Valumat. En sano muuta.', 'Sun reunoista näkee, missä kohtaa sulle tuli kiire.'],
  vari: ['Väreissä sä arvot. Se näkyy.', 'Kolme väriä ja kolme eri mielialaa.'],
  sommittelu: ['Viimeksi sulta loppui seinä kesken.', 'Sä jätit yhden kulman tyhjäksi. Se huutaa vieläkin.'],
  omap: ['Siisti työ. Mä oon vaan nähnyt sen ennenkin.', 'Kenen käsialaa se oli? Ei ainakaan sun.'],
  pinta: ['Sä maalaat seinää niin kuin se olisi paperia.', 'Seinässä on saumat. Mä käytän niitä, sä kierrät ne.'],
};
