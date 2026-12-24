import { mulberry32 } from '../shared/random.js';
import { CITY, DISTRICTS } from './world.js';

// Hand-drawn city map on paper, in canvas 2D. The paper, sea, river, rail and
// roads are baked once per size into an offscreen canvas; districts depend on
// career state and are baked on change; only the mission pins animate.
const INK = '#2b2520', PAPER = '#e9dcc0';

export function createMap(canvas) {
  const ctx = canvas.getContext('2d');
  let base = null, layer = null, W = 0, H = 0, dpr = 1, fit = { s: 1, ox: 0, oy: 0 };
  let state = { visible: () => true, chapterOf: () => 1, sel: null, hover: null, pins: [] };
  const toPx = (x, y) => [fit.ox + x * fit.s, fit.oy + y * fit.s];

  function resize() {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(r.width)), h = Math.max(240, Math.round(r.height));
    if (w === W && h === H && base) return false;
    W = w; H = h; canvas.width = W * dpr; canvas.height = H * dpr;
    const s = Math.min((W - 40) / CITY.w, (H - 40) / CITY.h);
    fit = { s, ox: (W - CITY.w * s) / 2, oy: (H - CITY.h * s) / 2 };
    base = bakeBase(); layer = null; return true;
  }
  const off = () => { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); return [c, g]; };

  // wobbly hand-drawn polyline
  function hand(g, pts, R, j = 1.6, close = false) {
    g.beginPath();
    pts.forEach(([x, y], i) => { const [px, py] = toPx(x, y); const a = px + (R() - 0.5) * j, b = py + (R() - 0.5) * j; if (i === 0) g.moveTo(a, b); else g.lineTo(a, b); });
    if (close) g.closePath();
  }
  function smooth(pts, n = 6) { // catmull-rom resample
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  const COAST = [[1000, 250], [940, 290], [905, 370], [945, 430], [900, 520], [810, 585], [700, 600], [620, 640]];
  const RIVER = [[505, 0], [540, 110], [560, 205], [480, 300], [500, 380], [600, 460], [650, 560], [700, 600]];
  const RAIL = [[0, 75], [190, 70], [330, 95], [470, 95], [620, 70], [760, 85], [1000, 60]];

  function bakeBase() {
    const [c, g] = off(), R = mulberry32(6500);
    // paper
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#5a40205a'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    for (let k = 0; k < (W * H) / 260; k++) { g.fillStyle = R() < 0.5 ? `rgba(90,64,30,${R() * 0.12})` : `rgba(255,255,240,${R() * 0.25})`; g.fillRect(R() * W, R() * H, 1 + R(), 1 + R()); }
    g.lineWidth = 0.6; for (let k = 0; k < 220; k++) { const x = R() * W, y = R() * H, a = R() * Math.PI; g.strokeStyle = `rgba(120,95,60,${0.06 + R() * 0.08})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 6 + R() * 4, y + Math.sin(a) * 6, x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); }
    // folds
    for (const fx of [W / 3, (2 * W) / 3]) { const gr = g.createLinearGradient(fx - 10, 0, fx + 10, 0); gr.addColorStop(0, '#0000'); gr.addColorStop(0.48, '#00000018'); gr.addColorStop(0.52, '#ffffff30'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(fx - 10, 0, 20, H); }
    { const fy = H / 2, gr = g.createLinearGradient(0, fy - 10, 0, fy + 10); gr.addColorStop(0, '#0000'); gr.addColorStop(0.48, '#00000014'); gr.addColorStop(0.52, '#ffffff28'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, fy - 10, W, 20); }
    // coffee ring
    g.save(); g.strokeStyle = 'rgba(110,70,30,.13)'; g.lineWidth = 5; const [cx, cy] = toPx(120, 560); g.beginPath(); g.arc(cx, cy, 44 * fit.s * 1.4, 0.3, Math.PI * 1.7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(cx + 2, cy + 1, 40 * fit.s * 1.4, 0.1, Math.PI * 1.9); g.stroke(); g.restore();
    // sea
    const coast = smooth(COAST, 8);
    g.save(); hand(g, [...coast, [1000, 640], [1000, 250]], R, 0.8, true); g.fillStyle = 'rgba(105,150,175,.32)'; g.fill(); g.clip();
    g.strokeStyle = 'rgba(40,80,110,.35)'; g.lineWidth = 1;
    for (let y = 230; y < 650; y += 11) for (let x = 560 + ((y / 11) % 2) * 18; x < 1000; x += 36) { const [px, py] = toPx(x, y); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 5 * fit.s, py - 3 * fit.s, px + 10 * fit.s, py); g.quadraticCurveTo(px + 15 * fit.s, py + 3 * fit.s, px + 20 * fit.s, py); g.stroke(); }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 2.2; hand(g, coast, R, 1.2); g.stroke(); g.lineWidth = 0.8; g.globalAlpha = 0.5;
    hand(g, coast.map(([x, y]) => [x + 7, y + 7]), R, 1.2); g.stroke(); g.globalAlpha = 1;
    // piers
    g.lineWidth = 3; for (const [x, y, l] of [[860, 560, 40], [800, 590, 30], [930, 470, 30]]) { hand(g, [[x, y], [x + l * 0.6, y + l]], R, 0.6); g.stroke(); }
    // river
    const riv = smooth(RIVER, 8);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(105,150,175,.55)'; g.lineWidth = 12 * fit.s * 1.4; hand(g, riv, R, 0.4); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 1.2; hand(g, riv.map(([x, y]) => [x - 5, y]), R, 0.9); g.stroke(); hand(g, riv.map(([x, y]) => [x + 5, y]), R, 0.9); g.stroke();
    // roads between districts and a few arterials
    g.strokeStyle = 'rgba(70,55,40,.55)'; g.lineWidth = 1.6; g.setLineDash([]);
    const ds = DISTRICTS;
    for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
      const a = ds[i], b = ds[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 380) continue;
      const mx = (a.x + b.x) / 2 + (R() - 0.5) * 60, my = (a.y + b.y) / 2 + (R() - 0.5) * 60;
      hand(g, smooth([[a.x, a.y], [mx, my], [b.x, b.y]], 10), R, 0.8); g.stroke();
    }
    g.strokeStyle = 'rgba(70,55,40,.3)'; g.lineWidth = 1;
    for (let k = 0; k < 26; k++) { const x = R() * 900 + 50, y = R() * 560 + 40, a = R() * Math.PI, l = 40 + R() * 90; hand(g, [[x, y], [x + Math.cos(a) * l * 0.5 + (R() - 0.5) * 10, y + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l, y + Math.sin(a) * l]], R, 0.8); g.stroke(); }
    // rail with ties
    const rail = smooth(RAIL, 8);
    g.strokeStyle = INK; g.lineWidth = 1.4; hand(g, rail, R, 0.5); g.stroke();
    g.lineWidth = 1; for (let i = 0; i < rail.length - 1; i++) { const [x0, y0] = toPx(...rail[i]), [x1, y1] = toPx(...rail[i + 1]); const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 7)); for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; g.beginPath(); g.moveTo(x - Math.cos(a) * 3.5, y - Math.sin(a) * 3.5); g.lineTo(x + Math.cos(a) * 3.5, y + Math.sin(a) * 3.5); g.stroke(); } }
    // compass
    { const [x, y] = toPx(965, 605), r = 26 * Math.max(0.7, fit.s); g.save(); g.translate(x, y); g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1.2;
      g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.82, 0, 7); g.stroke();
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -r * 1.15); g.lineTo(r * 0.16, 0); g.lineTo(-r * 0.16, 0); g.closePath(); if (k === 3) g.fill(); else g.stroke(); }
      g.font = `700 ${Math.round(r * 0.5)}px "Barlow Condensed", sans-serif`; g.textAlign = 'center'; g.fillText('P', 0, -r * 1.25); g.restore(); }
    // scale bar
    { const [x, y] = toPx(40, 620); g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1; for (let k = 0; k < 4; k++) { if (k % 2 === 0) g.fillRect(x + k * 22 * fit.s, y, 22 * fit.s, 4); else g.strokeRect(x + k * 22 * fit.s, y, 22 * fit.s, 4); }
      g.font = '600 11px "Barlow Condensed", sans-serif'; g.fillText('0', x - 2, y - 3); g.fillText('1 km', x + 80 * fit.s, y - 3); }
    // title cartouche
    { const [x, y] = toPx(30, 520); g.save(); g.translate(x, y); g.rotate(-0.03); g.font = `${Math.round(34 * Math.max(0.6, fit.s))}px Bungee, Impact, sans-serif`; g.fillStyle = '#ff2d9540'; g.fillText(CITY.name.toUpperCase(), 3, 3); g.fillStyle = INK; g.fillText(CITY.name.toUpperCase(), 0, 0);
      g.font = '600 13px "Barlow Condensed", sans-serif'; g.fillStyle = '#4a3d30'; g.fillText('Laillisten seinien kartta · Pajakoulu painattanut', 2, 18); g.restore(); }
    return c;
  }

  function blob(d, R) { const pts = []; const n = 16; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, rr = d.r * (0.78 + R() * 0.3); pts.push([d.x + Math.cos(a) * rr, d.y + Math.sin(a) * rr * 0.78]); } return pts; }
  function bakeLayer() {
    const [c, g] = off();
    for (const d of DISTRICTS) {
      const R = mulberry32(d.id.length * 977 + d.x * 13 + d.y), pts = smooth([...blob(d, R), blob(d, mulberry32(d.id.length * 977 + d.x * 13 + d.y))[0]], 4);
      const open = state.visible(d);
      g.save(); hand(g, pts, R, 1, true);
      if (open) { g.fillStyle = d.color + '3a'; g.fill(); g.clip(); g.strokeStyle = d.color + '90'; g.lineWidth = 1.4; for (let k = -40; k < 40; k++) { const [x, y] = toPx(d.x + k * 6, d.y - d.r); g.beginPath(); g.moveTo(x, y); g.lineTo(x + d.r * 2 * fit.s * 0.6, y + d.r * 2 * fit.s); g.stroke(); } }
      else { g.fillStyle = 'rgba(60,50,40,.10)'; g.fill(); g.clip(); g.strokeStyle = 'rgba(60,50,40,.22)'; g.lineWidth = 0.8; for (let k = -40; k < 40; k++) { const [x, y] = toPx(d.x + k * 5, d.y - d.r); g.beginPath(); g.moveTo(x, y); g.lineTo(x + d.r * 2 * fit.s * 0.6, y + d.r * 2 * fit.s); g.stroke(); g.beginPath(); g.moveTo(x + d.r * fit.s * 1.2, y); g.lineTo(x - d.r * 0.8 * fit.s, y + d.r * 2 * fit.s); g.stroke(); } }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = open ? 2 : 1.2; g.globalAlpha = open ? 1 : 0.55; hand(g, pts, R, 1.4, true); g.stroke(); g.globalAlpha = 1;
      // label with marker underline
      const [lx, ly] = toPx(d.x, d.y - d.r * 0.42); const fs = Math.round(Math.max(13, 21 * fit.s));
      g.save(); g.translate(lx, ly); g.rotate(((R() - 0.5) * 0.12));
      g.font = `${fs}px Bungee, Impact, sans-serif`; g.textAlign = 'center';
      const tw = g.measureText(d.name.toUpperCase()).width;
      if (open) { g.strokeStyle = d.color + 'c0'; g.lineWidth = fs * 0.55; g.lineCap = 'round'; g.beginPath(); g.moveTo(-tw / 2, fs * 0.08); g.lineTo(tw / 2, -fs * 0.02); g.stroke(); }
      g.fillStyle = open ? INK : 'rgba(60,50,40,.55)'; g.fillText(d.name.toUpperCase(), 0, fs * 0.3);
      if (!open) { g.font = '600 12px "Barlow Condensed", sans-serif'; g.fillText(`Luku ${state.chapterOf(d)}`, 0, fs * 0.3 + 15); }
      g.restore();
      // spots
      if (open) for (const s of d.spots) { const [x, y] = toPx(d.x + s.dx, d.y + s.dy); g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, 4, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - 2.5, y - 2.5); g.lineTo(x + 2.5, y + 2.5); g.moveTo(x + 2.5, y - 2.5); g.lineTo(x - 2.5, y + 2.5); g.stroke(); }
    }
    return c;
  }

  function draw(now = performance.now()) {
    if (!base) resize();
    if (!layer) layer = bakeLayer();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(base, 0, 0); ctx.drawImage(layer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // selected district ring
    for (const d of DISTRICTS) {
      if (d.id !== state.sel && d.id !== state.hover) continue;
      const [x, y] = toPx(d.x, d.y); ctx.save(); ctx.strokeStyle = d.id === state.sel ? '#ff2d95' : '#2b252080'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -now / 60;
      ctx.beginPath(); ctx.ellipse(x, y, d.r * fit.s * 1.12, d.r * fit.s * 0.9, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (state.extra) { try { state.extra(ctx, now, toPx); } catch (e) { console.error(e); } } // route lines and extra pins (career systems)
    // pins: { x, y, kind: 'open'|'done'|'story'|'finale', n }
    for (const p of state.pins) {
      const [x, y] = toPx(p.x, p.y);
      if (p.kind === 'done') { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.2); ctx.strokeStyle = '#2b6b3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-1, 4); ctx.lineTo(6, -5); ctx.stroke(); ctx.restore(); continue; }
      const col = p.kind === 'finale' ? '#f5c518' : '#ff2d95', ph = ((now / 1400) + p.x * 0.01) % 1;
      ctx.strokeStyle = col; ctx.globalAlpha = 1 - ph; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6 + ph * 16, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(x + 2, y + 2, 5, 2.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - 9, y - 10, x - 8, y - 24, x, y - 24); ctx.bezierCurveTo(x + 8, y - 24, x + 9, y - 10, x, y); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 11px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.n > 1 ? String(p.n) : p.icon || '!', x, y - 13);
    }
  }
  function hit(mx, my) {
    for (const d of DISTRICTS) { const [x, y] = toPx(d.x, d.y); if (Math.hypot((mx - x) / (d.r * fit.s), (my - y) / (d.r * fit.s * 0.8)) < 0.95) return d; }
    return null;
  }
  return { resize, draw, hit, set(s) { state = { ...state, ...s }; if (s.visible || s.chapterOf || s.relayer) layer = null; }, relayer() { layer = null; }, toPx };
}
