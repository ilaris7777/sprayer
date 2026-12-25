// The five fictional judges and the comment bank of the jury (data only; the scoring is in jury.js).
// Fictional judges (no real writers). Weights per criterion; bias shifts the score.
export const JUDGES = [
  { id: 'kaari', name: 'Kaari', role: 'Kirjainten vanha koulu', bias: -0.15, w: { muoto: 3, flow: 3, tekniikka: 1.5, vari: 1, sommittelu: 1, omap: 0.8, pinta: 0.5 },
    open: ['Katson ensin kirjaimia ja liikettä.', 'Minulle ratkaisee runko ja rytmi.', 'Kirjain ennen kaikkea.'], hi: 'Tästä pidän:', lo: 'Harjoittele:' },
  { id: 'sumu', name: 'Sumu', role: 'Purkinhallinnan tarkkailija', bias: -0.35, w: { muoto: 1.5, flow: 1, tekniikka: 3.5, vari: 1, sommittelu: 1, omap: 0.6, pinta: 0.6 },
    open: ['Katsoin läheltä, ihan reunoihin asti.', 'Purkki kertoo kaiken.', 'Tekniikka ei valehtele.'], hi: 'Hyvää työtä:', lo: 'Korjaa tämä:' },
  { id: 'neon', name: 'Neon', role: 'Värit ja tunnelma', bias: 0.1, w: { muoto: 1, flow: 1, tekniikka: 1, vari: 3.5, sommittelu: 1.5, omap: 1.5, pinta: 0.8 },
    open: ['Ensivaikutelma tulee väreistä.', 'Väri on se, mikä jää mieleen.', 'Katsoin tätä kymmenen metrin päästä.'], hi: 'Toimii:', lo: 'Kokeile:' },
  { id: 'ruutu', name: 'Ruutu', role: 'Sommittelu ja kokonaisuus', bias: 0, w: { muoto: 1, flow: 1, tekniikka: 1, vari: 1.5, sommittelu: 3, omap: 1, pinta: 2 },
    open: ['Katson koko seinää, en vain teosta.', 'Kokonaisuus ratkaisee.', 'Miten teos istuu paikkaansa?'], hi: 'Onnistunut:', lo: 'Seuraavalla kerralla:' },
  { id: 'kipina', name: 'Kipinä', role: 'Omaperäisyys ja rohkeus', bias: 0.3, w: { muoto: 1, flow: 1.5, tekniikka: 0.6, vari: 1.5, sommittelu: 1, omap: 3.5, pinta: 2 },
    open: ['Haen jotain, mitä en ole nähnyt ennen.', 'Rohkeus palkitaan.', 'Oma ääni kuuluu tai ei kuulu.'], hi: 'Rohkeaa:', lo: 'Uskalla:' },
];

