// Blackbook stroke renderer: plain Canvas 2D, separate from the spray engine.
// A stroke is drawn opaque on a 'live' layer while the pen moves, then
// composited once onto the ink layer with the tool's opacity and blend, so
// overlapping parts of one stroke never darken (like a real marker pass).
import { mulberry32 } from '../shared/random.js';

export const PX_PER_MM = 4;
export const SIZE_W = 420 * PX_PER_MM, SIZE_H = 297 * PX_PER_MM;

export const TOOLS = [
  { id: 'pencil', name: 'Lyijykynä', key: '1', w: 2.4, op: 1, blend: 'multiply', hint: 'Luurangot ja apuviivat. Paina kevyesti, piirtopöydällä paine toimii.' },
  { id: 'fine', name: 'Tussi', key: '2', w: 2.8, op: 1, blend: 'source-over', color: '#151517', hint: 'Ohut fineliner yksityiskohtiin.' },
  { id: 'thick', name: 'Paksu tussi', key: '3', w: 10, op: 0.97, blend: 'source-over', color: '#141416', hint: 'Varmat ääriviivat yhdellä vedolla.' },
  { id: 'marker', name: 'Väritussi', key: '4', w: 22, op: 0.62, blend: 'multiply', chisel: true, hint: 'Viisto kärki. Kerrokset tummuvat kuin oikeilla tusseilla.' },
  { id: 'eraser', name: 'Kumi', key: 'E', w: 30, op: 1, blend: 'destination-out', hint: 'Pyyhkii kaikkea. Kynän takapää toimii myös kumina.' },
];
export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

// a small, limited marker set, like a writer's pencil case
export const MARKERS = [
  { id: 'keltainen', name: 'Keltainen', hex: '#ffd23f' },
  { id: 'oranssi', name: 'Oranssi', hex: '#ff8a3d' },
  { id: 'punainen', name: 'Punainen', hex: '#e8364f' },
  { id: 'pinkki', name: 'Pinkki', hex: '#ff4fa3' },
  { id: 'violetti', name: 'Violetti', hex: '#8a5cf0' },
  { id: 'sininen', name: 'Sininen', hex: '#2f7fe8' },
  { id: 'turkoosi', name: 'Turkoosi', hex: '#22c7c9' },
  { id: 'vihrea', name: 'Vihreä', hex: '#5ccf55' },
  { id: 'harmaa', name: 'Viileä harmaa', hex: '#9aa1ad' },
];

// ---- pencil graphite: grain tiles by pressure, aligned to the page ----
const GR = [52, 52, 60];
let pencilTiles = null;
function pencilPatterns(ctx) {
  if (!pencilTiles) {
    const N = 96, rng = mulberry32(1234), grain = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) grain[i] = rng();
    // soften a little so it reads as paper tooth, not static
    const soft = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = grain[y * N + x], b = grain[y * N + (x + 1) % N], c = grain[((y + 1) % N) * N + x];
      soft[y * N + x] = a * 0.6 + b * 0.2 + c * 0.2;
    }
    pencilTiles = [0.28, 0.42, 0.56, 0.7, 0.84, 0.95].map((lv) => {
      const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
      const g = cv.getContext('2d'), img = g.createImageData(N, N);
      for (let i = 0; i < N * N; i++) {
        const t = soft[i], a = Math.min(1, lv * (0.25 + 1.1 * t * t));
        img.data[i * 4] = GR[0]; img.data[i * 4 + 1] = GR[1]; img.data[i * 4 + 2] = GR[2]; img.data[i * 4 + 3] = a * 255;
      }
      g.putImageData(img, 0, 0);
      return cv;
    });
  }
  return pencilTiles.map((cv) => ctx.createPattern(cv, 'repeat'));
}

// width at a pressure 0..1
export function widthAt(tool, size, p) {
  const w = tool.w * size;
  if (tool.id === 'pencil') return w * (0.45 + 1.15 * p);
  if (tool.id === 'fine') return w * (0.85 + 0.3 * p);
  if (tool.id === 'thick') return w * (0.78 + 0.44 * p);
  return w;
}

