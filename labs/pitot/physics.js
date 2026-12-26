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
    // Which openings are blocked. The presets use both pitot openings together, except "inlet only".
    this.inlet = [1, 2, 4].includes(mode);
    this.drain = [2, 4].includes(mode);
    this.port = [3, 4].includes(mode);
    this.alt = false;
    this.ref = this.h;
    this.speed = this.v;
    this.holdS = pressure(this.h);
    this.holdP = this.holdS + K * this.v ** 2;
  }
  // Blocks or clears single openings. A line traps its pressure at the moment it closes.
  block(change) {
    const now = this.read(),
      was = this.inlet && this.drain,
      port = this.port;
    Object.assign(this, change);
    const sealed = this.inlet && this.drain;
    if (sealed && !was) this.holdP = now.pt;
    if (this.port && !port) this.holdS = pressure(this.h);
    if ((sealed && !was) || (this.port && !port)) {
      this.ref = this.h;
      this.speed = this.v;
    }
    const key = +this.inlet + 2 * +this.drain + 4 * +this.port;
    // -1 is a combination that has no preset button. A drain blocked alone changes nothing.
    this.mode = this.mode === 5 ? 5 : ({ 0: 0, 2: 0, 1: 1, 3: 2, 4: 3, 6: 3, 7: 4 }[key] ?? -1);
  }
  toggle() {
    if (this.alt) this.holdS = this.read().ps;
    this.alt = !this.alt;
  }
  read() {
    const m = this.mode,
      p = pressure(this.h),
      sealed = this.inlet && this.drain,
      blocked = this.port;
    const pt = sealed ? this.holdP : this.inlet ? p : p + K * this.v ** 2;
    const ps = this.alt ? p - 1 : blocked ? this.holdS : p;
    const q = pt - ps;
    return {
      pt,
      ps,
      outside: p,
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