// Comment bank: one good and one bad line per measured part. {v} = value.
export const BANK = {
  solid: { good: ['fillit ovat umpinaisia ja tasaisia', 'täytöt peittävät kauniisti'], bad: ['filleissä on aukkoja ({v} % sisäpinnasta läpikuultavaa) – tee kaksi ohutta kerrosta', 'täyttö jäi laikukkaaksi, limitä vedot tiiviimmin'] },
  edges: { good: ['reunat ovat teräviä', 'muodot erottuvat selvästi'], bad: ['reunat ovat sumeita – mene lähemmäs ja käytä kapeampaa capia reunoihin', 'reunat pehmenivät liikaa, outline terävöittää muodon'] },
  smooth: { good: ['viivat ovat sulavia ja varmoja', 'linja kulkee tärisemättä'], bad: ['viiva tärisee – liikuta koko kättä olkapäästä', 'linjat ovat vapisevia, harjoittele liike ensin ilmassa'] },
  outline: { good: ['outline erottaa fillin hienosti', 'outline kehystää muodon'], bad: ['outline puuttuu tai sulautuu filliin – vedä kontrastiväri reunoille', 'reunat kaipaavat outlinea'] },
  slant: { good: ['kallistus pysyy samana koko työssä', 'rungot nojaavat samaan suuntaan'], bad: ['kallistus vaihtelee (±{v}°) – pidä rungot samassa kulmassa', 'rungot nojaavat eri suuntiin, valitse yksi kulma'] },
  steady: { good: ['vauhti on tasainen', 'kädessä on rytmiä'], bad: ['vauhti vaihtelee vedon aikana – tasainen nopeus antaa tasaisen viivan', 'veto kiihtyy ja hidastuu, pidä sama tahti'] },
  long: { good: ['pitkät yhtenäiset vedot', 'vedot ovat pitkiä ja itsevarmoja'], bad: ['vedot ovat lyhyitä (keskimäärin {v} cm) – vedä yhtenä liikkeenä', 'liikaa pientä nypläystä, pidemmät vedot tuovat flow’ta'] },
  still: { good: ['ei pysähtelyä', 'liike ei jähmety'], bad: ['purkki pysähtyy vedon aikana – pysähdys tekee möykyn', 'pysähdyksiä kesken vedon, jatka liikettä'] },
  drips: { good: ['ei valumia', 'puhdasta, ei yhtään valumaa'], bad: ['valumia {v} kpl – mene kauemmas tai liiku nopeammin', 'maali valui ({v}), ohuemmat kerrokset auttavat'] },
  overspray: { good: ['sumua ei ole juuri yhtään', 'ympäristö pysyi siistinä'], bad: ['ylisumua leviää ympärille – purkki kohtisuoraan ja lähemmäs', 'sumua on paljon, varsinkin isoilla capeilla kauempaa'] },
  distance: { good: ['etäisyys pysyy hyvällä alueella', 'purkki oli koko ajan oikealla etäisyydellä'], bad: ['etäisyys heittelee, pysy 15–25 cm:ssä filleissä', 'välillä purkki oli liian kaukana tai liian lähellä'] },
  close: { good: ['lähityöskentely on hallittua', 'lähivedot ovat siistejä'], bad: ['liian lähellä seinää tulee möykkyjä ja valumia', 'purkki oli usein liian lähellä'] },
  spit: { good: ['purkit pidetty kunnossa', 'ei sylkemistä'], bad: ['purkki sylki – ravista ja vaihda tyhjä ajoissa', 'tyhjenevä purkki jätti roiskeita'] },
  ncolors: { good: ['värimäärä on hallittu ({v})', 'rajattu paletti toimii'], bad: ['värejä on {v} – rajaa 2–4 pääväriin', 'liian monta väriä hajottaa kokonaisuuden'] },
  ncolors1: { good: ['yksi väri, puhdas linja', 'pelkistetty väritys toimii'], bad: ['yksi väri jää tasapaksuksi – lisää toinen väri outlineen tai filliin', 'toinen väri toisi muodon esiin'] },
  ncolors2: { good: ['kaksi väriä ja kova kontrasti', 'fill ja outline, selkeä pari'], bad: ['kolmas sävy varjoon tai valoihin toisi syvyyttä', 'kahden värin lisäksi pieni korostusväri piristäisi'] },
  contrast: { good: ['vaalean ja tumman kontrasti on vahva', 'tummat ja vaaleat sävyt erottuvat'], bad: ['värit ovat liian samaa tummuutta – lisää vaalea tai tumma', 'kontrasti jää laimeaksi'] },
  wall: { good: ['teos erottuu seinästä selvästi', 'irtoaa taustasta komeasti'], bad: ['teos sulautuu seinään – valitse taustasta erottuva sävy', 'seinä ja maali ovat liian samaa sävyä'] },
  harmony: { good: ['sävyt sopivat yhteen', 'värimaailma on harmoninen'], bad: ['sävyt riitelevät – kokeile vastavärejä tai lähisävyjä', 'liian monta eri sävyä kilpailee huomiosta'] },
  special: { good: ['erikoismaalit tuovat lisää', 'kromi/neon/candy on käytetty hyvin'], bad: ['', ''] },
  size: { good: ['teos käyttää seinän tilan hyvin', 'koko on oikea seinälle'], bad: ['teos on seinään nähden pieni – uskalla isommin', 'pieni koko hukkuu seinään, tee isommin'] },
  sizeBig: { good: ['teos käyttää seinän tilan hyvin', 'koko on oikea seinälle'], bad: ['teos täyttää seinän reunoja myöten, jätä tilaa', 'liian täynnä: teos tarvitsee ilmaa ympärilleen'] },
  margin: { good: ['reunoille jää ilmaa', 'tilaa ympärillä on sopivasti'], bad: ['teos ottaa kiinni seinän reunaan', 'reunat ovat ahtaat'] },
  balance: { good: ['tasapaino on hyvä', 'paino jakautuu tasaisesti'], bad: ['paino kallistuu toiselle puolelle – lisää vastapaino', 'teos on toispuoleinen'] },
  clutter: { good: ['ympärillä ei ole irtojälkiä', 'siisti kokonaisuus'], bad: ['ympärillä on irtonaisia läiskiä ({v} kpl)', 'irtojäljet häiritsevät kokonaisuutta'] },
  density: { good: ['muodot ovat tiiviitä', 'tila on käytetty tehokkaasti'], bad: ['muodot jäävät hajanaisiksi', 'elementit ovat liian erillään'] },
  variety: { good: ['monipuolinen keino- ja välinevalikoima', 'useita tekniikoita samassa työssä'], bad: ['kokeile useampaa capia tai välinettä', 'lisää keinoja: kallistettu varjo, fade, maski tai tela'] },
  layers: { good: ['kerrokset rakentuvat oikeassa järjestyksessä', 'fill, linjat ja viimeistely ovat paikallaan'], bad: ['työstä puuttuu kerroksia: fill → outline → valot', 'lisää viimeistely, kuten highlightit tai varjo'] },
  repeat: { good: ['tämä on uusi, ei aiemman toisto', 'oma, uusi ratkaisu'], bad: ['tämä on lähes sama kuin aiempi työsi', 'olet tehnyt saman jo ennen – kokeile uutta'] },
  features: { good: ['seinän {v} on otettu osaksi teosta', 'pinnan yksityiskohdat on käytetty taitavasti'], bad: ['seinän yksityiskohdat jäivät käyttämättä', 'kokeile ottaa putki, ikkuna tai halkeama osaksi teosta'] },
  over: { good: ['ikkunat ja ritilät jätettiin rauhaan', 'kunnioittaa paikkaa'], bad: ['maali meni {v} päälle – kierrä ne tai ota ne osaksi', 'yksityiskohdat sotkeentuivat maaliin'] },
  fit: { good: ['välineet sopivat pintaan', 'pinta ja välineet toimivat yhdessä'], bad: ['karkea pinta vaatii leveämmän capin tai telan', 'huokoinen pinta imee: fat cap tai tela peittää paremmin'] },
  dripsOk: { good: ['tahalliset valumat ({v}) ovat hallittuja ja harkittuja', 'valumat on käytetty tyylikeinona'], bad: ['', ''] },
  tilt: { good: ['kallistetut reunat ja pehmeät varjot ovat hallittuja', 'kallistus tuo varjoihin pehmeyttä oikeissa kohdissa'], bad: ['', ''] },
  tiltAll: { good: ['', ''], bad: ['purkki oli vinossa lähes koko ajan – kallista vain varjoihin ja hehkuihin', 'kallistus sumentaa toisen reunan jokaisesta viivasta, pidä purkki pääosin kohtisuorassa'] },
  dry: { good: ['', ''], bad: ['suihkutit paljon yli 30 cm:stä: maali kuivuu ilmassa rakeiseksi', 'liian kaukaa tulee kuivaa, rakeista pintaa – tule lähemmäs'] },
  fade: { good: ['häivytys liukuu pehmeästi värista toiseen', 'fade on sulava ja värit sekoittuvat kauniisti'], bad: ['', ''] },
  mud: { good: ['', ''], bad: ['värit sekoittuivat sotkuksi ({v} % harmaanruskeaa) – anna kerroksen kuivua tai rajaa sekoitus kapeaksi', 'märät värit sotkeutuivat ruskeiksi: häivytä vain kapealla vyöhykkeellä'] },
  fitSmooth: { good: ['sileällä pinnalla ei yhtään valumaa', 'kevyet kerrokset sileälle pinnalle'], bad: ['sileä pinta valuu helposti, kevyemmät kerrokset', 'metalli ja sileä maali valuvat: liiku nopeammin'] },
};

