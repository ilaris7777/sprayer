import { COLOR_BY_ID } from '../data/palette.js';
import { CAP_BY_ID } from '../data/caps.js';
import { PAINTS, ML_PER_SEC_AT_FLOW1 } from '../data/paints.js';
import { hexToRgb } from '../shared/color.js';
import { HOT } from '../surfaces/kit.js';

// Automatic lesson grading on the paint buffer. Every check returns a score
// 0..1 and a Finnish message; the lesson total is a weighted mean in 0..100.
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
export const STAR_AT = [50, 70, 88];
export const starsFor = (score) => STAR_AT.filter((s) => score >= s).length;

// Per-pixel class over the lesson region: -1 bare, -2 other colour, else can index.
export function classify(eng, L) {
  const { ppc } = eng, rx = Math.round(L.region.x * ppc), ry = Math.round(L.region.y * ppc);
  const w = Math.round(L.region.w * ppc), h = Math.round(L.region.h * ppc);
  const cols = L.cans.map((c) => hexToRgb(COLOR_BY_ID[c.colorId].hex));
  const canon = L.cans.map((c) => L.cans.findIndex((d) => d.colorId === c.colorId));
  const cls = new Int8Array(w * h), alpha = new Uint8Array(w * h), lum = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const Y = ry + y; if (Y < 0 || Y >= eng.H) { cls.fill(-1, y * w, y * w + w); continue; }
    for (let x = 0; x < w; x++) {
      const X = rx + x, i = y * w + x;
      if (X < 0 || X >= eng.W) { cls[i] = -1; continue; }
      const o = (Y * eng.W + X) * 4, a = eng.rgba[o + 3];
      alpha[i] = a; lum[i] = eng.rgba[o] * 0.3 + eng.rgba[o + 1] * 0.59 + eng.rgba[o + 2] * 0.11;
      if (a < 115) { cls[i] = -1; continue; }
      let best = -2, bd = 95 * 95;
      for (let k = 0; k < cols.length; k++) {
        const [r, g, b] = cols[k];
        const d = (eng.rgba[o] - r) ** 2 * 0.35 + (eng.rgba[o + 1] - g) ** 2 * 0.5 + (eng.rgba[o + 2] - b) ** 2 * 0.15;
        if (d < bd) { bd = d; best = canon[k]; }
      }
      cls[i] = best;
    }
  }
  return { cls, alpha, lum, w, h, ppc, canon, eng, rx, ry }; // eng, rx, ry: the feature check reads the wall's hotspots
}
const setOf = (c) => new Set(Array.isArray(c) ? c : [c]);
// wall hotspots in the cases the messages need: nominative, illative, partitive
const FEATURE = { 1: ['putki', 'putkeen', 'putkea'], 2: ['ikkuna', 'ikkunaan', 'ikkunaa'], 3: ['ritilä', 'ritilään', 'ritilää'], 4: ['ovi', 'oveen', 'ovea'], 5: ['kaappi', 'kaappiin', 'kaappia'], 6: ['halkeama', 'halkeamaan', 'halkeamaa'], 7: ['kyltti', 'kylttiin', 'kylttiä'], 8: ['reuna', 'reunaan', 'reunaa'], 9: ['pultti', 'pulttiin', 'pulttia'] };
const capital = (s) => s[0].toUpperCase() + s.slice(1);
// pixels within r of a mask (square reach): the ring around a wall feature
function reach(m, w, h, r) {
  const a = new Uint8Array(w * h), b = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (const d of [1, -1]) { let far = r + 1; for (let k = 0; k < w; k++) { const i = y * w + (d > 0 ? k : w - 1 - k); far = m[i] ? 0 : far + 1; if (far <= r) a[i] = 1; } }
  for (let x = 0; x < w; x++) for (const d of [1, -1]) { let far = r + 1; for (let k = 0; k < h; k++) { const i = (d > 0 ? k : h - 1 - k) * w + x; far = a[i] ? 0 : far + 1; if (far <= r) b[i] = 1; } }
  return b;
}

