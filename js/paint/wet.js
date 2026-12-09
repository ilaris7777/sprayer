import { makeNoise } from '../shared/noise.js';

// Roller and brush painting with emulsion (wall paint). Unlike spray, one pass
// covers almost fully; the look comes from the tool: roller nap streaks, paint
// ridges along the roller ends, a rough outer edge, dry-roll skipping as the
// load runs out, and seams / pores of the wall that stay a little bare.
// A per-stroke coverage buffer makes overlapping ticks of one stroke apply
// paint only once, so a stroke never builds up darker where ticks meet.

const N = makeNoise(4711);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function wetBegin(eng, st) {
  if (!eng.wcov || eng.wcov.length !== eng.W * eng.H) eng.wcov = new Uint8Array(eng.W * eng.H);
  const b = eng.wcovBox;
  if (b) for (let y = b.y0; y <= b.y1; y++) eng.wcov.fill(0, y * eng.W + b.x0, y * eng.W + b.x1 + 1);
  eng.wcovBox = null;
  st.len = 0; st.along = st.along || 0; st.acc = [0, 0]; st.dir = null; st.pax = null; st.ax2 = null;
  if (st.tool.tool === 'brush') {
    const nb = Math.max(7, Math.round(st.tool.w * 8));
    st.bt = Array.from({ length: nb }, () => eng.rng() * 0.22);
  }
}

function growBox(eng, x0, y0, x1, y1) {
  const b = eng.wcovBox;
  if (!b) eng.wcovBox = { x0, y0, x1, y1 };
  else { if (x0 < b.x0) b.x0 = x0; if (y0 < b.y0) b.y0 = y0; if (x1 > b.x1) b.x1 = x1; if (y1 > b.y1) b.y1 = y1; }
  if (eng.history) eng.history.touchRect(x0, y0, x1, y1);
  eng.markDirty(x0, y0, x1, y1);
}

// Put coverage `cov` (0..1, the most this stroke gives this pixel) at pixel i.
function put(eng, i, cov, r, g, b) {
  const wc = eng.wcov, prev = wc[i] / 255;
  if (cov <= prev + 0.004) return;
  const inc = (cov - prev) / (1 - prev + 1e-6);
  wc[i] = cov * 255 + 0.5;
  const m = eng.mask[i], o = i * 4;
  if (m < 255) {
    const rgba = eng.rgba;
    const aw = inc * (1 - m / 255);
    const A = rgba[o + 3] / 255, nA = A + aw * (1 - A), ka = aw / nA;
    rgba[o] += (r - rgba[o]) * ka; rgba[o + 1] += (g - rgba[o + 1]) * ka; rgba[o + 2] += (b - rgba[o + 2]) * ka;
    rgba[o + 3] = nA * 255 + 0.5;
    if (aw > 0.1) eng.fin[i] = 5; // emulsion: thick matte layer
  }
  if (m > 0) {
    const ov = eng.ov, ao = inc * m / 255;
    const A = ov[o + 3] / 255, nA = A + ao * (1 - A), ka = ao / nA;
    ov[o] += (r - ov[o]) * ka; ov[o + 1] += (g - ov[o + 1]) * ka; ov[o + 2] += (b - ov[o + 2]) * ka;
    ov[o + 3] = nA * 255 + 0.5;
  }
}

// groove depth 0..1 relative to the wall's own face level: a roller rides on
// the face and skips seams, pores and deep grain; heights differ per surface
function faceLevel(wall) {
  if (wall.hFace == null) {
    const h = wall.height, n = h.length, st = Math.max(1, (n / 4000) | 0), s = [];
    for (let i = 0; i < n; i += st) s.push(h[i]);
    s.sort((a, b) => a - b);
    wall.hFace = s[(s.length * 0.4) | 0];
  }
  return wall.hFace;
}
const grooveOf = (face) => (h) => { const g = (face - 0.18 - h) * 2.4; return g < 0 ? 0 : g > 1 ? 1 : g; };

