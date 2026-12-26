// Shared picture pipeline for every lab: studio light, surface finish, contact shading and outlines.
//
//   const look = new Look({ renderer, scene, camera, software, wake });
//   finish(material);            once per cloned material, picks the surface from the material name
//   look.render();               replaces renderer.render(scene, camera)
//   look.hover(meshes)           soft outline under the pointer
//   look.focus(meshes)           bright part, dimmed surroundings, visible through whatever hides it
//   look.pick(x, y)              mesh under a point in CSS pixels, without a CPU ray through the model
//
// A software renderer or a slow device falls back to the plain Three.js picture. Add ?look=full or
// ?look=lite to the address to force either one, for example when taking test screenshots.
import * as T from 'three';

const FOCUS = 5,
  HOVER = 6,
  SOLID = 7,
  GLASS = 8;

// ---------------------------------------------------------------------------------------- surfaces
// grain: texture size in mm. bump: how deep the grain reads. vary: roughness change. tint: colour change.
const surface = {
  cast: { grain: 30, bump: 0.5, vary: 0.12, tint: 0.07, metal: 0.62, rough: 0.52 },
  metal: { grain: 90, bump: 0.035, vary: 0.1, tint: 0.03, metal: 0.92, rough: 0.27 },
  dark: { grain: 70, bump: 0.07, vary: 0.12, tint: 0.05, metal: 0.8, rough: 0.36 },
  paint: { grain: 26, bump: 0.05, vary: 0.05, tint: 0.02, rough: 0.3 },
  rubber: { grain: 16, bump: 0.34, vary: 0.08, tint: 0.1, metal: 0, rough: 0.72 },
  cut: { grain: 40, bump: 0.05, vary: 0.05, tint: 0.03, metal: 0.12, rough: 0.5, hatch: 0.24 },
};
const names = {
  cast: 'Cast alloy|Fin edge|Rim|Frame|Gunmetal|Oil filter',
  metal: 'Aluminum|Chromium|Nickel|Bronze|Brass|Copper|Burnished|Bright edge|Edge|Wire|Anodized|Linen',
  dark: 'Steel|Forged steel|Nitrided steel|Exhaust|Track|Shadow',
  paint:
    'Porcelain|Vermilion|Oxide|Cobalt|Body|Enamel|Slate|Blade|Clamp|Sleeve|Pinstripe|Flight blue|Lagoon|Flaps|Stripe|Underwing|Ceramic|Seam|Hydraulic|Fuel tank|Fuel feed|Landing light|Position red|Position green|Coral|Red edge|Amber|Pitch|Roll|Yaw|Trim|North|South|Panel|Blue knob|Ruby|Bone|Line|Casing|Bezel',
  rubber: 'Rubber|RubberBlue|Hose|Seal|Graphite|Carbon|Black|Pad|Leather|Seat insert|Seat piping|Paper|Dark',
  cut: 'Cut|Section|Section orange|Pale|Flash',
};
const kindOf = new Map(Object.entries(names).flatMap(([k, v]) => v.split('|').map((n) => [n, k])));

