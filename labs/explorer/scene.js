import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js'
import airBytes from '../aircraft/assets/DA40-180.glb'
import engineBytes from '../assets/engine.glb'
import curves from '../aircraft/assets/channels.json'
import { rig } from '../aircraft/web/motion.js'
import { reshape } from '../aircraft/web/proportions.js'
import { buildProp } from '../constant-speed/propulsor.js'
import { gearModel } from '../landing/web/model.js'
import { studio, softLights } from '../compartment/light.js'
import { visibleIn } from '../web/engine.js'
import { group, V, materials } from '../constant-speed/workshop.js'
import { fixture, plumbing, thermal, exhaust, pack } from '../compartment/installation.js'
import { glass, SCREEN } from '../integrated/glass.js'
import { exterior, screens } from './exterior.js'
import { tracks } from './airpaths.js'
import { streamPainter } from './air-streams.js'
import { ventilation, heaterRoutes } from './ventilation.js'
import { equipment } from './hardware.js'
import { views, parts, palette } from './atlas.js'

const aliases = {
  frame: 'mount',
  wall: 'mount',
  loom: 'mount',
  baffle: 'cylinders',
  duct: 'cooler',
  oil: 'cooler',
  heater: 'exhaust',
  muffler: 'exhaust',
  scat: 'exhaust',
  pipes: 'exhaust',
  breather: 'cooler',
  supply: 'mech',
  meter: 'divider',
  cables: 'console',
  valveBody: 'intake',
  inlet: 'intake',
  alternate: 'intake',
  power: 'alternator',
  ignition: 'mags',
  magnetos: 'mags',
  booster: 'mags',
  belt: 'alternator',
  fuel: 'divider',
  filter: 'cooler',
  sump: 'cooler',
  head: 'cylinders',
  flange: 'prop',
}
function identify(o, n) {
  const a = o.name,
    s = a.endsWith('_L') ? 'L' : 'R'
  if (n === 10) return 'cowl'
  if (n === 11) return a.startsWith('ELT') ? 'elt' : 'body'
  if (n === 12) return /door/i.test(a) ? 'door' : 'canopy'
  if (n === 13 || n === 14)
    return a.startsWith('Pitot')
      ? 'pitot'
      : a.startsWith('Stall')
        ? 'stall'
        : a.startsWith('Upturned')
          ? 'tip' + s
          : 'wing' + s
  if (n === 15) return a === 'Swept_fin' ? 'fin' : 'tail'
  if (n === 16)
    return a.startsWith('Aileron')
      ? 'ail' + s
      : a.startsWith('Flap')
        ? 'flapR'
        : a.startsWith('Elev')
          ? 'elevator'
          : a.startsWith('Trim')
            ? 'trim'
            : 'rudder'
  if (n === 17) return 'seats'
  if (n === 21) return a === 'Cabin_frames' ? 'body' : 'spar' + s
  if (/^Fuel_selector/.test(a)) return 'selector'
  if (/Flap/.test(a)) return 'actuator'
  if (/rim/.test(a)) return 'trim'
  if (/Brake|brake/.test(a)) return 'masters'
  if (/edal|udder|Cable/.test(a)) return 'rudder'
  if (/stick|gimbal|Stick/.test(a)) return 'stick'
  if (/levator|Pitch/.test(a)) return 'elevator'
  if (/Aileron/.test(a)) return 'ail' + s
  if (/throttle|governor|mixture|console/i.test(a)) return 'console'
  return 'pfd'
}
// These stay solid while the skin around them is translucent.
const antennas = new Set(['elt', 'gps', 'com1', 'com2', 'lband', 'marker'])
// Lamps by the name of their material: switch, color, direction and half angle of the light,
// size of the glow in mm. Red and green reach 110 degrees from dead ahead, white 70 to each side of the tail.
const beam = (deg) => [Math.sin((deg * Math.PI) / 180), 0, -Math.cos((deg * Math.PI) / 180)]
const lampKinds = {
  'Position red': { key: 'light', color: 0xff281e, dir: beam(-55), half: 55, size: 230 },
  'Position green': { key: 'light', color: 0x28ff95, dir: beam(55), half: 55, size: 230 },
  'Position white': { key: 'light', color: 0xffffff, dir: beam(180), half: 70, size: 190 },
  'Strobe tube': { key: 'strobe', color: 0xffffff, dir: null, size: 520 },
  'Landing lamp': { key: 'landing', color: 0xfff6d8, dir: beam(0), half: 62, size: 330 },
  'Taxi lamp': { key: 'taxi', color: 0xfff6d8, dir: beam(0), half: 62, size: 330 },
}
let glowMap
function halo(mesh, { color, dir, half, size }) {
  if (!glowMap) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d'),
      d = x.createRadialGradient(64, 64, 2, 64, 64, 64)
    for (const [t, a] of [
      [0, 1],
      [0.12, 0.72],
      [0.3, 0.24],
      [0.62, 0.06],
      [1, 0],
    ])
      d.addColorStop(t, 'rgba(255,255,255,' + a + ')')
    x.fillStyle = d
    x.fillRect(0, 0, 128, 128)
    glowMap = new T.CanvasTexture(c)
  }
  const material = new T.SpriteMaterial({
    map: glowMap,
    color,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
  })
  const o = new T.Sprite(material)
  mesh.geometry.computeBoundingSphere()
  const { center } = mesh.geometry.boundingSphere
  o.scale.setScalar(size)
  o.visible = false
  o.renderOrder = 9
  o.raycast = () => {}
  mesh.add(o)
  const eye = V(),
    aim = dir && V(...dir)
  return {
    o,
    // The glow fades out where the lens can not be seen.
    turn(camera) {
      camera.getWorldDirection(eye).negate()
      // In front of the lens, so that the curved glass does not cut the glow.
      o.position.copy(center).addScaledVector(eye, 45)
      material.opacity = aim ? T.MathUtils.smoothstep(half - (eye.angleTo(aim) * 180) / Math.PI, -6, 14) : 1
    },
  }
}
function studioFloor(scene) {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const x = c.getContext('2d')
  x.translate(512, 512)
  x.scale(64, 64)
  x.translate(0, -3.55)
  const patch = (a, b, w, h) => {
    x.save()
    x.translate(a, b)
    x.scale(w, h)
    const d = x.createRadialGradient(0, 0, 0.02, 0, 0, 1)
    d.addColorStop(0, 'rgba(0,5,14,.85)')
    d.addColorStop(0.46, 'rgba(0,6,16,.46)')
    d.addColorStop(1, 'rgba(0,7,15,0)')
    x.fillStyle = d
    x.fillRect(-1, -1, 2, 2)
    x.restore()
  }
  patch(0.13, 2.91, 7, 1.34)
  patch(0.12, 3.51, 1.11, 3.94)
  patch(0.18, 7.78, 1.85, 1)
  for (const [a, b] of [
    [1.485, 2.89],
    [-1.485, 2.89],
    [0, 1.21],
  ])
    patch(a, b, 0.44, 0.48)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(16, 16),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      opacity: 0.79,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, -0.013, 3.55)
  const grid = new T.GridHelper(42, 84, 0x6289ab, 0x6289ab)
  grid.material.transparent = true
  grid.material.opacity = 0.072
  grid.material.depthWrite = false
  grid.position.set(0, -0.04, 3.55)
  scene.add(grid, shadow)
  return (camera, flight, layer, view) => {
    const high =
      camera.position.y > 1 && ['overview', 'walk', 'structure', 'cabin', 'controls', 'gear'].includes(view)
    shadow.visible = high && !flight && layer !== 3
    grid.visible = high && !flight
  }
}
const load = (bytes) =>
  new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
