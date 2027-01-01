// Card pictures for the home page, taken from the built labs with a transparent background.
//   cd labs && NODE_PATH=$(npm root -g) node portal/cards.mjs [id …]        → ../public/images/*.webp
//   OUT=some/folder writes them there instead
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
// page, view, file, and the opacity (0 to 255) from which a point is kept: the see-through outer skin is
// left out, because it would end in a hard edge. The published page counts, so copy a new build to ../public/systems first.
const cards = {
  engine: ['engine', 'cutaway', 'IO-360-M1A'],
  compartment: ['DA40-Engine-Compartment', 'bay', 'bay'],
  induction: ['DA40-Induction', 'system', 'DA40-Induction'],
  fuel: ['DA40-Fuel', 'supply', 'DA40-Fuel'],
  ignition: ['DA40-Ignition', 'mag', 'DA40-Ignition'],
  oil: ['DA40-Oil', 'system', 'DA40-Oil'],
  drive: ['DA40-Engine-Lab', 'engine', 'DA40-Engine-Lab'],
  starting: ['DA40-Starting', 'engine', 'starter'],
  propeller: ['DA40-Propeller-Study', 'system', 'prop'],
  electrical: ['DA40-Electrical', 'system', 'DA40-Electrical'],
  pitot: ['DA40-Pitot-Static', 'system', 'DA40-Pitot-Static'],
  controls: ['DA40-Flight-Controls', 'aircraft', 'DA40-Flight-Controls'],
  landing: ['DA40-Landing-Gear', 'overview', 'DA40-Landing-Gear', 150],
  brakes: ['DA40-Brakes', 'system', 'DA40-Brakes'],
  aircraft: ['DA40-180', 'exterior', 'aircraft'],
  cooling: ['DA40-Cooling', 'whole', 'cooling'],
  cabin: ['explorer', 'ventilation', 'cabin', 62],
};
// Pages with a drawn background: page, view, file, window size, code and style that prepare the page.
const fill = (el) => el + '{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;margin:0!important;z-index:99;background:#101b28!important}';
const screens = {
  g1000: ['DA40-G1000-Simulator', '', 'g1000', [1600, 914], "selectTab('motor');sweep=false;sim.mix=0;showLean(true);for(let i=0;i<=88;i++){sim.mix=i;render()}", ''],
  architecture: ['DA40-Architecture', 'heading', 'architecture', [900, 675], '', fill('#board') + 'html,body,#board{background:none!important}body *{visibility:hidden}#board,#board *{visibility:visible}', 0.74],
  aero: ['DA40-Aerodynamics', 'ground', 'aerodynamics', [900, 481], "camera('orbit')", fill('#viewport') + '#viewport .tools,#viewport .status,#loading{display:none!important}'],
  nav: ['DA40-Navigation', 'ils', 'navigation', [1080, 568], '', fill('#panes') + '#panes .bar,#panes .soft,#legend,#tip{display:none!important}'],
};
const out = process.env.OUT ?? '../public/images',
  names = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(cards), ...Object.keys(screens)];
await mkdir(out, { recursive: true });
const server = createServer(async (q, r) => {
  const page = q.url.split(/[?#]/)[0];
  const text = await readFile((page === '/explorer.html' ? '../public' : '../public/systems') + page).catch(() => readFile('dist' + page).catch(() => null));
  if (text) r.setHeader('content-type', 'text/html').end(text);
  else r.writeHead(404).end();
}).listen(0);
const browsers = await Promise.all([1, 2].map(() => chromium.launch()));
async function shoot(id, browser) {
  const [page, view, file, solid = 50] = cards[id],
    p = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1.4, reducedMotion: 'reduce' });
  p.on('pageerror', (e) => console.error(id, e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/${page}.html?look=full#${view}`);
  await p.waitForFunction(() => document.getElementById('loader')?.hidden ?? true, null, { timeout: 40000 });
  if (id === 'cabin') {
    await p.click('#layers [data-layer="2"]');
    await p.check('[data-toggle="ramDemo"]');
    await p.click('#pause');
  }
  await p.waitForTimeout(1500);
  // Everything but the model disappears, also the backgrounds behind it.
  await p.addStyleTag({
    content: `*,*:before,*:after{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
      body *{visibility:hidden!important}canvas{visibility:visible!important}.kit-fade{display:none!important}`,
  });
  const canvas = p.locator('canvas').first();
  await p.waitForTimeout(700);
  const shot = await canvas.screenshot({ omitBackground: true });
  const raw = await sharp(shot).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < raw.data.length; i += 4) if (raw.data[i] < solid) raw.data[i - 3] = raw.data[i - 2] = raw.data[i - 1] = raw.data[i] = 0;
  const clean = await sharp(raw.data, { raw: raw.info }).png().toBuffer();
  const { data, info } = await sharp(clean).trim({ threshold: 12 }).toBuffer({ resolveWithObject: true });
  const picture = await sharp(data).resize({ width: 800, height: 470, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 80, effort: 6 }).toBuffer();
  await writeFile(`${out}/${file}.webp`, picture);
  console.log(id, `${info.width}×${info.height}`, Math.round(picture.length / 1024) + ' kB');
  await p.close();
}
async function screen(id, browser) {
  const [page, view, file, [width, height], code, style, part = 1] = screens[id],
    p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: width > 1500 ? 1 : 1.4, reducedMotion: 'reduce' });
  p.on('pageerror', (e) => console.error(id, e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/${page}.html?look=full#${view}`);
  await p.waitForTimeout(3500);
  if (style) await p.addStyleTag({ content: style });
  if (code) await p.evaluate(code);
  await p.waitForTimeout(1500);
  const shot = await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width, height: Math.round(height * part) } });
  const picture = await sharp(shot).webp({ quality: 84, effort: 6 }).toBuffer();
  await writeFile(`${out}/${file}.webp`, picture);
  console.log(id, `${width}×${Math.round(height * part)}`, Math.round(picture.length / 1024) + ' kB');
  await p.close();
}
const queue = [...names];
await Promise.all(browsers.map(async (browser) => {
  while (queue.length) {
    const id = queue.shift();
    await (screens[id] ? screen : shoot)(id, browser).catch((e) => console.error(id, 'failed:', e.message.split('\n')[0]));
  }
}));
await Promise.all(browsers.map((b) => b.close()));
server.close();
