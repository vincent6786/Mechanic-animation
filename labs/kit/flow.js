// Moving fluid, air and spray. Replaces the marker beads in the models with animated tubes and droplets.
//
//   const flow = new Streams(root, program, (kind, key) => style);   before the viewer lists its objects
//   flow.update(clock, (kind, key) => strength 0..1);                before each render, below 0 it runs backward
//   flow.tint(key, fromColour, toColour);                            optional: colour change along a path
//   flow.warp(key, id, (point) => point);                            optional: bends a path, when id changes
//
// program.paths[key] = { points, lengths, kind, period } comes from the Blender script. A style is
//   { type, color, core, grow, speed, period, front }        or null to leave the beads as they are
//   type    'none'    hides the beads and draws nothing
//   type    'liquid'  glossy tube with bright runs that travel with the flow, slightly wider than its pipe
//           'air'     a bundle of fine streamlines, faded at both ends: lines (count) and reach (bundle radius, mm)
//           'spray'   loose droplets: count, drop (size) and spread (width at the end), in bead radii
//   grow    tube radius in bead radii, for a path in the open. A path with a pipe of the same name covers that pipe
//   period  seconds for one trip along the path, when the path has none
//   front   true draws it over everything, for a line that runs inside a closed shell
// Marker nodes carry userData.drive 'flow' and userData.path. Their parent, view layer and role are reused.
import * as T from 'three';

const mm = (p) => new T.Vector3(p[0], p[2], -p[1]).multiplyScalar(0.001);
const kinds = { liquid: 0, air: 1 };

// Outer radius of a pipe, from the distance of its surface points to the path through it.
function bore(node, points, back) {
  const found = [],
    line = new T.Line3(),
    v = new T.Vector3(),
    near = new T.Vector3();
  node.traverse((o) => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.position,
      m = back.clone().multiply(o.matrixWorld);
    for (let i = 0; i < a.count; i += Math.max(1, Math.floor(a.count / 90))) {
      v.fromBufferAttribute(a, i).applyMatrix4(m);
      let best = Infinity;
      for (let k = 1; k < points.length; k++) {
        line.set(points[k - 1], points[k]).closestPointToPoint(v, true, near);
        best = Math.min(best, near.distanceTo(v));
      }
      found.push(best);
    }
  });
  found.sort((x, y) => x - y);
  return found[Math.floor(found.length * 0.6)] ?? 0;
}

