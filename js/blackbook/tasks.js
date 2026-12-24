// Blackbook exercises: a spread of two A4 pages (420 x 297 mm, landscape).
// Each task gives zones (mm rects the grade looks at), its minimums and a
// guide drawing (baselines, caplines, light templates) in non-photo blue.
import { FONT, cleanWord, fitWord, layoutWord } from '../lessons/font.js';

export const SPREAD = { w: 420, h: 297 };
export const PAGES = [{ x0: 16, x1: 196 }, { x0: 224, x1: 404 }];
const TOP = 30, BOT = 282;
const BLUE = '106,169,222';

// --- shapes for the guides (all in mm) ---
const rect = (x, y, w, h) => ({ x, y, w, h });
function wordOf(ctx, n, fallback) { return cleanWord(ctx.word, n) || fallback; }
function bboxOf(strokes, pad = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return rect(x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2);
}

// Tasks: id, name, short, steps (shown in the card), minStrokes, minTools,
// build(ctx) -> { zones: [{x,y,w,h,min,label?}], lines, templates, labels, bubbles, arrows }
export const TASKS = [
  {
    id: 'vapaa', name: 'Vapaa sivu', short: 'Tyhjä aukeama omille ideoille',
    steps: ['Piirrä mitä haluat: tageja, hahmoja, kirjaimia.', 'Tallenna aukeama galleriaan ja vie se seinälle referenssiksi.'],
    free: true, minStrokes: 0,
    build() { return { zones: [], lines: [], templates: [], labels: [], bubbles: [], arrows: [] }; },
  },
  {
    id: 'lammittely', name: 'Lämmittely', short: 'Suorat vedot ja ympyrät, käsi rennoksi',
    steps: ['Yhdistä pisteparit yhdellä suoralla vedolla. Liikuta koko kättä, älä pelkkää rannetta.', 'Kierrä ympyrät oikealla sivulla kahdesti, sama viiva päälle.', 'Hyvä lämmittely näkyy myöhemmin seinällä suorina vetoina.'],
    minStrokes: 13,
    build() {
      const out = blank();
      const P = PAGES[0], rows = 7, h = (BOT - TOP) / rows;
      for (let i = 0; i < rows; i++) {
        const y = TOP + h * (i + 0.5), slope = (i % 3 - 1) * 6;
        out.dots.push([P.x0 + 6, y - slope], [P.x1 - 6, y + slope]);
        out.zones.push({ ...rect(P.x0, y - h / 2 + 2, P.x1 - P.x0, h - 4), min: 0.12 });
      }
      const Q = PAGES[1], r = 27;
      for (let i = 0; i < 6; i++) {
        const cx = Q.x0 + 45 + (i % 2) * 90, cy = TOP + 42 + Math.floor(i / 2) * 84;
        out.circles.push([cx, cy, r]);
        out.zones.push({ ...rect(cx - r - 5, cy - r - 5, r * 2 + 10, r * 2 + 10), min: 0.08 });
      }
      out.labels.push({ x: P.x0, y: TOP - 8, text: 'SUORAT' }, { x: Q.x0, y: TOP - 8, text: 'YMPYRÄT' });
      return out;
    },
  },
  {
    id: 'tagi10', name: 'Tagi 10 kertaa', short: 'Sama tagi kymmenesti, joka kerta vähän sujuvammin',
    steps: ['Kirjoita tagisi jokaiselle riville perusviivan ja yläviivan väliin.', 'Pidä kirjaimet samassa korkeudessa ja kallistuksessa.', 'Viimeisten pitää näyttää sujuvammilta kuin ensimmäisten.'],
    minStrokes: 10,
    build(ctx) {
      const out = blank(), rows = 5, h = (BOT - TOP) / rows;
      PAGES.forEach((P, pi) => {
        for (let i = 0; i < rows; i++) {
          const y0 = TOP + i * h, cap = y0 + 10, base = y0 + h - 9;
          out.lines.push({ y: cap, x0: P.x0, x1: P.x1, kind: 'cap' }, { y: base, x0: P.x0, x1: P.x1, kind: 'base' });
          out.lines.push({ y: (cap + base) / 2, x0: P.x0, x1: P.x1, kind: 'mid' });
          out.nums.push({ x: P.x0 - 9, y: base, text: String(pi * rows + i + 1) });
          out.zones.push({ ...rect(P.x0, y0 + 3, P.x1 - P.x0, h - 6), min: 0.05 });
        }
      });
      out.labels.push({ x: PAGES[0].x0, y: TOP - 8, text: `TAGI: ${wordOf(ctx, 8, 'OMA')}` });
      out.lineLabels = true;
      return out;
    },
  },
  {
    id: 'aakkoset', name: 'Aakkosten luurangot', short: 'A–Z keskiviivoina, kirjainten rakenne haltuun',
    steps: ['Vedä jokaisen kirjaimen luuranko yhdellä tai kahdella vedolla.', 'Vaalea malli näyttää järjestyksen, mutta saat muotoilla omasi.', 'Luuranko on jokaisen tyylin pohja: kupla, block ja wildstyle rakennetaan sen päälle.'],
    minStrokes: 30,
    build() {
      const out = blank(), letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      const cols = 5, rows = 3, cw = (PAGES[0].x1 - PAGES[0].x0) / cols, ch = (BOT - TOP) / rows;
      letters.forEach((c, i) => {
        const P = PAGES[i < 13 ? 0 : 1], j = i % 13, x = P.x0 + (j % cols) * cw, y = TOP + Math.floor(j / cols) * ch;
        const cap = y + 20, base = y + ch - 18, lh = base - cap, L = FONT[c], k = lh / 10, kx = Math.min(k, (cw - 8) / Math.max(1, L.w));
        const ox = x + (cw - L.w * kx) / 2;
        out.templates.push(L.strokes.map((s) => s.map(([u, v]) => [ox + u * kx, cap + v * k])));
        out.lines.push({ y: cap, x0: x + 3, x1: x + cw - 3, kind: 'cap' }, { y: base, x0: x + 3, x1: x + cw - 3, kind: 'base' });
        out.nums.push({ x: x + 3, y: y + 12, text: c });
        out.zones.push({ ...rect(x + 1, y + 1, cw - 2, ch - 2), min: 0.03 });
      });
      return out;
    },
  },
  {
    id: 'kirjain6', name: 'Yksi kirjain, kuusi tyyliä', short: 'Tagisi ensimmäinen kirjain kuudella tavalla',
    steps: ['Ensimmäinen ruutu on perusmuoto mallin päälle.', 'Muuta jokaisessa ruudussa yhtä asiaa: kuplat, kulmat, nuolet, 3D.', 'Viimeinen on sinun oma versiosi. Tästä syntyy tyyli.'],
    minStrokes: 18,
    build(ctx) {
      const out = blank(), c = wordOf(ctx, 1, 'S'), names = ['Perus', 'Kupla', 'Kulmikas', 'Nuolet', '3D', 'Oma tyyli'];
      const rows = 3, ch = (BOT - TOP) / rows;
      names.forEach((n, i) => {
        const P = PAGES[i < 3 ? 0 : 1], y = TOP + (i % 3) * ch, cap = y + 16, base = y + ch - 12;
        out.lines.push({ y: cap, x0: P.x0, x1: P.x1, kind: 'cap' }, { y: base, x0: P.x0, x1: P.x1, kind: 'base' });
        out.nums.push({ x: P.x0 + 2, y: y + 10, text: n.toUpperCase() });
        if (i === 0) { const L = layoutWord(c, { h: base - cap }); out.templates.push(L.strokes.map((s) => s.map(([u, v]) => [P.x0 + 70 + u, cap + v]))); }
        out.zones.push({ ...rect(P.x0, y + 2, P.x1 - P.x0, ch - 4), min: 0.07 });
      });
      return out;
    },
  },
  {
    id: 'throwup', name: 'Throw-up-luonnos', short: 'Kuplakirjaimet luurangon ympärille, täyttö ja ääriviiva',
    steps: ['Luuranko lyijykynällä mallin päälle.', 'Kuplat luurangon ympärille: pyöreät, pulleat muodot.', 'Täyttö väritussilla.', 'Ääriviiva paksulla tussilla yhdellä varmalla vedolla.'],
    minStrokes: 12, minTools: 2,
    build(ctx) {
      const out = blank(), w = wordOf(ctx, 3, 'TAG');
      const L = fitWord(w, rect(50, 82, 320, 140), { gap: 3.4 });
      out.templates.push(L.strokes);
      out.bubbles.push({ strokes: L.strokes, w: L.h * 0.36 });
      const top = Math.min(...L.strokes.flat().map((p) => p[1])), bot = Math.max(...L.strokes.flat().map((p) => p[1]));
      out.lines.push({ y: top, x0: 20, x1: 400, kind: 'cap' }, { y: bot, x0: 20, x1: 400, kind: 'base' });
      out.zones.push({ ...bboxOf(L.strokes, L.h * 0.16), min: 0.4 });
      out.labels.push({ x: PAGES[0].x0, y: TOP - 8, text: `THROW-UP: ${w}` });
      out.lineLabels = true;
      return out;
    },
  },
  {
    id: 'varit', name: 'Neljä värisuunnitelmaa', short: 'Sama tagi neljällä väriyhdistelmällä',
    steps: ['Piirrä tagi jokaiseen laatikkoon nopeasti, luonnoksena.', 'Täytä väritussilla: kokeile kylmä, lämmin, vastavärit ja oma.', 'Valitse paras ja vie se seinälle referenssiksi.'],
    minStrokes: 16, minTools: 2,
    build(ctx) {
      const out = blank(), w = wordOf(ctx, 4, 'TAG'), bh = (BOT - TOP - 14) / 2;
      ['KYLMÄ', 'LÄMMIN', 'VASTAVÄRIT', 'OMA'].forEach((n, i) => {
        const P = PAGES[i < 2 ? 0 : 1], y = TOP + (i % 2) * (bh + 14), box = rect(P.x0, y, P.x1 - P.x0, bh);
        out.boxes.push(box);
        const L = fitWord(w, rect(box.x + 22, box.y + 26, box.w - 44, box.h - 46), { gap: 3 });
        out.templates.push(L.strokes);
        out.nums.push({ x: box.x + 4, y: box.y + 9, text: n });
        out.zones.push({ ...bboxOf(L.strokes, L.h * 0.15), min: 0.3 });
      });
      return out;
    },
  },
  {
    id: 'piece3d', name: 'Piece 3D:llä', short: 'Koko nimi blockkeina, 3D-pinta yhteen suuntaan',
    steps: ['Luuranko lyijykynällä, sitten blokkikirjaimet sen ympärille.', '3D aina samaan suuntaan: katso nuolta.', 'Täyttö väritussilla, 3D tummemmalla tai harmaalla.', 'Lopuksi ääriviivat tussilla ja valoläiskät.'],
    minStrokes: 25, minTools: 3,
    build(ctx) {
      const out = blank(), w = wordOf(ctx, 5, 'PIECE');
      const L = fitWord(w, rect(34, 76, 318, 128), { gap: 3.2 });
      out.templates.push(L.strokes);
      out.bubbles.push({ strokes: L.strokes, w: L.h * 0.22, square: true });
      const d = L.h * 0.12;
      for (const s of L.strokes) for (const p of [s[0], s[s.length - 1]]) out.depth.push([p[0], p[1], p[0] + d, p[1] + d]);
      const top = Math.min(...L.strokes.flat().map((p) => p[1])), bot = Math.max(...L.strokes.flat().map((p) => p[1]));
      out.lines.push({ y: top, x0: 20, x1: 400, kind: 'cap' }, { y: bot, x0: 20, x1: 400, kind: 'base' });
      out.arrows.push({ x: 360, y: 236, dx: 1, dy: 1, text: '3D-SUUNTA' });
      const z = bboxOf(L.strokes, L.h * 0.13); z.w += d; z.h += d;
      out.zones.push({ ...z, min: 0.35 });
      out.labels.push({ x: PAGES[0].x0, y: TOP - 8, text: `PIECE: ${w}` });
      out.lineLabels = true;
      return out;
    },
  },
];
export const TASK_BY_ID = Object.fromEntries(TASKS.map((t) => [t.id, t]));

