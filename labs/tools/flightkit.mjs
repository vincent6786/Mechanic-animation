// The parts of Three.js, of the lab kit and of the aircraft model that the aerodynamics page uses, as one script.
// Writes dist/flightkit.js, which build-aero.py embeds.
import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const labs = fileURLToPath(new URL('..', import.meta.url));
const source = `
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';
import { finish, studio, forcedLook, Look } from './kit/look.js';
import { dress } from './aircraft/web/dress.js';
import { exterior } from './explorer/exterior.js';
import { standGear } from './landing/web/airframe.js';
// The corrected outside of the aircraft, the same as in the explorer.
function fit(gltf) {
  dress(gltf);
  exterior(gltf.scene, {});
  standGear(gltf.scene);
  return gltf.scene;
}
window.flightKit = {
  Vector: T.Vector3,
  Scene: T.Scene,
  Group: T.Group,
  Camera: T.PerspectiveCamera,
  Control: OrbitControls,
  Renderer: T.WebGLRenderer,
  Light: T.DirectionalLight,
  Loader: GLTFLoader,
  decoder: MeshoptDecoder,
  unpack: (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)),
  fit,
  aces: T.ACESFilmicToneMapping,
  finish,
  studio,
  forcedLook,
  Look,
};`;
await mkdir(labs + 'dist', { recursive: true });
await build({
  stdin: { contents: source, resolveDir: labs },
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
  outfile: labs + 'dist/flightkit.js',
  logLevel: 'warning',
});
console.log('Built dist/flightkit.js');
