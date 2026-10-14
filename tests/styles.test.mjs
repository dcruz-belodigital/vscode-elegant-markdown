import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { readFileSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
const require = createRequire(import.meta.url);
const MarkdownIt = require('markdown-it');
const { taskPlugin } = require('../src/markdown.cjs');
const { resolveSettings, presets } = require('../src/themes.cjs');

// Pages are shaped like VS Code's built-in Markdown preview: its baseline CSS
// first, then this extension's preview styles and script, as VS Code adds them.
const md = new MarkdownIt({ html: true, linkify: true }).use(taskPlugin);
const sample = readFileSync('samples/elegant.md', 'utf8');
const baseline = readFileSync(process.env.VSCODE_MARKDOWN_CSS || 'tests/fixtures/preview.css');
const assets = new Map([['/markdown.css', ['text/css', baseline]], ['/checkboxes.css', ['text/css', readFileSync('tests/fixtures/checkboxes.css')]], ['/style.css', ['text/css', readFileSync('style.css')]], ['/native-preview.js', ['text/javascript', readFileSync('out/native-preview.js')]], ['/elegant.svg', ['image/svg+xml', readFileSync('samples/elegant.svg')]]]);
for (const name of readdirSync('media/fonts')) assets.set(`/media/fonts/${name}`, [name.endsWith('.css') ? 'text/css' : 'font/woff2', readFileSync(`media/fonts/${name}`)]);
const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
let browser;
before(async () => {
  mkdirSync('test-results', { recursive: true });
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });
});
after(async () => { await browser?.close(); });

export function previewHtml({ source = sample, settings = resolveSettings(), mode = 'vscode-light', extraStyles = [] } = {}) {
  const marker = `<span hidden class="em-native-settings" data-settings="${escape(JSON.stringify(settings))}"></span>`;
  const styles = ['markdown.css', ...extraStyles, 'media/fonts/fonts.css', 'style.css'].map(href => `<link rel="stylesheet" href="https://preview.test/${href}">`).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8">${styles}</head><body class="vscode-body ${mode}"><div class="markdown-body" dir="auto">${marker}${md.render(source)}</div><script src="https://preview.test/native-preview.js"></script></body></html>`;
}

async function pageFor({ width = 1280, mode = 'vscode-light', ...options } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 960 } });
  const errors = []; page.on('pageerror', error => errors.push(error));
  const html = previewHtml({ mode, ...options });
  await page.route('https://preview.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    const [contentType, body] = path === '/index.html' ? ['text/html', html] : assets.get(path) || ['text/plain', ''];
    return route.fulfill({ status: 200, contentType, body });
  });
  await page.goto('https://preview.test/index.html');
  await page.evaluate(mode => {
    document.body.style.setProperty('--vscode-editor-background', mode.endsWith('light') ? '#ffffff' : '#000000');
    document.body.style.setProperty('--vscode-editor-foreground', mode.endsWith('light') ? '#000000' : '#ffffff');
    document.body.style.setProperty('--vscode-textLink-foreground', '#0066aa');
    document.body.style.setProperty('--vscode-contrastBorder', '#777777');
  }, mode);
  await page.waitForFunction(() => document.body.style.getPropertyValue('--md-font-size'));
  await page.evaluate(() => document.fonts.ready);
  assert.deepEqual(errors, [], 'Preview JavaScript failed.');
  return page;
}

test('presets load bundled fonts, retain their heading style, and keep list numbers regular', async () => {
  for (const [theme, preset] of Object.entries(presets)) {
    const page = await pageFor({ settings: resolveSettings({ theme }), source: '# A quiet page\n\nAtenção, coração, Āngela, **some emphasis**.\n\n1. First thought\n2. Another thought' });
    // Fonts start loading once laid out, which can be after fonts.ready first settles.
    if (theme !== 'clean') await page.waitForFunction(() => [...document.fonts].filter(font => font.status === 'loaded').length >= 2, null, { timeout: 5000 });
    const result = await page.evaluate(() => {
      const heading = getComputedStyle(document.querySelector('h1'));
      const marker = getComputedStyle(document.querySelector('li'), '::marker');
      return { theme: document.body.dataset.emTheme, style: heading.fontStyle, weight: heading.fontWeight, marker: marker.fontWeight, failedFonts: [...document.fonts].filter(font => font.status === 'error').length, loadedFonts: [...document.fonts].filter(font => font.status === 'loaded').length, family: getComputedStyle(document.querySelector('p')).fontFamily };
    });
    assert.equal(result.theme, theme);
    assert.equal(result.style, preset.typography.headingStyle);
    assert.equal(result.weight, String(preset.typography.headingWeight));
    assert.equal(result.marker, '400');
    assert.equal(result.failedFonts, 0);
    // Clean uses the system font, like VS Code's own preview.
    if (theme !== 'clean') assert.ok(result.loadedFonts >= 2, `${theme}: Latin and extended Latin fonts did not load`);
    assert.ok(result.family.includes(preset.typography.bodyFont.split(',')[0].replaceAll('"', '')));
    await page.close();
  }
});

