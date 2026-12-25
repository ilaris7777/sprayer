# Urapolku: suunnitelma

> **Versiosta 34 alkaen** ura on laajempi kuin tässä suunnitelmassa. Tämä dokumentti kuvaa rungon (luvut 1–7), joka on yhä jokaisen uran pohja. Reitit, valinnat, loput, sivutarinat, opetuskeikat, arvokokeet, taidot, talouden uusi käyrä, elävä kaupunki ja salaisuudet ovat dokumentissa [ura2-sopimus.md](ura2-sopimus.md). Ristiriidassa koodi ja uudempi dokumentti voittavat.
>
> Luvut yhdeltä uralta (`node tools/uracheck.mjs`): 509 keikkaa datassa, yhdellä reitillä noin 310 keikkaa ja 75 tuntia, pelkkä juoni noin 32 tuntia. Palkkiot on kerrottu luvun mukaan (`PAY_CURVE`, js/career/economy.js) ja arvorajat ovat 0, 350, 1000, 2200, 3700, 5200 ja 6600 mainetta sekä läpäisty arvokoe.

Toysta kingiksi Kivisatamassa. Ura on aina hardcore: purkit kuluvat, kaikki ostetaan itse, tyhjä on poissa ja vajaat jäävät reppuun. Tämä dokumentti on urapolun koko suunnitelma ja rakentajien työlista. Koodin rajapinta on lopussa.

Kaikki ihmiset, crewit, merkit ja paikat ovat keksittyjä. Ura sisältää vain laillista graffitia: luvalliset seinät, tilaustyöt, jamit ja festivaalit. Pelissä ei ole verkkoa eikä tokeneita.

---

## 1. Tarina

### Kaupunki: Kivisatama
Kivisatama on rannikkokaupunki, jossa on Suomen eniten laillisia seiniä. Kulttuuritoimi on tehnyt seinistä kaupungin tavaramerkin. Kartta on Pajakoulun painattama "laillisten seinien kartta".

| Kaupunginosa | id | Luku | Pinnat (spotit) | Tunnelma |
|---|---|---|---|---|
| Haarala | `haarala` | 1 | Nuorisotalon seinä (buff), Pajakoulu (blocks), Pyöräpajan rullaovi (shutter) | Lähiö, ensimmäiset purkit |
| Ratavarsi | `ratavarsi` | 2 | Pyörätunneli (underpass), Työmaa-aita (wood), Museoraiteet (wagon) | Betoni, vaihtuvat seinät, kilpailu |
| Satamalaituri | `satama` | 3 | Konttirivi (container), Varastohalli (render) | Jamit, crewit, meri |
| Tehdaskortteli | `tehdas` | 4 | Kutomon pääty (brick), Panimon piha (render), Studiokäytävä (blocks) | Tilaukset, oikea raha |
| Torikatu | `keskusta` | 5 | Torin pääty (render, tikkaat), Kirjaston alikulku (underpass) | Muraalit, Valofestivaali |
| Vesitorninmäki | `vesitorni` | 6 | Vesitornin säiliö (tower, tikkaat + suojain), Mäen tukimuuri (blocks) | Kuninkaanseinä |

Rakentajat voivat lisätä spotteja `registerSpot()`-kutsulla. Uudet pinnat (seinät-agentin työ) lisätään spotiksi, kun ne on yhdistetty.