// Rings of points around a path. uv.x is the distance along it in millimetres.
function rings(points, radius, sides) {
  const n = points.length,
    position = [],
    normal = [],
    uv = [];
  const tangent = points.map((p, i) =>
    new T.Vector3().subVectors(points[Math.min(i + 1, n - 1)], points[Math.max(i - 1, 0)]).normalize(),
  );
  const up = Math.abs(tangent[0].y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0),
    a = new T.Vector3().crossVectors(tangent[0], up).normalize(),
    b = new T.Vector3(),
    v = new T.Vector3();
  let length = 0;
  for (let i = 0; i < n; i++) {
    if (i) length += points[i].distanceTo(points[i - 1]);
    a.addScaledVector(tangent[i], -a.dot(tangent[i])).normalize();
    b.crossVectors(tangent[i], a);
    for (let j = 0; j <= sides; j++) {
      const t = (j / sides) * Math.PI * 2;
      v.copy(a)
        .multiplyScalar(Math.cos(t))
        .addScaledVector(b, Math.sin(t));
      normal.push(v.x, v.y, v.z);
      v.multiplyScalar(radius).add(points[i]);
      position.push(v.x, v.y, v.z);
      uv.push(length * 1000, j / sides);
    }
  }
  return { position, normal, uv, length: length * 1000 };
}
// One tube on the path, or several fine ones around it. shift moves the pattern of each tube along its length.
function bundle(points, radius, sides, lines, reach, seeds) {
  const out = { position: [], normal: [], uv: [], shift: [], index: [], length: 0 },
    n = points.length;
  const first = new T.Vector3().subVectors(points[1], points[0]).normalize(),
    a = new T.Vector3().crossVectors(first, Math.abs(first.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize(),
    b = new T.Vector3().crossVectors(first, a);
  for (let l = 0; l < lines; l++) {
    // Even spread over the disc, so no two lines run on top of each other.
    const r = lines > 1 ? reach * 0.001 * Math.sqrt((l + 0.35) / lines) : 0,
      t = l * 2.39996,
      off = a.clone().multiplyScalar(r * Math.cos(t)).addScaledVector(b, r * Math.sin(t)),
      ring = rings(points.map((p) => p.clone().add(off)), radius, sides),
      at = out.position.length / 3,
      shift = l ? seeds() : 0;
    out.position.push(...ring.position);
    out.normal.push(...ring.normal);
    out.uv.push(...ring.uv);
    for (let i = 0; i < ring.position.length / 3; i++) out.shift.push(shift);
    for (let i = 1; i < n; i++)
      for (let j = 1; j <= sides; j++) {
        const k = at + i * (sides + 1) + j,
          q = k - sides - 1;
        out.index.push(q - 1, q, k - 1, k - 1, q, k);
      }
    out.length = Math.max(out.length, ring.length);
  }
  return out;
}
function tube(...args) {
  const r = bundle(...args),
    g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(r.position, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(r.normal, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(r.uv, 2));
  g.setAttribute('shift', new T.Float32BufferAttribute(r.shift, 1));
  g.setIndex(r.index);
  return { geometry: g, length: r.length };
}

function streamMaterial(style, length, gap, radius) {
  const u = {
    kitPhase: { value: 0 },
    kitLevel: { value: 1 },
    kitGap: { value: gap },
    kitWay: { value: 1 },
    kitLength: { value: length },
    kitNose: { value: (1.5 * radius * 1000) / gap },
    kitAir: { value: kinds[style.type] },
    kitFrom: { value: new T.Color(style.color) },
    kitTo: { value: new T.Color(style.color) },
    kitCore: { value: new T.Color(style.core ?? 0xffffff) },
  };
  const m = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: style.type === 'air' ? 0.9 : 0.16,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    envMapIntensity: style.type === 'air' ? 0.2 : 1.1,
  });
  m.name = 'Stream';
  m.userData.flow = u;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float shift;\nvarying float vAlong, vShift;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vAlong = uv.x;\n  vShift = shift;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vAlong, vShift;
uniform float kitPhase, kitLevel, kitGap, kitLength, kitAir, kitNose, kitWay;
uniform vec3 kitFrom, kitTo, kitCore;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  float kf = vAlong / kitLength;
  float kr = clamp( abs( dot( normal, normalize( vViewPosition ) ) ), 0.0, 1.0 );
  vec3 kc = mix( kitFrom, kitTo, smoothstep( 0.0, 1.0, kf ) );
  float body, glow, run, ends, tip;
  if ( kitAir > 0.5 ) {
    float ky = fract( kitWay * vAlong / kitGap - kitPhase + vShift );
    run = smoothstep( 0.05, 0.8, ky ) * ( 1.0 - smoothstep( 0.82, 1.0, ky ) );
    ends = smoothstep( 0.0, 0.16, kf ) * ( 1.0 - smoothstep( 0.8, 1.0, kf ) );
    body = pow( kr, 1.5 ) * ( 0.13 + 0.8 * run );
    glow = 0.42 + 0.5 * run;
    tip = run * run * 0.4;
  } else {
    // The middle of a pipe runs ahead of the walls, so each bright run gets a rounded nose.
    float ky = fract( kitWay * vAlong / kitGap - kitPhase + kitNose * ( 1.0 - kr ) * 0.9 );
    run = pow( smoothstep( 0.0, 0.93, ky ), 1.7 ) * ( 1.0 - smoothstep( 0.93, 0.965, ky ) );
    ends = smoothstep( 0.0, 0.03, kf ) * ( 1.0 - smoothstep( 0.97, 1.0, kf ) );
    body = 0.9;
    glow = 0.06 + 0.98 * run;
    tip = smoothstep( 0.5, 1.0, run ) * 0.5 * ( 0.35 + 0.65 * kr );
  }
  diffuseColor.rgb = kc * ( kitAir > 0.5 ? 0.25 : 0.2 + 0.5 * run );
  diffuseColor.a = clamp( body, 0.0, 1.0 ) * ends * smoothstep( 0.0, 0.16, kitLevel ) * ( 0.45 + 0.55 * kitLevel );`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
  totalEmissiveRadiance += mix( kc, kitCore, tip ) * glow * ( 0.5 + 0.5 * kitLevel );`,
      );
  };
  m.customProgramCacheKey = () => 'kit-flow';
  // The viewers clone every material. A copy would lose the shader and the values that move the fluid.
  m.clone = () => m;
  return m;
}

