# Testing Elegant Markdown

Use Node 22+ and install the development dependencies with `npm ci`.

```sh
npm run build
npm run check
npm run test:static
npm run test:setup
npm run test:browser
npm run package
npm run verify:vsix
```

The static suite checks the read-only task plugin (nested, quoted, numbered,
CRLF, code and HTML look-alikes, escaped labels), theme resolution and custom
setting sanitizing, preset contrast, the contributed commands and settings, the
settings marker passed to the preview, Restricted Mode, and that the packaged
bundle loads without npm modules. Extension tests use a VS Code API mock.

The browser suite renders `samples/elegant.md` in Chromium in a page shaped like
VS Code's preview: a baseline preview stylesheet, then this extension's fonts,
`style.css`, and preview script. It checks bundled fonts, heading styles, layout
at 320px and 1280px, contained table and code overflow, appearance, custom CSS,
high contrast, and task alignment next to another checkbox extension's CSS.
Set `VSCODE_MARKDOWN_CSS` to VS Code's `markdown-language-features/media/markdown.css`
to test against the real preview stylesheet, and `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`
to use an installed Chrome. Screenshots are written to `test-results/`.

## Checks in VS Code

1. Press F5. The development host opens `samples/elegant.md`.
2. Run **Markdown: Open Preview to the Side**. The Clean theme applies, with
   styled, read-only task checkboxes.
3. Run **Elegant Markdown: Select Theme** and pick each theme; the open preview
   updates without reopening. Try light, dark, and high-contrast color themes,
   and `elegantMarkdown.appearance` set to `light` and `dark`.
4. Set a custom theme with typography, layout, colors, and CSS at User, Workspace,
   and Folder scope. In Restricted Mode, custom CSS must not apply.
5. Use a narrow and a wide preview. Tables and long code scroll inside their
   blocks; the page never scrolls sideways.
6. Disable the extension and reload: the preview returns to VS Code's own style.
7. Install the generated VSIX in a clean profile and confirm
   `dcruz-belodigital.elegant-markdown` is listed and fonts load offline.

For an automated activation check, quit VS Code first (otherwise `code` hands
the command to the open window and the test doesn't run), then:

```sh
code --user-data-dir /tmp/elegant-markdown-test-user \
  --extensions-dir /tmp/elegant-markdown-test-extensions \
  --extensionDevelopmentPath="$PWD" \
  --extensionTestsPath="$PWD/tests/vscode"
```

It writes `test-results/vscode-smoke.json` after checking activation, the
contributed commands, and native Markdown rendering.
