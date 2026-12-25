import { onCareer } from '../career/state.js';

// What the jury knows about the situation. Free mode: nothing. A career mission: { letters: { word } | absent, abstract, career, previous, bar }.
// Read by judgeWall (ui/jury-panel.js) and by the battles, passed to verdict() as its context.

// ---------- letters: does the job ask for them? ----------
// params.letters true/false and params.abstract decide. Otherwise the theme does: it must speak of a tag, a word or a piece and not offer a
// picture instead ("Kissa, tai sana MIU"). When in doubt the jury does not ask, because a wrong "no letters" is worse than a missed trick.
const ASKS = /tagi|kirjai[mn]|nime[sä]|nimi|throw|piece|hollow|wildstyle|blokki|(^|\s)sana(\s|:|$)|(^|\s)sanaa/i, WORDS = /(?<![A-ZÅÄÖa-zåäö])[A-ZÅÄÖ]{2,}(?![a-zåäö])/g;
const PICTURE = /(^|[\s,.:])(kuva([\s,.]|$)|kuvio|kissa|nuoli tai|kokonainen linna|aalto(?!p)|aaltoa|hahmo|valas|meri,|meri päädyn|aamutaivas|koko seinän tausta|ikkuna,|nainen|lamppu,|lyhty|avoin kirja|kirjahylly|ratikan|radan merk|etiketti|valokeila|pyörän valokeila|merkki|kalenteri|vapaa aihe|mitä haluat|mitä itse|yksi kuva)/i;
const NAMED = new Set(['battle', 'match', 'turnaus']); // writers paint their names against each other
export function lettersFor(m, tag) {
  const p = m?.params || {}, t = String(p.theme || '');
  if (p.abstract || p.letters === false) return null;
  const asked = p.letters === true || typeof p.letters === 'string' || [].concat(p.prove || []).includes('letters');
  if (!asked && (t ? !(ASKS.test(t) || t.match(WORDS)) || PICTURE.test(t) : !NAMED.has(m?.type))) return null;
  const given = t.match(WORDS) || [], own = !given.length || /tagi|nime[sä]|piece/i.test(t);
  const words = [...given, ...(own ? [tag || ''] : [])].filter(Boolean).sort((a, b) => a.length - b.length);
  return { word: typeof p.letters === 'string' ? p.letters : words[0] || tag || '' }; // the shortest of the words that would do
}

// ---------- the works of this career (career.d.sigs): the last 30 signatures, one hex digit a cell ----------
const KEEP = 30;
export const packSig = (sig) => sig.map((v) => Math.max(0, Math.min(15, v | 0)).toString(16)).join('');
export const openSig = (s) => Array.from(String(s), (c) => parseInt(c, 16) || 0);
export function rememberWork(career, id, sig) {
  if (!career?.d || !sig?.length) return;
  const list = (career.d.sigs ||= []); list.push({ m: id, s: packSig(sig) });
  if (list.length > KEEP) list.splice(0, list.length - KEEP);
}
// another try at the same job is no repeat
export const previousWorks = (career, id) => (career?.d?.sigs || []).filter((w) => w && w.m !== id && typeof w.s === 'string').map((w) => ({ sig: openSig(w.s), id: w.m }));
onCareer((career) => career.on('result', ({ m, res }) => {
  const v = res && (res.verdict || res.extra?.verdict || res.extra?.vP); if (!m || !v || v.refused || !v.sig) return;
  rememberWork(career, m.id, v.sig); career.save();
}));

// ---------- the context ----------
export function missionContext(career, m) {
  if (!career || !m) return {};
  const p = m.params || {}, d = career.d, letters = lettersFor(m, d.tag);
  return {
    ...(letters ? { letters } : {}), ...(p.abstract ? { abstract: true } : {}), ...(Number.isFinite(p.minScore) ? { bar: p.minScore } : {}),
    career: { rank: d.rank || 0, flags: { ...d.flags }, crew: d.crew || null, route: d.route || null, district: m.district || null, mission: m.id, chapter: m.chapter },
    previous: previousWorks(career, m.id),
  };
}
export function juryContext(app) {
  const run = app?.ura?.runner?.active; if (!run?.m || run.ended) return {};
  return missionContext(run.ctx?.career || app.ura.career, run.m);
}