### Henkilöt (`js/career/world.js`, `NPCS`)
- **Raami**, mentori. Vanha Haaralan writer, Pajakoulun vetäjä. Kuiva huumori, liian vahva kahvi. Puhuu puhekieltä.
- **Sanni**, Haaralan nuorisotalon ohjaaja. Seinävuorot ja luvat.
- **Tero**, pyöräpajan omistaja. Ensimmäinen tilaaja.
- **Halla**, arkkikilpailija (writer `halla`). Kylmä Sivu -crewin keulahahmo. Kylmä, tarkka, ei koskaan maalaa toisen päälle. Kaari: kilpailija luvuissa 2–5, liittolainen kuudennessa.
- **Nappi, Rosti, Utu, Kiisu, Vorna, Myrsky**: battle-vastustajat (`js/rivals/writers.js`).
- **Tähkä**, hallitseva King (writer `tahka`). Maalannut vesitornin kolme kertaa. Reilu mutta ylpeä.
- **Jonna Lehtiö**, Satama Jamin järjestäjä.
- **Mirja Saarela**, kulttuuritoimen tuottaja (kaupungin muraalitilaukset).
- **Aaro Kuusela**, Valofestivaalin johtaja.
- **Kallioportin panimo**, Tehdaskorttelin tilaaja.
- Rakentajat lisäävät tarvittaessa enintään 8 uutta henkilöä (esim. museon kuraattori, rakennuttajan työnjohtaja, toy-oppilas epilogiin).

### Crewit (`CREWS`)
| Crew | Lyhenne | Etu |
|---|---|---|
| Yövuoro | YVR | Jamien ja festarien rahapalkinnot +15 % |
| Sävykartta | SVK | Erikoismaalit (neon, kromi, candy) 10 % halvemmalla |
| Betonikukat | BTK | Tilaustöiden maine +15 % |
| Kylmä Sivu | KSV | Hallan crew, kilpailija, ei kutsu pelaajaa |

Kutsu tulee luvussa 3. Pelaaja valitsee yhden. Valinta on pysyvä (`career.d.crew`).

### Sponsorit (`SPONSORS`, fiktiiviset merkit)
| Sponsori | Arvo | Etu |
|---|---|---|
| Routa Maalit | Writer | Matta ja kiilto -15 %, 6 purkin paketti joka luvun alussa |
| Hohka Caps | Writer | Capit puoleen hintaan, kestävät 25 % pidempään |
| Kide Colors | Kokenut | Neon, kromi ja candy -20 % |
| Kaira Tools | Kokenut | Välineet -25 %, emulsio kaksinkertaisena |

Pelaaja voi solmia enintään kaksi sponsorisopimusta (yksi luvussa 4, toinen luvussa 5). Sopimukseen kuuluu velvoite: kaksi sponsorin keikkaa per luku (tilaus- tai festarityyppi, `sponsor: 'routa'`).

### Luvut
1. **Toy** (Haarala). Raamin Pajakoulu, ensimmäiset tentit, nuorisotalon vuorot, Nappi haastaa, Teron ovi. Finaali: Haaralan seinäpäivä. Tavoitearvo: Aloittelija.
2. **Seinän kieli** (Ratavarsi). Tunnelin seinät vaihtuvat viikoittain. Halla ja Kylmä Sivu ilmestyvät. Hengityssuojain tulee pakolliseksi tunnelissa. Ensimmäinen jam (Tunnelijam). Museon vaunu tilauksena. Finaali: tunnelin pitkä seinä Hallan katsoessa. Tavoitearvo: Nouseva.
3. **Crew** (Satamalaituri). Satama Jam kerran kuussa. Kolme crewiä seuraa pelaajaa, kutsu ja valinta. Satama Cup -turnaus. Finaali: Satama Jamin pääkontti, sijoitus kahden parhaan joukkoon. Tavoitearvo: Writer.
4. **Tilaukset** (Tehdaskortteli). Briefit, luonnosten hyväksyttäminen, tela ja sivellin. Ensimmäinen sponsori. Myrsky opettaa wildstylea (battle). Finaali: Kallioportin panimon iso seinä telapohjalla. Tavoitearvo: Kokenut.
5. **Valofestivaali** (Torikatu). Kaupungin muraalit tikkailta, neon, kromi ja candy, festivaalin karsinnat. Halla ja pelaaja saman seinän eri puolilla. Finaali: festivaalin pääseinä. Tavoitearvo: Mestari.
6. **Kuninkaanseinä** (Vesitorninmäki). Kuninkaanturnaus: karsinnat, kaavio, finaali Tähkää vastaan. Halla auttaa (paljastaa Tähkän tyylin). Finaali: vesitornin kylki. Arvo King saavutetaan maineella (4500).
7. **Epilogi: King** (koko kaupunki). Tittelin puolustus, toy-oppilas, vapaat tilaukset ja kuninkaan päivittäiset haasteet. Ei loppua: ura jatkuu.

