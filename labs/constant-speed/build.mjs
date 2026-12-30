import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const read = (p) => readFile(p, 'utf8');
const b64 = async (p) => (await readFile(p)).toString('base64');
const font = 'node_modules/@fontsource-variable/inter',
  mono = 'node_modules/@fontsource/ibm-plex-mono';
const css = (await read('constant-speed/style.css'))
  .replace('INTER64', await b64(font + '/files/inter-latin-wght-normal.woff2'))
  .replace('PLEX64', await b64(mono + '/files/ibm-plex-mono-latin-500-normal.woff2'));
const licenses = await Promise.all(
  [
    font + '/LICENSE',
    mono + '/LICENSE',
    'node_modules/three/LICENSE',
    'node_modules/meshoptimizer/LICENSE.md',
  ].map(read),
);
const { outputFiles } = await build({
  entryPoints: ['constant-speed/viewer.js'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  write: false,
  minify: true,
  legalComments: 'inline',
  loader: { '.glb': 'binary' },
  charset: 'utf8',
});
const html =
  (await read('constant-speed/index.html'))
    .replace('/*STYLES*/', () => css)
    .replace('/*SCRIPT*/', () => outputFiles[0].text.replace(/<\/script/gi, '<\\/script')) +
  '\n<!--\n' +
  licenses.join('\n\n').replaceAll('--', '- -') +
  '\n-->\n';
await mkdir('dist', { recursive: true });
await writeFile('dist/DA40-Propeller-Study.html', html);
console.log('Built offline viewer ·', Buffer.byteLength(html), 'bytes');
// Older standalone propeller bookmarks land on the same model.
await writeFile('dist/DA40-Propeller.html',`<!doctype html><html lang="en"><meta charset="utf-8"><title>Propeller &amp; governor</title><script>location.replace("DA40-Propeller-Study.html"+(location.hash||"#prop"))</script><a href="DA40-Propeller-Study.html#prop">Open Propeller &amp; governor</a></html>`)
// Optional standalone GLB generator for refreshing the Hangar model archive.
const exporter=await build({entryPoints:['constant-speed/export.js'],bundle:true,format:'iife',target:'es2020',write:false,minify:true,legalComments:'inline'})
await writeFile('dist/PropellerModelBuilder.html','<!doctype html><meta charset="utf-8"><title>DA40 study model builder</title><button id="Installed">Installed GLB</button> <button id="Section">Section GLB</button><script>'+exporter.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>')
