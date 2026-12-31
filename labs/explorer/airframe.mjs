// Keep the Blender rig and its sampling channels, replace duplicate geometry with
// the current compartment, propeller, undercarriage and fuel hardware at runtime.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
export async function airframe() {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  })
  const doc = await io.read('aircraft/assets/DA40-180.glb')
  const root = doc.getRoot()
  for (const n of root.listNodes()) {
    // Keep the animated hinge and layer nodes, but never ship the old
    // rectangular glazing, aft boarding steps or duplicate cowling.
    const name = n.getName()
    if (/^(Composite_shell|Forward_canopy|Left_rear_door|Cabin_arch|Split_engine_cowl|Swept_fin|Rudder|Pitot_static_probe|Upturned_tip_.*|Type_badge_.*)$/.test(name))
      n.traverse((c) => c.setMesh(null))
    if (/^Flap_[LR]$/.test(name))
      n.traverse((c) => {
        const m = c.getMesh()
        for (const p of m?.listPrimitives() || []) if (p.getMaterial()?.getName() === 'Graphite') m.removePrimitive(p)
      })
    // Painted bands of the first model. The wings are white.
    if (/^(Upper|Lower)_wing_/.test(name))
      n.traverse((c) => {
        const m = c.getMesh()
        for (const p of m?.listPrimitives() || [])
          if (['Flight blue', 'Lagoon', 'Pinstripe'].includes(p.getMaterial()?.getName())) m.removePrimitive(p)
      })
    if (/^Upper_wing_/.test(name))
      n.traverse((c) => {
        const m = c.getMesh()
        for (const p of m?.listPrimitives() || []) {
          if (['Steel', 'Graphite', 'Seam', 'Nickel'].includes(p.getMaterial()?.getName())) m.removePrimitive(p)
        }
      })
    const k = parseInt(n.getExtras().layer)
    if (k < 10 || k >= 22 || /^ELT_transmitter/.test(n.getName())) n.traverse((c) => c.setMesh(null))
  }
  await doc.transform(prune({ keepLeaves: true }))
  return io.writeBinary(doc)
}
