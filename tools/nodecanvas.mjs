// A tiny OffscreenCanvas for plain Node: just what js/lessons/shapes.js draws with (filled and stroked
// paths, move/scale, destination-out, copies), kept as an on/off mask with one sample per pixel.
// With it the writers' plans can be built, painted and judged without a browser (aical.mjs, tests/rivals.test.mjs).
class Ctx {
  constructor(canvas) { Object.assign(this, { canvas, m: [1, 0, 0, 1, 0, 0], stack: [], subs: [], lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, globalCompositeOperation: 'source-over' }); }
  setTransform(a, b, c, d, e, f) { this.m = typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; }
  getTransform() { const [a, b, c, d, e, f] = this.m; return { a, b, c, d, e, f }; }
  translate(x, y) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
  scale(x, y) { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; }
  save() { this.stack.push([[...this.m], this.lineWidth, this.lineCap, this.lineJoin, this.miterLimit, this.globalCompositeOperation]); }
  restore() { const s = this.stack.pop(); if (s) [this.m, this.lineWidth, this.lineCap, this.lineJoin, this.miterLimit, this.globalCompositeOperation] = s; }
  p(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  beginPath() { this.subs = []; }
  moveTo(x, y) { this.subs.push([this.p(x, y)]); }
  lineTo(x, y) { if (this.subs.length) this.subs[this.subs.length - 1].push(this.p(x, y)); else this.moveTo(x, y); }
  closePath() { const s = this.subs[this.subs.length - 1]; if (s) s.closed = true; }
  arc(cx, cy, r, a0, a1) { const n = 96; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; if (i) this.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else this.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }
  get ink() { return this.globalCompositeOperation === 'destination-out' ? 0 : 1; }
  // non-zero winding at pixel centres
  poly(list) {
    const { width: w, height: h, a } = this.canvas, v = this.ink; let y0 = 1e9, y1 = -1e9;
    for (const s of list) for (const q of s) { if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    for (let y = Math.max(0, Math.floor(y0 - 0.5)); y <= Math.min(h - 1, Math.ceil(y1)); y++) {
      const c = y + 0.5, xs = [];
      for (const s of list) for (let i = 0, j = s.length - 1; i < s.length; j = i++) { const A = s[j], B = s[i]; if ((A[1] <= c) !== (B[1] <= c)) xs.push([A[0] + (c - A[1]) / (B[1] - A[1]) * (B[0] - A[0]), B[1] > A[1] ? 1 : -1]); }
      xs.sort((p, q) => p[0] - q[0]);
      for (let k = 0, wind = 0; k + 1 < xs.length; k++) { wind += xs[k][1]; if (!wind) continue; const b = Math.max(0, Math.ceil(xs[k][0] - 0.5)), e = Math.min(w, Math.ceil(xs[k + 1][0] - 0.5)); if (e > b) a.fill(v, y * w + b, y * w + e); }
    }
  }
  disc([cx, cy], r) { const s = []; for (let i = 0; i < 40; i++) s.push([cx + Math.cos(i / 40 * 6.28319) * r, cy + Math.sin(i / 40 * 6.28319) * r]); this.poly([s]); }
  fill() { this.poly(this.subs); }
  stroke() {
    const r = this.lineWidth * Math.abs(this.m[0]) / 2; if (r <= 0) return;
    for (const raw of this.subs) {
      const q = raw.filter((v, i) => !i || Math.hypot(v[0] - raw[i - 1][0], v[1] - raw[i - 1][1]) > 1e-6), closed = !!raw.closed;
      if (closed && q.length > 1 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 1e-6) q.pop();
      const n = q.length, segs = closed ? n : n - 1;
      if (n < 2) { if (n && this.lineCap === 'round') this.disc(q[0], r); continue; }
      const dir = (i) => { const A = q[i % n], B = q[(i + 1) % n], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; };
      for (let i = 0; i < segs; i++) {
        const [ux, uy] = dir(i), sq = !closed && this.lineCap === 'square', a0 = sq && i === 0 ? r : 0, b0 = sq && i === segs - 1 ? r : 0, A = q[i], B = q[(i + 1) % n];
        const ax = A[0] - ux * a0, ay = A[1] - uy * a0, bx = B[0] + ux * b0, by = B[1] + uy * b0;
        this.poly([[[ax - uy * r, ay + ux * r], [bx - uy * r, by + ux * r], [bx + uy * r, by - ux * r], [ax + uy * r, ay - ux * r]]]);
      }
      for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) {
        if (this.lineJoin === 'round') { this.disc(q[i], r); continue; }
        const u = dir((i - 1 + n) % n), v = dir(i), cr = u[0] * v[1] - u[1] * v[0], k = cr > 0 ? 1 : -1; if (Math.abs(cr) < 1e-6) continue;
        const b = q[i], p1 = [b[0] + u[1] * r * k, b[1] - u[0] * r * k], p2 = [b[0] + v[1] * r * k, b[1] - v[0] * r * k], sin = Math.sqrt(Math.max(0, (1 + u[0] * v[0] + u[1] * v[1]) / 2)), pts = [b, p1];
        if (sin > 0 && 1 / sin <= this.miterLimit) { const mx = p1[0] + p2[0] - 2 * b[0], my = p1[1] + p2[1] - 2 * b[1], ml = Math.hypot(mx, my) || 1; pts.push([b[0] + mx / ml * r / sin, b[1] + my / ml * r / sin]); }
        this.poly([[...pts, p2]]);
      }
      if (!closed && this.lineCap === 'round') { this.disc(q[0], r); this.disc(q[n - 1], r); }
    }
  }
  // whole-canvas copies, and small grid images (stencil cells) scaled without smoothing
  drawImage(img, x, y, w, h) {
    const { a, width: W, height: H } = this.canvas, v = this.ink, b = img.a;
    if (w == null) { for (let i = 0; i < a.length; i++) if (b[i]) a[i] = v; return; }
    const [x0, y0] = this.p(x, y), [x1, y1] = this.p(x + w, y + h), kx = img.width / (x1 - x0), ky = img.height / (y1 - y0);
    for (let j = Math.max(0, Math.floor(y0)); j < Math.min(H, y1); j++) for (let i = Math.max(0, Math.floor(x0)); i < Math.min(W, x1); i++) {
      const sx = Math.floor((i + 0.5 - x0) * kx), sy = Math.floor((j + 0.5 - y0) * ky);
      if (sx >= 0 && sy >= 0 && sx < img.width && sy < img.height && b[sy * img.width + sx]) a[j * W + i] = v;
    }
  }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(img) { const a = this.canvas.a; for (let i = 0; i < a.length; i++) a[i] = img.data[i * 4 + 3] > 127 ? 1 : 0; } // same size, at 0, 0
  getImageData(x, y, w, h) { const data = new Uint8ClampedArray(w * h * 4), a = this.canvas.a; for (let i = 0; i < w * h; i++) if (a[i]) data[i * 4 + 3] = 255; return { width: w, height: h, data }; }
}
class NodeCanvas {
  constructor(w, h) { this.width = Math.round(w); this.height = Math.round(h); this.a = new Uint8Array(this.width * this.height); }
  getContext() { return (this.ctx ||= new Ctx(this)); }
}
globalThis.OffscreenCanvas ??= NodeCanvas;
