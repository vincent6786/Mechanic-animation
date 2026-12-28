// A gas volume attached to the cutaway, in the local frame of the bore.
// t = 0 at the start of intake, 1 at BDC, 2 at compression TDC, 3 at BDC.
import * as T from 'three';
import { wrap, colors, cylinder } from './state.js';
export function gas(root, port = true) {
  const group = new T.Group();
  root.add(group);
  const mat = new T.ShaderMaterial({
    uniforms: {
      orientation: { value: port ? 1 : -1 },
      t: { value: 0 },
      hot: { value: 0 },
      rich: { value: 0 },
      air: { value: 1 },
      flash: { value: 0 },
      plugs: { value: new T.Vector2() },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 pos;
   void main(){pos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 pos;
   uniform float t,hot,rich,orientation,air,flash;
   uniform vec2 plugs;
   void main(){
    vec2 p=vec2(pos.y,-pos.x);
    if (orientation<0.) p.x=-p.x;
    float cycle=mod(t,4.);
    float cr=smoothstep(.97,1.34,cycle);
    vec3 fresh=mix(vec3(.14,.62,1.),vec3(.14,.88,.99),rich);
    vec3 col=mix(fresh,vec3(.59,.41,1.),cr*.9);
    float burn=hot*smoothstep(1.86111,1.93,cycle);
    float flame=min(distance(p,vec2(-.34,.55))+(1.-plugs.x)*4.,distance(p,vec2(-.34,-.55))+(1.-plugs.y)*4.);
    float radius=max(0.,cycle-1.86111)*4.4;
    float edge=1.-smoothstep(.0,.095,abs(flame-radius));
    col=mix(col,mix(vec3(1.,.85,.30),vec3(1.,.26,.035),smoothstep(2.,2.7,cycle)),burn*(1.-smoothstep(radius,radius+.06,flame)));
    col+=vec3(.66,.62,.42)*edge*burn;
    col=mix(col,mix(fresh,vec3(.64,.74,.84),hot),smoothstep(2.72,3.10,cycle));
    float whorl=sin(19.*length(p-vec2(.18,.27))+cycle*13.+sin(6.*p.y-cycle*8.));
    float rim=smoothstep(.67,1.,abs(p.y));
    float arc=flash*(1.-smoothstep(.02,.135,flame));
    vec3 gasColor=mix(vec3(.18,.23,.30),col*(.91+whorl*.07)+.12*rim,air);
    gl_FragColor=vec4(mix(gasColor,vec3(.95,.99,1.),arc),min(1.,.17+air*(.34+.23*rim+.09*burn)+arc));
   }`,
  });
  const body = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 48), mat);
  body.rotation.z = -Math.PI / 2;
  body.renderOrder = 2;
  group.add(body);
  // Rotate the two idealized flame origins into the cut plane for readability.
  return function (t, piston, feed, fire, top = true, bottom = true, air = true, flash = false) {
    const wall = port ? -0.097 : 0.31438,
      end = port ? piston : piston + 0.051;
    const length = Math.abs(wall - end),
      radius = port ? 0.127 : 0.063;
    body.scale.set(radius, length, radius);
    body.position.x = (end + wall) / 2;
    const u = mat.uniforms;
    u.t.value = wrap(t, 4);
    u.rich.value = Number(feed);
    u.hot.value = Number(fire);
    u.air.value = Number(air);
    u.flash.value = Number(flash);
    u.plugs.value.set(+top, +bottom);
    group.visible = length > 0.0005;
  };
}
export function portGas(root) {
  const mount = root.getObjectByName('Piston_crown').parent,
    crown = root.getObjectByName('Piston_crown');
  const fill = gas(mount);
  const trail = new T.CatmullRomCurve3(
    [
      [-0.06, -0.053, 0.029],
      [-0.113, -0.044, 0.027],
      [-0.159, -0.117, 0.027],
      [-0.223, -0.17, 0.027],
      [-0.425, -0.17, 0.027],
    ].map((p) => new T.Vector3(...p)),
  );
  const exhaust = new T.InstancedMesh(
    new T.SphereGeometry(0.006, 8, 6),
    new T.MeshBasicMaterial({ color: 0xc7d6ef, transparent: true, opacity: 0.75, depthWrite: false }),
    52,
  );
  exhaust.frustumCulled = false;
  mount.add(exhaust);
  const o = new T.Object3D();
  return function (t, feed, burn, turn = true, top = true, bottom = true, air = true, flash = false) {
    t = wrap(t, 4);
    fill(t, crown.position.x, feed, burn, top, bottom, air, flash);
    exhaust.visible = turn && air && t >= 3;
    if (!exhaust.visible) return;
    exhaust.material.color.set(burn ? colors[3] : colors[0]);
    for (let k = 0; k < exhaust.count; k++) {
      let f = (t * 1.5 + k * 0.618) % 1;
      trail.getPointAt(f, o.position);
      o.position.y += 0.015 * Math.sin(k * 42 + f * 7);
      o.position.z += 0.013 * Math.cos(k * 1.7);
      o.scale.setScalar((0.75 + Math.sin(k * 3) * 0.27) * Math.min(1, Math.sin(Math.PI * t) ** 2 * 4));
      o.updateMatrix();
      exhaust.setMatrixAt(k, o.matrix);
    }
    exhaust.instanceMatrix.needsUpdate = true;
  };
}
// Independent labs have no starter or wind input. Explicit restart, no auto-start on restoring a feed.
export function bench(kind) {
  const state = { speed: 1, electric: 0 };
  const b = document.createElement('button');
  b.type = 'button';
  b.style.cssText =
    'background:#123540;border:1px solid #429c99;border-radius:6px;color:#91f4df;padding:7px 9px;font:600 12px system-ui;cursor:pointer';
  b.textContent = 'Restart model';
  b.hidden = true;
  document.querySelector('#play').insertAdjacentElement('afterend', b);
  const tag = document.createElement('div');
  tag.style.cssText =
    'position:absolute;bottom:6px;left:50%;transform:translateX(-50%);padding:5px 9px;background:#07111dee;border-radius:5px;font:600 11px system-ui;z-index:4;pointer-events:none;width:max-content;max-width:97%;text-align:center';
  document.querySelector('#model').parentElement.append(tag);
  return {
    state,
    button: b,
    reset() {
      state.speed = 1;
      state.electric = 0;
    },
    step(dt, ok) {
      state.electric += dt;
      if (!ok) state.speed = Math.max(0, state.speed - 1.6 * dt);
      else if (state.speed > 0) state.speed = Math.min(1, state.speed + dt * 2);
      return dt * state.speed;
    },
    show(port, t, ok, demo) {
      b.hidden = demo || !!state.speed;
      b.disabled = !ok;
      tag.hidden = !port && !!state.speed;
      let n = Math.floor(wrap(t, 4));
      tag.innerHTML = !state.speed
        ? '<strong style="color:#ffbc7f">Shaft stopped · ' +
          (ok ? 'Restart model to turn' : 'Restore ' + kind + ' first') +
          '</strong>'
        : !ok
          ? '<b style="color:#ffd392">Coasting · no combustion</b>'
          : colors
              .map(
                (c, j) =>
                  '<span style="color:' +
                  c +
                  ';opacity:' +
                  (j === n ? 1 : 0.62) +
                  '">' +
                  (j === n ? '● ' : '') +
                  ['Intake', 'Compress', 'Burn / expand', 'Exhaust'][j] +
                  '</span>',
              )
              .join(' &nbsp; ');
    },
  };
}

export function engineGas(body) {
  return [1, 2, 3, 4].map((n) => {
    const node = body.getObjectByName('Piston_' + n);
    const holder = new T.Group();
    node.parent.add(holder);
    holder.position.z = node.position.z;
    if (n % 2 === 0) holder.rotation.y = Math.PI;
    const fill = gas(holder, false);
    return (s, i, visible) => {
      holder.visible = visible;
      if (!visible) return;
      const c = cylinder(s, n, i);
      fill(c.a / 180, Math.abs(node.position.x), c.charge, c.burn, c.flameTop, c.flameBottom, c.air, c.spark);
    };
  });
}
