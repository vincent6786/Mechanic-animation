// The Hangar and the thermal lesson use the explorer's heater geometry,
// hose end stations and ventilation assembly in the same aircraft frame.
import { Group, Vector3, CatmullRomCurve3 } from 'three';
import { group, materials } from '../constant-speed/workshop.js';
import { exhaust, pack } from '../compartment/installation.js';
import { heaterRoutes, ventilation } from './ventilation.js';

export function cabinInstallation(includePipes = false) {
  const assembly = new Group();
  const bay = group(assembly, 0, 1.15, 1.061);
  bay.scale.setScalar(0.001);
  const routes = heaterRoutes(bay.position);
  const finishes = materials();
  for (const [key, base, color] of [
    ['dryer', 'polymer', 0xb44325], ['braid', 'rubber', 0x572720],
    ['hot', 'steel', 0x997659], ['redbraid', 'rubber', 0xb44b31],
  ]) {
    finishes[key] = finishes[base].clone();
    finishes[key].color.setHex(color);
  }
  const groups = {};
  const gas = [];
  exhaust(finishes, (key) => (groups[key] ??= group(bay)), (kind, points) => {
    routes.trace(kind, points);
    if (includePipes && kind.startsWith('out'))
      gas.push(new CatmullRomCurve3(points.map(([x,y,z]) => new Vector3(x,y,z).addScaledVector(bay.position,1000))));
  });
  for (const [id, g] of Object.entries(groups)) {
    if (['scat', 'heater', 'muffler'].includes(id) || (includePipes && id === 'pipes')) pack(g);
    else g.removeFromParent();
  }

  return { assembly, bay, groups, gas, model: ventilation(assembly, routes.paths) };
}
