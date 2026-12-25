// WebGL2 compositor: the same per-pixel math as compositor.js compositeRegion, run on the graphics card.
// Engine buffers live in integer and float textures; only dirty rectangles are uploaded (texSubImage2D
// straight from the engine arrays, no copies) and redrawn (scissor), into a W x H WebGL canvas that the
// view draws in place of the 2D comp canvas. Keep the shader in step with compositeRegion: tools/glcomptest.mjs
// renders both and compares them.
// uFine picks the look, as fineLevel() in compositor.js: 0 the original, 1 finer finishes only, 2 everything.
import { fineLevel, reflParams } from './compositor.js';
import { Drying } from './drying.js';

const VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D; precision highp sampler2D;
uniform usampler2D uRgba, uOv, uLit, uFin, uMask, uMat, uGlow;
uniform sampler2D uTh, uShade, uSpec, uGrain, uWet;
uniform int uW, uH, uRc, uSh, uMasks, uGrainOn, uNightOn, uFine, uWetOn;
uniform vec2 uChr; // chrome on this wall: half width of the horizon's edge, contrast
uniform vec3 uNtWarm, uNtCool; // night walls: params.night[0..2] warm, [3..5] cool
uniform float uPpc;
out vec4 o;
const float FILM_SPEC[7] = float[7](0.35, 1.5, 2.2, 0.3, 1.7, 0.15, 0.0);
ivec2 at(int i) { return ivec2(i % uW, i / uW); }
float th(int i) { return texelFetch(uTh, at(i), 0).r; }
float mk(int i) { return float(texelFetch(uMask, at(i), 0).r); }
float jmod(float a) { return a - trunc(a); } // JS % keeps the sign
// ---- "Hieno maali": fineRegion() of compositor.js, step by step ----
ivec2 cl(ivec2 p) { return clamp(p, ivec2(0), ivec2(uW - 1, uH - 1)); }
float thc(ivec2 p) { return texelFetch(uTh, cl(p), 0).r; }
// the film summed over 7 px down / across
float colSum(ivec2 p) { return thc(p + ivec2(0, -3)) + thc(p + ivec2(0, -2)) + thc(p + ivec2(0, -1)) + thc(p) + thc(p + ivec2(0, 1)) + thc(p + ivec2(0, 2)) + thc(p + ivec2(0, 3)); }
float rowSum(ivec2 p) { return thc(p + ivec2(-3, 0)) + thc(p + ivec2(-2, 0)) + thc(p + ivec2(-1, 0)) + thc(p) + thc(p + ivec2(1, 0)) + thc(p + ivec2(2, 0)) + thc(p + ivec2(3, 0)); }
float sm01(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float chromeEnv(float t, float e, float k) {
  float sky = 1.22 - t * 0.55, ground = 0.5 + (t - 0.52) * 0.75, v;
  if (t < e) v = mix(0.5 + 0.48 * 0.75 + t * 0.75, sky, sm01((t + e) / (2.0 * e)));
  else if (t < 0.76) v = mix(sky, ground, sm01((t - 0.52 + e) / (2.0 * e)));
  else v = mix(ground, 1.22 - (t - 1.0) * 0.55, sm01((t - 1.0 + e) / (2.0 * e)));
  return 0.9 + (v - 0.9) * k;
}
float hash01(int x, int y) {
  uint h = uint(x) * 374761393u + uint(y) * 668265263u; h = (h ^ (h >> 13u)) * 1274126177u;
  return float((h ^ (h >> 16u)) >> 8u) / 16777216.0;
}
// wetness of the paint, 0..1, from the 4 px grid of the engine
float wetAt(ivec2 p) {
  ivec2 n = textureSize(uWet, 0) - 1; vec2 u = max((vec2(p) + 0.5) * 0.25 - 0.5, 0.0); ivec2 k = ivec2(u); vec2 f = u - vec2(k);
  ivec2 a = min(k, n), b = min(k + 1, n);
  return mix(mix(texelFetch(uWet, a, 0).r, texelFetch(uWet, ivec2(b.x, a.y), 0).r, f.x), mix(texelFetch(uWet, ivec2(a.x, b.y), 0).r, texelFetch(uWet, b, 0).r, f.x), f.y);
}
float dead(float v, float d) { return v > d ? v - d : v < -d ? v + d : 0.0; }
vec3 finePaint(vec3 c, ivec2 p, out float neonLit) {
  neonLit = 0.0;
  float a = 0.0, T = 0.0, rf = 0.0, cm = 0.0, gl = 0.0, nm = 0.0, gx = 0.0, gy = 0.0, x = float(p.x), y = float(p.y);
  vec3 pc = vec3(0.0);
  uvec4 P = texelFetch(uRgba, p, 0);
  int f = int(texelFetch(uFin, p, 0).r);
  if (uFine > 1) {
    float F1 = uPpc / 84.0, F3 = uPpc / (24.0 * float(uRc));
    float ca = colSum(p + ivec2(1, 0)), cb = colSum(p - ivec2(1, 0)), ra = rowSum(p + ivec2(0, 1)), rb = rowSum(p - ivec2(0, 1)), sx = (ca - cb) * F1, sy = (ra - rb) * F1;
    if (ca + cb + ra + rb < 0.01) { // bare wall: the terms below come to nothing, skip the reading
      bool far = P.a == 0u;
      for (int j = -1; j <= 1 && far; j++) for (int k = -1; k <= 1; k++) if (texelFetch(uRgba, cl(p + ivec2(k, j)), 0).a != 0u) far = false;
      if (far) return c;
    }
    ivec2 rx = ivec2(uRc, 0), ry = ivec2(0, uRc);
    gx = (colSum(p + rx) - colSum(p - rx)) * (2.0 / 7.0); gy = (rowSum(p + ry) - rowSum(p - ry)) * (2.0 / 7.0);
    float g2 = sx * sx + sy * sy;
    rf = dead((sx * 0.55 + sy * 0.8) * g2 / (g2 + (gx * gx + gy * gy) * 2.5 * F3 * F3 + 1e-6), 0.13);
    if (rf < 0.0) c *= rf < -0.6 ? 0.6 : 1.0 + rf * 0.65; // contact shadow of runs and beads
    // 1-2-1 mean of the premultiplied paint and of the finishes around the pixel
    uint sa = 0u; uvec3 sc = uvec3(0u), sz = uvec3(0u);
    for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
      ivec2 q = cl(p + ivec2(k, j)); uvec4 u = texelFetch(uRgba, q, 0);
      if (u.a == 0u) continue;
      uint w = uint((2 - abs(j)) * (2 - abs(k))); int g = int(texelFetch(uFin, q, 0).r);
      sa += w * (u.a << 2); sc += w * ((u.rgb * u.a) >> 6);
      sz += (w * (u.a >> 2)) * uvec3(g == 2 ? 1u : 0u, g == 1 || g == 4 ? 1u : 0u, g == 3 ? 1u : 0u);
    }
    if (sa == 0u) return c;
    T = texelFetch(uTh, p, 0).r;
    float t = clamp((float(sa >> 4) / 1020.0 - 0.1) / 0.4, 0.0, 1.0), a8 = float(P.a);
    t = t * t * (3.0 - 2.0 * t) * 0.88;
    if (g2 > 0.03) t *= 1.0 - 0.7 * (g2 > 0.13 ? 1.0 : (g2 - 0.03) * 10.0);
    if (f > 4) t *= f == 5 ? 0.3 : 0.0;
    float qa = (1.0 - t) * a8 / 255.0, t4 = t * 4.0 / 255.0;
    a = qa + float(sa) * t4 / 256.0;
    pc = vec3(P.rgb) * qa + vec3(sc) * t4;
    if (f < 5) { vec3 z = vec3(sz) * 16.0 / float(sa); cm = z.x; gl = z.y; nm = z.z; }
    rf = f > 4 ? 0.0 : rf * 1.1 / (1.0 + abs(rf) * 2.6);
  } else if (P.a > 0u) {
    a = float(P.a) / 255.0; pc = vec3(P.rgb) * a; T = texelFetch(uTh, p, 0).r;
    cm = f == 2 ? 1.0 : 0.0; gl = f == 1 || f == 4 ? 1.0 : 0.0; nm = f == 3 ? 1.0 : 0.0;
    int i = p.y * uW + p.x, rc = uRc, rcW = uRc * uW;
    if (f != 6 && i - rcW - rc >= 0 && i + rcW + rc < uW * uH) {
      gx = (th(i + rc) - th(i - rc)) + 0.5 * (th(i + rc - rcW) - th(i - rc - rcW) + th(i + rc + rcW) - th(i - rc + rcW));
      gy = (th(i + rcW) - th(i - rcW)) + 0.5 * (th(i + rcW - rc) - th(i - rcW - rc) + th(i + rcW + rc) - th(i - rcW + rc));
    }
  }
  if (a <= 0.002) return c;
  float wv = uWetOn == 1 ? wetAt(p) : 0.0;
  float fg = f > 4 ? 0.0 : 0.05 + 0.95 * gl + (1.0 - gl) * 0.8 * wv, hi = 0.0, q = 1.0;
  if (f != 6) {
    gx = dead(gx, 0.5); gy = dead(gy, 0.5);
    float rel = (gx * 0.5 + gy * 0.72) * 0.06; rel = rel / (1.0 + abs(rel) * 4.5);
    q = (1.03 - (T > 5.0 ? 0.1 : T * 0.02)) * (1.0 + rel * (f == 5 ? 0.5 : 1.0)) * (1.0 + rf);
    float fs = (f == 5 ? 0.15 : 0.3 + 1.25 * fg + 1.9 * cm + wv) * a;
    if (rel > 0.02) hi = (rel - 0.02) * 150.0 * fs;
    if (rf > 0.03) hi += (rf - 0.03) * 140.0 * fs;
  }
  float shd = texelFetch(uShade, p, 0).r, spec = texelFetch(uSpec, p, 0).r, cover = T > 0.8 ? (T > 2.05 ? 0.5 : (T - 0.8) * 0.4) : 0.0;
  q *= 1.0 + (shd - 1.0) * (f == 6 ? 0.22 : f == 5 ? 0.75 : 1.0 - cover) * (1.0 - 0.5 * cm);
  if (uGrainOn == 1 && f != 6) q *= 1.0 + (texelFetch(uGrain, p, 0).r - 1.0) * (f == 5 ? 0.42 - a * 0.22 : (0.55 - a * 0.25) * (1.0 - (T > 2.5 ? 0.75 : T * 0.3)) * (1.0 - 0.6 * wv));
  q *= 1.0 - 0.14 * wv;
  if (cm > 0.0) {
    int e = 2 * uW, i = p.y * uW + p.x; float j = 1.0;
    if (i > e && i + e < uW * uH) j = (shd + texelFetch(uShade, at(i - 2), 0).r + texelFetch(uShade, at(i + 2), 0).r + texelFetch(uShade, at(i - e), 0).r + texelFetch(uShade, at(i + e), 0).r) * 0.2;
    float xc = x / uPpc, d = j > 1.06 ? 1.06 - j : j < 0.94 ? 0.94 - j : 0.0;
    float t = y / uPpc / 26.0 + 0.18 * sin(xc * 0.06) + 0.03 * sin(xc * 0.17 + 1.3) + (gx * 0.3 + gy) * 0.012 + d * 0.35;
    float hs = hash01(p.x, p.y), ev = chromeEnv(floor(fract(t) * 1024.0) / 1024.0, uChr.x, uChr.y) * (0.97 + hs * 0.06);
    q *= 1.0 + cm * (ev - 1.0);
    hi += cm * a * (spec * 110.0 + (hs > 0.9965 ? 60.0 * ev : 0.0));
    float mx = max(pc.r, max(pc.g, pc.b)), mn = min(pc.r, min(pc.g, pc.b));
    if (mn > 0.25 * mx) pc = mx - (mx - pc) * (1.0 + cm * (mn / mx - 0.25) * 0.9 * min(1.0, (mx - mn) / mx * 4.0));
  }
  pc *= q;
  if (nm > 0.0) {
    float mx = max(pc.r, max(pc.g, pc.b)), mn = min(pc.r, min(pc.g, pc.b)), v = clamp((mx / 255.0 / a - 0.5) * 2.5, 0.0, 1.0) * nm;
    float k = mn > 0.2 * mx ? 1.0 + 1.6 * v * (mn / mx - 0.2) : 1.0;
    pc = (mx - (mx - pc) * k) * (1.0 + 0.1 * v);
    neonLit = v * a;
  }
  if (fg > 0.06) {
    float k = 1.0 + 0.08 * fg + 0.12 * wv, v = dot(pc, vec3(0.3, 0.59, 0.11)), u = x / float(uW);
    pc = (v + (pc - v) * k) * (1.0 - 0.03 * fg);
    float qs = (floor(x * 0.8 + y * 0.6 + (gx * 0.8 + gy * 0.6) * 1.5 + 256.0) - 256.0) / uPpc, sn = 0.5 + 0.5 * sin(qs * 0.105 + 1.1 * sin(qs * 0.043));
    hi += fg * (1.0 + 1.1 * wv) * a * ((1.12 - 0.72 * y / float(uH)) * 24.0 * (1.0 - 0.55 * u * u) * (0.4 + 0.6 * sn * sn * sn) + spec * 130.0);
  }
  if (uNightOn == 1) {
    vec3 ar = mix(uNtCool, uNtWarm, float(texelFetch(uGlow, p, 0).r) / 255.0);
    pc = (pc + hi) * mix(ar, vec3(1.0), 0.55 * neonLit); hi = 0.0;
  }
  return c * (1.0 - a) + pc + hi;
}
void main() {
  int x = int(gl_FragCoord.x), y = uH - 1 - int(gl_FragCoord.y);
  ivec2 p = ivec2(x, y);
  int i = y * uW + x, N = uW * uH;
  float fx = float(x), fy = float(y);
  vec3 c = vec3(texelFetch(uLit, p, 0).rgb);
  uvec4 P = texelFetch(uRgba, p, 0);
  float neonLit = 0.0;
  if (uFine > 0) c = finePaint(c, p, neonLit);
  else if (P.a > 0u) {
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
      neonLit *= 1.0 - k;
    }
  }
  // room light, as lightOf() in compositor.js
  float u = fx / float(uW), v = fy / float(uH);
  float lc = 1.035 - 0.07 * u * u - 0.03 * pow(abs(u - 0.5) * 2.0, 4.0);
  float lr = 1.05 - 0.09 * v - 0.07 * pow(v, 5.0) - 0.02 * pow(1.0 - v, 6.0);
  float lx = lc * lr;
  if (lx < 1.0) lx += (1.0 - lx) * 0.65 * neonLit; // neon stays bright where the room is dark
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
    for (const n of ['uW', 'uH', 'uRc', 'uSh', 'uMasks', 'uGrainOn', 'uPpc', 'uNightOn', 'uNtWarm', 'uNtCool', 'uFine', 'uWetOn', 'uChr']) this.loc[n] = gl.getUniformLocation(pr, n);
    // texture unit, internal format, format, type, components
    const I = gl.R8UI, F = gl.R32F;
    this.T = {
      uRgba: [0, gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE], uOv: [1, gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE],
      uLit: [2, gl.RGB8UI, gl.RGB_INTEGER, gl.UNSIGNED_BYTE], uFin: [3, I, gl.RED_INTEGER, gl.UNSIGNED_BYTE],
      uMask: [4, I, gl.RED_INTEGER, gl.UNSIGNED_BYTE], uMat: [5, I, gl.RED_INTEGER, gl.UNSIGNED_BYTE],
      uTh: [6, F, gl.RED, gl.FLOAT], uShade: [7, F, gl.RED, gl.FLOAT], uSpec: [8, F, gl.RED, gl.FLOAT], uGrain: [9, F, gl.RED, gl.FLOAT],
      uGlow: [10, I, gl.RED_INTEGER, gl.UNSIGNED_BYTE],
      uWet: [11, F, gl.RED, gl.FLOAT], // wetness on the engine's coarse grid (eng.drying)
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
      if (n === 'uWet') gl.texStorage2D(gl.TEXTURE_2D, 1, ifmt, eng.cw || 1, eng.ch || 1);
      else gl.texStorage2D(gl.TEXTURE_2D, 1, ifmt, big ? W : 1, big ? H : 1);
      this.tex[n] = t;
    }
    const ppc = wall.ppc;
    gl.uniform1i(this.loc.uW, W); gl.uniform1i(this.loc.uH, H);
    gl.uniform1i(this.loc.uRc, Math.max(2, Math.round(ppc * 0.6))); gl.uniform1i(this.loc.uSh, Math.max(2, Math.round(ppc * 0.5)));
    gl.uniform1i(this.loc.uGrainOn, wall.grain ? 1 : 0); gl.uniform1f(this.loc.uPpc, ppc);
    gl.uniform1i(this.loc.uNightOn, night ? 1 : 0);
    if (night) { gl.uniform3f(this.loc.uNtWarm, nt[0], nt[1], nt[2]); gl.uniform3f(this.loc.uNtCool, nt[3], nt[4], nt[5]); }
    const R = reflParams(wall); gl.uniform2f(this.loc.uChr, R.e, R.c);
    this.margin = Math.max(3, Math.round(ppc * 0.6), Math.round(ppc * 0.5)) + 1;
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
    const D = eng.drying;
    if (D && eng.cw) { // cells of the rectangle and their neighbours
      const a = Math.max(0, (x >> 2) - 1), b = Math.max(0, (y >> 2) - 1), c = Math.min(eng.cw, ((x + w) >> 2) + 2), d = Math.min(eng.ch, ((y + h) >> 2) + 2);
      this.begin(eng.cw); if (c > a && d > b) this.sub('uWet', D.v, a, b, c - a, d - b);
    }
    this.end();
  }
  draw(x, y, w, h, masks = true) {
    const gl = this.gl, H = this.key.H;
    const eng = this.key.eng, lv = fineLevel(eng.wall.ppc);
    gl.uniform1i(this.loc.uMasks, masks ? 1 : 0); gl.uniform1i(this.loc.uFine, lv); gl.uniform1i(this.loc.uWetOn, masks && lv > 1 && eng.drying && eng.drying.any ? 1 : 0);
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

// A small synthetic engine that touches every branch of the shader: all finishes, film ridges, runs with beads,
// candy over chrome, neon on light and dark, wet paint, grain, all mask materials.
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
      if (band === 2) { const q = y % 20 < 10; rgba[i * 4] = q ? 205 : 214; rgba[i * 4 + 1] = q ? 120 : 218; rgba[i * 4 + 2] = q ? 130 : 224; } // chrome, candy over chrome
      if (band === 3) { const q = y % 20 < 10; rgba[i * 4] = q ? 250 : 90; rgba[i * 4 + 1] = q ? 120 : 30; rgba[i * 4 + 2] = q ? 190 : 60; } // neon over white, over black
      if (y < 20 && rnd() < 0.6) rgba[i * 4 + 3] = 0; // sparse specks
    }
    if (y > H - 40) {
      const mx = x % 50; mask[i] = mx < 4 ? 0 : mx < 8 ? 120 : 255; mat[i] = 1 + Math.floor(x / 50) % 3;
      if (rnd() < 0.5) { ov[i * 4] = 250; ov[i * 4 + 1] = 40; ov[i * 4 + 2] = 120; ov[i * 4 + 3] = 30 + 200 * rnd(); }
    }
  }
  // runs: 3 px wide, thick, with a bead at the tip, over the paint and the bare wall
  for (let k = 0; k < 7; k++) for (let y = 2; y < H - 34; y++) {
    const cx = 9 + k * (W / 7 | 0) + Math.round(1.4 * Math.sin(y * 0.2 + k)), bead = y > H - 40 ? 2 : 1;
    for (let x = cx - bead; x <= cx + bead; x++) if (x >= 0 && x < W) { const i = y * W + x; rgba[i * 4] = 30 + k * 30; rgba[i * 4 + 1] = 120; rgba[i * 4 + 2] = 220; rgba[i * 4 + 3] = 255; fin[i] = k; th[i] = bead + 3; }
  }
  const wall = { W, H, ppc, lit, shade, spec, grain };
  // night: a lamp-pool glow gradient and a warm/cool tint (as surfaces/yotiili.js)
  if (night) { const glow = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) glow[y * W + x] = Math.max(0, 255 - Math.hypot(x - W * 0.3, y - H * 0.2) * 3.2); wall.glow = glow; wall.params = { night: [1.18, 1.02, 0.78, 0.62, 0.74, 1.05] }; }
  // wetness: paint on the left was sprayed just now, on the right it has dried
  const cw = Math.ceil(W / 4), ch = Math.ceil(H / 4), wet = new Float32Array(cw * ch), eng = { W, H, ppc, rgba, ov, fin, th, mask, mat, wall, cw, ch, wet, wetT: new Float32Array(cw * ch), now: 1, wetTau: 4, dx1: -1, tiles: new Uint8Array(Math.ceil(W / 32) * Math.ceil(H / 32)) };
  for (let c = 0; c < wet.length; c++) wet[c] = Math.max(0, 3 - (c % cw) * 5 / cw) * (0.6 + 0.4 * rnd());
  eng.drying = new Drying(eng); for (let t = 0; t < eng.tiles.length; t++) eng.drying.tile(t);
  return eng;
}

export function diffStats(a, b) {
  let sum = 0, max = 0, n = 0, big = 0;
  for (let i = 0; i < a.length; i += 4) for (let c = 0; c < 3; c++) { const d = Math.abs(a[i + c] - b[i + c]); sum += d; n++; if (d > max) max = d; if (d > 8) big++; }
  return { mean: sum / n, max, big: big / n };
}
