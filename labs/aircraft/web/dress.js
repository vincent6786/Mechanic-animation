// The corrected aircraft for pages that load the complete airframe file. It takes the place of the
// first model's skin, glazing, tips and probe. Call it right after loading, before the motion rig,
// then build the new skin with exterior() from explorer/exterior.js.
import { Vector3 } from 'three';
import { reshape } from './proportions.js';

// Parts of the file that explorer/exterior.js draws anew.
export const redrawn =
  /^(Composite_shell|Forward_canopy|Left_rear_door|Cabin_arch|Split_engine_cowl|Swept_fin|Rudder|Pitot_static_probe|Upturned_tip_[LR]|Type_badge_.*)$/;
const bands = ['Flight blue', 'Lagoon', 'Pinstripe'];
const fittings = ['Steel', 'Graphite', 'Seam', 'Nickel'];
// Materials to drop from a part that otherwise stays.
export const dropped = (name) =>
  /^Upper_wing_/.test(name)
    ? [...bands, ...fittings]
    : /^Lower_wing_/.test(name)
      ? bands
      : /^Flap_[LR]$/.test(name)
        ? ['Graphite']
        : null;

export function dress(gltf) {
  const old = [];
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    let owner = o;
    while (owner && !owner.userData.layer) owner = owner.parent;
    if (owner && (redrawn.test(owner.name) || dropped(owner.name)?.includes(o.material.name))) old.push(o);
  });
  for (const o of old) {
    // A mesh can carry other parts below it.
    if (o.children.length || o.userData.layer) o.geometry = o.geometry.clone().setIndex([]);
    else o.removeFromParent();
  }
  reshape(gltf);
  // The spinner sits a little further aft than the engine that turns it.
  const hub = gltf.scene.getObjectByName('Propeller_hub'),
    at = hub.getWorldPosition(new Vector3());
  hub.position.copy(hub.parent.worldToLocal(at.setZ(0.615)));
  gltf.scene.updateMatrixWorld(true);
  return gltf;
}
