// Pure stencil sheet logic on a cell grid (GRID cells per cm).
// cut[i] = 1 means the cardboard is cut out (paint passes), 0 = material.
export const GRID = 4;

export function newLayer(wCm, hCm) {
  const w = Math.round(wCm * GRID), h = Math.round(hCm * GRID);
  return { w, h, cut: new Uint8Array(w * h) };
}

// Fill polygon (points in cell units) with value v (1 cut, 0 patch).
export function fillPolygon(layer, pts, v) {
  const { w, h, cut } = layer;
  if (pts.length < 3) return;
  let minY = Infinity, maxY = -Infinity;
  for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(h - 1, Math.ceil(maxY));
  const xs = [];
  for (let y = y0; y <= y1; y++) {
    const sy = y + 0.5; xs.length = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > sy) !== (yj > sy)) xs.push(xi + (sy - yi) / (yj - yi) * (xj - xi));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(w - 1, Math.floor(xs[k + 1] - 0.5));
      for (let x = a; x <= b; x++) cut[y * w + x] = v;
    }
  }
}

export function ellipsePts(cx, cy, rx, ry, n = 64) {
  const p = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return p;
}

// Material cells not connected to the sheet border would fall out when cut.
export function findIslands(layer) {
  const { w, h, cut } = layer;
  const seen = new Uint8Array(w * h);
  const stack = [];
  const push = (i) => { if (!seen[i] && !cut[i]) { seen[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  const flood = () => {
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i / w) | 0;
      if (x > 0) push(i - 1); if (x < w - 1) push(i + 1);
      if (y > 0) push(i - w); if (y < h - 1) push(i + w);
    }
  };
  flood();
  const islands = [];
  const lab = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (cut[i] || seen[i] || lab[i]) continue;
    const comp = []; const st = [i]; lab[i] = 1;
    while (st.length) {
      const j = st.pop(); comp.push(j);
      const x = j % w, y = (j / w) | 0;
      for (const n of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1]) {
        if (n >= 0 && !cut[n] && !seen[n] && !lab[n]) { lab[n] = 1; st.push(n); }
      }
    }
    if (comp.length >= 2) islands.push(comp);
  }
  return islands;
}

// Add thin material bridges from each island to the surrounding sheet.
export function addBridges(layer, widthCm = 0.5) {
  const { w, h, cut } = layer;
  const bw = Math.max(1, Math.round(widthCm * GRID));
  let added = 0;
  for (let pass = 0; pass < 3; pass++) {
    const islands = findIslands(layer);
    if (!islands.length) break;
    for (const comp of islands) {
      let sx = 0, sy = 0;
      for (const i of comp) { sx += i % w; sy += (i / w) | 0; }
      const cx = Math.round(sx / comp.length), cy = Math.round(sy / comp.length);
      const dirs = pass === 1 ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
      for (const [dx, dy] of dirs) {
        // walk from island edge across the hole until material again
        let x = cx, y = cy, leftIsland = false;
        while (x >= 0 && y >= 0 && x < w && y < h) {
          const i = y * w + x;
          if (cut[i]) leftIsland = true;
          else if (leftIsland) break;
          if (leftIsland) {
            for (let k = -((bw / 2) | 0); k < bw - ((bw / 2) | 0); k++) {
              const bx = dy ? x + k : x, by = dx ? y + k : y;
              if (bx >= 0 && by >= 0 && bx < w && by < h) cut[by * w + bx] = 0;
            }
          }
          x += dx; y += dy;
        }
        added++;
      }
    }
  }
  return added;
}

// Compact storage: run-length encoding as a plain array.
export function encodeLayer(layer) {
  const runs = []; let v = 0, n = 0;
  for (let i = 0; i < layer.cut.length; i++) { if (layer.cut[i] === v) n++; else { runs.push(n); v = layer.cut[i]; n = 1; } }
  runs.push(n);
  return { w: layer.w, h: layer.h, runs };
}
export function decodeLayer({ w, h, runs }) {
  const cut = new Uint8Array(w * h); let i = 0, v = 0;
  for (const n of runs) { if (v) cut.fill(1, i, i + n); i += n; v ^= 1; }
  return { w, h, cut };
}

function starPts(cx, cy, ro, ri, n = 5) {
  const p = [];
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n; const r = i % 2 ? ri : ro; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return p;
}

// Built-in stencils, made with the same tools a player has.
export function presetStencils() {
  const G = GRID;
  const mk = (name, wCm, hCm, draw) => { const L = newLayer(wCm, hCm); draw(L); return { id: 'preset-' + name, name, wCm, hCm, layers: [L], preset: true }; };
  const list = [
    mk('Tähti', 40, 40, (L) => fillPolygon(L, starPts(20 * G, 21 * G, 16 * G, 6.5 * G), 1)),
    mk('Kruunu', 50, 34, (L) => fillPolygon(L, [[6, 28], [6, 8], [15, 18], [25, 5], [35, 18], [44, 8], [44, 28]].map(([x, y]) => [x * G, y * G]), 1)),
    mk('Nuoli', 60, 30, (L) => fillPolygon(L, [[4, 11], [38, 11], [38, 4], [56, 15], [38, 26], [38, 19], [4, 19]].map(([x, y]) => [x * G, y * G]), 1)),
    mk('Rengas', 40, 40, (L) => { fillPolygon(L, ellipsePts(20 * G, 20 * G, 16 * G, 16 * G), 1); fillPolygon(L, ellipsePts(20 * G, 20 * G, 9 * G, 9 * G), 0); addBridges(L); }),
    mk('Pisarat', 50, 30, (L) => { for (const [x, y, r] of [[10, 12, 5], [24, 16, 7], [39, 11, 4.5]]) { fillPolygon(L, ellipsePts(x * G, y * G, r * G, r * 1.1 * G), 1); fillPolygon(L, [[(x - r * 0.7) * G, (y - r * 0.6) * G], [x * G, (y - r * 2.2) * G], [(x + r * 0.7) * G, (y - r * 0.6) * G]], 1); } }),
  ];
  return list;
}
