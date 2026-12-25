# Sprayer 6500

Selaimessa toimiva spraymaalauspeli (vain tietokoneelle). Laillista graffitia: spraystudio, opetusmoodi, tuomaristo, battlet, jamit ja turnaukset fiktiivisiä AI-writereita vastaan sekä urapolku toysta kingiksi: neljä reittiä, valintoja, jotka muuttavat tarinaa, ja seitsemän loppua.

- Puhdas JavaScript (ES-moduulit) ja Canvas 2D, ei build-vaihetta eikä palvelinta.
- Peli ei käytä verkkoa, API-avaimia eikä ajonaikaista tekoälyä.

## Pelaaminen

Avaa `index.html` paikallisen palvelimen kautta, esimerkiksi:

```
python3 -m http.server 8765
```

ja selaimessa `http://127.0.0.1:8765/index.html`.

Verkossa: https://ilaris7777.github.io/sprayer/ (GitHub Pages, main-haaran juuri).

## Testit

```
npm test
```

Selaintestit ovat `tools/`-kansiossa (Playwright).
