// Tile-based undo: only 128x128 tiles that a stroke touched are copied.
export class TileHistory {
  constructor(W, H, buffers, { tile = 128, maxSteps = 120, maxBytes = 450e6 } = {}) {
    this.W = W; this.H = H; this.buffers = buffers; // [{arr, bpp}]
    this.T = tile; this.tw = Math.ceil(W / tile); this.th = Math.ceil(H / tile);
    this.maxSteps = maxSteps; this.maxBytes = maxBytes;
    this.undoStack = []; this.redoStack = []; this.cur = null; this.bytes = 0;
  }
  begin(label, state) {
    this.cur = { label, state, tiles: new Map(), bytes: 0 };
    this.undoStack.push(this.cur);
    for (const e of this.redoStack) this.bytes -= e.bytes;
    this.redoStack = [];
    this.trim();
    return this.cur;
  }
  copyTile(tx, ty) {
    const { T, W, H } = this;
    const x0 = tx * T, y0 = ty * T, w = Math.min(T, W - x0), h = Math.min(T, H - y0);
    return this.buffers.map(({ arr, bpp }) => {
      const out = new arr.constructor(w * h * bpp);
      for (let y = 0; y < h; y++) {
        const s = ((y0 + y) * W + x0) * bpp;
        out.set(arr.subarray(s, s + w * bpp), y * w * bpp);
      }
      return out;
    });
  }
  pasteTile(tx, ty, data) {
    const { T, W, H } = this;
    const x0 = tx * T, y0 = ty * T, w = Math.min(T, W - x0), h = Math.min(T, H - y0);
    this.buffers.forEach(({ arr, bpp }, b) => {
      for (let y = 0; y < h; y++) arr.set(data[b].subarray(y * w * bpp, (y + 1) * w * bpp), ((y0 + y) * W + x0) * bpp);
    });
    return { x: x0, y: y0, w, h };
  }
  // Call before writing pixels in the rect.
  touchRect(x0, y0, x1, y1) {
    const e = this.cur; if (!e) return;
    const T = this.T;
    const tx0 = Math.max(0, (x0 / T) | 0), ty0 = Math.max(0, (y0 / T) | 0);
    const tx1 = Math.min(this.tw - 1, (x1 / T) | 0), ty1 = Math.min(this.th - 1, (y1 / T) | 0);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const k = ty * this.tw + tx;
      if (e.tiles.has(k)) continue;
      const d = this.copyTile(tx, ty);
      const b = d.reduce((s, a) => s + a.byteLength, 0);
      e.tiles.set(k, d); e.bytes += b; this.bytes += b;
    }
  }
  trim() {
    while (this.undoStack.length > 1 && (this.undoStack.length > this.maxSteps || this.bytes > this.maxBytes)) {
      const e = this.undoStack.shift(); this.bytes -= e.bytes;
    }
  }
  swap(from, to, getState) {
    const e = from.pop(); if (!e) return null;
    const rects = [];
    const swapped = { label: e.label, thumb: e.thumb, state: getState(), tiles: new Map(), bytes: e.bytes };
    for (const [k, data] of e.tiles) {
      const tx = k % this.tw, ty = (k / this.tw) | 0;
      swapped.tiles.set(k, this.copyTile(tx, ty));
      rects.push(this.pasteTile(tx, ty, data));
    }
    to.push(swapped);
    this.cur = null;
    return { state: e.state, rects, label: e.label };
  }
  undo(getState) { return this.swap(this.undoStack, this.redoStack, getState); }
  redo(getState) { return this.swap(this.redoStack, this.undoStack, getState); }
  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }
}
