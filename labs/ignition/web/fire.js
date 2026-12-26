// Sparks, lead pulses and the flame in the bore. The engine lab and the starting page use the same code.
import * as T from 'three';

const glowing = (vertexShader, fragmentShader, uniforms, more) =>
  new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    ...more,
  });
const done = (o) => {
  o.frustumCulled = false;
  o.renderOrder = 6;
  return o;
};

// ------------------------------------------------------------------------------------------- spark
const arcVertex = /* glsl */ `
attribute vec2 at;              // x along the gap 0..1, y across the ribbon -1..1
uniform vec3 from, to, sideA, sideB;
uniform float seed, jag, width, branch;
varying vec2 vAt;
float hash( float n ) { return fract( sin( n ) * 43758.5453 ); }
float kink( float t, float n, float s ) {
  float i = floor( t * n );
  return mix( hash( i + s ), hash( i + 1.0 + s ), fract( t * n ) ) - 0.5;
}
vec3 bolt( float t ) {
  float s = seed * 17.13 + branch * 91.7, env = sin( 3.14159265 * t );
  float a = kink( t, 5.0, s ) + 0.5 * kink( t, 13.0, s + 7.0 );
  float b = kink( t, 4.0, s + 29.0 ) + 0.5 * kink( t, 11.0, s + 41.0 );
  return mix( from, to, t ) + ( sideA * a + sideB * b ) * jag * env * ( 1.0 + 0.6 * branch );
}
void main() {
  vAt = at;
  vec4 p = modelViewMatrix * vec4( bolt( at.x ), 1.0 );
  vec4 q = modelViewMatrix * vec4( bolt( at.x + 0.02 ), 1.0 );
  vec2 d = normalize( q.xy - p.xy + vec2( 1e-7 ) );
  float k = length( modelViewMatrix[ 0 ].xyz );
  p.xy += vec2( -d.y, d.x ) * at.y * width * k * ( 1.0 - 0.45 * branch ) * ( 0.55 + 0.45 * sin( 3.14159265 * at.x ) );
  gl_Position = projectionMatrix * p;
}`;
const arcFragment = /* glsl */ `
uniform float branch, level;
varying vec2 vAt;
void main() {
  float x = abs( vAt.y );
  float core = 1.0 - smoothstep( 0.1, 0.3, x );
  float halo = pow( 1.0 - x, 2.2 );
  vec3 c = vec3( 0.95, 0.99, 1.0 ) * core + vec3( 0.2, 0.52, 1.0 ) * halo * 0.85;
  gl_FragColor = vec4( c, 1.0 ) * level * ( 1.0 - 0.45 * branch );
}`;
const glowVertex = /* glsl */ `
uniform float radius;
varying vec2 vAt;
void main() {
  vAt = position.xy;
  vec4 p = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
  p.xy += position.xy * radius * length( modelViewMatrix[ 0 ].xyz );
  gl_Position = projectionMatrix * p;
}`;
const glowFragment = /* glsl */ `
uniform vec3 color;
uniform float level;
varying vec2 vAt;
void main() {
  float d = max( 0.0, 1.0 - length( vAt ) );
  gl_FragColor = vec4( color, 1.0 ) * d * d * d * level;
}`;

function ribbon(steps) {
  const at = [],
    index = [];
  for (let i = 0; i <= steps; i++) at.push(i / steps, -1, i / steps, 1);
  for (let i = 0; i < steps; i++)
    index.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
  const g = new T.BufferGeometry();
  g.setAttribute('at', new T.Float32BufferAttribute(at, 2));
  g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((steps + 1) * 6), 3));
  g.setIndex(index);
  return g;
}

// A jagged arc between two points, in the parent's metres. strike(n) draws the shape number n.
export class Arc extends T.Group {
  constructor(from, to, { width = 0.0026, jag = 0.005, glow = 0.016, front = false, level = 1 } = {}) {
    super();
    const along = to.clone().sub(from).normalize(),
      sideA = new T.Vector3().crossVectors(along, Math.abs(along.z) < 0.9 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0)).normalize(),
      sideB = new T.Vector3().crossVectors(along, sideA),
      geometry = ribbon(26);
    this.seed = { value: 0 };
    for (const branch of [0, 1]) {
      const uniforms = {
        from: { value: from },
        to: { value: to },
        sideA: { value: sideA },
        sideB: { value: sideB },
        seed: this.seed,
        jag: { value: jag },
        width: { value: width },
        branch: { value: branch },
        level: { value: level },
      };
      const more = { side: T.DoubleSide, depthTest: !front };
      this.add(done(new T.Mesh(geometry, glowing(arcVertex, arcFragment, uniforms, more))));
    }
    const halo = done(
      new T.Mesh(
        new T.PlaneGeometry(2, 2),
        glowing(
          glowVertex,
          glowFragment,
          { radius: { value: glow }, color: { value: new T.Color(0.24, 0.5, 0.95) }, level: { value: level } },
          { depthTest: !front },
        ),
      ),
    );
    halo.position.copy(from).add(to).multiplyScalar(0.5);
    this.add(halo);
  }
  strike(n) {
    this.seed.value = Math.abs(n % 997);
  }
}