// One tick of a wet tool from (x0,y0) to (x1,y1) in paint px.
// st: { tool, rgb, load, along, axis?, pen? }  realism: 'rento' | 'aito' | 'hardcore'
export function wetSeg(eng, st, x0, y0, x1, y1, dt, realism = 'aito') {
  const ppc = eng.ppc, mx = x1 - x0, my = y1 - y0, ml = Math.hypot(mx, my);
  const v = dt > 0 ? ml / ppc / dt : 0; // cm/s
  if (st.load > 0.02) { eng.sfxWetT = performance.now(); eng.sfxWetTool = st.tool?.tool; eng.sfxWetV = v; } // sound hook
  // direction: rollers keep their axis (doubled angle, so rolling back and
  // forth along one line does not flip it); brushes follow the stroke
  // tiny ticks are summed until the hand has moved enough to tell a direction
  const acc = st.acc || (st.acc = [0, 0]);
  acc[0] += mx; acc[1] += my;
  const al = Math.hypot(acc[0], acc[1]);
  if (al > 0.15 * ppc) {
    const ux = acc[0] / al, uy = acc[1] / al;
    if (st.tool.tool === 'roller') {
      const c2 = ux * ux - uy * uy, s2 = 2 * ux * uy;
      if (!st.ax2) st.ax2 = [c2, s2];
      else { const k = Math.min(1, al / (2.5 * ppc)); st.ax2[0] += (c2 - st.ax2[0]) * k; st.ax2[1] += (s2 - st.ax2[1]) * k; }
    } else {
      if (!st.dir) st.dir = [ux, uy];
      else { const k = Math.min(1, al / (0.6 * ppc)); st.dir[0] += (ux - st.dir[0]) * k; st.dir[1] += (uy - st.dir[1]) * k; }
    }
    acc[0] = 0; acc[1] = 0;
  }
  if (st.load <= 0.005) { st.along += ml / ppc; return 0; }
  const absorb = eng.wall.params.absorb || 0;
  const drain = (realism === 'rento' ? 0.35 : 1) * (1 + absorb * 0.6);
  const res = st.tool.tool === 'roller' ? roll(eng, st, x0, y0, x1, y1, ml, v) : brush(eng, st, x0, y0, x1, y1, ml, v);
  st.load = Math.max(0, st.load - ml / ppc / st.tool.reach * drain * (st.tool.tool === 'brush' ? Math.pow(st.tool.w / 2.5, 0.25) : 1));
  st.along += ml / ppc; st.len += ml / ppc;
  return res;
}