---

## 2. Arvot (toy → king)

Arvo tulee maineesta (`RANKS` economy.js:ssä). Arvo ei koskaan laske, vaikka maine laskisi sakoista.

| # | Arvo | Maine | Avaa |
|---|---|---|---|
| 0 | Toy | 0 | Haarala |
| 1 | Aloittelija | 120 | Luvun 2 finaali vaatii |
| 2 | Nouseva | 350 | Luvun 3 finaali, crew-kutsu |
| 3 | Writer | 800 | Sponsorit Routa ja Hohka, luvun 4 finaali |
| 4 | Kokenut | 1600 | Sponsorit Kide ja Kaira, luvun 5 finaali |
| 5 | Mestari | 2800 | Kuninkaanturnaus |
| 6 | King | 4500 | Epilogi, vesitornin seinä omana |

Lukuun pääsee finaalilla (`finale: true`), ja finaalit vaativat arvon (`requires.rank`).

---

## 3. Talous

### Purkit ja hinnat (`economy.js`)
| Linja | Hinta / purkki (400 ml) | Kuuden pakkaus |
|---|---|---|
| Matta | 5,90 € | -10 % |
| Kiilto | 6,90 € | -10 % |
| Neon | 8,90 € | -10 % |
| Kromi | 9,90 € | -10 % |
| Candy | 10,90 € | -10 % |

### Kulutus ja riittävyys
Moottori kuluttaa `cap.flow × paine × 3,2 ml/s`. Kaupan arvio käyttää keskimääräistä paineen jaksamista 0,86 ja tasaista 30 cm/s vetoa. Yksi täysi mattapurkki riittää:

| Cap | Suihkua | Viivaa | Hinta | Kestää |
|---|---|---|---|---|
| Universal (vakio, ilmainen) | 3 min 2 s | 55 m | 0 | aina |
| Skinny | 6 min 3 s | 109 m | 0,90 € | 1,4 l |
| Super Skinny | 10 min 6 s | 182 m | 1,20 € | 0,8 l |
| Needle | 7 min 34 s | 136 m | 1,50 € | 0,9 l |
| Pocket | 4 min 20 s | 78 m | 1,00 € | 2,2 l |
| Soft | 2 min 10 s | 39 m | 1,00 € | 1,8 l |
| NY Fat | 1 min 31 s | 27 m | 1,20 € | 2,2 l |
| Pink Fat | 1 min 23 s | 25 m | 1,20 € | 2,2 l |
| Super Fat | 52 s | 16 m | 1,60 € | 2,6 l |
| Astro Fat | 36 s | 11 m | 2,00 € | 3,0 l |
| Calligraphy | 2 min 1 s | 36 m | 2,50 € | 1,8 l |
| Säätö | 1 min 54 s (säätö 3) | 34 m | 6,50 € | 5,0 l |

Kiiltolinja (paine 1,05) kuluu noin 30 % nopeammin, neon ja candy (0,75) noin 6 % hitaammin.

### Välineet (`TOOLS`)
Hengityssuojain 29 €, nitriilihanskat 10 paria 4,50 €, teippi 3,90 €, pahvit 5 kpl 2,50 €, sapluunaveitsi 12 €, blackbook 8 €, isompi reppu (8 purkkia) 35 €, pro-kassi (10 purkkia) 79 €, tikkaat 69 €, tela 24 €, sivellinsarja 14 €, emulsio 1 l 11 € (sävy valitaan), suutinliuote 5 annosta 6 €.
- Vyölle mahtuu 6 purkkia, isolla repulla 8 ja pro-kassilla 10.
- Tela kuluttaa 70 ml emulsiota ja sivellin 12 ml per kastaminen.
- Gear ostetaan kerran. Pack ja pot kuluvat.

