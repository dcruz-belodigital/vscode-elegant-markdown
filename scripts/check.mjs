import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
assert.equal(`${manifest.publisher}.${manifest.name}`, 'personal.elegant-markdown');
assert.equal(manifest.displayName, 'Elegant Markdown');
assert.equal(manifest.description, "A simple Markdown styler for VS Code's built-in preview, with elegant themes and easy customization.");
assert.ok(!manifest.extensionDependencies, 'The VSIX must work without downloading other extensions.');
assert.ok(!manifest.__metadata);
for (const path of [manifest.main, ...manifest.contributes['markdown.previewStyles'], ...manifest.contributes['markdown.previewScripts'], 'out/preview.js', 'out/THIRD-PARTY-NOTICES.txt', 'media/preview.css', 'README.md', 'LICENSE', 'CHANGELOG.md', 'samples/elegant.md', 'samples/atelier.svg']) assert.ok(existsSync(path), `Missing distribution asset: ${path}`);
for (const directory of ['src', 'scripts', 'tests/vscode']) for (const name of readdirSync(directory)) {
  if (!/\.(cjs|mjs|js)$/.test(name)) continue;
  const result = spawnSync(process.execPath, ['--check', resolve(directory, name)], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}
for (const path of ['style.css', 'media/preview.css']) {
  const css = readFileSync(path, 'utf8');
  assert.ok(!/@import\b|url\(\s*['"]?https?:/i.test(css), `${path} should not fetch fonts or assets.`);
  assert.ok(!/(--[\w-]+):\s*var\(\1\)/.test(css), `${path} has a circular design token.`);
}
if (manifest.icon) {
  const bytes = readFileSync(manifest.icon);
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.ok(bytes.readUInt32BE(16) >= 128 && bytes.readUInt32BE(20) >= 128, 'The extension icon must be at least 128×128.');
}
console.log(`Manifest, JavaScript, and assets verified: ${manifest.publisher}.${manifest.name}@${manifest.version}`);