for (const theme of Object.keys(presets)) for (const mode of ['vscode-light', 'vscode-dark']) for (const width of [320, 1280]) {
  test(`${theme} / ${mode}: document and contained overflow at ${width}px`, async () => {
    const page = await pageFor({ settings: resolveSettings({ theme }), mode, width });
    const layout = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, width: innerWidth, main: document.querySelector('.markdown-body').getBoundingClientRect().width, tables: [...document.querySelectorAll('table')].every(node => getComputedStyle(node).overflowX === 'auto'), code: [...document.querySelectorAll('pre')].every(node => getComputedStyle(node).overflowX === 'auto'), markers: [...document.querySelectorAll('.task-list-item')].every(node => getComputedStyle(node).listStyleType === 'none') }));
    assert.ok(layout.page <= layout.width, JSON.stringify(layout));
    assert.ok(layout.main <= presets[theme].layout.readingWidth);
    assert.ok(layout.tables && layout.code && layout.markers);
    assert.ok(await page.locator('input.task-list-item-checkbox[disabled]').count() >= 18);
    if (width === 1280) await page.screenshot({ path: resolve(`test-results/${theme}-${mode}.png`), fullPage: true });
    await page.close();
  });
}

test('theme and appearance settings change the page without reloading styles', async () => {
  const page = await pageFor({ settings: resolveSettings({ theme: 'paper', appearance: 'dark' }) });
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(35, 35, 32)');
  assert.equal(await page.evaluate(() => document.body.style.colorScheme), 'dark');
  await page.close();
});

test('custom CSS applies in trusted workspaces only', async () => {
  const custom = { css: '.vscode-body .markdown-body h1 { color: rgb(1, 2, 3); }' };
  for (const trusted of [true, false]) {
    const page = await pageFor({ settings: resolveSettings({ theme: 'custom', custom, trusted }), source: '# Title' });
    assert.equal(await page.locator('h1').evaluate(node => getComputedStyle(node).color === 'rgb(1, 2, 3)'), trusted);
    await page.close();
  }
});

test('high contrast follows native colors even with fixed appearance and custom CSS', async () => {
  const settings = resolveSettings({ theme: 'custom', appearance: 'light', custom: { colors: { text: '#123456' }, css: '.markdown-body { color: red; }' } });
  const page = await pageFor({ mode: 'vscode-high-contrast', settings });
  assert.equal(await page.locator('body').evaluate(node => getComputedStyle(node).color), 'rgb(255, 255, 255)');
  assert.equal(await page.locator('#em-native-custom-css').textContent(), '');
  assert.equal(await page.locator('input.task-list-item-checkbox').first().evaluate(node => getComputedStyle(node).appearance), 'auto');
  await page.close();
});

test('task alignment survives another checkbox extension loaded first', async () => {
  const page = await pageFor({ extraStyles: ['checkboxes.css'], source: '- [ ] One\n- [x] Two that wraps onto a second line when the page is narrow enough to wrap it\n- Plain item' , width: 420 });
  const result = await page.evaluate(() => {
    const [first, second] = document.querySelectorAll('.task-list-item');
    const text = node => { const range = document.createRange(); range.selectNodeContents(node.lastChild); return range.getClientRects(); };
    const lines = text(second);
    return { boxLeft: first.querySelector('input').getBoundingClientRect().left, itemLeft: first.getBoundingClientRect().left, wrapped: lines.length > 1 ? Math.abs(lines[0].left - lines[lines.length - 1].left) : 0 };
  });
  assert.ok(result.boxLeft < result.itemLeft, 'checkbox should sit in the gutter');
  assert.ok(result.wrapped <= 4, `wrapped lines should align with the first line (${result.wrapped}px)`);
  await page.close();
});