### Palkkiot (`payout`)
- Palkkio maksetaan täytenä minimipisteillä. Täydellä 10:llä se on +40 %.
- Uusinta tehdystä keikasta maksaa 35 % (`REPLAY`). Toistuvat (`repeat`) ja päivittäiset (`daily`) maksavat aina täyden.
- Kesken jäänyt tai keskeytetty keikka on sakko (`penalty`). Oletus on 25 % palkkion rahasta ja 30 % maineesta. Sakko ei vie lompakkoa miinukselle.
- Hylätystä (pisteet alle rajan) ei tule sakkoa, mutta maali ja maksu ovat menneet. Battlen tappio voi antaa `lossRep`.

### Tasapaino noin 20 tuntiin
Keskimääräinen keikka yrityksineen kestää noin 13 min: tentti 6–10 min, tuomaristotyö 10–20 min, battle 5–30 min, tarina 1–2 min, tilaus 15–25 min. Kun tarinakeikkoja on 98 ja jokaista yritetään keskimäärin 1,3 kertaa, peliaikaa on noin 98 × 10 min × 1,3 ≈ 21 h. Päälle tulevat päivittäiset tapahtumat ja uusinnat.

| Luku | Keikkoja | Raha (ensimmäiset kerrat, min) | Maine (min) | Maine kertyy | Maali per tuomaristotyö | Tyypillinen ostos |
|---|---|---|---|---|---|---|
| 1 | 14 | ~350 € | ~280 | 280 (Aloittelija) | 1–2 purkkia (6–12 €) | skinny, pinkfat, hanskat |
| 2 | 15 | ~900 € | ~550 | 830 (Writer reunalla) | 2–3 (12–20 €) | suojain, reppu 8, kiilto |
| 3 | 16 | ~1 600 € | ~900 | 1 730 (Kokenut) | 3–4 (20–30 €) | neon, superfat, blackbook |
| 4 | 17 | ~3 200 € | ~1 100 | 2 830 (Mestari) | 4–6 (25–45 €) | tela, sivellin, emulsio, kromi |
| 5 | 16 | ~4 500 € | ~1 100 | 3 930 | 6–12 (40–90 €) | tikkaat, candy, pro-kassi |
| 6 | 12 | ~3 000 € | ~900 | 4 830 (King) | 6–10 (40–80 €) | astrofat, säätö-cap |
| Epilogi | 8 | ~2 000 € | ~600 | 5 400 | vapaa | |

- Maalikulut ovat noin 35–45 % tuloista. Rahaa jää, jos pelaaja suunnittelee, ja loppuu, jos hän tuhlaa.
- Aloitus: 40 €, purkit (2 × musta, valkoinen, keltainen, sininen matta), 2 skinnyä, 1 NY fat ja 4 paria hanskoja.
- Jumiutumisen esto: Pajakoulun siivousvuoro (`c1-06`, toistuva, ei maalia) maksaa 12 € joka toisen keikan jälkeen. Jokaisessa luvussa on yksi samanlainen sivukeikka (`keikka`), joka maksaa 10–15 % luvun keskipalkkiosta. Jos rahaa on alle 6 € ja maalia alle 200 ml, hub näyttää sivukeikan ensimmäisenä (rakentaja D).
- Tentit maksavat 0–12 € ja käyttävät koulun purkkeja. Tentti on halpa tapa ansaita mainetta ilman omaa maalia.

---

## 4. Keikkatyypit

Jokainen keikka on dataa (`registerMissions`). Tyypin käsittelijä rekisteröidään `registerMissionType(type, handler)`. Jos tyypillä ei ole käsittelijää, keikka on piilossa. Siksi rakentajat voivat kirjoittaa jam- ja turnauskeikat jo nyt, ja ne tulevat näkyviin, kun käsittelijä yhdistetään.

