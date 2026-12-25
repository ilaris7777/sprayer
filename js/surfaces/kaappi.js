import { makeNoise } from '../shared/noise.js';
import { makeCanvas, rowsOf, tooth, pits, seeded, pick, range, clamp, smooth, pipe, text, weather, fq, HOT, TS, TM } from './kit.js';

// Electrical cabinet (sähkökaappi) against a cast concrete wall: a big
// powder-coated steel cabinet on a concrete foundation, rain hood on top,
// ribbed side panel, two or three doors with barrel hinges, swing-handle
// lock, louvred vents, a fictional ID plate, a warning triangle, scraped
// sticker residue, scratches and edge chips. Smooth metal: sharp edges and
// paint runs easily. The cabinet face is a hotspot (HOT.box, lock HOT.door,
// vents HOT.grille, stickers and signs HOT.sign).
const GREYS = [[0.76, 0.77, 0.75], [0.69, 0.69, 0.64], [0.55, 0.59, 0.57], [0.63, 0.65, 0.66], [0.47, 0.5, 0.47]];
// distance from a point to a polyline
function segD(x, y, P) {
  let m = 1e9;
  for (let k = 1; k < P.length; k++) {
    const A = P[k - 1], B = P[k], ax = A[0], ay = A[1], dx = B[0] - ax, dy = B[1] - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    m = Math.min(m, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return m;
}
const PRINTS = [[0.75, 0.16, 0.14], [0.14, 0.3, 0.62], [0.1, 0.1, 0.1], [0.9, 0.62, 0.1], [0.15, 0.5, 0.3], [0.9, 0.9, 0.88]];

export const kaappi = {
  id: 'kaappi', name: 'Sähkökaappi', group: 'Metalli',
  params: { rough: 0.03, absorb: 0.0, dripMul: 1.45, heightCm: 1.3, bleed: 0.02, metal: 1 },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x5e4c), { noise, fbm } = makeNoise(seed + 23);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const col = pick(rng, GREYS), age = range(rng, 0.35, 1);
    const baseH = range(rng, 10, 15), sideW = range(rng, 15, 21);
    const cw = range(rng, 225, 285);
    const x0 = range(rng, 28, Wc - cw - sideW - 36), x1 = x0 + cw, xs = x1 + sideW;
    const y1 = Hc - baseH, y0 = range(rng, 24, 40), ch = y1 - y0;
    const lipH = 5.5, lipO = 2.6;
    const nDoor = cw > 262 && rng() < 0.7 ? 3 : 2, dw = cw / nDoor;
    const vh = range(rng, 9, 13), vTop = range(rng, 9, 13), vBot = ch - vh - range(rng, 8, 12), slat = range(rng, 1.6, 2.1);
    const ribP = range(rng, 2.8, 3.6);
    // concrete wall: formwork bays and tone
    const bay = range(rng, 115, 150), bay0 = rng() * bay, pourY = range(rng, 70, 120);
    const ctone = range(rng, 0.52, 0.6), cwarm = range(rng, 0.005, 0.03);
    const foundL = x0 - 6, foundR = xs + 6;
    const hingeLeft = (d) => d < nDoor - 1;
    // row fields; the sheet's waves shift from door to door
    const DI = new Float32Array(W); for (let x = 0; x < W; x++) DI[x] = Math.min(nDoor - 1, Math.max(0, Math.floor(((x + 0.5) / ppc - x0) / dw))) * 3.3;
    const R = rowsOf(W, ppc), wvF = R.map(noise, (xc) => xc * 0.018 + DI[Math.min(W - 1, Math.floor(xc * ppc))], (v) => v * 0.022, 3), stF = R.noise(noise, 0.45, 3, 0.018), grF = R.fbm(noise, 0.08, 0, 0.25, 0, 3), cnF = R.fbm(noise, 0.022, 0, 0.03, 0, 4), miF = R.noise(noise, 1.1, 0, 1.1), drF = R.fbm(noise, 0.4, 70, 0.014, 0, 3);
    const WV = wvF.row, STR = stF.row, GR = grF.row, CN = cnF.row, MI = miF.row, DR = drF.row;
    const sand = tooth(seed + 1, ppc, 0.14), peelT = tooth(seed + 2, ppc, 0.34);
    const pre = (yc) => { cnF(yc); miF(yc); drF(yc); if (yc >= y0 && yc < y1) { wvF(yc); stF(yc); if (yc > y1 - ch * 0.35) grF(yc); } };
    c.all((i, xc, yc, x, y) => {
      const t1 = ((y & TM) << TS) | (x & TM), fine = sand[t1] * 0.2, grit = peelT[t1] * 0.2;
      // ---- rain hood (roof lip) ----
      if (yc >= y0 - lipH && yc < y0 && xc >= x0 - lipO && xc < xs + lipO) {
        const v = (yc - (y0 - lipH)) / lipH, ex = Math.min(xc - (x0 - lipO), xs + lipO - xc);
        let k = v < 0.14 ? 1.2 : v > 0.86 ? 0.62 : 1.02 - v * 0.12;
        if (ex < 0.7) k *= 0.82;
        if (xc > x1 + lipO * 0.3) k *= 0.86;
        const n = 1 + (noise(xc * 0.4, yc * 2) - 0.5) * 0.05 + fine * 0.015;
        c.set(i, col[0] * k * n, col[1] * k * n, col[2] * k * n);
        c.height[i] = 1.45 - (v > 0.86 ? 0.15 : 0) + fine * 0.004; c.hot[i] = HOT.edge;
        return;
      }
      // ---- ribbed side panel, turned away from the light ----
      if (yc >= y0 && yc < y1 && xc >= x1 && xc < xs) {
        const u = (((xc - x1) % ribP) + ribP) % ribP / ribP, prof = Math.sin(Math.PI * u);
        const facing = Math.cos(Math.PI * u); // left flank of each rib faces the light
        const t = (xc - x1) / sideW;
        let k = 0.66 + 0.16 * facing * 0.5 + prof * 0.06 - t * 0.12;
        if (xc - x1 < 0.8) k = 0.5; // fold where the side meets the front
        const n = 1 + (noise(xc * 0.3, yc * 0.6) - 0.5) * 0.05 + fine * 0.015;
        k *= 1 - smooth(y1 - 35, y1, yc) * 0.18 * age;
        c.set(i, col[0] * k * n, col[1] * k * n, col[2] * k * n * 1.02);
        c.height[i] = 0.95 + prof * 0.22; c.hot[i] = HOT.box;
        return;
      }
      // ---- cabinet front: doors ----
      if (yc >= y0 && yc < y1 && xc >= x0 && xc < x1) {
        const di = Math.min(nDoor - 1, Math.floor((xc - x0) / dw)), lx = xc - x0 - di * dw, ly = yc - y0;
        const e = Math.min(lx, dw - lx), ev = Math.min(ly, ch - ly), ee = Math.min(e, ev);
        // broad waviness of the sheet (oil canning) and fine orange peel of the powder coat
        const wav = WV[x] - 0.5;
        const peel = grit;
        let k = 1 + wav * 0.05 + peel * 0.02 + fine * 0.012;
        let h = 1.0 + wav * 0.08 + peel * 0.006;
        c.hot[i] = HOT.box;
        if (ee < 0.28 && (e === lx ? di > 0 : di < nDoor - 1) && e < 0.28) { k = 0.16; h = 0.55; c.hot[i] = HOT.edge; } // door gap
        else if (ee < 1.6) {
          // folded door edge: rounded, lit on the upper left, dark on the lower right
          const leftOrTop = (ev < e) ? ly < ch / 2 : lx < dw / 2;
          const t = ee / 1.6;
          k *= leftOrTop ? 1.18 - t * 0.18 : 0.7 + t * 0.3;
          h = 0.9 + t * 0.1; c.hot[i] = HOT.edge;
        } else {
          // pressed stiffening panel
          const pi = Math.min(lx - 7.5, dw - 7.5 - lx, ly - 22, ch - 22 - ly);
          if (pi > -1.1 && pi < 0) { const t = (pi + 1.1) / 1.1; h += 0.12 * t; k *= ((lx - 7.5 < 1.1 || ly - 22 < 1.1) && (pi === lx - 7.5 || pi === ly - 22)) ? 0.94 : 1.06; }
          else if (pi >= 0) h += 0.12;
          // louvred vents near the top and bottom
          const inV = (ly >= vTop && ly < vTop + vh) || (ly >= vBot && ly < vBot + vh);
          if (inV && lx > 9 && lx < dw - 9) {
            const vy0 = ly < vTop + vh ? vTop : vBot, s = ((ly - vy0) % slat) / slat;
            const ve = Math.min(lx - 9, dw - 9 - lx, ly - vy0, vy0 + vh - ly);
            if (ve < 0.7) { k = ve < 0.35 ? 1.12 : 0.62; h = 1.05; }
            else if (s < 0.58) { k = 1.12 - s * 0.55; h = 1.08 - s * 0.35; }
            else { k = 0.1 + (s - 0.58) * 0.3 + Math.max(0, fbm(xc * 0.2, yc, 2) - 0.5) * 0.25; h = 0.6; }
            c.hot[i] = HOT.grille;
          }
        }
        // rain run-off from the hood and grime that climbs from the ground
        const st = Math.max(0, STR[x] - 0.66) * 1.6 * (1 - smooth(y0, y0 + ch * 0.9, yc));
        const gr = yc > y1 - ch * 0.35 ? smooth(y1 - ch * 0.35, y1, yc) * (0.08 + 0.18 * Math.max(0, GR[x] - 0.3)) * age : 0;
        const hood = yc < y0 + 6 ? (1 - (yc - y0) / 6) * 0.3 : 0; // shadow under the hood
        const grad = 1.04 - (ly / ch) * 0.08 + Math.exp(-((((xc - x0) / cw - 0.3 - ly / ch * 0.25) / 0.12) ** 2)) * 0.035; // soft sky sheen
        k *= (1 - st * 0.12 * age - gr) * (1 - hood) * grad;
        c.set(i, col[0] * k, col[1] * k, col[2] * k * 1.01);
        c.height[i] = h;
        return;
      }
      // ---- concrete foundation under the cabinet ----
      if (yc >= y1 && xc >= foundL && xc < foundR) {
        const v = yc - y1, ex = Math.min(xc - foundL, foundR - xc);
        const n = fbm(xc * 0.05, yc * 0.1, 3) - 0.5;
        let k = 0.5 + n * 0.08 + fine * 0.05 + grit * 0.05;
        if (v < 0.8) k *= 0.55; // the cabinet's foot sits in a dark line
        else if (v < 1.8) k *= 1.18; // chamfered top edge
        if (ex < 0.8) k *= ex < 0.4 ? 1.12 : 0.8;
        k *= 1 - smooth(y1, Hc, yc) * 0.25;
        const shadowR = xc > xs ? clamp(1 - (xc - xs) / 7) * 0.35 : 0;
        k *= 1 - shadowR;
        c.set(i, k, k * 0.99, k * 0.96); c.height[i] = 0.7 + fine * 0.08 + grit * 0.06 + (ex < 0.8 ? -0.15 : 0); c.hot[i] = HOT.edge;
        return;
      }
      // ---- cast concrete wall ----
      const n = CN[x] - 0.5, mid = MI[x] - 0.5, run = Math.max(0, DR[x] - 0.57) * 0.3 * (1 - yc / Hc * 0.8);
      let k = ctone + n * 0.12 + mid * 0.03 + fine * 0.05 + grit * 0.035 - run;
      let h = 0.3 + mid * 0.05 + fine * 0.045 + grit * 0.05;
      const bx = ((xc - bay0) % bay + bay) % bay;
      if (bx < 0.6) { k -= 0.06; h -= 0.12; } else if (bx < 1.2) k += 0.012;
      if (Math.abs(yc - pourY) < 0.5) { k -= 0.05; h -= 0.1; }
      // soft shadow the cabinet throws down and to the right, contact darkening around it
      let sh = 0;
      if (yc > y0 - lipH && xc >= xs + lipO * 0.5) sh = Math.max(sh, clamp(1 - (xc - xs) / 17) ** 1.5 * 0.5 * smooth(y0 - lipH, y0 + 4, yc));
      if (yc >= y0 - lipH - 3 && yc < y0 - lipH && xc > x0 - lipO && xc < xs + lipO) sh = Math.max(sh, (yc - (y0 - lipH - 3)) / 3 * 0.18);
      if (xc < x0 - lipO * 0.3 && xc > x0 - 4 && yc > y0 - lipH) sh = Math.max(sh, (1 - (x0 - xc) / 4) * 0.16);
      k *= 1 - sh;
      c.set(i, k + cwarm, k + cwarm * 0.4, k - cwarm * 0.5);
      c.height[i] = h;
    }, pre);
    // bug holes of the casting, clear of the cabinet
    pits(c, seeded(seed, 0x2f61), { n: Math.round(Wc * Hc * 0.055), r: [0.08, 0.5], depth: 0.22, dark: 0.34, ok: (x, y) => x < x0 - lipO - 1.5 || x > xs + lipO + 1.5 || y < y0 - lipH - 1 });
    // tie holes in the concrete
    const tg = range(rng, 50, 70);
    for (let tx = bay0 + tg / 2; tx < Wc; tx += tg) for (let ty = range(rng, 18, 30); ty < Hc - 15; ty += tg * 0.75) {
      if (tx > x0 - 10 && tx < xs + 12 && ty > y0 - 10) continue;
      const plugged = rng() < 0.45;
      c.rect(tx - 2, ty - 2, tx + 2, ty + 2, (i, xc, yc) => {
        const d = Math.hypot(xc - tx, yc - ty);
        if (d < 1.3) c.height[i] = plugged ? 0.26 : 0.02;
        const a = clamp((1.3 - d) * ppc + 0.5), low = (xc - tx + yc - ty) / 2.6; // the lower right wall of the hole catches light
        if (a > 0) c.mul(i, 1 - a * (plugged ? 0.1 + smooth(0.8, 1.3, d) * 0.12 : 0.48 - low * 0.26));
        else if (d < 1.9 && !plugged) c.mul(i, 0.94);
      });
    }
    // hinges: barrel hinges on the outer edge of each door
    for (let d = 0; d < nDoor; d++) {
      const left = hingeLeft(d), hx = left ? x0 + d * dw + 0.2 : x0 + (d + 1) * dw - 0.2;
      const hs = ch > 140 ? [18, ch / 2 - 6, ch - 30] : [16, ch - 28];
      for (const hy0 of hs) {
        const yA = y0 + hy0, yB = yA + 11, r = 1.05;
        c.rect(hx - r - 1.2, yA - 0.5, hx + r + 1.2, yB + 14, (i, xc, yc) => {
          const dd = (xc - hx) / r;
          if (yc > yB) { // rust weep below the hinge
            if (Math.abs(dd) < 0.9) { const t = 1 - (yc - yB) / 14; c.mix(i, 0.4, 0.22, 0.12, t * t * 0.45 * age * (0.5 + noise(xc * fq(4, ppc), yc * 0.6) * 0.5)); }
            return;
          }
          if (Math.abs(dd) > 1) { if (xc > hx && xc - hx - r < 1.2 && yc > yA) c.mul(i, 0.72 + 0.2 * (xc - hx - r)); return; }
          const nz = Math.sqrt(1 - dd * dd), lam = clamp(0.32 + 0.8 * (nz * 0.8 - dd * 0.45));
          const sp = Math.pow(clamp(1 - Math.abs(dd + 0.35) * 4), 3) * 0.3;
          const knuckle = Math.abs(yc - (yA + 5.5)) < 0.2 ? 0.6 : 1;
          const ends = yc - yA < 0.4 || yB - yc < 0.4 ? 0.7 : 1;
          const kk = lam * knuckle * ends;
          c.set(i, col[0] * 0.75 * kk + sp, col[1] * 0.75 * kk + sp, col[2] * 0.75 * kk + sp);
          c.height[i] = 1.15 + nz * 0.35; c.hot[i] = HOT.bolt;
        });
      }
    }
    // swing-handle lock on the closing edge of the lockable door(s)
    const lockDoors = nDoor === 2 ? [1] : [0, 2];
    for (const d of lockDoors) {
      const left = hingeLeft(d);
      const lxp = left ? x0 + (d + 1) * dw - 6.5 : x0 + d * dw + 6.5, lyp = y0 + ch * 0.48;
      const pw = 2.4, ph = 10;
      c.rect(lxp - pw - 1, lyp - ph - 1, lxp + pw + 1.5, lyp + ph + 1.5, (i, xc, yc) => {
        const dx = Math.abs(xc - lxp) - pw + 0.8, dy = Math.abs(yc - lyp) - ph + 0.8;
        const sd = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - 0.8;
        if (sd > 0) { if (sd < 1.2 && xc > lxp - pw * 0.4 && yc > lyp - ph * 0.6) c.mul(i, 0.7 + sd * 0.25); return; }
        const rim = -sd < 0.5 ? (xc < lxp || yc < lyp - ph * 0.8 ? 1.25 : 0.65) : 1;
        // handle lever down the plate
        const lev = Math.abs(xc - lxp) < 0.9 && yc > lyp - 2 && yc < lyp + ph - 1.5;
        let r = 0.2, g = 0.205, b = 0.215, hh = 1.2;
        if (lev) { const dd = (xc - lxp) / 0.9, nz = Math.sqrt(Math.max(0, 1 - dd * dd)); const k = 0.4 + 0.7 * nz - dd * 0.2; r = 0.3 * k + 0.06; g = 0.31 * k + 0.06; b = 0.33 * k + 0.06; hh = 1.35 + nz * 0.2; }
        // chrome lock cylinder with a triangular key socket
        const cdy = yc - (lyp - ph + 3.6), cd = Math.hypot(xc - lxp, cdy);
        if (cd < 1.6) {
          const nz = Math.sqrt(Math.max(0, 1 - (cd / 1.6) ** 2));
          const k = 0.45 + 0.55 * nz - (xc - lxp) * 0.12 - cdy * 0.12;
          r = g = b = 0.55 * k + 0.1; hh = 1.3 + nz * 0.15;
          const ax = xc - lxp, ay = cdy + 0.25; // triangle socket
          if (ay < 0.45 && ay > -0.55 && Math.abs(ax) < (ay + 0.55) * 0.6) { r = g = b = 0.05; hh = 1.1; }
        }
        r *= rim; g *= rim; b *= rim;
        const wear = 1 + smooth(0.62, 0.78, noise(xc * fq(3, ppc), yc * fq(3, ppc))) * 0.25;
        c.set(i, r * wear, g * wear, b * wear); c.height[i] = hh; c.hot[i] = HOT.door;
      });
    }
    // warning triangle (generic high-voltage sign, no text)
    {
      const d = Math.floor(rng() * nDoor), tcx = x0 + d * dw + dw * range(rng, 0.38, 0.62), tcy = y0 + vTop + vh + range(rng, 18, 30), s = range(rng, 13, 17);
      const fade = range(rng, 0.65, 0.95);
      const bolt = [[tcx + s * 0.09, tcy - s * 0.3], [tcx - s * 0.08, tcy - s * 0.02], [tcx + s * 0.07, tcy - s * 0.02], [tcx - s * 0.1, tcy + s * 0.25]];
      const ax = tcx, ay = tcy - s * 0.55, bx = tcx - s / 2, by = tcy + s * 0.32, cx = tcx + s / 2;
      c.rect(bx - 1, ay - 1, cx + 1, by + 1, (i, xc, yc) => {
        // signed distance to the triangle edges (inside > 0)
        const e1 = ((xc - bx) * (ay - by) - (yc - by) * (ax - bx)) / Math.hypot(ax - bx, ay - by);
        const e2 = ((xc - ax) * (by - ay) - (yc - ay) * (cx - ax)) / Math.hypot(cx - ax, by - ay);
        const e3 = by - yc;
        const ins = Math.min(-e1, -e2, e3);
        if (ins < 0) return;
        let r = 0.95, g = 0.74, b = 0.1;
        if (ins < s * 0.075) { r = g = b = 0.07; }
        // zigzag bolt
        if (ins >= s * 0.075 && segD(xc, yc, bolt) < s * 0.045) { r = g = b = 0.07; }
        const w = noise(xc * 1.3, yc * 1.3);
        const kk = fade * (w < 0.22 ? 0.4 : 1);
        c.mix(i, r, g, b, kk); c.height[i] += 0.02; c.hot[i] = HOT.sign;
      });
    }
    // fictional ID plate: riveted aluminium plate with stencil text
    {
      const d = nDoor - 1, pwid = 24, phg = 7.5, px = x0 + d * dw + (dw - pwid) / 2 + range(rng, -10, 10), py = y0 + vTop + vh + 4;
      c.rect(px, py, px + pwid + 0.8, py + phg + 0.8, (i, xc, yc) => {
        if (xc > px + pwid || yc > py + phg) { if (xc > px + 0.5 && yc > py + 0.5) c.mul(i, 0.75); return; }
        const brushed = noise(xc * 0.6, yc * fq(9, ppc)) - 0.5;
        const e = Math.min(xc - px, px + pwid - xc, yc - py, py + phg - yc);
        const k = (0.74 + brushed * 0.06) * (e < 0.3 ? (xc - px < 0.3 || yc - py < 0.3 ? 1.15 : 0.7) : 1);
        c.set(i, k, k * 1.01, k * 1.03); c.height[i] = 1.06; c.hot[i] = HOT.sign;
        for (const [rx, ry] of [[px + 1.2, py + 1.2], [px + pwid - 1.2, py + 1.2], [px + 1.2, py + phg - 1.2], [px + pwid - 1.2, py + phg - 1.2]]) {
          const rd = Math.hypot(xc - rx, yc - ry); if (rd < 0.55) { const t = 1 - rd / 0.55; c.set(i, 0.5 + t * 0.4 - (xc - rx) * 0.3, 0.5 + t * 0.4 - (xc - rx) * 0.3, 0.52 + t * 0.4 - (xc - rx) * 0.3); c.height[i] = 1.12; }
        }
      });
      const id = `KAAPPI ${1 + Math.floor(rng() * 48)}`;
      text(c, id, { x: px + 2.4, y: py + 1.6, size: 2.4, col: [0.08, 0.08, 0.1], alpha: 0.95 });
      text(c, `${pick(rng, ['400', '230', '690'])} V`, { x: px + 2.4, y: py + 4.6, size: 1.8, col: [0.08, 0.08, 0.1], alpha: 0.9 });
    }
    // scraped sticker residue: glue halos, torn paper, faded print, scrape marks
    const nSt = 5 + Math.floor(rng() * 9 * age + 2);
    for (let s = 0; s < nSt; s++) {
      const onCab = rng() < 0.8;
      const sw = range(rng, 4, 17), sh = sw * range(rng, 0.45, 1.1);
      const sx = onCab ? range(rng, x0 + 3, x1 - sw - 3) : range(rng, 5, Wc - sw - 5), sy = onCab ? range(rng, y0 + 4, y1 - sh - 10) : range(rng, 20, Hc - sh - 25);
      const ang = range(rng, -0.12, 0.12), ca = Math.cos(ang), sa = Math.sin(ang);
      const cxs = sx + sw / 2, cys = sy + sh / 2, keep = range(rng, 0.25, 0.75), print = rng() < 0.6 ? pick(rng, PRINTS) : null, scr = range(rng, 0, 6.28);
      const glue = range(rng, 0.1, 0.22), yellow = range(rng, 0.2, 0.6);
      const R = Math.hypot(sw, sh) / 2 + 2;
      c.rect(cxs - R, cys - R, cxs + R, cys + R, (i, xc, yc) => {
        const dx = xc - cxs, dy = yc - cys, u = (dx * ca + dy * sa), v = (-dx * sa + dy * ca);
        const ed = Math.min(sw / 2 - Math.abs(u), sh / 2 - Math.abs(v));
        // scrape marks: fine parallel scratches through and past the sticker
        const sp = (dx * Math.cos(scr) + dy * Math.sin(scr));
        const sc = ed > -1.5 && noise(sp * fq(9, ppc), (dx * -Math.sin(scr) + dy * Math.cos(scr)) * 0.3 + s * 5) > 0.8;
        if (sc) { c.mix(i, col[0] * 1.15 + 0.05, col[1] * 1.15 + 0.05, col[2] * 1.15 + 0.05, 0.4); }
        if (ed < -0.6) return;
        if (ed < 0.2) { c.mul(i, 1 - glue * 0.9 * Math.exp(-(((ed + 0.1) / 0.17) ** 2))); c.hot[i] = HOT.sign; return; } // dark dirt line along the old edge
        c.hot[i] = HOT.sign;
        const m = fbm(xc * 0.35 + s * 7, yc * 0.35, 3) + (noise(xc * 2.5, yc * 2.5) - 0.5) * 0.25;
        if (m < keep) {
          // bare glue: yellowed, dusty
          c.mix(i, 0.62, 0.56, 0.38, glue * yellow + 0.06);
          c.mul(i, 1 - glue * 0.4);
        } else {
          // torn paper with fibres and the ghost of the print
          const fib = 0.86 + (noise(xc * 1.1 + s * 3, yc * 0.8) - 0.5) * 0.1 + peelT[(((i / W) | 0) & TM) << TS | ((i % W) & TM)] * 0.012;
          let pr = 0.88 * fib, pg = 0.87 * fib, pb = 0.82 * fib;
          if (print && noise(u * 0.5 + s, v * 0.5) > 0.42) { const f = 0.45 + 0.25 * noise(xc, yc); pr += (print[0] - pr) * f; pg += (print[1] - pg) * f; pb += (print[2] - pb) * f; }
          c.mix(i, pr, pg, pb, m - keep < 0.03 ? 0.6 : 0.92);
          c.height[i] += 0.03;
        }
      });
    }
    // scratches and edge chips in the coating
    for (let s = 0; s < 14 + Math.floor(rng() * 18 * age); s++) {
      let sx = range(rng, x0 + 2, x1 - 2), sy = range(rng, y0 + 4, y1 - 4), a = range(rng, -0.6, 0.6) + (rng() < 0.5 ? 0 : Math.PI / 2);
      const len = range(rng, 4, 28);
      for (let t = 0; t < len; t += 0.3) {
        a += (rng() - 0.5) * 0.06; sx += Math.cos(a) * 0.3; sy += Math.sin(a) * 0.3;
        // soft splats a pixel apart, so the scratch is a line and not a row of dots
        for (let q = Math.ceil(0.3 * ppc); q > 0; q--) {
          const fx = (sx - Math.cos(a) * q / ppc) * ppc - 0.5, fy = (sy - Math.sin(a) * q / ppc) * ppc - 0.5, px = Math.floor(fx), py = Math.floor(fy), wx = fx - px, wy = fy - py;
          if (px < 1 || py < 1 || px >= W - 2 || py >= H - 2) continue;
          const i = py * W + px; if (c.hot[i] !== HOT.box) continue;
          const fadeT = 0.55 * Math.sin(Math.PI * Math.min(1, t / len + 0.02));
          for (let m = 0; m < 4; m++) { const w = (m & 1 ? wx : 1 - wx) * (m > 1 ? wy : 1 - wy); c.mix(i + (m & 1) + (m > 1 ? W : 0), 0.82, 0.83, 0.84, fadeT * w); }
        }
      }
    }
    c.rect(x0, y0, x1, y1, (i, xc, yc) => {
      if (c.hot[i] !== HOT.edge && c.hot[i] !== HOT.box) return;
      const lx = (xc - x0) % dw, e = Math.min(lx, dw - lx, yc - y0, y1 - yc);
      if (e > 2.5) return;
      const n = noise(xc * 0.9, yc * 0.9) * 0.75 + noise(xc * fq(6, ppc), yc * fq(6, ppc)) * 0.25;
      const thr = 0.9 - (1 - e / 2.5) * 0.1 * age - smooth(y1 - 30, y1, yc) * 0.16 * age;
      if (n > thr) { const r = n > thr + 0.05; c.set(i, r ? 0.33 : 0.46, r ? 0.19 : 0.44, r ? 0.1 : 0.4); c.height[i] -= 0.04; }
    });
    // conduit up the wall beside the cabinet
    if (rng() < 0.65) {
      const left = rng() < 0.5 || xs + 30 > Wc - 10, px = left ? x0 - range(rng, 14, 24) : xs + range(rng, 18, 26);
      if (px > 8 && px < Wc - 8) pipe(c, { x: px, y0: -5, y1: Hc + 2, r: 2.4, col: [0.5, 0.5, 0.49], noise, shine: 0.25, bracketEvery: 60 });
    }
    weather(c, noise, fbm, { streaks: 0.08, grime: 0.16 });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, label: `Sähkökaappi, ${nDoor} ovea` };
  },
};
