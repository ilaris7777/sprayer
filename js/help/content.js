// Help content for the F1 / Ohjeet dialog. Every key here is checked against js/ui/input.js,
// js/ui/stencil-editor.js and js/app.js. Rows: [keys, text]; keys use '+' for combos and ' / ' for alternatives.
// Cards: { t: title, d: text }. Caps, paints and wet tools come from the game data so they never go stale.
import { CAPS } from '../data/caps.js';
import { PAINTS } from '../data/paints.js';
import { WET } from '../data/wettools.js';
import { MENU_EXT } from '../ui/menu-ext.js';

// Short descriptions of the feature modes in the main menu (by menu id); other entries use their menu subtitle.
const MODE_TEXT = {
  ura: 'Toysta kingiksi tehtävä kerrallaan. Ansaitse rahaa, osta kaupasta purkkeja ja nouse uralla tasolta toiselle.',
  paivan: 'Sama vastustaja, seinä, tyyli ja sana kaikille tänään. Yksi pisteytetty yritys päivässä, sen jälkeen voit harjoitella. Pelaa joka päivä, niin putki kasvaa.',
  tyylibattle: 'Valitse tyyli ja sana. Kirjainpohja on valmiina seinällä, ja tuomarit katsovat ilmettä enemmän kuin kirjainten rakennetta.',
  jam: 'Pitkä seinä, sinä ja 2–4 writeriä yhtä aikaa, jokaisella oma slotti. Pysy omalla alueellasi, tuomaristo arvioi kaikki.',
  turnaus: 'Kahdeksan writerin pudotuspeli: puolivälierä, välierä ja finaali. Joka kierroksella uusi seinä, uusi tyyli ja vähemmän aikaa. Pärjäämällä saat tittelit.',
  luonnoskirja: 'Luonnostele kirjaimet ja tyylit ensin paperille. Tehtävät opettavat, mitä kannattaa miettiä ennen seinää.',
  saavutukset: 'Tarrat, tilastot ja ennätykset. Uusi tarra ilmoittaa itsestään heti, kun avaat sen.',
};

