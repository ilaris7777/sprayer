// Fixed-timestep simulation (240 Hz) decoupled from drawing; optional fps cap.
export const SIM_HZ = 240;
export function startLoop({ tick, draw, getCap }) {
  const dt = 1 / SIM_HZ;
  let simT = performance.now(), lastDraw = 0;
  const deltas = []; let hz = 60;
  let lastRaf = 0;
  function frame(now) {
    if (lastRaf) { deltas.push(now - lastRaf); if (deltas.length > 90) deltas.shift(); }
    lastRaf = now;
    if (now - simT > 250) simT = now - 250; // avoid spiral after a stall
    while (simT + dt * 1000 <= now) { simT += dt * 1000; tick(dt, simT); }
    // a limit is kept as an average: 60 on a 144 Hz screen is 60 pictures a second, not every third refresh (48)
    const cap = getCap(), gap = cap ? 1000 / cap : 0;
    if (!gap || now - lastDraw >= gap - 1) { draw(now, now - lastDraw); lastDraw = gap && now - lastDraw < gap * 2 ? Math.min(now, lastDraw + gap) : now; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {
    get displayHz() {
      if (deltas.length < 20) return hz;
      const s = [...deltas].sort((a, b) => a - b); hz = Math.round(1000 / s[s.length >> 1]); return hz;
    },
  };
}
