// Hangar cutaway. Use the actual explorer assembly, including the two optional
// front ducts, and project its centre lines onto the Hangar camera.
import { Group, Vector3 } from 'three';
import { group, materials } from '../constant-speed/workshop.js';
import { exhaust, pack } from '../compartment/installation.js';
import { heaterRoutes, ventilation } from '../explorer/ventilation.js';
import { airControls, airState, tracks } from '../explorer/airpaths.js';
import { parts } from '../explorer/atlas.js';

export const station = (id) => new Vector3(...parts[id].point);

export function cabinPreview() {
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
  exhaust(finishes, (key) => (groups[key] ??= group(bay)), routes.trace);
  for (const [id, g] of Object.entries(groups)) {
    if (['scat', 'heater', 'muffler'].includes(id)) pack(g);
    else g.removeFromParent();
  }

  // Show a single flight example. The web page animates the paths without
  // running WebGL. The explorer has the individual controls.
  const state = { ...airControls(), cabinHeat: 1, defrost: 0.5, time: 0, airTrace: false };
  const flight = { live: true, wind: true };
  const active = airState(state, flight, true);
  const model = ventilation(assembly, routes.paths);
  model.draw(state, flight, { view: 'ventilation', layer: 1 }, { vents: true });
  const lines = [];
  function add(kind, points, circuit = kind) {
    if (points.length > 1) lines.push([parseInt(tracks[kind].slice(1), 16), points, circuit]);
  }
  for (const { key, kind, curve, length } of model.branches) {
    if (!active[key]) continue;
    const points = curve.getSpacedPoints(Math.max(2, Math.ceil(length / 36))).map((p) => p.multiplyScalar(0.001));
    if (kind === 'exchanger') {
      // The cold side of the right cowl feed belongs to the heater circuit.
      const shroud = points.findIndex((p) => p.z >= 1.210);
      add('fresh', points.slice(0, shroud + 1), 'heat');
      add('heat', points.slice(shroud));
    } else add(kind, points, key === 'cowl' ? 'heat' : kind);
  }
  return { assembly, lines };
}
