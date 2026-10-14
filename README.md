# Elegant Markdown

**A simple Markdown styler for VS Code's built-in preview, with elegant themes and easy customization.**

> [!NOTE]
> **About this project.** Elegant Markdown started with two goals: give VS Code's
> Markdown preview a nicer, customizable style, and make Markdown files editable
> from the preview, such as ticking checkboxes. While building it, I realized
> VS Code already solves the second part with its built-in **Markdown Editor**
> (**Reopen Editor With… → Markdown Editor**), so the extension's main purpose
> was kind of lost. It still exists, and it does one thing: it styles the preview.

Elegant Markdown restyles VS Code's own Markdown preview. Open a preview as you
always do (**Markdown: Open Preview**, `⌘⇧V` / `Ctrl+Shift+V`) and read it in a
calmer, more comfortable layout. There is no new preview to learn: everything
VS Code's preview does keeps working.

![Clean theme in dark mode](media/screenshots/clean-dark.png)

## Install

Elegant Markdown isn't on the Marketplace yet. Install the packaged extension
from this repository:

```sh
code --install-extension dist/elegant-markdown-0.1.0.vsix --force
```

Or run **Extensions: Install from VSIX…** and choose that file. Then open any
Markdown file and run **Markdown: Open Preview**.

## Themes

| Theme | Character |
| :--- | :--- |
| **Clean** · default | Your system font and neutral colors, close to VS Code's own preview, with consistent spacing and tidy task lists. |
| **Elegant** | Fine Cormorant Garamond, flowing italic headings, warm ivory, and bronze accents. |
| **Paper** | Literata book typography, natural paper tones, and quiet ink. |
| **Midnight** | Soft Manrope type, deep navy, and moonlight blue. |
| **Custom** | Your own fonts, sizes, spacing, colors, and CSS, starting from any theme. |

![Elegant theme in light mode](media/screenshots/elegant-light.png)

Run **Elegant Markdown: Select Theme** from the Command Palette, or set
`elegantMarkdown.theme` in Settings. Open previews update right away.

Every theme has a light and a dark palette. **Auto** follows VS Code; set
`elegantMarkdown.appearance` to `light` or `dark` to keep one look. High-contrast
themes always use VS Code's own colors.

The fonts for Elegant, Paper, and Midnight come with the extension, so nothing
needs to be installed or downloaded.

| Paper | Midnight |
| :---: | :---: |
| ![Paper theme in light mode](media/screenshots/paper-light.png) | ![Midnight theme in dark mode](media/screenshots/midnight-dark.png) |

## Task lists

VS Code's preview shows `- [ ]` and `- [x]` as plain text. Elegant Markdown renders
them as neat, read-only checkboxes, with completed tasks shown in a quieter color.

```markdown
- [ ] Write the first draft
- [x] Make time for a good read
  - [ ] Review the details
```

To tick tasks while reading, use VS Code's **Markdown Editor**
(**Reopen Editor With… → Markdown Editor**).

## Make it yours

Set `elegantMarkdown.theme` to `custom` and describe your theme in
`elegantMarkdown.custom`. Anything you leave out comes from `baseTheme`.

```json
{
  "elegantMarkdown.theme": "custom",
  "elegantMarkdown.appearance": "auto",
  "elegantMarkdown.custom": {
    "baseTheme": "elegant",
    "typography": {
      "bodyFont": "Georgia, serif",
      "fontSize": 18,
      "lineHeight": 1.7,
      "codeScale": 0.85
    },
    "layout": {
      "readingWidth": 760,
      "paragraphSpacing": 1.2
    },
    "colors": { "accent": "#805c35", "link": "#704b28" },
    "darkColors": { "accent": "#d8b58b", "link": "#e4c7a4" },
    "css": ".vscode-body .markdown-body h1 { letter-spacing: -0.01em; }"
  }
}
```

| Group | Settings |
| :--- | :--- |
| `typography` | `bodyFont`, `headingFont`, `codeFont`, `fontSize`, `lineHeight`, `headingScale`, `headingStyle` (`normal` or `italic`), `headingWeight`, `headingLetterSpacing`, `emphasisWeight`, `letterSpacing`, `codeScale` (code size relative to text) |
| `layout` | `readingWidth`, `pagePadding`, `paragraphSpacing`, `borderRadius` |
| `colors`, `darkColors` | `background`, `text`, `heading`, `muted`, `accent`, `link`, `border`, `surface`, `surfaceAlt`, `codeBackground`, `quoteBackground`, `completedTask`, `highlightBackground`, `highlightText` |
| `css` | Extra CSS for the preview |

Colors are six-digit hex values, and numbers are kept within sensible limits.
In `css`, start selectors with `.vscode-body .markdown-body` so they take
precedence over the theme, or set `--md-*` variables such as `--md-accent` on
`body.vscode-body`. Custom CSS is turned off in Restricted Mode.

Settings can be saved for yourself, for a workspace, or for a folder, like any
other VS Code setting. **Elegant Markdown: Select Theme** keeps the theme at the
scope where it is already set.

## VS Code's Markdown Editor

Elegant Markdown styles the Markdown **Preview**. VS Code's rich Markdown
**Editor** doesn't accept themes from extensions, so it keeps VS Code's own look,
which follows your color theme.

## Privacy and security

Elegant Markdown works offline, sends no telemetry, and loads no remote fonts.
It only adds styles and read-only task checkboxes to the preview.

## Commands

| Command | Purpose |
| :--- | :--- |
| **Elegant Markdown: Select Theme** | Choose Clean, Elegant, Paper, Midnight, or Custom. |
| **Elegant Markdown: Open Settings** | Show all Elegant Markdown settings. |

---

[Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · MIT licensed.
Built for the pleasure of reading.
