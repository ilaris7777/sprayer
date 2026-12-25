import { letterEvidence } from './letters.js';

// Which techniques the finished work shows: { id: { ok, v } }. Missions ask for them with params.prove (docs/ura2-sopimus.md, section 6).
// M = measure() of metrics.js, crit = the scored criteria of jury.js. A missing id never fails anyone, and the limits are generous:
// telling a player that a technique they used is not there is worse than letting a weak one through. v = the measured amount.
// Limits come from the lesson models (tools/juryguard.mjs --set styles -t).
const r2 = (v) => Math.round((v || 0) * 100) / 100;

export function techSignals(M, crit, ctx = {}) { // eslint-disable-line no-unused-vars
  const { img: m, st: s, seen: o } = M || {}; if (!m || m.empty || !s) return {};
  const T = {}, set = (id, ok, v) => { T[id] = { ok: !!ok, v: r2(v) }; };
  const root = Math.sqrt(Math.max(1, m.areaCm2)), two = m.nColors >= 2, L = m.letters, fin = m.finish || {}, m2 = Math.max(0.5, m.areaCm2 / 10000);
  const lineWork = m.solid < 0.15 || m.fillOfBox < 0.2;
  // outline: another colour along the edges, lines that follow the shapes, or a hollow letter that is nothing but its outline
  const edge = o ? o.edgeLen / root : 0, drawn = s.lineLenCm / root, hollow = lineWork && L ? L.hollow || 0 : 0;
  set('outline', (two && ((m.outline >= 0.15 && m.outlineContrast >= 0.03) || edge >= 5 || (s.fillThenLine && drawn >= 6))) || hollow >= 3.2, Math.max(two ? m.outline : 0, Math.min(1, edge / 10), hollow >= 3.2 ? 1 : 0));
  // fade: colours that slide over a wide zone, or soft / tilted spray between two colours
  const soft = o ? (o.caps.soft || 0) : 0;
  set('fade', two && ((m.fadeWide || 0) >= 0.02 || m.blend >= 0.075 || (soft >= 0.05 && m.blend >= 0.008) || (o && o.tilt >= 0.03 && m.blend >= 0.02)), Math.max(m.fadeWide || 0, m.blend));
  // 3D or drop shadow: a colour that lies on one side of the letters
  if (m.side) set('d3', two && m.side.v >= 0.22, m.side.v);
  if (o) {
    set('highlight', o.lightN >= 2 || (o.lightN >= 1 && o.lightLen >= 25) || (s.highlights >= 3 && o.lightLen >= 6), o.lightN);
    set('tilt', s.tiltN >= 1 && (o.tilt >= 0.015 || o.tiltN >= 2), o.tilt);
    const kinds = [...new Set([...(s.masks || []), ...o.maskKinds])];
    set('mask', o.masked >= 25 || o.maskKinds.length || (kinds.length && o.masked >= 4), o.masked);
    if (kinds.some((k) => /sten|sapl/i.test(k))) set('stencil', o.masked >= 4 || o.maskKinds.length, o.masked); else set('stencil', false, 0);
    set('roller', (o.kinds.roller || 0) >= 0.01, o.kinds.roller);
    set('brush', (o.kinds.brush || 0) >= 0.002, o.kinds.brush);
    const caps = Object.values(o.caps).filter((v) => v >= 0.001).length; set('caps3', caps >= 3, caps);
    set('layers', o.layers >= 2 || (two && s.fillThenLine), Math.max(o.layers, two && s.fillThenLine ? 2 : 1));
  }
  for (const k of ['chrome', 'neon', 'candy']) set(k, (fin[k] || 0) >= 0.008, fin[k]);
  set('special', T.chrome.ok || T.neon.ok || T.candy.ok, (fin.chrome || 0) + (fin.neon || 0) + (fin.candy || 0));
  const wild = Math.max(0, s.drips - (s.dripsIntended || 0));
  set('drips', (s.dripsIntended || 0) >= 2 || s.drips >= 3, s.drips);
  set('clean', (wild <= 2 || wild / m2 <= 2) && m.overspray <= 0.08 && m.stray <= 0.08, 1 - Math.min(1, m.overspray * 4 + wild * 0.08 + m.stray * 2));
  // a wall without a pipe, window or crack cannot be asked for one
  const feats = m.features || []; if (feats.length) { const near = feats.filter((f) => f.ring > 0.15 && f.over < 0.75); set('feature', near.length, Math.max(...feats.map((f) => f.ring))); }
  if (L) { const e = letterEvidence(L, ctx.letters?.word || 'XXX', lineWork); set('letters', e >= 0.5, e); }
  return T;
}
