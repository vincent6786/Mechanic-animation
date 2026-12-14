// Convert the Blender interchange GLB into a compact browser asset.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, resample, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs/promises';
import { validateBytes } from 'gltf-validator';
import assert from 'node:assert/strict';

const raw = 'build/engine.glb';
const optimized = 'assets/engine.glb';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
});
const check = await validateBytes(new Uint8Array(await fs.readFile(raw)));
console.log('Raw glTF validation', check.issues.numErrors, 'errors,', check.issues.numWarnings, 'warnings.');
if (check.issues.numErrors) throw new Error(JSON.stringify(check.issues.messages.slice(0, 6)));
const document = await io.read(raw);
// The medium setting keeps animation channels in floating point. The high
// preset applies a 12-bit exponential filter to their translation and scale.
await document.transform(
  resample({ tolerance: 1e-6 }),
  dedup(),
  prune({ keepExtras: true }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10 }),
);
await fs.mkdir('assets', { recursive: true });
await io.write(optimized, document);
const verified = (await io.read(optimized)).getRoot();
assert.equal(verified.listAnimations().length, 1);
console.log('Encoded GLB', (await fs.stat(raw)).size, 'to', (await fs.stat(optimized)).size, 'bytes');
console.log('Channels:', verified.listAnimations()[0].listChannels().length);

// Portable cutaway, with ordinary float attributes and no decoder dependency.
const cutaway = await io.read(raw);
for (const part of cutaway.getRoot().listNodes()) {
  if (part.getExtras().layer?.startsWith('04')) part.dispose();
}
await cutaway.transform(dedup(), resample({ tolerance: 1e-6 }), prune({ keepExtras: true }));
const bytes = await io.writeBinary(cutaway);
const audit = await validateBytes(bytes);
assert.equal(audit.issues.numErrors, 0, 'Cutaway export failed validation');
await fs.writeFile('build/IO-360-M1A-cutaway.glb', bytes);
console.log('Standalone cutaway GLB', bytes.length, 'bytes');
