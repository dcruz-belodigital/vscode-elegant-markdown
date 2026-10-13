const { variables, colorTokens, resolveSettings } = require('./themes.cjs');
const vscode = acquireVsCodeApi();
const $ = selector => document.querySelector(selector);
let state = JSON.parse($('#em-bootstrap').textContent);
let palette = 'colors';
let customDraft = state.settings.custom;
const savedState = vscode.getState() || {};
let customOpen = savedState.customOpen ?? state.customOpen;
let outlineOpen = savedState.outlineOpen || false;
let scope = savedState.scope || state.scope;
if ((scope === 'workspace' && !state.workspaceAvailable) || (scope === 'folder' && !state.folderAvailable)) scope = 'global';
let persistTimer;
let pendingTaskFocus;

function remember() {
  vscode.setState({ uri: state.uri, scroll: scrollY, customOpen, outlineOpen, scope });
}
function announce(text) { $('#em-announcement').textContent = text; }
function saveStatus(text) { $('#em-save-status').textContent = text; }
function send(message) { vscode.postMessage({ ...message, scope }); }

// Parse into an inert template and admit only document elements. Script,
// event, CSS, form, and iframe content never enters the live document.
function sanitize(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const tags = new Set('A ABBR ARTICLE ASIDE B BLOCKQUOTE BR CAPTION CODE COL COLGROUP DD DEL DETAILS DIV DL DT EM FIGCAPTION FIGURE H1 H2 H3 H4 H5 H6 HR I IMG INPUT KBD LI MARK OL P PRE S SECTION SMALL SPAN STRONG SUB SUMMARY SUP TABLE TBODY TD TH THEAD TR UL'.split(' '));
  const attrs = new Set('href src alt title class id dir lang colspan rowspan align width height open checked disabled type aria-label data-task-id data-source-line'.split(' '));
  const taskIds = new Set(state.taskIds);
  for (const node of [...template.content.querySelectorAll('*')]) {
    if (!tags.has(node.tagName)) { node.remove(); continue; }
    for (const attr of [...node.attributes]) if (!attrs.has(attr.name)) node.removeAttribute(attr.name);
    if (node.id.startsWith('em-')) node.removeAttribute('id');
    if (node.hasAttribute('data-source-line') && !/^\d+$/.test(node.dataset.sourceLine)) node.removeAttribute('data-source-line');
    if (node.tagName === 'INPUT') {
      if (node.type !== 'checkbox' || !taskIds.has(node.dataset.taskId)) { node.remove(); continue; }
      node.disabled = !state.settings.tasksEnabled;
    }
    if (node.tagName === 'A') {
      const href = (node.getAttribute('href') || '').trim().replace(/[\u0000-\u0020]/g, '');
      if (/^[a-z][a-z\d+.-]*:/i.test(href) && !/^(https?:|mailto:|file:)/i.test(href)) node.removeAttribute('href');
    }
    if (node.tagName === 'IMG') {
      let src = (node.getAttribute('src') || '').trim();
      try {
        if (!/^[a-z][a-z\d+.-]*:/i.test(src)) src = new URL(src, state.imageBase).href;
        if (/^https:|^data:image\/(?:png|jpeg|jpg|gif|webp|svg\+xml);/i.test(src) || src.startsWith(state.imageBase.split('/').slice(0, 3).join('/') + '/')) node.setAttribute('src', src);
        else node.removeAttribute('src');
      } catch { node.removeAttribute('src'); }
      node.loading = 'lazy';
    }
  }
  return template.content;
}

function applyTheme() {
  for (const key of Array.from(document.body.style)) if (key.startsWith('--md-') || key === 'color-scheme') document.body.style.removeProperty(key);
  const highContrast = document.body.classList.contains('vscode-high-contrast') || document.body.classList.contains('vscode-high-contrast-light') || matchMedia('(forced-colors: active)').matches;
  const dark = document.body.classList.contains('vscode-dark');
  for (const [key, value] of Object.entries(variables(state.settings, dark, highContrast))) document.body.style.setProperty(key, value);
  document.body.dataset.emAppearance = state.settings.appearance === 'auto' ? dark ? 'dark' : 'light' : state.settings.appearance;
  // Keep native high contrast and forced colors above user CSS.
  $('#em-custom-css').textContent = highContrast || matchMedia('(forced-colors: active)').matches ? '' : state.settings.css;
  $('#em-theme').value = state.settings.theme;
  $('#em-appearance').value = state.settings.appearance;
}