| Tyyppi | Kuka tekee | Onnistuminen | Purkit |
|---|---|---|---|
| `exam` tentti | valmis | Tunnin keskiarvo ≥ `params.minScore` (0–100). Tunti: `params.lesson`. | Koulun, maksu `fee` |
| `jury` tuomaristotyö | valmis | Tuomariston keskiarvo ≥ `params.minScore` (1–10), kriteerit `params.criteria {id: min}`, rajoitteet | Omat |
| `tilaus` tilaustyö | valmis (jury + brief) | Kuten jury. Lisäksi tilaajan värit `constraints.requireColors`, brief `params.client {name, wants[]}` | Omat |
| `battle` | valmis | Voitto (`mustWin`) tai omat pisteet ≥ `minScore`. Vastustaja `params.rival`, aika `limitMin` | Omat |
| `tarina` | valmis | Kohtaus `params.scene` toistetaan, aina onnistuu | Ei |
| `keikka` sivukeikka | valmis (tarina) | Kuten tarina, `repeat: true` ja `cooldown` | Ei |
| `jam` | rakentaja C, jam-agentin moodin päälle | Sijoitus ≤ `params.place` tai pisteet ≥ `minScore`. Writerit `params.writers` | Omat |
| `turnaus` | rakentaja C, turnaus-agentin moodin päälle | Pääsee kierrokselle `params.round` tai voittaa | Omat |
| `festari` | rakentaja B | Jury-arvio + yleisöpisteet (värikkyys, koko, `pinta`-kriteeri). Kierrokset `params.round` | Omat |
| `paiva` päivittäinen | rakentaja C, päivän battle -agentin moodin päälle | Moodin oma tulos. `daily: true`, `pool` | Omat |
| `luonnos` blackbook | rakentaja D, blackbook-agentin moodin päälle | Luonnoksen arvio ≥ `minScore`, vaatii `blackbook`-välineen | Ei |
| `kutsu` crew-kutsu | rakentaja D | Pelaaja valitsee crewin (`career.d.crew`) | Ei |
| `sopimus` sponsori | rakentaja D | Pelaaja hyväksyy tai hylkää sponsorin (`career.d.sponsors`) | Ei |
| `tyyli` tyylibattle | rakentaja C, tyylibattle-agentin moodin päälle | Valmiilla kirjainpohjalla, arvio ulkoasusta | Omat |

Yleiset rajoitteet (`constraints`), joita runner tarkistaa kaikille: `timeMin` (aika loppuu, työ arvioidaan), `maxColors`, `minColors`, `requireColors`. Lisäksi `requires.tools` estää aloituksen ilman välinettä ja `consumes` kuluttaa välineitä aloituksessa.

Hardcore koskee kaikkia maalaavia tyyppejä. Vyö täytetään repusta (`pickBelt`), N ottaa saman sävyn seuraavan purkin, tyhjä purkki on poissa, värin vaihto paletista hakee purkin repusta ja vain omistetut capit käyvät. Tela ja sivellin vaativat välineen ja emulsiota.

---

## 5. Avautumispuu

```
Luku 1 Haarala ── c1-13 finaali ──► Luku 2 Ratavarsi (vaatii Aloittelija)
                                        │  suojain pakollinen tunnelissa
                                        └─ c2-finale ──► Luku 3 Satama (vaatii Nouseva)
                                                             │  crew-kutsu (kutsu), reppu 8 suositus
                                                             └─ c3-finale ──► Luku 4 Tehdas (vaatii Writer)
                                                                                 │  sponsori 1, tela + sivellin
                                                                                 └─ c4-finale ──► Luku 5 Torikatu (vaatii Kokenut)
                                                                                                     │  tikkaat, sponsori 2
                                                                                                     └─ c5-finale ──► Luku 6 Vesitorni (vaatii Mestari)
                                                                                                                          └─ c6-finale + King ──► Epilogi
```
- Tentit avaavat seuraavan tentin ja saman tekniikan tuomaristotyöt.
- Battle-vastustajat avautuvat järjestyksessä Nappi → Rosti → Utu → Kiisu → Vorna → Halla → Myrsky → Tähkä.
- Kaupunginosa näkyy kartalla, kun sen luku on auki tai se on avattu palkkiona (`reward.unlock.districts`).

