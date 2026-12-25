export function driver(g) {
  const tracks = g.animations[0].tracks.map((track) => {
    const [name, prop] = track.name.split('.'),
      obj = g.scene.getObjectByName(name);
    return { obj, prop, sample: track.createInterpolant(), key: obj.userData.channel };
  });
  return (state) => {
    for (const { obj, prop, sample, key } of tracks) {
      const index = ['roll', 'pitch', 'yaw', 'flaps', 'trim'].indexOf(key);
      if (index < 0) continue;
      let v = state[index];
      if (obj.name === 'Flap_switch') v = state[5];
      const frame = index * 96 + (index === 3 ? 96 - 33 * v : 48 - 24 * v);
      obj[prop].fromArray(sample.evaluate(frame / 24));
    }
  };
}
