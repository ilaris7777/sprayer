// A rare one-liner from the rival while both paint: at the start, at half time and when the player gets ahead.
// Each writer has a voice of their own. Never more than two in a battle, and Halla's remark about the player's weak side counts as one.
export const SHOUTS = {
  nappi: { start: 'Mulla tärisee käsi jo valmiiksi!', half: 'Ootko sä jo noin pitkällä?', ahead: 'Hei, odota mua!' },
  sirkka: { start: 'Yks veto. Sit mä oon valmis.', half: 'En oo nostanut purkkia kertaakaan.', ahead: 'Sä nostat purkkia koko ajan ja silti oot edellä.' },
  rosti: { start: 'Fat cap kiinni. Nyt valuu.', half: 'Tää valuma oli tarkotus. Ihan oikeesti.', ahead: 'No nyt sulla on kiire. Mulla ei.' },
  poro: { start: 'Kolme kertaa sama tagi, niin se jää mieleen.', half: 'Kato, kaiku!', ahead: 'Jaa, sä et jääny kuuntelemaan.' },
  utu: { start: 'Ihan rauhassa vaan. Pehmeesti.', half: 'Mun kuplat hengittää jo.', ahead: 'Sä oot nopee. Mä nautin tästä.' },
  kuura: { start: 'Kylmä purkki, hyvä päivä.', half: 'Vielä sata pistettä, niin tää kimaltaa.', ahead: 'Sulla jo hohtaa. Kiva.' },
  kiisu: { start: 'Mä oon sit nopee, varo.', half: 'Oho, meni vähän yli. Ei haittaa.', ahead: 'Mitä? Kukaan ei oo mua nopeempi!' },
  vorna: { start: 'Suoraa viivaa. Ei muuta.', half: 'Fill on tasainen. Jatkan.', ahead: 'Nopeus ei ole linja.' },
  taiga: { start: 'Pakopisteet on merkitty. Voidaan alottaa.', half: 'Puolivälissä, viivaimen mukaan.', ahead: 'Mittaa kerran vielä, ennen kuin iloitset.' },
  halla: { start: 'Mun puoli, sun puoli. Kymmenen senttiä väliin.', half: 'Nyt alkaa kylmetä.', ahead: 'Jaha. Sä oot oppinut jotain.' },
  rautio: { start: 'Ahjo kuumaksi.', half: 'Viisteet vielä, sitten tää on terästä.', ahead: 'Kova tahti. Katotaan, kestääkö se.' },
  hiisi: { start: 'Mä rikon tän ensin. Sit vasta kasaan.', half: 'Onko tää väärin päin? Hyvä.', ahead: 'Hehe. Sulla on kaikki palat paikoillaan. Outoa.' },
  sumu: { start: 'Repäisin just uuden pahvin.', half: 'Pilvet on valmiina, nyt vasta kirjaimet.', ahead: 'Sä katoat mun näkyvistä.' },
  myrsky: { start: 'Nyt lähtee!', half: 'Nuoli paikallaan. Tästä se kiihtyy.', ahead: 'Joo, juokse vaan! Mä tuun perässä.' },
  virta: { start: 'Teippi suorassa. Vesi odottaa.', half: 'Peilikuva puuttuu enää.', ahead: 'Sä virtaat hyvin tänään.' },
  loimu: { start: 'Katotaan, kumpi valaisee seinän.', half: 'Hiillos on kuuma. Nyt liekit.', ahead: 'Sulla palaa. Pidä se hengissä.' },
  tahka: { start: 'Mä oon maalannut tän seinän sata kertaa. Tää on uus kerta.', half: 'Ei valumia. Niin kuin aina.', ahead: 'Hyvä. Mä odotinkin jo jotakuta.' },
  kaamo: { start: '…', half: 'Mä oon kohta valmis.', ahead: 'Hyvä.' },
};
const CHANCE = { start: 0.45, half: 0.55, ahead: 0.6 };
const cm = (list) => { let L = 0; for (const s of list || []) { const p = s.pts || []; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); } return L; };

// host: the element the bubble lives in (the stage). say(text, name) shows it for a while.
export function createShouts(host, random = Math.random) {
  let box = null, t = 0, left = 0, seen = null;
  const hide = () => { clearTimeout(t); box?.classList.remove('on'); };
  function say(text, name) {
    if (!box) { box = document.createElement('div'); box.className = 'btshout'; box.setAttribute('role', 'status'); box.append(document.createElement('b'), document.createElement('span')); host.append(box); }
    box.children[0].textContent = name; box.children[1].textContent = text;
    // under the battle bar and, in the career, under the mission's card when it sits on the same side
    const at = host.getBoundingClientRect(); let y = 8;
    for (const q of ['#battleBar', '.ura-hud']) { const e = document.querySelector(q), r = e && !e.hidden && e.getBoundingClientRect(); if (r?.width && r.right > at.right - 60 && r.top < at.top + 140) y = Math.max(y, r.bottom - at.top); }
    box.style.top = `${Math.round(y + 8)}px`;
    void box.offsetWidth; box.classList.add('on'); clearTimeout(t); t = setTimeout(hide, 5200);
  }
  return {
    say, hide,
    begin(b) { left = 2; seen = { start: false, half: false, ahead: false, behind: false }; hide(); if (b.line) { left--; seen.start = true; say(b.line, b.w.name); } },
    // called a few times a second with the running battle and the player's strokes
    update(b, strokes) {
      if (!seen || left <= 0) return;
      const bank = SHOUTS[b.w.id]; if (!bank) return;
      const go = (k) => { if (seen[k]) return; seen[k] = true; if (random() < CHANCE[k]) { left--; say(bank[k], b.w.name); } };
      const at = b.t - b.delay; if (at < 0) return;
      if (at > 1.5 && at < 6) go('start');
      if (at > b.limitS / 2) go('half');
      if (at > 40 && !seen.ahead && !b.player.done) { const me = cm(strokes), them = cm(b.log.active); if (me < them) seen.behind = true; else if (seen.behind && me > them * 1.1) go('ahead'); }
    },
  };
}
