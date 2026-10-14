# Contributing to Elegant Markdown

## Develop

Use Node.js **22+**; `.nvmrc` selects Node 24.

```sh
git clone https://github.com/dcruz-belodigital/vscode-elegant-markdown.git
cd vscode-elegant-markdown
npm ci
npm run build
npm run check
npm test
```

Press **F5** to launch the Extension Development Host with `samples/elegant.md`,
then run **Markdown: Open Preview to the Side**. Use `npm run watch` while editing,
and reload the development host after rebuilding.

How it fits together:

- `style.css` holds all preview styling, contributed through
  `markdown.previewStyles`. Its defaults are the Clean theme; Elegant, Paper, and
  Midnight add editorial details through `body[data-em-theme]`.
- `src/themes.cjs` defines the presets and turns settings into `--md-*` variables.
- `src/extension.cjs` extends VS Code's markdown-it with read-only task lists
  (`src/markdown.cjs`) and a hidden marker carrying the resolved settings.
- `src/native-preview.js`, contributed through `markdown.previewScripts`, reads
  that marker and applies the variables and custom CSS in the preview.

## Tests

`npm run test:static` runs the task plugin, theme, and extension tests.
`npm run test:browser` renders every theme in Chromium with Playwright, in a page
shaped like VS Code's preview; install it with `npm run test:setup`. Where
Playwright cannot download Chromium (for example, macOS 12), point it at an
installed Chrome:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm test
```

See [testing instructions](docs/TESTING.md) for checks inside VS Code.

## Icon and screenshots

`media/icon.svg` is the editable icon source. Render `media/icon.png` from it:

```sh
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node scripts/render-icon.mjs
```

README screenshots live in `media/screenshots/`. They are not packaged; `vsce`
links them from the GitHub repository, so they appear once the repository is public.

## Package

```sh
npm run package
```

This builds with esbuild, packages `dist/elegant-markdown-<version>.vsix` with the
official `@vscode/vsce`, and verifies the archive. The current VSIX is committed in
`dist/` (force-added, since `dist/` is otherwise ignored); rebuild and commit it
whenever the extension changes. Install it with
**Extensions: Install from VSIX…** or:

```sh
code --install-extension dist/elegant-markdown-0.1.0.vsix --force
```

Without npm registry access, `npm run package:offline` packages the **existing
built assets** with Node.js alone. Rebuild first after changes. See
[verification notes](docs/VERIFICATION.md).

## Publish

The extension ID is `dcruz-belodigital.elegant-markdown`. Before publishing:

1. Make the GitHub repository public, so README images and links resolve.
2. Create the `dcruz-belodigital` publisher and a token, following the
   [VS Code publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).
3. Run `npx vsce publish` from a clean, committed tree.
4. Optionally publish to [Open VSX](https://open-vsx.org) with `npx ovsx publish`
   for VSCodium, Cursor, and other compatible editors.

The GitHub Actions workflow builds, tests, and packages the VSIX without publishing.
