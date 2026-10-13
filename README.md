# Elegant Markdown

**A simple Markdown styler for VS Code's built-in preview, with elegant themes and easy customization.**

Warm pages. Beautiful type. Space for your words.

Elegant Markdown styles VS Code's built-in Markdown preview with carefully
composed themes, comfortable typography, and customizable colors and spacing.
Open the usual Markdown preview and enjoy an elegant reading experience.

An optional Elegant Markdown interactive preview adds visual customization
controls and checkboxes that update your Markdown source.

| | |
| :--- | :--- |
| Extension | **Elegant Markdown** |
| Extension ID | `personal.elegant-markdown` |
| Package | `elegant-markdown` |
| GitHub repository | [dcruz-belodigital/vscode-elegant-markdown](https://github.com/dcruz-belodigital/vscode-elegant-markdown) |
| Requires | VS Code **1.85+** |

## Install

Use the included **`dist/elegant-markdown-0.1.0.vsix`**:

1. Open VS Code's Command Palette.
2. Run **Extensions: Install from VSIX…** and select the file.
3. Open a Markdown document and run **Markdown: Open Preview** or
   **Markdown: Open Preview to the Side** from the Command Palette.

Or install from your terminal:

```sh
code --install-extension dist/elegant-markdown-0.1.0.vsix
```

The extension includes its renderer and all runtime assets. Installation needs
no additional extensions, fonts, or npm packages. Node.js is only needed to develop
or rebuild it.

This project replaces the previous Atelier theme with the requested new identity.
If you have `personal.my-markdown-style` installed, disable or uninstall it to
avoid overlapping preview styles.

## Your reading space

Themes apply automatically to VS Code's built-in Markdown preview. Use its
**Markdown: Open Preview** commands without setting up `markdown.styles`.

For visual customization and editable task checkboxes, open the optional
**Elegant Markdown: Open Preview to the Side** from the Command Palette, use the
editor's preview icon, or use these shortcuts:

| Action | macOS | Windows / Linux |
| :--- | :--- | :--- |
| Toggle source / preview | `⌘⇧V` | `Ctrl+Shift+V` |
| Open beside the source / return to source | `⌘K`, then `V` | `Ctrl+K`, then `V` |

Press the same shortcut again while the preview is focused to return to its
Markdown source. Switching back reuses the preview tab and preserves its reading
state. Side previews remain open while you return to editing. You can change or
remove these shortcuts in **Keyboard Shortcuts**. VS Code's **Markdown: Open Preview**
commands remain available for the built-in preview.

### Three themes, plus yours

| Theme | Character |
| :--- | :--- |
| **Elegant** · default | Warm paper, quiet green accents, editorial serif headings, and generous spacing. |
| **Paper** | Crisp pages, blue accents, modern sans serif headings, and a slightly wider reading column. |
| **Midnight** | Charcoal and lavender in dark mode; soft violet paper in light mode, with restrained serif headings. |
| **Custom** | Your own typography, spacing, colors, and CSS, starting from any preset. |

Choose a theme from the preview toolbar or run **Elegant Markdown: Select Theme**.
Every preset has a light and dark palette. **Auto** follows VS Code's appearance;
**Light** and **Dark** keep a fixed page appearance. High-contrast themes and the
operating system's forced colors take precedence over custom palettes.

### Made for real documents

- Live preview as you edit, with scroll position retained on content refresh.
- Beautiful heading hierarchy, paragraphs, links, emphasis, and strikethrough.
- Ordinary, numbered, nested, mixed, and multiline task lists.
- Tables with subtle striping and contained horizontal scrolling.
- Styled inline code and fenced code blocks with a **Copy** button.
- Blockquotes, local and HTTPS images, horizontal rules, and expandable details.
- Safe document HTML, including `<kbd>`, `<mark>`, `<small>`, and `<details>`.
- A clickable **Outline**, heading anchors, word count, and estimated reading time.
- A **Source** button; double-click a document block to reveal its source line.
- Internal anchor navigation, local file links, and external links.
- Responsive reading columns, visible keyboard focus, accessible checkbox labels,
  and support for high contrast and reduced motion.
- Preview tabs restore for existing saved files when VS Code reopens.
- System fonts and local extension assets, with no telemetry or external font requests.

### Checkboxes that actually edit your Markdown

```markdown
- [ ] Write the first draft
- [x] Make time for a good read
  - [ ] Review the details
```

Click or use **Tab → Space** on a checkbox in the **Elegant Markdown** preview.
It updates `[ ]` / `[x]` in the corresponding source line. Nested tasks, tasks in
quotes, numbered tasks, uppercase `[X]`, and repeated labels are supported.
Code examples and authored HTML inputs never become editable source tasks.

Edits use VS Code's normal document editing system. Click **Source**, then use
**Undo** to reverse a checkbox edit. Save normally, or enable
`elegantMarkdown.tasks.autoSave` to save the document after a checkbox edit,
including any other pending edits in that document. Untitled documents are never
auto-saved. Turn off `elegantMarkdown.tasks.enabled` for a read-only task preview.

If the source changes before a click is processed, the preview refreshes instead
of modifying an outdated position.

## Make it yours

Click **Customize** in the preview, or run **Elegant Markdown: Customize Theme**.
The visual editor lets you change:

| Area | Controls |
| :--- | :--- |
| Typography | Body, heading, and code fonts; font size, line height, heading scale, and letter spacing. |
| Layout | Reading width, page padding, paragraph spacing, and corner radius. |
| Light & dark colors | Page, body text, headings, secondary text, accents, links, borders, table surfaces, code and quote backgrounds, completed tasks, and highlighted text. |
| Custom CSS | Additional rules for any document element using `.markdown-body` and the `--md-*` variables. |

Typography, layout, and palette changes preview immediately and save automatically.
CSS uses an explicit **Apply CSS** button. Editing a control activates the
**Custom** theme; switching to a preset preserves your saved custom theme.
**Reset custom theme** removes its overrides and starts again from Elegant.

Choose **User**, **Workspace**, or **Folder** as the destination for changes.
Workspace and folder settings take precedence over user settings, following
VS Code's usual rules. The panel reports when a broader setting is overridden.
Choose the narrower scope to change the effective theme. Workspace and folder
settings can be shared in your project's `.vscode/settings.json`.

Fonts must be installed locally. Use a font name or a comma-separated fallback
stack, such as `"Baskerville", Georgia, serif`.

### Settings example

Everything is also available in VS Code settings. Open
**Elegant Markdown: Open Settings**, or add this to `settings.json`:

```json
{
  "elegantMarkdown.theme": "custom",
  "elegantMarkdown.appearance": "auto",
  "elegantMarkdown.tasks.enabled": true,
  "elegantMarkdown.tasks.autoSave": false,
  "elegantMarkdown.custom": {
    "baseTheme": "elegant",
    "typography": {
      "bodyFont": "Georgia, serif",
      "headingFont": "\"Baskerville\", Georgia, serif",
      "codeFont": "\"SFMono-Regular\", Consolas, monospace",
      "fontSize": 18,
      "lineHeight": 1.85,
      "headingScale": 1.05,
      "letterSpacing": 0
    },
    "layout": {
      "readingWidth": 800,
      "pagePadding": 48,
      "paragraphSpacing": 1.4,
      "borderRadius": 10
    },
    "colors": {
      "background": "#fffaf3",
      "accent": "#805c35",
      "link": "#704b28"
    },
    "darkColors": {
      "background": "#211b17",
      "accent": "#d8b58b",
      "link": "#e4c7a4"
    },
    "css": ".markdown-body h1 { font-style: italic; }"
  }
}
```

Omitted values inherit the chosen base theme. Colors use six-digit hex values.
Numeric settings have sensible bounds in the Settings UI; invalid values fall
back to defaults or are clamped. Custom CSS is disabled in Restricted Mode.

### Built-in Markdown preview

Elegant Markdown is a simple styling layer for VS Code's built-in Markdown preview.
Its styling loads automatically when you open the usual Markdown preview.
Theme, appearance, and custom settings apply there without editing `markdown.styles`.
Other preview styles or user styles can affect the final CSS cascade.

**Interactive checkbox editing, the visual customization panel, copy buttons,
reading information, and the outline are provided by Elegant Markdown's own
preview.** Its rendered content is sanitized, and document scripts and embedded
frames are removed. The built-in preview displays read-only task checkboxes and
keeps VS Code's normal preview features and third-party Markdown renderer plugins.
Those plugins, such as math or diagram renderers, are not loaded into the separate
interactive preview. Fenced code is styled but is not syntax-highlighted there.

## Commands

| Command | Purpose |
| :--- | :--- |
| **Elegant Markdown: Open Preview** | Read the current Markdown document in the active editor group. |
| **Elegant Markdown: Open Preview to the Side** | Read alongside the Markdown source. |
| **Elegant Markdown: Toggle Preview / Source** | Switch between the active preview and its Markdown editor. |
| **Elegant Markdown: Select Theme** | Choose Elegant, Paper, Midnight, or Custom. |
| **Elegant Markdown: Customize Theme** | Open the preview and its visual theme editor. |
| **Elegant Markdown: Open Settings** | Show all extension settings. |

## Develop & package

Use Node.js **22+**; `.nvmrc` selects Node 24.

```sh
npm install
npm run build
npm run check
npm run test:setup
npm test
npm run package
npm run verify:vsix
```

Press **F5** to launch the Extension Development Host with `samples/elegant.md`.
Run **Elegant Markdown: Open Preview to the Side** in that window. Use
`npm run watch` while editing; reload the development host after rebuilding.

`npm run package` uses the official **@vscode/vsce** packager, rebuilds the
extension, and verifies `dist/elegant-markdown-<version>.vsix`. JavaScript is bundled
with esbuild, so the installed extension needs no runtime `node_modules` directory.
Bundled library licenses are included in `out/THIRD-PARTY-NOTICES.txt`.

For an environment without npm registry access, `npm run package:offline` packages
**existing built assets** into a standard VSIX using Node.js alone. It checks the
assets and verifies the archive, but does not build source code. Rebuild before
using it after changes. See [verification notes](docs/VERIFICATION.md) for the
packager and checks used for the included artifact.

Clone the source repository to develop locally:

```sh
git clone https://github.com/dcruz-belodigital/vscode-elegant-markdown.git
cd vscode-elegant-markdown
```

Publish with an account authorized for the `personal` publisher, following the
[VS Code publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).
After a successful online dependency install, commit the generated `package-lock.json`
and use `npm ci` for reproducible builds.

See [testing instructions](docs/TESTING.md) for browser and native VS Code checks.
The GitHub Actions workflow builds, tests, packages, and uploads the VSIX without
publishing it.

---

MIT licensed. Built for the pleasure of reading.
