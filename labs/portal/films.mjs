// Short films for the Resources page: the guided tours of the built labs, recorded frame by frame.
//   cd labs && NODE_PATH=$(npm root -g) node portal/films.mjs [id …]        → ../public/films/*.mp4   needs ffmpeg
//   OUT=some/folder writes them there instead, FPS=15 pictures per second, SECONDS=4 records only the start
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
// page and the button that starts its tour
const films = {
  controls: ['DA40-Flight-Controls', '#play'],
  electrical: ['DA40-Electrical', '#tour'],
  ignition: ['DA40-Ignition', '#tour'],
  governor: ['DA40-Propeller-Study', '#play'],
};
const out = process.env.OUT ?? '../public/films',
  fps = +(process.env.FPS ?? 15),
  names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(films);
await mkdir(out, { recursive: true });
const server = createServer(async (q, r) => {
  try {
    r.setHeader('content-type', 'text/html').end(await readFile('dist' + q.url.split(/[?#]/)[0]));
  } catch {
    r.writeHead(404).end();
  }
}).listen(0);
// The page gets a clock that moves only when the recorder says so. A slow computer then loses no picture.
function clock() {
  let t = null,
    queue = [],
    id = 0;
  const now = performance.now.bind(performance),
    next = requestAnimationFrame.bind(window);
  performance.now = () => t ?? now();
  window.requestAnimationFrame = (f) => (t === null ? next(f) : (queue.push([++id, f]), id));
  const cancel = cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (n) => (t === null ? cancel(n) : void (queue = queue.filter(([i]) => i !== n)));
  window.film = {
    start: () => (t = now()),
    step(ms) {
      t += ms;
      const due = queue;
      queue = [];
      for (const [, f] of due) f(t);
    },
  };
}
// The film shows the title, the model and the explanation. Controls would only look like buttons that do not work.
const plain = `aside,footer,nav,.utils,.toolbar,.toggles,#hint,.kit-grips,.kit-tip,#label,#views,header button{display:none!important}
  body{display:flex!important;flex-direction:column;height:100vh!important}
  main{grid-template-columns:minmax(0,1fr)!important;flex:1;min-height:0!important;height:auto!important}`;
const browser = await chromium.launch();
for (const id of names) {
  const [page, start] = films[id],
    file = `${out}/${page}.mp4`,
    p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.error(id, e.message));
  await p.addInitScript(clock);
  await p.goto(`http://127.0.0.1:${server.address().port}/${page}.html?look=full`);
  await p.waitForFunction(() => document.getElementById('loader')?.hidden ?? true, null, { timeout: 40000 });
  await p.addStyleTag({ content: plain });
  await p.waitForTimeout(1500);
  const seconds = +(process.env.SECONDS ?? (await p.evaluate(() => document.getElementById('time').max)));
  await p.evaluate((button) => {
    dispatchEvent(new Event('resize'));
    window.film.start();
    document.querySelector(button).click();
  }, start);
  const video = spawn('ffmpeg', `-v error -y -f image2pipe -framerate ${fps} -c:v mjpeg -i - -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart ${file}`.split(' '), { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < seconds * fps; i++) {
    await p.evaluate((ms) => window.film.step(ms), 1000 / fps);
    if (!video.stdin.write(await p.screenshot({ type: 'jpeg', quality: 93 }))) await once(video.stdin, 'drain');
  }
  video.stdin.end();
  await once(video, 'close');
  console.log(id, seconds + ' s', Math.round((await stat(file)).size / 1024) + ' kB');
  await p.close();
}
await browser.close();
server.close();
