// Rebuild the classroom explorer and flight-controls pages with their own model
// values (DA40_PROFILE=classroom). Those pages were built before the current
// sources, so only the embedded GLB is replaced: their text, links and code stay.
//   node tools/classroom.mjs <directory holding the classroom DA40-*.html pages>
// Output goes to dist/classroom/. Checked-in GLBs are restored afterwards.
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const pages = process.argv[2];
if (!pages) throw new Error('usage: node tools/classroom.mjs <classroom systems directory>');
const env = { ...process.env, DA40_PROFILE: 'classroom' };
const run = (cmd, ...args) => execFileSync(cmd, args, { env, stdio: ['ignore', 'ignore', 'inherit'] });
const blender = (script) => run('blender', '-b', '--factory-startup', '--python-exit-code', '1', '-P', script);
const labs = [
  {
    page: 'DA40-180.html',
    assets: ['aircraft/assets/DA40-180.glb', 'aircraft/assets/channels.json'],
    build() {
      blender('aircraft/model/build.py');
      run('node', 'aircraft/tools/optimize.mjs');
      run('node', 'aircraft/tools/verify.mjs');
    },
  },
  {
    page: 'DA40-Flight-Controls.html',
    assets: ['controls/DA40-Flight-Controls.glb'],
    build() {
      blender('controls/model.py');
      run('node', 'controls/optimize.mjs');
      run('node', 'controls/test.mjs');
    },
  },
];
await mkdir('dist/classroom', { recursive: true });
for (const { page, assets, build } of labs) {
  const saved = await Promise.all(assets.map((path) => readFile(path)));
  try {
    build();
    const glb = (await readFile(assets[0])).toString('base64');
    const html = await readFile(`${pages}/${page}`, 'utf8');
    const payloads = html.match(/"Z2xURg[A-Za-z0-9+/=]*"/g);
    if (payloads?.length !== 1) throw new Error('Expected one embedded GLB in ' + page);
    await writeFile(
      `dist/classroom/${page}`,
      html.replace(payloads[0], () => `"${glb}"`),
    );
    console.log('Built dist/classroom/' + page);
  } finally {
    await Promise.all(assets.map((path, i) => writeFile(path, saved[i])));
  }
}
