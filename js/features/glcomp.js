// Feature 'glcomp': optional WebGL2 compositor (js/render/gl-compositor.js).
// Setting "Näytönohjain (WebGL2)" in Asetukset: auto (default: on when WebGL2 runs on a real graphics card,
// not a software rasteriser, and the self-test matches the CPU path), päällä (also software / failed self-test), pois. Any GL error or a lost context falls back to the CPU compositor.
// Hook: app.compositeDirty asks app.gpu first; when it composites, view.comp is the WebGL canvas.
import { GLCompositor, testEngine, diffStats } from '../render/gl-compositor.js';
import { compositeRegion } from '../render/compositor.js';

const MODES = [['auto', 'Automaattinen'], ['on', 'Päällä'], ['off', 'Pois']];

function selfTest1(gc, night) {
  const eng = testEngine(160, 96, 6, night), cpu = new Uint8ClampedArray(eng.W * eng.H * 4);
  compositeRegion(eng, cpu, 0, 0, eng.W, eng.H);
  gc.composite(eng, null);
  const d = diffStats(cpu, gc.read());
  gc.invalidateWall();
  return d;
}
// the day wall and a night wall (warm/cool lamp tint on the paint)
export function selfTest(gc) {
  const a = selfTest1(gc, false), b = selfTest1(gc, true);
  const d = { mean: Math.max(a.mean, b.mean), max: Math.max(a.max, b.max), big: Math.max(a.big, b.big) };
  return { ...d, ok: d.mean < 2 && d.big < 0.01 };
}

function createGpu(app) {
  const gpu = {
    on: false, gc: null, reason: '', test: null,
    mode() { return app.settings.gpu || 'auto'; },
    // try to switch on per the setting; returns the status text
    apply() {
      const mode = this.mode();
      if (mode === 'off') { this.disable('pois päältä asetuksista'); return; }
      if (this.on) return;
      try {
        if (!this.gc || this.gc.lost) {
          this.gc = new GLCompositor();
          this.gc.onLost = () => { this.disable('näytönohjaimen yhteys katkesi'); };
          this.gc.onRestored = () => { if (this.mode() !== 'off') this.apply(); };
        }
        if (this.gc.software && mode === 'auto') { this.disable('ei näytönohjainta, vain ohjelmistorenderöinti'); return; }
        if (!this.test) this.test = selfTest(this.gc);
        if (!this.test.ok && mode === 'auto') { this.disable(`itsetesti ei täsmännyt (ero ${this.test.mean.toFixed(2)})`); return; }
        this.on = true; this.reason = ''; app.fullRedraw = true; app.emit('gpu');
      } catch (e) { console.warn('glcomp', e); this.disable(e.message); }
    },
    disable(reason) {
      const was = this.on;
      this.on = false; this.reason = reason;
      const v = app.viewer;
      if (v && v.cpuComp && v.comp !== v.cpuComp) v.comp = v.cpuComp; // back to the 2D canvas the view made
      if (was) { app.fullRedraw = true; app.emit('gpu'); }
    },
    // called from app.compositeDirty; false = let the CPU path run
    compositeDirty(app) {
      const eng = app.eng, v = app.viewer;
      try {
        const full = app.fullRedraw || !this.gc.matches(eng);
        let rects = null;
        if (full) { app.fullRedraw = false; eng.resetDirty(); }
        else { rects = eng.takeDirtyRects(); if (!rects.length) return false; }
        this.gc.composite(eng, rects);
        if (v && v.comp !== this.gc.canvas) { v.cpuComp = v.comp; v.comp = this.gc.canvas; }
        return true;
      } catch (e) {
        console.warn('glcomp: takaisin suorittimelle', e);
        this.disable('virhe: ' + e.message);
        return null;
      }
    },
    status() { return this.on ? 'Nyt käytössä: näytönohjain' : `Nyt käytössä: suoritin${this.reason ? ' (' + this.reason + ')' : ''}`; },
  };
  return gpu;
}

function settingsUI(app, gpu) {
  const dlg = document.getElementById('dlgSettings'); if (!dlg) return;
  const row = dlg.querySelector('.row.end'); if (!row) return;
  const lab = document.createElement('label'); lab.className = 'field';
  lab.append('Näytönohjain (WebGL2) ');
  const sel = document.createElement('select'); sel.id = 'setGpu';
  for (const [v, t] of MODES) { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.append(o); }
  const small = document.createElement('small'); small.id = 'setGpuInfo';
  lab.append(sel, small);
  row.before(lab);
  const refresh = () => { sel.value = gpu.mode(); small.textContent = gpu.status(); };
  sel.onchange = () => { app.setSetting('gpu', sel.value); gpu.disable(''); gpu.apply(); refresh(); };
  app.on((w) => { if (w === 'gpu') refresh(); });
  dlg.addEventListener('toggle', refresh); new MutationObserver(refresh).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  refresh();
}

export default {
  id: 'glcomp',
  init(app, view) {
    const gpu = createGpu(app);
    app.gpu = gpu;
    gpu.apply();
    settingsUI(app, gpu);
  },
};
