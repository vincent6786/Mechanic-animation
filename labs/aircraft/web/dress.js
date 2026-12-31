// The corrected aircraft for pages that load the complete airframe file. It takes the place of the
// first model's skin, glazing, tips and probe. Call it right after loading, before the motion rig,
// then build the new skin with exterior() from explorer/exterior.js.
import { Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { reshape } from './proportions.js';

// Parts of the file that explorer/exterior.js draws anew.
export const redrawn =
  /^(Composite_shell|Forward_canopy|Left_rear_door|Cabin_arch|Split_engine_cowl|Swept_fin|Rudder|Pitot_static_probe|ELT_antenna|Upturned_tip_[LR]|Type_badge_.*|Instrument_panel|Flight_display|Map_display|Panel_id|[PM]FD_caption|Center_console|Fuel_selector_(plate|left|right|off))$/;
const bands = ['Flight blue', 'Lagoon', 'Pinstripe'];
const fittings = ['Steel', 'Graphite', 'Seam', 'Nickel'];
// Materials to drop from a part that otherwise stays.
export const dropped = (name) =>
  /^Upper_wing_/.test(name)
    ? [...bands, ...fittings]
    : /^Lower_wing_/.test(name)
      ? [...bands, 'Graphite', 'Nickel', 'Landing light']
      : /^Flap_[LR]$/.test(name)
        ? ['Graphite']
        : null;

const paint = (name, color, metalness, roughness) => new MeshStandardMaterial({ name, color, metalness, roughness });
export const bladePaint = {
  silver: paint('Blade silver', 0xa9afb4, 0.42, 0.36),
  white: paint('Blade white', 0xf1f3f0, 0.1, 0.34),
  black: paint('Blade black', 0x14181b, 0.12, 0.42),
};
// Blades are silver on the side that meets the air (-z) and matt black on the side the pilot sees.
export function paintBlade(mesh) {
  mesh.updateWorldMatrix(true, false);
  const { index, attributes } = mesh.geometry,
    front = [],
    back = [],
    [a, b, c, n] = [0, 1, 2, 3].map(() => new Vector3());
  const read = (v, i) => v.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(mesh.matrixWorld);
  for (let i = 0; i < index.count; i += 3) {
    read(a, i);
    read(b, i + 1);
    read(c, i + 2);
    n.crossVectors(b.sub(a), c.sub(a));
    (n.z < 0 ? front : back).push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
  }
  const face = mesh.geometry.clone().setIndex(front);
  mesh.geometry = mesh.geometry.clone().setIndex(back);
  mesh.material = bladePaint.black;
  mesh.add(new Mesh(face, bladePaint.silver));
}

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
  // Colors of the simple propeller. install() of the propeller lab puts a detailed one in its place.
  const blades = [];
  hub.traverse((o) => o.isMesh && blades.push(o));
  for (const o of blades) {
    if (o.material.name === 'Graphite') paintBlade(o);
    if (o.material.name === 'Porcelain') o.material = bladePaint.white;
    if (o.material.name === 'Pinstripe') o.material = bladePaint.black;
    if (o.material.name === 'Flight blue') o.removeFromParent();
  }
  return gltf;
}