export class Pen {
  constructor(live, ink) {
    this.live = live; this.ink = ink;
    this.lc = live.getContext('2d'); this.ic = ink.getContext('2d');
    this.pat = null; this.cur = null;
    this.box = null;
  }
  // stroke: { t: toolId, c: hex, s: size multiplier, pts: [x, y, p, ...] }
  begin(stroke) {
    this.cur = { s: stroke, n: 0, lx: 0, ly: 0, lp: 0.5 };
    this.box = [Infinity, Infinity, -Infinity, -Infinity];
    const tool = TOOL_BY_ID[stroke.t];
    this.ctx = tool.id === 'eraser' ? this.ic : this.lc;
    const g = this.ctx;
    g.save();
    if (tool.id === 'eraser') g.globalCompositeOperation = 'destination-out';
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (tool.id === 'pencil') { this.pat = this.pat || pencilPatterns(this.lc); }
    const col = tool.id === 'marker' ? stroke.c : tool.color || '#000';
    g.fillStyle = col; g.strokeStyle = col;
    if (stroke.pts.length) { const p = stroke.pts; for (let i = 0; i < p.length; i += 3) this.addPt(p[i], p[i + 1], p[i + 2], true); }
  }
  // record + draw one raw point
  add(x, y, p) { const s = this.cur.s; s.pts.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(p * 100) / 100); this.addPt(x, y, p); }
  addPt(x, y, p) {
    const c = this.cur;
    c.n++;
    if (c.n === 1) { c.lx = x; c.ly = y; c.lp = p; c.ax = x; c.ay = y; c.ap = p; return; }
    // quadratic through the previous raw point, ending at the midpoint
    const mx = (c.ax + x) / 2, my = (c.ay + y) / 2, mp = (c.ap + p) / 2;
    this.curve(c.lx, c.ly, c.lp, c.ax, c.ay, c.ap, mx, my, mp);
    c.lx = mx; c.ly = my; c.lp = mp; c.ax = x; c.ay = y; c.ap = p;
  }
  curve(x0, y0, p0, cx, cy, cp, x1, y1, p1) {
    const len = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
    const n = Math.max(1, Math.ceil(len / 2.5));
    let px = x0, py = y0, pp = p0;
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1, p = u * u * p0 + 2 * u * t * cp + t * t * p1;
      this.seg(px, py, pp, x, y, p);
      px = x; py = y; pp = p;
    }
    this.flush();
  }
  // segments are batched into one path while the width (and pencil grain)
  // stays the same, so a stroke costs a few draw calls, not hundreds
  seg(x0, y0, p0, x1, y1, p1) {
    const s = this.cur.s, tool = TOOL_BY_ID[s.t], g = this.ctx, p = (p0 + p1) / 2;
    const w = widthAt(tool, s.s, p);
    const b = this.box, r = w + 2;
    b[0] = Math.min(b[0], x0 - r, x1 - r); b[1] = Math.min(b[1], y0 - r, y1 - r); b[2] = Math.max(b[2], x0 + r, x1 + r); b[3] = Math.max(b[3], y0 + r, y1 + r);
    if (tool.chisel) {
      // 45 degree chisel nib swept along the path; every quad wound the same way so the fill unions
      if (!this.batch) { this.batch = { chisel: true }; g.beginPath(); }
      const nx = Math.cos(-0.8) * w / 2, ny = Math.sin(-0.8) * w / 2, tx = -ny * 0.16, ty = nx * 0.16;
      const quad = (ax, ay, bx, by, ox, oy) => {
        const P = [[ax + nx + ox, ay + ny + oy], [bx + nx + ox, by + ny + oy], [bx - nx + ox, by - ny + oy], [ax - nx + ox, ay - ny + oy]];
        const cr = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]);
        if (cr < 0) P.reverse();
        g.moveTo(P[0][0], P[0][1]); g.lineTo(P[1][0], P[1][1]); g.lineTo(P[2][0], P[2][1]); g.lineTo(P[3][0], P[3][1]); g.closePath();
      };
      quad(x0, y0, x1, y1, tx, ty); quad(x0, y0, x1, y1, -tx, -ty);
      quad(x0 + tx, y0 + ty, x0 - tx, y0 - ty, 0, 0);
      return;
    }
    const wq = Math.round(w * 4) / 4, pat = tool.id === 'pencil' ? Math.max(0, Math.min(5, Math.floor(p * 6))) : 0;
    const B = this.batch;
    if (!B || B.w !== wq || B.pat !== pat) {
      this.flush();
      this.batch = { w: wq, pat };
      if (tool.id === 'pencil') g.strokeStyle = this.pat[pat];
      g.lineWidth = wq; g.beginPath(); g.moveTo(x0, y0);
    }
    g.lineTo(x1, y1);
  }
  flush() {
    const B = this.batch; if (!B) return;
    if (B.chisel) this.ctx.fill('nonzero'); else this.ctx.stroke();
    this.batch = null;
  }
  // finish the stroke: tail segment (or a dot), then composite onto the ink
  end() {
    const c = this.cur; if (!c) return null;
    const s = c.s, tool = TOOL_BY_ID[s.t];
    if (c.n === 1) this.seg(c.lx, c.ly, c.lp, c.lx + 0.01, c.ly + 0.01, c.lp);
    else if (c.n > 1) this.seg(c.lx, c.ly, c.lp, c.ax, c.ay, c.ap);
    this.flush();
    this.ctx.restore();
    if (tool.id !== 'eraser') this.commit(tool);
    this.cur = null;
    return s;
  }
  commit(tool) {
    const b = this.box, W = this.live.width, H = this.live.height;
    const x0 = Math.max(0, Math.floor(b[0])), y0 = Math.max(0, Math.floor(b[1])), x1 = Math.min(W, Math.ceil(b[2])), y1 = Math.min(H, Math.ceil(b[3]));
    if (x1 > x0 && y1 > y0) {
      const g = this.ic; g.save(); g.globalAlpha = tool.op; g.globalCompositeOperation = tool.blend;
      g.drawImage(this.live, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); g.restore();
      this.lc.clearRect(x0, y0, x1 - x0, y1 - y0);
    }
  }
  // draw a whole recorded stroke (replay for undo)
  replay(s) { this.begin({ ...s, pts: s.pts }); return this.end(); }
}

