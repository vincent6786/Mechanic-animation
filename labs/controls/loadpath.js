// A short bright run along the rods and cables between the hand and the surface, only while they move.
import * as T from 'three';
import { holdOf, placed } from '../aircraft/web/proportions.js';

const GAP = 0.55,
  SPEED = 1.5,
  FADE = 0.45;
const vertex = `varying float vAlong;
uniform float start, len;
void main() {
  vAlong = start + uv.y * len;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const fragment = `uniform vec3 color;
uniform float phase, way, level;
varying float vAlong;
void main() {
  float k = fract((way * vAlong - phase) / ${GAP.toFixed(2)});
  float run = smoothstep(0.42, 0.86, k) * (1.0 - smoothstep(0.9, 0.98, k));
  float a = level * (0.2 + 0.8 * run);
  gl_FragColor = vec4(mix(color, vec3(1.0), run * run * 0.75), a);
  #include <colorspace_fragment>
}`;

export class LoadPath {
  constructor(scene, root, colors) {
    root.updateMatrixWorld(true);
    const node = (n) => root.getObjectByName(n);
    // Pin or pivot of a moving part.
    const at = (n) => {
      const o = node(n);
      return () => [o.getWorldPosition(new T.Vector3())];
    };
    // Both joints of a rod. The rods are unit shafts along their own axis, scaled to length.
    const rod = (n) => {
      const o = node(n),
        back = o.matrixWorld.clone().invert(),
        box = new T.Box3(),
        m = new T.Matrix4();
      o.traverse((c) => {
        if (!c.isMesh) return;
        c.geometry.computeBoundingBox();
        box.union(c.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(back, c.matrixWorld)));
      });
      const c = box.getCenter(new T.Vector3()),
        ends = [new T.Vector3(c.x, box.min.y, c.z), new T.Vector3(c.x, box.max.y, c.z)];
      return () => ends.map((p) => p.clone().applyMatrix4(o.matrixWorld));
    };
    const fixed = (n) => {
      const c = node(n).userData.cable,
        hold = holdOf(node(n)),
        list = [];
      for (let i = 0; i < c.length; i += 3) list.push(new T.Vector3(...placed([c[i], c[i + 2], c[i + 1]].map((k) => k / 1000), hold)));
      return () => list;
    };
    const point = (...p) => () => [new T.Vector3(...placed(p, 'span'))];
    const chains = [
      ...['L', 'R'].map((s) => ({
        axis: 0,
        r: 17,
        parts: [
          at('Stick_output_-1'),
          point(-0.272, 0.635, 2.11),
          point(0, 0.635, 2.11),
          at('Roll_mixer'),
          at('Aileron_drive'),
          rod('Aileron_span_' + s),
          at('Aileron_crank_' + s),
          rod('Aileron_short_' + s),
          at('Aileron_horn_' + s),
        ],
      })),
      {
        axis: 1,
        r: 18,
        parts: [
          point(-0.272, 0.741, 2.11),
          at('Elevator_crossbar'),
          at('Pitch_lever'),
          rod('Elevator_pushrod_1'),
          at('Pitch_relay'),
          rod('Elevator_pushrod_2'),
          at('Pitch_tail_crank'),
          rod('Elevator_pushrod_3'),
          at('Elevator_horn'),
        ],
      },
      // Only the cable in tension carries the load: the left one for right rudder.
      ...[
        ['L', 1],
        ['R', -1],
      ].map(([s, pull]) => ({
        axis: 2,
        r: 13,
        pull,
        parts: [
          rod('Cable_forward_' + s),
          fixed('Rudder_guides_' + s),
          rod('Cable_aft_' + s),
          at('Rudder_quadrant'),
        ],
      })),
      ...['L', 'R'].map((s) => ({
        axis: 3,
        r: 17,
        parts: [
          at('Flap_switch'),
          fixed('Flap_command_wire'),
          rod('Flap_jackscrew'),
          at('Flap_drive'),
          rod('Flap_span_' + s),
          at('Flap_crank_' + s),
          rod('Flap_short_' + s),
          at('Flap_horn_' + s),
        ],
      })),
      {
        axis: 4,
        r: 12,
        parts: [at('Pitch_trim_wheel'), fixed('Trim_cable'), rod('Trim_output'), at('Trim_tab')],
      },
    ];
    const shaft = new T.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0);
    this.phase = 0;
    this.axes = colors.map(() => ({ level: 0, way: 1, sign: 1 }));
    this.chains = chains.map((chain) => {
      const group = new T.Group();
      group.visible = false;
      scene.add(group);
      const uniforms = { color: { value: new T.Color(colors[chain.axis]) }, phase: { value: 0 } };
      uniforms.way = { value: 1 };
      uniforms.level = { value: 0 };
      return { ...chain, group, uniforms, segments: [] };
    });
    this.shaft = shaft;
  }
  // Call with the axes that moved in this frame. sign is the direction, way -1 runs from the surface.
  push(axis, sign, way) {
    Object.assign(this.axes[axis], { level: 1, sign, way });
  }
  get busy() {
    return this.axes.some((a) => a.level > 0);
  }
  clear() {
    for (const a of this.axes) a.level = 0;
    for (const c of this.chains) c.group.visible = false;
  }
  // shown(axis) tells if this view has the path. xray draws it through the skin. thin is the least radius, wide scales it.
  update(dt, { shown, xray, thin, wide = 1, still }) {
    if (!still) this.phase = (this.phase + dt * SPEED) % (GAP * 100);
    for (const a of this.axes) a.level = Math.max(0, a.level - Math.min(dt, 0.05) / FADE);
    const from = new T.Vector3(),
      dir = new T.Vector3(),
      up = new T.Vector3(0, 1, 0);
    for (const c of this.chains) {
      const a = this.axes[c.axis];
      c.group.visible = a.level > 0 && shown(c.axis) && (!c.pull || c.pull === a.sign);
      if (!c.group.visible) continue;
      const points = c.parts.flatMap((p) => p()),
        radius = Math.max((c.r * wide) / 1000, thin);
      c.uniforms.phase.value = this.phase;
      c.uniforms.way.value = a.way;
      c.uniforms.level.value = Math.min(1, a.level * 2.5);
      let length = 0;
      for (let i = 1; i < points.length; i++) {
        const s = (c.segments[i - 1] ??= this.segment(c));
        from.copy(points[i - 1]);
        dir.subVectors(points[i], from);
        const d = dir.length();
        s.visible = d > 0.002;
        s.position.copy(from);
        s.scale.set(radius, d, radius);
        s.quaternion.setFromUnitVectors(up, dir.normalize());
        s.material.uniforms.start.value = length;
        s.material.uniforms.len.value = d;
        s.material.depthTest = !xray;
        length += d;
      }
    }
  }
  segment(c) {
    const m = new T.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { ...c.uniforms, start: { value: 0 }, len: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
      mesh = new T.Mesh(this.shaft, m);
    mesh.renderOrder = 6;
    mesh.frustumCulled = false;
    c.group.add(mesh);
    return mesh;
  }
}
