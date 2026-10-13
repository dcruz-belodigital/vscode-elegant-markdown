import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
const require = createRequire(import.meta.url);
const { shell } = require('../src/webview.cjs');
const { createRenderer } = require('../src/markdown.cjs');
const { resolveSettings } = require('../src/themes.cjs');
const script = readFileSync('out/preview.js', 'utf8');

function setup(source = '# Preview\n\n- [ ] Pending\n\n```js\nlet answer = 42;\n```', config = {}, extra = {}) {
  const settings = resolveSettings(config), env = { tasksEnabled: settings.tasksEnabled };
  const payload = { type: 'render', html: createRenderer().render(source, env), settings, version: 7, outline: env.outline, taskIds: Object.keys(env.tasks || {}), uri: 'file:///note.md', imageBase: 'https://webview.test/', name: 'note.md', metrics: '10 words · 1 min read', workspaceAvailable: true, folderAvailable: true, scope: 'global', customOpen: false, trusted: true, ...extra };
  const html = shell({ nonce: 'test-nonce', cspSource: 'https://webview.test', stylesheet: 'style.css', chromeStyle: 'preview.css', script: 'preview.js', payload });
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://webview.test/' });
  const { window } = dom, messages = [];
  window.acquireVsCodeApi = () => ({ getState: () => undefined, setState: state => { window.saved = structuredClone(state); }, postMessage: message => messages.push(structuredClone(message)) });
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.scrollTo = () => {};
  window.document.body.classList.add('vscode-light');
  window.eval(script);
  const $ = selector => window.document.querySelector(selector);
  const input = (selector, value) => { const node = $(selector); node.value = value; node.dispatchEvent(new window.Event('input', { bubbles: true })); };
  const change = (selector, value) => { const node = $(selector); node.value = value; node.dispatchEvent(new window.Event('change', { bubbles: true })); };
  const tick = () => new Promise(resolve => window.setTimeout(resolve, 320));
  return { dom, window, $, input, change, tick, messages, payload };
}

test('the actual bundled preview script initializes the document, controls, and outline', () => {
  const app = setup();
  try {
    assert.equal(app.$('main h1').textContent, 'Preview');
    assert.equal(app.$('#em-outline-links a').textContent, 'Preview');
    assert.equal(app.$('#em-filename').textContent, 'note.md');
    assert.equal(app.$('#em-theme').value, 'elegant');
    assert.equal(app.$('body').style.getPropertyValue('--md-font-size'), '17px');
    assert.equal(app.$('main .em-copy').textContent, 'Copy');
  } finally { app.dom.window.close(); }
});

test('safe document HTML is preserved; scripts, embeds, handlers, and reserved IDs are stripped', () => {
  const source = '# Safe\n\n<details><summary>More</summary><kbd>Enter</kbd></details>\n\n<script>window.bad = true</script><iframe src="https://example.com"></iframe><div id="em-theme" onclick="window.bad=true">Text</div><a href="java&#x0a;script:alert(1)">Bad link</a><img src="https://webview.test/photo.png" onerror="window.bad=true"><input type="checkbox">';
  const app = setup(source);
  try {
    assert.ok(app.$('main details summary'));
    assert.ok(app.$('main kbd'));
    assert.equal(app.window.document.querySelectorAll('main script, main iframe, main [onclick], main [onerror], main [id^="em-"], main input').length, 0);
    assert.equal(app.$('main a').hasAttribute('href'), false);
    assert.equal(app.window.bad, undefined);
    assert.equal(app.$('main img').getAttribute('src'), 'https://webview.test/photo.png');
  } finally { app.dom.window.close(); }
});

test('checkbox messages use the rendered task ID and revision, then restore focus after refresh', () => {
  const app = setup();
  try {
    const checkbox = app.$('main input');
    checkbox.focus(); checkbox.checked = true;
    checkbox.dispatchEvent(new app.window.Event('change', { bubbles: true }));
    assert.deepEqual(app.messages[0], { type: 'toggleTask', id: '2:3', checked: true, version: 7, scope: 'global' });
    assert.equal(checkbox.disabled, true);
    const next = { ...app.payload, html: app.payload.html.replace('aria-label="Pending"', 'aria-label="Pending" checked'), version: 8 };
    app.window.dispatchEvent(new app.window.MessageEvent('message', { data: next }));
    assert.equal(app.$('main input').checked, true);
    assert.equal(app.window.document.activeElement.dataset.taskId, '2:3');
  } finally { app.dom.window.close(); }
});

test('typography edits preview immediately and save to the chosen scope', async () => {
  const app = setup();
  try {
    app.$('#em-customize').click();
    app.change('#em-scope', 'workspace');
    app.input('#typography-fontSize', '22');
    assert.equal(app.$('body').style.getPropertyValue('--md-font-size'), '22px');
    assert.equal(app.$('#em-theme').value, 'custom');
    await app.tick();
    assert.equal(app.messages.at(-1).scope, 'workspace');
    assert.equal(app.messages.at(-1).custom.typography.fontSize, 22);
    app.$('[data-palette="darkColors"]').click();
    app.input('[data-hex="accent"]', '#cc99ee');
    await app.tick();
    assert.equal(app.messages.at(-1).custom.darkColors.accent, '#cc99ee');
    assert.equal(app.messages.at(-1).custom.colors?.accent, undefined);
  } finally { app.dom.window.close(); }
});

test('custom CSS applies explicitly, and Restricted Mode blocks local preview of it', async () => {
  for (const trusted of [true, false]) {
    const app = setup(undefined, {}, { trusted });
    try {
      app.$('#em-customize').click();
      app.$('#em-css').value = '.markdown-body h1 { font-style: italic; }';
      assert.equal(app.$('#em-custom-css').textContent, '');
      app.$('#em-apply-css').click();
      assert.equal(app.$('#em-custom-css').textContent, trusted ? '.markdown-body h1 { font-style: italic; }' : '');
      await app.tick();
      assert.equal(app.messages.at(-1).custom.css, '.markdown-body h1 { font-style: italic; }');
    } finally { app.dom.window.close(); }
  }
});

test('changing themes flushes pending custom changes, and reset removes all custom overrides', async () => {
  const app = setup(undefined, { theme: 'custom', custom: { typography: { fontSize: 21 }, colors: { text: '#223344' } } });
  try {
    app.$('#em-customize').click();
    app.input('#typography-fontSize', '24');
    app.change('#em-theme', 'paper');
    assert.equal(app.messages[0].custom.typography.fontSize, 24);
    assert.equal(app.messages[1].theme, 'paper');
    app.$('#em-reset').click();
    await app.tick();
    assert.deepEqual(app.messages.at(-1).custom, {});
  } finally { app.dom.window.close(); }
});

test('copy, source, anchors, and document navigation generate the intended actions', () => {
  const app = setup();
  try {
    app.$('main .em-copy').click();
    assert.equal(app.messages.at(-1).text, 'let answer = 42;\n');
    app.$('#em-source').click();
    assert.equal(app.messages.at(-1).type, 'source');
    app.$('main h1').dispatchEvent(new app.window.MouseEvent('dblclick', { bubbles: true }));
    assert.equal(app.messages.at(-1).line, 0);
  } finally { app.dom.window.close(); }
});
