// Operates every page that uses labs/kit: hover, select, drag, part finder, keyboard. Prints one line per page.
//
//   cd labs && NODE_PATH=$(npm root -g) node kit/check.cjs                    all built pages with handles in dist/
//   cd labs && NODE_PATH=$(npm root -g) node kit/check.cjs DA40-Oil.html      one page
//   LOOK=full … uses the full picture (slow without a graphics processor), N=3 … pages at the same time
//   TOUCH=1 …   uses fingers on a phone screen (390 x 844) and also checks that nothing scrolls sideways
//
// A machine without a graphics processor draws a few pictures per second, so a press can land beside a running
// part. Only a press that reached the marker is judged. After three misses the lab is paused and tried again.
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
// Labs without view tabs: the addresses that show their handles.
const stages = { 'DA40-Starting.html': ['#relay', '#engage'] };
// index.html is a copy of DA40-180.html. The cabin and cooling pages have a lesson of their own without handles,
// and test-thermal.cjs in the main folder operates them.
let pages = process.argv.slice(2);
if (!pages.length)
  pages = fs.readdirSync(dist).filter((f) => {
    if (!f.endsWith('.html') || f === 'index.html') return false;
    const text = fs.readFileSync(path.join(dist, f), 'utf8');
    return text.includes('kit-grips') && !text.includes('function thermalLesson(');
  });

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
    note = [],
    slow = [];
  page.on('pageerror', (e) => errors.add(e.message.slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && errors.add(m.text().slice(0, 200)));
  // Notes where each press lands and where the markers are at that moment.
  await page.addInitScript(() =>
    addEventListener('pointerdown', (e) => {
      const middle = (r) => [r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY];
      window.offMarker = [...document.querySelectorAll('.kit-grip')].map((g) => (g.hidden ? Infinity : Math.hypot(...middle(g.getBoundingClientRect()))));
    }, true));
  const text = (s) => page.evaluate((s) => { const e = document.querySelector(s); return e && !e.hidden && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, s);
  const pause = (ms) => page.waitForTimeout(ms),
    // Two pictures later the movement of the hand is on screen, however slow the machine draws.
    drawn = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 20)))));
  // Uses the lab's own play button. Returns true when that changed something.
  const motion = (on) => page.evaluate((on) => {
    const b = document.querySelector('#play'), runs = b && /pause/i.test([b.getAttribute('aria-label'), b.title, b.textContent].join());
    if (!b || runs === on) return false;
    b.click();
    return true;
  }, on);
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
    for (const v of views.length ? views : (stages[file] ?? [null])) {
      if (v?.startsWith('#')) await page.evaluate((v) => { location.hash = v; }, v);
      else if (v) await page.click(`nav [data-view="${v}"]`);
      // A new view moves the camera for 0.6 seconds.
      await pause(700);
      await drawn();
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
        const place = () => page.evaluate((i) => { const g = document.querySelectorAll('.kit-grip')[i]; if (!g || g.hidden) return null; const r = g.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; const top = document.elementFromPoint(x, y); return top === g ? [x, y] : 'covered'; }, i);
        let at = await place();
        if (!at) continue;
        handles++;
        if (at === 'covered') { note.push(`${v}: handle ${i} covered`); continue; }
        const see = () => page.evaluate(() => { const t = document.querySelector('.kit-tip'); return [t.hidden ? '' : t.innerText, ...[...document.querySelectorAll('input[type=range],[aria-pressed],[aria-checked],output,#state')].map((e) => (e.value ?? '') + e.getAttribute('aria-pressed') + e.getAttribute('aria-checked') + (e.children.length ? '' : e.textContent))].join('|') + [...document.querySelectorAll('.kit-grip')].map((e) => e.style.transform).join(); });
        if (!touch) await page.mouse.move(...at);
        await pause(80);
        let label = ((await text('.kit-tip')) ?? '?').split(' · ')[0];
        const seen = new Set([await see()]),
          top = await page.evaluate(() => scrollY);
        // A running part carries its marker along. Press again where the marker is now until the handle is held.
        let held = false, refused = false, misses = 0, paused = false;
        for (let k = 0; k < 9 && !held && !refused; k++) {
          if (k) {
            const next = await place();
            if (!Array.isArray(next)) { await pause(120); continue; }
            at = next;
            if (!touch) await page.mouse.move(...at);
          }
          await down(at);
          await drawn();
          const [now, off] = await page.evaluate((i) => [document.querySelectorAll('.kit-grip')[i].classList.contains('held'), window.offMarker?.[i] ?? Infinity], i);
          held = now;
          if (held) break;
          await lift();
          refused = off < 14;
          // A press beside the marker selects the part there. Its card hides the markers.
          await pause(60);
          if (await text('#pick')) await page.keyboard.press('Escape');
          if (++misses === 3 && (paused = await motion(false))) await drawn();
        }
        if (!held) { fail.push(`${v}: handle ${i} (${label}) ${refused ? 'does not answer a press on its marker' : 'cannot be held'}`); continue; }
        if (paused) slow.push(`${v} ${i}`);
        if (!touch) label = ((await text('.kit-tip')) ?? label).split(' · ')[0];
        // Compares the way of the hand with the way of the marker on the part: +1 same way, -1 against the hand.
        const spot = () => page.evaluate((i) => { const g = document.querySelectorAll('.kit-grip')[i], r = g.getBoundingClientRect(); return g.hidden ? null : [r.x + r.width / 2, r.y + r.height / 2]; }, i);
        let hand = [0, 0], part = await spot(), along = 0, way = 0, seenWay = 0;
        // Only the marker is measured. When the hand holds another point of the same part, or the marker leaves
        // the picture, it says nothing.
        let onMarker = part && Math.hypot(part[0] - at[0], part[1] - at[1]) < 14;
        for (const to of [[26, -22], [48, 30], [-40, 44], [-30, -46]]) {
          await drag([at[0] + to[0], at[1] + to[1]]);
          await drawn();
          if (touch) label = ((await text('.kit-tip')) ?? label).split(' · ')[0];
          seen.add(await see());
          const now = await spot();
          if (!now || !part) { onMarker = false; continue; }
          const [hx, hy, px, py] = [to[0] - hand[0], to[1] - hand[1], now[0] - part[0], now[1] - part[1]];
          along += hx * px + hy * py;
          way += Math.hypot(hx, hy) * Math.hypot(px, py);
          seenWay += Math.hypot(px, py);
          [hand, part] = [to, now];
        }
        // Less than 4 pixels in total: the part moves toward the viewer, so no direction can be seen.
        if (onMarker && seenWay > 4 && along / way < -0.15) fail.push(`${v}: "${label}" moves against the hand (${(along / way).toFixed(2)})`);
        await lift();
        await pause(120);
        if ((await page.evaluate(() => scrollY)) !== top) fail.push(`${v}: "${label}" scrolls the page`);
        seen.add(await see());
        if (seen.size > 1) moved++;
        else fail.push(`${v}: "${label}" does not react`);
        if (paused) await motion(true);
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
    if (slow.length) note.push('held after a pause, because this machine draws too slowly to hit it running: ' + slow.join(', '));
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
