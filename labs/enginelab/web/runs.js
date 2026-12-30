// Current on a live wire: a bright tube with runs that travel with the supply. A dead wire stays dark.
import * as T from 'three';

// Straight legs with a short bend at each corner. Points are in metres.
function path(points, bend = 0.016) {
  const curve = new T.CurvePath();
  let from = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const at = points[i],
      back = at.clone().sub(from),
      on = points[i + 1].clone().sub(at),
      a = at.clone().sub(back.setLength(Math.min(bend, back.length() / 2))),
      b = at.clone().add(on.setLength(Math.min(bend, on.length() / 2)));
    curve.add(new T.LineCurve3(from, a));
    curve.add(new T.QuadraticBezierCurve3(a, at, b));
    from = b;
  }
  curve.add(new T.LineCurve3(from, points.at(-1)));
  return curve;
}

export class Run extends T.Mesh {
  constructor(points, radius = 0.007) {
    const curve = Array.isArray(points) ? path(points) : points,
      length = curve.getLength(),
      uniforms = { color: { value: new T.Color() }, phase: { value: 0 }, length: { value: length * 1000 } },
      material = new T.ShaderMaterial({
        uniforms,
        vertexShader: `
varying vec2 vUv;
varying vec3 vN;
void main() {
  vUv = uv;
  vN = normalMatrix * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,
        fragmentShader: `
uniform vec3 color;
uniform float phase, length;
varying vec2 vUv;
varying vec3 vN;
void main() {
  float y = fract( vUv.x * length / 74.0 - phase );
  float run = smoothstep( 0.1, 0.8, y ) * ( 1.0 - smoothstep( 0.88, 0.98, y ) );
  float face = abs( normalize( vN ).z );
  vec3 c = color * ( 0.3 + 0.4 * face + 0.75 * run ) + vec3( 0.75 ) * run * run * run * face;
  gl_FragColor = vec4( c, 1.0 );
  #include <colorspace_fragment>
}`,
        toneMapped: false,
      });
    // The viewers write these on selected parts.
    material.emissive = new T.Color(0);
    material.color = uniforms.color.value;
    material.emissiveIntensity = 0;
    super(new T.TubeGeometry(curve, Math.ceil(length / 0.005), radius, 10), material);
    this.frustumCulled = false;
    this.way = 1;
  }
  // on: whether it carries current. way: -1 runs toward the first point.
  set(on, color, way = 1) {
    this.visible = !!on;
    this.material.uniforms.color.value.set(color);
    this.way = way;
  }
  // seconds of model time since the last picture.
  advance(seconds) {
    const u = this.material.uniforms.phase;
    u.value = (u.value + seconds * 1.7 * this.way) % 1000;
  }
}

// The starting circuit of the engine model. Its wire markers give the cable routes; the runs replace them.
export function cableRuns(root) {
  const byCable = new Map();
  root.traverse((o) => {
    if (o.userData.drive !== 'flow') return;
    // The markers stay in the file for the Blender film, but the page does not draw them.
    o.traverse((m) => m.isMesh && (m.material = m.material.clone()) && (m.material.visible = false));
    if (!byCable.has(o.userData.index)) byCable.set(o.userData.index, o);
  });
  return [...byCable].map(([index, marker]) => {
    const p = marker.userData.path,
      points = [];
    for (let i = 0; i < p.length; i += 3)
      points.push(new T.Vector3(p[i], p[i + 2], -p[i + 1]).multiplyScalar(0.001));
    // Cables 2 and 3 are the thin switch circuit, the others carry the heavy feed.
    const control = index === 2 || index === 3,
      run = new Run(new T.CatmullRomCurve3(points, false, 'catmullrom', 0.5), control ? 0.0042 : 0.0068),
      holder = new T.Group();
    holder.userData = { layer: marker.userData.layer, role: marker.userData.role };
    holder.add(run);
    marker.parent.add(holder);
    run.set(false, control ? 0x2ba8ff : 0xff7d1e);
    return {
      run,
      holder,
      // state: a sample of the engine motion.
      update(state, seconds) {
        run.visible = !state.dead && !!(index < 2 ? state.relay : index < 4 ? state.key : state.motor);
        run.advance(seconds);
      },
    };
  });
}
