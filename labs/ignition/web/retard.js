// The second contact of the left magneto, the retard breaker. Only the left one has it (Slick 4347), the right one is a
// plain Slick 4370. The SlickSTART box connects it during the start. Drawn below the cam, as the main contact is drawn
// above it. Positions are those of model/assembly.py in mm: x to the right, y away from the viewer, z up. Schematic.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const P = (x, y, z) => new T.Vector3(x, z, -y).multiplyScalar(0.001);
const paint = (name, color, metalness, roughness) =>
  Object.assign(new T.MeshStandardMaterial({ color, metalness, roughness }), { name });
export function retardContact() {
  const steel = paint('Rim', 0xa8bfcc, 0.68, 0.25),
    post = paint('Steel', 0x8b98a2, 0.8, 0.35),
    dark = paint('Graphite', 0x23282d, 0.3, 0.5),
    brass = paint('Brass', 0xc79a45, 0.85, 0.3),
    wire = paint('Booster', 0xa692f0, 0.2, 0.35);
  wire.emissive.set(0xa692f0);
  wire.emissiveIntensity = 0;
  const part = (role, drive) => {
    const g = new T.Group();
    g.userData = { layer: '42  Magneto section', role, only: 'L', ...(drive && { drive }) };
    return g;
  };
  const add = (g, shape, finish, x, y, z) => {
    const m = new T.Mesh(shape, finish);
    m.position.copy(P(x, y, z));
    g.add(m);
    return m;
  };
  const box = (x, y, z, r) => new RoundedBoxGeometry(x / 1000, z / 1000, y / 1000, 3, r / 1000);
  const rod = (r, h) => new T.CylinderGeometry(r / 1000, r / 1000, h / 1000, 32);
  const hose = (g, r, points) =>
    add(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => P(...p))), 48, r / 1000, 12), wire, 0, 0, 0);
  // The arm turns about its bolt. The follower sits later on the turn of the cam than the one above.
  const arm = part('late', 'late');
  arm.position.copy(P(-75, -21, -96));
  add(arm, box(164, 15, 12, 4), steel, 75, 0, 0);
  add(arm, box(15, 16, 20, 4), dark, 99, 0, 13);
  add(arm, rod(10, 8), brass, 143, 0, 9);
  add(arm, rod(9, 9), dark, 0, -8, 0).rotation.x = Math.PI / 2;
  const rest = part('late');
  add(rest, box(15, 10, 92, 4), post, 91, -6, -107);
  add(rest, box(45, 30, 13, 3), steel, 79, -16, -66);
  add(rest, rod(10, 11), brass, 68, -21, -77.5);
  const lead = part('boost');
  hose(lead, 5, [
    [-75, -24, -98],
    [-52, -24, -116],
    [0, -24, -122],
    [42, -22, -134],
    [58, -18, -152],
  ]);
  add(lead, new T.CylinderGeometry(0.015, 0.015, 0.045, 6), brass, 58, -21, -156).rotation.x = Math.PI / 2;
  return { parts: [arm, rest, lead], light: (on) => (wire.emissiveIntensity = on ? 0.9 : 0) };
}
