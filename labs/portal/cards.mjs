// Card pictures for the home page, taken from the built labs with a transparent background.
//   cd labs && NODE_PATH=$(npm root -g) node portal/cards.mjs [id …]        → ../public/images/*.webp
//   OUT=some/folder writes them there instead
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
// page, view, file. The other cards use pictures from elsewhere (prop.webp, aircraft.webp, cabin.webp and so on).
const cards = {
  induction: ['DA40-Induction', 'system', 'DA40-Induction'],
  fuel: ['DA40-Fuel', 'supply', 'DA40-Fuel'],
  ignition: ['DA40-Ignition', 'mag', 'DA40-Ignition'],
  oil: ['DA40-Oil', 'system', 'DA40-Oil'],
  drive: ['DA40-Engine-Lab', 'engine', 'DA40-Engine-Lab'],
  starting: ['DA40-Starting', 'engine', 'starter'],
  governor: ['DA40-Propeller-Study', 'system', 'DA40-Propeller-Study'],
  electrical: ['DA40-Electrical', 'system', 'DA40-Electrical'],
  pitot: ['DA40-Pitot-Static', 'system', 'DA40-Pitot-Static'],
  controls: ['DA40-Flight-Controls', 'aircraft', 'DA40-Flight-Controls'],
  brakes: ['DA40-Brakes', 'system', 'DA40-Brakes'],
};
const out = process.env.OUT ?? '../public/images',
  names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(cards);
await mkdir(out, { recursive: true });
const server = createServer(async (q, r) => {
  try {
    r.setHeader('content-type', 'text/html').end(await readFile('dist' + q.url.split(/[?#]/)[0]));
  } catch {
    r.writeHead(404).end();
  }
}).listen(0);
const browsers = await Promise.all([1, 2].map(() => chromium.launch()));
async function shoot(id, browser) {
  const [page, view, file] = cards[id],
    p = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1.4, reducedMotion: 'reduce' });
  p.on('pageerror', (e) => console.error(id, e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/${page}.html?look=full#${view}`);
  await p.waitForFunction(() => document.getElementById('loader')?.hidden ?? true, null, { timeout: 40000 });
  await p.waitForTimeout(1500);
  // Everything but the model disappears, also the backgrounds behind it.
  await p.addStyleTag({
    content: `*,*:before,*:after{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
      body *{visibility:hidden!important}canvas{visibility:visible!important}.kit-fade{display:none!important}`,
  });
  const canvas = p.locator('canvas').first();
  await p.waitForTimeout(700);
  const shot = await canvas.screenshot({ omitBackground: true });
  const { data, info } = await sharp(shot).trim({ threshold: 12 }).toBuffer({ resolveWithObject: true });
  const picture = await sharp(data).resize({ width: 800, height: 470, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 80, effort: 6 }).toBuffer();
  await writeFile(`${out}/${file}.webp`, picture);
  console.log(id, `${info.width}×${info.height}`, Math.round(picture.length / 1024) + ' kB');
  await p.close();
}
const queue = [...names];
await Promise.all(browsers.map(async (browser) => {
  while (queue.length) {
    const id = queue.shift();
    await shoot(id, browser).catch((e) => console.error(id, 'failed:', e.message.split('\n')[0]));
  }
}));
await Promise.all(browsers.map((b) => b.close()));
server.close();
