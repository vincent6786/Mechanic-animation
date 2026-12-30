// Governor oil for the two propeller labs: fluid runs, oil in the pump teeth and light at the open port.
import * as T from 'three';
import { Streams, Pockets } from '../../kit/index.js';

// Blender millimetres (x, y, z). The runs lie on the front of each passage, so the cut parts stay visible.
const GX = -336,
  PORT = -96;
const lines = {
  supply: [
    [-452, -16, -168], [-398, -16, -168], [-362, -18, -167], [GX - 4, -28, -152], [GX + 12, -30, -128],
    [GX + 20, -30, -108], [GX + 40, -26, PORT],
  ],
  hub: [
    [GX + 40, -26, PORT], [-207, -17, PORT], [-162, -17, PORT], [-145, -17, -89], [-139, -17, -72],
    [-139, -17, -31], [-133, -17, -9], [-111, -17, 0],
  ],
  shaft: [[-111, -17, 0], [-90, -30, 0], [-40, -41, 0], [80, -41, 0], [102, -41, 0], [110, -41, 0]],
  drain: [
    [GX + 40, -26, PORT], [GX + 24, -30, -88], [GX + 17, -30, -68], [GX - 2, -26, -48], [-361, -13, -43],
    [-497, -13, -43], [-534, -13, -43], [-549, -13, -50], [-555, -13, -67], [-555, -13, -266],
    [-548, -13, -284], [-530, -13, -291], [-476, -13, -291],
  ],
};
const oil = { type: 'liquid', color: 0xffa51f, core: 0xfff2c8, grow: 2, period: 1.6 },
  back = { ...oil, color: 0x2fe0b6, core: 0xe9fff9 };

// flows(state) gives a strength for each path, and the sign of hub gives its direction.
// extra adds paths of one lab. shown(kind) lets a view hide a path.
export function governorOil(root, flows, extra = {}) {
  const all = { ...lines, ...extra },
    shares = Object.keys(all),
    markers = [];
  // The arrow markers of the model give the streams their place in the views. The arrows are removed.
  root.traverse((o) => o.userData.drive === 'flow' && markers.push(o));
  markers.forEach((o, i) => (o.userData.path = shares[i % shares.length]));
  const paths = Object.fromEntries(shares.map((k) => [k, { points: all[k], kind: k }]));
  const streams = new Streams(root, { paths }, (kind) => (kind === 'drain' ? back : oil));
  for (const o of markers) o.removeFromParent();
  const gears = [1, 2].map(
    (i) =>
      new Pockets(root.getObjectByName('Pump_gear_' + i), {
        teeth: 14,
        tip: 33,
        root: 24,
        depth: 21,
        phase: (Math.PI * (i - 1)) / 14,
        from: 270,
        to: 90,
        turn: i === 1 ? 1 : -1,
      }),
  );
  const glow = new T.Mesh(
    new T.BoxGeometry(0.07, 1, 0.004),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  );
  glow.userData.stream = 'port';
  root.add(glow);
  let time = 0;
  return function move(state, dt, shown) {
    const level = flows(state);
    time += dt;
    streams.update(time, (kind) => (shown(kind) ? level[kind === 'shaft' ? 'hub' : kind] : 0));
    // Draining oil in the shared passage is return oil.
    for (const key of ['hub', 'shaft']) streams.tint(key, level.hub < 0 ? back.color : oil.color);
    for (const g of gears) {
      g.mesh.visible = !state.stopped;
      if (g.mesh.visible) g.update();
    }
    const up = 0.06 * Math.sin((15 * Math.PI) / 180) * state.signal;
    glow.visible = shown('hub') && !!level.hub && Math.abs(up) > 0.001;
    glow.scale.y = Math.abs(up);
    glow.position.set(GX / 1000, PORT / 1000 - Math.sign(up) * 0.0085 + up / 2, 0.027);
    glow.material.color.set(up > 0 ? oil.color : back.color);
    glow.material.opacity = 0.75 * Math.min(1, Math.abs(state.signal) * 2);
  };
}
