import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
const require = createRequire(import.meta.url);
const { shell } = require('../src/webview.cjs');
const { createRenderer } = require('../src/markdown.cjs');
const { resolveSettings, presets } = require('../src/themes.cjs');
const md = createRenderer();
const sample = readFileSync('samples/elegant.md', 'utf8');
const assets = new Map([['/style.css', ['text/css', readFileSync('style.css')]], ['/preview.css', ['text/css', readFileSync('media/preview.css')]], ['/preview.js', ['text/javascript', readFileSync('out/preview.js')]], ['/sample.svg', ['image/svg+xml', readFileSync('samples/atelier.svg')]]]);
let browser;
before(async () => {
  mkdirSync('test-results', { recursive: true });
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });
});
after(async () => { await browser?.close(); });

function payload(source = sample, settings = resolveSettings(), extra = {}) {
  const env = { tasksEnabled: settings.tasksEnabled, resolveImage: () => 'https://elegant.test/sample.svg' };
  const html = md.render(source, env);
  return { type: 'render', html, version: 1, settings, taskIds: Object.keys(env.tasks || {}), outline: env.outline, name: 'elegant.md', uri: 'file:///elegant.md', imageBase: 'https://elegant.test/', metrics: '220 words · 1 min read', workspaceAvailable: true, folderAvailable: true, scope: 'global', customOpen: false, trusted: true, ...extra };
}
async function pageFor({ theme = 'elegant', mode = 'vscode-light', width = 1280, source = sample, settings, extra } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 960 } });
  const errors = []; page.on('pageerror', error => errors.push(error));
  await page.addInitScript(() => {
    window.__messages = [];
    window.acquireVsCodeApi = () => ({ getState: () => undefined, setState: state => { window.__saved = state; }, postMessage: message => window.__messages.push(message) });
  });
  const state = payload(source, settings || resolveSettings({ theme }), extra);
  const html = shell({ nonce: 'test-nonce', cspSource: 'https://elegant.test', stylesheet: 'https://elegant.test/style.css', chromeStyle: 'https://elegant.test/preview.css', script: 'https://elegant.test/preview.js', payload: state });
  await page.route('https://elegant.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    const [contentType, body] = path === '/index.html' ? ['text/html', html] : assets.get(path) || ['text/plain', ''];
    return route.fulfill({ status: 200, contentType, body });
  });
  await page.goto('https://elegant.test/index.html');
  await page.evaluate(mode => {
    document.body.classList.add(mode);
    document.body.style.setProperty('--vscode-editor-background', mode.endsWith('light') ? '#ffffff' : '#000000');
    document.body.style.setProperty('--vscode-editor-foreground', mode.endsWith('light') ? '#000000' : '#ffffff');
    document.body.style.setProperty('--vscode-textLink-foreground', '#0066aa');
    document.body.style.setProperty('--vscode-contrastBorder', '#777777');
  }, mode);
  await page.locator('#em-document h1').first().waitFor();
  await page.waitForFunction(() => document.body.style.getPropertyValue('--md-font-size'));
  assert.deepEqual(errors, [], 'Preview JavaScript failed.');
  return { page, state };
}

for (const theme of Object.keys(presets)) for (const mode of ['vscode-light', 'vscode-dark']) for (const width of [320, 1280]) {
  test(`${theme} / ${mode}: document and contained overflow at ${width}px`, async () => {
    const { page } = await pageFor({ theme, mode, width });
    const layout = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, width: innerWidth, main: document.querySelector('#em-document').getBoundingClientRect().width, tables: [...document.querySelectorAll('main table')].every(node => getComputedStyle(node).overflowX === 'auto'), code: [...document.querySelectorAll('main pre')].every(node => getComputedStyle(node).overflowX === 'auto'), markers: [...document.querySelectorAll('main .task-list-item')].every(node => getComputedStyle(node).listStyleType === 'none') }));
    assert.ok(layout.page <= layout.width, JSON.stringify(layout));
    assert.ok(layout.main <= presets[theme].layout.readingWidth);
    assert.ok(layout.tables && layout.code && layout.markers);
    assert.ok(await page.locator('main input[data-task-id]').count() >= 18);
    if (width === 1280) await page.screenshot({ path: resolve(`test-results/${theme}-${mode}.png`) });
    await page.close();
  });
}

