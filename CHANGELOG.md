# Changelog

## 0.1.0 · Elegant Markdown

- Adopt `personal.elegant-markdown`, display name Elegant Markdown, and the
  description “A simple Markdown styler for VS Code's built-in preview, with
  elegant themes and easy customization.”
- Describe the built-in preview styling first and clearly identify the optional
  interactive preview features.
- Add Elegant, Paper, and Midnight presets, light/dark appearance controls, and
  a persistent custom theme based on any preset.
- Add a visual editor for fonts, typography, layout, both palettes, and custom CSS.
- Add an interactive preview with source-editing task checkboxes, undoable edits,
  optional auto-save, live refresh, and stale-source validation.
- Style the built-in Markdown preview with the same resource-scoped settings.
- Add an outline, heading links, copy buttons, reading information, source
  navigation, saved preview restoration, safe HTML, and high-contrast support.
- Bundle the renderer; remove the external checkbox extension dependency.
- Keep the preview toolbar compact, with subtle hover states, styling controls
  first, followed by Outline and a distinct Source action. Omit a custom logo.
- Make both preview shortcuts work in the Markdown editor and interactive preview,
  returning to the matching source tab and reusing existing previews.
- Add a complete README, CI, static/browser/native smoke
  checks, and explicit offline packaging for environments without registry access.

## 0.0.3

- Establish a standalone development project; retain `personal.my-markdown-style`.
- Display the extension as **Atelier — Markdown Preview**.
- Preserve Atelier's editorial typography, original palette, spacing, and modes.
- Declare `bierner.markdown-checkbox` as a VS Code extension dependency.
- Align tight, loose, nested, and mixed task lists; distinguish completed tasks.
- Add keyboard focus styling, high-contrast native checkboxes, and contained overflow.
- Require VS Code 1.85+ for modern CSS selectors and color functions.
- Add packaging scripts, development host configuration, samples, and verification.

## 0.0.2

- Personal CSS theme for the built-in Markdown preview with Atelier styling.
