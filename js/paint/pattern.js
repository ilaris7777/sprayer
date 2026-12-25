import { capWidth } from '../data/caps.js';

// Tables for scatter(): radii of a round normal spot, normal deviates and a unit circle.
const TN = 4096, TM = TN - 1, GOLD = 0.6180339887498949 * TN;
const RAY = new Float32Array(TN), NRM = new Float32Array(TN), COS = new Float32Array(TN), SIN = new Float32Array(TN);
for (let i = 0, x = -4, c = 0; i < TN; i++) {
  const u = (i + 0.5) / TN;
  RAY[i] = Math.sqrt(-2 * Math.log(1 - u)); COS[i] = Math.cos(u * 2 * Math.PI); SIN[i] = Math.sin(u * 2 * Math.PI);
  while (c < u && x < 4) { c += Math.exp(-x * x / 2) * 0.001 / 2.5066282746; x += 0.001; } // inverse of the normal distribution
  NRM[i] = x;
}

// The spray pattern of one cap at one distance and tilt, shared by the paint
// engine and the aiming reticle so the HUD shows exactly the mark the can makes.
// Units: `scale` px per cm (engine: ppc, HUD: 1 → cm).
export function sprayPattern(cap, dist, { tilt = 0, tiltDir = 0, angle = 0, scale = 1, overspray = 0.06, polyRot = 0 } = {}) {
  const dn = Math.min(1.6, Math.max(0, (dist - 2) / 38));
  const R = capWidth(cap, dist) / 2, Rs = R * scale;
  const sigma = R * (0.42 + (1 - cap.edge) * 0.3 + dn * 0.1) * scale;
  // a dense centre dot, the outer ring most caps print, and a dusty halo.
  // Close to the wall the ring sits inside the dot; further away it opens out with the cone.
  const pr = cap.pr || { core: [0.8, 0.42, 0.3], ring: [0.12, 1, 0.16], halo: 0.08 };
  const coreW = pr.core[0], ringW = pr.ring[0], haloW = pr.halo * (overspray / 0.06) + dn * 0.03;
  const cSig = Rs * pr.core[1] * (1 + dn * 0.25), cFlat = pr.core[2] * (1 - dn * 0.4), cDisk = Rs * 0.92;
  const ringR = Rs * pr.ring[1] * (0.72 + 0.28 * Math.min(1, dn * 2)), ringS = Rs * pr.ring[2] * (1 + dn * 0.5);
  const poly = pr.poly;
  const pSum = coreW + ringW + haloW, pCore = coreW / pSum, pRing = (coreW + ringW) / pSum;
  const flat = cap.shape === 'flat', ay = flat ? cap.aspect : 1, ca = Math.cos(angle), sa = Math.sin(angle);
  // tilt: the spot stretches and shifts toward tiltDir; the far side thins out, the near side stays sharp
  const ts = Math.sin(Math.min(0.9, tilt)), tc = Math.cos(tiltDir), tsn = Math.sin(tiltDir);
  const stretch = 1 + 1.1 * ts, shift = Rs * 0.6 * ts;
  // writes [dx, dy, alphaMul, far] into out
  const sample = (rng, gauss, out) => {
    const pick = rng(), far = pick >= pRing;
    let gx, gy;
    if (pick < pCore) {
      if (rng() < cFlat) { const rr = cDisk * Math.sqrt(rng()), th = rng() * 6.283; gx = Math.cos(th) * rr + gauss() * cSig * 0.2; gy = Math.sin(th) * rr + gauss() * cSig * 0.2; }
      else { gx = gauss() * cSig; gy = gauss() * cSig; }
    } else if (!far) {
      const th = rng() * 6.283, pm = poly ? 1 + poly[1] * Math.cos(poly[0] * (th + polyRot)) : 1, rr = ringR * pm + gauss() * ringS;
      gx = Math.cos(th) * rr; gy = Math.sin(th) * rr;
    } else { gx = gauss() * sigma * 2.4; gy = gauss() * sigma * 2.4; }
    gy *= ay;
    if (flat) { const tx = gx * ca - gy * sa; gy = gx * sa + gy * ca; gx = tx; }
    let al = far ? 0.45 : 1;
    if (ts > 0.01) {
      let u = gx * tc + gy * tsn; const v = -gx * tsn + gy * tc;
      if (far) u = Math.abs(u) * 1.4;
      u = (u < 0 ? u * (1 - 0.25 * ts) : u * stretch) + shift * 0.4;
      gx = u * tc - v * tsn; gy = u * tsn + v * tc;
      const fu = u / (Rs * 1.5); if (fu > 0) al *= 1 - 0.3 * ts * Math.min(1, fu);
    }
    out[0] = gx; out[1] = gy; out[2] = al; out[3] = far ? 1 : 0;
  };
  // outline of the solid mark (for the reticle): ellipse in the tilt frame
  const shape = { R, near: R * (1 - 0.25 * ts) - R * 0.4 * ts, far: R * stretch + R * 0.4 * ts, side: R, dir: tiltDir, tilted: ts > 0.01, flat, ay, angle };
  // the same numbers for scatter() below
  const g = { pCore, pRing, cSig, cFlat, cDisk, ringR, ringS, poly, polyRot, far: sigma * 2.4, flat, ay, ca, sa, ts, tc, tsn, stretch, shift, Rs };
  return { R, dn, sigma, sample, shape, g };
}

