import { airframe } from './airframe.mjs'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const read = (p) => readFile(p, 'utf8')
const b64 = async (p) => (await readFile(p)).toString('base64')
const font = 'node_modules/@fontsource-variable/inter',
  mono = 'node_modules/@fontsource/ibm-plex-mono'
const css = (await read('explorer/style.css'))
  .replace('INTER64', await b64(font + '/files/inter-latin-wght-normal.woff2'))
  .replace('PLEX64', await b64(mono + '/files/ibm-plex-mono-latin-500-normal.woff2'))
const licenses = await Promise.all(
  [font + '/LICENSE', mono + '/LICENSE', 'node_modules/three/LICENSE', 'node_modules/meshoptimizer/LICENSE.md'].map(
    read,
  ),
)
const { outputFiles } = await build({
  entryPoints: ['explorer/viewer.js'],
  bundle: true,
  plugins: [
    {
      name: 'shared-airframe',
      setup(b) {
        b.onLoad({ filter: /DA40-180\.glb$/ }, async () => ({ contents: await airframe(), loader: 'binary' }))
      },
    },
  ],
  format: 'iife',
  target: 'es2020',
  write: false,
  minify: true,
  legalComments: 'inline',
  loader: { '.glb': 'binary' },
  charset: 'utf8',
})
const html =
  (await read('explorer/index.html'))
    .replace('/*STYLES*/', () => css)
    .replace('/*SCRIPT*/', () => outputFiles[0].text.replace(/<\/script/gi, '<\\/script')) +
  '\n<!--\n' +
  licenses.join('\n\n').replaceAll('--', '- -') +
  '\n-->\n'
await mkdir('dist', { recursive: true })
await writeFile('dist/DA40-Explorer.html', html)
console.log('Built offline viewer ·', Buffer.byteLength(html), 'bytes')