export function helpSections() {
  return [
    {
      id: 'ohjaus', title: 'Ohjaus', icon: 'M4 4h16v16H4zM8 9h2M14 9h2M8 15h8',
      lead: 'Purkki, näkymä ja tiedostot. Hiiri tai piirtopöytä, näppäimet vasemmalla kädellä.',
      groups: [
        { t: 'Spray', rows: [
          ['Vasen painike', 'suihkuta niin kauan kuin painat'],
          ['Rulla', 'etäisyys seinästä 2–60 cm: lähellä terävä, kaukana pehmeä'],
          ['W / S', 'lähemmäs / kauemmas kesken vedon (flare)'],
          ['L', 'lukitse etäisyys, jolloin rulla zoomaa'],
          ['Alt+1 / Alt+2 / Alt+3', 'suosikkietäisyys'],
          ['Alt+Shift+1', 'tallenna nykyinen etäisyys suosikiksi (myös 2 ja 3)'],
          ['A pohjassa+hiiri', 'kallista purkkia 0–60°, lukittuu kun päästät'],
          ['A napautus', 'purkki takaisin kohtisuoraan'],
          ['Shift+klikkaus', 'suora veto edellisen vedon päästä'],
          ['Shift+rulla', 'calligraphy-capin kulma'],
          ['Alt+klikkaus', 'poimi väri seinältä'],
          ['Oikea painike', 'ympyrävalikko: purkit ja työkalut'],
          ['Piirtopöytä', 'kynän paine on virtaus, kallistus kallistaa purkkia'],
        ] },
        { t: 'Näkymä', rows: [
          ['Ctrl+rulla / Ctrl++ / Ctrl+−', 'zoomaa (myös trackpadin nipistys)'],
          ['Ctrl+0', 'sovita seinä ruutuun'],
          ['Ctrl+1', 'zoomaa 100 %'],
          ['Välilyönti+veto / Keskipainike', 'siirrä näkymää'],
          ['Tab', 'piilota paneelit, paina uudelleen palauttaaksesi'],
          ['F', 'koko näyttö'],
          ['Esc', 'poista maskin valinta ja sulje ympyrävalikko'],
        ] },
        { t: 'Historia ja tiedosto', rows: [
          ['Ctrl+Z', 'kumoa'],
          ['Ctrl+Shift+Z / Ctrl+Y', 'tee uudelleen'],
          ['Ctrl+S', 'lataa seinä PNG-kuvana'],
          ['Ctrl+Shift+S', 'tallenna teos galleriaan'],
          ['F1', 'nämä ohjeet'],
          ['F2', 'testaajan säätöpaneeli'],
        ] },
      ],
    },
    {
      id: 'tyokalut', title: 'Työkalut', icon: 'M14 4l6 6-9 9H5v-6zM12 6l6 6',
      lead: 'Jokaisella työkalulla on oma näppäin. Valittu näkyy vasemmalla palkissa.',
      groups: [
        { t: 'Valinta', rows: [
          ['B', 'spray'],
          ['J', 'tela: pohjamaalaus ja roller-kirjaimet'],
          ['K', 'sivellin: outlinet ja tekstit'],
          ['T', 'maalarinteippi'],
          ['C', 'pahvimaski'],
          ['V', 'sapluuna'],
          ['X', 'tarra'],
          ['Y', 'wheat paste'],
          ['I', 'pipetti'],
          ['H / Välilyönti', 'käsi eli näkymän siirto'],
        ] },
        { t: 'Tela ja sivellin', rows: [
          ['D', 'kasta maaliin, maali loppuu vedon aikana'],
          ['Rulla / Q / E', 'telan leveys tai siveltimen koko'],
          ['Paletti', 'emulsion väri'],
          ['Piirtopöydän paine', 'siveltimen viivan leveys'],
        ] },
        { t: 'Tarra ja wheat paste', rows: [
          ['Klikkaus', 'lyö tarra tai liisteröi kuva seinään'],
          ['Shift+rulla', 'käännä ennen kiinnitystä'],
          ['P', 'irrota tarra kursorin alta, päälle maalattu maali lähtee mukana'],
        ] },
      ],
    },
    {
      id: 'maalit', title: 'Maalit ja capit', icon: 'M8 9h8v12H8zM10 9V6h4v3M12 6V3',
      lead: 'Reppuun mahtuu kymmenen purkkia. Cap eli suutin päättää viivan leveyden ja reunan.',
      groups: [
        { t: 'Purkki', rows: [
          ['1–0', 'valitse purkki repusta'],
          ['Q / E', 'vaihda cap'],
          ['Shift+Q / Shift+E', 'säätö-capin leveys 1–5'],
          ['R pohjassa', 'ravista purkkia'],
          ['U', 'puhdista tukkeutunut suutin'],
          ['N', 'ota uusi purkki samaa väriä'],
        ] },
        { t: 'Capit', rows: CAPS.map((c) => [c.name, `${c.cls}: ${c.use}`]), plain: true },
        { t: 'Maalisarjat', rows: Object.values(PAINTS).map((p) => [p.name, p.note]), plain: true },
        { t: 'Telat ja siveltimet', rows: WET.map((w) => [w.name, w.use]), plain: true },
      ],
    },
    {
      id: 'maskit', title: 'Maskit ja sapluunat', icon: 'M3 4h18v16H3zM12 7l1.6 3.4 3.7.5-2.7 2.6.7 3.7L12 15.4 8.7 17.2l.7-3.7-2.7-2.6 3.7-.5z',
      lead: 'Teippi, pahvi ja sapluuna suojaavat seinää. Maalaa yli ja irrota, niin reuna jää terävä.',
      groups: [
        { t: 'Maskien käsittely', rows: [
          ['Raahaa', 'siirrä maskia'],
          ['Pinkki kahva', 'käännä'],
          ['Shift+rulla', 'käännä valittua maskia'],
          ['Alt+rulla', 'pahvin tai sapluunan etäisyys seinästä, eli reunan pehmeys'],
          ['Ctrl+Alt+rulla', 'sapluunan koko'],
          ['[ / ]', 'sapluunan kerros'],
          ['P', 'irrota valittu'],
          ['Shift+P', 'irrota kaikki'],
          ['Delete', 'poista valittu'],
        ] },
        { t: 'Teippi ja pahvi', rows: [
          ['Veto', 'teippi seinään, Shift lukitsee 15° askeleet'],
          ['Ctrl+veto teipin päästä', 'jatka teippiä'],
          ['Rulla', 'teipin leveys 5 / 2,5 cm'],
          ['Veto nurkasta nurkkaan', 'pahvi, pelkkä klikkaus tekee 70 × 50 cm pahvin'],
          ['Nurkka- ja reunakahvat', 'venytä pahvia'],
          ['Shift+C', 'revitty reuna uusille pahveille'],
        ] },
        { t: 'Kohdistus', rows: [
          ['G', 'kohdistus päälle / pois: maskit, seinän saumat, ruudukko ja kulmat'],
          ['Alt vedon aikana', 'ohita kohdistus'],
        ] },
        { t: 'Leikkuupöytä', rows: [
          ['F', 'vapaa veitsi'],
          ['G', 'monikulmio: klikkaa kulmat, Enter tai tuplaklikkaus sulkee'],
          ['R / E', 'suorakulmio / ellipsi'],
          ['L', 'viivain: Enter lopettaa, Backspace poistaa pisteen'],
          ['M', 'leimasin: Q / W kääntää 15°, [ ] koko'],
          ['P', 'kuviointi: vedä alue täyteen muotoa'],
          ['X', 'vaihda leikkaa / paikkaa'],
          ['Alt', 'viivaimen vapaa kulma'],
          ['Ctrl+Z', 'kumoa leikkaus'],
        ] },
      ],
    },
    {
      id: 'muodot', title: 'Pelimuodot', icon: 'M4 6h16M4 12h16M4 18h10',
      lead: 'Kaikki löytyvät päävalikosta. Valikkoon pääset yläpalkin Valikko-napista.',
      groups: [
        { t: 'Päävalikko', cards: [
          { t: 'Maalaa', d: 'Vapaa maalaus omalla seinällä. Valitse spotti, ja seinä arvotaan joka kerta vähän erilaiseksi.' },
          { t: 'Blackbook', d: 'Galleria tallennetuille teoksille. Tallenna Ctrl+Shift+S tai Tallenna galleriaan -napista.' },
          { t: 'Opetus', d: 'Oppipolku ja tyylikoulu. Malli maalataan eteesi, apuviivat näyttävät suunnan ja arvio kertoo tähdet.' },
          { t: 'Battle', d: 'Kaksinkamppailu tekoälywriteriä vastaan samalla seinällä. Voitto avaa seuraavan vastustajan.' },
          { t: 'Tuomaristo', d: 'Yläpalkin Tuomaristo arvioi vapaan maalauksen: viisi tuomaria, jokaisella oma maku.' },
          { t: 'Aikakuvaus', d: 'Yläpalkin Aikakuvaus toistaa maalauksen vedosta vetoon nopeutettuna. Sen voi tallentaa videoksi.' },
        ] },
        { t: 'Kisat, ura ja muut', cards: () => MENU_EXT.map((m) => ({ t: m.title, d: MODE_TEXT[m.go] || m.sub || '' })) },
      ],
    },
    {
      id: 'vinkit', title: 'Vinkit', icon: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
      lead: 'Pieniä asioita, jotka erottavat siistin piecen sotkusta.',
      groups: [
        { t: 'Purkki', cards: [
          { t: 'Ravista aina', d: 'Pidä R pohjassa ennen vetoa. Ravistamaton purkki sylkee, peittää huonosti ja tukkeutuu helpommin.' },
          { t: 'Nopeus ja etäisyys', d: 'Hidas veto läheltä kerää maalia ja alkaa valua. Kun haluat paksun viivan, mene kauemmas, älä hitaammaksi.' },
          { t: 'Tukkeutunut suutin', d: 'Jos suihku pätkii, paina U. Super Skinny tukkeutuu herkimmin, Pocket ja leveät capit vähiten.' },
          { t: 'Flare', d: 'Paina S kesken vedon, niin purkki loittonee ja viivan pää pehmenee. W tuo takaisin.' },
        ] },
        { t: 'Teos', cards: [
          { t: 'Järjestys', d: 'Fill ensin leveällä capilla, sitten fade, outline skinnyllä ja viimeisenä kiillot. Ylimääräiset reunat siistitään lopuksi.' },
          { t: 'Neon ja candy', d: 'Neon peittää heikosti, joten maalaa valkoinen pohja alle. Candy on läpikuultava ja syvenee kerros kerrokselta.' },
          { t: 'Kromi', d: 'Kromi-fill ja musta outline ovat klassinen pari. Vedä outline vasta, kun fill on valmis.' },
          { t: 'Pehmeä reuna', d: 'Nosta pahvia Alt+rullalla. Mitä kauempana pahvi on seinästä, sitä pehmeämpi reuna.' },
          { t: 'Katso kokonaisuutta', d: 'Paina Tab ja Ctrl+0. Koko seinä ilman paneeleja näyttää heti, mikä vielä puuttuu.' },
          { t: 'Tallenna ajoissa', d: 'Uusi seinä tyhjentää maalauksen. Tallenna galleriaan ennen vaihtoa.' },
        ] },
      ],
    },
  ];
}
