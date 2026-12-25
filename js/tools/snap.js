// Snapping for masks: angles, other masks, the wall's own lines and a grid.
// Pure helpers; positions are paint px. Alt held while dragging turns it off.
export const SNAP_DEFAULT = { on: true, angle: true, masks: true, wall: true, grid: false, gridCm: 5 };
const STEP = Math.PI / 12; // 15°

// Horizontal/vertical guide lines that the wall itself offers (paint px).
function wallLines(eng) {
  const id = eng.wall.id, ppc = eng.ppc;
  if (id === 'brick') return { hy: 7.5, hOff: 7.0, vx: 22.5, brickH: 7.5 }; // joint centres
  if (id === 'shutter') return { hy: 7.6, hOff: 0 };
  if (eng.wall.params?.snap) return eng.wall.params.snap; // a wall may bring its own lines (kellari, majakka)
  return null;
}

// Returns { x, y, kind } for the best snap near (px, py), or null.
export function snapPoint(app, px, py, { exclude = null, rangePx = 12 } = {}) {
  const S = app.settings.snap || SNAP_DEFAULT;
  if (!S.on || app.noSnap) return null;
  const eng = app.eng, ppc = eng.ppc, r = rangePx / app.view.s;
  let best = null, bd = r;
  const take = (x, y, kind) => { const d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = { x, y, kind }; } };
  if (S.masks) {
    for (const m of app.masks) {
      if (m.id === exclude || app.hidden.has(m.id)) continue;
      const pts = app.outline(m);
      if (m.type === 'tape') {
        const hw = m.wCm * ppc / 2;
        for (const [x, y] of pts) take(x, y, 'teipin pää');
        // tape edges: snap onto the nearest edge line of each segment
        for (let k = 1; k < pts.length; k++) {
          const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
          const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
          const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (l * l)));
          const cx = ax + dx * t, cy = ay + dy * t;
          for (const s of [-1, 1]) take(cx + nx * hw * s, cy + ny * hw * s, 'teipin reuna');
        }
      } else {
        for (let k = 0; k < pts.length; k++) {
          const [ax, ay] = pts[k], [bx, by] = pts[(k + 1) % pts.length];
          take(ax, ay, 'kulma');
          const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
          take(ax + dx * t, ay + dy * t, 'reuna');
        }
      }
    }
  }
  if (best) return best; // masks win over guides
  const g = S.wall ? wallLines(eng) : null;
  if (g) {
    const step = g.hy * ppc, off = g.hOff * ppc;
    const yl = Math.round((py - off) / step) * step + off;
    let x = px, y = py, kind = null;
    if (Math.abs(yl - py) < r) { y = yl; kind = 'sauma'; }
    if (g.vx) {
      const row = Math.floor(py / (g.brickH * ppc)), shift = (row & 1) ? g.vx / 2 : 0;
      const vs = g.vx * ppc, vo = (g.vx - 0.5 - shift) * ppc;
      const xl = Math.round((px - vo) / vs) * vs + vo;
      if (Math.abs(xl - px) < r) { x = xl; kind = kind ? 'saumojen risteys' : 'pystysauma'; }
    }
    if (kind) return { x, y, kind };
  }
  if (S.grid) {
    const gs = S.gridCm * ppc;
    const x = Math.round(px / gs) * gs, y = Math.round(py / gs) * gs;
    if (Math.hypot(x - px, y - py) < r * 1.5) return { x, y, kind: 'ruudukko' };
  }
  return null;
}

// Angle snapping: Shift forces 15° steps; with angle snap on, angles within 4° of a step stick.
export function snapAngle(app, a, force) {
  const S = app.settings.snap || SNAP_DEFAULT;
  const q = Math.round(a / STEP) * STEP;
  if (force) return q;
  if (!S.on || !S.angle || app.noSnap) return a;
  return Math.abs(q - a) < 4 * Math.PI / 180 ? q : a;
}

// Snap a mask that is being moved: try its key points and shift it by the best delta.
export function snapMove(app, m) {
  let best = null;
  const pts = app.outline(m);
  const keys = m.type === 'tape' ? [pts[0], pts[pts.length - 1]] : pts;
  for (const [x, y] of keys) {
    const s = snapPoint(app, x, y, { exclude: m.id, rangePx: 10 });
    if (s) { const d = Math.hypot(s.x - x, s.y - y); if (!best || d < best.d) best = { d, dx: s.x - x, dy: s.y - y, s }; }
  }
  return best;
}
