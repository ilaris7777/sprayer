// Timelapse to video: a title card, the replay, a held final frame. Recorded
// in real time from a canvas with MediaRecorder (WebM).
const TITLE_S = 2.4, HOLD_S = 2.6;
export const VIDEO_SIZES = { 720: [1280, 720], 1080: [1920, 1080] };

export function webmType() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const t of ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) if (MediaRecorder.isTypeSupported(t)) return t;
  return null;
}
export const exportSeconds = (rep, speed) => TITLE_S + rep.total / speed + HOLD_S;

const fmtDay = (t) => new Date(t).toLocaleDateString('fi-FI', { day: 'numeric', month: 'long', year: 'numeric' });

// one frame: phase 'title' | 'play' | 'hold', k = 0..1 within the phase
export function drawFrame(g, W, H, src, info, phase, k) {
  const u = H / 720;
  g.fillStyle = '#0d0d10'; g.fillRect(0, 0, W, H);
  // the wall, fitted to the width and letterboxed
  const ww = W, wh = W * src.height / src.width, wy = (H - wh) / 2;
  const showWall = phase !== 'title' || k > 0.55;
  if (showWall) {
    g.save();
    g.globalAlpha = phase === 'title' ? Math.min(1, (k - 0.55) / 0.45) : 1;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, wy, ww, wh);
    g.restore();
    // bars: caption left, speed right, a thin progress line
    g.fillStyle = '#ffffffd0'; g.font = `600 ${Math.round(20 * u)}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textBaseline = 'middle';
    const by = wy + wh + (H - wy - wh) / 2;
    g.textAlign = 'left'; g.fillText(`${info.tag ? info.tag.toUpperCase() + '  ·  ' : ''}${info.wall}`, 24 * u, by);
    g.textAlign = 'right'; g.fillStyle = '#ffffff90'; g.fillText(phase === 'hold' ? fmtDay(info.date) : `AIKAKUVAUS ${info.speed}×`, W - 24 * u, by);
    g.textAlign = 'left'; g.font = `${Math.round(18 * u)}px Bungee, Impact, sans-serif`; g.fillStyle = '#f1eee6';
    g.fillText('SPRAYER', 24 * u, wy / 2); const sw = g.measureText('SPRAYER ').width; g.fillStyle = '#ff2d95'; g.fillText('6500', 24 * u + sw, wy / 2);
    g.fillStyle = '#ffffff22'; g.fillRect(0, wy + wh, W, Math.max(2, 3 * u));
    g.fillStyle = '#ff2d95'; g.fillRect(0, wy + wh, W * (phase === 'title' ? 0 : phase === 'hold' ? 1 : info.progress), Math.max(2, 3 * u));
  }
  if (phase === 'title' || phase === 'hold') {
    // title: big tag, wall and date; fades out into the wall. Hold: the tag stamps back in.
    const a = phase === 'title' ? (k < 0.6 ? Math.min(1, k / 0.15) : Math.max(0, 1 - (k - 0.6) / 0.4)) : Math.min(1, Math.max(0, (k - 0.2) / 0.3));
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    if (phase === 'hold') { const gr = g.createLinearGradient(0, H * 0.45, 0, H); gr.addColorStop(0, '#0000'); gr.addColorStop(1, '#000c'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    else { const gr = g.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.5, W * 0.7); gr.addColorStop(0, '#2a1a26'); gr.addColorStop(1, '#0d0d10'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    const tag = (info.tag || info.title || 'Oma seinä').toUpperCase();
    const cy = phase === 'hold' ? H * 0.76 : H * 0.46;
    let fs = Math.round((phase === 'hold' ? 70 : 120) * u);
    g.font = `${fs}px Bungee, Impact, sans-serif`;
    while (g.measureText(tag).width > W * 0.84 && fs > 20) { fs -= 4; g.font = `${fs}px Bungee, Impact, sans-serif`; }
    const s = phase === 'title' ? 1.06 - 0.06 * Math.min(1, k / 0.5) : 1;
    g.translate(W / 2, cy); g.scale(s, s); g.rotate(-0.035);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#000'; g.fillText(tag, fs * 0.06, fs * 0.06);
    g.fillStyle = '#ff2d95'; g.fillText(tag, fs * 0.03, fs * 0.03);
    g.fillStyle = '#f1eee6'; g.fillText(tag, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (phase === 'title') {
      g.textAlign = 'center'; g.fillStyle = '#ffffffc0'; g.font = `600 ${Math.round(30 * u)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      g.fillText(`${info.wall}  ·  ${fmtDay(info.date)}`, W / 2, cy + fs * 0.85);
      g.fillStyle = '#ff2d95'; g.fillRect(W / 2 - 40 * u, cy + fs * 0.85 + 30 * u, 80 * u, 4 * u);
      g.fillStyle = '#ffffff70'; g.font = `600 ${Math.round(20 * u)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      g.fillText(`AIKAKUVAUS ${info.speed}×`, W / 2, cy + fs * 0.85 + 62 * u);
    }
    g.restore();
  }
}

// Record the whole replay. rep is restarted. onProgress(0..1); signal.cancelled stops it.
export async function recordVideo(rep, { size = 720, speed = 16, info, onProgress, signal = {} } = {}) {
  const type = webmType();
  if (!type) throw new Error('webm');
  const [W, H] = VIDEO_SIZES[size] || VIDEO_SIZES[720];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  try { await document.fonts?.ready; } catch { /* fonts optional */ }
  rep.restart(); rep.render();
  const inf = { ...info, speed, progress: 0 };
  drawFrame(g, W, H, rep.cv, inf, 'title', 0);
  const stream = cv.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: size >= 1080 ? 10e6 : 6e6 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise((res) => { rec.onstop = res; });
  rec.start(500);
  const total = exportSeconds(rep, speed);
  await new Promise((resolve) => {
    let phase = 'title', t0 = performance.now(), last = t0;
    const frame = (now) => {
      if (signal.cancelled) return resolve();
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const el = (now - t0) / 1000;
      if (phase === 'title') {
        drawFrame(g, W, H, rep.cv, inf, 'title', Math.min(1, el / TITLE_S));
        if (el >= TITLE_S) { phase = 'play'; t0 = now; }
      } else if (phase === 'play') {
        rep.step(dt * speed, 24); rep.render();
        inf.progress = rep.progress;
        drawFrame(g, W, H, rep.cv, inf, 'play', inf.progress);
        if (rep.done) { phase = 'hold'; t0 = now; }
      } else {
        drawFrame(g, W, H, rep.cv, inf, 'hold', Math.min(1, el / HOLD_S));
        if (el >= HOLD_S) return resolve();
      }
      onProgress?.(phase === 'title' ? el / total : phase === 'play' ? (TITLE_S + rep.T / speed) / total : (total - HOLD_S + el) / total);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  rec.stop(); stream.getTracks().forEach((t) => t.stop());
  await stopped;
  if (signal.cancelled) return null;
  return new Blob(chunks, { type: 'video/webm' });
}
