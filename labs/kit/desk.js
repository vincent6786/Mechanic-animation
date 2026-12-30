// Camera moves, view changes, the part finder and keyboard shortcuts. Used by kit/index.js.
import * as T from 'three';

export const css = /* css */ `
.kit-tip{position:absolute;left:0;top:0;z-index:6;pointer-events:none;display:flex;flex-wrap:wrap;gap:3px 9px;align-items:baseline;width:max-content;max-width:min(400px,calc(100% - 16px));box-sizing:border-box;padding:7px 11px;border-radius:8px;background:#0a1621ed;border:1px solid #4a6a80;color:#f3f8fb;font:600 12.5px Inter,sans-serif;letter-spacing:-.1px;white-space:nowrap;box-shadow:0 8px 22px #02081066}
.kit-tip span{color:#8fe9d8;font:500 11px Plex,ui-monospace,monospace}
.kit-grips{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3}
.kit-grip{all:unset;position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;pointer-events:auto;touch-action:none;cursor:grab;box-sizing:border-box}
[class^="kit-"][hidden]{display:none!important}
.kit-grip:before{content:'';position:absolute;inset:8px;border-radius:50%;border:2px solid #fff;background:#71e3cf55;box-shadow:0 0 0 1px #08131dcc,0 2px 9px #0008;transition:inset .16s,background .16s}
.kit-grip:after{content:'';position:absolute;inset:8px;border-radius:50%;border:2px solid #71e3cf;animation:kit-ping 2.6s ease-out infinite}
.kit-grip:hover:before,.kit-grip.held:before{inset:5px;background:#71e3cfaa}
.kit-grip.held{cursor:grabbing}.kit-grip.held:after,.kit-dragging .kit-grip:after{animation:none;opacity:0}
.kit-grip.step{cursor:pointer}.kit-grip.step:before{border-radius:6px;transform:rotate(45deg) scale(.82)}
@keyframes kit-ping{0%{transform:scale(1);opacity:.85}55%,100%{transform:scale(2);opacity:0}}
.kit-dragging,.kit-dragging *{cursor:grabbing!important}
.kit-fade{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;transition:opacity .34s ease-out}
.kit-actions{display:flex;gap:7px;margin-top:11px}
.kit-actions button,.kit-find button{border:1px solid #3f5b6e;background:#1a2f3f;color:#d9e7f0;border-radius:7px;min-height:30px;padding:0 11px;font:560 12px Inter,sans-serif;cursor:pointer}
.kit-actions button:hover,.kit-find button:hover{background:#2a485b;color:#fff}
.kit-find{position:absolute;z-index:5;left:20px;bottom:18px;width:min(392px,calc(100% - 40px));box-sizing:border-box;padding:12px 15px 13px;border-radius:12px;background:#0c1a26f2;border:1px solid #45647a;box-shadow:0 18px 40px #02081066;color:#eef5f9}
.kit-find small{display:flex;justify-content:space-between;align-items:center;color:var(--mint,#71e3cf);font:500 10.5px Plex,ui-monospace,monospace;letter-spacing:1.3px;margin-bottom:6px}
.kit-find strong{display:block;font:640 18px Inter,sans-serif;letter-spacing:-.4px}
.kit-find p{margin:6px 0 0;font:400 12.5px/1.5 Inter,sans-serif;color:#b9ccda;min-height:19px}
.kit-find p.right{color:#8ff0dd}.kit-find p.wrong{color:#ffc48f}
.kit-find div{display:flex;gap:7px;margin-top:10px}
.kit-find .x{position:absolute;right:6px;top:5px;border:0;background:none;font-size:20px;font-weight:360;min-height:28px;padding:0 8px;color:#a6bacb}
.kit-finding #tags,.kit-finding #leaders{visibility:hidden}
@media(prefers-reduced-motion:reduce){.kit-grip:after{animation:none;opacity:0}.kit-fade{transition:none}}
.kit-high{bottom:auto!important;top:56px!important}
.kit-finding #hint,.kit-reading #hint{visibility:hidden}
@media(max-width:640px){.kit-find{left:12px;width:calc(100% - 24px)}.kit-find strong{font-size:16px}}
`;

