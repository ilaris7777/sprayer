// Katselupiste: preview of the wall as seen from a low or side viewpoint in front of it.
// Anamorphic pieces are painted stretched so they look right only from one spot.
// The preview reads the view's composited wall canvas (view.comp) and warps it with
// drawImage strips. The camera turns about one axis only (yaw for side views, pitch for
// low views), so every source column (or row) maps to a straight screen line and the
// strip warp is exact. The main view's drawing is not touched.
//
// A lesson can set B.viewpoint = { label, mode: 'yaw'|'pitch', eye: [x, y, z], target: [x, y] }
// in wall cm (x right, y down, z out of the wall toward the viewer).

export const VIEWPOINTS = [
  { id: 'vasen', label: 'Vasemmalta', mode: 'yaw', eye: [-40, 100, 110] },
  { id: 'oikea', label: 'Oikealta', mode: 'yaw', eye: [440, 100, 110] },
  { id: 'ala', label: 'Alhaalta', mode: 'pitch', eye: [200, 230, 70] },
  { id: 'suora', label: 'Suoraan', mode: 'yaw', eye: [200, 100, 420] },
];

// camera from an eye point looking at a wall point. project(xcm, ycm) -> [u, v, depth] with focal 1;
// back(t) -> the wall x (yaw) or wall y (pitch) seen at screen u (yaw) or v (pitch), or NaN if the ray misses the wall
export function camera(vp, target) {
  const [ex, ey, ez] = vp.eye, [tx, ty] = target;
  if (vp.mode === 'pitch') {
    let fy = ty - ey, fz = -ez; const l = Math.hypot(fy, fz); fy /= l; fz /= l;
    // forward (0, fy, fz), right (1, 0, 0), down (0, -fz, fy)
    const project = (x, y) => { const dx = x - ex, dy = y - ey, dz = -ez, d = dy * fy + dz * fz; return [dx / d, (dy * -fz + dz * fy) / d, d]; };
    const back = (v) => { const dy = fy - v * fz, dz = fz + v * fy; return dz < -1e-4 ? ey + (-ez / dz) * dy : NaN; };
    return { project, back };
  }
  let fx = tx - ex, fz = -ez; const l = Math.hypot(fx, fz); fx /= l; fz /= l;
  // forward (fx, 0, fz), right (-fz, 0, fx), down (0, 1, 0)
  const project = (x, y) => { const dx = x - ex, dy = y - ey, dz = -ez, d = dx * fx + dz * fz; return [(dx * -fz + dz * fx) / d, dy / d, d]; };
  const back = (u) => { const dx = fx - u * fz, dz = fz + u * fx; return dz < -1e-4 ? ex + (-ez / dz) * dx : NaN; };
  return { project, back };
}

