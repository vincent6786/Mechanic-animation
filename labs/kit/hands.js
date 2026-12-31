// Direct control of parts in the 3D view: point to see a name, click to read, drag a part to operate it.
//
//   const hands = new Hands({ canvas, stage, camera, look, wake, info, choose, pose, apply, handles });
//
//   info(mesh)    → { role, title } for a selectable mesh, or null
//   choose(role)  opens the part card, null closes it
//   apply(state)  moves the model to a state without storing it, used to find the path of a grabbed part
//   current()     the state now on screen
//
// One handle (all values are numbers):
//   {
//     views: ['system'],                 views where it can be used, or omit for every view
//     node: 'Toe_plate',                 object that is grabbed, with everything below it. Or roles: ['toe']
//     at: [0, -35, 191],                 marker position in mm on that object (Blender axes), or omit for its centre
//     label: 'Left toe pedal',           shown next to the pointer
//     get: () => state.l,                value now
//     set: (v, done) => {...},           store a value. done is true when the part is let go
//     pose: (v) => ({ ...state, l: v }), state to test while finding the path
//     range: [0, 1],                     or a function, for a crank that turns on from where it is
//     steps: 24,                         optional: positions tested along the range
//     stops: [0, 1],                     optional rest positions. A click moves to the next one
//     key: 'tank',                       with stops: set() is only called with a stop, while kit.ease(key, v)
//                                        gives the motion code the position of the hand
//     push: true,                        optional: returns to the first stop when let go
//     format: (v) => '40%',              optional text for the pointer label
//     off: () => false,                  optional: true hides the handle
//   }
//
// A control stick moves two ways at once. Give it plane: true, use pairs for the value, and a range for each:
//   { node: 'Stick', plane: true, range: [[-1, 1], [-1, 1]], get: () => [roll, pitch],
//     pose: ([r, p]) => ({ ...state, roll: r, pitch: p }), set: ([r, p], done) => {...} }
import * as T from 'three';

const local = new T.Vector3(),
  world = new T.Vector3();
// A finger rolls while it taps. Movement below this many pixels still counts as a tap.
const slack = (e) => (e.pointerType === 'touch' ? 11 : 4);
const coarse = matchMedia('(pointer: coarse)');