function inTri(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
  const d2 = (cx - bx) * (py - by) - (cy - by) * (px - bx);
  const d3 = (ax - cx) * (py - cy) - (ay - cy) * (px - cx);
  return (d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0);
}
function roll(eng, st, x0, y0, x1, y1, ml, v) {
  if (!st.ax2) return 0; // the roller has not shown its direction yet
  const ppc = eng.ppc, W = eng.W, H = eng.H, height = eng.wall.height, groove = grooveOf(faceLevel(eng.wall));
  // axis = perpendicular to the smoothed rolling direction. One tick sweeps the
  // quad between the roller's previous and current position and angle, so
  // curves leave no fan-shaped gaps on their outer side.
  let ang = st.ax2 ? Math.atan2(st.ax2[1], st.ax2[0]) / 2 : Math.PI / 2;
  const ax = -Math.sin(ang), ay = Math.cos(ang);
  let px_ = st.pax ? st.pax[0] : ax, py_ = st.pax ? st.pax[1] : ay;
  if (px_ * ax + py_ * ay < 0) { px_ = -px_; py_ = -py_; }
  st.pax = [ax, ay];
  const hw = st.tool.w / 2 * ppc;
  let ux = x1 - x0, uy = y1 - y0;
  if (ml > 1e-6) { ux /= ml; uy /= ml; } else { ux = -ay; uy = ax; }
  const ext = ml < 1 ? (1 - ml) / 2 + 0.45 : 0.45;
  const X0 = x0 - ux * ext, Y0 = y0 - uy * ext, X1 = x1 + ux * ext, Y1 = y1 + uy * ext;
  const qx = [X0 - px_ * hw, X0 + px_ * hw, X1 + ax * hw, X1 - ax * hw];
  const qy = [Y0 - py_ * hw, Y0 + py_ * hw, Y1 + ay * hw, Y1 - ay * hw];
  const bx0 = Math.max(0, Math.floor(Math.min(...qx))), bx1 = Math.min(W - 1, Math.ceil(Math.max(...qx)));
  const by0 = Math.max(0, Math.floor(Math.min(...qy))), by1 = Math.min(H - 1, Math.ceil(Math.max(...qy)));
  if (bx1 < bx0 || by1 < by0) return 0;
  growBox(eng, bx0, by0, bx1, by1);
  const sx = X1 - X0, sy = Y1 - Y0, sl2 = sx * sx + sy * sy || 1, seg = Math.hypot(sx, sy);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, nx = ux, ny = uy;
  const L = st.load;
  const base = 0.997 * clamp01(L / 0.14);
  const dry = clamp01((0.36 - L) / 0.36);         // 0 = loaded .. 1 = dry
  const thr = dry * 0.78 - 0.06;                    // streak threshold
  const ridgeW = 0.38 * ppc, ridgeOn = clamp01((L - 0.2) / 0.3);
  const [r, g, b] = st.rgb;
  const rnd = eng.rng;
  let got = 0;
  for (let y = by0; y <= by1; y++) {
    const fy = y + 0.5;
    for (let x = bx0; x <= bx1; x++) {
      const fx = x + 0.5;
      // inside the sweep = inside either triangle of the quad (works also when
      // the inner roller end moves backwards on a tight curve)
      if (!inTri(fx, fy, qx[0], qy[0], qx[1], qy[1], qx[2], qy[2]) && !inTri(fx, fy, qx[0], qy[0], qx[2], qy[2], qx[3], qy[3])) continue;
      let w = ((fx - X0) * sx + (fy - Y0) * sy) / sl2; w = w < 0 ? 0 : w > 1 ? 1 : w;
      const awx = px_ + (ax - px_) * w, awy = py_ + (ay - py_) * w, al_ = Math.hypot(awx, awy) || 1;
      const s = ((fx - X0 - sx * w) * awx + (fy - Y0 - sy * w) * awy) / al_;
      const as = s < 0 ? -s : s;
      if (as > hw) continue;
      const t = w * seg;
      const along = st.along + t / ppc;
      const scm = s / ppc;
      // rough outer edge: wavy along the stroke plus pixel fray
      const jag = (N.noise(along * 0.32, s > 0 ? 11.3 : 3.7) * 0.55 + N.noise(along * 2.3, s > 0 ? 5.5 : 8.1) * 0.25 + rnd() * 0.2) * (0.75 + 0.6 * dry) * ppc;
      const e = hw - as - jag;
      if (e < 0) continue;
      const n1 = N.noise(scm * 1.15 + 40, along * 0.045);   // nap streaks
      const n2 = N.noise(scm * 4.6, along * 4.6 + 90);      // fine stipple
      let cov = base * (0.965 + 0.035 * n2);
      if (dry > 0) cov *= clamp01((n1 * 0.62 + n2 * 0.38 - thr) / 0.16);
      const i = y * W + x;
      cov *= 1 - groove(height[i]) * (0.14 + 0.75 * dry);
      let rr = r, gg = g, bb = b;
      if (e < ridgeW && ridgeOn > 0) {
        // paint squeezed out at the roller ends: a thin, denser line
        const k = (1 - e / ridgeW) * ridgeOn;
        cov = Math.max(cov, 0.99 * k + cov * (1 - k));
        const dk = 1 - 0.12 * k; rr = r * dk; gg = g * dk; bb = b * dk;
      }
      if (cov <= 0.01) continue;
      put(eng, i, cov, rr, gg, bb); got += cov;
    }
  }
  // rolling too fast flicks fine mist off the roller
  if (v > 75 && L > 0.15) {
    const n = Math.min(12, ((v - 75) / 25) * 3 * L);
    const whole = Math.floor(n) + (rnd() < n % 1 ? 1 : 0);
    for (let k = 0; k < whole; k++) {
      const side = rnd() < 0.5 ? -1 : 1, off = hw + rnd() * 4 * ppc, along = (rnd() - 0.5) * 2 * ppc;
      eng.deposit(cx + ax * side * off + nx * along, cy + ay * side * off + ny * along, (0.08 + rnd() * 0.18) * ppc, 0.9, r, g, b, 0, 0, 0);
    }
  }
  return got;
}

