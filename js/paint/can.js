import { CAN_ML, ML_PER_SEC_AT_FLOW1 } from '../data/paints.js';

// A spray can as a physical object: paint runs out, pressure sags during long
// bursts and near the end, unshaken paint sprays blotchy, caps can clog.
export class Can {
  constructor({ colorId, line = 'matte', capId = 'universal', fill = CAN_ML, shake = 0.35 } = {}) {
    this.colorId = colorId; this.line = line; this.capId = capId;
    this.fill = fill; this.shake = shake; this.sustain = 1;
    this.clogged = false; this.idle = 0; this.gap = 0; this.sprayTime = 0;
  }
  get frac() { return Math.max(0, this.fill / CAN_ML); }
  get empty() { return this.fill <= 0; }
  refill() { this.fill = CAN_ML; this.shake = 0.3; this.sustain = 1; this.clogged = false; }
  shakeTick(dt) { this.shake = Math.min(1, this.shake + dt * 0.55); }
  unclog() { this.clogged = false; }

  // Returns { flow, spit, gas } for one simulation tick.
  tick(dt, rng, { paint, cap, realism = 'aito', tempC = 18, spraying }) {
    const real = realism !== 'rento';
    if (!spraying) {
      this.sustain = Math.min(1, this.sustain + dt * 0.15);
      this.idle += dt; this.sprayTime = 0;
      this.shake = Math.max(0, this.shake - dt * 0.002);
      return { flow: 0, spit: 0, gas: false };
    }
    if (real && this.fill <= 0) { this.sprayTime += dt; return { flow: 0, spit: 0, gas: true }; }
    const frac = this.frac;
    let p = paint.pressure * (0.8 + 0.2 * frac);
    const temp = Math.min(1.15, Math.max(0.55, 1 + 0.02 * (tempC - 18)));
    this.sustain = Math.max(0.62, this.sustain - dt * 0.035);
    let flow = cap.flow * p * temp * this.sustain * (0.82 + 0.18 * this.shake);
    let spit = 0;
    if (this.sprayTime < 0.06) flow *= 1.35; // first burst
    if (real && frac < 0.1) {
      const s = 1 - frac / 0.1;
      flow *= 1 - 0.55 * s;
      if (this.gap > 0) { this.gap -= dt; flow *= 0.08; }
      else if (rng() < s * dt * 9) this.gap = 0.03 + rng() * 0.12 * s;
      if (rng() < s * dt * 7) spit++;
    }
    if (real && !this.clogged && rng() < (cap.clog || 0.5) * 0.004 * dt * (1.6 - this.shake) * (1 + Math.min(this.idle, 120) / 40)) this.clogged = true;
    if (this.clogged) { flow *= 0.16; if (rng() < dt * 4) spit++; }
    if (cap.spit && rng() < dt * cap.spit) spit++;
    if (real) this.fill = Math.max(0, this.fill - flow * ML_PER_SEC_AT_FLOW1 * dt);
    this.idle = 0; this.sprayTime += dt;
    return { flow, spit, gas: false };
  }
  toJSON() { return { colorId: this.colorId, line: this.line, capId: this.capId, fill: this.fill, shake: this.shake }; }
}