function lattice(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Tiling value noise. Channels: R and G slope of the fine grain, B broad blotches, A long scratches.
let grainTexture;
function grain() {
  if (grainTexture) return grainTexture;
  const n = 256,
    data = new Uint8Array(n * n * 4),
    random = lattice(40180);
  const smooth = (x) => x * x * (3 - 2 * x);
  const octave = (px, py) => {
    const v = Array.from({ length: px * py }, random);
    return (x, y) => {
      const u = (x / n) * px,
        w = (y / n) * py,
        i = Math.floor(u),
        j = Math.floor(w),
        a = smooth(u - i),
        b = smooth(w - j),
        g = (p, q) => v[(p % px) + (q % py) * px];
      return (
        (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b
      );
    };
  };
  const fine = [octave(24, 24), octave(48, 48), octave(96, 96)],
    broad = [octave(4, 4), octave(9, 9), octave(18, 18)],
    lines = [octave(3, 110), octave(5, 64)];
  const height = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      height[x + y * n] = fine[0](x, y) * 0.5 + fine[1](x, y) * 0.32 + fine[2](x, y) * 0.18;
  const h = (x, y) => height[((x + n) % n) + ((y + n) % n) * n];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * (x + y * n),
        byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
      data[i] = byte(0.5 + (h(x + 1, y) - h(x - 1, y)) * 1.7);
      data[i + 1] = byte(0.5 + (h(x, y + 1) - h(x, y - 1)) * 1.7);
      data[i + 2] = byte(broad[0](x, y) * 0.45 + broad[1](x, y) * 0.33 + broad[2](x, y) * 0.22);
      data[i + 3] = byte(lines[0](x, y) * 0.6 + lines[1](x, y) * 0.4);
    }
  grainTexture = new T.DataTexture(data, n, n, T.RGBAFormat);
  grainTexture.wrapS = grainTexture.wrapT = T.RepeatWrapping;
  grainTexture.minFilter = T.LinearMipmapLinearFilter;
  grainTexture.magFilter = T.LinearFilter;
  grainTexture.generateMipmaps = true;
  grainTexture.anisotropy = 4;
  grainTexture.needsUpdate = true;
  return grainTexture;
}

// Adds the surface to a MeshStandardMaterial. The pattern is measured in millimetres on the part itself,
// so it stays on a moving part and keeps one size across meshes with different internal scales.
export function finish(material, kind = kindOf.get(material.name)) {
  const s = surface[kind];
  if (!s || !material.isMeshStandardMaterial || material.userData.finish) return material;
  material.userData.finish = kind;
  if (s.metal !== undefined) material.metalness = s.metal * 0.75 + material.metalness * 0.25;
  material.roughness = s.rough * 0.65 + material.roughness * 0.35;
  const amount = new T.Vector4(s.grain, s.bump, s.vary, s.tint),
    hatch = s.hatch ?? 0;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.kitGrain = { value: grain() };
    shader.uniforms.kitSurface = { value: amount };
    shader.uniforms.kitHatch = { value: hatch };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKitP;\nvarying vec3 vKitN;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  vKitP = position * 1000.0 * vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), length( modelMatrix[ 2 ].xyz ) );
  vKitN = normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vKitP;