function paintControls() {
  const settings = resolveSettings({ theme: 'custom', custom: customDraft });
  $('#em-base').value = customDraft.baseTheme || 'elegant';
  for (const field of document.querySelectorAll('[data-setting]')) {
    const [section, key] = field.dataset.setting.split('.');
    if (document.activeElement !== field) field.value = settings[section][key];
  }
  for (const field of document.querySelectorAll('[data-color], [data-hex]')) {
    if (document.activeElement !== field) field.value = settings[palette][field.dataset.color || field.dataset.hex];
  }
  if (document.activeElement !== $('#em-css')) $('#em-css').value = customDraft.css || '';
  $('#em-scope').value = scope;
  $('#em-scope option[value="workspace"]').disabled = !state.workspaceAvailable;
  $('#em-scope option[value="folder"]').disabled = !state.folderAvailable;
}

function panels() {
  $('#em-customizer').hidden = !customOpen;
  $('#em-outline').hidden = !outlineOpen;
  $('#em-customize').setAttribute('aria-expanded', String(customOpen));
  $('#em-outline-toggle').setAttribute('aria-expanded', String(outlineOpen));
  document.body.classList.toggle('em-customizing', customOpen);
  remember();
}

function render() {
  const top = scrollY;
  const focus = document.activeElement?.dataset.taskId || pendingTaskFocus;
  pendingTaskFocus = undefined;
  const openDetails = [...$('#em-document').querySelectorAll('details')].map(node => node.open);
  $('#em-document').replaceChildren(sanitize(state.html));
  $('#em-document').querySelectorAll('details').forEach((node, i) => { if (openDetails[i] !== undefined) node.open = openDetails[i]; });
  for (const pre of $('#em-document').querySelectorAll('pre')) {
    const button = document.createElement('button');
    button.className = 'em-copy';
    button.type = 'button'; button.textContent = 'Copy'; button.setAttribute('aria-label', 'Copy code block');
    button.addEventListener('click', () => {
      send({ type: 'copy', text: pre.querySelector('code')?.textContent || pre.textContent.replace(/Copy$/, '') });
      button.textContent = 'Copied'; announce('Code copied to clipboard');
      setTimeout(() => { if (button.isConnected) button.textContent = 'Copy'; }, 1600);
    });
    pre.append(button);
  }
  $('#em-filename').textContent = state.name;
  $('#em-metrics').textContent = state.metrics;
  $('#em-task-hint').textContent = state.settings.tasksEnabled ? state.settings.autoSave ? 'Checkbox edits save to your Markdown file.' : 'Checkboxes update your Markdown source. Save as usual.' : 'Task checkboxes are read-only.';
  $('#em-outline-links').replaceChildren(...state.outline.map(item => {
    const link = document.createElement('a');
    link.textContent = item.title;
    link.href = `#${item.id}`;
    link.style.paddingInlineStart = `${Math.max(0, item.level - 2) * 12 + 12}px`;
    link.addEventListener('click', event => { event.preventDefault(); document.getElementById(item.id)?.scrollIntoView({ block: 'start' }); });
    return link;
  }));
  if (!state.outline.length) $('#em-outline-links').textContent = 'No headings yet.';
  applyTheme();
  paintControls();
  if (focus) [...document.querySelectorAll('[data-task-id]')].find(input => input.dataset.taskId === focus)?.focus({ preventScroll: true });
  scrollTo(0, top);
}

function queueCustom() {
  clearTimeout(persistTimer);
  saveStatus('Saving…');
  // Preview immediately while the host persists validated settings.
  state.settings = resolveSettings({ theme: 'custom', custom: customDraft, appearance: state.settings.appearance, tasksEnabled: state.settings.tasksEnabled, autoSave: state.settings.autoSave, trusted: state.trusted });
  applyTheme();
  persistTimer = setTimeout(() => { persistTimer = undefined; send({ type: 'settings', custom: customDraft }); }, 250);
}

function startCustom() {
  if (state.settings.theme !== 'custom') customDraft = { ...customDraft, baseTheme: state.settings.theme };
}

