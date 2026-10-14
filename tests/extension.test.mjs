import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire, Module } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const MarkdownIt = require('markdown-it');
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

function setup(initial = {}) {
  const commands = new Map(), executed = [], writes = [], handlers = {}, picks = [];
  const global = { theme: 'clean', appearance: 'auto', custom: {}, ...initial }, workspace = {}, folder = {};
  const config = {
    get: key => folder[key] ?? workspace[key] ?? global[key],
    inspect: key => ({ globalValue: global[key], workspaceValue: workspace[key], workspaceFolderValue: folder[key] }),
    update: async (key, value, target) => { ({ 1: global, 2: workspace, 3: folder })[target][key] = value; writes.push({ key, value, target }); }
  };
  const event = name => callback => { handlers[name] = callback; return { dispose() {} }; };
  const vscode = {
    ConfigurationTarget: { Global: 1, Workspace: 2, WorkspaceFolder: 3 },
    workspace: { isTrusted: true, getConfiguration: () => config, onDidChangeConfiguration: event('config'), onDidGrantWorkspaceTrust: event('trust') },
    commands: { registerCommand: (name, callback) => { commands.set(name, callback); return { dispose() {} }; }, executeCommand: async (...args) => { executed.push(args); } },
    window: { activeTextEditor: { document: { uri: 'file:///workspace/note.md' } }, showQuickPick: async items => { picks.push(items); return items.find(item => item.value === vscode.pick); } }
  };
  const load = Module._load;
  Module._load = function(name, ...args) { return name === 'vscode' ? vscode : load.call(this, name, ...args); };
  delete require.cache[require.resolve('../src/extension.cjs')];
  let api;
  try { api = require('../src/extension.cjs').activate({ subscriptions: [] }); } finally { Module._load = load; }
  return { vscode, api, commands, executed, writes, handlers, picks, global, workspace, folder };
}

test('only the theme commands are contributed, registered, and shown', () => {
  const app = setup();
  const contributed = manifest.contributes.commands.map(command => command.command).sort();
  assert.deepEqual(contributed, ['elegantMarkdown.openSettings', 'elegantMarkdown.selectTheme']);
  assert.deepEqual([...app.commands.keys()].sort(), contributed);
  for (const key of ['menus', 'keybindings', 'customEditors']) assert.equal(manifest.contributes[key], undefined, `${key} should not be contributed`);
  assert.deepEqual(Object.keys(manifest.contributes.configuration.properties).sort(), ['elegantMarkdown.appearance', 'elegantMarkdown.custom', 'elegantMarkdown.theme']);
});

test('Select Theme offers every preset and writes to the scope that already sets the theme', async () => {
  const app = setup(); app.workspace.theme = 'paper'; app.vscode.pick = 'midnight';
  await app.commands.get('elegantMarkdown.selectTheme')();
  assert.deepEqual(app.picks[0].map(item => item.value), ['clean', 'elegant', 'paper', 'midnight', 'custom']);
  assert.deepEqual(app.writes, [{ key: 'theme', value: 'midnight', target: 2 }]);
});

test('settings and trust changes re-render open previews', () => {
  const app = setup();
  app.handlers.config({ affectsConfiguration: section => section === 'editor' });
  assert.equal(app.executed.length, 0);
  app.handlers.config({ affectsConfiguration: section => section === 'elegantMarkdown' });
  app.handlers.trust();
  assert.deepEqual(app.executed, [['markdown.api.reloadPlugins'], ['markdown.api.reloadPlugins']]);
});

test('the preview reads resource settings at render time and shows read-only tasks', () => {
  const app = setup(); const md = app.api.extendMarkdownIt(new MarkdownIt());
  app.folder.theme = 'midnight';
  const html = md.render('- [ ] Native task\n- [x] Done', { currentDocument: 'file:///workspace/note.md' });
  assert.match(html, /class="em-native-settings"/);
  assert.match(html, /&quot;theme&quot;:&quot;midnight&quot;/);
  assert.equal((html.match(/class="task-list-item-checkbox"[^>]* disabled>/g) || []).length, 2);
  assert.match(html, /<ul class="contains-task-list">/);
});

test('Restricted Mode never passes custom CSS to the preview', () => {
  const app = setup({ theme: 'custom', custom: { css: '.markdown-body { display: none; }' } });
  const md = app.api.extendMarkdownIt(new MarkdownIt());
  assert.match(md.render('Text', {}), /display: none/);
  app.vscode.workspace.isTrusted = false;
  assert.doesNotMatch(md.render('Text', {}), /display: none/);
});

test('packaged extension loads without runtime npm modules', () => {
  const load = Module._load;
  Module._load = function(name, ...args) {
    if (name === 'vscode') return {};
    if (name === 'markdown-it') throw new Error('Runtime dependency leaked');
    return load.call(this, name, ...args);
  };
  try { assert.equal(typeof require('../out/extension.cjs').activate, 'function'); } finally { Module._load = load; }
});