export async function makeScene(canvas, refresh, pick) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  const context = renderer.getContext(),
    ext = context.getExtension('WEBGL_debug_renderer_info')
  const soft =
    !!ext &&
    /swiftshader|llvmpipe|software/i.test(context.getParameter(ext.UNMASKED_RENDERER_WEBGL)) &&
    location.search !== '?full'
  renderer.setPixelRatio(soft ? 1 : Math.min(devicePixelRatio, 1.85))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.shadowMap.enabled = !soft
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    world = group(scene),
    floor = studioFloor(scene)
  const camera = new T.OrthographicCamera(-7, 7, 5, -5, 0.1, 89)
  const orbit = new OrbitControls(camera, canvas)
  orbit.zoomSpeed = 0.81
  orbit.minZoom = 0.38
  orbit.maxZoom = 21
  orbit.screenSpacePanning = true
  const light = soft ? () => {} : studio(renderer, scene)
  const [
    air,
    {
      scene: engine,
      animations: [clip],
    },
  ] = await Promise.all([load(airBytes), load(engineBytes)])
  reshape(air)
  const motion = rig(air, curves),
    body = air.scene,
    gear = gearModel()
  world.add(body, gear.root, engine)
  const M = materials()
  for (const [k, m, c] of [
    ['mount', 'case', 0x575e5e],
    ['fire', 'polymer', 0xa94023],
    ['redbraid', 'rubber', 0xb44b31],
    ['dryer', 'polymer', 0xb44325],
    ['braid', 'rubber', 0x572720],
    ['hot', 'steel', 0x997659],
    ['paper', 'polymer', 0xe5c998],
  ]) {
    M[k] = M[m].clone()
    M[k].color.setHex(c)
  }
  const hw = equipment(world, M),
    cases = {},
    act = [],
    bay = group(world, 0, 1.15, 1.061)
  bay.scale.setScalar(0.001)
  const add = (id) => {
    if (cases[id]) return cases[id]
    const node = group(bay)
    node.userData.id = aliases[id] || id
    return (cases[id] = node)
  }
  for (const create of [fixture, plumbing, thermal]) create(M, add, hw.trace, act)
  // The oil cooler also uses 'ram'. Capture only the heater installation.
  const engineRuns = heaterRoutes(bay.position)
  exhaust(M, add, engineRuns.trace)
  const vents = ventilation(world, engineRuns.paths)
  const airflow = document.createElement('canvas')
  airflow.id = 'airflow'
  airflow.style.pointerEvents = 'none'
  airflow.setAttribute('aria-hidden', 'true')
  canvas.after(airflow)
  const ink = airflow.getContext('2d')
  for (const [id, node] of Object.entries(cases)) if (!['valveBody', 'cables'].includes(id)) pack(node)
  // The bulkhead follows the lower roof line ahead of the windshield.
  cases.wall.scale.y = 0.8
  cases.wall.position.y = -28
  engine.position.set(0, 1.15, 1.061)
  const pulley = engine.getObjectByName('Alternator_pulley')
  const mixer = new T.AnimationMixer(engine)
  mixer.clipAction(clip).play()
  const rotor = group(world, 0, 1.15, 0.615)
  rotor.rotation.y = Math.PI / 2
  rotor.scale.setScalar(0.001)
  rotor.userData.id = 'prop'
  const pose = buildProp(rotor, M, () => {})
  const airObjects = [],
    anchors = {},
    layers = new Map()
  body.traverse((o) => {
    const n = parseInt(o.userData.layer)
    if (!n || n < 10 || n >= 22) return
    const id = identify(o, n)
    o.userData.id = id
    airObjects.push({ o, n, id })
    if (
      /^(Forward_canopy|Left_rear_door|Aileron_[LR]|Flap_R|Trim_tab|Elevator|Rudder|Upper_wing_[RL]|Control_stick_L|Split_engine_cowl)$/.test(
        o.name,
      )
    )
      anchors[id] = o
    if (n === 13 || /^Lower_wing|^Split_engine_cowl/.test(o.name)) layers.set(o, o.position.clone())
  })
  const updateExterior = exterior(body, anchors, soft, false, true)
  // The alternate air handle comes 24 mm toward the pilot when it is pulled.
  const handle = body.getObjectByName('Exterior_altair'),
    closed = handle.position.clone()
  const open = handle.parent
    .worldToLocal(handle.parent.localToWorld(closed.clone()).add(V(0, -0.003, 0.024)))
    .sub(closed)
  for (const [index, m] of gear.mains.entries()) {
    const side = index ? 'R' : 'L'
    m.g.userData.id = 'leaf' + side
    m.end.userData.id = 'gear' + side
    for (const o of [m.brakeKit.carrier, m.brakeKit.disc]) o.userData.id = 'disc'
    anchors['gear' + side] = m.end
  }
  gear.nose.g.userData.id = 'nose'
  gear.nose.stack.userData.id = 'spring'
  anchors.nose = gear.nose.swivel
  const engineNodes = []
  engine.traverse((o) => {
    if (!o.userData.layer) return
    const k = o.userData.role
    const id = o.name === 'Engine_fuel_pump' ? 'mech' : o.name === 'Fuel_flow_divider' ? 'divider' : aliases[k] || k
    o.userData.id = parts[id] ? id : 'cylinders'
    engineNodes.push(o)
    if (o.name === 'Fuel_flow_divider')
      o.traverse((c) => {
        if (c.material?.name === 'Hose') c.visible = false
      })
  })
  const displays = screens.map(({ position, size }) => {
    const c = document.createElement('canvas')
    ;[c.width, c.height] = SCREEN
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    const display = new T.Mesh(new T.PlaneGeometry(...size), new T.MeshBasicMaterial({ map, toneMapped: false }))
    display.position.set(...position)
    display.userData.id = 'pfd'
    world.add(display)
    return { display, map, c }
  })
  const convert = soft ? softLights() : (m) => m,
    meshes = [],
    lenses = []
  world.traverse((mesh) => {
    if (!mesh.isMesh) return
    let owner = mesh
    while (owner && !owner.userData.id) owner = owner.parent
    if (!owner) return
    let id = owner.userData.id
    const orig = mesh.material,
      n = parseInt(owner.userData.layer)
    if (orig.name === 'Canopy tint') {
      orig.transparent = true
      orig.depthWrite = false
      orig.opacity = 0.41
      orig.side = T.DoubleSide
    }
    mesh.material = Array.isArray(orig) ? orig.map(convert) : convert(orig)
    if (soft && orig.name === 'Porcelain' && !mesh.material.userData.adjusted) {
      mesh.material.color.multiplyScalar(0.82)
      mesh.material.userData.adjusted = true
    }
    const lamp = lampKinds[orig.name]
    if (lamp) {
      const mat = new T.MeshBasicMaterial({ color: lamp.color, toneMapped: false, side: T.DoubleSide })
      const off = mesh.material.clone()
      off.color.multiplyScalar(0.56)
      if (off.emissive) off.emissive.set(0)
      lenses.push({ mesh, mat, off, key: lamp.key, halo: halo(mesh, lamp) })
    }
    mesh.userData.pick = id
    const normal = mesh.material
    mesh.castShadow = !normal.transparent
    mesh.receiveShadow = true
    const inletDetail = ['stub', 'nacaL', 'nacaR'].includes(id) && orig.name !== 'Porcelain'
    meshes.push({ mesh, owner, id, n, normal, inletDetail })
  })
  gear.pose({ load: [0.55, 0.55, 0.55], angle: [0, 0, 0], caster: 0, pressure: [0, 0] }, 'overview', 0, true)
  world.updateMatrixWorld(true)
  const local = {}
  for (const [id, obj] of Object.entries(anchors)) local[id] = obj.worldToLocal(V(...parts[id].point))
  // For a fitted spinner only the dome, blade shells and external cuffs need to be drawn.
  const shielded = []
  rotor.traverse((m) => {
    if (!m.isMesh) return
    let node = m
    while (node !== rotor) {
      if (['cover', 'blade'].includes(node.userData.part)) return
      node = node.parent
    }
    shielded.push([m, m.visible])
  })
  // Keep the complete wheel assemblies for inspection and zoom. When the
  // fairings are fitted, internal hardware is occluded in the wide view.
  const detailedGear = [],
    attachments = []
  for (const g of gear.parts) {
    if (/^(block|innerBolt|washers|castle|rib|insert|retainer)$/.test(g.userData.part)) attachments.push(g)
    if (
      ![
        'tyre',
        'frontTyre',
        'rim',
        'leg',
        'leaf',
        'tube',
        'post',
        'fork',
        'fairing',
        'frontFairing',
        'line',
      ].includes(g.userData.part) &&
      !gear.wheels.some((w) => w.shell === g || w.tyre === g) &&
      !gear.mains.some((m) => m.lg === g)
    ) {
      for (const mesh of g.children) if (mesh.isMesh && mesh.visible) detailedGear.push(mesh)
    }
  }
  const styles = new Map()
  function shade(m, look) {
    if (!look) return m
    const key = look + (look === 'ghost' ? '' : m.uuid)
    if (!styles.has(key)) {
      let next
      if (look === 'ghost')
        next = new T.MeshBasicMaterial({
          color: 0x8bc7e5,
          side: T.FrontSide,
          transparent: true,
          opacity: 0.112,
          depthWrite: false,
          toneMapped: false,
        })
      else {
        next = m.clone()
        if (look === 'focus') {
          next.color.lerp(new T.Color(0x49ffc6), 0.14)
          if (next.emissive) next.emissive.set(0x104a3c)
        } else if (look === 'dim') next.color.multiplyScalar(0.36)
        else next.color.set(look)
      }
      styles.set(key, next)
    }
    return styles.get(key)
  }
  let opts = {},
    w = 1,
    h = 1,
    span = 7,
    anim = null,
    goal = null
  function arrange(o) {
    opts = o
    const { view: v, id: k, layer: l } = o
    const open = l === 2,
      ghost = l === 1,
      split = l === 3,
      inside = l !== 0
    const cockpit = ['pfd', 'stick', 'console', 'altair'].includes(k),
      focused = !!k
    const wide = v === 'overview' || v === 'structure'
    const controls = v === 'controls',
      power = v === 'power',
      fuel = v === 'fuel',
      air = v === 'air',
      av = v === 'avionics'
    const ventilationView = v === 'ventilation'
    const panelView = ventilationView && ['panelAir', 'extraAir'].includes(k)
    const detail = inside && !split && !wide
    const engineView =
      v === 'engine' || k === 'alternator' || k === 'battery' || ['mech', 'divider', 'servo'].includes(k)
    // Aircraft context remains at the installation station. Open removes
    // obstructing structures only in the system under inspection.
    for (const { o, n, id } of airObjects) {
      let show = true
      if (n === 10) show = !open
      if (n === 11) show = !open || (id === 'elt' && av)
      if (n === 12) show = !open
      if (n === 13 || (n === 14 && id.startsWith('wing'))) show = !open
      if (n === 15) show = !open
      if (open && detail && !(controls || v === 'gear') && (n === 16 || n === 14))
        show = (air && ['pitot', 'stall'].includes(id)) || (power && id.startsWith('tip'))
      if (detail && v === 'gear' && n === 14) show = false
      if (detail && (av || power || air) && n === 16) show = ghost
      if (n === 17) show = !detail || (v === 'cabin' && !['pfd', 'console', 'altair'].includes(k))
      if (n === 18) show = !(detail && (air || av || v === 'gear' || (fuel && id !== 'selector') || k === 'battery'))
      if (n === 19)
        show =
          !detail ||
          cockpit ||
          controls ||
          v === 'cabin' ||
          (v === 'gear' && /Pedal|Toe/.test(o.name)) ||
          (fuel && id === 'selector') ||
          power
      if (n === 20)
        show =
          inside &&
          (!detail ||
            (controls && !['console', 'masters', 'pfd'].includes(id)) ||
            (v === 'gear' && id === 'masters') ||
            (v === 'cabin' && id === 'console' && k !== 'pfd'))
      if (n === 21) show = inside && (!detail || (controls && id !== 'body' && k !== 'actuator'))
      if (detail && engineView && n > 10) show = false
      if (detail && v === 'gear' && n === 16) show = false
      if (detail && k === 'actuator' && [19, 20].includes(n)) show = n === 20 && id === 'actuator'
      if (detail && controls && k === 'actuator' && n === 16) show = id === 'flapR'
      if (open && v === 'cabin' && n !== 17 && n !== 18 && n !== 19 && n !== 20) show = false
      if (detail && v === 'cabin' && k === 'console' && n === 18 && id === 'pfd') show = false
      if (detail && controls && k === 'actuator' && n === 18) show = false
      if (open && v === 'structure' && n === 21) show = true
      if (ventilationView && inside) {
        if (n === 17) show = !panelView && !['roofAir', 'footAir', 'postAir'].includes(k)
        if (n === 18) show = !['roofAir', 'postAir', 'outflow'].includes(k)
        if (n === 19 || n === 20 || n === 21) show = false
        if (n === 16) show = ghost && id === 'rudder'
        if (n === 14 && !id.startsWith('wing')) show = false
        if (k === 'tailAir' && (n === 13 || n === 14)) show = false
        if (k === 'collector' && (n === 17 || n === 18)) show = false
      }
      o.visible = show
    }
    separate(o.amount)
    for (const { mesh, id, n, normal, owner, inletDetail } of meshes) {
      const skin =
        n === 10 || (n === 11 && !antennas.has(id)) || n === 12 || n === 13 || (n === 14 && /^wing/.test(id)) || n === 15
      let look = ghost && skin ? 'ghost' : null
      if (ghost && (av || power) && n === 16) look = 'ghost'
      if (ghost && av && n === 14) look = 'ghost'
      if (ventilationView && inside && (n === 17 || n === 16 || (n === 18 && !panelView))) look = 'ghost'
      if (ventilationView && ghost && antennas.has(id)) look = 'ghost'
      if (ventilationView && ghost && inletDetail) look = null
      if (controls && [16, 20].includes(n)) {
        const name = owner.userData.channel || (id === 'trim' ? 'trim' : id === 'rudder' ? 'yaw' : '')
        if (palette[name]) look = palette[name]
      }
      if (detail && n === 18 && power && id !== 'pfd') look = 'dim'
      if (detail && controls && n === 21) look = 'dim'
      if (
        id === k &&
        !ventilationView &&
        v !== 'walk' &&
        look !== 'ghost' &&
        look !== 'dim' &&
        n !== 16 &&
        !normal.map &&
        !normal.transparent &&
        normal.color &&
        !['prop', 'pfd', 'cylinders', 'body', 'wingL', 'wingR', 'canopy', 'seats'].includes(id)
      )
        look = 'focus'
      mesh.material = shade(normal, look)
      mesh.castShadow = look !== 'ghost' && !normal.transparent
      mesh.userData.through = look === 'ghost'
    }
    const bayOn = inside && (wide || engineView || fuel || power)
    engine.visible = bayOn
    bay.visible = bayOn || (ventilationView && inside && (!k || k === 'heatAir'))
    rotor.visible = !detail || (engineView && (!k || ['prop', 'cowl'].includes(k))) || (power && !k)
    gear.root.visible = !detail || v === 'gear'
    for (const [key, node] of Object.entries(cases)) {
      if (ventilationView && inside) {
        node.visible = ['scat', 'muffler', 'heater'].includes(key)
        continue
      }
      node.visible = !(detail && fuel && !['meter', 'supply', 'inlet', 'alternate', 'valveBody'].includes(key))
      if (detail && power && !k) node.visible = ['wall', 'power'].includes(key)
      if (
        detail &&
        k &&
        ['mags', 'cooler', 'mech', 'battery', 'mount', 'alternator', 'governor', 'starter', 'divider'].includes(k)
      ) {
        if (['baffle', 'loom', 'duct', 'scat'].includes(key)) node.visible = false
        if (k !== 'mount' && ['frame', 'wall', 'mount'].includes(key)) node.visible = false
      }
      if (k === 'intake' && ['scat', 'pipes', 'heater', 'muffler'].includes(key)) node.visible = false
    }
    for (const a of engineNodes) {
      a.visible = visibleIn(a, 'assembled')
      // Pistons, valve springs and the crank are fully enclosed in this assembled view.
      if (parseInt(a.userData.layer) === 1) a.visible = false
      if (detail && power && !k && !['alternator', 'belt', 'flange', 'case', 'accessories'].includes(a.userData.role))
        a.visible = false
    }
    for (const [id, node] of Object.entries(hw.nodes)) {
      const system = parts[id].view
      node.visible =
        id === 'lamps'
          ? !(detail && !power)
          : inside && (wide || system === v || (av && id === 'adc') || (v === 'engine' && id === 'battery' && !k))
    }
    for (const { display } of displays)
      display.visible =
        (av && !focused) ||
        (body.getObjectByName('Instrument_panel').visible && (!ventilationView || !inside || panelView))
    renderer.shadowMap.needsUpdate = true
    refresh()
  }
  function separate(amount) {
    for (const [o, start] of layers) {
      o.position.copy(start)
      if (opts.layer === 3) {
        if (o.name === 'Split_engine_cowl') o.position.y += amount * 1.52
        else o.position.y += (o.name.startsWith('Upper') ? 1 : -1) * amount * 1.16
      }
    }
    renderer.shadowMap.needsUpdate = true
  }
  function applyCamera(center, eye, size) {
    span = size
    camera.position.copy(center).addScaledVector(eye, 32)
    orbit.target.copy(center)
    orbit.update()
    const a = w / h
    Object.assign(camera, { left: (-span * a) / 2, right: (span * a) / 2, top: span / 2, bottom: -span / 2 })
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  const preset = {
    front: [0, 0.04, -1],
    top: [0, 1, 0.0001],
    left: [-1, 0.04, 0],
    right: [1, 0.04, 0],
    rear: [0, 0.16, 1],
    below: [0, -1, 0.001],
  }
  function fit(dir = 'auto', animate = true) {
    const p = parts[opts.id],
      v = views[opts.view]
    // On the low wing the outer tip occludes the step and handles in a
    // strict side elevation. The walk-around stations look slightly aft.
    const walkSide = opts.view === 'walk' && !p && (dir === 'left' || dir === 'right')
    const eye = V(
      ...(walkSide ? [dir === 'left' ? -1 : 1, 0.055, -0.68] : preset[dir] || p?.eye || v.eye),
    ).normalize()
    const center = V(...(p?.point || v.center))
    if (opts.view === 'walk' && anchors[opts.id]) {
      anchors[opts.id].updateWorldMatrix(true, false)
      center.copy(local[opts.id]).applyMatrix4(anchors[opts.id].matrixWorld)
    }
    if (opts.id === 'pfd') center.set(0, 1.18, 2.02)
    if (opts.id === 'prop') center.y = 1.15
    if (opts.id === 'canopy') center.set(0, 1.66, 2.25)
    if (opts.id === 'door') center.set(-0.56, 1.76, 3.45)
    if (!p && opts.view === 'cabin') center.set(0, 1.39, 2.62)
    if (['panelAir', 'extraAir', 'footAir'].includes(opts.id)) center.x = 0
    if (opts.id === 'rollAir') center.y = 1.35
    if (opts.id === 'heatAir') center.z = 1.915
    if (opts.id === 'tailAir') center.z = 5.94
    if (opts.id === 'wingL' || opts.id === 'wingR') center.x = Math.sign(center.x) * 3.11
    const aspect = w / h
    let width = p?.span || v.w,
      height = p ? p.span * (p.id === 'prop' ? 1.07 : 0.91) : v.h
    if (p?.id === 'tailAir') height = 2.75
    if (p?.id === 'heatAir') height = 2.36
    if (p?.id === 'pfd') height = 0.92
    if (p?.id === 'tail' || p?.id === 'elevator') center.x = 0
    if (p?.id === 'pfd' && opts.layer === 0) {
      center.set(0, 1.1, 2.72)
      width = height = 2.5
    }
    if (!p && opts.view === 'ventilation' && dir === 'auto' && aspect < 1.15) {
      eye.set(-0.27, 0.9, 0.5).normalize()
      width = 3.08
      height = 5.75
    }
    if (!p && opts.view === 'walk' && dir === 'top') {
      width = 5.72
      height = 4.95
      center.z = 2.56
    }
    if (!p && opts.view === 'walk' && dir === 'below') {
      height = 4.4
      center.z = 2.68
    }
    if (!p && ['overview', 'round', 'structure', 'controls', 'power'].includes(opts.view)) {
      // Fit extreme stations, including the spinner and all four wing corners.
      const right = V().crossVectors(camera.up, eye).normalize(),
        up = V().crossVectors(eye, right)
      let x1 = 1e6,
        x2 = -1e6,
        y1 = 1e6,
        y2 = -1e6
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          for (const a of [
            [5.98 * s, 1.24, 2.58 + 0.39 * t],
            [5.64 * s, 1, 3.44],
            [1.63 * s, 1.93, 7.83 + 0.46 * t],
            [0.7 * s, 1.07 + 0.99 * t, 0.62],
            [1.53 * s, 0, 2.89],
            [0, 0.03, 1.21],
            [0, 1.17, 8.28],
            [0, 1.15, 0.26],
          ]) {
            const b = V(...a),
              x = b.dot(right),
              y = b.dot(up)
            x1 = Math.min(x1, x)
            x2 = Math.max(x2, x)
            y1 = Math.min(y1, y)
            y2 = Math.max(y2, y)
          }
        }
      center
        .addScaledVector(right, (x1 + x2) / 2 - center.dot(right))
        .addScaledVector(up, (y1 + y2) / 2 - center.dot(up))
      width = (x2 - x1) * 1.135
      height = (y2 - y1) * 1.35 + (opts.layer === 3 ? 1.86 : 0)
    }
    const size = Math.max(width / aspect, height) * (h < 480 ? 1.11 : 1)
    goal = { center, eye, size }
    const start = camera.position.clone().sub(orbit.target).normalize()
    anim =
      animate && !matchMedia('(prefers-reduced-motion: reduce)').matches && !soft
        ? {
            t: performance.now(),
            start: orbit.target.clone(),
            q: new T.Quaternion().setFromUnitVectors(start, eye),
            eye: start,
            size: span / camera.zoom,
          }
        : null
    camera.zoom = 1
    if (!anim) applyCamera(center, eye, size)
    light(center, Math.max(1.3, width * 1.12))
    renderer.shadowMap.needsUpdate = true
    refresh()
  }
  new ResizeObserver(() => {
    w = Math.max(1, canvas.clientWidth)
    h = Math.max(1, canvas.clientHeight)
    renderer.setSize(w, h, false)
    if (opts.view) fit(opts.dir, false)
  }).observe(canvas)
  w = canvas.clientWidth
  h = canvas.clientHeight
  renderer.setSize(w, h, false)
  orbit.addEventListener('change', refresh)
  orbit.addEventListener('start', () => {
    anim = null
  })
  const ray = new T.Raycaster()
  let press
  canvas.addEventListener('pointerdown', (e) => {
    press = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null
  })
  canvas.addEventListener('pointercancel', () => {
    press = null
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 5) return
    press = null
    const r = canvas.getBoundingClientRect(),
      hits = []
    ray.setFromCamera({ x: ((e.clientX - r.left) / w) * 2 - 1, y: 1 - ((e.clientY - r.top) / h) * 2 }, camera)
    world.traverseVisible((o) => {
      if (o.isMesh && o.userData.pick && !o.userData.through) hits.push(o)
    })
    const hit = ray.intersectObjects(hits, false)[0]
    if (hit) pick(hit.object.userData.pick)
  })
  let last = 0,
    altAngle = 0
  function draw(s, i, g, flags) {
    if (anim) {
      let t = Math.min(1, (performance.now() - anim.t) / 460)
      t = t * t * (3 - 2 * t)
      const q = new T.Quaternion().slerp(anim.q, t)
      applyCamera(
        anim.start.clone().lerp(goal.center, t),
        anim.eye.clone().applyQuaternion(q),
        T.MathUtils.lerp(anim.size, goal.size, t),
      )
      if (t === 1) anim = null
    }
    const controls = {
      mixture: s.mix,
      governor: s.prop,
      selector: s.tank === 'L' ? -1 : s.tank === 'R' ? 1 : 3,
      caster: s.caster / 30,
    }
    for (const name of Object.keys(curves)) motion.set(name, controls[name] ?? s[name])
    motion.apply()
    updateExterior(flags)
    handle.position.copy(closed).addScaledVector(open, +s.alternate)
    const showAir = opts.view === 'ventilation' && opts.layer !== 0 && s.airTrace
    airflow.hidden = !showAir
    let emit
    if (showAir) {
      if (airflow.width !== canvas.width || airflow.height !== canvas.height) {
        airflow.width = canvas.width
        airflow.height = canvas.height
      }
      ink.setTransform(airflow.width / w, 0, 0, airflow.height / h, 0, 0)
      ink.clearRect(0, 0, w, h)
      camera.updateMatrixWorld()
      const size = Math.min(1.3, Math.max(0.65, Math.min(w, h) / 520))
      emit = streamPainter(ink, camera, w, h, s.time, tracks, size)
    }
    vents.draw(s, i, opts, flags, emit)
    const delta = ((s.angle - last + 1080) % 720) - 360
    if (i.rot) altAngle = (altAngle - ((delta * Math.PI) / 180) * 3.2) % (Math.PI * 2)
    last = s.angle
    if (engine.visible) {
      mixer.setTime((s.angle * clip.duration) / 720)
      pulley.rotation.z = altAngle
      for (const f of act) f(s, i)
    }
    if (rotor.visible)
      pose(
        { pitch: 11 + 19 * s.blade },
        { moving: i.rot, flow: 'hold' },
        { spinner: flags.spinner, explode: false },
        'prop',
        (s.angle * Math.PI) / 180,
      )
    for (const [mesh, shown] of shielded) mesh.visible = shown && !flags.spinner
    if (gear.root.visible)
      gear.pose(
        {
          load: s.flight ? [0, 0, 0] : [0.55, 0.55, 0.55],
          angle: [0, 0, 0],
          pressure: [s.brakeL, s.brakeR],
          caster: s.caster,
          defect: 'none',
        },
        'overview',
        0,
        flags.fair,
      )
    if (gear.root.visible) {
      const near = opts.view === 'gear' || !flags.fair || span / camera.zoom < 3
      for (const mesh of detailedGear) mesh.visible = near
      // The closed belly covers the attachment of the main gear legs.
      for (const g of attachments) g.visible = opts.layer !== 0
    }
    hw.draw(s, i, opts.view, flags.routes)
    for (const { mesh, mat, off, key, halo } of lenses) {
      const on = i.main && s[key] && (key !== 'strobe' || flags.flash)
      mesh.material = on ? mat : off
      halo.o.visible = on
      if (on) halo.turn(camera)
    }
    if (displays[0].display.visible)
      displays.forEach(({ map, c }, j) => {
        glass(c, j, s, i, g)
        map.needsUpdate = true
      })
    floor(camera, s.flight, opts.layer, opts.view)
    if (!soft && (i.rot || flags.moving)) renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    return !!anim
  }
  function project(id) {
    const p = id
      ? anchors[id] && anchors[id].visible
        ? local[id].clone().applyMatrix4(anchors[id].matrixWorld)
        : V(...parts[id].point)
      : V(0, 1, 3)
    p.project(camera)
    return [((p.x + 1) * w) / 2, ((1 - p.y) * h) / 2]
  }
  function zoom(f) {
    anim = null
    camera.zoom = T.MathUtils.clamp(camera.zoom * f, orbit.minZoom, orbit.maxZoom)
    camera.updateProjectionMatrix()
    refresh()
  }
  function side() {
    const v = camera.position.clone().sub(orbit.target).normalize()
    if (Math.abs(v.y) > 0.63) return v.y < 0 ? 'below' : 'top'
    if (Math.abs(v.x) < 0.37) return v.z > 0 ? 'rear' : 'front'
    return v.x < 0 ? 'left' : 'right'
  }
  return { draw, project, zoom, arrange, fit, separate, soft, side }
}
