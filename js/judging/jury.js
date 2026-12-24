import { HOT_WORD, sigDistance } from './metrics.js';
import { COLOR_BY_ID } from '../data/palette.js';

// The jam jury: seven criteria scored 1–10 from the measurements, five
// fictional judges who weight them differently, and comments from a local
// comment bank. Deterministic for the same wall (seeded by its signature).

const band = (v, ...pts) => {
  if (v <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (v - x0) / (x1 - x0); }
  return pts[pts.length - 1][1];
};
const wmean = (parts) => { let s = 0, w = 0; for (const p of parts) if (p.w > 0 && Number.isFinite(p.s)) { s += p.s * p.w; w += p.w; } return w ? s / w : 5; };
const clamp = (v, a = 1, b = 10) => Math.max(a, Math.min(b, v));
const fmt = (v, d = 0) => v.toFixed(d).replace('.', ',');

export const CRITERIA = [
  { id: 'muoto', name: 'Kirjaimet ja muoto' },
  { id: 'flow', name: 'Flow' },
  { id: 'tekniikka', name: 'Tekniikka' },
  { id: 'vari', name: 'Väri' },
  { id: 'sommittelu', name: 'Sommittelu' },
  { id: 'omap', name: 'Omaperäisyys' },
  { id: 'pinta', name: 'Pinnan käyttö' },
];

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
const BANK = {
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

function criteria(M, ctx) {
  const { img: m, st: s, surface } = M;
  const C = {};
  const lineWork = m.solid < 0.15 || m.fillOfBox < 0.2; // tags, hollows, line drawings
  // forms
  C.muoto = [
    { k: 'solid', s: band(m.holes, [0, 10], [0.03, 9], [0.08, 7], [0.18, 4], [0.35, 1.5]), w: lineWork ? 0 : 2, v: Math.round(m.holes * 100) },
    { k: 'edges', s: band(m.softEdge, [0.25, 10], [0.4, 8], [0.55, 6], [0.7, 3.5], [0.85, 1.5]), w: 1.5 },
    { k: 'smooth', s: band(s.jitter, [0.035, 10], [0.06, 8.5], [0.09, 5.5], [0.13, 3], [0.2, 1.5]), w: s.lines ? (lineWork ? 2.5 : 1.5) : 0 },
    { k: 'outline', s: m.nColors >= 2 ? band(m.outline * (0.5 + m.outlineContrast), [0.05, 3], [0.15, 6], [0.3, 8.5], [0.45, 10]) : 4, w: lineWork ? 0 : 1.5 },
  ];
  // flow
  C.flow = s.lines ? [
    { k: 'slant', s: s.slantSD == null ? 6 : band(s.slantSD, [6, 10], [11, 8.5], [17, 6], [25, 3.5], [35, 1.5]), w: s.slantSD == null || ctx.abstract ? 0 : 2, v: s.slantSD == null ? 0 : Math.round(s.slantSD) },
    { k: 'steady', s: band(s.speedCV, [0.2, 10], [0.35, 8], [0.55, 5.5], [0.8, 3], [1.2, 1.5]), w: 1.5 },
    { k: 'long', s: band(s.meanLen, [1.5, 1.5], [5, 4], [12, 7], [25, 9], [45, 10]), w: 1.5, v: Math.round(s.meanLen) },
    { k: 'still', s: band(s.stillShare, [0.04, 10], [0.12, 7.5], [0.25, 4.5], [0.45, 2]), w: 1 },
  ] : [{ k: 'long', s: 5, w: 1, v: 0 }];
  // technique
  const dripsPerM2 = (s.drips - (s.dripsIntended || 0)) / Math.max(0.25, m.areaCm2 / 10000);
  C.tekniikka = [
    { k: 'drips', s: band(dripsPerM2, [0, 10], [1, 8.5], [3, 6], [7, 3.5], [15, 1.5]), w: 2, v: s.drips - (s.dripsIntended || 0) },
    ...(s.dripsIntended >= 2 ? [{ k: 'dripsOk', s: 9, w: 0.5, v: s.dripsIntended }] : []),
    { k: 'overspray', s: band(m.overspray, [0.01, 10], [0.04, 8], [0.1, 5.5], [0.25, 3], [0.5, 1]), w: 1.5 },
    { k: 'distance', s: band(s.distGood, [0.4, 2.5], [0.7, 6], [0.85, 8.5], [0.95, 10]), w: s.kinds.spray ? 1 : 0 },
    { k: 'close', s: band(s.distClose, [0, 10], [0.08, 7], [0.2, 4], [0.4, 1.5]), w: s.kinds.spray ? 1 : 0 },
    { k: 'solid', s: band(m.holes, [0, 10], [0.04, 8.5], [0.12, 5.5], [0.3, 2]), w: lineWork ? 0 : 1, v: Math.round(m.holes * 100) },
    { k: 'spit', s: band(s.spitS, [0, 10], [1.5, 7], [5, 3.5]), w: s.spitS > 0 ? 0.7 : 0 },
    ...(s.tiltN ? [s.tiltShare > 0.6 ? { k: 'tiltAll', s: band(s.tiltShare, [0.6, 6], [0.9, 4]), w: 1 } : { k: 'tilt', s: 9, w: 0.6 }] : []),
    ...(s.distFar > 0.12 ? [{ k: 'dry', s: band(s.distFar, [0.12, 8], [0.3, 6], [0.6, 3]), w: 1 }] : []),
  ];
  // colour
  const h = m.hues.length;
  // muted cans used on purpose (greys, browns): their colour is not a muddy mix
  const greyCans = (s.colors || []).some((id) => /^g[1-6]$/.test(id) || COLOR_BY_ID[id]?.family === 'Ruskea');
  // grey-brown mix, or colours blended all over with no drawn structure on top
  const overmix = !s.lineLenCm && !s.kinds.roller && !s.kinds.brush ? Math.max(0, (m.blend - 0.08) * 4) : 0;
  const mud = Math.max(greyCans ? 0 : (m.mud || 0), overmix);
  // a fade makes in-between hues (yellow + blue → green): they are not clashing colours
  const hEff = m.blend > 0.03 && h >= 3 ? h - 1 : h;
  const harmony = hEff <= 1 ? 8.5 : hEff === 2 ? (m.hueSpread > 140 ? 10 : m.hueSpread < 50 ? 9 : 7.5) : hEff === 3 ? (m.hueSpread > 100 ? 8.5 : 7.5) : hEff === 4 ? 6.5 : band(hEff, [5, 5], [8, 3]);
  const special = Object.entries(m.finish).filter(([k, v]) => ['chrome', 'neon', 'candy'].includes(k) && v > 0.03).length;
  C.vari = [
    { k: m.nColors <= 1 ? 'ncolors1' : m.nColors === 2 ? 'ncolors2' : 'ncolors', s: band(m.nColors, [1, 4.5], [2, 8], [3, 9.5], [4, 10], [5, 9], [6, 7.5], [8, 5], [12, 3]), w: 1.5, v: m.nColors },
    { k: 'contrast', s: band(m.lumRange, [0.08, 2.5], [0.2, 5], [0.38, 8], [0.55, 10]), w: m.nColors >= 2 ? 1.5 : 0 },
    { k: 'wall', s: band(m.wallContrast, [0.04, 1.5], [0.1, 4.5], [0.18, 7.5], [0.28, 10]), w: 1.5 },
    { k: 'harmony', s: harmony, w: 1.5 },
    ...(special ? [{ k: 'special', s: 9 + special * 0.5, w: 0.6 }] : []),
    ...(m.blend > 0.02 && m.nColors >= 2 && !lineWork ? [{ k: 'fade', s: band(m.blend, [0.02, 7.5], [0.06, 9], [0.12, 10]), w: 1 }] : []),
    ...(mud > 0.12 ? [{ k: 'mud', s: band(mud, [0.12, 6], [0.3, 3.5], [0.5, 1.5]), w: 1.5, v: Math.round(mud * 100) }] : []),
  ];
  // composition
  C.sommittelu = [
    { k: m.sizeUse > 0.6 ? 'sizeBig' : 'size', s: band(m.sizeUse, [0.005, 1.5], [0.03, 4.5], [0.08, 7], [0.16, 9], [0.25, 10], [0.6, 10], [0.85, 7], [0.97, 5]), w: 1.5 },
    { k: 'margin', s: band(m.margin, [0, 3], [2, 5.5], [6, 8.5], [12, 10]), w: 1 },
    { k: 'balance', s: band(Math.abs(m.balanceX), [0.02, 10], [0.07, 8], [0.13, 5], [0.22, 2.5]), w: 1.2 },
    { k: 'clutter', s: band(m.stray, [0, 10], [0.02, 8], [0.06, 5.5], [0.15, 3], [0.3, 1]), w: 1.2, v: m.strayBits },
    { k: 'density', s: band(m.fillOfBox, [0.04, 2.5], [0.12, 5.5], [0.25, 8.5], [0.4, 10]), w: lineWork ? 0 : 0.8 },
  ];
  // originality
  const tools = new Set(Object.keys(s.kinds));
  let variety = 3.5 + Math.min(3.5, s.caps.length * 0.9) + (tools.size - 1) * 1.2 + (s.masks.length ? 1 : 0) + Math.min(1.5, s.special.length * 0.8) + (s.softUse ? 1 : 0) + (s.tiltN >= 2 && s.tiltShare <= 0.6 ? 1 : 0) + (m.blend > 0.03 ? 0.8 : 0);
  variety = clamp(variety);
  const layers = clamp(3 + (s.fillThenLine && !lineWork ? 3 : 0) + Math.min(2, s.highlights * 0.7) + Math.min(2, s.colorChanges * 0.25) + (m.outline > 0.2 ? 1 : 0));
  const nearest = ctx.previous?.length ? Math.min(...ctx.previous.map((p) => sigDistance(m.sig, p))) : 1;
  C.omap = [
    { k: 'variety', s: variety, w: 1.5 },
    { k: 'layers', s: layers, w: 1.5 },
    ...(nearest < 0.12 ? [{ k: 'repeat', s: nearest < 0.05 ? 1 : 4, w: 3 }] : ctx.previous?.length ? [{ k: 'repeat', s: 8.5, w: 0.5 }] : []),
  ];
  // surface
  const feats = m.features || [];
  const used = feats.filter((f) => f.ring > 0.2 && f.over < 0.6);
  const over = feats.filter((f) => [2, 3, 7].includes(f.id) && f.over > 0.45);
  const porous = (surface.absorb ?? 0.3) > 0.35 || (surface.rough ?? 0.3) > 0.4;
  const smooth = (surface.absorb ?? 0.3) < 0.15;
  const fatShare = s.caps.filter((c) => ['nyfat', 'pinkfat', 'superfat', 'astrofat', 'soft'].includes(c)).length + (s.kinds.roller ? 2 : 0);
  let fit = 8;
  if (porous) fit += fatShare ? 1.5 : -2.5;
  if (smooth) fit += s.drips === 0 ? 1.5 : -Math.min(4, s.drips);
  C.pinta = [
    ...(feats.length ? [{ k: 'features', s: used.length ? clamp(6.5 + used.length * 1.8) : 4, w: 2, v: used.map((f) => HOT_WORD[f.id]).filter(Boolean).slice(0, 2).join(' ja ') || 'yksityiskohdat' }] : []),
    ...(over.length ? [{ k: 'over', s: clamp(5 - over.length * 1.5), w: 1.5, v: over.map((f) => HOT_WORD[f.id]).join(' ja ') }] : feats.length ? [{ k: 'over', s: 9, w: 0.5 }] : []),
    { k: smooth ? 'fitSmooth' : 'fit', s: clamp(fit), w: 1.2 },
  ];
  const out = {};
  for (const c of CRITERIA) {
    let v = wmean(C[c.id]);
    if (c.id === 'tekniikka') { const big = C[c.id].filter((p) => p.w >= 0.7); if (big.length) v = 0.6 * v + 0.4 * Math.min(...big.map((p) => p.s)); }
    out[c.id] = { score: clamp(v), parts: C[c.id] };
  }
  // overall impression: craft, can control and ambition. A judge looks at the
  // whole piece first, so a clean but empty or messy piece cannot score high
  // on the side criteria either.
  const q = (id, k) => (C[id].find((p) => p.k === k)?.s ?? 5) / 10;
  const coh = band(s.isolation, [5, 1], [15, 0.6], [30, 0.2]);
  const disc = lineWork ? band(m.nColors, [2, 1], [3, 0.75], [4, 0.45], [6, 0.12]) : 1;
  const parts = lineWork ? [q('muoto', 'smooth'), s.slantSD == null ? 0.4 : q('flow', 'slant'), coh] : [q('muoto', 'solid'), q('muoto', 'edges'), band(m.fillOfBox, [0.03, 0.1], [0.1, 0.4], [0.2, 0.7], [0.35, 0.9], [0.5, 1]), coh];
  const hard = lineWork ? [parts[0], disc] : parts.slice(0, 3); // slant only counts in the average
  const craft = 0.5 * Math.min(...hard) + 0.5 * parts.reduce((a, v) => a + v, 0) / parts.length;
  const tech = out.tekniikka.score / 10;
  const structure = Math.min(1, (m.nColors >= 2 ? 0.3 : 0) + Math.min(0.3, m.outline * (0.4 + m.outlineContrast)) + (s.fillThenLine ? 0.2 : 0) + (s.highlights ? 0.1 : 0) + (s.colorChanges >= 3 ? 0.1 : 0) + (s.masks.length ? 0.2 : 0) + (s.kinds.roller || s.kinds.brush ? 0.1 : 0) + (m.blend > 0.03 ? 0.1 : 0) + (s.tiltN >= 2 && s.tiltShare <= 0.6 ? 0.1 : 0));
  const complexity = lineWork ? 0.5 : Math.max(band(Math.max(m.lineness, s.lineLenCm / Math.sqrt(m.areaCm2)), [4.6, 0], [6.5, 0.6], [9, 1]), (s.kinds.roller || s.kinds.brush || s.lineLenCm > 0) ? band(m.nColors + (m.blend > 0.03 ? 1 : 0), [2, 0], [3, 0.55], [5, 0.9]) : 0);
  const size = band(m.areaCm2, [150, 0.15], [600, 0.5], [2000, 0.8], [5000, 1]);
  const ambition = lineWork ? 0.45 + 0.3 * size + 0.15 * structure : 0.2 * size + 0.35 * structure + 0.45 * complexity;
  const mudQ = mud > 0.12 ? band(mud, [0.12, 0.75], [0.3, 0.45], [0.5, 0.2]) : 1;
  const Q = (0.5 * Math.min(craft, tech, ambition) + 0.5 * (craft + tech + ambition) / 3) * Math.sqrt(mudQ);
  const cap = band(Q, [0.3, 2], [0.45, 3.5], [0.6, 5.5], [0.75, 7.5], [0.9, 9.3], [1, 10]);
  for (const c of CRITERIA) { const o = out[c.id]; if (o.score > cap) o.score = clamp(cap + (o.score - cap) * 0.2); }
  out._q = { craft, tech, ambition, Q, cap };
  return out;
}

function hashSig(sig) { let h = 2166136261; for (const v of sig || []) { h ^= v; h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];
const fill = (t, v) => t.replace('{v}', v == null ? '' : String(v));

export const TITLES = [
  [9, 'Kingin tasoa', 'Seinä pysäyttää koko jamin.'],
  [8, 'Burner', 'Tämä polttaa: valmis, puhdas ja oma.'],
  [6.5, 'Vahva piece', 'Hyvä kokonaisuus, pari kohtaa hiottavaa.'],
  [5, 'Hyvä', 'Perusasiat ovat hallussa.'],
  [3.5, 'Ihan ok', 'Suunta on oikea, harjoittele perusteita.'],
  [0, 'Toy-taso', 'Kaikki aloittavat tästä. Tunneilla pääsee eteenpäin.'],
];

// mode: 'style' (opt-in, tyylibattle): the letters came from a ready template, so the
// judges weigh visual impression and style over letter structure.
const STYLE_W = { muoto: 0.35, flow: 0.6, tekniikka: 1, vari: 1.5, sommittelu: 1.3, omap: 1.4, pinta: 1 };
// verdict(M, { previous: [sig], abstract?, mode? }) -> result for the jury panel and the gallery.
// abstract: true (opt-in) drops the letter slant from Flow: abstract work is not meant to read as letters.
export function verdict(M, ctx = {}) {
  const m = M.img, s = M.st;
  if (m.empty) return { refused: true, reason: 'Seinä on tyhjä. Maalaa jotain, niin tuomaristo arvioi sen.' };
  if (m.areaCm2 < 120 || s.n < 2) return { refused: true, reason: 'Keskeneräistä ei arvioida. Jamissa keskeneräinen työ saa nolla pistettä.' };
  const crit = criteria(M, ctx);
  const R = rng(hashSig(m.sig) ^ (ctx.salt || 0));
  const judges = JUDGES.map((J0) => {
    const J = ctx.mode === 'style' ? { ...J0, w: Object.fromEntries(CRITERIA.map((c) => [c.id, J0.w[c.id] * STYLE_W[c.id]])) } : J0;
    let sw = 0, sc = 0;
    for (const c of CRITERIA) { sc += crit[c.id].score * J.w[c.id]; sw += J.w[c.id]; }
    const score = clamp(Math.round((sc / sw + J.bias + (R() - 0.5) * 0.5) * 10) / 10);
    // comment: strongest part of the judge's favourite criteria, weakest part of the same
    const ranked = CRITERIA.map((c) => c.id).sort((a, b) => J.w[b] - J.w[a]);
    const parts = ranked.slice(0, 3).flatMap((id) => crit[id].parts.filter((p) => p.w > 0 && BANK[p.k]).map((p) => ({ ...p, jw: J.w[id] })));
    const best = parts.slice().sort((a, b) => b.s * b.jw - a.s * a.jw)[0];
    const worst = parts.slice().sort((a, b) => (a.s - 10) * a.jw - (b.s - 10) * b.jw)[0];
    const lines = [pick(R, J.open)];
    if (best && best.s >= 6.5) lines.push(`${J.hi} ${fill(pick(R, BANK[best.k].good), best.v)}.`);
    if (worst && worst.s < 7.5 && BANK[worst.k].bad[0]) lines.push(`${J.lo} ${fill(pick(R, BANK[worst.k].bad), worst.v)}.`);
    else if (score >= 8) lines.push('Ei juuri mitään moitittavaa.');
    return { id: J.id, name: J.name, role: J.role, score, comment: lines.join(' ') };
  });
  const total = Math.round(judges.reduce((a, j) => a + j.score, 0) / judges.length * 10) / 10;
  const [, title, line] = TITLES.find(([t]) => total >= t);
  const criteriaOut = CRITERIA.map((c) => ({ id: c.id, name: c.name, score: Math.round(crit[c.id].score * 10) / 10 }));
  return { total, title, line, judges, criteria: criteriaOut, q: crit._q, sig: m.sig, at: Date.now() };
}

export const fmtScore = (v) => fmt(v, 1);
