import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Read the ZIP central directory with Node alone, so this artifact check does
// not depend on packaging tooling. VSIX files use ordinary, non-ZIP64 ZIPs.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const project = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const path = process.argv[2] ?? resolve(root, 'dist', `${project.name}-${project.version}.vsix`);
const zip = readFileSync(path);
let end = zip.length - 22;
while (end >= Math.max(0, zip.length - 65557) && zip.readUInt32LE(end) !== 0x06054b50) end--;
assert.ok(end >= 0, 'Missing ZIP end record.');
let offset = zip.readUInt32LE(end + 16);
const entries = new Map();
for (let n = 0; n < zip.readUInt16LE(end + 10); n++) {
  assert.equal(zip.readUInt32LE(offset), 0x02014b50);
  const method = zip.readUInt16LE(offset + 10);
  const compressedSize = zip.readUInt32LE(offset + 20);
  const nameSize = zip.readUInt16LE(offset + 28);
  const extraSize = zip.readUInt16LE(offset + 30);
  const commentSize = zip.readUInt16LE(offset + 32);
  const local = zip.readUInt32LE(offset + 42);
  assert.equal(zip.readUInt32LE(local), 0x04034b50);
  const name = zip.subarray(offset + 46, offset + 46 + nameSize).toString();
  const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
  const data = zip.subarray(start, start + compressedSize);
  assert.ok(method === 0 || method === 8, `Unsupported ZIP method ${method}`);
  entries.set(name.toLowerCase(), method === 8 ? inflateRawSync(data) : data);
  offset += 46 + nameSize + extraSize + commentSize;
}
for (const name of ['[content_types].xml', 'extension.vsixmanifest', 'extension/package.json',
  'extension/style.css', 'extension/readme.md', 'extension/changelog.md',
  'extension/license.txt', 'extension/samples/elegant.md', 'extension/samples/elegant.svg',
  'extension/out/extension.cjs', 'extension/out/native-preview.js',
  'extension/out/third-party-notices.txt']) {
  assert.ok(entries.has(name), `Missing VSIX asset: ${name}`);
}
const packaged = JSON.parse(entries.get('extension/package.json'));
assert.equal(packaged.name, project.name);
assert.equal(packaged.publisher, project.publisher);
assert.equal(packaged.version, project.version);
assert.equal(`${packaged.publisher}.${packaged.name}`, 'dcruz-belodigital.elegant-markdown');
assert.equal(packaged.displayName, 'Elegant Markdown');
assert.equal(packaged.extensionDependencies, undefined);
assert.equal(packaged.main, './out/extension.cjs');
assert.deepEqual(packaged.contributes['markdown.previewStyles'], project.contributes['markdown.previewStyles']);
assert.ok(packaged.contributes['markdown.previewStyles'].includes('./media/fonts/fonts.css'), 'Native preview font styles are missing.');
for (const name of readdirSync(resolve(root, 'media/fonts'))) {
  assert.deepEqual(entries.get(`extension/media/fonts/${name.toLowerCase()}`), readFileSync(resolve(root, 'media/fonts', name)), `Packaged font asset differs: ${name}`);
}
for (const name of ['style.css', 'out/extension.cjs', 'out/native-preview.js',
  'out/THIRD-PARTY-NOTICES.txt', 'README.md', 'CHANGELOG.md', ...(project.icon ? [project.icon] : [])]) {
  const packagedAsset = entries.get(`extension/${name.toLowerCase()}`);
  const sourceAsset = readFileSync(resolve(root, name));
  if (name === 'README.md' || name === 'CHANGELOG.md') {
    // vsce expands relative Markdown links (blob/) and images (raw/) for the
    // extension details page. Accept that precise transformation while
    // checking all document text.
    const source = sourceAsset.toString();
    let packagedText = packagedAsset.toString();
    const repository = project.repository?.url?.replace(/\.git$/, '');
    if (repository) for (const match of source.matchAll(/\]\(([^\s)]+)\)/g)) {
      if (/^(?:[a-z][a-z\d+.-]*:|#|\/)/i.test(match[1])) continue;
      for (const kind of ['blob', 'raw']) for (const branch of ['main', 'HEAD']) {
        const expanded = new URL(match[1], `${repository}/${kind}/${branch}/`).toString();
        packagedText = packagedText.replaceAll(`](${expanded})`, match[0]);
      }
    }
    assert.equal(packagedText, source, `Packaged document differs: ${name}`);
  } else assert.deepEqual(packagedAsset, sourceAsset, `Packaged asset differs: ${name}`);
}
assert.match(entries.get('extension.vsixmanifest').toString(), /Id="elegant-markdown"/);
assert.match(entries.get('extension.vsixmanifest').toString(), /Publisher="dcruz-belodigital"/);
assert.match(entries.get('extension.vsixmanifest').toString(), /ExecutesCode" Value="true"/);
if (!project.icon) {
  assert.equal(packaged.icon, undefined);
  assert.ok(!entries.has('extension/media/icon.png'), 'An unused logo was included in the VSIX.');
  assert.doesNotMatch(entries.get('extension.vsixmanifest').toString(), /<Icon>|Microsoft\.VisualStudio\.Services\.Icons\.Default/);
}
for (const name of entries.keys()) {
  assert.ok(!/^extension\/(node_modules|src|tests|scripts|dist|\.vscode|\.github|docs)\//.test(name),
    `Development content leaked into VSIX: ${name}`);
}
console.log(`VSIX verified (${entries.size} files, ${zip.length} bytes): ${path}`);