$('#em-document').addEventListener('change', event => {
  const input = event.target;
  if (!input.matches('input[data-task-id]')) return;
  pendingTaskFocus = input.dataset.taskId;
  input.disabled = true;
  send({ type: 'toggleTask', id: input.dataset.taskId, checked: input.checked, version: state.version });
  announce(input.checked ? 'Task completed' : 'Task marked incomplete');
});
$('#em-document').addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link) return;
  event.preventDefault();
  const href = link.getAttribute('href');
  if (href.startsWith('#')) {
    try { document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView({ block: 'start' }); } catch {}
  } else send({ type: 'openLink', href });
});
$('#em-document').addEventListener('dblclick', event => {
  if (event.target.closest('a, input, button, summary')) return;
  const block = event.target.closest('[data-source-line]');
  if (block) send({ type: 'source', line: Number(block.dataset.sourceLine) });
});
$('#em-source').addEventListener('click', () => send({ type: 'source' }));
$('#em-theme').addEventListener('change', event => {
  if (persistTimer) send({ type: 'settings', custom: customDraft });
  clearTimeout(persistTimer); persistTimer = undefined;
  send({ type: 'settings', theme: event.target.value });
});
$('#em-appearance').addEventListener('change', event => send({ type: 'settings', appearance: event.target.value }));
$('#em-customize').addEventListener('click', () => { customOpen = !customOpen; startCustom(); paintControls(); panels(); });
$('#em-close-customizer').addEventListener('click', () => { customOpen = false; panels(); $('#em-customize').focus(); });
$('#em-outline-toggle').addEventListener('click', () => { outlineOpen = !outlineOpen; panels(); });
$('#em-scope').addEventListener('change', event => { scope = event.target.value; remember(); });
$('#em-base').addEventListener('change', event => { customDraft = { ...customDraft, baseTheme: event.target.value }; paintControls(); queueCustom(); });
for (const input of document.querySelectorAll('[data-setting]')) input.addEventListener('input', () => {
  if (!input.checkValidity() || !input.value.trim()) return;
  startCustom();
  const [section, key] = input.dataset.setting.split('.');
  customDraft = { ...customDraft, [section]: { ...customDraft[section], [key]: input.type === 'number' ? Number(input.value) : input.value } };
  queueCustom();
});
for (const button of document.querySelectorAll('[data-palette]')) button.addEventListener('click', () => {
  palette = button.dataset.palette;
  for (const item of document.querySelectorAll('[data-palette]')) item.setAttribute('aria-pressed', String(item === button));
  paintControls();
});
for (const input of document.querySelectorAll('[data-color], [data-hex]')) input.addEventListener('input', () => {
  if (!/^#[\da-f]{6}$/i.test(input.value)) return;
  startCustom();
  const key = input.dataset.color || input.dataset.hex;
  customDraft = { ...customDraft, [palette]: { ...customDraft[palette], [key]: input.value } };
  paintControls(); queueCustom();
});
$('#em-apply-css').addEventListener('click', () => { startCustom(); customDraft = { ...customDraft, css: $('#em-css').value }; queueCustom(); });
$('#em-reset').addEventListener('click', () => { customDraft = {}; paintControls(); queueCustom(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && customOpen) { customOpen = false; panels(); $('#em-customize').focus(); }
});
window.addEventListener('scroll', remember, { passive: true });
window.addEventListener('message', event => {
  const message = event.data;
  if (message.type === 'render') {
    state = message;
    if (!persistTimer && !$('#em-customizer').contains(document.activeElement)) customDraft = state.settings.custom;
    render(); remember();
  } else if (message.type === 'customize') {
    customOpen = true; startCustom(); paintControls(); panels();
  } else if (message.type === 'saved') saveStatus(message.overridden ? 'Saved · overridden by a narrower settings scope' : 'Saved in VS Code settings');
  else if (message.type === 'error') saveStatus(`Could not save: ${message.message}`);
});
new MutationObserver(applyTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] });
matchMedia('(forced-colors: active)').addEventListener('change', applyTheme);
// Keep the side panels aligned when the compact toolbar wraps in a narrow pane.
function syncToolbarHeight() {
  const height = Math.ceil($('.em-toolbar').getBoundingClientRect().height);
  if (height > 0) document.documentElement.style.setProperty('--em-toolbar-height', `${height}px`);
}
if (typeof ResizeObserver === 'function') new ResizeObserver(syncToolbarHeight).observe($('.em-toolbar'));
else window.addEventListener('resize', syncToolbarHeight);
startCustom(); render(); panels();
syncToolbarHeight();
requestAnimationFrame(() => scrollTo(0, savedState.scroll || 0));