// The words of one judge: an opening, the strongest part of the judge's favourite criteria and the weakest one.
// crit = the scored criteria of jury.js ({ id: { score, parts: [{ k, s, w, v }] } }), shared = one object for all five judges of a verdict.
export function commentFor({ J, crit, ids, R, score, pick, fill, shared, M, ctx }) { // eslint-disable-line no-unused-vars
  const ranked = [...ids].sort((a, b) => J.w[b] - J.w[a]);
  const parts = ranked.slice(0, 3).flatMap((id) => crit[id].parts.filter((p) => p.w > 0 && BANK[p.k]).map((p) => ({ ...p, jw: J.w[id] })));
  const best = parts.slice().sort((a, b) => b.s * b.jw - a.s * a.jw)[0];
  const worst = parts.slice().sort((a, b) => (a.s - 10) * a.jw - (b.s - 10) * b.jw)[0];
  const lines = [pick(R, J.open)];
  if (best && best.s >= 6.5) lines.push(`${J.hi} ${fill(pick(R, BANK[best.k].good), best.v)}.`);
  if (worst && worst.s < 7.5 && BANK[worst.k].bad[0]) lines.push(`${J.lo} ${fill(pick(R, BANK[worst.k].bad), worst.v)}.`);
  else if (score >= 8) lines.push('Ei juuri mitään moitittavaa.');
  return lines.join(' ');
}
// a judge's own taste in points (-0.6…0.6), found out by playing: (J, M, ctx) => number
export const tasteOf = () => 0;