// Millilitres sprayed in a list of stroke log entries (js/judging/strokelog.js). The player's points
// carry the real flow; the model hand logs none, so there it is the cap's own flow at the paint's pressure.
const PRESSURE = Object.fromEntries(Object.values(PAINTS).map((p) => [p.finish, p.pressure]));
export function sprayedMl(log, colorIds = null) {
  let ml = 0;
  for (const s of log || []) {
    if (s.kind !== 'spray' || (colorIds && !colorIds.includes(s.color))) continue;
    const rated = (CAP_BY_ID[s.cap]?.flow ?? 1) * (PRESSURE[s.fin] ?? PAINTS.matte.pressure), p = s.pts;
    for (let i = 1; i < p.length; i++) ml += (p[i - 1][4] ?? rated) * (p[i][2] - p[i - 1][2]) * ML_PER_SEC_AT_FLOW1;
  }
  return ml;
}

const CHECKS = {
  cover(C, ck, Z) {
    const z = Z[ck.zone]; const want = setOf(ck.color); const need = ck.need ?? 0.9;
    let hit = 0;
    for (let i = 0; i < z.m.length; i++) if (z.m[i] && want.has(C.cls[i])) hit++;
    const f = hit / Math.max(1, z.n);
    const s = clamp01((f - need * 0.4) / (need * 0.6));
    return { s, msg: `${ck.label || 'Peitto'}: ${Math.round(f * 100)} % alueesta${s < 0.7 ? ' – jäi aukkoja tai väärää väriä' : ''}` };
  },
  clean(C, ck, Z) {
    const z = Z[ck.allow]; let out = 0;
    const want = ck.color == null ? null : setOf(ck.color);
    for (let i = 0; i < z.m.length; i++) if (!z.m[i] && C.cls[i] !== -1 && (!want || want.has(C.cls[i]))) out++;
    const base = ck.base ? Z[ck.base].n : z.n;
    const f = out / Math.max(1, base), tol = ck.tol ?? 0.2;
    const s = clamp01(1 - f / tol);
    return { s, msg: f < 0.02 ? 'Siisti: ei maalia rajojen yli' : `Maalia rajojen yli ${Math.round(f * 100)} % (alueen koosta)` };
  },
  drips(C, ck, Z, ctx) {
    const n = ctx.drips, max = ck.max ?? 2;
    if (ck.min != null) {
      // intentional drips: a few, not a flood
      const s = n < ck.min ? n / ck.min : n <= max ? 1 : clamp01(1 - (n - max) / (max + 1));
      return { s, msg: n < ck.min ? `${n} valumaa – pysäytä purkki vedon lopussa hetkeksi (tavoite ${ck.min}–${max})` : n <= max ? `${n} hallittua valumaa` : `${n} valumaa – liikaa, tavoite ${ck.min}–${max}` };
    }
    const s = n === 0 ? 1 : clamp01(1 - n / (max + 1));
    return { s, msg: n === 0 ? 'Ei valumia' : `${n} valuma${n > 1 ? 'a' : ''} – liiku nopeammin tai kauempaa` };
  },
  width(C, ck, Z, ctx) {
    const r = measureLines(C, ctx.L, ck.guide, ck.color, ck.target ?? ctx.targets?.[ck.id] ?? 1, ck.search);
    if (!r.n) return { s: 0, msg: 'Viivaa ei löytynyt apuviivan kohdalta' };
    const tgt = ck.target ?? ctx.targets?.[ck.id] ?? r.mean;
    const tol = ck.tol ?? 0.45;
    const sw = clamp01(1 - Math.abs(r.mean - tgt) / (tgt * tol));
    const sc = clamp01(1 - (r.cv - (ck.cvOk ?? 0.12)) / 0.45);
    const sg = clamp01(1 - r.gaps / 0.25);
    const sa = clamp01(1 - (r.off - 0.25 * tgt) / (1.2 + tgt));
    const s = sw * 0.3 + sc * 0.25 + sg * 0.25 + sa * 0.2;
    let tip = '';
    if (sg < 0.6) tip = ' – viiva katkeilee';
    else if (sa < 0.6) tip = ' – viiva karkaa apuviivalta';
    else if (sc < 0.6) tip = ' – leveys vaihtelee';
    else if (r.mean > tgt * 1.3) tip = ' – liian paksu: nopeammin tai lähemmäs';
    else if (r.mean < tgt * 0.7) tip = ' – liian ohut: hitaammin';
    return { s, msg: `${ck.label || 'Viiva'}: leveys ${fmt(r.mean)} cm (tavoite ${fmt(tgt)} cm)${tip}` };
  },
  taper(C, ck, Z, ctx) {
    let ok = 0, n = 0;
    for (const g of ck.guide.map((p) => [p])) {
      const mA = ck.byColor ? 0 : 45, a = measureLines(C, ctx.L, g, ck.color, 1.5, 4, 0.05, 0.3, mA), b = measureLines(C, ctx.L, g, ck.color, 1.5, 4, 0.7, 0.95, mA);
      n++; if (a.n && b.n && (ck.reverse ? b.med > a.med * 1.45 : a.med > b.med * 1.45)) ok++; // the median: a crossing stroke does not count as width
    }
    const hint = ck.reverse ? ' – aloita läheltä ja nopeasti, vie purkki kauas (S) ja hidasta' : ' – aloita kaukaa ja tuo purkki lähelle samalla kun kiihdytät';
    return { s: ok / Math.max(1, n), msg: `${ck.reverse ? 'Käänteinen flare' : 'Flare'} onnistui ${ok}/${n} vedossa${ok < n ? hint : ''}` };
  },
  fade(C, ck, Z) {
    const z = Z[ck.zone]; const { w } = C; const rows = [];
    let y0 = Infinity, y1 = -1;
    for (let i = 0; i < z.m.length; i++) if (z.m[i]) { const y = (i / w) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    for (let y = y0; y <= y1; y++) {
      let a = 0, b = 0;
      for (let x = 0; x < w; x++) { const i = y * w + x; if (!z.m[i]) continue; if (C.cls[i] === ck.top) a++; else if (C.cls[i] === ck.bottom) b++; }
      if (a + b > 4) rows.push([(y - y0) / Math.max(1, y1 - y0), a / (a + b)]);
    }
    if (rows.length < 5) return { s: 0, msg: 'Häivytys puuttuu' };
    let err = 0, mid = 0;
    for (const [t, p] of rows) { const want = t < 0.25 ? 1 : t > 0.75 ? 0 : 1 - (t - 0.25) / 0.5; err += Math.abs(p - want); if (p > 0.15 && p < 0.85) mid++; }
    err /= rows.length;
    const s = clamp01(1 - (err - 0.08) / 0.32) * (mid / rows.length > 0.08 ? 1 : 0.6);
    return { s, msg: s > 0.75 ? 'Häivytys liukuu tasaisesti' : mid / rows.length <= 0.08 ? 'Värien raja on terävä – sumuta raja kauempaa' : 'Häivytys on epätasainen: vaalea ylös, tumma alas' };
  },
  even(C, ck, Z) {
    const z = Z[ck.zone]; const want = setOf(ck.color); const cell = Math.max(2, Math.round((ck.cell ?? 4) * C.ppc));
    let good = 0, n = 0;
    for (let cy = 0; cy < C.h; cy += cell) for (let cx = 0; cx < C.w; cx += cell) {
      let zn = 0, hit = 0;
      for (let y = cy; y < Math.min(C.h, cy + cell); y++) for (let x = cx; x < Math.min(C.w, cx + cell); x++) { const i = y * C.w + x; if (z.m[i]) { zn++; if (want.has(C.cls[i]) && C.alpha[i] > 170) hit++; } }
      if (zn < cell * cell * 0.6) continue;
      n++; if (hit / zn > 0.85) good++;
    }
    const f = good / Math.max(1, n);
    return { s: clamp01((f - 0.4) / 0.5), msg: `Tasaisuus: ${Math.round(f * 100)} % alueesta peittävää${f < 0.8 ? ' – lisää limittäisiä vetoja' : ''}` };
  },
  edge(C, ck, Z, ctx) {
    const { L } = ctx; const ppc = C.ppc;
    const [[ax, ay], [bx, by]] = ck.line;
    const len = Math.hypot(bx - ax, by - ay), tx = (bx - ax) / len, ty = (by - ay) / len, nx = -ty * ck.side, ny = tx * ck.side;
    const sharp = [], pos = [];
    for (let d = 3; d < len - 3; d += 2) {
      const prof = [];
      for (let k = -40; k <= 40; k++) {
        const o = k / 10;
        const x = Math.round((ax + tx * d + nx * o - L.region.x) * ppc), y = Math.round((ay + ty * d + ny * o - L.region.y) * ppc);
        prof.push(x >= 0 && y >= 0 && x < C.w && y < C.h ? C.alpha[y * C.w + x] : 0);
      }
      const top = Math.max(...prof.slice(45)); if (top < 150) continue;
      let i2 = -1, i8 = -1;
      for (let k = 0; k < prof.length; k++) { if (i2 < 0 && prof[k] > top * 0.2) i2 = k; if (i8 < 0 && prof[k] > top * 0.8) i8 = k; }
      if (i2 < 0 || i8 < 0) continue;
      sharp.push((i8 - i2) / 10); pos.push((i2 + i8) / 20 - 4);
    }
    if (sharp.length < 3) return { s: 0, msg: 'Reunaa ei löytynyt apuviivan kohdalta' };
    const ms = sharp.reduce((a, b) => a + b) / sharp.length;
    const mp = pos.reduce((a, b) => a + b) / pos.length, sd = Math.sqrt(pos.reduce((a, b) => a + (b - mp) ** 2, 0) / pos.length);
    const s = clamp01(1 - (ms - 0.25) / 1.2) * 0.65 + clamp01(1 - (sd - 0.1) / 0.6) * 0.2 + clamp01(1 - (Math.abs(mp) - 0.5) / 2) * 0.15;
    return { s, msg: `Reunan pehmeys ${fmt(ms)} cm${ms > 0.8 ? ' – maski ei ollut tiivisti kiinni tai suihkutit vinosti' : ' – terävä'}` };
  },
  // tilted can: one edge of the line sharp, the other a soft mist. sharp: +1/-1
  // = side along the guide's normal (-ty, tx) that should stay crisp.
  tiltEdge(C, ck, Z, ctx) {
    const { L } = ctx; const ppc = C.ppc, S = ck.search ?? 8, stp = 1 / ppc, want = ck.color == null ? null : setOf(ck.color);
    const NP = Math.round(S * 2 * ppc) + 1, ratios = [], sw = [], fw = [];
    const val = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= C.w || y >= C.h) return 0; const i = y * C.w + x, c = C.cls[i]; return c === -1 || !want || want.has(c) ? C.alpha[i] : 0; };
    for (const poly of ck.guide) {
      const cum = [0]; for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
      const len = cum[cum.length - 1]; let k = 0;
      for (let d = Math.min(4, len * 0.2); d <= len - Math.min(4, len * 0.2); d += 2) {
        while (k < poly.length - 2 && cum[k + 1] < d) k++;
        const a = poly[k], b = poly[k + 1], l = cum[k + 1] - cum[k] || 1, u = (d - cum[k]) / l;
        const px = a[0] + (b[0] - a[0]) * u, py = a[1] + (b[1] - a[1]) * u, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, nx = -ty, ny = tx;
        const prof = new Float32Array(NP);
        for (let j = 0; j < NP; j++) {
          const o = -S + j * stp; let sum = 0;
          for (let q = -2; q <= 2; q++) sum += val((px + tx * q * 0.4 + nx * o - L.region.x) * ppc, (py + ty * q * 0.4 + ny * o - L.region.y) * ppc);
          prof[j] = sum / 5;
        }
        // light smoothing across the profile against spray grain
        const sm = prof.map((_, j) => { let s2 = 0, n2 = 0; for (let q = -2; q <= 2; q++) { const jj = j + q; if (jj >= 0 && jj < NP) { s2 += prof[jj]; n2++; } } return s2 / n2; });
        let pk = 0; for (let j = 1; j < NP; j++) if (sm[j] > sm[pk]) pk = j;
        const top = sm[pk]; if (top < 140) continue;
        const fall = (dir) => { let i8 = -1, i2 = -1; for (let j = pk; j >= 0 && j < NP; j += dir) { if (i8 < 0 && sm[j] < top * 0.8) i8 = j; if (sm[j] < top * 0.15) { i2 = j; break; } } return i8 < 0 || i2 < 0 ? null : Math.abs(i2 - i8) * stp; };
        const fp = fall(1), fm = fall(-1); if (fp == null || fm == null) continue;
        const sharpW = ck.sharp > 0 ? fp : fm, softW = ck.sharp > 0 ? fm : fp;
        sw.push(sharpW); fw.push(softW); ratios.push(softW / Math.max(0.15, sharpW));
      }
    }
    if (ratios.length < 3) return { s: 0, msg: 'Viivaa ei löytynyt apuviivan kohdalta' };
    const med = (v) => { const a = [...v].sort((x, y) => x - y); return a[a.length >> 1]; };
    const r = med(ratios), ms = med(sw), mf = med(fw);
    const s = clamp01((r - 1.2) / 1.0);
    const msg = r < 0.85 ? `Terävä reuna jäi väärälle puolelle – vedä A:n kanssa hiirtä sinne, minne sumun pitää levitä`
      : r < 1.4 ? `Reunat yhtä pehmeät (${fmt(ms)} / ${fmt(mf)} cm) – kallista purkkia enemmän: A pohjassa + hiiri`
      : `Terävä reuna ${fmt(ms)} cm, pehmeä puoli ${fmt(mf)} cm${s < 0.8 ? ' – vielä vähän lisää kallistusta' : ''}`;
    return { s, msg };
  },
  dots(C, ck, Z, ctx) {
    const want = setOf(ck.color); const r = (ck.r ?? 1.5) * C.ppc; let hits = 0;
    for (const [px, py] of ck.points) {
      const cx = (px - ctx.L.region.x) * C.ppc, cy = (py - ctx.L.region.y) * C.ppc; let hit = 0, n = 0;
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if (x < 0 || y < 0 || x >= C.w || y >= C.h || (x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
        n++; if (want.has(C.cls[y * C.w + x])) hit++;
      }
      if (n && hit / n > 0.12) hits++;
    }
    return { s: hits / ck.points.length, msg: `${ck.label || 'Pisteet'}: ${hits}/${ck.points.length} osui` };
  },
  layers(C, ck, Z) {
    const lum = ck.zones.map((k) => { const z = Z[k]; let s = 0, n = 0; for (let i = 0; i < z.m.length; i++) if (z.m[i] && C.cls[i] !== -1) { n++; s += C.lum[i]; } return n > z.n * 0.5 ? s / n : null; });
    if (lum.some((v) => v == null)) return { s: 0, msg: 'Kaikkia ruutuja ei ole maalattu' };
    let ok = 0; for (let k = 1; k < lum.length; k++) if (lum[k] < lum[k - 1] - 4) ok++;
    if (ck.even) { // even: how far (share of the mean step) the steps may differ from each other before points go
      const d = lum.slice(1).map((v, k) => lum[k] - v), m = d.reduce((a, b) => a + b) / d.length, err = m > 4 ? Math.max(...d.map((v) => Math.abs(v - m))) / m : 2, s = clamp01(1 - (err - ck.even) / 0.8);
      return { s, msg: s > 0.8 ? 'Sävyt vaihtuvat yhtä suurin askelin' : m <= 4 ? 'Sävyt ovat lähes samat, lisää eroa' : `Askel ${d.indexOf(Math.max(...d)) + 1} ylhäältä laskien hyppää, askel ${d.indexOf(Math.min(...d)) + 1} jää pieneksi` };
    }
    if (ck.label) return { s: ok / (lum.length - 1), msg: `${ck.label}: ${ok + 1}/${lum.length}${ok < lum.length - 1 ? ` – ${ck.hint || 'sävyt eivät porrastu'}` : ''}` };
    return { s: ok / (lum.length - 1), msg: `Kerrokset syvenevät ${ok + 1}/${lum.length} ruudussa${ok < lum.length - 1 ? ' – lisää yksi kerros per ruutu' : ''}` };
  },
  // A wall hotspot as part of the piece. id: 'pipe', 'window', 'grille', 'door', 'box', 'crack', 'sign', 'edge', 'bolt' (HOT in
  // js/surfaces/kit.js) or its number. mode 'use': paint comes right up to it (ring cm around it, need = painted share of that ring)
  // without burying it; 'keep': it stays clean (max = share that may catch paint). zone limits the check to a part of a long feature.
  feature(C, ck, Z) {
    const id = HOT[ck.id] ?? ck.id, F = FEATURE[id] || ['kohta', 'kohtaan', 'kohtaa'], use = ck.mode !== 'keep';
    const { w, h, ppc, rx, ry } = C, hot = C.eng.wall.hot, W = C.eng.W, H = C.eng.H, z = ck.zone ? Z[ck.zone].m : null;
    const want = ck.color == null ? null : setOf(ck.color), name = `${capital(F[0])} ${use ? 'mukana' : 'puhtaana'}`;
    const m = new Uint8Array(w * h); let n = 0, hit = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = rx + x, Y = ry + y, i = y * w + x; if (X < 0 || Y < 0 || X >= W || Y >= H || hot[Y * W + X] !== id) continue;
      m[i] = 1; if (z && !z[i]) continue;
      n++; if (C.cls[i] !== -1) hit++;
    }
    const cov = hit / Math.max(1, n), pc = (v) => Math.round(v * 100);
    if (!n) return { s: 1, name, msg: `Tässä kohdassa seinää ei ole ${F[2]}` }; // nothing the player could do about it
    if (!use) {
      const max = ck.max ?? 0.08, s = clamp01(1 - (cov - max) / 0.3);
      return { s, name, msg: cov <= max ? `${capital(F[0])} pysyi puhtaana` : `${capital(F[1])} meni maalia (${pc(cov)} %): suojaa se teipillä tai pahvilla` };
    }
    const near = reach(m, w, h, Math.max(1, Math.round((ck.ring ?? 6) * ppc))); let rn = 0, rh = 0;
    for (let i = 0; i < near.length; i++) if (near[i] && !m[i] && (!z || z[i])) { rn++; if (want ? want.has(C.cls[i]) : C.cls[i] !== -1) rh++; }
    const need = ck.need ?? 0.35, f = rh / Math.max(1, rn), max = ck.max ?? (z ? 1 : 0.6), buried = cov > max;
    const s = clamp01(f / need) * (buried ? clamp01(1 - (cov - max) / 0.4) : 1);
    return { s, name, msg: buried ? `${capital(F[0])} katosi maalin alle (${pc(cov)} %): jätä siitä osa näkyviin` : f >= need ? `${capital(F[0])} on osa työtä: maalia sen ympärillä ${pc(f)} %` : `${capital(F[0])} jäi irralleen (maalia ympärillä ${pc(f)} %): vie väri siihen kiinni` };
  },
  speed(C, ck, Z, ctx) {
    const t = ctx.sprayS; const s = t <= ck.max ? 1 : clamp01(1 - (t - ck.max) / ck.max);
    return { s, msg: `Suihkutusaika ${fmt(t)} s (tavoite alle ${ck.max} s)` };
  },
  strokes(C, ck, Z, ctx) {
    const n = ctx.strokes; const s = n <= ck.max ? 1 : clamp01(1 - (n - ck.max) / (ck.max + 2));
    return { s, msg: `${n} vetoa (tavoite enintään ${ck.max})` };
  },
  // exact stroke count (one-liner: 1). Uses the undo-aware stroke log when the runner gives it.
  strokeCount(C, ck, Z, ctx) {
    const n = Math.max(0, ctx.logStrokes ?? ctx.strokes ?? 0), lo = ck.min ?? ck.n ?? 1, hi = ck.max ?? ck.n ?? lo;
    const off = n < lo ? lo - n : n > hi ? n - hi : 0, s = off === 0 ? 1 : n === 0 ? 0 : clamp01(1 - off / (hi + 1));
    const want = lo === hi ? `${lo}` : `${lo}–${hi}`;
    return { s, msg: off === 0 ? `${n} veto${n === 1 ? '' : 'a'}: juuri oikein` : `${n} vetoa (tavoite ${want})${n > hi ? ' – älä nosta purkkia kesken' : ''}` };
  },
  shook(C, ck, Z, ctx) {
    const v = ctx.shakeAtFirst ?? 0;
    return { s: clamp01((v - 0.3) / 0.55), msg: v >= 0.8 ? 'Purkki ravistettu ennen ensimmäistä vetoa' : `Ravistus ${Math.round(v * 100)} % ennen ensimmäistä vetoa – pidä R pohjassa pidempään` };
  },
  // paint budget: { type: 'budget', ml: 40, tol: 0.25, color: 1 } passes when the phase used at most ml millilitres
  // of spray paint; above that the score slides to 0 at ml * (1 + tol). color (can index or a list) counts only those
  // cans, without it all of them. ctx.log = the phase's strokes (js/judging/strokelog.js): undone strokes don't count,
  // and rollers and brushes are not spray paint. hint replaces the advice given when the budget breaks.
  budget(C, ck, Z, ctx) {
    const only = ck.color == null ? null : [ck.color].flat().map((k) => ctx.L.cans[k]?.colorId);
    const used = sprayedMl(ctx.log, only);
    if (used <= 0) return { s: 0, name: 'Maalibudjetti', msg: 'Maalia ei ole vielä käytetty' }; // a bare wall is no thrift
    const over = used - ck.ml, s = over <= 0 ? 1 : clamp01(1 - over / (ck.ml * (ck.tol ?? 0.25)));
    const ml = (v) => (ck.ml < 10 ? fmt(v) : String(over > 0 ? Math.ceil(v) : Math.round(v)));
    return { s, name: 'Maalibudjetti', msg: `Käytit ${ml(used)} ml, tavoite ${ml(ck.ml)} ml${over <= 0 ? '' : `: ${ck.hint || 'pidä vauhti yllä ja limitä vähemmän'}`}` };
  },
  peeled(C, ck, Z, ctx) { return ctx.masks ? { s: 0, msg: 'Maski on vielä seinässä – irrota se (P)' } : { s: 1, msg: 'Maskit irrotettu' }; },
};