// Warm white paper with tooth, soft cloudiness, page edges and the gutter.
export function paintPaper(cv) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d');
  g.fillStyle = '#f3efe4'; g.fillRect(0, 0, W, H);
  // low frequency cloudiness
  const sm = document.createElement('canvas'); sm.width = 42; sm.height = 30;
  const sg = sm.getContext('2d'), si = sg.createImageData(42, 30), rng = mulberry32(99);
  for (let i = 0; i < 42 * 30; i++) { const v = rng(); si.data[i * 4] = 120 + v * 40; si.data[i * 4 + 1] = 112 + v * 36; si.data[i * 4 + 2] = 90 + v * 30; si.data[i * 4 + 3] = 22; }
  sg.putImageData(si, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(sm, 0, 0, W, H);
  // fine tooth
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < W * H; i++) { const n = (rng() - 0.5) * 14 + (rng() < 0.004 ? -18 : 0); d[i * 4] += n; d[i * 4 + 1] += n; d[i * 4 + 2] += n * 0.9; }
  g.putImageData(img, 0, 0);
  // a few faint fibres
  g.strokeStyle = 'rgba(120,108,88,0.08)'; g.lineWidth = 1;
  for (let i = 0; i < 160; i++) { const x = rng() * W, y = rng() * H, a = rng() * Math.PI, l = 6 + rng() * 18; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rng() * 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  // gutter shadow down the middle
  const mid = W / 2, gw = W * 0.06;
  const gr = g.createLinearGradient(mid - gw, 0, mid + gw, 0);
  gr.addColorStop(0, 'rgba(60,48,30,0)'); gr.addColorStop(0.42, 'rgba(60,48,30,0.10)'); gr.addColorStop(0.5, 'rgba(40,30,18,0.26)'); gr.addColorStop(0.58, 'rgba(60,48,30,0.10)'); gr.addColorStop(1, 'rgba(60,48,30,0)');
  g.fillStyle = gr; g.fillRect(mid - gw, 0, gw * 2, H);
  // edge darkening
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(90,70,40,0.12)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