// ------------------------------------------------------------------------------------------- pulse
// One bright pulse that runs along a high-voltage lead. Points are in the parent's metres.
export class Pulse extends T.Mesh {
  constructor(points, radius, color = 0xbfe9ff) {
    const curve = new T.CatmullRomCurve3(points, false, 'catmullrom', 0.5),
      material = glowing(
        /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
void main() {
  vUv = uv;
  vN = normalMatrix * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,
        /* glsl */ `
uniform float head;
uniform vec3 color;
varying vec2 vUv;
varying vec3 vN;
void main() {
  float d = vUv.x - head;
  float shape = d > 0.0 ? exp( -d * d / 0.0012 ) : exp( d / 0.13 );
  float face = abs( normalize( vN ).z );
  vec3 c = mix( color, vec3( 1.0 ), smoothstep( 0.55, 1.0, shape ) );
  gl_FragColor = vec4( c, 1.0 ) * shape * ( 0.35 + 0.65 * face );
}`,
        { head: { value: 0 }, color: { value: new T.Color(color) } },
      );
    super(new T.TubeGeometry(curve, 90, radius, 10), material);
    done(this);
  }
  // 0 at the magneto, 1 at the plug. Outside the lead nothing is drawn.
  at(head) {
    this.visible = head >= 0 && head <= 1.25;
    this.material.uniforms.head.value = head;
  }
}

// ------------------------------------------------------------------------------------------- flame
const flameFragment = /* glsl */ `
uniform vec2 origin[ 3 ];
uniform float reach[ 3 ];
uniform float bore, fade, time, charge, spot, flash, wave;
varying vec2 vP;
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float noise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + 1.0 ), f.x ), f.y );
}
void over( inout vec4 base, vec3 c, float a ) {
  a = clamp( a, 0.0, 1.0 );
  base = vec4( mix( base.rgb * base.a, c, a ) / max( 1e-4, a + base.a * ( 1.0 - a ) ), a + base.a * ( 1.0 - a ) );
}
void main() {
  float rim = length( vP );
  if ( rim > bore ) discard;
  // Unburned charge: blue, with drifting specks of fuel.
  float speck = smoothstep( 0.78, 0.95, noise( vP * 0.16 + vec2( time * 2.1, -time * 1.3 ) ) );
  vec4 col = vec4( mix( vec3( 0.04, 0.19, 0.33 ), vec3( 0.3, 0.72, 0.95 ), speck * 0.6 ), charge * ( 0.55 + 0.3 * speck ) );

  // Each front wrinkles more as it grows. Deepest burned point wins, so two fronts merge where they meet.
  float wr = ( noise( vP * 0.045 + time * 1.7 ) - 0.5 ) * 17.0 + ( noise( vP * 0.12 - time * 2.6 ) - 0.5 ) * 8.0;
  float depth = -1e4, hot = 0.0;
  for ( int i = 0; i < 3; i ++ ) {
    if ( reach[ i ] < 0.0 ) continue;
    float grow = clamp( reach[ i ] / 70.0, 0.15, 1.0 );
    float b = reach[ i ] - length( vP - origin[ i ] ) - wr * grow;
    if ( b > depth ) { depth = b; hot = i == 2 ? 1.0 : 0.0; }
  }
  if ( depth > -14.0 ) {
    float behind = max( depth, 0.0 );
    float mottle = noise( vP * 0.06 + vec2( -time, time * 0.7 ) );
    vec3 young = mix( vec3( 1.0, 0.56, 0.1 ), vec3( 0.98, 0.2, 0.1 ), hot );
    vec3 old = mix( vec3( 0.5, 0.11, 0.03 ), vec3( 0.42, 0.03, 0.06 ), hot );
    vec3 burned = mix( young, old, smoothstep( 6.0, 110.0, behind + ( mottle - 0.5 ) * 40.0 ) );
    over( col, burned, step( 0.0, depth ) * ( 0.95 - 0.3 * smoothstep( 30.0, 150.0, behind ) ) * fade );
    // Rounded bright edge with a soft glow ahead of it.
    float edge = exp( -pow( ( depth - 3.0 ) / 5.0, 2.0 ) );
    float glow = depth < 0.0 ? exp( depth / 5.0 ) * 0.55 : 0.0;
    over( col, young * 1.15, glow * fade );
    over( col, mix( vec3( 1.0, 0.9, 0.5 ), vec3( 1.0, 0.72, 0.45 ), hot ), edge * fade );
  }
  // End gas that ignites by itself: everything still unburned near it turns white at once.
  if ( flash > 0.0 ) {
    float near = 1.0 - smoothstep( 55.0, 135.0, length( vP - origin[ 2 ] ) + wr * 2.0 );
    over( col, mix( vec3( 1.0, 0.45, 0.15 ), vec3( 1.0, 0.98, 0.86 ), near * flash ), near * min( 1.0, flash * 1.4 ) );
  }
  // Pressure waves leave the end gas and come back from the walls. Mirror sources give the echoes.
  if ( wave >= 0.0 ) {
    vec2 s = origin[ 2 ];
    vec2 out2 = normalize( s + vec2( 0.0, 1e-3 ) );
    float ring = 0.0, dark = 0.0;
    vec2 src[ 3 ];
    src[ 0 ] = s; src[ 1 ] = out2 * ( 2.0 * bore - length( s ) ); src[ 2 ] = -out2 * ( 2.0 * bore + length( s ) );
    for ( int i = 0; i < 3; i ++ ) {
      float d = length( vP - src[ i ] );
      for ( int k = 0; k < 3; k ++ ) {
        float r = mod( wave * 520.0 + float( k ) * 160.0, 480.0 );
        ring = max( ring, exp( -pow( ( d - r ) / 4.0, 2.0 ) ) );
        dark = max( dark, exp( -pow( ( d - r + 11.0 ) / 6.0, 2.0 ) ) );
      }
    }
    float k = exp( -wave * 1.1 );
    over( col, vec3( 0.25, 0.0, 0.02 ), dark * 0.75 * k );
    over( col, vec3( 1.0, 0.97, 0.82 ), ring * 0.95 * k );
  }
  // Glowing deposit that starts preignition.
  if ( spot > 0.0 ) {
    float d = length( vP - origin[ 2 ] ) + wr * 0.35;
    over( col, vec3( 1.0, 0.2, 0.04 ), exp( -d * d / 700.0 ) * spot );
    over( col, vec3( 1.0, 0.95, 0.6 ), exp( -d * d / 90.0 ) * spot );
  }
  col.a *= 1.0 - smoothstep( bore - 3.0, bore, rim );
  gl_FragColor = col;
  #include <colorspace_fragment>
}`;

// The charge in the bore seen from the end. origins: the two plugs and one other ignition site, in mm.
export class Flame extends T.Mesh {
  constructor(origins, { bore = 154, charge = 0.7 } = {}) {
    const uniforms = {
      origin: { value: origins.map((p) => new T.Vector2(...p)) },
      reach: { value: [-1, -1, -1] },
      bore: { value: bore },
      charge: { value: charge },
      fade: { value: 1 },
      time: { value: 0 },
      spot: { value: 0 },
      flash: { value: 0 },
      wave: { value: -1 },
    };
    super(
      new T.CircleGeometry(bore * 0.001, 96),
      new T.ShaderMaterial({
        vertexShader:
          'varying vec2 vP; void main() { vP = position.xy * 1000.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
        fragmentShader: flameFragment,
        uniforms,
        transparent: true,
        depthWrite: false,
      }),
    );
    // The viewers write these on selected parts.
    this.material.emissive = new T.Color(0);
    this.material.color = new T.Color(1, 1, 1);
    this.material.emissiveIntensity = 0;
    this.renderOrder = 2;
  }
  // reach: radius of each of the three fronts in mm, below 0 for none.
  draw({ reach, fade = 1, time = 0, spot = 0, flash = 0, wave = -1 }) {
    const u = this.material.uniforms;
    u.reach.value = reach;
    u.fade.value = fade;
    u.time.value = time;
    u.spot.value = spot;
    u.flash.value = flash;
    u.wave.value = wave;
  }
}