// Sample a set of guide polylines; for each sample measure the painted run
// across the guide. from/to limit the share of each polyline used.
export function measureLines(C, L, guide, color, target, search, from = 0, to = 1, minA = 0) {
  const want = color == null ? null : setOf(color);
  const ppc = C.ppc, ws = [], offs = []; let gaps = 0;
  const S = (search ?? Math.max(2, target * 1.5));
  for (const poly of guide) {
    const cum = [0]; for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
    const len = cum[cum.length - 1]; let k = 0;
    for (let d = Math.max(1, len * from); d <= Math.min(len - 1, len * to); d += 1.5) {
      while (k < poly.length - 2 && cum[k + 1] < d) k++;
      const a = poly[k], b = poly[k + 1], l = cum[k + 1] - cum[k] || 1, u = (d - cum[k]) / l;
      const px = a[0] + (b[0] - a[0]) * u, py = a[1] + (b[1] - a[1]) * u;
      const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, nx = -ty, ny = tx;
      const on = (o) => {
        const x = Math.round((px + nx * o - L.region.x) * ppc), y = Math.round((py + ny * o - L.region.y) * ppc);
        if (x < 0 || y < 0 || x >= C.w || y >= C.h) return false;
        if (minA) return C.alpha[y * C.w + x] >= minA;
        const c = C.cls[y * C.w + x]; return want ? want.has(c) : c !== -1;
      };
      const st = 1 / ppc;
      let c0 = null;
      for (let o = 0; o <= S; o += st) { if (on(o)) { c0 = o; break; } if (on(-o)) { c0 = -o; break; } }
      if (c0 == null) { gaps++; continue; }
      let lo = c0, hi = c0;
      while (on(lo - st) && c0 - lo < target * 4 + 4) lo -= st;
      while (on(hi + st) && hi - c0 < target * 4 + 4) hi += st;
      ws.push(hi - lo + st); offs.push(Math.abs((hi + lo) / 2));
    }
  }
  const n = ws.length, total = n + gaps;
  if (!n) return { n: 0, gaps: 1 };
  const mean = ws.reduce((a, b) => a + b) / n;
  const sd = Math.sqrt(ws.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  return { n, mean, med: ws.slice().sort((a, b) => a - b)[n >> 1], cv: sd / mean, gaps: gaps / total, off: offs.reduce((a, b) => a + b) / n };
}

// ctx: { L, zones (rasters by key), drips, strokes, sprayS, shakeAtFirst, masks, targets }
export function grade(eng, ctx) {
  const C = classify(eng, ctx.L);
  const cn = (v) => (v == null ? v : Array.isArray(v) ? v.map((k) => (k >= 0 ? C.canon[k] : k)) : v >= 0 ? C.canon[v] : v);
  const rows = []; let sum = 0, wsum = 0;
  for (const ck of ctx.L.checks) {
    const f = CHECKS[ck.type]; if (!f) continue;
    const r = f(C, { ...ck, color: cn(ck.color), top: cn(ck.top), bottom: cn(ck.bottom) }, ctx.zones, ctx);
    const w = ck.w ?? 1;
    rows.push({ name: ck.name || r.name || NAMES[ck.type], s: r.s, msg: r.msg, w });
    sum += r.s * w; wsum += w;
  }
  let score = Math.round(sum / Math.max(1e-6, wsum) * 100);
  if (ctx.masks && ctx.L.checks.some((c) => c.type === 'peeled')) score = Math.min(score, 49);
  return { score, stars: starsFor(score), rows };
}
const NAMES = { cover: 'Peitto', clean: 'Siisteys', drips: 'Valumat', width: 'Viivan hallinta', taper: 'Flare', fade: 'Häivytys', even: 'Tasaisuus', edge: 'Reunan terävyys', tiltEdge: 'Kallistus', dots: 'Osumat', layers: 'Kerrokset', speed: 'Nopeus', strokes: 'Vedot', strokeCount: 'Yksi veto', shook: 'Ravistus', peeled: 'Maskit' };
