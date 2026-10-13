import { build, context } from 'esbuild';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
await mkdir('out', { recursive: true });
const shared = { bundle: true, sourcemap: false, logLevel: 'info', legalComments: 'eof' };
const jobs = [
  { ...shared, entryPoints: ['src/extension.cjs'], outfile: 'out/extension.cjs', platform: 'node', target: 'node18', external: ['vscode'] },
  { ...shared, entryPoints: ['src/preview.js'], outfile: 'out/preview.js', platform: 'browser', target: 'chrome108' },
  { ...shared, entryPoints: ['src/native-preview.js'], outfile: 'out/native-preview.js', platform: 'browser', target: 'chrome108' }
];
// Bundled libraries keep the VSIX self-contained, including their licenses.
const libraries = ['markdown-it', 'argparse', 'entities', 'linkify-it', 'mdurl', 'punycode.js', 'uc.micro'];
const notices = await Promise.all(libraries.map(async name => {
  let root = dirname(require.resolve(name));
  while (JSON.parse(await readFile(join(root, 'package.json'), 'utf8').catch(() => '{}')).name !== name) {
    const parent = dirname(root);
    if (parent === root) throw new Error(`Cannot find package root for ${name}`);
    root = parent;
  }
  let license;
  for (const file of ['LICENSE', 'LICENSE.txt', 'LICENSE-MIT.txt']) {
    try { license = await readFile(`${root}/${file}`, 'utf8'); break; } catch {}
  }
  if (!license) throw new Error(`Missing license for ${name}`);
  return `${name}\n${'='.repeat(name.length)}\n${license}`;
}));
await writeFile('out/THIRD-PARTY-NOTICES.txt', notices.join('\n\n'));
if (process.argv.includes('--watch')) {
  const watchers = await Promise.all(jobs.map(job => context(job)));
  await Promise.all(watchers.map(watcher => watcher.watch()));
} else await Promise.all(jobs.map(job => build(job)));
