import { capWidth } from '../data/caps.js';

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
  return { R, dn, sigma, sample, shape };
}