// Room for one tick's speckles: place (px), share of a full speckle, and the box around the solid part.
export const makeCloud = (n = 8192) => ({ X: new Float32Array(n), Y: new Float32Array(n), A: new Float32Array(n), near: 0, n: 0, x0: 0, y0: 0, x1: 0, y1: 0 });

// All the speckles of one tick at once, with the same shape as sample(). The core
// is laid out like the seeds of a sunflower and the ring evenly around, so a coat
// builds up smooth instead of clumpy; only the dusty halo is pure chance.
// kern = blur (variance, px²) the caller's speckle adds: taken off the core so a line keeps its width.
// st.s holds the random state. The halo dots come last, from C.near to C.n.
export function scatter(pat, n, x0, y0, mx, my, st, C, kern = 0) {
  const g = pat.g, { X, Y, A } = C;
  let s = st.s | 0 || 1, k = 0;
  s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
  const a0 = s & TM, a1 = (s >>> 12) & TM, u0 = (s >>> 24) / 256;
  s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
  const t0 = (s & 1023) / 1024, u1 = ((s >>> 10) & 1023) / 1024, u2 = (s >>> 20) / 4096;
  const nc = (n * g.pCore + u0) | 0, nr = (n * (g.pRing - g.pCore) + u1) | 0, nf = (n * (1 - g.pRing) + u2) | 0;
  const nd = (nc * g.cFlat + u1) | 0, nb = nc - nd;
  const cs2 = g.cSig * g.cSig, cSig = Math.sqrt(Math.max(cs2 * 0.2, cs2 - kern)), ringS = Math.sqrt(Math.max(g.ringS * g.ringS * 0.2, g.ringS * g.ringS - kern));
  for (let j = 0, q = TN / Math.max(1, nb); j < nb; j++, k++) { // the dense middle
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    const r = RAY[((j + (s >>> 20) / 4096) * q) | 0] * cSig, a = (j * GOLD + a0 + ((s >>> 8) & 127)) & TM;
    X[k] = COS[a] * r; Y[k] = SIN[a] * r; A[k] = 1;
  }
  for (let j = 0, q = 1 / Math.max(1, nd); j < nd; j++, k++) { // its flat part
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    const r = g.cDisk * Math.sqrt((j + (s >>> 20) / 4096) * q) + NRM[s & TM] * cSig * 0.2, a = (j * GOLD + a1 + ((s >>> 12) & 127)) & TM;
    X[k] = COS[a] * r; Y[k] = SIN[a] * r; A[k] = 1;
  }
  const p0 = g.poly ? g.poly[0] : 0, p1 = g.poly ? g.poly[1] : 0, pr = g.polyRot / 6.283185307 * TN;
  for (let j = 0; j < nr; j++, k++) { // the ring most caps print
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    const a = (j * GOLD + a1 + a0 + ((s >>> 12) & 127)) & TM;
    const r = g.ringR * (p0 ? 1 + p1 * COS[(p0 * (a + pr)) & TM] : 1) + NRM[s & TM] * ringS;
    X[k] = COS[a] * r; Y[k] = SIN[a] * r; A[k] = 1;
  }
  // right at the wall a fat cap's cone has had no room to open: the mark is a touch tighter
  const tight = 1 - 0.04 * Math.max(0, 1 - pat.dn * 5) * Math.max(0, Math.min(1, (g.Rs - 2) / 3));
  if (tight < 1) for (let j = 0; j < k; j++) { X[j] *= tight; Y[j] *= tight; }
  C.near = k;
  for (let j = 0; j < nf; j++, k++) { // dust
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    const r = RAY[s & TM] * g.far, a = (s >>> 12) & TM;
    X[k] = COS[a] * r; Y[k] = SIN[a] * r; A[k] = 0.45;
  }
  C.n = k; st.s = s;
  if (g.flat || g.ts > 0.01) {
    const { ay, ca, sa, ts, tc, tsn, stretch } = g, near = C.near, back = 1 - 0.25 * ts, off = g.shift * 0.4, fk = 1 / (g.Rs * 1.5);
    // a flat cap's thin side is only a few pixels: take the blur off it too
    const thin = ay < 1 ? ay * Math.sqrt(Math.max(0.15, 1 - 0.8 * kern * (1 / (ay * ay) - 1) / (cSig * cSig))) : ay;
    for (let j = 0; j < k; j++) {
      let x = X[j], y = Y[j] * (j < near ? thin : ay);
      if (g.flat) { const t = x * ca - y * sa; y = x * sa + y * ca; x = t; }
      if (ts > 0.01) {
        let u = x * tc + y * tsn; const v = y * tc - x * tsn;
        if (j >= near) u = (u < 0 ? -u : u) * 1.4;
        u = (u < 0 ? u * back : u * stretch) + off;
        x = u * tc - v * tsn; y = u * tsn + v * tc;
        const f = u * fk; if (f > 0) A[j] *= 1 - 0.3 * ts * (f < 1 ? f : 1);
      }
      X[j] = x; Y[j] = y;
    }
  }
  // spread them evenly along the hand's move
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let j = 0, t = t0; j < k; j++) {
    const x = X[j] += x0 + mx * t, y = Y[j] += y0 + my * t;
    t += 0.41421356237; if (t >= 1) t -= 1;
    if (j < C.near) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  }
  C.x0 = bx0; C.y0 = by0; C.x1 = bx1; C.y1 = by1;
  return C;
}
