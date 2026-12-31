// Finds parts that run into each other, in the finished pages as the visitor sees them.
//   cd labs && NODE_PATH=$(npm root -g) node tools/overlap.cjs out/ DA40-Engine-Compartment#bay …
//   blender -b --factory-startup -P tools/overlap.py -- out/*.scene
// This half opens each page and writes the solid parts of its 3D scene, in the units of the scene.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  http = require('http');
const [out, ...jobs] = process.argv.slice(2),
  root = path.join(__dirname, '../../public');
const server = http.createServer((q, r) => {
  // A fresh build in dist/ goes before the published page
  const name = decodeURIComponent(q.url.split(/[?#]/)[0]),
    built = path.join(__dirname, '../dist', { '/explorer.html': 'DA40-Explorer.html', '/integrated.html': 'DA40-Integrated.html' }[name] ?? path.basename(name)),
    f = fs.existsSync(built) ? built : path.join(root, name);
  fs.readFile(f, (e, d) =>
    e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }).end(d),
  );
});
function collect() {
  const best = window.scenes.map((s) => {
    let n = 0;
    s.traverseVisible((o) => (n += o.isMesh ? 1 : 0));
    return [n, s];
  });
  if (!best.length) throw Error('no scene on this page');
  const scene = best.sort((a, b) => b[0] - a[0])[0][1];
  scene.updateMatrixWorld(true);
  const parts = [],
    blobs = [];
  let at = 0;
  const push = (array) => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    blobs.push(bytes);
    at += bytes.length;
    return at - bytes.length;
  };
  // window.everything = true in the code of a job also takes the hidden parts
  scene[window.everything ? 'traverse' : 'traverseVisible']((o) => {
    if (!o.isMesh || !o.geometry?.attributes.position) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.isShaderMaterial || m.visible === false || (m.transparent && m.opacity < 0.08) || m.isMeshBasicMaterial || m.isShadowMaterial) return;
    const chain = [];
    for (let p = o; p && p !== scene; p = p.parent) {
      const u = p.userData,
        name = u.key || u.part || u.role || u.assembly || (typeof u.id === 'string' && u.id) || '';
      if (p.name || name) chain.unshift((p.name || '') + (name && name !== p.name ? '(' + name + ')' : ''));
    }
    const g = o.geometry,
      a = g.attributes.position,
      v = o.position.clone(),
      e = o.matrixWorld.elements;
    const index = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: a.count }, (_, i) => i);
    const local = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      if (o.isSkinnedMesh) o.applyBoneTransform(i, v);
      local.set([v.x, v.y, v.z], i * 3);
    }
    const copies = o.isInstancedMesh ? o.count : 1;
    for (let c = 0; c < copies; c++) {
      const world = o.matrixWorld.clone();
      if (o.isInstancedMesh) world.multiply(world.clone().fromArray(o.instanceMatrix.array, c * 16));
      const k = world.elements,
        p = new Float32Array(local.length);
      for (let i = 0; i < local.length; i += 3) {
        const x = local[i], y = local[i + 1], z = local[i + 2];
        p[i] = k[0] * x + k[4] * y + k[8] * z + k[12];
        p[i + 1] = k[1] * x + k[5] * y + k[9] * z + k[13];
        p[i + 2] = k[2] * x + k[6] * y + k[10] * z + k[14];
      }
      parts.push({ id: o.id, chain, material: m.name || m.color?.getHexString?.() || '', p: push(p), np: p.length, i: push(index), ni: index.length });
    }
  });
  const all = new Uint8Array(at);
  at = 0;
  for (const b of blobs) {
    all.set(b, at);
    at += b.length;
  }
  return new Promise((done) => {
    const r = new FileReader();
    r.onload = () => done([parts, r.result.slice(r.result.indexOf(',') + 1)]);
    r.readAsDataURL(new Blob([all]));
  });
}
server.listen(0, async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  await Promise.all(
    [1, 2, 3].map(async () => {
      for (let job; (job = jobs.shift()); ) {
        // page#view, then code that runs in the page before the scene is taken: page#view@code@name
        const [address, code = '', name = address.replace(/\W+/g, '_')] = job.split('@');
        const p = await browser.newPage({ viewport: { width: 900, height: 600 }, reducedMotion: 'reduce' });
        // three.js announces every scene to its developer tools
        await p.addInitScript(() => {
          window.scenes = [];
          window.__THREE_DEVTOOLS__ = new EventTarget();
          window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => e.detail.isScene && window.scenes.push(e.detail));
        });
        const [file, hash = ''] = address.split('#');
        try {
          await p.goto(`http://127.0.0.1:${server.address().port}/${/^(explorer|integrated)$/.test(file) ? file : 'systems/' + file}.html#${hash}`);
          await p.waitForFunction(() => document.getElementById('loader')?.hidden ?? true, null, { timeout: 60000 });
          await p.waitForTimeout(2500);
          if (code) await p.evaluate(code);
          if (code) await p.waitForTimeout(1500);
          const [parts, data] = await p.evaluate(collect);
          const head = Buffer.from(JSON.stringify({ name, parts }));
          const size = Buffer.alloc(4);
          size.writeUInt32LE(head.length);
          fs.writeFileSync(path.join(out, name + '.scene'), Buffer.concat([size, head, Buffer.from(data, 'base64')]));
          console.log(name, parts.length, 'meshes', Math.round(parts.reduce((n, x) => n + x.ni / 3, 0) / 1000) + 'k triangles');
        } catch (e) {
          console.log(name, 'FAILED', e.message.slice(0, 300));
        }
        await p.close();
      }
    }),
  );
  await browser.close();
  server.close();
});
