import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { presets, resolveSettings, sanitizeCustom, variables } = require('../src/themes.cjs');
const luminance = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

test('all preset text, links, and completed tasks meet 4.5:1 on their document surfaces', () => {
  for (const [name, preset] of Object.entries(presets)) for (const mode of ['colors', 'darkColors']) {
    const colors = preset[mode];
    for (const foreground of ['text', 'heading', 'link', 'completedTask']) for (const background of ['background', 'surface', 'surfaceAlt', 'codeBackground', 'quoteBackground']) {
      const ratio = contrast(colors[foreground], colors[background]);
      assert.ok(ratio >= 4.5, `${name}/${mode}: ${foreground} on ${background} = ${ratio.toFixed(2)}:1`);
    }
    assert.ok(contrast(colors.muted, colors.background) >= 4.5, `${name}/${mode}: muted on page`);
    assert.ok(contrast(colors.highlightText, colors.highlightBackground) >= 4.5, `${name}/${mode}: highlighted text`);
  }
});

test('custom theme inherits a chosen preset and overrides each typography, layout, and palette independently', () => {
  const settings = resolveSettings({ theme: 'custom', custom: { baseTheme: 'paper', typography: { bodyFont: 'Georgia, serif', lineHeight: 2, headingStyle: 'italic', headingWeight: 350 }, layout: { readingWidth: 930 }, colors: { accent: '#aa3322' }, darkColors: { accent: '#ffaa88' } } });
  assert.equal(settings.typography.bodyFont, 'Georgia, serif');
  assert.equal(settings.typography.lineHeight, 2);
  assert.equal(settings.typography.fontSize, presets.paper.typography.fontSize);
  assert.equal(variables(settings, false)['--md-accent'], '#aa3322');
  assert.equal(variables(settings, true)['--md-accent'], '#ffaa88');
  assert.equal(variables(settings, true)['--md-reading-width'], '930px');
  assert.equal(variables(settings, true)['--md-heading-weight'], '350');
  assert.equal(variables(settings, true)['--md-heading-style'], 'italic');
  assert.equal(variables(settings, true)['--md-emphasis-weight'], String(presets.paper.typography.emphasisWeight));
});

test('invalid, unknown, or injectable values cannot become CSS variables', () => {
  const result = sanitizeCustom({ baseTheme: '__proto__', typography: { bodyFont: 'serif; background: red', headingFont: 'url(https://example.com)', fontSize: Infinity, lineHeight: 99, headingStyle: 'italic; background: red', headingWeight: Infinity, arbitrary: 3 }, colors: { text: '#ABCDEF', accent: 'red; }body{display:none}', bogus: '#ffffff' }, layout: { readingWidth: -100 } });
  assert.deepEqual(result, { typography: { lineHeight: 2.4 }, colors: { text: '#ABCDEF' }, layout: { readingWidth: 320 } });
  for (const value of [null, [], 'bad', 42]) assert.deepEqual(sanitizeCustom(value), {});
});

test('appearance can be forced, and high contrast always retains native colors', () => {
  const settings = resolveSettings({ theme: 'paper', appearance: 'dark' });
  assert.equal(variables(settings, false)['--md-page'], presets.paper.darkColors.background);
  assert.equal(variables(settings, false, true)['--md-page'], undefined);
  assert.equal(variables(settings, false, true)['color-scheme'], undefined);
  assert.equal(variables(settings, false, true)['--md-font-size'], '17px');
});

test('Clean is the default theme and the default base for custom themes', () => {
  assert.equal(resolveSettings().theme, 'clean');
  assert.equal(resolveSettings({ theme: 'unknown' }).base, 'clean');
  assert.equal(resolveSettings({ theme: 'custom', custom: {} }).base, 'clean');
  assert.equal(resolveSettings({ theme: 'custom', custom: { baseTheme: 'elegant' } }).base, 'elegant');
  assert.equal(variables(resolveSettings(), false)['--md-code-scale'], String(presets.clean.typography.codeScale));
  assert.equal(sanitizeCustom({ typography: { codeScale: 3 } }).typography.codeScale, 1.2);
});

test('custom CSS is limited to the custom theme and trusted workspaces', () => {
  const custom = { css: '.markdown-body { color: red; }' };
  assert.equal(resolveSettings({ theme: 'custom', custom }).css, custom.css);
  assert.equal(resolveSettings({ theme: 'custom', custom, trusted: false }).css, '');
  assert.equal(resolveSettings({ theme: 'elegant', custom }).css, '');
  assert.equal(sanitizeCustom({ css: 'a'.repeat(30000) }).css.length, 20000);
});
