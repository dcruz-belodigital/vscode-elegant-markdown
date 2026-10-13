import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
mkdirSync(resolve(root, 'dist'), { recursive: true });
const output = resolve(root, 'dist', `${manifest.name}-${manifest.version}.vsix`);
let cli;
try {
  cli = require.resolve('@vscode/vsce/vsce');
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
  console.error('@vscode/vsce is missing. Run npm install with Node.js 22+ before packaging.');
  process.exit(1);
}
const result = spawnSync(process.execPath, [cli, 'package', '--no-dependencies',
  '--out', output], { cwd: root, stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
const verify = spawnSync(process.execPath, [resolve(root, 'scripts/verify-vsix.mjs'), output], {
  cwd: root, stdio: 'inherit'
});
if (verify.error) throw verify.error;
process.exit(verify.status ?? 1);