### Loppupeli (King)
- **Kuninkaanturnaus** (luku 6): kolme karsintabattlea, kaavio (turnaus) ja finaali Tähkää vastaan 30 minuutin battlena.
- **Vesitornin kylki**: viimeinen tuomaristotyö, raja 7,5, tikkaat ja suojain vaaditaan.
- **King**-arvo tulee maineesta 4500. Jos maine ei riitä finaalin jälkeen, epilogin keikat ja päivittäiset nostavat sen.
- **Epilogi**: tittelin puolustus (battlet uusia haastajia vastaan), toy-oppilas, kaupungin suurin muraali ja "Kuninkaan päivä" päivittäisissä.

---

## 6. Näkymät

Valmiit (tämä haara):
1. **Tallennuspaikat**: kolme paikkaa, uusi ura omalla tagilla, jatka, poista.
2. **Hub**: käsin piirretty kartta paperilla teippien kanssa, luvun kortti, rahat, maine, arvon mittari, suodatin kaupunginosittain, keikkalista, kartan nastat (pinkki avoin, kulta finaali, vihreä tehty).
3. **Kaupunginosan kortti** hiiren alla.
4. **Brief**: antaja, tarinan rivit, tilaajan brief-lappu, tavoitteet, palkkio, kustannukset, vyön esikatselu.
5. **Kohtaus**: rivit tulevat yksi kerrallaan.
6. **HUD studiossa**: keikan nimi, aika, käytetty maali, Tuomaristolle ja Keskeytä.
7. **Tulos**: leima (HYVÄKSYTTY, HYLÄTTY, KESKEN, VOITTO, TAPPIO), laskurit, kulutus, saadut palkinnot, uusi arvo ja luku.
8. **Kauppa**: Maalit (paletti, linjat, riittävyysarvio per cap), Capit (kesto, kuluma), Välineet, Reppu.

Rakentajille:
9. **Reppu ennen keikkaa** (vyön valinta itse, rakentaja D).
10. **Crew-kutsu** ja **sponsorisopimus** (rakentaja D).
11. **Uran tilastot ja kirjanpito** (`career.d.ledger`, `stats`, rakentaja D).
12. **Kuninkaan seinä**: uran parhaat työt galleriassa (rakentaja D, `gallery.js`).

---

## 7. Rakentajien työlista

Kaikki teksti suomeksi, lyhyesti ja puhekielisesti, ilman ajatusviivoja. Vain keksittyjä nimiä ja laillista graffitia. Jokainen luku on oma tiedosto `js/career/data/chapterN.js` ja yksi import-rivi `data/index.js`:ään.

**Yhteensä 98 tarinakeikkaa + 20 päivittäistä = 118.**

### Rakentaja A: luvut 2 ja 3 (31 keikkaa)
- `chapter2.js` **Ratavarsi, 15 keikkaa**: 4 tenttiä (`p2-hollow`, `p2-kuplat`, `p2-throw2`, `p3-block`), 4 tuomaristotyötä (2 tunnelissa `requires.tools: ['suojain']`, 1 aidalla, 1 vaunun kyljessä), 3 battlea (`utu`, `kiisu`, `halla`), 2 tilausta (museon vaunu, rakennuttajan aita), 1 jam (Tunnelijam, `type: 'jam'`), 1 sivukeikka. Finaali `c2-finale`: tuomaristotyö 6,0, vaatii Aloittelija.
- `chapter3.js` **Satamalaituri, 16 keikkaa**: 3 jamia (Satama Jam 1–3), 1 kutsu (`type: 'kutsu'`, crew-valinta), 3 tuomaristotyötä konteissa, 3 battlea (`vorna`, `kiisu` uusinta, `halla`), 1 turnaus (Satama Cup), 3 tenttiä (`p3-dub`, `p3-3d-pudotus`, `p2-cutback`), 1 tarina (Hallan tarjous), 1 sivukeikka. Finaali `c3-finale` (jam, sijoitus ≤ 2), vaatii Nouseva.
- Jokaisessa keikassa `intro` 1–3 riviä, `win` ja `lose` 1–2 riviä.

