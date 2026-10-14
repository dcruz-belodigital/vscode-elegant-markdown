# Elegant Markdown 0.1.0 verification

Verified on **2026-10-14** with Node **24.20.0**, installed Google Chrome for the
browser suite, and VS Code **1.141.1** on macOS 12.

- `npm run build` bundled the extension (`out/extension.cjs`, 14 KB) and the
  preview script (`out/native-preview.js`) with esbuild, and wrote the bundled
  font licenses to `out/THIRD-PARTY-NOTICES.txt`. No npm libraries are bundled.
- `npm run check` passed manifest identity, syntax, local assets, stylesheet
  references, WOFF2 font integrity, and font licenses.
- `npm test` passed all **38** checks (see [TESTING.md](TESTING.md)): 17 static
  checks for the task plugin, themes, settings, and extension wiring, and 21
  browser checks rendering every theme in light and dark at 320px and 1280px in a
  page shaped like VS Code's Markdown preview.
- `npm run package` built `dist/elegant-markdown-0.1.0.vsix` (28 files) with the
  official `@vscode/vsce`, and `npm run verify:vsix` checked its contents byte for
  byte against the sources.

## Not yet verified

- The native smoke test in `tests/vscode`. With VS Code already running, the `code`
  command hands off to the open window, so the test never started. Quit VS Code
  first, then run the command in TESTING.md.
- The manual checks in VS Code listed in TESTING.md.
- The declared minimum, VS Code 1.85.
