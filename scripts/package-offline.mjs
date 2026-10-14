// Explicit offline packaging for a previously built extension. The normal
// Marketplace packaging workflow remains @vscode/vsce (npm run package).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
const checked = spawnSync(process.execPath, ['scripts/check.mjs'], { stdio: 'inherit' });
if (checked.status !== 0) process.exit(checked.status || 1);
const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const xml = `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
<Metadata><Identity Language="en-US" Id="${manifest.name}" Version="${manifest.version}" Publisher="${manifest.publisher}"/><DisplayName>${escape(manifest.displayName)}</DisplayName><Description xml:space="preserve">${escape(manifest.description)}</Description><Tags>${manifest.keywords.join(',')}</Tags><Categories>${manifest.categories.join(',')}</Categories><GalleryFlags>Public</GalleryFlags><Badges/><Properties>
<Property Id="Microsoft.VisualStudio.Code.Engine" Value="${escape(manifest.engines.vscode)}"/><Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value=""/><Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value=""/><Property Id="Microsoft.VisualStudio.Code.ExecutesCode" Value="true"/><Property Id="Microsoft.VisualStudio.Code.EnabledApiProposals" Value=""/><Property Id="Microsoft.VisualStudio.Code.SupportsVirtualWorkspaces" Value="true"/><Property Id="Microsoft.VisualStudio.Code.SupportsUntrustedWorkspaces" Value="true"/>
<Property Id="Microsoft.VisualStudio.Services.Branding.Color" Value="${manifest.galleryBanner.color}"/><Property Id="Microsoft.VisualStudio.Services.Branding.Theme" Value="dark"/></Properties><License>extension/LICENSE.txt</License>${manifest.icon ? `<Icon>extension/${escape(manifest.icon)}</Icon>` : ''}</Metadata>
<Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/><Assets>
<Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Content.Changelog" Path="extension/CHANGELOG.md" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE.txt" Addressable="true"/>${manifest.icon ? `<Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/${escape(manifest.icon)}" Addressable="true"/>` : ''}
</Assets></PackageManifest>`;
const contentTypes = '<?xml version="1.0" encoding="utf-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="json" ContentType="application/json"/><Default Extension="cjs" ContentType="text/javascript"/><Default Extension="js" ContentType="text/javascript"/><Default Extension="css" ContentType="text/css"/><Default Extension="md" ContentType="text/markdown"/><Default Extension="txt" ContentType="text/plain"/><Default Extension="png" ContentType="image/png"/><Default Extension="svg" ContentType="image/svg+xml"/><Default Extension="woff2" ContentType="font/woff2"/><Default Extension="vsixmanifest" ContentType="text/xml"/></Types>';
const files = new Map([['[Content_Types].xml', Buffer.from(contentTypes)], ['extension.vsixmanifest', Buffer.from(xml)]]);
for (const path of ['package.json', 'README.md', 'CHANGELOG.md', 'style.css', 'out/extension.cjs', 'out/native-preview.js', 'out/THIRD-PARTY-NOTICES.txt', 'samples/elegant.md', 'samples/elegant.svg', ...(manifest.icon ? [manifest.icon] : [])]) files.set(`extension/${path}`, readFileSync(path));
for (const name of readdirSync('media/fonts')) files.set(`extension/media/fonts/${name}`, readFileSync(`media/fonts/${name}`));
files.set('extension/LICENSE.txt', readFileSync('LICENSE'));
const table = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc32 = data => { let crc = 0xffffffff; for (const byte of data) crc = table[(crc ^ byte) & 255] ^ crc >>> 8; return (crc ^ 0xffffffff) >>> 0; };
const locals = [], central = [];
let offset = 0;
for (const [path, data] of files) {
  const name = Buffer.from(path), compressed = deflateRawSync(data), crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8); local.writeUInt16LE(33, 12);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(name.length, 26);
  locals.push(local, name, compressed);
  const record = Buffer.alloc(46);
  record.writeUInt32LE(0x02014b50); record.writeUInt16LE(20, 4); record.writeUInt16LE(20, 6); record.writeUInt16LE(8, 10); record.writeUInt16LE(33, 14);
  record.writeUInt32LE(crc, 16); record.writeUInt32LE(compressed.length, 20); record.writeUInt32LE(data.length, 24); record.writeUInt16LE(name.length, 28); record.writeUInt32LE(offset, 42);
  central.push(record, name); offset += local.length + name.length + compressed.length;
}
const directory = Buffer.concat(central), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50); end.writeUInt16LE(files.size, 8); end.writeUInt16LE(files.size, 10); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
mkdirSync('dist', { recursive: true });
const path = `dist/${manifest.name}-${manifest.version}.vsix`;
writeFileSync(path, Buffer.concat([...locals, directory, end]));
console.log(`Offline VSIX packaged from built assets: ${path}`);
const verified = spawnSync(process.execPath, ['scripts/verify-vsix.mjs', path], { stdio: 'inherit' });
process.exit(verified.status || 0);
