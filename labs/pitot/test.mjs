import assert from 'node:assert/strict';
import { Flight } from './physics.js';
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01);
for (let m = 0; m <= 5; m++) {
  for (const d of [-1, 0, 1]) {
    const f = new Flight(m);
    f.dir = d;
    for (let k = 0; k < 300; k++) f.advance(0.1);
    const q = f.read();
    near(q.altitude, q.trap ? 3000 : 3000 + d * 300);
    near(f.vsi, q.trap ? 0 : d * 600);
    if (m === 2 && d) assert.ok((q.ias - 100) * d > 0);
    if (m === 3 && d) assert.ok((q.ias - 100) * d < 0);
    if (m === 4 || m === 5 || !m) near(q.ias, 100);
    if (m === 1) near(q.ias, 0);
    f.v = 130;
    if (q.sealed || m === 1) near(f.read().ias, q.ias);
    else assert.ok(f.read().ias > q.ias);
    f.toggle();
    assert.ok(f.read().altitude > f.h);
  }
}
console.log('All 18 pressure and motion comparisons passed');
