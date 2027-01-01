// A page over a lab that explains one mechanism: a drawing that reacts, switches, gauges, steps and sources.
// The lab gives the facts, this file gives the page. See "A page with the details" in README.md.
//
// detail({
//   key:    address of the page, as in #regulator. Lower case letters only.
//   back:   () => key of the view behind the page. view and wake of the lab.
//   eyebrow, title, intro, leave: texts at the top, and of the button that closes the page.
//   map, label: content of an SVG with the viewBox 0 0 440 <tall>, and its description in words.
//   start:  the state on opening, for example { fault: 'none', rpm: 2400 }.
//   rows:   [{ k, name, options: [[value, text], ...] } or { k, name, range: [from, to, step], say: (v) => text }]
//   meters: [{ k, name, unit, digits, lo, hi, bands: [[from, to, colour], ...] }]
//   solve:  (state) => { on: {name: true}, open: {name: true}, text: {name: '...'}, now: '...', <meter k>: number }
//   paint:  optional (svg, state, solved) => {} for everything else in the drawing.
//   tick:   optional (state, seconds) => true while something still moves.
//   steps:  [[text, patch of the state, optional patch that does not count for the highlight], ...]
//   extra:  optional HTML below the gauges, for example a graph that paint() draws.
//   more:   HTML below. A button with data-show="k:value k:value" sets the state.
// })
//
// In the drawing: data-on="name" gets the class "on" when on[name] is true, data-blade="name" the class "open" when
// open[name] is true, and data-say="name" the text text[name].
const css = `
.kd{width:min(1180px,97vw);max-width:none;max-height:95dvh;margin:auto;padding:0 26px 26px;overflow:auto;border:1px solid #29404f;border-radius:16px;background:#101e2b;color:#f1f7fb;font:400 14px/1.5 Inter,system-ui,sans-serif;scrollbar-width:thin;text-align:left}
.kd::backdrop{background:#050c13cc;backdrop-filter:blur(5px)}
.kd .kd-bar{position:sticky;top:0;z-index:4;display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 -26px;padding:13px 26px;background:#101f2e;border-bottom:1px solid #29404f}
.kd h2{margin:2px 0 0;font-size:22px;line-height:1.2;font-weight:650;letter-spacing:-.01em}
.kd h3{margin:22px 0 0;font-size:16px;font-weight:650}
.kd small{font:500 11px/1.4 Plex,ui-monospace,monospace;letter-spacing:.09em;color:#8fb0c6;text-transform:uppercase}
.kd p{max-width:none;margin:10px 0 0;font-size:14px;line-height:1.55;color:#c4d7e6}
.kd button{min-width:0;min-height:0;height:auto;width:auto;margin:0;padding:8px 13px;border:1px solid #38536a;border-radius:9px;background:#172b3c;color:#e8f2f9;font:550 13px/1.35 Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;white-space:normal;flex:none;box-shadow:none;cursor:pointer}
.kd button:hover{border-color:#6f93ab}
.kd button[aria-pressed=true]{background:#1d5a4d;border-color:#64dcc2;color:#fff}
.kd :is(button,input,a):focus-visible{outline:2px solid #76ead0;outline-offset:2px}
.kd .kd-two{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:14px 30px;margin-top:14px;align-items:start}
.kd .kd-map{display:block;width:100%;height:auto;border-radius:12px;background:#0b1825;position:sticky;top:calc(var(--bar,62px) + 12px);max-height:calc(100dvh - var(--bar,62px) - 24px)}
.kd .kd-graph{position:static;margin-top:10px}
.kd .kd-three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 28px}
.kd .kd-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:9px}
.kd .kd-row>span{flex:0 0 100%;font-size:12.5px;color:#9db6c8}
.kd .kd-row>span b{color:#fff;font-weight:600}
.kd .kd-row input{-webkit-appearance:none;appearance:none;flex:1;min-width:0;width:auto;height:26px;margin:0;padding:0;border:0;background:none;cursor:pointer}
.kd .kd-row input::-webkit-slider-runnable-track{height:5px;border:0;border-radius:3px;background:#36536a}
.kd .kd-row input::-moz-range-track{height:5px;border:0;border-radius:3px;background:#36536a}
.kd .kd-row input::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;margin-top:-7.5px;border:3px solid #101e2b;border-radius:50%;background:#76ead0}
.kd .kd-row input::-moz-range-thumb{width:16px;height:16px;border:3px solid #101e2b;border-radius:50%;background:#76ead0}
.kd .kd-meters{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:12px 0 0}
.kd .kd-meters>div{padding:8px 11px 10px;border:1px solid #263c4c;border-radius:10px;background:#0c1a27}
.kd .kd-meters span{display:block;font-size:12px;color:#9db6c8}
.kd .kd-meters b{font:600 19px/1.25 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.kd .kd-meters i{font-style:normal;font-size:12px;color:#9db6c8;margin-left:3px}
.kd .kd-scale{position:relative;height:6px;margin-top:6px;border-radius:3px;background:#22394c;overflow:visible}
.kd .kd-scale u{position:absolute;top:0;bottom:0;opacity:.85}
.kd .kd-scale em{position:absolute;top:-4px;width:3px;height:14px;margin-left:-1.5px;border-radius:2px;background:#fff;box-shadow:0 0 0 2px #0c1a27}
.kd .kd-now{min-height:4.9em;margin:12px 0;padding:10px 13px;border-left:3px solid #76ead0;border-radius:0 8px 8px 0;background:#16293a;color:#f1f7fb}
.kd ol.kd-steps{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;margin:7px 0 0;padding:0;list-style:none}
.kd ol.kd-steps button{display:block;width:100%;text-align:left;font-weight:500;line-height:1.45}
.kd ol.kd-steps b{display:inline-block;min-width:18px;color:#76ead0}
.kd dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 12px;margin:8px 0 0;line-height:1.45;color:#c4d7e6}
.kd dt{color:#8fb0c6}.kd dd{margin:0}
.kd ul{margin:8px 0 0;padding-left:18px;line-height:1.5;color:#c4d7e6}
.kd li{font-size:14px;margin:0}.kd ul li+li{margin-top:7px}
.kd li b,.kd p b,.kd dd b{color:#f1f7fb;font-weight:600}
.kd section button{padding:4px 10px;font-size:12px}
.kd a{display:inline;color:#76ead0}
.kd .kd-scope{margin-top:16px;font-size:13px;color:#93b0c4}
.kd-map text{font:500 14px Inter,system-ui,sans-serif;fill:#dbe9f3}
.kd-map .mid{text-anchor:middle}.kd-map .end{text-anchor:end}
.kd-map .dim{font-size:12.5px;fill:#93b0c4}
.kd-map .name{font-weight:650;fill:#76ead0}
.kd-map .big{font-size:16px;font-weight:650;fill:#fff}
.kd-map .part{fill:#1b3145;stroke:#48667d;stroke-width:1.4}
.kd-map .part.on{fill:#50351c;stroke:#ffb15e}
.kd-map .box{fill:#11222f;stroke:#37536a;stroke-width:1.2}
.kd-map .w{fill:none;stroke:#4b6679;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.kd-map .thin{stroke-width:2}
.kd-map .link{fill:none;stroke:#4b6679;stroke-width:1.8;stroke-dasharray:3 4}
.kd-map .dot{fill:#dbe9f3}
.kd-map .blade{fill:none;stroke:#a9c4d7;stroke-width:5;stroke-linecap:round;transform-box:fill-box;transition:transform .18s;transform-origin:0 50%}
.kd-map .blade.up{transform-origin:50% 100%}
.kd-map .blade.open{transform:rotate(-30deg);stroke:#e7887c}
.kd-map .blade.calm.open{stroke:#a9c4d7}
.kd-map .w.on{stroke-dasharray:9 7;animation:kdRun var(--pace,.7s) linear infinite;stroke:#ffa53d}
.kd-map .w.on.back{animation-direction:reverse}
.kd-map .w.on.blue{stroke:#7fd0ff}.kd-map .w.on.violet{stroke:#c9b6ff}.kd-map .w.on.green{stroke:#4fe0a8}.kd-map .w.on.yellow{stroke:#ffd75e}
.kd-map .lamp{fill:#22313d;stroke:#5b7284;stroke-width:1.4}
.kd-map .lamp.on.red{fill:#ff6a5e;stroke:#ffc2bc;filter:drop-shadow(0 0 7px #ff6a5e)}
.kd-map .lamp.on.amber{fill:#ffc04d;stroke:#ffe6b4;filter:drop-shadow(0 0 7px #ffc04d)}
.kd-map .lamp.on.green{fill:#4fe08b;stroke:#c8f8db;filter:drop-shadow(0 0 7px #4fe08b)}
.kd-map .lamp.on.white{fill:#fff;stroke:#fff;filter:drop-shadow(0 0 7px #fff)}
.kd-map .bad{visibility:hidden;fill:none;stroke:#ff8276;stroke-width:3;stroke-linecap:round}
.kd-map .bad.on{visibility:visible}
@keyframes kdRun{to{stroke-dashoffset:-16}}
@media (prefers-reduced-motion:reduce){.kd-map *{animation:none!important;transition:none!important}}
@media (max-width:850px){
 .kd{width:100vw;max-width:100vw;max-height:100dvh;height:100dvh;margin:0;padding:0 14px calc(22px + env(safe-area-inset-bottom));border:0;border-radius:0}
 .kd .kd-bar{margin:0 -14px;padding:calc(8px + env(safe-area-inset-top)) 14px 8px}
 .kd h2{font-size:18px}
 .kd .kd-three{grid-template-columns:minmax(0,1fr)}
 .kd button{min-height:40px}
 .kd section button{min-height:36px}
}
@media (max-width:850px) and (orientation:portrait){
 .kd .kd-two{grid-template-columns:minmax(0,1fr)}
 /* The drawing stays in sight while the reader works the switches below it. */
 .kd .kd-map{top:var(--bar,57px);z-index:3;max-width:560px;margin:auto;box-shadow:0 10px 14px #101e2b}
}
`;
const colours = { red: '#e5544a', yellow: '#f0c04a', green: '#3fc07f', grey: '#5b7284' };
const clean = (v) => (v !== '' && !isNaN(v) ? +v : v);

