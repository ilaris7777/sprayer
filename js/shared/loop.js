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
    const cap = getCap();
    if (!cap || now - lastDraw >= 1000 / cap - 1) { draw(now, now - lastDraw); lastDraw = now; }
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
