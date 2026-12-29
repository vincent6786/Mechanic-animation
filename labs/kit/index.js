// One call that gives a lab viewer the shared picture, direct part control and helpers.
// See kit/README.md for the steps to connect a viewer.
import { Look, finish, studio, forcedLook } from './look.js';
import { Streams, Pockets } from './flow.js';
import { Hands } from './hands.js';
import { Desk, css } from './desk.js';

export { Look, Streams, Pockets, finish, studio, forcedLook };

// True on a device without a graphics processor. ?look=full switches the full picture on for tests.
export function isSoftware(renderer) {
  if (forcedLook() === 'full') return false;
  const gl = renderer.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info');
  return !!ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
}

// Smooths a value that jumps, such as a switch position. Returns ease(key, target) → value to draw now.
export function easer(wake, ms = 110) {
  const rows = new Map();
  return (key, target, exact) => {
    const now = performance.now(),
      r = rows.get(key);
    if (!r || exact) return rows.set(key, { v: target, at: now }), target;
    const k = 1 - Math.exp(-Math.min(120, now - r.at) / ms);
    r.at = now;
    r.v += (target - r.v) * k;
    if (Math.abs(target - r.v) < 0.002) r.v = target;
    else requestAnimationFrame(wake);
    return r.v;
  };
}

export function attach(o) {
  const { canvas, stage, renderer, scene, camera, orbit, root, meshes, software, reduce, wake, parts } = o;
  const sheet = document.createElement('style');
  sheet.textContent = css;
  document.head.append(sheet);

  const look = new Look({ renderer, scene, camera, software, wake });
  look.register(meshes.keys());
  // A label can carry a shorter name than the part card, so the finder asks with the label.
  const label = new Map();
  for (const [key, row] of Object.entries(o.anchors ?? {})) {
    const role = o.links?.[key] ?? key;
    if (!label.has(role)) label.set(role, row[0]);
  }
  const title = (role) => (o.name ?? ((r) => parts?.[r]?.[0]))(role) ?? label.get(role);
  const info = (mesh) => {
    const m = meshes.get(mesh);
    if (!m) return null;
    const role = o.role(m.owner);
    return parts?.[role] ? { role, title: title(role), skip: role === 'flow' } : null;
  };
  const shared = {
    canvas,
    stage,
    camera,
    orbit,
    root,
    look,
    wake,
    info,
    parts,
    reduce,
    choose: o.choose,
    view: o.view,
    eachMesh: (fn) => {
      for (const m of meshes.keys()) fn(m);
    },
  };
  const hands = new Hands({
    ...shared,
    handles: o.handles ?? [],
    apply: o.apply,
    current: o.current,
    // The camera stops where it is, so that the part under the hand is the only thing that moves.
    onhold: (h) => {
      desk.run = null;
      o.hold?.(h);
    },
  });
  const desk = new Desk({
    ...shared,
    hands,
    title: (role) => title(role),
    frame: o.frame,
    hold: o.hold ?? (() => {}),
    selected: o.selected,
  });
  desk.controls();

  // A part under the hand follows the pointer. Any other switch glides to its position.
  const glide = easer(wake),
    ease = (key, target) => {
      const a = hands.active;
      return glide(key, a?.moved && a.h.key === key ? a.value : target, a?.moved && a.h.key === key);
    };
  let opened = false,
    first = true;
  return {
    ease,
    look,
    hands,
    desk,
    render() {
      look.render();
      hands.update(o.labels() && !o.selected() && !desk.quiz);
      if (first) {
        first = false;
        desk.ready = true;
        // In the next frame, because the viewer clears its redraw flag after this one.
        requestAnimationFrame(() => {
          desk.open();
          opened = true;
          desk.tell();
        });
      }
      if (opened) desk.tell();
    },
    // Returns true when the picture shows the selection itself, so the viewer can skip its own tint.
    focus(role) {
      if (!role) desk.close();
      if (desk.zoomButton) desk.zoomButton.textContent = 'Zoom to part';
      const list = role ? hands.meshes(null, o.alias?.[role] ?? role) : null,
        card = document.getElementById('pick');
      stage.classList.toggle('kit-reading', !!role);
      if (list && card) requestAnimationFrame(() => desk.clear(card, list));
      return look.focus(list);
    },
    cut(options) {
      desk.endFind();
      // A chart view draws no 3D picture, so the handles of the view before would stay on top of it.
      hands.update(false);
      desk.cut(options);
    },
    arrive: () => desk.arrive(),
    home: () => desk.home(),
  };
}
