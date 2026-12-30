// Run from labs after npm ci. Preserve the existing portal and the other labs.
import { execFileSync } from 'node:child_process';
import { copyFile } from 'node:fs/promises';
const run = (file) => execFileSync(process.execPath, [file], { stdio: 'inherit' });
run('integrated/test.mjs');
for (const dir of ['', 'aircraft/', 'fuel/', 'induction/', 'oil/', 'propeller/', 'propstudy/', 'electrical/', 'landing/']) {
  run(dir + 'tools/' + (['', 'aircraft/'].includes(dir) ? 'verify' : 'check') + '.mjs');
  if (dir !== 'propeller/' && dir !== 'propstudy/') run(dir + 'tools/build.mjs');
}
run('constant-speed/test.mjs');
run('constant-speed/build.mjs');
run('compartment/test.mjs');
run('compartment/build.mjs');
run('explorer/test.mjs');
run('explorer/build.mjs');
run('integrated/build.mjs');
for (const name of ['engine', 'DA40-Engine-Compartment', 'DA40-180', 'DA40-Fuel', 'DA40-Induction', 'DA40-Oil', 'DA40-Propeller', 'DA40-Propeller-Study', 'DA40-Electrical', 'DA40-Landing-Gear'])
  await copyFile('dist/' + name + '.html', '../public/systems/' + name + '.html');
await copyFile('dist/DA40-Integrated.html', '../public/integrated.html');
await copyFile('dist/DA40-Explorer.html', '../public/explorer.html');
