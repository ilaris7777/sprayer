// WebGL2 compositor: the same per-pixel math as compositor.js compositeRegion, run on the graphics card.
// Engine buffers live in integer and float textures; only dirty rectangles are uploaded (texSubImage2D
// straight from the engine arrays, no copies) and redrawn (scissor), into a W x H WebGL canvas that the
// view draws in place of the 2D comp canvas. Keep the shader in step with compositeRegion: tools/glcomptest.mjs
// renders both and compares them.

const VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D; precision highp sampler2D;
uniform usampler2D uRgba, uOv, uLit, uFin, uMask, uMat, uGlow;
uniform sampler2D uTh, uShade, uSpec, uGrain;
uniform int uW, uH, uRc, uSh, uMasks, uGrainOn, uNightOn;
uniform vec3 uNtWarm, uNtCool; // night walls: params.night[0..2] warm, [3..5] cool
uniform float uPpc;
out vec4 o;
const float FILM_SPEC[7] = float[7](0.35, 1.5, 2.2, 0.3, 1.7, 0.15, 0.0);
ivec2 at(int i) { return ivec2(i % uW, i / uW); }
float th(int i) { return texelFetch(uTh, at(i), 0).r; }
float mk(int i) { return float(texelFetch(uMask, at(i), 0).r); }
float jmod(float a) { return a - trunc(a); } // JS % keeps the sign
void main() {
  int x = int(gl_FragCoord.x), y = uH - 1 - int(gl_FragCoord.y);
  ivec2 p = ivec2(x, y);
  int i = y * uW + x, N = uW * uH;
  float fx = float(x), fy = float(y);
  vec3 c = vec3(texelFetch(uLit, p, 0).rgb);
  uvec4 P = texelFetch(uRgba, p, 0);
  if (P.a > 0u) {
    float a = float(P.a) / 255.0, sh = texelFetch(uShade, p, 0).r, t = texelFetch(uTh, p, 0).r;
    int f = int(texelFetch(uFin, p, 0).r);
    float gk = 1.0;
    if (uGrainOn == 1) { float gr = texelFetch(uGrain, p, 0).r; gk = 1.0 + (gr - 1.0) * (f == 5 ? 0.42 - a * 0.22 : (0.55 - a * 0.25) * (1.0 - 0.6 * min(1.0, t * 0.35))); }
    float s = f == 6 ? 1.0 + (sh - 1.0) * 0.22 : (f == 5 ? 1.0 + (sh - 1.0) * 0.75 : sh) * gk;
    vec3 pc = vec3(P.rgb);
    float hi = 0.0;
    if (f != 6) {
      float tn = t > 5.0 ? 1.0 : t * 0.2, body = 1.03 - 0.1 * tn, rel = 0.0;
      int rc = uRc, rcW = uRc * uW;
      if (i - rcW - rc >= 0 && i + rcW + rc < N) {
        float gx = (th(i + rc) - th(i - rc)) + 0.5 * (th(i + rc - rcW) - th(i - rc - rcW) + th(i + rc + rcW) - th(i - rc + rcW));
        float gy = (th(i + rcW) - th(i - rcW)) + 0.5 * (th(i + rcW - rc) - th(i - rcW - rc) + th(i + rcW + rc) - th(i - rcW + rc));
        gx = gx > 0.5 ? gx - 0.5 : gx < -0.5 ? gx + 0.5 : 0.0; gy = gy > 0.5 ? gy - 0.5 : gy < -0.5 ? gy + 0.5 : 0.0;
        rel = (gx * 0.5 + gy * 0.72) * 0.06;
        rel = rel / (1.0 + abs(rel) * 4.5);
      }
      pc *= body * (1.0 + rel * (f == 5 ? 0.5 : 1.0));
      if (rel > 0.02 && f >= 0 && f < 7) hi = (rel - 0.02) * 150.0 * FILM_SPEC[f] * a;
    }
    if (f == 0 || f == 5 || f == 6) pc *= s;
    else if (f == 1 || f == 4) pc = pc * s + texelFetch(uSpec, p, 0).r * 150.0;
    else if (f == 2) {
      float tt = jmod(fy / uPpc / 26.0 + 0.18 * sin(fx / uPpc * 0.06));
      float env = tt < 0.52 ? 1.22 - tt * 0.55 : 0.5 + (tt - 0.52) * 0.75;
      pc = pc * env * sqrt(s) + texelFetch(uSpec, p, 0).r * 260.0;
    } else if (f == 3) pc = pc * (0.88 + 0.22 * s) + 8.0;
    // night walls: paint takes the lamp's warm/cool tint too, as in compositeRegion
    if (uNightOn == 1) pc *= mix(uNtCool, uNtWarm, float(texelFetch(uGlow, p, 0).r) / 255.0);
    c += (pc - c) * a + hi;
  }
  if (uMasks == 1) {
    float m = mk(i);
    int shp = uSh * (uW + 1);
    if (m < 200.0 && x >= uSh && y >= uSh && mk(i - shp) > 128.0) c *= 1.0 - 0.28 * (1.0 - m / 255.0);
    if (m > 0.0) {
      int id = int(texelFetch(uMat, p, 0).r);
      vec3 mc = id == 2 ? vec3(158.0, 117.0, 72.0) : id == 3 ? vec3(205.0, 198.0, 182.0) : vec3(226.0, 208.0, 158.0);
      float tex = 0.93 + float((x * 7 + y * 13) % 11) * 0.012;
      if (id == 3) tex *= 0.97 + 0.03 * sin(fx * 0.7 + sin(fy * 0.11 + fx * 0.02) * 4.0) + float((x * 31 + y * 17) % 7) * 0.006;
      if (id == 2) tex *= 0.92 + 0.08 * sin(fy * 1.7);
      if (m > 128.0 && x > 0 && y > 0 && x < uW - 1 && y < uH - 1 && (mk(i - 1) < 64.0 || mk(i + 1) < 64.0 || mk(i - uW) < 64.0 || mk(i + uW) < 64.0)) tex *= 0.62;
      float k = m / 255.0;
      c += (mc * tex - c) * k;
      uvec4 O = texelFetch(uOv, p, 0);
      if (O.a > 0u) c += (vec3(O.rgb) - c) * (float(O.a) / 255.0);
    }
  }
  // room light, as lightOf() in compositor.js
  float u = fx / float(uW), v = fy / float(uH);
  float lc = 1.035 - 0.07 * u * u - 0.03 * pow(abs(u - 0.5) * 2.0, 4.0);
  float lr = 1.05 - 0.09 * v - 0.07 * pow(v, 5.0) - 0.02 * pow(1.0 - v, 6.0);
  float lx = lc * lr;
  c *= vec3(lx * (lx > 1.0 ? 1.0 + (lx - 1.0) * 0.25 : 1.0), lx, lx * (lx < 1.0 ? 1.0 + (1.0 - lx) * 0.2 : 1.0));
  o = vec4(clamp(c / 255.0, 0.0, 1.0), 1.0);
}`;

const u8 = (a) => (a instanceof Uint8Array ? a : new Uint8Array(a.buffer, a.byteOffset, a.length));

export class GLCompositor {
  constructor() {
    const cv = this.canvas = document.createElement('canvas');
    cv.width = 1; cv.height = 1;
    const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 ei ole saatavilla');
    this.lost = false; this.onLost = null; this.onRestored = null;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    this.renderer = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
    // a software rasteriser (no usable graphics card) is slower than the CPU compositor
    this.software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(this.renderer);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.key = null; this.onLost && this.onLost(); });
    cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.onRestored && this.onRestored(); });
    this.init();
  }
  init() {
    const gl = this.gl;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(pr));
    this.prog = pr; gl.useProgram(pr);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.loc = {};
    for (const n of ['uW', 'uH', 'uRc', 'uSh', 'uMasks', 'uGrainOn', 'uPpc', 'uNightOn', 'uNtWarm', 'uNtCool']) this.loc[n] = gl.getUniformLocation(pr, n);
    // texture unit, internal format, format, type, components
    const I = gl.R8UI, F = gl.R32F;
    this.T = {
      uRgba: [0, gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE], uOv: [1, gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE],
      uLit: [2, gl.RGB8UI, gl.RGB_INTEGER, gl.UNSIGNED_BYTE], uFin: [3, I, gl.RED_INTEGER, gl.UNSIGNED_BYTE],
      uMask: [4, I, gl.RED_INTEGER, gl.UNSIGNED_BYTE], uMat: [5, I, gl.RED_INTEGER, gl.UNSIGNED_BYTE],
      uTh: [6, F, gl.RED, gl.FLOAT], uShade: [7, F, gl.RED, gl.FLOAT], uSpec: [8, F, gl.RED, gl.FLOAT], uGrain: [9, F, gl.RED, gl.FLOAT],
      uGlow: [10, I, gl.RED_INTEGER, gl.UNSIGNED_BYTE],
    };
    for (const n in this.T) gl.uniform1i(gl.getUniformLocation(pr, n), this.T[n][0]);
    this.tex = {}; this.key = null;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  }
  get maxSize() { return this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE); }

  // (re)allocate textures for this engine and upload everything
  setup(eng) {
    const gl = this.gl, { W, H } = eng, wall = eng.wall;
    const nt = wall.params && wall.params.night, night = !!(wall.glow && nt);
    if (W > this.maxSize || H > this.maxSize) throw new Error('seinä on liian iso tekstuuriksi');
    this.canvas.width = W; this.canvas.height = H;
    gl.viewport(0, 0, W, H);
    for (const n in this.tex) gl.deleteTexture(this.tex[n]);
    this.tex = {};
    for (const n in this.T) {
      const [unit, ifmt] = this.T[n], t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const big = n === 'uGrain' ? !!wall.grain : n === 'uGlow' ? !!night : true;
      gl.texStorage2D(gl.TEXTURE_2D, 1, ifmt, big ? W : 1, big ? H : 1);
      this.tex[n] = t;
    }
    const ppc = wall.ppc;
    gl.uniform1i(this.loc.uW, W); gl.uniform1i(this.loc.uH, H);
    gl.uniform1i(this.loc.uRc, Math.max(2, Math.round(ppc * 0.6))); gl.uniform1i(this.loc.uSh, Math.max(2, Math.round(ppc * 0.5)));
    gl.uniform1i(this.loc.uGrainOn, wall.grain ? 1 : 0); gl.uniform1f(this.loc.uPpc, ppc);
    gl.uniform1i(this.loc.uNightOn, night ? 1 : 0);
    if (night) { gl.uniform3f(this.loc.uNtWarm, nt[0], nt[1], nt[2]); gl.uniform3f(this.loc.uNtCool, nt[3], nt[4], nt[5]); }
    this.margin = Math.max(2, Math.round(ppc * 0.6), Math.round(ppc * 0.5)) + 1;
    this.key = { eng, wall, W, H, rgba: eng.rgba, th: eng.th, mask: eng.mask };
    this.uploadWall(eng);
    this.upload(eng, 0, 0, W, H);
  }
  matches(eng) { const k = this.key; return !!k && k.eng === eng && k.wall === eng.wall && k.W === eng.W && k.H === eng.H && k.rgba === eng.rgba && k.th === eng.th && k.mask === eng.mask; }

  sub(name, src, x, y, w, h) {
    const gl = this.gl, [unit, , fmt, type] = this.T[name];
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.tex[name]);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, fmt, type, src);
  }
  begin(W) { const gl = this.gl; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); }
  end() { const gl = this.gl; gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); }
  // the wall itself: only when it changes
  uploadWall(eng) {
    const w = eng.wall, W = eng.W, H = eng.H;
    this.begin(W);
    this.sub('uLit', u8(w.lit), 0, 0, W, H); this.sub('uShade', w.shade, 0, 0, W, H); this.sub('uSpec', w.spec, 0, 0, W, H);
    if (w.grain) this.sub('uGrain', w.grain, 0, 0, W, H);
    if (w.glow && w.params && w.params.night) this.sub('uGlow', u8(w.glow), 0, 0, W, H);
    this.end();
  }
  // the paint buffers of one rectangle
  upload(eng, x, y, w, h) {
    this.begin(eng.W);
    this.sub('uRgba', u8(eng.rgba), x, y, w, h); this.sub('uOv', u8(eng.ov), x, y, w, h);
    this.sub('uFin', eng.fin, x, y, w, h); this.sub('uMask', eng.mask, x, y, w, h); this.sub('uMat', eng.mat, x, y, w, h);
    this.sub('uTh', eng.th, x, y, w, h);
    this.end();
  }
  draw(x, y, w, h, masks = true) {
    const gl = this.gl, H = this.key.H;
    gl.uniform1i(this.loc.uMasks, masks ? 1 : 0);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x, H - y - h, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }
  // rects: null = whole wall. Each rect is uploaded with a margin (the relief and the mask shadow read neighbours).
  composite(eng, rects, masks = true) {
    if (this.lost) throw new Error('konteksti menetetty');
    const gl = this.gl;
    gl.useProgram(this.prog); gl.bindVertexArray(this.vao);
    if (!this.matches(eng)) { this.setup(eng); rects = null; }
    const { W, H } = eng;
    if (!rects) { this.upload(eng, 0, 0, W, H); this.draw(0, 0, W, H, masks); return; }
    const m = this.margin;
    for (const r of rects) {
      const x0 = Math.max(0, r.x - m), y0 = Math.max(0, r.y - m), x1 = Math.min(W, r.x + r.w + m), y1 = Math.min(H, r.y + r.h + m);
      if (x1 > x0 && y1 > y0) this.upload(eng, x0, y0, x1 - x0, y1 - y0);
    }
    for (const r of rects) {
      const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), x1 = Math.min(W, r.x + r.w), y1 = Math.min(H, r.y + r.h);
      if (x1 > x0 && y1 > y0) this.draw(x0, y0, x1 - x0, y1 - y0, masks);
    }
  }
  // the wall wall buffers changed in place (a feature repainted the wall): upload them again
  invalidateWall() { this.key = null; }
  // RGBA rows top-down, like ImageData, for tests and the self-test
  read(x = 0, y = 0, w = this.canvas.width, h = this.canvas.height) {
    const gl = this.gl, H = this.canvas.height, buf = new Uint8Array(w * h * 4), out = new Uint8Array(w * h * 4);
    gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    for (let r = 0; r < h; r++) out.set(buf.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4);
    return out;
  }
  finish() { const p = new Uint8Array(4); this.gl.readPixels(0, 0, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, p); }
  destroy() { const ext = this.gl.getExtension('WEBGL_lose_context'); this.onLost = null; ext && ext.loseContext(); }
}

// A small synthetic engine that touches every branch of the shader: all finishes, film ridges, grain, all mask materials.
export function testEngine(W = 160, H = 96, ppc = 6, night = false) {
  const N = W * H, rnd = ((s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296))(12345);
  const lit = new Uint8ClampedArray(N * 3), shade = new Float32Array(N), spec = new Float32Array(N), grain = new Float32Array(N);
  const rgba = new Uint8ClampedArray(N * 4), ov = new Uint8ClampedArray(N * 4), fin = new Uint8Array(N), th = new Float32Array(N), mask = new Uint8Array(N), mat = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    lit[i * 3] = 150 + 60 * Math.sin(x * 0.3); lit[i * 3 + 1] = 140 + 40 * Math.cos(y * 0.2); lit[i * 3 + 2] = 120 + 50 * rnd();
    shade[i] = 0.8 + 0.4 * rnd(); spec[i] = rnd() < 0.2 ? rnd() * 0.6 : 0; grain[i] = 0.85 + 0.3 * rnd();
    const band = Math.floor(x / (W / 7));
    if (y > 8 && y < H - 30) {
      rgba[i * 4] = 40 + band * 30; rgba[i * 4 + 1] = 200 - band * 25; rgba[i * 4 + 2] = 90 + (y * 3) % 160;
      rgba[i * 4 + 3] = Math.min(255, 30 + y * 6); fin[i] = band;
      th[i] = (x % 23 < 11 ? 0.5 : 4) + (y % 17 < 5 ? 3 : 0) + rnd() * 0.3;
    }
    if (y > H - 40) {
      const mx = x % 50; mask[i] = mx < 4 ? 0 : mx < 8 ? 120 : 255; mat[i] = 1 + Math.floor(x / 50) % 3;
      if (rnd() < 0.5) { ov[i * 4] = 250; ov[i * 4 + 1] = 40; ov[i * 4 + 2] = 120; ov[i * 4 + 3] = 30 + 200 * rnd(); }
    }
  }
  const wall = { W, H, ppc, lit, shade, spec, grain };
  // night: a lamp-pool glow gradient and a warm/cool tint (as surfaces/yotiili.js)
  if (night) { const glow = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) glow[y * W + x] = Math.max(0, 255 - Math.hypot(x - W * 0.3, y - H * 0.2) * 3.2); wall.glow = glow; wall.params = { night: [1.18, 1.02, 0.78, 0.62, 0.74, 1.05] }; }
  return { W, H, ppc, rgba, ov, fin, th, mask, mat, wall };
}

export function diffStats(a, b) {
  let sum = 0, max = 0, n = 0, big = 0;
  for (let i = 0; i < a.length; i += 4) for (let c = 0; c < 3; c++) { const d = Math.abs(a[i + c] - b[i + c]); sum += d; n++; if (d > max) max = d; if (d > 8) big++; }
  return { mean: sum / n, max, big: big / n };
}
