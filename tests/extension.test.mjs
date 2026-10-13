import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire, Module } from 'node:module';
const require = createRequire(import.meta.url);
const MarkdownIt = require('markdown-it');

function setup(source = '- [ ] Pending\r\n- [X] Done', initial = {}) {
  const commands = new Map(), panels = [], changes = [], writes = [], notifications = [];
  const handlers = {};
  class Uri {
    constructor(value) { this.value = value; const url = new URL(value); this.scheme = url.protocol.slice(0, -1); this.path = decodeURIComponent(url.pathname); }
    static parse(value) { return new Uri(value); }
    static joinPath(uri, ...parts) { const path = uri.path.replace(/\/$/, '') + '/' + parts.join('/'); return new Uri(new URL(path, uri.value).href); }
    with({ path = this.path }) { return new Uri(`${this.scheme}://${path}`); }
    toString() { return this.value; }
  }
  class Range { constructor(line, column, endLine, endColumn) { this.start = { line, character: column }; this.end = { line: endLine, character: endColumn }; } }
  class WorkspaceEdit { edits = []; replace(uri, range, text) { this.edits.push({ uri, range, text }); } }
  const uri = Uri.parse('file:///workspace/test.md');
  const document = { uri, languageId: 'markdown', version: 1, isUntitled: false, getText: () => source, lineAt: line => ({ text: source.split(/\r?\n/)[line] }), get lineCount() { return source.split(/\r?\n/).length; }, save: async () => { document.saves++; return true; }, saves: 0 };
  const global = { theme: 'elegant', appearance: 'auto', custom: {}, ...initial }, workspace = {}, folder = {};
  const config = { get: key => folder[key] ?? workspace[key] ?? global[key], inspect: key => ({ globalValue: global[key], workspaceValue: workspace[key], workspaceFolderValue: folder[key] }), update: async (key, value, target) => { ({ 1: global, 2: workspace, 3: folder })[target][key] = value; writes.push({ key, value, target }); handlers.config?.({ affectsConfiguration: () => true }); } };
  const event = name => callback => { handlers[name] = callback; return { dispose() {} }; };
  const vscode = {
    Uri, Range, WorkspaceEdit, ConfigurationTarget: { Global: 1, Workspace: 2, WorkspaceFolder: 3 }, ViewColumn: { Active: -1, Beside: -2, One: 1 },
    workspace: { isTrusted: true, workspaceFolders: [{ uri: Uri.parse('file:///workspace') }], getWorkspaceFolder: () => ({}), getConfiguration: () => config, openTextDocument: async requested => { assert.equal(requested.toString(), uri.toString()); return document; }, fs: { isWritableFileSystem: () => true },
      applyEdit: async edit => {
        changes.push(edit);
        if (vscode.rejectEdit) return false;
        const change = edit.edits[0];
        const lines = source.split(/\r?\n/), ending = source.includes('\r\n') ? '\r\n' : '\n';
        const line = lines[change.range.start.line];
        lines[change.range.start.line] = line.slice(0, change.range.start.character) + change.text + line.slice(change.range.end.character);
        source = lines.join(ending); document.version++;
        handlers.change?.({ document }); return true;
      }, onDidChangeTextDocument: event('change'), onDidChangeConfiguration: event('config'), onDidGrantWorkspaceTrust: event('trust')
    },
    commands: { registerCommand: (name, callback) => { commands.set(name, callback); return { dispose() {} }; }, executeCommand: async () => {} },
    window: { activeTextEditor: { document, viewColumn: 1 }, showErrorMessage: async text => notifications.push(text), showWarningMessage: async text => notifications.push(text), showInformationMessage: async text => notifications.push(text), onDidChangeActiveTextEditor: event('editor'), registerWebviewPanelSerializer: () => ({ dispose() {} }),
      createWebviewPanel: () => {
        const panel = { active: true, webview: { cspSource: 'https://webview.example', asWebviewUri: resource => ({ toString: () => `https://webview.example${resource.path}` }), postMessage: async message => { panel.messages.push(message); return true; }, onDidReceiveMessage: callback => { panel.receive = callback; return { dispose() {} }; } }, messages: [], onDidDispose() {}, reveal() {}, dispose() {} };
        panels.push(panel); return panel;
      }
    }, env: { clipboard: { writeText: async () => {} } }
  };
  const load = Module._load;
  Module._load = function(name, ...args) { return name === 'vscode' ? vscode : load.call(this, name, ...args); };
  delete require.cache[require.resolve('../src/extension.cjs')];
  let api;
  try { api = require('../src/extension.cjs').activate({ subscriptions: [], extensionUri: Uri.parse('file:///extension') }); } finally { Module._load = load; }
  const tick = () => new Promise(resolve => setImmediate(resolve));
  const send = async message => { panels[0].receive(message); for (let i = 0; i < 8; i++) await tick(); };
  const open = async () => { await commands.get('elegantMarkdown.openPreview')(); return panels[0]; };
  const initialState = panel => JSON.parse(panel.webview.html.match(/<script id="em-bootstrap"[^>]*>(.*?)<\/script>/s)[1]);
  return { vscode, api, document, commands, panels, changes, writes, global, workspace, folder, notifications, send, open, initialState };
}