export class Hands {
  constructor(o) {
    Object.assign(this, o);
    this.handles = (o.handles ?? []).map((h) => ({ range: [0, 1], ...h }));
    this.enabled = true;
    this.ray = new T.Raycaster();
    this.tip = document.createElement('div');
    this.tip.className = 'kit-tip';
    this.tip.hidden = true;
    this.grips = document.createElement('div');
    this.grips.className = 'kit-grips';
    this.grips.setAttribute('aria-hidden', 'true');
    this.stage.append(this.grips, this.tip);
    for (const h of this.handles) {
      h.target = h.node ? this.root.getObjectByName(h.node) : null;
      if (h.node && !h.target) console.warn('No object named ' + h.node);
      const b = (h.grip = document.createElement('button'));
      b.type = 'button';
      b.tabIndex = -1;
      b.className = 'kit-grip' + (h.stops ? ' step' : '');
      b.hidden = true;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.start(e, h, null);
      });
      b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && !this.active && this.over(e, h));
      b.addEventListener('pointerleave', () => !this.active && this.leave());
      this.grips.append(b);
    }
    const stage = this.stage;
    stage.addEventListener('pointerdown', (e) => this.down(e), true);
    stage.addEventListener('pointermove', (e) => this.move(e), true);
    stage.addEventListener('pointerup', (e) => this.up(e), true);
    stage.addEventListener('pointercancel', (e) => this.cancel(e), true);
    stage.addEventListener('pointerleave', () => !this.active && this.leave());
    this.canvas.addEventListener('wheel', () => this.leave(), { passive: true });
  }

  // ------------------------------------------------------------------------------------- geometry
  xy(e) {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  project(v) {
    v.project(this.camera);
    return [((v.x + 1) * this.canvas.clientWidth) / 2, ((1 - v.y) * this.canvas.clientHeight) / 2];
  }
  handleOf(mesh) {
    if (!mesh) return null;
    const role = this.info(mesh)?.role;
    return (
      this.handles.find((h) => {
        if (!this.usable(h)) return false;
        if (h.roles?.includes(role)) return true;
        for (let o = mesh; o; o = o.parent) if (o === h.target) return true;
        return false;
      }) ?? null
    );
  }
  usable(h) {
    if (h.views && !h.views.includes(this.view())) return false;
    if (h.off?.()) return false;
    for (let o = h.target; o; o = o.parent) if (!o.visible) return false;
    return true;
  }
  anchor(h) {
    if (h.at && h.target) return world.set(h.at[0], h.at[2], -h.at[1]).multiplyScalar(0.001).applyMatrix4(h.target.matrixWorld);
    if (h.at) return world.set(h.at[0], h.at[2], -h.at[1]).multiplyScalar(0.001);
    if (!h.centre) {
      const box = new T.Box3();
      h.target.updateWorldMatrix(true, true);
      const back = new T.Matrix4().copy(h.target.matrixWorld).invert(),
        m = new T.Matrix4();
      h.target.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.computeBoundingBox();
        box.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(back, o.matrixWorld)));
      });
      h.centre = box.getCenter(new T.Vector3());
    }
    return world.copy(h.centre).applyMatrix4(h.target.matrixWorld);
  }
  // Moves the model through the range and records where the grabbed point goes on screen.
  trace(h, [a, b], node, point) {
    const steps = h.steps ?? 24,
      path = [];
    for (let i = 0; i <= steps; i++) {
      const v = a + ((b - a) * i) / steps;
      this.apply(h.pose(v));
      node.updateWorldMatrix(true, false);
      path.push([v, ...this.project(world.copy(point).applyMatrix4(node.matrixWorld))]);
    }
    this.apply(this.current());
    node.updateWorldMatrix(true, false);
    let length = 0;
    for (let i = 1; i < path.length; i++) length += Math.hypot(path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
    return { path, length };
  }

  // How the grabbed point moves on screen for a small change of each value of a plane handle.
  slopes(h, node, point) {
    const now = h.get(),
      at = (v) => {
        this.apply(h.pose(v));
        node.updateWorldMatrix(true, false);
        return this.project(world.copy(point).applyMatrix4(node.matrixWorld));
      },
      rows = [0, 1].map((i) => {
        const [lo, hi] = h.range[i],
          d = (hi - lo) * 0.08,
          a = [...now],
          b = [...now];
        a[i] = Math.max(lo, now[i] - d);
        b[i] = Math.min(hi, now[i] + d);
        const p = at(a),
          q = at(b),
          k = b[i] - a[i] || 1;
        return [(q[0] - p[0]) / k, (q[1] - p[1]) / k];
      });
    this.apply(this.current());
    node.updateWorldMatrix(true, false);
    const [[a, b], [c, d]] = rows,
      det = a * d - b * c;
    // Edge-on, one of the two movements is not visible. Then use plain left-right and up-down travel.
    if (Math.abs(det) < 0.12 * Math.hypot(a, b) * Math.hypot(c, d) || Math.hypot(a, b) < 12 || Math.hypot(c, d) < 12) {
      const [u, v] = h.range.map(([lo, hi]) => (hi - lo) / 190);
      return (x, y) => [x * u, -y * v];
    }
    return (x, y) => [(d * x - c * y) / det, (a * y - b * x) / det];
  }
  slide(a, x, y) {
    const step = a.slopes(x - a.x, y - a.y);
    return a.h.range.map(([lo, hi], i) => Math.min(hi, Math.max(lo, a.from[i] + step[i])));
  }

  // -------------------------------------------------------------------------------------- pointer
  down(e) {
    this.leave(true);
    if (!this.enabled || e.button !== 0 || !e.isPrimary || e.target !== this.canvas) return;
    const [x, y] = this.xy(e),
      // The marker of a running part is hard to hit, so a press close to it counts. On a slow device the marker
      // jumps further from one picture to the next, so the distance grows with the jump.
      running = performance.now() - this.drawn < 700,
      far = (h) => Math.hypot(h.spot[0] + h.nudge[0] - x, h.spot[1] + h.nudge[1] - y) - Math.min(60, h.pace),
      [caught] = running
        ? this.handles.filter((h) => h.pace > 0.6 && !h.grip.hidden && far(h) < 32).sort((a, b) => far(a) - far(b))
        : [];
    if (caught) {
      this.press = null;
      e.stopPropagation();
      e.preventDefault();
      return this.start(e, caught, null);
    }
    const mesh = this.look.pick(x, y),
      h = this.handleOf(mesh);
    this.press = { x: e.clientX, y: e.clientY, mesh, id: e.pointerId };
    if (!h) return;
    e.stopPropagation();
    e.preventDefault();
    this.start(e, h, mesh);
  }
  start(e, h, mesh) {
    const [x, y] = this.xy(e);
    let node = h.target ?? mesh ?? this.root,
      point = new T.Vector3();
    if (mesh) {
      this.ray.setFromCamera(
        { x: (2 * x) / this.canvas.clientWidth - 1, y: 1 - (2 * y) / this.canvas.clientHeight },
        this.camera,
      );
      const hit = this.ray.intersectObject(mesh, false)[0];
      node = mesh;
      point = hit ? mesh.worldToLocal(hit.point.clone()) : new T.Vector3();
    } else point = node.worldToLocal(this.anchor(h).clone());
    const range = typeof h.range === 'function' ? h.range() : h.range;
    this.active = { h, range, from: h.get(), x, y, moved: false, id: e.pointerId, value: h.get() };
    if (h.plane) this.active.slopes = this.slopes(h, node, point);
    else Object.assign(this.active, this.trace(h, range, node, point));
    // A press beside the marker keeps that distance. Otherwise the part would jump to the pointer first.
    const [px, py] = this.project(world.copy(point).applyMatrix4(node.matrixWorld));
    Object.assign(this.active, { x: px, y: py, shift: [px - x, py - y] });
    this.stage.setPointerCapture?.(e.pointerId);
    this.stage.classList.add('kit-dragging');
    h.grip.classList.add('held');
    this.onhold?.(h);
    this.show(h.label, h, x, y);
    if (h.push) this.write(range[1], false);
    // A running shaft stops in the hand when its marker is held.
    else if (!mesh && typeof h.range === 'function') h.set(this.active.from, false);
  }
  move(e) {
    if (this.active) {
      if (e.pointerId !== this.active.id) return;
      e.stopPropagation();
      const a = this.active,
        [x, y] = this.xy(e),
        to = [x + a.shift[0], y + a.shift[1]];
      if (!a.moved && Math.hypot(to[0] - a.x, to[1] - a.y) < slack(e)) return;
      a.moved = true;
      if (!a.h.push) this.write(a.h.plane ? this.slide(a, ...to) : this.solve(a, ...to), false);
      this.show(a.h.label, a.h, x, y);
      return;
    }
    if (e.pointerType !== 'mouse' || e.buttons || !this.enabled) return;
    if (e.target !== this.canvas) return;
    this.last = e;
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => {
      this.queued = false;
      if (this.last && !this.active) this.point(this.last);
    });
  }
  solve(a, x, y) {
    const { path, length } = a,
      [lo, hi] = a.range;
    // Very short travel cannot be followed on screen. Then the hand goes further than the part, in the same
    // direction, or up and down when the part moves toward the viewer.
    if (length < 26) {
      const ex = path.at(-1)[1] - path[0][1],
        ey = path.at(-1)[2] - path[0][2],
        far = Math.hypot(ex, ey),
        along = far < 2 ? a.y - y : ((x - a.x) * ex + (y - a.y) * ey) / far;
      return Math.min(hi, Math.max(lo, a.from + ((hi - lo) * along) / 170));
    }
    let best = Infinity,
      value = a.value;
    for (let i = 1; i < path.length; i++) {
      const [v0, x0, y0] = path[i - 1],
        [v1, x1, y1] = path[i],
        dx = x1 - x0,
        dy = y1 - y0,
        k = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))),
        // The second term keeps a turning part on its present turn when the circles overlap.
        d = Math.hypot(x - x0 - k * dx, y - y0 - k * dy) + (0.25 * length * Math.abs(v0 - a.value)) / (hi - lo);
      if (d < best) {
        best = d;
        value = v0 + (v1 - v0) * k;
      }
    }
    return value;
  }
  write(v, done) {
    const a = this.active,
      { h } = a;
    a.value = v;
    // A keyed switch follows the hand on screen while its state moves from stop to stop.
    if (h.stops && h.key) {
      const near = this.near(h, v);
      if (near !== (a.near ?? a.from)) h.set((a.near = near), done);
    } else h.set(v, done);
    this.wake();
  }
  near(h, v) {
    return h.stops.reduce((p, q) => (Math.abs(q - v) < Math.abs(p - v) ? q : p));
  }
  up(e) {
    const a = this.active;
    if (!a || e.pointerId !== a.id) return this.tap(e);
    e.stopPropagation();
    this.release();
    const { h } = a;
    if (h.push) return h.set(a.range[0], true), this.wake();
    if (h.stops) {
      const i = h.stops.indexOf(this.near(h, a.from));
      h.set(a.moved ? this.near(h, a.value) : h.stops[(i + 1) % h.stops.length], true);
    } else if (a.moved) h.set(a.value, true);
    else if (this.press?.mesh) this.choose(this.info(this.press.mesh)?.role ?? null);
    this.wake();
    if (e.pointerType === 'mouse') this.point(e);
  }
  // A short press that is not a drag selects the part, or answers the part finder.
  tap(e) {
    const p = this.press;
    this.press = null;
    if (!p || p.id !== e.pointerId || !this.enabled) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > slack(e) + 1) return;
    let { mesh } = p,
      info = mesh ? this.info(mesh) : null;
    // A finger hides thin parts. If it hits nothing that has a card, the nearest part around it counts.
    if (e.pointerType !== 'mouse' && !info?.role) {
      const [x, y] = this.xy(e);
      for (let k = 0; k < 16 && !info?.role; k++) {
        const r = k < 8 ? 8 : 15,
          near = this.look.pick(x + r * Math.cos((k * Math.PI) / 4), y + r * Math.sin((k * Math.PI) / 4)),
          found = near && this.info(near);
        if (found?.role) [mesh, info] = [near, found];
      }
    }
    if (this.answer) this.answer(info, mesh);
    else this.choose(info?.role ?? null);
  }
  cancel(e) {
    if (this.active?.id === e.pointerId) {
      this.active.h.set(this.active.h.push ? this.active.range[0] : this.active.value, true);
      this.release();
    }
    this.press = null;
  }
  release() {
    this.active.h.grip.classList.remove('held');
    this.active = null;
    this.stage.classList.remove('kit-dragging');
    this.leave();
  }

  // ---------------------------------------------------------------------------------------- hover
  point(e) {
    const [x, y] = this.xy(e);
    if (x < 0 || y < 0 || x > this.canvas.clientWidth || y > this.canvas.clientHeight) return this.leave();
    const mesh = this.look.pick(x, y),
      h = this.answer ? null : this.handleOf(mesh),
      info = mesh ? this.info(mesh) : null;
    if (!info) return this.leave();
    const key = h ?? info.role;
    if (this.hot !== key) {
      this.hot = key;
      this.look.hover(this.meshes(h, info.role));
    }
    this.canvas.style.cursor = h ? (h.stops || h.push ? 'pointer' : 'grab') : 'pointer';
    if (this.answer) this.tip.hidden = true;
    else this.show(h ? h.label : info.title, h, x, y);
  }
  meshes(h, role) {
    const list = [];
    if (h?.target) h.target.traverse((o) => o.isMesh && list.push(o));
    else this.eachMesh((o) => this.info(o)?.role === role && list.push(o));
    return list;
  }
  over(e, h) {
    const [x, y] = this.xy(e);
    this.hot = h;
    this.look.hover(this.meshes(h));
    this.show(h.label, h, x, y);
  }
  show(text, h, x, y) {
    const value = h ? (h.format?.(this.active?.value ?? h.get()) ?? '') : '';
    this.tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: text }));
    if (h) {
      const verb = h.push ? 'Press and hold' : h.stops ? 'Click or drag' : 'Drag';
      this.tip.append(Object.assign(document.createElement('span'), { textContent: this.active ? value : value ? value + ' · ' + verb : verb }));
    }
    this.tip.hidden = false;
    const w = this.canvas.clientWidth,
      { offsetWidth: tw, offsetHeight: th } = this.tip;
    this.tip.style.transform = `translate(${Math.round(Math.min(w - tw - 8, Math.max(8, x + 16)))}px, ${Math.round(y < th + 32 ? y + 22 : y - th - 14)}px)`;
  }
  leave(keep) {
    if (!keep) this.last = null;
    if (this.hot === undefined && this.tip.hidden) return;
    this.hot = undefined;
    this.tip.hidden = true;
    this.canvas.style.cursor = '';
    this.look.hover(null);
  }

  // Places the round markers. Call after each render.
  update(show) {
    // While the camera moves, every marker moves. Only parts that run by themselves have a pace.
    const eye = [...this.camera.matrixWorld.elements, ...this.camera.projectionMatrix.elements].join(),
      still = eye === this.eye;
    this.eye = eye;
    this.drawn = performance.now();
    for (const h of this.handles) {
      const on = show && this.enabled && (h.target || h.at) && this.usable(h);
      h.grip.hidden = !on;
      if (!on) {
        h.spot = h.nudge = null;
        h.pace = 0;
        continue;
      }
      const [x, y] = this.project(this.anchor(h));
      // Distance since the last picture, to tell running parts from still ones.
      h.pace = still && h.spot ? Math.hypot(x - h.spot[0], y - h.spot[1]) : 0;
      h.spot = [x, y];
      h.grip.hidden = x < 8 || y < 8 || x > this.canvas.clientWidth - 8 || y > this.canvas.clientHeight - 8;
    }
    const list = this.handles.filter((h) => !h.grip.hidden);
    this.spread(list);
    for (const h of list)
      h.grip.style.transform = `translate(${(h.spot[0] + h.nudge[0]).toFixed(1)}px, ${(h.spot[1] + h.nudge[1]).toFixed(1)}px)`;
  }
  // Markers that would cover each other move apart, so that each of them can be grabbed. The one in the hand
  // and those of running parts stay where they are.
  spread(list) {
    const gap = coarse.matches ? 30 : 22,
      held = this.active?.h,
      fixed = (h) => h === held || h.pace > 0.6;
    for (const h of list) if (h !== held || !h.nudge) h.nudge = [0, 0];
    for (let n = 0, clear = false; n < 8 && !clear; n++) {
      clear = true;
      for (const [i, a] of list.entries())
        for (const b of list.slice(i + 1)) {
          let x = b.spot[0] + b.nudge[0] - a.spot[0] - a.nudge[0],
            y = b.spot[1] + b.nudge[1] - a.spot[1] - a.nudge[1],
            d = Math.hypot(x, y);
          if (d > gap - 0.2 || (fixed(a) && fixed(b))) continue;
          clear = false;
          if (d < 1) [x, y, d] = [1, 0, 1];
          const push = (gap - d) / d,
            part = fixed(a) ? 0 : fixed(b) ? 1 : 0.5;
          a.nudge[0] -= x * push * part;
          a.nudge[1] -= y * push * part;
          b.nudge[0] += x * push * (1 - part);
          b.nudge[1] += y * push * (1 - part);
        }
    }
  }
}