function brush(eng, st, x0, y0, x1, y1, ml, v) {
  const ppc = eng.ppc, W = eng.W, H = eng.H, height = eng.wall.height, groove = grooveOf(faceLevel(eng.wall));
  const dir = st.dir || [1, 0];
  const dl = Math.hypot(dir[0], dir[1]) || 1;
  const nx = -dir[1] / dl, ny = dir[0] / dl;
  let R = st.tool.w / 2 * ppc;
  R *= 0.62 + 0.38 * Math.min(1, st.len / 0.9);              // touch-down
  R *= Math.min(1.08, Math.max(0.72, 1.12 - v / 160));       // fast = thinner
  if (st.pen != null) R *= 0.35 + 0.75 * st.pen;
  R = Math.max(0.6, R);
  const bx0 = Math.max(0, Math.floor(Math.min(x0, x1) - R - 1)), bx1 = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + R + 1));
  const by0 = Math.max(0, Math.floor(Math.min(y0, y1) - R - 1)), by1 = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + R + 1));
  if (bx1 < bx0 || by1 < by0) return 0;
  growBox(eng, bx0, by0, bx1, by1);
  const L = st.load, bt = st.bt, nb = bt.length;
  const dry = clamp01((0.3 - L) / 0.3);
  const [r, g, b] = st.rgb;
  const mx = x1 - x0, my = y1 - y0, m2 = mx * mx + my * my;
  const rnd = eng.rng;
  let got = 0;
  for (let y = by0; y <= by1; y++) {
    for (let x = bx0; x <= bx1; x++) {
      const px = x + 0.5 - x0, py = y + 0.5 - y0;
      let u = m2 > 0 ? (px * mx + py * my) / m2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const qx = px - mx * u, qy = py - my * u;
      const d = Math.hypot(qx, qy);
      const along = st.along + u * ml / ppc;
      const jag = (N.noise(along * 2.2, 5.1 + (qx * nx + qy * ny > 0 ? 7 : 0)) * 0.6 + rnd() * 0.4) * 0.12 * ppc * (1 + dry);
      if (d > R - jag) continue;
      const s = qx * nx + qy * ny;                         // across the brush
      let bi = ((s / R + 1) / 2 * nb) | 0; bi = bi < 0 ? 0 : bi >= nb ? nb - 1 : bi;
      const Li = clamp01((L - bt[bi]) / 0.1);
      if (Li <= 0) continue;
      const n1 = N.noise((s / ppc) * 7.5 + 20, along * 0.25);
      let cov = 0.985 * Li * (0.9 + 0.1 * n1);
      if (dry > 0) cov *= clamp01((n1 - dry * 0.55 + 0.1) / 0.2);
      const edge = d / R; if (edge > 0.82) cov *= 1 - (edge - 0.82) / 0.18 * 0.35;
      const i = y * W + x;
      cov *= 1 - groove(height[i]) * (0.22 + 0.4 * dry);
      if (cov <= 0.01) continue;
      put(eng, i, cov, r, g, b); got += cov;
    }
  }
  return got;
}
