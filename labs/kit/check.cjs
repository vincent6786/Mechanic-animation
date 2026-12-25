// Operates every page that uses labs/kit: hover, select, drag, part finder, keyboard. Prints one line per page.
//
//   cd labs && NODE_PATH=$(npm root -g) node kit/check.cjs                    all built pages in dist/
//   cd labs && NODE_PATH=$(npm root -g) node kit/check.cjs DA40-Oil.html      one page
//   LOOK=full … uses the full picture (slow without a graphics processor), N=3 … pages at the same time
//   TOUCH=1 …   uses fingers on a phone screen (390 x 844) and also checks that nothing scrolls sideways
//
// A page passes when no script error occurs, a part shows its name under the pointer, a selected part opens
// its card, every visible handle changes something and goes the way the hand goes, and the part finder opens
// and closes.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  http = require('http');
const dist = path.join(__dirname, '..', 'dist'),
  look = process.env.LOOK || 'lite',
  touch = !!process.env.TOUCH;
let pages = process.argv.slice(2);
if (!pages.length)
  pages = fs.readdirSync(dist).filter((f) => f.endsWith('.html') && fs.readFileSync(path.join(dist, f), 'utf8').includes('kit-grips'));

const server = http.createServer((q, r) => {
  const f = path.join(dist, path.basename(decodeURIComponent(q.url.split('?')[0])));
  if (!fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': 'text/html' });
  fs.createReadStream(f).pipe(r);
});

async function check(browser, file, port) {
  const page = await browser.newPage(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } }),
    errors = new Set(),
    fail = [],
    note = [];
  page.on('pageerror', (e) => errors.add(e.message.slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && errors.add(m.text().slice(0, 200)));
  const text = (s) => page.evaluate((s) => { const e = document.querySelector(s); return e && !e.hidden && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, s);
  const pause = (ms) => page.waitForTimeout(ms);
  // One pointer for both cases: a mouse, or a finger that sends real touch events.
  const finger = touch && (await page.context().newCDPSession(page)),
    send = (type, at) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] }),
    down = (at) => (touch ? send('touchStart', at) : page.mouse.down()),
    drag = (at) => (touch ? send('touchMove', at) : page.mouse.move(...at, { steps: 2 })),
    lift = () => (touch ? send('touchEnd') : page.mouse.up()),
    press = (...at) => (touch ? page.touchscreen.tap(...at) : page.mouse.click(...at));
  try {
    await page.goto(`http://127.0.0.1:${port}/${file}?look=${look}`, { timeout: 60000 });
    await page.waitForFunction(() => { const l = document.getElementById('loader') || document.getElementById('loading'); return !l || l.hidden || !l.getClientRects().length; }, null, { timeout: 60000 });
    const views = await page.$$eval('nav [data-view]', (e) => e.map((x) => x.dataset.view));
    let named = 0, moved = 0, handles = 0;
    for (const v of views.length ? views : [null]) {
      if (v) await page.click(`nav [data-view="${v}"]`);
      await pause(500);
      const box = await (await page.$('#stage, #viewport, main canvas')).boundingBox();
      // Walk the pointer over the middle of the picture until a part answers.
      let hit = null;
      for (let i = 0; i < 40 && !hit && !touch; i++) {
        const x = box.x + box.width * (0.5 + 0.26 * Math.cos(i * 2.4) * Math.sqrt(i / 40)), y = box.y + box.height * (0.48 + 0.3 * Math.sin(i * 2.4) * Math.sqrt(i / 40));
        await page.mouse.move(x, y);
        await pause(60);
        if (await text('.kit-tip')) hit = [x, y];
      }
      if (hit) named++;
      else if (!touch) note.push(`${v}: no part name`);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (wide > 0) fail.push(`${v}: ${wide} px too wide`);
      const n = await page.$$eval('.kit-grip', (e) => e.length);
      for (let i = 0; i < n; i++) {
        const at = await page.evaluate((i) => { const g = document.querySelectorAll('.kit-grip')[i]; if (!g || g.hidden) return null; const r = g.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; const top = document.elementFromPoint(x, y); return top === g ? [x, y] : 'covered'; }, i);
        if (!at) continue;
        handles++;
        if (at === 'covered') { note.push(`${v}: handle ${i} covered`); continue; }
        const see = () => page.evaluate(() => { const t = document.querySelector('.kit-tip'); return [t.hidden ? '' : t.innerText, ...[...document.querySelectorAll('input[type=range],[aria-pressed],[aria-checked],output,#state')].map((e) => (e.value ?? '') + e.getAttribute('aria-pressed') + e.getAttribute('aria-checked') + (e.children.length ? '' : e.textContent))].join('|') + [...document.querySelectorAll('.kit-grip')].map((e) => e.style.transform).join(); });
        if (!touch) await page.mouse.move(...at);
        await pause(80);
        let label = ((await text('.kit-tip')) ?? '?').split(' · ')[0];
        const seen = new Set([await see()]),
          top = await page.evaluate(() => scrollY);
        await down(at);
        await pause(60);
        // Compares the way of the hand with the way of the marker on the part: +1 same way, -1 against the hand.
        const spot = () => page.evaluate((i) => (document.querySelectorAll('.kit-grip')[i].style.transform.match(/-?[\d.]+/g) ?? [0, 0]).map(Number), i);
        let hand = [0, 0], part = await spot(), along = 0, way = 0;
        for (const to of [[26, -22], [48, 30], [-40, 44], [-30, -46]]) {
          await drag([at[0] + to[0], at[1] + to[1]]);
          await pause(70);
          if (touch) label = ((await text('.kit-tip')) ?? label).split(' · ')[0];
          seen.add(await see());
          const now = await spot(), [hx, hy, px, py] = [to[0] - hand[0], to[1] - hand[1], now[0] - part[0], now[1] - part[1]];
          along += hx * px + hy * py;
          way += Math.hypot(hx, hy) * Math.hypot(px, py);
          [hand, part] = [to, now];
        }
        if (way > 150 && along / way < -0.15) fail.push(`${v}: "${label}" moves against the hand (${(along / way).toFixed(2)})`);
        await lift();
        await pause(120);
        if ((await page.evaluate(() => scrollY)) !== top) fail.push(`${v}: "${label}" scrolls the page`);
        seen.add(await see());
        if (seen.size > 1) moved++;
        else fail.push(`${v}: "${label}" does not react`);
      }
    }
    if (!named && !touch) fail.push('no part answers the pointer');
    // Select, close with Escape, then run the part finder once, all in the first view.
    if (views.length) await page.click(`nav [data-view="${views[0]}"]`);
    await pause(500);
    if (await page.$('#pick')) {
      let open = null;
      for (let i = 0; i < 30 && !open; i++) {
        const box = await (await page.$('#stage, #viewport')).boundingBox();
        await press(box.x + box.width * (0.5 + 0.24 * Math.cos(i * 2.4) * Math.sqrt(i / 30)), box.y + box.height * (0.48 + 0.28 * Math.sin(i * 2.4) * Math.sqrt(i / 30)));
        await pause(120);
        open = await text('#pick');
      }
      if (!open) fail.push('no part opens a card');
      await page.keyboard.press('Escape');
      await pause(150);
      if (await text('#pick')) fail.push('Escape leaves the card open');
    }
    if (await page.$('#find')) {
      await page.keyboard.press('f');
      await pause(300);
      const card = await text('.kit-find');
      if (!card) note.push('finder has too few parts in this view');
      else {
        await page.click('.kit-find div button');
        await pause(150);
        await page.click('.kit-find div button');
        await pause(150);
        if (!/2 OF|RESULT/.test((await text('.kit-find')) ?? '')) fail.push('part finder does not advance');
        await page.click('.kit-find .x');
        if (await text('.kit-find')) fail.push('part finder does not close');
      }
    }
    if (views.length > 1 && !touch) {
      await page.keyboard.press('2');
      await pause(300);
      const on = await page.$eval(`nav [data-view="${views[1]}"]`, (e) => e.getAttribute('aria-pressed') ?? e.getAttribute('aria-current') ?? e.getAttribute('aria-selected') ?? e.className);
      if (!/true|page|active|on/.test(on)) fail.push('key 2 does not open the second view');
    }
    if (errors.size) fail.push(...[...errors].slice(0, 4));
    console.log(`${fail.length ? 'FAIL' : 'pass'}  ${file.padEnd(28)} ${views.length} views, names in ${named}, ${moved}/${handles} handles react${note.length ? '\n        note ' + note.join('; ') : ''}${fail.length ? '\n        ' + fail.join('\n        ') : ''}`);
  } catch (e) {
    fail.push(e.message);
    console.log(`FAIL  ${file}\n        ${e.message.slice(0, 400)}\n        ${[...errors].slice(0, 3).join('\n        ')}`);
  }
  await page.close();
  return !fail.length;
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address(),
    // One browser for each worker: all pages of a browser share one drawing process.
    start = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    queue = [...pages];
  let ok = 0;
  await Promise.all(
    Array.from({ length: Number(process.env.N) || 3 }, async () => {
      const browser = await start();
      let f;
      while ((f = queue.shift())) if (await check(browser, f, port)) ok++;
      await browser.close();
    }),
  );
  server.close();
  console.log(`${ok}/${pages.length} pages passed`);
  process.exitCode = ok === pages.length ? 0 : 1;
})();
