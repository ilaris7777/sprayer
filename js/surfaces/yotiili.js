import { makeNoise } from '../shared/noise.js';
import { hash2 } from '../shared/random.js';
import { makeCanvas, rowsOf, tooth, pits, seeded, range, clamp, smooth, weather, fq, HOT, TS, TM } from './kit.js';

// Old brick wall of a clock hall (kellohalli) at night under a wall-mounted
// street lamp: sooty industrial brick, a bricked-up arched window, iron tie
// plates, a downpipe, a concrete plinth. The lamp gives a warm pool with a
// strong falloff and grazing relief; away from it the wall sinks into cool
// blue night. lightMul carries the light, glow + params.night tint the wall
// and the paint (warm sodium near the lamp, cool moonlight far away).
const WARM = [1.2, 0.97, 0.66], COOL = [0.7, 0.84, 1.14];

export const yotiili = {
  id: 'yotiili', name: 'Kellohallin tiiliseinä yöllä', group: 'Kivi ja rappaus',
  params: { rough: 0.55, absorb: 0.42, dripMul: 0.8, heightCm: 1.0, bleed: 0.3, metal: 0, night: [...WARM, ...COOL] },
  generate(W, H, ppc, seed) {
    const rng = seeded(seed, 0x9e71), { noise, fbm } = makeNoise(seed + 29);
    const c = makeCanvas(W, H, ppc), { Wc, Hc } = c;
    const BW = range(rng, 23, 26), BH = range(rng, 7.2, 8.2), M = range(rng, 1.0, 1.4);
    const plinth = range(rng, 18, 28), py0 = Hc - plinth;
    const lx = range(rng, 120, Wc - 120), ly = range(rng, 9, 16), dz = range(rng, 34, 46); // lamp head, its distance from the wall
    // bricked-up arched window (newer, paler bricks) away from the lamp
    const arch = rng() < 0.7 ? (() => { const w = range(rng, 90, 120), x0 = lx < Wc / 2 ? range(rng, lx + 60, Wc - w - 15) : range(rng, 15, lx - w - 60); return x0 > 10 && x0 + w < Wc - 10 ? { x0, w, y0: range(rng, 30, 50), y1: py0 - range(rng, 8, 20) } : null; })() : null;
    const pipeX = rng() < 0.75 ? (lx < Wc / 2 ? range(rng, lx + 35, lx + 90) : range(rng, lx - 90, lx - 35)) : null, pipeR = 4.6, pipeZ = 6;
    const sootAmt = range(rng, 0.5, 1);
    const inArch = (xc, yc) => {
      if (!arch) return 0;
      const cx = arch.x0 + arch.w / 2, R = arch.w / 2, top = arch.y0 + R;
      if (xc < arch.x0 || xc > arch.x0 + arch.w || yc > arch.y1) return 0;
      if (yc >= top) return 1;
      const d = Math.hypot(xc - cx, yc - top);
      return d < R ? 1 : d < R + BH * 1.6 ? 2 : 0; // 2 = the arch's soldier ring
    };
    const R = rowsOf(W, ppc), jF = R.noise(noise, 1.3, 0, 1.3), spF = R.fbm(noise, 0.35, 0, 0.35, 0, 3), soF = R.fbm(noise, 0.015, 0, 0.03, 0, 3), saF = R.fbm(noise, 0.05, 30, 0.04, 0, 3), hzF = R.fbm(noise, 0.07, 80, 0.09, 0, 3);
    const J = jF.row, SP = spF.row, SO = soF.row, SA = saF.row, HZ = hzF.row, sand = tooth(seed + 1, ppc, 0.14), clay = tooth(seed + 2, ppc, 0.42);
    let key = NaN, hb = 0, hb2 = 0, hb3 = 0, shift = 0; // the current brick's own numbers
    c.all((i, xc, yc, x, y) => {
      const t1 = ((y & TM) << TS) | (x & TM), cl = clay[t1], fine = sand[t1] * 0.2, grain = cl * 0.2;
      if (yc >= py0) { // concrete plinth, damp and dark
        const n = fbm(xc * 0.04, yc * 0.08, 3) - 0.5, grit = grain;
        let k = 0.4 + n * 0.08 + fine * 0.05 + grit * 0.05;
        if (yc - py0 < 1.2) k *= 1.25; else if (yc - py0 < 2.4) k *= 0.7;
        k *= 1 - smooth(py0, Hc, yc) * 0.2;
        c.set(i, k, k * 0.98, k * 0.96); c.height[i] = 0.5 + fine * 0.12 + grit * 0.1; if (yc - py0 < 2.4) c.hot[i] = HOT.edge;
        return;
      }
      const ar = inArch(xc, yc);
      let row, ly2, lx2, bx, bw = BW, rowSeed = 0;
      if (ar === 2) {
        // soldier course: bricks standing on end, radiating from the arch centre
        const cx = arch.x0 + arch.w / 2, top = arch.y0 + arch.w / 2;
        const ang = Math.atan2(yc - top, xc - cx), d = Math.hypot(xc - cx, yc - top) - arch.w / 2;
        const seg = Math.PI / Math.max(8, Math.round(arch.w * 1.5 / (BH + M)));
        bx = Math.floor(ang / seg); const a0 = ang - bx * seg;
        lx2 = a0 * (arch.w / 2 + d); ly2 = d; bw = seg * (arch.w / 2 + d); row = 999; rowSeed = 5;
      } else {
        const oy = ar === 1 ? BH * 0.35 : 0;
        row = Math.floor((yc + oy) / BH); ly2 = yc + oy - row * BH;
        const off = (row & 1) ? BW / 2 : 0;
        bx = Math.floor((xc + off) / BW); lx2 = xc + off - bx * BW; rowSeed = ar === 1 ? 11 : 0;
      }
      const bh2 = ar === 2 ? BH * 1.6 : BH;
      const jit = (J[x] - 0.5) * 0.34 + cl * 0.01 - (cl > 1.8 ? (cl - 1.8) * 0.3 : 0); // a worn arris with small chips
      const edge = Math.min(lx2, bw - M - lx2, ly2, bh2 - M - ly2) + jit;
      const t = edge <= -0.04 ? 0 : edge >= 0.24 ? 1 : (edge + 0.04) / 0.28, tb = t * t * (3 - 2 * t);
      // mortar: dark, sooty lime, raked back
      const jd = Math.min(1, Math.max(0, -edge / (M * 0.5)));
      const mk = (0.36 + grain * 0.06 + fine * 0.06) * (1 - 0.2 * jd);
      const mh = 0.2 - 0.12 * jd + fine * 0.08;
      const id = (row * 40 + rowSeed) * 512 + bx; if (id !== key) { key = id; hb = hash2(bx + rowSeed * 101, row, seed); hb2 = hash2(bx + 99, row + rowSeed, seed); hb3 = hash2(bx, row + 77 + rowSeed, seed); shift = (hb * W) | 0; }
      let r, g, b;
      if (ar === 1) { // infill: paler, more even machine bricks
        const s = 0.85 + hb * 0.15; r = 0.6 * s; g = 0.36 * s; b = 0.28 * s;
      } else {
        const s = 0.74 + hb * 0.34; r = (0.5 + hb2 * 0.12) * s; g = (0.25 + hb3 * 0.06) * s; b = (0.18 + hb * 0.04) * s;
        if (hb3 > 0.86) { r *= 0.58; g *= 0.6; b *= 0.66; } // overburnt clinker
      }
      const spot = SP[x + shift < W ? x + shift : x + shift - W] - 0.5, speck = cl < -1.5 ? (cl + 1.5) * 0.045 : cl > 1.9 ? (cl - 1.9) * 0.05 : 0;
      const rim = edge < 1.1 ? (1.1 - edge) * 0.06 : 0;
      r += spot * 0.14 + grain * 0.07 + fine * 0.05 + speck - rim; g += spot * 0.08 + grain * 0.04 + fine * 0.035 + speck * 0.7 - rim; b += spot * 0.05 + grain * 0.035 + fine * 0.03 + speck * 0.6 - rim * 0.8;
      // a century of soot and efflorescence
      const soot = Math.max(0, SO[x] - 0.52) * 1.1 * sootAmt;
      const salt = SA[x] > 0.66 ? (SA[x] - 0.66) * 1.4 * smooth(py0 - 60, py0, yc) : 0, haze = HZ[x] > 0.55 ? Math.min(0.3, (HZ[x] - 0.55) * 1.6) * smooth(3, 0.2, edge + cl * 0.3) : 0; // old mortar wiped over the faces
      r = r * (1 - soot) + salt * 0.45; g = g * (1 - soot) + salt * 0.45; b = b * (1 - soot) + salt * 0.43;
      if (haze > 0) { r += (0.3 - r) * haze; g += (0.28 - g) * haze; b += (0.26 - b) * haze; }
      const chip = edge < 0.7 ? (0.7 - edge) * 0.55 : 0;
      const bhh = 0.82 + grain * 0.12 + fine * 0.1 + (hb - 0.5) * (ar === 1 ? 0.03 : 0.1) - chip;
      const m2 = mk * 255;
      c.albedo[i * 3] = (m2 + (r * 255 - m2) * tb) / 255; c.albedo[i * 3 + 1] = (m2 * 0.97 + (g * 255 - m2 * 0.97) * tb) / 255; c.albedo[i * 3 + 2] = (m2 * 0.93 + (b * 255 - m2 * 0.93) * tb) / 255;
      c.height[i] = mh + (bhh - mh) * tb;
      if (ar === 2) c.hot[i] = HOT.edge;
    }, (yc) => { if (yc >= py0) return; jF(yc); spF(yc); soF(yc); saF(yc); hzF(yc); });
    pits(c, seeded(seed, 0x4d17), { n: Math.round(Wc * Hc * 0.07), r: [0.07, 0.36], depth: 0.24, dark: 0.3 });
    // iron tie plates with rust tears
    const tyY = range(rng, 55, 80), nT = 2 + Math.floor(rng() * 2);
    for (let k = 0; k < nT; k++) {
      const tx = (k + 0.5) * Wc / nT + range(rng, -25, 25), R = range(rng, 5, 7);
      if (Math.abs(tx - lx) < 18 || (pipeX && Math.abs(tx - pipeX) < 14)) continue;
      c.rect(tx - R - 1, tyY - R - 1, tx + R + 2, tyY + R + 45, (i, xc, yc) => {
        const d = Math.hypot(xc - tx, yc - tyY);
        if (d < R) {
          const nz = Math.sqrt(1 - (d / R) ** 2) * 0.4 + 0.6, k = (0.24 + noise(xc * 2, yc * 2) * 0.12) * (1 - (xc - tx + yc - tyY) / R * 0.12);
          c.set(i, k * 1.25 * nz, k * 0.85 * nz, k * 0.6 * nz); c.height[i] = 1.1 + nz * 0.15; c.hot[i] = HOT.bolt;
          if (d < 1.3) { c.set(i, 0.12, 0.1, 0.09); c.height[i] = 1.4; }
          return;
        }
        if (d < R + 1.2 && xc > tx && yc > tyY) { c.mul(i, 0.7); return; }
        if (yc > tyY + R * 0.5) {
          const w = R * 0.5 * (1 - (yc - tyY) / (R + 45) * 0.7), dx = Math.abs(xc - tx - Math.sin(yc * 0.2) * 0.6) / w;
          if (dx < 1) c.mix(i, 0.36, 0.17, 0.08, (1 - dx) * 0.45 * (1 - (yc - tyY) / (R + 45)));
        }
      });
    }
    // downpipe (lamp shadow added below)
    if (pipeX) c.rect(pipeX - pipeR - 2, -2, pipeX + pipeR + 2, py0 + 2, (i, xc, yc) => {
      const d = (xc - pipeX) / pipeR;
      if (Math.abs(d) > 1) { const s = Math.abs(xc - pipeX) - pipeR; if (s < 2) c.mul(i, 0.7 + 0.15 * s); return; }
      const nz = Math.sqrt(1 - d * d);
      const band = ((yc + 7) % 95) < 3 ? 0.65 : 1, rust = clamp((noise(xc * 0.5, yc * 0.04) - 0.55) * 5) * (0.5 + 0.5 * noise(xc * fq(3, ppc), yc * 0.8));
      const side = lx < pipeX ? -d : d, sheen = Math.pow(clamp(1 - Math.abs(side + 0.45) * 3), 2) * 0.12;
      const k = (0.17 + 0.08 * nz) * band + sheen;
      c.set(i, k * 0.95 + (0.3 - k) * rust, k + (0.17 - k) * rust, k * 1.05 + (0.1 - k) * rust); c.height[i] = 0.9 + nz * 0.7; c.hot[i] = HOT.pipe;
    });
    // lamp: round wall plate, gooseneck arm and an enamel dish shade with a glowing rim
    const armY = ly - 7, shTop = ly - 2.5, shBot = ly + 3.5;
    const lampPx = (xc, yc) => {
      // 0 none, 1 enamel shade, 2 glowing rim, 3 arm and plate
      const ax = xc - lx;
      if (Math.hypot(ax, yc - armY) < 3.2) return 3;
      if (Math.abs(ax) < 0.7 && yc > armY && yc < shTop + 0.5) return 3;
      if (yc >= shTop && yc <= shBot) {
        const t = (yc - shTop) / (shBot - shTop), hw = 3.5 + 8.5 * Math.sqrt(t);
        if (Math.abs(ax) < hw) return yc > shBot - 1.4 && Math.abs(ax) < hw - 0.8 ? 2 : 1;
      }
      return 0;
    };
    c.rect(lx - 14, armY - 5, lx + 14, shBot + 3, (i, xc, yc) => {
      const p = lampPx(xc, yc);
      if (!p) { if (lampPx(xc - 1.2, yc - 1.2) === 3 || lampPx(xc - 1.2, yc - 1.2) === 1) c.mul(i, 0.7); return; }
      c.hot[i] = HOT.box;
      if (p === 2) { const t = 1 - Math.abs(xc - lx) / 12; c.set(i, 1, 0.9 + t * 0.1, 0.7 + t * 0.25); c.height[i] = 1.5; return; }
      if (p === 3) { const d = Math.hypot(xc - lx, yc - armY) / 3.2, k = 0.14 + (1 - d) * 0.08 - (xc - lx) * 0.01; c.set(i, k, k * 1.02, k * 1.05); c.height[i] = 1.2; return; }
      // enamel shade: dark green-black, a highlight sweeping across the dome
      const t = (yc - shTop) / (shBot - shTop), u = (xc - lx) / (3.5 + 8.5 * Math.sqrt(Math.max(0.01, t)));
      const hl = Math.exp(-(((u + 0.35) / 0.18) ** 2)) * 0.25, k = 0.1 + (1 - Math.abs(u)) * 0.06 + hl;
      c.set(i, k * 0.9, k * 1.02, k * 0.95); c.height[i] = 1.6;
    });
    // a thin cable from the lamp down to a junction box
    const jbx = lx + (rng() < 0.5 ? -1 : 1) * range(rng, 16, 24), jby = range(rng, 30, 42);
    c.rect(Math.min(lx, jbx) - 1, armY, Math.max(lx, jbx) + 1, jby, (i, xc, yc) => {
      const t = (yc - armY) / (jby - armY), cx = lx + (jbx - lx) * smooth(0, 1, t * 1.4) + Math.sin(t * 3) * 0.6;
      if (Math.abs(xc - cx) < 0.35) { c.set(i, 0.07, 0.07, 0.075); c.height[i] = 0.95; }
      else if (xc - cx > 0.35 && xc - cx < 0.9) c.mul(i, 0.8);
    });
    c.rect(jbx - 4, jby - 1, jbx + 5, jby + 9, (i, xc, yc) => {
      if (xc > jbx + 4 || yc > jby + 8) { c.mul(i, 0.7); return; }
      const e = Math.min(xc - jbx + 4, jbx + 4 - xc, yc - jby + 1, jby + 8 - yc), k = e < 0.5 ? (xc < jbx || yc < jby + 3 ? 0.3 : 0.12) : 0.2 + (noise(xc * 2, yc * 2) - 0.5) * 0.04;
      c.set(i, k * 0.95, k * 1.02, k * 0.97); c.height[i] = 1.0; c.hot[i] = HOT.box;
    });
    weather(c, noise, fbm, { streaks: 0.08, grime: 0.12 });
    // ---- the night light: lamp pool, grazing relief, pipe shadow; glow drives the warm/cool tint ----
    const lightMul = new Float32Array(W * H), glow = new Uint8Array(W * H);
    const hc = yotiili.params.heightCm, lyL = ly + 3, amb = 0.37;
    const lpx = lx * ppc, lpy = lyL * ppc;
    for (let y = 0; y < H; y++) {
      const yc = (y + 0.5) / ppc, y0 = y > 0 ? y - 1 : y, y1 = y < H - 1 ? y + 1 : y;
      for (let x = 0; x < W; x++) {
        const xc = (x + 0.5) / ppc, i = y * W + x, x0 = x > 0 ? x - 1 : x, x1 = x < W - 1 ? x + 1 : x;
        const dx = lx - xc, dy = lyL - yc, r = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const down = clamp((-dy / r + 0.04) / 0.5); // the shade throws light downward, the wall above it stays dim
        let I = Math.pow(dz / r, 1.05) * (0.06 + 0.94 * down * down * (3 - 2 * down));
        // grazing relief: brick faces turned toward the lamp catch more light
        const nx = -(c.height[y * W + x1] - c.height[y * W + x0]) * hc, ny = -(c.height[y1 * W + x] - c.height[y0 * W + x]) * hc;
        const nl = Math.sqrt(nx * nx + ny * ny + 1), ndl = (nx * dx + ny * dy + dz) / (r * nl), flat = dz / r;
        I *= clamp(ndl / flat, 0.25, 2.2);
        // the downpipe stands off the wall and throws a long shadow away from the lamp
        if (pipeX !== null && yc < py0) { const xs = xc + dx * pipeZ / dz; if (Math.abs(xs - pipeX) < pipeR && Math.abs(xc - pipeX) > pipeR * 0.9) I *= 0.18; }
        const hot = Math.abs(x - lpx) < ppc * 26 && Math.abs(y - lpy) < ppc * 19 ? Math.max(0, 1 - Math.hypot(x - lpx, (y - lpy) * 1.4) / (ppc * 26)) : 0; // halo around the head
        const L = amb * (0.85 + 0.15 * ndl * nl) + I * 1.45 + hot * hot * hot * 1.2;
        lightMul[i] = L;
        glow[i] = Math.min(255, (I * 1.5 + hot * hot * 0.8) * 255);
      }
    }
    // the lens itself is a light source
    c.rect(lx - 13, shTop, lx + 13, shBot, (i) => { if (c.albedo[i * 3] > 0.97) { lightMul[i] = 2.2; glow[i] = 255; } });
    return { albedo: c.toBytes(), height: c.height, hot: c.hot, lightMul, glow, label: `Kellohallin tiiliseinä yöllä${arch ? ', muurattu ikkuna' : ''}` };
  },
};