varying vec3 vKitN;
uniform sampler2D kitGrain;
uniform vec4 kitSurface;
uniform float kitHatch;
uniform mat3 normalMatrix;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  {
    vec3 kn = normalize( vKitN );
    vec3 kb = pow( abs( kn ), vec3( 4.0 ) );
    kb /= kb.x + kb.y + kb.z;
    vec3 kp = vKitP / kitSurface.x;
    vec4 ka = texture2D( kitGrain, kp.yz ), kc = texture2D( kitGrain, kp.zx ), kd = texture2D( kitGrain, kp.xy );
    vec4 kt = ka * kb.x + kc * kb.y + kd * kb.z;
    vec3 kg = vec3( 0.0, ka.rg - 0.5 ) * kb.x + vec3( kc.g - 0.5, 0.0, kc.r - 0.5 ) * kb.y + vec3( kd.rg - 0.5, 0.0 ) * kb.z;
    kg -= kn * dot( kg, kn );
    normal = normalize( normal - kitSurface.y * ( normalMatrix * kg ) / length( normalMatrix * kn ) * faceDirection );
    float kv = kt.b - 0.5;
    roughnessFactor = clamp( roughnessFactor + kitSurface.z * ( kv * 1.5 + ( kt.a - 0.5 ) * 0.9 ), 0.09, 1.0 );
    diffuseColor.rgb *= 1.0 + kitSurface.w * ( kv * 1.7 + ( kt.a - 0.5 ) * 0.5 );
    if ( kitHatch > 0.0 ) {
      vec3 kq = step( kb.yzx, kb ) * step( kb.zxy, kb );
      float line = kq.x > 0.5 ? vKitP.y + vKitP.z : kq.y > 0.5 ? vKitP.z + vKitP.x : vKitP.x + vKitP.y;
      float width = max( length( vec2( dFdx( vKitP.x + vKitP.y + vKitP.z ), dFdy( vKitP.x + vKitP.y + vKitP.z ) ) ), 1e-4 );
      float gap = exp2( floor( log2( width * 13.0 ) + 0.5 ) );
      diffuseColor.rgb *= 1.0 - kitHatch * ( 1.0 - smoothstep( 0.35, 1.35, abs( fract( line / gap ) - 0.5 ) * gap / width ) );
    }
  }`,
      );
  };
  material.customProgramCacheKey = () => 'kit-finish';
  material.needsUpdate = true;
  return material;
}

// ------------------------------------------------------------------------------------------- light
// Dark studio with large soft panels. Metals show long highlights and the outline of the panels.
export function studio(renderer, scene, intensity = 0.8) {
  const room = new T.Scene(),
    box = new T.BoxGeometry(1, 1, 1),
    made = [];
  const panel = (color, power, p, s) => {
    const m = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide });
    const o = new T.Mesh(box, m);
    o.position.set(...p);
    o.scale.set(...s);
    o.lookAt(0, 0, 0);
    room.add(o);
    made.push(m);
  };
  const shell = new T.SphereGeometry(20, 32, 24),
    c = [],
    v = new T.Vector3(),
    low = new T.Color(0x232c35),
    mid = new T.Color(0x6b8196),
    high = new T.Color(0xc6d3df),
    mix = new T.Color();
  for (let i = 0; i < shell.attributes.position.count; i++) {
    const y = v.fromBufferAttribute(shell.attributes.position, i).normalize().y;
    mix.copy(y < 0 ? low : mid).lerp(y < 0 ? mid : high, y < 0 ? 1 + y : y);
    c.push(mix.r, mix.g, mix.b);
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const sky = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide });
  room.add(new T.Mesh(shell, sky));
  made.push(sky);
  panel(0xfff1de, 8.5, [-5, 7, 7], [6.4, 3.6, 0.1]);
  panel(0xdcebff, 6.5, [8, 2.4, 4.4], [1.3, 7, 0.1]);
  panel(0xcfe4ff, 7.5, [1.5, 6, -8], [8, 1.6, 0.1]);
  panel(0xffffff, 1.7, [0.5, 10, 0.5], [3.6, 3.6, 0.1]);
  panel(0xbfd6f2, 2.6, [-9, 0.4, 2], [0.9, 5, 0.1]);
  panel(0xffdcb8, 1.3, [2, -7, 5], [6, 2, 0.1]);
  const gen = new T.PMREMGenerator(renderer);
  scene.environment = gen.fromScene(room, 0.012).texture;
  scene.environmentIntensity = intensity;
  gen.dispose();
  made.forEach((m) => m.dispose());
  box.dispose();
  shell.dispose();
}

// ---------------------------------------------------------------------------------------- pipeline
const screen = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
const common = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tDepth;
uniform mat4 inverse;
vec3 point( vec2 uv ) { vec4 p = inverse * vec4( vec3( uv, texture2D( tDepth, uv ).x ) * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }`;
const occlusion =
  common +
  /* glsl */ `
uniform vec2 px;
uniform vec2 reach;
uniform float radius;
void main() {
  if ( texture2D( tDepth, vUv ).x >= 1.0 ) { gl_FragColor = vec4( 1.0 ); return; }
  vec3 p = point( vUv );
  vec3 l = p - point( vUv - vec2( px.x, 0.0 ) ), r = point( vUv + vec2( px.x, 0.0 ) ) - p;
  vec3 d = p - point( vUv - vec2( 0.0, px.y ) ), u = point( vUv + vec2( 0.0, px.y ) ) - p;
  vec3 n = normalize( cross( abs( l.z ) < abs( r.z ) ? l : r, abs( d.z ) < abs( u.z ) ? d : u ) );
  float noise = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
  float sum = 0.0;
  for ( int i = 0; i < SAMPLES; i ++ ) {
    float a = ( float( i ) + noise ) / float( SAMPLES );
    float t = float( i ) * 2.39996323 + noise * 6.2831853;
    vec3 v = point( vUv + vec2( cos( t ), sin( t ) ) * reach * a * ( 0.25 + 0.75 * a ) ) - p;
    float vv = dot( v, v );
    float f = max( 0.0, 1.0 - vv / ( radius * radius ) );
    sum += f * f * max( 0.0, ( dot( v, n ) - radius * 0.012 ) / ( sqrt( vv ) + radius * 0.02 ) );
  }
  float ao = clamp( 1.0 - 2.1 * sum / float( SAMPLES ), 0.0, 1.0 );
  gl_FragColor = vec4( ao, 0.0, 0.0, 1.0 );
}`;
const blur =
  common +
  /* glsl */ `
uniform sampler2D tAo;
uniform vec2 dir;
uniform float radius;
void main() {
  float z = point( vUv ).z, sum = texture2D( tAo, vUv ).r * 0.22, w = 0.22;
  for ( int i = 1; i < 5; i ++ ) {
    float g = 0.2 - 0.035 * float( i );
    for ( int s = -1; s < 2; s += 2 ) {
      vec2 uv = vUv + dir * float( i * s );
      float k = g * exp( - abs( point( uv ).z - z ) / ( radius * 0.16 ) );
      sum += texture2D( tAo, uv ).r * k;
      w += k;
    }
  }
  gl_FragColor = vec4( sum / w, 0.0, 0.0, 1.0 );
}`;
const composite =
  common +
  /* glsl */ `
uniform sampler2D tMain, tAo, tTop, tMask;
uniform vec2 aoPx, line;
uniform float radius, amount, focus, hover;
void main() {
  vec4 c = texture2D( tMain, vUv );
  float luma = dot( c.rgb, vec3( 0.3, 0.59, 0.11 ) );
  if ( amount > 0.0 && c.a > 0.0 ) {
    float z = point( vUv ).z, sum = 0.0, w = 0.0;
    vec2 f = fract( vUv / aoPx - 0.5 ), base = ( floor( vUv / aoPx - 0.5 ) + 0.5 ) * aoPx;
    for ( int i = 0; i < 4; i ++ ) {
      vec2 o = vec2( i & 1, i >> 1 ), uv = base + o * aoPx;
      vec2 b = mix( 1.0 - f, f, o );
      float k = ( b.x * b.y + 0.001 ) * ( exp( - abs( point( uv ).z - z ) / ( radius * 0.05 ) ) + 0.0005 );
      sum += texture2D( tAo, uv ).r * k;
      w += k;
    }
    float ao = mix( 1.0, sum / w, amount * ( 1.0 - 0.7 * smoothstep( 0.55, 0.95, luma ) ) );
    c.rgb *= mix( vec3( 0.045, 0.075, 0.12 ), vec3( 1.0 ), pow( ao, 0.8 ) );
  }
  if ( focus > 0.0 ) {
    c.rgb = mix( c.rgb, mix( c.rgb, vec3( luma ) * vec3( 0.72, 0.88, 1.0 ), 0.6 ) * 0.36, focus );
    vec4 top = texture2D( tTop, vUv );
    c.rgb = mix( c.rgb, top.rgb + c.rgb * ( 1.0 - top.a ), focus );
    c.a = max( c.a, top.a * focus );
  }
  if ( focus + hover > 0.0 ) {
    vec2 m = texture2D( tMask, vUv ).rg, ring = vec2( 0.0 );
    for ( int i = 0; i < 12; i ++ ) {
      float t = float( i ) * 0.5235988;
      ring += texture2D( tMask, vUv + vec2( cos( t ), sin( t ) ) * line ).rg;
    }
    vec2 edge = smoothstep( 0.0, 0.42, ring / 12.0 ) * ( 1.0 - m );
    float a = edge.r * focus;
    c = mix( c, vec4( 0.44, 0.95, 0.84, 1.0 ), a );
    a = edge.g * hover * 0.85;
    c = mix( c, vec4( 0.93, 0.98, 1.0, 1.0 ), a );
    c.rgb += m.g * hover * 0.045 * c.a;
  }
  gl_FragColor = c;
}`;

