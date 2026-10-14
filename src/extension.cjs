'use strict';
const vscode = require('vscode');
const { taskPlugin } = require('./markdown.cjs');
const { resolveSettings, presets } = require('./themes.cjs');

function activate(context) {
  const readSettings = uri => {
    const config = vscode.workspace.getConfiguration('elegantMarkdown', uri);
    return resolveSettings({ theme: config.get('theme'), appearance: config.get('appearance'), custom: config.get('custom'), trusted: vscode.workspace.isTrusted });
  };
  const register = (name, callback) => context.subscriptions.push(vscode.commands.registerCommand(`elegantMarkdown.${name}`, callback));

  register('openSettings', () => vscode.commands.executeCommand('workbench.action.openSettings', '@ext:dcruz-belodigital.elegant-markdown'));
  register('selectTheme', async () => {
    const uri = vscode.window.activeTextEditor?.document.uri;
    const chosen = await vscode.window.showQuickPick([...Object.entries(presets).map(([value, preset]) => ({ label: preset.name, description: preset.description, value })), { label: 'Custom', description: 'Your own typography, layout, and colors from settings.', value: 'custom' }], { title: 'Elegant Markdown · Preview theme', placeHolder: 'Choose a theme for the Markdown preview' });
    if (!chosen) return;
    const config = vscode.workspace.getConfiguration('elegantMarkdown', uri);
    const inspected = config.inspect('theme');
    const target = inspected?.workspaceFolderValue !== undefined ? vscode.ConfigurationTarget.WorkspaceFolder : inspected?.workspaceValue !== undefined ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global;
    await config.update('theme', chosen.value, target);
  });

  // Re-render open previews so theme changes appear immediately.
  const reload = () => void vscode.commands.executeCommand('markdown.api.reloadPlugins').then(undefined, () => {});
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(event => {
    if (event.affectsConfiguration('elegantMarkdown')) reload();
  }));
  context.subscriptions.push(vscode.workspace.onDidGrantWorkspaceTrust(reload));

  return {
    extendMarkdownIt(md) {
      // A marker carries the resource-scoped settings into the preview.
      // Its contributed script applies variables without wrapping source maps.
      md.use(taskPlugin);
      md.core.ruler.push('elegant-native-settings', state => {
        if (state.inlineMode) return;
        state.tokens.unshift(new state.Token('elegant_settings', '', 0));
      });
      md.renderer.rules.elegant_settings = (tokens, index, options, env) => {
        // The resolved settings already hold the CSS allowed in this
        // workspace; the raw custom settings are not needed in the page.
        const { custom, ...settings } = readSettings(env.currentDocument);
        return `<span hidden class="em-native-settings" data-settings="${md.utils.escapeHtml(JSON.stringify(settings))}"></span>`;
      };
      return md;
    }
  };
}
module.exports = { activate };
