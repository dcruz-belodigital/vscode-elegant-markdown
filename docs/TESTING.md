# Testing Elegant Markdown

Use Node 22+ and install the development dependencies with `npm install`.

```sh
npm run build
npm run check
npm run test:static
npm run test:setup
npm run test:browser
npm run package
npm run verify:vsix
```

The static suite checks parsed source positions, checkbox edits, stale messages,
CRLF preservation, disabled tasks, auto-save, settings scopes, native-preview
configuration, Restricted Mode, bundled runtime loading, and preset contrast.
It also executes the bundled preview script in jsdom to check initialization,
HTML sanitization, control persistence, checkbox messaging, focus restoration,
custom CSS, theme changes, and copy/source actions. These DOM checks do not
measure visual layout or replace browser checks.
Extension protocol tests use a VS Code API mock; they do not replace native
Extension Development Host checks.

The browser suite loads the actual webview shell, bundled script, and CSS in
Chromium. It checks rendering, layout, safe HTML handling, settings messages,
checkbox messages, keyboard interaction, appearance changes, and custom CSS.
Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an existing compatible browser.
Screenshots are written to `test-results/`.

## Native VS Code checks

1. Press F5. The development host opens `samples/elegant.md`.
2. Open the Elegant Markdown preview using the title icon, both shortcuts, and
   the commands. Press each shortcut again from the focused preview to return to
   source, then once more to reuse its preview. Test multiple Markdown documents,
   moved source tabs, and restored previews. Check a task with a mouse and with Tab/Space; verify the correct
   source line changes. Use Source, then Undo and Redo. Save and reopen the file.
3. Repeat with nested, numbered, quoted, loose, uppercase, repeated-label, and
   CRLF tasks. Code examples must not get source checkboxes. Test an untitled
   Markdown document before and after saving it.
4. Edit source text while preview is visible. Verify refresh retains scroll and
   task focus. Test rapid clicks on different tasks and externally changed files.
5. Choose each theme in light and dark VS Code modes. Try fixed Light/Dark,
   native high-contrast themes, and an OS forced-colors environment.
6. Customize all font, layout, light/dark color, and CSS controls. Verify changes
   save at User, Workspace, and Folder scopes and survive reload. Set a folder
   override, edit a user preference, and verify the override status appears.
7. Switch from Custom to a preset and back; custom values must remain. Reset the
   custom theme. In Restricted Mode, CSS must not apply.
8. Test Outline, duplicate/Unicode anchors, details, Copy, local file/image links,
   external links, double-clicking to source, and saved preview restoration.
9. Use a narrow pane (320 px), a normal pane, and a wide pane. Tables and long code
   should scroll within their containers; the page should not overflow sideways.
10. Open the built-in Markdown preview. Its theme and resource-scoped settings
    should match; its task checkboxes should be disabled. Other native Markdown
    plugins should still work.
11. Install the generated VSIX in a clean profile with no checkbox extension.
    Verify `personal.elegant-markdown` is listed and all runtime assets load.

For an automated native activation check:

```sh
code --user-data-dir /tmp/elegant-markdown-test-user \
  --extensions-dir /tmp/elegant-markdown-test-extensions \
  --extensionDevelopmentPath="$PWD" \
  --extensionTestsPath="$PWD/tests/vscode"
```

The small native suite writes `test-results/vscode-smoke.json`. It validates real
activation, contribution registration, native Markdown rendering, and preview
creation. Interactive mouse, visual, and source undo checks still need the manual
steps above.