const dropVertex = /* glsl */ `
attribute vec4 seed;
uniform float phase, level, pixel, spread, size;
uniform vec3 path[ COUNT ];
varying float vFade;
varying float vTone;
void main() {
  float t = fract( seed.x + phase * ( 0.75 + 0.5 * seed.y ) );
  float s = t * float( COUNT - 1 );
  int i = int( min( floor( s ), float( COUNT - 2 ) ) );
  vec3 a = path[ i ], b = path[ i + 1 ];
  vec3 dir = normalize( b - a + vec3( 1e-6 ) );
  vec3 side = normalize( cross( dir, abs( dir.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ) );
  float turn = seed.z * 6.2831853, r = sqrt( seed.w ) * spread * ( 0.12 + 0.88 * t );
  vec3 p = mix( a, b, s - float( i ) ) + ( side * cos( turn ) + cross( dir, side ) * sin( turn ) ) * r;
  vFade = smoothstep( 0.0, 0.06, t ) * ( 1.0 - smoothstep( 0.62, 1.0, t ) ) * step( seed.y, level * 1.02 );
  vTone = seed.w;
  vec4 mv = modelViewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mv;
  gl_PointSize = size * pixel * projectionMatrix[ 1 ][ 1 ] * ( 0.55 + 0.9 * seed.y );
}`;
const dropFragment = /* glsl */ `
uniform vec3 color, core;
varying float vFade, vTone;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot( q, q );
  if ( d > 1.0 || vFade < 0.01 ) discard;
  // A bead of liquid: dark rim, bright body and a small highlight toward the lamp.
  vec2 h = q - vec2( -0.34, -0.38 );
  vec3 c = color * ( 0.45 + 0.75 * ( 1.0 - d ) ) + core * ( 0.9 * smoothstep( 0.16, 0.0, dot( h, h ) ) + 0.12 * vTone );
  gl_FragColor = vec4( c, vFade * smoothstep( 1.0, 0.72, d ) * 0.94 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function spray(points, radius, style, seeds) {
  const count = 12,
    path = Array.from({ length: count }, (_, i) => {
      const s = (i / (count - 1)) * (points.length - 1),
        k = Math.min(Math.floor(s), points.length - 2);
      return new T.Vector3().lerpVectors(points[k], points[k + 1], s - k);
    });
  const n = style.count ?? 90,
    seed = new Float32Array(n * 4).map(() => seeds()),
    g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('seed', new T.BufferAttribute(seed, 4));
  g.boundingSphere = new T.Box3().setFromPoints(points).getBoundingSphere(new T.Sphere());
  g.boundingSphere.radius += (style.spread ?? 6) * radius;
  const m = new T.ShaderMaterial({
    vertexShader: dropVertex,
    fragmentShader: dropFragment,
    defines: { COUNT: count },
    uniforms: {
      phase: { value: 0 },
      level: { value: 1 },
      pixel: { value: 500 },
      size: { value: radius * (style.drop ?? 1) },
      spread: { value: radius * (style.spread ?? 6) },
      path: { value: path },
      color: { value: new T.Color(style.color) },
      core: { value: new T.Color(style.core ?? 0xffffff) },
    },
    transparent: true,
    depthWrite: false,
  });
  // The viewers write to these on every mesh when a part is selected.
  m.emissive = new T.Color(0);
  m.emissiveIntensity = 0;
  m.color = new T.Color(style.color);
  m.name = 'Stream';
  const o = new T.Points(g, m);
  o.onBeforeRender = (r) => (m.uniforms.pixel.value = r.getDrawingBufferSize(new T.Vector2()).y);
  return o;
}

export class Streams {
  constructor(root, program, style) {
    this.list = [];
    this.byKey = new Map();
    this.before = null;
    let a = 7;
    const seeds = () => (a = (a * 16807) % 2147483647) / 2147483647,
      groups = new Map(),
      { paths } = program;
    root.traverse((o) => {
      const { drive, path } = o.userData;
      if (drive !== 'flow' || !paths[path] || !style(paths[path].kind, path)) return;
      if (!groups.has(path)) groups.set(path, []);
      groups.get(path).push(o);
    });
    const box = new T.Box3(),
      v = new T.Vector3();
    for (const [key, markers] of groups) {
      const path = paths[key],
        look = style(path.kind, key),
        first = markers[0];
      if (look.type === 'none') {
        this.hide(markers);
        continue;
      }
      first.scale.setScalar(1);
      first.updateWorldMatrix(true, true);
      box.setFromObject(first).getSize(v);
      const points = path.points.map(mm),
        pipe = look.type === 'liquid' ? root.getObjectByName(key) : null;
      let radius = 0.5 * Math.min(v.x, v.y, v.z) * (look.grow ?? 1);
      if (pipe) {
        pipe.updateWorldMatrix(true, true);
        radius = bore(pipe, points, first.parent.matrixWorld.clone().invert()) * 1.07 || radius;
      }
      let o;
      if (look.type === 'spray') o = spray(points, radius, look, seeds);
      else {
        const t = tube(points, radius, ...this.shape(look, seeds));
        o = new T.Mesh(t.geometry, streamMaterial(look, t.length, t.length / markers.length, radius));
        o.renderOrder = 3;
      }
      if (look.front) {
        o.renderOrder = 5;
        o.material.depthTest = false;
      }
      o.frustumCulled = false;
      o.userData.stream = key;
      // The viewer shows and hides this group with its view. Streams hides the tube inside when nothing flows.
      const holder = new T.Group();
      holder.name = 'Stream ' + key;
      holder.userData = { layer: first.userData.layer, role: first.userData.role, stream: key };
      holder.add(o);
      first.parent.add(holder);
      this.hide(markers);
      const item = {
        o,
        key,
        points,
        radius,
        look,
        kind: path.kind,
        speed: look.speed ?? 1,
        runs: o.isPoints ? 1 : markers.length,
        period: look.period ?? path.period ?? 2,
        phase: seeds(),
        u: o.isPoints ? o.material.uniforms : o.material.userData.flow,
      };
      this.list.push(item);
      this.byKey.set(key, item);
    }
  }
  // The beads stay in the file for the Blender film and the checks, but no view shows them.
  hide(markers) {
    for (const m of markers) {
      m.userData.layer = '0';
      m.visible = false;
    }
  }
  // Sides of the tube, number of lines, bundle radius and the pattern offsets.
  shape(look, seeds) {
    return look.type === 'air' ? [6, look.lines ?? 5, look.reach ?? 10, seeds] : [16, 1, 0, seeds];
  }
  update(clock, strength) {
    const dt = this.before === null ? 0 : clock - this.before;
    this.before = clock;
    // A jump on the timeline moves the fluid a little instead of spinning it through every missed cycle.
    const step = dt > 0 && dt < 0.5 ? dt : dt ? 0.03 : 0;
    for (const s of this.list) {
      const value = strength(s.kind, s.key) ?? 1,
        level = Math.min(1, Math.abs(value));
      if (s.u.kitWay && level > 0) s.u.kitWay.value = value < 0 ? -1 : 1;
      s.phase += (step / s.period) * s.runs * s.speed * (0.3 + 0.7 * level);
      (s.u.kitPhase ?? s.u.phase).value = s.phase % 1000;
      (s.u.kitLevel ?? s.u.level).value = level;
      s.o.visible = level > 0.004;
    }
  }
  tint(key, from, to = from) {
    const u = this.byKey.get(key)?.u;
    if (!u) return;
    (u.kitFrom ?? u.color).value.set(from);
    u.kitTo?.value.set(to);
  }
  warp(key, id, move) {
    const s = this.byKey.get(key);
    if (!s || s.o.isPoints || s.bend === id) return;
    s.bend = id;
    const r = bundle(s.points.map((p) => move(p.clone())), s.radius, ...this.shape(s.look, () => 0));
    for (const [name, list] of Object.entries({ position: r.position, normal: r.normal, uv: r.uv })) {
      const a = s.o.geometry.attributes[name];
      a.copyArray(list);
      a.needsUpdate = true;
    }
    s.u.kitLength.value = r.length;
  }
}

// Oil carried in the tooth spaces of a gear pump. A space fills at the inlet, travels round the casing wall
// and empties where the teeth mesh at the outlet. Add one for each gear, then call update() before a render.
//
//   new Pockets(gearNode, { teeth, tip, root, depth, phase, from, to, turn, color })
//
// tip, root and depth are the tooth radii and the gear width in mm. phase is the angle of the first tooth.
// from and to are the inlet and outlet as clock angles in degrees, seen from the front: 0 top, 90 right,
// 180 bottom, 270 left. turn is 1 when the gear runs clockwise and -1 the other way.
export class Pockets {
  constructor(gear, { teeth, tip, root, depth, phase = 0, from, to, turn, color = 0xff951a }) {
    Object.assign(this, { gear, teeth, phase, from: (from * Math.PI) / 180, turn });
    const full = Math.PI * 2,
      pitch = full / teeth,
      p = [];
    this.midRadius = (tip + root) * 0.0005;
    this.span = (((turn * (to - from) * Math.PI) / 180) % full + full) % full;
    // Outline of one space, from the root of the gap to the casing.
    for (const [u, r] of [[-0.13, root + 0.5], [0.13, root + 0.5], [0.33, tip], [0.36, tip * 1.035], [0, tip * 1.05], [-0.36, tip * 1.035], [-0.33, tip]])
      p.push(new T.Vector2(Math.sin(u * pitch) * r, Math.cos(u * pitch) * r).multiplyScalar(0.001));
    const d = depth * 0.001,
      g = new T.ExtrudeGeometry(new T.Shape(p), { depth: d * 0.94, bevelEnabled: false }).translate(0, 0, -d * 0.47);
    const m = new T.MeshStandardMaterial({ color, roughness: 0.18, emissive: color, emissiveIntensity: 0.22 });
    m.name = 'Stream';
    m.clone = () => m;
    this.mesh = new T.InstancedMesh(g, m, teeth);
    this.mesh.frustumCulled = false;
    this.mesh.userData.stream = 'pockets';
    gear.add(this.mesh);
    this.m = new T.Matrix4();
    this.s = new T.Matrix4();
    this.update();
  }
  update() {
    const full = Math.PI * 2;
    // Wrap on the inactive side so a pocket can empty smoothly at the outlet.
    const start = (full - this.span) / 2;
    for (let i = 0; i < this.teeth; i++) {
      const u = this.phase + ((i + 0.5) * full) / this.teeth,
        w = u - this.gear.rotation.z,
        s = (((this.turn * (w - this.from)) % full) + full + start) % full - start,
        a = Math.max(0, Math.min(1, (s + 0.22) / 0.4)),
        b = Math.max(0, Math.min(1, (this.span + 0.2 - s) / 0.4)),
        k = Math.max(0.0001, a * a * (3 - 2 * a) * b * b * (3 - 2 * b));
      // Reducing only depth left a bright full-size face between the meshing teeth.
      this.s.makeScale(k, k, k).setPosition(0, this.midRadius * (1 - k), 0);
      this.m.makeRotationZ(-u).multiply(this.s);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