export function createViewpoint(app) {
  let root = null, cv = null, sel = 'auto', timer = 0, info = null;
  const btn = document.createElement('button');
  btn.className = 'btn ghost'; btn.id = 'viewpointBtn'; btn.textContent = 'Katselupiste';
  btn.title = 'Katso seinää vinosti sivulta tai alhaalta: anamorfinen kuva toimii vain yhdestä kohdasta';
  const anchor = document.getElementById('juryBtn');
  if (anchor) anchor.before(btn); else document.getElementById('top')?.append(btn);
  btn.addEventListener('click', () => (root && !root.hidden ? close() : open()));

  function lessonVp() { const B = app.lesson && app.lesson.p && app.lesson.p.B; return B && B.viewpoint ? { id: 'auto', ...B.viewpoint, label: B.viewpoint.label || 'Tehtävän piste', region: B.region } : null; }
  function current() {
    const lv = lessonVp();
    if (sel === 'auto') return lv || VIEWPOINTS[0];
    return VIEWPOINTS.find((v) => v.id === sel) || VIEWPOINTS[0];
  }
  function build() {
    root = document.createElement('div'); root.id = 'viewpoint';
    root.style.cssText = 'position:fixed;right:316px;top:64px;z-index:40;background:#1b1b1fee;border:1px solid #34343b;border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:6px;box-shadow:0 10px 30px #0008;user-select:none';
    const head = document.createElement('div'); head.style.cssText = 'display:flex;align-items:center;gap:6px';
    const t = document.createElement('b'); t.textContent = 'Katselupiste'; t.style.cssText = 'font:600 16px var(--f-ui);margin-right:auto';
    const x = document.createElement('button'); x.className = 'btn ghost'; x.textContent = 'Sulje'; x.addEventListener('click', close);
    head.append(t, x);
    const row = document.createElement('div'); row.className = 'vpRow'; row.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap';
    cv = document.createElement('canvas'); cv.width = 520; cv.height = 300; cv.style.cssText = 'width:520px;height:300px;border-radius:4px;background:#000';
    info = document.createElement('div'); info.className = 'muted small'; info.style.maxWidth = '520px';
    root.append(head, row, cv, info);
    document.body.append(root);
  }
  function buttons() {
    const row = root.querySelector('.vpRow'); row.replaceChildren();
    const lv = lessonVp();
    const list = [...(lv ? [lv] : []), ...VIEWPOINTS];
    const activeId = sel === 'auto' ? (lv ? 'auto' : VIEWPOINTS[0].id) : sel;
    for (const v of list) {
      const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = v.label;
      b.style.minHeight = '28px';
      if (v.id === activeId) b.style.borderColor = 'var(--pink)';
      b.addEventListener('click', () => { sel = v.id; buttons(); draw(); });
      row.append(b);
    }
  }
  function open() {
    if (!root) build();
    if (lessonVp()) sel = 'auto';
    root.hidden = false; root.style.display = 'flex'; buttons(); draw();
    clearInterval(timer); timer = setInterval(() => { if (!root.hidden && !document.hidden) draw(); }, 250);
  }
  function close() { if (root) { root.hidden = true; root.style.display = 'none'; } /* [nakyma] the inline flex beat [hidden]: the window never closed */ clearInterval(timer); timer = 0; }

  function draw() {
    const comp = app.viewer && app.viewer.comp, eng = app.eng;
    if (!cv) return;
    const g = cv.getContext('2d'), CW = cv.width, CH = cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const bg = g.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, '#2a2a30'); bg.addColorStop(1, '#0d0d0f');
    g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
    if (!comp || !eng) return;
    const vp = current(), ppc = eng.ppc, Wc = comp.width / ppc, Hc = comp.height / ppc;
    const reg = vp.region || null;
    const target = vp.target || (reg ? [reg.x + reg.w / 2, reg.y + reg.h / 2] : [Wc / 2, Hc / 2]);
    const { project: P, back } = camera(vp, target);
    // fit: what the lesson asks (its painted piece), its region, or the whole wall; only points in front of the eye
    const fr = vp.fit || (reg ? { x: reg.x - reg.w * 0.1, y: reg.y - reg.h * 0.1, w: reg.w * 1.2, h: reg.h * 1.2 } : { x: 0, y: 0, w: Wc, h: Hc });
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
      const [u, v, d] = P(Math.max(0, Math.min(Wc, fr.x + fr.w * i / 8)), Math.max(0, Math.min(Hc, fr.y + fr.h * j / 8)));
      if (d < 5) continue;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    if (!(u1 > u0 && v1 > v0)) return;
    const F = Math.min((CW - 40) / (u1 - u0), (CH - 40) / (v1 - v0));
    const ox = CW / 2 - F * (u0 + u1) / 2, oy = CH / 2 - F * (v0 + v1) / 2;
    const S = (x, y) => { const [u, v] = P(x, y); return [ox + F * u, oy + F * v]; };
    // floor in front of the wall: from the wall's foot toward the viewer
    g.fillStyle = '#1a1916';
    const n = 48, foot = [];
    for (let i = 0; i <= n; i++) { const p = P(Wc * i / n, Hc); if (p[2] > 5) foot.push([ox + F * p[0], oy + F * p[1]]); }
    if (foot.length > 1) { g.beginPath(); g.moveTo(foot[0][0], CH); foot.forEach(([a, b]) => g.lineTo(a, b)); g.lineTo(foot[foot.length - 1][0], CH); g.closePath(); g.fill(); }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium';
    // strips in screen space (2 px), each traced back to its band of wall
    const step = 2, pitch = vp.mode === 'pitch', len = pitch ? CH : CW, lim = pitch ? Hc : Wc;
    for (let q = 0; q < len; q += step) {
      const a0 = back((q - (pitch ? oy : ox)) / F), b0 = back((q + step - (pitch ? oy : ox)) / F);
      if (Number.isNaN(a0) || Number.isNaN(b0) || a0 === b0) continue;
      const ca = Math.max(0, Math.min(a0, b0)), cb = Math.min(lim, Math.max(a0, b0));
      if (cb <= ca) continue;
      const m = (ca + cb) / 2, at = (w) => q + step * (w - a0) / (b0 - a0);
      const qa = Math.min(at(ca), at(cb)), qb = Math.max(at(ca), at(cb));
      if (pitch) {
        const l0 = S(0, m), l1 = S(Wc, m);
        g.drawImage(comp, 0, ca * ppc, comp.width, Math.max(1, (cb - ca) * ppc), l0[0], qa, l1[0] - l0[0], qb - qa + 0.5);
      } else {
        const t0 = S(m, 0), t1 = S(m, Hc);
        g.drawImage(comp, ca * ppc, 0, Math.max(1, (cb - ca) * ppc), comp.height, qa, t0[1], qb - qa + 0.5, t1[1] - t0[1]);
      }
    }
    info.textContent = `${vp.label}: silmä ${Math.round(vp.eye[2])} cm seinästä. ${vp.id === 'auto' ? 'Tästä kohdasta venytetty kuva näyttää oikealta.' : 'Venytetty kuva toimii vain omasta katselupisteestään.'}`;
  }
  return { open, close, draw };
}