const size = new T.Vector2();

export const forcedLook = () => new URLSearchParams(location.search).get('look');

export class Look {
  constructor({ renderer, scene, camera, software, wake = () => {} }) {
    Object.assign(this, { renderer, scene, camera, wake });
    const forced = forcedLook();
    this.on = forced ? forced === 'full' : !software;
    this.fixed = !!forced;
    this.shade = 1;
    this.focusSet = [];
    this.hoverSet = [];
    this.level = { focus: 0, hover: 0 };
    this.times = [];
    const pass = (fragmentShader, uniforms, defines = {}) =>
      new T.ShaderMaterial({
        vertexShader: screen,
        fragmentShader,
        uniforms: { tDepth: { value: null }, inverse: { value: camera.projectionMatrixInverse }, ...uniforms },
        defines,
        depthTest: false,
        depthWrite: false,
        blending: T.NoBlending,
        toneMapped: false,
      });
    const u = (value) => ({ value });
    this.quad = new T.Mesh(
      new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)),
    );
    this.quad.frustumCulled = false;
    this.stage = new T.Scene();
    this.stage.add(this.quad);
    this.eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.ao = pass(
      occlusion,
      { px: u(new T.Vector2()), reach: u(new T.Vector2()), radius: u(0) },
      { SAMPLES: 14 },
    );
    this.blur = pass(blur, { tAo: u(null), dir: u(new T.Vector2()), radius: u(0) });
    this.out = pass(composite, {
      tMain: u(null),
      tAo: u(null),
      tTop: u(null),
      tMask: u(null),
      aoPx: u(new T.Vector2()),
      line: u(new T.Vector2()),
      radius: u(0),
      amount: u(1),
      focus: u(0),
      hover: u(0),
    });
    const flat = (color) =>
      new T.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    this.red = flat(0xff0000);
    this.green = flat(0x00ff00);
    this.ids = new T.ShaderMaterial({
      uniforms: { id: { value: new T.Vector3() } },
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: 'uniform vec3 id; void main() { gl_FragColor = vec4( id, 1.0 ); }',
      side: T.DoubleSide,
      toneMapped: false,
      blending: T.NoBlending,
    });
    this.dot = new T.WebGLRenderTarget(3, 3, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.pixels = new Uint8Array(36);
    this.pickable = [];
  }

  // The extra targets hold display-ready colour, so edges keep the same smoothing as a direct render.
  target(w, h, samples, depth) {
    const t = new T.WebGLRenderTarget(w, h, { samples, depthBuffer: true });
    t.isXRRenderTarget = true;
    t.texture.colorSpace = this.renderer.outputColorSpace;
    t.texture.internalFormat = 'RGBA8';
    if (depth) {
      t.depthTexture = new T.DepthTexture(w, h);
      t.depthTexture.minFilter = t.depthTexture.magFilter = T.NearestFilter;
    }
    return t;
  }
  resize(w, h) {
    if (!this.main) {
      this.main = this.target(w, h, 4, true);
      const small = () => new T.WebGLRenderTarget(2, 2, { depthBuffer: false });
      this.aoA = small();
      this.aoB = small();
    }
    if (this.main.width !== w || this.main.height !== h) this.main.setSize(w, h);
    const k = Math.max(1, Math.round(this.renderer.getPixelRatio())),
      a = Math.ceil(w / k),
      b = Math.ceil(h / k);
    if (this.aoA.width !== a || this.aoA.height !== b) {
      this.aoA.setSize(a, b);
      this.aoB.setSize(a, b);
    }
  }
  draw(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.stage, this.eye);
  }
  // Draws only the meshes on one layer. Shadows stay as the full picture left them.
  layer(id, target, override, clear = true) {
    const { renderer: r, scene, camera } = this,
      mask = camera.layers.mask,
      auto = r.shadowMap.autoUpdate,
      old = scene.overrideMaterial;
    camera.layers.set(id);
    r.shadowMap.autoUpdate = false;
    r.autoClear = clear;
    scene.overrideMaterial = override;
    r.setRenderTarget(target);
    r.render(scene, camera);
    scene.overrideMaterial = old;
    r.autoClear = true;
    r.shadowMap.autoUpdate = auto;
    camera.layers.mask = mask;
  }
  render() {
    const { renderer: r, scene, camera } = this;
    if (!this.on) {
      r.setRenderTarget(null);
      r.render(scene, camera);
      return;
    }
    if (!this.lit) {
      this.lit = true;
      scene.traverse((o) => o.isLight && o.layers.enable(FOCUS));
    }
    r.getDrawingBufferSize(size);
    this.resize(size.x, size.y);
    const w = size.x,
      h = size.y,
      tall = camera.isOrthographicCamera
        ? (camera.top - camera.bottom) / camera.zoom
        : 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.length();
    const radius = tall * 0.05;
    r.setRenderTarget(this.main);
    r.render(scene, camera);
    const { focus, hover } = this.level;
    const marked = focus > 0 || hover > 0;
    if (marked) {
      this.mask ??= new T.WebGLRenderTarget(2, 2, { depthBuffer: false });
      if (this.mask.width !== w || this.mask.height !== h) this.mask.setSize(w, h);
      this.layer(FOCUS, this.mask, this.red);
      if (hover > 0) this.layer(HOVER, this.mask, this.green, false);
      if (focus > 0) {
        this.top ??= this.target(2, 2, 4, false);
        if (this.top.width !== w || this.top.height !== h) this.top.setSize(w, h);
        this.layer(FOCUS, this.top, null);
      }
    }
    const depth = this.main.depthTexture;
    if (this.shade > 0) {
      const a = this.ao.uniforms,
        b = this.blur.uniforms;
      a.tDepth.value = b.tDepth.value = depth;
      a.px.value.set(1 / w, 1 / h);
      a.reach.value.set((0.05 * h) / w, 0.05);
      a.radius.value = b.radius.value = radius;
      this.draw(this.ao, this.aoA);
      b.tAo.value = this.aoA.texture;
      b.dir.value.set(1 / this.aoA.width, 0);
      this.draw(this.blur, this.aoB);
      b.tAo.value = this.aoB.texture;
      b.dir.value.set(0, 1 / this.aoA.height);
      this.draw(this.blur, this.aoA);
    }
    const o = this.out.uniforms,
      ratio = r.getPixelRatio();
    o.tDepth.value = depth;
    o.tMain.value = this.main.texture;
    o.tAo.value = this.aoA.texture;
    o.tTop.value = this.top?.texture ?? null;
    o.tMask.value = this.mask?.texture ?? null;
    o.aoPx.value.set(1 / this.aoA.width, 1 / this.aoA.height);
    o.line.value.set((1.7 * ratio) / w, (1.7 * ratio) / h);
    o.radius.value = radius;
    o.amount.value = this.shade;
    o.focus.value = focus;
    o.hover.value = hover;
    this.draw(this.out, null);
    this.pace();
  }

  // Steps down once if a device cannot keep up: first the pixel count, then the shading passes.
  pace() {
    if (this.fixed || this.settled) return;
    const now = performance.now(),
      gap = now - (this.before ?? now);
    this.before = now;
    if (gap <= 0 || gap > 120) return;
    this.times.push(gap);
    if (this.times.length < 60) return;
    const mean = this.times.slice(15).sort((a, b) => a - b)[22];
    this.times.length = 0;
    if (this.last) {
      if (mean > this.last * 0.86) {
        // No gain, so the display itself runs at this rate. Return to the better picture.
        this.undo?.();
        this.settled = true;
        return;
      }
      this.last = 0;
    }
    if (mean < 25) return;
    this.last = mean;
    const r = this.renderer,
      ratio = r.getPixelRatio();
    if (ratio > 1.3) {
      this.undo = () => this.density(ratio);
      this.density(Math.max(1.25, ratio * 0.7));
    } else if (this.shade > 0) {
      this.undo = () => (this.shade = 1);
      this.shade = 0;
    } else this.settled = true;
  }
  density(ratio) {
    this.renderer.setPixelRatio(ratio);
    this.wake();
  }

  // ------------------------------------------------------------------------------------- selection
  mark(key, id, list) {
    for (const m of this[key]) m.layers.disable(id);
    this[key] = [...(list ?? [])];
    for (const m of this[key]) m.layers.enable(id);
  }
  fade(name, to, ms = 220) {
    const from = this.level[name];
    if (from === to && !this[name + 'Set'].length) return;
    const start = performance.now(),
      token = (this[name + 'Run'] = {});
    const run = (now) => {
      if (this[name + 'Run'] !== token) return;
      const k = Math.min(1, Math.max(0, now - start) / ms),
        e = 1 - (1 - k) ** 3;
      this.level[name] = from + (to - from) * e;
      if (k === 1 && !to) this.mark(name + 'Set', name === 'focus' ? FOCUS : HOVER, null);
      this.wake();
      if (k < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }
  focus(list) {
    if (!this.on) return false;
    if (list?.length) this.mark('focusSet', FOCUS, list);
    this.fade('focus', list?.length ? 1 : 0);
    return true;
  }
  hover(list) {
    if (!this.on) return;
    if (list?.length) this.mark('hoverSet', HOVER, list);
    this.fade('hover', list?.length ? 1 : 0, 120);
  }

  // --------------------------------------------------------------------------------------- picking
  // Call once with every selectable mesh. Glass is only offered when nothing solid lies under the point.
  register(meshes) {
    for (const m of meshes) {
      const id = this.pickable.push(m);
      const glass = m.userData.stream || (m.material.transparent && m.material.opacity < 0.5);
      m.layers.enable(glass ? GLASS : SOLID);
      const before = m.onBeforeRender;
      m.onBeforeRender = (r, s, c, g, material, group) => {
        if (material === this.ids) {
          material.uniforms.id.value.set((id & 255) / 255, ((id >> 8) & 255) / 255, ((id >> 16) & 255) / 255);
          material.uniformsNeedUpdate = true;
        } else before.call(m, r, s, c, g, material, group);
      };
    }
  }
  pick(x, y) {
    const { renderer: r, camera } = this,
      el = r.domElement;
    camera.setViewOffset(el.clientWidth, el.clientHeight, x - 1.5, y - 1.5, 3, 3);
    let found = null;
    for (const id of [SOLID, GLASS]) {
      this.layer(id, this.dot, this.ids);
      r.readRenderTargetPixels(this.dot, 0, 0, 3, 3, this.pixels);
      for (const i of [4, 1, 3, 5, 7, 0, 2, 6, 8]) {
        const p = this.pixels,
          n = p[4 * i] + (p[4 * i + 1] << 8) + (p[4 * i + 2] << 16);
        if (n && (found = this.pickable[n - 1])) break;
      }
      if (found) break;
    }
    r.setRenderTarget(null);
    camera.clearViewOffset();
    return found;
  }
  // Counts how many pixels of each mesh are on screen, for the part finder.
  census(columns = 320) {
    const { renderer: r } = this,
      el = r.domElement,
      rows = Math.max(1, Math.round((columns * el.clientHeight) / el.clientWidth)),
      target = new T.WebGLRenderTarget(columns, rows, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
      data = new Uint8Array(columns * rows * 4),
      count = new Map();
    this.layer(SOLID, target, this.ids);
    r.readRenderTargetPixels(target, 0, 0, columns, rows, data);
    r.setRenderTarget(null);
    target.dispose();
    for (let i = 0; i < data.length; i += 4) {
      const n = data[i] + (data[i + 1] << 8) + (data[i + 2] << 16);
      if (n) count.set(this.pickable[n - 1], (count.get(this.pickable[n - 1]) ?? 0) + 1);
    }
    return count;
  }
}
