# Sprayer 6500

Selaimessa toimiva spraymaalauspeli (vain tietokoneelle). Laillista graffitia: spraystudio, opetusmoodi, tuomaristo ja battle fiktiivisiä AI-writereita vastaan.

- Puhdas JavaScript (ES-moduulit) ja Canvas 2D, ei build-vaihetta eikä palvelinta.
- Peli ei käytä verkkoa, API-avaimia eikä ajonaikaista tekoälyä.

## Pelaaminen

Avaa `index.html` paikallisen palvelimen kautta, esimerkiksi:

```
python3 -m http.server 8765
```

ja selaimessa `http://127.0.0.1:8765/index.html`. Toimii myös GitHub Pagesissa.

## Testit

```
npm test
```

Selaintestit ovat `tools/`-kansiossa (Playwright).
