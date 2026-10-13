# Elegant Markdown 0.1.0 verification

Verified in this workspace on **2026-10-13**, using Node **24.20.0** and VS Code's
**1.141.0** CLI. The extension declares VS Code **1.85+**; that minimum version
was not exercised here.

## Completed

- `npm run build` bundled the extension host, interactive preview, and native
  preview script with esbuild and generated bundled dependency license notices.
- `npm run check` passed manifest identity, syntax, local assets, icon dimensions,
  and stylesheet checks.
- **29 static/DOM checks passed.** They cover Markdown task source mapping,
  nested/quoted/numbered/uppercase/CRLF tasks, one-character edits, stale and
  invalid messages, explicit auto-save, disabled tasks, configuration scopes,
  built-in preview settings, and preset text contrast. The bundled preview script
  also initialized successfully in jsdom and passed checks for HTML sanitization,
  customization messages, immediate typography preview, independent palettes,
  custom CSS, Restricted Mode, theme/reset behavior, task focus, and copy/source
  navigation.
- `npm run package:offline` generated
  `dist/elegant-markdown-0.1.0.vsix` from the built runtime assets.
- `npm run verify:vsix` checked archive contents, manifest identity, runtime assets,
  bundled licenses, and exact asset bytes against the project.
- VS Code's CLI **successfully installed** the VSIX into an isolated extension
  directory under `/private/tmp/elegant-markdown-code-extensions` and listed
  **`personal.elegant-markdown@0.1.0`**. No third-party checkbox extension was
  required. The user's normal extension profile was not modified.

The CLI installer initially reported `EMFILE`; setting the command's open-file
limit to 4096 allowed installation to complete. This is a verification-environment
detail, not an extension setting.

## Environment limitations

The npm registry was unreachable (`ENOTFOUND registry.npmjs.org`). Development
tools were restored from locally available package caches; cache extraction for
esbuild and the DOM harness checked tarball integrity. A complete npm lockfile
could not be generated. The official `@vscode/vsce` packager was unavailable, so
the included VSIX uses the project's **explicit offline packager** rather than
claiming a vsce-produced artifact. The regular `npm run package` workflow remains
available for an online development environment.

**Visual browser checks did not run.** The cached Chromium process exited with
`SIGTRAP` before any page opened; the available WebKit process also aborted.
Browser tests report a setup failure, not passing layout assertions. No browser
screenshots are claimed. The jsdom checks execute UI behavior but do not measure
layout, actual font rendering, native keyboard behavior, or browser CSP enforcement.

The native Extension Development Host smoke launch did not produce its completion
report in this environment. **Installation is verified; native GUI activation and
mouse/keyboard interaction remain unverified.** The source protocol and UI tests
use mocks and jsdom and do not replace those checks.

## Finish verification on a normal development machine

```sh
npm install
npm run build
npm run check
npm run test:setup
npm test
npm run package
npm run verify:vsix
```

Commit the generated lockfile, rerun with `npm ci`, and follow the native and
visual checklist in [TESTING.md](TESTING.md). The manifest includes the GitHub
repository URL. Obtain access to publisher `personal` before Marketplace publication.
