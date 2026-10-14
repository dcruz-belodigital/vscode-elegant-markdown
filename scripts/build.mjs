import { build, context } from 'esbuild';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
await mkdir('out', { recursive: true });
const shared = { bundle: true, sourcemap: false, logLevel: 'info', legalComments: 'eof' };
const jobs = [
  { ...shared, entryPoints: ['src/extension.cjs'], outfile: 'out/extension.cjs', platform: 'node', target: 'node18', external: ['vscode'] },
  { ...shared, entryPoints: ['src/native-preview.js'], outfile: 'out/native-preview.js', platform: 'browser', target: 'chrome108' }
];
// The VSIX bundles no npm libraries; only the preset fonts need notices.
const notices = [];
for (const family of ['cormorant-garamond', 'literata', 'manrope']) notices.push(`${family} (bundled fonts)\n\n${await readFile(`media/fonts/${family}-OFL.txt`, 'utf8')}`);
await writeFile('out/THIRD-PARTY-NOTICES.txt', notices.join('\n\n'));
if (process.argv.includes('--watch')) {
  const watchers = await Promise.all(jobs.map(job => context(job)));
  await Promise.all(watchers.map(watcher => watcher.watch()));
} else await Promise.all(jobs.map(job => build(job)));