const ease = (k) => 1 - (1 - k) ** 3;
const icon = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export class Desk {
  constructor(o) {
    Object.assign(this, o);
    this.run = null;
    this.orbit.addEventListener('start', () => (this.run = null));
    this.canvas.addEventListener('wheel', () => (this.run = null), { passive: true });
  }

  // ---------------------------------------------------------------------------------------- camera
  save() {
    const { camera: c, orbit } = this;
    return { p: c.position.clone(), t: orbit.target.clone(), z: c.zoom };
  }
  place({ p, t, z }) {
    this.orbit.target.copy(t);
    this.camera.position.copy(p);
    this.camera.zoom = z;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(t);
    this.orbit.update();
    this.wake();
  }
  // Moves the camera between two saved places, keeping its distance so the model never dips.
  glide(from, to, ms = 460) {
    if (this.reduce) return this.place(to);
    const start = performance.now(),
      run = (this.run = {}),
      a = from.p.clone().sub(from.t),
      b = to.p.clone().sub(to.t),
      turn = new T.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize()),
      q = new T.Quaternion();
    const step = (now) => {
      if (this.run !== run) return;
      const k = Math.min(1, Math.max(0, now - start) / ms),
        e = ease(k);
      const t = from.t.clone().lerp(to.t, e);
      const d = a
        .clone()
        .applyQuaternion(q.identity().slerp(turn, e))
        .setLength(a.length() + (b.length() - a.length()) * e);
      this.place({ p: t.clone().add(d), t, z: from.z * (to.z / from.z) ** e });
      if (k < 1) requestAnimationFrame(step);
      else this.run = null;
    };
    requestAnimationFrame(step);
  }
  home() {
    const from = this.save();
    this.frame();
    const to = this.save();
    this.glide(from, to);
  }
  // Box around the parts of a list that are on screen, or null.
  bounds(list) {
    const box = new T.Box3();
    for (const m of list) if (this.shown(m)) box.expandByObject(m);
    return box.isEmpty() ? null : box;
  }
  // Puts a card at the bottom, or at the top when it would cover the part it describes.
  clear(card, list) {
    card.classList.remove('kit-high');
    const box = this.bounds(list);
    if (!box || !card.offsetHeight) return;
    const [x, y] = this.hands.project(box.getCenter(new T.Vector3())),
      c = card.getBoundingClientRect(),
      s = this.canvas.getBoundingClientRect();
    if (x > c.left - s.left - 30 && x < c.right - s.left + 30 && y > c.top - s.top - 30) card.classList.add('kit-high');
  }
  // Moves in on a set of meshes. close() returns to the picture before it.
  zoomTo(list) {
    const box = this.bounds(list);
    if (!box) return;
    const from = this.save();
    this.back ??= from;
    const centre = box.getCenter(new T.Vector3()),
      right = new T.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion),
      up = new T.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion),
      v = new T.Vector3();
    let x = 0,
      y = 0;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(centre);
      x = Math.max(x, Math.abs(v.dot(right)));
      y = Math.max(y, Math.abs(v.dot(up)));
    }
    // The open card takes the bottom of the stage, so the part goes to the middle of what is left.
    const c = this.camera,
      high = this.canvas.clientHeight,
      card = document.getElementById('pick'),
      low = card && !card.hidden && !card.classList.contains('kit-high') ? card.offsetHeight + 18 : 0,
      free = Math.max(0.45, (high - low - 46) / high),
      fit = Math.min((c.right - c.left) / (2 * x), ((c.top - c.bottom) * free) / (2 * y)) * 0.62,
      z = Math.min(this.orbit.maxZoom, Math.max(from.z * 0.9, fit));
    centre.addScaledVector(up, (((46 - low) / 2 / high) * (c.top - c.bottom)) / z);
    this.glide(from, { p: c.position.clone().sub(this.orbit.target).add(centre), t: centre, z });
  }
  close() {
    if (!this.back) return;
    const to = this.back;
    this.back = null;
    this.glide(this.save(), to);
  }
  shown(o) {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  }

  // DOM callouts switch immediately. Only fade scenes with no external callouts.
  cut({ fade = false } = {}) {
    this.back = null;
    this.run = null;
    this.stage.querySelector('.kit-fade')?.remove();
    this.settle = false;
    if (!fade || this.reduce || !this.look.on || !this.ready) return;
    const c = Object.assign(document.createElement('canvas'), {
      width: this.canvas.clientWidth,
      height: this.canvas.clientHeight,
      className: 'kit-fade',
    });
    if (!c.width || !c.height) return;
    this.look.render();
    c.getContext('2d').drawImage(this.canvas, 0, 0, c.width, c.height);
    this.canvas.after(c);
    requestAnimationFrame(() => requestAnimationFrame(() => (c.style.opacity = 0)));
    setTimeout(() => c.remove(), 420);
    this.settle = true;
  }
  // Call after the viewer has framed the new view.
  arrive() {
    if (!this.settle) return;
    this.settle = false;
    const to = this.save();
    this.glide({ ...to, z: to.z * 0.9 }, to, 620);
  }

  // ----------------------------------------------------------------------------------- part finder
  find() {
    if (this.quiz) return this.endFind();
    this.hold();
    this.choose(null);
    const seen = new Map();
    for (const [mesh, n] of this.look.census()) {
      const i = this.info(mesh);
      if (!i || i.skip) continue;
      const row = seen.get(i.role) ?? { role: i.role, title: this.title(i.role), n: 0 };
      row.n += n;
      seen.set(i.role, row);
    }
    const names = new Set(),
      pool = [...seen.values()].filter((r) => r.n > 26 && r.title && !names.has(r.title) && names.add(r.title));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    if (pool.length < 2) return;
    const box = document.createElement('section');
    box.className = 'kit-find';
    box.setAttribute('aria-live', 'polite');
    this.stage.append(box);
    this.stage.classList.add('kit-finding');
    this.button?.setAttribute('aria-pressed', 'true');
    this.quiz = { list: pool.slice(0, 6), i: 0, first: 0, tries: 0, box };
    this.hands.answer = (info, mesh) => this.answer(info, mesh);
    this.ask();
  }
  card(top, title, note, tone, buttons) {
    const { box } = this.quiz,
      el = (t, p) => Object.assign(document.createElement(t), p);
    const x = el('button', { className: 'x', textContent: '×', onclick: () => this.endFind() });
    x.setAttribute('aria-label', 'Close the part finder');
    const row = el('div');
    for (const [name, fn] of buttons) row.append(el('button', { textContent: name, onclick: fn }));
    box.replaceChildren(
      el('small', { textContent: top }),
      x,
      el('strong', { textContent: title }),
      el('p', { textContent: note, className: tone }),
      ...(buttons.length ? [row] : []),
    );
  }
  ask() {
    const q = this.quiz,
      item = q.list[q.i];
    q.tries = 0;
    q.done = false;
    this.look.focus(null);
    q.box.classList.remove('kit-high');
    this.card(`FIND THE PART  /  ${q.i + 1} OF ${q.list.length}`, item.title, 'Select it on the model. You can turn and zoom the view.', '', [
      ['Show me', () => this.reveal('Here it is. ')],
    ]);
  }
  reveal(lead, good = false) {
    const q = this.quiz,
      item = q.list[q.i];
    q.done = true;
    this.look.hover(null);
    const found = this.hands.meshes(null, item.role);
    this.look.focus(found);
    this.card(
      `FIND THE PART  /  ${q.i + 1} OF ${q.list.length}`,
      item.title,
      lead + (this.parts[item.role]?.[1] ?? ''),
      good ? 'right' : '',
      [[q.i + 1 < q.list.length ? 'Next part' : 'See result', () => this.next()]],
    );
    this.clear(q.box, found);
  }
  answer(info) {
    const q = this.quiz;
    if (!q || q.done || !info) return;
    const item = q.list[q.i];
    if (info.role === item.role) {
      if (!q.tries) q.first++;
      return this.reveal('Correct. ', true);
    }
    q.tries++;
    if (q.tries > 2) return this.reveal('Here it is. ');
    this.card(
      `FIND THE PART  /  ${q.i + 1} OF ${q.list.length}`,
      item.title,
      'That is: ' + (this.title(info.role) ?? info.title) + '. Try again.',
      'wrong',
      [['Show me', () => this.reveal('Here it is. ')]],
    );
  }
  next() {
    const q = this.quiz;
    if (++q.i < q.list.length) return this.ask();
    this.look.focus(null);
    q.done = true;
    this.card('FIND THE PART  /  RESULT', `${q.first} of ${q.list.length} on the first try`, 'Open another view tab to practise its parts too.', '', [
      ['Try again', () => (this.endFind(), this.find())],
      ['Done', () => this.endFind()],
    ]);
  }
  endFind() {
    if (!this.quiz) return;
    this.quiz.box.remove();
    this.quiz = null;
    this.hands.answer = null;
    this.look.focus(null);
    this.look.hover(null);
    this.stage.classList.remove('kit-finding');
    this.button?.setAttribute('aria-pressed', 'false');
    this.wake();
  }

  // --------------------------------------------------------------------------------------- controls
  controls() {
    const bar = this.stage.querySelector('.toolbar');
    if (bar && this.parts) {
      const b = (this.button = document.createElement('button'));
      b.id = 'find';
      b.type = 'button';
      b.title = 'Find the part (F)';
      b.setAttribute('aria-label', 'Find the part');
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 5 5M10.5 7.6v5.8M7.6 10.5h5.8"/>');
      b.onclick = () => this.find();
      bar.prepend(b);
    }
    const hint = document.getElementById('hint');
    if (hint && this.hands.handles.length) hint.textContent = 'Drag a ringed part to operate it · Drag the background to turn the view';
    const card = document.getElementById('pick');
    if (card) {
      const row = document.createElement('div');
      row.className = 'kit-actions';
      const z = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Zoom to part' });
      z.onclick = () => {
        if (this.back) this.close();
        else this.zoomTo(this.hands.meshes(null, this.selected()));
        z.textContent = this.back ? 'Zoom back out' : 'Zoom to part';
      };
      this.zoomButton = z;
      row.append(z);
      card.append(row);
    }
    const guide = document.getElementById('guide');
    if (guide?.querySelector('h3')) {
      const h = Object.assign(document.createElement('h3'), { textContent: 'Work the model directly' }),
        p = document.createElement('p');
      p.textContent =
        (this.hands.handles.length
          ? 'Round markers show parts you can drag. Square markers step between positions with a click. The panel controls follow. '
          : '') +
        'Point at any part to see its name and select it to read more. The magnifier starts a short find-the-part exercise.';
      const h2 = Object.assign(document.createElement('h3'), { textContent: 'Keyboard' }),
        p2 = document.createElement('p');
      p2.textContent = `Space plays or pauses. Number keys open the view tabs. ${document.getElementById('time') ? 'Left and right arrows step through the tour. ' : ''}L shows labels, F finds a part, H recenters, Escape closes a card.`;
      const last = guide.querySelectorAll('h3');
      last[last.length - 1].before(h, p, h2, p2);
    }
    window.addEventListener('keydown', (e) => this.key(e));
    window.addEventListener('hashchange', () => this.open());
  }
  // The address can name a view, as in DA40-Oil.html#pump.
  open() {
    const want = location.hash.slice(1);
    const tab = want && want !== this.view?.() && [...document.querySelectorAll('nav [data-view]')].find((b) => b.dataset.view === want),
      play = document.getElementById('play'),
      still = this.reduce && /^play/i.test(play?.getAttribute('aria-label') ?? '');
    if (!tab) return;
    tab.click();
    // Opening a tab starts most labs. A link must not start motion for someone who asked for less of it.
    if (still && /^pause/i.test(play.getAttribute('aria-label'))) play.click();
  }
  // Tells the page around the lab which view is on screen, so that it can offer a link to it.
  tell() {
    const now = this.view?.();
    if (!now || now === this.told) return;
    this.told = now;
    if (parent !== window) parent.postMessage({ view: now }, location.origin === 'null' ? '*' : location.origin);
  }
  key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.target.closest?.('input,select,textarea')) return;
    const click = (id) => document.getElementById(id)?.click();
    const views = [...document.querySelectorAll('nav [data-view]')];
    if (/^[1-9]$/.test(e.key) && views[e.key - 1]) views[e.key - 1].click();
    else if (e.key === 'l' || e.key === 'L') click('label');
    else if (e.key === 'f' || e.key === 'F') this.find();
    else if (e.key === 'h' || e.key === 'H') click('home');
    else if (e.key === 'Escape' && this.quiz) this.endFind();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const time = document.getElementById('time');
      if (!time) return;
      time.value = Math.min(+time.max, Math.max(+time.min, +time.value + (e.key === 'ArrowLeft' ? -0.5 : 0.5)));
      time.dispatchEvent(new Event('input', { bubbles: true }));
    } else return;
    e.preventDefault();
  }
}
