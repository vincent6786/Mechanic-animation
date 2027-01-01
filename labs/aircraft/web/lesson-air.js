// Aircraft-frame adapter for the standalone thermal lesson. The explorer
// owns the moving joints, branch logic and millimetre-space stream samples.
import { Vector3, MeshStandardMaterial } from 'three';
import { cabinInstallation } from '../../explorer/cabin-install.js';
import { outlets, airControls } from '../../explorer/airpaths.js';
import { parts } from '../../explorer/atlas.js';
import { box, ring } from '../../constant-speed/workshop.js';

export function lessonAir(scene, targets, fitExterior) {
  const { assembly, model, bay, groups, gas } = cabinInstallation(true);
  const stations = {};
  for (const [id, p] of Object.entries(parts)) {
    if (p.view !== 'ventilation') continue;
    stations[id] = { title:p.short, info:p.text, section:id === 'heatAir' ? 'valve' : 'vent', point:p.point };
  }
  const point = new Vector3(), tangent = new Vector3();
  const route = key => model.branches.find(b => b.key === key).curve;
  const valve = route('admit');
  for (const [id, title, info, pos, section] of [
    ['feedAir', 'Heater supply', 'The right cowl supplies the heater. A smaller branch at the Y runs to the alternator.', route('cowl').getPoint(1), 'heat'],
    ['jacketAir', 'Heat exchanger', 'Air flows between the shroud and the muffler wall. Select Exchanger to separate the shroud and inspect the wall.', new Vector3(0,760,1276), 'jacket'],
    ['gasAir', 'Exhaust pipes', 'Exhaust gas travels through the pipes into the muffler and leaves via the tailpipe.', gas[0].getPoint(.3), 'exhaust'],
    ['splitAir', 'Distributor', 'After the heat valve, the distributor divides admitted air between the footwells and the canopy.', valve.getPoint(1), 'valve'],
    ['dumpAir', 'Overboard', 'Closing cabin heat diverts the heater stream below the cowling.', route('dump').getPoint(1), 'valve'],
    ['screenAir', 'Defrost', 'Slots along the front of the canopy receive air from the distributor.', new Vector3(-154,1458,1855), 'cabin'],
    ['floorHeat', 'Footwell heat', 'The heater serves front and rear footwells. The adjustable fresh air outlets use a separate supply.', new Vector3(-205,866,2980), 'cabin'],
  ]) stations[id] = { title, info, section, point:pos.multiplyScalar(.001).toArray() };

  function tag(node, id) {
    node.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh) return;
      m.userData.key = id;
      // The software rasterizer needs lit materials for the translucent ducts.
      const mat = m.material;
      if (mat.isMeshBasicMaterial) m.material = new MeshStandardMaterial({
        color:mat.color, emissive:mat.color, emissiveIntensity:.38,
        transparent:true, opacity:.58, depthWrite:false,
      });
      targets.push(m);
    });
  }
  model.root.traverse(node => { if (stations[node.userData.id]) tag(node,node.userData.id); });
  for (const { host, key } of model.nozzles)
    host.traverse(m => { if (m.isMesh) m.userData.nozzle = key; });
  const highlight = new MeshStandardMaterial({color:0x60e4dc,emissive:0x14796f});
  const collars = model.nozzles.map(({ pivot }) => ring(pivot.parent,highlight,0,0,5,36,1.5,'z'));
  const shutters = model.levers.map((lever,index) => {
    const housing = model.housings[index];
    housing.material = housing.material.clone();
    // Keep the section plate on the same shaft as the moving exterior lever.
    const shutter = box(lever,new MeshStandardMaterial({color:0xf1a45d}),58,0,0,81,88,6);
    const id = index ? 'splitAir' : 'heatAir';
    housing.userData.key = id;
    lever.traverse(m => { if (m.isMesh) m.userData.key = id; });
    targets.push(shutter);
    return shutter;
  });
  tag(groups.scat,'feedAir');
  tag(groups.heater,'jacketAir');
  tag(groups.muffler,'jacketAir');
  tag(groups.pipes,'gasAir');
  scene.add(assembly);
  const state = airControls(), flight = { wind:true }, flags = { vents:true, rightWindow:true };
  const opts = { view:'ventilation', layer:1 };
  function sync(s, enabled, mode, camera, section, selected) {
    assembly.visible = enabled;
    if (!enabled) return;
    const vent = mode === 'vent', heat = mode === 'valves';
    opts.id = heat ? 'heatAir' : vent ? ({
      panel:'panelAir', lower:'extraAir', foot:'footAir', overheadVents:'roofAir',
      posts:'postAir', underside:'collector', aft:'tailAir',
    })[camera] : null;
    opts.freshOnly = vent;
    flags.vents = s.extra;
    if (!section && !heat) fitExterior(flags);
    bay.visible = !vent;
    groups.pipes.visible = !heat;
    for (const [index, housing] of model.housings.entries()) {
      const cut = section && !vent;
      shutters[index].visible = cut;
      const m = housing.material;
      if (m.transparent !== cut) m.needsUpdate = true;
      m.transparent = cut;
      m.opacity = cut ? .16 : 1;
      m.depthWrite = !cut;
    }
    collars.forEach((m,index) => { m.visible = vent && model.nozzles[index].key === selected; });
    flight.live = !s.stopped;
    state.cabinHeat = vent ? 0 : s.heat / 100;
    state.defrost = s.dist / 100;
    for (const { key } of outlets) {
      state[key] = (s.air?.[key] ?? s.vent) / 100;
      for (const axis of ['Aim','Turn']) state[key+axis] = (s.air?.[key+axis] ?? 0) / 100;
    }
    state.airTrace = false;
    model.draw(state, flight, opts, flags);
    // A full-aircraft camera can show the shell with the animation overlaid.
    model.root.visible = camera !== 'plane' || section;
    if (!model.root.visible) bay.visible = false;
  }
  function trace(time, draw) {
    state.time = time;
    state.airTrace = true;
    const shown = model.root.visible;
    model.draw(state, flight, opts, flags, draw);
    model.root.visible = shown;
    if (!flight.live || opts.freshOnly || opts.id === 'heatAir') return;
    for (const [i,path] of gas.entries()) {
      const length = path.getLength(), count = Math.ceil(length / 145);
      for (let j=0; j<count; j++) {
        const at = (time*375/length+j/count)%1;
        path.getPointAt(at,point);
        if (i && point.z > 1320) continue; // The four pipes share a tailpipe.
        draw(point,path.getTangentAt(at,tangent),'gas',1,'gas');
      }
    }
  }
  return { sync, trace, stations, outlets, model, assembly };
}
