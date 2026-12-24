// Sound: quiet procedural lo-fi boom-bap beats and quiet painting sounds.
// Everything is synthesised with Web Audio at runtime: no audio files, no
// samples, nothing downloaded. Spray hiss follows the cap like a real nozzle:
// fat caps roar lower and louder, skinny caps hiss high and thin, needle caps
// spit, a can running out sputters. Rollers rumble and tack, brushes swish,
// a shaken can rattles.
import { dialCap } from '../data/caps.js';

export const AUDIO_DEFAULTS = { master: 70, music: 40, sfx: 55, musicOn: true, sfxOn: true };
// absolute ceilings: even at 100 % both stay quiet background layers
const MUSIC_MAX = 0.16, SFX_MAX = 0.22;

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Four original tracks: chord loops (bass note + voicing), tempo and a drum feel.
export const TRACKS = [
  { name: 'Hidas aamu', bpm: 74, swing: 0.58, chords: [[43, [58, 62, 65, 69]], [48, [58, 64, 67, 69]], [41, [57, 60, 64, 67]], [50, [53, 57, 60, 64]]], kick: [0, 7, 10], ghost: [14] },
  { name: 'Betoni sataa', bpm: 80, swing: 0.6, chords: [[45, [60, 64, 67, 71]], [41, [57, 60, 64, 69]], [40, [55, 59, 62, 67]], [38, [53, 57, 60, 64]]], kick: [0, 6, 10], ghost: [3] },
  { name: 'Pakkaspiece', bpm: 72, swing: 0.56, chords: [[39, [55, 58, 62, 65]], [48, [55, 58, 62, 63]], [44, [55, 60, 63, 67]], [46, [53, 56, 60, 63]]], kick: [0, 8, 11], ghost: [15] },
  { name: 'Iltavalot', bpm: 84, swing: 0.62, chords: [[36, [55, 59, 62, 64]], [45, [55, 60, 64, 67]], [38, [53, 57, 60, 64]], [43, [53, 59, 64, 65]]], kick: [0, 7, 9], ghost: [13] },
];