test('preview check and uncheck edit one source character, retain CRLF, and remain unsaved by default', async () => {
  const app = setup(); const panel = await app.open(); const state = app.initialState(panel);
  await app.send({ type: 'toggleTask', id: state.taskIds[0], checked: true, version: state.version });
  assert.equal(app.document.getText(), '- [x] Pending\r\n- [X] Done');
  assert.equal(app.changes[0].edits[0].range.end.character - app.changes[0].edits[0].range.start.character, 1);
  assert.equal(app.document.saves, 0);
  await app.send({ type: 'toggleTask', id: state.taskIds[1], checked: false, version: app.document.version });
  assert.equal(app.document.getText(), '- [x] Pending\r\n- [ ] Done');
});

test('a stale or forged task request refreshes without changing any file', async () => {
  const app = setup(); const state = app.initialState(await app.open());
  for (const message of [{ id: state.taskIds[0], version: 0, checked: true }, { id: '999:0', version: 1, checked: true }, { id: state.taskIds[0], version: 1, checked: 'true' }]) await app.send({ type: 'toggleTask', ...message });
  assert.equal(app.changes.length, 0);
  assert.equal(app.document.getText(), '- [ ] Pending\r\n- [X] Done');
});

test('failed edits render the original checkbox, and auto-save is explicit', async () => {
  const failed = setup(); failed.vscode.rejectEdit = true; const state = failed.initialState(await failed.open());
  await failed.send({ type: 'toggleTask', id: state.taskIds[0], checked: true, version: 1 });
  assert.equal(failed.document.getText().startsWith('- [ ]'), true);
  assert.equal(failed.notifications.length, 1);
  const saving = setup('- [ ] Save', { 'tasks.autoSave': true }); const next = saving.initialState(await saving.open());
  await saving.send({ type: 'toggleTask', id: next.taskIds[0], checked: true, version: 1 });
  assert.equal(saving.document.saves, 1);
});

test('disabled tasks reject changes and untitled documents never auto-save', async () => {
  const disabled = setup('- [ ] Pending', { 'tasks.enabled': false }); const state = disabled.initialState(await disabled.open());
  await disabled.send({ type: 'toggleTask', id: state.taskIds[0], checked: true, version: 1 });
  assert.equal(disabled.changes.length, 0);
  assert.match(state.html, / disabled>/);
  const untitled = setup('- [ ] Pending', { 'tasks.autoSave': true }); untitled.document.isUntitled = true;
  const next = untitled.initialState(await untitled.open());
  await untitled.send({ type: 'toggleTask', id: next.taskIds[0], checked: true, version: 1 });
  assert.equal(untitled.document.saves, 0);
});

test('customization writes validated persistent settings at the chosen scope', async () => {
  const app = setup(); await app.open();
  await app.send({ type: 'settings', scope: 'folder', custom: { baseTheme: 'paper', typography: { fontSize: 21, bodyFont: 'serif;}' }, colors: { accent: '#ff5544' } } });
  assert.equal(app.folder.theme, 'custom');
  assert.deepEqual(app.folder.custom, { baseTheme: 'paper', typography: { fontSize: 21 }, colors: { accent: '#ff5544' } });
  assert.ok(app.writes.every(write => write.target === 3));
  assert.equal(app.global.theme, 'elegant');
});

test('broader-scope settings report overrides instead of modifying workspace preferences', async () => {
  const app = setup(); app.workspace.theme = 'paper'; const panel = await app.open();
  await app.send({ type: 'settings', scope: 'global', theme: 'midnight' });
  assert.equal(app.global.theme, 'midnight');
  assert.equal(app.workspace.theme, 'paper');
  assert.equal(panel.messages.find(message => message.type === 'saved').overridden, true);
});

test('native preview reads resource settings at render time and leaves checkboxes read-only', () => {
  const app = setup(); const md = app.api.extendMarkdownIt(new MarkdownIt());
  app.folder.theme = 'midnight';
  const html = md.render('- [ ] Native task', { currentDocument: app.document.uri });
  assert.match(html, /&quot;theme&quot;:&quot;midnight&quot;/);
  assert.match(html, / disabled>/);
});

test('Restricted Mode never exposes custom CSS in preview payloads', async () => {
  const app = setup('- [ ] Task', { theme: 'custom', custom: { css: '.markdown-body { display: none; }' } });
  app.vscode.workspace.isTrusted = false;
  const state = app.initialState(await app.open());
  assert.equal(state.settings.css, ''); assert.equal(state.trusted, false);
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
