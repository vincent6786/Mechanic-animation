// Moving fluid, air and spray. Replaces the marker beads in the models with animated tubes and droplets.
//
//   const flow = new Streams(root, program, { styles, size });   before the viewer lists its objects
//   flow.update(clock, (kind, key) => strength 0..1);            before each render
//   flow.tint(key, fromColour, toColour);                        optional, colour change along one path
//
// styles maps a path kind to { type, color, core, grow, speed }:
//   type 'liquid'  glossy tube with bright runs that travel with the flow
//   type 'air'     soft ribbon, faded at both ends
//   type 'spray'   loose droplets that spread along the path
// Marker nodes carry userData.drive 'flow' and userData.path. Their parent, view layer and role are reused.
import * as T from 'three';

const mm = (p) => new T.Vector3(p[0], p[2], -p[1]).multiplyScalar(0.001);
const kinds = { liquid: 0, air: 1 };

function tube(points, radius, sides) {
  const n = points.length,
    position = [],
    normal = [],
    uv = [],
    index = [];
  const tangent = points.map((p, i) =>
    new T.Vector3().subVectors(points[Math.min(i + 1, n - 1)], points[Math.max(i - 1, 0)]).normalize(),
  );
  const up = Math.abs(tangent[0].y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
  let a = new T.Vector3().crossVectors(tangent[0], up).normalize(),
    length = 0;
  const b = new T.Vector3(),
    v = new T.Vector3();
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
      if (i && j) {
        const k = i * (sides + 1) + j,
          q = k - sides - 1;
        index.push(q - 1, k - 1, q, k - 1, k, q);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return { geometry: g, length: length * 1000 };
}

function streamMaterial(style, length, gap) {
  const u = {
    kitPhase: { value: 0 },
    kitLevel: { value: 1 },
    kitGap: { value: gap },
    kitLength: { value: length },
    kitAir: { value: kinds[style.type] },
    kitFrom: { value: new T.Color(style.color) },
    kitTo: { value: new T.Color(style.color) },
    kitCore: { value: new T.Color(style.core ?? 0xffffff) },
  };
  const m = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: style.type === 'air' ? 0.9 : 0.2,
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
      .replace('#include <common>', '#include <common>\nvarying float vAlong;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vAlong = uv.x;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vAlong;
uniform float kitPhase, kitLevel, kitGap, kitLength, kitAir;
uniform vec3 kitFrom, kitTo, kitCore;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  float kf = vAlong / kitLength;
  float ky = fract( vAlong / kitGap - kitPhase );
  float run = smoothstep( 0.08, 0.86, ky ) * ( 1.0 - smoothstep( 0.9, 0.985, ky ) );
  float kr = clamp( abs( dot( normal, normalize( vViewPosition ) ) ), 0.0, 1.0 );
  float ends = smoothstep( 0.0, 0.045, kf ) * ( 1.0 - smoothstep( 0.955, 1.0, kf ) );
  vec3 kc = mix( kitFrom, kitTo, smoothstep( 0.0, 1.0, kf ) );
  float body, glow;
  if ( kitAir > 0.5 ) {
    ends = smoothstep( 0.0, 0.18, kf ) * ( 1.0 - smoothstep( 0.8, 1.0, kf ) );
    body = pow( kr, 2.4 ) * ( 0.1 + 0.62 * run );
    glow = 0.5 + 0.45 * run;
  } else {
    body = mix( 0.62, 0.3, kr ) + 0.62 * run;
    glow = 0.2 + 0.95 * run * ( 0.45 + 0.55 * kr );
  }
  diffuseColor.rgb = kc * ( kitAir > 0.5 ? 0.3 : 0.62 );
  diffuseColor.a = clamp( body, 0.0, 1.0 ) * ends * smoothstep( 0.0, 0.16, kitLevel ) * ( 0.45 + 0.55 * kitLevel );`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
  totalEmissiveRadiance += mix( kc, kitCore, 0.38 * run * run * kr ) * glow * ( 0.5 + 0.5 * kitLevel );`,
      );
  };
  m.customProgramCacheKey = () => 'kit-flow';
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
  vec3 c = mix( color, core, smoothstep( 0.7, 0.0, d ) * ( 0.25 + 0.4 * vTone ) );
  gl_FragColor = vec4( c, vFade * ( 1.0 - d * d ) * 0.92 );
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
  constructor(root, program, { styles, size = () => 1, paths = program.paths } = {}) {
    this.list = [];
    this.byKey = new Map();
    this.before = null;
    let a = 7;
    const seeds = () => (a = (a * 16807) % 2147483647) / 2147483647;
    const groups = new Map();
    root.traverse((o) => {
      const { drive, path } = o.userData;
      if (drive !== 'flow' || !paths[path] || !styles[paths[path].kind]) return;
      if (!groups.has(path)) groups.set(path, []);
      groups.get(path).push(o);
    });
    const box = new T.Box3(),
      v = new T.Vector3();
    for (const [key, markers] of groups) {
      const path = paths[key],
        style = styles[path.kind],
        first = markers[0];
      first.scale.setScalar(1);
      first.updateWorldMatrix(true, true);
      box.setFromObject(first).getSize(v);
      const radius = 0.5 * Math.min(v.x, v.y, v.z) * (style.grow ?? 1) * size(path, key),
        points = path.points.map(mm);
      const length = path.lengths.at(-1),
        gap = length / markers.length;
      let o;
      if (style.type === 'spray') o = spray(points, radius, style, seeds);
      else {
        const t = tube(points, radius, 12);
        o = new T.Mesh(t.geometry, streamMaterial(style, t.length, gap));
        o.renderOrder = 3;
      }
      o.name = 'Stream ' + key;
      o.userData = { layer: first.userData.layer, role: first.userData.role, stream: key };
      first.parent.add(o);
      // The beads stay in the file for the Blender film and the checks, but no view shows them.
      for (const m of markers) {
        m.userData.layer = '0';
        m.visible = false;
      }
      const item = { o, key, kind: path.kind, style, runs: markers.length, period: path.period ?? 2, phase: seeds() };
      this.list.push(item);
      this.byKey.set(key, item);
    }
  }
  update(clock, strength) {
    const dt = this.before === null ? 0 : clock - this.before;
    this.before = clock;
    const step = dt > 0 && dt < 0.5 ? dt : dt > 0 || dt < 0 ? 0.03 : 0;
    for (const s of this.list) {
      const level = Math.max(0, Math.min(1, strength(s.kind, s.key) ?? 1));
      const u = s.o.isPoints ? s.o.material.uniforms : s.o.material.userData.flow;
      const cycles = s.o.isPoints ? 1 : s.runs;
      s.phase += (step / s.period) * cycles * (s.style.speed ?? 1) * (0.3 + 0.7 * level);
      (u.kitPhase ?? u.phase).value = s.phase % 1000;
      (u.kitLevel ?? u.level).value = level;
      s.level = level;
      // An empty path is skipped by drawing nothing, so the view logic keeps control of visibility.
      s.o.layers.mask = level > 0.004 ? s.o.layers.mask | 1 : s.o.layers.mask & ~1;
    }
  }
  tint(key, from, to = from) {
    const u = this.byKey.get(key)?.o.material.userData.flow;
    if (!u) return;
    u.kitFrom.value.set(from);
    u.kitTo.value.set(to);
  }
}
