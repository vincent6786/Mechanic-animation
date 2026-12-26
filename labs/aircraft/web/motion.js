// Sample the baked Blender motion directly. Each control can run on a
// different point of that same clip without overwriting sibling channels.
import { PropertyBinding } from 'three';
export const FPS = 30;
export const SECONDS = 16;
export const clockNames = ['engine', 'wheelL', 'wheelR', 'wheelN'];
export function atFrame(keys, f) {
  for (let i = 1; i < keys.length; i++) {
    const [a, u] = keys[i - 1],
      [b, v] = keys[i];
    if (f <= b) return u + ((v - u) * (f - a)) / (b - a);
  }
  return keys.at(-1)[1];
}
export function controlTime(keys, value) {
  const epsilon = 1e-7;
  for (let i = 1; i < keys.length; i++) {
    const [a, u] = keys[i - 1],
      [b, v] = keys[i];
    if (u === v) continue;
    const t = (value - u) / (v - u);
    if (t >= -epsilon && t <= 1 + epsilon) return (a + (b - a) * t) / FPS;
  }
  throw new RangeError('Control value out of range ' + value);
}
// The fuel selector handle is turned by the page, not sampled from the clip: OFF is a manual
// position, so the demonstration (LEFT and RIGHT only) never reaches it. Its "time" is its value.
export const timeOf = (keys, key, value) => (key === 'selector' ? value : controlTime(keys, value));
function selectorPose(root) {
  const handle = root.getObjectByName('Fuel_selector'),
    catcher = root.getObjectByName('Fuel_selector_catch'),
    rest = catcher.position.y,
    up = { x: 0, y: 1, z: 0 };
  return (v) => {
    handle.quaternion.setFromAxisAngle(up, (-55 * v * Math.PI) / 180);
    // The safety catch is lifted while the handle passes from RIGHT to OFF.
    catcher.position.y = rest + 0.008 * Math.sin((Math.PI * Math.min(2, Math.max(0, v - 1))) / 2);
  };
}
export function rig(gltf, curves) {
  const clips = gltf.animations;
  if (clips.length !== 1 || clips[0].duration !== SECONDS) throw new Error('Expected a 16 second animation');
  const groups = new Map();
  const values = {},
    times = {},
    applied = {};
  const setup = (key, t) => {
    if (!Number.isFinite(t)) throw new Error('Invalid time for ' + key);
    times[key] = t;
  };
  for (const track of clips[0].tracks) {
    const { nodeName, propertyName } = PropertyBinding.parseTrackName(track.name);
    const target = gltf.scene.getObjectByName(nodeName);
    const key = target?.userData.channel;
    if (!key || !(key in curves || clockNames.includes(key)))
      throw new Error('Unassigned track ' + track.name);
    if (!groups.has(key)) groups.set(key, []);
    if (key === 'selector') continue;
    const sampler = track.createInterpolant();
    groups.get(key).push((time) => {
      const v = target[propertyName];
      v.fromArray(sampler.evaluate(time));
      if (v.isQuaternion) v.normalize();
    });
  }
  for (const k of [...Object.keys(curves), ...clockNames])
    if (!groups.has(k)) throw new Error('Missing ' + k);
  const turn = selectorPose(gltf.scene);
  groups.get('selector')?.push(turn);
  function pose(time) {
    for (const [key, keys] of Object.entries(curves)) {
      values[key] = atFrame(keys, time * FPS);
      setup(key, key === 'selector' ? values[key] : time);
    }
    for (const key of clockNames) setup(key, time);
  }
  function set(key, value) {
    if (key in curves) {
      values[key] = value;
      setup(key, timeOf(curves[key], key, value));
    } else if (clockNames.includes(key)) setup(key, value);
    else throw new Error('Unknown animation control ' + key);
  }
  function apply() {
    for (const [name, samplers] of groups) {
      const time = times[name];
      if (time === applied[name]) continue;
      for (const sample of samplers) sample(time);
      applied[name] = time;
    }
  }
  function reset() {
    pose(0);
  }
  pose(0);
  apply();
  return { groups, values, times, pose, set, apply, reset };
}