export function createAudio(app) {
  let ctx = null, master, musicBus, sfxBus, noiseBuf, brownBuf;
  let musicOn = false, trackI = Math.floor(Math.random() * TRACKS.length), bar = 0, step = 0, nextT = 0, timer = null;
  let spray = null, wet = null, rattleT = 0, lastFrame = 0;
  const S = () => ({ ...AUDIO_DEFAULTS, ...(app.settings.audio || {}) });

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    musicBus = ctx.createGain();
    const lofi = ctx.createBiquadFilter(); lofi.type = 'lowpass'; lofi.frequency.value = 5200; lofi.Q.value = 0.3;
    musicBus.connect(lofi); lofi.connect(master);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    // noise buffers: white and brown
    const n = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); const w = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    brownBuf = ctx.createBuffer(1, n, ctx.sampleRate); const b = brownBuf.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    applyVolumes();
    buildSpray(); buildWet(); buildVinyl();
    requestAnimationFrame(frame);
    return true;
  }
  function applyVolumes() {
    if (!ctx) return;
    const s = S(), t = ctx.currentTime;
    master.gain.setTargetAtTime(s.master / 100, t, 0.05);
    musicBus.gain.setTargetAtTime(s.musicOn ? (s.music / 100) * MUSIC_MAX : 0, t, 0.3);
    sfxBus.gain.setTargetAtTime(s.sfxOn ? (s.sfx / 100) * SFX_MAX : 0, t, 0.05);
    if (s.musicOn && !musicOn) startMusic(); else if (!s.musicOn && musicOn) stopMusic();
  }
  // browsers allow sound only after a user gesture
  function unlock() { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); applyVolumes(); }
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });

  // ---------- music ----------
  function noise(t, dur, { type = 'highpass', f = 7000, q = 0.7, g = 0.3, a = 0.002, d = dur, dest = musicBus } = {}) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const gn = ctx.createGain(); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + a); gn.gain.exponentialRampToValueAtTime(0.0008, t + d);
    src.connect(fl); fl.connect(gn); gn.connect(dest); src.start(t, Math.random() * 1.5); src.stop(t + d + 0.05);
  }
  function kick(t, v = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.13);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.95 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.45);
    noise(t, 0.02, { type: 'lowpass', f: 2500, g: 0.12 * v });
  }
  function snare(t, v = 1) {
    noise(t, 0.2, { type: 'bandpass', f: 1700, q: 0.7, g: 0.5 * v, d: 0.2 });
    noise(t, 0.09, { type: 'highpass', f: 4200, g: 0.12 * v, d: 0.09 });
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    g.gain.setValueAtTime(0.28 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.14);
  }
  function hat(t, v = 1, open = false) { noise(t, open ? 0.22 : 0.045, { type: 'highpass', f: 7500, g: 0.13 * v, d: open ? 0.22 : 0.045 }); }
  // an electric-piano-like voice: sine + soft overtone, slow tape wobble
  function keys(t, notes, dur, v = 1) {
    notes.forEach((m, i) => {
      const tt = t + i * 0.018 + Math.random() * 0.01;
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.frequency.value = mtof(m); o2.frequency.value = mtof(m) * 2.0;
      const wob = ctx.createOscillator(), wg = ctx.createGain(); wob.frequency.value = 0.35 + Math.random() * 0.1; wg.gain.value = 5; wob.connect(wg); wg.connect(o.detune); wg.connect(o2.detune);
      lp.type = 'lowpass'; lp.frequency.value = 1500;
      g2.gain.value = 0.18;
      const pk = 0.11 * v;
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(pk, tt + 0.012); g.gain.exponentialRampToValueAtTime(pk * 0.45, tt + 0.6); g.gain.setTargetAtTime(0.0001, tt + dur, 0.25);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(lp); lp.connect(musicBus);
      const end = tt + dur + 1.4; [o, o2, wob].forEach((x) => { x.start(tt); x.stop(end); });
    });
  }
  function bass(t, m, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = mtof(m);
    lp.type = 'lowpass'; lp.frequency.value = 320;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.42, t + 0.02); g.gain.setTargetAtTime(0.0001, t + dur * 0.85, 0.08);
    o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.5);
  }
  let vinylG = null;
  function buildVinyl() {
    const src = ctx.createBufferSource(); src.buffer = brownBuf; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2400; hp.Q.value = 0.4;
    vinylG = ctx.createGain(); vinylG.gain.value = 0;
    src.connect(hp); hp.connect(vinylG); vinylG.connect(musicBus); src.start();
  }
  function crackle(t) { noise(t, 0.006, { type: 'highpass', f: 3000, g: 0.05 + Math.random() * 0.08, d: 0.006 }); }

  function schedule() {
    const tr = TRACKS[trackI], sp = 60 / tr.bpm / 4; // one 16th
    while (nextT < ctx.currentTime + 0.25) {
      const s = step % 16, swingD = s % 2 ? (tr.swing - 0.5) * 2 * sp : 0, t = nextT + swingD;
      const chord = tr.chords[Math.floor(bar / 1) % tr.chords.length];
      const intro = bar < 2, sparse = bar % 16 >= 14; // a breather every 16 bars
      if (s === 0) { keys(t, chord[1], sp * 15, 0.9); bass(t, chord[0], sp * 6); }
      if (s === 10 && !intro) bass(t, chord[0] + (bar % 2 ? 7 : 0), sp * 4);
      if (s === 7 && bar % 2 === 1) keys(t, chord[1].slice(1), sp * 6, 0.45);
      if (!intro && !sparse) {
        if (tr.kick.includes(s)) kick(t, s === 0 ? 1 : 0.8);
        if (tr.ghost.includes(s) && bar % 4 === 3) kick(t, 0.45);
        if (s === 4 || s === 12) snare(t, 0.9 + Math.random() * 0.1);
        if (s % 2 === 0) hat(t, (s % 4 === 0 ? 0.9 : 0.6) * (0.8 + Math.random() * 0.3), s === 14 && bar % 4 === 3);
      } else if (sparse && s % 4 === 0) hat(t, 0.4);
      if (Math.random() < 0.05) crackle(t + Math.random() * sp);
      nextT += sp; step++;
      if (step % 16 === 0) { bar++; if (bar >= 32) { bar = 0; trackI = (trackI + 1) % TRACKS.length; app.emit?.('audioTrack'); } }
    }
  }
  function startMusic() {
    musicOn = true; bar = 0; step = 0; nextT = ctx.currentTime + 0.3;
    if (vinylG) vinylG.gain.setTargetAtTime(0.035, ctx.currentTime, 0.5);
    clearInterval(timer); timer = setInterval(() => { if (ctx.state === 'running') schedule(); }, 60);
    app.emit?.('audioTrack');
  }
  function stopMusic() { musicOn = false; clearInterval(timer); timer = null; if (vinylG) vinylG.gain.setTargetAtTime(0, ctx.currentTime, 0.2); }
  function nextTrack() { if (!ctx) return; trackI = (trackI + 1) % TRACKS.length; if (musicOn) { stopMusic(); startMusic(); } app.emit?.('audioTrack'); }

  // ---------- painting sounds ----------
  function buildSpray() {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 5000; bp.Q.value = 0.9; bp.gain.value = 9;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 11000;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(hp); hp.connect(bp); bp.connect(lp); lp.connect(g); g.connect(sfxBus); src.start();
    spray = { hp, bp, lp, g, on: false, lvl: 0 };
  }
  function buildWet() {
    const src = ctx.createBufferSource(); src.buffer = brownBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(lp); lp.connect(g); g.connect(sfxBus); src.start();
    const src2 = ctx.createBufferSource(); src2.buffer = noiseBuf; src2.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.6;
    const g2 = ctx.createGain(); g2.gain.value = 0;
    src2.connect(bp); bp.connect(g2); g2.connect(sfxBus); src2.start();
    wet = { lp, g, bp, g2, tackT: 0 };
  }
  // nozzle character: wider caps = lower, fuller roar; skinny = high thin hiss
  function capVoice(cap) {
    const c = cap?.dial && cap.dialN == null ? dialCap(app.settings.capDial ?? 3) : cap;
    const w = c ? c.maxW : 3;
    const f = Math.max(2300, Math.min(8200, 8600 - w * 700));
    const lvl = 0.38 + Math.min(1, (c ? c.flow : 1) / 3.5) * 0.62;
    const q = c && c.id === 'soft' ? 0.5 : c && c.id === 'needle' ? 2.2 : 0.9;
    return { f, lvl, q, hp: Math.max(700, f * 0.28), needle: c && c.id === 'needle' };
  }
  function engines() { const out = []; if (app.eng) out.push([app.eng, 1]); if (app.menuEng && app.overlay === 'menu') out.push([app.menuEng, 0.5]); return out; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime, pn = performance.now();
    lastFrame = pn;
    // spray sound removed (Ilari): the spray voice stays silent
    let best = null;
    if (false) for (const [e, k] of engines()) if (e.sfxT && pn - e.sfxT < 70) { const v = { cap: e.sfxCap, flow: e.sfxFlow, spit: e.sfxSpit, k }; if (!best || v.k > best.k) best = v; }
    const sp = spray;
    if (best) {
      const vc = capVoice(best.cap);
      sp.bp.frequency.setTargetAtTime(vc.f, t, 0.03); sp.hp.frequency.setTargetAtTime(vc.hp, t, 0.03); sp.bp.Q.setTargetAtTime(vc.q, t, 0.05);
      let lvl = vc.lvl * best.k * (0.45 + 0.55 * Math.min(1, best.flow ?? 1));
      if (best.spit || (best.flow ?? 1) < 0.25 || vc.needle) lvl *= 0.35 + Math.random() * (vc.needle ? 0.9 : 1.1); // sputter
      if (!sp.on) { sp.g.gain.cancelScheduledValues(t); sp.g.gain.setValueAtTime(sp.g.gain.value, t); sp.g.gain.linearRampToValueAtTime(lvl * 1.35, t + 0.012); sp.on = true; }
      sp.g.gain.setTargetAtTime(lvl, t + 0.015, 0.03);
    } else if (sp.on) { sp.g.gain.cancelScheduledValues(t); sp.g.gain.setTargetAtTime(0, t, 0.04); sp.on = false; }
    // roller and brush
    let w = null;
    for (const [e, k] of engines()) if (e.sfxWetT && pn - e.sfxWetT < 80) w = { tool: e.sfxWetTool, v: e.sfxWetV, k };
    if (w) {
      const a = Math.min(1, (w.v || 0) / 70) * w.k;
      if (w.tool === 'roller') {
        wet.g.gain.setTargetAtTime(0.55 * a, t, 0.05); wet.lp.frequency.setTargetAtTime(300 + a * 500, t, 0.05); wet.g2.gain.setTargetAtTime(0.06 * a, t, 0.05);
        wet.tackT -= 1 / 60; if (wet.tackT <= 0 && a > 0.05) { noise(t, 0.012, { type: 'bandpass', f: 900 + Math.random() * 700, q: 1.5, g: 0.12 * a, d: 0.012, dest: sfxBus }); wet.tackT = 0.03 + Math.random() * 0.08 / (0.3 + a); }
      } else { wet.g.gain.setTargetAtTime(0.05 * a, t, 0.05); wet.g2.gain.setTargetAtTime(0.16 * a, t, 0.05); wet.bp.frequency.setTargetAtTime(1200 + a * 900, t, 0.05); }
    } else { wet.g.gain.setTargetAtTime(0, t, 0.06); wet.g2.gain.setTargetAtTime(0, t, 0.06); }
    // shaking: the mixing ball clicks inside the can
    if (app.shaking) {
      rattleT -= 1 / 60;
      if (rattleT <= 0) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 2400 + Math.random() * 500;
        g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.035); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.05);
        noise(t, 0.03, { type: 'bandpass', f: 3500, q: 1.2, g: 0.18, d: 0.03, dest: sfxBus });
        noise(t, 0.09, { type: 'lowpass', f: 600, g: 0.1, d: 0.09, dest: sfxBus });
        rattleT = 0.11 + Math.random() * 0.03;
      }
    }
  }

  return {
    unlock, applyVolumes, nextTrack,
    // short UI sound through the sfx bus (volume and on/off follow the settings): fx((ctx, out) => { ... })
    fx(build) { if (!ctx || ctx.state !== 'running' || !S().sfxOn) return false; try { build(ctx, sfxBus); return true; } catch { return false; } },
    get trackName() { return TRACKS[trackI].name; },
    get trackNo() { return trackI + 1; },
    get running() { return !!ctx && ctx.state === 'running'; },
    set(k, v) { app.setSetting('audio', { ...S(), [k]: v }); applyVolumes(); },
    get settings() { return S(); },
  };
}
