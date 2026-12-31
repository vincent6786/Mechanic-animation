// Pictures and positions for the system map on the home page.  node portal/build.mjs [name …]
//   blender -b --factory-startup -P ../thermal-model.py -- build/portal     first, for the cabin ducts
//   NODE_PATH=$(npm root -g) node portal/build.mjs --site                   → build/portal/*.webp, map.json
// --site also copies the pictures to ../public/images/map/ and the positions to `places` in ../public/app.js.
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
const out = 'build/portal',
  wide = +(process.env.W ?? 1800),
  over = +(process.env.OVER ?? 2);
const { outputFiles } = await build({
  entryPoints: ['portal/scene.js'],
  bundle: true,
  format: 'esm',
  write: false,
  minify: true,
  loader: { '.json': 'json', '.glb': 'binary' },
});
const server = createServer(async (q, r) => {
  try {
    if (q.url === '/')
      return r
        .setHeader('content-type', 'text/html')
        .end('<!doctype html><meta charset="utf-8"><body><script type="module" src="/scene.js"></script>');
    if (q.url === '/scene.js') return r.setHeader('content-type', 'text/javascript').end(outputFiles[0].text);
    r.end(await readFile('.' + q.url));
  } catch {
    r.writeHead(404).end();
  }
}).listen(0);
const browser = await chromium.launch(),
  page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction('window.ready || window.failed', null, { timeout: 90000 });
const site = process.argv.includes('--site'),
  chosen = process.argv.slice(2).filter((a) => a !== '--site');
const names = chosen.length ? chosen : ['aircraft', ...(await page.evaluate('window.systems'))];
const places = JSON.stringify(await page.evaluate('window.map()'));
await writeFile(out + '/map.json', places);
if (site) {
  const app = await readFile('../public/app.js', 'utf8');
  if (!/\/\*map\*\/.*\/\*end\*\//.test(app)) throw Error('no positions block in ../public/app.js');
  await writeFile('../public/app.js', app.replace(/\/\*map\*\/.*\/\*end\*\//, () => `/*map*/${places}/*end*/`));
}
for (const name of names) {
  // The whole aircraft is wide. Close-ups are taller so that they also fill a phone.
  const size = name === 'aircraft' ? [wide, Math.round(wide / 2.1)] : [Math.round(wide * 0.78), Math.round(wide * 0.56)];
  const url = await page.evaluate(([n, w, h, k]) => window.draw(n, w, h, k), [name, ...size, over]);
  const data = await sharp(Buffer.from(url.split(',')[1], 'base64'))
    .webp({ quality: 78, alphaQuality: 72, effort: 6 })
    .toBuffer();
  await writeFile(`${out}/${name}.webp`, data);
  if (site) await writeFile(`../public/images/map/${name}.webp`, data);
  console.log(name, size.join('×'), data.length);
}
await browser.close();
server.close();