test('checkbox changes send the source position and revision; refreshed markup restores keyboard focus', async () => {
  const source = '# Tasks\n\n- [ ] Pending\n  - [x] Child';
  const { page, state } = await pageFor({ source });
  const checkbox = page.locator('main input').first();
  await checkbox.focus(); await page.keyboard.press('Space');
  assert.deepEqual(await page.evaluate(() => window.__messages.at(-1)), { type: 'toggleTask', id: state.taskIds[0], checked: true, version: 1, scope: 'global' });
  const next = payload(source.replace('[ ]', '[x]'), state.settings, { version: 2 });
  await page.evaluate(next => window.postMessage(next, '*'), next);
  await page.waitForFunction(() => document.activeElement?.dataset.taskId === '2:3');
  assert.equal(await checkbox.isChecked(), true);
  await page.close();
});

test('custom controls preview locally and send persistent, scoped configuration', async () => {
  const { page } = await pageFor();
  await page.locator('#em-customize').click();
  await page.locator('#em-scope').selectOption('workspace');
  await page.locator('#typography-fontSize').fill('22');
  await page.waitForFunction(() => window.__messages.some(message => message.type === 'settings' && message.custom?.typography?.fontSize === 22));
  assert.equal(await page.locator('body').evaluate(node => getComputedStyle(node).fontSize), '22px');
  assert.equal(await page.evaluate(() => window.__messages.at(-1).scope), 'workspace');
  await page.locator('[data-palette="darkColors"]').click();
  await page.locator('[data-hex="accent"]').fill('#cc99ee');
  await page.waitForFunction(() => window.__messages.some(message => message.custom?.darkColors?.accent === '#cc99ee'));
  await page.close();
});

test('safe HTML survives while scripts, events, embeds, and control IDs are removed', async () => {
  const source = '# Safe\n\n<details><summary>More</summary><kbd>Enter</kbd></details>\n\n<script>window.bad = true</script><img src="https://elegant.test/sample.svg" onerror="window.bad=true"><iframe src="https://example.com"></iframe><div id="em-css" onclick="window.bad=true">Text</div><a href="javascript:alert(1)">Bad link</a>';
  const { page } = await pageFor({ source });
  assert.equal(await page.locator('main details').count(), 1);
  assert.equal(await page.locator('main kbd').count(), 1);
  assert.equal(await page.locator('main script, main iframe, main [onerror], main [onclick], main #em-css, main a[href^="javascript:"]').count(), 0);
  assert.equal(await page.evaluate(() => window.bad), undefined);
  await page.close();
});

test('high contrast follows native colors even with fixed appearance and custom CSS', async () => {
  const settings = resolveSettings({ theme: 'custom', appearance: 'light', custom: { colors: { text: '#123456' }, css: '.markdown-body { color: red; }' } });
  const { page } = await pageFor({ mode: 'vscode-high-contrast', settings });
  assert.equal(await page.locator('body').evaluate(node => getComputedStyle(node).color), 'rgb(255, 255, 255)');
  assert.equal(await page.locator('#em-custom-css').textContent(), '');
  assert.equal(await page.locator('main input').first().evaluate(node => getComputedStyle(node).appearance), 'auto');
  await page.close();
});

test('Restricted Mode also blocks immediate CSS previews from the customizer', async () => {
  const settings = resolveSettings({ theme: 'custom', trusted: false });
  const { page } = await pageFor({ settings, extra: { trusted: false } });
  await page.locator('#em-customize').click();
  await page.locator('details').filter({ has: page.locator('summary', { hasText: 'Custom CSS' }) }).locator('summary').click();
  await page.locator('#em-css').fill('.markdown-body { color: red; }');
  await page.locator('#em-apply-css').click();
  assert.equal(await page.locator('#em-custom-css').textContent(), '');
  await page.close();
});

test('copy and source controls send their explicit actions', async () => {
  const { page } = await pageFor();
  await page.locator('main .em-copy').first().click();
  assert.equal(await page.evaluate(() => window.__messages.at(-1).type), 'copy');
  await page.locator('#em-source').click();
  assert.equal(await page.evaluate(() => window.__messages.at(-1).type), 'source');
  await page.close();
});
