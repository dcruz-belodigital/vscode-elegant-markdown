'use strict';
const vscode = require('vscode');
const { randomBytes } = require('node:crypto');
const { createRenderer, taskPlugin, taskEdit } = require('./markdown.cjs');
const { resolveSettings, sanitizeCustom, presets } = require('./themes.cjs');
const { shell } = require('./webview.cjs');

function activate(context) {
  const renderer = createRenderer();
  const previews = new Set();
  let lastDocument;
  const readSettings = uri => {
    const config = vscode.workspace.getConfiguration('elegantMarkdown', uri);
    return resolveSettings({ theme: config.get('theme'), appearance: config.get('appearance'), custom: config.get('custom'), tasksEnabled: config.get('tasks.enabled'), autoSave: config.get('tasks.autoSave'), trusted: vscode.workspace.isTrusted });
  };
  const register = (name, callback) => context.subscriptions.push(vscode.commands.registerCommand(`elegantMarkdown.${name}`, callback));
  const activePreview = () => [...previews].find(preview => !preview.disposed && preview.panel.active);
  const currentUri = resource => resource instanceof vscode.Uri ? resource : activePreview()?.document.uri || (vscode.window.activeTextEditor?.document.languageId === 'markdown' ? vscode.window.activeTextEditor.document.uri : lastDocument);
  const targetFor = (scope, uri) => scope === 'folder' && vscode.workspace.getWorkspaceFolder(uri) ? vscode.ConfigurationTarget.WorkspaceFolder : scope === 'workspace' && vscode.workspace.workspaceFolders?.length ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global;

  function resolveLocal(source, uri) {
    if (/^[a-z][a-z\d+.-]*:/i.test(source)) return vscode.Uri.parse(source);
    const path = decodeURIComponent(source).replace(/\\/g, '/');
    return path.startsWith('/') ? uri.with({ path, query: '', fragment: '' }) : vscode.Uri.joinPath(uri, '..', path);
  }

  async function showSource(preview, line) {
    if (preview.document.isClosed) preview.document = await vscode.workspace.openTextDocument(preview.document.uri);
    const uri = preview.document.uri.toString();
    const visibleSource = vscode.window.visibleTextEditors.find(editor => editor.document.uri.toString() === uri);
    const sourceGroup = vscode.window.tabGroups.all.find(group => group.tabs.some(tab => tab.input instanceof vscode.TabInputText && tab.input.uri.toString() === uri));
    const viewColumn = visibleSource?.viewColumn ?? sourceGroup?.viewColumn ?? preview.sourceColumn ?? preview.panel.viewColumn ?? vscode.ViewColumn.One;
    preview.sourceColumn = viewColumn;
    const editor = await vscode.window.showTextDocument(preview.document, { viewColumn, preserveFocus: false });
    if (Number.isInteger(line) && line >= 0 && line < preview.document.lineCount) {
      const position = new vscode.Position(line, 0);
      editor.selection = new vscode.Selection(position, position);
      editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
    }
  }

  function payload(preview) {
    const document = preview.document;
    const settings = readSettings(document.uri);
    if (vscode.workspace.fs.isWritableFileSystem(document.uri.scheme) === false) settings.tasksEnabled = false;
    const env = { tasks: {}, tasksEnabled: settings.tasksEnabled, resolveImage: source => {
      try {
        if (/^(https:|data:image\/)/i.test(source)) return source;
        if (/^[a-z][a-z\d+.-]*:/i.test(source) && !source.startsWith('file:')) return '';
        return preview.panel.webview.asWebviewUri(resolveLocal(source, document.uri)).toString();
      } catch { return ''; }
    } };
    const source = document.getText();
    const html = renderer.render(source, env);
    preview.tasks = env.tasks;
    preview.version = document.version;
    const words = source.trim() ? source.trim().split(/\s+/u).length : 0;
    return { type: 'render', html, version: document.version, settings, outline: env.outline, taskIds: Object.keys(env.tasks), uri: document.uri.toString(), imageBase: preview.panel.webview.asWebviewUri(vscode.Uri.joinPath(document.uri, '..')).toString() + '/', name: document.uri.path.split('/').pop(), metrics: `${words.toLocaleString()} words · ${Math.max(1, Math.ceil(words / 220))} min read`, workspaceAvailable: Boolean(vscode.workspace.workspaceFolders?.length), folderAvailable: Boolean(vscode.workspace.getWorkspaceFolder(document.uri)), scope: preview.scope, customOpen: preview.customOpen, trusted: vscode.workspace.isTrusted };
  }

  function render(preview, initial = false) {
    if (preview.disposed) return;
    try {
      const state = payload(preview);
      if (initial) {
        const asset = path => preview.panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, path)).toString();
        preview.panel.webview.html = shell({ nonce: randomBytes(18).toString('hex'), cspSource: preview.panel.webview.cspSource, stylesheet: asset('style.css'), chromeStyle: asset('media/preview.css'), script: asset('out/preview.js'), payload: state });
      } else void preview.panel.webview.postMessage(state);
    } catch (error) {
      void vscode.window.showErrorMessage(`Elegant Markdown: ${error.message}`);
    }
  }

  async function receive(preview, message) {
    if (preview.disposed || !message || typeof message !== 'object') return;
    const document = preview.document;
    if (message.type === 'toggleTask') {
      const task = preview.tasks?.[message.id];
      if (!readSettings(document.uri).tasksEnabled || !task || message.version !== document.version || message.version !== preview.version || task.line >= document.lineCount) return render(preview);
      const change = taskEdit(task, document.lineAt(task.line).text, message.checked);
      if (!change) return render(preview);
      const edit = new vscode.WorkspaceEdit();
      edit.replace(document.uri, new vscode.Range(task.line, change.column, task.line, change.column + 1), change.text);
      if (!(await vscode.workspace.applyEdit(edit))) {
        await vscode.window.showWarningMessage('Elegant Markdown could not change this checkbox. The document may be read-only.');
      } else if (readSettings(document.uri).autoSave && !document.isUntitled) {
        if (!(await document.save())) await vscode.window.showWarningMessage('The checkbox changed, but the file could not be saved. Save the Markdown source to keep the change.');
      }
      render(preview);
    } else if (message.type === 'settings') {
      const config = vscode.workspace.getConfiguration('elegantMarkdown', document.uri);
      const scope = ['global', 'workspace', 'folder'].includes(message.scope) ? message.scope : preview.scope;
      const target = targetFor(scope, document.uri);
      preview.scope = target === vscode.ConfigurationTarget.WorkspaceFolder ? 'folder' : target === vscode.ConfigurationTarget.Workspace ? 'workspace' : 'global';
      if (message.custom !== undefined) {
        await config.update('custom', sanitizeCustom(message.custom), target);
        await config.update('theme', 'custom', target);
      } else {
        if (['elegant', 'paper', 'midnight', 'custom'].includes(message.theme)) await config.update('theme', message.theme, target);
        if (['auto', 'light', 'dark'].includes(message.appearance)) await config.update('appearance', message.appearance, target);
      }
      const effective = readSettings(document.uri);
      const overridden = message.custom !== undefined ? effective.theme !== 'custom' || JSON.stringify(effective.custom) !== JSON.stringify(sanitizeCustom(message.custom)) : message.theme && effective.theme !== message.theme || message.appearance && effective.appearance !== message.appearance;
      await preview.panel.webview.postMessage({ type: 'saved', overridden: Boolean(overridden) });
      render(preview);
    } else if (message.type === 'source') {
      await showSource(preview, message.line);
    } else if (message.type === 'copy' && typeof message.text === 'string' && message.text.length <= 1000000) {
      await vscode.env.clipboard.writeText(message.text);
    } else if (message.type === 'openLink' && typeof message.href === 'string') {
      if (/^(https?:|mailto:)/i.test(message.href)) await vscode.env.openExternal(vscode.Uri.parse(message.href));
      else if (!/^[a-z][a-z\d+.-]*:/i.test(message.href) || message.href.startsWith('file:')) {
        const [path, fragment] = message.href.split('#');
        const uri = resolveLocal(path, document.uri);
        const linked = await vscode.workspace.openTextDocument(uri);
        const editor = await vscode.window.showTextDocument(linked, preview.sourceColumn || vscode.ViewColumn.One);
        if (fragment) {
          const decoded = decodeURIComponent(fragment);
          const outline = renderer.parse(linked.getText(), {});
          const heading = outline.find(token => token.type === 'heading_open' && token.attrGet('id') === decoded);
          if (heading?.map) editor.revealRange(new vscode.Range(heading.map[0], 0, heading.map[0], 0), vscode.TextEditorRevealType.AtTop);
        }
      }
    }
  }

  function attach(panel, document, { customOpen = false, scope, sourceColumn } = {}) {
    const roots = [context.extensionUri, vscode.Uri.joinPath(document.uri, '..'), ...(vscode.workspace.workspaceFolders || []).map(folder => folder.uri)];
    panel.webview.options = { enableScripts: true, localResourceRoots: roots };
    const config = vscode.workspace.getConfiguration('elegantMarkdown', document.uri).inspect('theme');
    const preview = { panel, document, customOpen, scope: scope || (config?.workspaceFolderValue !== undefined ? 'folder' : config?.workspaceValue !== undefined ? 'workspace' : 'global'), sourceColumn, disposed: false };
    previews.add(preview);
    lastDocument = document.uri;
    panel.title = `Elegant · ${document.uri.path.split('/').pop()}`;
    let queue = Promise.resolve();
    const disposable = panel.webview.onDidReceiveMessage(message => {
      queue = queue.then(() => receive(preview, message)).catch(async error => {
        await panel.webview.postMessage({ type: 'error', message: error.message });
        await vscode.window.showErrorMessage(`Elegant Markdown: ${error.message}`);
        render(preview);
      });
    });
    panel.onDidDispose(() => { preview.disposed = true; previews.delete(preview); disposable.dispose(); });
    render(preview, true);
    return preview;
  }

  async function open(resource, toSide = false, customOpen = false) {
    const uri = currentUri(resource);
    if (!uri) return vscode.window.showInformationMessage('Open a Markdown file to use Elegant Markdown.');
    const sourceEditor = vscode.window.activeTextEditor;
    const sourceColumn = sourceEditor?.document.uri.toString() === uri.toString() ? sourceEditor.viewColumn : undefined;
    const document = await vscode.workspace.openTextDocument(uri);
    if (document.languageId !== 'markdown') return vscode.window.showInformationMessage('Elegant Markdown previews Markdown files.');
    const existing = [...previews].find(preview => preview.document.uri.toString() === uri.toString());
    if (existing) {
      existing.document = document;
      if (sourceColumn !== undefined) existing.sourceColumn = sourceColumn;
      existing.panel.reveal(toSide ? vscode.ViewColumn.Beside : undefined);
      render(existing);
      if (customOpen) await existing.panel.webview.postMessage({ type: 'customize' });
      return;
    }
    const panel = vscode.window.createWebviewPanel('elegantMarkdown.preview', 'Elegant Markdown', toSide ? vscode.ViewColumn.Beside : vscode.ViewColumn.Active, { enableScripts: true, retainContextWhenHidden: true });
    attach(panel, document, { customOpen, sourceColumn });
  }

  register('openPreview', uri => open(uri));
  register('openPreviewToSide', uri => open(uri, true));
  register('togglePreview', options => {
    const preview = activePreview();
    return preview ? showSource(preview) : open(undefined, options?.toSide === true);
  });
  register('customize', uri => open(uri, true, true));
  register('openSettings', () => vscode.commands.executeCommand('workbench.action.openSettings', '@ext:personal.elegant-markdown'));
  register('selectTheme', async () => {
    const uri = currentUri();
    const chosen = await vscode.window.showQuickPick([...Object.entries(presets).map(([value, preset]) => ({ label: preset.name, description: preset.description, value })), { label: 'Custom', description: 'Your own typography, layout, and colors.', value: 'custom' }], { title: 'Elegant Markdown · Reading theme', placeHolder: 'Choose your reading space' });
    if (!chosen) return;
    const config = vscode.workspace.getConfiguration('elegantMarkdown', uri);
    const inspected = config.inspect('theme');
    const target = inspected?.workspaceFolderValue !== undefined ? vscode.ConfigurationTarget.WorkspaceFolder : inspected?.workspaceValue !== undefined ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global;
    await config.update('theme', chosen.value, target);
  });
  context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(event => {
    for (const preview of previews) if (event.document.uri.toString() === preview.document.uri.toString()) {
      preview.document = event.document;
      render(preview);
    }
  }));
  const refresh = () => { for (const preview of previews) render(preview); };
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(event => {
    if (event.affectsConfiguration('elegantMarkdown')) {
      refresh();
      void vscode.commands.executeCommand('markdown.api.reloadPlugins').catch(() => {});
    }
  }));
  context.subscriptions.push(vscode.workspace.onDidGrantWorkspaceTrust(refresh));
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(editor => {
    if (editor?.document.languageId === 'markdown') lastDocument = editor.document.uri;
  }));
  context.subscriptions.push(vscode.window.registerWebviewPanelSerializer('elegantMarkdown.preview', {
    async deserializeWebviewPanel(panel, state) {
      try {
        if (typeof state?.uri !== 'string') return panel.dispose();
        const document = await vscode.workspace.openTextDocument(vscode.Uri.parse(state.uri));
        attach(panel, document, { customOpen: state.customOpen === true, scope: state.scope });
      } catch { panel.dispose(); }
    }
  }));
  context.subscriptions.push({ dispose: () => { for (const preview of previews) preview.panel.dispose(); } });

  return {
    extendMarkdownIt(md) {
      // A marker carries the resource-scoped settings into the native preview.
      // Its contributed script applies variables without wrapping source maps.
      md.use(taskPlugin, { interactive: false });
      md.core.ruler.push('elegant-native-settings', state => {
        if (state.inlineMode) return;
        const marker = new state.Token('elegant_settings', '', 0);
        state.tokens.unshift(marker);
      });
      md.renderer.rules.elegant_settings = (tokens, index, options, env) => {
        const settings = readSettings(env.currentDocument);
        return `<span hidden class="em-native-settings" data-settings="${md.utils.escapeHtml(JSON.stringify(settings))}"></span>`;
      };
      return md;
    }
  };
}
module.exports = { activate };