### Rakentaja B: luvut 4 ja 5 + festari-tyyppi (33 keikkaa + käsittelijä)
- `chapter4.js` **Tehdaskortteli, 17 keikkaa**: 6 tilausta (panimo ×2, studiot, kulttuuritoimi, kahvila, kirjakauppa) tilaajan värein ja `params.client`-briefein, 5 tenttiä (`p3-3d-palikka`, `p3-fade`, `p3-piece`, `p5-tela-pohja`, `p5-sivellin`), 2 tuomaristotyötä, 2 battlea (`myrsky` ×2), 1 sopimus (`type: 'sopimus'`), 1 sivukeikka. Finaali `c4-finale`: tilaus 6,5, vaatii `tela` ja `sivellin`, Writer.
- `chapter5.js` **Torikatu, 16 keikkaa**: 3 festaria (karsinta, välierä, pääseinä), 3 muraalitilausta (`tikkaat`), 4 tenttiä (`p4-neon`, `p4-kromi`, `p4-candy`, `p5-muraali`), 2 tuomaristotyötä (neon-ilta, kromi), 2 battlea (`halla` ×2), 1 sopimus, 1 sivukeikka. Finaali `c5-finale` (festari 7,0), vaatii Kokenut.
- **Festari-käsittelijä** `js/career/types/festari.js`: jury-pohjainen (kopioi `jury`-käsittelijä), yleisöpisteet (+0–1,5 värikkyydestä ja koosta), kierrokset. Rekisteröi `registerMissionType('festari', ...)`.

### Rakentaja C: luku 6, epilogi, päivittäiset ja moodiliitokset (40 keikkaa + käsittelijät)
- `chapter6.js` **Vesitorninmäki, 12 keikkaa**: 3 karsintabattlea (`myrsky`, `vorna`, `halla`), 1 turnaus (Kuninkaanturnaus), 2 tenttiä (`p4-wild`, `p4-wildfull`), 1 luonnos (tornin luonnos), 2 tarinaa (Halla paljastaa Tähkän tyylin, Raamin viimeinen neuvo), 1 tuomaristotyö (tukimuuri), finaalibattle `tahka` 30 min, finaali `c6-finale` (vesitornin kylki 7,5, `tikkaat` ja `suojain`), vaatii Mestari.
- `epilogi.js` **8 keikkaa** (`chapter: 7`): 3 tittelin puolustusta (battle), 2 toy-oppilasta (tentti `t-*` toistoista, tarinana Raamin roolissa), 2 vapaata tilausta, 1 kaupungin suurin muraali.
- `daily.js` **20 päivittäistä** (`daily: true`, `pool: 'paiva'`, 2 näkyy päivässä): 8 pikatyötä (jury 5 min, 1–2 väriä), 6 päivän battlea (`paiva`-tyyppi tai battle satunnaisella writerillä), 4 tyylibattlea (`tyyli`), 2 kauppapäivää (tarina, alennus `registerPriceMod`).
- **Liitokset muiden agenttien moodeihin**, kun ne on yhdistetty: `jam`, `turnaus`, `paiva`, `tyyli`. Jokainen omaan tiedostoon `js/career/types/<tyyppi>.js`. Malli on `battle`-käsittelijä `missions.js`:ssä: aloita moodi, kutsu `ctx.mountBelt()`, kuuntele moodin tulos ja kutsu `ctx.done({ score, ok })`.

### Rakentaja D: järjestelmät (käsittelijät ja näkymät)
- `luonnos`-käsittelijä blackbookin päälle (vaatii `blackbook`).
- `kutsu`-käsittelijä: kolmen crewin esittely ja valinta, crew-etu `perkKey` on jo käytössä runnerissa.
- `sopimus`-käsittelijä ja sponsorien edut: `registerPriceMod` (alennukset), `career.capLifeMul` (Hohka), luvun alun paketti (`career.on('chapter')`).
- Reppu ennen keikkaa: vyön valinta käsin briefissä (`mountBelt(app, career, run, { prefer })` tai `run.pick`).
- Uran tilastot, kirjanpito ja Kuninkaan seinä (galleria).
- Saavutukset: kuuntele `career.on('*', (ev, p) => ...)` ja `app.on({ career: 'end' })`.
- Jumiutumisen esto: konkurssivinkki hubiin.