function blank() { return { zones: [], lines: [], templates: [], labels: [], bubbles: [], arrows: [], dots: [], circles: [], nums: [], boxes: [], depth: [] }; }

// Draw a task's guides on a canvas context whose units are mm (caller scales).
// done: zone indexes that already pass, marked with a small tick.
export function drawGuides(g, G, done = new Set()) {
  const c = (a) => `rgba(${BLUE},${a})`;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // bubble hints: soft wide band around the skeleton
  for (const b of G.bubbles) {
    g.strokeStyle = c(0.1); g.lineWidth = b.w; g.lineCap = b.square ? 'square' : 'round'; g.lineJoin = b.square ? 'miter' : 'round';
    for (const s of b.strokes) { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const b of G.boxes) { g.strokeStyle = c(0.45); g.lineWidth = 0.3; g.strokeRect(b.x, b.y, b.w, b.h); }
  for (const l of G.lines) {
    g.strokeStyle = c(l.kind === 'mid' ? 0.22 : 0.55); g.lineWidth = l.kind === 'base' ? 0.4 : 0.25;
    g.setLineDash(l.kind === 'mid' ? [1.2, 2.4] : []);
    g.beginPath(); g.moveTo(l.x0, l.y); g.lineTo(l.x1, l.y); g.stroke();
  }
  g.setLineDash([]);
  if (G.lineLabels) {
    const cap = G.lines.find((l) => l.kind === 'cap'), base = G.lines.find((l) => l.kind === 'base');
    g.fillStyle = c(0.7); g.font = '600 3.2px "Barlow Condensed", sans-serif';
    if (cap) g.fillText('yläviiva', cap.x1 - 12, cap.y - 1.2);
    if (base) g.fillText('perusviiva', base.x1 - 15, base.y - 1.2);
  }
  // templates: dashed skeletons
  g.strokeStyle = c(0.5); g.lineWidth = 0.45; g.setLineDash([2.2, 1.6]);
  for (const t of G.templates) for (const s of t) { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  g.setLineDash([1, 1.5]);
  for (const [x0, y0, x1, y1] of G.depth) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.setLineDash([]);
  for (const [x, y] of G.dots) { g.fillStyle = c(0.85); g.beginPath(); g.arc(x, y, 1.3, 0, Math.PI * 2); g.fill(); }
  for (const [x, y, r] of G.circles) {
    g.strokeStyle = c(0.35); g.lineWidth = 0.35; g.setLineDash([2, 2]); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.fillStyle = c(0.6); g.beginPath(); g.arc(x, y, 0.7, 0, Math.PI * 2); g.fill();
  }
  for (const a of G.arrows) {
    const L = 22, ex = a.x + a.dx * L * 0.7, ey = a.y + a.dy * L * 0.7;
    g.strokeStyle = c(0.8); g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(ex, ey); g.stroke();
    const ang = Math.atan2(a.dy, a.dx);
    g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - Math.cos(ang - 0.5) * 4, ey - Math.sin(ang - 0.5) * 4); g.moveTo(ex, ey); g.lineTo(ex - Math.cos(ang + 0.5) * 4, ey - Math.sin(ang + 0.5) * 4); g.stroke();
    g.fillStyle = c(0.8); g.font = '600 3.6px "Barlow Condensed", sans-serif'; g.fillText(a.text, a.x - 14, a.y - 3);
  }
  g.fillStyle = c(0.75); g.font = '600 3.4px "Barlow Condensed", sans-serif';
  for (const n of G.nums) g.fillText(n.text, n.x, n.y);
  g.font = '700 4.6px "Barlow Condensed", sans-serif'; g.fillStyle = c(0.8);
  for (const l of G.labels) g.fillText(l.text, l.x, l.y);
  // ticks on finished zones
  G.zones.forEach((z, i) => {
    if (!done.has(i)) return;
    const x = z.x + z.w - 7, y = z.y + 6;
    g.strokeStyle = 'rgba(46,170,100,0.85)'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(x - 2.6, y); g.lineTo(x - 0.6, y + 2.2); g.lineTo(x + 3, y - 2.6); g.stroke();
  });
  g.restore();
}
