const K = (0.5 * 1.225 * (1852 / 3600) ** 2) / 100;
export const pressure = (h) => 1013.25 * (1 - h / 145442.16) ** 5.25588;
const elevation = (p) => 145442.16 * (1 - (p / 1013.25) ** (1 / 5.25588));
export class Flight {
  constructor(mode = 0) {
    this.h = 3000;
    this.v = 100;
    this.dir = 0;
    this.rate = 600;
    this.vsi = 0;
    this.fail(mode);
  }
  fail(mode) {
    this.mode = mode;
    this.alt = false;
    this.ref = this.h;
    this.speed = this.v;
    this.holdS = pressure(this.h);
    this.holdP = this.holdS + K * this.v ** 2;
  }
  toggle() {
    if (this.alt) this.holdS = this.read().ps;
    this.alt = !this.alt;
  }
  read() {
    const m = this.mode,
      p = pressure(this.h),
      sealed = m === 2 || m === 4,
      blocked = m === 3 || m === 4;
    const pt = sealed ? this.holdP : m === 1 ? p : p + K * this.v ** 2;
    const ps = this.alt ? p - 1 : blocked ? this.holdS : p;
    const q = pt - ps;
    return {
      pt,
      ps,
      q,
      ias: Math.sqrt(Math.max(0, q) / K),
      altitude: elevation(ps),
      adc: m === 5,
      sealed,
      blocked,
      trap: blocked && !this.alt,
    };
  }
  advance(dt) {
    const a = this.read().altitude;
    this.h = Math.min(6000, Math.max(1000, this.h + (this.rate * this.dir * dt) / 60));
    if (this.h === 1000 || this.h === 6000) this.dir = 0;
    const b = this.read().altitude;
    if (dt > 0) this.vsi += (((b - a) * 60) / dt - this.vsi) * (1 - Math.exp(-dt / 1.6));
  }
}
