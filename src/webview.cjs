'use strict';
const { numeric, colorTokens } = require('./themes.cjs');
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const labels = { bodyFont: 'Body font', headingFont: 'Heading font', codeFont: 'Code font', fontSize: 'Font size', lineHeight: 'Line height', headingScale: 'Heading scale', letterSpacing: 'Letter spacing', readingWidth: 'Reading width', pagePadding: 'Page padding', paragraphSpacing: 'Paragraph spacing', borderRadius: 'Corner radius', background: 'Page', text: 'Body text', heading: 'Headings', muted: 'Secondary text', accent: 'Accent / checkboxes', link: 'Links', border: 'Borders', surface: 'Table header', surfaceAlt: 'Alternating rows / details', codeBackground: 'Code background', quoteBackground: 'Quote background', completedTask: 'Completed tasks', highlightBackground: 'Highlight background', highlightText: 'Highlight text' };
const steps = { fontSize: 1, lineHeight: 0.05, headingScale: 0.05, letterSpacing: 0.005, readingWidth: 10, pagePadding: 1, paragraphSpacing: 0.1, borderRadius: 1 };

function field(section, key, limits) {
  const id = `${section}-${key}`;
  return `<label class="em-field" for="${id}"><span>${labels[key]}</span><input id="${id}" data-setting="${section}.${key}" ${limits ? `type="number" min="${limits[0]}" max="${limits[1]}" step="${steps[key]}"` : 'type="text" maxlength="500" spellcheck="false"'}></label>`;
}

function shell({ nonce, cspSource, stylesheet, chromeStyle, script, payload }) {
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${cspSource} https: data:; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; font-src ${cspSource}; connect-src 'none';">
<title>Elegant Markdown</title><link rel="stylesheet" href="${escape(stylesheet)}"><link rel="stylesheet" href="${escape(chromeStyle)}"><style id="em-custom-css"></style></head>
<body class="vscode-body em-preview">
<header class="em-toolbar" aria-label="Preview controls">
  <div class="em-brand">Elegant Markdown</div>
  <div class="em-toolbar-actions">
    <div class="em-styling-controls" role="group" aria-label="Reading style">
    <label class="em-sr-only" for="em-theme">Reading theme</label><select id="em-theme" title="Reading theme"><option value="elegant">Elegant</option><option value="paper">Paper</option><option value="midnight">Midnight</option><option value="custom">Custom</option></select>
    <label class="em-sr-only" for="em-appearance">Appearance</label><select id="em-appearance" title="Page appearance"><option value="auto">Auto</option><option value="light">Light</option><option value="dark">Dark</option></select>
    <button id="em-customize" type="button" aria-controls="em-customizer" aria-expanded="false" title="Customize typography, colors, and spacing">Customize</button>
    </div>
    <div class="em-navigation-controls" role="group" aria-label="Document navigation">
    <button id="em-outline-toggle" type="button" aria-controls="em-outline" aria-expanded="false" title="Document outline">Outline</button>
    <button id="em-source" class="em-source" type="button" title="Open this Markdown file in the source editor" aria-label="Open Markdown source in the editor"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 4-4 4 4 4m6-8 4 4-4 4M9.5 2.5l-3 11"/></svg><span>Source</span></button>
    </div>
  </div>
</header>
<div class="em-layout">
  <nav id="em-outline" class="em-outline" aria-label="Document outline" hidden><div class="em-eyebrow">IN THIS DOCUMENT</div><div id="em-outline-links"></div></nav>
  <div id="em-reading-page" class="em-reading-page"><div class="em-document-meta"><span id="em-filename"></span><span id="em-metrics"></span></div><main id="em-document" class="markdown-body" dir="auto"></main><footer class="em-footer"><span>Made for the pleasure of reading.</span><span id="em-task-hint">Checkboxes update your Markdown source.</span></footer></div>
  <aside id="em-customizer" class="em-customizer" aria-label="Theme customization" hidden>
    <div class="em-drawer-heading"><div><div class="em-eyebrow">MAKE IT YOURS</div><h2>Your reading space</h2></div><button id="em-close-customizer" type="button" aria-label="Close customization">×</button></div>
    <p class="em-drawer-intro">A few thoughtful details make all the difference. Changes preview and save as you go.</p>
    <label class="em-field" for="em-scope"><span>Save settings to</span><select id="em-scope"><option value="global">User · every project</option><option value="workspace">Workspace · this project</option><option value="folder">Folder · this folder</option></select></label>
    <label class="em-field" for="em-base"><span>Start from</span><select id="em-base"><option value="elegant">Elegant</option><option value="paper">Paper</option><option value="midnight">Midnight</option></select></label>
    <details open class="em-control-group"><summary>Typography</summary><div class="em-controls">${['bodyFont', 'headingFont', 'codeFont'].map(key => field('typography', key)).join('')}<p class="em-field-note">Use fonts installed on your computer. Add fallback fonts separated by commas.</p><div class="em-field-grid">${Object.entries(numeric.typography).map(([key, limits]) => field('typography', key, limits)).join('')}</div></div></details>
    <details open class="em-control-group"><summary>Layout & spacing</summary><div class="em-controls em-field-grid">${Object.entries(numeric.layout).map(([key, limits]) => field('layout', key, limits)).join('')}</div></details>
    <details open class="em-control-group"><summary>Colors</summary><div class="em-controls"><div class="em-color-tabs" role="group" aria-label="Palette to edit"><button type="button" data-palette="colors" aria-pressed="true">Light palette</button><button type="button" data-palette="darkColors" aria-pressed="false">Dark palette</button></div><p class="em-field-note">Light and dark palettes are saved separately.</p>${Object.keys(colorTokens).map(key => `<div class="em-color-field"><label for="color-${key}">${labels[key]}</label><input id="color-${key}" type="color" data-color="${key}" aria-label="${labels[key]} color"><input type="text" data-hex="${key}" aria-label="${labels[key]} hex value" pattern="#[0-9a-fA-F]{6}" maxlength="7" spellcheck="false"></div>`).join('')}</div></details>
    <details class="em-control-group"><summary>Custom CSS</summary><div class="em-controls"><label class="em-field" for="em-css"><span>Fine-tune any document element</span><textarea id="em-css" rows="8" maxlength="20000" spellcheck="false" placeholder=".markdown-body h1 {\n  font-style: italic;\n}"></textarea></label><p class="em-field-note">Use .markdown-body and the --md-* variables. CSS is disabled in Restricted Mode.</p><button id="em-apply-css" type="button">Apply CSS</button></div></details>
    <div class="em-drawer-footer"><button id="em-reset" type="button">Reset custom theme</button><span id="em-save-status" role="status" aria-live="polite">Saved in VS Code settings</span></div>
  </aside>
</div>
<div id="em-announcement" class="em-sr-only" role="status" aria-live="polite"></div>
<script id="em-bootstrap" type="application/json" nonce="${nonce}">${json}</script><script src="${escape(script)}" nonce="${nonce}"></script>
</body></html>`;
}
module.exports = { shell, escape };