### Kirjoitusohjeet
- Palkkiot luvun taulukon mukaan (kohta 3). Toistuvat sivukeikat 10–15 % luvun keskipalkkiosta.
- `estimateCans` jokaiseen maalaavaan keikkaan.
- `seed` jokaiselle tuomaristotyölle, jotta seinä on aina sama.
- Rajat: luku 1 4–5,5, luku 2 5–6, luku 3 5,5–6,5, luku 4 6–6,5, luku 5 6,5–7, luku 6 7–7,5.
- Tunnit (`params.lesson`) ovat id:itä `js/lessons/catalog.js`:stä tai pack-tiedostoista. Tenttiraja 60–80.

---

## 8. Koodin rajapinta

```
js/features/ura.js         valikko "Urapolku" (order 1, group 'hero'), app.ura
js/career/state.js         Career, slotit, tallennus (localStorage 'career' v1)
js/career/economy.js       hinnat, capien kesto, välineet, arvot, palkkiot, riittävyys
js/career/missions.js      keikkadata, tyyppirekisteri, tila, runner, valmiit tyypit
js/career/belt.js          hardcore-vyö (app.career-koukut)
js/career/world.js         kaupunki, kaupunginosat, spotit, henkilöt, crewit, sponsorit, luvut
js/career/hub.js           hub-näkymä
js/career/map.js           kartta canvasilla
js/career/ui.js            HUD, brief, kohtaus, tulos, apufunktiot
js/career/shop.js          kauppa (SHOP_TABS laajennettavissa)
js/career/data/            chapters.js, chapter1.js, index.js
```
Koukut jaettuihin tiedostoihin: `app.js` (newCan, setColor, setLine, setCap, cycleCap, dip kysyvät `app.career`ia), `runner.js` (tapahtuma `lessonDone`), `battle.js` (tapahtuma `battleDone`), `jury-panel.js` (tapahtuma `juryVerdict`).

### Tärkeimmät funktiot
- `registerMissionType(type, { label, icon, usesBelt, hud: { submit, timer, hidden }, describe(m), canStart(m, career, app), start(ctx), submit(ctx), abort(ctx) })`
- `ctx = { app, view, actions, career, m, p, run, ui, done(result), cancel(reason), mountBelt(opts) }`, `result = { score 0–10, ok, unfinished, flat, lines, verdict, bonusMoney, bonusRep }`
- `registerMissions([...])`, `MISSION_BY_ID`, `missionStatus(m, career)`, `boardFor(career, { district })`, `chapterProgress(career, n)`, `dailyPicks(pool)`
- `registerChapter`, `registerDistrict`, `registerSpot`, `registerNpc`, `registerCrew`, `registerSponsor` (world.js)
- `registerPriceMod(fn)` (economy.js), `SHOP_TABS.push({ id, name, render(body, career, refresh) })` (shop.js)
- `getCareer()`: `money`, `rep`, `rank`, `addMoney`, `spend`, `addRep`, `addCan`, `cansOf`, `mlOf`, `canGroups`, `totalMl`, `addCap`, `hasCap`, `wearCap`, `addTool`, `hasTool`, `useTool`, `addPot`, `usePot`, `buyCans`, `buyCap`, `buyTool`, `ms(id)`, `setMs`, `isDone`, `unlock`, `flag`, `setChapter`, `save()`, `on(ev, fn)`
- Tapahtumat: `money`, `rep`, `rank`, `inv`, `mission`, `unlock`, `chapter`, `flag`, `result`, `save`, `load`, `*`. Sovelluksen tapahtumat: `app.emit({ career: 'start' | 'end', id, ok })`.
- `app.ura`: `open()`, `career`, `runner` (`start`, `submit`, `abort`, `active`), `debug` (`newCareer`, `give`, `complete`, `start`, `examAuto`, `snapshot`).