// True while the page is open. The lab then gives the kit no view, because the page reports its own address.
export const reading = () => !!document.querySelector('#detailPage[open]');
export function detail(o) {
  const sheet = document.createElement('style');
  sheet.textContent = css;
  document.head.append(sheet);
  const page = document.createElement('dialog');
  page.className = 'kd';
  page.id = 'detailPage';
  page.setAttribute('aria-labelledby', 'detailTitle');
  const steady = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const row = (r) =>
    r.options
      ? `<div class="kd-row" role="group" aria-label="${r.name}"><span>${r.name}</span>${r.options.map(([v, t]) => `<button type="button" data-set="${r.k}" data-value="${v}">${t}</button>`).join('')}</div>`
      : `<label class="kd-row"><span>${r.name} <b data-read="${r.k}"></b></span><input type="range" data-range="${r.k}" min="${r.range[0]}" max="${r.range[1]}" step="${r.range[2]}"></label>`;
  const at = (m, v) => (100 * (Math.min(m.hi, Math.max(m.lo, v)) - m.lo)) / (m.hi - m.lo);
  const meter = (m) =>
    `<div><span>${m.name}</span><b data-meter="${m.k}"></b><i>${m.unit}</i><div class="kd-scale">${(m.bands ?? []).map(([a, b, c]) => `<u style="left:${at(m, a)}%;width:${at(m, b) - at(m, a)}%;background:${colours[c]}"></u>`).join('')}<em data-hand="${m.k}"></em></div></div>`;
  page.innerHTML = `<div class="kd-bar"><div><small>${o.eyebrow}</small><h2 id="detailTitle">${o.title}</h2></div><button type="button" data-close>${o.leave}</button></div>
<p>${o.intro}</p>
<div class="kd-two"><svg class="kd-map" viewBox="0 0 440 ${o.tall}" role="img" aria-label="${o.label}">${o.map}</svg>
<div class="kd-desk">${o.rows.map(row).join('')}<div class="kd-meters">${(o.meters ?? []).map(meter).join('')}</div>${o.extra ?? ''}
<p class="kd-now" aria-live="polite"></p><small>Step by step</small><ol class="kd-steps">${o.steps.map(([t], i) => `<li><button type="button" data-step="${i}"><b>${i + 1}</b> ${t}</button></li>`).join('')}</ol></div></div>
${o.more}`;
  document.body.append(page);
  const svg = page.querySelector('.kd-map'),
    each = (q, f) => page.querySelectorAll(q).forEach(f),
    write = (e, t) => e.textContent !== t && (e.textContent = t);
  let state = { ...o.start },
    before = 0,
    going = false,
    quiet = false;

  function draw() {
    const q = o.solve(state);
    each('.kd-map [data-on]', (e) => e.classList.toggle('on', !!q.on?.[e.dataset.on]));
    each('.kd-map [data-blade]', (e) => e.classList.toggle('open', !!q.open?.[e.dataset.blade]));
    each('.kd-map [data-say]', (e) => write(e, String(q.text?.[e.dataset.say] ?? '')));
    each('[data-set]', (e) => e.setAttribute('aria-pressed', String(String(state[e.dataset.set]) === e.dataset.value)));
    each('[data-range]', (e) => {
      const r = o.rows.find((r) => r.k === e.dataset.range);
      e.value = state[r.k];
      e.setAttribute('aria-valuetext', r.say(state[r.k]));
      write(page.querySelector(`[data-read="${r.k}"]`), r.say(state[r.k]));
    });
    for (const m of o.meters ?? []) {
      const v = q[m.k],
        none = v === null || v === undefined;
      write(page.querySelector(`[data-meter="${m.k}"]`), none ? '— ' : v.toFixed(m.digits ?? 0));
      const hand = page.querySelector(`[data-hand="${m.k}"]`);
      hand.hidden = none;
      if (!none) hand.style.left = at(m, v) + '%';
    }
    each('[data-step]', (e) => {
      const patch = o.steps[e.dataset.step][1];
      e.setAttribute('aria-pressed', String(Object.entries(patch).every(([k, v]) => state[k] === v)));
    });
    write(page.querySelector('.kd-now'), q.now);
    o.paint?.(svg, state, q);
  }
  function run(now) {
    if (!page.open) return (going = false);
    // Only the times of frames count. On a slow computer a frame can carry a time before the click that started it.
    const dt = before ? Math.min(0.1, Math.max(0.001, (now - before) / 1000)) : 0.016;
    before = now;
    going = o.tick(state, dt);
    if (going) requestAnimationFrame(run);
    draw();
  }
  function set(patch) {
    Object.assign(state, patch);
    o.changed?.(state, patch);
    draw();
    if (o.tick && !going && page.open) {
      going = true;
      before = 0;
      requestAnimationFrame(run);
    }
  }
  const jump = (e) => e.scrollIntoView({ block: 'center', behavior: steady ? 'auto' : 'smooth' });
  page.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('close' in b.dataset) return page.close();
    if (b.dataset.set) return set({ [b.dataset.set]: clean(b.dataset.value) });
    if (b.dataset.step) return set({ ...o.reset, ...o.steps[b.dataset.step][1], ...o.steps[b.dataset.step][2] });
    if (b.dataset.show) {
      set({ ...o.reset, ...Object.fromEntries(b.dataset.show.split(' ').map((p) => p.split(':').map(clean))) });
      jump(page.querySelector('.kd-now'));
    }
  };
  page.oninput = (e) => e.target.dataset.range && set({ [e.target.dataset.range]: +e.target.value });

  // The address. The site around the lab keeps #lab/<lab>/<key> while the page is open.
  const bar = page.querySelector('.kd-bar'),
    measure = () => page.style.setProperty('--bar', bar.offsetHeight + 'px');
  window.addEventListener('resize', measure);
  const tell = (view) => parent !== window && parent.postMessage({ view }, location.origin === 'null' ? '*' : location.origin);
  function open() {
    if (page.open) return;
    page.showModal();
    page.scrollTop = 0;
    measure();
    set({});
  }
  page.addEventListener('close', () => {
    o.wake?.();
    if (quiet) return (quiet = false);
    const to = o.back();
    if (location.hash === '#' + o.key) history.replaceState(null, '', '#' + to);
    tell(to);
  });
  const route = () => {
    if (location.hash === '#' + o.key) open();
    else if (page.open) {
      quiet = true;
      page.close();
    }
  };
  window.addEventListener('hashchange', route);
  document.querySelectorAll(`[data-detail="${o.key}"]`).forEach(
    (b) =>
      (b.onclick = () => {
        document.querySelectorAll('dialog[open]').forEach((d) => d.close());
        open();
        tell(o.key);
      }),
  );
  route();
  return { page, set, open, state: () => state };
}
