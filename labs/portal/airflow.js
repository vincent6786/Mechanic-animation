// Hangar cutaway. Use the actual explorer assembly, including the two optional
// front ducts, and project its centre lines onto the Hangar camera.
import { Vector3 } from 'three';
import { cabinInstallation } from '../explorer/cabin-install.js';
import { airControls, airState, tracks, forwardPair } from '../explorer/airpaths.js';
import { parts } from '../explorer/atlas.js';

export const station = (id) => new Vector3(...parts[id].point);

export function cabinPreview() {
  const { assembly, model } = cabinInstallation();
  // Show a single flight example. The web page animates the paths without
  // running WebGL. The explorer has the individual controls.
  const state = { ...airControls(), cabinHeat: 1, defrost: 0.5, time: 0, airTrace: false };
  const flight = { live: true, wind: true };
  const active = airState(state, flight, forwardPair);
  model.draw(state, flight, { view: 'ventilation', layer: 1 }, { vents: forwardPair });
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
