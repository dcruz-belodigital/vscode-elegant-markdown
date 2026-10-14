// Renders media/icon.png from media/icon.svg, the editable source.
// Usage: CHROME_PATH=/path/to/chrome node scripts/render-icon.mjs
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(resolve(root, 'media/icon.svg'), 'utf8');
const size = 256;

const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
await page.setContent(`<!doctype html><style>html, body { margin: 0; background: transparent; } svg { display: block; width: ${size}px; height: ${size}px; }</style>${svg}`);
await page.locator('svg').screenshot({ path: resolve(root, 'media/icon.png'), omitBackground: true });
await browser.close();
console.log('Rendered media/icon.png');
