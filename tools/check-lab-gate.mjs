// Check that a production build contains the Sapling lab only when VITE_SAPLING_LAB=1.
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(root, process.argv[2] ?? 'dist');
const enabled = process.env.VITE_SAPLING_LAB === '1';
const assets = await readdir(join(dist, 'assets'));
const labFiles = assets.filter((name) =>
  /^(?:SaplingLab|proof\.worker|pool\.worker|order\.worker)-|\.wasm$/.test(name),
);
const scripts = assets.filter((name) => name.endsWith('.js'));
const labText = [];
for (const name of scripts)
  if ((await readFile(join(dist, 'assets', name), 'utf8')).includes('Open Sapling lab'))
    labText.push(name);
const present = labFiles.length > 0 || labText.length > 0;
if (present !== enabled) {
  console.error(
    enabled
      ? 'VITE_SAPLING_LAB=1 but the build has no Sapling lab.'
      : `The build includes the Sapling lab without VITE_SAPLING_LAB=1: ${[...labFiles, ...labText].join(', ')}`,
  );
  process.exit(1);
}
console.log(
  enabled
    ? `Sapling lab included: ${labFiles.join(', ')}`
    : 'Sapling lab excluded: no lab chunks, workers or WASM.',
);
